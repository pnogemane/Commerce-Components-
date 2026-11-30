import { useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  FileCode2,
  Folder,
  GitBranch,
  KeyRound,
  ShieldAlert,
} from 'lucide-react';
import { Button } from '@/src/components/Button';
import { EmptyState } from '@/src/components/EmptyState';
import { ErrorBanner } from '@/src/components/ErrorBanner';
import { LoadingSpinner } from '@/src/components/LoadingSpinner';
import { Panel } from '@/src/components/Panel';
import type {
  GeneratedBundleFile,
  GitHubExportResult,
  GitHubRepoInfo,
  GitHubTreeEntry,
} from '@/src/types/commerce';
import { cn } from '@/src/utils/cn';

interface GitHubIntegrationPanelProps {
  repoUrl: string;
  onRepoUrlChange: (value: string) => void;
  repoValidationError: string | null;
  repoInfo: GitHubRepoInfo | null;
  componentTreeEntries: GitHubTreeEntry[];
  selectedTreePaths: string[];
  onToggleTreePath: (path: string) => void;
  isLoadingRepo: boolean;
  repoError: string | null;
  onDismissRepoError: () => void;
  onLoadRepo: () => void;
  token: string;
  onTokenChange: (value: string) => void;
  onClearToken: () => void;
  isExporting: boolean;
  exportProgress: string | null;
  exportResult: GitHubExportResult | null;
  exportError: string | null;
  onDismissExportError: () => void;
  onExportToGitHub: () => void;
  hasReadyBundleFiles: boolean;
  readyBundleFiles: GeneratedBundleFile[];
  activeComponentName: string | null;
}

export function GitHubIntegrationPanel({
  repoUrl,
  onRepoUrlChange,
  repoValidationError,
  repoInfo,
  componentTreeEntries,
  selectedTreePaths,
  onToggleTreePath,
  isLoadingRepo,
  repoError,
  onDismissRepoError,
  onLoadRepo,
  token,
  onTokenChange,
  onClearToken,
  isExporting,
  exportProgress,
  exportResult,
  exportError,
  onDismissExportError,
  onExportToGitHub,
  hasReadyBundleFiles,
  readyBundleFiles,
  activeComponentName,
}: GitHubIntegrationPanelProps) {
  const [showToken, setShowToken] = useState(false);

  const canExportToGitHub =
    Boolean(repoInfo) &&
    token.trim().length > 0 &&
    hasReadyBundleFiles &&
    !isExporting;

  return (
    <Panel
      title="GitHub Integration"
      subtitle="Load repository /src/components/ tree and commit offline bundles to an export branch"
      headerAction={
        repoInfo ? (
          <span className="font-mono text-xs text-slate-600">
            {repoInfo.owner}/{repoInfo.repo} · {repoInfo.defaultBranch}
          </span>
        ) : null
      }
    >
      <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-5">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              onLoadRepo();
            }}
            className="space-y-3"
          >
            <div>
              <label
                htmlFor="github-repo-url"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                GitHub repository URL
              </label>
              <div className="flex flex-wrap sm:flex-nowrap gap-2">
                <input
                  id="github-repo-url"
                  type="url"
                  value={repoUrl}
                  onChange={(event) => onRepoUrlChange(event.target.value)}
                  placeholder="https://github.com/owner/repository"
                  aria-invalid={Boolean(repoValidationError)}
                  aria-describedby={
                    repoValidationError ? 'github-repo-url-error' : undefined
                  }
                  className={cn(
                    'flex-1 min-w-0 min-h-10 rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600',
                    repoValidationError ? 'border-red-500' : 'border-slate-300',
                  )}
                />
                <Button
                  type="submit"
                  variant="secondary"
                  size="md"
                  disabled={isLoadingRepo}
                >
                  {isLoadingRepo ? 'Loading...' : 'Load Repo'}
                </Button>
              </div>
              {repoValidationError ? (
                <p id="github-repo-url-error" className="mt-1.5 text-xs text-red-700">
                  {repoValidationError}
                </p>
              ) : null}
            </div>
          </form>

          <div className="border-t border-slate-200 pt-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="github-runtime-token"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700"
              >
                <KeyRound aria-hidden="true" className="h-3.5 w-3.5 text-slate-500" />
                GitHub Personal Access Token (runtime only)
              </label>
              {token ? (
                <Button variant="ghost" size="sm" onClick={onClearToken}>
                  Clear token
                </Button>
              ) : null}
            </div>

            <div className="flex items-center gap-2">
              <input
                id="github-runtime-token"
                type={showToken ? 'text' : 'password'}
                value={token}
                autoComplete="off"
                spellCheck={false}
                onChange={(event) => onTokenChange(event.target.value)}
                placeholder="Paste fine-grained token at runtime"
                aria-describedby="github-token-security-note"
                className="flex-1 min-w-0 min-h-10 rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              />
              <button
                type="button"
                onClick={() => setShowToken((prev) => !prev)}
                aria-label={showToken ? 'Hide GitHub token' : 'Show GitHub token'}
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 shrink-0 cursor-pointer"
              >
                {showToken ? (
                  <EyeOff aria-hidden="true" className="h-4 w-4" />
                ) : (
                  <Eye aria-hidden="true" className="h-4 w-4" />
                )}
              </button>
            </div>

            <div
              id="github-token-security-note"
              className="flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600 leading-relaxed"
            >
              <ShieldAlert
                aria-hidden="true"
                className="h-4 w-4 text-slate-500 mt-0.5 shrink-0"
              />
              <p>
                Recommended: use a fine-grained personal access token scoped to{' '}
                <strong className="font-medium text-slate-900">one repository</strong>{' '}
                with{' '}
                <strong className="font-medium text-slate-900">
                  Contents: Read and write
                </strong>{' '}
                only and a short expiry. Stored only in{' '}
                <code className="font-mono text-slate-800">sessionStorage</code> for
                requests to <code className="font-mono text-slate-800">api.github.com</code>{' '}
                and cleared when you click Clear token or close this tab.
              </p>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs text-slate-600">
                {hasReadyBundleFiles ? (
                  <span>
                    Ready to commit{' '}
                    <strong className="font-mono text-slate-900">
                      {readyBundleFiles.length}
                    </strong>{' '}
                    files for{' '}
                    <strong className="text-slate-900">
                      {activeComponentName ?? 'component'}
                    </strong>
                    .
                  </span>
                ) : (
                  <span>
                    Select a component in the Preview panel to prepare its offline bundle
                    files for GitHub export.
                  </span>
                )}
              </div>

              <Button
                variant="primary"
                size="md"
                disabled={!canExportToGitHub}
                onClick={onExportToGitHub}
              >
                <GitBranch aria-hidden="true" className="h-4 w-4" />
                {isExporting ? 'Exporting...' : 'Export to GitHub'}
              </Button>
            </div>

            {exportProgress ? (
              <LoadingSpinner size="sm" label={exportProgress} />
            ) : null}

            {exportError ? (
              <ErrorBanner
                title="GitHub export failed"
                message={exportError}
                onDismiss={onDismissExportError}
              />
            ) : null}

            {exportResult ? (
              <div
                role="status"
                className="rounded-lg border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-950 space-y-1.5"
              >
                <div className="flex items-center gap-2 font-semibold">
                  <CheckCircle2
                    aria-hidden="true"
                    className="h-4 w-4 text-emerald-700 shrink-0"
                  />
                  <span>
                    Committed {exportResult.fileCount} files to{' '}
                    <code className="font-mono">{exportResult.targetDirectory}</code>
                  </span>
                </div>
                <p className="text-emerald-900">
                  Branch:{' '}
                  <code className="font-mono">{exportResult.branchName}</code>
                </p>
                <a
                  href={exportResult.branchUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-blue-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
                >
                  Open branch on GitHub
                  <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
                </a>
              </div>
            ) : null}
          </div>
        </div>

        <div className="lg:col-span-7 flex flex-col min-h-[280px] rounded-lg border border-slate-200 bg-slate-50/70 overflow-hidden">
          <div className="flex items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-2.5">
            <h3 className="text-xs font-semibold text-slate-900">
              Repository File Browser (<code className="font-mono">/src/components/</code>)
            </h3>
            <span className="font-mono text-xs tabular-nums text-slate-500">
              {componentTreeEntries.length} items
              {selectedTreePaths.length > 0
                ? ` · ${selectedTreePaths.length} selected`
                : ''}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-3 max-h-[340px]">
            {repoError ? (
              <ErrorBanner
                title="Unable to load GitHub repository"
                message={repoError}
                onRetry={onLoadRepo}
                onDismiss={onDismissRepoError}
                className="mb-3"
              />
            ) : null}

            {isLoadingRepo ? (
              <div className="flex items-center justify-center py-10">
                <LoadingSpinner label="Fetching repository default branch and tree..." />
              </div>
            ) : !repoInfo ? (
              <EmptyState
                title="No repository loaded"
                description="Enter a GitHub repository URL and click Load Repo to inspect its /src/components/ directory."
              />
            ) : componentTreeEntries.length === 0 ? (
              <EmptyState
                title="No /src/components/ entries found"
                description={`Repository ${repoInfo.owner}/${repoInfo.repo} (${repoInfo.defaultBranch}) has no files under /src/components/. You can still export offline bundles to /exports/offline/.`}
              />
            ) : (
              <ul
                aria-label="Repository files under /src/components/"
                className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white"
              >
                {componentTreeEntries.map((entry) => {
                  const isChecked = selectedTreePaths.includes(entry.path);
                  return (
                    <li
                      key={entry.path}
                      className="flex items-center justify-between gap-3 px-3 py-2 hover:bg-slate-50"
                    >
                      <label className="flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => onToggleTreePath(entry.path)}
                          className="h-4 w-4 rounded border-slate-300 text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 cursor-pointer shrink-0"
                        />
                        {entry.type === 'tree' ? (
                          <Folder
                            aria-hidden="true"
                            className="h-4 w-4 text-slate-500 shrink-0"
                          />
                        ) : (
                          <FileCode2
                            aria-hidden="true"
                            className="h-4 w-4 text-slate-500 shrink-0"
                          />
                        )}
                        <span className="font-mono text-xs text-slate-900 truncate">
                          {entry.path}
                        </span>
                      </label>
                      <span className="font-mono text-xs text-slate-500 shrink-0">
                        {entry.type === 'tree' ? 'folder' : 'file'}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </div>
    </Panel>
  );
}
