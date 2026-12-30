'use client';

import { LogOut, ShieldCheck, UploadCloud } from 'lucide-react';

interface HeaderProps {
  onLogout: () => void;
  isLoggingOut?: boolean;
  disableLogout?: boolean;
}

export function Header({
  onLogout,
  isLoggingOut = false,
  disableLogout = false,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-zinc-800/80 bg-[#09090b]/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500/20 to-indigo-500/20 ring-1 ring-inset ring-blue-400/30">
            <UploadCloud className="h-4 w-4 text-blue-400" aria-hidden="true" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-sm font-semibold tracking-tight text-zinc-100">
              DropVault
            </span>
            <span className="hidden text-xs text-zinc-500 sm:inline">
              Temporary File Sharing
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-400 sm:flex">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Authenticated</span>
          </div>

          <button
            type="button"
            onClick={onLogout}
            disabled={isLoggingOut || disableLogout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900/90 px-3 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:border-zinc-700 hover:bg-zinc-800 hover:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isLoggingOut ? 'Signing out…' : 'Logout'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
