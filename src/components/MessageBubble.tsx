import React from 'react';
import { User, Sparkles, Award } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { Message } from '../types.js';

interface MessageBubbleProps {
  message: Message;
  highlighterActive?: boolean;
}

export default function MessageBubble({ message, highlighterActive = true }: MessageBubbleProps) {
  const isUser = message.role === 'user';

  // Format the label for the mark level badge
  const getMarkLevelMeta = (level: string) => {
    switch (level) {
      case '2-mark':
        return { label: '2-Mark Core Fact', color: 'bg-indigo-50 text-indigo-700 border-indigo-150 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800' };
      case '5-mark':
        return { label: '5-Mark Concept & Example', color: 'bg-emerald-50 text-emerald-700 border-emerald-150 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800' };
      case '13-mark':
        return { label: '13-Mark Detailed Essay', color: 'bg-amber-50 text-amber-700 border-amber-150 font-bold dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800' };
      default:
        return null;
    }
  };

  const badgeMeta = !isUser && message.markLevel ? getMarkLevelMeta(message.markLevel) : null;

  return (
    <div className={`flex gap-4 w-full ${isUser ? 'justify-end' : 'justify-start'} animate-fade-in mb-5`}>
      
      {/* Icon / Avatar for Left aligned assistant */}
      {!isUser && (
        <div className="w-8 h-8 rounded-full bg-teal-50 border border-teal-150 dark:bg-teal-950 dark:border-teal-800 flex items-center justify-center shrink-0 shadow-sm">
          <Sparkles className="w-4 h-4 text-teal-600 dark:text-teal-400" />
        </div>
      )}

      {/* Message Content Container */}
      <div className={`max-w-[85%] flex flex-col gap-1.5 ${isUser ? 'items-end' : 'items-start'}`}>
        
        {/* Username/Author label */}
        <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400 dark:text-slate-500">
          {isUser ? 'Student' : 'Docify Tutor'}
        </span>

        {/* Content Bubble */}
        <div 
          id={`msg-${message.id}`}
          className={`px-5 py-4 rounded-2xl shadow-sm border ${
            isUser
              ? 'bg-slate-800 text-white rounded-tr-none border-slate-700 dark:bg-teal-900/50 dark:border-teal-800'
              : 'bg-white text-slate-800 rounded-tl-none border-slate-200 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-100'
          }`}
        >
          {/* Answer Mark-Level Badge */}
          {badgeMeta && (
            <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 ${badgeMeta.color} border text-xs rounded-full font-sans font-medium mb-3 shadow-[0_1px_2px_rgba(0,0,0,0.02)]`}>
              <Award className="w-3.5 h-3.5 shrink-0" />
              <span>{badgeMeta.label}</span>
            </div>
          )}

          {/* Render MD Content */}
          <div className="markdown-body prose prose-slate prose-sm text-sm break-words leading-relaxed font-sans dark:prose-invert">
            {isUser ? (
              <p className="whitespace-pre-wrap">{message.text}</p>
            ) : (
              <ReactMarkdown
                components={{
                  // Render sections beautifully and clearly
                  h1: ({ children }) => <h1 className="text-lg font-black text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-1.5 mt-4 mb-2 first:mt-0">{children}</h1>,
                  h2: ({ children }) => <h2 className="text-md font-extrabold text-slate-800 dark:text-slate-200 mt-3 mb-1.5">{children}</h2>,
                  h3: ({ children }) => <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300 mt-2 mb-1">{children}</h3>,
                  p: ({ children }) => <p className="mb-2 last:mb-0 text-slate-600 dark:text-slate-300">{children}</p>,
                  ul: ({ children }) => <ul className="list-disc pl-5 mb-2 text-slate-600 dark:text-slate-300 space-y-1">{children}</ul>,
                  ol: ({ children }) => <ol className="list-decimal pl-5 mb-2 text-slate-600 dark:text-slate-300 space-y-1">{children}</ol>,
                  li: ({ children }) => <li className="text-slate-600 dark:text-slate-300">{children}</li>,
                  strong: ({ children }) => (
                    <strong className={`font-bold transition-all duration-200 px-1 py-0.5 rounded ${
                      highlighterActive 
                        ? 'bg-amber-100 dark:bg-yellow-950/70 border-b-2 border-amber-300 dark:border-yellow-700/80 text-amber-900 dark:text-yellow-200 font-extrabold' 
                        : 'text-slate-900 dark:text-white'
                    }`}>
                      {children}
                    </strong>
                  ),
                  blockquote: ({ children }) => <blockquote className="border-l-4 border-teal-500 bg-teal-50/30 dark:bg-teal-950/20 px-3 py-1.5 my-3 rounded italic text-slate-600 dark:text-slate-400">{children}</blockquote>,
                  code: ({ children }) => <code className="bg-slate-100/80 dark:bg-slate-800 px-1.5 py-0.5 rounded font-mono text-xs text-red-650 dark:text-red-400">{children}</code>
                }}
              >
                {message.text}
              </ReactMarkdown>
            )}
          </div>

          {/* Inline Typing Stream Indicator */}
          {message.isStreaming && (
            <span className="inline-block w-2.5 h-2.5 bg-teal-600 dark:bg-teal-400 rounded-full animate-ping ml-1"></span>
          )}
        </div>
      </div>

      {/* Icon / Avatar for Right aligned student */}
      {isUser && (
        <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 dark:bg-slate-800 dark:border-slate-700 flex items-center justify-center shrink-0 shadow-sm">
          <User className="w-4 h-4 text-slate-600 dark:text-slate-400" />
        </div>
      )}

    </div>
  );
}
