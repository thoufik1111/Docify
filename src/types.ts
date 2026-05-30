export interface Message {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  markLevel?: '2-mark' | '5-mark' | '13-mark' | 'Auto';
  isStreaming?: boolean;
}

export interface DocumentState {
  id: string;
  name: string;
  totalChunks: number;
  topics: string[];
}

export interface RevisionSheetState {
  topic: string;
  markdown: string;
  isStreaming: boolean;
  isOpen: boolean;
}
