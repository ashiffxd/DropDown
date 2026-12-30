'use client';

import { useEffect } from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';

export interface ToastMessage {
  id: number;
  type: 'success' | 'error';
  message: string;
}

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(onDismiss, 5000);
    return () => window.clearTimeout(timer);
  }, [toast, onDismiss]);

  if (!toast) return null;

  const isSuccess = toast.type === 'success';

  return (
    <div
      role={isSuccess ? 'status' : 'alert'}
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 max-w-sm animate-fade-in-up"
    >
      <div
        className={[
          'flex items-start gap-2.5 border-2 px-4 py-3 font-mono text-xs shadow-2xl backdrop-blur-md',
          isSuccess
            ? 'border-emerald-400 bg-[#081f1b]/95 text-emerald-100 shadow-[0_0_20px_rgba(52,211,153,0.22)]'
            : 'border-[#ff4f8b] bg-[#240d18]/95 text-pink-100 shadow-[0_0_20px_rgba(255,79,139,0.25)]',
        ].join(' ')}
      >
        {isSuccess ? (
          <CheckCircle2
            className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400"
            aria-hidden="true"
          />
        ) : (
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-[#ff4f8b]"
            aria-hidden="true"
          />
        )}
        <p className="flex-1 leading-snug">{toast.message}</p>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="p-0.5 opacity-75 transition-opacity hover:opacity-100"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
