# CloudPulse 2026 (`gcp-ui`) — Session Handoff

> **Purpose**: Drop-in context file to start a fresh Antigravity session with zero context loss. Pair with [AGENTS.md](../AGENTS.md) at the start of the new session.

## 1. Current Repository State
- **Branch**: `main` synced with `origin/main` at `3cd3d72` (clean working tree)
- **Build**: `npm run build` verified passing (0 errors)
- **Dev Server**: Not running (stopped after server restart) — start with `npm run dev` (frontend `http://localhost:5173/`, auto-healed Express backend `http://127.0.0.1:4000`)
- **Quick Context Commands**:
  ```bash
  node scripts/task-log.mjs tail 20
  node scripts/task-log.mjs tail-actions 20
  ```

## 2. Completed Work in Last Session (`7e8b7db` → `3cd3d72`)

### AlloyDB Express, Cloud Run & BigQuery Bridges
- **AlloyDB ↔ Cloud Run Bridge** ([AlloyDbCloudRunBridgePanel.jsx](../src/components/AlloyDbCloudRunBridgePanel.jsx), [server/alloydbDbaasRoutes.js](../server/alloydbDbaasRoutes.js)):
  - Overhauled into a guided 3-tab workspace (`Deploy New API`, `Live Services`, `Connector Code`) with pinned 5-stage stepper, separate `cloudRunRegion` vs `clusterRegion` selector, and full-width single service card.
  - Auto-provisions dedicated `alloydb-cloudrun-sa@<project>.iam.gserviceaccount.com` when the Compute Engine default SA is absent; passes `--service-account` + `CLOUDSDK_BILLING_QUOTA_PROJECT` and retries transient HTTP 503.
  - Grants all 3 required IAM roles (`roles/alloydb.client`, `roles/alloydb.databaseUser`, `roles/serviceusage.serviceUsageConsumer`), awaits Cloud Run v2 revision rollout LRO on wire/unwire, and auto-retries Stage 5 `/health` probe during IAM propagation (up to 4 retries / 60s) with plain-English feedback.
- **AlloyDB Express Studio** ([AlloyDbMasteryStudio.jsx](../src/components/AlloyDbMasteryStudio.jsx), [AlloyDbDbaasWorkbench.jsx](../src/components/AlloyDbDbaasWorkbench.jsx)):
  - Progressive disclosure: hides Auth, SQL Editor, and DBaaS Workbench until Step 1 connectivity is active; unified `SQL Editor` as Tab 1 inside the parallel DBaaS Workbench tab bar.
- **Bi-Directional AlloyDB Express ↔ BigQuery SQL Bridge** ([AlloyDbBigQueryBridgePanel.jsx](../src/components/AlloyDbBigQueryBridgePanel.jsx), [server/alloydbDbaasRoutes.js](../server/alloydbDbaasRoutes.js), [src/utils/destructiveGatekeeper.js](../src/utils/destructiveGatekeeper.js)):
  - Live OLTP/OLAP sync + `EXTERNAL_QUERY` routes (`bigquery-bridge/inventory`, `alloydb-to-bq`, `bq-to-alloydb`) mounted in both `AlloyDbDbaasWorkbench.jsx` and `BigQueryStudio.jsx`.

### BigQuery Studio Redesign & Fixes
- **[BigQueryStudio.jsx](../src/components/BigQueryStudio.jsx)**:
  - Redesigned `TABLES_SQL` from cramped 5/7 split into a **100% full-width SQL Workbench** with compact Dataset/Tables bar and collapsible Table Designer.
  - Changed the 8-module tab grid from 6–2 (`xl:grid-cols-6`) to symmetrical **4–4** (`lg:grid-cols-4`).
  - Wired live Dry-Run evaluation of `maximumBytesBilled` Safety Guard cap and displayed active cap on `Execute Live SQL`.
  - Auto-scrolls directly to `#bigquery-live-rows-anchor` (Live Query Result Rows / DDL completion card) after live SQL execution.

### Managed Spark, Project Overview, SRE War-Room & Global UI Polish
- **Managed Spark Studio** (`069fb4c`): Fixed `SUBMIT_SERVERLESS_BATCH` GCS upload (`Unexpected token 'i', "import log"... is not valid JSON`) by honoring custom headers and sending raw `text/x-python` via `axios.post` with `transformRequest: [(d) => d]`.
- **Project Overview & Control Center** (`bd34298`, `b04fe45`): Tightened hero and 4-domain card spacing in `App.jsx` & `SpatialOverviewHero.jsx` and added card surfaces + `px-3.5 py-2.5` padding to the top 4 KPI tiles.
- **Global Button & Tab Discipline** (`42b9886`, [src/index.css](../src/index.css)):
  - Scoped Warm-Amber tab CSS strictly to `.cp-segmented-menu`, `[role="tablist"]`, and explicit amber/aria-selected `div.inline-flex` switchers so 2-button action strips never hijack solid blue (`bg-blue-600`) CTAs into orange.
  - Added neutral disabled styling for `button.bg-blue-600:disabled` and normalized 25 off-palette buttons across 18 components.
  - Decluttered headers in `CloudRunFleetManager.jsx`, `VmFleetAndSsh.jsx`, `BigQueryStudio.jsx`, and `CloudStorageStudio.jsx`.
- **SRE War-Room & Security Mission Control** (`f9a6c9d`, `3cd3d72`):
  - Pretty-printed JSON/multiline payloads and formatted timestamps in `Correlated Cloud Logging Root-Cause Signatures` in [SreWarRoomPerimeterStudio.jsx](../src/components/SreWarRoomPerimeterStudio.jsx).
- **Repo-Wide Delete UX Standard** (`b1f2ebb`, `3cd3d72`):
  - Standardized subtle red outline delete triggers (`border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400`) and live deleting card states (animated red top progress bar, dimmed/grayscale surface, strikethrough title, `DELETING…` pill, disabled row controls, `Trash2`/spinner) across `CloudStorageStudio.jsx` (buckets), `GcsObjectWorkbench.jsx` (objects), `BigQueryStudio.jsx` (datasets), `SreWarRoomPerimeterStudio.jsx` (Uptime Checks, Alert Policies, Log-Based SLI Metrics), and `IamPamGovernancePanel.jsx` (Revoke / Delete Key in Shell). Only intentional emergency kill-switch controls in `EmergencyApiKillSwitch.jsx` retain solid red.

## 3. Key Technical Invariants to Keep
1. **Color Discipline**: Warm-Amber (`#f59e0b`) for active tabs/selections/left nav rail; solid blue (`bg-blue-600 text-white`) strictly for enabled primary CTAs; neutral zinc for secondary buttons; subtle red outline for destructive triggers.
2. **Live Deleting Card Pattern**: Animated red top bar (`absolute top-0 left-0 right-0 h-1 bg-red-500/20` + `bg-red-500 animate-pulse`), `opacity-55 grayscale select-none pointer-events-none`, strikethrough title, `DELETING…` badge, and spinning `RefreshCw` icon.
3. **Zero Hardcoding / Zero Simulation / Zero Astral Emojis**: All actions must call live GCP APIs/CLIs dynamically; use `lucide-react` icons only.
4. **Verification**: Run `npm run build` (and `node --check` for modified backend files) before committing and pushing verified changes.

## 4. Suggested Next Session Kickoff Prompt
> Read `AGENTS.md` and `docs/SESSION_HANDOFF.md`, start `npm run dev` in the background, and let's continue polishing CloudPulse 2026.
