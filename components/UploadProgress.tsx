'use client';

import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  RotateCcw,
  UploadCloud,
} from 'lucide-react';
import { formatBytes } from '@/lib/utils';

export type UploadStatus =
  | 'idle'
  | 'preparing'
  | 'uploading'
  | 'processing'
  | 'complete'
  | 'failed';

interface UploadProgressProps {
  status: UploadStatus;
  fileName: string;
  fileSize: number;
  percentage: number;
  loadedBytes: number;
  errorMessage?: string | null;
  onRetry?: () => void;
  onReset?: () => void;
}

const STATUS_META: Record<
  Exclude<UploadStatus, 'idle'>,
  { label: string; description: string; color: string }
> = {
  preparing: {
    label: 'Preparing upload',
    description: 'Authorizing secure multipart upload token…',
    color: 'text-blue-400',
  },
  uploading: {
    label: 'Uploading',
    description: 'Streaming file directly to Vercel Blob storage…',
    color: 'text-blue-400',
  },
  processing: {
    label: 'Processing',
    description: 'Finalizing uploaded object and generating share URL…',
    color: 'text-indigo-400',
  },
  complete: {
    label: 'Upload complete',
    description: 'Your file is ready to share.',
    color: 'text-emerald-400',
  },
  failed: {
    label: 'Upload failed',
    description: 'The upload could not be completed.',
    color: 'text-red-400',
  },
};

export function UploadProgress({
  status,
  fileName,
  fileSize,
  percentage,
  loadedBytes,
  errorMessage,
  onRetry,
  onReset,
}: UploadProgressProps) {
  if (status === 'idle') return null;

  const meta = STATUS_META[status];
  const clampedPercent = Math.min(100, Math.max(0, Math.round(percentage)));
  const isActive =
    status === 'preparing' || status === 'uploading' || status === 'processing';

  return (
    <div
      className="animate-fade-in-up rounded-2xl border border-zinc-800 bg-zinc-950/75 p-5 sm:p-6"
      aria-live="polite"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3">
          <div
            className={[
              'mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border',
              status === 'complete'
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                : status === 'failed'
                  ? 'border-red-500/30 bg-red-500/10 text-red-400'
                  : 'border-blue-500/30 bg-blue-500/10 text-blue-400',
            ].join(' ')}
          >
            {status === 'complete' ? (
              <CheckCircle2 className="h-4.5 w-4.5" aria-hidden="true" />
            ) : status === 'failed' ? (
              <AlertCircle className="h-4.5 w-4.5" aria-hidden="true" />
            ) : status === 'uploading' ? (
              <UploadCloud className="h-4.5 w-4.5 animate-pulse" aria-hidden="true" />
            ) : (
              <Loader2 className="h-4.5 w-4.5 animate-spin" aria-hidden="true" />
            )}
          </div>

          <div className="min-w-0">
            <p className={`text-sm font-semibold ${meta.color}`}>{meta.label}</p>
            <p className="mt-0.5 truncate text-xs text-zinc-300" title={fileName}>
              {fileName}
            </p>
            <p className="mt-0.5 text-xs text-zinc-500">{meta.description}</p>
          </div>
        </div>

        <span className="shrink-0 font-mono text-lg font-semibold tabular-nums text-zinc-100">
          {clampedPercent}%
        </span>
      </div>

      {/* Progress track */}
      <div
        className="mt-5 h-2.5 w-full overflow-hidden rounded-full bg-zinc-800/90"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={clampedPercent}
        aria-label={`Upload progress: ${clampedPercent}%`}
      >
        <div
          className={[
            'h-full rounded-full transition-[width] duration-300 ease-out',
            status === 'complete'
              ? 'bg-emerald-500'
              : status === 'failed'
                ? 'bg-red-500'
                : 'progress-shimmer bg-gradient-to-r from-blue-600 via-blue-500 to-indigo-500',
          ].join(' ')}
          style={{
            width: `${
              status === 'preparing' && clampedPercent < 5 ? 6 : clampedPercent
            }%`,
          }}
        />
      </div>

      <div className="mt-2.5 flex items-center justify-between text-xs text-zinc-500">
        <span className="font-mono tabular-nums">
          {formatBytes(loadedBytes)} / {formatBytes(fileSize)}
        </span>
        <span>
          {isActive ? 'Do not close this tab' : status === 'complete' ? 'Done' : 'Stopped'}
        </span>
      </div>

      {status === 'failed' && (
        <div className="mt-4 space-y-3 border-t border-zinc-800/80 pt-4">
          {errorMessage && (
            <div
              role="alert"
              className="rounded-xl border border-red-500/25 bg-red-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-red-300"
            >
              {errorMessage}
            </div>
          )}

          <div className="flex flex-wrap gap-2.5">
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-100 px-3.5 py-2 text-xs font-semibold text-zinc-950 transition-colors hover:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/50"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Retry Upload</span>
              </button>
            )}
            {onReset && (
              <button
                type="button"
                onClick={onReset}
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2 text-xs font-medium text-zinc-300 transition-colors hover:border-zinc-700 hover:bg-zinc-800 hover:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              >
                Choose Another File
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
