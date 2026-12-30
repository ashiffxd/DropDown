'use client';

import { LogOut, ShieldCheck, UploadCloud } from 'lucide-react';

interface HeaderProps {
  onLogout: () => void;
  isLoggingOut?: boolean;
  disableLogout?: boolean;
}

/**
 * Minimal floating corner controls over the sky band, echoing the reference's
 * corner icon buttons without covering the clouds or pixel wordmark.
 */
export function Header({
  onLogout,
  isLoggingOut = false,
  disableLogout = false,
}: HeaderProps) {
  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-between px-4 py-4 sm:px-5">
      {/* Top-left mini emblem + status */}
      <div className="pointer-events-auto flex items-center gap-2">
        <div
          className="flex h-8 w-8 items-center justify-center border border-[#0b2338]/70 bg-[#10263b]/80 text-[#4be3ff] backdrop-blur-sm"
          title="DropVault"
        >
          <UploadCloud className="h-4 w-4" aria-hidden="true" />
        </div>
        <div className="hidden items-center gap-1.5 border border-[#0b2338]/60 bg-[#10263b]/80 px-2.5 py-1.5 font-pixel text-[9px] uppercase tracking-[0.14em] text-[#4be3ff] backdrop-blur-sm sm:flex">
          <ShieldCheck className="h-3 w-3" aria-hidden="true" />
          <span>Unlocked</span>
        </div>
      </div>

      {/* Top-right compact logout control */}
      <div className="pointer-events-auto flex items-center gap-1.5">
        <button
          type="button"
          onClick={onLogout}
          disabled={isLoggingOut || disableLogout}
          title="Logout"
          aria-label={isLoggingOut ? 'Logging out' : 'Logout'}
          className="inline-flex h-8 items-center gap-1.5 border border-[#0b2338]/70 bg-[#10263b]/85 px-2.5 font-pixel text-[10px] uppercase tracking-[0.14em] text-sky-50 backdrop-blur-sm transition-colors hover:border-[#ff4f8b] hover:bg-[#2a1222]/90 hover:text-pink-200 focus:outline-none focus:ring-2 focus:ring-[#4be3ff]/60 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">
            {isLoggingOut ? 'EXITING…' : 'LOGOUT'}
          </span>
        </button>
      </div>
    </header>
  );
}
