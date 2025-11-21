import React, { useCallback, useState } from 'react';
import { UploadCloud, FileVideo } from 'lucide-react';

interface DropzoneProps {
  onFileSelect: (file: File) => void;
  disabled?: boolean;
}

const Dropzone: React.FC<DropzoneProps> = ({ onFileSelect, disabled }) => {
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    if (!disabled) setIsDragging(true);
  }, [disabled]);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (disabled) return;

    const files = e.dataTransfer.files;
    if (files.length > 0) {
      validateAndProcess(files[0]);
    }
  }, [disabled, onFileSelect]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      validateAndProcess(e.target.files[0]);
    }
  };

  const validateAndProcess = (file: File) => {
    // Allow AVI mainly, but also others for flexibility if ffmpeg supports them
    if (file.name.toLowerCase().endsWith('.avi') || file.type.includes('avi') || file.type.includes('video')) {
      onFileSelect(file);
    } else {
      alert("Please select an AVI video file.");
    }
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`
        relative border-2 border-dashed rounded-2xl p-12 text-center transition-all duration-300
        ${disabled ? 'opacity-50 cursor-not-allowed border-slate-700' : 'cursor-pointer'}
        ${isDragging 
          ? 'border-cyan-500 bg-cyan-500/10 shadow-[0_0_30px_rgba(6,182,212,0.3)] scale-[1.02]' 
          : 'border-slate-600 hover:border-slate-400 hover:bg-slate-800/50 bg-slate-900/50'
        }
      `}
    >
      <input
        type="file"
        accept=".avi,video/x-msvideo,video/*"
        onChange={handleInputChange}
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
        disabled={disabled}
      />
      
      <div className="flex flex-col items-center justify-center space-y-4">
        <div className={`p-4 rounded-full ${isDragging ? 'bg-cyan-500/20 text-cyan-400' : 'bg-slate-800 text-slate-400'}`}>
          {isDragging ? <FileVideo size={48} /> : <UploadCloud size={48} />}
        </div>
        <div className="space-y-2">
          <h3 className="text-xl font-semibold text-slate-200">
            {isDragging ? 'Drop file to upload' : 'Drag & Drop your AVI file'}
          </h3>
          <p className="text-sm text-slate-500">
            or click to browse (Max 10GB)
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-600 bg-slate-900 px-3 py-1 rounded-full border border-slate-800">
          <span className="w-2 h-2 rounded-full bg-green-500"></span>
          Fully Client-Side • Secure • Private
        </div>
      </div>
    </div>
  );
};

export default Dropzone;