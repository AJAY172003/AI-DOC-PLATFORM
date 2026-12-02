import clsx from 'clsx';
import { FileText } from 'lucide-react';
import type { DocumentItem } from '../types';
import { FileUploader } from './FileUploader';
import { DocList } from './DocList';

interface DocumentShelfProps {
  documents: DocumentItem[];
  uploading: boolean;
  selectedIds: string[];
  onUpload: (file: File) => Promise<any>;
  onToggleSelect: (id: string) => void;
  onClearSelection: () => void;
  onDelete: (id: string) => void;
  className?: string;
}

export function DocumentShelf({
  documents,
  uploading,
  selectedIds,
  onUpload,
  onToggleSelect,
  onClearSelection,
  onDelete,
  className,
}: DocumentShelfProps) {
  return (
    <aside className={clsx('flex flex-col bg-ink-50/70', className)}>
      <div className="border-b border-ink-100 p-4 sm:p-5">
        <div className="flex items-center gap-2 mb-3">
          <span className="w-7 h-7 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
            <FileText className="w-3.5 h-3.5" />
          </span>
          <div>
            <h2 className="font-display text-lg leading-none text-ink-800">Documents</h2>
            <p className="text-[11px] text-ink-400 mt-1">Upload and choose your sources</p>
          </div>
        </div>
        <FileUploader onUpload={onUpload} uploading={uploading} />
      </div>

      <div className="flex-1 overflow-y-auto p-4 sm:p-5">
        {selectedIds.length > 0 && (
          <div className="flex items-center justify-between gap-3 mb-3 px-1">
            <span className="text-xs text-amber-600 font-medium">
              {selectedIds.length} source{selectedIds.length === 1 ? '' : 's'} selected
            </span>
            <button
              onClick={onClearSelection}
              className="text-xs text-ink-500 hover:text-ink-800 underline underline-offset-2"
            >
              Clear
            </button>
          </div>
        )}
        <DocList
          documents={documents}
          selectedIds={selectedIds}
          onToggleSelect={onToggleSelect}
          onDelete={onDelete}
        />
      </div>
    </aside>
  );
}
