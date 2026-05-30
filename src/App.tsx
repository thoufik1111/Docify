import React, { useState } from 'react';
import { Sparkles, GraduationCap, RefreshCw, AlertCircle, Bookmark, Sun, Moon, History, Trash2, Clock, Highlighter } from 'lucide-react';
import UploadPanel from './components/UploadPanel.js';
import ChatPanel from './components/ChatPanel.js';
import RevisionSheetModal from './components/RevisionSheetModal.js';
import { Message, DocumentState, RevisionSheetState } from './types.js';

export default function App() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [currentDoc, setCurrentDoc] = useState<DocumentState | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [selectedMarkLevel, setSelectedMarkLevel] = useState<'Auto' | '2-mark' | '5-mark' | '13-mark'>('Auto');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  // Load theme and history from local storage
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('docify_theme');
      return saved === 'dark';
    } catch {
      return false;
    }
  });

  const [highlighterActive, setHighlighterActive] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('docify_highlighter');
      return saved !== 'false';
    } catch {
      return true;
    }
  });

  const toggleHighlighter = () => {
    const nextHigh = !highlighterActive;
    setHighlighterActive(nextHigh);
    try {
      localStorage.setItem('docify_highlighter', nextHigh ? 'true' : 'false');
    } catch {}
    showToast(nextHigh ? 'Keyword highlight activated' : 'Keyword highlight deactivated', 'info');
  };

  const [docHistory, setDocHistory] = useState<DocumentState[]>(() => {
    try {
      const saved = localStorage.getItem('docify_history');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Sync dark theme class on document documentElement
  React.useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDark]);

  // Pre-exam Revision sheet overlay state
  const [revisionSheet, setRevisionSheet] = useState<RevisionSheetState>({
    topic: '',
    markdown: '',
    isStreaming: false,
    isOpen: false,
  });

  // Simple Helper to trigger alerts
  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 4000);
  };

  const handleDocUploaded = (doc: DocumentState) => {
    setCurrentDoc(doc);
    showToast(`"${doc.name}" analyzed successfully! Core topics unlocked.`, 'success');

    // Save to history list
    setDocHistory(prev => {
      const filtered = prev.filter(item => item.id !== doc.id && item.name !== doc.name);
      const updated = [doc, ...filtered].slice(0, 8); // Store last 8 items
      try {
        localStorage.setItem('docify_history', JSON.stringify(updated));
      } catch (err) {
        console.error("Local storage update failed:", err);
      }
      return updated;
    });
    
    // Auto populate a greeting message from Docify
    const welcomeMsg: Message = {
      id: "welcome_" + Date.now(),
      role: "assistant",
      text: `### Unlocked: **${doc.name}**\n\nI have finished scanning your study notes and extracted **${doc.topics.length} core course subjects**.\n\nYou can now:\n1. Choose any concept concept chip in the left panel to trigger pre-exam revision notes.\n2. Ask any specific question here in plain English.\n3. Segment target answers to match typical exam grading metrics (**2-Mark**, **5-Mark**, or **13-Mark** essay scopes).`,
    };
    setMessages([welcomeMsg]);
  };

  const handleSelectHistoryDoc = (doc: DocumentState) => {
    setCurrentDoc(doc);
    showToast(`Restored "${doc.name}" from your study history.`, 'success');
    
    const welcomeMsg: Message = {
      id: "welcome_" + Date.now(),
      role: "assistant",
      text: `### Restored Course: **${doc.name}**\n\nRetrieved core topics dynamically from history. Ready for mock exam preparation, custom revision cards, or detailed questions!`,
    };
    setMessages([welcomeMsg]);
  };

  const handleClearHistory = () => {
    setDocHistory([]);
    try {
      localStorage.removeItem('docify_history');
    } catch {}
    showToast('Cleared your PDF history successfully.', 'info');
  };

  const toggleTheme = () => {
    const nextDark = !isDark;
    setIsDark(nextDark);
    try {
      localStorage.setItem('docify_theme', nextDark ? 'dark' : 'light');
    } catch {}
    showToast(nextDark ? 'Dark mode enabled' : 'Light mode enabled', 'info');
  };

  const handleSelectTopicPrompt = (topic: string) => {
    // Fill the user input or auto run a prompt
    const constructedPrompt = `Explain the concept: "${topic}"`;
    handleSendMessage(constructedPrompt, selectedMarkLevel);
  };

  // Triggers streaming notes generation for revision modal
  const handleGenerateRevisionSheet = async (topic: string) => {
    if (!currentDoc) {
      showToast('Please upload a PDF document first.', 'error');
      return;
    }

    setRevisionSheet({
      topic,
      markdown: '',
      isStreaming: true,
      isOpen: true,
    });

    try {
      const response = await fetch('/api/revision-sheet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic,
          documentId: currentDoc.id,
        })
      });

      if (!response.ok) {
        throw new Error('Revision compilation engine failed.');
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      if (!reader) return;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const rawText = decoder.decode(value, { stream: true });
        const lines = rawText.split('\n\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.substring(6));
              if (data.type === 'content' && data.text) {
                setRevisionSheet(prev => ({
                  ...prev,
                  markdown: prev.markdown + data.text,
                }));
              } else if (data.type === 'error') {
                showToast(data.message, 'error');
              }
            } catch (e) {
              // Ignore boundary parser noise
            }
          }
        }
      }

      setRevisionSheet(prev => ({ ...prev, isStreaming: false }));
      showToast('Revision Note Sheet generated successfully!', 'success');

    } catch (error: any) {
      console.error(error);
      showToast(error.message || 'Failed to trigger revision notes creation.', 'error');
      setRevisionSheet(prev => ({ ...prev, isStreaming: false }));
    }
  };

  // Triggers streaming Q&A
  const handleSendMessage = async (text: string, markLevel: 'Auto' | '2-mark' | '5-mark' | '13-mark') => {
    const userMsgId = "user_" + Date.now();
    const assistantMsgId = "assistant_" + Date.now();

    const userMsg: Message = {
      id: userMsgId,
      role: 'user',
      text,
    };

    setMessages(prev => [...prev, userMsg]);
    setIsStreaming(true);

    const streamMessagePlaceholder: Message = {
      id: assistantMsgId,
      role: 'assistant',
      text: '',
      markLevel: markLevel === 'Auto' ? undefined : markLevel,
      isStreaming: true,
    };

    setMessages(prev => [...prev, streamMessagePlaceholder]);

    try {
      const response = await fetch('/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: text,
          markLevel,
          documentId: currentDoc?.id || null,
        }),
      });

      if (!response.ok) {
        const errJson = await response.json().catch(() => ({}));
        throw new Error(errJson.error || 'Failed to get academic response.');
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      if (!reader) return;

      let partialResponse = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const textBuffer = decoder.decode(value, { stream: true });
        const events = textBuffer.split('\n\n');

        for (const event of events) {
          if (event.startsWith('data: ')) {
            try {
              const rawJSON = event.substring(6).trim();
              const parsed = JSON.parse(rawJSON);

              if (parsed.type === 'metadata') {
                // Set the dynamically resolved markLevel (especially if 'Auto')
                setMessages(prev => prev.map(msg => 
                  msg.id === assistantMsgId 
                    ? { ...msg, markLevel: parsed.markLevel } 
                    : msg
                ));
              } else if (parsed.type === 'content') {
                partialResponse += parsed.text;
                setMessages(prev => prev.map(msg => 
                  msg.id === assistantMsgId 
                    ? { ...msg, text: partialResponse } 
                    : msg
                ));
              } else if (parsed.type === 'error') {
                throw new Error(parsed.message);
              }
            } catch (err) {
              // Suppress boundary chunk parse anomalies
            }
          }
        }
      }

      // Finalize message status
      setMessages(prev => prev.map(msg => 
        msg.id === assistantMsgId 
          ? { ...msg, isStreaming: false } 
          : msg
      ));

    } catch (err: any) {
      console.error(err);
      setMessages(prev => prev.map(msg => 
        msg.id === assistantMsgId 
          ? { 
              ...msg, 
              text: `⚠️ **Study Assistant Error:**\n\n${err.message || "I encountered an anomaly compiling this answer. Ensure that your Google AI Studio API Keys are registered correctly inside Settings."}`, 
              isStreaming: false 
            } 
          : msg
      ));
    } finally {
      setIsStreaming(false);
    }
  };

  return (
    <div className={isDark ? "dark" : ""}>
      <div className="bg-slate-100/50 dark:bg-slate-950 min-h-screen text-slate-800 dark:text-slate-100 font-sans antialiased flex flex-col selection:bg-teal-55/70 dark:selection:bg-teal-900/40 relative">
        
        {/* Toast Alert Popup */}
        {toast && (
          <div id="toast-notify" className="fixed top-5 right-5 z-50 animate-bounce max-w-sm">
            <div className={`p-4 rounded-xl shadow-lg border text-xs font-semibold flex items-center gap-2.5 ${
              toast.type === 'success' 
                ? 'bg-emerald-50 text-emerald-800 border-emerald-150 dark:bg-emerald-950/90 dark:text-emerald-200 dark:border-emerald-900' 
                : toast.type === 'error' 
                ? 'bg-red-50 text-red-800 border-red-150 dark:bg-red-950/90 dark:text-red-200 dark:border-red-900' 
                : 'bg-indigo-50 text-indigo-800 border-indigo-150 dark:bg-indigo-950/90 dark:text-indigo-200 dark:border-indigo-900'
            }`}>
              <Bookmark className="w-4 h-4 shrink-0 animate-pulse" />
              <span>{toast.message}</span>
            </div>
          </div>
        )}

        {/* Global Brand Navigation Header */}
        <header className="bg-white dark:bg-slate-900 border-b border-slate-200/80 dark:border-slate-800 sticky top-0 z-40 shrink-0">
          <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
            
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 bg-teal-600 rounded-xl flex items-center justify-center shadow-sm">
                <GraduationCap className="w-5 h-5 text-white" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-lg font-black tracking-tight text-slate-800 dark:text-white uppercase">Docify</span>
                  <span className="text-[9px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-black px-2 py-0.5 rounded-full uppercase tracking-wider">Academic PRO</span>
                </div>
                <p className="text-[11px] text-slate-400 dark:text-slate-500 font-medium">Exam-pattern structured note answers</p>
              </div>
            </div>

            <div className="flex items-center gap-3 sm:gap-5">
              {/* Keyword Highlighter Toggle */}
              <button
                onClick={toggleHighlighter}
                title={highlighterActive ? "Disable Key Word Highlighter" : "Enable Key Word Highlighter"}
                type="button"
                className={`p-2 border rounded-xl transition duration-150 cursor-pointer shadow-sm flex items-center justify-center ${
                  highlighterActive
                    ? 'bg-amber-100 hover:bg-amber-200 dark:bg-yellow-950/40 dark:hover:bg-yellow-900/30 border-amber-300 dark:border-yellow-700 text-amber-800 dark:text-yellow-200'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400'
                }`}
              >
                <Highlighter className="w-4.5 h-4.5" />
              </button>

              {/* Dynamic Theme Switcher Toggle */}
              <button
                onClick={toggleTheme}
                title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
                type="button"
                className="p-2 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-xl transition duration-150 cursor-pointer shadow-sm bg-white dark:bg-slate-900"
              >
                {isDark ? (
                  <Sun className="w-4.5 h-4.5 text-amber-500 animate-pulse" />
                ) : (
                  <Moon className="w-4.5 h-4.5 text-indigo-600" />
                )}
              </button>

              <div className="hidden sm:flex items-center gap-6">
                <div className="text-right">
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">Tutor: <strong className="font-bold text-teal-600 dark:text-teal-400">Gemini 3.5 AI</strong></p>
                  <p className="text-[10px] text-slate-400 dark:text-slate-500">Topic compiler & logic flow handy</p>
                </div>
                
                {/* Direct Quick Reset Trigger */}
                <button
                  id="global-reset-btn"
                  onClick={() => {
                    setCurrentDoc(null);
                    setMessages([]);
                    showToast("Workspace wiped completely. Ready for a new course!", "info");
                  }}
                  title="Reset workspace"
                  className="px-3.5 py-1.5 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 text-xs font-semibold rounded-lg transition shrink-0 cursor-pointer bg-white dark:bg-slate-900"
                >
                  Reset Guide
                </button>
              </div>
            </div>

          </div>
        </header>

        {/* Two Panel Main Grid Workspace Layout */}
        <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-0 overflow-hidden">
          
          {/* Left Hand: Upload and concept extractor */}
          <section className="lg:col-span-5 xl:col-span-4 h-full min-h-[250px] lg:min-h-0">
            <UploadPanel 
              currentDoc={currentDoc} 
              onDocUploaded={handleDocUploaded}
              onSelectTopic={handleSelectTopicPrompt}
              onGenerateSheet={handleGenerateRevisionSheet}
              historyDocs={docHistory}
              onSelectHistoryDoc={handleSelectHistoryDoc}
              onClearHistory={handleClearHistory}
            />
          </section>

          {/* Right Hand: Academic Explainer Chat */}
          <section className="lg:col-span-7 xl:col-span-8 h-full flex flex-col min-h-[400px] lg:min-h-0">
            <ChatPanel 
              messages={messages}
              currentDoc={currentDoc}
              onSendMessage={handleSendMessage}
              isStreaming={isStreaming || revisionSheet.isStreaming}
              selectedMarkLevel={selectedMarkLevel}
              setSelectedMarkLevel={setSelectedMarkLevel}
              highlighterActive={highlighterActive}
            />
          </section>

        </main>

        {/* Full-Screen pre-exam Revision Sheet Portal overlay */}
        <RevisionSheetModal
          sheet={revisionSheet}
          onClose={() => setRevisionSheet(prev => ({ ...prev, isOpen: false }))}
          onGenerateCustom={handleGenerateRevisionSheet}
          highlighterActive={highlighterActive}
          onToggleHighlighter={toggleHighlighter}
        />

      </div>
    </div>
  );
}
