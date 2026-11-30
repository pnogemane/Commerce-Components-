import {
  AlertTriangle,
  Archive,
  Check,
  Download,
  Eye,
  GitBranch,
  Plus,
  X,
} from 'lucide-react';
import { Button } from '@/src/components/Button';
import { EmptyState } from '@/src/components/EmptyState';
import { ErrorBanner } from '@/src/components/ErrorBanner';
import { LoadingSpinner } from '@/src/components/LoadingSpinner';
import { Panel } from '@/src/components/Panel';
import type {
  BackendComponentDetail,
  ConfigFormValues,
  OfflineBundleResult,
  ParsedSchemaField,
} from '@/src/types/commerce';
import { cn } from '@/src/utils/cn';

interface ComponentPreviewPanelProps {
  component: BackendComponentDetail | null;
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
  onClearPreview: () => void;
  isSelectedForExport: boolean;
  onToggleExportSelection: (componentId: string) => void;
  schemaFields: ParsedSchemaField[];
  schemaParseError: string | null;
  formValues: ConfigFormValues;
  fieldErrors: Record<string, string>;
  onFieldChange: (key: string, value: string | number | boolean) => void;
  generatedBundle: OfflineBundleResult | null;
  bundleError: string | null;
  zipSuccessMessage: string | null;
  onBuildOfflineBundle: () => void;
  onDownloadZip: () => void;
  onPushBundleToGitHub: () => void;
  canPushToGitHub: boolean;
  isPushingToGitHub: boolean;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

function resolvePreviewAccent(formValues: ConfigFormValues): string {
  for (const value of Object.values(formValues)) {
    if (typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value.trim())) {
      return value.trim();
    }
  }
  return '#1d4ed8';
}

export function ComponentPreviewPanel({
  component,
  isLoading,
  error,
  onRetry,
  onClearPreview,
  isSelectedForExport,
  onToggleExportSelection,
  schemaFields,
  schemaParseError,
  formValues,
  fieldErrors,
  onFieldChange,
  generatedBundle,
  bundleError,
  zipSuccessMessage,
  onBuildOfflineBundle,
  onDownloadZip,
  onPushBundleToGitHub,
  canPushToGitHub,
  isPushingToGitHub,
}: ComponentPreviewPanelProps) {
  const accentColor = resolvePreviewAccent(formValues);
  const configEntries = Object.entries(formValues);

  return (
    <Panel
      title="Preview"
      subtitle={component ? component.name : 'Component inspection stage'}
      headerAction={
        component ? (
          <Button variant="ghost" size="sm" onClick={onClearPreview}>
            <X aria-hidden="true" className="h-3.5 w-3.5" />
            Clear
          </Button>
        ) : null
      }
      className="min-h-[460px] lg:min-h-0"
    >
      {isLoading ? (
        <div className="flex-1 flex items-center justify-center p-6">
          <LoadingSpinner label="Loading component schema..." />
        </div>
      ) : error ? (
        <div className="p-6">
          <ErrorBanner
            title="Unable to load component"
            message={error}
            onRetry={onRetry}
          />
        </div>
      ) : !component ? (
        <div className="flex-1 flex items-center justify-center p-6">
          <EmptyState
            title="Select a component to preview"
            description="Choose a component from the Components panel to load its ConfigSchemaJson form, inspect the live preview, and build a self-contained offline bundle."
            icon={<Eye className="h-5 w-5" />}
          />
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
            <div className="space-y-1.5 min-w-0 max-w-xl">
              <h3 className="text-lg font-semibold text-slate-900 tracking-tight">
                {component.name}
              </h3>
              <p className="text-xs text-slate-500">
                <span>{component.category}</span>
                <span aria-hidden="true"> · </span>
                <span className="font-mono">v{component.version}</span>
                <span aria-hidden="true"> · </span>
                <span className="font-mono">{component.slug}</span>
              </p>
              {component.description ? (
                <p className="text-sm text-slate-600 leading-relaxed pt-1">
                  {component.description}
                </p>
              ) : null}
            </div>

            <Button
              variant={isSelectedForExport ? 'secondary' : 'primary'}
              size="md"
              onClick={() => onToggleExportSelection(component.id)}
            >
              {isSelectedForExport ? (
                <>
                  <Check aria-hidden="true" className="h-4 w-4 text-emerald-700" />
                  Selected for export
                </>
              ) : (
                <>
                  <Plus aria-hidden="true" className="h-4 w-4" />
                  Add to export
                </>
              )}
            </Button>
          </div>

          <section aria-label="Live configuration form" className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-sm font-semibold text-slate-900">
                Configuration Schema Form
              </h4>
              <span className="font-mono text-xs tabular-nums text-slate-500">
                {schemaFields.length} fields
              </span>
            </div>

            {schemaParseError ? (
              <ErrorBanner
                title="Schema parsing issue"
                message={schemaParseError}
              />
            ) : schemaFields.length === 0 ? (
              <p className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
                This component does not define configurable schema fields. You can still
                preview and build an offline bundle with default settings.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {schemaFields.map((field) => {
                  const inputId = `schema-field-${component.id}-${field.key}`;
                  const errorMsg = fieldErrors[field.key];
                  const errorId = `${inputId}-error`;
                  const val = formValues[field.key];

                  if (field.type === 'unsupported') {
                    return (
                      <div
                        key={field.key}
                        className="sm:col-span-2 flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900"
                      >
                        <AlertTriangle
                          aria-hidden="true"
                          className="h-4 w-4 text-amber-700 mt-0.5 shrink-0"
                        />
                        <div>
                          <p className="font-medium">
                            {field.label} ({field.key})
                          </p>
                          <p className="text-amber-800 mt-0.5">
                            Unsupported schema field type &ldquo;{field.rawType}&rdquo;.
                            This field is skipped in the live form.
                          </p>
                        </div>
                      </div>
                    );
                  }

                  if (field.type === 'boolean') {
                    return (
                      <div
                        key={field.key}
                        className="flex items-start gap-3 rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-3"
                      >
                        <input
                          id={inputId}
                          type="checkbox"
                          checked={Boolean(val)}
                          onChange={(event) =>
                            onFieldChange(field.key, event.target.checked)
                          }
                          className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 cursor-pointer"
                        />
                        <div className="min-w-0">
                          <label
                            htmlFor={inputId}
                            className="block text-xs font-medium text-slate-900 cursor-pointer"
                          >
                            {field.label}
                            {field.required ? ' *' : ''}
                          </label>
                          {field.description ? (
                            <p className="text-xs text-slate-500 mt-0.5">
                              {field.description}
                            </p>
                          ) : null}
                        </div>
                      </div>
                    );
                  }

                  if (field.type === 'select') {
                    return (
                      <div key={field.key}>
                        <label
                          htmlFor={inputId}
                          className="block text-xs font-medium text-slate-700 mb-1.5"
                        >
                          {field.label}
                          {field.required ? (
                            <span className="text-red-700"> *</span>
                          ) : null}
                        </label>
                        <select
                          id={inputId}
                          value={typeof val === 'string' ? val : ''}
                          aria-invalid={Boolean(errorMsg)}
                          aria-describedby={errorMsg ? errorId : undefined}
                          onChange={(event) =>
                            onFieldChange(field.key, event.target.value)
                          }
                          className={cn(
                            'w-full min-h-10 rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600',
                            errorMsg ? 'border-red-500' : 'border-slate-300',
                          )}
                        >
                          {(field.options ?? []).map((option) => (
                            <option key={option} value={option}>
                              {option}
                            </option>
                          ))}
                        </select>
                        {errorMsg ? (
                          <p id={errorId} className="mt-1 text-xs text-red-700">
                            {errorMsg}
                          </p>
                        ) : null}
                      </div>
                    );
                  }

                  if (field.type === 'color') {
                    const hexValue =
                      typeof val === 'string' && /^#[0-9a-fA-F]{6}$/.test(val)
                        ? val
                        : '#1d4ed8';
                    return (
                      <div key={field.key}>
                        <label
                          htmlFor={inputId}
                          className="block text-xs font-medium text-slate-700 mb-1.5"
                        >
                          {field.label}
                          {field.required ? (
                            <span className="text-red-700"> *</span>
                          ) : null}
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            id={inputId}
                            type="color"
                            value={hexValue}
                            aria-label={`${field.label} colour picker`}
                            onChange={(event) =>
                              onFieldChange(field.key, event.target.value)
                            }
                            className="h-10 w-12 rounded-lg border border-slate-300 bg-white p-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                          />
                          <input
                            type="text"
                            value={typeof val === 'string' ? val : hexValue}
                            aria-label={`${field.label} hex value`}
                            aria-invalid={Boolean(errorMsg)}
                            aria-describedby={errorMsg ? errorId : undefined}
                            onChange={(event) =>
                              onFieldChange(field.key, event.target.value)
                            }
                            placeholder="#1d4ed8"
                            className={cn(
                              'flex-1 min-h-10 rounded-lg border bg-white px-3 py-2 font-mono text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600',
                              errorMsg ? 'border-red-500' : 'border-slate-300',
                            )}
                          />
                        </div>
                        {errorMsg ? (
                          <p id={errorId} className="mt-1 text-xs text-red-700">
                            {errorMsg}
                          </p>
                        ) : null}
                      </div>
                    );
                  }

                  if (field.type === 'number') {
                    return (
                      <div key={field.key}>
                        <label
                          htmlFor={inputId}
                          className="block text-xs font-medium text-slate-700 mb-1.5"
                        >
                          {field.label}
                          {field.required ? (
                            <span className="text-red-700"> *</span>
                          ) : null}
                        </label>
                        <input
                          id={inputId}
                          type="number"
                          value={
                            typeof val === 'number' && !Number.isNaN(val) ? val : ''
                          }
                          min={field.min}
                          max={field.max}
                          aria-invalid={Boolean(errorMsg)}
                          aria-describedby={errorMsg ? errorId : undefined}
                          onChange={(event) => {
                            const next =
                              event.target.value === ''
                                ? Number.NaN
                                : Number(event.target.value);
                            onFieldChange(field.key, next);
                          }}
                          className={cn(
                            'w-full min-h-10 rounded-lg border bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600',
                            errorMsg ? 'border-red-500' : 'border-slate-300',
                          )}
                        />
                        {errorMsg ? (
                          <p id={errorId} className="mt-1 text-xs text-red-700">
                            {errorMsg}
                          </p>
                        ) : null}
                      </div>
                    );
                  }

                  return (
                    <div key={field.key}>
                      <label
                        htmlFor={inputId}
                        className="block text-xs font-medium text-slate-700 mb-1.5"
                      >
                        {field.label}
                        {field.required ? (
                          <span className="text-red-700"> *</span>
                        ) : null}
                      </label>
                      <input
                        id={inputId}
                        type="text"
                        value={typeof val === 'string' ? val : ''}
                        aria-invalid={Boolean(errorMsg)}
                        aria-describedby={errorMsg ? errorId : undefined}
                        onChange={(event) =>
                          onFieldChange(field.key, event.target.value)
                        }
                        className={cn(
                          'w-full min-h-10 rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600',
                          errorMsg ? 'border-red-500' : 'border-slate-300',
                        )}
                      />
                      {errorMsg ? (
                        <p id={errorId} className="mt-1 text-xs text-red-700">
                          {errorMsg}
                        </p>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section
            aria-label="Live component preview"
            className="rounded-lg border border-slate-200 bg-slate-50 overflow-hidden"
          >
            <div className="h-1.5 w-full" style={{ backgroundColor: accentColor }} />
            <div className="p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    Live Offline Preview
                  </p>
                  <p className="text-sm font-semibold text-slate-900">
                    {component.name}
                  </p>
                </div>
                <span className="font-mono text-xs text-slate-500">
                  {component.id}
                </span>
              </div>

              {configEntries.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No active configuration values to display.
                </p>
              ) : (
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 text-xs">
                  {configEntries.map(([key, value]) => (
                    <div
                      key={key}
                      className="flex items-center justify-between gap-3 border-b border-slate-200/70 pb-1.5"
                    >
                      <dt className="font-medium text-slate-600 truncate">{key}</dt>
                      <dd className="font-mono text-slate-900 truncate">
                        {String(value)}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          </section>

          <section
            aria-label="Browser offline bundle builder"
            className="border-t border-slate-200 pt-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 className="text-sm font-semibold text-slate-900">
                  Local Offline Bundle Generator
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Generates self-contained HTML, CSS, vanilla JS, JSON, manifest, and
                  README entirely in the browser.
                </p>
              </div>
              <Button variant="secondary" size="md" onClick={onBuildOfflineBundle}>
                <Archive aria-hidden="true" className="h-4 w-4" />
                Build Offline Bundle
              </Button>
            </div>

            {bundleError ? (
              <ErrorBanner title="Bundle validation error" message={bundleError} />
            ) : null}

            {generatedBundle ? (
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-slate-900">
                      Bundle Ready ({generatedBundle.files.length} files ·{' '}
                      <span className="font-mono tabular-nums">
                        {formatBytes(generatedBundle.totalSizeBytes)}
                      </span>
                      )
                    </p>
                    <p className="font-mono text-xs text-slate-500 mt-0.5">
                      ID: {generatedBundle.exportId}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button variant="primary" size="sm" onClick={onDownloadZip}>
                      <Download aria-hidden="true" className="h-3.5 w-3.5" />
                      Download ZIP
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={onPushBundleToGitHub}
                      disabled={!canPushToGitHub || isPushingToGitHub}
                    >
                      <GitBranch aria-hidden="true" className="h-3.5 w-3.5" />
                      {isPushingToGitHub ? 'Pushing...' : 'Push to GitHub'}
                    </Button>
                  </div>
                </div>

                {!canPushToGitHub ? (
                  <p className="text-xs text-slate-500">
                    To enable Push to GitHub, load a repository and enter a runtime
                    GitHub token in the GitHub Integration panel below.
                  </p>
                ) : null}

                {zipSuccessMessage ? (
                  <p
                    role="status"
                    className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900"
                  >
                    {zipSuccessMessage}
                  </p>
                ) : null}

                <ul
                  aria-label="Generated offline bundle files"
                  className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white"
                >
                  {generatedBundle.files.map((file) => (
                    <li
                      key={file.name}
                      className="flex items-center justify-between gap-3 px-3 py-2 text-xs"
                    >
                      <span className="font-mono text-slate-900">{file.name}</span>
                      <span className="font-mono tabular-nums text-slate-500">
                        {formatBytes(file.sizeBytes)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </section>
        </div>
      )}
    </Panel>
  );
}
