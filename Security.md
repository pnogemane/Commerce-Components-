# Security Architecture

## Overview

**CommerceComponents Offline Exporter** is a front-end-only offline UI factory. It contains **zero secrets**—no API keys, passwords, database connection strings, SAS tokens, or private certificates exist anywhere in the codebase, configuration files, or generated offline bundles.

## Where Secrets Live

- All backend secrets, storage credentials, and signing keys live exclusively in **Azure Key Vault**.
- Only the separate backend API accesses Azure Key Vault, authenticating via **Azure Managed Identity**.
- The front-end application communicates with the backend API using only the public base URL resolved by `src/services/config.ts` (`window.CONFIG.API_URL`, then `localStorage.getItem('API_URL')`, then the default public API URL), without sending any `Authorization` header or API key.

## Runtime GitHub Token Handling

- The only credential ever handled at runtime in the browser is an optional user-provided **GitHub Personal Access Token** used solely to load private repositories or commit exported bundles to `api.github.com`.
- The token is stored **only in `sessionStorage`** under a single named key (`cc_offline_exporter_github_token`). It is never written to `localStorage`, URLs, logs, error messages, generated files, commit messages, or `manifest.json`.
- It is cleared immediately when the user clicks **Clear token** or closes the browser tab.
- **Recommended scope**: Create a **fine-grained personal access token** limited to:
  - A single target repository
  - **Contents: Read and write** permission only
  - A short expiration window (e.g., 7 days)

## Export Download Links (SAS URLs)

- Backend export jobs return a short-lived **SAS download URL** that expires after approximately **15 minutes**.
- Download URLs are kept strictly in transient memory for immediate download and are **never stored** in `localStorage`, `sessionStorage`, generated manifests, or logs.
- If a download link expires before you download the package, use **Refresh link** to request a fresh status response from the backend API.

## If a Token Is Exposed

1. Go to GitHub **Settings → Developer settings → Personal access tokens** and **revoke/delete** the exposed token immediately.
2. Click **Clear token** in the application and close the browser tab.
3. Review recent commits and branches on the target repository for any unexpected changes.
4. Issue a new short-lived, single-repository fine-grained token with **Contents: Read and write** permission only.
