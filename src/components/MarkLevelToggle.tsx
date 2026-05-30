import React from 'react';

interface MarkLevelToggleProps {
  currentValue: 'Auto' | '2-mark' | '5-mark' | '13-mark';
  onChange: (value: 'Auto' | '2-mark' | '5-mark' | '13-mark') => void;
}

export default function MarkLevelToggle({ currentValue, onChange }: MarkLevelToggleProps) {
  const options = [
    { label: 'Auto Detect', value: 'Auto', tooltip: 'Auto-detect target mark from question wording' },
    { label: '2-Mark Answer', value: '2-mark', tooltip: 'Short, precise 2-3 sentence core definitions' },
    { label: '5-Mark Answer', value: '5-mark', tooltip: 'Detailed 100-word paragraph with a real-world example' },
    { label: '13-Mark Essay', value: '13-mark', tooltip: 'Comprehensive 400-word academic structure with sections' },
  ];

  return (
    <div className="flex flex-col gap-1 w-full sm:w-auto">
      <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider pl-1 font-sans">
        Target Answer Length
      </span>
      <div className="flex bg-slate-100 dark:bg-slate-950 p-1 rounded-xl border border-slate-200/50 dark:border-slate-800 w-full overflow-hidden shadow-inner">
        {options.map((opt) => {
          const isActive = currentValue === opt.value;
          return (
            <button
              key={opt.value}
              id={`toggle-btn-${opt.value}`}
              type="button"
              onClick={() => onChange(opt.value as any)}
              className={`flex-1 sm:flex-initial text-center px-3 sm:px-4 py-2 text-xs font-semibold rounded-lg transition-all duration-200 cursor-pointer ${
                isActive 
                  ? 'bg-white dark:bg-slate-800 text-slate-800 dark:text-white shadow-sm border border-slate-200/50 dark:border-slate-700' 
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-50/50 dark:hover:bg-slate-900/50'
              }`}
              title={opt.tooltip}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
