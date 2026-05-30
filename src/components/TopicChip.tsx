import React from 'react';
import { BookOpen } from 'lucide-react';

interface TopicChipProps {
  topic: string;
  onClick: (topic: string) => void;
  onGenerateSheet: (topic: string) => void;
}

export default function TopicChip({ topic, onClick, onGenerateSheet }: TopicChipProps) {
  return (
    <div 
      className="group flex items-center justify-between gap-1.5 px-3 py-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200/80 rounded-full transition-all duration-200"
    >
      <button 
        id={`chip-${topic.toLowerCase().replace(/\s+/g, '-')}`}
        onClick={() => onClick(topic)}
        className="flex items-center gap-1.5 text-xs text-slate-600 hover:text-slate-900 font-medium text-left transition-colors cursor-pointer"
        title="Click to ask a question about this"
      >
        <BookOpen className="w-3.5 h-3.5 text-teal-500" />
        <span>{topic}</span>
      </button>

      <span className="w-[1px] h-3 bg-slate-200 my-auto"></span>

      <button
        id={`chip-gen-${topic.toLowerCase().replace(/\s+/g, '-')}`}
        onClick={() => onGenerateSheet(topic)}
        className="text-[10px] text-teal-600 hover:text-teal-800 font-semibold px-1 rounded hover:bg-teal-50 transition-colors cursor-pointer"
        title="Generate pre-exam Revision Sheet for this topic"
      >
        Revise
      </button>
    </div>
  );
}
