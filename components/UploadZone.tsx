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
      return <FileArchive className={`${iconClass} text-amber-300`} aria-hidden="true" />;
    case 'document':
      return <FileText className={`${iconClass} text-[#ff4f8b]`} aria-hidden="true" />;
    case 'video':
      return <FileVideo className={`${iconClass} text-violet-300`} aria-hidden="true" />;
    case 'image':
      return <FileImage className={`${iconClass} text-emerald-300`} aria-hidden="true" />;
    case 'audio':
      return <FileAudio className={`${iconClass} text-[#4be3ff]`} aria-hidden="true" />;
    default:
      return <FileIcon className={`${iconClass} text-slate-400`} aria-hidden="true" />;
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
    <div className="space-y-4">
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT_ATTRIBUTE}
        onChange={handleInputChange}
        disabled={disabled}
        className="sr-only"
        aria-label="Choose a file to upload"
      />

      {/* Primary stacked arcade box (echoing PUFFER PARTY box) */}
      <div className="relative">
        <span className="font-pixel absolute -top-2.5 left-4 z-20 border border-[#06101d] bg-[#4be3ff] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#04101d]">
          MAX {MAX_FILE_SIZE_LABEL} · MULTIPART
        </span>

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
              'arcade-box group flex cursor-pointer items-center gap-4 px-5 pb-6 pt-7 transition-all focus:outline-none focus:ring-2 focus:ring-[#4be3ff]/60 sm:px-6 sm:pb-7 sm:pt-8',
              isDragging
                ? 'bg-[#102d4a]/95 shadow-[0_0_32px_rgba(75,227,255,0.45)]'
                : 'hover:bg-[#0d2036]/95',
              disabled ? 'cursor-not-allowed opacity-60' : '',
            ].join(' ')}
          >
            <div
              className={[
                'flex h-12 w-12 shrink-0 items-center justify-center border-2 transition-all',
                isDragging
                  ? 'scale-105 border-[#4be3ff] bg-[#4be3ff]/20 text-[#4be3ff]'
                  : 'border-[#4be3ff]/50 bg-[#050e1a] text-[#4be3ff] group-hover:border-[#4be3ff]',
              ].join(' ')}
            >
              <Upload className="h-5 w-5" aria-hidden="true" />
            </div>

            <div className="min-w-0 flex-1 text-left">
              <p className="font-pixel text-sm uppercase tracking-[0.14em] text-sky-50 sm:text-base">
                {isDragging ? 'DROP FILE HERE' : 'DROP A FILE HERE'}
              </p>
              <p className="mt-1 font-mono text-xs text-slate-400">
                or click to browse ·{' '}
                <span className="text-[#4be3ff]">one file at a time</span>
              </p>
            </div>

            <span className="hidden shrink-0 font-mono text-[11px] text-[#4be3ff]/75 sm:inline">
              ■ ready
            </span>
          </div>
        ) : (
          <div
            onDragEnter={handleDragEnter}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={[
              'arcade-box px-5 pb-5 pt-7 transition-colors sm:px-6 sm:pb-6 sm:pt-8',
              isDragging ? 'bg-[#102d4a]/95' : '',
            ].join(' ')}
          >
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center border border-[#4be3ff]/45 bg-[#040c16]">
                <CategoryIcon category={selectedCategory} />
              </div>

              <div className="min-w-0 flex-1 text-left">
                <p
                  className="truncate font-mono text-sm font-medium text-sky-50"
                  title={selectedFile.name}
                >
                  {selectedFile.name}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-xs text-slate-400">
                  <span className="font-semibold text-[#4be3ff]">
                    {formatBytes(selectedFile.size)}
                  </span>
                  <span className="text-slate-600">•</span>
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
                  className="border border-transparent p-1.5 text-slate-400 transition-colors hover:border-[#ff4f8b]/60 hover:bg-[#ff4f8b]/10 hover:text-[#ff4f8b] focus:outline-none focus:ring-2 focus:ring-[#4be3ff]/40"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="mt-3 flex justify-end">
              <button
                type="button"
                onClick={openPicker}
                disabled={disabled}
                className="font-mono text-[11px] uppercase tracking-[0.12em] text-slate-400 underline decoration-slate-600 underline-offset-4 transition-colors hover:text-[#4be3ff] hover:decoration-[#4be3ff]"
              >
                Change file
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Primary full-width arcade action button (echoing ▼ BEGIN DESCENT ▼) */}
      <button
        type="button"
        onClick={selectedFile ? onUpload : openPicker}
        disabled={disabled}
        className="arcade-button-primary font-pixel flex w-full items-center justify-center gap-3 px-6 py-4 text-sm font-bold uppercase tracking-[0.22em] focus:outline-none focus:ring-2 focus:ring-[#4be3ff]/60 focus:ring-offset-2 focus:ring-offset-[#040a12] disabled:cursor-not-allowed disabled:opacity-60 sm:text-base"
      >
        <span className="text-sky-100" aria-hidden="true">▼</span>
        <span>{selectedFile ? 'UPLOAD & SHARE' : 'SELECT A FILE'}</span>
        <span className="text-sky-100" aria-hidden="true">▼</span>
      </button>

      {validationError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 border border-[#ff4f8b]/60 bg-[#ff4f8b]/10 px-4 py-2.5 font-mono text-xs text-pink-200"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-[#ff4f8b]"
            aria-hidden="true"
          />
          <span>{validationError}</span>
        </div>
      )}

      {/* Bottom status & compact format chips echoing DIVE #168 / ARCHIVE / UNLIMITED */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-slate-400">
        <span>
          VERCEL BLOB · <span className="text-[#4be3ff]/90">MAX {MAX_FILE_SIZE_LABEL}</span>
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          {SUPPORTED_FORMAT_GROUPS.map((group) => (
            <span
              key={group.label}
              title={`${group.label}: ${group.formats}`}
              className="border border-slate-700/75 bg-[#081526]/85 px-2 py-1 text-slate-300"
            >
              {group.label === 'Archives'
                ? 'ZIP/RAR/7Z'
                : group.label === 'Documents'
                  ? 'PDF'
                  : group.label === 'Video'
                    ? 'MP4'
                    : group.label === 'Images'
                      ? 'IMG'
                      : 'AUDIO'}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
