export enum AppState {
  IDLE = 'IDLE',
  CONVERTING = 'CONVERTING',
  COMPLETED = 'COMPLETED',
  ERROR = 'ERROR',
}

export interface VideoFile {
  file: File;
  id: string;
  preview?: string; // Blob URL
  convertedBlob?: Blob;
  convertedUrl?: string;
  conversionLog: string[];
  progress: number;
}

export interface AnalysisResult {
  title: string;
  summary: string;
  tags: string[];
}
