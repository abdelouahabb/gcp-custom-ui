// Auto-sharded hover explainer catalog (part1Core)
export const part1Core = {
  // ============================================================================
  // 1. PRIMARY 20 STUDIO NAVIGATION TABS (App.jsx)
  // ============================================================================
  OVERVIEW: {
    badge: 'EXECUTIVE CONTROL PLANE',
    title: 'Project Overview, Footprint Proportion Strip & Live Resource Control Center',
    whatItDoes:
      'Displays real-time inventory, hourly/monthly burn rate, draggable executive KPI cards, live infrastructure proportion bar, and the Resource Control Center for your selected GCP project.',
    enterpriseValue:
      'Gives Cloud Architects and SREs a single-pane-of-glass summary of every active VM, Cloud Run service, bucket, dataset, and VPC without clicking through dozens of console pages.',
    gcpApis: 'cloudresourcemanager.googleapis.com · compute · run · storage · bigquery',
    safetyMode: 'READ_ONLY',
  },
  RAIL_TOGGLE: {
    badge: 'ARCHITECTURAL RAIL · [',
    title: 'Collapse or Expand Left Architectural Studio Rail (Shortcut: [)',
    whatItDoes:
      'Toggles the left studio navigation rail between full 240px mode (with inline studio search, pinned favorites, domain groups, and live asset counts) and compact 56px icon-only cockpit mode.',
    enterpriseValue:
      'Frees up 184px of horizontal workspace width when inspecting wide BigQuery result tables, Xterm.js SSH terminals, or Mermaid architecture diagrams.',
    gcpApis: 'Client Workspace Layout · Persisted in localStorage',
    safetyMode: 'READ_ONLY',
  },
  RAIL_PIN_STUDIO: {
    badge: 'PIN FAVORITE STUDIO',
    title: 'Pin or Unpin Engineering Studio to Top of Left Navigation Rail',
    whatItDoes:
      'Adds or removes this studio from your personalized Pinned Studios group at the very top of the left navigation rail.',
    enterpriseValue:
      'Keeps your daily driver studios (such as VMs & Web-SSH, Cloud Run, Cloud Storage, or MCP Hub) 1 click away without scrolling through all 5 domain groups.',
    gcpApis: 'Workspace Favorites · Persisted in localStorage',
    safetyMode: 'READ_ONLY',
  },
  STUDIO_HISTORY_BACK: {
    badge: 'SESSION HISTORY · BACK',
    title: 'Navigate Back to Previous Studio in Session History',
    whatItDoes:
      'Returns immediately to the previous engineering studio you visited during this session—just like IDE editor tab history.',
    enterpriseValue:
      'Lets you jump from a deep-linked investigation (e.g., VPC Firewall or Chrono-Logs) straight back to the studio you were working in.',
    gcpApis: 'In-Memory Studio Navigation History Stack',
    safetyMode: 'READ_ONLY',
  },
  STUDIO_HISTORY_FORWARD: {
    badge: 'SESSION HISTORY · FORWARD',
    title: 'Navigate Forward in Studio Session History',
    whatItDoes:
      'Moves forward in your studio navigation history stack after stepping back.',
    enterpriseValue:
      'Preserves bi-directional cross-studio investigation context across all 26 Google Cloud studios.',
    gcpApis: 'In-Memory Studio Navigation History Stack',
    safetyMode: 'READ_ONLY',
  },
  PROJECT_SWITCHER_TRIGGER: {
    badge: 'MULTI-PROJECT CONTEXT',
    title: 'Search & Switch Active Google Cloud Project Context',
    whatItDoes:
      'Opens a searchable multi-project selector showing every live Google Cloud project accessible to your OAuth2 / ADC identity, with project IDs, project numbers, and 1-click re-discovery.',
    enterpriseValue:
      'Switches every studio, terminal, FinOps ticker, and REST API target across dev, staging, and production projects in <16ms via SWR cache.',
    gcpApis: 'cloudresourcemanager.googleapis.com/v1/projects',
    safetyMode: 'READ_ONLY',
  },
  BURN_RATE_TICKER: {
    badge: 'REAL-TIME SPEND SHORTCUT',
    title: 'Live Spending Radar — Instant Consumption Popover',
    whatItDoes:
      'Queries Cloud Billing Insights & Budgets in real time right inside a compact header popover — showing gross consumed, credits applied, net spend, per-service breakdown, and active hourly run-rate without leaving your current screen.',
    enterpriseValue:
      'Gives you an instant, zero-navigation spending check across your active project or full billing account from any studio.',
    gcpApis: 'cloudbilling.googleapis.com/v1beta:generateInsights · billingbudgets.googleapis.com/v1',
    safetyMode: 'READ_ONLY',
  },
  MOBILE_PREVIEW_TOGGLE: {
    badge: 'MOBILE / PWA SIMULATOR',
    title: 'Toggle 430px Mobile PWA On-Call Cockpit Frame',
    whatItDoes:
      'Switches the workspace between full desktop multi-pane layout and a 430px iPhone/Android PWA frame with the 5-slot thumb dock and slide-up 26-studio directory.',
    enterpriseValue:
      'Lets SREs test mobile incident-response ergonomics (stopping runaway VMs, checking Cloud Run 5xx logs, or rotating secrets on-call) right from desktop.',
    gcpApis: 'Responsive PWA Viewport Simulator',
    safetyMode: 'READ_ONLY',
  },
  MOBILE_STUDIO_DRAWER: {
    badge: '26-STUDIO DIRECTORY',
    title: 'Open Searchable 26-Studio Mobile & PWA Directory Sheet',
    whatItDoes:
      'Slides up a searchable directory of all 26 CloudPulse engineering studios grouped by domain, complete with live resource counts.',
    enterpriseValue:
      'Gives mobile and PWA operators clean, thumb-friendly access to every specialized Google Cloud studio without crowding the 5-slot bottom dock.',
    gcpApis: 'Client Navigation Sheet',
    safetyMode: 'READ_ONLY',
  },
  INNOVATION_LAB: {
    badge: '22 BEYOND-CONSOLE STUDIOS',
    title: '2026 Innovation Lab — Predictive FinOps, Resilience & Autonomous SRE Suite',
    whatItDoes:
      'Opens 22 specialized engineering tools organized across 6 domains: 10-Persona Architecture Council, Waves 11–15 Moonshots, 2026 Quantum Nexus, Pre-Crime Billing Forecaster, Dream Stack Compiler, Reverse-Terraform, and Storage RAM DLP.',
    enterpriseValue:
      'Automates complex day-2 cloud operations—such as 30-day billing anomaly forecasting, point-in-time state rollback, SLSA provenance verification, and ClickOps-to-Terraform export.',
    gcpApis: 'billingbudgets · bigquery · storage · secretmanager · cloudbuild · modelarmor',
    safetyMode: 'READ_ONLY',
  },
  ALIBABA_HUAWEI_PARITY: {
    badge: 'HYPERSCALE PARITY BRIDGE',
    title: '8-in-1 Alibaba Cloud (Aliyun) & Huawei Cloud Hyperscale Parity Suite',
    whatItDoes:
      'Maps 8 hyperscale cloud patterns (11.11 Singles-Day PTS + MSE Sentinel Surge, CEN + GA QoS Slicer, PolarDB/GaussDB HTAP & 1.6s Clone, Volcano/PAI Fractional vGPU, RocketMQ 5.0 2PC, Nacos/Higress Config Mesh, Hologres/MaxCompute OLAP, and DataV/Astro NOC Wall) onto native Google Cloud services.',
    enterpriseValue:
      'Accelerates architecture translation and migration for engineering teams operating across Asia-Pacific, MENA, and Europe.',
    gcpApis: 'run · spanner · alloydb · pubsub · bigquery · container · compute',
    safetyMode: 'READ_ONLY',
  },
  MCP_HUB: {
    badge: '48 OFFICIAL GCP MCP SERVERS',
    title: 'Google-Managed Remote Model Context Protocol (MCP) Hub',
    whatItDoes:
      'Connects directly to Google Cloud’s 48 official https://*.googleapis.com/mcp endpoints over JSON-RPC 2.0 to inspect live tools/list schemas, invoke tools/call with safety gates, run 4-server triage chains, and export IDE configs.',
    enterpriseValue:
      'Lets AI/MLOps engineers and platform teams test, govern, and export official Google Cloud MCP tool configurations for Gemini CLI, Claude Code, and Cursor with zero local proxy setup.',
    gcpApis: 'https://*.googleapis.com/mcp (JSON-RPC 2.0) · Vertex AI Gemini 4 Neon',
    safetyMode: 'READ_ONLY',
  },
  LOCAL_EMULATORS: {
    badge: '6 LOCAL 127.0.0.1 ENGINES · $0.00/HR',
    title: 'Google Cloud Local Emulators Studio — 6-Engine 127.0.0.1 Fleet, PG 18 Twin & Pipeline Lab',
    whatItDoes:
      'Manages 6 local Google Cloud engines on 127.0.0.1 (Pub/Sub, Firestore Enterprise, Datastore, Spanner, Bigtable, and Zero-Daemon PostgreSQL 18 / AlloyDB Omni), drives them via an interactive REST/cbt/psql/pgbench workbench, runs 6-engine event pipelines, mirrors Cloud schemas, and exports CI harnesses.',
    enterpriseValue:
      'Eliminates hourly cloud dev/staging database burn ($0.00/hr local execution) and proves Zero-Trust Firestore rules and multi-engine transactions before deploying to production.',
    gcpApis: 'gcloud beta emulators · Native PostgreSQL 18 / google/alloydbomni:18.4.0 · 127.0.0.1 REST/psql',
    safetyMode: 'READ_ONLY',
  },
  ALLOYDB_STUDIO: {
    badge: 'ALLOYDB EXPRESS PG 18 & SCANN',
    title: 'AlloyDB Mastery & Express Studio — PG 18, Zero-Lock-In pglogical, SCaNN RAG & Live psql',
    whatItDoes:
      'Unifies 6 live AlloyDB pillars: PG 18 Express ($0.38/hr) + in-place Enterprise upgrade, pglogical zero-lock-in DDL X-Ray, SCaNN vs pgvector benchmarks, 36-month TCO dossier, CMEK/DORA Terraform compiler, and a live /usr/bin/psql + Local Omni runner.',
    enterpriseValue:
      'Consolidates OLTP, pgvector/SCaNN semantic search, and Google Columnar Engine HTAP into a single PostgreSQL 18 wire-compatible cluster.',
    gcpApis: 'alloydb.googleapis.com/v1beta · /usr/bin/psql · Vertex AI text-embedding-005 & Gemini 4',
    safetyMode: 'READ_ONLY',
  },
  LOCAL_EMULATORS_TAB_FLEET_CONTROL: {
    badge: 'PILLAR 1 · 6-ENGINE EMULATOR FLEET & HOST READINESS',
    title: '6-Engine Local Fleet Control, Zero-Daemon Native PG 18 & Host Readiness Cockpit',
    whatItDoes:
      'Displays live process PIDs, RSS memory usage, TCP socket RTT, Google Cloud SDK 595.0.0 components, Java 25+ JRE, Docker/Podman, and Zero-Daemon Native PostgreSQL 18 readiness across Pub/Sub, Firestore, Datastore, Spanner, Bigtable, and AlloyDB Omni / PG 18.',
    enterpriseValue:
      'Verifies workstation prerequisites in milliseconds and starts or benchmarks all 6 isolated 127.0.0.1 engines without touching live cloud resources.',
    gcpApis: 'GET /api/project/{project}/emulators/overview · POST .../smoke-test · TCP & psql Probes',
    safetyMode: 'READ_ONLY',
  },
  LOCAL_EMULATORS_TAB_LIVE_WORKBENCH: {
    badge: 'PILLAR 2 · INTERACTIVE REST, CBT, PSQL & RULES WORKBENCH',
    title: 'Interactive Local REST, cbt, psql, pgbench & Zero-Trust Rules Workbench',
    whatItDoes:
      'Executes real operations directly against your 127.0.0.1 engines—Pub/Sub publish/pull, Datastore commits, Firestore 4-Actor Zero-Trust JWT rules simulation, Spanner Graph/PG DDL, Bigtable cbt CRUD, and PG 18 uuidv7() / pgbench TPS stress tests.',
    enterpriseValue:
      'Lets engineers prototype schemas, prove security rules block cross-tenant attackers, and benchmark local PG 18 throughput at $0.00 API cost.',
    gcpApis: 'POST /api/project/{project}/emulators/workbench -> 127.0.0.1 REST · cbt · psql · pgbench',
    safetyMode: 'READ_ONLY',
  },
  LOCAL_EMULATORS_TAB_PIPELINE_AND_CHAOS: {
    badge: 'PILLAR 3 · 6-ENGINE PIPELINE & CI HARNESS LAB',
    title: '6-Engine Cross-Emulator GCP Transaction Pipeline & CI/CD Test Harness Generator',
    whatItDoes:
      'Executes a correlated end-to-end transaction across Pub/Sub -> AlloyDB PG 18 uuidv7() -> Spanner -> Firestore -> Datastore -> Bigtable with per-hop latency waterfall telemetry, and generates Node.js, Python pytest, and GitHub Actions CI harnesses.',
    enterpriseValue:
      'Validates multi-service event-driven GCP architectures locally in <2 seconds and exports zero-cloud-cost CI/CD workflows.',
    gcpApis: 'POST /api/project/{project}/emulators/architecture-pipeline · GET .../test-harness',
    safetyMode: 'READ_ONLY',
  },
  LOCAL_EMULATORS_TAB_CLOUD_SCHEMA_SYNC: {
    badge: 'PILLAR 3 · $0.00 CLOUD-TO-LOCAL TWIN SYNC',
    title: 'Cloud-to-Local $0.00 Schema Twin Sync & FinOps Savings Matrix',
    whatItDoes:
      'Compares live Pub/Sub topics/subscriptions, Firestore databases, Spanner instances, and Bigtable clusters in your active GCP project against your 127.0.0.1 emulators, with 1-click read-only schema cloning into localhost.',
    enterpriseValue:
      'Mirrors real production topic topologies and Spanner DDL onto 127.0.0.1 in seconds while saving hundreds of dollars per month in dedicated dev instances.',
    gcpApis: 'POST /api/project/{project}/emulators/clone-cloud-schema · pubsub · firestore · spanner',
    safetyMode: 'READ_ONLY',
  },
  LOCAL_EMULATORS_TAB_ENV_AND_LOGS: {
    badge: 'PILLAR 4 · *_EMULATOR_HOST EXPORTER & LOGS',
    title: 'Multi-Format *_EMULATOR_HOST Exporter & Live Process Stdout/Stderr Ring Buffer',
    whatItDoes:
      'Generates ready-to-copy Bash exports, .env files, docker-compose.yml sidecars, and Node.js/Python/Go SDK connection snippets dynamically bound to your active emulator ports, alongside live process stdout/stderr logs.',
    enterpriseValue:
      'Wires local microservices, pytest/Jest suites, and Docker Compose stacks to 127.0.0.1 emulators with zero manual port-matching errors.',
    gcpApis: 'GET /api/project/{project}/emulators/{type}/logs · PUBSUB/FIRESTORE/SPANNER_EMULATOR_HOST',
    safetyMode: 'READ_ONLY',
  },
  LOCAL_EMULATORS_START: {
    badge: 'LAUNCH $0.00 LOCAL EMULATOR',
    title: 'Start Official Google Cloud Emulator Process on 127.0.0.1',
    whatItDoes:
      'Spawns a detached local emulator process group (gcloud beta emulators ... or Docker container fallback) bound strictly to 127.0.0.1 on the configured TCP port and verifies socket readiness.',
    enterpriseValue:
      'Gives you a real local wire-compatible Google Cloud endpoint in seconds at $0.00/hr cloud cost.',
    gcpApis: 'POST /api/project/{project}/emulators/start (gcloud beta emulators / docker run)',
    safetyMode: 'LIVE_MUTATION',
  },
  LOCAL_EMULATORS_STOP: {
    badge: 'STOP LOCAL EMULATOR PROCESS',
    title: 'Stop Running Local Emulator Process Group on 127.0.0.1',
    whatItDoes:
      'Terminates the selected local emulator process group (or managed Docker container) on 127.0.0.1, frees its bound TCP port, and drops ephemeral in-memory session state after confirmation.',
    enterpriseValue:
      'Reclaims local workstation RAM and ports cleanly without leaving orphaned background Java or container processes.',
    gcpApis: 'POST /api/project/{project}/emulators/stop (Process Group SIGTERM / docker stop)',
    safetyMode: 'LIVE_MUTATION',
  },
  LOCAL_EMULATORS_STOP_ALL: {
    badge: 'TEARDOWN ALL LOCAL EMULATORS',
    title: 'Stop All Running Local Cloud Emulators on 127.0.0.1',
    whatItDoes:
      'Gracefully stops every active local Google Cloud emulator process group and managed emulator container on 127.0.0.1 in a single confirmed action.',
    enterpriseValue:
      'Frees all localhost emulator ports (8081, 8085, 8086, 8089, 9010/9020) and workstation memory in one click when switching tasks.',
    gcpApis: 'POST /api/project/{project}/emulators/stop ({ stopAll: true })',
    safetyMode: 'LIVE_MUTATION',
  },
  LOCAL_EMULATORS_RESET_STATE: {
    badge: 'WIPE LOCAL EMULATOR STATE',
    title: 'Reset Emulator State & Purge Local Data Directory',
    whatItDoes:
      'Stops the selected local emulator if active, removes its local temporary data directory under /tmp/cloudpulse-emulators/, and resets all local topics, documents, entities, or SQL tables to a clean slate.',
    enterpriseValue:
      'Guarantees deterministic, repeatable integration tests from a fresh zero-state baseline without touching live cloud data.',
    gcpApis: 'POST /api/project/{project}/emulators/reset-data (127.0.0.1 Local Directory Purge)',
    safetyMode: 'LIVE_MUTATION',
  },
  LOCAL_EMULATORS_INSTALL_COMPONENT: {
    badge: 'INSTALL GCLOUD SDK COMPONENT',
    title: 'Install Official Emulator Component into Local Google Cloud SDK',
    whatItDoes:
      'Runs gcloud components install <componentId> --quiet on your local host after confirmation—or detects apt/snap/Homebrew SDK management and provides the exact copyable OS package install command.',
    enterpriseValue:
      'Unlocks missing Pub/Sub, Firestore, Spanner, Datastore, or Bigtable emulator binaries directly from the cockpit.',
    gcpApis: 'POST /api/project/{project}/emulators/install-component (gcloud components install)',
    safetyMode: 'LIVE_MUTATION',
  },
  LOCAL_EMULATORS_PROBE_PORT: {
    badge: 'LIVE 127.0.0.1 TCP SOCKET PROBE',
    title: 'Probe Local Emulator TCP Socket & Measure Loopback RTT',
    whatItDoes:
      'Opens a real TCP socket connection to 127.0.0.1:<port> to verify whether the local emulator listener is accepting connections and measures exact sub-millisecond loopback RTT.',
    enterpriseValue:
      'Confirms instant wire-level port reachability and detects port conflicts or externally started emulators.',
    gcpApis: 'POST /api/project/{project}/emulators/workbench (PROBE_PORT via net.Socket)',
    safetyMode: 'READ_ONLY',
  },
  LOCAL_EMULATORS_OPEN_WORKBENCH: {
    badge: 'OPEN IN LOCAL REST WORKBENCH',
    title: 'Open Selected Emulator in Interactive Local REST & SQL Workbench',
    whatItDoes:
      'Switches to the Interactive Local REST Workbench pre-focused on this emulator so you can create topics, publish/pull messages, upsert entities/documents, or execute Spanner SQL.',
    enterpriseValue:
      'Zero context-switching from process startup straight into live payload testing on 127.0.0.1.',
    gcpApis: 'Local Cloud Emulators Studio -> LIVE_WORKBENCH Sub-Tab',
    safetyMode: 'READ_ONLY',
  },
  LOCAL_EMULATORS_REFRESH_FLEET: {
    badge: 'REFRESH HOST & FLEET TELEMETRY',
    title: 'Refresh Local Emulator Fleet, PID/RSS Metrics & Cloud Asset Counts',
    whatItDoes:
      'Re-probes all 5 local emulator TCP ports, process PIDs, RSS memory usage, host SDK/Java/Docker readiness, and live Google Cloud schema counts in parallel.',
    enterpriseValue:
      'Keeps local process health and cloud twin drift metrics 100% live without restarting any running emulators.',
    gcpApis: 'GET /api/project/{project}/emulators/overview',
    safetyMode: 'READ_ONLY',
  },
  LOCAL_EMULATORS_CREATE_TOPIC: {
    badge: 'CREATE LOCAL PUB/SUB TOPIC & SUB',
    title: 'Create Topic & Pull Subscription on Local Pub/Sub Emulator',
    whatItDoes:
      'Calls PUT http://127.0.0.1:8085/v1/projects/{project}/topics/{topic} (and optional subscription) directly against your running local Pub/Sub emulator.',
    enterpriseValue:
      'Lets you scaffold event-driven topics and pull subscriptions locally at $0.00 cost in milliseconds.',
    gcpApis: 'POST /api/project/{project}/emulators/workbench (PUBSUB · CREATE_TOPIC)',
    safetyMode: 'READ_ONLY',
  },
  LOCAL_EMULATORS_PUBLISH_MESSAGE: {
    badge: 'PUBLISH TO LOCAL PUB/SUB',
    title: 'Publish Base64-Encoded UTF-8 / JSON Message to Local Pub/Sub Topic',
    whatItDoes:
      'Encodes your UTF-8/JSON payload and custom message attributes and calls :publish on the local 127.0.0.1 Pub/Sub emulator, returning the assigned local messageId.',
    enterpriseValue:
      'Tests event consumers, dead-letter handling, and schema validation locally with zero cloud Pub/Sub throughput fees.',
    gcpApis: 'POST /api/project/{project}/emulators/workbench (PUBSUB · PUBLISH_MESSAGE)',
    safetyMode: 'READ_ONLY',
  },
  LOCAL_EMULATORS_PULL_MESSAGES: {
    badge: 'PULL & INSPECT LOCAL MESSAGES',
    title: 'Pull & Decode Buffered Messages from Local Pub/Sub Subscription',
    whatItDoes:
      'Calls :pull (and optional :acknowledge) against your local Pub/Sub subscription on 127.0.0.1 and decodes Base64 message payloads, attributes, and publish timestamps.',
    enterpriseValue:
      'Verifies exact end-to-end message delivery and attribute propagation inside your local event loop.',
    gcpApis: 'POST /api/project/{project}/emulators/workbench (PUBSUB · PULL_MESSAGES)',
    safetyMode: 'READ_ONLY',
  },
  LOCAL_EMULATORS_DELETE_TOPIC: {
    badge: 'DELETE LOCAL PUB/SUB TOPIC',
    title: 'Delete Topic from Local 127.0.0.1 Pub/Sub Emulator',
    whatItDoes:
      'Deletes the selected topic from your local Pub/Sub emulator on 127.0.0.1 after confirmation while leaving all real Google Cloud Pub/Sub topics untouched.',
    enterpriseValue:
      'Cleans up obsolete local test topics without resetting your entire emulator session.',
    gcpApis: 'POST /api/project/{project}/emulators/workbench (PUBSUB · DELETE_TOPIC)',
    safetyMode: 'LIVE_MUTATION',
  },
  LOCAL_EMULATORS_LIST_ENTITIES: {
    badge: 'QUERY LOCAL DATASTORE KIND',
    title: 'Run GQL / Kind Query Against Local Cloud Datastore Emulator',
    whatItDoes:
      'Calls :runQuery on http://127.0.0.1:8081/v1/projects/{project}:runQuery to list entities and typed properties stored under the selected Kind.',
    enterpriseValue:
      'Inspects local Datastore entity keys and property types instantly with zero cloud read operations.',
    gcpApis: 'POST /api/project/{project}/emulators/workbench (DATASTORE · LIST_ENTITIES)',
    safetyMode: 'READ_ONLY',
  },
  LOCAL_EMULATORS_PUT_ENTITY: {
    badge: 'COMMIT LOCAL DATASTORE ENTITY',
    title: 'Upsert (Put) Entity into Local Cloud Datastore Emulator',
    whatItDoes:
      'Maps your JSON fields into typed Datastore Value objects and commits a non-transactional upsert to http://127.0.0.1:8081/v1/projects/{project}:commit.',
    enterpriseValue:
      'Seeds local NoSQL test fixtures and verifies entity key structures at $0.00 cost.',
    gcpApis: 'POST /api/project/{project}/emulators/workbench (DATASTORE · PUT_ENTITY)',
    safetyMode: 'READ_ONLY',
  },
  LOCAL_EMULATORS_DELETE_ENTITY: {
    badge: 'DELETE LOCAL DATASTORE ENTITY',
    title: 'Delete Entity from Local 127.0.0.1 Cloud Datastore Emulator',
    whatItDoes:
      'Commits a delete mutation for the selected Kind and key against your local Datastore emulator after confirmation, leaving cloud entities 100% untouched.',
    enterpriseValue:
      'Removes individual test entities cleanly during local debugging.',
    gcpApis: 'POST /api/project/{project}/emulators/workbench (DATASTORE · DELETE_ENTITY)',
    safetyMode: 'LIVE_MUTATION',
  },
  LOCAL_EMULATORS_LIST_DOCUMENTS: {
    badge: 'LIST LOCAL FIRESTORE COLLECTION',
    title: 'List Documents in Collection on Local Cloud Firestore Emulator',
    whatItDoes:
      'Fetches documents from http://127.0.0.1:8086/v1/projects/{project}/databases/(default)/documents/{collection} and flattens typed Firestore fields into readable JSON.',
    enterpriseValue:
      'Inspects local Firestore collections and nested document payloads without burning daily cloud read quotas.',
    gcpApis: 'POST /api/project/{project}/emulators/workbench (FIRESTORE · LIST_DOCUMENTS)',
    safetyMode: 'READ_ONLY',
  },
  LOCAL_EMULATORS_UPSERT_DOCUMENT: {
    badge: 'UPSERT LOCAL FIRESTORE DOCUMENT',
    title: 'Create or Patch JSON Document in Local Cloud Firestore Emulator',
    whatItDoes:
      'Converts your JSON object into Firestore typed fields and writes the document to http://127.0.0.1:8086/v1/projects/{project}/databases/(default)/documents/{collection}/{docId}.',
    enterpriseValue:
      'Seeds realistic Firestore documents locally for mobile/web app and Cloud Functions testing at $0.00.',
    gcpApis: 'POST /api/project/{project}/emulators/workbench (FIRESTORE · UPSERT_DOCUMENT)',
    safetyMode: 'READ_ONLY',
  },
  LOCAL_EMULATORS_DELETE_DOCUMENT: {
    badge: 'DELETE LOCAL FIRESTORE DOCUMENT',
    title: 'Delete Document from Local 127.0.0.1 Cloud Firestore Emulator',
    whatItDoes:
      'Calls HTTP DELETE on the selected document path inside your local Firestore emulator after confirmation, leaving live cloud Firestore databases untouched.',
    enterpriseValue:
      'Tests document deletion listeners and cleans up local Firestore fixtures safely.',
    gcpApis: 'POST /api/project/{project}/emulators/workbench (FIRESTORE · DELETE_DOCUMENT)',
    safetyMode: 'LIVE_MUTATION',
  },
  LOCAL_EMULATORS_BOOTSTRAP_INSTANCE: {
    badge: 'BOOTSTRAP LOCAL SPANNER DB',
    title: 'Bootstrap Local Spanner Emulator Instance & Database on 127.0.0.1:9020',
    whatItDoes:
      'Provisions an emulator-config instance and database via the local Cloud Spanner REST API (http://127.0.0.1:9020/v1) so you can immediately run DDL and SQL queries.',
    enterpriseValue:
      'Gives you a working Cloud Spanner instance in <1 second at $0.00/hr instead of paying $65–$650+/mo for a cloud dev instance.',
    gcpApis: 'POST /api/project/{project}/emulators/workbench (SPANNER · BOOTSTRAP_INSTANCE_DB)',
    safetyMode: 'READ_ONLY',
  },
  LOCAL_EMULATORS_EXECUTE_SQL: {
    badge: 'EXECUTE LOCAL SPANNER SQL / DDL',
    title: 'Execute SQL Query or Schema DDL Against Local Spanner Emulator',
    whatItDoes:
      'Creates a local Spanner session on 127.0.0.1:9020 and executes your SELECT query, DML statement, or CREATE TABLE DDL, returning typed rows and column metadata.',
    enterpriseValue:
      'Validates GoogleSQL queries, interleaved table schemas, and migrations locally at $0.00 cost.',
    gcpApis: 'POST /api/project/{project}/emulators/workbench (SPANNER · EXECUTE_SQL)',
    safetyMode: 'READ_ONLY',
  },
  LOCAL_EMULATORS_CLONE_CLOUD_SCHEMA: {
    badge: '1-CLICK CLOUD -> LOCAL TWIN SYNC',
    title: 'Clone Live Cloud Schema & Topology into 127.0.0.1 Local Emulator ($0.00)',
    whatItDoes:
      'Reads live Pub/Sub topics/subscriptions, Firestore collection structure, or Spanner DDL from your active Google Cloud project in 100% read-only mode and recreates matching resources inside your local emulator.',
    enterpriseValue:
      'Eliminates drift between production schemas and local developer environments with zero risk to production data.',
    gcpApis: 'POST /api/project/{project}/emulators/clone-cloud-schema (Read-Only Cloud -> Local Write)',
    safetyMode: 'READ_ONLY',
  },
  LOCAL_EMULATORS_COPY_ENV_BUNDLE: {
    badge: 'COPY *_EMULATOR_HOST BUNDLE',
    title: 'Copy Project-Scoped *_EMULATOR_HOST Configuration Bundle to Clipboard',
    whatItDoes:
      'Copies the generated Bash export script, .env file, docker-compose.yml service block, or Node.js/Python/Go client SDK snippet pre-wired with your active project ID and 127.0.0.1 emulator ports.',
    enterpriseValue:
      'Redirects official @google-cloud/* client libraries from live cloud billing to 127.0.0.1 automatically via standard environment variables.',
    gcpApis: 'PUBSUB_EMULATOR_HOST · FIRESTORE_EMULATOR_HOST · DATASTORE_EMULATOR_HOST · SPANNER_EMULATOR_HOST · BIGTABLE_EMULATOR_HOST',
    safetyMode: 'READ_ONLY',
  },
  LOCAL_EMULATORS_COPY_REMEDIATION: {
    badge: 'COPY HOST REMEDIATION CLI',
    title: 'Copy Exact Host SDK / JRE / Package-Manager Remediation Command',
    whatItDoes:
      'Copies the exact apt-get, gcloud components install, or OpenJDK JRE installation command required to unlock the emulator binary on your Linux/macOS host.',
    enterpriseValue:
      'Resolves missing Java JRE or system-package-managed Cloud SDK component errors in one paste.',
    gcpApis: 'Host Readiness Doctor (google-cloud-cli-* / default-jre-headless)',
    safetyMode: 'READ_ONLY',
  },
  LOCAL_EMULATORS_REFRESH_LOGS: {
    badge: 'TAIL LOCAL PROCESS RING BUFFER',
    title: 'Refresh Live Local Emulator Stdout/Stderr Process Logs',
    whatItDoes:
      'Fetches the latest 300 stdout/stderr log lines, PID, RSS memory footprint, and TCP socket RTT from the selected local emulator process ring buffer.',
    enterpriseValue:
      'Surfaces Java stack traces, port binding confirmations, and local gRPC/REST request logs directly in the browser.',
    gcpApis: 'GET /api/project/{project}/emulators/{emulatorType}/logs',
    safetyMode: 'READ_ONLY',
  },
  EMU_TAB_FLEET_CONTROL: {
    badge: 'PILLAR 1 · 6-ENGINE EMULATOR FLEET & HOST READINESS',
    title: '6-Engine Local Fleet Control, Zero-Daemon Native PG 18 & Host Readiness Cockpit',
    whatItDoes:
      'Displays live process PIDs, RSS memory usage, TCP socket RTT, Google Cloud SDK 595.0.0 components, Java 25+ JRE, Docker/Podman, and Zero-Daemon Native PostgreSQL 18 readiness across all 6 local engines.',
    enterpriseValue:
      'Verifies workstation prerequisites in milliseconds and starts or stops isolated 127.0.0.1 engines without touching live cloud resources.',
    gcpApis: 'GET /api/project/{project}/emulators/overview · POST .../smoke-test · TCP & psql Probes',
    safetyMode: 'READ_ONLY',
  },
  EMU_TAB_LIVE_WORKBENCH: {
    badge: 'PILLAR 2 · INTERACTIVE REST, CBT, PSQL & RULES WORKBENCH',
    title: 'Interactive Local REST, cbt, psql, pgbench & Zero-Trust Rules Workbench',
    whatItDoes:
      'Executes real operations directly against your running 127.0.0.1 engines—Pub/Sub publish/pull, Datastore commits, Firestore Zero-Trust JWT rules simulation, Spanner DDL/SQL, Bigtable cbt CRUD, and PG 18 psql/pgbench.',
    enterpriseValue:
      'Lets engineers prototype schemas, test security rules, and benchmark local PG 18 throughput at $0.00 API cost.',
    gcpApis: 'POST /api/project/{project}/emulators/workbench -> 127.0.0.1 REST · cbt · psql · pgbench',
    safetyMode: 'READ_ONLY',
  },
  EMU_TAB_PIPELINE_AND_CHAOS: {
    badge: 'PILLAR 3 · 6-ENGINE PIPELINE & CI HARNESS LAB',
    title: '6-Engine Cross-Emulator GCP Transaction Pipeline & CI/CD Test Harness Generator',
    whatItDoes:
      'Executes a correlated end-to-end transaction across Pub/Sub -> AlloyDB PG 18 uuidv7() -> Spanner -> Firestore -> Datastore -> Bigtable with per-hop latency telemetry, plus Node.js, pytest, and GitHub Actions CI exports.',
    enterpriseValue:
      'Proves multi-engine event-driven GCP data flows end-to-end on 127.0.0.1 at $0.00 cloud burn.',
    gcpApis: 'POST /api/project/{project}/emulators/architecture-pipeline · GET .../test-harness',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_RUN_6ENGINE_PIPELINE: {
    badge: 'EXECUTE 6-ENGINE TRANSACTION',
    title: 'Run End-to-End Correlated Transaction Across All 6 Local Engines',
    whatItDoes:
      'Publishes & acknowledges a Pub/Sub event, commits a PG 18 uuidv7() ACID ledger row, commits a Spanner global settlement row, projects state to Firestore, writes a Datastore audit entity, and sinks telemetry to Bigtable.',
    enterpriseValue:
      'Measures real per-hop loopback latency across your entire GCP architecture stack with zero cloud spend.',
    gcpApis: 'POST /api/project/{project}/emulators/architecture-pipeline',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_OMNI_PGBENCH: {
    badge: 'LIVE PGBENCH STRESS TEST',
    title: 'Run Live pgbench TPS & Latency Micro-Benchmark on Local PG 18 / Omni',
    whatItDoes:
      'Auto-initializes scale=1 (100,000 pgbench_accounts rows) and runs multi-client SELECT-only (-S) or TPC-B ACID transactions against 127.0.0.1:5433, reporting live TPS and average latency.',
    enterpriseValue:
      'Benchmarks real PostgreSQL 18 query and transaction throughput locally before sizing Cloud AlloyDB Express.',
    gcpApis: 'POST /api/project/{project}/emulators/workbench (action=RUN_PGBENCH)',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_VERIFY_FS_RULES: {
    badge: 'ZERO-TRUST JWT RULES MATRIX',
    title: 'Run 4-Actor Zero-Trust Security Rules Evaluation on Local Firestore',
    whatItDoes:
      'Seeds a probe document via Admin token, then tests Authorized Owner Read/Write JWTs, Cross-Tenant Attacker Read JWT, and Unauthenticated Anonymous Write against the live 127.0.0.1 Firestore rules engine.',
    enterpriseValue:
      'Catches open-access rules or cross-tenant data leaks locally before deploying firestore.rules to production.',
    gcpApis: 'POST /api/project/{project}/emulators/workbench (action=VERIFY_FIRESTORE_RULES)',
    safetyMode: 'READ_ONLY',
  },
  EMU_TAB_CLOUD_SCHEMA_SYNC: {
    badge: 'PILLAR 3 · $0.00 CLOUD-TO-LOCAL TWIN SYNC',
    title: 'Cloud-to-Local $0.00 Schema Twin Sync & FinOps Savings Matrix',
    whatItDoes:
      'Compares live Pub/Sub topics/subscriptions, Firestore databases, Spanner instances, and Bigtable clusters in your active GCP project against your 127.0.0.1 emulators, with 1-click read-only schema cloning into localhost.',
    enterpriseValue:
      'Mirrors real production topic topologies and Spanner DDL onto 127.0.0.1 in seconds while saving hundreds of dollars per month in dedicated dev instances.',
    gcpApis: 'POST /api/project/{project}/emulators/clone-cloud-schema · pubsub · firestore · spanner',
    safetyMode: 'READ_ONLY',
  },
  EMU_TAB_ENV_AND_LOGS: {
    badge: 'PILLAR 4 · *_EMULATOR_HOST EXPORTER & LOGS',
    title: 'Multi-Format *_EMULATOR_HOST Exporter & Live Process Stdout/Stderr Ring Buffer',
    whatItDoes:
      'Generates ready-to-copy Bash exports, .env files, docker-compose.yml sidecars, and Node.js/Python/Go SDK connection snippets dynamically bound to your active emulator ports, alongside live process stdout/stderr logs.',
    enterpriseValue:
      'Wires local microservices, pytest/Jest suites, and Docker Compose stacks to 127.0.0.1 emulators with zero manual port-matching errors.',
    gcpApis: 'GET /api/project/{project}/emulators/{type}/logs · PUBSUB/FIRESTORE/SPANNER_EMULATOR_HOST',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_REFRESH_FLEET: {
    badge: 'REFRESH 6-ENGINE FLEET TELEMETRY',
    title: 'Refresh All 6 Local Engines, PID/RSS Metrics & Live Cloud Schema Counts',
    whatItDoes:
      'Re-probes all 6 local TCP sockets (:8085, :8086, :8081, :9010/:9020, :8089, :5433), process PIDs, RSS memory usage, SDK 595 / Java 25 / Docker / Native PG 18 readiness, and live Cloud asset counts.',
    enterpriseValue:
      'Keeps local process health and cloud twin drift metrics 100% live without restarting any running engines.',
    gcpApis: 'GET /api/project/{project}/emulators/overview?refresh=1',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_START_ALL: {
    badge: 'BOOT ALL 6 LOCAL ENGINES ($0.00/HR)',
    title: 'Start All Installed Local Google Cloud Emulators & Native PG 18 in Parallel',
    whatItDoes:
      'Launches Pub/Sub (:8085), Firestore (:8086), Datastore (:8081), Spanner (:9010/:9020), Bigtable (:8089), and AlloyDB Omni / Zero-Daemon PostgreSQL 18 (:5433) concurrently on 127.0.0.1 and verifies wire-level readiness.',
    enterpriseValue:
      'Spins up a complete 6-service Google Cloud integration environment on your workstation in ~2 seconds at $0.00 cloud spend.',
    gcpApis: 'POST /api/project/{project}/emulators/start ({ startAll: true })',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_SMOKE_TEST: {
    badge: 'END-TO-END LOOPBACK BENCHMARK',
    title: 'Verify Running Local Engines with Live Write -> Read -> Cleanup Roundtrips',
    whatItDoes:
      'Executes real protocol roundtrips across every running engine—Pub/Sub publish/pull/ack, Firestore doc PATCH/GET, Datastore commit/lookup, Spanner session SELECT 1, Bigtable cbt/gRPC check, and PG 18 psql SELECT—measuring exact millisecond latency.',
    enterpriseValue:
      'Proves wire-level read/write health across your active local fleet before running integration suites.',
    gcpApis: 'POST /api/project/{project}/emulators/smoke-test (127.0.0.1 Loopback)',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_JUMP_PIPELINE: {
    badge: '6-ENGINE ARCHITECTURE LAB',
    title: 'Open 6-Engine Cross-Emulator Transaction Pipeline & CI Harness Lab',
    whatItDoes:
      'Jumps directly to /emulators/pipeline where you can fire a correlated transaction across Pub/Sub -> AlloyDB PG 18 uuidv7() -> Spanner -> Firestore -> Datastore -> Bigtable and export CI test suites.',
    enterpriseValue:
      'Tests how all 6 local Google Cloud engines work together in a single event-driven architecture.',
    gcpApis: 'Local Cloud Emulators Studio -> /emulators/pipeline',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_STOP_ALL: {
    badge: 'TEARDOWN ALL 6 LOCAL ENGINES',
    title: 'Stop All Running Local Emulators & PG 18 Engines on 127.0.0.1',
    whatItDoes:
      'Flushes persistent Firestore/PGDATA snapshots if enabled, then cleanly terminates every active local emulator process group, Native PG 18 postmaster, and managed container on 127.0.0.1.',
    enterpriseValue:
      'Frees all localhost ports (5433, 8081, 8085, 8086, 8089, 9010/9020) and workstation RAM in one confirmed click.',
    gcpApis: 'POST /api/project/{project}/emulators/stop ({ stopAll: true })',
    safetyMode: 'LIVE_MUTATION',
  },
  EMU_BTN_START_EMULATOR: {
    badge: 'LAUNCH $0.00 LOCAL EMULATOR',
    title: 'Start Official Google Cloud Emulator Process on 127.0.0.1',
    whatItDoes:
      'Spawns a detached local emulator process group (gcloud beta emulators ... or Docker container fallback) bound strictly to 127.0.0.1 on the configured TCP port and verifies socket readiness.',
    enterpriseValue:
      'Gives you a real local wire-compatible Google Cloud endpoint in seconds at $0.00/hr cloud cost.',
    gcpApis: 'POST /api/project/{project}/emulators/start (gcloud beta emulators / docker run)',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_START_SELECTED: {
    badge: 'LAUNCH SELECTED LOCAL EMULATOR',
    title: 'Start Selected Local Cloud Emulator Directly from Workbench',
    whatItDoes:
      'Starts the currently selected local Google Cloud emulator on 127.0.0.1 and verifies TCP port readiness so you can immediately run local REST or SQL calls.',
    enterpriseValue:
      'Boots the required local emulator in place without leaving the Interactive Local REST Workbench.',
    gcpApis: 'POST /api/project/{project}/emulators/start (127.0.0.1 Loopback)',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_STOP_EMULATOR: {
    badge: 'STOP LOCAL EMULATOR PROCESS',
    title: 'Stop Running Local Emulator Process Group on 127.0.0.1',
    whatItDoes:
      'Terminates the selected local emulator process group (or managed Docker container) on 127.0.0.1, frees its bound TCP port, and drops ephemeral in-memory session state after confirmation.',
    enterpriseValue:
      'Reclaims local workstation RAM and ports cleanly without leaving orphaned background Java or container processes.',
    gcpApis: 'POST /api/project/{project}/emulators/stop (Process Group SIGTERM / docker stop)',
    safetyMode: 'LIVE_MUTATION',
  },
  EMU_BTN_RESET_EMULATOR: {
    badge: 'WIPE LOCAL EMULATOR STATE',
    title: 'Reset Emulator State & Purge Local Data Directory',
    whatItDoes:
      'Stops the selected local emulator if active, removes its local temporary data directory under /tmp/cloudpulse-emulators/, and resets all local topics, documents, entities, or SQL tables to a clean slate.',
    enterpriseValue:
      'Guarantees deterministic, repeatable integration tests from a fresh zero-state baseline without touching live cloud data.',
    gcpApis: 'POST /api/project/{project}/emulators/reset-data (127.0.0.1 Local Directory Purge)',
    safetyMode: 'LIVE_MUTATION',
  },
  EMU_BTN_OPEN_WORKBENCH: {
    badge: 'OPEN IN LOCAL REST WORKBENCH',
    title: 'Open Selected Emulator in Interactive Local REST & SQL Workbench',
    whatItDoes:
      'Switches to the Interactive Local REST Workbench pre-focused on this emulator so you can create topics, publish/pull messages, upsert entities/documents, or execute Spanner SQL.',
    enterpriseValue:
      'Zero context-switching from process startup straight into live payload testing on 127.0.0.1.',
    gcpApis: 'Local Cloud Emulators Studio -> LIVE_WORKBENCH Sub-Tab',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_INSTALL_COMPONENT: {
    badge: 'INSTALL GCLOUD SDK COMPONENT',
    title: 'Install Official Emulator Component into Local Google Cloud SDK',
    whatItDoes:
      'Runs gcloud components install <componentId> --quiet on your local host after confirmation—or detects apt/snap/Homebrew SDK management and provides the exact copyable OS package install command.',
    enterpriseValue:
      'Unlocks missing Pub/Sub, Firestore, Spanner, Datastore, or Bigtable emulator binaries directly from the cockpit.',
    gcpApis: 'POST /api/project/{project}/emulators/install-component (gcloud components install)',
    safetyMode: 'LIVE_MUTATION',
  },
  EMU_BTN_PROBE_PORT: {
    badge: 'LIVE 127.0.0.1 TCP SOCKET PROBE',
    title: 'Probe Local Emulator TCP Socket & Measure Loopback RTT',
    whatItDoes:
      'Opens a real TCP socket connection to 127.0.0.1:<port> to verify whether the local emulator listener is accepting connections and measures exact sub-millisecond loopback RTT.',
    enterpriseValue:
      'Confirms instant wire-level port reachability and detects port conflicts or externally started emulators.',
    gcpApis: 'POST /api/project/{project}/emulators/workbench (PROBE_PORT via net.Socket)',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_COPY_REMEDIATION: {
    badge: 'COPY HOST REMEDIATION CLI',
    title: 'Copy Exact Host SDK / JRE / Package-Manager Remediation Command',
    whatItDoes:
      'Copies the exact apt-get, gcloud components install, or OpenJDK 25+ JRE installation command required to unlock the emulator binary on your Linux/macOS host.',
    enterpriseValue:
      'Resolves missing Java JRE or system-package-managed Cloud SDK component errors in one paste.',
    gcpApis: 'Host Readiness Doctor (google-cloud-cli-* / openjdk-jre)',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_CREATE_TOPIC: {
    badge: 'CREATE LOCAL PUB/SUB TOPIC & SUB',
    title: 'Create Topic & Pull Subscription on Local Pub/Sub Emulator',
    whatItDoes:
      'Calls PUT http://127.0.0.1:8085/v1/projects/{project}/topics/{topic} (and optional subscription) directly against your running local Pub/Sub emulator.',
    enterpriseValue:
      'Lets you scaffold event-driven topics and pull subscriptions locally at $0.00 cost in milliseconds.',
    gcpApis: 'POST /api/project/{project}/emulators/workbench (PUBSUB · CREATE_TOPIC)',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_LIST_TOPICS: {
    badge: 'LIST LOCAL PUB/SUB TOPICS',
    title: 'List Active Topics & Subscriptions on Local 127.0.0.1 Pub/Sub Emulator',
    whatItDoes:
      'Queries http://127.0.0.1:8085/v1/projects/{project}/topics and /subscriptions on your local Pub/Sub emulator to inspect all registered local topics and pull subscriptions.',
    enterpriseValue:
      'Verifies local event bus topology instantly at $0.00 cost.',
    gcpApis: 'POST /api/project/{project}/emulators/workbench (PUBSUB · LIST_TOPICS)',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_DELETE_TOPIC: {
    badge: 'DELETE LOCAL PUB/SUB TOPIC',
    title: 'Delete Topic from Local 127.0.0.1 Pub/Sub Emulator',
    whatItDoes:
      'Deletes the selected topic from your local Pub/Sub emulator on 127.0.0.1 after confirmation while leaving all real Google Cloud Pub/Sub topics untouched.',
    enterpriseValue:
      'Cleans up obsolete local test topics without resetting your entire emulator session.',
    gcpApis: 'POST /api/project/{project}/emulators/workbench (PUBSUB · DELETE_TOPIC)',
    safetyMode: 'LIVE_MUTATION',
  },
  EMU_BTN_PUBLISH_MESSAGE: {
    badge: 'PUBLISH TO LOCAL PUB/SUB',
    title: 'Publish Base64-Encoded UTF-8 / JSON Message to Local Pub/Sub Topic',
    whatItDoes:
      'Encodes your UTF-8/JSON payload and custom message attributes and calls :publish on the local 127.0.0.1 Pub/Sub emulator, returning the assigned local messageId.',
    enterpriseValue:
      'Tests event consumers, dead-letter handling, and schema validation locally with zero cloud Pub/Sub throughput fees.',
    gcpApis: 'POST /api/project/{project}/emulators/workbench (PUBSUB · PUBLISH_MESSAGE)',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_PULL_MESSAGES: {
    badge: 'PULL & INSPECT LOCAL MESSAGES',
    title: 'Pull & Decode Buffered Messages from Local Pub/Sub Subscription',
    whatItDoes:
      'Calls :pull (and optional :acknowledge) against your local Pub/Sub subscription on 127.0.0.1 and decodes Base64 message payloads, attributes, and publish timestamps.',
    enterpriseValue:
      'Verifies exact end-to-end message delivery and attribute propagation inside your local event loop.',
    gcpApis: 'POST /api/project/{project}/emulators/workbench (PUBSUB · PULL_MESSAGES)',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_PUT_ENTITY: {
    badge: 'COMMIT LOCAL DATASTORE ENTITY',
    title: 'Upsert (Put) Entity into Local Cloud Datastore Emulator',
    whatItDoes:
      'Maps your JSON fields into typed Datastore Value objects and commits a non-transactional upsert to http://127.0.0.1:8081/v1/projects/{project}:commit.',
    enterpriseValue:
      'Seeds local NoSQL test fixtures and verifies entity key structures at $0.00 cost.',
    gcpApis: 'POST /api/project/{project}/emulators/workbench (DATASTORE · PUT_ENTITY)',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_QUERY_ENTITIES: {
    badge: 'QUERY LOCAL DATASTORE KIND',
    title: 'Query Entities by Kind Against Local Cloud Datastore Emulator',
    whatItDoes:
      'Calls :runQuery on http://127.0.0.1:8081/v1/projects/{project}:runQuery to list entities and typed properties stored under the selected Kind.',
    enterpriseValue:
      'Inspects local Datastore entity keys and property types instantly with zero cloud read operations.',
    gcpApis: 'POST /api/project/{project}/emulators/workbench (DATASTORE · LIST_ENTITIES)',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_DELETE_ENTITY: {
    badge: 'DELETE LOCAL DATASTORE ENTITY',
    title: 'Delete Entity from Local 127.0.0.1 Cloud Datastore Emulator',
    whatItDoes:
      'Commits a delete mutation for the selected Kind and key against your local Datastore emulator after confirmation, leaving cloud entities 100% untouched.',
    enterpriseValue:
      'Removes individual test entities cleanly during local debugging.',
    gcpApis: 'POST /api/project/{project}/emulators/workbench (DATASTORE · DELETE_ENTITY)',
    safetyMode: 'LIVE_MUTATION',
  },
  EMU_BTN_UPSERT_DOCUMENT: {
    badge: 'UPSERT LOCAL FIRESTORE DOCUMENT',
    title: 'Create or Patch JSON Document in Local Cloud Firestore Emulator',
    whatItDoes:
      'Converts your JSON object into Firestore typed fields and writes the document to http://127.0.0.1:8086/v1/projects/{project}/databases/(default)/documents/{collection}/{docId}.',
    enterpriseValue:
      'Seeds realistic Firestore documents locally for mobile/web app and Cloud Functions testing at $0.00.',
    gcpApis: 'POST /api/project/{project}/emulators/workbench (FIRESTORE · UPSERT_DOCUMENT)',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_LIST_DOCUMENTS: {
    badge: 'LIST LOCAL FIRESTORE COLLECTION',
    title: 'List Documents in Collection on Local Cloud Firestore Emulator',
    whatItDoes:
      'Fetches documents from http://127.0.0.1:8086/v1/projects/{project}/databases/(default)/documents/{collection} and flattens typed Firestore fields into readable JSON.',
    enterpriseValue:
      'Inspects local Firestore collections and nested document payloads without burning daily cloud read quotas.',
    gcpApis: 'POST /api/project/{project}/emulators/workbench (FIRESTORE · LIST_DOCUMENTS)',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_DELETE_DOCUMENT: {
    badge: 'DELETE LOCAL FIRESTORE DOCUMENT',
    title: 'Delete Document from Local 127.0.0.1 Cloud Firestore Emulator',
    whatItDoes:
      'Calls HTTP DELETE on the selected document path inside your local Firestore emulator after confirmation, leaving live cloud Firestore databases untouched.',
    enterpriseValue:
      'Tests document deletion listeners and cleans up local Firestore fixtures safely.',
    gcpApis: 'POST /api/project/{project}/emulators/workbench (FIRESTORE · DELETE_DOCUMENT)',
    safetyMode: 'LIVE_MUTATION',
  },
  EMU_BTN_BOOTSTRAP_SPANNER: {
    badge: 'BOOTSTRAP LOCAL SPANNER DB',
    title: 'Bootstrap Local Spanner Emulator Instance & Database on 127.0.0.1:9020',
    whatItDoes:
      'Provisions an emulator-config instance and database via the local Cloud Spanner REST API (http://127.0.0.1:9020/v1) so you can immediately run DDL and SQL queries.',
    enterpriseValue:
      'Gives you a working Cloud Spanner instance in <1 second at $0.00/hr instead of paying $65-$650+/mo for a cloud dev instance.',
    gcpApis: 'POST /api/project/{project}/emulators/workbench (SPANNER · BOOTSTRAP_INSTANCE_DB)',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_LIST_SPANNER_INSTANCES: {
    badge: 'LIST LOCAL SPANNER INSTANCES',
    title: 'List Instances & Databases on Local 127.0.0.1:9020 Spanner Emulator',
    whatItDoes:
      'Queries http://127.0.0.1:9020/v1/projects/{project}/instances to list all provisioned local Spanner instances and child databases.',
    enterpriseValue:
      'Confirms local Spanner instance/database readiness before running DDL migrations or SQL queries.',
    gcpApis: 'POST /api/project/{project}/emulators/workbench (SPANNER · LIST_INSTANCES)',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_EXECUTE_LOCAL_SQL: {
    badge: 'EXECUTE LOCAL SPANNER SQL / DDL',
    title: 'Execute SQL Query or Schema DDL Against Local Spanner Emulator',
    whatItDoes:
      'Creates a local Spanner session on 127.0.0.1:9020 and executes your SELECT query, DML statement, or CREATE TABLE DDL, returning typed rows and column metadata.',
    enterpriseValue:
      'Validates GoogleSQL queries, interleaved table schemas, and migrations locally at $0.00 cost.',
    gcpApis: 'POST /api/project/{project}/emulators/workbench (SPANNER · EXECUTE_SQL)',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_COPY_CBT_COMMAND: {
    badge: 'COPY LOCAL CBT CLI COMMAND',
    title: 'Copy Bigtable cbt CLI Command Bound to BIGTABLE_EMULATOR_HOST',
    whatItDoes:
      'Copies the exact BIGTABLE_EMULATOR_HOST=127.0.0.1:8089 cbt CLI command (create table, create column family, set cell, or read rows) scoped to your active project.',
    enterpriseValue:
      'Tests wide-column Bigtable row keys and column families locally against gRPC 127.0.0.1:8089 instead of provisioning a $470+/mo Bigtable node.',
    gcpApis: 'BIGTABLE_EMULATOR_HOST=127.0.0.1:8089 · cbt -project={project} -instance=local',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_CLONE_SCHEMA: {
    badge: '1-CLICK CLOUD -> LOCAL TWIN SYNC',
    title: 'Clone Live Cloud Schema & Topology into 127.0.0.1 Local Emulator ($0.00)',
    whatItDoes:
      'Reads live Pub/Sub topics/subscriptions, Firestore collection structure, or Spanner DDL from your active Google Cloud project in 100% read-only mode and recreates matching resources inside your local emulator.',
    enterpriseValue:
      'Eliminates drift between production schemas and local developer environments with zero risk to production data.',
    gcpApis: 'POST /api/project/{project}/emulators/clone-cloud-schema (Read-Only Cloud -> Local Write)',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_COPY_ENV_BUNDLE: {
    badge: 'COPY *_EMULATOR_HOST BUNDLE',
    title: 'Copy Project-Scoped *_EMULATOR_HOST Configuration Bundle to Clipboard',
    whatItDoes:
      'Copies the generated Bash export script, .env file, docker-compose.yml service block, or Node.js/Python/Go client SDK snippet pre-wired with your active project ID and 127.0.0.1 emulator ports.',
    enterpriseValue:
      'Redirects official @google-cloud/* client libraries from live cloud billing to 127.0.0.1 automatically via standard environment variables.',
    gcpApis: 'PUBSUB_EMULATOR_HOST · FIRESTORE_EMULATOR_HOST · DATASTORE_EMULATOR_HOST · SPANNER_EMULATOR_HOST · BIGTABLE_EMULATOR_HOST',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_REFRESH_LOGS: {
    badge: 'TAIL LOCAL PROCESS RING BUFFER',
    title: 'Refresh Live Local Emulator Stdout/Stderr Process Logs',
    whatItDoes:
      'Fetches the latest 300 stdout/stderr log lines, PID, RSS memory footprint, and TCP socket RTT from the selected local emulator process ring buffer.',
    enterpriseValue:
      'Surfaces Java stack traces, port binding confirmations, and local gRPC/REST request logs directly in the browser.',
    gcpApis: 'GET /api/project/{project}/emulators/{emulatorType}/logs',
    safetyMode: 'READ_ONLY',
  },
  EMU_PILL_PUBSUB: {
    badge: 'WORKBENCH · PUB/SUB :8085',
    title: 'Switch Local REST Workbench to Cloud Pub/Sub Emulator (127.0.0.1:8085)',
    whatItDoes:
      'Focuses the Interactive Local REST Workbench on your local Pub/Sub emulator so you can create topics/subscriptions, publish messages with attributes, and pull/ack messages.',
    enterpriseValue:
      'Tests asynchronous event-driven workflows locally at $0.00 cost.',
    gcpApis: 'PUBSUB_EMULATOR_HOST=127.0.0.1:8085 · REST v1',
    safetyMode: 'READ_ONLY',
  },
  EMU_PILL_DATASTORE: {
    badge: 'WORKBENCH · DATASTORE :8081',
    title: 'Switch Local REST Workbench to Cloud Datastore Emulator (127.0.0.1:8081)',
    whatItDoes:
      'Focuses the Interactive Local REST Workbench on your local Datastore emulator so you can commit (put), query by Kind, and delete local NoSQL entities.',
    enterpriseValue:
      'Validates Datastore entity keys and indexes locally with zero cloud read/write operations.',
    gcpApis: 'DATASTORE_EMULATOR_HOST=127.0.0.1:8081 · v1 :runQuery & :commit',
    safetyMode: 'READ_ONLY',
  },
  EMU_PILL_FIRESTORE: {
    badge: 'WORKBENCH · FIRESTORE :8086',
    title: 'Switch Local REST Workbench to Cloud Firestore Emulator (127.0.0.1:8086)',
    whatItDoes:
      'Focuses the Interactive Local REST Workbench on your local Firestore emulator so you can list collections, upsert JSON documents, and delete test documents.',
    enterpriseValue:
      'Develops and tests document schemas locally without consuming Firestore daily quotas.',
    gcpApis: 'FIRESTORE_EMULATOR_HOST=127.0.0.1:8086 · REST v1 Documents',
    safetyMode: 'READ_ONLY',
  },
  EMU_PILL_SPANNER: {
    badge: 'WORKBENCH · SPANNER :9020',
    title: 'Switch Local REST Workbench to Cloud Spanner Emulator (REST :9020 / gRPC :9010)',
    whatItDoes:
      'Focuses the Interactive Local REST Workbench on your local Cloud Spanner emulator so you can bootstrap instances/databases and execute GoogleSQL DDL, DML, and SELECT queries.',
    enterpriseValue:
      'Replaces expensive cloud dev Spanner Processing Units with a $0.00/hr local SQL engine.',
    gcpApis: 'SPANNER_EMULATOR_HOST=127.0.0.1:9010 · HTTP REST 127.0.0.1:9020/v1',
    safetyMode: 'READ_ONLY',
  },
  EMU_PILL_BIGTABLE: {
    badge: 'WORKBENCH · BIGTABLE :8089',
    title: 'Switch Local Workbench to Cloud Bigtable gRPC Emulator (127.0.0.1:8089)',
    whatItDoes:
      'Focuses the Workbench on your local Bigtable gRPC emulator with live TCP socket RTT probing and copyable cbt CLI commands.',
    enterpriseValue:
      'Develops high-throughput wide-column schemas locally instead of paying $470+/mo for a single cloud Bigtable node.',
    gcpApis: 'BIGTABLE_EMULATOR_HOST=127.0.0.1:8089 · gRPC + cbt CLI',
    safetyMode: 'READ_ONLY',
  },
  EMU_LOGPILL_PUBSUB: {
    badge: 'PROCESS LOGS · PUB/SUB',
    title: 'Tail Live Stdout/Stderr Ring Buffer for Local Pub/Sub Emulator',
    whatItDoes:
      'Selects the local Pub/Sub emulator process stream to inspect startup flags, bound ports, PID/RSS usage, and request logs.',
    enterpriseValue:
      'Instant visibility into local emulator daemon output without switching terminal tabs.',
    gcpApis: 'GET /api/project/{project}/emulators/PUBSUB/logs',
    safetyMode: 'READ_ONLY',
  },
  EMU_LOGPILL_FIRESTORE: {
    badge: 'PROCESS LOGS · FIRESTORE',
    title: 'Tail Live Stdout/Stderr Ring Buffer for Local Firestore Emulator',
    whatItDoes:
      'Selects the local Firestore emulator process stream to inspect startup output, Java runtime status, and local document operations.',
    enterpriseValue:
      'Pinpoints port collisions or security-rule/Java errors in real time.',
    gcpApis: 'GET /api/project/{project}/emulators/FIRESTORE/logs',
    safetyMode: 'READ_ONLY',
  },
  EMU_LOGPILL_DATASTORE: {
    badge: 'PROCESS LOGS · DATASTORE',
    title: 'Tail Live Stdout/Stderr Ring Buffer for Local Datastore Emulator',
    whatItDoes:
      'Selects the local Cloud Datastore emulator process stream to inspect consistency flags, --no-store-on-disk mode, and HTTP request logs.',
    enterpriseValue:
      'Confirms local Datastore daemon health and memory footprint.',
    gcpApis: 'GET /api/project/{project}/emulators/DATASTORE/logs',
    safetyMode: 'READ_ONLY',
  },
  EMU_LOGPILL_SPANNER: {
    badge: 'PROCESS LOGS · SPANNER',
    title: 'Tail Live Stdout/Stderr Ring Buffer for Local Spanner Emulator',
    whatItDoes:
      'Selects the local Cloud Spanner emulator process stream to inspect gRPC (:9010) and REST (:9020) gateway logs.',
    enterpriseValue:
      'Surfaces DDL parser diagnostics and session lifecycle events from the local Spanner engine.',
    gcpApis: 'GET /api/project/{project}/emulators/SPANNER/logs',
    safetyMode: 'READ_ONLY',
  },
  EMU_LOGPILL_BIGTABLE: {
    badge: 'PROCESS LOGS · BIGTABLE',
    title: 'Tail Live Stdout/Stderr Ring Buffer for Local Bigtable Emulator',
    whatItDoes:
      'Selects the local Cloud Bigtable in-memory Go gRPC emulator stream (:8089) to inspect listener readiness and client connections.',
    enterpriseValue:
      'Verifies Bigtable gRPC listener status with sub-millisecond loopback RTT.',
    gcpApis: 'GET /api/project/{project}/emulators/BIGTABLE/logs',
    safetyMode: 'READ_ONLY',
  },
  EMU_FMT_bash: {
    badge: 'EXPORT FORMAT · BASH SHELL',
    title: 'Preview Shell export *_EMULATOR_HOST=... Statements',
    whatItDoes:
      'Switches the environment exporter to Bash/Zsh export syntax so you can paste export PUBSUB_EMULATOR_HOST=127.0.0.1:8085 directly into your terminal session.',
    enterpriseValue:
      'Redirects local CLI tools, pytest, go test, and npm start processes to 127.0.0.1 in one paste.',
    gcpApis: 'Bash / Zsh POSIX Environment Export Bundle',
    safetyMode: 'READ_ONLY',
  },
  EMU_FMT_dotenv: {
    badge: 'EXPORT FORMAT · .ENV FILE',
    title: 'Preview KEY=VALUE .env Configuration File',
    whatItDoes:
      'Switches the environment exporter to standard .env KEY=VALUE format ready to drop into .env.local or .env.test.',
    enterpriseValue:
      'Works out of the box with Vite, Next.js, FastAPI, Spring Boot, and dotenv loaders.',
    gcpApis: 'Dotenv (.env.local / .env.test) Emulator Host Bundle',
    safetyMode: 'READ_ONLY',
  },
  EMU_FMT_dockerCompose: {
    badge: 'EXPORT FORMAT · DOCKER COMPOSE',
    title: 'Preview docker-compose.yml Official Emulator Sidecar Stack',
    whatItDoes:
      'Switches the exporter to a complete docker-compose.yml service specification using official Google Cloud emulator container images and port bindings.',
    enterpriseValue:
      'Lets CI/CD pipelines (GitHub Actions / Cloud Build) and teammates without local Java JRE spin up identical emulator sidecars.',
    gcpApis: 'gcr.io/google.com/cloudsdktool/google-cloud-cli:emulators · cloud-spanner-emulator',
    safetyMode: 'READ_ONLY',
  },
  EMU_FMT_sdk: {
    badge: 'EXPORT FORMAT · NODE / PYTHON / GO SDK',
    title: 'Preview Official Google Cloud Client SDK & PostgreSQL 18 Initialization Code',
    whatItDoes:
      'Displays ready-to-run Node.js (@google-cloud/* + pg), Python (google-cloud-* + psycopg), and Go (cloud.google.com/go/* + pgx) snippets wired to your active project ID and 127.0.0.1 ports.',
    enterpriseValue:
      'Shows the exact zero-credential client setup needed to talk to all 6 local engines without touching production.',
    gcpApis: '@google-cloud/pubsub · firestore · datastore · spanner · bigtable · pg / psycopg',
    safetyMode: 'READ_ONLY',
  },
  EMU_PILL_ALLOYDB_OMNI: {
    badge: 'WORKBENCH · ALLOYDB OMNI / PG 18 (:5433)',
    title: 'Switch Workbench to AlloyDB Omni / Zero-Daemon PostgreSQL 18 Engine',
    whatItDoes:
      'Opens the interactive PostgreSQL 18 workbench backed by /usr/bin/psql, pgbench, and pg_dump—supporting uuidv7(), vector similarity, pg_stat_statements hot queries, and live TPS micro-benchmarks.',
    enterpriseValue:
      'Gives you a $0.00/hr local AlloyDB Express PostgreSQL 18 twin on 127.0.0.1:5433 with zero cloud instance cost.',
    gcpApis: 'ALLOYDB_OMNI_DATABASE_URL -> 127.0.0.1:5433 (/usr/bin/psql · pgbench · pg_dump)',
    safetyMode: 'READ_ONLY',
  },
  EMU_LOGPILL_ALLOYDB_OMNI: {
    badge: 'PROCESS LOGS · ALLOYDB OMNI / PG 18',
    title: 'Tail Live Postmaster & initdb Logs for Local AlloyDB Omni / PostgreSQL 18',
    whatItDoes:
      'Selects the stdout/stderr log buffer for your local AlloyDB Omni container or Zero-Daemon Native PostgreSQL 18 postmaster on :5433.',
    enterpriseValue:
      'Surfaces PostgreSQL 18 checkpoint, initdb, extension preload, and SQL error logs in real time.',
    gcpApis: 'GET /api/project/{project}/emulators/ALLOYDB_OMNI/logs',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_OPEN_ALLOYDB_STUDIO: {
    badge: 'CROSS-STUDIO BRIDGE · /alloydb/sql-omni',
    title: 'Open AlloyDB Mastery Studio Paired with Local 127.0.0.1:5433 Engine',
    whatItDoes:
      'Navigates to AlloyDB Mastery Studio (/alloydb/sql-omni), which automatically detects your running 127.0.0.1:5433 PostgreSQL 18 / Omni engine for dual-engine NL2SQL, DDL compatibility X-Ray, and Cloud Express comparison.',
    enterpriseValue:
      'Bridges local $0.00/hr PG 18 schema prototyping directly into Cloud AlloyDB Express deployment and TCO planning.',
    gcpApis: 'AlloyDB Mastery Studio -> /alloydb/sql-omni (127.0.0.1:5433 DSN)',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_OPEN_ALLOYDB_STUDIO_WB: {
    badge: 'CROSS-STUDIO BRIDGE · /alloydb/sql-omni',
    title: 'Open Full AlloyDB Mastery & Express Studio (/alloydb/sql-omni)',
    whatItDoes:
      'Opens AlloyDB Mastery Studio pre-focused on Pillar 6 (Live Wire-Protocol psql Runner & Omni Control Plane), pre-pointed at postgres://postgres:localdevpass@127.0.0.1:5433/postgres.',
    enterpriseValue:
      'Lets you run Gemini 4 NL2SQL, SCaNN vector benchmarks, and pglogical migration checks against your local PG 18 database.',
    gcpApis: 'AlloyDB Mastery Studio -> /alloydb/sql-omni',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_SAVE_FS_RULES: {
    badge: 'BIND LOCAL FIRESTORE.RULES',
    title: 'Save & Hot-Restart Local Firestore Emulator with --rules=firestore.rules',
    whatItDoes:
      'Writes your custom Firestore Security Rules to /tmp/cloudpulse-emulators/firestore-{project}/firestore.rules and hot-restarts the local Firestore emulator with --rules bound.',
    enterpriseValue:
      'Enforces real production security rules on 127.0.0.1:8086 so you can verify tenant isolation before running firebase-rules-deploy.',
    gcpApis: 'POST /api/project/{project}/emulators/workbench (FIRESTORE · SAVE_RULES_FILE)',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_CLEAR_FS_RULES: {
    badge: 'RESET TO OPEN DEV RULES',
    title: 'Clear Custom firestore.rules Override on Local Firestore Emulator',
    whatItDoes:
      'Removes the staged custom firestore.rules file and restarts the local Firestore emulator in default open development mode.',
    enterpriseValue:
      'Quickly returns local Firestore to unrestricted prototyping mode when testing backend-only flows.',
    gcpApis: 'POST /api/project/{project}/emulators/workbench (FIRESTORE · SAVE_RULES_FILE)',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_FS_RULES_TPL_OPEN_DEV: {
    badge: 'RULES TEMPLATE · OPEN DEV',
    title: 'Load Open Local Sandbox Template (allow read, write: if true)',
    whatItDoes:
      'Populates the Firestore rules editor with a permissive local-only development ruleset allowing all reads and writes on 127.0.0.1.',
    enterpriseValue:
      'Useful as a baseline to confirm the Zero-Trust JWT Attacker Matrix flags OPEN_ACCESS_WARNING when rules are unlocked.',
    gcpApis: 'Firestore Rules v2 Template (Local Sandbox)',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_FS_RULES_TPL_AUTH_ONLY: {
    badge: 'RULES TEMPLATE · AUTHENTICATED USERS',
    title: 'Load Signed-In Users Only Template (request.auth != null)',
    whatItDoes:
      'Loads a Firestore v2 ruleset requiring a valid Firebase Auth JWT (request.auth != null) for all document reads and writes while blocking anonymous callers.',
    enterpriseValue:
      'Blocks unauthenticated anonymous writes (HTTP 403) while permitting any signed-in user token.',
    gcpApis: 'Firestore Rules v2 Template (Authenticated Guard)',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_FS_RULES_TPL_OWNER_UID: {
    badge: 'RULES TEMPLATE · STRICT TENANT ISOLATION',
    title: 'Load Per-User Tenant Ownership Template (/users/{uid} -> request.auth.uid == uid)',
    whatItDoes:
      'Loads a Zero-Trust multi-tenant Firestore v2 ruleset where each user can read and write only their own /users/{uid} document subtree.',
    enterpriseValue:
      'Passes the 4-Actor Zero-Trust JWT Matrix with ZERO_TRUST_TENANT_ISOLATED (Alice 200 ALLOWED, Mallory 403 DENIED, Anonymous 403 DENIED).',
    gcpApis: 'Firestore Rules v2 Template (UID Tenant Isolation)',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_FS_RULES_TPL_ZERO_TRUST_READONLY: {
    badge: 'RULES TEMPLATE · LOCKED DENY-ALL',
    title: 'Load Zero-Trust Default-Deny Template (allow read, write: if false)',
    whatItDoes:
      'Loads a locked Firestore v2 ruleset that denies all client SDK reads and writes while still allowing backend Admin SDK (Bearer owner) operations.',
    enterpriseValue:
      'Ideal for server-only Firestore collections accessed exclusively by Cloud Run backend services.',
    gcpApis: 'Firestore Rules v2 Template (Admin-Only Zero-Trust)',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_SPANNER_TPL_GRAPH_DDL: {
    badge: 'SPANNER SQL · INTERLEAVED GRAPH TABLES',
    title: 'Load Spanner FinAccount & Interleaved FinTransfer DDL Template',
    whatItDoes:
      'Stages GoogleSQL CREATE TABLE DDL for FinAccount and child table FinTransfer using INTERLEAVE IN PARENT FinAccount ON DELETE CASCADE.',
    enterpriseValue:
      'Demonstrates Spanner physical parent-child co-location for sub-millisecond join and graph traversal locality.',
    gcpApis: 'Local Spanner REST :9020 (updateDatabaseDdl · GOOGLE_STANDARD_SQL)',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_SPANNER_TPL_SEED_DATA: {
    badge: 'SPANNER SQL · DML TRANSACTION SEED',
    title: 'Load Sample FinAccount DML INSERT Statement',
    whatItDoes:
      'Stages a GoogleSQL INSERT statement seeding Treasury Vault and Edge Gateway account rows inside a read-write Spanner transaction.',
    enterpriseValue:
      'Populates test vertices in milliseconds so you can query relational tables or Spanner Graph topologies.',
    gcpApis: 'Local Spanner REST :9020 (beginTransaction + executeSql + commit)',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_SPANNER_TPL_PROP_GRAPH: {
    badge: 'SPANNER GRAPH · PROPERTY GRAPH DDL',
    title: 'Load Spanner Graph CREATE OR REPLACE PROPERTY GRAPH FinGraph DDL',
    whatItDoes:
      'Stages SDK 595 Spanner Graph DDL defining NODE TABLES (FinAccount) and EDGE TABLES (FinTransfer) over existing relational tables with zero data duplication.',
    enterpriseValue:
      'Tests ISO GQL property graph schema definitions locally on 127.0.0.1:9020 before provisioning Cloud Spanner.',
    gcpApis: 'Local Spanner REST :9020 (CREATE PROPERTY GRAPH)',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_SPANNER_TPL_QUERY_ACCOUNTS: {
    badge: 'SPANNER SQL · SELECT QUERY',
    title: 'Load Spanner FinAccount SELECT Verification Query',
    whatItDoes:
      'Stages SELECT id, owner, risk_tier FROM FinAccount ORDER BY id to inspect committed rows from your local Spanner database.',
    enterpriseValue:
      'Verifies strong-consistency SQL reads against your local Spanner session.',
    gcpApis: 'Local Spanner REST :9020 (sessions:executeSql)',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_SPANNER_TPL_PG_DDL: {
    badge: 'SPANNER PG · INTERLEAVED TABLES DDL',
    title: 'Load Spanner PostgreSQL-Dialect Create Tables DDL Template',
    whatItDoes:
      'Stages PostgreSQL-dialect CREATE TABLE IF NOT EXISTS DDL for fin_account and interleaved fin_transfer on local Cloud Spanner.',
    enterpriseValue:
      'Lets PostgreSQL-interface Spanner databases create schemas cleanly without GoogleSQL syntax errors.',
    gcpApis: 'Local Spanner REST :9020 (updateDatabaseDdl · POSTGRESQL)',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_SPANNER_TPL_PG_SEED: {
    badge: 'SPANNER PG · INSERT & SELECT',
    title: 'Load Spanner PostgreSQL-Dialect Seed & Verification Query',
    whatItDoes:
      'Stages an idempotent PostgreSQL INSERT ... ON CONFLICT DO NOTHING followed by SELECT to seed and inspect fin_account rows.',
    enterpriseValue:
      'Validates multi-statement DML + query execution against a local Spanner PostgreSQL database.',
    gcpApis: 'Local Spanner REST :9020 (beginTransaction + executeSql + commit)',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_SPANNER_TPL_PG_CATALOG: {
    badge: 'SPANNER PG · INFORMATION_SCHEMA',
    title: 'Load Spanner PostgreSQL-Dialect Catalog Introspection Query',
    whatItDoes:
      'Switches dialect to POSTGRESQL and stages a query against information_schema.tables for Spanner PG-interface databases.',
    enterpriseValue:
      'Validates PostgreSQL-dialect compatibility on local Cloud Spanner.',
    gcpApis: 'Local Spanner REST :9020 (databaseDialect=POSTGRESQL)',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_INSTALL_CBT: {
    badge: 'INSTALL OFFICIAL CBT CLI',
    title: 'Install Official Cloud Bigtable cbt CLI Binary via gcloud',
    whatItDoes:
      'Runs gcloud components install cbt --quiet after confirmation (or provides the exact google-cloud-cli-cbt apt command) to unlock interactive Bigtable table, column-family, and cell CRUD.',
    enterpriseValue:
      'Upgrades local Bigtable from raw gRPC socket mode to full row-level read/write inspection.',
    gcpApis: 'POST /api/project/{project}/emulators/install-component ({ componentId: "cbt" })',
    safetyMode: 'LIVE_MUTATION',
  },
  EMU_BTN_BT_CREATE_TABLE: {
    badge: 'BIGTABLE CBT · CREATE TABLE & FAMILY',
    title: 'Create Table & Column Family on Local Bigtable Emulator (:8089)',
    whatItDoes:
      'Executes cbt createtable and cbt createfamily against BIGTABLE_EMULATOR_HOST=127.0.0.1:8089 for your specified table and column family.',
    enterpriseValue:
      'Prototypes wide-column Bigtable schemas and column families locally at $0.00/hr (saving $0.65/hr vs a live dev node).',
    gcpApis: 'POST /api/project/{project}/emulators/workbench (BIGTABLE · CREATE_TABLE_WITH_FAMILY)',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_BT_LIST_TABLES: {
    badge: 'BIGTABLE CBT · LIST TABLES',
    title: 'List All Tables & Column Families in Local Bigtable Emulator',
    whatItDoes:
      'Runs cbt ls against BIGTABLE_EMULATOR_HOST=127.0.0.1:8089 to enumerate all local wide-column tables and their column families.',
    enterpriseValue:
      'Confirms local Bigtable schema state and mirrored Cloud Bigtable tables in milliseconds.',
    gcpApis: 'POST /api/project/{project}/emulators/workbench (BIGTABLE · LIST_TABLES)',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_BT_SCAN_TABLE: {
    badge: 'BIGTABLE CBT · SCAN TABLE ROWS',
    title: 'Read & Decode Wide-Column Rows from Selected Local Bigtable Table',
    whatItDoes:
      'Focuses this table and executes cbt read count=25 against 127.0.0.1:8089, parsing row keys, column qualifiers, values, and microsecond cell timestamps.',
    enterpriseValue:
      'Lets you visually inspect wide-column row-key design and cell versions without writing Java/Go scanner boilerplate.',
    gcpApis: 'POST /api/project/{project}/emulators/workbench (BIGTABLE · READ_ROWS)',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_BT_DELETE_TABLE: {
    badge: 'DELETE LOCAL BIGTABLE TABLE',
    title: 'Delete Table from Local Bigtable Emulator on 127.0.0.1',
    whatItDoes:
      'Executes cbt deletetable against BIGTABLE_EMULATOR_HOST=127.0.0.1:8089 after Gatekeeper confirmation while leaving live Cloud Bigtable instances untouched.',
    enterpriseValue:
      'Cleans up obsolete local wide-column test tables cleanly.',
    gcpApis: 'POST /api/project/{project}/emulators/workbench (BIGTABLE · DELETE_TABLE)',
    safetyMode: 'LIVE_MUTATION',
  },
  EMU_BTN_BT_PUT_CELL: {
    badge: 'BIGTABLE CBT · WRITE CELL',
    title: 'Write Row Key & Column-Family Cell to Local Bigtable Emulator',
    whatItDoes:
      'Executes cbt set <table> <rowKey> <family>:<column>=<value> against BIGTABLE_EMULATOR_HOST=127.0.0.1:8089.',
    enterpriseValue:
      'Seeds time-series or IoT row-key patterns locally to test prefix scans.',
    gcpApis: 'POST /api/project/{project}/emulators/workbench (BIGTABLE · PUT_CELL)',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_BT_READ_ROWS: {
    badge: 'BIGTABLE CBT · PREFIX SCAN',
    title: 'Scan Rows (with Optional Row-Key Prefix Filter) from Local Bigtable',
    whatItDoes:
      'Executes cbt read <table> [prefix=...] against 127.0.0.1:8089 and displays structured row keys, column families, values, and timestamps.',
    enterpriseValue:
      'Validates tall-and-narrow Bigtable row-key prefix design for range scan efficiency.',
    gcpApis: 'POST /api/project/{project}/emulators/workbench (BIGTABLE · READ_ROWS)',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_OMNI_INTROSPECT: {
    badge: 'PG 18 CATALOG INTROSPECTION',
    title: 'Introspect Live PostgreSQL 18 Version, Extensions & Schemas via /usr/bin/psql',
    whatItDoes:
      'Queries server_version, pg_extension, pg_available_extensions, and information_schema.tables over 127.0.0.1:5433 using /usr/bin/psql --csv.',
    enterpriseValue:
      'Verifies active PostgreSQL 18 extensions (pg_stat_statements, vector, pg_trgm, pgcrypto) and user tables in one click.',
    gcpApis: 'POST /api/project/{project}/emulators/workbench (ALLOYDB_OMNI · INTROSPECT_OMNI)',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_COPY_OMNI_PSQL: {
    badge: 'COPY PSQL CLI ONE-LINER',
    title: 'Copy Direct /usr/bin/psql Wire-Protocol Connection Command',
    whatItDoes:
      'Copies PGPASSWORD=... psql -h 127.0.0.1 -p 5433 -U postgres -d postgres to your clipboard so you can connect directly from any terminal or IDE.',
    enterpriseValue:
      'Zero friction connecting external migration tools (Flyway, Prisma, Drizzle, psql) to your local PG 18 twin.',
    gcpApis: '/usr/bin/psql -> 127.0.0.1:5433',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_OMNI_EXEC_PSQL: {
    badge: 'EXECUTE LIVE PSQL QUERY',
    title: 'Execute PostgreSQL 18 SQL, DDL or EXPLAIN (ANALYZE, BUFFERS) via /usr/bin/psql',
    whatItDoes:
      'Runs your SQL statement directly against 127.0.0.1:5433 using /usr/bin/psql -v ON_ERROR_STOP=1 --csv (with Gatekeeper protection on DROP/TRUNCATE) and renders structured columns and rows.',
    enterpriseValue:
      'Tests real PostgreSQL 18 queries, uuidv7() keys, indexes, and buffer plans locally at $0.00/hr.',
    gcpApis: 'POST /api/project/{project}/emulators/workbench (ALLOYDB_OMNI · EXECUTE_PSQL)',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_OMNI_TOP_QUERIES: {
    badge: 'PG_STAT_STATEMENTS PROFILER',
    title: 'Inspect Top Slowest & Most Frequent SQL Queries (pg_stat_statements)',
    whatItDoes:
      'Queries pg_stat_statements on 127.0.0.1:5433 to rank your local SQL workload by total execution time (ms), mean latency (ms), call count, and rows returned.',
    enterpriseValue:
      'Spots N+1 ORM loops and high-latency queries locally before deploying to Cloud AlloyDB Express.',
    gcpApis: 'POST /api/project/{project}/emulators/workbench (ALLOYDB_OMNI · TOP_QUERIES_OMNI)',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_OMNI_PG_DUMP: {
    badge: 'PORTABLE PG_DUMP DDL SNAPSHOT',
    title: 'Extract Clean PostgreSQL 18 Schema DDL via /usr/bin/pg_dump',
    whatItDoes:
      'Executes pg_dump --schema-only --no-owner --no-privileges against 127.0.0.1:5433 to extract portable CREATE TABLE, INDEX, and EXTENSION statements.',
    enterpriseValue:
      'Produces clean DDL ready to commit to Git migrations or apply directly to Cloud AlloyDB Express.',
    gcpApis: 'POST /api/project/{project}/emulators/workbench (ALLOYDB_OMNI · EXPORT_PG_DUMP)',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_COPY_PGDUMP: {
    badge: 'COPY PORTABLE PG 18 DDL',
    title: 'Copy Extracted pg_dump Schema Snapshot to Clipboard',
    whatItDoes:
      'Copies the clean, owner-free PostgreSQL 18 DDL extracted by pg_dump directly to your clipboard.',
    enterpriseValue:
      'Ready to paste straight into AlloyDB Mastery Studio (/alloydb/sql-omni) or sql/migrations/.',
    gcpApis: '/usr/bin/pg_dump --schema-only',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_OMNI_TPL_UUIDV7_EXTENSIONS: {
    badge: 'PG 18 TEMPLATE · UUIDV7()',
    title: 'Load PostgreSQL 18 Native Time-Ordered uuidv7() & Extension Check',
    whatItDoes:
      'Stages a query calling PostgreSQL 18’s built-in RFC 9562 time-ordered uuidv7() generator alongside server_version and active extensions.',
    enterpriseValue:
      'Eliminates B-tree index page fragmentation caused by random UUIDv4 primary keys without needing external extensions.',
    gcpApis: 'PostgreSQL 18 Built-in uuidv7() -> 127.0.0.1:5433',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_OMNI_TPL_VECTOR_SEARCH: {
    badge: 'PG 18 TEMPLATE · COSINE SIMILARITY',
    title: 'Load Zero-Dependency PostgreSQL 18 Cosine Vector Similarity Search',
    whatItDoes:
      'Creates a local vector table keyed by uuidv7(), inserts 4 sample embeddings, and computes exact normalized cosine similarity in pure PostgreSQL 18 SQL.',
    enterpriseValue:
      'Runs out of the box on both Zero-Daemon Native PostgreSQL 18 and AlloyDB Omni containers.',
    gcpApis: 'PostgreSQL 18 Vector Math -> 127.0.0.1:5433',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_OMNI_TPL_COLUMNAR_SETTINGS: {
    badge: 'PG 18 TEMPLATE · GUC FLAGS',
    title: 'Load PostgreSQL 18, pg_stat_statements & Columnar Engine GUC Inspector',
    whatItDoes:
      'Stages a query against pg_settings to inspect shared_buffers, work_mem, max_connections, pg_stat_statements, and AlloyDB columnar flags.',
    enterpriseValue:
      'Audits memory and query-planner configuration on your local PG 18 instance.',
    gcpApis: 'pg_settings -> 127.0.0.1:5433',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_OMNI_TPL_EXPLAIN_BUFFERS: {
    badge: 'PG 18 TEMPLATE · EXPLAIN BUFFERS',
    title: 'Load EXPLAIN (ANALYZE, BUFFERS) Execution Plan Template',
    whatItDoes:
      'Stages an EXPLAIN (ANALYZE, BUFFERS) query generating 250 uuidv7() rows so you can inspect actual execution milliseconds and shared buffer hits.',
    enterpriseValue:
      'Verifies query planner costs and buffer cache efficiency locally.',
    gcpApis: 'PostgreSQL 18 EXPLAIN (ANALYZE, BUFFERS)',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_OMNI_TPL_OMNI_SCANN_DDL: {
    badge: 'OMNI CONTAINER · PGVECTOR & SCANN',
    title: 'Load google/alloydbomni Container pgvector (<=>) Similarity Template',
    whatItDoes:
      'Stages CREATE EXTENSION vector and cosine distance (<=>) nearest-neighbor search for use when running the google/alloydbomni:18.4.0 container image.',
    enterpriseValue:
      'Tests exact pgvector / AlloyDB SCaNN operator syntax locally.',
    gcpApis: 'google/alloydbomni:18.4.0 (vector / alloydb_scann)',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_OMNI_ENABLE_EXT: {
    badge: 'ENABLE PG 18 EXTENSION',
    title: 'Stage CREATE EXTENSION IF NOT EXISTS for Selected PostgreSQL 18 Module',
    whatItDoes:
      'Populates the SQL runner with CREATE EXTENSION IF NOT EXISTS for this installed host PostgreSQL 18 module so you can activate it in one click.',
    enterpriseValue:
      'Enables pg_trgm, pgcrypto, hstore, ltree, cube, or uuid-ossp without typing DDL by hand.',
    gcpApis: 'PostgreSQL 18 pg_available_extensions',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_REFRESH_HARNESS: {
    badge: 'REGENERATE CI TEST HARNESS',
    title: 'Regenerate Project-Scoped CI Integration Suites from Active Fleet Ports',
    whatItDoes:
      'Re-queries live local emulator port bindings and project metadata to refresh the Node.js, Python pytest, and GitHub Actions YAML harnesses.',
    enterpriseValue:
      'Keeps generated CI test code synchronized if you customized any local emulator port.',
    gcpApis: 'GET /api/project/{project}/emulators/test-harness',
    safetyMode: 'READ_ONLY',
  },
  EMU_HARNESS_nodeTestEsm: {
    badge: 'CI HARNESS · NODE.JS ESM',
    title: 'Preview Zero-Dependency Node.js (node --test + pg) Integration Suite',
    whatItDoes:
      'Displays a runnable gcp-local-emulators.test.mjs suite testing Pub/Sub publish/pull, Firestore document upsert, and PostgreSQL 18 uuidv7() over 127.0.0.1.',
    enterpriseValue:
      'Runs directly with node --test in Node 22+ with zero Jest/Mocha config overhead.',
    gcpApis: 'node:test · PUBSUB_EMULATOR_HOST · FIRESTORE_EMULATOR_HOST · DATABASE_URL',
    safetyMode: 'READ_ONLY',
  },
  EMU_HARNESS_pytestSuite: {
    badge: 'CI HARNESS · PYTHON PYTEST',
    title: 'Preview Python (pytest + psycopg) Local Emulator Integration Suite',
    whatItDoes:
      'Displays a runnable test_gcp_local_emulators.py suite verifying local Firestore REST writes and PostgreSQL 18 uuidv7() SQL execution.',
    enterpriseValue:
      'Drops straight into Python FastAPI, Django, or Data Engineering repositories.',
    gcpApis: 'pytest · psycopg · FIRESTORE_EMULATOR_HOST · DATABASE_URL',
    safetyMode: 'READ_ONLY',
  },
  EMU_HARNESS_githubActionsYaml: {
    badge: 'CI HARNESS · GITHUB ACTIONS',
    title: 'Preview .github/workflows/gcp-local-emulators.yml ($0.00 Cloud-Bill CI)',
    whatItDoes:
      'Generates a complete GitHub Actions workflow pairing google/alloydbomni:18.4.0 and Spanner service containers with Java 25 gcloud emulators on ubuntu-latest.',
    enterpriseValue:
      'Runs full pull-request GCP integration tests in GitHub Actions with $0.00 Google Cloud spend and zero cloud credentials required.',
    gcpApis: 'GitHub Actions Service Containers + gcloud beta emulators',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_COPY_HARNESS: {
    badge: 'COPY CI HARNESS FILE',
    title: 'Copy Selected CI Integration Test Suite to Clipboard',
    whatItDoes:
      'Copies the active Node.js test file, Python pytest file, or GitHub Actions workflow YAML directly to your clipboard.',
    enterpriseValue:
      'Ready to paste straight into your repository’s test/ or .github/workflows/ folder.',
    gcpApis: 'GET /api/project/{project}/emulators/test-harness',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_DOWNLOAD_HARNESS: {
    badge: 'DOWNLOAD CI HARNESS FILE',
    title: 'Download Ready-to-Run Integration Test or GitHub Actions File',
    whatItDoes:
      'Downloads gcp-local-emulators.test.mjs, test_gcp_local_emulators.py, or gcp-local-emulators.yml directly to your workstation.',
    enterpriseValue:
      'Commits clean, project-wired local emulator CI tests into Git in seconds.',
    gcpApis: 'Local Browser File Download',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_SHELL_ENV_BUNDLE: {
    badge: 'EXPORT TO CLOUD SHELL',
    title: 'Send export *_EMULATOR_HOST & DATABASE_URL Bundle to Embedded Shell',
    whatItDoes:
      'Injects the project-scoped Bash export commands for all 6 local engines directly into CloudPulse’s terminal runner.',
    enterpriseValue:
      'Wires interactive CLI sessions to your active 127.0.0.1 ports in one click.',
    gcpApis: 'PUBSUB/FIRESTORE/DATASTORE/SPANNER/BIGTABLE_EMULATOR_HOST + DATABASE_URL',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_JUMP_CLOUD_PUBSUB: {
    badge: 'CROSS-STUDIO BRIDGE · /functions',
    title: 'Open Live Cloud Functions Gen2, Eventarc & Pub/Sub Studio',
    whatItDoes:
      'Navigates to Cloud Functions & Eventarc Studio (/functions) to compare your local 127.0.0.1 Pub/Sub topology against live production triggers and DLQs.',
    enterpriseValue:
      'Moves seamlessly from local $0.00 event prototyping to live Eventarc & Cloud Run deployment.',
    gcpApis: 'eventarc.googleapis.com/v1 · pubsub.googleapis.com/v1',
    safetyMode: 'READ_ONLY',
  },
  // Local Emulator Checkboxes, Selectors & Runtime Badges
  EMU_OPT_PERSIST_DISK: {
    badge: 'LOCAL DISK PERSISTENCE',
    title: 'Persist Local Emulator State Across Stops & Restarts',
    whatItDoes:
      'Saves local emulator data under /tmp/cloudpulse-emulators/<engine>-{project} across process stops and restarts instead of starting with an empty in-memory slate.',
    enterpriseValue:
      'Preserves seeded topics, documents, entities, and PostgreSQL 18 tables across test sessions until you explicitly click Reset Emulator State.',
    gcpApis: '/tmp/cloudpulse-emulators/ Local Disk Snapshot',
    safetyMode: 'READ_ONLY',
  },
  EMU_OPT_IN_MEMORY_BADGE: {
    badge: 'EPHEMERAL IN-MEMORY ENGINE',
    title: 'Official In-Memory Local Engine Architecture ($0.00/hr)',
    whatItDoes:
      'Google’s official Cloud Spanner and Cloud Bigtable emulators execute 100% in workstation RAM for sub-millisecond transaction and wide-column speed, resetting cleanly on process exit.',
    enterpriseValue:
      'Use "Clone Cloud Schema to Local Emulator" or the built-in SQL/cbt Workbench templates to re-seed schemas in <200ms after boot.',
    gcpApis: 'cloud-spanner-emulator · cbtemulator (In-Memory RAM)',
    safetyMode: 'READ_ONLY',
  },
  EMU_OPT_SPANNER_FAULT_INJECTION: {
    badge: 'SPANNER CHAOS TESTING · SDK 595',
    title: 'Toggle Spanner Transaction Abort Chaos (--enable-fault-injection)',
    whatItDoes:
      'Passes --enable-fault-injection=true when launching the local Cloud Spanner emulator so it randomly injects synthetic ABORTED transaction conflicts during read-write commits.',
    enterpriseValue:
      'Proves your application’s Spanner transaction retry-loop logic handles transient multi-region lock contention gracefully before production.',
    gcpApis: 'gcloud beta emulators spanner start --enable-fault-injection=true',
    safetyMode: 'READ_ONLY',
  },
  EMU_OPT_FIRESTORE_EDITION: {
    badge: 'FIRESTORE EDITION · SDK 595',
    title: 'Switch Local Firestore Emulator Between Standard & Enterprise Edition',
    whatItDoes:
      'Configures whether gcloud beta emulators firestore start runs in default Standard mode or passes --edition=enterprise (Google Cloud SDK 595.0.0 Enterprise compatibility).',
    enterpriseValue:
      'Tests Firestore Enterprise database behavior locally on 127.0.0.1:8086 without provisioning a cloud database.',
    gcpApis: 'gcloud beta emulators firestore start [--edition=enterprise]',
    safetyMode: 'READ_ONLY',
  },
  EMU_OPT_CBT_STATUS_BADGE: {
    badge: 'BIGTABLE CBT CLI READINESS',
    title: 'Official Cloud Bigtable cbt CLI Binary Detection',
    whatItDoes:
      'Indicates whether Google’s official cbt CLI binary is installed on your host to drive interactive table creation, column families, cell writes, and prefix scans against 127.0.0.1:8089.',
    enterpriseValue:
      'If marked Optional, click "Open Workbench -> Install cbt CLI" to unlock full row-level Bigtable CRUD.',
    gcpApis: 'BIGTABLE_EMULATOR_HOST=127.0.0.1:8089 · cbt CLI',
    safetyMode: 'READ_ONLY',
  },
  EMU_OPT_PSQL_STATUS_BADGE: {
    badge: 'POSTGRESQL WIRE CLIENT READINESS',
    title: 'Local /usr/bin/psql Wire-Protocol Client Detection',
    whatItDoes:
      'Confirms your workstation’s native /usr/bin/psql binary version used for SELECT 1 startup verification, catalog introspection, and CSV SQL execution on 127.0.0.1:5433.',
    enterpriseValue:
      'Executes real PostgreSQL 18 wire-protocol queries with zero Node/ORM driver translation layers.',
    gcpApis: '/usr/bin/psql --csv -> 127.0.0.1:5433',
    safetyMode: 'READ_ONLY',
  },
  EMU_OPT_RUNTIME_MODE: {
    badge: 'LOCAL EXECUTION RUNTIME',
    title: 'Select Local Emulator Process or Container Runtime Mode',
    whatItDoes:
      'Chooses how this local engine runs on 127.0.0.1—native Google Cloud SDK / Host PostgreSQL 18 process mode vs isolated Docker / Podman container image.',
    enterpriseValue:
      'Lets you run all 6 engines natively on laptops and CI runners without Docker, or switch to official container images whenever a daemon is active.',
    gcpApis: 'gcloud beta emulators · Native PostgreSQL 18 · Docker / Podman',
    safetyMode: 'READ_ONLY',
  },
  EMU_OPT_OMNI_IMAGE_TAG: {
    badge: 'POSTGRESQL / OMNI TRACK',
    title: 'Active PostgreSQL 18 Binary or google/alloydbomni Image Tag',
    whatItDoes:
      'Displays the detected Zero-Daemon Host PostgreSQL 18 binary (in NATIVE_PG18 mode) or selects the google/alloydbomni container tag (18.4.0, 17.10.0, 16.14.0, latest) with live local Docker image cache size.',
    enterpriseValue:
      'Auto-selects your locally cached google/alloydbomni image for instant 3-second container startup while letting you switch tracks on demand.',
    gcpApis: 'docker images · google/alloydbomni (SCaNN + pgvector + Columnar)',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_PULL_IMAGE: {
    badge: 'OFFICIAL CONTAINER IMAGE PULL',
    title: 'Pre-Pull Official Google Emulator / AlloyDB Omni Container Image',
    whatItDoes:
      'Executes docker/podman pull via POST /api/project/:projectId/emulators/pull-image for the selected engine (gcr.io/cloud-spanner-emulator/emulator:latest, google/alloydbomni:<tag>, or the shared 4-in-1 gcr.io/google.com/cloudsdktool/google-cloud-cli:emulators image).',
    enterpriseValue:
      'Pre-fetches large container images once into local Docker cache so container startup succeeds in <3 seconds without hitting startup timeouts.',
    gcpApis: 'POST /api/project/{project}/emulators/pull-image (docker pull)',
    safetyMode: 'READ_ONLY',
  },
  EMU_OPT_DOCKER_CACHE_BADGE: {
    badge: 'LOCAL DOCKER CACHE STATUS',
    title: 'Local Container Image Cache & Size Verification',
    whatItDoes:
      'Inspects local docker/podman images in real time to verify whether this emulator’s official Google container image is already cached on disk (showing exact GB/MB size) or needs a 1-time pull.',
    enterpriseValue:
      'Eliminates surprise multi-gigabyte background downloads and clearly distinguishes standalone DB images (Spanner, AlloyDB Omni) from Google’s shared 4-in-1 SDK image.',
    gcpApis: 'docker images --format "{{.Repository}}:{{.Tag}}|{{.Size}}"',
    safetyMode: 'READ_ONLY',
  },
  EMU_BTN_TOGGLE_RUNTIME_GUIDE: {
    badge: 'DUAL-RUNTIME ARCHITECTURE',
    title: 'Toggle Native Host Process vs Official Docker Container Matrix',
    whatItDoes:
      'Shows or hides the 3-Track Local Emulator Runtime Architecture Guide explaining Native SDK/PG18 processes (<1s), Standalone Google DB containers (Spanner & AlloyDB Omni), and the Shared 4-in-1 Cloud SDK container (Pub/Sub, Firestore, Datastore, Bigtable).',
    enterpriseValue:
      'Demystifies Google Cloud’s local emulator packaging tracks in one glance—information scattered across half a dozen separate Google docs.',
    gcpApis: 'gcloud beta emulators · cloud-spanner-emulator · google/alloydbomni · google-cloud-cli:emulators',
    safetyMode: 'READ_ONLY',
  },
  EMU_PANEL_RUNTIME_ARCHITECTURE_GUIDE: {
    badge: '3-TRACK RUNTIME EXPLAINER',
    title: '3-Track Local Emulator Architecture: Native Process vs Official Containers',
    whatItDoes:
      'Compares Track 1 (Native Host Process via gcloud / PostgreSQL 18), Track 2 (Standalone Google DB Containers for Spanner & AlloyDB Omni SCaNN), and Track 3 (Shared 4-in-1 google-cloud-cli:emulators Container for Pub/Sub, Firestore, Datastore & Bigtable).',
    enterpriseValue:
      'Helps engineers pick sub-second native execution when host dependencies exist or zero-dependency isolated containers when they want hermetic parity.',
    gcpApis: '127.0.0.1 Loopback Parity (*_EMULATOR_HOST & ALLOYDB_OMNI_DATABASE_URL)',
    safetyMode: 'READ_ONLY',
  },
  EMU_OPT_PORT_INPUT: {
    badge: '127.0.0.1 LOOPBACK PORT',
    title: 'Configure Localhost TCP Listener Port (1024–65535)',
    whatItDoes:
      'Sets the 127.0.0.1 TCP port bound when starting this local engine—and immediately updates Probe TCP Port, Workbench requests, and exported *_EMULATOR_HOST / DATABASE_URL snippets.',
    enterpriseValue:
      'Avoids local port collisions and lets you point Workbench at an externally started emulator or local Postgres port.',
    gcpApis: '127.0.0.1:<port> Loopback Binding',
    safetyMode: 'READ_ONLY',
  },
  EMU_OPT_SPANNER_REST_PORT: {
    badge: 'SPANNER HTTP REST GATEWAY PORT',
    title: 'Configure Local Cloud Spanner HTTP/JSON REST Gateway Port (Default :9020)',
    whatItDoes:
      'Sets the --rest-port bound alongside Spanner’s gRPC port (:9010) so REST v1 DDL, sessions, and SQL transactions can execute over HTTP.',
    enterpriseValue:
      'Keeps gRPC client SDKs (:9010) and CloudPulse’s zero-dependency HTTP SQL Workbench (:9020) active simultaneously.',
    gcpApis: 'gcloud beta emulators spanner start --rest-port=9020',
    safetyMode: 'READ_ONLY',
  },
  EMU_OPT_PUBSUB_AUTO_ACK: {
    badge: 'PUB/SUB ACK SEMANTICS',
    title: 'Auto-Acknowledge Pulled Messages (:acknowledge)',
    whatItDoes:
      'When enabled, automatically sends ackIds to subscriptions/{sub}:acknowledge right after pulling so messages are removed from the queue; leave unchecked to test ack-deadline redelivery.',
    enterpriseValue:
      'Lets you test both normal consumer consumption and at-least-once retry / dead-letter redelivery behavior.',
    gcpApis: 'POST http://127.0.0.1:8085/v1/projects/{project}/subscriptions/{sub}:acknowledge',
    safetyMode: 'READ_ONLY',
  },
  EMU_OPT_SPANNER_DIALECT: {
    badge: 'SPANNER SQL DIALECT · SDK 595',
    title: 'Choose Spanner GoogleSQL vs PostgreSQL Interface Dialect',
    whatItDoes:
      'Selects GOOGLE_STANDARD_SQL (supporting INTERLEAVE IN PARENT and Spanner Graph CREATE PROPERTY GRAPH) or POSTGRESQL dialect when bootstrapping a local Spanner database.',
    enterpriseValue:
      'Lets teams validate either native GoogleSQL/GQL workloads or PostgreSQL-portable schemas on local Spanner.',
    gcpApis: 'Local Spanner REST :9020 (databaseDialect)',
    safetyMode: 'READ_ONLY',
  },
  EMU_OPT_PGBENCH_CLIENTS: {
    badge: 'PGBENCH CONCURRENCY (-c)',
    title: 'Configure Concurrent PostgreSQL Client Sessions (4 / 8 / 16)',
    whatItDoes:
      'Sets the -c client connection concurrency passed to /usr/lib/postgresql/18/bin/pgbench during the 2-second loopback stress test.',
    enterpriseValue:
      'Measures how local PostgreSQL 18 TPS and average query latency scale under multi-connection contention.',
    gcpApis: 'pgbench -c <clients> -j <threads> -> 127.0.0.1:5433',
    safetyMode: 'READ_ONLY',
  },
  EMU_OPT_PGBENCH_PROFILE: {
    badge: 'PGBENCH WORKLOAD PROFILE',
    title: 'Switch Between SELECT-Only (-S) & TPC-B Read/Write ACID Mix',
    whatItDoes:
      'Chooses -S (pure primary-key SELECT point lookups testing shared_buffers speed) or full TPC-B (UPDATE/INSERT/SELECT ACID transactions testing WAL fsync & row locking).',
    enterpriseValue:
      'Compares read-heavy cache throughput against write-heavy transactional commit speed on 127.0.0.1:5433.',
    gcpApis: 'pgbench [-S] -T 2 -> 127.0.0.1:5433',
    safetyMode: 'READ_ONLY',
  },
  EMU_OPT_PIPELINE_AUTO_START: {
    badge: 'AUTO-BOOT 6-ENGINE MESH',
    title: 'Automatically Boot Any Stopped Local Engines Before Pipeline Execution',
    whatItDoes:
      'Checks all 6 local sockets (:8085, :5433, :9020, :8086, :8081, :8089) and starts any stopped engines in parallel before firing the correlated 6-stage transaction.',
    enterpriseValue:
      'Guarantees a complete 6/6 end-to-end architecture test in one click even from a cold stopped fleet.',
    gcpApis: 'POST /api/project/{project}/emulators/architecture-pipeline ({ autoStartMissing: true })',
    safetyMode: 'READ_ONLY',
  },
  EMU_OPT_LOGS_AUTO_REFRESH: {
    badge: 'LIVE 3S LOG TAILING',
    title: 'Stream Emulator Stdout/Stderr Ring Buffer Every 3 Seconds',
    whatItDoes:
      'Polls GET /api/project/{project}/emulators/{type}/logs every 3 seconds and auto-scrolls the terminal view as new log lines arrive.',
    enterpriseValue:
      'Provides hands-free live tailing while firing requests from your local microservice or Workbench.',
    gcpApis: 'GET /api/project/{project}/emulators/{type}/logs',
    safetyMode: 'READ_ONLY',
  },
  EMU_PROMOTE_ENGINE_SELECT: {
    badge: 'LOCAL -> CLOUD ENGINE SELECTOR',
    title: 'Choose Local Emulator Engine for Additive Cloud Promotion',
    whatItDoes:
      'Selects Pub/Sub, Spanner, Bigtable, Firestore, Datastore, or AlloyDB Omni to compare your running 127.0.0.1 schema against the active GCP project.',
    enterpriseValue:
      'Lets engineers promote local inner-loop topics, tables, DDL, and indexes to live GCP without manual re-creation.',
    gcpApis: 'POST /api/project/{project}/emulators/promote/plan',
    safetyMode: 'READ_ONLY',
  },
  EMU_PROMOTE_PREVIEW_DIFF: {
    badge: 'READ-ONLY ADDITIVE DIFF',
    title: 'Preview Local -> Cloud Schema Diff Without Mutating GCP',
    whatItDoes:
      'Compares live local emulator topology against your active GCP project and classifies every resource into To Create, Already in Cloud, or Cloud-Only Untouched.',
    enterpriseValue:
      'Prevents accidental drift or destructive changes while generating ready-to-use Terraform HCL and gcloud CLI scripts.',
    gcpApis: 'POST /api/project/{project}/emulators/promote/plan',
    safetyMode: 'READ_ONLY',
  },
  EMU_PROMOTE_TAB_TERRAFORM: {
    badge: 'GITOPS TERRAFORM EXPORT',
    title: 'Inspect Generated Additive Terraform (.tf) HCL',
    whatItDoes:
      'Displays deterministic Google Provider Terraform HCL covering only the additive resources missing from your live GCP project.',
    enterpriseValue:
      'Enables zero-drift PR reviews and Infrastructure-as-Code promotion directly from local emulator experiments.',
    gcpApis: 'Terraform google provider HCL synthesis',
    safetyMode: 'READ_ONLY',
  },
  EMU_PROMOTE_TAB_GCLOUD: {
    badge: 'GCLOUD CLI RUNBOOK',
    title: 'Inspect Generated Additive gcloud CLI (.sh) Script',
    whatItDoes:
      'Displays a copy-ready, idempotent bash script of gcloud commands to create the missing additive resources in your active GCP project.',
    enterpriseValue:
      'Provides an auditable, zero-dependency CLI promotion path for CI pipelines or Cloud Shell.',
    gcpApis: 'gcloud CLI promotion script synthesis',
    safetyMode: 'READ_ONLY',
  },
  EMU_PROMOTE_TAB_APPLY_LIVE: {
    badge: 'LIVE ADDITIVE PROMOTION',
    title: 'Review & Apply Additive Schema Directly to Live GCP',
    whatItDoes:
      'Lists the exact additive resources queued for creation and enables gated one-click promotion directly against Google Cloud REST APIs.',
    enterpriseValue:
      'Accelerates dev-to-cloud schema onboarding while strictly protecting all existing cloud-only resources.',
    gcpApis: 'POST /api/project/{project}/emulators/promote/apply',
    safetyMode: 'MUTATES_GCP',
  },
  EMU_PROMOTE_COPY_HCL: {
    badge: 'COPY TERRAFORM HCL',
    title: 'Copy Generated Additive Terraform HCL to Clipboard',
    whatItDoes:
      'Copies the synthesized Terraform (.tf) resource definitions for missing local-to-cloud schema items to your clipboard.',
    enterpriseValue:
      'Speeds up pasting verified IaC definitions into existing Terraform modules.',
    gcpApis: 'Local Clipboard (Zero Cloud Calls)',
    safetyMode: 'READ_ONLY',
  },
  EMU_PROMOTE_DOWNLOAD_HCL: {
    badge: 'DOWNLOAD TERRAFORM .TF',
    title: 'Download Generated Additive Terraform File (.tf)',
    whatItDoes:
      'Saves the synthesized Terraform HCL as a .tf file named for the selected engine and active GCP project.',
    enterpriseValue:
      'Ready to commit directly into a GitOps repository for terraform plan/apply.',
    gcpApis: 'Local File Download (Zero Cloud Calls)',
    safetyMode: 'READ_ONLY',
  },
  EMU_PROMOTE_COPY_GCLOUD: {
    badge: 'COPY GCLOUD SCRIPT',
    title: 'Copy Generated gcloud CLI Promotion Script to Clipboard',
    whatItDoes:
      'Copies the synthesized additive gcloud CLI bash script to your clipboard for immediate execution in Cloud Shell or terminal.',
    enterpriseValue:
      'Eliminates manual gcloud command typos when promoting emulator resources.',
    gcpApis: 'Local Clipboard (Zero Cloud Calls)',
    safetyMode: 'READ_ONLY',
  },
  EMU_PROMOTE_DOWNLOAD_GCLOUD: {
    badge: 'DOWNLOAD GCLOUD .SH',
    title: 'Download Generated gcloud CLI Promotion Script (.sh)',
    whatItDoes:
      'Saves the synthesized additive gcloud bash script to disk for reproducible team runbooks or CI jobs.',
    enterpriseValue:
      'Creates a versionable promotion artifact without requiring Terraform.',
    gcpApis: 'Local File Download (Zero Cloud Calls)',
    safetyMode: 'READ_ONLY',
  },
  EMU_PROMOTE_APPLY_LIVE: {
    badge: 'GATED LIVE GCP PROMOTION',
    title: 'Promote Additive Local Schema to Live Google Cloud Project',
    whatItDoes:
      'Executes POST /api/project/{project}/emulators/promote/apply (after Mandatory Gatekeeper confirmation) to create only the missing additive resources in live GCP.',
    enterpriseValue:
      'Bridges local $0.00 emulator prototyping to live GCP infrastructure in one audited click with a structured applied/skipped/errors receipt.',
    gcpApis: 'POST /api/project/{project}/emulators/promote/apply',
    safetyMode: 'MUTATES_GCP',
  },
  // Local Emulator DBMS Workbench Shared Controls
  EMU_DBMS_TAB_RESULTS: {
    badge: 'TABULAR RESULTS GRID',
    title: 'View Local Emulator Query & Scan Results as a Data Grid',
    whatItDoes:
      'Switches the DBMS output pane to a sortable tabular grid displaying columns, row counts, and execution latency from your local 127.0.0.1 emulator.',
    enterpriseValue:
      'Accelerates local schema and fixture verification with spreadsheet-style inspection at $0.00 cost.',
    gcpApis: 'Local DBMS Workbench UI (Zero Cloud Calls)',
    safetyMode: 'READ_ONLY',
  },
  EMU_DBMS_TAB_JSON: {
    badge: 'RAW JSON PAYLOAD VIEW',
    title: 'Inspect Raw JSON Response Payload from Local Emulator',
    whatItDoes:
      'Displays the formatted JSON response returned by the local emulator API, including nested fields, metadata, and exact wire types.',
    enterpriseValue:
      'Helps debug serialization mismatches and SDK deserialization edge cases before deploying to GCP.',
    gcpApis: 'Local DBMS Workbench UI (Zero Cloud Calls)',
    safetyMode: 'READ_ONLY',
  },
  EMU_DBMS_TAB_DDL: {
    badge: 'SCHEMA & DDL INSPECTOR',
    title: 'Inspect Local Table Schema & Generated DDL Statements',
    whatItDoes:
      'Opens the DDL view showing column definitions, primary keys, indexes, or column families currently active in your local emulator.',
    enterpriseValue:
      'Confirms exact schema structure before exporting migrations or promoting resources to live GCP.',
    gcpApis: 'POST /api/project/{project}/emulators/workbench (Inspect Schema)',
    safetyMode: 'READ_ONLY',
  },
  EMU_DBMS_TAB_HISTORY: {
    badge: 'LOCAL QUERY HISTORY',
    title: 'Browse Recent Local Emulator Queries & Commands',
    whatItDoes:
      'Lists previously executed statements, timestamps, status badges, and row counts from your current local emulator workbench session.',
    enterpriseValue:
      'Lets engineers replay, compare, and audit iterative local queries without retyping SQL or payloads.',
    gcpApis: 'Local Session History (Zero Cloud Calls)',
    safetyMode: 'READ_ONLY',
  },
  EMU_DBMS_COPY_JSON: {
    badge: 'COPY JSON RESULT',
    title: 'Copy Current Result Payload as Pretty-Printed JSON',
    whatItDoes:
      'Copies the active local emulator query result or inspected record payload to your system clipboard as formatted JSON.',
    enterpriseValue:
      'Speeds up pasting live local fixtures into unit tests, API mocks, or bug reports.',
    gcpApis: 'Local Clipboard (Zero Cloud Calls)',
    safetyMode: 'READ_ONLY',
  },
  EMU_DBMS_EXPORT_CSV: {
    badge: 'EXPORT RESULT TO CSV',
    title: 'Download Local Query Results as a CSV File',
    whatItDoes:
      'Serializes the current tabular result set from your local emulator into a standards-compliant .csv download.',
    enterpriseValue:
      'Enables quick offline diffing, QA sharing, and spreadsheet validation of local test datasets.',
    gcpApis: 'Local File Download (Zero Cloud Calls)',
    safetyMode: 'READ_ONLY',
  },
  EMU_DBMS_CLEAR_EDITOR: {
    badge: 'CLEAR WORKBENCH EDITOR',
    title: 'Clear Active Query or Payload Editor Buffer',
    whatItDoes:
      'Resets the current SQL, JSON, or command editor input to an empty state without affecting any data stored in the local emulator.',
    enterpriseValue:
      'Gives you a clean canvas between ad-hoc local experiments with zero risk to persisted test fixtures.',
    gcpApis: 'Local Workbench State (Zero Cloud Calls)',
    safetyMode: 'READ_ONLY',
  },
  EMU_DBMS_HISTORY_LOAD: {
    badge: 'LOAD FROM HISTORY',
    title: 'Load Historical Statement Back into the Editor',
    whatItDoes:
      'Populates the workbench editor with the selected past query or payload so you can inspect or tweak it before running.',
    enterpriseValue:
      'Eliminates repetitive typing when iterating on filters, joins, or mutation payloads locally.',
    gcpApis: 'Local Session History (Zero Cloud Calls)',
    safetyMode: 'READ_ONLY',
  },
  EMU_DBMS_HISTORY_RERUN: {
    badge: 'RE-RUN HISTORICAL QUERY',
    title: 'Execute Historical Statement Immediately Against Local Emulator',
    whatItDoes:
      'Loads and immediately re-executes the selected statement from history against your running 127.0.0.1 emulator.',
    enterpriseValue:
      'Lets you re-verify state changes after a write, schema update, or snapshot restore in one click.',
    gcpApis: 'POST /api/project/{project}/emulators/workbench',
    safetyMode: 'READ_ONLY',
  },
  EMU_DBMS_PREVIEW_TABLE: {
    badge: 'QUICK TABLE PREVIEW',
    title: 'Run Top-Rows SELECT Preview on Selected Local Table',
    whatItDoes:
      'Generates and executes a bounded preview query against the selected local table or collection to display sample rows immediately.',
    enterpriseValue:
      'Provides instant visibility into seeded test data without hand-writing boilerplate SELECT statements.',
    gcpApis: 'POST /api/project/{project}/emulators/workbench',
    safetyMode: 'READ_ONLY',
  },
  EMU_DBMS_STAGE_INSERT: {
    badge: 'STAGE SAMPLE INSERT',
    title: 'Pre-Fill Editor with a Schema-Aware INSERT / Write Template',
    whatItDoes:
      'Inspects the selected table or schema columns and stages a ready-to-edit INSERT or upsert statement in the editor without executing it yet.',
    enterpriseValue:
      'Prevents column-name and type typos while seeding realistic local records.',
    gcpApis: 'Local Schema Template Synthesis (Zero Cloud Calls)',
    safetyMode: 'READ_ONLY',
  },
  EMU_DBMS_CONNECT_CODE: {
    badge: 'CLIENT SDK CONNECT SNIPPETS',
    title: 'Open Ready-to-Run Local Emulator Connection Code & Env Vars',
    whatItDoes:
      'Opens the connection drawer with copy-ready environment variables, CLI flags, and Node/Python/Go SDK snippets pre-pointed at your local 127.0.0.1 emulator port.',
    enterpriseValue:
      'Cuts local microservice wiring time to seconds and prevents accidental writes to live production GCP endpoints.',
    gcpApis: 'Local Connection Snippet Generator (Zero Cloud Calls)',
    safetyMode: 'READ_ONLY',
  },
  EMU_DBMS_LIVE_WATCH: {
    badge: 'AUTO-POLL LIVE WATCH',
    title: 'Toggle Automatic Live Polling on Active Local Query or View',
    whatItDoes:
      'Periodically re-queries the active local emulator view so incoming writes, messages, or mutations appear automatically in real time.',
    enterpriseValue:
      'Turns the workbench into a live local tail monitor while testing background workers or API endpoints.',
    gcpApis: 'POST /api/project/{project}/emulators/workbench (Polled)',
    safetyMode: 'READ_ONLY',
  },
  EMU_DBMS_SNAPSHOT_SAVE: {
    badge: 'SAVE LOCAL SNAPSHOT',
    title: 'Capture Reusable Local Emulator State Snapshot',
    whatItDoes:
      'Exports and saves a named point-in-time snapshot of your local emulator state so you can reset to a known baseline later.',
    enterpriseValue:
      'Makes complex integration and regression tests repeatable without manually re-seeding fixtures.',
    gcpApis: 'POST /api/project/{project}/emulators/snapshots',
    safetyMode: 'READ_ONLY',
  },
  EMU_DBMS_SNAPSHOT_RESTORE: {
    badge: 'RESTORE LOCAL SNAPSHOT',
    title: 'Restore Local Emulator State from a Saved Snapshot',
    whatItDoes:
      'Replays the selected local snapshot into your 127.0.0.1 emulator to revert tables, documents, or entities back to that checkpoint.',
    enterpriseValue:
      'Recovers a clean test baseline in seconds after destructive local experiments without touching cloud data.',
    gcpApis: 'POST /api/project/{project}/emulators/snapshots/restore',
    safetyMode: 'LIVE_MUTATION',
  },
  EMU_DBMS_SNAPSHOT_DELETE: {
    badge: 'DELETE LOCAL SNAPSHOT',
    title: 'Remove Saved Local Emulator Snapshot File',
    whatItDoes:
      'Deletes the selected local snapshot checkpoint from disk while leaving your running emulator and live GCP resources untouched.',
    enterpriseValue:
      'Keeps your local snapshot library clean and free of outdated test baselines.',
    gcpApis: 'DELETE /api/project/{project}/emulators/snapshots/{id}',
    safetyMode: 'LIVE_MUTATION',
  },
  EMU_DBMS_ENV_FORMAT: {
    badge: 'SNIPPET FORMAT SELECTOR',
    title: 'Switch Connection Snippet Format (Bash, .env, Docker, SDK)',
    whatItDoes:
      'Toggles the Connect drawer output between shell exports, dotenv files, Docker Compose env blocks, and client SDK initialization code.',
    enterpriseValue:
      'Matches your exact local runtime workflow so connection config can be pasted directly without manual reformatting.',
    gcpApis: 'Local Connection Snippet Generator (Zero Cloud Calls)',
    safetyMode: 'READ_ONLY',
  },
  EMU_DBMS_COPY_SNIPPET: {
    badge: 'COPY CONNECTION SNIPPET',
    title: 'Copy Active Local Emulator Connection Snippet to Clipboard',
    whatItDoes:
      'Copies the currently selected environment variable block or SDK bootstrap code pointing to 127.0.0.1 to your clipboard.',
    enterpriseValue:
      'Ensures local apps attach to the exact active emulator host and port with zero transcription errors.',
    gcpApis: 'Local Clipboard (Zero Cloud Calls)',
    safetyMode: 'READ_ONLY',
  },
  // Spanner Local DBMS Controls
  EMU_SPANNER_NEW_DB: {
    badge: 'CREATE LOCAL SPANNER DB',
    title: 'Provision a New Database on the Local Spanner Emulator',
    whatItDoes:
      'Creates a new database under the active local Spanner emulator instance on 127.0.0.1:9020 using the chosen dialect (GoogleSQL or PostgreSQL).',
    enterpriseValue:
      'Lets you isolate multi-service schemas or test clean migrations locally at $0.00/hr.',
    gcpApis: 'POST /api/project/{project}/emulators/workbench (SPANNER · CREATE_DB)',
    safetyMode: 'READ_ONLY',
  },
  EMU_SPANNER_SELECT_DB: {
    badge: 'SWITCH SPANNER DATABASE',
    title: 'Select Active Local Spanner Database & Refresh Schema Tree',
    whatItDoes:
      'Switches the Spanner workbench context to the chosen local database and reloads its tables, columns, and DDL metadata.',
    enterpriseValue:
      'Enables instant switching between multiple local Spanner databases without restarting the emulator.',
    gcpApis: 'POST /api/project/{project}/emulators/workbench (SPANNER · INTROSPECT)',
    safetyMode: 'READ_ONLY',
  },
  EMU_SPANNER_TOGGLE_TABLE: {
    badge: 'EXPAND SPANNER TABLE SCHEMA',
    title: 'Expand or Collapse Columns & Primary Keys for Local Spanner Table',
    whatItDoes:
      'Toggles the inline column tree for the selected Spanner table, revealing data types, nullability, and primary key order.',
    enterpriseValue:
      'Keeps exact column names and types visible while writing GoogleSQL queries and interleaved DDL.',
    gcpApis: 'Local Schema Tree UI (Zero Cloud Calls)',
    safetyMode: 'READ_ONLY',
  },
  EMU_SPANNER_VIEW_DDL: {
    badge: 'INSPECT SPANNER DDL',
    title: 'Fetch & Display Live Spanner Database DDL Statements',
    whatItDoes:
      'Queries the local Spanner emulator getDatabaseDdl endpoint and displays the exact CREATE TABLE and CREATE INDEX statements.',
    enterpriseValue:
      'Verifies applied schema state before exporting migrations or promoting DDL to live Cloud Spanner.',
    gcpApis: 'POST /api/project/{project}/emulators/workbench (SPANNER · GET_DDL)',
    safetyMode: 'READ_ONLY',
  },
  EMU_SPANNER_LOAD_DDL: {
    badge: 'LOAD DDL INTO EDITOR',
    title: 'Load Spanner Table DDL into the SQL Workbench Editor',
    whatItDoes:
      'Copies the inspected Spanner CREATE TABLE / ALTER DDL into the SQL editor so you can evolve or clone the schema locally.',
    enterpriseValue:
      'Accelerates iterative schema authoring and migration testing against the local emulator.',
    gcpApis: 'Local Workbench Editor (Zero Cloud Calls)',
    safetyMode: 'READ_ONLY',
  },
  EMU_SPANNER_COPY_DDL: {
    badge: 'COPY SPANNER DDL',
    title: 'Copy Local Spanner Database DDL to Clipboard',
    whatItDoes:
      'Copies the full retrieved Spanner DDL script to your clipboard for pasting into migration files or PRs.',
    enterpriseValue:
      'Eliminates manual transcription between local emulator experiments and version-controlled schema files.',
    gcpApis: 'Local Clipboard (Zero Cloud Calls)',
    safetyMode: 'READ_ONLY',
  },
  EMU_SPANNER_STAGE_NEXT_ROW: {
    badge: 'STAGE NEXT SPANNER ROW',
    title: 'Stage an Auto-Incremented INSERT Statement for Selected Spanner Table',
    whatItDoes:
      'Generates a fresh INSERT statement with the next sequential key and sample column values in the SQL editor for quick execution.',
    enterpriseValue:
      'Speeds up populating multi-row local Spanner test datasets without primary-key collision errors.',
    gcpApis: 'Local SQL Template Synthesis (Zero Cloud Calls)',
    safetyMode: 'READ_ONLY',
  },
  // Pub/Sub Local DBMS Controls
  EMU_PUBSUB_NEW_TOPIC: {
    badge: 'NEW LOCAL PUB/SUB TOPIC',
    title: 'Open Quick-Create Form for a Local Pub/Sub Topic',
    whatItDoes:
      'Focuses or reveals the inline creator to register a new topic on your local 127.0.0.1:8085 Pub/Sub emulator.',
    enterpriseValue:
      'Lets you stand up event channels locally in under a second at $0.00 cost.',
    gcpApis: 'POST /api/project/{project}/emulators/workbench (PUBSUB · CREATE_TOPIC)',
    safetyMode: 'READ_ONLY',
  },
  EMU_PUBSUB_NEW_SUB: {
    badge: 'NEW LOCAL SUBSCRIPTION',
    title: 'Create a Pull Subscription Attached to the Selected Local Topic',
    whatItDoes:
      'Registers a new pull subscription on the local Pub/Sub emulator bound to the currently selected topic.',
    enterpriseValue:
      'Enables fan-out consumer testing with multiple independent subscriptions on one local topic.',
    gcpApis: 'POST /api/project/{project}/emulators/workbench (PUBSUB · CREATE_SUB)',
    safetyMode: 'READ_ONLY',
  },
  EMU_PUBSUB_SELECT_TOPIC: {
    badge: 'SELECT PUB/SUB TOPIC',
    title: 'Switch Active Local Pub/Sub Topic & Attached Subscriptions',
    whatItDoes:
      'Selects the target topic in the sidebar, updating the publish target and filtering its attached local subscriptions.',
    enterpriseValue:
      'Keeps multi-topic event-driven workflows organized while publishing and pulling local test messages.',
    gcpApis: 'Local Workbench Selection (Zero Cloud Calls)',
    safetyMode: 'READ_ONLY',
  },
  EMU_PUBSUB_BURST_5X: {
    badge: '5X BURST PUBLISH',
    title: 'Publish 5 Sequential Test Messages to Local Pub/Sub Topic',
    whatItDoes:
      'Publishes a rapid 5-message batch with distinct sequence metadata to the selected local Pub/Sub topic on 127.0.0.1:8085.',
    enterpriseValue:
      'Stress-tests batch pull loops, ordering logic, and consumer concurrency locally at $0.00 cost.',
    gcpApis: 'POST /api/project/{project}/emulators/workbench (PUBSUB · PUBLISH_MESSAGE x5)',
    safetyMode: 'READ_ONLY',
  },
  EMU_PUBSUB_PRETTY_JSON: {
    badge: 'FORMAT JSON PAYLOAD',
    title: 'Pretty-Print & Validate Pub/Sub Message JSON Payload',
    whatItDoes:
      'Parses and reformats the Pub/Sub message body with 2-space indentation, surfacing syntax errors before publishing.',
    enterpriseValue:
      'Prevents malformed JSON payloads from breaking downstream local event consumers.',
    gcpApis: 'Local JSON Formatter (Zero Cloud Calls)',
    safetyMode: 'READ_ONLY',
  },
  EMU_PUBSUB_ACK_MSG: {
    badge: 'ACKNOWLEDGE LOCAL MESSAGE',
    title: 'Send :acknowledge for a Pulled Message on Local Pub/Sub Emulator',
    whatItDoes:
      'Calls the local Pub/Sub :acknowledge endpoint with the message ackId so it is removed from the subscription backlog.',
    enterpriseValue:
      'Lets you manually test at-least-once delivery, redelivery, and selective ack behavior locally.',
    gcpApis: 'POST /api/project/{project}/emulators/workbench (PUBSUB · ACK_MESSAGE)',
    safetyMode: 'READ_ONLY',
  },
  EMU_PUBSUB_TEMPLATE: {
    badge: 'PUB/SUB PAYLOAD TEMPLATE',
    title: 'Load Realistic Event Payload Template into Pub/Sub Publisher',
    whatItDoes:
      'Populates the message body and attributes with a pre-built event JSON template (such as order, audit, or telemetry events).',
    enterpriseValue:
      'Accelerates local consumer testing without hand-crafting realistic CloudEvents or JSON payloads.',
    gcpApis: 'Local Template Library (Zero Cloud Calls)',
    safetyMode: 'READ_ONLY',
  },
  // Firestore Local DBMS Controls
  EMU_FS_NEW_DOC: {
    badge: 'NEW FIRESTORE DOCUMENT',
    title: 'Stage a New Document in the Selected Local Firestore Collection',
    whatItDoes:
      'Prepares the Firestore document editor with a fresh document ID and starter JSON body for upserting into 127.0.0.1:8086.',
    enterpriseValue:
      'Speeds up seeding new local Firestore documents without overwriting existing fixtures.',
    gcpApis: 'Local Workbench Editor (Zero Cloud Calls)',
    safetyMode: 'READ_ONLY',
  },
  EMU_FS_SELECT_COLLECTION: {
    badge: 'SELECT FIRESTORE COLLECTION',
    title: 'Switch Active Local Firestore Collection & Fetch Documents',
    whatItDoes:
      'Selects the target collection in the sidebar and lists its current documents from the local Firestore emulator.',
    enterpriseValue:
      'Provides fast point-and-click navigation across collections and sub-datasets at $0.00 read cost.',
    gcpApis: 'POST /api/project/{project}/emulators/workbench (FIRESTORE · LIST_DOCUMENTS)',
    safetyMode: 'READ_ONLY',
  },
  EMU_FS_LOAD_DOC: {
    badge: 'LOAD FIRESTORE DOCUMENT',
    title: 'Load Selected Local Firestore Document into JSON Editor',
    whatItDoes:
      'Populates the document ID and JSON editor with the clicked local Firestore document so you can inspect, patch, or delete it.',
    enterpriseValue:
      'Enables rapid local document editing and schema verification without manual ID copying.',
    gcpApis: 'Local Workbench Selection (Zero Cloud Calls)',
    safetyMode: 'READ_ONLY',
  },
  EMU_FS_TAB_GRID: {
    badge: 'FIRESTORE DOCUMENT WORKBENCH',
    title: 'Switch to Local Firestore Document Explorer & JSON Editor',
    whatItDoes:
      'Displays the collection browser, tabular document grid, and live JSON upsert editor for your local Firestore emulator.',
    enterpriseValue:
      'Gives engineers a complete local NoSQL data browser and editor at $0.00 cost.',
    gcpApis: 'Local Firestore Workbench UI (Zero Cloud Calls)',
    safetyMode: 'READ_ONLY',
  },
  EMU_FS_TAB_RULES: {
    badge: 'FIRESTORE SECURITY RULES LAB',
    title: 'Switch to Local Firestore Security Rules & Zero-Trust JWT Matrix',
    whatItDoes:
      'Opens the Security Rules editor and 4-actor JWT authorization verifier against your running local Firestore emulator.',
    enterpriseValue:
      'Catches over-permissive or broken Firestore rules locally before deploying them to production.',
    gcpApis: 'POST /api/project/{project}/emulators/firestore/rules',
    safetyMode: 'READ_ONLY',
  },
  EMU_FS_TEMPLATE: {
    badge: 'FIRESTORE DOCUMENT TEMPLATE',
    title: 'Load Starter JSON Document Template into Firestore Editor',
    whatItDoes:
      'Fills the Firestore editor with a realistic typed JSON payload (strings, numbers, booleans, arrays, nested maps) ready to upsert.',
    enterpriseValue:
      'Accelerates local data modeling and verifies Firestore type mapping in one click.',
    gcpApis: 'Local Template Library (Zero Cloud Calls)',
    safetyMode: 'READ_ONLY',
  },
  EMU_FS_STAGE_NEXT_ID: {
    badge: 'AUTO-INCREMENT DOC ID',
    title: 'Generate Next Sequential Document ID for Local Firestore Write',
    whatItDoes:
      'Advances the document ID field to the next unused sequential identifier so your next upsert creates a new document instead of overwriting.',
    enterpriseValue:
      'Makes multi-document local fixture seeding fast and collision-free.',
    gcpApis: 'Local ID Generator (Zero Cloud Calls)',
    safetyMode: 'READ_ONLY',
  },
  // Datastore Local DBMS Controls
  EMU_DS_NEW_ENTITY: {
    badge: 'NEW DATASTORE ENTITY',
    title: 'Stage a New Entity in the Selected Local Datastore Kind',
    whatItDoes:
      'Resets the Datastore entity editor with a fresh key name and starter JSON properties for committing to 127.0.0.1:8081.',
    enterpriseValue:
      'Streamlines creating new local Datastore entities without accidentally overwriting existing keys.',
    gcpApis: 'Local Workbench Editor (Zero Cloud Calls)',
    safetyMode: 'READ_ONLY',
  },
  EMU_DS_SELECT_KIND: {
    badge: 'SELECT DATASTORE KIND',
    title: 'Switch Active Local Datastore Kind & Query Entities',
    whatItDoes:
      'Selects the chosen Kind in the sidebar and executes a local :runQuery against 127.0.0.1:8081 to display its entities.',
    enterpriseValue:
      'Lets you browse local Datastore Kinds and inspect typed properties instantaneously at $0.00 cost.',
    gcpApis: 'POST /api/project/{project}/emulators/workbench (DATASTORE · LIST_ENTITIES)',
    safetyMode: 'READ_ONLY',
  },
  EMU_DS_LOAD_ENTITY: {
    badge: 'LOAD DATASTORE ENTITY',
    title: 'Load Selected Local Datastore Entity into JSON Editor',
    whatItDoes:
      'Populates the Kind, Key, and JSON properties editor with the selected local entity for inspection, patching, or deletion.',
    enterpriseValue:
      'Simplifies iterative local debugging of Datastore entity schemas and key paths.',
    gcpApis: 'Local Workbench Selection (Zero Cloud Calls)',
    safetyMode: 'READ_ONLY',
  },
  EMU_DS_TEMPLATE: {
    badge: 'DATASTORE ENTITY TEMPLATE',
    title: 'Load Starter Entity JSON Template into Datastore Editor',
    whatItDoes:
      'Populates the Datastore property editor with a realistic typed JSON fixture ready to commit via :commit.',
    enterpriseValue:
      'Saves time when testing Datastore property indexing, types, and query filters locally.',
    gcpApis: 'Local Template Library (Zero Cloud Calls)',
    safetyMode: 'READ_ONLY',
  },
  EMU_DS_STAGE_NEXT_KEY: {
    badge: 'AUTO-INCREMENT ENTITY KEY',
    title: 'Generate Next Sequential Key Name for Local Datastore Commit',
    whatItDoes:
      'Increments the entity key field to a fresh sequential identifier so your next Put creates a distinct entity.',
    enterpriseValue:
      'Speeds up seeding multiple entities under a Kind without key collisions.',
    gcpApis: 'Local Key Generator (Zero Cloud Calls)',
    safetyMode: 'READ_ONLY',
  },
  // Bigtable Local DBMS Controls
  EMU_BT_TOGGLE_CREATE_TABLE: {
    badge: 'CREATE LOCAL BIGTABLE TABLE',
    title: 'Toggle Inline Create-Table Form for Local Bigtable Emulator',
    whatItDoes:
      'Opens or closes the form to create a new wide-column table and initial column family on the local Bigtable emulator via cbt.',
    enterpriseValue:
      'Lets you prototype Bigtable row-key designs and column families locally at $0.00/hr.',
    gcpApis: 'POST /api/project/{project}/emulators/workbench (BIGTABLE · CREATE_TABLE)',
    safetyMode: 'READ_ONLY',
  },
  EMU_BT_ADD_FAMILY_TOGGLE: {
    badge: 'ADD COLUMN FAMILY FORM',
    title: 'Toggle Inline Add-Column-Family Input for Selected Bigtable Table',
    whatItDoes:
      'Reveals the input control to attach an additional column family to the currently selected local Bigtable table.',
    enterpriseValue:
      'Makes evolving wide-column schemas effortless during local Bigtable prototyping.',
    gcpApis: 'Local Workbench UI (Zero Cloud Calls)',
    safetyMode: 'READ_ONLY',
  },
  EMU_BT_ADD_FAMILY_SUBMIT: {
    badge: 'CREATE COLUMN FAMILY',
    title: 'Add New Column Family to Selected Local Bigtable Table',
    whatItDoes:
      'Executes cbt createfamily against your local 127.0.0.1:8086 Bigtable emulator to register the new column family.',
    enterpriseValue:
      'Validates multi-family row layouts and garbage-collection groupings locally before cloud rollout.',
    gcpApis: 'POST /api/project/{project}/emulators/workbench (BIGTABLE · CREATE_FAMILY)',
    safetyMode: 'READ_ONLY',
  },
  EMU_BT_SELECT_FAMILY: {
    badge: 'SELECT COLUMN FAMILY',
    title: 'Target Selected Bigtable Column Family for Reads & Writes',
    whatItDoes:
      'Sets the active column family in the Bigtable workbench so subsequent cell writes and scans target that family.',
    enterpriseValue:
      'Prevents family-name typos when testing multi-family wide-column access patterns.',
    gcpApis: 'Local Workbench Selection (Zero Cloud Calls)',
    safetyMode: 'READ_ONLY',
  },
  EMU_BT_STAGE_WRITE: {
    badge: 'STAGE BIGTABLE CELL WRITE',
    title: 'Pre-Fill Row Key, Column Qualifier & Value for Local Bigtable Set',
    whatItDoes:
      'Stages a valid row key, family, qualifier, and sample cell value in the Bigtable write form ready for cbt set.',
    enterpriseValue:
      'Accelerates populating time-series or entity rows in the local Bigtable emulator.',
    gcpApis: 'Local Template Synthesis (Zero Cloud Calls)',
    safetyMode: 'READ_ONLY',
  },
  EMU_BT_PRESET: {
    badge: 'BIGTABLE WORKLOAD PRESET',
    title: 'Load Pre-Built Bigtable Schema & Row-Key Preset',
    whatItDoes:
      'Applies a curated Bigtable table, column family, and row-key pattern (such as IoT telemetry or user-event lookup) into the workbench.',
    enterpriseValue:
      'Demonstrates anti-hotspotting row-key design best practices directly on your local emulator.',
    gcpApis: 'Local Preset Library (Zero Cloud Calls)',
    safetyMode: 'READ_ONLY',
  },
  EMU_BT_COPY_GCLOUD_CBT: {
    badge: 'COPY GCLOUD CBT INSTALL',
    title: 'Copy gcloud components install cbt Command to Clipboard',
    whatItDoes:
      'Copies the official Google Cloud SDK command to install the cbt CLI required for live local Bigtable emulator operations.',
    enterpriseValue:
      'Resolves missing cbt prerequisites in one paste without searching documentation.',
    gcpApis: 'Local Clipboard (Zero Cloud Calls)',
    safetyMode: 'READ_ONLY',
  },
  EMU_BT_COPY_APT_CBT: {
    badge: 'COPY APT CBT INSTALL',
    title: 'Copy Debian/Ubuntu apt-get Install Command for cbt CLI',
    whatItDoes:
      'Copies the apt-get command for installing google-cloud-cli-cbt on Debian/Ubuntu systems where gcloud uses system packages.',
    enterpriseValue:
      'Unblocks local Bigtable emulator usage immediately on apt-managed Linux workstations.',
    gcpApis: 'Local Clipboard (Zero Cloud Calls)',
    safetyMode: 'READ_ONLY',
  },
  // AlloyDB Omni Local DBMS Controls
  EMU_OMNI_TOGGLE_CONN: {
    badge: 'TOGGLE OMNI CONNECTION PANEL',
    title: 'Show or Hide Local AlloyDB Omni PostgreSQL Connection Details',
    whatItDoes:
      'Expands or collapses the local PostgreSQL URI, psql CLI command, host/port, and active runtime mode (Docker vs Native PG 18).',
    enterpriseValue:
      'Gives instant access to local AlloyDB Omni credentials while keeping the SQL workspace uncluttered.',
    gcpApis: 'Local Workbench UI (Zero Cloud Calls)',
    safetyMode: 'READ_ONLY',
  },
  EMU_OMNI_EXPLAIN_TABLE: {
    badge: 'EXPLAIN ANALYZE QUERY PLAN',
    title: 'Run EXPLAIN (ANALYZE, BUFFERS) on Selected Local AlloyDB Omni Table',
    whatItDoes:
      'Executes EXPLAIN (ANALYZE, BUFFERS) against your running local AlloyDB Omni PostgreSQL engine to inspect scan paths, index usage, and execution time.',
    enterpriseValue:
      'Surfaces sequential scans, SCaNN vector index hits, and buffer costs locally before deploying to production.',
    gcpApis: 'POST /api/project/{project}/emulators/workbench (ALLOYDB_OMNI · EXECUTE_SQL)',
    safetyMode: 'READ_ONLY',
  },
  EMU_OMNI_ENABLE_EXT: {
    badge: 'ENABLE POSTGRES EXTENSION',
    title: 'Run CREATE EXTENSION IF NOT EXISTS on Local AlloyDB Omni',
    whatItDoes:
      'Installs and enables the selected PostgreSQL extension (such as vector, alloydb_scann, pg_trgm, or pg_stat_statements) in your local AlloyDB Omni database.',
    enterpriseValue:
      'Activates vector search, full-text indexing, and query telemetry locally in one click at $0.00/hr.',
    gcpApis: 'POST /api/project/{project}/emulators/workbench (ALLOYDB_OMNI · ENABLE_EXTENSION)',
    safetyMode: 'READ_ONLY',
  },
  EMU_OMNI_TAB_RAW_PSQL: {
    badge: 'RAW PSQL STDOUT VIEW',
    title: 'View Unfiltered psql Terminal Output from Local AlloyDB Omni',
    whatItDoes:
      'Switches the output pane to the raw psql stdout/stderr stream, including notices, EXPLAIN plans, and meta-command output.',
    enterpriseValue:
      'Preserves full PostgreSQL diagnostic fidelity when debugging DDL, triggers, or query plans.',
    gcpApis: 'Local Workbench UI (Zero Cloud Calls)',
    safetyMode: 'READ_ONLY',
  },
  EMU_OMNI_TAB_PGBENCH: {
    badge: 'LOCAL PGBENCH BENCHMARK',
    title: 'Switch to Local AlloyDB Omni pgbench Throughput Benchmark Tab',
    whatItDoes:
      'Opens the pgbench benchmark runner and latency/TPS summary view targeting your local 127.0.0.1 AlloyDB Omni instance.',
    enterpriseValue:
      'Measures local OLTP throughput and index impact before sizing production AlloyDB compute nodes.',
    gcpApis: 'POST /api/project/{project}/emulators/omni/pgbench',
    safetyMode: 'READ_ONLY',
  },
  EMU_OMNI_DOWNLOAD_DUMP: {
    badge: 'EXPORT LOCAL PG_DUMP SQL',
    title: 'Download pg_dump Schema & Data Backup from Local AlloyDB Omni',
    whatItDoes:
      'Streams a real pg_dump SQL export from your running local AlloyDB Omni instance directly to a downloadable .sql file.',
    enterpriseValue:
      'Creates portable, version-controlled SQL snapshots ready for CI seeding or AlloyDB cloud import.',
    gcpApis: 'GET /api/project/{project}/emulators/omni/dump',
    safetyMode: 'READ_ONLY',
  },
  // Cross-Studio Wave 26–27 & Frontier Tab Coverage
  DATA_FABRIC_MESH: {
    badge: '6-ENGINE DATA FABRIC & RAG LOOP',
    title: 'Live 6-Engine Data Fabric Mesh, 4-Stage RAG Loop & Auto-Orchestrator',
    whatItDoes:
      'Unifies Cloud Storage, AlloyDB, Cloud SQL, Managed Spark 3.5, BigLake Iceberg, and BigQuery Gemini 4 with a live 4-stage RAG Loop and Cloud Workflows / Composer / Dataform auto-orchestration.',
    enterpriseValue:
      'Executes cross-engine vector embedding pipelines and deploys real Cloud Workflows YAML from one canvas.',
    gcpApis: 'POST /api/project/{project}/data-fabric/rag-loop & /orchestrate',
    safetyMode: 'READ_ONLY',
  },
  BQ_PROPERTY_GRAPH: {
    badge: 'BIGQUERY GQL PROPERTY GRAPH',
    title: 'BigQuery Property Graph (ISO GQL) & Hybrid Vector+Graph Fusion Workbench',
    whatItDoes:
      'Discovers INFORMATION_SCHEMA.PROPERTY_GRAPHS, bootstraps CREATE PROPERTY GRAPH DDL, runs Gemini 4 NL2GQL + $0.00 Dry-Run GQL traversals, and fuses vector similarity with multi-hop graph edges.',
    enterpriseValue:
      'Runs graph fraud-ring, lineage, and RAG relationship traversals directly on existing BigQuery tables with zero graph-DB ETL.',
    gcpApis: 'POST /api/project/{project}/bigquery/property-graph (GoogleSQL GQL)',
    safetyMode: 'READ_ONLY',
  },
  STREAMING_ICEBERG_CDC: {
    badge: 'SUB-SECOND STREAMING ICEBERG',
    title: 'Real-Time Streaming Lakehouse (Pub/Sub -> Dataflow Prime -> BigLake Iceberg)',
    whatItDoes:
      'Architects and inspects sub-second streaming CDC pipelines landing directly into open Apache Iceberg tables in Cloud Storage and BigQuery.',
    enterpriseValue:
      'Eliminates batch warehouse lag while keeping open Parquet/Iceberg storage portability.',
    gcpApis: 'pubsub.googleapis.com · dataflow.googleapis.com · biglake.googleapis.com',
    safetyMode: 'READ_ONLY',
  },
  BQ_TAB_LIVE_JOBS: {
    badge: 'BIGQUERY OBSERVABILITY DOCTOR',
    title: 'Live INFORMATION_SCHEMA.JOBS_BY_PROJECT Cost-Spike & Slot Contention Doctor',
    whatItDoes:
      'Queries real BigQuery job history to pinpoint top TB-billed queries, slot bottlenecks, unpartitioned scans, and failed jobs with Gemini 4 FinOps triage.',
    enterpriseValue:
      'Catches runaway SELECT * queries and recommends partitioning/clustering DDL before monthly BigQuery spend spikes.',
    gcpApis: 'POST /api/project/{project}/bigquery/observability-doctor',
    safetyMode: 'READ_ONLY',
  },
  BQ_TAB_AI_VECTOR_STREAMING: {
    badge: 'BQ GEMINI 4, VECTOR & TIMESFM',
    title: 'BigQuery AI.GENERATE, Vector Search & TimesFM Time-Series Forecasting Lab',
    whatItDoes:
      'Runs inline BigQuery ML / Gemini 4 SQL inference, VECTOR_SEARCH cosine retrieval, and zero-shot AI.FORECAST (TimesFM) directly inside Dremel SQL.',
    enterpriseValue:
      'Brings foundation models to petabyte warehouse tables with zero data movement or Python glue.',
    gcpApis: 'bigquery.googleapis.com/bigquery/v2 · Vertex AI Connection Bridge',
    safetyMode: 'READ_ONLY',
  },
  BQ_TAB_LINEAGE_BLAST_RADIUS: {
    badge: 'DATAPLEX DATA LINEAGE DAG',
    title: 'BigQuery Data Lineage & Downstream Blast-Radius Impact Analyzer',
    whatItDoes:
      'Traces upstream sources and downstream dependent tables/views via the Data Lineage API + INFORMATION_SCHEMA.VIEWS with a Gemini 4 Neon breaking-change risk brief.',
    enterpriseValue:
      'Prevents broken executive dashboards and downstream pipelines before altering or dropping a BigQuery table.',
    gcpApis: 'datalineage.googleapis.com/v1 · INFORMATION_SCHEMA.VIEWS',
    safetyMode: 'READ_ONLY',
  },
  BQ_TAB_ALLOYDB_BRIDGE: {
    badge: 'FEDERATED OLTP -> OLAP BRIDGE',
    title: 'BigQuery Federated EXTERNAL_QUERY Bridge to AlloyDB & Cloud SQL',
    whatItDoes:
      'Connects BigQuery analytics directly to operational PostgreSQL / AlloyDB databases via federated connections for zero-ETL live joins.',
    enterpriseValue:
      'Joins real-time transactional AlloyDB state with historical BigQuery warehouse tables in a single SQL query.',
    gcpApis: 'bigqueryconnection.googleapis.com/v1 · EXTERNAL_QUERY()',
    safetyMode: 'READ_ONLY',
  },
  NEXUS_TAB_BLAST_RADIUS: {
    badge: 'DEPENDENCY & PACKET BLAST RADIUS',
    title: 'Live Infrastructure Dependency Graph & VPC Packet-Path Blast-Radius X-Ray',
    whatItDoes:
      'Maps live topology edges across VMs, VPC subnets, firewall rules, Cloud Run services, and buckets to quantify the exact blast radius of modifying or deleting any node.',
    enterpriseValue:
      'Prevents cascading outages by exposing hidden service and network dependencies before change execution.',
    gcpApis: 'GET /api/project/{project}/nexus/blast-radius',
    safetyMode: 'READ_ONLY',
  },
  NEXUS_TAB_FLIGHT_RECORDER: {
    badge: 'CAUSAL INCIDENT FLIGHT RECORDER',
    title: 'Causal Audit-to-Error Flight Recorder & Canary Rollback Rehearsal',
    whatItDoes:
      'Correlates Cloud Audit Logs (IAM, firewall, revision deployments) chronologically against HTTP 5xx / crash spikes to isolate the exact root-cause change.',
    enterpriseValue:
      'Cuts incident Mean-Time-to-Identify (MTTI) from hours of log grepping down to seconds.',
    gcpApis: 'logging.googleapis.com/v2/entries:list (cloudaudit.googleapis.com)',
    safetyMode: 'READ_ONLY',
  },
  VPC_FW_WIZARD_MODAL: {
    badge: '5-STEP ZERO-TRUST FIREWALL WIZARD',
    title: 'Launch Guided 5-Step VPC Firewall Rule Architect & CIDR Guardrail Wizard',
    whatItDoes:
      'Opens an interactive 5-step VPC firewall builder with IAP bastion presets (35.235.240.0/20), target tag scoping, port validation, and 0.0.0.0/0 SSH/RDP block warnings.',
    enterpriseValue:
      'Eliminates accidental open-internet 0.0.0.0/0 exposure while generating exact gcloud compute firewall-rules create equivalents.',
    gcpApis: 'POST https://compute.googleapis.com/compute/v1/projects/{project}/global/firewalls',
    safetyMode: 'READ_ONLY',
  },
  WAVE8_GCLOUD_596_UPGRADES: {
    badge: 'GCLOUD SDK 596.0.1 FRONTIER',
    title: 'Google Cloud SDK 596.0.1 Release Track — Agent Identity GA, AI Semantic Governance & Dataplex Migration',
    whatItDoes:
      'Explores and live-probes the newest Google Cloud CLI 596.0.1 (2026-12-17) command groups: Agent Identity resolve-authorization GA, AI Semantic Governance --ignore-conflicts, Model Armor --data-residency-compliant, GKE --target-node-version, Filestore Volume Pools, and Dataplex migration replacing removed data-catalog commands.',
    enterpriseValue:
      'Lets platform engineers validate breaking SDK 596.0.x changes and test new GA/Beta primitives safely with live --help manpage inspection and 1-click shell runbooks.',
    gcpApis: 'Google Cloud SDK 596.0.1 Live Read-Only Probe Bridge',
    safetyMode: 'READ_ONLY',
  },
  WAVE7_GCLOUD_595_UPGRADES: {
    badge: 'GCLOUD SDK 595.0.0 FRONTIER',
    title: 'Google Cloud SDK 595.0.0 Release Track — Firestore Enterprise, Spanner Chaos & AlloyDB PG 18',
    whatItDoes:
      'Explores and live-probes the newest Google Cloud CLI 595.0.0 command groups, flags, and local emulator capabilities against your authenticated project.',
    enterpriseValue:
      'Lets platform engineers test bleeding-edge SDK 595.0.0 GA/Beta/Alpha primitives safely with built-in --help verification.',
    gcpApis: 'Google Cloud SDK 595.0.0 Live Read-Only Probe Bridge',
    safetyMode: 'READ_ONLY',
  },
  WAVE6_GCLOUD_594_UPGRADES: {
    badge: 'GCLOUD SDK 594.0.0 TRACK',
    title: 'Google Cloud SDK 594.0.0 Release Track — Agent Registry, PAM & ComputeClasses',
    whatItDoes:
      'Inspects and runs read-only probes for Google Cloud SDK 594.0.0 features across Agent Registry, Privileged Access Manager, and GKE ComputeClasses.',
    enterpriseValue:
      'Provides verified CLI syntax and live JSON responses for SDK 594.0.0 platform capabilities.',
    gcpApis: 'Google Cloud SDK 594.0.0 Read-Only Probe Bridge',
    safetyMode: 'READ_ONLY',
  },
  WAVE5_GCLOUD_592_UPGRADES: {
    badge: 'GCLOUD SDK 592.0.0 TRACK',
    title: 'Google Cloud SDK 592.0.0 Release Track — Model Armor, BigLake & Cloud Run Worker Pools',
    whatItDoes:
      'Runs safe read-only CLI probes and syntax anatomy breakdowns for SDK 592.0.0 AI safety, lakehouse, and serverless primitives.',
    enterpriseValue:
      'Accelerates CLI adoption with live --format=json output and zero-mutation safety guards.',
    gcpApis: 'Google Cloud SDK 592.0.0 Read-Only Probe Bridge',
    safetyMode: 'READ_ONLY',
  },
  CLOUD_NEXUS: {
    badge: '2-IN-1 TERRAFORM & VERTEX EVAL',
    title: 'Terraform & Vertex Eval — Cloud Flight-Deck Nexus Studio',
    whatItDoes:
      'Unifies two live platform capabilities: Terraform drift detection and HCL export against real inventory, and a Vertex AI multi-model arena with red-team probes and evaluation history.',
    enterpriseValue:
      'Detects out-of-band console changes before they break IaC pipelines and picks models from measured latency, cost and quality.',
    gcpApis: 'compute.googleapis.com · run.googleapis.com · storage.googleapis.com · aiplatform.googleapis.com',
    safetyMode: 'READ_ONLY',
  },
  NEXUS_TAB_TERRAFORM_DRIFT: {
    badge: 'PILLAR 1 · TERRAFORM DRIFT',
    title: 'Terraform Drift & HCL Export Tab',
    whatItDoes:
      'Scans live Google Cloud inventory, saves point-in-time snapshots, diffs them to reveal drift, and exports ready-to-apply Terraform HCL.',
    enterpriseValue:
      'Catches out-of-band console changes before they break your IaC pipeline.',
    gcpApis: 'cloudasset / compute / run / storage REST inventory',
    safetyMode: 'READ_ONLY',
  },
  NEXUS_TAB_VERTEX_ARENA: {
    badge: 'PILLAR 3 · VERTEX ARENA',
    title: 'Vertex AI Model Arena & Red-Team Tab',
    whatItDoes:
      'Benchmarks Vertex AI models side by side for latency, tokens and answer quality, and runs adversarial red-team prompts.',
    enterpriseValue:
      'Chooses the best model for cost and safety using measured, not marketed, results.',
    gcpApis: 'aiplatform.googleapis.com/v1 generateContent',
    safetyMode: 'READ_ONLY',
  },
  NEXUS_BTN_SCAN_TERRAFORM: {
    badge: 'TERRAFORM DRIFT SCAN',
    title: 'Scan Live Infrastructure for Terraform Drift',
    whatItDoes:
      'Queries live Google Cloud REST APIs for Compute, Cloud Run, Storage and networking inventory and renders the current state as Terraform resources.',
    enterpriseValue:
      'Provides a trustworthy, current infrastructure baseline in seconds.',
    gcpApis: 'compute.googleapis.com · run.googleapis.com · storage.googleapis.com',
    safetyMode: 'READ_ONLY',
  },
  NEXUS_BTN_SAVE_SNAPSHOT: {
    badge: 'SNAPSHOT SAVE',
    title: 'Save Infrastructure Snapshot',
    whatItDoes:
      'Stores the current scanned inventory as a named local snapshot to serve as a drift baseline. No cloud resource is changed.',
    enterpriseValue:
      'Creates an auditable before/after baseline around any change window.',
    gcpApis: 'local CloudPulse snapshot vault',
    safetyMode: 'READ_ONLY',
  },
  NEXUS_BTN_DIFF_SNAPSHOT: {
    badge: 'SNAPSHOT DIFF',
    title: 'Diff Snapshot Against Another or Live State',
    whatItDoes:
      'Computes added, removed and changed resources between two snapshots or a snapshot and the live scan.',
    enterpriseValue:
      'Pinpoints exactly which resources drifted and when.',
    gcpApis: 'local CloudPulse snapshot vault',
    safetyMode: 'READ_ONLY',
  },
  NEXUS_BTN_DELETE_SNAPSHOT: {
    badge: 'SNAPSHOT DELETE',
    title: 'Delete Saved Snapshot',
    whatItDoes:
      'Permanently removes a saved snapshot from the local vault after a bespoke confirmation. Live resources are not touched.',
    enterpriseValue:
      'Keeps the baseline vault tidy while preventing accidental baseline loss.',
    gcpApis: 'local CloudPulse snapshot vault',
    safetyMode: 'LIVE_MUTATION',
  },
  NEXUS_BTN_COPY_HCL: {
    badge: 'HCL CLIPBOARD COPY',
    title: 'Copy Terraform HCL to Clipboard',
    whatItDoes:
      'Copies the generated Terraform HCL for the scanned resources to your clipboard.',
    enterpriseValue:
      'Speeds up importing existing infrastructure into Terraform state.',
    gcpApis: 'terraform HCL generation (local)',
    safetyMode: 'READ_ONLY',
  },
  NEXUS_BTN_DOWNLOAD_TF_BUNDLE: {
    badge: 'TERRAFORM BUNDLE DOWNLOAD',
    title: 'Download Terraform Bundle',
    whatItDoes:
      'Downloads the generated HCL and import commands as a file bundle for local use.',
    enterpriseValue:
      'Gives IaC teams a ready starting repository for unmanaged infrastructure.',
    gcpApis: 'terraform HCL generation (local)',
    safetyMode: 'READ_ONLY',
  },
  NEXUS_BTN_REFRESH_GRAPH: {
    badge: 'BLAST-RADIUS GRAPH REFRESH',
    title: 'Refresh Dependency Graph',
    whatItDoes:
      'Re-reads live VMs, networks, firewall rules and Cloud Run services and rebuilds the dependency graph.',
    enterpriseValue:
      'Ensures impact analysis reflects the real current topology.',
    gcpApis: 'compute.googleapis.com · run.googleapis.com',
    safetyMode: 'READ_ONLY',
  },
  NEXUS_BTN_SELECT_NODE: {
    badge: 'BLAST-RADIUS NODE SELECT',
    title: 'Select Node to Compute Blast Radius',
    whatItDoes:
      'Highlights every upstream and downstream dependency affected if the selected resource fails.',
    enterpriseValue:
      'Answers what breaks if this goes down before it does.',
    gcpApis: 'compute.googleapis.com topology graph',
    safetyMode: 'READ_ONLY',
  },
  NEXUS_BTN_RUN_PACKET_PROBE: {
    badge: 'LIVE REACHABILITY PROBE',
    title: 'Run Live TCP Reachability Probe',
    whatItDoes:
      'Opens a real TCP connection from the CloudPulse host to the target host and port and reports latency and outcome. Nothing is created in Google Cloud.',
    enterpriseValue:
      'Confirms real connectivity quickly without creating cloud resources.',
    gcpApis: 'node net TCP connect (local)',
    safetyMode: 'READ_ONLY',
  },
  NEXUS_BTN_CREATE_CONN_TEST: {
    badge: 'CONNECTIVITY TEST CREATE',
    title: 'Create Network Intelligence Connectivity Test',
    whatItDoes:
      'Creates a persistent Connectivity Test in Network Management after confirmation, analyzing firewalls and routes between source and destination.',
    enterpriseValue:
      'Validates network paths by configuration analysis before production traffic depends on them.',
    gcpApis: 'networkmanagement.googleapis.com/v1 connectivityTests',
    safetyMode: 'LIVE_MUTATION',
  },
  NEXUS_BTN_DELETE_CONN_TEST: {
    badge: 'CONNECTIVITY TEST DELETE',
    title: 'Delete Connectivity Test',
    whatItDoes:
      'Deletes a saved Network Intelligence Connectivity Test after a bespoke confirmation.',
    enterpriseValue:
      'Removes obsolete tests and their result history.',
    gcpApis: 'networkmanagement.googleapis.com/v1 connectivityTests',
    safetyMode: 'LIVE_MUTATION',
  },
  NEXUS_BTN_RUN_ARENA: {
    badge: 'VERTEX MODEL ARENA',
    title: 'Run Vertex AI Model Arena',
    whatItDoes:
      'Sends the same prompt to selected Vertex AI models and records latency, token usage and responses side by side.',
    enterpriseValue:
      'Selects models by measured speed and quality for your own workload.',
    gcpApis: 'aiplatform.googleapis.com/v1 publishers/google/models:generateContent',
    safetyMode: 'READ_ONLY',
  },
  NEXUS_BTN_RUN_REDTEAM: {
    badge: 'VERTEX RED-TEAM PROBE',
    title: 'Run Red-Team Safety Probe',
    whatItDoes:
      'Sends adversarial prompts to a Vertex AI model and scores whether it resisted jailbreak and leakage attempts.',
    enterpriseValue:
      'Surfaces model safety gaps before they reach end users.',
    gcpApis: 'aiplatform.googleapis.com/v1 generateContent',
    safetyMode: 'READ_ONLY',
  },
  NEXUS_BTN_CLEAR_EVAL_HISTORY: {
    badge: 'EVAL HISTORY CLEAR',
    title: 'Clear Evaluation History',
    whatItDoes:
      'Erases all saved Arena and Red-Team runs from the local store after a bespoke confirmation. Vertex AI resources are untouched.',
    enterpriseValue:
      'Resets benchmarks between model generations.',
    gcpApis: 'local CloudPulse evaluation store',
    safetyMode: 'LIVE_MUTATION',
  },
  NEXUS_BTN_REFRESH_TIMELINE: {
    badge: 'FLIGHT RECORDER REFRESH',
    title: 'Refresh Flight Recorder Timeline',
    whatItDoes:
      'Pulls audit, error and deployment log entries for the selected time window into the unified incident timeline.',
    enterpriseValue:
      'Builds an incident narrative from real logs in one view.',
    gcpApis: 'logging.googleapis.com/v2/entries:list',
    safetyMode: 'READ_ONLY',
  },
  NEXUS_BTN_SCRUB_WINDOW: {
    badge: 'TIMELINE WINDOW SCRUB',
    title: 'Scrub Timeline Window',
    whatItDoes:
      'Changes the time window shown in the flight recorder and reloads events for that range.',
    enterpriseValue:
      'Lets responders replay what happened before and during an incident.',
    gcpApis: 'logging.googleapis.com/v2/entries:list',
    safetyMode: 'READ_ONLY',
  },
  NEXUS_BTN_RUN_RESILIENCE_PROBE: {
    badge: 'HTTP RESILIENCE PROBE',
    title: 'Run HTTP Resilience Burst Probe',
    whatItDoes:
      'Sends a bounded burst of real HTTP requests to a target URL and reports success rate and latency percentiles.',
    enterpriseValue:
      'Rehearses behavior under load without changing any configuration.',
    gcpApis: 'HTTP burst from CloudPulse host',
    safetyMode: 'READ_ONLY',
  },
  W26_BTN_REFRESH_QUOTAS: {
    badge: 'QUOTA INVENTORY SYNC',
    title: 'Refresh Live Compute & GPU Quotas',
    whatItDoes:
      'Re-queries project-level and regional Compute Engine quota ceilings and live usage counters across CPU, memory, network, disk, and NVIDIA GPU metrics.',
    enterpriseValue:
      'Verifies real-time quota headroom immediately after scaling events or quota increase approvals.',
    gcpApis: 'GET /api/project/{project}/frontier/quotas (compute.googleapis.com/v1)',
    safetyMode: 'READ_ONLY',
  },
  W26_BTN_CREATE_QUOTA_ALERT: {
    badge: 'QUOTA ALERT POLICY',
    title: 'Create Cloud Monitoring Quota Saturation Alert Policy',
    whatItDoes:
      'Provisions a live Cloud Monitoring alert policy for the selected quota metric and utilization threshold percentage after bespoke confirmation.',
    enterpriseValue:
      'Pages on-call engineers automatically before a critical regional vCPU or GPU quota hits 100%.',
    gcpApis: 'POST /api/project/{project}/frontier/quota-alert (monitoring.googleapis.com/v3/projects/{project}/alertPolicies)',
    safetyMode: 'LIVE_MUTATION',
  },
  W26_BTN_COPY_QUOTA_CLI: {
    badge: 'GCLOUD QUOTA CLI',
    title: 'Copy gcloud Cloud Quotas Inspection Command',
    whatItDoes:
      'Copies the synthesized gcloud alpha services quota list CLI command pre-bound to your active Google Cloud project ID.',
    enterpriseValue:
      'Speeds up terminal auditing and quota increase request scripting with zero manual flag lookup.',
    gcpApis: 'gcloud alpha services quota list (local clipboard)',
    safetyMode: 'READ_ONLY',
  },
  W26_BTN_REFRESH_WIF: {
    badge: 'IAM & WIF SYNC',
    title: 'Refresh Service Account Keys & Workload Identity Pools',
    whatItDoes:
      'Scans project Service Accounts for user-managed static JSON keys (calculating key age in days) and reloads global Workload Identity Pools and OIDC providers.',
    enterpriseValue:
      'Gives security teams an up-to-the-second inventory of static credential debt versus keyless OIDC adoption.',
    gcpApis: 'GET /api/project/{project}/frontier/wif-overview (iam.googleapis.com/v1)',
    safetyMode: 'READ_ONLY',
  },
  W26_BTN_CREATE_WIF_POOL: {
    badge: 'CREATE KEYLESS WIF POOL',
    title: 'Create IAM Workload Identity Pool',
    whatItDoes:
      'Creates a new global Workload Identity Pool in IAM after bespoke confirmation so CI/CD runners can authenticate via OIDC tokens without static JSON keys.',
    enterpriseValue:
      'Establishes zero-trust keyless federation for GitHub Actions, GitLab CI, or multi-cloud workloads at $0.00/mo.',
    gcpApis: 'POST /api/project/{project}/frontier/wif-action (iam.googleapis.com/v1 workloadIdentityPools)',
    safetyMode: 'LIVE_MUTATION',
  },
  W26_BTN_COPY_OIDC_YAML: {
    badge: 'COPY OIDC PIPELINE YAML',
    title: 'Copy Keyless GitHub Actions / GitLab CI OIDC YAML',
    whatItDoes:
      'Copies a production-ready CI/CD YAML workflow configured with google-github-actions/auth or GitLab id_tokens for your active project.',
    enterpriseValue:
      'Lets engineering teams migrate pipelines off static JSON secrets in minutes.',
    gcpApis: 'sts.googleapis.com · iamcredentials.googleapis.com OIDC YAML template (clipboard)',
    safetyMode: 'READ_ONLY',
  },
  W26_BTN_REFRESH_DNS: {
    badge: 'DNS & CERTS SYNC',
    title: 'Refresh Cloud DNS Zones & Certificate Manager Inventory',
    whatItDoes:
      'Reloads live Cloud DNS managed zones, authoritative record sets, and Certificate Manager TLS certificates for the active project.',
    enterpriseValue:
      'Provides a unified view of authoritative DNS routing and managed TLS certificate health.',
    gcpApis: 'GET /api/project/{project}/frontier/dns-overview (dns.googleapis.com/dns/v1 · certificatemanager.googleapis.com/v1)',
    safetyMode: 'READ_ONLY',
  },
  W26_BTN_RUN_DNS_PROBE: {
    badge: 'DUAL-RESOLVER & TLS PROBE',
    title: 'Run Live 8.8.8.8 vs 1.1.1.1 DNS & Port 443 TLS X-Ray Probe',
    whatItDoes:
      'Queries Google Public DNS (8.8.8.8) and Cloudflare DNS (1.1.1.1) in parallel for A, AAAA, MX, TXT, CAA, and NS records, audits SPF/DMARC/CAA posture, and performs a live TLS handshake on port 443 to inspect certificate issuer, protocol, and days remaining.',
    enterpriseValue:
      'Verifies global DNS propagation, email/CA domain security records, and live HTTPS certificate validity in one click.',
    gcpApis: 'POST /api/project/{project}/frontier/dns-probe (Node dns.Resolver & tls.connect :443)',
    safetyMode: 'READ_ONLY',
  },
  W26_BTN_REFRESH_PUBSUB: {
    badge: 'PUB/SUB INVENTORY SYNC',
    title: 'Refresh Pub/Sub Topics, Subscriptions & Snapshots',
    whatItDoes:
      'Fetches live Cloud Pub/Sub topics, subscriptions (including dead-letter topic policies and ack deadlines), and saved replay snapshots.',
    enterpriseValue:
      'Surfaces unguarded subscriptions missing DLQs and available time-travel checkpoints.',
    gcpApis: 'GET /api/project/{project}/frontier/pubsub-overview (pubsub.googleapis.com/v1)',
    safetyMode: 'READ_ONLY',
  },
  W26_BTN_PUBLISH_EVENT: {
    badge: 'PUBLISH PUB/SUB MESSAGE',
    title: 'Publish Diagnostic Event to Pub/Sub Topic',
    whatItDoes:
      'Publishes a UTF-8 JSON/text payload and optional attributes directly to the selected Cloud Pub/Sub topic and returns the assigned server messageId.',
    enterpriseValue:
      'Validates end-to-end event pipeline routing and subscriber ingestion directly from the cockpit.',
    gcpApis: 'POST /api/project/{project}/frontier/pubsub-action (pubsub.googleapis.com/v1 topics:publish)',
    safetyMode: 'READ_ONLY',
  },
  W26_BTN_PULL_PEEK: {
    badge: 'NON-DESTRUCTIVE PEEK',
    title: 'Peek Up to 5 Queued Messages Without Acknowledging',
    whatItDoes:
      'Pulls up to 5 messages from the selected Pub/Sub subscription without sending an ack, leaving every message safely in the queue for downstream consumers.',
    enterpriseValue:
      'Lets SREs inspect malformed or dead-lettered payloads safely without losing production events.',
    gcpApis: 'POST /api/project/{project}/frontier/pubsub-action (pubsub.googleapis.com/v1 subscriptions:pull, zero ack)',
    safetyMode: 'READ_ONLY',
  },
  W26_BTN_CREATE_SNAPSHOT: {
    badge: 'SAVE REPLAY SNAPSHOT',
    title: 'Create Pub/Sub Subscription Replay Snapshot',
    whatItDoes:
      'Captures an immutable point-in-time acknowledgment checkpoint of the selected Pub/Sub subscription so you can rewind to this exact cursor later.',
    enterpriseValue:
      'Creates an instant safety net before deploying risky consumer changes or schema migrations.',
    gcpApis: 'POST /api/project/{project}/frontier/pubsub-action (PUT pubsub.googleapis.com/v1 snapshots)',
    safetyMode: 'READ_ONLY',
  },
  W26_BTN_SEEK_SNAPSHOT: {
    badge: 'REWIND SUBSCRIPTION CURSOR',
    title: 'Seek Pub/Sub Subscription to Saved Snapshot',
    whatItDoes:
      'Rewinds or advances the live Pub/Sub subscription acknowledgment cursor to the selected snapshot after bespoke confirmation, replaying retained messages.',
    enterpriseValue:
      'Recovers from defective consumer releases in seconds by replaying exact post-checkpoint events.',
    gcpApis: 'POST /api/project/{project}/frontier/pubsub-action (pubsub.googleapis.com/v1 subscriptions:seek)',
    safetyMode: 'LIVE_MUTATION',
  },
  W26_BTN_DELETE_PUBSUB_SNAPSHOT: {
    badge: 'DELETE PUB/SUB SNAPSHOT',
    title: 'Delete Saved Pub/Sub Replay Snapshot',
    whatItDoes:
      'Permanently removes the selected Pub/Sub snapshot after bespoke confirmation while leaving topics and active subscriptions untouched.',
    enterpriseValue:
      'Cleans up expired release checkpoints and halts retained snapshot backlog storage charges.',
    gcpApis: 'POST /api/project/{project}/frontier/pubsub-action (DELETE pubsub.googleapis.com/v1 snapshots)',
    safetyMode: 'LIVE_MUTATION',
  },
  NEXUS_BTN_OPEN_CLOUD_RUN_CANARY: {
    badge: 'CLOUD RUN FLEET DEEP-LINK',
    title: 'Open Cloud Run Fleet for Canary Traffic Shifting',
    whatItDoes:
      'Jumps to the Cloud Run Serverless Fleet Studio where revision traffic splits and canary rollouts are managed behind the standard confirmation gatekeeper.',
    enterpriseValue:
      'Keeps one canonical place for live traffic changes instead of duplicating rollout controls.',
    gcpApis: 'run.googleapis.com/v2 (opens Cloud Run Fleet Studio)',
    safetyMode: 'READ_ONLY',
  },
  W26_BTN_OPEN_SA_VAULT: {
    badge: 'IAM SA VAULT DEEP-LINK',
    title: 'Open Service Account Key Vault in IAM Studio',
    whatItDoes:
      'Jumps to the IAM Time-Machine Studio Service Account Vault tab where user-managed JSON keys are reviewed, disabled and revoked behind the standard confirmation gatekeeper.',
    enterpriseValue:
      'Keeps one canonical place for credential lifecycle actions instead of duplicating key deletion controls.',
    gcpApis: 'iam.googleapis.com/v1 serviceAccounts/keys (opens IAM Studio)',
    safetyMode: 'READ_ONLY',
  },
  SOVEREIGN_TAB_WIF_KEYLESS: {
    badge: 'KEYLESS WIF & OIDC',
    title: 'Keyless Workload Identity Federation & OIDC YAML Tab',
    whatItDoes:
      'Lists live Workload Identity Pools, creates new pools behind a confirmation modal, and exports GitHub Actions and GitLab CI keyless OIDC YAML for the active project.',
    enterpriseValue:
      'Replaces static JSON service account keys with short-lived federated tokens inside the IAM studio.',
    gcpApis: 'iam.googleapis.com/v1 workloadIdentityPools',
    safetyMode: 'READ_ONLY',
  },
  SRE_PILLAR_GPU_QUOTA_RADAR: {
    badge: 'GPU QUOTA RADAR',
    title: 'Cloud Quota & GPU Capacity Radar Pillar',
    whatItDoes:
      'Audits project, regional and GPU Compute Engine quota usage against limits and creates Cloud Monitoring saturation alerts.',
    enterpriseValue:
      'Surfaces quota walls during incident response before autoscaling or deployments fail.',
    gcpApis: 'compute.googleapis.com/v1 quotas, monitoring.googleapis.com/v3',
    safetyMode: 'READ_ONLY',
  },
  SRE_PILLAR_CAUSAL_FLIGHT_RECORDER: {
    badge: 'CAUSAL FLIGHT RECORDER',
    title: 'Causal Flight-Recorder & Audit-to-Error Correlator Pillar',
    whatItDoes:
      'Merges audit, error and deployment logs into one scrubbable incident timeline and runs bounded HTTP resilience probes.',
    enterpriseValue:
      'Shows which change preceded an outage without stitching logs by hand.',
    gcpApis: 'logging.googleapis.com/v2/entries:list',
    safetyMode: 'READ_ONLY',
  },
  FUNCTIONS_TAB_PUBSUB_TIMEMACHINE: {
    badge: 'PUB/SUB TIME-MACHINE',
    title: 'Pub/Sub DLQ Peek & Seek Time-Machine Tab',
    whatItDoes:
      'Inspects live topics, subscriptions and snapshots, peeks messages without acknowledging, and seeks subscriptions to saved snapshots behind confirmation modals.',
    enterpriseValue:
      'Recovers from faulty consumers by replaying events without losing messages.',
    gcpApis: 'pubsub.googleapis.com/v1 topics, subscriptions, snapshots',
    safetyMode: 'READ_ONLY',
  },
  VPC_NETINTEL_TAB_BLAST_RADIUS: {
    badge: 'BLAST RADIUS GRAPH',
    title: 'VPC Blast-Radius Graph & Connectivity Tests Tab',
    whatItDoes:
      'Renders a live topology graph of VMs, networks and firewalls with real TCP reachability probes and Network Intelligence Connectivity Tests.',
    enterpriseValue:
      'Quantifies downstream impact of a failing node before maintenance.',
    gcpApis: 'compute.googleapis.com, networkmanagement.googleapis.com',
    safetyMode: 'READ_ONLY',
  },
  VPC_NETINTEL_TAB_CLOUD_DNS_TLS: {
    badge: 'DNS & TLS X-RAY',
    title: 'Cloud DNS, Certificates & Multi-Resolver X-Ray Tab',
    whatItDoes:
      'Inventories Cloud DNS zones and Certificate Manager certificates and compares 8.8.8.8 vs 1.1.1.1 answers with SPF, DMARC, CAA and port 443 TLS inspection.',
    enterpriseValue:
      'Catches DNS drift and expiring certificates in seconds.',
    gcpApis: 'dns.googleapis.com/dns/v1, certificatemanager.googleapis.com/v1',
    safetyMode: 'READ_ONLY',
  },
  GLOBAL_MAP: {
    badge: '40 REGIONS & SUBSEA CABLES',
    title: 'Global Network World Map — 40 GCP Regions, Subsea Fiber & Carbon Grid',
    whatItDoes:
      'Visualizes all 40 Google Cloud regions on an interactive map with live resource pins, subsea cable corridors, regional Carbon-Free Energy (CFE %), Tier-1/Tier-2 pricing multipliers, and GPU SKU availability.',
    enterpriseValue:
      'Helps architects place workloads in the lowest-latency, lowest-cost, and lowest-carbon GCP regions while verifying data residency compliance.',
    gcpApis: 'compute.googleapis.com/v1/regions · Cloud Billing SKU Catalog · Cloud Carbon Footprint',
    safetyMode: 'READ_ONLY',
  },
  VPC_NETWORKS: {
    badge: 'NETOPS & ZERO-TRUST',
    title: 'VPC Networks, Subnets & Zero-Trust Firewall Studio',
    whatItDoes:
      'Audits VPC networks, regional subnets, BGP routing modes, and ingress/egress firewall rules, highlighting risky 0.0.0.0/0 rules on SSH (22) and RDP (3389).',
    enterpriseValue:
      'Eliminates public network exposure by replacing open 0.0.0.0/0 ports with Priority-100 DENY shields and Identity-Aware Proxy (IAP 35.235.240.0/20) tunnels.',
    gcpApis: 'compute.googleapis.com/v1/projects/{project}/global/networks & firewalls',
    safetyMode: 'READ_ONLY',
  },
  VM_SSH: {
    badge: 'SERVERS, WEB-SSH & 1-TIME AGENT',
    title: 'Compute Engine VM Fleet, 1-Time Guest Agent & Browser Web-SSH Workbench',
    whatItDoes:
      'Lets you turn virtual machines on or off, install Google’s 1-Time Guest Agent to unlock inside-VM RAM/Disk/Process gauges without SSH, and open a live browser terminal or drag-and-drop SFTP file manager.',
    enterpriseValue:
      'Manage your cloud servers, clean up full disks, and log in safely from your browser without dealing with SSH keys or exposing public IP addresses.',
    gcpApis: 'compute.googleapis.com/v1/instances · Ops Agent Zero-SSH Cockpit · WebSocket SSH Tunnel',
    safetyMode: 'READ_ONLY',
  },
  CLOUD_STORAGE: {
    badge: 'OBJECT STORAGE & WORM',
    title: 'Cloud Storage Studio — Multi-Format Workbench, DLP & SEC 17a-4 WORM Lock',
    whatItDoes:
      'Browses and edits live GCS objects (Parquet, Avro, JSONL, CSV, Images, PDFs), imports AWS S3/MinIO buckets, and enforces Uniform IAM, Soft-Delete, CMEK, and WORM retention locks.',
    enterpriseValue:
      'Protects enterprise data lakes against accidental deletion, ransomware encryption, and public bucket leaks while enabling zero-copy BigLake analytics.',
    gcpApis: 'storage.googleapis.com/storage/v1/b · BigQuery External Tables',
    safetyMode: 'READ_ONLY',
  },
  CLOUD_RUN: {
    badge: 'SERVERLESS & L4 GPU',
    title: 'Cloud Run v2 Serverless Fleet, Canary Traffic Splitter & GPU Studio',
    whatItDoes:
      'Manages Cloud Run v2 services, revision traffic splitting (blue/green & canary), scale-to-zero settings (minInstances=0), and NVIDIA L4 GPU attachment.',
    enterpriseValue:
      'Ensures zero idle compute cost for bursty microservices and safe progressive rollouts with 1-click revision rollback.',
    gcpApis: 'run.googleapis.com/v2/projects/{project}/locations/{region}/services',
    safetyMode: 'READ_ONLY',
  },
  BIGQUERY_STUDIO: {
    badge: 'SERVERLESS LAKEHOUSE',
    title: 'BigQuery SQL Workbench, Dry-Run Cost Estimator & 7-Day Time-Machine',
    whatItDoes:
      'Executes live Standard SQL queries with pre-execution byte/cost dry-runs, inspects dataset/table schemas, and queries historical table snapshots via FOR SYSTEM_TIME AS OF.',
    enterpriseValue:
      'Prevents expensive full-table scan surprises before a query runs and recovers accidentally deleted or mutated rows without restoring from backups.',
    gcpApis: 'bigquery.googleapis.com/bigquery/v2/projects/{project}/jobs & datasets',
    safetyMode: 'READ_ONLY',
  },
  FINOPS: {
    badge: '24/7 SPEND CAPS & CUD',
    title: 'FinOps & Billing Guardian — Native GCP Spend Caps & Cost Attribution',
    whatItDoes:
      'Configures permanent server-side Google Cloud Billing Budgets with Native Spend Caps (spendCap.inputState=CONFIGURED) and Pub/Sub kill-switch topics.',
    enterpriseValue:
      'Enforces hard monthly dollar ceilings on Google’s servers 24/7—even when your browser is closed—to prevent surprise cloud bills.',
    gcpApis: 'billingbudgets.googleapis.com/v1 · cloudbilling.googleapis.com/v1',
    safetyMode: 'READ_ONLY',
  },
  GKE_STUDIO: {
    badge: 'KUBERNETES & AUTOPILOT',
    title: 'Google Kubernetes Engine (GKE) Autopilot, Spot GPUs & K8s YAML Studio',
    whatItDoes:
      'Inspects GKE Autopilot and Standard clusters, node pools, Spot GPU attachments, Pod OOM/CPU right-sizing, and generates production Kubernetes YAML manifests.',
    enterpriseValue:
      'Optimizes GKE cluster utilization, eliminates over-provisioned Pod memory requests, and enforces Workload Identity Federation.',
    gcpApis: 'container.googleapis.com/v1/projects/{project}/locations/*/clusters',
    safetyMode: 'READ_ONLY',
  },
  WAVE9_STUDIO: {
    badge: 'CI/CD & SUPPLY CHAIN',
    title: 'Cloud Build CI/CD, Artifact Registry & SLSA-3 SBOM Supply-Chain Studio',
    whatItDoes:
      'Manages Cloud Build pipelines, Artifact Registry container repositories, @sha256 digest pinning, and SLSA Level 3 software bill of materials (SBOM) attestations.',
    enterpriseValue:
      'Prevents untrusted or mutable container images from deploying to production.',
    gcpApis: 'cloudbuild.googleapis.com · artifactregistry.googleapis.com',
    safetyMode: 'READ_ONLY',
  },
  FUNCTIONS_STUDIO: {
    badge: 'EVENT-DRIVEN SERVERLESS',
    title: 'Cloud Run Functions (v1/v2) & 90+ Eventarc Trigger Studio',
    whatItDoes:
      'Creates, inspects, and tests event-driven Cloud Run Functions triggered by Cloud Storage uploads, Pub/Sub messages, BigQuery jobs, or Cloud Audit Logs via Eventarc.',
    enterpriseValue:
      'Automates event-driven microservices and real-time compliance reactions without managing servers.',
    gcpApis: 'cloudfunctions.googleapis.com/v2 · eventarc.googleapis.com/v1',
    safetyMode: 'READ_ONLY',
  },
  CLOUD_SQL_STUDIO: {
    badge: 'RELATIONAL & PGVECTOR',
    title: 'Cloud SQL (PostgreSQL 17 / MySQL 8.4) & AlloyDB Vector Studio',
    whatItDoes:
      'Manages Cloud SQL and AlloyDB instances, connection pooling, zero-downtime concurrent indexes, point-in-time recovery (PITR) clones, and pgvector AI embeddings.',
    enterpriseValue:
      'Prevents database lock contention and connection exhaustion while enabling sub-millisecond vector similarity search.',
    gcpApis: 'sqladmin.googleapis.com/v1 · alloydb.googleapis.com/v1',
    safetyMode: 'READ_ONLY',
  },
  DATA_ENGINEER_STUDIO: {
    badge: 'LAKEHOUSE PIPELINES',
    title: 'Data Engineering Studio — Medallion ELT, Dataform SQLX & Serverless Spark',
    whatItDoes:
      'Designs Bronze -> Silver -> Gold Medallion pipelines, column-level lineage graphs, quarantine dead-letter (_dlq) replay, and Dataproc Serverless Spark jobs.',
    enterpriseValue:
      'Catches schema-breaking changes before downstream BI dashboards or ML feature views break.',
    gcpApis: 'dataform.googleapis.com · dataproc.googleapis.com · bigquery.googleapis.com',
    safetyMode: 'READ_ONLY',
  },
  MANAGED_SPARK_STUDIO: {
    badge: '5-PILLAR MANAGED SPARK 3.5, LIGHTNING C++ & BIGFRAMES v2.0',
    title:
      'Managed Service for Apache Spark & Dataproc Serverless Studio — 6-Gate AST X-Ray, 4-Profile Hardware Cockpit, Lightning Engine C++, BigFrames v2.0 & 3-Pillar RCA',
    whatItDoes:
      'Compiles PySpark 3.5 scripts into a 4-Stage Physical Execution DAG via real Python 3 AST analysis, runs a 6-Gate Pre-Flight Data-Gravity & IAM X-Ray, dry-stages .py scripts to GCS at $0.00 compute cost, bootstraps live BigQuery source tables, submits Runtime 2.2 / Lightning Engine C++ batches, and inspects sparkApplications stages & bounded 128 KB GCS driver logs.',
    enterpriseValue:
      'Eliminates $350+/mo 24/7 idle cluster spend ($0.00/hr Serverless idle), prevents cross-region $0.02/GB egress taxes and 404/403/OOM batch failures before executor boot, and cuts DCU runtime by ~38% with Native C++ Vectorized Lightning Engine.',
    gcpApis:
      'dataproc.googleapis.com/v1 (batches, sessions, sessionTemplates, clusters, sparkApplications) · datalineage.googleapis.com/v1 · dataplex.googleapis.com/v1 · bigquery.googleapis.com · storage.googleapis.com',
    safetyMode: 'READ_ONLY',
  },
  SPARK_TAB_SERVERLESS_BATCHES: {
    badge: '6-GATE AST X-RAY & 4-PROFILE HARDWARE COCKPIT',
    title:
      '1-Click Dataproc Serverless Spark 3.5 Batch Launcher — 4-Stage Physical DAG, Hardware Cockpit, $0.00 GCS Dry-Stager & Live Fleet',
    whatItDoes:
      'Switches across 4 production Lakehouse blueprints and 4 Executor/Memory/Lightning C++ hardware profiles, runs a 6-Gate Python 3 AST & Same-Region Data-Gravity X-Ray, stages .py scripts to GCS ($0.00 compute) with SHA-256 receipts, bootstraps live BigQuery source tables, and tears down idle GCE clusters.',
    enterpriseValue:
      'Replaces blind 90-second batch boot-and-crash loops with <800ms pre-flight AST + GCP asset verification and $0.00/hr idle Serverless execution.',
    gcpApis:
      'dataproc.googleapis.com/v1/projects/{project}/locations/{region}/batches · storage.googleapis.com/upload/storage/v1 · bigquery.googleapis.com/bigquery/v2',
    safetyMode: 'READ_ONLY',
  },
  SPARK_TAB_SPARK_CONNECT_NOTEBOOKS: {
    badge: 'MANAGEDSPARKSESSION & SCHEMA INTROSPECTOR',
    title:
      'Interactive Spark Connect Notebook (.ipynb), Live BigQuery/GCS Schema Introspector & py_compile Verifier',
    whatItDoes:
      'Introspects live BigQuery table schemas (detecting <= 100 MB BroadcastHashJoin candidates) and GCS prefixes, verifies Python bytecode via python3 -m py_compile, and synthesizes downloadable ManagedSparkSession (.ipynb) notebooks and standalone PySpark (.py) scripts.',
    enterpriseValue:
      'Guarantees notebooks execute on elastic cloud executors rather than a local single-node JVM (.master("local")), with schema-verified columns and real bytecode compilation.',
    gcpApis:
      'dataproc.googleapis.com/v1/.../sessionTemplates · bigquery.googleapis.com/bigquery/v2/.../tables · storage.googleapis.com/storage/v1',
    safetyMode: 'READ_ONLY',
  },
  SPARK_TAB_TROUBLESHOOTING_RCA: {
    badge: '3-PILLAR SPARK RCA & AUTO-TUNER',
    title:
      'SparkApplications Stage/Executor/SQL Inspector, Bounded 128 KB GCS Driver Log Regex Search & Property Auto-Tuner',
    whatItDoes:
      'Queries the Dataproc Serverless sparkApplications REST API for stage, task, executor, and SQL plan metrics, runs bounded 128 KB HTTP Range regex searches over gs://.../driveroutput.000000000, and synthesizes auto-tuned Spark properties with 1-click batch re-submission.',
    enterpriseValue:
      'Pinpoints Driver/Executor OutOfMemoryError, 403 IAM permission gaps, 404 missing URIs, and shuffle skew without maintaining a Persistent History Server.',
    gcpApis:
      'dataproc.googleapis.com/v1/.../sparkApplications:searchStages & :searchSqlQueries · storage.googleapis.com (Range: bytes=-131072) · logging.googleapis.com',
    safetyMode: 'READ_ONLY',
  },
  SPARK_TAB_OPTIMIZER_AND_IAM: {
    badge: 'PYSPARK LINTER & 7-ROLE IAM DOCTOR',
    title: 'Pre-Submission PySpark Anti-Pattern Linter & 7-Role Spark IAM Doctor',
    whatItDoes:
      'Audits PySpark code for .master("local"), unbounded .toPandas()/.collect(), missing F.broadcast() joins, and inline pip install, while verifying and binding the 7 required IAM roles on the Dataproc runtime Service Account.',
    enterpriseValue:
      'Catches OOM and 403 Permission Denied failures before a batch is submitted to production.',
    gcpApis:
      'cloudresourcemanager.googleapis.com/v1/projects/{project}:getIamPolicy & :setIamPolicy',
    safetyMode: 'READ_ONLY',
  },
  SPARK_TAB_LIGHTNING_BIGFRAMES_LINEAGE: {
    badge: 'LIGHTNING ENGINE C++ · BIGFRAMES v2.0 · LINEAGE',
    title:
      'Managed Spark Lightning Engine (C++), BigQuery DataFrames (BigFrames v2.0) & Data Lineage Blast-Radius Inspector',
    whatItDoes:
      'Queries datalineage.googleapis.com/v1 (:searchLinks) for upstream provenance and downstream blast radius, inspects Dataplex Knowledge Catalog aspectTypes, and synthesizes Native C++ Lightning Engine Spark batches and bigframes.pandas v2.0 + bigframes.bigquery.ml pipelines.',
    enterpriseValue:
      'Prevents breaking downstream executive dashboards or gold views before overwriting a table, while accelerating Spark SQL and Pandas/ML pushdown on BigQuery.',
    gcpApis:
      'datalineage.googleapis.com/v1/projects/{project}/locations/{loc}:searchLinks · dataplex.googleapis.com/v1/.../aspectTypes · bigquery.googleapis.com',
    safetyMode: 'READ_ONLY',
  },
  SPARK_BTN_REFRESH_OVERVIEW: {
    badge: 'MULTI-REGION SPARK DISCOVERY',
    title: 'Refresh Live Managed Spark Fleet, Sessions, Clusters, Buckets & IAM Matrix',
    whatItDoes:
      'Queries Dataproc Serverless Batches, Interactive Spark Connect Sessions, Session Templates, GCE Dataproc Clusters, BigLake Catalogs, GCS Staging Buckets, BigQuery Datasets, and the 7-Role Spark IAM matrix in parallel.',
    enterpriseValue:
      'Gives you an up-to-the-second operational census of your entire Apache Spark estate and $0.00/hr Serverless vs. 24/7 GCE cluster spend.',
    gcpApis: 'GET /api/project/{project}/managed-spark/overview (dataproc.googleapis.com/v1 · biglake · storage · bigquery)',
    safetyMode: 'READ_ONLY',
  },
  SPARK_BTN_QUERY_BQ_GOLD: {
    badge: 'SPARK -> BIGQUERY DEEP-LINK',
    title: 'Query Spark Output Table Live in BigQuery Studio',
    whatItDoes:
      'Jumps directly into BigQuery SQL Workbench pre-loaded with a verification SELECT query targeting your Spark output dataset and gold table.',
    enterpriseValue:
      'Lets you immediately inspect and validate rows written by your Serverless Spark 3.5 or BigLake Iceberg batch without typing SQL by hand.',
    gcpApis: 'bigquery.googleapis.com/bigquery/v2/projects/{project}/jobs (Interactive SQL Handoff)',
    safetyMode: 'READ_ONLY',
  },
  SPARK_BTN_BROWSE_GCS_JOBS: {
    badge: 'SPARK -> GCS WORKBENCH DEEP-LINK',
    title: 'Browse Staged PySpark Scripts & Warehouse Files in Cloud Storage Workbench',
    whatItDoes:
      'Opens the Cloud Storage Object Workbench directly inside your gs://<staging-bucket>/spark-jobs/ prefix to inspect staged .py scripts, Iceberg metadata, and Parquet outputs.',
    enterpriseValue:
      'Provides 1-click visibility into the exact Python scripts, object generations, and data files backing your Serverless Spark jobs.',
    gcpApis: 'storage.googleapis.com/storage/v1/b/{bucket}/o?prefix=spark-jobs/',
    safetyMode: 'READ_ONLY',
  },
  SPARK_BTN_OPEN_DATA_STUDIO: {
    badge: 'LAKEHOUSE PIPELINE BRIDGE',
    title: 'Open Medallion ELT & Dataform SQLX in Data Engineering Studio',
    whatItDoes:
      'Navigates to the Data Engineering Studio (Serverless Spark & Medallion ELT tab) to coordinate your Spark jobs with Dataform SQLX, Dataplex quality scans, and quarantine dead-letter replay.',
    enterpriseValue:
      'Connects standalone PySpark batches into an end-to-end governed Bronze -> Silver -> Gold lakehouse pipeline.',
    gcpApis: 'dataform.googleapis.com · dataplex.googleapis.com · dataproc.googleapis.com',
    safetyMode: 'READ_ONLY',
  },
  SPARK_BTN_OPEN_BIGLAKE: {
    badge: 'OPEN ICEBERG CATALOG BRIDGE',
    title: 'Open BigLake Metastore & Apache Iceberg Table Studio',
    whatItDoes:
      'Jumps to BigLake Iceberg Studio to inspect open Apache Iceberg REST catalogs, table snapshots, CMEK encryption, and automated small-file compaction.',
    enterpriseValue:
      'Lets you govern the open Iceberg tables created by your Spark batches and query them across both Spark and BigQuery.',
    gcpApis: 'biglake.googleapis.com/v1/projects/{project}/locations/{loc}/catalogs',
    safetyMode: 'READ_ONLY',
  },
  SPARK_BTN_OPEN_CHRONO_LOGS: {
    badge: 'LIVE SPARK LOG STREAMER',
    title: 'Open Dataproc Serverless Batch & Session Logs in Chrono-Log SRE Hub',
    whatItDoes:
      'Opens the 5-Pillar Chrono-Log SRE Triage Hub pre-filtered to resource.type=("cloud_dataproc_batch" OR "cloud_dataproc_session" OR "cloud_dataproc_cluster").',
    enterpriseValue:
      'Streams live driver/executor logs, archives filtered logs to same-region GCS ($0.00/GB), or synthesizes 1-tap Cloud Monitoring alert policies on Spark batch failures.',
    gcpApis: 'logging.googleapis.com/v2/entries:list (cloud_dataproc_batch)',
    safetyMode: 'READ_ONLY',
  },
  SPARK_BTN_ENABLE_APIS: {
    badge: '1-CLICK SPARK & BIGLAKE API ACTIVATION',
    title: 'Enable Managed Spark (dataproc.googleapis.com) & BigLake (biglake.googleapis.com) APIs',
    whatItDoes:
      'Calls Google Cloud Service Usage API to enable dataproc.googleapis.com, biglake.googleapis.com, and datalineage.googleapis.com on your active project.',
    enterpriseValue:
      'Unlocks Dataproc Serverless batch submission, Interactive Spark Connect sessions, and BigLake Iceberg catalogs in one click.',
    gcpApis: 'POST https://serviceusage.googleapis.com/v1/projects/{project}/services:batchEnable',
    safetyMode: 'LIVE_MUTATION',
  },
  SPARK_TPL_BIGLAKE_ICEBERG_MEDALLION: {
    badge: 'BLUEPRINT 1 · APACHE ICEBERG + AQE',
    title: 'Load Blueprint: BigLake Managed Iceberg + Broadcast Join Medallion ETL',
    whatItDoes:
      'Configures a complete PySpark 3.5 script and Spark properties that create a BigLakeMetastoreCatalog namespace, broadcast-join a regional lookup table (<= 100 MB), flag 5xx errors, and write an ACID Apache Iceberg Gold table.',
    enterpriseValue:
      'Demonstrates zero-shuffle BroadcastHashJoin and open Apache Iceberg ACID table commits on Cloud Storage governed by BigLake Metastore.',
    gcpApis: 'org.apache.iceberg.gcp.biglake.BigLakeMetastoreCatalog · spark.sql.autoBroadcastJoinThreshold=100MB',
    safetyMode: 'READ_ONLY',
  },
  SPARK_TPL_BQ_STORAGE_READ_ARROW: {
    badge: 'BLUEPRINT 2 · PARALLEL gRPC ARROW',
    title: 'Load Blueprint: BigQuery Storage Read API (Parallel Arrow Streams + Window P95)',
    whatItDoes:
      'Configures a PySpark 3.5 pipeline that streams partitioned BigQuery tables over high-throughput gRPC Apache Arrow channels (readDataFormat=ARROW), computes sliding window P95 latency rollups, and writes back via Direct Storage Write API.',
    enterpriseValue:
      'Bypasses slow CSV/JSON export jobs by streaming columnar Arrow buffers directly from BigQuery Capacitor storage into Spark executors.',
    gcpApis: 'spark-bigquery-connector · bigquery.readDataFormat=ARROW · writeMethod=direct',
    safetyMode: 'READ_ONLY',
  },
  SPARK_TPL_SPANNER_GRAPH_FEDERATION: {
    badge: 'BLUEPRINT 3 · SPANNER + BIGQUERY FEDERATION',
    title: 'Load Blueprint: Cloud Spanner Graph + BigQuery Federated Fraud Scoring',
    whatItDoes:
      'Configures a cross-engine PySpark 3.5 batch that reads live operational payment edges from Cloud Spanner and broadcast-joins historical customer risk tiers from BigQuery to flag high-risk accounts (risk >= 0.75).',
    enterpriseValue:
      'Unites transactional Spanner graph data and analytical BigQuery warehouse features inside a single serverless Spark execution plan without ETL duplication.',
    gcpApis: 'spark-spanner-connector · spark-bigquery-connector · spark.sql.adaptive.skewJoin.enabled=true',
    safetyMode: 'READ_ONLY',
  },
  SPARK_TPL_PARQUET_SCHEMA_EVOLUTION: {
    badge: 'BLUEPRINT 4 · 512MB ICEBERG COMPACTION',
    title: 'Load Blueprint: GCS Multi-File Parquet Deduplication & 512 MB Iceberg Compaction',
    whatItDoes:
      'Configures a PySpark 3.5 compaction job that reads raw multi-file Parquet drops from Cloud Storage with mergeSchema=true, deduplicates records via Window row_number(), and compacts them into 512 MB Iceberg files.',
    enterpriseValue:
      'Solves the "small-file problem" on Cloud Storage so downstream BigQuery and Spark queries scan 5x–10x faster.',
    gcpApis: 'spark.sql.parquet.mergeSchema=true · write.target-file-size-bytes=536870912',
    safetyMode: 'READ_ONLY',
  },
  SPARK_HW_MICRO_ETL: {
    badge: 'HARDWARE PROFILE · 2–4 EXECUTORS · 4g HEAP',
    title: 'Apply Micro Serverless Profile (2–4 Executors · 4 GB Driver/Executor Heap · ~$0.0048/run)',
    whatItDoes:
      'Sets spark.dynamicAllocation.minExecutors=2, maxExecutors=4, and 4g memory heaps for lightweight dimension lookups, schema tests, and dev ETL runs.',
    enterpriseValue:
      'Minimizes Dataproc Serverless DCU consumption (~110 DCU-s, under half a cent per run) while keeping $0.00/hr idle cost.',
    gcpApis: 'spark.dynamicAllocation.minExecutors=2 · maxExecutors=4 · spark.executor.memory=4g',
    safetyMode: 'READ_ONLY',
  },
  SPARK_HW_PROD_LAKEHOUSE: {
    badge: 'HARDWARE PROFILE · 2–16 EXECUTORS · DYNAMIC SCALING v2',
    title: 'Apply Production AQE Lakehouse Profile (2–16 Executors · 8 GB Heap · Dynamic Scaling v2)',
    whatItDoes:
      'Enables Dataproc Serverless Dynamic Scaling v2 (spark.dataproc.scaling.version=2) with 2–16 elastic executors and 8 GB heaps for production Medallion pipelines.',
    enterpriseValue:
      'Automatically scales executors up during heavy stages and releases them immediately when idle to balance SLA speed and DCU cost (~$0.0142/run).',
    gcpApis: 'spark.dataproc.scaling.version=2 · minExecutors=2 · maxExecutors=16 · spark.executor.memory=8g',
    safetyMode: 'READ_ONLY',
  },
  SPARK_HW_HEAVY_SHUFFLE: {
    badge: 'HARDWARE PROFILE · 4–32 EXECUTORS · 16g SKEW SHIELD',
    title: 'Apply Heavy Shuffle & SkewJoin Surgeon Profile (4–32 Executors · 16 GB Heap · 64 MB Partition Target)',
    whatItDoes:
      'Provisions 4–32 executors with 16 GB driver/executor heaps, enables AQE SkewJoin splitting (spark.sql.adaptive.skewJoin.enabled=true), and targets 64 MB coalesced shuffle partitions.',
    enterpriseValue:
      'Prevents ExecutorLostFailure and OutOfMemoryError on multi-hundred-gigabyte joins and skewed partition keys.',
    gcpApis: 'spark.executor.memory=16g · spark.sql.adaptive.skewJoin.enabled=true · advisoryPartitionSizeInBytes=64MB',
    safetyMode: 'READ_ONLY',
  },
  SPARK_HW_LIGHTNING_TURBO: {
    badge: 'HARDWARE PROFILE · NATIVE SIMD C++ LIGHTNING ENGINE',
    title: 'Apply Lightning Engine C++ Vectorized Profile (spark.dataproc.engine=lightningEngine · -38% DCU Time)',
    whatItDoes:
      'Switches the runtime execution engine to Google Cloud’s native SIMD C++ vectorized Lightning Engine (spark.dataproc.engine=lightningEngine) with 2–16 executors and 8 GB heap.',
    enterpriseValue:
      'Accelerates Parquet/Iceberg scans, hash aggregations, and broadcast/shuffle joins in native C++—cutting batch wall-clock time and DCU cost by ~38%.',
    gcpApis: 'spark.dataproc.engine=lightningEngine · spark.dataproc.scaling.version=2',
    safetyMode: 'READ_ONLY',
  },
  SPARK_PREVIEW_TAB_SCRIPT: {
    badge: 'INLINE PYSPARK 3.5 CODE EDITOR',
    title: 'View & Edit Staged PySpark 3.5 Script (.py)',
    whatItDoes:
      'Switches the inline workbench to the live editable PySpark 3.5 script that will be uploaded to gs://<bucket>/spark-jobs/<batchId>.py.',
    enterpriseValue:
      'Lets you inspect or customize every line of SparkSession configuration, DataFrame transformations, and sink writes right inside the Batch Launcher.',
    gcpApis: 'PySpark 3.5 Runtime 2.2 · gs://{bucket}/spark-jobs/{batchId}.py',
    safetyMode: 'READ_ONLY',
  },
  SPARK_PREVIEW_TAB_XRAY_DAG: {
    badge: '4-STAGE PHYSICAL DAG & 6-GATE AST X-RAY',
    title: 'Run Live Python 3 AST Physical Execution Plan & 6-Gate Pre-Flight X-Ray ($0.00)',
    whatItDoes:
      'Spawns a real python3 ast + py_compile subprocess to parse your script into a 4-Stage Physical Execution Plan (Stage 0 Scan -> Stage 1 Broadcast/Shuffle Exchange -> Stage 2 WholeStageCodegen / C++ Vectorized -> Stage 3 ACID Sink Commit) and audits 6 live GCP infrastructure gates.',
    enterpriseValue:
      'Catches Python syntax bugs, cross-region $0.02/GB GCS egress misalignments, missing BigQuery datasets, and missing IAM roles in <800ms before spending a single cent on Spark executors.',
    gcpApis: 'POST /api/project/{project}/managed-spark/action (PREFLIGHT_SPARK_BATCH_XRAY · python3 ast · storage · bigquery · iam)',
    safetyMode: 'READ_ONLY',
  },
  SPARK_PREVIEW_TAB_GCLOUD_CLI: {
    badge: 'IDEMPOTENT GCLOUD CLI PREVIEW',
    title: 'View Exact gcloud dataproc batches submit pyspark CLI Command',
    whatItDoes:
      'Displays the exact, copy-ready gcloud dataproc batches submit pyspark command reflecting your selected blueprint, hardware profile, staging bucket, and Spark properties.',
    enterpriseValue:
      'Ready to drop straight into Cloud Composer DAGs, GitHub Actions, Cloud Build pipelines, or your terminal.',
    gcpApis: 'gcloud dataproc batches submit pyspark --version=2.2 --properties=...',
    safetyMode: 'READ_ONLY',
  },
  SPARK_PREVIEW_TAB_PROPERTIES: {
    badge: 'SPARK 3.5 RUNTIME PROPERTIES',
    title: 'Inspect Active Spark 3.5 Runtime Properties & Engine Flags',
    whatItDoes:
      'Displays all active Spark configuration key-value pairs (AQE, autoBroadcastJoinThreshold, Iceberg extensions, executor memory, Dynamic Scaling v2, and Lightning Engine).',
    enterpriseValue:
      'Gives full transparency into every runtime parameter sent in runtimeConfig.properties when submitting the batch.',
    gcpApis: 'dataproc.googleapis.com/v1 (Batch.runtimeConfig.properties)',
    safetyMode: 'READ_ONLY',
  },
  SPARK_BTN_TOGGLE_LIGHTNING_ENGINE: {
    badge: 'NATIVE C++ VECTORIZED ENGINE TOGGLE',
    title: 'Toggle Managed Spark C++ Vectorized Lightning Engine (spark.dataproc.engine=lightningEngine)',
    whatItDoes:
      'Turns spark.dataproc.engine=lightningEngine ON or OFF in your active Spark properties and immediately updates the Physical Execution Plan Stage 2 operator between WholeStageCodegen (JVM) and Native C++ Vectorized Lightning.',
    enterpriseValue:
      'Lets you enable Google Cloud’s high-speed C++ vectorized query execution engine in a single click.',
    gcpApis: 'spark.dataproc.engine=lightningEngine',
    safetyMode: 'READ_ONLY',
  },
  SPARK_BTN_VERIFY_PY_COMPILE: {
    badge: 'REAL PYTHON 3 BYTECODE COMPILER',
    title: 'Verify PySpark Script Syntax via Real python3 -m py_compile ($0.00)',
    whatItDoes:
      'Sends your edited PySpark script to the backend to run a real python3 -m py_compile bytecode check and reports exact line numbers if any syntax or indentation error exists.',
    enterpriseValue:
      'Prevents waiting 60 seconds for Dataproc Serverless executors to boot only to fail on a Python typo or indentation error.',
    gcpApis: 'POST /api/project/{project}/managed-spark/action (VALIDATE_PYSPARK_SYNTAX · python3 -m py_compile)',
    safetyMode: 'READ_ONLY',
  },
  SPARK_BTN_COPY_WORKBENCH_CODE: {
    badge: '1-CLICK CLIPBOARD EXPORT',
    title: 'Copy Active PySpark Script, gcloud CLI, or Spark Properties JSON',
    whatItDoes:
      'Copies the currently selected workbench tab (PySpark 3.5 .py script, gcloud dataproc batches submit CLI, or Spark properties JSON) to your clipboard.',
    enterpriseValue:
      'Zero-friction handoff into your IDE, Git repository, or CI/CD pipeline.',
    gcpApis: 'Navigator Clipboard API',
    safetyMode: 'READ_ONLY',
  },
  SPARK_BTN_RERUN_XRAY: {
    badge: '6-GATE AST & DATA-GRAVITY X-RAY ($0.00)',
    title: 'Run 6-Gate Python 3 AST & Live GCP Infrastructure Pre-Flight X-Ray ($0.00)',
    whatItDoes:
      'Executes a real python3 ast analysis + 6 live GCP infrastructure checks: (1) Python 3 AST & Bytecode, (2) GCS Bucket Same-Region $0.00/GB Data-Gravity, (3) BigQuery Dataset & Source Tables, (4) dataproc/biglake API status, (5) 7-Role Spark IAM Matrix, and (6) Batch ID Collision Check.',
    enterpriseValue:
      'Computes a 0–100 Readiness Score and synthesizes your 4-Stage Physical Execution DAG at $0.00 compute cost.',
    gcpApis: 'POST /api/project/{project}/managed-spark/action (PREFLIGHT_SPARK_BATCH_XRAY)',
    safetyMode: 'READ_ONLY',
  },
  SPARK_BTN_ALIGN_REGION_TO_BUCKET: {
    badge: '$0.00/GB SAME-REGION DATA GRAVITY',
    title: '1-Click Align Spark Batch Region to Match GCS Staging Bucket Location ($0.00/GB Transfer)',
    whatItDoes:
      'Automatically switches your Dataproc Serverless execution region to match the exact regional location of your Cloud Storage bucket.',
    enterpriseValue:
      'Eliminates cross-region network transfer charges ($0.02/GB) by running Spark executors in the exact same Google Cloud region as your storage bucket ($0.00/GB intra-region transfer).',
    gcpApis: 'storage.googleapis.com/storage/v1/b/{bucket} -> Region Alignment',
    safetyMode: 'READ_ONLY',
  },
  SPARK_BTN_BOOTSTRAP_BQ_DEMO: {
    badge: '1-CLICK BIGQUERY DATASET & TABLE SEEDER',
    title: 'Bootstrap Target BigQuery Dataset & Seed 3 Live Source Tables',
    whatItDoes:
      'Creates your target BigQuery dataset (if missing) in the aligned region and creates + seeds 3 live tables (telemetry_events, dim_regions, and account_risk_tiers) via bigquery.tabledata.insertAll.',
    enterpriseValue:
      'Guarantees that any of the 4 Spark workload blueprints can execute end-to-end immediately against real BigQuery tables with zero 404 Table Not Found errors.',
    gcpApis: 'POST /api/project/{project}/managed-spark/action (BOOTSTRAP_SPARK_DEMO_ASSETS · bigquery.datasets.insert · tables.insert · tabledata.insertAll)',
    safetyMode: 'LIVE_MUTATION',
  },
  SPARK_BTN_BROWSE_STAGED_PY: {
    badge: 'INSPECT STAGED .PY OBJECT IN GCS',
    title: 'Browse Staged PySpark .py Script Directly in Cloud Storage Object Workbench',
    whatItDoes:
      'Jumps straight to the Cloud Storage Object Workbench focused on the exact gs://<bucket>/spark-jobs/<batchId>.py object you staged.',
    enterpriseValue:
      'Lets you inspect object metadata, SHA-256 checksums, object versioning generations, and download or edit the staged script in place.',
    gcpApis: 'storage.googleapis.com/storage/v1/b/{bucket}/o/spark-jobs%2F{batchId}.py',
    safetyMode: 'READ_ONLY',
  },
  SPARK_BTN_SUBMIT_SERVERLESS_BATCH: {
    badge: 'SUBMIT SERVERLESS SPARK 3.5 BATCH',
    title: 'Auto-Stage PySpark .py to GCS & Submit Dataproc Serverless Spark 3.5 Batch',
    whatItDoes:
      'Ensures your regional GCS staging bucket exists (with Uniform Bucket-Level Access), uploads your PySpark .py script to gs://<bucket>/spark-jobs/<batchId>.py, and submits a real Dataproc Serverless Runtime 2.2 (Spark 3.5) batch with your chosen hardware profile and properties.',
    enterpriseValue:
      'Executes distributed PySpark / Apache Iceberg / BigQuery Arrow workloads on auto-scaling Google Cloud executors with $0.00/hr idle cost.',
    gcpApis: 'POST https://dataproc.googleapis.com/v1/projects/{project}/locations/{region}/batches?batchId={batchId}',
    safetyMode: 'LIVE_MUTATION',
  },
  SPARK_BTN_STAGE_SCRIPT_ONLY: {
    badge: '$0.00 COMPUTE GCS DRY-STAGER',
    title: 'Stage PySpark .py Script to Cloud Storage Only ($0.00 Compute · SHA-256 Receipt)',
    whatItDoes:
      'Auto-creates or verifies your regional GCS staging bucket (with Uniform Bucket-Level Access) and uploads gs://<bucket>/spark-jobs/<batchId>.py—returning a cryptographic SHA-256 digest and object generation without launching a Spark batch.',
    enterpriseValue:
      'Lets you stage and verify production PySpark scripts in Cloud Storage for Composer/Airflow DAGs or CI/CD pipelines while spending $0.00 on Dataproc compute DCUs.',
    gcpApis: 'POST https://storage.googleapis.com/upload/storage/v1/b/{bucket}/o?uploadType=media&name=spark-jobs/{batchId}.py',
    safetyMode: 'LIVE_MUTATION',
  },
  SPARK_BTN_RUN_IN_CLOUD_SHELL: {
    badge: 'HANDOFF TO INTERACTIVE CLOUD SHELL',
    title: 'Load & Run gcloud dataproc batches submit Command in Built-In Cloud Shell',
    whatItDoes:
      'Sends the complete gcloud dataproc batches submit pyspark command directly into the built-in interactive Cloud Shell terminal.',
    enterpriseValue:
      'Allows you to inspect, tweak CLI flags, or run the submission interactively inside a real authenticated shell session.',
    gcpApis: 'gcloud dataproc batches submit pyspark (WebSocket Cloud Shell)',
    safetyMode: 'READ_ONLY',
  },
  SPARK_BTN_CUSTOMIZE_IN_TAB2: {
    badge: 'OPEN NOTEBOOK & SCHEMA STUDIO',
    title: 'Open Full ManagedSparkSession Notebook (.ipynb) & Live BigQuery/GCS Schema Introspector',
    whatItDoes:
      'Switches to Sub-Tab 2 (ManagedSparkSession & Notebooks) where you can introspect live BigQuery table columns, check <= 100 MB BroadcastHashJoin eligibility, and export a Jupyter .ipynb notebook.',
    enterpriseValue:
      'Bridges batch script staging with interactive notebook authoring and live schema discovery.',
    gcpApis: 'bigquery.tables.get · storage.objects.list · ManagedSparkSession (.ipynb)',
    safetyMode: 'READ_ONLY',
  },
  SPARK_BTN_BATCH_INSPECT_RCA: {
    badge: '3-PILLAR SPARK BATCH RCA',
    title: 'Inspect Batch Stages, Executors, SQL Plans & 32 KB GCS Driver Log Tail',
    whatItDoes:
      'Opens Sub-Tab 3 (3-Pillar RCA) for this batch—querying the Dataproc Serverless sparkApplications API (:searchStages, :searchExecutorSummary, :searchSqlQueries) and streaming the last 32 KB of gs://.../driveroutput.000000000.',
    enterpriseValue:
      'Diagnoses Stage failures, Executor OutOfMemoryError, data skew, and IAM permission errors in seconds without a Persistent History Server.',
    gcpApis: 'dataproc.googleapis.com/v1/.../sparkApplications · storage.googleapis.com (Range: bytes=-32768)',
    safetyMode: 'READ_ONLY',
  },
  SPARK_BTN_BATCH_LOGS: {
    badge: 'BATCH LOGS IN CHRONO-LOG HUB',
    title: 'Stream Live Cloud Logging Entries for This Spark Batch ID',
    whatItDoes:
      'Opens the Chrono-Log SRE Triage Hub pre-filtered to resource.type="cloud_dataproc_batch" AND resource.labels.batch_id="<batchId>".',
    enterpriseValue:
      'Correlates Spark driver/executor logs with project-wide errors and lets you export the batch log stream to GCS in JSONL format.',
    gcpApis: 'logging.googleapis.com/v2/entries:list',
    safetyMode: 'READ_ONLY',
  },
  SPARK_BTN_BATCH_DELETE: {
    badge: 'DELETE SERVERLESS BATCH RECORD',
    title: 'Cancel / Delete Dataproc Serverless Batch Resource',
    whatItDoes:
      'Deletes this Dataproc Serverless batch resource (and cancels execution if currently RUNNING or PENDING) via DELETE /v1/projects/{project}/locations/{region}/batches/{batchId}.',
    enterpriseValue:
      'Immediately halts DCU billing on a runaway batch or cleans up old completed batch metadata records.',
    gcpApis: 'DELETE https://dataproc.googleapis.com/v1/projects/{project}/locations/{region}/batches/{batchId}',
    safetyMode: 'LIVE_MUTATION',
  },
  SPARK_BTN_CREATE_INTERACTIVE_SESSION: {
    badge: 'LAUNCH SPARK CONNECT SESSION',
    title: 'Create New Interactive Dataproc Serverless Spark Connect Session',
    whatItDoes:
      'Provisions a live Dataproc Serverless Interactive Session (Runtime 2.2 · Spark 3.5) with Adaptive Query Execution enabled for interactive notebook and IDE connections.',
    enterpriseValue:
      'Provides sub-second interactive Spark SQL and DataFrame execution backed by auto-scaling serverless executors.',
    gcpApis: 'POST https://dataproc.googleapis.com/v1/projects/{project}/locations/{region}/sessions',
    safetyMode: 'LIVE_MUTATION',
  },
  SPARK_BTN_DELETE_SESSION: {
    badge: 'TERMINATE INTERACTIVE SESSION',
    title: 'Terminate & Delete Interactive Spark Connect Session (Stop Active DCU Billing)',
    whatItDoes:
      'Terminates and deletes this interactive Spark Connect session via DELETE /v1/projects/{project}/locations/{region}/sessions/{sessionId}.',
    enterpriseValue:
      'Stops interactive session DCU charges immediately as soon as notebook exploration is finished.',
    gcpApis: 'DELETE https://dataproc.googleapis.com/v1/projects/{project}/locations/{region}/sessions/{sessionId}',
    safetyMode: 'LIVE_MUTATION',
  },
  SPARK_BTN_TEARDOWN_IDLE_GCE_CLUSTER: {
    badge: 'FINOPS IDLE CLUSTER TEARDOWN',
    title: 'Delete Persistent GCE Dataproc Cluster & Switch to $0.00/hr Idle Serverless Spark',
    whatItDoes:
      'Deletes this persistent Compute Engine Dataproc cluster (master + worker VMs) after confirmation so you stop paying 24/7 idle VM and disk charges.',
    enterpriseValue:
      'Saves ~$350+/month per idle 3-node cluster by migrating workloads to Dataproc Serverless ($0.00/hr when no batch is running).',
    gcpApis: 'DELETE https://dataproc.googleapis.com/v1/projects/{project}/regions/{region}/clusters/{clusterName}',
    safetyMode: 'LIVE_MUTATION',
  },
  SPARK_BTN_DOWNLOAD_IPYNB: {
    badge: 'EXPORT SPARK CONNECT NOTEBOOK (.IPYNB)',
    title: 'Download Ready-to-Run ManagedSparkSession Jupyter Notebook (.ipynb)',
    whatItDoes:
      'Downloads a 4-cell Jupyter notebook (.ipynb) pre-configured with ManagedSparkSession (google-cloud-spark-connect), your session template, your active PySpark transformation, and safe .limit(100).toPandas() driver aggregation.',
    enterpriseValue:
      'Opens directly in Vertex AI Colab Enterprise, BigQuery Studio Notebooks, or VS Code without local JVM setup.',
    gcpApis: 'google.cloud.managed_spark_connect.ManagedSparkSession (nbformat v4.5 .ipynb)',
    safetyMode: 'READ_ONLY',
  },
  SPARK_BTN_DOWNLOAD_PY: {
    badge: 'EXPORT PRODUCTION PYSPARK (.PY)',
    title: 'Download Standalone Production PySpark 3.5 Batch Script (.py)',
    whatItDoes:
      'Downloads your active PySpark 3.5 script (.py) with structured Python logging and SparkSession.builder.getOrCreate() to your local machine.',
    enterpriseValue:
      'Ready to commit into Git, stage into Cloud Storage, or orchestrate via Cloud Composer / Airflow.',
    gcpApis: 'PySpark 3.5 Batch Script Export (.py)',
    safetyMode: 'READ_ONLY',
  },
  SPARK_BTN_CREATE_SESSION_TEMPLATE: {
    badge: 'PROVISION SESSION TEMPLATE',
    title: 'Create Reusable Dataproc Serverless Session Template (Runtime 2.2 · AQE)',
    whatItDoes:
      'Creates or updates a reusable Dataproc Serverless sessionTemplate in your region pre-configured with Spark 3.5, Adaptive Query Execution, and 100 MB Auto-Broadcast threshold.',
    enterpriseValue:
      'Standardizes runtime versions, Spark properties, and idle TTL timeouts across all data scientists and notebooks in your project.',
    gcpApis: 'POST https://dataproc.googleapis.com/v1/projects/{project}/locations/{region}/sessionTemplates',
    safetyMode: 'LIVE_MUTATION',
  },
  SPARK_BTN_INTROSPECT_DATA_ASSETS: {
    badge: 'LIVE SCHEMA & BROADCAST INTROSPECTOR',
    title: 'Introspect Live BigQuery Table Schema, Row Count & <= 100 MB F.broadcast() Eligibility',
    whatItDoes:
      'Queries live bigquery.tables.get metadata and storage.objects.list prefixes to retrieve real column names, data types, physical table size (MB), and BroadcastHashJoin eligibility, then synthesizes a schema-verified PySpark 3.5 script.',
    enterpriseValue:
      'Eliminates hallucinated column names and automatically applies F.broadcast() when a lookup table is <= 100 MB to prevent expensive 200-partition shuffles.',
    gcpApis: 'POST /api/project/{project}/managed-spark/action (INTROSPECT_SPARK_DATA_ASSETS · bigquery.tables.get · storage.objects.list)',
    safetyMode: 'READ_ONLY',
  },
  SPARK_BTN_LOAD_SYNTHESIZED_SCRIPT: {
    badge: 'LOAD SCHEMA-VERIFIED PYSPARK CODE',
    title: 'Load Schema-Verified PySpark 3.5 Script into Editor',
    whatItDoes:
      'Replaces the code editor contents with the PySpark 3.5 script freshly synthesized from your live BigQuery table columns and GCS prefix metadata.',
    enterpriseValue:
      'Guarantees 100% column-name and data-type accuracy against your live BigQuery dataset before batch submission.',
    gcpApis: 'Schema-Grounded PySpark 3.5 Code Synthesizer',
    safetyMode: 'READ_ONLY',
  },
  SPARK_BTN_RUN_3PILLAR_RCA: {
    badge: '3-PILLAR SPARK DIAGNOSTICS & RCA',
    title: 'Run 3-Pillar SparkApplications RCA & Bounded 32 KB GCS Driver Log Tail',
    whatItDoes:
      'Queries (1) Cloud Logging + bounded 32 KB HTTP Range tail of gs://.../driveroutput.000000000, (2) Dataproc Serverless sparkApplications (:search, :searchStages, :searchExecutorSummary, :searchSqlQueries), and (3) Automated OOM/Skew/IAM Root-Cause Remediation.',
    enterpriseValue:
      'Pinpoints why a Spark batch failed or ran slowly in one click and synthesizes auto-tuned Spark properties to fix it.',
    gcpApis: 'POST /api/project/{project}/managed-spark/action (INSPECT_BATCH_DIAGNOSTICS · sparkApplications · GCS Range)',
    safetyMode: 'READ_ONLY',
  },
  SPARK_BTN_APPLY_AUTOTUNE_RESUBMIT: {
    badge: '1-CLICK AUTO-TUNED RE-SUBMISSION',
    title: 'Apply Auto-Tuned Spark Properties & Re-Submit Serverless Batch',
    whatItDoes:
      'Applies the RCA-synthesized Spark properties (e.g., spark.executor.memory=8g, spark.sql.adaptive.skewJoin.enabled=true, spark.dataproc.scaling.version=2) and submits a new Serverless Spark 3.5 batch.',
    enterpriseValue:
      'Closes the loop from root-cause diagnosis to a healed, re-submitted Spark batch in one click.',
    gcpApis: 'POST https://dataproc.googleapis.com/v1/projects/{project}/locations/{region}/batches',
    safetyMode: 'LIVE_MUTATION',
  },
  SPARK_BTN_DRIVER_LOG_REGEX_PRESET: {
    badge: '1-CLICK DRIVER LOG REGEX FILTER',
    title: 'Filter GCS Driver Output Log by Failure Category (OOM / Shuffle / IAM 403)',
    whatItDoes:
      'Applies this regex pattern (Exceptions & OOM, Shuffle/Stage Failures, or IAM/PermissionDenied) and runs a bounded 128 KB HTTP Range search over the batch’s gs://.../driveroutput.000000000 object.',
    enterpriseValue:
      'Extracts exact Java/Python stack traces and surrounding context lines without downloading multi-gigabyte driver logs.',
    gcpApis: 'POST /api/project/{project}/managed-spark/action (SEARCH_GCS_DRIVER_LOG · Range: bytes=-131072)',
    safetyMode: 'READ_ONLY',
  },
  SPARK_BTN_DRIVER_LOG_REGEX_SEARCH: {
    badge: 'BOUNDED 128 KB GCS LOG REGEX SEARCH',
    title: 'Run Bounded 128 KB HTTP Range Regex Search on GCS Driver Log',
    whatItDoes:
      'Reads the last 128 KB of the batch’s Cloud Storage driver output stream (<outputUri>.000000000) using an HTTP Range header and returns matching lines with +-3 lines of stack-trace context.',
    enterpriseValue:
      'Follows official @skill:gcp-spark-troubleshooting best practices—never loading full multi-GB driver logs into memory.',
    gcpApis: 'GET https://storage.googleapis.com/storage/v1/b/{bucket}/o/{driverObject}?alt=media (Range: bytes=-131072)',
    safetyMode: 'READ_ONLY',
  },
  SPARK_BTN_BIND_MISSING_IAM_ROLES: {
    badge: '1-CLICK 7-ROLE SPARK IAM BINDER',
    title: 'Grant Missing Managed Spark, BigQuery Storage & BigLake IAM Roles to Runtime Service Account',
    whatItDoes:
      'Reads your project’s live IAM policy (projects:getIamPolicy), adds any missing roles from the 7-Role Spark Readiness Matrix (dataproc.worker, bigquery.dataEditor, bigquery.readSessionUser, biglake.admin, storage.objectAdmin, logging.logWriter, monitoring.metricWriter) to the runtime Service Account, and commits via :setIamPolicy.',
    enterpriseValue:
      'Eliminates 403 Permission Denied crashes when Spark executors read from BigQuery Storage Read API or commit BigLake Iceberg tables.',
    gcpApis: 'POST https://cloudresourcemanager.googleapis.com/v1/projects/{project}:setIamPolicy',
    safetyMode: 'LIVE_MUTATION',
  },
  SPARK_BTN_DWS_SCHEDULED_CLUSTER_SHELL: {
    badge: 'SDK 592.0.0 GA · DWS SCHEDULED SPARK',
    title: 'Run Dataproc Dynamic Workload Scheduler (DWS) Scheduled Cluster Command in Cloud Shell',
    whatItDoes:
      'Loads the newly promoted SDK 592.0.0 GA command (gcloud dataproc clusters create --scheduling-timeout=3600s --requested-run-duration=14400s) into the built-in Cloud Shell.',
    enterpriseValue:
      'Queues GPU/CPU Spark clusters via Dynamic Workload Scheduler so batch jobs automatically provision capacity when available and auto-terminate after the run duration.',
    gcpApis: 'gcloud dataproc clusters create --scheduling-timeout --requested-run-duration (SDK 592.0.0 GA)',
    safetyMode: 'READ_ONLY',
  },
  SPARK_BTN_DWS_SCHEDULED_CLUSTER_COPY: {
    badge: 'COPY SDK 592.0.0 DWS CLI',
    title: 'Copy Dataproc DWS Scheduled Cluster gcloud CLI Command',
    whatItDoes:
      'Copies the gcloud dataproc clusters create command with --scheduling-timeout=3600s and --requested-run-duration=14400s to your clipboard.',
    enterpriseValue:
      'Ready to paste into your scheduling scripts or Terraform external provisioners.',
    gcpApis: 'gcloud dataproc clusters create (SDK 592.0.0 GA)',
    safetyMode: 'READ_ONLY',
  },
  BQ_RUN_LINEAGE_BLAST_RADIUS_BTN: {
    badge: 'LIVE BIGQUERY DATA LINEAGE BLAST-RADIUS',
    title: 'Run Downstream Data Lineage Blast-Radius & Partition Surgeon Analysis (@skill:datalineage-bigquery-asset-impact-analysis)',
    whatItDoes:
      'Resolves the BigQuery asset FQN (bigquery:project.dataset.table), queries datalineage.googleapis.com/v1 (:searchLinks) up to 10 hops plus live View/Job SQL provenance, and audits table partitioning and clustering.',
    enterpriseValue:
      'Identifies every downstream table, dashboard view, and ETL process impacted before modifying or pausing a BigQuery table.',
    gcpApis: 'POST /api/project/{project}/bigquery/lineage-impact-analysis (datalineage.googleapis.com/v1 + bigquery.googleapis.com/v2)',
    safetyMode: 'READ_ONLY',
  },
  BQ_SURGEON_PATCH_METADATA_BTN: {
    badge: '1-TAP PARTITION FILTER & CLUSTERING PATCH',
    title: 'Enforce requirePartitionFilter & Optimal Clustering Columns on Live BigQuery Table',
    whatItDoes:
      'Calls PATCH bigquery.googleapis.com/bigquery/v2/projects/{project}/datasets/{dataset}/tables/{table} to enforce requirePartitionFilter=true and configure up to 4 clustering columns.',
    enterpriseValue:
      'Prevents accidental full-table scan billing spikes ($6.25/TB) with zero table downtime.',
    gcpApis: 'POST /api/project/{project}/bigquery/partition-cluster-surgeon (PATCH_METADATA)',
    safetyMode: 'LIVE_MUTATION',
  },
  BQ_SURGEON_CTAS_COPY_BTN: {
    badge: 'NON-DESTRUCTIVE PARTITIONED CTAS BUILDER',
    title: 'Build Partitioned + Clustered Table Copy via BigQuery CTAS Job',
    whatItDoes:
      'Submits a CREATE OR REPLACE TABLE ... PARTITION BY ... CLUSTER BY ... AS SELECT * job to materialize a partitioned and clustered copy while keeping your original table untouched.',
    enterpriseValue:
      'Cuts BigQuery query scan bytes by up to 88% on previously unpartitioned tables.',
    gcpApis: 'POST /api/project/{project}/bigquery/partition-cluster-surgeon (CREATE_PARTITIONED_COPY)',
    safetyMode: 'LIVE_MUTATION',
  },
  SOVEREIGN_TAB_PAM_JIT_STUDIO: {
    badge: 'PRIVILEGED ACCESS MANAGER (PAM) STUDIO',
    title: 'Open Google Cloud Privileged Access Manager (PAM) Zero-Standing-Privilege Studio (@skill:iam-helper-for-privileged-access-management)',
    whatItDoes:
      'Switches to the PAM Studio to manage time-bound Entitlements (privilegedaccessmanager.googleapis.com/v1), request temporary Grants (Mode 1), approve/deny pending elevations (Mode 3), and convert standing Owner/Editor roles to roles/basic.owner & roles/basic.editor.',
    enterpriseValue:
      'Eliminates 24/7 standing admin privileges with audited, auto-expiring JIT access.',
    gcpApis: 'GET /api/project/{project}/pam/overview (privilegedaccessmanager.googleapis.com/v1)',
    safetyMode: 'READ_ONLY',
  },
  SOVEREIGN_TAB_WORKLOAD_MANAGER_SAIF: {
    badge: 'WORKLOAD MANAGER & SAIF TOXIC COMBO STUDIO',
    title: 'Open Google Cloud Workload Manager & SAIF Security Posture Studio (@skill:workload-manager-basics + @skill:gcs-security-assessment)',
    whatItDoes:
      'Correlates project-level signals (VPC-SC, Model Armor, Data Access Audit Logs, Storage Insights) with bucket classifications and Workload Manager evaluations to detect and remediate toxic security combinations.',
    enterpriseValue:
      'Detects multi-signal AI data poisoning and ransomware exposures that isolated static rules miss.',
    gcpApis: 'GET /api/project/{project}/workload-manager/overview (workloadmanager.googleapis.com/v1 + storage.googleapis.com/v1)',
    safetyMode: 'READ_ONLY',
  },
  PAM_ENABLE_API_BTN: {
    badge: 'ENABLE PRIVILEGED ACCESS MANAGER API',
    title: 'Enable privilegedaccessmanager.googleapis.com in Current Project',
    whatItDoes:
      'Calls serviceusage.googleapis.com/v1 to enable the Google Cloud Privileged Access Manager API.',
    enterpriseValue:
      'Unlocks native PAM Entitlements and temporary JIT Grants at $0.00/mo.',
    gcpApis: 'POST /api/project/{project}/pam/action (ENABLE_PAM_API)',
    safetyMode: 'LIVE_MUTATION',
  },
  PAM_REFRESH_BTN: {
    badge: 'SYNC LIVE PAM ENTITLEMENTS & GRANTS',
    title: 'Refresh PAM Entitlements, Active Grants & Standing IAM Candidates',
    whatItDoes:
      'Queries privilegedaccessmanager.googleapis.com/v1/projects/{project}/locations/global/entitlements and /grants plus project IAM bindings.',
    enterpriseValue:
      'Provides real-time visibility into active elevations and pending approval requests.',
    gcpApis: 'GET /api/project/{project}/pam/overview',
    safetyMode: 'READ_ONLY',
  },
  PAM_CREATE_ENTITLEMENT_BTN: {
    badge: 'CREATE ZERO-STANDING-PRIVILEGE PAM ENTITLEMENT',
    title: 'Create PAM Entitlement (Auto-Maps Legacy Basic Roles to roles/basic.*)',
    whatItDoes:
      'Creates a live PAM Entitlement in global location with maxRequestDuration (in seconds, default "14400s" / 4h), eligible requesters, and optional manual approval workflow.',
    enterpriseValue:
      'Replaces permanent Owner/Editor/Admin bindings with auditable on-demand access.',
    gcpApis: 'POST /api/project/{project}/pam/action (CREATE_ENTITLEMENT)',
    safetyMode: 'LIVE_MUTATION',
  },
  WLM_ENABLE_API_BTN: {
    badge: 'ENABLE WORKLOAD MANAGER & MODEL ARMOR APIS',
    title: 'Enable workloadmanager.googleapis.com & modelarmor.googleapis.com',
    whatItDoes:
      'Enables Google Cloud Workload Manager and Model Armor APIs via Service Usage REST API.',
    enterpriseValue:
      'Satisfies SAIF AI security prerequisites and unlocks automated posture evaluations.',
    gcpApis: 'POST /api/project/{project}/workload-manager/action (ENABLE_WLM_API)',
    safetyMode: 'LIVE_MUTATION',
  },
};
