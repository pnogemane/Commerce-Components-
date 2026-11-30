import { useCallback, useEffect, useMemo, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { ComponentListPanel } from '@/src/components/ComponentListPanel';
import { ComponentPreviewPanel } from '@/src/components/ComponentPreviewPanel';
import { ExportConfigPanel } from '@/src/components/ExportConfigPanel';
import { GitHubIntegrationPanel } from '@/src/components/GitHubIntegrationPanel';
import { TopBar } from '@/src/components/TopBar';
import { useComponentCatalog } from '@/src/hooks/useComponentCatalog';
import { useExportConfig } from '@/src/hooks/useExportConfig';
import { useGitHubIntegration } from '@/src/hooks/useGitHubIntegration';
import {
  downloadBundleAsZip,
  generateOfflineBundle,
} from '@/src/services/bundleGenerator';
import type { ConfigFormValues, OfflineBundleResult } from '@/src/types/commerce';
import {
  buildInitialFormValues,
  parseConfigSchemaJson,
  validateSchemaValues,
} from '@/src/utils/schemaParser';

export function ExporterWorkspacePage() {
  const {
    components,
    filteredComponents,
    categories,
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
    reload,
    connectionStatus,
    isMockMode,
  } = useComponentCatalog();

  const exportConfig = useExportConfig(components);
  const github = useGitHubIntegration();

  const parsedSchema = useMemo(
    () => parseConfigSchemaJson(previewDetail?.configSchemaJson),
    [previewDetail?.configSchemaJson],
  );

  const [formValues, setFormValues] = useState<ConfigFormValues>({});
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [generatedBundle, setGeneratedBundle] =
    useState<OfflineBundleResult | null>(null);
  const [bundleError, setBundleError] = useState<string | null>(null);
  const [zipSuccessMessage, setZipSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    setFormValues(buildInitialFormValues(parsedSchema.fields));
    setFieldErrors({});
    setGeneratedBundle(null);
    setBundleError(null);
    setZipSuccessMessage(null);
  }, [previewDetail?.id, parsedSchema.fields]);

  const handleFieldChange = useCallback(
    (key: string, value: string | number | boolean) => {
      setFormValues((prev) => ({ ...prev, [key]: value }));
      setFieldErrors((prev) => {
        if (!prev[key]) return prev;
        const next = { ...prev };
        delete next[key];
        return next;
      });
      setZipSuccessMessage(null);
    },
    [],
  );

  const buildBundleFromCurrentState = useCallback((): OfflineBundleResult | null => {
    if (!previewDetail) {
      setBundleError('Select a component to build an offline bundle.');
      return null;
    }

    const errors = validateSchemaValues(parsedSchema.fields, formValues);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      setBundleError(
        'Fix the highlighted required configuration fields before building the offline bundle.',
      );
      return null;
    }

    setBundleError(null);
    setZipSuccessMessage(null);

    const bundle = generateOfflineBundle({
      exportId: exportConfig.activeExportId ?? undefined,
      storefrontId: exportConfig.storefrontId,
      component: previewDetail,
      configValues: formValues,
      selectedComponents: exportConfig.selectedComponents,
    });
    setGeneratedBundle(bundle);
    return bundle;
  }, [
    previewDetail,
    parsedSchema.fields,
    formValues,
    exportConfig.activeExportId,
    exportConfig.storefrontId,
    exportConfig.selectedComponents,
  ]);

  const handleDownloadZip = useCallback(async () => {
    const bundle = generatedBundle ?? buildBundleFromCurrentState();
    if (!bundle) return;

    try {
      await downloadBundleAsZip(bundle);
      setZipSuccessMessage(`Downloaded ${bundle.exportId}.zip (${bundle.files.length} files).`);
    } catch (err) {
      setBundleError(
        err instanceof Error ? err.message : 'Unable to package offline ZIP archive.',
      );
    }
  }, [generatedBundle, buildBundleFromCurrentState]);

  const handlePushToGitHub = useCallback(async () => {
    const bundle = generatedBundle ?? buildBundleFromCurrentState();
    if (!bundle || !previewDetail) return;

    await github.pushFilesToGitHub(
      previewDetail.slug || previewDetail.name,
      bundle.files,
    );
  }, [generatedBundle, buildBundleFromCurrentState, previewDetail, github]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <TopBar
        appName="CommerceComponents Offline Exporter"
        connectionStatus={connectionStatus}
        isMockMode={isMockMode}
      />

      <main className="flex-1 w-full max-w-[1600px] mx-auto px-4 py-5 sm:px-6 space-y-5">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-[310px_minmax(0,1fr)_340px] xl:grid-cols-[340px_minmax(0,1fr)_360px] lg:min-h-[620px]">
          <ComponentListPanel
            components={filteredComponents}
            totalCount={components.length}
            categories={categories}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            selectedCategory={selectedCategory}
            onCategoryChange={setSelectedCategory}
            previewComponentId={previewComponentId}
            onSelectPreview={setPreviewComponentId}
            isSelectedForExport={exportConfig.isSelected}
            onToggleExportSelection={exportConfig.toggleComponent}
            isLoading={isLoading}
            error={error}
            onRetry={reload}
            onDismissError={clearError}
          />

          <ComponentPreviewPanel
            component={previewDetail}
            isLoading={isPreviewLoading}
            error={previewError}
            onRetry={retryPreview}
            onClearPreview={() => setPreviewComponentId(null)}
            isSelectedForExport={
              previewDetail ? exportConfig.isSelected(previewDetail.id) : false
            }
            onToggleExportSelection={exportConfig.toggleComponent}
            schemaFields={parsedSchema.fields}
            schemaParseError={parsedSchema.parseError}
            formValues={formValues}
            fieldErrors={fieldErrors}
            onFieldChange={handleFieldChange}
            generatedBundle={generatedBundle}
            bundleError={bundleError}
            zipSuccessMessage={zipSuccessMessage}
            onBuildOfflineBundle={() => {
              buildBundleFromCurrentState();
            }}
            onDownloadZip={() => {
              void handleDownloadZip();
            }}
            onPushBundleToGitHub={() => {
              void handlePushToGitHub();
            }}
            canPushToGitHub={
              Boolean(github.repoInfo) && github.token.trim().length > 0
            }
            isPushingToGitHub={github.isExporting}
          />

          <div className="md:col-span-2 lg:col-span-1 flex flex-col min-h-0">
            <ExportConfigPanel
              exportName={exportConfig.exportName}
              onExportNameChange={exportConfig.setExportName}
              storefrontId={exportConfig.storefrontId}
              onStorefrontIdChange={exportConfig.setStorefrontId}
              format={exportConfig.format}
              selectedComponents={exportConfig.selectedComponents}
              onRemoveComponent={exportConfig.removeComponent}
              onClearSelected={exportConfig.clearSelected}
              activeExportId={exportConfig.activeExportId}
              isSubmitting={exportConfig.isSubmitting}
              submitError={exportConfig.submitError}
              onDismissSubmitError={exportConfig.clearSubmitError}
              onStartExport={() => {
                void exportConfig.startBackendExport();
              }}
              polling={exportConfig.polling}
            />
          </div>
        </div>

        <GitHubIntegrationPanel
          repoUrl={github.repoUrl}
          onRepoUrlChange={github.setRepoUrl}
          repoValidationError={github.repoValidationError}
          repoInfo={github.repoInfo}
          componentTreeEntries={github.componentTreeEntries}
          selectedTreePaths={github.selectedTreePaths}
          onToggleTreePath={github.toggleTreePath}
          isLoadingRepo={github.isLoadingRepo}
          repoError={github.repoError}
          onDismissRepoError={github.clearRepoError}
          onLoadRepo={() => {
            void github.loadRepo();
          }}
          token={github.token}
          onTokenChange={github.updateToken}
          onClearToken={github.clearToken}
          isExporting={github.isExporting}
          exportProgress={github.exportProgress}
          exportResult={github.exportResult}
          exportError={github.exportError}
          onDismissExportError={github.clearExportError}
          onExportToGitHub={() => {
            void handlePushToGitHub();
          }}
          hasReadyBundleFiles={Boolean(previewDetail)}
          readyBundleFiles={generatedBundle?.files ?? []}
          activeComponentName={previewDetail?.name ?? null}
        />
      </main>

      <footer className="border-t border-slate-200 bg-white mt-auto">
        <div className="mx-auto flex w-full max-w-[1600px] flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 text-xs text-slate-600">
          <div className="flex items-start gap-2 max-w-3xl">
            <ShieldCheck
              aria-hidden="true"
              className="h-4 w-4 text-slate-700 mt-0.5 shrink-0"
            />
            <p>
              <strong className="font-semibold text-slate-900">
                Privacy and security:
              </strong>{' '}
              This offline UI factory stores zero secrets. All backend credentials live
              in Azure Key Vault and are accessed only by the backend API via Managed
              Identity. Any GitHub personal access token is kept only in{' '}
              <code className="font-mono">sessionStorage</code> for this tab, and
              backend export download links expire after about 15 minutes and are never
              stored.
            </p>
          </div>
          <span className="font-mono text-slate-500">
            Format: offline-bundle
          </span>
        </div>
      </footer>
    </div>
  );
}
