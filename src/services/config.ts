export const DEFAULT_API_URL = 'https://commerce-components-api.azurewebsites.net/api';

const LOCAL_STORAGE_API_URL_KEY = 'API_URL';

declare global {
  interface Window {
    CONFIG?: {
      API_URL?: unknown;
    };
  }
}

function normalizeValidApiUrl(candidate: unknown): string | null {
  if (typeof candidate !== 'string') {
    return null;
  }

  const trimmed = candidate.trim();
  if (!trimmed) {
    return null;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    // Reject URLs containing embedded credentials or query strings.
    if (parsed.username || parsed.password || parsed.search || parsed.hash) {
      return null;
    }
    return trimmed.replace(/\/+$/, '');
  } catch {
    return null;
  }
}

/**
 * Resolves the sole runtime configuration value (API_URL) in strict order:
 * 1. window.CONFIG.API_URL (set by public/config.js)
 * 2. localStorage.getItem('API_URL')
 * 3. DEFAULT_API_URL
 *
 * Refuses to resolve or expose any other configuration key.
 */
export function getApiBaseUrl(): string {
  if (typeof window !== 'undefined') {
    const windowConfigured = normalizeValidApiUrl(window.CONFIG?.API_URL);
    if (windowConfigured) {
      return windowConfigured;
    }

    try {
      const localStorageConfigured = normalizeValidApiUrl(
        window.localStorage.getItem(LOCAL_STORAGE_API_URL_KEY),
      );
      if (localStorageConfigured) {
        return localStorageConfigured;
      }
    } catch {
      // Ignore storage access errors in restricted browser contexts.
    }
  }

  return DEFAULT_API_URL;
}

export function sanitizeUrlOriginPath(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    return `${parsed.origin}${parsed.pathname}`;
  } catch {
    return '[invalid-url]';
  }
}
