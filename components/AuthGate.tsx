'use client';

import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  UploadCloud,
} from 'lucide-react';

interface AuthGateProps {
  onAuthenticated: (passcode: string) => void;
}

export function AuthGate({ onAuthenticated }: AuthGateProps) {
  const [passcode, setPasscode] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    if (!passcode.trim()) {
      setError('Please enter the administrator passcode.');
      return;
    }

    setError(null);
    setIsSubmitting(true);

    try {
      const response = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode }),
      });

      let payload: { success?: boolean; error?: string } = {};
      try {
        payload = await response.json();
      } catch {
        // Non-JSON response fallback handled below
      }

      if (!response.ok || !payload.success) {
        setError(
          payload.error ||
            (response.status === 401
              ? 'Incorrect passcode. Please try again.'
              : 'Unable to verify passcode. Please check server configuration.'),
        );
        return;
      }

      onAuthenticated(passcode);
    } catch {
      setError('Network error while verifying passcode. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 py-12">
      {/* Subtle ambient background glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_45%_at_50%_0%,rgba(59,130,246,0.12),transparent_70%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(39,39,42,0.22)_1px,transparent_1px),linear-gradient(to_bottom,rgba(39,39,42,0.22)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_65%_55%_at_50%_35%,#000_25%,transparent_100%)]"
      />

      <div className="relative z-10 w-full max-w-md animate-fade-in-up">
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500/20 to-indigo-500/15 ring-1 ring-inset ring-blue-400/30 shadow-lg shadow-blue-950/30">
            <UploadCloud className="h-6 w-6 text-blue-400" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-50">
            DropVault
          </h1>
          <p className="mt-1.5 text-sm text-zinc-400">
            Private temporary file-sharing powered by Vercel Blob
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-800/90 bg-[#111114]/95 p-6 shadow-2xl shadow-black/50 backdrop-blur sm:p-8">
          <div className="mb-5 flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-zinc-500">
            <Lock className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
            <span>Administrator Access</span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label
                htmlFor="admin-passcode"
                className="mb-1.5 block text-sm font-medium text-zinc-300"
              >
                Passcode
              </label>
              <div className="relative">
                <input
                  id="admin-passcode"
                  name="passcode"
                  type={showPasscode ? 'text' : 'password'}
                  autoComplete="current-password"
                  autoFocus
                  value={passcode}
                  onChange={(e) => {
                    setPasscode(e.target.value);
                    if (error) setError(null);
                  }}
                  disabled={isSubmitting}
                  placeholder="Enter admin passcode"
                  aria-invalid={error ? 'true' : 'false'}
                  aria-describedby={error ? 'passcode-error' : undefined}
                  className="block w-full rounded-xl border border-zinc-800 bg-zinc-950/80 py-2.5 pl-3.5 pr-11 text-sm text-zinc-100 placeholder:text-zinc-600 transition-colors focus:border-blue-500/70 focus:outline-none focus:ring-2 focus:ring-blue-500/25 disabled:cursor-not-allowed disabled:opacity-60"
                />
                <button
                  type="button"
                  onClick={() => setShowPasscode((prev) => !prev)}
                  disabled={isSubmitting}
                  aria-label={showPasscode ? 'Hide passcode' : 'Show passcode'}
                  className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-xl text-zinc-500 transition-colors hover:text-zinc-200 focus:outline-none focus:text-blue-400"
                >
                  {showPasscode ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <div
                id="passcode-error"
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-red-500/25 bg-red-500/10 px-3.5 py-2.5 text-sm text-red-300"
              >
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-red-400"
                  aria-hidden="true"
                />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-100 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition-all hover:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:ring-offset-2 focus:ring-offset-[#111114] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Verifying…</span>
                </>
              ) : (
                <>
                  <span>Unlock</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </>
              )}
            </button>
          </form>

          <p className="mt-5 text-center text-xs leading-relaxed text-zinc-500">
            Passcodes are verified server-side and never stored in browser storage.
            All uploads and deletions require independent server validation.
          </p>
        </div>
      </div>
    </main>
  );
}
