import { useCallback, useMemo, useState } from 'react';
import { useExportPolling } from '@/src/hooks/useExportPolling';
import { createExport } from '@/src/services/apiClient';
import type {
  BackendComponentSummary,
  ExportFormat,
  ExportJobStatus,
} from '@/src/types/commerce';

export function useExportConfig(catalog: BackendComponentSummary[]) {
  const [exportName, setExportName] = useState('commerce-ui-bundle');
  const [storefrontId, setStorefrontId] = useState('');
  const [format] = useState<ExportFormat>('offline-bundle');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const [activeExportId, setActiveExportId] = useState<string | null>(null);
  const [initialStatus, setInitialStatus] = useState<ExportJobStatus | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const polling = useExportPolling(activeExportId, initialStatus);

  const isSelected = useCallback(
    (componentId: string) => selectedIds.includes(componentId),
    [selectedIds],
  );

  const toggleComponent = useCallback((componentId: string) => {
    setSelectedIds((prev) =>
      prev.includes(componentId)
        ? prev.filter((id) => id !== componentId)
        : [...prev, componentId],
    );
  }, []);

  const removeComponent = useCallback((componentId: string) => {
    setSelectedIds((prev) => prev.filter((id) => id !== componentId));
  }, []);

  const clearSelected = useCallback(() => {
    setSelectedIds([]);
  }, []);

  const selectedComponents = useMemo(
    () => catalog.filter((item) => selectedIds.includes(item.id)),
    [catalog, selectedIds],
  );

  const startBackendExport = useCallback(async () => {
    if (selectedIds.length === 0 || isSubmitting) {
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);
    polling.resetPolling();

    try {
      const response = await createExport({
        componentIds: selectedIds,
        storefrontId: storefrontId.trim() || undefined,
        format: 'offline-bundle',
      });
      setInitialStatus(response.status);
      setActiveExportId(response.exportId);
    } catch (err) {
      setActiveExportId(null);
      setInitialStatus(null);
      setSubmitError(
        err instanceof Error ? err.message : 'Unable to start export job.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }, [selectedIds, storefrontId, isSubmitting, polling]);

  return {
    exportName,
    setExportName,
    storefrontId,
    setStorefrontId,
    format,
    selectedIds,
    selectedComponents,
    isSelected,
    toggleComponent,
    removeComponent,
    clearSelected,
    activeExportId,
    isSubmitting,
    submitError,
    clearSubmitError: () => setSubmitError(null),
    startBackendExport,
    polling,
  };
}
