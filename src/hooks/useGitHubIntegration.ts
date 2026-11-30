import { useCallback, useMemo, useState } from 'react';
import {
  clearStoredGitHubToken,
  exportFilesToGitHub,
  getStoredGitHubToken,
  loadGitHubRepo,
  parseGitHubRepoUrl,
  setStoredGitHubToken,
} from '@/src/services/githubService';
import type {
  GeneratedBundleFile,
  GitHubExportResult,
  GitHubRepoInfo,
} from '@/src/types/commerce';

export function useGitHubIntegration() {
  const [repoUrl, setRepoUrl] = useState('');
  const [repoValidationError, setRepoValidationError] = useState<string | null>(null);
  const [repoInfo, setRepoInfo] = useState<GitHubRepoInfo | null>(null);
  const [isLoadingRepo, setIsLoadingRepo] = useState(false);
  const [repoError, setRepoError] = useState<string | null>(null);
  const [selectedTreePaths, setSelectedTreePaths] = useState<string[]>([]);

  const [token, setTokenState] = useState<string>(() => getStoredGitHubToken());

  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState<string | null>(null);
  const [exportResult, setExportResult] = useState<GitHubExportResult | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const updateToken = useCallback((nextToken: string) => {
    setTokenState(nextToken);
    setStoredGitHubToken(nextToken);
  }, []);

  const clearToken = useCallback(() => {
    setTokenState('');
    clearStoredGitHubToken();
  }, []);

  const handleLoadRepo = useCallback(async () => {
    const { parsed, error } = parseGitHubRepoUrl(repoUrl);
    if (!parsed || error) {
      setRepoValidationError(error ?? 'Invalid GitHub repository URL.');
      return;
    }

    setRepoValidationError(null);
    setRepoError(null);
    setIsLoadingRepo(true);

    try {
      const info = await loadGitHubRepo(parsed.owner, parsed.repo, token);
      setRepoInfo(info);
      setSelectedTreePaths([]);
    } catch (err) {
      setRepoInfo(null);
      setRepoError(
        err instanceof Error ? err.message : 'Unable to load GitHub repository.',
      );
    } finally {
      setIsLoadingRepo(false);
    }
  }, [repoUrl, token]);

  const toggleTreePath = useCallback((path: string) => {
    setSelectedTreePaths((prev) =>
      prev.includes(path) ? prev.filter((item) => item !== path) : [...prev, path],
    );
  }, []);

  const componentTreeEntries = useMemo(() => {
    if (!repoInfo) return [];
    return repoInfo.tree.filter(
      (entry) =>
        entry.path === 'src/components' || entry.path.startsWith('src/components/'),
    );
  }, [repoInfo]);

  const pushFilesToGitHub = useCallback(
    async (componentName: string, files: GeneratedBundleFile[]) => {
      if (!repoInfo) {
        setExportError('Load a target GitHub repository before pushing files.');
        return null;
      }

      if (!token.trim()) {
        setExportError(
          'Enter a fine-grained GitHub personal access token before pushing files.',
        );
        return null;
      }

      setIsExporting(true);
      setExportError(null);
      setExportResult(null);
      setExportProgress('Preparing GitHub branch...');

      try {
        const result = await exportFilesToGitHub({
          owner: repoInfo.owner,
          repo: repoInfo.repo,
          defaultBranch: repoInfo.defaultBranch,
          token,
          componentName,
          files,
          onProgress: (step) => setExportProgress(step),
        });
        setExportResult(result);
        setExportProgress(null);
        return result;
      } catch (err) {
        setExportProgress(null);
        setExportError(
          err instanceof Error ? err.message : 'Failed to push export to GitHub.',
        );
        return null;
      } finally {
        setIsExporting(false);
      }
    },
    [repoInfo, token],
  );

  return {
    repoUrl,
    setRepoUrl: (value: string) => {
      setRepoUrl(value);
      if (repoValidationError) setRepoValidationError(null);
    },
    repoValidationError,
    repoInfo,
    componentTreeEntries,
    selectedTreePaths,
    toggleTreePath,
    isLoadingRepo,
    repoError,
    clearRepoError: () => setRepoError(null),
    loadRepo: handleLoadRepo,
    token,
    updateToken,
    clearToken,
    isExporting,
    exportProgress,
    exportResult,
    exportError,
    clearExportError: () => setExportError(null),
    pushFilesToGitHub,
  };
}
