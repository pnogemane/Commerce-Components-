import { getApiBaseUrl, sanitizeUrlOriginPath } from '@/src/services/config';
import type {
  BackendComponentDetail,
  BackendComponentSummary,
  CreateExportRequest,
  CreateExportResponse,
  ExportJobStatus,
  ExportStatusResponse,
} from '@/src/types/commerce';

const REQUEST_TIMEOUT_MS = 15_000;
const MOCK_QUEUED_MS = 3_000;
const MOCK_COMPLETED_MS = 10_000;

interface ConfigWithMockFlag {
  API_URL?: unknown;
  MOCK_API?: unknown;
}

const MOCK_COMPONENTS: BackendComponentDetail[] = [
  {
    id: '11111111-1111-4111-8111-111111111101',
    name: 'Featured Product Grid',
    slug: 'featured-product-grid',
    category: 'Product Display',
    version: '1.2.0',
    description:
      'Responsive multi-column storefront product grid with configurable heading, column density, and pricing visibility.',
    configSchemaJson: JSON.stringify({
      type: 'object',
      required: ['heading', 'columns', 'cardStyle', 'accentColour'],
      properties: {
        heading: {
          type: 'string',
          title: 'Section heading',
          default: 'Featured Collection',
        },
        columns: {
          type: 'number',
          title: 'Desktop columns',
          default: 3,
          minimum: 2,
          maximum: 4,
        },
        showPrices: {
          type: 'boolean',
          title: 'Show unit prices',
          description: 'Display product pricing beneath each item title.',
          default: true,
        },
        cardStyle: {
          type: 'string',
          title: 'Card layout',
          enum: ['bordered', 'minimal', 'compact'],
          default: 'bordered',
        },
        accentColour: {
          type: 'string',
          format: 'colour',
          title: 'Accent colour',
          default: '#1d4ed8',
        },
      },
    }),
    sampleDataJson: {
      componentName: 'Featured Product Grid',
      category: 'Product Display',
      version: '1.2.0',
      sampleItems: [
        { sku: 'PRD-101', title: 'Ceramic Pour-Over Kettle', price: '$68.00' },
        { sku: 'PRD-102', title: 'Linen Table Runner', price: '$42.00' },
        { sku: 'PRD-103', title: 'Stoneware Mug Set', price: '$54.00' },
      ],
    },
  },
  {
    id: '11111111-1111-4111-8111-111111111102',
    name: 'Quick-View Product Card',
    slug: 'quick-view-product-card',
    category: 'Product Display',
    version: '1.0.4',
    description:
      'Single-SKU product card supporting stock badge text, quantity cap, and variant swatch alignment.',
    configSchemaJson: JSON.stringify({
      type: 'object',
      required: ['ctaLabel', 'maxQuantity', 'imageAspect', 'highlightColour'],
      properties: {
        ctaLabel: {
          type: 'string',
          title: 'Action button label',
          default: 'Add to bag',
        },
        maxQuantity: {
          type: 'number',
          title: 'Max order quantity',
          default: 5,
          minimum: 1,
          maximum: 20,
        },
        showStockStatus: {
          type: 'boolean',
          title: 'Show inventory notice',
          description: 'Render stock availability beneath the SKU reference.',
          default: true,
        },
        imageAspect: {
          type: 'string',
          title: 'Media aspect ratio',
          enum: ['4:3', '1:1', '3:4'],
          default: '4:3',
        },
        highlightColour: {
          type: 'string',
          format: 'colour',
          title: 'Highlight colour',
          default: '#0f766e',
        },
      },
    }),
    sampleDataJson: {
      componentName: 'Quick-View Product Card',
      category: 'Product Display',
      version: '1.0.4',
      sampleItems: [
        { sku: 'PRD-204', title: 'Brushed Steel Desk Lamp', price: '$118.00' },
      ],
    },
  },
  {
    id: '22222222-2222-4222-8222-222222222201',
    name: 'Cart Summary Drawer',
    slug: 'cart-summary-drawer',
    category: 'Checkout',
    version: '2.1.0',
    description:
      'Slide-over bag summary displaying line items, free-shipping threshold progress, and checkout button.',
    configSchemaJson: JSON.stringify({
      type: 'object',
      required: ['drawerTitle', 'freeShippingThreshold', 'currencyDisplay', 'primaryColour'],
      properties: {
        drawerTitle: {
          type: 'string',
          title: 'Drawer title',
          default: 'Your Bag',
        },
        freeShippingThreshold: {
          type: 'number',
          title: 'Free shipping threshold',
          default: 75,
          minimum: 0,
          maximum: 500,
        },
        enablePromoInput: {
          type: 'boolean',
          title: 'Allow promo code entry',
          description: 'Show a collapsible discount code input above totals.',
          default: false,
        },
        currencyDisplay: {
          type: 'string',
          title: 'Currency format',
          enum: ['symbol', 'iso-code', 'symbol-and-code'],
          default: 'symbol',
        },
        primaryColour: {
          type: 'string',
          format: 'colour',
          title: 'Primary button colour',
          default: '#1e40af',
        },
      },
    }),
    sampleDataJson: {
      componentName: 'Cart Summary Drawer',
      category: 'Checkout',
      version: '2.1.0',
      sampleItems: [
        { sku: 'BAG-301', title: 'Merino Knit Scarf', price: '$58.00' },
        { sku: 'BAG-302', title: 'Canvas Tote Bag', price: '$34.00' },
      ],
    },
  },
  {
    id: '22222222-2222-4222-8222-222222222202',
    name: 'Express Order Review',
    slug: 'express-order-review',
    category: 'Checkout',
    version: '1.4.2',
    description:
      'Compact order confirmation ledger showing tax lines, delivery estimate, and customer support note.',
    configSchemaJson: JSON.stringify({
      type: 'object',
      required: ['reviewHeading', 'taxRatePercent', 'shippingMethod', 'badgeColour'],
      properties: {
        reviewHeading: {
          type: 'string',
          title: 'Review heading',
          default: 'Order Summary',
        },
        taxRatePercent: {
          type: 'number',
          title: 'Estimated tax (%)',
          default: 8,
          minimum: 0,
          maximum: 30,
        },
        showDeliveryEstimate: {
          type: 'boolean',
          title: 'Show delivery window',
          description: 'Include estimated dispatch timeframe in the header.',
          default: true,
        },
        shippingMethod: {
          type: 'string',
          title: 'Default shipping tier',
          enum: ['standard', 'express', 'pickup'],
          default: 'standard',
        },
        badgeColour: {
          type: 'string',
          format: 'colour',
          title: 'Status accent colour',
          default: '#15803d',
        },
      },
    }),
    sampleDataJson: {
      componentName: 'Express Order Review',
      category: 'Checkout',
      version: '1.4.2',
      sampleItems: [
        { sku: 'ORD-401', title: 'Standard Courier Delivery', price: '$6.00' },
        { sku: 'ORD-402', title: 'Subtotal (2 items)', price: '$92.00' },
      ],
    },
  },
];

interface MockExportRecord {
  createdAt: number;
  componentIds: string[];
  storefrontId?: string;
}

const mockExportRegistry = new Map<string, MockExportRecord>();
const mockModeListeners = new Set<(active: boolean) => void>();
let mockModeActivatedByNetworkFallback = false;

function isConfiguredMockApi(): boolean {
  if (typeof window === 'undefined') return false;
  const config = window.CONFIG as ConfigWithMockFlag | undefined;
  return config?.MOCK_API === true;
}

export function isMockModeActive(): boolean {
  return isConfiguredMockApi() || mockModeActivatedByNetworkFallback;
}

function activateMockMode(): void {
  if (!mockModeActivatedByNetworkFallback) {
    mockModeActivatedByNetworkFallback = true;
    for (const listener of mockModeListeners) {
      listener(true);
    }
  }
}

export function subscribeMockMode(listener: (active: boolean) => void): () => void {
  mockModeListeners.add(listener);
  return () => {
    mockModeListeners.delete(listener);
  };
}

function createMockDownloadUrl(exportId: string, record?: MockExportRecord): string {
  const payload = {
    exportId,
    format: 'offline-bundle',
    mode: 'mock-data',
    componentIds: record?.componentIds ?? [],
    storefrontId: record?.storefrontId ?? null,
    generatedAt: new Date().toISOString(),
  };

  if (typeof Blob !== 'undefined' && typeof URL !== 'undefined' && URL.createObjectURL) {
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    return URL.createObjectURL(blob);
  }

  return `https://commerce-components-api.azurewebsites.net/mock-exports/${encodeURIComponent(exportId)}.json`;
}

function mockListComponents(category?: string): BackendComponentSummary[] {
  const items =
    category && category !== 'All'
      ? MOCK_COMPONENTS.filter((item) => item.category === category)
      : MOCK_COMPONENTS;

  return items.map(({ configSchemaJson: _schema, sampleDataJson: _data, ...summary }) => ({
    ...summary,
  }));
}

function mockGetComponent(id: string): BackendComponentDetail {
  const match = MOCK_COMPONENTS.find((item) => item.id === id);
  if (!match) {
    throw new ApiClientError(`Mock component "${id}" was not found.`, { status: 404 });
  }
  return { ...match };
}

function mockCreateExport(body: CreateExportRequest): CreateExportResponse {
  const exportId = `mock-export-${Date.now().toString(36)}`;
  mockExportRegistry.set(exportId, {
    createdAt: Date.now(),
    componentIds: [...body.componentIds],
    storefrontId: body.storefrontId?.trim() || undefined,
  });

  return {
    exportId,
    status: 'queued',
  };
}

function mockGetExportStatus(exportId: string): ExportStatusResponse {
  const record = mockExportRegistry.get(exportId);
  if (!record) {
    return {
      exportId,
      status: 'completed',
      downloadUrl: createMockDownloadUrl(exportId),
    };
  }

  const elapsed = Date.now() - record.createdAt;
  if (elapsed < MOCK_QUEUED_MS) {
    return {
      exportId,
      status: 'queued',
    };
  }

  if (elapsed < MOCK_COMPLETED_MS) {
    return {
      exportId,
      status: 'processing',
    };
  }

  return {
    exportId,
    status: 'completed',
    downloadUrl: createMockDownloadUrl(exportId, record),
  };
}

export class ApiClientError extends Error {
  readonly status?: number;
  readonly isNetworkError: boolean;
  readonly isTimeout: boolean;

  constructor(
    message: string,
    options?: { status?: number; isNetworkError?: boolean; isTimeout?: boolean },
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.status = options?.status;
    this.isNetworkError = Boolean(options?.isNetworkError);
    this.isTimeout = Boolean(options?.isTimeout);
  }
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return null;
}

function readStringField(
  record: Record<string, unknown>,
  keys: string[],
  fallback = '',
): string {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'string' && value.trim()) {
      return value.trim();
    }
  }
  return fallback;
}

function normalizeComponentSummary(raw: unknown): BackendComponentSummary {
  const rec = asRecord(raw) ?? {};
  const id = readStringField(rec, ['id', 'Id']);
  const name = readStringField(rec, ['name', 'Name'], id || 'Unnamed component');
  const slug = readStringField(
    rec,
    ['slug', 'Slug'],
    name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || id,
  );

  return {
    id,
    name,
    slug,
    category: readStringField(rec, ['category', 'Category'], 'Uncategorized'),
    version: readStringField(rec, ['version', 'Version'], '1.0.0'),
    description: readStringField(rec, ['description', 'Description']) || undefined,
  };
}

function normalizeComponentDetail(raw: unknown): BackendComponentDetail {
  const rec = asRecord(raw) ?? {};
  const summary = normalizeComponentSummary(rec);
  const rawSchema = rec.configSchemaJson ?? rec.ConfigSchemaJson ?? null;
  const rawSampleData = rec.sampleDataJson ?? rec.SampleDataJson ?? null;

  return {
    ...summary,
    configSchemaJson:
      typeof rawSchema === 'string' || (rawSchema && typeof rawSchema === 'object')
        ? (rawSchema as string | Record<string, unknown>)
        : null,
    sampleDataJson:
      typeof rawSampleData === 'string' ||
      (rawSampleData && typeof rawSampleData === 'object')
        ? (rawSampleData as string | Record<string, unknown> | Array<unknown>)
        : null,
  };
}

function normalizeExportStatus(raw: unknown): ExportJobStatus {
  const value = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
  if (
    value === 'queued' ||
    value === 'processing' ||
    value === 'completed' ||
    value === 'failed'
  ) {
    return value;
  }
  return 'queued';
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const baseUrl = getApiBaseUrl();
  const targetUrl = `${baseUrl}${path}`;
  const safeEndpointLabel = sanitizeUrlOriginPath(targetUrl);

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    // Do not send any Authorization header, API key, or credential from the front end.
    const response = await fetch(targetUrl, {
      ...init,
      headers: {
        Accept: 'application/json',
        ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      },
      signal: controller.signal,
    });

    if (!response.ok) {
      let detailMessage = '';
      try {
        const errorBody = await response.json();
        const errRec = asRecord(errorBody);
        if (errRec) {
          detailMessage = readStringField(errRec, [
            'message',
            'Message',
            'error',
            'Error',
            'title',
            'detail',
          ]);
        }
      } catch {
        // Response body is not JSON; fall back to HTTP status text.
      }

      const statusText = response.statusText ? ` ${response.statusText}` : '';
      const message = detailMessage
        ? `Backend API returned HTTP ${response.status}: ${detailMessage}`
        : `Backend API returned HTTP ${response.status}${statusText} for ${safeEndpointLabel}.`;

      throw new ApiClientError(message, { status: response.status });
    }

    if (response.status === 204) {
      return {} as T;
    }

    return (await response.json()) as T;
  } catch (error) {
    if (error instanceof ApiClientError) {
      throw error;
    }

    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new ApiClientError(
        `Request timed out after ${REQUEST_TIMEOUT_MS / 1000}s while contacting ${safeEndpointLabel}.`,
        { isTimeout: true },
      );
    }

    if (error instanceof TypeError) {
      throw new ApiClientError(
        `Unable to reach the backend API (${safeEndpointLabel}). Check network connectivity or CORS configuration on the API server.`,
        { isNetworkError: true },
      );
    }

    throw new ApiClientError(
      `Unexpected error while communicating with ${safeEndpointLabel}.`,
    );
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export async function listComponents(
  category?: string,
): Promise<BackendComponentSummary[]> {
  if (isMockModeActive()) {
    return mockListComponents(category);
  }

  const query =
    category && category !== 'All'
      ? `?category=${encodeURIComponent(category)}`
      : '';

  try {
    const data = await requestJson<unknown>(`/components${query}`, { method: 'GET' });

    if (Array.isArray(data)) {
      return data.map(normalizeComponentSummary);
    }

    const record = asRecord(data);
    if (record) {
      const items = record.items ?? record.Items ?? record.components ?? record.Components;
      if (Array.isArray(items)) {
        return items.map(normalizeComponentSummary);
      }
    }

    return [];
  } catch (error) {
    if (error instanceof ApiClientError && error.isNetworkError) {
      activateMockMode();
      return mockListComponents(category);
    }
    throw error;
  }
}

export async function getComponent(id: string): Promise<BackendComponentDetail> {
  const trimmedId = id.trim();
  if (!trimmedId) {
    throw new ApiClientError('A valid component ID is required.');
  }

  if (isMockModeActive()) {
    return mockGetComponent(trimmedId);
  }

  try {
    const data = await requestJson<unknown>(
      `/components/${encodeURIComponent(trimmedId)}`,
      { method: 'GET' },
    );
    return normalizeComponentDetail(data);
  } catch (error) {
    if (error instanceof ApiClientError && error.isNetworkError) {
      activateMockMode();
      return mockGetComponent(trimmedId);
    }
    throw error;
  }
}

export async function createExport(
  body: CreateExportRequest,
): Promise<CreateExportResponse> {
  if (isMockModeActive()) {
    return mockCreateExport(body);
  }

  const payload: CreateExportRequest = {
    componentIds: body.componentIds,
    format: 'offline-bundle',
    ...(body.storefrontId?.trim() ? { storefrontId: body.storefrontId.trim() } : {}),
  };

  try {
    const data = await requestJson<unknown>('/export', {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    const rec = asRecord(data) ?? {};
    const exportId = readStringField(rec, ['exportId', 'ExportId', 'id', 'Id']);
    if (!exportId) {
      throw new ApiClientError(
        'Backend API response from POST /export did not include an exportId.',
      );
    }

    return {
      exportId,
      status: normalizeExportStatus(rec.status ?? rec.Status),
    };
  } catch (error) {
    if (error instanceof ApiClientError && error.isNetworkError) {
      activateMockMode();
      return mockCreateExport(body);
    }
    throw error;
  }
}

export async function getExportStatus(
  exportId: string,
): Promise<ExportStatusResponse> {
  const trimmedId = exportId.trim();
  if (!trimmedId) {
    throw new ApiClientError('A valid export ID is required.');
  }

  if (isMockModeActive() || mockExportRegistry.has(trimmedId)) {
    return mockGetExportStatus(trimmedId);
  }

  try {
    const data = await requestJson<unknown>(
      `/export/${encodeURIComponent(trimmedId)}`,
      { method: 'GET' },
    );

    const rec = asRecord(data) ?? {};
    const downloadUrl = readStringField(rec, ['downloadUrl', 'DownloadUrl']) || undefined;
    const errorMessage =
      readStringField(rec, ['errorMessage', 'ErrorMessage', 'error', 'Error']) ||
      undefined;

    return {
      exportId: readStringField(rec, ['exportId', 'ExportId'], trimmedId),
      status: normalizeExportStatus(rec.status ?? rec.Status),
      downloadUrl,
      errorMessage,
    };
  } catch (error) {
    if (error instanceof ApiClientError && error.isNetworkError) {
      activateMockMode();
      return mockGetExportStatus(trimmedId);
    }
    throw error;
  }
}
