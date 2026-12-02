import { useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, FileText, Loader2 } from 'lucide-react';
import clsx from 'clsx';

interface FileUploaderProps {
  onUpload: (file: File) => Promise<any>;
  uploading: boolean;
}

export function FileUploader({ onUpload, uploading }: FileUploaderProps) {
  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      if (acceptedFiles.length > 0) {
        onUpload(acceptedFiles[0]);
      }
    },
    [onUpload]
  );

  const { getRootProps, getInputProps, isDragActive, fileRejections } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'text/plain': ['.txt'],
    },
    maxFiles: 1,
    maxSize: 10 * 1024 * 1024,
    disabled: uploading,
  });

  return (
    <div>
    <div
      {...getRootProps()}
      className={clsx(
        'relative border border-dashed rounded-lg p-4 transition-colors cursor-pointer group bg-white',
        isDragActive
          ? 'border-[#80a388] bg-[#f4f8f3]'
          : 'border-[#d5dfd5] hover:border-[#91aa95] hover:bg-[#f8fbf7]',
        uploading && 'pointer-events-none opacity-60'
      )}
    >
      <input {...getInputProps()} />

      <div className="flex items-center gap-3 text-left">
        {uploading ? (
          <Loader2 className="w-5 h-5 text-[#6f9278] animate-spin shrink-0" />
        ) : isDragActive ? (
          <FileText className="w-5 h-5 text-[#6f9278] animate-pulse-soft shrink-0" />
        ) : (
          <span className="w-9 h-9 rounded-md bg-[#eff5ef] text-[#678b70] flex items-center justify-center shrink-0"><Upload className="w-4 h-4" /></span>
        )}

        <div>
          <p className="text-sm font-medium text-[#516957]">
            {uploading
              ? 'Processing document...'
              : isDragActive
              ? 'Drop it here'
              : 'Upload a document'}
          </p>
          <p className="text-[11px] text-[#929d94] mt-1">PDF, DOCX or TXT · up to 10 MB</p>
        </div>
      </div>
    </div>
    {fileRejections.length > 0 && <p role="alert" className="text-xs text-red-600 mt-2">Choose a PDF, DOCX or TXT file up to 10 MB.</p>}
    </div>
  );
}
