export type ExportFormat = 'offline-bundle';

export type ConnectionState = 'checking' | 'connected' | 'offline' | 'error';

export interface ConnectionStatusInfo {
  state: ConnectionState;
  label: string;
  detail: string;
}

export interface BackendComponentSummary {
  id: string;
  name: string;
  slug: string;
  category: string;
  version: string;
  description?: string;
}

export interface BackendComponentDetail extends BackendComponentSummary {
  configSchemaJson: string | Record<string, unknown> | null;
  sampleDataJson?: string | Record<string, unknown> | Array<unknown> | null;
}

export type SchemaFieldType =
  | 'text'
  | 'number'
  | 'boolean'
  | 'select'
  | 'color'
  | 'unsupported';

export interface ParsedSchemaField {
  key: string;
  label: string;
  type: SchemaFieldType;
  rawType: string;
  required: boolean;
  description?: string;
  defaultValue?: string | number | boolean;
  options?: string[];
  min?: number;
  max?: number;
}

export type ConfigFormValues = Record<string, string | number | boolean>;

export interface CreateExportRequest {
  componentIds: string[];
  storefrontId?: string;
  format: ExportFormat;
}

export interface CreateExportResponse {
  exportId: string;
  status: ExportJobStatus;
}

export type ExportJobStatus = 'queued' | 'processing' | 'completed' | 'failed';

export interface ExportStatusResponse {
  exportId?: string;
  status: ExportJobStatus;
  downloadUrl?: string;
  errorMessage?: string;
}

export interface ParsedGitHubRepo {
  owner: string;
  repo: string;
  canonicalUrl: string;
}

export interface GitHubTreeEntry {
  path: string;
  mode: string;
  type: 'blob' | 'tree';
  sha: string;
  size?: number;
}

export interface GitHubRepoInfo {
  owner: string;
  repo: string;
  defaultBranch: string;
  htmlUrl: string;
  isPrivate: boolean;
  tree: GitHubTreeEntry[];
}

export interface GitHubExportResult {
  branchName: string;
  branchUrl: string;
  commitSha: string;
  targetDirectory: string;
  fileCount: number;
}

export interface GeneratedBundleFile {
  name: string;
  content: string;
  sizeBytes: number;
  mimeType: string;
}

export interface OfflineBundleManifest {
  exportId: string;
  version: string;
  exportedAt: string;
  source: {
    api: string;
    storefrontId: string | null;
    componentIds: string[];
  };
  components: Array<{
    id: string;
    name: string;
    slug: string;
    version: string;
    configSchemaJson: string | Record<string, unknown> | null;
    files: string[];
  }>;
  offline: {
    worksOffline: true;
    entryPoint: 'index.html';
  };
  hosting: {
    howTo: string;
    githubPath: string;
  };
}

export interface OfflineBundleResult {
  exportId: string;
  componentSlug: string;
  files: GeneratedBundleFile[];
  totalSizeBytes: number;
}
