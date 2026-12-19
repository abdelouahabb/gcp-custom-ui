# CloudPulse 2026 (`gcp-ui`) — Antigravity (`agy`) & Agent Context Handoff

## 1. Project Overview & Architecture
- **Repository Root**: `<repo-root>` (`cloudpulse-2026-gcp-pwa`, v3.0.0)
- **Git Remote**: `git@github.com:abdelouahabb/gcp-custom-ui.git` (`main` branch)
- **Stack**:
  - **Frontend**: React 19 + Vite 6 + Tailwind CSS + Lucide React + ECharts + Xterm.js (`http://localhost:5173`)
  - **Backend**: Express + WebSocket (`ws`) + `ssh2` SFTP/SSH bridge + Google Cloud REST APIs (`http://127.0.0.1:4000`, [`server/index.js`](../server/index.js))
  - **Start Dev Server**: `npm run dev` (Vite auto-heals and launches `server/index.js` on port `4000`).

---

## 2. Non-Negotiable Engineering Rules
1. **Zero Simulation / Zero Mock Data**: Every action, scan, backup, sweep, deletion, and log stream must execute real Google Cloud REST API calls or real SSH/SFTP commands against live infrastructure.
2. **Dynamic Multi-Project Discovery Only**: Never hardcode any GCP project ID anywhere in frontend or backend code.
3. **Zero Emojis in UI**: Strictly use `lucide-react` SVG icons across all JSX components.
4. **Button Color Discipline**: Solid blue fill (`bg-blue-600 text-white`) is strictly reserved for enabled/active states.
5. **Mandatory Destructive Action Gatekeeper**: All destructive HTTP `DELETE` or `POST` operations must be registered in `classifyDestructiveAxiosConfig` inside [`src/App.jsx`](../src/App.jsx#L520-L625) so the global confirmation modal intercepts them before execution.

---

## 3. Recently Completed Milestones (Latest Session Progress)

### A. SFTP-to-GCS Same-Region (`$0.00/GB` Egress) Backup Streamer (Committed in `d3ea807`)
- **Files**: [`src/components/VmFleetAndSsh.jsx`](../src/components/VmFleetAndSsh.jsx), [`server/index.js`](../server/index.js)
- **Capabilities**:
  - Selection-aware source path sync from the SFTP file/folder browser (keeps exact file or directory name on target `gs://` object).
  - Automatic same-region bucket matching (e.g., VM in `us-central1-a` $\to$ bucket in `US-CENTRAL1` for `$0.00/GB` intra-region transfer).
  - 2-step `gs://` URI collision pre-flight check (`POST /api/project/:id/vms/:name/sftp/backup-to-gcs/preflight`) + confirmation modal before streaming (`POST /api/project/:id/vms/:name/sftp/backup-to-gcs`).
  - 1-click **`Browse in GCS →`** deep-link directly into the Cloud Storage Object Workbench.

### B. Cloud Storage Fleet & Object Intelligence Studio — Sweep (Keep Bucket) & Selective Batch Deletion
- **Files**:
  - [`server/index.js`](../server/index.js#L28085-L28342)
  - [`src/components/CloudStorageStudio.jsx`](../src/components/CloudStorageStudio.jsx#L469-L550) & [`lines 1418–1710`](../src/components/CloudStorageStudio.jsx#L1418-L1710)
  - [`src/components/GcsObjectWorkbench.jsx`](../src/components/GcsObjectWorkbench.jsx#L1344-L1456) & [`lines 2624–2810`](../src/components/GcsObjectWorkbench.jsx#L2624-L2810)
  - [`src/App.jsx`](../src/App.jsx#L550-L615)
- **Capabilities**:
  - **Bucket Governance Tab (`CloudStorageStudio.jsx`)**:
    - Per-bucket **`Sweep Bucket`** button (`POST /api/project/:id/storage/buckets/:bucketName/sweep`) that purges all objects and generations while **keeping the bucket itself intact** (preserving IAM, CORS, Lifecycle, and Cloud Run Gen2 FUSE mounts), alongside **`Empty & Delete`**.
    - **Multi-Bucket Fleet Selection Checkboxes & Batch Bar**: Select multiple buckets by choice and run **`Sweep Selected Buckets (Keep Buckets) (N)`** or **`Empty & Delete Selected (N)`** (`POST /api/project/:id/storage/buckets/batch-action`).
  - **Object Workbench Tab (`GcsObjectWorkbench.jsx`)**:
    - **`Delete Selected (N)`** button right next to `Bundle .tar (N)` (`POST /api/project/:id/storage/buckets/:bucketName/objects/batch-delete`) to batch-delete checked objects and folders by choice.
    - **`Sweep Bucket (N)` / `Sweep Folder`** button in the Object Explorer selection bar.
    - Virtual folder rows (`folder/`) now include a **checkbox** (selects all objects inside the folder) and a per-folder **`Delete Folder` (`Trash2`)** button.

### C. 4-Pillar 100X DevOps & SRE Logging Command Hub (`Chrono-Log Time-Machine & SRE Triage`)
- **Files**:
  - [`server/index.js`](../server/index.js#L21000-L22100)
  - [`src/components/LogStreamerAndShell.jsx`](../src/components/LogStreamerAndShell.jsx#L2050-L3180)
  - [`src/App.jsx`](../src/App.jsx#L8211-L8223)
- **Capabilities**:
  1. **Pillar 1 — Multi-Project Error Radar & 16-Preset DevOps/SRE Filter Library**: Live scan across all discovered GCP projects + 1-click LQL presets (Cloud Run 5xx/Cold Starts, GCE Serial Console/OOM/SSHD, Cloud Audit IAM/Delete, VPC Firewall Drops, GKE CrashLoopBackOff, Cloud SQL Deadlocks).
  2. **Pillar 2 — Live VM OS `journalctl` / `dmesg` / Container & Unit Inspector**: Direct SSH execution (`POST /api/project/:id/chrono-logs/vm-live-journal`) streaming real `journalctl`, `dmesg -T`, `/var/log/syslog`, `sshd`, `docker/containerd`, failed `systemd` units, and top CPU/RAM processes from running GCE VMs.
  3. **Pillar 3 — Same-Region (`$0.00/GB`) Log-to-GCS JSONL Archive & Log Sink / Bucket Retention Studio**:
     - 2-step collision preflight (`POST /api/project/:id/chrono-logs/export-to-gcs/preflight`) + confirmation modal (`POST /api/project/:id/chrono-logs/export-to-gcs`) to archive filtered log entries into `gs://<bucket>/logs-archive/...jsonl` with a 1-click **`Browse in GCS →`** deep-link (`onOpenStorageBucket`).
     - Live Cloud Logging Sinks (`logging.googleapis.com/v2/projects/:id/sinks`) & Log Buckets (`_Default`, `_Required`) retention editor (`POST /api/project/:id/chrono-logs/sinks-buckets/action`).
  4. **Pillar 4 — 1-Tap Log-to-Metric & Cloud Monitoring Alert Policy Synthesizer**: Creates real Cloud Logging log-based metrics and Cloud Monitoring alert policies (`POST /api/project/:id/chrono-logs/alert-policies/action`) directly from any log query.
  5. **Pillar 5 — Cloud Logging FinOps & `_Default` Sink Exclusion Filter Studio (`@skill:cloud-logging-finops`)**: Audits Cloud Logging buckets, `_Default` sink exclusions, and stream volume shares (`POST /api/project/:id/chrono-logs/finops-audit`) and applies 1-click `_Default` sink noise-exclusion filters (`POST /api/project/:id/chrono-logs/finops-exclusion`).

### D. GDE Mode (`Alt+G`) 7-Shield Live Demo & Screen-Share Privacy Engine
- **Files**:
  - [`src/components/GdeStreamerPrivacyShield.jsx`](../src/components/GdeStreamerPrivacyShield.jsx)
  - [`src/components/XtermWebSshTerminal.jsx`](../src/components/XtermWebSshTerminal.jsx)
  - [`src/components/InnovationHoverExplainer.jsx`](../src/components/InnovationHoverExplainer.jsx)
- **Capabilities**:
  - **Derived SSH / OS-Login Username & `/home/<user>` Redaction**: Automatically derives local and OS-Login POSIX usernames from `accountEmail` and masks `/home/<user>`, `/Users/<user>`, `user@host`, and `su - <user>` across SFTP Browser, Disk Hotspot Analyzer, and `journalctl`.
  - **Zero-Flash Synchronous `MutationObserver` + `<svg>` + `title`/`placeholder` + Unfocused `<input>` Masking**: Redacts DOM mutations synchronously before browser paint (`0ms` flash), masks `<svg>` `<text>`/`<tspan>` in Mermaid/ECharts, redacts native `title`/`placeholder` attributes, and visually masks unfocused text `<input>`/`.value` properties while preserving 100% of React state and live GCP API calls.
  - **Live Xterm.js Web-SSH PTY Stream Redaction & 7th Secret Shield**: Redacts live WebSocket `term.write(...)` terminal streams in real time and masks `ya29.•••` OAuth tokens, `AIza•••` API keys, `Bearer eyJ•••` JWTs, and `SHA256:•••` SSH fingerprints.

### E. Global Network World Map — Live GCE VM SSH & `/var/log/auth.log` Geo-Telemetry + 4-Scenario Mode Overlays
- **Files**:
  - [`server/index.js`](../server/index.js#L80888-L82740)
  - [`src/components/GlobalNetworkWorldMap.jsx`](../src/components/GlobalNetworkWorldMap.jsx)
- **Capabilities**:
  - **Inside-VM SSH & Serial Console Log Collector (`collectLiveVmSshTelemetryForMap`)**: Connects to running GCE VMs via SSH (with Serial Port 1 fallback) to parse live `/var/log/auth.log` (`sshd` accepted & blocked `[preauth]` events), `ss -tnH state established` active SSH sessions, and `who`, geo-locating every remote IP with `resolveRemoteIpGeo`.
  - **Always-Visible Live GCE SSH Tunnel Beam & Telemetry Strip**: Draws a live emerald `LIVE GCE SSH:22` arc from `YOU` to the running VM region plus geo-located red `SSH:<COUNTRY>` probe origin nodes on the SVG map, paired with a 1-click **Live GCE VM SSH & `/var/log/auth.log` Telemetry Strip** below the map.
  - **4 Distinct Scenario Mode Overlays + Lens & Layer Synchronization**:
    - `LIVE_MIX`: Balanced 3-way stream (live GCE SSH + Cloud Logs, 10-region TLS 1.3 sockets, and `FIBER ⇄` subsea backbone packets incrementing `FIBER: N`).
    - `SSH_BRUTEFORCE`: Standing red perimeter attack vectors from `/var/log/auth.log` probe countries into the VM region + live `:22/:3389` socket audit.
    - `IAP_ZERO_TRUST`: 2-Hop `IAP EDGE · 35.235.240.0/20` SVG overlay (`YOU ➔ IAP Edge ➔ VM Region :22`) comparing `IAP:22 ALLOW` vs `0.0.0.0/0:22`.
    - `GLOBAL_LOAD_TEST`: Simultaneous 10-region GFE Anycast `:443 · <RTT>ms` fan-out constellation across all continents.
    - `Lens` (`Traffic`, `CFE %`, `Spot $`) and `Layers` (`Fiber`, `Zones`, `IAP Tunnel`, `RTT Laser`) immediately update all visible region pills and zone rings even at `1.0x` zoom.

### F. Managed Service for Apache Spark & Dataproc Serverless Studio (`MANAGED_SPARK_STUDIO`)
- **Files**:
  - [`src/components/ManagedSparkStudio.jsx`](../src/components/ManagedSparkStudio.jsx)
  - [`server/index.js`](../server/index.js#L40145-L43070)
  - [`src/App.jsx`](../src/App.jsx#L7701-L7725)
  - [`src/components/BigQueryStudio.jsx`](../src/components/BigQueryStudio.jsx), [`src/components/GcsObjectWorkbench.jsx`](../src/components/GcsObjectWorkbench.jsx), [`src/components/DataEngineeringStudio.jsx`](../src/components/DataEngineeringStudio.jsx)
- **Capabilities**:
  - **Live Multi-Region Fleet Discovery (`GET /api/project/:id/managed-spark/overview`)**: Discovers Dataproc Serverless Batches (`locations/:region/batches`), Interactive Spark Connect Sessions (`locations/:region/sessions`), Session Templates (`locations/:region/sessionTemplates`), GCE Clusters (`regions/:region/clusters`), `dataproc.googleapis.com` / `biglake.googleapis.com` API status, and 7-Role Spark IAM readiness.
  - **4-Stage Physical Execution Plan DAG & 6-Gate Live Python 3 AST X-Ray (`PREFLIGHT_SPARK_BATCH_XRAY`) + 4-Profile Executor, Heap & C++ Lightning Engine Cockpit (`SPARK_HARDWARE_PROFILES`)**: Runs a real `python3` `ast` + `py_compile` subprocess on the edited PySpark script to synthesize a 4-Stage Physical Execution Plan (`Stage 0 Scan` $\to$ `Stage 1 Broadcast/Shuffle Exchange` $\to$ `Stage 2 WholeStageCodegen / C++ Vectorized` $\to$ `Stage 3 ACID Sink Commit`), audits 6 live GCP infrastructure gates (including Same-Region `$0.00/GB` GCS Data-Gravity alignment and BigQuery target dataset/table readiness), and offers 4 interactive hardware profiles (`MICRO_ETL`, `PROD_LAKEHOUSE`, `HEAVY_SHUFFLE`, and `LIGHTNING_TURBO` `spark.dataproc.engine=lightningEngine`).
  - **1-Click `$0.00` Compute GCS Dry-Stager (`STAGE_SCRIPT_TO_GCS_ONLY`) + 1-Click BigQuery Dataset & Source Table Seeder (`BOOTSTRAP_SPARK_DEMO_ASSETS`) + Serverless Spark 3.5 Submission (`SUBMIT_SERVERLESS_BATCH`)**: Stages `.py` scripts to `gs://<bucket>/spark-jobs/<batchId>.py` at `$0.00` compute cost with a cryptographic `SHA-256` receipt and 1-click **`Browse Staged .py in GCS Workbench →`**, bootstraps the target BigQuery dataset and seeds 3 live source tables (`telemetry_events`, `dim_regions`, `account_risk_tiers`), submits Runtime `2.2` (Spark 3.5) batches with Adaptive Query Execution (`spark.sql.adaptive.enabled=true`), and calculates 24/7 GCE Dataproc cluster burn vs `$0.00/hr` Serverless idle cost with 1-click idle cluster teardown (`DELETE_DATAPROC_CLUSTER`).
  - **Live BigQuery Table & GCS Prefix Schema Introspector (`INTROSPECT_SPARK_DATA_ASSETS`) + Real `python3 -m py_compile` Verifier (`VALIDATE_PYSPARK_SYNTAX`)**: Queries live BigQuery `tables.get` column schemas, row counts, and `<= 100 MB` `BroadcastHashJoin` (`F.broadcast()`) eligibility plus GCS object prefix formats, and synthesizes schema-verified PySpark 3.5 scripts.
  - **3-Pillar SparkApplications RCA (`INSPECT_BATCH_DIAGNOSTICS`), Interactive Property Auto-Tuner & Bounded 128 KB GCS Driver Log Regex Search (`SEARCH_GCS_DRIVER_LOG`)**: Queries `sparkApplications` (`:search`, `:searchStages`, `:searchExecutorSummary`, `:searchSqlQueries`, `:searchJobs`), synthesizes tuned Spark properties (`skewJoin.enabled`, `scaling.version=2`, `8g` heap) with 1-click re-submission, and performs bounded 128 KB `Range` regex searches over `<outputUri>.000000000`.
  - **Bi-Directional Cross-Studio Wiring**: Deep-linked with **BigQuery Studio** (per-table `PySpark 3.5 →` & `Query in BigQuery →`), **Cloud Storage Object Workbench** (`Managed Spark 3.5 →` & `Browse in GCS →`), **Data Engineering Studio** (`Open Full Managed Spark Studio →`), **BigLake Iceberg Studio**, **Chrono-Log SRE Triage Hub** (`Logs →`), and **`StudioGcpAdvantageBar` (`SPARK` domain)**.
  - **5th Pillar — Spark Lightning Engine + BigFrames v2.0 + Data Lineage Blast-Radius (`ANALYZE_SPARK_KNOWLEDGE_CATALOG_AND_LINEAGE`)**: Queries `datalineage.googleapis.com/v1` (`:searchLinks` downstream blast radius & upstream provenance) + Dataplex Knowledge Catalog `aspectTypes`, and synthesizes **Managed Spark Lightning Engine (`spark.dataproc.engine=lightningEngine`)** batches and **BigQuery DataFrames (`bigframes.pandas` v2.0 + `bigframes.bigquery.ml`)** pipelines. Also added the **Cloud Storage FUSE (`gcsfuse` v2) & ML Checkpointing Architect** (`POST /api/project/:id/storage/buckets/:bucketName/gcsfuse-architect`) in `CloudStorageStudio.jsx`.

### G. Google Cloud SDK `592.0.0` (`2026-11-03` · `2026.10.30`) Frontier Lab & Wave 5 GA Upgrades
- **Files**:
  - [`src/components/GcloudAlphaBetaStudio.jsx`](../src/components/GcloudAlphaBetaStudio.jsx)
  - [`src/components/StudioGcpAdvantageBar.jsx`](../src/components/StudioGcpAdvantageBar.jsx)
  - [`src/components/CloudSqlAndAlloyDbStudio.jsx`](../src/components/CloudSqlAndAlloyDbStudio.jsx)
  - [`src/components/ManagedSparkStudio.jsx`](../src/components/ManagedSparkStudio.jsx)
  - [`server/index.js`](../server/index.js#L56749-L60480)
- **Capabilities**:
  - **Wave 5 `SCAN_WAVE5_GCLOUD_592_UPGRADES` 8-Pillar Live Probe & 13-Suite Audit**: Probes and synthesizes AlloyDB Autoscaler (`--enable-autoscaler`, `--autoscaler-target-connections-count`, cron schedules), Cloud SQL PSC DNS reconciliation (`gcloud sql instances reconcile-networking`), GKE Ambient Service Mesh (`--enable-ambient-networking`) & Dataplane V2 Migration (`--enable-dataplane-v2`), Backup & DR Auto-Protection (`gcloud backup-dr auto-protection-policies`), Dataproc DWS Scheduled Spark Clusters (`--scheduling-timeout`, `--requested-run-duration`), Cloud Run `--public`, Dataplex Data Documentation (`--custom-instructions`, `--sql-dialect`), BigLake CMEK (`--kms-key`), Agent Registry `--scanning-policy` (breaking change replacing `--scanning-state`), and Cloud KMS ECDH KEM (`kem-ecdh-p256`/`p384`).

### H. Dual-Engine Cloud Storage Secret, Credential & Regulated PII X-Ray Scanner (`LOCAL_RAM_REGEX_LUHN` vs `CLOUD_DLP_VISION_OCR`) & 100% `<button>` Hover Explainer Coverage
- **Files**:
  - [`src/components/EngineerMoonshotsWave3.jsx`](../src/components/EngineerMoonshotsWave3.jsx#L187-L325) & [`lines 1240–1605`](../src/components/EngineerMoonshotsWave3.jsx#L1240-L1605)
  - [`src/components/InnovationHoverExplainer.jsx`](../src/components/InnovationHoverExplainer.jsx)
  - [`server/index.js`](../server/index.js#L29009-L29660)
- **Capabilities**:
  - **Engine 1 (`LOCAL_RAM_REGEX_LUHN`, Default · `$0.00` API Cost · Zero OCR Binary Required)**: Streams structured text/code/config objects (`.env`, `.json`, `.yaml`, `.csv`, `.log`, `.pem`, `.sql`, `.tfstate`) up to `128 KB` via `?alt=media` into Node.js RAM and evaluates 11 credential & PII regex signatures + Luhn Mod-10 PAN checksum (`verifyLuhnChecksum`) + Shannon Entropy (`computeShannonEntropy` in `bits/char`), with 1-tap in-place UTF-8 sanitization.
  - **Engine 2 (`CLOUD_DLP_VISION_OCR`, Optional Choice · `dlp.googleapis.com/v2`)**: Combines Engine 1 with Google Cloud Sensitive Data Protection REST API (`content:inspect`, `content:deidentify`, and `image:redact`) to inspect both text AND binary images (`.png`, `.jpg`, `.webp` up to `512 KB`) using Google’s cloud-hosted Vision OCR (`byteItem`) and burn opaque black pixel bounding boxes over leaked secrets/PII inside images.
  - **100% `<button>` `GlobalInnovationHoverExplainer` Coverage (`2,700+` buttons across `66` JSX files)**: Eliminated `null` returns on icon-only/1-char buttons via `inferIconOrSingleCharButtonLabel`, decomposed multi-element card buttons via `extractButtonDomContext`, wired all 54 buttons in `ManagedSparkStudio.jsx` and all 7 buttons in the Dual-Engine DLP X-Ray Scanner with handcrafted `INNOVATION_FEATURE_GUIDE` entries (`512` total entries), and replaced all 18 generic studio-wide catch-all blocks.

### I. Secret Manager Lifecycle Studio, DLP-to-Secret-Manager (`sm://`) Vaulting & Unified Warm-Amber Architectural Design System
- **Files**:
  - [`src/components/SecretManagerVaultExplorer.jsx`](../src/components/SecretManagerVaultExplorer.jsx)
  - [`src/components/EngineerMoonshotsWave3.jsx`](../src/components/EngineerMoonshotsWave3.jsx)
  - [`src/components/SovereignTimeMachineIamStudio.jsx`](../src/components/SovereignTimeMachineIamStudio.jsx)
  - [`src/components/Startup10xMentorStudio.jsx`](../src/components/Startup10xMentorStudio.jsx)
  - [`src/components/SortableKpiRow.jsx`](../src/components/SortableKpiRow.jsx)
  - [`src/index.css`](../src/index.css), [`src/App.jsx`](../src/App.jsx)
- **Capabilities**:
  - **DLP-to-Secret-Manager (`VAULT_AND_MASK`) & Rehydrate (`POST /api/project/:id/storage/buckets/:bucketName/dlp-rehydrate`)**: Instead of destructively erasing plaintext credentials in Cloud Storage, vaults every discovered credential into `secretmanager.googleapis.com/v1` (`projects/<id>/secrets/cloudpulse-dlp-.../versions/latest`), replaces the file value with a `sm://projects/...` pointer, hides the vault button once vaulted, and supports 1-click file rehydration.
  - **Dedicated Secret Manager Lifecycle & Rotation Studio (`SecretManagerVaultExplorer.jsx`)**: 2-column table-grid Secret row layout (`grid-cols-[minmax(0,1fr)_auto]`) with fixed-width aligned action columns (`Peek Value`, `+ Rotate`, `sm:// URI`, `Delete`), version enable/disable (`$0.00/mo` disabled state), and permanent version destruction gated by `classifyDestructiveAxiosConfig`.
  - **Google Cloud Console Left Architectural Navigation Rail + Warm-Amber Selection Language (`src/index.css`, `src/App.jsx`)**:
    - Replaced top multi-row Studio card grids with a collapsible `232px` Left Architectural Navigation Sidebar (`<aside>`) + Workspace Breadcrumb Header.
    - Adopted the high-contrast **Warm Amber/Orange Selection Language** (`#f59e0b` border + `rgba(245, 158, 11, 0.16)` surface glow + `#fbbf24` icon/badge highlight) across all Studio tab bars, equal-width grid menus, segmented mode switchers, and the left navigation rail, while keeping standalone execution CTAs in solid blue (`bg-blue-600 text-white`).
    - Flattened passive read-only KPI boxes (`Section 1B` in `src/index.css`) into subordinate recessed telemetry strips and moved interactive menus above telemetry in `Startup10xMentorStudio.jsx`.

### J. 4-Pillar Cryptographic Ransomware Resilience & Clean-Room Rollback Studio (`X4`), Bi-Directional `Active Bucket:` Reactivity, Redesigned 3-Zone Object Workbench IDE, Cross-Studio Navigation Guard & 100% Plain-English Action Gatekeeper
- **Files**:
  - [`server/index.js`](../server/index.js#L29660-L30070)
  - [`src/components/EngineerMoonshotsWave3.jsx`](../src/components/EngineerMoonshotsWave3.jsx#L206-L246) & [`lines 680–920`](../src/components/EngineerMoonshotsWave3.jsx#L680-L920) & [`lines 2840–3460`](../src/components/EngineerMoonshotsWave3.jsx#L2840-L3460)
  - [`src/components/CloudStorageStudio.jsx`](../src/components/CloudStorageStudio.jsx)
  - [`src/components/GcsObjectWorkbench.jsx`](../src/components/GcsObjectWorkbench.jsx)
  - [`src/components/InnovationHoverExplainer.jsx`](../src/components/InnovationHoverExplainer.jsx)
  - [`src/components/InteractiveDocsGuide.jsx`](../src/components/InteractiveDocsGuide.jsx)
  - [`src/App.jsx`](../src/App.jsx), [`src/index.css`](../src/index.css)
- **Capabilities**:
  - **4-Pillar Cryptographic Ransomware Air-Gap & Live Clean-Room Recovery Drill Studio (`X4`)**:
    - `POST /api/project/:id/storage/buckets/:bucketName/ransomware-deep-audit`: 6-Gate live metadata & IAM blast-radius X-Ray (`PAP`, `Uniform IAM`, `Soft-Delete 7d–90d`, `Object Versioning`, `SEC 17a-4 WORM Retention`, and `CMEK + Over-Privileged IAM Principals`) plus live noncurrent (`?versions=true`) and soft-deleted (`?softDeleted=true`) generation inventory.
    - `POST /api/project/:id/storage/buckets/:bucketName/ransomware-drill`: Executes a non-destructive 3-step `v1 Seed -> v2 Ransomware Overwrite -> v3 Generation Rollback` clean-room proof verifying `SHA-256` and `CRC32C` bit-for-bit equality and measuring exact RTO in milliseconds, plus 1-click `ROLLBACK_SINGLE_GENERATION` (`rewriteTo?sourceGeneration`) and `RESTORE_SOFT_DELETED_OBJECT` (`/restore?generation`).
  - **Bi-Directional `Active Bucket:` Selector Reactivity**: Selecting any bucket in `Active Bucket:` immediately normalizes its region (`resolveBucketRegionId`) for live CFE % and pricing simulation, updates the 5-card Active Bucket KPI strip, sorts the active bucket to slot `#1` in the Bucket Governance grid with an `ACTIVE BUCKET` badge, and syncs live scans across **Object Workbench**, **DLP Secret & PII X-Ray (`X1`)**, and **Ransomware Auditor (`X4`)**.
  - **Redesigned 3-Zone Object Workbench IDE & Cross-Studio Navigation Confirmation Guard (`cloudpulse:request-cross-tab-nav`)**: Streamlined `GcsObjectWorkbench.jsx` with consolidated overflow menus (`Access & Hold`, `Actions & Export`, `Jump to Studio...`), responsive button toolbars, and a global confirmation guard modal before switching studios or sub-tabs.
  - **100% Plain-English Action Gatekeeper (`classifyDestructiveAxiosConfig` in `src/App.jsx`)**: Added explicit `laymanSummary`, `headerBadge`, `targetLabel`, `whatHappensNext`, `costWarning`, `impactWarning`, and `confirmLabel` to 100% of mutating API descriptors (`0` generic fallback modals) and whitelisted read-only `/ransomware-deep-audit`, `/dlp-scan`, and `/gcsfuse-architect` probes.

### K. Wave 23 Skill-Grounded Enterprise Moonshot Suite & Actionable 5-Pillar Cloud Architect Remote MCP Control Plane
- **Files**:
  - [`server/index.js`](../server/index.js#L67446-L68680) & [`lines 99911–101965`](../server/index.js#L99911-L101965)
  - [`src/components/GoogleCloudRemoteMcpStudio.jsx`](../src/components/GoogleCloudRemoteMcpStudio.jsx)
  - [`src/components/BigQueryStudio.jsx`](../src/components/BigQueryStudio.jsx)
  - [`src/components/SovereignTimeMachineIamStudio.jsx`](../src/components/SovereignTimeMachineIamStudio.jsx)
  - [`src/components/GkeFleetStudio.jsx`](../src/components/GkeFleetStudio.jsx)
  - [`src/components/VmFleetAndSsh.jsx`](../src/components/VmFleetAndSsh.jsx)
  - [`src/components/InnovationHoverExplainer.jsx`](../src/components/InnovationHoverExplainer.jsx), [`src/components/InteractiveDocsGuide.jsx`](../src/components/InteractiveDocsGuide.jsx), [`src/App.jsx`](../src/App.jsx), [`src/index.css`](../src/index.css)
- **Capabilities**:
  - **Actionable 5-Pillar Cloud Architect Remote MCP Control Plane (`GoogleCloudRemoteMcpStudio.jsx`)**:
    1. **Pillar 1 — MCP Stack Readiness Doctor & 1-Click Batch API Provisioner**: `POST /api/project/:id/mcp/architect-doctor` & `POST /api/project/:id/mcp/batch-enable-apis`.
    2. **Pillar 2 — Least-Privilege AI Agent Service Account & Scoped Read-Only IAM Minter**: `POST /api/project/:id/mcp/mint-least-privilege-sa` (`mcp-agent-readonly@<project>.iam.gserviceaccount.com` + 6 scoped read-only roles, zero JSON keys).
    3. **Pillar 3 — Workstation IDE Config Live Diff, Region Placeholder Doctor & 1-Click `.mcp.json` Injector (`@skill:resolving-mcp-region-configs`)**: `GET /api/project/:id/mcp/local-ide-inspect` & `POST /api/project/:id/mcp/local-ide-sync` (with automatic `.bak` backup).
    4. **Pillar 4 — Custom Cloud Run Streamable-HTTP Remote MCP Server Scaffolder & GCS Stager**: `POST /api/project/:id/mcp/stage-custom-cloudrun-mcp` (`server.mjs`, `package.json`, `Dockerfile` staged to `gs://<bucket>/custom-mcp-servers/` + 1-click **`Browse Staged Bundle in GCS →`**).
    5. **Pillar 5 — Multi-MCP Triage Chains $\to$ Live Architectural Drift & 1-Click Remediations**: `POST /api/project/:id/mcp/remediate-finding` (`LOCK_OPEN_FIREWALL_TO_IAP`, `HARDEN_GCS_BUCKET_PAP_AND_UBLA`, `ENABLE_SERVICE_API`).
  - **MCP Hub Button Layout Unclipping & 100% Specific Hover Explainer Coverage**: Fixed `div.inline-flex` and `button > span` rules in `src/index.css` so 2-button split wrappers never collapse text to `0px`, redesigned the 7 GA 591.0.0 Agent Registry probe buttons into a 4-column responsive grid, and added 18 handcrafted `INNOVATION_FEATURE_GUIDE` entries + 6 dynamic `data-mcp-*` context resolvers in `src/components/InnovationHoverExplainer.jsx`.
  - **BigQuery Data Lineage Blast-Radius & Partition Surgeon (`@skill:datalineage-bigquery-asset-impact-analysis`)**: `POST /api/project/:id/bigquery/lineage-impact-analysis` & `/bigquery/partition-cluster-surgeon`.
  - **Privileged Access Manager (PAM) Zero-Standing-Privilege Studio (`@skill:iam-helper-for-privileged-access-management`)**: `GET /api/project/:id/pam/overview` & `POST /api/project/:id/pam/action`.
  - **Google Cloud Workload Manager & SAIF Toxic Combination Studio (`@skill:workload-manager-basics` + `@skill:gcs-security-assessment`)**: `GET /api/project/:id/workload-manager/overview` & `POST /api/project/:id/workload-manager/action`.
  - **GKE ComputeClasses, CapacityQuota CUD Spillover & GPU/TPU Inference Architect (`@skill:gke-compute-classes`)**: `POST /api/project/:id/gke/compute-classes-architect`.
  - **Cross-Studio Navigation Confirmation Guard (`cloudpulse:request-cross-tab-nav`)**: Extended across `BigQueryStudio.jsx`, `SovereignTimeMachineIamStudio.jsx`, `GkeFleetStudio.jsx`, and `VmFleetAndSsh.jsx`.

### L. Wave 24 Flagship Enterprise Cloud Cockpit UX/UI Architecture Upgrade
- **Files**:
  - [`index.html`](../index.html)
  - [`src/index.css`](../src/index.css)
  - [`src/App.jsx`](../src/App.jsx)
  - [`src/components/SortableKpiRow.jsx`](../src/components/SortableKpiRow.jsx)
  - [`src/components/ResourceControlCenter.jsx`](../src/components/ResourceControlCenter.jsx)
  - [`src/components/CommandPaletteModal.jsx`](../src/components/CommandPaletteModal.jsx)
  - [`src/components/InnovationHoverExplainer.jsx`](../src/components/InnovationHoverExplainer.jsx)
- **Capabilities**:
  - **Precision Obsidian & Daylight Design System (`src/index.css`, `index.html`)**: Unified `#090b10` / `#f4f6f9` canvas, `#10141d` elevated cards with top-edge specular light-catch, `7px` low-profile scrollbars, `.cp-kbd` hardware keycaps, `.cp-toast-progress` countdown bars, and `160ms` `.cp-studio-enter` transitions across all 26 studios.
  - **3-Zone Cloud Command Header (`src/App.jsx`)**: Left Rail collapse toggle (`[` shortcut) + clickable Brand identity + Searchable Multi-Project Switcher (inline filter + project numbers), Center Global Omnibox Search & Voice Ops Bar (`⌘K`), and Right Burn-Rate pill (`$/hr`), `Alt+G` Privacy Shield, Cockpit tray, `+ Provision` CTA, Mobile PWA frame simulator, and Theme toggle.
  - **Smart Left Architectural Navigation Rail (`src/App.jsx`)**: Inline `Filter 26 studios...` input (`/` shortcut), Pinned Favorites group (`Star` pin/unpin persisted in `localStorage`), collapsible 5 domain groups, compact `56px` icon-only mode (`[`), and live asset count badges.
  - **Session History Breadcrumb Bar, 5-Slot Mobile Dock + 26-Studio Sheet & 24px IDE Telemetry Footer**: Browser/IDE-style Back/Forward studio session history, 5-slot thumb dock + searchable slide-up 26-studio directory sheet for mobile/PWA, and a fixed `24px` desktop live status bar (`OAuth2 · Project · Clock · Asset Counts · CFE % · Shortcuts`).
  - **Executive Overview & Semantic Hover Explainer (`SortableKpiRow.jsx`, `ResourceControlCenter.jsx`, `InnovationHoverExplainer.jsx`)**: Live Infrastructure Footprint Proportion Strip below KPI cards, 1-click Quick Category Filter Bar + sticky investigation side panel in Resource Control Center, and `2px` semantic safety top-accent bars (`emerald` / `blue` / `amber`) across `614` handcrafted hover explainer entries.
  - **Dark-Mode Contrast Hardening, 10-Persona Board Card/Tab Unclipping & Full-Height MCP Directory (`src/index.css`, `FivePersonaCommandCenter.jsx`, `GoogleCloudRemoteMcpStudio.jsx`)**: Eliminated all dark-mode light-on-light (`bg-white`/`bg-zinc-100`) badge & hover collisions across all 26 studios, excluded multi-row `button.flex-col` switcher cards from `38px` horizontal flattening (`height: auto; min-height: 2.375rem`), redesigned the 10-Persona Role Switcher Cards + 10 Launch Council Sub-Tabs + Specialist Quick-Switcher with Warm-Amber selection (`0` overflowing buttons), and expanded the `"Official Google Cloud Remote MCP Endpoints"` list (`relative flex-1 min-h-[540px]` + `lg:absolute lg:inset-0`) to match 100% of the right JSON-RPC Workbench height with zero blank bottom gap.

### M. 100% Bespoke Confirmation Modal Gatekeeper Coverage, Cross-Studio Navigation Wiring, War-Room Cloud Logging Root-Cause Correlation & Zero-Emoji Typography Polish
- **Files**:
  - [`src/App.jsx`](../src/App.jsx)
  - [`server/index.js`](../server/index.js)
  - [`src/components/Startup10xMentorStudio.jsx`](../src/components/Startup10xMentorStudio.jsx)
  - [`src/components/CloudStorageStudio.jsx`](../src/components/CloudStorageStudio.jsx), [`src/components/BigQueryStudio.jsx`](../src/components/BigQueryStudio.jsx), [`src/components/LogStreamerAndShell.jsx`](../src/components/LogStreamerAndShell.jsx), [`src/components/Wave16EnterpriseMoonshotStudio.jsx`](../src/components/Wave16EnterpriseMoonshotStudio.jsx)
  - 22 Studio JSX components across `src/components/`
- **Capabilities**:
  - **100% Bespoke Plain-English Action Confirmation Modals (`0` Generic Fallbacks across all `410` `axios` Calls)**: Fixed outer path-filter reachability and `PATCH /cloudrun/:region/:serviceName/scale` matching in `classifyDestructiveAxiosConfig`, narrowed read-only exemptions so `/scp/backup-to-gcs`, `UPDATE_SCALING`, and `ASSIGN_RG_IAM_ROLE` trigger detailed modals, and added explicit per-action impact descriptions across IAM Surgeon (11 actions), SRE War-Room (13 actions), PAM (7 actions), Workload Manager (4 actions), Managed Spark, Data Engineering, Frontier Wave 10, Quantum Nexus, SDK 591/592, MCP Remediation, Why GCP Wins, and AWS/Azure Parity (41 actions).
  - **Cross-Studio & Sub-Tab Deep-Link Wiring (`src/App.jsx`, `Startup10xMentorStudio.jsx`, `CloudStorageStudio.jsx`, `BigQueryStudio.jsx`, `LogStreamerAndShell.jsx`, `Wave16EnterpriseMoonshotStudio.jsx`)**: Wired `Startup10xMentorStudio` Quick-Jump cards & `Live Deductions:` pills via `jumpToPillar(modId, explicitScrollId)` with smooth scrolling to `#startup-10x-*-section`, normalized `VM_FLEET_SSH` $\to$ `VM_SSH`, `OBJECT_WORKBENCH` $\to$ `OBJECTS`, `RAM_DLP` $\to$ `DLP_XRAY`, and `TIMETRAVEL_LINEAGE` $\to$ `TIME_MACHINE`, expanded `SUBTAB_DISPLAY_LABELS`, and normalized `CrossTabNavigationGuardModal` event payloads.
  - **SRE War-Room 3-Stream Cloud Logging Root-Cause Classifier (`server/index.js`)**: Replaced noisy `uptime_url · runtime.event` log clustering in `/api/project/:id/wave8/war-room` with 3 parallel `logging.googleapis.com/v2/entries:list` queries (high-severity infrastructure errors, Cloud Audit mutating/denied activity, and workload runtime warnings) plus semantic root-cause classification.
  - **Repository-Wide Zero-Emoji & Technical `<code>` Chip Craftsmanship**: Eliminated remaining Unicode pictographs in favor of `lucide-react` SVG icons and wrapped inline SQL, CLI flags, IAM roles, and file paths in crisp `<code>` chips across 22 studio components.

### N. Google Cloud Local Emulators Studio (`LOCAL_EMULATORS`) — `$0.00/hr` 127.0.0.1 Inner-Loop Twin, Interactive Local REST Workbench & Cloud-to-Local Schema Sync
- **Files**:
  - [`server/emulatorsRoutes.js`](../server/emulatorsRoutes.js) (new ES module exporting `registerCloudEmulatorsRoutes`, registered in [`server/index.js`](../server/index.js))
  - [`src/components/LocalCloudEmulatorsStudio.jsx`](../src/components/LocalCloudEmulatorsStudio.jsx)
  - [`src/App.jsx`](../src/App.jsx), [`src/components/InnovationHoverExplainer.jsx`](../src/components/InnovationHoverExplainer.jsx), [`src/components/InteractiveDocsGuide.jsx`](../src/components/InteractiveDocsGuide.jsx)
- **Capabilities**:
  - **5 Official Local Emulators on `127.0.0.1`**: `PUBSUB` (`:8085`), `FIRESTORE` (`:8086`), `DATASTORE` (`:8081`), `SPANNER` (gRPC `:9010` / REST `:9020`), and `BIGTABLE` (`:8089`), launched as detached process groups via `gcloud beta emulators ...` (`GCLOUD_CLI`) or `docker run --rm --name cloudpulse-emu-<type>` (`DOCKER`), with a 300-line stdout/stderr ring buffer per run, TCP readiness polling, and process-group cleanup on exit. A missing Java 25+ JRE, SDK component, or uncached Docker image returns a structured HTTP `422` with a copyable remediation command instead of a crash.
  - **8 Real Local REST / Process Endpoints (`server/emulatorsRoutes.js`)**: `GET /api/project/:id/emulators/overview` (host `gcloud`/Java/Docker readiness, per-emulator PID/RSS/TCP RTT, live Cloud asset counts, `*_EMULATOR_HOST` export bundle), `POST .../emulators/start`, `POST .../emulators/stop` (`stopAll` or single `emulatorType`), `POST .../emulators/reset-data`, `POST .../emulators/install-component` (strict 5-component allowlist), `GET .../emulators/:emulatorType/logs`, `POST .../emulators/workbench` (Pub/Sub, Datastore, Firestore, Spanner, and universal `PROBE_PORT` actions executed against `127.0.0.1:<port>`), and `POST .../emulators/clone-cloud-schema` (read-only Cloud REST discovery mirrored into the local emulator). `:id` is validated against `/^[a-z0-9][a-z0-9-]{2,62}$/i` and never hardcoded.
  - **4 Sub-Tabs (`LocalCloudEmulatorsStudio.jsx`)**: `FLEET_CONTROL` (Emulator Fleet & Host Readiness), `LIVE_WORKBENCH` (Interactive Local REST Workbench), `CLOUD_SCHEMA_SYNC` (Cloud-to-Local `$0.00` Twin Sync with FinOps burn comparison), and `ENV_AND_LOGS` (`*_EMULATOR_HOST` Exporter for Bash / `.env` / `docker-compose.yml` / Node.js-Python-Go SDK snippets plus live process logs). Warm-Amber sub-tab and emulator-pill selection; `bg-blue-600` reserved for enabled primary CTAs.
  - **12 Bespoke `classifyDestructiveAxiosConfig` Cases (`src/App.jsx`)**: `/emulators/` is handled inside the `POST` branch before any generic fallback. Exempt (`null`): `start`, `clone-cloud-schema`, and non-destructive `workbench` actions (`LIST_TOPICS`, `CREATE_TOPIC`, `PUBLISH_MESSAGE`, `PULL_MESSAGES`, `LIST_ENTITIES`, `PUT_ENTITY`, `LIST_DOCUMENTS`, `UPSERT_DOCUMENT`, `LIST_INSTANCES`, `BOOTSTRAP_INSTANCE_DB`, `EXECUTE_SQL`, `PROBE_PORT`). Bespoke plain-English modals (`location: '127.0.0.1 (Local Host)'`): `stop` (stop-all vs single emulator), `reset-data`, `install-component`, and `workbench` `DELETE_TOPIC` / `DELETE_ENTITY` / `DELETE_DOCUMENT`.
  - **47 Handcrafted Hover Explainers (`InnovationHoverExplainer.jsx`)**: `data-feature-id` entries `LOCAL_EMULATORS`, `EMU_TAB_*`, `EMU_BTN_*`, `EMU_PILL_*`, `EMU_LOGPILL_*`, and `EMU_FMT_*`, covering 100% of studio buttons, plus label-based matchers and an emulator branch in the semantic fallback.
  - **Navigation Wiring (`src/App.jsx`)**: `LOCAL_EMULATORS` registered in the Left Architectural Navigation Rail (`Command & Global`, `Boxes` icon), the Overview 5-Domain Hub, `STUDIO_DISPLAY_NAMES`, `SUBTAB_DISPLAY_LABELS`, `VALID_TOP_LEVEL_TABS`, aliases (`EMULATORS`, `CLOUD_EMULATORS`, `LOCAL_CLOUD_EMULATORS`), and the `cloudpulse:open-local-emulators` deep-link event; documented as Section 53 in `InteractiveDocsGuide.jsx`.

### O. Cloud Flight-Deck Nexus Studio (`CLOUD_NEXUS`) — Terraform Drift & Vertex AI Arena (Blast-Radius and Flight Recorder moved in Wave 27, see P)
- **Files**:
  - [`server/cloudNexusRoutes.js`](../server/cloudNexusRoutes.js) (ES module mounted in [`server/index.js`](../server/index.js))
  - [`src/components/CloudFlightDeckNexusStudio.jsx`](../src/components/CloudFlightDeckNexusStudio.jsx)
  - [`src/App.jsx`](../src/App.jsx), [`src/components/InnovationHoverExplainer.jsx`](../src/components/InnovationHoverExplainer.jsx), [`src/components/InteractiveDocsGuide.jsx`](../src/components/InteractiveDocsGuide.jsx)
- **Capabilities**:
  - **Pillars / Sub-Tabs (standalone studio now has 2: `TERRAFORM_DRIFT`, `VERTEX_ARENA`; `BLAST_RADIUS` and `FLIGHT_RECORDER` are embedded panels, see P)**: `TERRAFORM_DRIFT` (live inventory scan, named snapshots, snapshot diff, HCL copy / bundle download), `BLAST_RADIUS` (live topology graph, node impact selection, real TCP reachability probe, Network Intelligence Connectivity Tests), `VERTEX_ARENA` (Vertex AI model arena, red-team probe, evaluation history), and `FLIGHT_RECORDER` (merged audit / error / deploy timeline with window scrub, HTTP resilience burst probe, Cloud Run canary shift). Warm-Amber sub-tab selection; `bg-blue-600` reserved for enabled primary CTAs.
  - **8 Endpoints**: `GET /api/project/:id/nexus/terraform-scan`, `POST .../nexus/terraform-snapshot` (`SAVE_SNAPSHOT` / `DIFF_SNAPSHOTS` / `DELETE_SNAPSHOT`), `GET .../nexus/blast-radius`, `POST .../nexus/packet-probe` (`LIVE_REACHABILITY_PROBE` / `CREATE_CONNECTIVITY_TEST` / `DELETE_CONNECTIVITY_TEST`), `GET .../nexus/vertex-overview`, `POST .../nexus/vertex-benchmark` (`RUN_ARENA` / `RUN_REDTEAM_PROBE` / `CLEAR_EVAL_HISTORY`), `GET .../nexus/flight-recorder?windowMinutes=60`, and `POST .../nexus/canary-rehearsal` (`HTTP_RESILIENCE_PROBE` only; live canary traffic shifting is owned by Cloud Run Fleet, reached via a 1-click deep-link). `:id` is dynamically discovered, never hardcoded.
  - **4 Bespoke `classifyDestructiveAxiosConfig` Modals (`src/App.jsx`; now 3 after Wave 27 Phase A)**: `/nexus/` is handled inside the `POST` branch before any generic fallback. Bespoke: `terraform-snapshot` + `DELETE_SNAPSHOT`, `packet-probe` + `CREATE_CONNECTIVITY_TEST` / `DELETE_CONNECTIVITY_TEST`, `vertex-benchmark` + `CLEAR_EVAL_HISTORY`, and (the `SHIFT_CANARY_TRAFFIC` modal was removed in Wave 27 Phase A; the Cloud Run Fleet gatekeeper owns it). Exempt (`null`): `SAVE_SNAPSHOT`, `DIFF_SNAPSHOTS`, `LIVE_REACHABILITY_PROBE`, `RUN_ARENA`, `RUN_REDTEAM_PROBE`, `HTTP_RESILIENCE_PROBE`, and any other non-listed `/nexus/` action.
  - **23 Handcrafted Hover Explainers (`InnovationHoverExplainer.jsx`)**: `CLOUD_NEXUS`, 4 `NEXUS_TAB_*`, and `NEXUS_BTN_*` entries (`NEXUS_BTN_SHIFT_CANARY` replaced by deep-link `NEXUS_BTN_OPEN_CLOUD_RUN_CANARY` in Wave 27 Phase A), plus a header matcher and a Flight-Deck branch in the semantic fallback.
  - **Navigation Wiring (`src/App.jsx`)**: `CLOUD_NEXUS` registered in the Left Architectural Navigation Rail (`Command & Global`, `Compass` icon, `2-IN-1` badge, label `Terraform & Vertex Eval`), the Overview Hub, `STUDIO_DISPLAY_NAMES`, `SUBTAB_DISPLAY_LABELS`, `VALID_TOP_LEVEL_TABS`, aliases (`NEXUS`, `FLIGHT_DECK`, `CLOUD_FLIGHT_DECK`), and the `cloudpulse:open-cloud-nexus` deep-link event; documented as Section 54 in `InteractiveDocsGuide.jsx`.

### P. Wave 26/27 — Ops Frontier Pillars, Consolidated Into Canonical Studios (Zero-Duplicate)
- **Status**: Wave 26 shipped a standalone `CLOUD_OPS_FRONTIER` studio (commit `df0834c`). Wave 27 Phase A removed duplicate SA-key deletion and Cloud Run canary traffic shifting (checkpoint `54e279c`); Phase B retired the standalone sidebar item and embedded each pillar in the studio that owns that domain.
- **Files**:
  - [`server/wave26FrontierRoutes.js`](../server/wave26FrontierRoutes.js) (`/api/project/:id/frontier/*`), [`server/cloudNexusRoutes.js`](../server/cloudNexusRoutes.js)
  - [`src/components/OpsFrontierPanels.jsx`](../src/components/OpsFrontierPanels.jsx) (named exports `QuotaRadarPanel`, `WifKeylessPanel`, `DnsTlsPanel`, `PubSubTimeMachinePanel`; no standalone studio), [`src/components/CloudFlightDeckNexusStudio.jsx`](../src/components/CloudFlightDeckNexusStudio.jsx) (standalone Terraform + Vertex only; exports `BlastRadiusPanel`, `FlightRecorderPanel`)
  - [`src/App.jsx`](../src/App.jsx), [`src/components/InnovationHoverExplainer.jsx`](../src/components/InnovationHoverExplainer.jsx), [`src/components/InteractiveDocsGuide.jsx`](../src/components/InteractiveDocsGuide.jsx)
- **Canonical homes**:
  - `SRE_WAR_ROOM`: sub-tabs `GPU_QUOTA_RADAR` (Compute/GPU quota radar, Monitoring alert) and `CAUSAL_FLIGHT_RECORDER` (audit/error/deploy timeline, HTTP resilience probe).
  - `SOVEREIGN_STUDIO`: sub-tab `WIF_KEYLESS` (Workload Identity Pools, OIDC YAML) with a deep-link to the existing SA key vault (`IAM_SURGEON_SA_VAULT`).
  - `VPC_NETWORKS`: Network Intelligence section (`BLAST_RADIUS`, `CLOUD_DNS_TLS`), driven by `initialSubTab` / `subTabNonce` props.
  - `FUNCTIONS_STUDIO`: sub-tab `PUBSUB_TIMEMACHINE` (DLQ peek, snapshots, seek).
  - `CLOUD_NEXUS`: `TERRAFORM_DRIFT` and `VERTEX_ARENA` only.
- **Removed duplicates**: `DELETE_SA_KEY` (IAM Studio owns SA keys) and `SHIFT_CANARY_TRAFFIC` (Cloud Run Fleet owns traffic splits); the UI shows deep-link buttons `W26_BTN_OPEN_SA_VAULT` and `NEXUS_BTN_OPEN_CLOUD_RUN_CANARY` instead.
- **Gatekeeper (`classifyDestructiveAxiosConfig`)**: the `/frontier/` and `/nexus/` URLs are unchanged, so the bespoke modals follow the panels. Frontier: `quota-alert`, `CREATE_WIF_POOL`, `SEEK_SNAPSHOT`, `DELETE_SNAPSHOT`; exempt: `dns-probe`, `PUBLISH_EVENT`, `PULL_PEEK`, `CREATE_SNAPSHOT`. Nexus: snapshot delete, connectivity test create/delete, eval history clear.
- **Legacy aliases (`resolveNavigationTargetMeta` in `src/App.jsx`)**: `OPS_FRONTIER` / `CLOUD_OPS_FRONTIER` / `QUOTA_RADAR` redirect to `SRE_WAR_ROOM` `GPU_QUOTA_RADAR`; `WIF_STUDIO` / `WIF_KEYLESS` to `SOVEREIGN_STUDIO` `WIF_KEYLESS`; `PUBSUB_TIMEMACHINE` to `FUNCTIONS_STUDIO`; `BLAST_RADIUS` / `CLOUD_DNS_TLS` to `VPC_NETWORKS`; `FLIGHT_RECORDER` to `SRE_WAR_ROOM`; and `CLOUD_NEXUS` with those sub-tab ids is redirected the same way.
- **Hover explainers**: all `W26_BTN_*` and `NEXUS_BTN_*` ids are kept (minus the two removed buttons); new tab ids `SOVEREIGN_TAB_WIF_KEYLESS`, `SRE_PILLAR_GPU_QUOTA_RADAR`, `SRE_PILLAR_CAUSAL_FLIGHT_RECORDER`, `FUNCTIONS_TAB_PUBSUB_TIMEMACHINE`, `VPC_NETINTEL_TAB_BLAST_RADIUS`, `VPC_NETINTEL_TAB_CLOUD_DNS_TLS`. Documented as Section 55 in `InteractiveDocsGuide.jsx`.

### Q. AlloyDB Mastery, Express (PG 18), Sovereign Cloud CMEK/DORA & Live `psql` / Omni Docker Studio (`ALLOYDB_STUDIO`)
- **Files**:
  - [`src/components/AlloyDbMasteryStudio.jsx`](../src/components/AlloyDbMasteryStudio.jsx)
  - [`server/index.js`](../server/index.js#L11083-L12420)
  - [`src/App.jsx`](../src/App.jsx), [`src/components/CloudSqlAndAlloyDbStudio.jsx`](../src/components/CloudSqlAndAlloyDbStudio.jsx), [`src/components/OltpDatabaseContinuityBar.jsx`](../src/components/OltpDatabaseContinuityBar.jsx), [`src/components/AwsAzureEnvySuiteStudio.jsx`](../src/components/AwsAzureEnvySuiteStudio.jsx), [`src/components/SovereignTimeMachineIamStudio.jsx`](../src/components/SovereignTimeMachineIamStudio.jsx), [`src/components/CommandPaletteModal.jsx`](../src/components/CommandPaletteModal.jsx)
- **Capabilities**:
  - **6 Interactive Pillars Covering 10 AlloyDB Differentiation Scenarios**: `EXPRESS_QUICKSTART` (Live PG 18 Express provisioner, 1-click in-place Enterprise upgrade, full cluster lifecycle toolbar: `+ 2-Node Read Pool`, `Scale vCPU`, `Enable 10X Flags`, `Snapshot Backup`, `+ Zero-Password IAM User`, Hackathon-to-Production starter kits), `ZERO_LOCKIN_PGLOGICAL` (inbound `pglogical`, 100% PG compatibility, AlloyDB Omni Docker, stock PG DR exit + deterministic DDL & `pglogical` Compatibility X-Ray Auditor), `SCANN_VECTOR_RAG` (SCaNN vs `pgvector` HNSW ECharts RAM scaling curve + inline Vertex AI `embedding()` SQL), `BEYOND_AURORA_AGENTS` (Autonomous PostgreSQL AI Agents, 36-Month C-Suite TCO Consolidation ECharts + **1-Click Executive Migration Dossier `.md` Exporter**, **Sovereign Cloud, CMEK/EKM & DORA/GDPR Shield**, and **Live Terraform HCL `.tf` Compiler**), `LIVE_SQL_AND_OMNI` (real `/usr/bin/psql` wire-protocol SQL & `EXPLAIN (ANALYZE, BUFFERS)` runner + 1-click Live SCaNN PoV Benchmark + **Dual-Engine Gemini 4 NL2SQL Copilot** + real `/usr/bin/docker` `google/alloydbomni:latest` live 4-step streaming pull/`pg_isready` console & local image cache detector), and `PLAYBOOK_MATRIX` (all 10 scenarios with 1-click `Launch Live Lab →`).
  - **8 Live Backend Endpoints (`server/index.js`)**: `GET /api/project/:id/alloydb/overview`, `POST /api/project/:id/alloydb/action` (13 live actions), `POST /api/project/:id/alloydb/readiness-xray`, `POST /api/project/:id/alloydb/sovereign-audit`, `POST /api/project/:id/alloydb/execute-sql`, `POST /api/project/:id/alloydb/omni-local`, `POST /api/project/:id/alloydb/compat-audit`, `POST /api/project/:id/alloydb/export-terraform`, and `POST /api/project/:id/alloydb/nl2sql`.
  - **Platform-Wide Gemini 4 Periodic Table Rollout (`server/cloudNexusRoutes.js`, `server/index.js`, `ZeroSniffingWebCryptoEnclaveBar.jsx`, `BigQueryStudio.jsx`, `AlloyDbMasteryStudio.jsx`)**: Upgraded all Gemini catalogs & routers to lead with **`gemini-4-carbon`**, **`gemini-4-neon`**, **`gemini-4-neon`**, **`gemini-4-hydrogen`**, and **`gemini-3.8-flash-cyber`** (Fairwind cybersecurity GA); scoped `Anti-Sniffing Wire Protection` strictly to `AI_STUDIO_KEY` mode across all 3 occurrences, and scoped `Switch to <project>` error banner CTA strictly to GCP project-scoped errors.
  - **100% Gatekeeper, Docs & Bi-Directional Cross-Studio Wiring**: Every mutating AlloyDB, Omni Docker, and `psql` DDL/DML call is gated in `classifyDestructiveAxiosConfig` (`src/App.jsx`) while read-only `/alloydb/*` POST endpoints are explicitly exempt; bi-directionally wired with `OltpDatabaseContinuityBar`, `CloudSqlAndAlloyDbStudio`, `SovereignTimeMachineIamStudio`, `AwsAzureEnvySuiteStudio`, `LocalCloudEmulatorsStudio`, `CloudRunFleetManager`, `CommandPaletteModal`, `PersonaContextualHelper`, `README.md`, and Section 56 of `InteractiveDocsGuide.jsx`.

### R. Clean RESTful SPA Router, 10X Local Cloud Emulators Dual-Runtime Suite (Docker + Native PG 18) & 100% Hover-ID Parity Guardrail (`aa040fe` → `5d5c1d9`)
- **Files**:
  - [`src/utils/urlRouter.js`](../src/utils/urlRouter.js), [`src/App.jsx`](../src/App.jsx)
  - [`server/emulatorsRoutes.js`](../server/emulatorsRoutes.js), [`server/index.js`](../server/index.js)
  - [`src/components/LocalCloudEmulatorsStudio.jsx`](../src/components/LocalCloudEmulatorsStudio.jsx)
  - [`src/components/InnovationHoverExplainer.jsx`](../src/components/InnovationHoverExplainer.jsx), [`src/utils/destructiveGatekeeper.js`](../src/utils/destructiveGatekeeper.js), [`src/components/InteractiveDocsGuide.jsx`](../src/components/InteractiveDocsGuide.jsx)
  - [`scripts/static-check.mjs`](../scripts/static-check.mjs)
- **Capabilities**:
  - **Clean RESTful SPA Path Router (`f1e8323`, `5d5c1d9`)**: Replaced query-param navigation with clean lowercase paths (`/`, `/bigquery/lineage`, `/storage`, `/emulators/workbench`, `/emulators/pipeline`, `/emulators/schema-sync`, `/emulators/logs` plus friendly aliases `/emulators/sync`, `/emulators/env`, `/emulators/fleet`) with automatic legacy `?studio=...` rewrite.
  - **6th Local Engine — Dual-Runtime AlloyDB Omni (`DOCKER`) + Zero-Daemon Native PostgreSQL 18 (`NATIVE_PG18`) (`a8a4693`, `6182bdc`, `d6ae771`, `f6dc5a0`)**: Added `ALLOYDB_OMNI` (`:5433`, `ALLOYDB_OMNI_DATABASE_URL`) supporting both official `google/alloydbomni` Docker containers (with real `alloydb_scann`, `vector`, `google_columnar_engine`, `google_ml_integration`, multi-statement `psql -X -q --csv`, and tag-isolated named Docker volumes `cloudpulse-omni-<project>-<tag>`) and unprivileged Zero-Daemon Host PostgreSQL 18 (`initdb`/`postgres` in isolated `pgdata-native18` with `pg_stat_statements`, `pgbench`, and `pg_dump`), plus cross-studio `/emulators` ↔ `/alloydb` container & native PG detection.
  - **3-Track Native vs Official Docker Container Architecture & Universal Cache/Pull (`1bb24b8`, `032a60f`)**: Added an interactive 3-Track Runtime Architecture Matrix explaining (1) Native Host Processes (`<1s`), (2) Standalone Google DB Containers (`gcr.io/cloud-spanner-emulator/emulator:latest` with `-enable_fault_injection` & `google/alloydbomni`), and (3) Google’s Shared 4-in-1 Cloud SDK Container (`gcr.io/google.com/cloudsdktool/google-cloud-cli:emulators` powering Pub/Sub, Firestore, Datastore & Bigtable with `/emulator-data` and `firestore.rules` mounts, graceful `docker stop`, live local image cache pills, uncached-image startup guards, and 1-click `POST /api/project/:id/emulators/pull-image`).
  - **10X Workbench, 6-Engine Pipeline, Inline Controls & CI Harnesses (`bd458fa`, `6182bdc`, `14ece0f`, `5d5c1d9`)**: Added Bigtable `cbt` CRUD, Firestore 4-Actor Zero-Trust JWT Rules Matrix (`VERIFY_FIRESTORE_RULES`), 6-Engine Cross-Emulator Transaction Pipeline (`POST /emulators/architecture-pipeline`), universal PG 16/18 `node --test` / `pytest` / GitHub Actions CI Harness generator (`GET /emulators/test-harness`), and inline Start/Stop/Reset controls directly inside Workbench, Cloud Schema Sync, and Live Process Logs (with `resetEpoch` stale-UI clearing and zero `HTTP 422` races).
  - **100% Static Hover-ID Parity Guardrail (`bfba59f`, `0081878`)**: Replaced generic emulator/rail hover cards with engine- & mode-specific DOM context resolvers (`data-emulator-type`/`port`/`mode`) and added Guardrail #4 in `scripts/static-check.mjs` enforcing 100% `data-feature-id` / `featureId` coverage (`534 / 534` verified).

### S. Google Cloud SDK `596.0.1` (Wave 8), Architecture Hardening, GCE OSV.dev `dpkg` Fix & 5-Pillar 2027 Horizon Studio (`c3495f6` → `7b1ee24`)
- **Files**:
  - [`server/gcloudSdk596Routes.js`](../server/gcloudSdk596Routes.js), [`server/gcloudCliLabRoutes.js`](../server/gcloudCliLabRoutes.js), [`server/horizon2027Routes.js`](../server/horizon2027Routes.js), [`server/index.js`](../server/index.js), [`server/cloudNexusRoutes.js`](../server/cloudNexusRoutes.js)
  - [`src/components/Horizon2027Studio.jsx`](../src/components/Horizon2027Studio.jsx), [`src/components/Sdk596FrontierPanels.jsx`](../src/components/Sdk596FrontierPanels.jsx), [`src/components/GcloudAlphaBetaStudio.jsx`](../src/components/GcloudAlphaBetaStudio.jsx), [`src/components/CloudFlightDeckNexusStudio.jsx`](../src/components/CloudFlightDeckNexusStudio.jsx), [`src/components/VmFleetAndSsh.jsx`](../src/components/VmFleetAndSsh.jsx)
  - [`src/data/hoverExplainers/`](../src/data/hoverExplainers/index.js), [`vite.config.js`](../vite.config.js), [`scripts/static-check.mjs`](../scripts/static-check.mjs), [`tests/smoke.spec.js`](../tests/smoke.spec.js)
- **Capabilities**:
  - **SDK `596.0.1` Wave 8 CLI Lab & Migration Doctor (`c3495f6` → `e6a0260`)**: Added `SCAN_WAVE8_GCLOUD_596_UPGRADES` (8 live probes with `OK`/`EMPTY_OK`/`API_DISABLED`/`IAM_DENIED` diagnostics), `POST /sdk596/migration-doctor` (pasted script auto-rewriter + `WORKSPACE_SCAN`), `POST /sdk596/dataplex-search` (embedded in Data Engineering), `POST /sdk596/governance-audit` (embedded in Sovereign IAM), `POST /sdk596/live-probe` (6-domain live explorer), `GET /api/sdk/version-matrix` & `/components-status`, and Cloud Run Worker Pool Revision Connectivity Tests (`--destination-cloud-run-revision`) in `BlastRadiusPanel`.
  - **Architecture, Resilience & Dev DX (`eb10777` → `56fd1c1`)**: Sharded `InnovationHoverExplainer.jsx` (`680 KB` → `145 KB` + 3 sub-200 KB modules, eliminating Babel >500KB warnings), split Vite's `studio-persona-frontier` chunk (`1,051 kB` → `237 kB`, `-77%`), extracted `server/gcloudCliLabRoutes.js` (`-4,291` LOC from `server/index.js`), added universal Express 4 async-safe route wrapper + `/api/health` + JSON 404/error middleware, fixed 21 broken studio deep-link targets + added Guardrail #5 (`203` targets verified), and upgraded `vite.config.js` to watch all `server/*.js` files for automatic Express hot-restart + browser reload.
  - **GCE OSV.dev `dpkg` Version Comparator Fix (`d33df2f`, `2d5fba0`)**: Scoped OSV.dev advisory matching strictly to `(osvEcosystemUsed, packageName)` and implemented exact Debian/Ubuntu `dpkg` version comparison (`epoch:upstream-rev` + `~` tilde semantics) to eliminate cross-release (`python3.12`, `~22.04.1`) false positives.
  - **2027 Horizon Studio (`HORIZON_2027` → `/horizon-2027`, `aa39e6a` → `7b1ee24`)**: Shipped 5 live zero-mock 2027 control planes — Autonomous Intent Autopilot (Gemini 4 + live SDK 596 step verifier + `.sh` runbook), 8-Point 2027 Cutoff Radar (`T-Xd` countdowns + `.md` dossier), Carbon-Zero & Sovereign FinOps Arbiter (`kg CO₂/yr` + sovereignty filters + `.sh` migration plan), Agentic Identity Zero-Trust Mesh (Interactive Semantic Governance Policy Builder + over-privileged SA audit), and Cloud Scientific Hypothesis & Live A/B Telemetry Lab (Welch's t-test, Cohen's `d`, 95% CI, Cold-Start vs Warm ECharts, persistent experiment ledger & `.md` Lab Notebook; Section 64 of `InteractiveDocsGuide.jsx`).

---

## 4. Next Steps When Resuming in a Fresh Session
1. Run `npm run dev` (starts Vite on `:5173`, auto-heals Express on `:4000`, and watches all `server/*.js` files for automatic backend hot-restart + browser reload), and optionally `node scripts/task-log.mjs tail 20` / `tail-actions 20` for recent git and API context.
2. Current git `HEAD` is clean on `main` (note: untracked local `.mcp.json` and `.mcp.json.bak-*` are intentionally git-untracked and must never be committed).
3. All 6 local emulators are verified in both `GCLOUD_CLI`/`NATIVE_PG18` and `DOCKER` modes (`google/alloydbomni:latest` 3.03 GB and `gcr.io/cloud-spanner-emulator/emulator:latest` 175 MB are cached on disk; `gcr.io/google.com/cloudsdktool/google-cloud-cli:emulators` is 1-click pullable from any of Pub/Sub, Firestore, Datastore, or Bigtable cards).
4. Run `npm run check && npm run test:smoke && npm run build` after any future changes to enforce all 5 static guardrails (`549+` hover IDs, `203+` studio deep-link targets, `69+` Gatekeeper routes, zero hardcoded usernames, zero astral emojis, Mermaid syntax/collapsed rules) and all 5 Playwright E2E tests.
