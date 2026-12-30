'use client';

import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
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
      return <FileArchive className={`${cls} text-amber-400`} aria-hidden="true" />;
    case 'document':
      return <FileText className={`${cls} text-rose-400`} aria-hidden="true" />;
    case 'video':
      return <FileVideo className={`${cls} text-purple-400`} aria-hidden="true" />;
    case 'image':
      return <FileImage className={`${cls} text-emerald-400`} aria-hidden="true" />;
    case 'audio':
      return <FileAudio className={`${cls} text-sky-400`} aria-hidden="true" />;
    default:
      return <FileIcon className={`${cls} text-zinc-400`} aria-hidden="true" />;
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
        // Fallback selection approach when Clipboard API is unavailable or restricted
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
      <section className="animate-fade-in-up rounded-2xl border border-zinc-800/90 bg-[#111114] p-6 shadow-2xl shadow-black/40 sm:p-8">
        {/* Success banner */}
        <div className="mb-6 flex flex-col gap-3 border-b border-zinc-800/80 pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-500/25 bg-emerald-500/10 text-emerald-400">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-semibold tracking-tight text-zinc-50">
                Ready to share
              </h2>
              <p className="text-xs text-zinc-400">
                Anyone with this public URL can download the file until you delete it.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onUploadAnother}
            disabled={isDeleting}
            className="inline-flex items-center justify-center gap-1.5 self-start rounded-xl border border-zinc-800 bg-zinc-900/90 px-3 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:border-zinc-700 hover:bg-zinc-800 hover:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40 disabled:cursor-not-allowed disabled:opacity-50 sm:self-auto"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Upload Another</span>
          </button>
        </div>

        {/* File metadata */}
        <div className="mb-6 flex items-start gap-4 rounded-xl border border-zinc-800/80 bg-zinc-950/60 p-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900">
            <FileBadgeIcon category={category} />
          </div>

          <div className="min-w-0 flex-1">
            <p
              className="truncate text-sm font-medium text-zinc-100"
              title={file.originalName}
            >
              {file.originalName}
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-400">
              <span className="font-mono text-zinc-300">
                {formatBytes(file.size)}
              </span>
              <span className="text-zinc-700">•</span>
              <span className="truncate">
                {formatFriendlyContentType(file.contentType, file.originalName)}
              </span>
              <span className="text-zinc-700">•</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3 w-3 text-zinc-500" aria-hidden="true" />
                {formatTimestamp(file.uploadedAt)}
              </span>
            </div>
          </div>
        </div>

        {/* Public URL field */}
        <div className="space-y-2">
          <label
            htmlFor="share-blob-url"
            className="block text-xs font-medium uppercase tracking-wider text-zinc-500"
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
              className="min-w-0 flex-1 rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 font-mono text-xs text-zinc-200 transition-colors focus:border-blue-500/60 focus:outline-none focus:ring-2 focus:ring-blue-500/20 sm:text-sm"
            />
            <a
              href={file.url}
              target="_blank"
              rel="noopener noreferrer"
              title="Open public link in a new tab"
              aria-label="Open public link in a new tab"
              className="inline-flex shrink-0 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 px-3 text-zinc-300 transition-colors hover:border-zinc-700 hover:bg-zinc-800 hover:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
            >
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </div>

        {copyError && (
          <div
            role="alert"
            className="mt-3 flex items-start gap-2 rounded-xl border border-amber-500/25 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200"
          >
            <AlertTriangle
              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400"
              aria-hidden="true"
            />
            <span>{copyError}</span>
          </div>
        )}

        {deleteError && (
          <div
            role="alert"
            className="mt-3 flex items-start gap-2 rounded-xl border border-red-500/25 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-red-400"
              aria-hidden="true"
            />
            <span>{deleteError}</span>
          </div>
        )}

        {/* Primary actions */}
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={handleCopyLink}
            disabled={isDeleting}
            className={[
              'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-[#111114] disabled:cursor-not-allowed disabled:opacity-50',
              copied
                ? 'bg-emerald-500 text-zinc-950 focus:ring-emerald-400'
                : 'bg-zinc-100 text-zinc-950 hover:bg-white focus:ring-blue-500',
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
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-300 transition-colors hover:border-red-500/50 hover:bg-red-500/20 hover:text-red-200 focus:outline-none focus:ring-2 focus:ring-red-500/40 focus:ring-offset-2 focus:ring-offset-[#111114] disabled:cursor-not-allowed disabled:opacity-50"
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
      </section>

      {/* Delete confirmation dialog */}
      {confirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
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
            className="w-full max-w-md animate-fade-in-up rounded-2xl border border-zinc-800 bg-[#141418] p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-red-500/30 bg-red-500/10 text-red-400">
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              </div>
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                disabled={isDeleting}
                aria-label="Close dialog"
                className="rounded-lg p-1 text-zinc-500 transition-colors hover:bg-zinc-800 hover:text-zinc-200 disabled:opacity-50"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <h3
              id="delete-dialog-title"
              className="mt-4 text-base font-semibold text-zinc-50"
            >
              Permanently delete this file?
            </h3>
            <p
              id="delete-dialog-description"
              className="mt-2 text-sm leading-relaxed text-zinc-400"
            >
              <span className="font-medium text-zinc-200 break-all">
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
                className="rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2 text-sm font-medium text-zinc-300 transition-colors hover:border-zinc-700 hover:bg-zinc-800 hover:text-zinc-100 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-500 focus:outline-none focus:ring-2 focus:ring-red-400/60 disabled:cursor-not-allowed disabled:opacity-60"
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
