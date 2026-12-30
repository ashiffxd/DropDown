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
  { label: string; badge: string; description: string; color: string; badgeClass: string }
> = {
  preparing: {
    label: 'PREPARING UPLOAD',
    badge: 'AUTHORIZING',
    description: 'Authorizing secure multipart upload token…',
    color: 'text-[#4be3ff]',
    badgeClass: 'bg-[#4be3ff] text-[#04101d]',
  },
  uploading: {
    label: 'UPLOADING',
    badge: 'STREAMING',
    description: 'Streaming file directly to Vercel Blob storage…',
    color: 'text-[#4be3ff]',
    badgeClass: 'bg-[#4be3ff] text-[#04101d]',
  },
  processing: {
    label: 'PROCESSING',
    badge: 'FINALIZING',
    description: 'Finalizing uploaded object and generating share URL…',
    color: 'text-sky-200',
    badgeClass: 'bg-sky-200 text-[#04101d]',
  },
  complete: {
    label: 'UPLOAD COMPLETE',
    badge: 'DONE',
    description: 'Your file is ready to share.',
    color: 'text-emerald-300',
    badgeClass: 'bg-emerald-400 text-[#04101d]',
  },
  failed: {
    label: 'UPLOAD FAILED',
    badge: 'ERROR',
    description: 'The upload could not be completed.',
    color: 'text-[#ff4f8b]',
    badgeClass: 'bg-[#ff4f8b] text-[#04101d]',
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
    <div className="relative animate-fade-in-up space-y-4" aria-live="polite">
      <div className="relative">
        <span
          className={`font-pixel absolute -top-2.5 left-4 z-20 border border-[#06101d] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.16em] ${meta.badgeClass}`}
        >
          {meta.badge}
        </span>

        <div className="arcade-box px-5 pb-5 pt-7 sm:px-6 sm:pb-6 sm:pt-8">
          <div className="flex items-start justify-between gap-4">
            <div className="flex min-w-0 items-start gap-3">
              <div
                className={[
                  'mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center border',
                  status === 'complete'
                    ? 'border-emerald-400/60 bg-emerald-400/10 text-emerald-300'
                    : status === 'failed'
                      ? 'border-[#ff4f8b]/60 bg-[#ff4f8b]/10 text-[#ff4f8b]'
                      : 'border-[#4be3ff]/60 bg-[#4be3ff]/10 text-[#4be3ff]',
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
                <p className={`font-pixel text-xs tracking-[0.16em] ${meta.color}`}>
                  {meta.label}
                </p>
                <p
                  className="mt-1 truncate font-mono text-xs text-sky-100"
                  title={fileName}
                >
                  {fileName}
                </p>
                <p className="mt-0.5 font-mono text-[11px] text-slate-400">
                  {meta.description}
                </p>
              </div>
            </div>

            <span className="font-display shrink-0 text-3xl font-bold tabular-nums text-white drop-shadow-[2px_0_0_rgba(75,227,255,0.65)]">
              {clampedPercent}%
            </span>
          </div>

          <div
            className="mt-5 h-3.5 w-full overflow-hidden border border-[#4be3ff]/45 bg-[#040c16]"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={clampedPercent}
            aria-label={`Upload progress: ${clampedPercent}%`}
          >
            <div
              className={[
                'h-full transition-[width] duration-300 ease-out',
                status === 'complete'
                  ? 'bg-emerald-400'
                  : status === 'failed'
                    ? 'bg-[#ff4f8b]'
                    : 'progress-shimmer bg-[linear-gradient(90deg,#1da7d6_0%,#4be3ff_70%,#f0f9ff_100%)]',
              ].join(' ')}
              style={{
                width: `${
                  status === 'preparing' && clampedPercent < 5 ? 6 : clampedPercent
                }%`,
              }}
            />
          </div>

          <div className="mt-2.5 flex items-center justify-between font-mono text-[11px] text-slate-400">
            <span className="tabular-nums text-sky-200/90">
              {formatBytes(loadedBytes)} / {formatBytes(fileSize)}
            </span>
            <span className="uppercase tracking-[0.12em]">
              {isActive ? 'Keep tab open' : status === 'complete' ? 'Done' : 'Stopped'}
            </span>
          </div>

          {status === 'failed' && errorMessage && (
            <div
              role="alert"
              className="mt-4 border border-[#ff4f8b]/60 bg-[#ff4f8b]/10 px-3.5 py-2.5 font-mono text-xs leading-relaxed text-pink-200"
            >
              {errorMessage}
            </div>
          )}
        </div>
      </div>

      {status === 'failed' && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="arcade-button-primary font-pixel inline-flex items-center justify-center gap-2 px-4 py-3.5 text-xs font-bold uppercase tracking-[0.18em]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Retry Upload</span>
            </button>
          )}
          {onReset && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center justify-center gap-2 border-2 border-slate-700 bg-[#081526] px-4 py-3.5 font-pixel text-xs uppercase tracking-[0.16em] text-slate-200 transition-colors hover:border-[#4be3ff]/70 hover:text-white"
            >
              Choose Another
            </button>
          )}
        </div>
      )}
    </div>
  );
}
