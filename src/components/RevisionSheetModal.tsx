import React, { useState } from 'react';
import { X, Copy, Download, Sparkles, Printer, ClipboardCheck, BookOpen, Highlighter } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { RevisionSheetState } from '../types.js';

interface RevisionSheetModalProps {
  sheet: RevisionSheetState;
  onClose: () => void;
  onGenerateCustom: (customTopic: string) => void;
  highlighterActive: boolean;
  onToggleHighlighter: () => void;
}

export default function RevisionSheetModal({
  sheet,
  onClose,
  onGenerateCustom,
  highlighterActive,
  onToggleHighlighter,
}: RevisionSheetModalProps) {
  const [customTopic, setCustomTopic] = useState('');
  const [copied, setCopied] = useState(false);

  if (!sheet.isOpen) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(sheet.markdown);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Copy failure:', err);
    }
  };

  const handleExportPDF = () => {
    const renderedContent = document.getElementById('revision-sheet-rendered');
    if (!renderedContent) return;

    // Build form post and submit to open /api/export-pdf in new tab
    const form = document.createElement('form');
    form.method = 'POST';
    form.action = '/api/export-pdf';
    form.target = '_blank';

    const htmlInput = document.createElement('input');
    htmlInput.type = 'hidden';
    htmlInput.name = 'htmlContent';
    htmlInput.value = renderedContent.innerHTML;
    form.appendChild(htmlInput);

    const topicInput = document.createElement('input');
    topicInput.type = 'hidden';
    topicInput.name = 'topic';
    topicInput.value = sheet.topic;
    form.appendChild(topicInput);

    document.body.appendChild(form);
    form.submit();
    document.body.removeChild(form);
  };

  const handleDownloadFile = () => {
    if (!sheet.markdown) return;
    const blob = new Blob([sheet.markdown], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const cleanTopic = sheet.topic.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    link.setAttribute('download', `docify-${cleanTopic || 'notes'}.md`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (customTopic.trim()) {
      onGenerateCustom(customTopic.trim());
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 animate-fade-in">
      
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 w-full max-w-5xl h-[90vh] flex flex-col overflow-hidden">
        
        {/* Modal Header */}
        <div className="px-6 py-4 bg-slate-50 dark:bg-slate-950 border-b border-slate-200/80 dark:border-slate-800 flex justify-between items-center shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-teal-50 dark:bg-teal-950/40 border border-teal-100 dark:border-teal-900 rounded-xl flex items-center justify-center">
              <BookOpen className="w-5 h-5 text-teal-600 dark:text-teal-400" />
            </div>
            <div>
              <h2 className="text-md font-bold text-slate-800 dark:text-slate-100">Docify Revision Guide</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Topic summary with exam questions & memory aids</p>
            </div>
          </div>
          <button 
            id="close-modal-btn"
            onClick={onClose}
            className="p-1.5 hover:bg-slate-200/60 dark:hover:bg-slate-800 rounded-lg text-slate-400 hover:text-slate-250 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Custom Subject Generation Bar */}
        <div className="px-6 py-3.5 bg-slate-50/50 dark:bg-slate-950/20 border-b border-slate-200/50 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4 shrink-0">
          <form onSubmit={handleCustomSubmit} className="flex gap-2 w-full md:max-w-md">
            <input
              id="custom-topic-input"
              type="text"
              placeholder="Enter a specific subject to revise..."
              value={customTopic}
              onChange={(e) => setCustomTopic(e.target.value)}
              className="flex-1 bg-white dark:bg-slate-950 border border-slate-250 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-800 dark:text-slate-100 focus:outline-teal-500 font-sans"
              disabled={sheet.isStreaming}
            />
            <button
              id="submit-custom-topic-btn"
              type="submit"
              disabled={sheet.isStreaming || !customTopic.trim()}
              className="bg-slate-800 hover:bg-slate-900 dark:bg-teal-600 dark:hover:bg-teal-500 text-white font-bold text-xs px-4 py-1.5 rounded-xl transition cursor-pointer disabled:opacity-50 flex items-center gap-1.5 shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Generate
            </button>
          </form>

          {/* Action Triggers */}
          {sheet.markdown && (
            <div className="flex flex-wrap items-center gap-2 self-end md:self-auto">
              <button
                id="btn-toggle-highlighter-modal"
                onClick={onToggleHighlighter}
                title={highlighterActive ? "Disable Keyword Highlighter" : "Enable Keyword Highlighter"}
                className={`flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg transition border cursor-pointer ${
                  highlighterActive
                    ? 'bg-amber-100 border-amber-300 dark:bg-yellow-950/40 dark:border-yellow-800 text-amber-800 dark:text-yellow-200'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Highlighter className="w-3.5 h-3.5" />
                <span>{highlighterActive ? 'Highlight On' : 'Highlight Off'}</span>
              </button>

              <button
                id="btn-copy-sheet"
                onClick={handleCopy}
                className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition border border-slate-200 dark:border-slate-705 bg-white dark:bg-slate-900 cursor-pointer"
              >
                {copied ? <ClipboardCheck className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy Notes'}</span>
              </button>

              <button
                id="btn-download-sheet"
                onClick={handleDownloadFile}
                className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 cursor-pointer"
                title="Download MD file directly"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download File</span>
              </button>
              
              <button
                id="btn-export-pdf"
                onClick={handleExportPDF}
                className="flex items-center gap-1.5 text-xs font-bold px-4 py-1.5 text-white bg-teal-600 hover:bg-teal-700 rounded-lg transition shadow-sm hover:shadow-md cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print / Save PDF</span>
              </button>
            </div>
          )}
        </div>

        {/* Modal Scrollable Canvas */}
        <div className="flex-1 overflow-y-auto px-8 py-8 bg-slate-50/20 dark:bg-slate-950/20">
          
          <div className="max-w-3xl mx-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 sm:p-10 shadow-sm min-h-[400px]">
            {sheet.isStreaming && !sheet.markdown && (
              <div className="flex flex-col items-center justify-center py-20 gap-3">
                <div className="w-10 h-10 border-4 border-teal-500/20 border-t-teal-600 rounded-full animate-spin"></div>
                <p className="text-sm text-slate-500 dark:text-slate-400 font-semibold">Consulting notes & compiling Revision Sheet...</p>
              </div>
            )}

            {!sheet.markdown && !sheet.isStreaming && (
              <div className="text-center py-24 flex flex-col items-center justify-center gap-2">
                <BookOpen className="w-12 h-12 text-slate-300 dark:text-slate-600 stroke-[1.5]" />
                <p className="text-sm font-semibold text-slate-500 dark:text-slate-400 mt-2">No Topic Selected</p>
                <p className="text-xs text-slate-400 dark:text-slate-500">Specify or choose an AI concept chip above to build notes.</p>
              </div>
            )}

            {sheet.markdown && (
              <article 
                id="revision-sheet-rendered"
                className="markdown-body prose prose-slate prose-sm text-slate-800 dark:text-slate-200 font-sans leading-relaxed text-sm dark:prose-invert"
              >
                <ReactMarkdown
                  components={{
                    h1: ({ children }) => (
                      <h1 className="text-2xl font-black text-slate-900 dark:text-white border-b-2 border-slate-200 dark:border-slate-800 pb-3 mb-6">
                        {children}
                      </h1>
                    ),
                    h2: ({ children }) => (
                      <h2 className="text-lg font-extrabold text-slate-900 dark:text-slate-100 border-l-4 border-teal-500 pl-3 mt-8 mb-4">
                        {children}
                      </h2>
                    ),
                    h3: ({ children }) => (
                      <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 mt-5 mb-2">
                        {children}
                      </h3>
                    ),
                    p: ({ children }) => (
                      <p className="mb-4 text-slate-600 dark:text-slate-300 leading-relaxed text-justify">
                        {children}
                      </p>
                    ),
                    ul: ({ children }) => (
                      <ul className="list-disc pl-6 mb-4 space-y-1.5 text-slate-600 dark:text-slate-300">
                        {children}
                      </ul>
                    ),
                    ol: ({ children }) => (
                      <ol className="list-decimal pl-6 mb-4 space-y-1.5 text-slate-600 dark:text-slate-300">
                        {children}
                      </ol>
                    ),
                    li: ({ children }) => (
                      <li className="text-slate-600 dark:text-slate-300 leading-relaxed">
                        {children}
                      </li>
                    ),
                    strong: ({ children }) => (
                      <strong className={`font-extrabold transition-all duration-200 px-1 py-0.5 rounded ${
                        highlighterActive 
                          ? 'bg-amber-100 dark:bg-yellow-950/70 border-b-2 border-amber-300 dark:border-yellow-700/80 text-amber-900 dark:text-yellow-250 font-black' 
                          : 'text-slate-950 dark:text-white'
                      }`}>
                        {children}
                      </strong>
                    ),
                    blockquote: ({ children }) => (
                      <blockquote className="border-l-4 border-teal-600 bg-teal-55/30 dark:bg-teal-950/20 px-4 py-3 my-5 rounded-lg italic text-slate-705 dark:text-slate-400 font-serif">
                        {children}
                      </blockquote>
                    ),
                    code: ({ children }) => (
                      <code className="bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded font-mono text-xs text-red-650 dark:text-red-400 font-semibold">
                        {children}
                      </code>
                    )
                  }}
                >
                  {sheet.markdown}
                </ReactMarkdown>

                {sheet.isStreaming && (
                  <span className="inline-block w-2 h-4 bg-teal-600 animate-pulse ml-0.5 mt-2 align-middle"></span>
                )}
              </article>
            )}

          </div>

        </div>
      </div>
      
    </div>
  );
}
