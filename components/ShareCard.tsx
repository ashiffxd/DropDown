'use client';

import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Check,
  Clock,
  Copy,
  ExternalLink,
  FileArchive,
  FileAudio,
  FileImage,
  FileText,
  FileVideo,
  File as FileIcon,
  Loader2,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  formatBytes,
  formatFriendlyContentType,
  formatTimestamp,
  getFileCategory,
  type FileCategory,
  type UploadedFileInfo,
} from '@/lib/utils';

interface ShareCardProps {
  file: UploadedFileInfo;
  passcode: string | null;
  onDeleted: (fileName: string) => void;
  onUploadAnother: () => void;
  onAuthExpired: () => void;
}

function FileBadgeIcon({ category }: { category: FileCategory }) {
  const cls = 'h-5 w-5';
  switch (category) {
    case 'archive':
      return <FileArchive className={`${cls} text-amber-300`} aria-hidden="true" />;
    case 'document':
      return <FileText className={`${cls} text-[#ff4f8b]`} aria-hidden="true" />;
    case 'video':
      return <FileVideo className={`${cls} text-violet-300`} aria-hidden="true" />;
    case 'image':
      return <FileImage className={`${cls} text-emerald-300`} aria-hidden="true" />;
    case 'audio':
      return <FileAudio className={`${cls} text-[#4be3ff]`} aria-hidden="true" />;
    default:
      return <FileIcon className={`${cls} text-slate-400`} aria-hidden="true" />;
  }
}

export function ShareCard({
  file,
  passcode,
  onDeleted,
  onUploadAnother,
  onAuthExpired,
}: ShareCardProps) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const urlInputRef = useRef<HTMLInputElement>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!confirmOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !isDeleting) {
        setConfirmOpen(false);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [confirmOpen, isDeleting]);

  async function handleCopyLink() {
    setCopyError(null);

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(file.url);
      } else {
        const input = urlInputRef.current;
        if (!input) {
          throw new Error('Clipboard API unavailable.');
        }
        input.focus();
        input.select();
        input.setSelectionRange(0, file.url.length);
        const success = document.execCommand('copy');
        if (!success) {
          throw new Error('Copy command was rejected by the browser.');
        }
      }

      setCopied(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopied(false);
        copyTimerRef.current = null;
      }, 2500);
    } catch {
      setCopied(false);
      urlInputRef.current?.focus();
      urlInputRef.current?.select();
      setCopyError(
        'Clipboard access was denied. The link is selected — press Ctrl+C (or ⌘C) to copy it.',
      );
    }
  }

  async function handleConfirmDelete() {
    if (isDeleting) return;

    setDeleteError(null);
    setIsDeleting(true);

    try {
      const bodyPayload: { url: string; passcode?: string } = { url: file.url };
      if (passcode) {
        bodyPayload.passcode = passcode;
      }

      const response = await fetch('/api/delete', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyPayload),
      });

      let payload: { success?: boolean; error?: string } = {};
      try {
        payload = await response.json();
      } catch {
        // Handled below
      }

      if (response.status === 401) {
        setConfirmOpen(false);
        onAuthExpired();
        return;
      }

      if (!response.ok || !payload.success) {
        setConfirmOpen(false);
        setDeleteError(
          payload.error || 'Failed to delete the file. Please try again.',
        );
        return;
      }

      setConfirmOpen(false);
      onDeleted(file.originalName);
    } catch {
      setConfirmOpen(false);
      setDeleteError(
        'Network error while deleting the file. Your link is still active — please retry.',
      );
    } finally {
      setIsDeleting(false);
    }
  }

  const category = getFileCategory(file.contentType, file.originalName);

  return (
    <>
      <section className="animate-fade-in-up space-y-4">
        {/* Stacked arcade box holding file info + share URL */}
        <div className="relative">
          <span className="font-pixel absolute -top-2.5 left-4 z-20 border border-[#06101d] bg-emerald-400 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#04101d]">
            UPLOAD COMPLETE · LINK LIVE
          </span>

          <div className="arcade-box px-5 pb-5 pt-7 sm:px-6 sm:pb-6 sm:pt-8">
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center border border-[#4be3ff]/40 bg-[#040c16]">
                <FileBadgeIcon category={category} />
              </div>

              <div className="min-w-0 flex-1 text-left">
                <p
                  className="truncate font-mono text-sm font-medium text-sky-50"
                  title={file.originalName}
                >
                  {file.originalName}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[11px] text-slate-400">
                  <span className="font-semibold text-[#4be3ff]">
                    {formatBytes(file.size)}
                  </span>
                  <span className="text-slate-600">•</span>
                  <span className="truncate">
                    {formatFriendlyContentType(file.contentType, file.originalName)}
                  </span>
                  <span className="text-slate-600">•</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3 text-slate-500" aria-hidden="true" />
                    {formatTimestamp(file.uploadedAt)}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-4 space-y-1.5">
              <label
                htmlFor="share-blob-url"
                className="font-pixel block text-[10px] uppercase tracking-[0.18em] text-[#4be3ff]/80"
              >
                Public Share URL
              </label>

              <div className="flex items-stretch gap-2">
                <input
                  ref={urlInputRef}
                  id="share-blob-url"
                  type="text"
                  readOnly
                  value={file.url}
                  onFocus={(e) => e.currentTarget.select()}
                  className="min-w-0 flex-1 border border-[#4be3ff]/35 bg-[#040c16] px-3.5 py-2.5 font-mono text-xs text-sky-100 transition-colors focus:border-[#4be3ff] focus:outline-none focus:ring-2 focus:ring-[#4be3ff]/25 sm:text-sm"
                />
                <a
                  href={file.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Open public link in a new tab"
                  aria-label="Open public link in a new tab"
                  className="inline-flex shrink-0 items-center justify-center border border-[#4be3ff]/35 bg-[#0a192b] px-3 text-[#4be3ff] transition-colors hover:border-[#4be3ff] hover:bg-[#4be3ff]/15 focus:outline-none focus:ring-2 focus:ring-[#4be3ff]/40"
                >
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </div>

            {copyError && (
              <div
                role="alert"
                className="mt-3 flex items-start gap-2 border border-amber-400/50 bg-amber-400/10 px-3 py-2 font-mono text-xs text-amber-200"
              >
                <AlertTriangle
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300"
                  aria-hidden="true"
                />
                <span>{copyError}</span>
              </div>
            )}

            {deleteError && (
              <div
                role="alert"
                className="mt-3 flex items-start gap-2 border border-[#ff4f8b]/60 bg-[#ff4f8b]/10 px-3 py-2 font-mono text-xs text-pink-200"
              >
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#ff4f8b]"
                  aria-hidden="true"
                />
                <span>{deleteError}</span>
              </div>
            )}
          </div>
        </div>

        {/* Side-by-side arcade primary actions */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={handleCopyLink}
            disabled={isDeleting}
            className={[
              'font-pixel inline-flex items-center justify-center gap-2 border-2 px-4 py-4 text-xs font-bold uppercase tracking-[0.2em] transition-all focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm',
              copied
                ? 'border-emerald-400 bg-emerald-400 text-[#04101d] focus:ring-emerald-300'
                : 'arcade-button-primary focus:ring-[#4be3ff]',
            ].join(' ')}
          >
            {copied ? (
              <>
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>Copied!</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" aria-hidden="true" />
                <span>Copy Link</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setDeleteError(null);
              setConfirmOpen(true);
            }}
            disabled={isDeleting}
            className="font-pixel inline-flex items-center justify-center gap-2 border-2 border-[#ff4f8b]/80 bg-[#1a0b15]/90 px-4 py-4 text-xs font-bold uppercase tracking-[0.2em] text-pink-200 shadow-[0_0_16px_rgba(255,79,139,0.22)] transition-all hover:border-[#ff4f8b] hover:bg-[#ff4f8b]/20 hover:text-white focus:outline-none focus:ring-2 focus:ring-[#ff4f8b]/50 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
          >
            {isDeleting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Deleting…</span>
              </>
            ) : (
              <>
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                <span>Delete Now</span>
              </>
            )}
          </button>
        </div>

        {/* Bottom micro-bar echoing DIVE #168 / ARCHIVE / UNLIMITED */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-slate-400">
          <span>PUBLIC ACCESS · ACTIVE</span>
          <button
            type="button"
            onClick={onUploadAnother}
            disabled={isDeleting}
            className="inline-flex items-center gap-1.5 border border-slate-700/80 bg-[#081526]/85 px-2.5 py-1 text-sky-100 transition-colors hover:border-[#4be3ff] hover:text-[#4be3ff] disabled:opacity-50"
          >
            <Plus className="h-3 w-3" aria-hidden="true" />
            <span>Upload Another</span>
          </button>
        </div>
      </section>

      {/* Delete confirmation dialog */}
      {confirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#02060c]/80 p-4 backdrop-blur-sm"
          role="presentation"
          onClick={() => {
            if (!isDeleting) setConfirmOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-dialog-title"
            aria-describedby="delete-dialog-description"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md animate-fade-in-up border-2 border-[#ff4f8b] bg-[#0a1626] p-6 shadow-[0_0_32px_rgba(255,79,139,0.28)]"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center border border-[#ff4f8b] bg-[#ff4f8b]/15 text-[#ff4f8b]">
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              </div>
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                disabled={isDeleting}
                aria-label="Close dialog"
                className="p-1 text-slate-400 transition-colors hover:text-white disabled:opacity-50"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <h3
              id="delete-dialog-title"
              className="font-pixel mt-4 text-sm uppercase tracking-[0.14em] text-white"
            >
              Permanently Delete File?
            </h3>
            <p
              id="delete-dialog-description"
              className="mt-2 font-mono text-xs leading-relaxed text-slate-300"
            >
              <span className="break-all font-semibold text-[#4be3ff]">
                {file.originalName}
              </span>{' '}
              will be permanently removed from Vercel Blob storage and the share link
              will stop working immediately. This action cannot be undone.
            </p>

            <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                disabled={isDeleting}
                className="border border-slate-700 bg-[#081526] px-4 py-2 font-pixel text-[11px] uppercase tracking-[0.14em] text-slate-200 transition-colors hover:border-[#4be3ff]/60 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className="font-pixel inline-flex items-center justify-center gap-2 border-2 border-[#ff4f8b] bg-[#ff4f8b] px-4 py-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#06101d] transition-colors hover:bg-[#ff6a9c] focus:outline-none focus:ring-2 focus:ring-[#ff4f8b]/60 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isDeleting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Deleting…</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    <span>Delete Permanently</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
