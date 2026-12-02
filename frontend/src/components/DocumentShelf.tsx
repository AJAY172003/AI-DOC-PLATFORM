import clsx from 'clsx';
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
    <aside className={clsx('flex flex-col bg-[#fbfcfa]', className)}>
      <div className="p-5 pb-4">
        <p className="text-[10px] font-bold tracking-[0.14em] text-[#9aa59b] uppercase mb-3">Your workspace</p>
        <h2 className="text-[17px] font-semibold text-[#303d34] tracking-tight">Document library</h2>
        <p className="text-xs leading-relaxed text-[#87928a] mt-1 mb-4">Add files to ask questions and find insights.</p>
        <FileUploader onUpload={onUpload} uploading={uploading} />
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto px-3 pb-5">
        <div className="flex items-center justify-between px-2 pt-3 pb-2 border-t border-[#edf0eb]">
          <span className="text-[10px] font-bold tracking-[0.12em] uppercase text-[#9aa59b]">Your files</span>
          <span className="text-xs text-[#99a49b]">{documents.length}</span>
        </div>
        {selectedIds.length > 0 && (
          <div className="flex items-center justify-between gap-3 mb-3 px-1">
            <span className="text-xs text-[#55765e] font-medium">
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
      <div className="px-5 py-3 border-t border-[#edf0eb] text-[11px] leading-relaxed text-[#9aa59b]">{selectedIds.length ? 'Searching your selected files' : 'Searching all ready documents'}</div>
    </aside>
  );
}
