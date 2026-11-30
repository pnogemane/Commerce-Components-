import { useCallback, useEffect, useRef, useState } from 'react';
import { getExportStatus } from '@/src/services/apiClient';
import type { ExportJobStatus } from '@/src/types/commerce';

const POLL_INTERVAL_MS = 3_000;
const MAX_POLL_ATTEMPTS = 40; // 2 minutes maximum polling duration

export interface UseExportPollingState {
  status: ExportJobStatus | null;
  downloadUrl: string | null;
  isPolling: boolean;
  error: string | null;
  refreshStatus: () => Promise<void>;
  resetPolling: () => void;
}

export function useExportPolling(
  exportId: string | null,
  initialStatus: ExportJobStatus | null = null,
): UseExportPollingState {
  const [status, setStatus] = useState<ExportJobStatus | null>(initialStatus);
  // Kept strictly in transient React state — never persisted in storage or manifests.
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [isPolling, setIsPolling] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const attemptCountRef = useRef(0);
  const timerRef = useRef<number | null>(null);
  const activeExportIdRef = useRef<string | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const resetPolling = useCallback(() => {
    clearTimer();
    attemptCountRef.current = 0;
    activeExportIdRef.current = null;
    setStatus(null);
    setDownloadUrl(null);
    setIsPolling(false);
    setError(null);
  }, [clearTimer]);

  const pollOnce = useCallback(
    async (targetExportId: string, scheduleNext: boolean) => {
      try {
        const result = await getExportStatus(targetExportId);
        if (activeExportIdRef.current !== targetExportId) {
          return;
        }

        setStatus(result.status);
        setDownloadUrl(result.downloadUrl ?? null);

        if (result.status === 'completed') {
          setIsPolling(false);
          setError(null);
          return;
        }

        if (result.status === 'failed') {
          setIsPolling(false);
          setError(
            result.errorMessage ||
              'The backend export job failed. Check export configuration and try again.',
          );
          return;
        }

        if (scheduleNext) {
          attemptCountRef.current += 1;
          if (attemptCountRef.current >= MAX_POLL_ATTEMPTS) {
            setIsPolling(false);
            setError(
              'Export status polling timed out after 2 minutes. Click "Refresh link" to check status again.',
            );
            return;
          }

          timerRef.current = window.setTimeout(() => {
            void pollOnce(targetExportId, true);
          }, POLL_INTERVAL_MS);
        }
      } catch (err) {
        if (activeExportIdRef.current !== targetExportId) {
          return;
        }
        setIsPolling(false);
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to retrieve export status from backend API.',
        );
      }
    },
    [],
  );

  useEffect(() => {
    clearTimer();
    activeExportIdRef.current = exportId;
    attemptCountRef.current = 0;

    if (!exportId) {
      setStatus(null);
      setDownloadUrl(null);
      setIsPolling(false);
      setError(null);
      return;
    }

    setStatus(initialStatus ?? 'queued');
    setDownloadUrl(null);
    setError(null);
    setIsPolling(true);

    timerRef.current = window.setTimeout(() => {
      void pollOnce(exportId, true);
    }, POLL_INTERVAL_MS);

    return () => {
      clearTimer();
      activeExportIdRef.current = null;
    };
  }, [exportId, initialStatus, clearTimer, pollOnce]);

  const refreshStatus = useCallback(async () => {
    if (!exportId) return;
    clearTimer();
    setError(null);
    setIsPolling(true);
    await pollOnce(exportId, false);
    setIsPolling(false);
  }, [exportId, clearTimer, pollOnce]);

  return {
    status,
    downloadUrl,
    isPolling,
    error,
    refreshStatus,
    resetPolling,
  };
}
