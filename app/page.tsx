'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { upload } from '@vercel/blob/client';
import { HardDrive, Info, Loader2 } from 'lucide-react';
import { AuthGate } from '@/components/AuthGate';
import { Header } from '@/components/Header';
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
      <main className="flex min-h-screen items-center justify-center bg-[#09090b]">
        <div className="flex items-center gap-2.5 text-sm text-zinc-400">
          <Loader2 className="h-4 w-4 animate-spin text-blue-400" aria-hidden="true" />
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
    <div className="relative flex min-h-screen flex-col bg-[#09090b]">
      {/* Subtle top ambient light */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-[420px] bg-[radial-gradient(ellipse_55%_45%_at_50%_0%,rgba(59,130,246,0.09),transparent_70%)]"
      />

      <Header
        onLogout={handleLogout}
        isLoggingOut={isLoggingOut}
        disableLogout={isUploadingActive}
      />

      <main className="relative z-10 mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-4 py-10 sm:px-6 sm:py-14">
        <div className="mb-7 text-center sm:text-left">
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-50 sm:text-3xl">
            {activeShare ? 'Share your file' : 'Upload a temporary file'}
          </h1>
          <p className="mt-1.5 text-sm text-zinc-400">
            {activeShare
              ? 'Copy the generated public URL below, or delete the file permanently when you are done.'
              : `Direct multipart uploads up to ${MAX_FILE_SIZE_LABEL} with instant public share links.`}
          </p>
        </div>

        {activeShare ? (
          <ShareCard
            file={activeShare}
            passcode={passcode}
            onDeleted={handleDeleted}
            onUploadAnother={handleUploadAnother}
            onAuthExpired={handleAuthExpired}
          />
        ) : (
          <section className="rounded-2xl border border-zinc-800/90 bg-[#111114]/95 p-5 shadow-2xl shadow-black/40 sm:p-7">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-zinc-500">
                <HardDrive className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
                <span>Direct Blob Upload</span>
              </div>
              <span className="rounded-full border border-zinc-800 bg-zinc-900 px-2.5 py-0.5 font-mono text-[11px] font-medium text-zinc-400">
                Max {MAX_FILE_SIZE_LABEL}
              </span>
            </div>

            {uploadStatus === 'idle' ? (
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
          </section>
        )}

        {/* Storage & transfer allowance notice */}
        <footer className="mt-8">
          <div className="flex items-start gap-2.5 rounded-xl border border-zinc-800/70 bg-zinc-950/50 px-4 py-3 text-xs leading-relaxed text-zinc-500">
            <Info
              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-500"
              aria-hidden="true"
            />
            <p>
              Deleting files frees up your Vercel Blob Hobby storage allocation
              (1 GB). However, file downloads still count toward the 10 GB/month
              transfer allowance.
            </p>
          </div>
        </footer>
      </main>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
