import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ApiClientError,
  getComponent,
  isMockModeActive,
  listComponents,
  subscribeMockMode,
} from '@/src/services/apiClient';
import { getApiBaseUrl, sanitizeUrlOriginPath } from '@/src/services/config';
import type {
  BackendComponentDetail,
  BackendComponentSummary,
  ConnectionStatusInfo,
} from '@/src/types/commerce';
import { filterComponents } from '@/src/utils/filterComponents';

export function useComponentCatalog() {
  const [components, setComponents] = useState<BackendComponentSummary[]>([]);
  const [knownCategories, setKnownCategories] = useState<string[]>(['All']);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [isMockMode, setIsMockMode] = useState<boolean>(() => isMockModeActive());

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatusInfo>({
    state: 'checking',
    label: 'Checking API',
    detail: sanitizeUrlOriginPath(getApiBaseUrl()),
  });

  const [previewComponentId, setPreviewComponentId] = useState<string | null>(null);
  const [previewDetail, setPreviewDetail] = useState<BackendComponentDetail | null>(null);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);

  useEffect(() => {
    setIsMockMode(isMockModeActive());
    return subscribeMockMode((active) => {
      setIsMockMode(active);
    });
  }, []);

  const loadCatalog = useCallback(async (category: string) => {
    setIsLoading(true);
    setError(null);
    const apiDomainLabel = sanitizeUrlOriginPath(getApiBaseUrl());

    setConnectionStatus({
      state: 'checking',
      label: 'Connecting',
      detail: apiDomainLabel,
    });

    try {
      const data = await listComponents(category === 'All' ? undefined : category);
      setComponents(data);
      setKnownCategories((prev) => {
        const merged = new Set(['All', ...prev, ...data.map((item) => item.category)]);
        return Array.from(merged);
      });

      const mockActive = isMockModeActive();
      setIsMockMode(mockActive);
      setConnectionStatus(
        mockActive
          ? {
              state: 'offline',
              label: 'Offline Fallback',
              detail: 'Built-in sample catalog',
            }
          : {
              state: 'connected',
              label: 'API Connected',
              detail: apiDomainLabel,
            },
      );
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to load component catalog.';
      setError(message);

      const isNetworkOrTimeout =
        err instanceof ApiClientError && (err.isNetworkError || err.isTimeout);
      setConnectionStatus({
        state: isNetworkOrTimeout ? 'offline' : 'error',
        label: isNetworkOrTimeout ? 'API Unreachable' : 'API Error',
        detail: apiDomainLabel,
      });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCatalog(selectedCategory);
  }, [loadCatalog, selectedCategory]);

  const loadComponentDetail = useCallback(async (componentId: string) => {
    setIsPreviewLoading(true);
    setPreviewError(null);
    try {
      const detail = await getComponent(componentId);
      setPreviewDetail(detail);
    } catch (err) {
      setPreviewDetail(null);
      setPreviewError(
        err instanceof Error ? err.message : 'Unable to load component details.',
      );
    } finally {
      setIsPreviewLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!previewComponentId) {
      setPreviewDetail(null);
      setPreviewError(null);
      setIsPreviewLoading(false);
      return;
    }

    void loadComponentDetail(previewComponentId);
  }, [previewComponentId, loadComponentDetail]);

  const filteredComponents = useMemo(
    () => filterComponents(components, searchQuery, selectedCategory),
    [components, searchQuery, selectedCategory],
  );

  const clearError = useCallback(() => setError(null), []);

  const reloadCatalog = useCallback(() => {
    void loadCatalog(selectedCategory);
  }, [loadCatalog, selectedCategory]);

  const retryPreview = useCallback(() => {
    if (previewComponentId) {
      void loadComponentDetail(previewComponentId);
    }
  }, [previewComponentId, loadComponentDetail]);

  return {
    components,
    filteredComponents,
    categories: knownCategories,
    searchQuery,
    setSearchQuery,
    selectedCategory,
    setSelectedCategory,
    previewComponentId,
    setPreviewComponentId,
    previewDetail,
    isPreviewLoading,
    previewError,
    retryPreview,
    isLoading,
    error,
    clearError,
    reload: reloadCatalog,
    connectionStatus,
    isMockMode,
  };
}
