import React from 'react';
import { AnalysisResult } from '../types';
import { Sparkles, Tag, AlignLeft } from 'lucide-react';

interface AnalysisViewProps {
  analysis: AnalysisResult;
  isLoading: boolean;
}

const AnalysisView: React.FC<AnalysisViewProps> = ({ analysis, isLoading }) => {
  if (isLoading) {
    return (
      <div className="w-full p-6 bg-slate-900/50 border border-slate-800 rounded-xl animate-pulse">
        <div className="h-6 bg-slate-800 rounded w-1/3 mb-4"></div>
        <div className="h-4 bg-slate-800 rounded w-full mb-2"></div>
        <div className="h-4 bg-slate-800 rounded w-2/3"></div>
      </div>
    );
  }

  return (
    <div className="w-full bg-gradient-to-br from-slate-900 to-slate-800 border border-slate-700 rounded-xl overflow-hidden shadow-xl">
      <div className="p-6 space-y-6">
        <div className="flex items-center gap-2 text-cyan-400 text-sm font-medium uppercase tracking-wider">
          <Sparkles size={16} />
          <span>AI Generated Insights</span>
        </div>

        <div>
          <h3 className="text-2xl font-bold text-white mb-2">{analysis.title}</h3>
          <div className="flex items-start gap-3 text-slate-300 bg-slate-900/50 p-4 rounded-lg">
            <AlignLeft className="mt-1 shrink-0 text-slate-500" size={18} />
            <p className="leading-relaxed">{analysis.summary}</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {analysis.tags.map((tag, i) => (
            <span key={i} className="flex items-center gap-1.5 px-3 py-1 bg-cyan-900/30 text-cyan-300 border border-cyan-800/50 rounded-full text-sm">
              <Tag size={12} />
              {tag}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};

export default AnalysisView;
