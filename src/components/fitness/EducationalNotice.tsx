import React from 'react';
import { Info } from 'lucide-react';

export const EducationalNotice: React.FC<{ formulaNote?: string }> = ({ formulaNote }) => {
  return (
    <div className="flex items-start gap-2.5 text-xs text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 rounded-lg px-3.5 py-2.5">
      <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
      <p className="leading-relaxed">
        <span className="font-medium text-slate-700 dark:text-slate-300">Educational Reference: </span>
        {formulaNote ? `${formulaNote} ` : ''}
        Outputs are statistical estimates for general fitness planning and do not constitute medical advice, nutrition therapy, or clinical diagnosis.
      </p>
    </div>
  );
};
