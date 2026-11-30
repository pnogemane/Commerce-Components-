import {
  CheckCircle2,
  ChevronDown,
  Download,
  Package,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { Button } from '@/src/components/Button';
import { EmptyState } from '@/src/components/EmptyState';
import { ErrorBanner } from '@/src/components/ErrorBanner';
import { LoadingSpinner } from '@/src/components/LoadingSpinner';
import { Panel } from '@/src/components/Panel';
import type { UseExportPollingState } from '@/src/hooks/useExportPolling';
import type { BackendComponentSummary, ExportFormat } from '@/src/types/commerce';

interface ExportConfigPanelProps {
  exportName: string;
  onExportNameChange: (name: string) => void;
  storefrontId: string;
  onStorefrontIdChange: (value: string) => void;
  format: ExportFormat;
  selectedComponents: BackendComponentSummary[];
  onRemoveComponent: (componentId: string) => void;
  onClearSelected: () => void;
  activeExportId: string | null;
  isSubmitting: boolean;
  submitError: string | null;
  onDismissSubmitError: () => void;
  onStartExport: () => void;
  polling: UseExportPollingState;
}

export function ExportConfigPanel({
  exportName,
  onExportNameChange,
  storefrontId,
  onStorefrontIdChange,
  format,
  selectedComponents,
  onRemoveComponent,
  onClearSelected,
  activeExportId,
  isSubmitting,
  submitError,
  onDismissSubmitError,
  onStartExport,
  polling,
}: ExportConfigPanelProps) {
  const canExport =
    selectedComponents.length > 0 && !isSubmitting && !polling.isPolling;

  return (
    <Panel
      title="Export Config"
      subtitle="Backend bundle job"
      className="min-h-[420px] lg:min-h-0"
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onStartExport();
        }}
        className="flex-1 min-h-0 flex flex-col"
      >
        <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-5">
          <div>
            <label
              htmlFor="export-bundle-name"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Export name
            </label>
            <input
              id="export-bundle-name"
              type="text"
              value={exportName}
              onChange={(event) => onExportNameChange(event.target.value)}
              placeholder="e.g. storefront-ui-bundle"
              className="w-full min-h-10 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1"
            />
          </div>

          <div>
            <label
              htmlFor="export-storefront-id"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Storefront ID (optional)
            </label>
            <input
              id="export-storefront-id"
              type="text"
              value={storefrontId}
              onChange={(event) => onStorefrontIdChange(event.target.value)}
              placeholder="e.g. uk-flagship"
              className="w-full min-h-10 rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1"
            />
          </div>

          <div>
            <label
              htmlFor="export-bundle-format"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Format
            </label>
            <div className="relative">
              <select
                id="export-bundle-format"
                value={format}
                onChange={() => {
                  // Only "offline-bundle" is supported.
                }}
                className="w-full min-h-10 appearance-none rounded-lg border border-slate-300 bg-white pl-3 pr-9 py-2 font-mono text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1 cursor-pointer"
              >
                <option value="offline-bundle">offline-bundle</option>
              </select>
              <ChevronDown
                aria-hidden="true"
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500"
              />
            </div>
            <p className="mt-1.5 text-xs text-slate-500">
              Backend API creates an offline-bundle package using Azure Key Vault
              Managed Identity.
            </p>
          </div>

          <div className="border-t border-slate-200 pt-4">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h3 className="text-xs font-medium text-slate-700">
                Selected components{' '}
                <span className="font-mono tabular-nums text-slate-500">
                  ({selectedComponents.length})
                </span>
              </h3>

              {selectedComponents.length > 0 ? (
                <button
                  type="button"
                  onClick={onClearSelected}
                  className="text-xs font-medium text-slate-600 hover:text-slate-900 underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded px-1 py-0.5 cursor-pointer"
                >
                  Clear all
                </button>
              ) : null}
            </div>

            {selectedComponents.length === 0 ? (
              <div className="rounded-lg border border-slate-200 bg-slate-50">
                <EmptyState
                  title="No components selected"
                  description="Check components in the Components panel to include them in this backend export."
                  icon={<Package className="h-4 w-4" />}
                  className="py-8 px-4"
                />
              </div>
            ) : (
              <ul
                aria-label="Selected components for export"
                className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white"
              >
                {selectedComponents.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-3 px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-slate-900 truncate">
                        {item.name}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        <span>{item.category}</span>
                        <span aria-hidden="true"> · </span>
                        <span className="font-mono">{item.id}</span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveComponent(item.id)}
                      aria-label={`Remove ${item.name} from selected components`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 shrink-0 cursor-pointer"
                    >
                      <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {submitError ? (
            <ErrorBanner
              title="Export submission failed"
              message={submitError}
              onDismiss={onDismissSubmitError}
            />
          ) : null}

          {activeExportId ? (
            <div
              role="status"
              aria-live="polite"
              className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 space-y-3"
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-medium text-slate-900">Export Job</span>
                <span className="font-mono text-slate-600 truncate">
                  {activeExportId}
                </span>
              </div>

              {polling.isPolling ? (
                <LoadingSpinner
                  size="sm"
                  label={`Status: ${polling.status ?? 'queued'} (checking every 3s)...`}
                />
              ) : null}

              {polling.error ? (
                <ErrorBanner
                  title="Export status error"
                  message={polling.error}
                  onRetry={() => void polling.refreshStatus()}
                />
              ) : null}

              {polling.status === 'completed' ? (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-medium text-emerald-800">
                    <CheckCircle2
                      aria-hidden="true"
                      className="h-4 w-4 text-emerald-700 shrink-0"
                    />
                    <span>Export completed</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {polling.downloadUrl ? (
                      <a
                        href={polling.downloadUrl}
                        download={
                          polling.downloadUrl.startsWith('blob:')
                            ? `${activeExportId ?? 'mock-export'}.json`
                            : undefined
                        }
                        target={
                          polling.downloadUrl.startsWith('blob:') ? undefined : '_blank'
                        }
                        rel="noopener noreferrer"
                        className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 whitespace-nowrap shrink-0"
                      >
                        <Download aria-hidden="true" className="h-3.5 w-3.5" />
                        Download
                      </a>
                    ) : null}

                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => void polling.refreshStatus()}
                    >
                      <RefreshCw aria-hidden="true" className="h-3.5 w-3.5" />
                      Refresh link
                    </Button>
                  </div>

                  <p className="text-xs text-slate-500">
                    Download links expire after about 15 minutes and are never saved. If
                    a link expires, click Refresh link.
                  </p>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="border-t border-slate-200 bg-slate-50/70 p-5 shrink-0 space-y-2">
          <Button
            type="submit"
            variant="primary"
            size="md"
            disabled={!canExport}
            className="w-full"
          >
            {isSubmitting
              ? 'Starting export...'
              : polling.isPolling
                ? 'Export in progress...'
                : 'Export'}
          </Button>
          {selectedComponents.length === 0 ? (
            <p className="text-xs text-slate-500">
              Select at least one component to enable backend export.
            </p>
          ) : null}
        </div>
      </form>
    </Panel>
  );
}
