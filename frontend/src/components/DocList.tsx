import { FileText, Trash2, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import clsx from 'clsx';
import type { DocumentItem } from '../types';

interface DocListProps {
  documents: DocumentItem[];
  selectedIds: string[];
  onToggleSelect: (id: string) => void;
  onDelete: (id: string) => void;
  selectable?: boolean;
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

const statusConfig = {
  ready: { icon: CheckCircle2, color: 'text-emerald-500', label: 'Ready' },
  processing: { icon: Loader2, color: 'text-amber-500', label: 'Processing' },
  failed: { icon: AlertCircle, color: 'text-red-400', label: 'Failed' },
};

export function DocList({ documents, selectedIds, onToggleSelect, onDelete, selectable = true }: DocListProps) {
  if (documents.length === 0) {
    return (
      <div className="text-center px-3 py-10 text-[#98a49a]">
        <FileText className="w-7 h-7 mx-auto mb-3 opacity-60" />
        <p className="text-sm text-[#687a6c]">Your library is empty</p>
        <p className="text-xs mt-1">Upload a document to get started.</p>
      </div>
    );
  }

  return (
    <div className="space-y-1">
      {documents.map((doc) => {
        const status = statusConfig[doc.status];
        const StatusIcon = status.icon;
        const isSelected = selectedIds.includes(doc.id);

        return (
          <div
            key={doc.id}
            className={clsx(
              'group flex items-center gap-3 p-2.5 rounded-lg transition-colors',
              isSelected
                ? 'bg-[#eaf2ea]'
                : 'hover:bg-[#f0f4ef]'
            )}
          >
            <button type="button" disabled={!selectable || doc.status !== 'ready'} onClick={() => onToggleSelect(doc.id)} aria-pressed={selectable ? isSelected : undefined} aria-label={selectable ? `${isSelected ? 'Deselect' : 'Select'} ${doc.filename}` : undefined} className="flex min-w-0 flex-1 items-center gap-3 text-left disabled:cursor-default">
              <span className="w-9 h-10 flex items-center justify-center rounded-md bg-[#f7eee6] text-[#bd8058] shrink-0"><FileText className="w-[18px] h-[18px]" /></span>
              <span className="flex-1 min-w-0">
                <span className="block text-[13px] font-medium text-[#455249] truncate">{doc.filename}</span>
                <span className="block text-[11px] text-[#98a39a] mt-1 truncate">{formatSize(doc.file_size)} · {formatDate(doc.created_at)}</span>
              </span>
            </button>

            <div className="flex items-center gap-2 flex-shrink-0">
              <StatusIcon
                className={clsx(
                  'w-3.5 h-3.5',
                  status.color,
                  doc.status === 'processing' && 'animate-spin'
                )}
                aria-label={status.label}
              />
              <button
                aria-label={`Delete ${doc.filename}`}
                title={`Delete ${doc.filename}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(doc.id);
                }}
                className="p-1.5 rounded-md text-[#a6b0a7] hover:text-red-500 hover:bg-red-50 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
