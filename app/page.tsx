'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { upload } from '@vercel/blob/client';
import { Info, Loader2 } from 'lucide-react';
import { AuthGate } from '@/components/AuthGate';
import { Header } from '@/components/Header';
import { OceanBackdrop } from '@/components/OceanBackdrop';
import { ShareCard } from '@/components/ShareCard';
import { Toast, type ToastMessage } from '@/components/Toast';
import { UploadProgress, type UploadStatus } from '@/components/UploadProgress';
import { UploadZone } from '@/components/UploadZone';
import {
  ACTIVE_SHARE_STORAGE_KEY,
  AUTH_SESSION_STORAGE_KEY,
  MAX_FILE_SIZE_LABEL,
} from '@/lib/constants';
import {
  sanitizeUploadFileName,
  validateFileForUpload,
  type UploadedFileInfo,
} from '@/lib/utils';

type AuthState = 'checking' | 'unauthenticated' | 'authenticated';

function loadStoredShare(): UploadedFileInfo | null {
  try {
    const raw = window.sessionStorage.getItem(ACTIVE_SHARE_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed === 'object' &&
      'url' in parsed &&
      'originalName' in parsed &&
      'size' in parsed &&
      'contentType' in parsed &&
      'uploadedAt' in parsed
    ) {
      return parsed as UploadedFileInfo;
    }
    return null;
  } catch {
    return null;
  }
}

function saveStoredShare(info: UploadedFileInfo | null) {
  try {
    if (info) {
      window.sessionStorage.setItem(ACTIVE_SHARE_STORAGE_KEY, JSON.stringify(info));
    } else {
      window.sessionStorage.removeItem(ACTIVE_SHARE_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota/privacy mode errors
  }
}

export default function HomePage() {
  const [authState, setAuthState] = useState<AuthState>('checking');
  // Kept strictly in React memory only — never persisted to sessionStorage or localStorage.
  const [passcode, setPasscode] = useState<string | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  const [uploadStatus, setUploadStatus] = useState<UploadStatus>('idle');
  const [uploadPercent, setUploadPercent] = useState(0);
  const [loadedBytes, setLoadedBytes] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [activeShare, setActiveShare] = useState<UploadedFileInfo | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const uploadInFlightRef = useRef(false);
  const transitionTimerRef = useRef<number | null>(null);

  const showToast = useCallback((type: 'success' | 'error', message: string) => {
    setToast({ id: Date.now(), type, message });
  }, []);

  const clearSessionState = useCallback(() => {
    setPasscode(null);
    setSelectedFile(null);
    setValidationError(null);
    setUploadStatus('idle');
    setUploadPercent(0);
    setLoadedBytes(0);
    setUploadError(null);
    setActiveShare(null);
    try {
      window.sessionStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
      window.sessionStorage.removeItem(ACTIVE_SHARE_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    return () => {
      if (transitionTimerRef.current !== null) {
        window.clearTimeout(transitionTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function verifyExistingSession() {
      let hasTabSession = false;
      try {
        hasTabSession =
          window.sessionStorage.getItem(AUTH_SESSION_STORAGE_KEY) === 'true';
      } catch {
        hasTabSession = false;
      }

      if (!hasTabSession) {
        if (!cancelled) setAuthState('unauthenticated');
        return;
      }

      try {
        const response = await fetch('/api/auth', { method: 'GET' });
        const payload = (await response.json()) as {
          authenticated?: boolean;
        };

        if (!cancelled && response.ok && payload.authenticated) {
          const restoredShare = loadStoredShare();
          if (restoredShare) {
            setActiveShare(restoredShare);
          }
          setAuthState('authenticated');
        } else if (!cancelled) {
          clearSessionState();
          setAuthState('unauthenticated');
        }
      } catch {
        if (!cancelled) {
          clearSessionState();
          setAuthState('unauthenticated');
        }
      }
    }

    verifyExistingSession();
    return () => {
      cancelled = true;
    };
  }, [clearSessionState]);

  const handleAuthenticated = useCallback((verifiedPasscode: string) => {
    setPasscode(verifiedPasscode);
    try {
      window.sessionStorage.setItem(AUTH_SESSION_STORAGE_KEY, 'true');
    } catch {
      // Ignore storage errors
    }
    setAuthState('authenticated');
  }, []);

  const handleAuthExpired = useCallback(() => {
    clearSessionState();
    setAuthState('unauthenticated');
    showToast('error', 'Your session has expired. Please unlock again.');
  }, [clearSessionState, showToast]);

  const handleLogout = useCallback(async () => {
    if (isLoggingOut || uploadInFlightRef.current) return;
    setIsLoggingOut(true);

    try {
      await fetch('/api/auth', { method: 'DELETE' });
    } catch {
      // Clear local session regardless of network outcome
    } finally {
      clearSessionState();
      setAuthState('unauthenticated');
      setIsLoggingOut(false);
    }
  }, [clearSessionState, isLoggingOut]);

  const resetUploadState = useCallback(() => {
    if (transitionTimerRef.current !== null) {
      window.clearTimeout(transitionTimerRef.current);
      transitionTimerRef.current = null;
    }
    setUploadStatus('idle');
    setUploadPercent(0);
    setLoadedBytes(0);
    setUploadError(null);
    setValidationError(null);
    setSelectedFile(null);
  }, []);

  const handleUpload = useCallback(async () => {
    if (!selectedFile || uploadInFlightRef.current) return;

    const validation = validateFileForUpload(selectedFile);
    if (!validation.valid || !validation.contentType) {
      setValidationError(validation.error ?? 'Invalid file selected.');
      return;
    }

    uploadInFlightRef.current = true;
    setValidationError(null);
    setUploadError(null);
    setUploadStatus('preparing');
    setUploadPercent(0);
    setLoadedBytes(0);

    const safeFileName = sanitizeUploadFileName(selectedFile.name);
    const clientPayload = JSON.stringify(
      passcode ? { passcode } : { useSession: true },
    );

    try {
      const blob = await upload(safeFileName, selectedFile, {
        access: 'public',
        handleUploadUrl: '/api/upload',
        multipart: true,
        contentType: validation.contentType,
        clientPayload,
        onUploadProgress: (event) => {
          setLoadedBytes(event.loaded);
          const pct = Math.min(100, Math.max(0, event.percentage));
          setUploadPercent(pct);

          if (pct >= 100) {
            setUploadStatus('processing');
          } else if (event.loaded > 0 || pct > 0) {
            setUploadStatus('uploading');
          }
        },
      });

      const uploadedInfo: UploadedFileInfo = {
        url: blob.url,
        pathname: blob.pathname,
        originalName: selectedFile.name,
        size: selectedFile.size,
        contentType: blob.contentType || validation.contentType,
        uploadedAt: new Date().toISOString(),
      };

      setUploadPercent(100);
      setLoadedBytes(selectedFile.size);
      setUploadStatus('complete');

      transitionTimerRef.current = window.setTimeout(() => {
        setActiveShare(uploadedInfo);
        saveStoredShare(uploadedInfo);
        setSelectedFile(null);
        setUploadStatus('idle');
        setUploadPercent(0);
        setLoadedBytes(0);
        transitionTimerRef.current = null;
      }, 450);
    } catch (error) {
      const message =
        error instanceof Error && error.message
          ? error.message
          : 'An unexpected error occurred while uploading the file.';

      const normalized = message.toLowerCase();
      if (
        normalized.includes('unauthorized') ||
        normalized.includes('invalid administrator passcode') ||
        normalized.includes('401')
      ) {
        uploadInFlightRef.current = false;
        handleAuthExpired();
        return;
      }

      setUploadStatus('failed');
      setUploadError(message);
    } finally {
      uploadInFlightRef.current = false;
    }
  }, [handleAuthExpired, passcode, selectedFile]);

  const handleDeleted = useCallback(
    (deletedFileName: string) => {
      setActiveShare(null);
      saveStoredShare(null);
      resetUploadState();
      showToast('success', `"${deletedFileName}" was permanently deleted.`);
    },
    [resetUploadState, showToast],
  );

  const handleUploadAnother = useCallback(() => {
    setActiveShare(null);
    saveStoredShare(null);
    resetUploadState();
  }, [resetUploadState]);

  const isUploadingActive =
    uploadStatus === 'preparing' ||
    uploadStatus === 'uploading' ||
    uploadStatus === 'processing';

  if (authState === 'checking') {
    return (
      <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#06101d]">
        <OceanBackdrop />
        <div className="relative z-10 flex items-center gap-2.5 border-2 border-[#4be3ff] bg-[#0a1626]/95 px-5 py-3 font-pixel text-xs uppercase tracking-[0.2em] text-[#4be3ff] shadow-[0_0_24px_rgba(75,227,255,0.28)]">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          <span>Checking session…</span>
        </div>
      </main>
    );
  }

  if (authState === 'unauthenticated') {
    return (
      <>
        <AuthGate onAuthenticated={handleAuthenticated} />
        <Toast toast={toast} onDismiss={() => setToast(null)} />
      </>
    );
  }

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-between overflow-hidden px-4 py-8 sm:py-10">
      <OceanBackdrop compact />

      <Header
        onLogout={handleLogout}
        isLoggingOut={isLoggingOut}
        disableLogout={isUploadingActive}
      />

      {/* Sky Zone: Same iconic pixel wordmark as the landing page */}
      <header className="relative z-10 flex min-h-[34vh] w-full max-w-3xl flex-col items-center justify-center pt-6 text-center sm:min-h-[38vh]">
        <h1 className="font-display pixel-title-chromatic select-none text-5xl font-bold uppercase tracking-[0.12em] sm:text-7xl md:text-8xl">
          DROPVAULT
        </h1>

        <p className="font-pixel mt-2.5 text-xs uppercase tracking-[0.3em] text-[#0988a8] sm:mt-3.5 sm:text-sm sm:tracking-[0.36em]">
          {activeShare ? 'LINK READY TO SHARE' : 'THE TEMPORARY FILE DROP'}
        </p>

        <p className="mt-2.5 max-w-xl font-mono text-[11px] tracking-[0.06em] text-[#173650]/90 sm:text-xs">
          {activeShare
            ? 'copy your public url below · delete anytime to free storage'
            : `${MAX_FILE_SIZE_LABEL} max · direct blob upload · instant links · delete anytime`}
        </p>
      </header>

      {/* Deep Ocean Zone: Upload, Progress, or Share Arcade Boxes */}
      <div className="relative z-10 flex w-full max-w-lg flex-1 flex-col justify-center pb-2 pt-6 sm:max-w-xl sm:pt-8">
        {activeShare ? (
          <ShareCard
            file={activeShare}
            passcode={passcode}
            onDeleted={handleDeleted}
            onUploadAnother={handleUploadAnother}
            onAuthExpired={handleAuthExpired}
          />
        ) : uploadStatus === 'idle' ? (
          <UploadZone
            selectedFile={selectedFile}
            onFileSelect={setSelectedFile}
            onUpload={handleUpload}
            disabled={isUploadingActive}
            validationError={validationError}
            onValidationError={setValidationError}
          />
        ) : (
          <UploadProgress
            status={uploadStatus}
            fileName={selectedFile?.name ?? 'File'}
            fileSize={selectedFile?.size ?? 0}
            percentage={uploadPercent}
            loadedBytes={loadedBytes}
            errorMessage={uploadError}
            onRetry={uploadStatus === 'failed' ? handleUpload : undefined}
            onReset={uploadStatus === 'failed' ? resetUploadState : undefined}
          />
        )}

        {/* Storage & transfer allowance notice */}
        <footer className="mt-5">
          <div className="flex items-start gap-2 border border-slate-800/80 bg-[#040c16]/70 px-3.5 py-2.5 font-mono text-[10px] leading-relaxed text-slate-400 sm:text-[11px]">
            <Info
              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#4be3ff]/70"
              aria-hidden="true"
            />
            <p>
              Deleting files frees up your Vercel Blob Hobby storage allocation
              (1 GB). However, file downloads still count toward the 10 GB/month
              transfer allowance.
            </p>
          </div>
        </footer>
      </div>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </main>
  );
}
