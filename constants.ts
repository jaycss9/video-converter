import { LucideIcon, FileVideo, Zap, Activity, CheckCircle, AlertCircle } from 'lucide-react';

export const APP_NAME = "PixelShift";
export const GEMINI_MODEL = "gemini-2.5-flash";

export const STEPS = [
  { id: 1, title: 'Upload', description: 'Select AVI file', icon: FileVideo },
  { id: 2, title: 'Convert', description: 'Transcode to MP4', icon: Zap },
  { id: 3, title: 'AI Analysis', description: 'Get insights', icon: Activity },
];
