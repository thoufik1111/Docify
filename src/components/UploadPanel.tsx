import React, { useState, useRef } from 'react';
import { UploadCloud, CheckCircle, Brain, RefreshCw, Layers, FileText, History, Trash2 } from 'lucide-react';
import { DocumentState } from '../types.js';
import TopicChip from './TopicChip.js';

interface UploadPanelProps {
  currentDoc: DocumentState | null;
  onDocUploaded: (doc: DocumentState) => void;
  onSelectTopic: (topic: string) => void;
  onGenerateSheet: (topic: string) => void;
  historyDocs?: DocumentState[];
  onSelectHistoryDoc?: (doc: DocumentState) => void;
  onClearHistory?: () => void;
}

export default function UploadPanel({
  currentDoc,
  onDocUploaded,
  onSelectTopic,
  onGenerateSheet,
  historyDocs = [],
  onSelectHistoryDoc,
  onClearHistory,
}: UploadPanelProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorStatus, setErrorStatus] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Handle file import and parsing
  const handleFileProcess = async (file: File) => {
    if (!file) return;
    if (file.type !== 'application/pdf') {
      setErrorStatus('Only standardized PDF documents (.pdf) are supported.');
      return;
    }

    setIsProcessing(true);
    setErrorStatus(null);

    try {
      console.log(`Starting file transfer: ${file.name}, Size: ${file.size} bytes`);
      
      const response = await fetch('/api/upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/pdf',
          'X-File-Name': encodeURIComponent(file.name),
        },
        body: file,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to analyze the PDF document.');
      }

      const docResult: DocumentState = await response.json();
      onDocUploaded(docResult);
    } catch (err: any) {
      console.error('Upload fail:', err);
      setErrorStatus(err.message || 'An error occurred during text extraction. Please try another PDF.');
    } finally {
      setIsProcessing(false);
    }
  };

  // Drag and Drop triggers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      handleFileProcess(files[0]);
    }
  };

  const handleFileSelectionChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFileProcess(files[0]);
    }
  };

  const triggerInputSelection = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="flex flex-col gap-5 p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm h-full max-h-[85vh] lg:max-h-full overflow-y-auto w-full">
      
      {/* Upload/Picker Box */}
      <div>
        <h2 className="text-xs font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-3">
          1. Upload Academic Notes
        </h2>

        <div
          id="dropzone-area"
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={triggerInputSelection}
          className={`relative border-2 border-dashed rounded-xl p-5 text-center transition-all duration-200 cursor-pointer flex flex-col items-center justify-center min-h-[140px] ${
            isDragging 
              ? 'border-teal-500 bg-teal-50/20 dark:bg-teal-950/20 shadow-md scale-[0.99]' 
              : 'border-slate-200 dark:border-slate-800 hover:border-slate-350 dark:hover:border-slate-700 hover:bg-slate-50/50 dark:hover:bg-slate-950/40'
          }`}
        >
          <input
            id="pdf-file-selector"
            type="file"
            ref={fileInputRef}
            onChange={handleFileSelectionChange}
            accept=".pdf"
            className="hidden"
          />

          {isProcessing ? (
            <div className="flex flex-col items-center gap-2.5">
              <RefreshCw className="w-9 h-9 text-teal-600 dark:text-teal-400 animate-spin" />
              <div>
                <p className="text-xs font-bold text-slate-700 dark:text-slate-200">Extracting Document Text...</p>
                <p className="text-[11px] text-slate-450 dark:text-slate-400 mt-0.5">Chunking and AI parsing in progress</p>
              </div>
            </div>
          ) : currentDoc ? (
            <div className="flex flex-col items-center gap-1.5">
              <div className="w-8 h-8 bg-emerald-100 dark:bg-emerald-950/50 rounded-full flex items-center justify-center">
                <CheckCircle className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div className="max-w-full">
                <p className="text-xs font-bold text-slate-800 dark:text-white truncate px-2 text-center" title={currentDoc.name}>
                  {currentDoc.name}
                </p>
                <div className="flex items-center justify-center gap-3 mt-1 text-[10px] text-slate-500">
                  <span className="flex items-center gap-1">
                    <Layers className="w-3.5 h-3.5" />
                    {currentDoc.totalChunks} Chunks
                  </span>
                </div>
              </div>
              <p className="text-[9px] text-teal-600 dark:text-teal-400 font-semibold bg-teal-50 dark:bg-teal-950/50 px-20 py-0.5 mt-1.5 rounded text-center">
                Click or drag another PDF here
              </p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <div className="w-10 h-10 bg-slate-50 dark:bg-slate-950 text-slate-400 rounded-full flex items-center justify-center group-hover:bg-teal-50 dark:group-hover:bg-teal-950 group-hover:text-teal-500 transition-colors">
                <UploadCloud className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">Drag & Drop PDF or Browse</p>
                <p className="text-[10px] text-slate-450 dark:text-slate-500 mt-1 max-w-[200px] leading-snug mx-auto">Upload notes or textbook PDF up to 30MB</p>
              </div>
            </div>
          )}
        </div>

        {errorStatus && (
          <p className="text-xs text-red-600 mt-2 bg-red-50 dark:bg-red-950/40 p-2 border border-red-150 dark:border-red-900 rounded-lg">
            {errorStatus}
          </p>
        )}
      </div>

      {/* History listing of uploaded course materials */}
      {historyDocs && historyDocs.length > 0 && (
        <div className="border-t border-slate-100 dark:border-slate-800 pt-4 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <h3 className="text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500 flex items-center gap-1.5">
              <History className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-400" />
              Course History
            </h3>
            {onClearHistory && (
              <button
                onClick={onClearHistory}
                className="text-[10px] text-red-500 hover:text-red-600 font-bold transition flex items-center gap-1 cursor-pointer"
                title="Wipe study records"
              >
                <Trash2 className="w-3 h-3" />
                Clear
              </button>
            )}
          </div>
          
          <div className="flex flex-col gap-1 max-h-[140px] overflow-y-auto pr-1">
            {historyDocs.map((historyDoc) => {
              const isSelected = currentDoc?.id === historyDoc.id;
              return (
                <button
                  key={historyDoc.id}
                  onClick={() => onSelectHistoryDoc && onSelectHistoryDoc(historyDoc)}
                  className={`w-full text-left p-2 rounded-xl border text-xs flex items-center justify-between transition cursor-pointer gap-2 ${
                    isSelected
                      ? 'bg-teal-50/60 border-teal-200 dark:bg-teal-950/30 dark:border-teal-900 text-teal-800 dark:text-teal-300 font-semibold'
                      : 'bg-slate-50/50 dark:bg-slate-950/50 border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-350 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  <span className="truncate max-w-[75%] flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    {historyDoc.name}
                  </span>
                  <span className="text-[10px] text-slate-400 dark:text-slate-500 shrink-0">
                    {historyDoc.topics.length} topics
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Selected Material Summary Section */}
      {currentDoc && (
        <div className="flex flex-col gap-4 pt-4 border-t border-slate-100 dark:border-slate-800 animate-fade-in sm:min-h-0">
          <div>
            <h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center gap-1.5 mb-1.5">
              <Brain className="w-4 h-4 text-teal-600" />
              2. Detected Study Subjects
            </h3>
            <p className="text-[11px] text-slate-450 dark:text-slate-400 mb-2.5">
              AI scanned your notes and extracted these core themes. Click a chip below to trigger structured exam explanation streams.
            </p>
            
            <div className="flex flex-wrap gap-2 max-h-[160px] overflow-y-auto pr-1">
              {currentDoc.topics.map((topic, i) => (
                <TopicChip 
                  key={i} 
                  topic={topic} 
                  onClick={onSelectTopic} 
                  onGenerateSheet={onGenerateSheet}
                />
              ))}
            </div>
          </div>

          <div className="bg-slate-50/50 dark:bg-slate-950/40 p-4 border border-slate-200 dark:border-slate-800 rounded-xl">
            <h4 className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 mb-1">
              <Layers className="w-4 h-4 text-teal-500 dark:text-teal-400" />
              Revision Sheets
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-450 leading-normal mb-2.5">
              Instantly compile a pre-exam study sheet with formulas, logical flowcharts, standard questions, and practical mnemonic hooks.
            </p>
            <button
              id="btn-gen-general-sheet"
              onClick={() => onGenerateSheet(currentDoc?.topics[0] || "General Overview")}
              className="w-full text-center py-2 bg-teal-600 hover:bg-teal-700 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-xs font-bold rounded-xl transition duration-200 cursor-pointer shadow-sm hover:shadow-md"
            >
              Generate Prep Sheet for "{currentDoc?.topics[0] || "Main Topic"}"
            </button>
          </div>
        </div>
      )}

      {/* Default Prompt Zone */}
      {!currentDoc && (
        <div className="flex-1 flex flex-col items-center justify-center text-center p-5 bg-slate-50/40 dark:bg-slate-950/40 rounded-2xl border border-slate-200 dark:border-slate-800 min-h-[140px]">
          <Brain className="w-9 h-9 text-slate-400 dark:text-slate-500 stroke-[1.5] mb-2" />
          <p className="text-[11px] font-medium text-slate-450 dark:text-slate-500 leading-normal max-w-[200px]">
            Please upload a lecture note or textbook PDF to isolate specific exam topics.
          </p>
        </div>
      )}

    </div>
  );
}
