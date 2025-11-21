import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';

class FFmpegService {
  private ffmpeg: FFmpeg | null = null;
  private isLoaded: boolean = false;

  public async load(): Promise<void> {
    if (this.isLoaded) return;

    this.ffmpeg = new FFmpeg();

    // We use unpkg for the binaries.
    const baseURL = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm';

    try {
      await this.ffmpeg.load({
        coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
        wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
      });
      this.isLoaded = true;
    } catch (error) {
      console.error("Failed to load FFmpeg:", error);
      throw new Error("Could not load video conversion engine. Please ensure your browser supports WebAssembly and SharedArrayBuffer (requires HTTPS and cross-origin isolation).");
    }
  }

  public getInstance(): FFmpeg {
    if (!this.ffmpeg) {
      throw new Error("FFmpeg not loaded");
    }
    return this.ffmpeg;
  }

  public async convertAviToMp4(
    file: File,
    onProgress: (progress: number) => void,
    onLog: (message: string) => void
  ): Promise<Blob> {
    if (!this.ffmpeg || !this.isLoaded) {
      await this.load();
    }

    const ffmpeg = this.getInstance();
    const outputName = 'output.mp4';
    const mountDir = '/mnt';
    let inputPath = '';
    let usedMount = false;

    ffmpeg.on('log', ({ message }) => {
      onLog(message);
    });

    ffmpeg.on('progress', ({ progress }) => {
      onProgress(Math.round(progress * 100));
    });

    try {
      // Attempt to use WORKERFS for large file support (no memory copy of input)
      onLog('Preparing filesystem for large file...');
      
      try {
        await ffmpeg.createDir(mountDir);
      } catch (e) {
        // Directory might exist from previous run, which is fine
      }

      // WORKERFS allows mounting the File directly without loading it all into RAM
      // This is crucial for 10GB support
      await ffmpeg.mount('WORKERFS', { files: [file] }, mountDir);
      inputPath = `${mountDir}/${file.name}`;
      usedMount = true;
      onLog('File mounted successfully. Large file mode enabled.');

    } catch (error) {
      console.warn("Mount failed, falling back to memory write:", error);
      onLog('Large file optimization unavailable. Using memory fallback (Limit: ~2GB)...');
      
      // Fallback for environments that don't support WORKERFS
      inputPath = 'input.avi';
      await ffmpeg.writeFile(inputPath, await fetchFile(file));
    }

    onLog('Starting conversion process...');
    
    try {
      // Run conversion
      await ffmpeg.exec([
        '-i', inputPath,
        '-c:v', 'libx264',
        '-preset', 'fast',
        '-crf', '22',
        '-c:a', 'aac',
        outputName
      ]);

      onLog('Conversion finished. Reading output...');
      const data = await ffmpeg.readFile(outputName);
      return new Blob([data], { type: 'video/mp4' });

    } finally {
      // Cleanup resources
      try {
        if (usedMount) {
          await ffmpeg.unmount(mountDir);
          await ffmpeg.deleteDir(mountDir);
        } else {
          await ffmpeg.deleteFile(inputPath);
        }
        // Attempt to clean output file
        try { await ffmpeg.deleteFile(outputName); } catch (e) {}
      } catch (e) {
        console.error("Cleanup warning:", e);
      }
    }
  }
}

export const ffmpegService = new FFmpegService();