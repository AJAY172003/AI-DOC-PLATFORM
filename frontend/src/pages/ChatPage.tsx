import { useState } from 'react';
import { PanelLeftOpen, X } from 'lucide-react';
import { ChatWindow } from '../components/ChatWindow';
import { DocumentShelf } from '../components/DocumentShelf';
import { useChat } from '../hooks/useChat';
import { useDocuments } from '../hooks/useDocuments';

export function ChatPage() {
  const { messages, loading, send } = useChat();
  const { documents, uploading, upload, remove } = useDocuments();
  const [selectedDocIds, setSelectedDocIds] = useState<string[]>([]);
  const [documentsOpen, setDocumentsOpen] = useState(false);

  const toggleSelect = (id: string) => {
    setSelectedDocIds((prev) =>
      prev.includes(id) ? prev.filter((d) => d !== id) : [...prev, id]
    );
  };

  const handleSend = (question: string) => {
    send(question, selectedDocIds.length > 0 ? selectedDocIds : undefined);
  };

  return (
    <div className="relative flex h-full gap-0">
      {/* Sidebar — documents */}
      <DocumentShelf
        className="hidden md:flex md:w-80 md:flex-shrink-0 border-r border-ink-100"
        documents={documents}
        uploading={uploading}
        selectedIds={selectedDocIds}
        onUpload={upload}
        onToggleSelect={toggleSelect}
        onClearSelection={() => setSelectedDocIds([])}
        onDelete={remove}
      />

      {/* Main chat area */}
      <div className="flex-1 flex flex-col min-w-0">
        <div className="md:hidden flex items-center justify-between h-11 px-4 border-b border-ink-100 bg-white">
          <p className="text-sm font-medium text-ink-700">Ask your documents</p>
          <button onClick={() => setDocumentsOpen(true)} className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 bg-amber-50 rounded-lg px-2.5 py-1.5">
            <PanelLeftOpen className="w-3.5 h-3.5" /> Documents
          </button>
        </div>
        <div className="flex-1 min-h-0"><ChatWindow messages={messages} loading={loading} onSend={handleSend} readyCount={documents.filter((doc) => doc.status === 'ready').length} selectedCount={selectedDocIds.length} /></div>
      </div>

      {documentsOpen && (
        <div className="fixed inset-x-0 top-16 bottom-16 z-30 flex md:hidden">
          <button aria-label="Close documents" onClick={() => setDocumentsOpen(false)} className="absolute inset-0 bg-ink-900/20 backdrop-blur-[1px]" />
          <div className="relative w-[min(22rem,calc(100%-2rem))] h-full bg-white shadow-2xl animate-slide-up">
            <button aria-label="Close documents" onClick={() => setDocumentsOpen(false)} className="absolute top-3 right-3 z-10 p-2 rounded-lg bg-white text-ink-500 shadow-sm border border-ink-100"><X className="w-4 h-4" /></button>
            <DocumentShelf className="h-full" documents={documents} uploading={uploading} selectedIds={selectedDocIds} onUpload={upload} onToggleSelect={toggleSelect} onClearSelection={() => setSelectedDocIds([])} onDelete={remove} />
          </div>
        </div>
      )}
    </div>
  );
}
