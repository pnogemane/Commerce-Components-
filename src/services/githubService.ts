import type {
  GeneratedBundleFile,
  GitHubExportResult,
  GitHubRepoInfo,
  GitHubTreeEntry,
  ParsedGitHubRepo,
} from '@/src/types/commerce';

const GITHUB_API_BASE = 'https://api.github.com';
const GITHUB_TOKEN_SESSION_KEY = 'cc_offline_exporter_github_token';
const REQUEST_TIMEOUT_MS = 15_000;

export class GitHubServiceError extends Error {
  readonly status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = 'GitHubServiceError';
    this.status = status;
  }
}

export function getStoredGitHubToken(): string {
  try {
    return window.sessionStorage.getItem(GITHUB_TOKEN_SESSION_KEY) ?? '';
  } catch {
    return '';
  }
}

export function setStoredGitHubToken(token: string): void {
  try {
    const trimmed = token.trim();
    if (!trimmed) {
      window.sessionStorage.removeItem(GITHUB_TOKEN_SESSION_KEY);
      return;
    }
    window.sessionStorage.setItem(GITHUB_TOKEN_SESSION_KEY, trimmed);
  } catch {
    // Ignore storage errors if sessionStorage is unavailable.
  }
}

export function clearStoredGitHubToken(): void {
  try {
    window.sessionStorage.removeItem(GITHUB_TOKEN_SESSION_KEY);
  } catch {
    // Ignore storage errors if sessionStorage is unavailable.
  }
}

export function parseGitHubRepoUrl(
  rawUrl: string,
): { parsed?: ParsedGitHubRepo; error?: string } {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { error: 'Enter a GitHub repository URL (e.g. https://github.com/owner/repo).' };
  }

  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return {
      error: 'Invalid URL. Use the full GitHub format: https://github.com/owner/repo.',
    };
  }

  if (url.protocol !== 'https:') {
    return { error: 'Repository URL must start with https://github.com/.' };
  }

  if (url.username || url.password) {
    return { error: 'Do not include credentials inside the repository URL.' };
  }

  const hostname = url.hostname.toLowerCase();
  if (hostname !== 'github.com' && hostname !== 'www.github.com') {
    return { error: 'Only github.com repository URLs are supported.' };
  }

  const segments = url.pathname
    .replace(/^\/+|\/+$/g, '')
    .split('/')
    .filter(Boolean);

  if (segments.length < 2) {
    return {
      error: 'Repository URL must include both owner and repository name (github.com/owner/repo).',
    };
  }

  const owner = segments[0];
  const repo = segments[1].replace(/\.git$/i, '');

  const validSegment = /^[A-Za-z0-9._-]+$/;
  if (!validSegment.test(owner) || !validSegment.test(repo) || !repo) {
    return { error: 'Owner or repository name contains unsupported characters.' };
  }

  return {
    parsed: {
      owner,
      repo,
      canonicalUrl: `https://github.com/${owner}/${repo}`,
    },
  };
}

function buildGitHubHeaders(token?: string): HeadersInit {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };

  const cleanToken = token?.trim();
  if (cleanToken) {
    // Token is sent strictly to api.github.com and never logged or persisted elsewhere.
    headers.Authorization = `Bearer ${cleanToken}`;
  }

  return headers;
}

async function githubFetch<T>(
  path: string,
  options?: {
    method?: 'GET' | 'POST' | 'PATCH';
    token?: string;
    body?: unknown;
    operation?: 'read' | 'write';
  },
): Promise<T> {
  const method = options?.method ?? 'GET';
  const operation = options?.operation ?? 'read';
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(`${GITHUB_API_BASE}${path}`, {
      method,
      headers: {
        ...buildGitHubHeaders(options?.token),
        ...(options?.body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: options?.body ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });

    if (!response.ok) {
      const rateRemaining = response.headers.get('X-RateLimit-Remaining');

      if (response.status === 401) {
        throw new GitHubServiceError(
          'GitHub rejected the token (401 Unauthorized). Your token may be expired or invalid. Clear it and enter a valid fine-grained token.',
          401,
        );
      }

      if (response.status === 403 || response.status === 429) {
        if (rateRemaining === '0' || response.status === 429) {
          throw new GitHubServiceError(
            'GitHub API rate limit exceeded. Wait before retrying or provide a runtime fine-grained token for higher limits.',
            response.status,
          );
        }

        throw new GitHubServiceError(
          operation === 'write'
            ? 'Insufficient GitHub permissions (403 Forbidden). Ensure your fine-grained token has Contents: Read and write access for this repository.'
            : 'GitHub denied access to this repository (403 Forbidden). Check repository visibility and token permissions.',
          403,
        );
      }

      if (response.status === 404) {
        throw new GitHubServiceError(
          operation === 'write'
            ? 'Repository or branch was not found, or your token lacks write access to this repository (404).'
            : 'Repository was not found (404). Verify the URL or provide a token if the repository is private.',
          404,
        );
      }

      if (response.status === 422) {
        throw new GitHubServiceError(
          'GitHub could not process the request (422). A branch with that timestamp may already exist—retry in a moment.',
          422,
        );
      }

      throw new GitHubServiceError(
        `GitHub API returned HTTP ${response.status}.`,
        response.status,
      );
    }

    return (await response.json()) as T;
  } catch (error) {
    if (error instanceof GitHubServiceError) {
      throw error;
    }

    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new GitHubServiceError('Request to GitHub API timed out. Please try again.');
    }

    throw new GitHubServiceError(
      'Network error while contacting api.github.com. Verify your internet connection.',
    );
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export async function loadGitHubRepo(
  owner: string,
  repo: string,
  token?: string,
): Promise<GitHubRepoInfo> {
  const repoMeta = await githubFetch<{
    default_branch?: string;
    html_url?: string;
    private?: boolean;
  }>(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`, {
    method: 'GET',
    token,
    operation: 'read',
  });

  const defaultBranch = repoMeta.default_branch || 'main';

  const treeData = await githubFetch<{
    tree?: Array<{
      path: string;
      mode: string;
      type: 'blob' | 'tree';
      sha: string;
      size?: number;
    }>;
    truncated?: boolean;
  }>(
    `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/trees/${encodeURIComponent(defaultBranch)}?recursive=1`,
    {
      method: 'GET',
      token,
      operation: 'read',
    },
  );

  const tree: GitHubTreeEntry[] = Array.isArray(treeData.tree)
    ? treeData.tree.map((item) => ({
        path: item.path,
        mode: item.mode,
        type: item.type,
        sha: item.sha,
        size: item.size,
      }))
    : [];

  return {
    owner,
    repo,
    defaultBranch,
    htmlUrl: repoMeta.html_url ?? `https://github.com/${owner}/${repo}`,
    isPrivate: Boolean(repoMeta.private),
    tree,
  };
}

export function formatSortableTimestamp(date = new Date()): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  const year = date.getUTCFullYear();
  const month = pad(date.getUTCMonth() + 1);
  const day = pad(date.getUTCDate());
  const hours = pad(date.getUTCHours());
  const minutes = pad(date.getUTCMinutes());
  const seconds = pad(date.getUTCSeconds());
  return `${year}${month}${day}-${hours}${minutes}${seconds}`;
}

export function sanitizeComponentFolderName(name: string): string {
  const cleaned = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'component-export';
}

export async function exportFilesToGitHub(params: {
  owner: string;
  repo: string;
  defaultBranch: string;
  token: string;
  componentName: string;
  files: GeneratedBundleFile[];
  onProgress?: (stepMessage: string) => void;
}): Promise<GitHubExportResult> {
  const cleanToken = params.token.trim();
  if (!cleanToken) {
    throw new GitHubServiceError(
      'Enter a fine-grained GitHub personal access token before exporting to GitHub.',
    );
  }

  if (params.files.length === 0) {
    throw new GitHubServiceError('No export files are ready to commit.');
  }

  const ownerEnc = encodeURIComponent(params.owner);
  const repoEnc = encodeURIComponent(params.repo);
  const baseBranchEnc = encodeURIComponent(params.defaultBranch);

  const folderName = sanitizeComponentFolderName(params.componentName);
  const branchName = `export/${formatSortableTimestamp()}`;
  const targetDirectory = `exports/offline/${folderName}`;

  params.onProgress?.(`Reading base branch (${params.defaultBranch})...`);
  const baseRef = await githubFetch<{ object: { sha: string } }>(
    `/repos/${ownerEnc}/${repoEnc}/git/ref/heads/${baseBranchEnc}`,
    { method: 'GET', token: cleanToken, operation: 'write' },
  );

  const baseCommitSha = baseRef.object.sha;
  const baseCommit = await githubFetch<{ tree: { sha: string } }>(
    `/repos/${ownerEnc}/${repoEnc}/git/commits/${encodeURIComponent(baseCommitSha)}`,
    { method: 'GET', token: cleanToken, operation: 'write' },
  );

  params.onProgress?.(`Uploading ${params.files.length} bundle files...`);
  const treeEntries: Array<{
    path: string;
    mode: '100644';
    type: 'blob';
    sha: string;
  }> = [];

  for (const file of params.files) {
    const blob = await githubFetch<{ sha: string }>(
      `/repos/${ownerEnc}/${repoEnc}/git/blobs`,
      {
        method: 'POST',
        token: cleanToken,
        operation: 'write',
        body: {
          content: file.content,
          encoding: 'utf-8',
        },
      },
    );

    treeEntries.push({
      path: `${targetDirectory}/${file.name}`,
      mode: '100644',
      type: 'blob',
      sha: blob.sha,
    });
  }

  params.onProgress?.(`Creating commit on ${branchName}...`);
  const createdTree = await githubFetch<{ sha: string }>(
    `/repos/${ownerEnc}/${repoEnc}/git/trees`,
    {
      method: 'POST',
      token: cleanToken,
      operation: 'write',
      body: {
        base_tree: baseCommit.tree.sha,
        tree: treeEntries,
      },
    },
  );

  const createdCommit = await githubFetch<{ sha: string }>(
    `/repos/${ownerEnc}/${repoEnc}/git/commits`,
    {
      method: 'POST',
      token: cleanToken,
      operation: 'write',
      body: {
        message: `Add offline bundle for ${folderName}`,
        tree: createdTree.sha,
        parents: [baseCommitSha],
      },
    },
  );

  params.onProgress?.(`Publishing branch ${branchName}...`);
  await githubFetch<{ ref: string }>(
    `/repos/${ownerEnc}/${repoEnc}/git/refs`,
    {
      method: 'POST',
      token: cleanToken,
      operation: 'write',
      body: {
        ref: `refs/heads/${branchName}`,
        sha: createdCommit.sha,
      },
    },
  );

  return {
    branchName,
    branchUrl: `https://github.com/${params.owner}/${params.repo}/tree/${branchName}`,
    commitSha: createdCommit.sha,
    targetDirectory: `/${targetDirectory}/`,
    fileCount: params.files.length,
  };
}
