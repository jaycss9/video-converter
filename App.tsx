/// <reference lib="dom" />
import React, { useState, useEffect, useRef } from 'react';
import { VideoFile, AppState, AnalysisResult } from './types';
import { ffmpegService } from './services/ffmpegService';
import { analyzeVideoContent } from './services/geminiService';
import Dropzone from './components/Dropzone';
import AnalysisView from './components/AnalysisView';
import { 
  FileVideo, 
  Download, 
  RefreshCw, 
  Terminal, 
  AlertTriangle, 
  CheckCircle2, 
  PlayCircle, 
  BrainCircuit,
  Loader2
} from 'lucide-react';

const App: React.FC = () => {
  const [fileData, setFileData] = useState<VideoFile | null>(null);
  const [appState, setAppState] = useState<AppState>(AppState.IDLE);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showLogs, setShowLogs] = useState(false);
  const terminalRef = useRef<HTMLDivElement>(null);

  // Auto-scroll terminal
  useEffect(() => {
    if (terminalRef.current) {
      terminalRef.current.scrollTop = terminalRef.current.scrollHeight;
    }
  }, [fileData?.conversionLog]);

  const handleFileSelect = (file: File) => {
    setFileData({
      file,
      id: crypto.randomUUID(),
      progress: 0,
      conversionLog: ['Ready to convert...'],
    });
    setAppState(AppState.IDLE);
    setAnalysis(null);
    setError(null);
  };

  const startConversion = async () => {
    if (!fileData) return;

    setAppState(AppState.CONVERTING);
    setError(null);

    try {
      const mp4Blob = await ffmpegService.convertAviToMp4(
        fileData.file,
        (progress) => {
          setFileData(prev => prev ? { ...prev, progress } : null);
        },
        (msg) => {
          setFileData(prev => prev ? { ...prev, conversionLog: [...prev.conversionLog, msg] } : null);
        }
      );

      const url = URL.createObjectURL(mp4Blob);
      setFileData(prev => prev ? { 
        ...prev, 
        convertedBlob: mp4Blob, 
        convertedUrl: url,
        progress: 100,
        conversionLog: [...prev.conversionLog, 'Conversion Complete!']
      } : null);
      setAppState(AppState.COMPLETED);

    } catch (err: any) {
      console.error(err);
      setError(err.message || "Conversion failed. Note: FFmpeg.wasm requires 'SharedArrayBuffer' which may be blocked in this environment.");
      setAppState(AppState.ERROR);
    }
  };

  const handleAnalysis = async () => {
    if (!fileData?.convertedBlob) return;

    setIsAnalyzing(true);
    try {
      const result = await analyzeVideoContent(fileData.convertedBlob);
      setAnalysis(result);
    } catch (err: any) {
      alert("Analysis failed: " + err.message);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 flex flex-col items-center p-4 md:p-8">
      {/* Header */}
      <header className="w-full max-w-4xl mb-12 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-tr from-cyan-500 to-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-cyan-900/20">
            <RefreshCw className="text-white animate-spin-slow" size={20} />
          </div>
          <div>
            <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
              PixelShift
            </h1>
            <p className="text-xs text-slate-500 font-medium tracking-wider">AVI TO MP4 & AI ANALYZER</p>
          </div>
        </div>
        <div className="hidden md:flex items-center gap-4">
            <span className="text-xs bg-slate-900 text-slate-400 px-3 py-1 rounded-full border border-slate-800">
              FFmpeg Core 0.12.6
            </span>
            <span className="text-xs bg-slate-900 text-slate-400 px-3 py-1 rounded-full border border-slate-800">
              Gemini 2.5 Flash
            </span>
        </div>
      </header>

      <main className="w-full max-w-3xl space-y-8">
        {/* Step 1: Upload */}
        {!fileData && (
          <section className="animate-fade-in space-y-6">
             {appState === AppState.ERROR && error && (
              <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-xl flex items-start gap-3">
                <AlertTriangle className="shrink-0 mt-1" size={20} />
                <div>
                  <h4 className="font-semibold">Error</h4>
                  <p className="text-sm mt-1 opacity-90">{error}</p>
                   <button onClick={() => {setError(null); setAppState(AppState.IDLE);}} className="mt-3 text-xs uppercase font-bold tracking-wider hover:text-red-300">Dismiss</button>
                </div>
              </div>
            )}
            <Dropzone 
              onFileSelect={handleFileSelect} 
              onError={(msg) => {
                setError(msg);
                setAppState(AppState.ERROR);
              }}
            />
          </section>
        )}

        {/* Step 2: Processing Interface */}
        {fileData && (
          <section className="w-full space-y-6 animate-fade-in-up">
            {/* File Card */}
            <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-6 flex flex-col md:flex-row items-center gap-6">
              <div className="w-16 h-16 rounded-lg bg-slate-800 flex items-center justify-center shrink-0">
                <FileVideo size={32} className="text-cyan-400" />
              </div>
              <div className="flex-1 text-center md:text-left">
                <h3 className="font-medium text-white text-lg truncate max-w-md">{fileData.file.name}</h3>
                <p className="text-sm text-slate-500">{formatBytes(fileData.file.size)} • AVI Format</p>
              </div>
              
              {appState === AppState.IDLE && (
                <button 
                  onClick={startConversion}
                  className="px-6 py-3 bg-cyan-600 hover:bg-cyan-500 text-white font-semibold rounded-lg shadow-lg shadow-cyan-900/20 transition-all flex items-center gap-2"
                >
                  <RefreshCw size={18} />
                  Start Conversion
                </button>
              )}

              {appState === AppState.CONVERTING && (
                <div className="flex flex-col items-end gap-2 min-w-[140px]">
                  <div className="flex items-center gap-2 text-cyan-400 font-medium">
                    <Loader2 className="animate-spin" size={16} />
                    Converting...
                  </div>
                  <span className="text-2xl font-bold text-white">{fileData.progress}%</span>
                </div>
              )}

              {appState === AppState.COMPLETED && (
                <div className="flex gap-3">
                   <button 
                    onClick={() => setFileData(null)}
                    className="px-4 py-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
                  >
                    Reset
                  </button>
                  <a 
                    href={fileData.convertedUrl}
                    download={`converted_${fileData.file.name.replace('.avi', '.mp4')}`}
                    className="px-6 py-3 bg-green-600 hover:bg-green-500 text-white font-semibold rounded-lg shadow-lg shadow-green-900/20 transition-all flex items-center gap-2"
                  >
                    <Download size={18} />
                    Download MP4
                  </a>
                </div>
              )}
            </div>

             {/* Error State */}
             {appState === AppState.ERROR && (
              <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-xl flex items-start gap-3">
                <AlertTriangle className="shrink-0 mt-1" size={20} />
                <div>
                  <h4 className="font-semibold">Conversion Error</h4>
                  <p className="text-sm mt-1 opacity-90">{error}</p>
                  <button onClick={() => setFileData(null)} className="mt-3 text-xs uppercase font-bold tracking-wider hover:text-red-300">Try Again</button>
                </div>
              </div>
            )}

            {/* Progress Bar */}
            {(appState === AppState.CONVERTING || appState === AppState.COMPLETED) && (
              <div className="h-1 w-full bg-slate-800 rounded-full overflow-hidden">
                <div 
                  className={`h-full transition-all duration-300 ${appState === AppState.COMPLETED ? 'bg-green-500' : 'bg-cyan-500'}`}
                  style={{ width: `${fileData.progress}%` }}
                />
              </div>
            )}

            {/* Success Actions & AI */}
            {appState === AppState.COMPLETED && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-fade-in">
                {/* Preview */}
                <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
                  <div className="bg-slate-950 px-4 py-2 border-b border-slate-800 flex items-center gap-2">
                    <PlayCircle size={14} className="text-slate-500" />
                    <span className="text-xs font-medium text-slate-400 uppercase">Preview</span>
                  </div>
                  <video 
                    src={fileData.convertedUrl} 
                    controls 
                    className="w-full aspect-video bg-black"
                  />
                </div>

                {/* AI Card */}
                <div className="space-y-4">
                   {!analysis ? (
                     <div className="h-full bg-gradient-to-br from-purple-900/20 to-blue-900/20 border border-slate-800 hover:border-purple-500/30 rounded-xl p-6 flex flex-col items-center justify-center text-center transition-all group">
                       <div className="w-12 h-12 bg-slate-800 group-hover:bg-purple-500/20 rounded-full flex items-center justify-center mb-4 transition-colors">
                         <BrainCircuit className="text-purple-400" size={24} />
                       </div>
                       <h3 className="text-lg font-semibold text-white mb-2">Analyze with Gemini AI</h3>
                       <p className="text-sm text-slate-400 mb-6">Extract insights, summaries, and tags from your video instantly.</p>
                       <button 
                        onClick={handleAnalysis}
                        disabled={isAnalyzing}
                        className="px-5 py-2 bg-purple-600 hover:bg-purple-500 text-white text-sm font-medium rounded-lg shadow-lg shadow-purple-900/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                       >
                         {isAnalyzing ? <Loader2 className="animate-spin" size={14} /> : <BrainCircuit size={14} />}
                         {isAnalyzing ? 'Analyzing...' : 'Generate AI Report'}
                       </button>
                     </div>
                   ) : (
                     <AnalysisView analysis={analysis} isLoading={isAnalyzing} />
                   )}
                </div>
              </div>
            )}

            {/* Logs Toggle */}
            <div className="border-t border-slate-800 pt-4">
              <button 
                onClick={() => setShowLogs(!showLogs)}
                className="flex items-center gap-2 text-xs text-slate-500 hover:text-slate-300 transition-colors mb-2"
              >
                <Terminal size={12} />
                {showLogs ? 'Hide System Logs' : 'Show System Logs'}
              </button>
              
              {showLogs && (
                <div 
                  ref={terminalRef}
                  className="bg-slate-950 border border-slate-800 rounded-lg p-4 h-48 overflow-y-auto font-mono text-xs text-slate-400 leading-relaxed scroll-smooth"
                >
                  {fileData.conversionLog.map((log, i) => (
                    <div key={i} className="border-l-2 border-slate-800 pl-2 mb-1 hover:border-slate-600 hover:text-slate-300">
                      <span className="opacity-30 mr-2">[{new Date().toLocaleTimeString()}]</span>
                      {log}
                    </div>
                  ))}
                  {appState === AppState.ERROR && (
                     <div className="text-red-400 font-bold mt-2">>> PROCESS TERMINATED WITH ERROR</div>
                  )}
                  {appState === AppState.COMPLETED && (
                     <div className="text-green-400 font-bold mt-2">>> PROCESS COMPLETED SUCCESSFULLY</div>
                  )}
                </div>
              )}
            </div>
          </section>
        )}
      </main>

      <footer className="mt-auto pt-12 text-center text-slate-600 text-sm">
        <p>© {new Date().getFullYear()} PixelShift. All conversion happens locally in your browser.</p>
      </footer>
    </div>
  );
};

export default App;