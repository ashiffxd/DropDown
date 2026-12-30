'use client';

import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { OceanBackdrop } from './OceanBackdrop';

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
    <main className="relative flex min-h-screen flex-col items-center justify-between overflow-hidden px-4 py-8 sm:py-10">
      <OceanBackdrop />

      {/* Top corner decorative mini badge echoing the reference */}
      <div
        aria-hidden="true"
        className="fixed left-4 top-4 z-20 hidden h-8 w-8 items-center justify-center border border-[#0b2338]/70 bg-[#10263b]/80 text-[#4be3ff] backdrop-blur-sm sm:flex"
      >
        <ShieldCheck className="h-4 w-4" />
      </div>

      {/* Sky Zone: Hero Pixel Wordmark */}
      <header className="relative z-10 flex min-h-[38vh] w-full max-w-3xl flex-col items-center justify-center text-center sm:min-h-[42vh]">
        <h1 className="font-display pixel-title-chromatic select-none text-5xl font-bold uppercase tracking-[0.12em] sm:text-7xl md:text-8xl">
          DROPVAULT
        </h1>

        <p className="font-pixel mt-3 text-xs uppercase tracking-[0.3em] text-[#0988a8] sm:mt-4 sm:text-sm sm:tracking-[0.36em]">
          THE TEMPORARY FILE DROP
        </p>

        <p className="mt-3 max-w-xl font-mono text-[11px] tracking-[0.06em] text-[#173650]/90 sm:text-xs">
          500 MB max · direct blob upload · instant links · delete anytime
        </p>
      </header>

      {/* Deep Ocean Zone: Arcade Passcode Gate */}
      <section className="relative z-10 flex w-full max-w-lg flex-1 flex-col justify-center animate-fade-in-up pb-4 pt-6 sm:pt-8">
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="relative">
            <span className="font-pixel absolute -top-2.5 left-4 z-20 border border-[#06101d] bg-[#4be3ff] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#04101d]">
              PRIVATE · PROTECTED
            </span>

            <div className="arcade-box px-5 pb-5 pt-6 sm:px-6">
              <div className="mb-3 flex items-center justify-between gap-2">
                <label
                  htmlFor="admin-passcode"
                  className="font-pixel flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-sky-100"
                >
                  <Lock className="h-3.5 w-3.5 text-[#4be3ff]" aria-hidden="true" />
                  <span>Admin Passcode</span>
                </label>
                <span className="font-mono text-[11px] text-[#4be3ff]/75">
                  ■ server-verified
                </span>
              </div>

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
                  placeholder="Enter passcode to unlock…"
                  aria-invalid={error ? 'true' : 'false'}
                  aria-describedby={error ? 'passcode-error' : undefined}
                  className="block w-full border border-[#4be3ff]/35 bg-[#040c16] py-3 pl-3.5 pr-11 font-mono text-sm tracking-wide text-sky-50 placeholder:text-slate-500 transition-colors focus:border-[#4be3ff] focus:outline-none focus:ring-2 focus:ring-[#4be3ff]/25 disabled:cursor-not-allowed disabled:opacity-60"
                />
                <button
                  type="button"
                  onClick={() => setShowPasscode((prev) => !prev)}
                  disabled={isSubmitting}
                  aria-label={showPasscode ? 'Hide passcode' : 'Show passcode'}
                  className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-slate-400 transition-colors hover:text-[#4be3ff] focus:outline-none focus:text-[#4be3ff]"
                >
                  {showPasscode ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>

              {error && (
                <div
                  id="passcode-error"
                  role="alert"
                  className="mt-3 flex items-start gap-2 border border-[#ff4f8b]/60 bg-[#ff4f8b]/10 px-3 py-2 font-mono text-xs text-pink-200"
                >
                  <AlertCircle
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#ff4f8b]"
                    aria-hidden="true"
                  />
                  <span>{error}</span>
                </div>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="arcade-button-primary font-pixel flex w-full items-center justify-center gap-3 px-6 py-4 text-sm font-bold uppercase tracking-[0.24em] focus:outline-none focus:ring-2 focus:ring-[#4be3ff]/60 focus:ring-offset-2 focus:ring-offset-[#040a12] disabled:cursor-not-allowed disabled:opacity-60 sm:text-base"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin text-[#4be3ff]" aria-hidden="true" />
                <span>VERIFYING…</span>
              </>
            ) : (
              <>
                <span className="text-sky-100" aria-hidden="true">▼</span>
                <span>UNLOCK VAULT</span>
                <span className="text-sky-100" aria-hidden="true">▼</span>
              </>
            )}
          </button>
        </form>

        {/* Bottom status & supported format strip */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-slate-400">
          <span>
            VERCEL BLOB · <span className="text-[#4be3ff]/90">MAX 500 MB</span>
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="border border-slate-700/70 bg-[#081526]/80 px-2 py-1 text-slate-300">
              ZIP / RAR / 7Z
            </span>
            <span className="border border-slate-700/70 bg-[#081526]/80 px-2 py-1 text-slate-300">
              PDF · MP4
            </span>
            <span className="border border-slate-700/70 bg-[#081526]/80 px-2 py-1 text-slate-300">
              IMG · AUDIO
            </span>
          </div>
        </div>

        <p className="mt-4 text-center font-mono text-[11px] leading-relaxed text-slate-500">
          Passcodes are verified server-side and never saved in browser storage.
        </p>
      </section>
    </main>
  );
}
