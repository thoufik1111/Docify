import React, { useState, useRef, useEffect } from 'react';
import { Send, Sparkles, BookOpen, Clock, AlertCircle } from 'lucide-react';
import { Message, DocumentState } from '../types.js';
import MessageBubble from './MessageBubble.js';
import MarkLevelToggle from './MarkLevelToggle.js';

interface ChatPanelProps {
  messages: Message[];
  currentDoc: DocumentState | null;
  onSendMessage: (text: string, markLevel: 'Auto' | '2-mark' | '5-mark' | '13-mark') => void;
  isStreaming: boolean;
  selectedMarkLevel: 'Auto' | '2-mark' | '5-mark' | '13-mark';
  setSelectedMarkLevel: (level: 'Auto' | '2-mark' | '5-mark' | '13-mark') => void;
  highlighterActive: boolean;
}

export default function ChatPanel({
  messages,
  currentDoc,
  onSendMessage,
  isStreaming,
  selectedMarkLevel,
  setSelectedMarkLevel,
  highlighterActive,
}: ChatPanelProps) {
  const [inputText, setInputText] = useState('');
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Auto-scroll as messages update
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isStreaming]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    onSendMessage(inputText.trim(), selectedMarkLevel);
    setInputText('');
  };

  // Example prompts depending on document existence
  const samplePrompts = currentDoc
    ? [
        { label: 'Core concept?', text: `Explain the main concept of ${currentDoc.topics[0] || 'the material'}` },
        { label: '2-Mark study check', text: `What is the exact definition of ${currentDoc.topics[1] || 'the core subject'}?` },
        { label: '5-Mark lecture query', text: `Describe with examples: how does ${currentDoc.topics[2] || 'a primary process'} operate?` },
      ]
    : [
        { label: 'What is deep learning?', text: 'Explain the difference between Machine Learning and Deep Learning.' },
        { label: 'Photosynthesis formula', text: 'Define Photosynthesis in high detail with the chemical equation.' },
      ];

  return (
    <div className="flex flex-col h-full bg-slate-50/40 dark:bg-slate-900/40 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden w-full">
      
      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto px-6 py-6 flex flex-col gap-1">
        {messages.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8 max-w-md mx-auto my-auto gap-4">
            <div className="w-12 h-12 bg-teal-50 dark:bg-teal-950/50 text-teal-600 dark:text-teal-400 rounded-2xl flex items-center justify-center border border-teal-100 dark:border-teal-900 shadow-sm">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-md font-bold text-slate-800 dark:text-slate-100">Study Guide Chat</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 pb-4 leading-relaxed">
                {currentDoc 
                  ? `Course material "${currentDoc.name}" is processed! Type a question below or choose a micro-prompt.` 
                  : "Ask general knowledge questions or upload a revision PDF notes in the left panel to isolate exam answers."}
              </p>
            </div>

            {/* Quick Prompts Chips */}
            <div className="flex flex-wrap gap-2 justify-center">
              {samplePrompts.map((p, idx) => (
                <button
                  key={idx}
                  id={`sample-prompt-${idx}`}
                  onClick={() => setInputText(p.text)}
                  className="px-3.5 py-2 bg-white dark:bg-slate-900 hover:bg-slate-100/80 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 text-left transition-all max-w-full truncate cursor-pointer shadow-[0_1px_2px_rgba(0,0,0,0.02)]"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {messages.map((msg) => (
              <MessageBubble key={msg.id} message={msg} highlighterActive={highlighterActive} />
            ))}
            
            {/* Scroll bottom helper anchor */}
            <div ref={chatBottomRef} />
          </>
        )}
      </div>

      {/* Inputs Controls Footer Area */}
      <div className="p-4 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 mt-auto shrink-0 flex flex-col gap-3">
        
        {/* Toggle Level indicator bar */}
        <div className="flex items-center justify-between flex-wrap gap-2">
          <MarkLevelToggle 
            currentValue={selectedMarkLevel} 
            onChange={setSelectedMarkLevel} 
          />
          {currentDoc && (
            <div className="flex items-center gap-1.5 text-[11px] bg-slate-50 dark:bg-slate-950 px-3 py-1 rounded-full border border-slate-200/50 dark:border-slate-800">
              <Clock className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
              <span className="truncate max-w-[180px] sm:max-w-xs text-slate-500 dark:text-slate-400">Context: <strong className="font-bold text-slate-700 dark:text-slate-300">{currentDoc.name}</strong></span>
            </div>
          )}
        </div>

        {/* Input Text Form */}
        <form onSubmit={handleSubmit} className="flex gap-2 items-center relative">
          <input
            id="chat-input-bar"
            type="text"
            placeholder="Ask anything (e.g. 'Explain photosystem II & light reactions in detail')..."
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            disabled={isStreaming}
            className="flex-1 border border-slate-300 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950 hover:bg-white dark:hover:bg-slate-900 focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-teal-500/10 focus:border-teal-500 rounded-xl px-4 py-3 text-xs text-slate-850 dark:text-slate-150 placeholder-slate-400 dark:placeholder-slate-500 outline-none transition duration-200 font-sans"
          />
          
          <button
            id="chat-input-submit"
            type="submit"
            disabled={isStreaming || !inputText.trim()}
            className="p-3.5 bg-slate-800 hover:bg-slate-900 dark:bg-teal-600 dark:hover:bg-teal-500 text-white rounded-xl transition duration-200 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shadow-md"
            title="Send query"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>

        {/* API constraints feedback note */}
        <div className="flex items-center gap-1 text-[10px] text-slate-450 dark:text-slate-500 pl-1 font-sans">
          <AlertCircle className="w-3 h-3 text-slate-300 dark:text-slate-600" />
          <span>Responses are logically grounded in uploaded notes. Autodetects 2M/5M/13M exam targets automatically.</span>
        </div>

      </div>

    </div>
  );
}
