import JSZip from 'jszip';
import { getApiBaseUrl, sanitizeUrlOriginPath } from '@/src/services/config';
import { sanitizeComponentFolderName } from '@/src/services/githubService';
import type {
  BackendComponentDetail,
  ConfigFormValues,
  GeneratedBundleFile,
  OfflineBundleManifest,
  OfflineBundleResult,
} from '@/src/types/commerce';

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeJsonForInlineScript(value: unknown): string {
  return JSON.stringify(value, null, 2)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function measureUtf8Bytes(content: string): number {
  return new TextEncoder().encode(content).byteLength;
}

function createSampleData(component: BackendComponentDetail): Record<string, unknown> {
  if (component.sampleDataJson) {
    if (typeof component.sampleDataJson === 'string') {
      try {
        const parsed = JSON.parse(component.sampleDataJson);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          return parsed as Record<string, unknown>;
        }
        return { items: parsed };
      } catch {
        // Fall through to safe placeholder sample data.
      }
    } else if (typeof component.sampleDataJson === 'object') {
      return Array.isArray(component.sampleDataJson)
        ? { items: component.sampleDataJson }
        : (component.sampleDataJson as Record<string, unknown>);
    }
  }

  return {
    componentId: component.id,
    componentName: component.name,
    category: component.category,
    version: component.version,
    sampleItems: [
      {
        sku: 'CC-SAMPLE-001',
        title: `${component.name} Sample Item`,
        price: '$48.00',
        inStock: true,
      },
      {
        sku: 'CC-SAMPLE-002',
        title: `${component.name} Secondary Item`,
        price: '$72.00',
        inStock: true,
      },
    ],
  };
}

function createStylesCss(): string {
  return `:root {
  color-scheme: light;
  --bg: #f8fafc;
  --surface: #ffffff;
  --border: #e2e8f0;
  --ink: #0f172a;
  --muted: #475569;
  --accent: #1d4ed8;
}

* {
  box-sizing: border-box;
}

body {
  margin: 0;
  padding: 24px;
  font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  background-color: var(--bg);
  color: var(--ink);
  line-height: 1.5;
}

.cc-shell {
  max-width: 880px;
  margin: 0 auto;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 12px;
  overflow: hidden;
}

.cc-header {
  padding: 20px 24px;
  border-bottom: 1px solid var(--border);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.cc-title {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
}

.cc-meta {
  font-size: 13px;
  color: var(--muted);
}

.cc-accent-bar {
  height: 4px;
  background-color: var(--accent);
}

.cc-body {
  padding: 24px;
  display: grid;
  gap: 24px;
}

.cc-section-title {
  margin: 0 0 12px 0;
  font-size: 14px;
  font-weight: 600;
  color: var(--ink);
}

.cc-config-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 14px;
}

.cc-config-table th,
.cc-config-table td {
  text-align: left;
  padding: 8px 10px;
  border-bottom: 1px solid var(--border);
}

.cc-config-table th {
  width: 36%;
  color: var(--muted);
  font-weight: 500;
}

.cc-items-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 12px;
}

.cc-item-card {
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 14px;
  background: var(--bg);
}

.cc-item-title {
  margin: 0 0 4px 0;
  font-size: 14px;
  font-weight: 600;
}

.cc-item-meta {
  margin: 0;
  font-size: 13px;
  color: var(--muted);
}
`;
}

function createComponentJs(): string {
  return `(function () {
  'use strict';

  function readEmbeddedJson(elementId) {
    var el = document.getElementById(elementId);
    if (!el || !el.textContent) {
      return {};
    }
    try {
      return JSON.parse(el.textContent);
    } catch (_err) {
      return {};
    }
  }

  function loadJsonWithFallback(filePath, fallbackElementId) {
    if (window.location && window.location.protocol === 'file:') {
      return Promise.resolve(readEmbeddedJson(fallbackElementId));
    }

    return fetch(filePath)
      .then(function (response) {
        if (!response.ok) {
          throw new Error('Failed to load ' + filePath);
        }
        return response.json();
      })
      .catch(function () {
        return readEmbeddedJson(fallbackElementId);
      });
  }

  function resolveAccentColor(config) {
    var keys = Object.keys(config || {});
    for (var i = 0; i < keys.length; i += 1) {
      var val = config[keys[i]];
      if (typeof val === 'string' && /^#[0-9a-fA-F]{6}$/.test(val.trim())) {
        return val.trim();
      }
    }
    return '#1d4ed8';
  }

  function renderBundle(config, data) {
    var root = document.getElementById('commerce-component-root');
    if (!root) return;

    while (root.firstChild) {
      root.removeChild(root.firstChild);
    }

    var accent = resolveAccentColor(config);
    document.documentElement.style.setProperty('--accent', accent);

    var shell = document.createElement('div');
    shell.className = 'cc-shell';

    var accentBar = document.createElement('div');
    accentBar.className = 'cc-accent-bar';
    shell.appendChild(accentBar);

    var header = document.createElement('header');
    header.className = 'cc-header';

    var title = document.createElement('h1');
    title.className = 'cc-title';
    title.textContent = (data && data.componentName) ? String(data.componentName) : 'Offline Component';
    header.appendChild(title);

    var meta = document.createElement('span');
    meta.className = 'cc-meta';
    var categoryText = (data && data.category) ? String(data.category) : 'Component';
    var versionText = (data && data.version) ? 'v' + String(data.version) : 'Offline';
    meta.textContent = categoryText + ' · ' + versionText;
    header.appendChild(meta);

    shell.appendChild(header);

    var body = document.createElement('main');
    body.className = 'cc-body';

    var configSection = document.createElement('section');
    var configHeading = document.createElement('h2');
    configHeading.className = 'cc-section-title';
    configHeading.textContent = 'Active Configuration';
    configSection.appendChild(configHeading);

    var table = document.createElement('table');
    table.className = 'cc-config-table';
    var tbody = document.createElement('tbody');

    var configKeys = Object.keys(config || {});
    if (configKeys.length === 0) {
      var emptyRow = document.createElement('tr');
      var emptyCell = document.createElement('td');
      emptyCell.textContent = 'No configuration fields were supplied.';
      emptyRow.appendChild(emptyCell);
      tbody.appendChild(emptyRow);
    } else {
      for (var i = 0; i < configKeys.length; i += 1) {
        var key = configKeys[i];
        var row = document.createElement('tr');
        var th = document.createElement('th');
        th.textContent = key;
        var td = document.createElement('td');
        td.textContent = String(config[key]);
        row.appendChild(th);
        row.appendChild(td);
        tbody.appendChild(row);
      }
    }

    table.appendChild(tbody);
    configSection.appendChild(table);
    body.appendChild(configSection);

    var items = Array.isArray(data && data.sampleItems) ? data.sampleItems : [];
    if (items.length > 0) {
      var dataSection = document.createElement('section');
      var dataHeading = document.createElement('h2');
      dataHeading.className = 'cc-section-title';
      dataHeading.textContent = 'Component Data';
      dataSection.appendChild(dataHeading);

      var grid = document.createElement('div');
      grid.className = 'cc-items-grid';

      for (var j = 0; j < items.length; j += 1) {
        var item = items[j] || {};
        var card = document.createElement('article');
        card.className = 'cc-item-card';

        var itemTitle = document.createElement('h3');
        itemTitle.className = 'cc-item-title';
        itemTitle.textContent = item.title ? String(item.title) : 'Item ' + String(j + 1);
        card.appendChild(itemTitle);

        var itemMeta = document.createElement('p');
        itemMeta.className = 'cc-item-meta';
        var parts = [];
        if (item.sku) parts.push(String(item.sku));
        if (item.price) parts.push(String(item.price));
        itemMeta.textContent = parts.join(' · ') || 'Offline sample entry';
        card.appendChild(itemMeta);

        grid.appendChild(card);
      }

      dataSection.appendChild(grid);
      body.appendChild(dataSection);
    }

    shell.appendChild(body);
    root.appendChild(shell);
  }

  Promise.all([
    loadJsonWithFallback('./config.json', 'offline-config-data'),
    loadJsonWithFallback('./data.json', 'offline-sample-data')
  ]).then(function (results) {
    renderBundle(results[0], results[1]);
  });
})();
`;
}

function createIndexHtml(
  component: BackendComponentDetail,
  configValues: ConfigFormValues,
  sampleData: Record<string, unknown>,
): string {
  const safeTitle = escapeHtml(component.name);
  const safeConfigJson = escapeJsonForInlineScript(configValues);
  const safeSampleJson = escapeJsonForInlineScript(sampleData);

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${safeTitle} — Offline Bundle</title>
    <link rel="stylesheet" href="./styles.css" />
  </head>
  <body>
    <div id="commerce-component-root"></div>
    <script type="application/json" id="offline-config-data">${safeConfigJson}</script>
    <script type="application/json" id="offline-sample-data">${safeSampleJson}</script>
    <script defer src="./component.js"></script>
  </body>
</html>
`;
}

function createReadmeMd(
  component: BackendComponentDetail,
  exportId: string,
  githubPath: string,
): string {
  return `# ${component.name} — Offline Component Bundle

Export ID: \`${exportId}\`
Component Version: \`${component.version}\`

## Open Locally (Offline)

1. Extract all files into the same folder.
2. Double-click \`index.html\` to open it directly in your browser without a web server or internet connection.

## Host on GitHub Pages or Any Static Host

1. Upload the entire folder contents (\`index.html\`, \`styles.css\`, \`component.js\`, \`config.json\`, \`data.json\`, \`manifest.json\`, and \`README.md\`) to any static web server, CDN bucket, or GitHub Pages repository path (such as \`${githubPath}\`).
2. Serve \`index.html\` as the entry point. No build step or external dependencies are required.

## Change Configuration

- When served over HTTP/HTTPS, edit \`config.json\` in the same folder and reload the page.
- When opening \`index.html\` directly from your filesystem (\`file://\`), update both \`config.json\` and the \`#offline-config-data\` JSON block inside \`index.html\`.

## Security Notice

This bundle is strictly offline and contains no API keys, tokens, SAS URLs, or secrets.
`;
}

export function generateOfflineBundle(params: {
  exportId?: string;
  storefrontId?: string;
  component: BackendComponentDetail;
  configValues: ConfigFormValues;
  selectedComponents: Array<{
    id: string;
    name: string;
    slug: string;
    version: string;
  }>;
}): OfflineBundleResult {
  const exportId =
    params.exportId?.trim() ||
    `local-${sanitizeComponentFolderName(params.component.slug)}-${Date.now()}`;
  const componentSlug = sanitizeComponentFolderName(
    params.component.slug || params.component.name,
  );
  const githubPath = `/exports/offline/${componentSlug}/`;

  const sampleData = createSampleData(params.component);
  const indexHtml = createIndexHtml(params.component, params.configValues, sampleData);
  const stylesCss = createStylesCss();
  const componentJs = createComponentJs();
  const configJson = `${JSON.stringify(params.configValues, null, 2)}\n`;
  const dataJson = `${JSON.stringify(sampleData, null, 2)}\n`;
  const readmeMd = createReadmeMd(params.component, exportId, githubPath);

  const fileNames = [
    'index.html',
    'styles.css',
    'component.js',
    'config.json',
    'data.json',
    'manifest.json',
    'README.md',
  ];

  const componentIds = Array.from(
    new Set([params.component.id, ...params.selectedComponents.map((c) => c.id)]),
  );

  // Record only the public base API URL (origin + pathname) with zero credentials.
  const publicApiBase = sanitizeUrlOriginPath(getApiBaseUrl());

  const manifest: OfflineBundleManifest = {
    exportId,
    version: params.component.version || '1.0.0',
    exportedAt: new Date().toISOString(),
    source: {
      api: publicApiBase,
      storefrontId: params.storefrontId?.trim() || null,
      componentIds,
    },
    components: [
      {
        id: params.component.id,
        name: params.component.name,
        slug: componentSlug,
        version: params.component.version || '1.0.0',
        configSchemaJson: params.component.configSchemaJson,
        files: fileNames,
      },
    ],
    offline: {
      worksOffline: true,
      entryPoint: 'index.html',
    },
    hosting: {
      howTo:
        'Open index.html directly in any browser or upload all files in this folder to GitHub Pages or any static host.',
      githubPath,
    },
  };

  const manifestJson = `${JSON.stringify(manifest, null, 2)}\n`;

  const rawFiles: Array<{ name: string; content: string; mimeType: string }> = [
    { name: 'index.html', content: indexHtml, mimeType: 'text/html' },
    { name: 'styles.css', content: stylesCss, mimeType: 'text/css' },
    { name: 'component.js', content: componentJs, mimeType: 'application/javascript' },
    { name: 'config.json', content: configJson, mimeType: 'application/json' },
    { name: 'data.json', content: dataJson, mimeType: 'application/json' },
    { name: 'manifest.json', content: manifestJson, mimeType: 'application/json' },
    { name: 'README.md', content: readmeMd, mimeType: 'text/markdown' },
  ];

  const files: GeneratedBundleFile[] = rawFiles.map((file) => ({
    ...file,
    sizeBytes: measureUtf8Bytes(file.content),
  }));

  const totalSizeBytes = files.reduce((sum, file) => sum + file.sizeBytes, 0);

  return {
    exportId,
    componentSlug,
    files,
    totalSizeBytes,
  };
}

export async function downloadBundleAsZip(bundle: OfflineBundleResult): Promise<void> {
  const zip = new JSZip();
  for (const file of bundle.files) {
    zip.file(file.name, file.content);
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  const objectUrl = URL.createObjectURL(blob);

  try {
    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = `${sanitizeComponentFolderName(bundle.exportId)}.zip`;
    anchor.style.display = 'none';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  }
}
