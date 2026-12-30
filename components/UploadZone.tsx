'use client';

import {
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type KeyboardEvent,
} from 'react';
import {
  AlertCircle,
  FileArchive,
  FileAudio,
  FileImage,
  FileText,
  FileVideo,
  File as FileIcon,
  HardDrive,
  Upload,
  X,
} from 'lucide-react';
import {
  ACCEPT_ATTRIBUTE,
  MAX_FILE_SIZE_LABEL,
  SUPPORTED_FORMAT_GROUPS,
} from '@/lib/constants';
import {
  formatBytes,
  formatFriendlyContentType,
  getFileCategory,
  normalizeMimeType,
  validateFileForUpload,
  type FileCategory,
} from '@/lib/utils';

interface UploadZoneProps {
  selectedFile: File | null;
  onFileSelect: (file: File | null) => void;
  onUpload: () => void;
  disabled?: boolean;
  validationError: string | null;
  onValidationError: (error: string | null) => void;
}

function CategoryIcon({ category }: { category: FileCategory }) {
  const iconClass = 'h-5 w-5';
  switch (category) {
    case 'archive':
      return <FileArchive className={`${iconClass} text-amber-400`} aria-hidden="true" />;
    case 'document':
      return <FileText className={`${iconClass} text-rose-400`} aria-hidden="true" />;
    case 'video':
      return <FileVideo className={`${iconClass} text-purple-400`} aria-hidden="true" />;
    case 'image':
      return <FileImage className={`${iconClass} text-emerald-400`} aria-hidden="true" />;
    case 'audio':
      return <FileAudio className={`${iconClass} text-sky-400`} aria-hidden="true" />;
    default:
      return <FileIcon className={`${iconClass} text-zinc-400`} aria-hidden="true" />;
  }
}

export function UploadZone({
  selectedFile,
  onFileSelect,
  onUpload,
  disabled = false,
  validationError,
  onValidationError,
}: UploadZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const dragDepthRef = useRef(0);

  function processIncomingFile(file: File | undefined) {
    if (!file || disabled) return;

    const result = validateFileForUpload(file);
    if (!result.valid) {
      onFileSelect(null);
      onValidationError(result.error ?? 'Invalid file selected.');
      return;
    }

    onValidationError(null);
    onFileSelect(file);
  }

  function handleInputChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Reset input value so selecting the same file again still triggers onChange
    event.target.value = '';
    if (file) {
      processIncomingFile(file);
    }
  }

  function handleDragEnter(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    if (disabled) return;
    dragDepthRef.current += 1;
    setIsDragging(true);
  }

  function handleDragOver(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    if (disabled) return;
    event.dataTransfer.dropEffect = 'copy';
  }

  function handleDragLeave(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsDragging(false);
    }
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    dragDepthRef.current = 0;
    setIsDragging(false);
    if (disabled) return;

    const files = event.dataTransfer.files;
    if (!files || files.length === 0) return;

    if (files.length > 1) {
      onValidationError(
        'Only one file can be uploaded at a time. Please drop a single file.',
      );
      return;
    }

    processIncomingFile(files[0]);
  }

  function openPicker() {
    if (disabled) return;
    inputRef.current?.click();
  }

  function handleZoneKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (disabled) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      openPicker();
    }
  }

  const selectedCategory = selectedFile
    ? getFileCategory(selectedFile.type, selectedFile.name)
    : 'file';

  const selectedMime = selectedFile
    ? normalizeMimeType(selectedFile.name, selectedFile.type)
    : '';

  return (
    <div className="space-y-5">
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT_ATTRIBUTE}
        onChange={handleInputChange}
        disabled={disabled}
        className="sr-only"
        aria-label="Choose a file to upload"
      />

      {!selectedFile ? (
        <div
          role="button"
          tabIndex={disabled ? -1 : 0}
          aria-disabled={disabled}
          onClick={openPicker}
          onKeyDown={handleZoneKeyDown}
          onDragEnter={handleDragEnter}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={[
            'group relative flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed px-6 py-14 text-center transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500/40 sm:px-10 sm:py-16',
            isDragging
              ? 'border-blue-400 bg-blue-500/[0.08] ring-4 ring-blue-500/10'
              : 'border-zinc-700/80 bg-zinc-950/40 hover:border-zinc-500/80 hover:bg-zinc-900/50',
            disabled ? 'cursor-not-allowed opacity-60' : '',
          ].join(' ')}
        >
          <div
            className={[
              'mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border transition-all duration-200',
              isDragging
                ? 'scale-105 border-blue-400/50 bg-blue-500/20 text-blue-300'
                : 'border-zinc-800 bg-zinc-900 text-zinc-300 group-hover:border-zinc-700 group-hover:text-zinc-100',
            ].join(' ')}
          >
            <Upload className="h-6 w-6" aria-hidden="true" />
          </div>

          <p className="text-base font-medium text-zinc-100">
            {isDragging ? 'Drop your file here' : 'Drag and drop your file here'}
          </p>
          <p className="mt-1.5 text-sm text-zinc-400">
            or{' '}
            <span className="font-medium text-blue-400 underline decoration-blue-400/40 underline-offset-4 group-hover:text-blue-300">
              browse from your computer
            </span>
          </p>

          <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/80 px-3.5 py-1.5 text-xs text-zinc-400">
            <HardDrive className="h-3.5 w-3.5 text-zinc-500" aria-hidden="true" />
            <span>Maximum file size:</span>
            <span className="font-mono font-medium text-zinc-200">
              {MAX_FILE_SIZE_LABEL}
            </span>
            <span className="text-zinc-700">•</span>
            <span>One file at a time</span>
          </div>
        </div>
      ) : (
        <div
          onDragEnter={handleDragEnter}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={[
            'rounded-2xl border p-5 transition-colors sm:p-6',
            isDragging
              ? 'border-blue-400 bg-blue-500/[0.06]'
              : 'border-zinc-800 bg-zinc-950/60',
          ].join(' ')}
        >
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900">
              <CategoryIcon category={selectedCategory} />
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-zinc-100" title={selectedFile.name}>
                {selectedFile.name}
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-zinc-400">
                <span className="font-mono text-zinc-300">
                  {formatBytes(selectedFile.size)}
                </span>
                <span className="text-zinc-700">•</span>
                <span className="truncate">
                  {formatFriendlyContentType(selectedMime, selectedFile.name)}
                </span>
              </div>
            </div>

            {!disabled && (
              <button
                type="button"
                onClick={() => {
                  onFileSelect(null);
                  onValidationError(null);
                }}
                aria-label="Remove selected file"
                className="rounded-lg p-1.5 text-zinc-500 transition-colors hover:bg-zinc-800 hover:text-zinc-200 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="mt-5 flex flex-col-reverse gap-2.5 border-t border-zinc-800/80 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={openPicker}
              disabled={disabled}
              className="rounded-xl border border-zinc-800 bg-zinc-900/80 px-4 py-2.5 text-sm font-medium text-zinc-300 transition-colors hover:border-zinc-700 hover:bg-zinc-800 hover:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Change File
            </button>

            <button
              type="button"
              onClick={onUpload}
              disabled={disabled}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-950/40 transition-all hover:bg-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-400/60 focus:ring-offset-2 focus:ring-offset-[#111114] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              <span>Upload & Generate Link</span>
            </button>
          </div>
        </div>
      )}

      {validationError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-red-500/25 bg-red-500/10 px-4 py-3 text-sm text-red-300"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-red-400"
            aria-hidden="true"
          />
          <span>{validationError}</span>
        </div>
      )}

      {/* Supported formats strip */}
      <div className="rounded-xl border border-zinc-800/70 bg-zinc-950/35 px-4 py-3.5">
        <p className="mb-2.5 text-xs font-medium uppercase tracking-wider text-zinc-500">
          Supported Formats
        </p>
        <div className="flex flex-wrap gap-2">
          {SUPPORTED_FORMAT_GROUPS.map((group) => (
            <div
              key={group.label}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800/90 bg-zinc-900/70 px-2.5 py-1 text-xs"
            >
              <span className="font-medium text-zinc-300">{group.label}</span>
              <span className="text-zinc-600">·</span>
              <span className="text-zinc-400">{group.formats}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
