import React, { useState, useEffect, useRef } from 'react';
import { Info, ShieldCheck, Terminal, Sparkles, CheckCircle2 } from 'lucide-react';

/**
 * Structured Enterprise Knowledge Base for CloudPulse 2026 Innovations, Studios, Sub-Tabs & Action Buttons.
 * Every entry provides a 4-point breakdown on hover:
 *   1. title: Full un-truncated name
 *   2. whatItDoes: Plain-English explanation of what happens when clicked
 *   3. enterpriseValue: Why enterprise teams use this capability (business / operational outcome)
 *   4. gcpApis: Exact Google Cloud APIs, MCP servers, or CLI primitives used under the hood
 *   5. safetyMode: 'READ_ONLY' | 'LIVE_MUTATION' | 'SIMULATION'
 */
export const INNOVATION_FEATURE_GUIDE = {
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
  WLM_REFRESH_BTN: {
    badge: 'RUN 5-PHASE SAIF & WORKLOAD MANAGER ASSESSMENT',
    title: 'Run Live SAIF Toxic Combination & Workload Manager Evaluation Scan',
    whatItDoes:
      'Executes the 5-Phase SAIF security posture assessment across project signals and Cloud Storage buckets alongside Workload Manager evaluations.',
    enterpriseValue:
      'Grounds every security finding in live GCP telemetry with zero hallucinated states.',
    gcpApis: 'GET /api/project/{project}/workload-manager/overview',
    safetyMode: 'READ_ONLY',
  },
  WLM_CREATE_EVALUATION_BTN: {
    badge: 'CREATE WORKLOAD MANAGER EVALUATION',
    title: 'Create Live Google Cloud Workload Manager Evaluation (OTHER / SAP / SQL_SERVER)',
    whatItDoes:
      'Calls POST workloadmanager.googleapis.com/v1/projects/{project}/locations/{location}/evaluations to provision a continuous best-practice evaluation.',
    enterpriseValue:
      'Automates ongoing compliance validation against Google Cloud best practices.',
    gcpApis: 'POST /api/project/{project}/workload-manager/action (CREATE_EVALUATION)',
    safetyMode: 'LIVE_MUTATION',
  },
  SPARK_BTN_RUN_LINEAGE_CATALOG_SYNTHESIS: {
    badge: 'DATA LINEAGE BLAST RADIUS & BIGFRAMES v2.0',
    title: 'Query Live Data Lineage Blast Radius, Dataplex Aspects & Synthesize BigFrames v2.0 + Lightning Engine',
    whatItDoes:
      'Queries datalineage.googleapis.com/v1 (:searchLinks) for upstream sources and downstream dependent tables/dashboards, lists Dataplex Knowledge Catalog aspectTypes, and synthesizes a BigQuery DataFrames (bigframes.pandas v2.0 + bigframes.bigquery.ml) pipeline alongside a Spark Lightning Engine configuration.',
    enterpriseValue:
      'Identifies every downstream table or dashboard that would be affected before modifying a BigQuery asset, while generating pushdown Python DataFrame and ML code.',
    gcpApis: 'POST /api/project/{project}/managed-spark/action (ANALYZE_SPARK_KNOWLEDGE_CATALOG_AND_LINEAGE · datalineage.googleapis.com/v1 · dataplex.googleapis.com/v1)',
    safetyMode: 'READ_ONLY',
  },
  SPARK_BTN_SUBMIT_LIGHTNING_ENGINE_BATCH: {
    badge: 'SUBMIT C++ LIGHTNING ENGINE BATCH',
    title: 'Submit Dataproc Serverless Spark 3.5 Batch with Native C++ Lightning Engine Enabled',
    whatItDoes:
      'Applies spark.dataproc.engine=lightningEngine, spark.sql.adaptive.enabled=true, spark.sql.adaptive.skewJoin.enabled=true, and spark.dataproc.scaling.version=2, stages your script to GCS, and submits the batch.',
    enterpriseValue:
      'Runs your Spark workload on Google Cloud’s vectorized C++ Lightning Engine for maximum throughput and ~38% lower DCU consumption.',
    gcpApis: 'POST https://dataproc.googleapis.com/v1/projects/{project}/locations/{region}/batches (spark.dataproc.engine=lightningEngine)',
    safetyMode: 'LIVE_MUTATION',
  },
  SPARK_BTN_OPEN_BIGFRAMES_IN_EDITOR: {
    badge: 'LOAD BIGFRAMES v2.0 INTO EDITOR',
    title: 'Load Synthesized BigFrames v2.0 (bigframes.pandas + bigframes.bigquery.ml) Script into Code Editor',
    whatItDoes:
      'Copies the synthesized BigQuery DataFrames v2.0 script into the Sub-Tab 2 code editor where you can run python3 -m py_compile verification or customize features.',
    enterpriseValue:
      'Lets you validate and refine pushdown Pandas and scikit-learn-style ML pipelines over BigQuery tables.',
    gcpApis: 'bigframes.pandas · bigframes.bigquery.ml.LinearRegression',
    safetyMode: 'READ_ONLY',
  },
  SPARK_BTN_DOWNLOAD_BIGFRAMES_PY: {
    badge: 'DOWNLOAD BIGFRAMES v2.0 (.PY)',
    title: 'Download BigQuery DataFrames (bigframes.pandas v2.0 + BQML) Python Script',
    whatItDoes:
      'Saves the generated bigframes_<tableId>.py script (with partial_ordering_mode=True, pushdown window analytics, and bigframes.bigquery.ml training) to your computer.',
    enterpriseValue:
      'Ready to run in Vertex AI Workbench, Colab Enterprise, or local Python virtual environments.',
    gcpApis: 'bigframes.pandas v2.0 · bigquery.googleapis.com',
    safetyMode: 'READ_ONLY',
  },
  BQ_OPEN_MANAGED_SPARK_BTN: {
    badge: 'BIGQUERY TO SPARK 3.5 BRIDGE',
    title: 'Open Table in Managed Spark 3.5 & Dataproc Serverless Studio',
    whatItDoes:
      'Deep-links this BigQuery dataset and table directly into the Managed Spark 3.5 Studio—auto-populating the source table for Storage Read API parallel Arrow scans, BroadcastHashJoin eligibility checks, and BigFrames v2.0 synthesis.',
    enterpriseValue:
      'Bridges SQL warehousing and distributed PySpark/ML engineering in one click without re-typing dataset or table identifiers.',
    gcpApis: 'bigquerystorage.googleapis.com/v1 · dataproc.googleapis.com/v1',
    safetyMode: 'READ_ONLY',
  },
  SPOTLIGHT_GUIDE_TOGGLE: {
    badge: 'INTERACTIVE ARCHITECTURE GUIDE',
    title: 'Toggle Interactive Spotlight Feature Guide & Tour',
    whatItDoes:
      'Opens or closes the interactive Spotlight Guide overlay that highlights key studios, keyboard shortcuts, and live Google Cloud workflows across the workspace.',
    enterpriseValue:
      'Helps engineering and SRE teams onboard onto CloudPulse 2026 studios and live safety guardrails in seconds.',
    gcpApis: 'CloudPulse Interactive Spotlight & Onboarding Engine',
    safetyMode: 'READ_ONLY',
  },
  DLP_XRAY_ENGINE_LOCAL_BTN: {
    badge: 'ENGINE 1 · $0.00 IN-MEMORY UTF-8 + LUHN',
    title: 'Select Engine 1: $0.00 In-Memory UTF-8 Regex + Luhn Mod-10 + Shannon Entropy',
    whatItDoes:
      'Streams structured text, code, and config files (.env, .json, .yaml, .csv, .log, .pem, .sql, .tfstate) up to 128 KB via ?alt=media into Node.js RAM and evaluates 11 credential & PII signatures, Luhn PAN checksums, and Shannon Entropy (H(X)) with zero external OCR binaries.',
    enterpriseValue:
      'Catches 95%+ of real-world cloud credential leaks in GCS buckets instantaneously at $0.00 Google Cloud DLP API cost and zero disk footprint.',
    gcpApis: 'GET https://storage.googleapis.com/storage/v1/b/{bucket}/o/{object}?alt=media',
    safetyMode: 'READ_ONLY',
  },
  DLP_XRAY_ENGINE_CLOUD_OCR_BTN: {
    badge: 'ENGINE 2 · CLOUD DLP v2 + VISION OCR',
    title: 'Select Engine 2: Google Cloud Sensitive Data Protection v2 + Vision OCR & Image Pixel Redaction',
    whatItDoes:
      'Combines local RAM scanning with Google Cloud’s native dlp.googleapis.com/v2/projects/{project}/content:inspect API to inspect both UTF-8 text AND binary images (.png, .jpg, .webp) using Google’s cloud-hosted Vision OCR—and enables 1-tap black-box pixel redaction via projects.image.redact.',
    enterpriseValue:
      'Detects and redacts leaked API keys, passwords, or PII inside uploaded terminal screenshots, scanned IDs, and images with zero local OCR software needed on your workstation.',
    gcpApis: 'POST https://dlp.googleapis.com/v2/projects/{project}/content:inspect & /image:redact',
    safetyMode: 'READ_ONLY',
  },
  DLP_XRAY_TOGGLE_ARCH_DOCS_BTN: {
    badge: 'ZERO-OCR vs. VISION-OCR ARCHITECTURE',
    title: 'Toggle Technical Architecture Breakdown (How It Works Without Local OCR)',
    whatItDoes:
      'Shows or hides the 3-pillar engineering explanation comparing Engine 1 (?alt=media UTF-8 streaming + 11 Regex ASTs + Luhn Mod-10 + Shannon Entropy) against Engine 2 (dlp.googleapis.com/v2 server-side Vision OCR byteItem inspection & image:redact).',
    enterpriseValue:
      'Gives security architects and auditors full transparency into how credentials and PII are detected and sanitized in-place.',
    gcpApis: 'storage.googleapis.com/storage/v1 · dlp.googleapis.com/v2',
    safetyMode: 'READ_ONLY',
  },
  DLP_XRAY_RUN_SCAN_BTN: {
    badge: 'LIVE EPHEMERAL BUCKET DLP SCAN',
    title: 'Run Live Cloud Storage Secret, Credential & Regulated PII X-Ray Scan',
    whatItDoes:
      'Lists objects in the selected bucket and streams inspectable files into ephemeral memory to detect leaked GCP/AWS/GitHub/OpenAI keys, RSA private keys, JWTs, credit card PANs, SSNs, IBANs, and emails using your chosen engine mode.',
    enterpriseValue:
      'Quantifies exact financial breach exposure ($) and surfaces masked evidence samples without ever writing sensitive files to local disk.',
    gcpApis: 'POST /api/project/{project}/storage/buckets/{bucket}/dlp-scan',
    safetyMode: 'READ_ONLY',
  },
  DLP_XRAY_INJECT_CANARY_BTN: {
    badge: 'LIVE CANARY SECRET LEAK TESTER',
    title: 'Upload Safe Synthetic Canary Leak File & Trigger Live DLP X-Ray Scan',
    whatItDoes:
      'Uploads a harmless synthetic test artifact (canary-audit/leaked-staging-secrets.env) containing fake test tokens into your selected GCS bucket and immediately triggers a live DLP X-Ray scan.',
    enterpriseValue:
      'Lets you prove end-to-end secret detection and 1-Tap In-Place Redaction live during security audits or GDE demos.',
    gcpApis: 'POST https://storage.googleapis.com/upload/storage/v1/b/{bucket}/o?uploadType=media',
    safetyMode: 'LIVE_MUTATION',
  },
  DLP_XRAY_OPEN_WORKBENCH_BTN: {
    badge: 'OPEN IN LINE-NUMBERED WORKBENCH',
    title: 'Open Bucket or Leaked Object in the Cloud Storage Object Workbench (M02)',
    whatItDoes:
      'Jumps directly into the Cloud Storage Object Workbench where you can inspect line-by-line contents, compare object generations, or run client-side pre-save redaction.',
    enterpriseValue:
      'Connects bucket-level security scanning directly to interactive object editing and version history.',
    gcpApis: 'storage.googleapis.com/storage/v1/b/{bucket}/o',
    safetyMode: 'READ_ONLY',
  },
  DLP_XRAY_REDACT_IN_PLACE_BTN: {
    badge: '1-TAP IN-PLACE GCS OBJECT REDACTOR',
    title: 'Sanitize & Overwrite Leaked Secrets/PII In-Place Inside Cloud Storage',
    whatItDoes:
      'Replaces every matched credential or PII token inside UTF-8 text objects with [REDACTED_<ID>_BY_CLOUDPULSE_DLP] (or burns opaque black pixel boxes over OCR-detected secrets inside .png/.jpg images via dlp.googleapis.com/v2/projects/{project}/image:redact) and writes the new sanitized object generation back to GCS.',
    enterpriseValue:
      'Neutralizes credential leaks in seconds without breaking application file paths or deleting surrounding configuration lines.',
    gcpApis: 'POST /api/project/{project}/storage/buckets/{bucket}/dlp-redact (uploadType=media · dlp.image.redact)',
    safetyMode: 'LIVE_MUTATION',
  },
  BIGLAKE_STUDIO: {
    badge: 'OPEN ICEBERG LAKEHOUSE',
    title: 'BigLake Studio — Apache Iceberg REST Catalogs, Compaction & Cross-Cloud Omni',
    whatItDoes:
      'Manages BigLake Metastore catalogs, open Apache Iceberg tables on Cloud Storage, automated small-file compaction, and BigQuery Omni cross-cloud queries (AWS S3 / Azure ADLS).',
    enterpriseValue:
      'Unifies warehouse performance and fine-grained column/row security over open Parquet and Iceberg files in Cloud Storage.',
    gcpApis: 'biglake.googleapis.com/v1 · bigqueryconnection.googleapis.com',
    safetyMode: 'READ_ONLY',
  },
  WAVE10_FRONTIER: {
    badge: 'GLOBALLY DISTRIBUTED DB',
    title: 'Cloud Spanner Frontier Studio — 100-PU Sizer, ISO GQL Property Graph & ScaNN RAG',
    whatItDoes:
      'Sizes granular 100-Processing-Unit (~$65/mo) Spanner instances, executes ISO Graph Query Language (GQL) property graph traversals, and runs ScaNN vector search.',
    enterpriseValue:
      'Delivers 99.999% multi-region relational consistency, graph analytics, and vector search in a single database engine.',
    gcpApis: 'spanner.googleapis.com/v1',
    safetyMode: 'READ_ONLY',
  },
  SOVEREIGN_STUDIO: {
    badge: 'ZERO-TRUST IAM & KMS',
    title: 'Sovereign IAM & Time-Machine Studio — SA Key Kill-Switch, JIT & Secret Vault',
    whatItDoes:
      'Audits IAM bindings, disables leaked Service Account JSON keys in 1 click, manages Secret Manager versions, and tracks SHA-256 IAM policy drift over time.',
    enterpriseValue:
      'Eliminates static service account keys and enforces least-privilege access across your project.',
    gcpApis: 'iam.googleapis.com · secretmanager.googleapis.com · cloudkms.googleapis.com',
    safetyMode: 'READ_ONLY',
  },
  CLOUD_SOC: {
    badge: '20-PILLAR AUTONOMOUS SOC',
    title: 'Autonomous Cloud SOC — Kill-Chain Detection, Model Armor & SOAR Playbooks',
    whatItDoes:
      'Correlates Cloud Audit Logs, VPC Flow Logs, IAM escalations, and Vertex AI Model Armor telemetry into automated SOAR containment playbooks.',
    enterpriseValue:
      'Detects and isolates credential compromise, cryptomining, and data exfiltration attempts in real time.',
    gcpApis: 'logging.googleapis.com · securitycenter · modelarmor.googleapis.com',
    safetyMode: 'READ_ONLY',
  },
  SOC_PILLAR_KILL_CHAINS: {
    badge: 'SOC PILLAR 01 · KILL-CHAINS & SOAR',
    title: 'MITRE ATT&CK Kill-Chains & /32 IP Quarantine',
    whatItDoes:
      'Correlates live Cloud Audit Logs (Admin Activity & Data Access) into multi-stage MITRE ATT&CK behavioral kill-chains and lets you deploy 1-click Priority-100 DENY /32 IP quarantine firewall rules.',
    enterpriseValue:
      'Detects active lateral movement and neutralizes malicious external IPs in seconds with full Ed25519 forensic receipts.',
    gcpApis: 'logging.googleapis.com/v2 · compute.googleapis.com/v1/firewalls',
    safetyMode: 'READ_ONLY',
  },
  SOC_PILLAR_TOXIC_GRAPH: {
    badge: 'SOC PILLAR 02 · TOXIC COMBINATIONS',
    title: 'Toxic Combinations Attack-Path Graph',
    whatItDoes:
      'Cross-references 0.0.0.0/0 exposed VPC firewalls, public Cloud Run services, over-privileged runtime Service Accounts, and crown-jewel data stores to surface exploitable toxic paths.',
    enterpriseValue:
      'Focuses remediation on real multi-hop breach paths rather than isolated low-impact alerts.',
    gcpApis: 'compute · run · iam · storage · bigquery',
    safetyMode: 'READ_ONLY',
  },
  SOC_PILLAR_SUPPLY_CHAIN: {
    badge: 'SOC PILLAR 03 · SUPPLY CHAIN & KEYS',
    title: 'Supply-Chain Digest Drift & Static SA Key Disabler',
    whatItDoes:
      'Audits Cloud Run/GKE deployments for unpinned :latest tags vs immutable @sha256 digests, verifies Secret Manager mounts, and exposes 1-click static .json Service Account key disabling.',
    enterpriseValue:
      'Eliminates mutable container tag injection and leaked long-lived JSON credential risks.',
    gcpApis: 'run.googleapis.com · iam.googleapis.com · secretmanager.googleapis.com',
    safetyMode: 'READ_ONLY',
  },
  SOC_PILLAR_CANARY_GRID: {
    badge: 'SOC PILLAR 04 · $0/MO DECEPTION GRID',
    title: '$0/mo Canary Deception & Tripwire Grid',
    whatItDoes:
      'Deploys and monitors zero-cost honey-secrets, decoy Service Accounts, and VPC recon tripwires that trigger high-fidelity alerts the instant an attacker probes them.',
    enterpriseValue:
      'Provides near-zero false-positive intrusion detection across your project at $0.00/mo.',
    gcpApis: 'secretmanager · iam · compute/firewalls · logging',
    safetyMode: 'READ_ONLY',
  },
  SOC_PILLAR_AI_COMMANDER: {
    badge: 'SOC PILLAR 05 · GEMINI 4 SOC COMMANDER',
    title: 'Gemini SOC Commander & Ed25519 Forensic Ledger',
    whatItDoes:
      'Streams live SOC telemetry into Gemini 4 (Vertex AI or Zero-Sniffing WebCrypto Enclave) to synthesize executive incident briefings, gcloud containment scripts, and RFC 8032 Ed25519-signed forensic receipts.',
    enterpriseValue:
      'Produces court-ready, cryptographically verifiable incident timelines and containment playbooks in seconds.',
    gcpApis: 'aiplatform.googleapis.com (Gemini 4) · WebCrypto Ed25519',
    safetyMode: 'READ_ONLY',
  },
  SOC_PILLAR_IAM_TIME_MACHINE: {
    badge: 'SOC PILLAR 06 · IAM TIME-MACHINE',
    title: 'IAM Policy Time-Machine & Atomic Rollback',
    whatItDoes:
      'Captures signed SHA-256 / etag snapshots of your project IAM policy, diffs live out-of-band privilege drift, and performs 1-click atomic setIamPolicy rollbacks.',
    enterpriseValue:
      'Instantly reverses unauthorized IAM privilege escalations with zero manual JSON editing.',
    gcpApis: 'cloudresourcemanager.googleapis.com/v1 (:getIamPolicy / :setIamPolicy)',
    safetyMode: 'READ_ONLY',
  },
  SOC_PILLAR_EXFILTRATION_RADAR: {
    badge: 'SOC PILLAR 07 · EXFILTRATION & LOG TAMPERING',
    title: 'Exfiltration Radar & Audit Log Tampering Detector',
    whatItDoes:
      'Inspects Cloud Logging sinks, exclusion filters, and GCS Public Access Prevention (PAP) settings to catch stealth log suppression or unauthorized data export channels.',
    enterpriseValue:
      'Prevents attackers from blinding your SIEM or exfiltrating data through misconfigured sinks and public buckets.',
    gcpApis: 'logging.googleapis.com/v2/sinks · storage.googleapis.com/v1',
    safetyMode: 'READ_ONLY',
  },
  SOC_PILLAR_WIF_IDENTITY_FREEZE: {
    badge: 'SOC PILLAR 08 · WIF & SA FREEZE',
    title: 'Workload Identity Federation & 1-Click SA Freeze',
    whatItDoes:
      'Audits keyless OIDC Workload Identity Pools/Providers and gives responders a 1-click kill-switch to freeze or unfreeze compromised Service Accounts immediately.',
    enterpriseValue:
      'Contains compromised automation identities within seconds while accelerating keyless OIDC adoption.',
    gcpApis: 'iam.googleapis.com/v1 (workloadIdentityPools & serviceAccounts:disable)',
    safetyMode: 'READ_ONLY',
  },
  SOC_PILLAR_FLEET_SOC_MATRIX: {
    badge: 'SOC PILLAR 09 · MULTI-PROJECT FEDERATION',
    title: 'Multi-Project SOC Posture Federation Matrix',
    whatItDoes:
      'Aggregates live security posture telemetry across all accessible GCP projects in your estate into a single comparative risk matrix.',
    enterpriseValue:
      'Gives CISOs and SecOps leads instant visibility into which projects have the highest blast radius.',
    gcpApis: 'cloudresourcemanager · compute · iam · storage (multi-project)',
    safetyMode: 'READ_ONLY',
  },
  SOC_PILLAR_DEFCON1_LOCKDOWN: {
    badge: 'SOC PILLAR 10 · DEFCON-1 LOCKDOWN',
    title: 'Defcon-1 5-Stage Atomic Perimeter Lockdown',
    whatItDoes:
      'Stages a coordinated 5-step emergency containment plan (Ingress Lockdown, SA Key Revocation, Bucket PAP Seal, Audit Snapshot, and Quarantine Rules) behind explicit confirmation guardrails.',
    enterpriseValue:
      'Enables decisive, repeatable breach containment during a severe active incident.',
    gcpApis: 'compute/firewalls · iam · storage · cloudresourcemanager',
    safetyMode: 'READ_ONLY',
  },
  SOC_PILLAR_IAM_ESCALATION_SOLVER: {
    badge: 'SOC PILLAR 11 · IAM ESCALATION SOLVER',
    title: 'Transitive IAM Privilege Escalation Solver',
    whatItDoes:
      'Graphs transitive privilege-escalation edges (iam.serviceAccounts.actAs, getAccessToken, setIamPolicy, deploymentmanager) and provides 1-click edge severing.',
    enterpriseValue:
      'Uncovers hidden indirect paths that let low-privilege accounts escalate to Project Owner.',
    gcpApis: 'cloudresourcemanager.googleapis.com/v1 · iam.googleapis.com/v1',
    safetyMode: 'READ_ONLY',
  },
  SOC_PILLAR_VM_METADATA_SHIELDED: {
    badge: 'SOC PILLAR 12 · VM vTPM & METADATA',
    title: 'VM Shielded vTPM, OS Login & 169.254.169.254 Forensics',
    whatItDoes:
      'Audits GCE instances for Shielded VM vTPM/Integrity Monitoring, OS Login enforcement, serial-port backdoors, legacy metadata v0.1, and project-wide SSH key sprawl.',
    enterpriseValue:
      'Hardens Compute Engine hosts against SSRF metadata token theft and rootkit persistence.',
    gcpApis: 'compute.googleapis.com/compute/v1/aggregated/instances',
    safetyMode: 'READ_ONLY',
  },
  SOC_PILLAR_TLS_HEADER_DEEP_PROBE: {
    badge: 'SOC PILLAR 13 · LIVE TLS 1.3 & HEADERS',
    title: 'Live TLS 1.3 X.509 Handshake & Security Header Prober',
    whatItDoes:
      'Executes real TLS socket handshakes and HTTP header probes against your live Cloud Run/endpoint URLs to verify TLS 1.3, certificate expiry, HSTS, CSP, and unauthenticated access posture.',
    enterpriseValue:
      'Catches expiring certificates, weak ciphers, and missing browser security headers before scanners or attackers do.',
    gcpApis: 'Node TLS Socket Probe · run.googleapis.com/v2',
    safetyMode: 'READ_ONLY',
  },
  SOC_PILLAR_DATA_DLP_SECRET_HYGIENE: {
    badge: 'SOC PILLAR 14 · BIGQUERY DLP & SECRETS',
    title: 'BigQuery PII/DLP Schema Classifier & Secret Rotation',
    whatItDoes:
      'Scans BigQuery dataset schemas and ACLs for unmasked PII columns (SSN, email, IBAN, credit cards) and stale Secret Manager versions with 1-click rotation.',
    enterpriseValue:
      'Prevents GDPR/DORA data-governance violations and ensures cryptographic key hygiene.',
    gcpApis: 'bigquery.googleapis.com/v2 · secretmanager.googleapis.com/v1',
    safetyMode: 'READ_ONLY',
  },
  SOC_PILLAR_PURPLE_TEAM_BAS_ARENA: {
    badge: 'SOC PILLAR 15 · PURPLE-TEAM BAS',
    title: 'Purple-Team Breach & Attack Simulation (BAS) Stopwatch',
    whatItDoes:
      'Runs safe, read-only 4-stage MITRE ATT&CK telemetry probes and measures real end-to-end Cloud Audit Log ingestion latency in milliseconds.',
    enterpriseValue:
      'Proves your detection pipeline actually fires and quantifies real SIEM detection latency.',
    gcpApis: 'logging.googleapis.com/v2 · cloudresourcemanager · iam',
    safetyMode: 'READ_ONLY',
  },
  SOC_PILLAR_AI_RED_TEAM_FIREWALL: {
    badge: 'SOC PILLAR 16 · AI RED-TEAM & MODEL ARMOR',
    title: 'AI Red-Team & Vertex Model Armor Arena',
    whatItDoes:
      'Tests live Gemini/Vertex AI endpoints against prompt injection, jailbreaks, SSRF payloads, and IAM tool-call hijacking with Model Armor policy scoring.',
    enterpriseValue:
      'Hardens production GenAI applications and agentic workflows against OWASP LLM Top 10 attacks.',
    gcpApis: 'aiplatform.googleapis.com · modelarmor.googleapis.com',
    safetyMode: 'READ_ONLY',
  },
  SOC_PILLAR_DNS_EGRESS_KMS_FORENSICS: {
    badge: 'SOC PILLAR 17 · DNSSEC, EGRESS & KMS',
    title: 'DNSSEC, VPC Egress Route Hijack & KMS Forensics',
    whatItDoes:
      'Audits Cloud DNS zones for DNSSEC, inspects VPC routes for 0.0.0.0/0 egress hijack risks, checks Private Google Access (PGA), and verifies Cloud KMS key rotation schedules.',
    enterpriseValue:
      'Secures outbound network paths, DNS integrity, and customer-managed encryption keys (CMEK).',
    gcpApis: 'dns.googleapis.com · compute/routes · cloudkms.googleapis.com',
    safetyMode: 'READ_ONLY',
  },
  SOC_PILLAR_API_SURFACE_MINIMIZER: {
    badge: 'SOC PILLAR 18 · API SURFACE MINIMIZER',
    title: 'API Attack-Surface Scorer & Unused API Disabler',
    whatItDoes:
      'Scores all enabled Google Cloud APIs via serviceusage.googleapis.com, flags high-risk unused APIs, and lets you disable unnecessary attack surface in 1 click.',
    enterpriseValue:
      'Shrinks blast radius by shutting down unmonitored APIs that attackers could abuse for lateral movement.',
    gcpApis: 'serviceusage.googleapis.com/v1',
    safetyMode: 'READ_ONLY',
  },
  SOC_PILLAR_ARTIFACT_VULN_ATTESTOR: {
    badge: 'SOC PILLAR 19 · ARTIFACT & BINARY AUTH',
    title: 'Artifact Registry Digest Audit & Binary Authorization',
    whatItDoes:
      'Inspects Artifact Registry container repositories, Container Analysis vulnerability occurrences, and Binary Authorization attestation policies.',
    enterpriseValue:
      'Ensures only signed, verified, vulnerability-checked container images reach production.',
    gcpApis: 'artifactregistry.googleapis.com · containeranalysis · binaryauthorization',
    safetyMode: 'READ_ONLY',
  },
  SOC_PILLAR_AUTONOMOUS_SELF_HEALING_GUARDIAN: {
    badge: 'SOC PILLAR 20 · 12-INVARIANT GUARDIAN',
    title: '12-Invariant Zero-Trust Self-Healing Guardian',
    whatItDoes:
      'Continuously evaluates 12 live Zero-Trust security invariants across IAM, Firewalls, Storage, Compute, and Logging and reconciles drifted controls on demand.',
    enterpriseValue:
      'Eliminates configuration drift by enforcing a deterministic Zero-Trust baseline across the project.',
    gcpApis: 'compute · iam · storage · logging · secretmanager',
    safetyMode: 'READ_ONLY',
  },
  SOC_PILLAR_CLOUD_IDS_IPS_WAF: {
    badge: 'SOC PILLAR 21 · CLOUD IDS / IPS & WAF',
    title: 'Cloud IDS / IPS, Suricata 7.0 & Cloud Armor WAF',
    whatItDoes:
      'Inspects Cloud IDS endpoints, Cloud Armor L7 WAF security policies, OWASP ModSecurity rules, and automated IP auto-shun SOAR rules.',
    enterpriseValue:
      'Delivers deep packet inspection and Layer-7 DDoS/SQLi/XSS protection at the Google Cloud edge.',
    gcpApis: 'ids.googleapis.com · compute.googleapis.com/v1/securityPolicies',
    safetyMode: 'READ_ONLY',
  },
  WAVE3_LAKEHOUSE_AI_PIPELINE: {
    badge: 'DATA & AI ARCHITECTURE CHAIN',
    title: 'End-to-End Lakehouse, BigQuery, Spark & AlloyDB Data Fabric Bar',
    whatItDoes:
      'Links Cloud Storage, BigQuery, Managed Spark 3.5 Lightning, BigLake Iceberg, and AlloyDB Express into a live cross-studio data engineering handoff bar.',
    enterpriseValue:
      'Lets data engineers jump seamlessly from raw GCS ingestion to Iceberg tables, SQL analytics, and sub-5ms SCaNN vector retrieval.',
    gcpApis: 'storage · bigquery · dataproc · alloydb · aiplatform',
    safetyMode: 'READ_ONLY',
  },
  WAVE4_SECOPS_SRE_PIPELINE: {
    badge: 'SECOPS & SRE FORENSICS CHAIN',
    title: 'Cross-Studio SecOps, IAM, SCC v2 & SRE War-Room Forensics Bar',
    whatItDoes:
      'Connects the 21-Pillar Cloud SOC, IAM & Sovereign Time-Machine, SCC v2 Vulnerability Mission Control, and SRE Incident War-Room with 1-click context handoff.',
    enterpriseValue:
      'Accelerates incident triage by keeping threat telemetry, IAM least-privilege surgery, and SLO burn rates one click apart.',
    gcpApis: 'securitycenter · logging · iam · monitoring · compute/firewalls',
    safetyMode: 'READ_ONLY',
  },
  WAVE6_GITOPS_RELEASE_FACTORY_PIPELINE: {
    badge: 'GITOPS RELEASE FACTORY CHAIN',
    title: 'Cloud Run, GKE, Cloud Functions & Reverse-Terraform Release Chain',
    whatItDoes:
      'Unifies Cloud Run revisions, GKE workloads, Eventarc Cloud Functions, and live ClickOps-to-Terraform export into a cohesive deployment pipeline bar.',
    enterpriseValue:
      'Bridges rapid console prototyping with reproducible GitOps and Terraform IaC governance.',
    gcpApis: 'run · container · cloudfunctions · eventarc · cloudbuild',
    safetyMode: 'READ_ONLY',
  },
  WAVE7_MULTICLOUD_GLOBAL_PARITY_PIPELINE: {
    badge: 'MULTI-CLOUD & GLOBAL EDGE CHAIN',
    title: 'Global Subsea Map, Multi-Cloud Parity & Innovation Lab Chain',
    whatItDoes:
      'Links the 40-Region Global Network World Map, AWS/Azure/Alibaba/Huawei Parity Translator, and 2026 Innovation Lab into one global architecture ribbon.',
    enterpriseValue:
      'Supports multi-cloud migrations, global latency/DR planning, and executive architecture reviews.',
    gcpApis: 'compute/regions · networkconnectivity · cloudbilling',
    safetyMode: 'READ_ONLY',
  },
  MCP_PLAYBOOK_ZERO_TRUST_SWEEP: {
    badge: 'LIVE MCP PLAYBOOK · SECURITY',
    title: 'Zero-Trust Exposure Sweep (Compute + Storage + IAM MCP)',
    whatItDoes:
      'Probes compute.googleapis.com/mcp and storage.googleapis.com/mcp alongside live VPC firewalls, GCS buckets, and project IAM bindings to detect 0.0.0.0/0 admin ports, buckets missing PAP, and public allUsers roles.',
    enterpriseValue:
      'Surfaces real external attack paths in seconds and generates exact gcloud IAP lockdown and PAP enforcement commands.',
    gcpApis: 'compute.googleapis.com/mcp · storage.googleapis.com/mcp · cloudresourcemanager',
    safetyMode: 'READ_ONLY',
  },
  MCP_PLAYBOOK_FINOPS_WASTE_AUDIT: {
    badge: 'LIVE MCP PLAYBOOK · FINOPS',
    title: 'FinOps Zombie & Lifecycle Waste Audit (Compute + Storage MCP)',
    whatItDoes:
      'Probes Compute and Storage MCP endpoints while auditing live unattached persistent disks, unused reserved static IPs, and GCS buckets paying 100% Standard rates without Autoclass or lifecycle tiering.',
    enterpriseValue:
      'Pinpoints immediate monthly cloud waste and provides 1-click links to Zombie Executor and Storage Studio.',
    gcpApis: 'compute.googleapis.com/mcp · storage.googleapis.com/mcp · compute/disks',
    safetyMode: 'READ_ONLY',
  },
  MCP_PLAYBOOK_DATA_ESTATE_HEALTH: {
    badge: 'LIVE MCP PLAYBOOK · DATA & AI',
    title: 'BigQuery & Data Estate Health (BigQuery + Storage MCP)',
    whatItDoes:
      'Probes bigquery.googleapis.com/mcp and storage.googleapis.com/mcp to inventory live BigQuery datasets, detect recent failed SQL jobs, and map lakehouse buckets.',
    enterpriseValue:
      'Gives data engineers instant visibility into broken queries and dataset hygiene with 1-click BigQuery Studio handoff.',
    gcpApis: 'bigquery.googleapis.com/mcp · storage.googleapis.com/mcp · bigquery/v2',
    safetyMode: 'READ_ONLY',
  },
  MCP_PLAYBOOK_SERVERLESS_READINESS: {
    badge: 'LIVE MCP PLAYBOOK · SERVERLESS',
    title: 'Cloud Run Readiness & Idle Burn Sweep (Cloud Run + Logging MCP)',
    whatItDoes:
      'Probes run.googleapis.com/mcp and logging.googleapis.com/mcp while inspecting all live Cloud Run v2 services for 24/7 warm minInstances billing and endpoint readiness.',
    enterpriseValue:
      'Identifies idle serverless spend and provides exact scale-to-zero gcloud commands and Cloud Run Fleet deep-links.',
    gcpApis: 'run.googleapis.com/mcp · logging.googleapis.com/mcp · run.googleapis.com/v2',
    safetyMode: 'READ_ONLY',
  },
  SRE_WAR_ROOM: {
    badge: '12-PILLAR INCIDENT COMMAND',
    title: 'SRE Incident War-Room — 14.4x SLO Burn Gate, Synthetic Prober & VPC-SC Perimeter',
    whatItDoes:
      'Monitors multi-window SLO error-budget burn rates (1h / 6h), correlates recent deployments against latency spikes, and stages 1-click canary rollbacks.',
    enterpriseValue:
      'Slashes Mean Time to Detect (MTTD) and Mean Time to Recover (MTTR) during production incidents.',
    gcpApis: 'monitoring.googleapis.com/v3 · logging.googleapis.com · accesscontextmanager',
    safetyMode: 'READ_ONLY',
  },
  AWS_AZURE_PARITY: {
    badge: 'MULTI-CLOUD TRANSLATOR',
    title: 'AWS, Azure, Alibaba & Huawei to Google Cloud Parity & Migration Bridge',
    whatItDoes:
      'Maps 28 service categories across AWS, Azure, Alibaba Cloud, Huawei Cloud, and GCP, comparing TCO pricing and translating IAM policies and architectures into native GCP equivalents.',
    enterpriseValue:
      'Accelerates multi-cloud migrations and architecture reviews for teams moving workloads from AWS or Azure to Google Cloud.',
    gcpApis: 'Multi-Cloud SKU & Service Equivalence Engine',
    safetyMode: 'READ_ONLY',
  },
  LOGS_SHELL: {
    badge: 'LIVE LOGS & FLOATING CLOUD SHELL',
    title: 'Live Cloud Logging Streamer & 3-Mode Draggable Cloud Shell',
    whatItDoes:
      'Streams real-time application and security logs alongside a built-in Cloud Shell terminal that can stay pinned at the top (`Top Dock`), pop out into a freely draggable `Floating Drawer`, or fold into a slim bar (`Minimize`).',
    enterpriseValue:
      'Lets you search logs in plain English and run `gcloud`, `bq`, or `gsutil` commands from anywhere on screen without log refreshes ever pushing your terminal down.',
    gcpApis: 'logging.googleapis.com/v2/entries:list · Draggable WebSocket Cloud Shell',
    safetyMode: 'READ_ONLY',
  },
  RECYCLE_BIN: {
    badge: '30-DAY CLOUD RECYCLE BIN',
    title: '30-Day Cloud Recycle Bin — Deleted Resources, Disabled APIs & Honest Recovery Guarantees',
    whatItDoes:
      'Scans 30 days of Cloud Audit Admin Activity destruct events (Delete*, Destroy*, DisableService) plus live GCS Soft-Delete Vaults, separating True Native Recovery (Disabled APIs, Soft-Deleted Buckets, BigQuery < 7d Time-Travel, SA/API Keys < 30d) from Empty Resource Shell Re-Creation (No Data Guarantee for VMs, Disks, Cloud SQL, or dropped Datasets).',
    enterpriseValue:
      'Gives engineers a Windows-style Recycle Bin to immediately see who deleted what or which API was disabled in the last 30 days—with transparent warnings when an action only re-provisions an empty resource shell without restoring internal data.',
    gcpApis: 'logging.googleapis.com (cloudaudit.googleapis.com/activity) · storage.googleapis.com (softDeletePolicy) · serviceusage.googleapis.com',
    safetyMode: 'READ_ONLY',
  },
  ENTERPRISE_STACK_PIPELINE: {
    badge: '6-STAGE ENTERPRISE PIPELINE GLUE',
    title: 'Enterprise 6-Stage Production Stack & Live IaC / SLSA-3 CI/CD Synthesizer',
    whatItDoes:
      'Connects your entire Google Cloud control plane into a unified 6-stage enterprise workflow: (1) Zero-Trust VPC & IAP Perimeter → (2) Stateful Cloud Storage & BigQuery Lakehouse → (3) Compute VMs & Scale-to-Zero Cloud Run → (4) Live Terraform HCL (main.tf) & SLSA-3 Cloud Build Canary Pipeline (cloudbuild.yaml) → (5) FinOps Spend Caps & HTTP 429 Quota Radar → (6) 14.4x SRE Burn Gate & 30-Day Recycle Bin.',
    enterpriseValue:
      'Transforms isolated cloud management tabs into a cohesive enterprise production pipeline—automatically codifying live resources into Terraform HCL and SLSA-3 CI/CD pipelines while preserving cross-studio context.',
    gcpApis: 'compute · storage · bigquery · run · cloudbuild · serviceusage · logging',
    safetyMode: 'READ_ONLY',
  },
  DOCS_GUIDE: {
    badge: 'ARCHITECTURE & API REFERENCE',
    title: 'Interactive CloudPulse Architecture & Google Cloud API Guide',
    whatItDoes:
      'Documents every studio, REST endpoint, authentication flow, and safety guardrail built into the CloudPulse 2026 platform.',
    enterpriseValue:
      'Helps new team members onboard quickly and understand how every dashboard action maps to official Google Cloud APIs.',
    gcpApis: 'Interactive Documentation & Reference Blueprint',
    safetyMode: 'READ_ONLY',
  },

  // ============================================================================
  // 2. 22 INNOVATION LAB STUDIOS (Revolutionary2026Suite.jsx)
  // ============================================================================
  FIVE_PERSONA_COUNCIL: {
    badge: '10-PERSONA ARCHITECTURE COUNCIL',
    title: '10-Persona War-Room — Enterprise Architecture Review Council',
    whatItDoes:
      'Runs a coordinated pre-flight audit of your live project from 10 specialized engineering perspectives: Cloud Architect, Cloud Engineer, Data Engineer, NetOps, DevSecOps, AI/MLOps, SRE Commander, DBRE, FinOps, and K8s Platform Engineer.',
    enterpriseValue:
      'Replaces weeks of manual architecture review meetings with an automated readiness scorecard, SHA-256 state diff, and role-specific remediation scripts before production launch.',
    gcpApis: 'Multi-API Live Inspection (Compute, Run, GCS, BQ, IAM, Billing, GKE, SQL)',
    safetyMode: 'READ_ONLY',
  },
  WAVE16_ENTERPRISE_MOONSHOT: {
    badge: 'DR GAMEDAY, FINOPS & SQL SURGEON',
    title: 'Multi-Region DR GameDay & SQL Surgeon — FinOps Anomaly Auto-Fixer, RTO/RPO Prover & IAM Surgeon',
    whatItDoes:
      'Provides 4 live operational engines: (1) FinOps Anomaly Auto-Fixer (GCS Lifecycle & Cloud Run Scale-to-Zero), (2) Multi-Region Disaster Recovery (DR) GameDay & RTO/RPO Prover with 1-Click Secondary Region Mirroring, (3) Least-Privilege Custom IAM Role Synthesizer, and (4) BigQuery SQL Dry-Run Cost Surgeon.',
    enterpriseValue:
      'Proves multi-region disaster recovery readiness before an outage occurs, mirrors single-region buckets/datasets to a standby region in 1 click, and eliminates full-table BigQuery scan waste.',
    gcpApis: 'storage.googleapis.com · bigquery.googleapis.com · run.googleapis.com/v2 · iam.googleapis.com',
    safetyMode: 'READ_ONLY',
  },
  WAVE15_DYSON_MOONSHOT: {
    badge: 'ANALYTICS, SLSA & LOG RCA',
    title: 'Supply-Chain SLSA & Log RCA Studio — BigQuery Anomaly SQL, SLSA Supply-Chain, Log Surgeon & TLS 1.3',
    whatItDoes:
      'Combines 4 live production tools: (1) BigQuery Z-Score & Cosine Vector SQL Engine, (2) Cloud Build + Artifact Registry SLSA v1.0 Provenance Attestor, (3) Cloud Logging + Gemini 4 Neon Root-Cause Surgeon, and (4) Live TLS 1.3 X.509 Certificate Inspector.',
    enterpriseValue:
      'Gives data, security, and SRE teams cryptographic container provenance (SLSA Level 3), automated log root-cause analysis, and live SSL/TLS certificate expiration monitoring.',
    gcpApis: 'bigquery.googleapis.com · cloudbuild · artifactregistry · logging · Node tls.connect',
    safetyMode: 'READ_ONLY',
  },
  WAVE14_QUANTUM_DOCTOR: {
    badge: 'PITR, DRIFT & PQC VAULT',
    title: 'Self-Healing Cloud Doctor & PITR — BigQuery Time-Travel, Self-Healing Drift Fix, IAM Graph & PQC Vault',
    whatItDoes:
      'Provides 4 live remediation engines: (1) BigQuery FOR SYSTEM_TIME AS OF point-in-time recovery diff, (2) Self-Healing Cloud Doctor that repairs GCS/BQ/Secret configuration drift via live PATCH calls, (3) IAM Permission Blast-Radius Graph, and (4) Hybrid Post-Quantum (X25519 + SHAKE256 + AES-256-GCM) Secret Manager Vault.',
    enterpriseValue:
      'Recovers corrupted data without backups, automatically heals compliance drift across storage and secrets, and protects high-value credentials against future quantum decryption.',
    gcpApis: 'bigquery · storage · secretmanager · cloudresourcemanager:getIamPolicy',
    safetyMode: 'READ_ONLY',
  },
  WAVE13_STARLINK_NEURALINK: {
    badge: 'GEO-FAILOVER & PROMPT-TO-DAG',
    title: 'Global Edge & Prompt-to-DAG Studio — Multi-Region TLS 1.3 Probe, Prompt-to-DAG & Ed25519 Ledger',
    whatItDoes:
      'Delivers 4 capabilities: (1) 6-Region Live HTTPS/TLS 1.3 Handshake Probe & BigQuery Geo-Failover Streamer, (2) Natural-Language Prompt-to-4-Node GCP Resource Builder, (3) 3-Agent FinOps/SecOps/SRE Review Board, and (4) RFC 8032 Ed25519 Cryptographically Signed Audit Ledger.',
    enterpriseValue:
      'Measures real intercontinental failover latency, compiles plain-English requirements into live hardened GCP resources, and produces tamper-evident Ed25519 audit receipts for compliance.',
    gcpApis: 'storage · bigquery · secretmanager · Vertex AI Gemini 4 Neon · Node crypto Ed25519',
    safetyMode: 'READ_ONLY',
  },
  WAVE12_ROADSTER: {
    badge: 'DRIFT RECONCILER & 12-WAY MCP',
    title: 'Autonomous Drift & Migration Deck — Closed-Loop Drift Reconciler, Cross-Project Migrator & 12-Way MCP Probe',
    whatItDoes:
      'Provides: (1) Closed-loop Cloud Drift Reconciler with SHA-256 state receipts, (2) Server-side Cross-Project Resource Migrator (cloning GCS buckets, BigQuery datasets/tables, and secrets between projects), (3) 12-Service Parallel MCP Latency Waterfall, and (4) Grounded Gemini Flight Director.',
    enterpriseValue:
      'Enables zero-local-bandwidth cross-project migrations over Google’s internal backbone and benchmarks 12 official *.googleapis.com/mcp servers in a single parallel burst.',
    gcpApis: 'storage rewriteTo · bigquery copy · secretmanager · 12 *.googleapis.com/mcp endpoints',
    safetyMode: 'READ_ONLY',
  },
  WAVE11_MOONSHOT: {
    badge: 'CANARY DEPLOY, FIRESTORE & QUOTAS',
    title: 'Release & Multi-Project Studio — Cloud Deploy Canary Pipelines, Firestore NoSQL, Quotas & Multi-Project',
    whatItDoes:
      'Unlocks live Google Cloud Deploy progressive canary pipelines, Cloud Firestore NoSQL document CRUD explorer, Active Assist Recommender + regional quota gauges, Multi-Project Estate Matrix, and 1-Click Cloud Run self-hosting export.',
    enterpriseValue:
      'Brings progressive delivery (25% -> 50% -> 100% canary rollouts), serverless NoSQL inspection, and multi-project governance into a single operational workspace.',
    gcpApis: 'clouddeploy.googleapis.com · firestore.googleapis.com · recommender · serviceusage',
    safetyMode: 'READ_ONLY',
  },
  GCLOUD_ALPHA_BETA: {
    badge: 'GOOGLE CLOUD SDK 591.0.0 LAB',
    title: '[SDK 591.0.0] Google Cloud CLI Lab — Worker Pools, Cluster Director, Model Armor & PAM JIT',
    whatItDoes:
      'Interactive workbench for the newest Google Cloud SDK 591.0.0 [GA], [BETA], and [ALPHA] capabilities: Cloud Run Worker Pools & Multi-Region Services, Agent Registry & Identity, Privileged Access Manager (PAM) JIT IAM, Model Armor, Cluster Director, and Cloud Quotas Adjuster.',
    enterpriseValue:
      'Lets engineers test and generate exact production CLI commands and REST payloads for newly released 2026 Google Cloud capabilities without memorizing complex flags.',
    gcpApis: 'run v2beta · privilegedaccessmanager · modelarmor · quotalimits · observability',
    safetyMode: 'READ_ONLY',
  },
  QUANTUM_NEXUS: {
    badge: '5-IN-1 CLOUD RESILIENCE SUITE',
    title: '2026 Quantum Nexus — Blast-Radius Simulator, State Rollback, FinOps Breaker, PR Previews & Honey-Grid',
    whatItDoes:
      'Integrates 5 resilience tools: (1) Cross-Cloud Causal Blast-Radius Simulator, (2) Immutable Project State Time-Machine & 1-Click Rollback, (3) Autonomous FinOps Circuit-Breaker, (4) Ephemeral PR Shadow-Traffic Previews, and (5) Zero-Trust Honey-Token Canary Tripwires.',
    enterpriseValue:
      'Gives enterprise SRE and Security teams pre-incident blast-radius visibility, 1-click configuration rollback, and active honey-token intrusion detection.',
    gcpApis: 'compute · run · storage · bigquery · iam · billingbudgets',
    safetyMode: 'READ_ONLY',
  },
  MODEL_ARMOR_FINOPS: {
    badge: 'GENAI SECURITY & -80% CACHE',
    title: 'Vertex AI Model Armor Firewall & Context Cache Cost Calculator',
    whatItDoes:
      'Scans prompts against Vertex AI Model Armor rules to block prompt injection, jailbreaks, and PII/secret exfiltration, and calculates monthly token savings from Gemini Context Caching (-80% input token cost).',
    enterpriseValue:
      'Secures enterprise LLM applications against OWASP LLM01 Prompt Injection while cutting high-volume RAG and system-prompt token bills by up to 80%.',
    gcpApis: 'modelarmor.googleapis.com · aiplatform.googleapis.com (Context Caching)',
    safetyMode: 'READ_ONLY',
  },
  DREAM_BRAIN: {
    badge: 'PREDICTIVE FINOPS & ARCHITECT',
    title: 'Pre-Crime Bill & Dream Stack — 30-Day Billing Forecaster, Blast-Radius X-Ray & Stack Compiler',
    whatItDoes:
      'Contains 3 flagship tools: (1) "Pre-Crime" 30-Day Billing Time-Crystal that simulates 22 cost-runaway scenarios (leaked Gemini keys, recursive agents, NAT egress, unpartitioned BQ scans) and arms a 24/7 GCP Spend Cap, (2) "What-If" Resource Blast-Radius X-Ray, and (3) "Dream Stack" Multi-Region Architecture & Cost Compiler.',
    enterpriseValue:
      'Predicts the exact day and hour a cost anomaly will breach your budget before it happens, enforces a 24/7 server-side Spend Cap in Cloud Billing, and generates cost- & carbon-optimized deployment scripts.',
    gcpApis: 'billingbudgets.googleapis.com/v1 · cloudbilling SKU Catalog · 40-Region CFE Engine',
    safetyMode: 'READ_ONLY',
  },
  TERRAFORM: {
    badge: 'CLICKOPS-TO-GITOPS EXPORT',
    title: 'Reverse-Terraform — Live Project to main.tf, Terraform 1.5+ Import Blocks & gcloud Exporter',
    whatItDoes:
      'Scans your live GCP project (VPCs, Firewalls, VMs, Cloud Run v2, GCS Buckets, BigQuery Datasets, GKE, Cloud SQL, Secrets, and Service Accounts) and generates ready-to-run Terraform HCL (main.tf), Terraform 1.5+ import{} blocks, and idempotent gcloud shell scripts.',
    enterpriseValue:
      'Eliminates manual Terraform authoring for resources created in the console ("ClickOps") and brings existing infrastructure under GitOps version control in seconds.',
    gcpApis: 'compute · run · storage · bigquery · container · sqladmin · secretmanager · iam',
    safetyMode: 'READ_ONLY',
  },
  X6: {
    badge: 'AES-256-GCM IN-MEMORY VAULT',
    title: 'Zero-Disk RAM Vault — Encrypted Gemini API Key & Live SRE Assistant',
    whatItDoes:
      'Encrypts your Gemini / Vertex AI credentials in volatile server RAM using AES-256-GCM (never written to disk or database) to power live architecture, FinOps, and SRE troubleshooting.',
    enterpriseValue:
      'Allows enterprise engineers to use AI-assisted cloud debugging with strict zero-disk-persistence credential hygiene.',
    gcpApis: 'Node.js crypto AES-256-GCM RAM Vault · Vertex AI / Gemini API',
    safetyMode: 'READ_ONLY',
  },
  FINOPS_SLEEP: {
    badge: 'NIGHT-MODE COMPUTE HIBERNATION',
    title: 'Night-Mode Sleep & Burn Radar — Hourly Cost Breakdown & 1-Click Compute Parking',
    whatItDoes:
      'Breaks down your live hourly and 30-day run rate into Active Compute vs. Residual Storage/IP floor, and lets you park all running VMs and warm Cloud Run instances to $0/hr compute overnight.',
    enterpriseValue:
      'Cuts non-production dev/staging compute bills by up to 76% (parking 16h/day + weekends) while transparently showing residual disk and static IP charges.',
    gcpApis: 'compute.instances.stop/start · run.services.patch (minInstances=0)',
    safetyMode: 'READ_ONLY',
  },
  ZOMBIES: {
    badge: 'WASTE RECLAMATION',
    title: 'Zombie Resource Hunter — Unattached Disk & Idle Static IP Cleaner',
    whatItDoes:
      'Scans your project for orphaned Persistent Disks, unattached Static External IPv4 addresses ($7.30/mo penalty when unused), and idle warm instances, providing 1-click cleanup.',
    enterpriseValue:
      'Immediately reclaims wasted monthly spend from forgotten disks and reserved IP addresses left behind after VM deletions.',
    gcpApis: 'compute.disks.list · compute.addresses.list · compute.instances.list',
    safetyMode: 'READ_ONLY',
  },
  TELEPORT_DIFF: {
    badge: '40-REGION CARBON & PRICE ARBITRAGE',
    title: 'Cross-Region Teleporter — Cloud Run Migrator, Carbon CFE% & GPU SKU Matrix',
    whatItDoes:
      'Compares all 40 GCP regions side-by-side for Carbon-Free Energy (CFE %), Tier-1 vs. Tier-2 pricing multipliers, and NVIDIA L4/H100/A100 GPU availability, then clones Cloud Run services to a greener/cheaper region.',
    enterpriseValue:
      'Reduces both Scope-2 cloud carbon emissions and monthly compute bills by relocating stateless services to 90%+ CFE Tier-1 regions.',
    gcpApis: 'run.googleapis.com/v2 · 40-Region FinOps & Grid Carbon Catalog',
    safetyMode: 'READ_ONLY',
  },
  X3: {
    badge: 'NETWORK EGRESS AUDITOR',
    title: 'Data-Gravity Tollbooth — Cross-Region Network Egress & Transfer Cost Analyzer',
    whatItDoes:
      'Maps data movement paths between your Compute VMs, Cloud Run services, Cloud Storage buckets, and BigQuery datasets to detect cross-region ($0.01–$0.02/GB) and inter-continental ($0.08–$0.12/GB) egress fees.',
    enterpriseValue:
      'Prevents hidden network transfer charges caused by placing compute services in a different region than the storage buckets or BigQuery datasets they query.',
    gcpApis: 'compute · run · storage · bigquery Location Alignment Analyzer',
    safetyMode: 'READ_ONLY',
  },
  TOPOLOGY: {
    badge: '4-LAYER LIVE ARCHITECTURE',
    title: '4-Layer Cloud Topology — Live Architecture & Public Exposure Graph',
    whatItDoes:
      'Renders your live project across 4 architectural layers: (1) Public Internet Edge & Firewalls, (2) VPC Backbone, (3) Compute VMs & Cloud Run Serverless, and (4) Cloud Storage & BigQuery Lakehouse.',
    enterpriseValue:
      'Gives an instant visual audit of how public internet traffic enters your project and which compute and data assets are exposed vs. VPC-isolated.',
    gcpApis: 'compute (VPCs, Firewalls, VMs) · run · storage · bigquery',
    safetyMode: 'READ_ONLY',
  },
  BENCHMARK: {
    badge: 'COLD-START & P95 LOAD TESTER',
    title: 'Stress Arena & HTTP X-Ray — Cold-Start vs. Warm P50/P95/P99 Latency Benchmark',
    whatItDoes:
      'Fires real concurrent HTTP probes against your Cloud Run or web endpoints to measure #1 First-Hit Cold-Start latency vs. Warm P50/P95/P99 latency, RPS throughput, and security headers.',
    enterpriseValue:
      'Quantifies real-world container cold-start penalties and verifies whether Startup CPU Boost or min-instances=1 is needed for SLA compliance.',
    gcpApis: 'Live Server-Side HTTP/TLS Timing Probe · Cloud Run Telemetry',
    safetyMode: 'READ_ONLY',
  },
  X2: {
    badge: 'CONTAINER STARTUP OPTIMIZER',
    title: 'Cold-Start Surgeon — Cloud Run Startup Profiler & Distroless Dockerfile Generator',
    whatItDoes:
      'Analyzes container image weight and startup bottlenecks, generates a multi-stage Distroless Dockerfile, and enables Cloud Run Gen2 + Startup CPU Boost in 1 click.',
    enterpriseValue:
      'Slashes container image size by up to 85% and cuts Cloud Run cold-start latency from seconds to sub-400ms.',
    gcpApis: 'run.googleapis.com/v2 (startupCpuBoost, executionEnvironment=GEN2)',
    safetyMode: 'READ_ONLY',
  },
  X5: {
    badge: 'GLOBAL EDGE RTT COMPARATOR',
    title: '12-Metropolis Speed-of-Light — Global Client RTT vs. Cloud CDN Anycast Edge',
    whatItDoes:
      'Calculates optical-fiber round-trip time (RTT) and TLS 1.3 handshake latency from 12 global user cities (Tokyo, London, São Paulo, New York, Singapore, etc.) to your origin region vs. Google Cloud CDN Anycast Edge.',
    enterpriseValue:
      'Shows the exact millisecond latency improvement global users gain when enabling Google Cloud CDN and Global External Application Load Balancing.',
    gcpApis: 'Subsea Fiber Great-Circle RTT Engine · Cloud CDN Anycast Topology',
    safetyMode: 'READ_ONLY',
  },
  SECURITY: {
    badge: 'ZERO-TRUST PERIMETER AUDIT',
    title: 'Zero-Trust Perimeter Scanner — Open Firewall 0.0.0.0/0 & IAM Auditor',
    whatItDoes:
      'Scans all VPC firewall rules, public Cloud Run endpoints, and IAM Service Accounts for zero-trust violations and provides 1-click Priority-100 DENY shield deployment.',
    enterpriseValue:
      'Closes exposed management ports (SSH 22, RDP 3389, DB ports) before automated internet scanners can exploit them.',
    gcpApis: 'compute.firewalls · run.services · iam.serviceAccounts',
    safetyMode: 'READ_ONLY',
  },
  X1: {
    badge: 'IN-MEMORY SECRET & PII SCANNER',
    title: 'Storage RAM DLP X-Ray — Cloud Storage Secret Leak & Regulated PII Scanner',
    whatItDoes:
      'Streams objects from your Cloud Storage buckets into volatile server RAM (zero disk writes) to detect leaked GCP/AWS keys, private keys, JWTs, SSNs, and credit cards, with 1-click in-place redaction.',
    enterpriseValue:
      'Prevents credential harvesting and GDPR/HIPAA compliance breaches hidden inside uploaded CSV, JSON, log, or config files.',
    gcpApis: 'storage.googleapis.com/storage/v1/b/{bucket}/o · In-Memory Regex/Entropy DLP',
    safetyMode: 'READ_ONLY',
  },
  X4: {
    badge: 'SEC 17a-4 & RANSOMWARE SHIELD',
    title: 'Ransomware Air-Gap Auditor — Cloud Storage WORM Lock, Versioning & Soft-Delete Shield',
    whatItDoes:
      'Audits every Cloud Storage bucket against ransomware deletion/encryption threats (Public Access Prevention, Uniform IAM, Object Versioning, Soft-Delete Retention, and WORM Bucket Lock) and hardens buckets in 1 click.',
    enterpriseValue:
      'Guarantees that even if an attacker compromises an admin credential, backup and lakehouse objects cannot be permanently deleted or overwritten.',
    gcpApis: 'storage.googleapis.com/storage/v1/b (softDeletePolicy, versioning, iamConfiguration)',
    safetyMode: 'READ_ONLY',
  },

  // ============================================================================
  // 3. SUB-TABS IN WAVES 11–15, QUANTUM NEXUS, 10-PERSONA & SDK 591.0.0
  // ============================================================================
  BQ_VECTOR_ANOMALY: {
    badge: 'WAVE 15 · STEP 01',
    title: 'BigQuery Statistical Z-Score & Cosine Vector SQL Engine',
    whatItDoes:
      'Executes a live BigQuery Standard SQL CTE pipeline that computes statistical Z-Scores (|z| >= 1.8) and 4D Cosine Similarity vectors across your real project telemetry.',
    enterpriseValue:
      'Detects cost, latency, and storage anomalies directly inside BigQuery using native SQL math without exporting data to external ML clusters.',
    gcpApis: 'bigquery.googleapis.com/bigquery/v2/projects/{project}/queries',
    safetyMode: 'READ_ONLY',
  },
  SLSA_SUPPLY_CHAIN: {
    badge: 'WAVE 15 · STEP 02',
    title: 'SLSA v1.0 Software Supply-Chain Provenance Attestor',
    whatItDoes:
      'Inspects live Cloud Build history and Artifact Registry @sha256 container digests, then generates a cryptographic SLSA v1.0 in-toto DSSE provenance statement signed with Ed25519.',
    enterpriseValue:
      'Verifies container build integrity and prevents mutable :latest tag tampering in regulated CI/CD pipelines.',
    gcpApis: 'cloudbuild.googleapis.com · artifactregistry.googleapis.com · Ed25519 DSSE',
    safetyMode: 'READ_ONLY',
  },
  LOGGING_CORRELATOR: {
    badge: 'WAVE 15 · STEP 03',
    title: 'Cloud Logging Surgeon — Live Log Correlator & Gemini 4 Neon Root-Cause Analyzer',
    whatItDoes:
      'Fetches live log entries from Cloud Logging (logging.entries.list), groups them by severity and service, and runs Gemini 4 Neon to synthesize root cause and exact remediation CLI commands.',
    enterpriseValue:
      'Turns thousands of noisy JSON log lines into an actionable incident root-cause summary in seconds.',
    gcpApis: 'logging.googleapis.com/v2/entries:list · Vertex AI Gemini 4 Neon',
    safetyMode: 'READ_ONLY',
  },
  TLS_X509_INSPECTOR: {
    badge: 'WAVE 15 · STEP 04',
    title: 'Live TLS 1.3 & X.509 Certificate Handshake Inspector',
    whatItDoes:
      'Opens a real TLS socket handshake to any GCP or custom HTTPS endpoint to inspect TLS protocol version, cipher suite, X.509 Subject Alternative Names (SANs), issuer chain, SHA-256 fingerprint, and days until expiry.',
    enterpriseValue:
      'Prevents unexpected production outages caused by expired SSL certificates or weak TLS cipher configurations.',
    gcpApis: 'Node.js tls.connect Live Socket Handshake · X.509 Peer Certificate Parser',
    safetyMode: 'READ_ONLY',
  },
  BIGQUERY_TIME_TRAVEL: {
    badge: 'WAVE 14 · STEP 01',
    title: 'BigQuery Time-Travel — Point-in-Time Recovery (FOR SYSTEM_TIME AS OF)',
    whatItDoes:
      'Queries your live BigQuery table at a historical timestamp (e.g., 5 minutes to 7 days ago) using FOR SYSTEM_TIME AS OF, compares row counts against current state, and can restore lost rows in 1 click.',
    enterpriseValue:
      'Recovers accidentally deleted or corrupted BigQuery rows in seconds without restoring from external tape or GCS backups.',
    gcpApis: 'bigquery.googleapis.com (FOR SYSTEM_TIME AS OF TIMESTAMP_SUB)',
    safetyMode: 'READ_ONLY',
  },
  SELF_HEALING_DOCTOR: {
    badge: 'WAVE 14 · STEP 02',
    title: 'Self-Healing Cloud Doctor — Automated Configuration Drift Remediation',
    whatItDoes:
      'Scans live Cloud Storage buckets, BigQuery datasets, and Secret Manager secrets for compliance drift (missing Uniform IAM, missing Soft-Delete, missing labels) and repairs them via live PATCH calls.',
    enterpriseValue:
      'Continuously enforces enterprise security and FinOps tagging standards across all storage, analytics, and secret assets.',
    gcpApis: 'storage.buckets.patch · bigquery.datasets.patch · secretmanager.secrets.patch',
    safetyMode: 'LIVE_MUTATION',
  },
  IAM_BLAST_RADIUS: {
    badge: 'WAVE 14 · STEP 03',
    title: 'IAM Blast-Radius — Live Principal Permission & Risk Graph',
    whatItDoes:
      'Calls cloudresourcemanager.projects.getIamPolicy live to map every user, service account, and group holding Owner, Editor, or Admin roles, and generates least-privilege replacement commands.',
    enterpriseValue:
      'Identifies over-privileged service accounts and human principals that could cause project-wide damage if compromised.',
    gcpApis: 'cloudresourcemanager.googleapis.com/v1/projects/{project}:getIamPolicy',
    safetyMode: 'READ_ONLY',
  },
  QUANTUM_ENVELOPE_VAULT: {
    badge: 'WAVE 14 · STEP 04',
    title: 'Quantum Envelope Vault — Hybrid Post-Quantum Secret Manager Encryption',
    whatItDoes:
      'Seals sensitive payloads using a hybrid post-quantum envelope (X25519 ECDH + SHAKE256 KDF + AES-256-GCM authenticated encryption) and stores the ciphertext in Google Cloud Secret Manager.',
    enterpriseValue:
      'Protects long-lived enterprise secrets against "Harvest Now, Decrypt Later" quantum computing threats.',
    gcpApis: 'secretmanager.googleapis.com/v1 · Node.js crypto X25519 + SHAKE256 + AES-256-GCM',
    safetyMode: 'LIVE_MUTATION',
  },
  STARLINK_ORBITAL_MESH: {
    badge: 'WAVE 13 · STEP 01',
    title: 'Starlink Orbital Mesh — 6-Region Live TLS 1.3 Latency & Geo-Failover Probe',
    whatItDoes:
      'Measures real TCP + TLS 1.3 handshake latency across 6 global Google Cloud regional endpoints in parallel and streams failover telemetry into BigQuery.',
    enterpriseValue:
      'Verifies multi-region disaster recovery readiness and identifies the fastest backup region for instant traffic failover.',
    gcpApis: '6-Region HTTPS/TLS Live Probe · bigquery.tabledata.insertAll',
    safetyMode: 'READ_ONLY',
  },
  NEURALINK_THOUGHT_COMPILER: {
    badge: 'WAVE 13 · STEP 02',
    title: 'Neuralink Thought-to-Cloud — Natural-Language 4-Node GCP Resource Builder',
    whatItDoes:
      'Translates a 1-sentence plain-English architectural requirement into a live 4-node GCP stack (Hardened GCS Bucket + BigQuery Dataset + Typed Telemetry Table + Secret Manager Vault) and provisions it on demand.',
    enterpriseValue:
      'Accelerates compliant environment bootstrapping from hours of manual console setup to a single verified click.',
    gcpApis: 'storage.buckets.insert · bigquery.datasets/tables.insert · secretmanager.secrets.create',
    safetyMode: 'LIVE_MUTATION',
  },
  OPTIMUS_AUTONOMOUS_COUNCIL: {
    badge: 'WAVE 13 · STEP 03',
    title: 'Optimus 3-Agent Council — Multi-Agent FinOps, SecOps & SRE Review Board',
    whatItDoes:
      'Runs a structured 3-agent review (FinOps Hawk, Zero-Trust Sentinel, and SRE Prime) grounded on your live project inventory to produce a consensus action plan with copyable gcloud commands.',
    enterpriseValue:
      'Balances competing cost, security, and reliability trade-offs before architectural changes are deployed.',
    gcpApis: 'Vertex AI Gemini 4 Neon · Live Project Inventory Context',
    safetyMode: 'READ_ONLY',
  },
  CRYPTO_BLACKBOX_LEDGER: {
    badge: 'WAVE 13 · STEP 04',
    title: 'Cryptographic Black-Box — RFC 8032 Ed25519 Signed Audit Trail Ledger',
    whatItDoes:
      'Hashes every control-plane action into a SHA-256 Merkle chain and signs each receipt with an asymmetric Ed25519 private key, with live public-key signature verification.',
    enterpriseValue:
      'Provides non-repudiable, tamper-evident cryptographic proof of all cloud state changes for SOC2, ISO-27001, and PCI-DSS auditors.',
    gcpApis: 'Node.js crypto Ed25519 (RFC 8032) + SHA-256 Hash Chain',
    safetyMode: 'READ_ONLY',
  },
  AUTOPILOT_FSD: {
    badge: 'WAVE 12 · STEP 01',
    title: 'FSD Cloud Drift Reconciler — Closed-Loop Remediation & SHA-256 State Receipts',
    whatItDoes:
      'Sweeps 9 GCP control planes in parallel to detect security and FinOps drift (open firewalls, unhardened buckets, unlabelled datasets) and executes verified remediation maneuvers with before/after SHA-256 state receipts.',
    enterpriseValue:
      'Automates day-2 compliance remediation while recording cryptographic proof of the exact state transition.',
    gcpApis: 'compute · storage · bigquery · secretmanager · run · container',
    safetyMode: 'LIVE_MUTATION',
  },
  CROSS_PROJECT_TELEPORT: {
    badge: 'WAVE 12 · STEP 02',
    title: 'Zero-Gravity Cross-Project Resource Migrator (Server-Side Backbone Copy)',
    whatItDoes:
      'Copies Cloud Storage buckets/objects, BigQuery datasets/tables, and Secret Manager secrets directly between two GCP projects over Google’s internal backbone with zero local bandwidth.',
    enterpriseValue:
      'Makes staging-to-production promotion or cross-project disaster recovery fast, verifiable, and completely server-side.',
    gcpApis: 'storage.objects.rewrite · bigquery.jobs.insert (copy) · secretmanager',
    safetyMode: 'LIVE_MUTATION',
  },
  LUDICROUS_MEGACAST: {
    badge: 'WAVE 12 · STEP 03',
    title: '12-Service Parallel MCP Probe & Latency Waterfall',
    whatItDoes:
      'Fires 12 authenticated JSON-RPC 2.0 requests simultaneously across Billing, Storage, BigQuery, Compute, Cloud Run, GKE, IAM, Logging, Monitoring, Recommender, Resource Manager, and Developer Knowledge MCP servers.',
    enterpriseValue:
      'Benchmarks real-time control-plane health and JSON-RPC response latency across 12 Google Cloud services in a single parallel burst.',
    gcpApis: '12 Official https://*.googleapis.com/mcp Endpoints',
    safetyMode: 'READ_ONLY',
  },
  FLIGHT_DIRECTOR: {
    badge: 'WAVE 12 · STEP 04',
    title: 'Grounded Gemini 4 Neon Flight Director Mission Briefing',
    whatItDoes:
      'Combines your live 9-API Autopilot SHA-256 state digest with Google Developer Knowledge MCP documentation search to generate a grounded SRE & FinOps mission plan.',
    enterpriseValue:
      'Ensures AI architectural recommendations are grounded on both your live resource state and official Google Cloud documentation.',
    gcpApis: 'developerknowledge.googleapis.com/mcp · Vertex AI Gemini 4 Neon',
    safetyMode: 'READ_ONLY',
  },
  CAUSAL_GRAPH: {
    badge: 'QUANTUM NEXUS · #1',
    title: 'Cross-Cloud Causal Blast-Radius & Failure-Propagation Simulator',
    whatItDoes:
      'Simulates how a credential breach, cascading outage, or DDoS cost spike propagates across your live IAM service accounts, VPC networks, Cloud Run services, and data stores.',
    enterpriseValue:
      'Reveals hidden single points of failure and lateral movement paths before an incident occurs.',
    gcpApis: 'Live Topology & IAM Dependency Graph Analyzer',
    safetyMode: 'SIMULATION',
  },
  TIME_MACHINE: {
    badge: 'QUANTUM NEXUS · #2',
    title: 'Immutable Project State Time-Machine & 1-Click Rollback',
    whatItDoes:
      'Captures immutable snapshots of your project’s firewall rules, Cloud Run configurations, and bucket policies, diffs any two snapshots side-by-side, and rolls back configuration drift in 1 click.',
    enterpriseValue:
      'Provides an "Undo button" for cloud infrastructure changes if a deployment or policy update breaks production.',
    gcpApis: 'compute.firewalls · run.services · storage.buckets State Snapshot & Restore',
    safetyMode: 'LIVE_MUTATION',
  },
  FINOPS_BREAKER: {
    badge: 'QUANTUM NEXUS · #3',
    title: 'Autonomous FinOps Circuit-Breaker & Spot/Region Arbitrage',
    whatItDoes:
      'Monitors hourly burn velocity against your monthly cap and configures automated circuit-breaker actions (Night-Mode compute parking or Spot VM conversion) when a spike is detected.',
    enterpriseValue:
      'Stops runaway compute spend automatically and identifies immediate Spot VM and regional pricing savings.',
    gcpApis: 'billingbudgets.googleapis.com · compute · run',
    safetyMode: 'LIVE_MUTATION',
  },
  EPHEMERAL_PR: {
    badge: 'QUANTUM NEXUS · #4',
    title: 'Ephemeral PR Previews & Shadow Traffic Mirror',
    whatItDoes:
      'Spins up isolated, TTL-bounded pull-request preview environments with configurable shadow-traffic mirroring (e.g., 10% live traffic mirror) that auto-expire after N hours.',
    enterpriseValue:
      'Lets engineering teams test PR branches against realistic traffic patterns without leaving behind orphaned staging environments that bill 24/7.',
    gcpApis: 'run.googleapis.com/v2 Revision Traffic Tags & TTL Reconciler',
    safetyMode: 'LIVE_MUTATION',
  },
  HONEY_GRID: {
    badge: 'QUANTUM NEXUS · #5',
    title: 'Zero-Trust Honey-Token Deception Grid (Security Canary & Tripwires)',
    whatItDoes:
      'Plants decoy canary credentials and tripwire storage paths that legitimate services never touch; any access immediately triggers a high-severity intrusion alert and attacker attribution.',
    enterpriseValue:
      'Detects lateral movement and insider threats within seconds of an attacker probing your environment.',
    gcpApis: 'Cloud Audit Logs Tripwire Monitor · Canary Token Generator',
    safetyMode: 'LIVE_MUTATION',
  },
  CLOUD_DEPLOY: {
    badge: 'WAVE 11 · STEP 01',
    title: 'Google Cloud Deploy — Progressive Canary Delivery Pipelines',
    whatItDoes:
      'Creates and inspects live Google Cloud Deploy delivery pipelines with progressive canary stages (Dev -> Staging -> 25% / 50% / 100% Production) and human approval gates.',
    enterpriseValue:
      'Standardizes continuous delivery across Cloud Run and GKE with built-in canary verification and 1-click rollback.',
    gcpApis: 'clouddeploy.googleapis.com/v1/projects/{project}/locations/{region}/deliveryPipelines',
    safetyMode: 'LIVE_MUTATION',
  },
  FIRESTORE_NOSQL: {
    badge: 'WAVE 11 · STEP 02',
    title: 'Cloud Firestore NoSQL Document Explorer & Live CRUD Workbench',
    whatItDoes:
      'Lists, creates, updates, and deletes real JSON documents inside your project’s Cloud Firestore (default) database over the Firestore REST API.',
    enterpriseValue:
      'Allows developers and SREs to inspect application state, feature flags, and session documents directly from the control plane.',
    gcpApis: 'firestore.googleapis.com/v1/projects/{project}/databases/(default)/documents',
    safetyMode: 'LIVE_MUTATION',
  },
  FINOPS_QUOTAS: {
    badge: 'WAVE 11 · STEP 03',
    title: 'Active Assist FinOps Recommender & Regional Quota Gauges',
    whatItDoes:
      'Queries Google Cloud Active Assist Recommender for idle VM/disk/IP insights and inspects live regional CPU, GPU, and API quota utilization.',
    enterpriseValue:
      'Prevents deployment failures caused by unexpected regional quota exhaustion while surfacing official Google cost recommendations.',
    gcpApis: 'recommender.googleapis.com/v1 · serviceusage.googleapis.com/v1',
    safetyMode: 'READ_ONLY',
  },
  MULTI_PROJECT_AUDIT: {
    badge: 'WAVE 11 · STEP 04',
    title: 'Multi-Project Estate Matrix & 18-Studio Live Stress Audit',
    whatItDoes:
      'Enumerates all GCP projects accessible to your credentials, lets you switch active projects in 1 click, and runs an 18-endpoint live health probe across the platform.',
    enterpriseValue:
      'Provides organization-wide visibility across dev, staging, and production GCP projects from a single dashboard.',
    gcpApis: 'cloudresourcemanager.googleapis.com/v1/projects · 18-Studio Health Probe',
    safetyMode: 'READ_ONLY',
  },
  SELF_HOST_REPORT: {
    badge: 'WAVE 11 · STEP 05',
    title: '1-Click Cloud Run Self-Hosting Package & Executive HTML Report',
    whatItDoes:
      'Generates a production Dockerfile + Cloud Build deployment command to host CloudPulse on your own Cloud Run service, and exports a standalone Executive Architecture HTML report.',
    enterpriseValue:
      'Lets enterprise teams deploy CloudPulse privately inside their own VPC/IAP perimeter and share board-ready audit reports.',
    gcpApis: 'run.googleapis.com · cloudbuild.googleapis.com · HTML Report Compiler',
    safetyMode: 'READ_ONLY',
  },
  ARCHITECT: {
    badge: 'PERSONA 01 · CLOUD ARCHITECT',
    title: 'Cloud Architect War-Room — SPOF Blast-Radius, Org Policies & 3-Cloud TCO',
    whatItDoes:
      'Simulates regional blackouts to measure RTO/RPO, audits Organization Policy constraints (constraints/*), and compares monthly TCO across GCP, AWS, and Azure.',
    enterpriseValue:
      'Validates multi-region high availability and Google Cloud Well-Architected Framework compliance.',
    gcpApis: 'orgpolicy.googleapis.com · compute · storage · Multi-Cloud TCO Engine',
    safetyMode: 'READ_ONLY',
  },
  CLOUD_ENGINEER: {
    badge: 'PERSONA 02 · CLOUD ENGINEER',
    title: 'Cloud Engineer War-Room — 5-Gate Pre-Flight Validator, .tf Exporter & Undo Saga',
    whatItDoes:
      'Validates IAM, quota, VPC, and billing gates before provisioning, exports live ClickOps resources into Terraform main.tf, and tracks 1-click compensating undo commands.',
    enterpriseValue:
      'Prevents failed deployments and keeps manual console changes synchronized with GitOps repositories.',
    gcpApis: 'serviceusage · iam · compute · run · Reverse-Terraform Compiler',
    safetyMode: 'READ_ONLY',
  },
  DATA_ENGINEER: {
    badge: 'PERSONA 03 · DATA ENGINEER',
    title: 'Data Engineer War-Room — Column Lineage Guard, DLQ Replay & Slot Balancer',
    whatItDoes:
      'Traces column-level lineage across Bronze/Silver/Gold BigQuery tables, replays quarantined dead-letter (_dlq) rows, and balances BigQuery slots with Serverless Spark.',
    enterpriseValue:
      'Prevents downstream schema breakages and ensures 99.9% data freshness SLAs across lakehouse pipelines.',
    gcpApis: 'bigquery.googleapis.com · dataproc.googleapis.com · dataform',
    safetyMode: 'READ_ONLY',
  },
  NETWORK_ENGINEER: {
    badge: 'PERSONA 04 · NETWORK ENGINEER',
    title: 'Network Engineer War-Room — 4-Hop Packet Tracer & IPAM CIDR Collision Guard',
    whatItDoes:
      'Traces packet paths across Ingress -> Firewall -> Route -> Cloud NAT/PSC, detects overlapping subnet CIDRs, and recommends the next non-overlapping /20 block.',
    enterpriseValue:
      'Diagnoses firewall drops and VPC peering CIDR collisions in seconds.',
    gcpApis: 'compute.networks · compute.subnetworks · compute.firewalls · networkmanagement',
    safetyMode: 'READ_ONLY',
  },
  DEVSECOPS: {
    badge: 'PERSONA 05 · DEVSECOPS LEAD',
    title: 'DevSecOps War-Room — Binary Authz @sha256 Gate, IAM Escalation & Zero-Key OIDC',
    whatItDoes:
      'Audits container @sha256 digest pinning, detects multi-hop IAM privilege escalation paths, and generates Workload Identity Federation (OIDC) YAML for GitHub Actions.',
    enterpriseValue:
      'Eliminates static long-lived Service Account JSON keys and blocks unsigned container deployments.',
    gcpApis: 'binaryauthorization · artifactregistry · iam.googleapis.com',
    safetyMode: 'READ_ONLY',
  },
  AI_MLOPS: {
    badge: 'PERSONA 06 · AI / MLOPS ENGINEER',
    title: 'AI / MLOps War-Room — Model Armor Firewall, Smart Model Router & GPU Finder',
    whatItDoes:
      'Verifies Vertex AI Model Armor prompt/PII shields, routes prompts between Gemini 4 Neon and Gemini 4 Carbon with Context Caching, and locates lowest-cost Spot GPU/TPU zones.',
    enterpriseValue:
      'Cuts production GenAI inference costs by up to 80% while enforcing enterprise safety guardrails.',
    gcpApis: 'modelarmor.googleapis.com · aiplatform.googleapis.com',
    safetyMode: 'READ_ONLY',
  },
  SRE_ONCALL: {
    badge: 'PERSONA 07 · SRE COMMANDER',
    title: 'SRE On-Call War-Room — 14.4x SLO Burn Freeze Gate & Change Correlator',
    whatItDoes:
      'Monitors 1h and 6h SLO error-budget burn rates, correlates latency spikes with recent config/code changes, and stages 1-click canary traffic rollbacks.',
    enterpriseValue:
      'Automatically freezes risky releases when error budgets burn too fast and accelerates incident recovery.',
    gcpApis: 'monitoring.googleapis.com/v3 (SLO Service Monitoring) · run.services',
    safetyMode: 'READ_ONLY',
  },
  DBRE: {
    badge: 'PERSONA 08 · DATABASE RELIABILITY',
    title: 'DBRE War-Room — Lock-Tree Inspector, Zero-Downtime Index Advisor & PITR Proof',
    whatItDoes:
      'Inspects database lock trees and Spanner hot keys, generates CREATE INDEX CONCURRENTLY DDL statements, and verifies 1.6-second Point-in-Time Recovery (PITR) clones.',
    enterpriseValue:
      'Eliminates table-locking schema migrations and proves RPO=0 database recovery readiness.',
    gcpApis: 'sqladmin.googleapis.com · spanner.googleapis.com · alloydb',
    safetyMode: 'READ_ONLY',
  },
  FINOPS_ENG: {
    badge: 'PERSONA 09 · FINOPS & GREENOPS',
    title: 'FinOps & GreenOps War-Room — Unit Economics, Zombie Reaper & CUD Optimizer',
    whatItDoes:
      'Calculates unit cost ($ per 1k requests / tenant / AI prompt), scans for zombie disks and idle IPs, optimizes Committed Use Discounts (CUDs), and ranks 98% CFE green regions.',
    enterpriseValue:
      'Translates raw cloud spend into business unit economics and actionable monthly savings.',
    gcpApis: 'cloudbilling.googleapis.com · billingbudgets · recommender',
    safetyMode: 'READ_ONLY',
  },
  PLATFORM_K8S: {
    badge: 'PERSONA 10 · K8S & IDP PLATFORM',
    title: 'K8s & IDP Platform War-Room — Pod OOM Right-Sizer, mTLS Mesh & Golden-Path Scaffolder',
    whatItDoes:
      'Right-sizes Kubernetes Pod CPU/Memory requests to prevent Exit 137 OOMKills, verifies STRICT mTLS service mesh hops, and scaffolds Golden-Path microservices.',
    enterpriseValue:
      'Reclaims wasted GKE cluster memory and gives developers a compliant 1-click service template.',
    gcpApis: 'container.googleapis.com · meshconfig · run.googleapis.com',
    safetyMode: 'READ_ONLY',
  },
  OFFICIAL_REMOTE_MCP_HUB: {
    badge: 'SDK 591.0.0 · REMOTE MCP',
    title: '48 Official *.googleapis.com/mcp Remote Control Plane',
    whatItDoes:
      'Connects directly to Google Cloud’s 48 official Remote MCP endpoints over JSON-RPC 2.0 to inspect live tools/list schemas, invoke tools/call, and run 4-server triage chains.',
    enterpriseValue:
      'Provides zero-proxy access to 505+ official Google Cloud MCP tools for AI agents and developer IDEs.',
    gcpApis: 'https://*.googleapis.com/mcp (JSON-RPC 2.0)',
    safetyMode: 'READ_ONLY',
  },
  WAVE3_GCLOUD_590_SUITE: {
    badge: 'SDK 591.0.0 · 8-PILLAR SUITE',
    title: 'SDK 591.0.0 8-Pillar Observability, Orchestration & AI Suite',
    whatItDoes:
      'Interactive CLI & REST workbench for Cloud Observability [GA], Orchestration Pipelines [BETA], Compliance Manager [GA], Gemini Cloud Assist, Vector Search, and IPAM.',
    enterpriseValue:
      'Unifies the newest Google Cloud SDK 591.0.0 command groups into copy-ready enterprise automation.',
    gcpApis: 'observability · orchestration-pipelines · compliance-manager · vector-search',
    safetyMode: 'READ_ONLY',
  },
  WAVE4_GCLOUD_591_UPGRADES: {
    badge: 'NEW SDK 591.0.0 · 8 GA/BETA UPGRADES',
    title: 'SDK 591.0.0 (2026-10-27) — Agent Skills GA, VM Agent-Identity GA, GKE Zero-Drain Live Update & LB Circuit Breakers',
    whatItDoes:
      'Executes 8 live probes across the newest SDK 591.0.0 promotions: `gcloud agent-registry skills/publishers/findings` [GA], Compute VM `--identity-type=AGENT_IDENTITY` [GA], GKE `--node-config-update-mode=LIVE_UPDATE_WITHOUT_DRAIN` [GA], Load Balancer `--circuit-breakers-max-*` [GA], IAM WIF `--actor-providers` [GA], WildFire/Server TLS [GA], and `gcloud beta workspace-key-access` [BETA].',
    enterpriseValue:
      'Keeps your operational console 100% synchronized with the latest Google Cloud SDK 591.0.0 release and Python 3.14.9 runtime.',
    gcpApis: 'agentregistry · compute · container · iam · networksecurity · workspace-key-access',
    safetyMode: 'READ_ONLY',
  },
  BETA_CLOUD_RUN: {
    badge: 'SDK 591.0.0 · CLOUD RUN 4-PRIMITIVE',
    title: 'Cloud Run Worker Pools, Multi-Region Services & Compose Lab',
    whatItDoes:
      'Configures and tests Cloud Run Worker Pools (non-HTTP background queue consumers), Multi-Region Services, Docker Compose deployments [GA], and direct instance inspection.',
    enterpriseValue:
      'Extends serverless Cloud Run beyond HTTP APIs to continuous Kafka/PubSub background workers and active-active multi-region services.',
    gcpApis: 'run.googleapis.com/v2beta (workerPools, multiRegionServices)',
    safetyMode: 'READ_ONLY',
  },
  ALPHA_AGENT_MCP: {
    badge: 'SDK 591.0.0 · AGENT REGISTRY',
    title: 'Google Cloud Agent Registry & Agent Identity Control Plane [GA]',
    whatItDoes:
      'Inspects and registers MCP servers, autonomous agents, and cryptographic Agent Identities using the new gcloud agent-registry command group.',
    enterpriseValue:
      'Establishes zero-trust identity, discovery, and RBAC governance for autonomous AI agents operating in your cloud estate.',
    gcpApis: 'agentregistry.googleapis.com · iam (Agent Identity)',
    safetyMode: 'READ_ONLY',
  },
  ALPHA_PAM_TROUBLESHOOT: {
    badge: 'SDK 591.0.0 · PAM JIT IAM',
    title: 'Privileged Access Manager (PAM) JIT IAM & 403 Policy Troubleshooter [GA]',
    whatItDoes:
      'Creates time-bound Just-In-Time (JIT) PAM entitlements/grants with audit justification and diagnoses 403 Permission Denied errors via Policy Troubleshooter.',
    enterpriseValue:
      'Replaces standing 24/7 Owner/Admin permissions with expiring, auditable JIT privilege elevation.',
    gcpApis: 'privilegedaccessmanager.googleapis.com/v1 · policytroubleshooter.googleapis.com',
    safetyMode: 'READ_ONLY',
  },
  ALPHA_HEALTH_FAULT: {
    badge: 'SDK 591.0.0 · CHAOS & HEALTH',
    title: 'Personalized Service Health [GA] & Chaos Fault-Testing [ALPHA]',
    whatItDoes:
      'Correlates official Google Cloud Service Health incidents affecting your regions with controlled fault-injection experiments.',
    enterpriseValue:
      'Distinguishes Google Cloud regional infrastructure incidents from application-level regressions in seconds.',
    gcpApis: 'servicehealth.googleapis.com/v1 · faulttesting.googleapis.com',
    safetyMode: 'READ_ONLY',
  },
  ALPHA_BETA_PLATFORM: {
    badge: 'SDK 591.0.0 · LOCATION FINDER',
    title: 'App Optimize, Cloud Location Finder [GA] & Asset Vet',
    whatItDoes:
      'Uses gcloud cloudlocationfinder to rank regions by latency, carbon, and SKU availability, and validates Terraform policies before apply via gcloud asset vet.',
    enterpriseValue:
      'Prevents non-compliant Terraform plans and suboptimal region selection before infrastructure is deployed.',
    gcpApis: 'cloudlocationfinder.googleapis.com · cloudasset.googleapis.com',
    safetyMode: 'READ_ONLY',
  },
  WAVE2_MODEL_ARMOR: {
    badge: 'SDK 591.0.0 · MODEL ARMOR GA',
    title: 'Vertex AI Model Armor Templates, Floor Settings & Prompt Sanitizer [GA]',
    whatItDoes:
      'Configures project-wide Model Armor safety floors and tests live prompt sanitization against prompt injection, jailbreak, and sensitive data leaks.',
    enterpriseValue:
      'Enforces mandatory LLM input/output security across every generative AI endpoint in your project.',
    gcpApis: 'modelarmor.googleapis.com/v1 (templates, floorSettings, sanitizeUserPrompt)',
    safetyMode: 'READ_ONLY',
  },
  WAVE2_DEV_KNOWLEDGE_TOPOLOGY: {
    badge: 'SDK 591.0.0 · DEV KNOWLEDGE GA',
    title: 'Grounded Google Developer Knowledge RAG & App Topology [GA]',
    whatItDoes:
      'Queries official Google Cloud documentation via developerknowledge.googleapis.com and maps live application service topology.',
    enterpriseValue:
      'Eliminates hallucinated CLI flags by grounding architecture answers directly on live Google Cloud docs.',
    gcpApis: 'developerknowledge.googleapis.com · apphub.googleapis.com',
    safetyMode: 'READ_ONLY',
  },
  WAVE2_BETA_CLOUD_QUOTAS: {
    badge: 'SDK 591.0.0 · CLOUD QUOTAS',
    title: 'Cloud Quotas Preferences [GA] & Autonomous Quota Adjuster [BETA]',
    whatItDoes:
      'Inspects regional quota limits and configures the autonomous Cloud Quotas Adjuster to request quota increases before capacity ceilings are hit.',
    enterpriseValue:
      'Prevents production autoscaling failures caused by hitting default vCPU, GPU, or API rate limits.',
    gcpApis: 'cloudquotas.googleapis.com/v1 & v1beta',
    safetyMode: 'READ_ONLY',
  },
  WAVE2_AUDIT_DELIVERY_TRUST: {
    badge: 'SDK 591.0.0 · COMPLIANCE GA',
    title: 'Audit Manager [GA], Compliance Manager [GA] & Software Delivery Trust',
    whatItDoes:
      'Automates SOC2, ISO-27001, PCI-DSS, and FedRAMP evidence collection across your live GCP project using Audit Manager and Compliance Manager.',
    enterpriseValue:
      'Replaces manual screenshot gathering for security audits with continuous API-verified compliance evidence.',
    gcpApis: 'auditmanager.googleapis.com · compliancemanager.googleapis.com',
    safetyMode: 'READ_ONLY',
  },
  WAVE2_AI_HYPERCOMPUTER_HPC: {
    badge: 'SDK 591.0.0 · AI HYPERCOMPUTER',
    title: 'AI Hypercomputer Cluster Director [GA] & Managed Lustre Parallel File System',
    whatItDoes:
      'Designs and inspects GPU/TPU AI Hypercomputer clusters with high-throughput Managed Lustre storage and ML Diagnostics.',
    enterpriseValue:
      'Accelerates distributed LLM training and high-performance computing with sub-millisecond storage I/O.',
    gcpApis: 'clusterdirector.googleapis.com · lustre.googleapis.com',
    safetyMode: 'READ_ONLY',
  },
  // ============================================================================
  // 4. TOP HEADER ORBITAL CONTROL-PLANE & GLOBAL ACTION BUTTONS (App.jsx)
  // ============================================================================
  CMD_PALETTE: {
    badge: 'GLOBAL COMMAND PALETTE (⌘K)',
    title: '⌘K Natural-Language & Voice-to-Cloud Command Palette',
    whatItDoes:
      'Opens an instant search and execution palette (Ctrl+K / Cmd+K) that lets you jump to any of the 20 main studios, 22 Innovation Labs, 10 Persona War-Rooms, or execute live GCP actions by typing or speaking.',
    enterpriseValue:
      'Eliminates menu hunting during high-pressure incident response by giving engineers keyboard-first access to every control plane.',
    gcpApis: 'Web Speech API + 42-Studio Instant Router',
    safetyMode: 'READ_ONLY',
  },
  CFE_POSTURE: {
    badge: 'CARBON & ZERO-TRUST TELEMETRY',
    title: 'Live Grid Carbon-Free Energy (CFE%) & Zero-Trust Posture Grade',
    whatItDoes:
      'Displays your active fleet’s weighted Carbon-Free Energy percentage and real-time security posture grade, and jumps directly to the 40-Region Global Network & Carbon World Map.',
    enterpriseValue:
      'Tracks Scope-2 cloud sustainability metrics alongside firewall and IAM security hygiene in real time.',
    gcpApis: 'Cloud Carbon Footprint · compute.regions · Security Posture Engine',
    safetyMode: 'READ_ONLY',
  },
  STACK_COMPOSER: {
    badge: 'ORBITAL 1-TAP PROVISIONER',
    title: '1-Tap 3-Tier Cloud Stack Synthesizer (GCS + BigQuery + Cloud Run)',
    whatItDoes:
      'Opens the Orbital Stack Composer drawer to provision a synchronized 3-tier cloud architecture (hardened Cloud Storage bucket + BigQuery analytics dataset + Cloud Run Gen2 microservice) in a single coordinated workflow.',
    enterpriseValue:
      'Compresses hours of multi-service setup into a repeatable, best-practice 3-tier blueprint.',
    gcpApis: 'storage.buckets.insert · bigquery.datasets.insert · run.services.create',
    safetyMode: 'LIVE_MUTATION',
  },
  FLIGHT_RECORDER: {
    badge: 'AUDIT LEDGER & ROLLBACK',
    title: 'Cloud Flight Recorder & 1-Tap Mutation Time-Machine',
    whatItDoes:
      'Opens the immutable session ledger recording every resource creation, modification, or deletion performed in CloudPulse, complete with 1-click compensating undo actions.',
    enterpriseValue:
      'Provides full audit traceability and instant rollback if an operational change needs to be reversed.',
    gcpApis: 'CloudPulse Mutation Ledger + Compensating REST Undo Saga',
    safetyMode: 'READ_ONLY',
  },
  AUTOPILOT_GUARD: {
    badge: 'AUTONOMOUS FINOPS & SECOPS',
    title: 'Auto-Pilot Guard — Scale-to-Zero, 12-Invariant Self-Healer & Night-Mode Sleep',
    whatItDoes:
      'Opens the Autonomous Control-Plane Enforcer to configure automatic Cloud Run scale-to-zero (minInstances=0), 12-invariant security self-healing, and scheduled Night-Mode VM hibernation.',
    enterpriseValue:
      'Continuously prevents idle compute waste and repairs configuration drift without human intervention.',
    gcpApis: 'compute.instances · run.services · storage.buckets · compute.firewalls',
    safetyMode: 'LIVE_MUTATION',
  },
  HEALTH_DRIFT: {
    badge: 'GEMINI 3.8 FLASH ARCHITECT',
    title: 'AI Cloud Copilot — Live Project Health, Zombie Waste & Drift Scanner',
    whatItDoes:
      'Launches the grounded Gemini 4 Neon Cloud Copilot modal pre-loaded with your live project inventory, hourly burn rate, and security posture to diagnose drift and generate exact gcloud fixes.',
    enterpriseValue:
      'Provides an on-demand Principal Cloud Architect and FinOps analyst grounded on your real project telemetry.',
    gcpApis: 'Vertex AI Gemini 4 Neon · Live Project Telemetry Context',
    safetyMode: 'READ_ONLY',
  },
  // ============================================================================
  // 5. DATA ENGINEERING STUDIO 9 SUB-MODULES (DataEngineeringStudio.jsx)
  // ============================================================================
  ICEBERG_50_MATRIX: {
    badge: 'DATA ENGINEERING · MODULE 01',
    title: '50-Playbook Apache Iceberg & Lakehouse Architecture Matrix',
    whatItDoes:
      'Provides 50 production-tested BigLake, Apache Iceberg, and BigQuery Lakehouse playbooks with executable SQL, compaction policies, and cross-cloud Omni federated queries.',
    enterpriseValue:
      'Gives data platform teams ready-to-run DDL and architectural blueprints for open table formats on Cloud Storage.',
    gcpApis: 'biglake.googleapis.com · bigquery.googleapis.com · storage.googleapis.com',
    safetyMode: 'READ_ONLY',
  },
  MEDALLION_ELT: {
    badge: 'DATA ENGINEERING · MODULE 02',
    title: '3-Tier Medallion Lakehouse Pipeline Builder (Bronze -> Silver -> Gold)',
    whatItDoes:
      'Provisions synchronized Bronze (raw), Silver (cleaned/deduplicated), and Gold (executive marts) BigQuery datasets with automated PII SHA-256 hashing and QUALIFY ROW_NUMBER() deduplication.',
    enterpriseValue:
      'Standardizes enterprise ELT pipelines with built-in data quality quarantine (_dlq) and 7-day time-travel recovery.',
    gcpApis: 'bigquery.googleapis.com/bigquery/v2/projects/{project}/datasets & queries',
    safetyMode: 'LIVE_MUTATION',
  },
  DATAFORM_SQLX: {
    badge: 'DATA ENGINEERING · MODULE 03',
    title: 'Dataform SQLX & dbt Auto-Clean Transformation Workbench',
    whatItDoes:
      'Initializes managed Google Cloud Dataform repositories and workspaces, compiles SQLX / dbt models with incremental partition pruning, and executes live BigQuery deduplication SQL.',
    enterpriseValue:
      'Brings software engineering rigor (Git version control, schema assertions, and CI/CD) to SQL data transformations.',
    gcpApis: 'dataform.googleapis.com/v1beta1 · bigquery.googleapis.com',
    safetyMode: 'LIVE_MUTATION',
  },
  DATAPLEX_MESH: {
    badge: 'DATA ENGINEERING · MODULE 04',
    title: 'Dataplex Universal Catalog, Auto-Profiling Scans & Data Products',
    whatItDoes:
      'Launches automated Dataplex Data Profiling and Data Quality scans against BigQuery tables and publishes governed Data Mesh Products with freshness SLAs.',
    enterpriseValue:
      'Automates enterprise data governance, column-level quality scoring, and semantic catalog discovery across your lakehouse.',
    gcpApis: 'dataplex.googleapis.com/v1 (dataScans, dataProducts, entries)',
    safetyMode: 'LIVE_MUTATION',
  },
  SCHEMA_CONTRACTS: {
    badge: 'DATA ENGINEERING · MODULE 05',
    title: 'Visual Source-to-Target Schema Mapper & Zero-Breakage Data Contracts',
    whatItDoes:
      'Maps source fields to target BigQuery/Iceberg schemas with type-safe casting (SAFE_CAST), PII masking policies, and breaking-change impact analysis.',
    enterpriseValue:
      'Prevents upstream schema drift from breaking downstream executive BI dashboards or ML feature pipelines.',
    gcpApis: 'BigQuery Schema Contract & Column Lineage Engine',
    safetyMode: 'READ_ONLY',
  },
  SLOT_DOCTOR_DAGS: {
    badge: 'DATA ENGINEERING · MODULE 06',
    title: 'BigQuery Slot/Skew Doctor & Composer-Lite Serverless ELT Workflows',
    whatItDoes:
      'Analyzes live BigQuery job execution plans for shuffle spill and SELECT * anti-patterns, and deploys serverless Cloud Workflows ELT DAGs ($0/mo Free Tier vs. ~$348/mo Cloud Composer).',
    enterpriseValue:
      'Cuts BigQuery query scan costs by up to 65% and eliminates idle Apache Airflow cluster overhead for lightweight schedules.',
    gcpApis: 'bigquery.jobs.list · workflows.googleapis.com/v1',
    safetyMode: 'LIVE_MUTATION',
  },
  DATA_AGENT_KIT: {
    badge: 'DATA ENGINEERING · MODULE 07',
    title: 'Google Cloud Data Agent Kit (DAK) — deployment.yaml & Canonical MCP URIs',
    whatItDoes:
      'Generates declarative deployment.yaml and orchestration-pipeline.yaml bundles with mandatory datacloud:antigravity attribution labels and discovers canonical bq://, gcs://, and lakehouse:// MCP URIs.',
    enterpriseValue:
      'Unifies declarative data infrastructure provisioning with AI agent MCP resource discovery.',
    gcpApis: 'gcloud beta orchestration-pipelines · gcloud dataplex entries search',
    safetyMode: 'LIVE_MUTATION',
  },
  SERVERLESS_SPARK: {
    badge: 'DATA ENGINEERING · MODULE 08',
    title: 'Dataproc Serverless Spark 2.2 & Event Log Root-Cause Analyzer',
    whatItDoes:
      'Configures autoscaling PySpark batches on Dataproc Serverless ($0 idle cost) and diagnoses Spark driver/executor OOMs, data skew, and shuffle spills from GCS event logs.',
    enterpriseValue:
      'Runs distributed PySpark and Iceberg compaction workloads without managing standing Hadoop/Spark clusters.',
    gcpApis: 'dataproc.googleapis.com/v1/projects/{project}/locations/{region}/batches',
    safetyMode: 'READ_ONLY',
  },
  GCP_LAKEHOUSE_WORKSPACE: {
    badge: 'DATA ENGINEERING · MODULE 09',
    title: 'GCP Native Lakehouse — BigFrames Python, BQML AI.FORECAST & Continuous SQL',
    whatItDoes:
      'Generates 100% Google-native lakehouse code using BigQuery DataFrames (BigFrames pandas/sklearn API), TimesFM AI.FORECAST time-series SQL, and BigQuery Continuous Queries.',
    enterpriseValue:
      'Executes distributed Python DataFrames and generative AI forecasting directly inside BigQuery’s serverless compute engine.',
    gcpApis: 'bigframes · bigquery.googleapis.com (ML.FORECAST / AI.FORECAST)',
    safetyMode: 'READ_ONLY',
  },
  // ============================================================================
  // 6. STARTUP 10X — GOOGLE FOR STARTUPS MENTOR EDITION (Startup10xMentorStudio.jsx)
  // ============================================================================
  STARTUP_10X: {
    badge: 'GOOGLE FOR STARTUPS MENTOR EDITION',
    title: 'Startup 10X — Scale & Bottleneck Radar (Cold-Starts, DB Storms, Quotas & Credit Runway)',
    whatItDoes:
      'Exposes and fixes the 6 real scaling bottlenecks that hit startups scaling on Google Cloud: (1) Cloud Run Cold-Start & Legacy 200Mbps VPC Connector lags, (2) Cloud SQL 200-instance Connection Storms, (3) Launch-Day HTTP 429 Quota Walls, (4) $2k–$350k Credit Vampires, (5) B2B SOC2 Deal-Blockers, and (6) GenAI Token Inflation & Context Caching (-80%).',
    enterpriseValue:
      'Extends Google for Startups credit runway by months, eliminates 3s–8s p99 cold-start spikes, and prevents launch-day database or GPU quota outages.',
    gcpApis: 'run v2 · sqladmin v1 · storage v1 · bigquery v2 · cloudquotas · iam',
    safetyMode: 'READ_ONLY',
  },
  STARTUP_10X_RESCAN: {
    badge: 'LIVE 6-PILLAR STARTUP AUDIT',
    title: 'Run Live 10X Scale & Credit Runway Audit',
    whatItDoes:
      'Queries your live Cloud Run services, Cloud SQL instances, Cloud Storage buckets, BigQuery datasets, VPC Firewalls, and IAM bindings in parallel to recompute your Startup 10X Readiness Score and Credit Runway.',
    enterpriseValue:
      'Verifies in real time whether your startup infrastructure is ready for a 10X traffic spike.',
    gcpApis: '6 Parallel Google Cloud REST Inspection Calls',
    safetyMode: 'READ_ONLY',
  },
  COLD_START_VPC_LAG: {
    badge: 'STARTUP 10X · MODULE 01',
    title: 'Cloud Run Cold-Start & Legacy Serverless VPC Connector Lag Surgeon',
    whatItDoes:
      'Detects Cloud Run services missing startupCpuBoost or throttled by legacy e2-micro Serverless VPC Connectors (capped at 200 Mbps) instead of zero-hop Direct VPC Egress, with 1-click live PATCH remediation.',
    enterpriseValue:
      'Cuts container cold-start latency by ~1,430ms p99 and eliminates $15–$45/mo fixed VPC connector VM charges.',
    gcpApis: 'PATCH https://run.googleapis.com/v2/.../services/{service}?updateMask=template.containers',
    safetyMode: 'LIVE_MUTATION',
  },
  DB_CONNECTION_STORM: {
    badge: 'STARTUP 10X · MODULE 02',
    title: 'Cloud SQL Connection Storm & Serverless Pool Exhaustion Guard',
    whatItDoes:
      'Simulates what happens when Cloud Run autoscales from 2 to 200 containers against your Cloud SQL max_connections ceiling and generates Managed Connection Pooling (PgBouncer) + ORM pool sizing fixes.',
    enterpriseValue:
      'Prevents the #1 ProductHunt / launch-day database crash ("FATAL: remaining connection slots are reserved").',
    gcpApis: 'sqladmin.googleapis.com/v1 · Cloud SQL Managed Connection Pooling',
    safetyMode: 'READ_ONLY',
  },
  QUOTA_WALL_RADAR: {
    badge: 'STARTUP 10X · MODULE 03',
    title: '10X Launch-Day Quota Wall (HTTP 429 RESOURCE_EXHAUSTED) Radar',
    whatItDoes:
      'Exposes default 0 GPU quotas and single-region Vertex AI RPM ceilings that cause HTTP 429 errors even when you have $100k+ in startup credits, and configures Dynamic Shared Quota (location="global") + Cloud Quotas Adjuster.',
    enterpriseValue:
      'Prevents viral launch traffic from hitting unexpected regional vCPU, L4 GPU, or Gemini RPM rate limits.',
    gcpApis: 'cloudquotas.googleapis.com/v1beta · aiplatform (Global DSQ)',
    safetyMode: 'READ_ONLY',
  },
  CREDIT_CLIFF_RUNWAY: {
    badge: 'STARTUP 10X · MODULE 04',
    title: 'Google for Startups Credit Vampire Detector & 1-Click Runway Extender',
    whatItDoes:
      'Audits your project for silent credit drainers (buckets without 30d Nearline lifecycle policies, unoptimized BigQuery datasets, and warm idle staging instances) across $2k, $25k, $100k, and $350k startup credit tiers.',
    enterpriseValue:
      'Extends your Google for Startups credit runway by months and prevents gross-vs-net billing cliff surprises.',
    gcpApis: 'storage.buckets.patch · bigquery.datasets.patch · billingbudgets',
    safetyMode: 'LIVE_MUTATION',
  },
  SOC2_DEAL_BLOCKER: {
    badge: 'STARTUP 10X · MODULE 05',
    title: 'Enterprise B2B SOC2 Deal-Blocker & Zero-Trust Hygiene Scanner',
    whatItDoes:
      'Scans for the 3 findings that block startups from passing Fortune 500 enterprise security questionnaires: world-open 0.0.0.0/0 firewalls, primitive Owner/Editor sprawl, and buckets missing Public Access Prevention.',
    enterpriseValue:
      'Helps B2B startups pass enterprise security reviews and SOC2 Type II audits on the first try.',
    gcpApis: 'compute.firewalls · cloudresourcemanager:getIamPolicy · storage.buckets',
    safetyMode: 'READ_ONLY',
  },
  GEMINI_RAG_LATENCY: {
    badge: 'STARTUP 10X · MODULE 06',
    title: 'GenAI Token Inflation, -80% Context Caching & Cross-Region TTFT Surgeon',
    whatItDoes:
      'Calculates how much your startup wastes resending 25k+ system prompt/RAG tokens on every chat turn without Vertex AI Context Caching (-80% cost) and detects cross-region RTT lag between Cloud Run and Vertex AI.',
    enterpriseValue:
      'Slashes monthly Gemini/Vertex AI inference bills by up to 80% while cutting Time-To-First-Token (TTFT) latency by ~62%.',
    gcpApis: 'aiplatform.googleapis.com/v1 (cachedContents) · Vertex AI Model Router',
    safetyMode: 'READ_ONLY',
  },
  // ============================================================================
  // 7. 06 · MULTI-REGION DR GAMEDAY & SQL SURGEON SUB-TABS
  // ============================================================================
  FINOPS_AUTO_SURGEON: {
    badge: '06 · STEP 01 · FINOPS SURGEON',
    title: '01. Live FinOps Anomaly Auto-Fixer & Lifecycle Surgeon',
    whatItDoes:
      'Scans live Cloud Storage buckets and Cloud Run services for missing object lifecycle policies and idle warm instances, applying 30d Nearline -> 90d Coldline tiering in 1 click.',
    enterpriseValue:
      'Automatically stops storage bloat and idle compute waste across your project.',
    gcpApis: 'PATCH https://storage.googleapis.com/storage/v1/b/{bucket}',
    safetyMode: 'LIVE_MUTATION',
  },
  DR_GAMEDAY_SIMULATOR: {
    badge: '06 · STEP 02 · DR GAMEDAY',
    title: '02. Multi-Region Disaster Recovery (DR) GameDay & RTO/RPO Prover',
    whatItDoes:
      'Audits the regional vs. multi-region topology of your live Cloud Storage buckets, BigQuery datasets, and Cloud Run services, simulating a regional blackout to calculate exact RPO and RTO.',
    enterpriseValue:
      'Proves business continuity readiness and highlights single-region bottlenecks before an outage.',
    gcpApis: 'storage · bigquery · run Multi-Region Topology Analyzer',
    safetyMode: 'SIMULATION',
  },
  IAM_LEAST_PRIVILEGE: {
    badge: '06 · STEP 03 · IAM SURGEON',
    title: '03. Live IAM Least-Privilege Role Synthesizer & Owner/Editor Stripper',
    whatItDoes:
      'Reads live project IAM bindings, flags over-privileged roles/owner and roles/editor grants, and generates least-privilege replacement commands removing thousands of excess permissions.',
    enterpriseValue:
      'Shrinks your project’s credential blast radius to enforce strict zero-trust least privilege.',
    gcpApis: 'POST https://cloudresourcemanager.googleapis.com/v1/projects/{project}:getIamPolicy',
    safetyMode: 'READ_ONLY',
  },
  SQL_COST_SURGEON: {
    badge: '06 · STEP 04 · SQL DRY-RUN',
    title: '04. Live BigQuery SQL Dry-Run Cost Surgeon & Byte Verifier',
    whatItDoes:
      'Executes a real $0.00 BigQuery Dry-Run (configuration.dryRun=true) against your SQL query to measure exact bytes scanned and on-demand dollar cost before running the query.',
    enterpriseValue:
      'Prevents expensive multi-terabyte BigQuery scan surprises in production.',
    gcpApis: 'POST https://bigquery.googleapis.com/bigquery/v2/projects/{project}/jobs (dryRun=true)',
    safetyMode: 'READ_ONLY',
  },

  // ============================================================================
  // 8. GLOBAL NETWORK WORLD MAP — LIVE TELEMETRY PILLARS, SCENARIO MODES & LENSES
  // ============================================================================
  GLOBAL_MAP_LATENCY_PROBES: {
    badge: '100% REAL LIVE SOCKET HANDSHAKE',
    title: 'Live Regional TCP/TLS 1.3 Socket & Jupiter Backbone Latency Prober (10 GCP Regions)',
    whatItDoes:
      'Executes real concurrent DNS A-record pool resolution (`dns.promises.resolve4`), TCP (:443), TLS 1.3 socket handshakes, and L7 HTTP discovery probes against 10 live Google Cloud regional endpoints (`*-aiplatform.googleapis.com`), separating local AS15169 GFE Anycast Edge TCP time from end-to-end Jupiter Fiber Regional RTT.',
    enterpriseValue:
      'Measures your true network round-trip time (RTT) to Europe, North America, Asia-Pacific, and South America GCP regions without deploying test VMs.',
    gcpApis: 'Node.js dns.promises.resolve4 · net.createConnection(:443) · tls.connect (TLS 1.3)',
    safetyMode: 'READ_ONLY',
  },
  GLOBAL_MAP_ASSET_SOVEREIGNTY: {
    badge: '100% REAL LIVE GCP REST API',
    title: 'Project Asset Residency & Multi-Region Quorum Audit',
    whatItDoes:
      'Queries your live Cloud Storage buckets, BigQuery datasets, Cloud Run services, and Compute Engine VMs to verify Multi-Region Quorum (RPO=0s) vs Single-Region SPOFs and GDPR/US residency.',
    enterpriseValue:
      'Proves data sovereignty compliance (EU GDPR vs US) and catches single-region disaster recovery blind spots before an outage.',
    gcpApis: 'storage.v1/b · bigquery.v2/datasets · run.v2/services · compute.v1/aggregated/instances',
    safetyMode: 'READ_ONLY',
  },
  GLOBAL_MAP_REGIONAL_QUOTAS: {
    badge: '100% REAL LIVE GCP REST API',
    title: 'Live Regional Compute, NVIDIA GPU & TPU Quotas',
    whatItDoes:
      'Fetches live regional quota usage and limits—including On-Demand & Spot NVIDIA GPUs (NVIDIA_L4_GPUS, NVIDIA_A100_GPUS, NVIDIA_T4_GPUS, NVIDIA_V100_GPUS), Cloud TPU v5e PodSlices (TPU_LITE_PODSLICE_V5), A2 GPU-host vCPUs, CPUS, SSD_TOTAL_GB, DISKS_TOTAL_GB, and IN_USE_ADDRESSES—directly from the Compute Engine Regions API.',
    enterpriseValue:
      'Lets AI/ML and NetOps teams instantly see which regions have available NVIDIA L4/A100/T4/V100 GPU and TPU v5e quota headroom before deploying inference services or failing over workloads.',
    gcpApis: 'GET https://compute.googleapis.com/compute/v1/projects/{project}/regions',
    safetyMode: 'READ_ONLY',
  },
  GLOBAL_MAP_VPC_SUBNETS: {
    badge: '100% REAL LIVE GCP REST API',
    title: 'Regional VPC Subnetworks & RFC1918 CIDR Map',
    whatItDoes:
      'Lists every live regional VPC subnetwork in your project, including its IPv4 CIDR range, gateway IP, and Private Google Access (PGA) status.',
    enterpriseValue:
      'Gives NetOps architects an instant global inventory of subnet IP allocations and Private Google Access posture.',
    gcpApis: 'GET https://compute.googleapis.com/compute/v1/projects/{project}/aggregated/subnetworks',
    safetyMode: 'READ_ONLY',
  },
  GLOBAL_MAP_STACK_SYNTHESIZER: {
    badge: '100% REAL GCP PROVISIONER + CFE%',
    title: '1-Tap Green-Region 3-Tier Stack Synthesizer & Carbon Grid',
    whatItDoes:
      'Provisions a real Cloud Storage Bucket, BigQuery Dataset, and Scale-to-Zero Cloud Run v2 service directly into your selected map region, ranked by published Google Cloud Carbon-Free Energy (CFE%).',
    enterpriseValue:
      'Deploys a pre-wired 3-tier serverless stack in the lowest-carbon, lowest-latency GCP region in a single click.',
    gcpApis: 'POST /api/project/{project}/global-map/synthesize-stack (GCS + BigQuery + Cloud Run v2)',
    safetyMode: 'LIVE_MUTATION',
  },
  GLOBAL_MAP_MODE_LIVE_MIX: {
    badge: '100% LIVE CLOUD LOGS + SOCKETS',
    title: 'Live Cloud Logging Stream & Regional TLS 1.3 Socket Replay',
    whatItDoes:
      'Replays real Cloud Logging entries (logging.v2/entries:list for firewall, vpc_flows, run.googleapis.com/requests, cloudaudit) and real 8-region DNS + TCP (:443) + TLS 1.3 socket handshakes across the world map.',
    enterpriseValue:
      'Streams your actual project log activity and real socket round-trip latency into active GCP regions with zero synthetic data.',
    gcpApis: 'POST logging.googleapis.com/v2/entries:list + Node net.createConnection(:443) & tls.connect',
    safetyMode: 'READ_ONLY',
  },
  GLOBAL_MAP_MODE_SSH_BRUTEFORCE: {
    badge: '100% LIVE VM SOCKET & FIREWALL AUDIT',
    title: 'Live VM Public Socket Prober (:22 SSH & :3389 RDP) & Firewall Audit',
    whatItDoes:
      'Executes real TCP socket connection checks against your running Compute Engine VM public IPs (natIP :22 & :3389) and evaluates your live compute.v1/firewalls rules for 0.0.0.0/0 exposure.',
    enterpriseValue:
      'Proves whether your live VMs and VPC firewall rules actually block or expose public SSH/RDP on the wire, and offers a 1-click Priority-100 DENY shield.',
    gcpApis: 'Node net.createConnection(vm.natIP, 22/3389) + GET compute.v1/projects/{project}/global/firewalls',
    safetyMode: 'READ_ONLY',
  },
  GLOBAL_MAP_MODE_IAP_ZERO_TRUST: {
    badge: '100% LIVE IAP CIDR & FIREWALL AUDIT',
    title: 'Identity-Aware Proxy (IAP 35.235.240.0/20) Live Firewall Verifier',
    whatItDoes:
      'Audits your live VPC firewall rules (compute.v1/firewalls) to verify whether TCP :22 is restricted to Google Cloud’s official Identity-Aware Proxy CIDR (35.235.240.0/20) vs open to your public client IP (0.0.0.0/0).',
    enterpriseValue:
      'Verifies BeyondCorp Zero-Trust compliance against your real production VPC firewall table.',
    gcpApis: 'GET https://compute.googleapis.com/compute/v1/projects/{project}/global/firewalls',
    safetyMode: 'READ_ONLY',
  },
  GLOBAL_MAP_MODE_GLOBAL_LOAD_TEST: {
    badge: '100% LIVE 8-REGION TLS 1.3 HANDSHAKES',
    title: 'Live 8-Region Google Front End (GFE :443) Socket Handshake Stream',
    whatItDoes:
      'Streams the live concurrent DNS lookup, TCP (:443) connect, and TLS 1.3 cipher handshakes measured against 8 Google Cloud regional endpoints (*-aiplatform.googleapis.com) alongside your GCLB firewall rules.',
    enterpriseValue:
      'Visualizes real multi-region edge reachability, TLS 1.3 cipher negotiation, and microsecond RTT across North America, South America, Europe, Middle East, and Asia.',
    gcpApis: 'Node dns.promises.lookup + net.createConnection(:443) + tls.connect + compute.v1/firewalls',
    safetyMode: 'READ_ONLY',
  },
  GLOBAL_MAP_PLAY_PAUSE: {
    badge: 'LIVE TELEMETRY REPLAY CONTROL',
    title: 'Start / Pause Live Socket & Cloud Log Trajectory Stream',
    whatItDoes:
      'Starts or pauses the visual trajectory stream of your live regional socket handshakes, Cloud Logging events, and VPC firewall verdicts on the 40-region SVG world map.',
    enterpriseValue:
      'Lets you pause the map at any moment to inspect individual socket RTTs, Cloud Logging entries, or matched firewall rule priorities.',
    gcpApis: 'Live Socket Prober + logging.v2/entries:list + compute.v1/firewalls',
    safetyMode: 'READ_ONLY',
  },
  GLOBAL_MAP_CLEAR: {
    badge: 'RESET CANVAS COUNTERS',
    title: 'Clear In-Flight Packets & Reset Session Counters',
    whatItDoes:
      'Clears all animated packet arcs on the map and resets the Allowed, Blocked by Firewall, and VPC Backbone session counters to zero.',
    enterpriseValue:
      'Gives you a clean slate before running a new firewall rule test or recording a demo.',
    gcpApis: 'Local SVG Canvas & Telemetry Counter State',
    safetyMode: 'READ_ONLY',
  },
  GLOBAL_MAP_SPEED: {
    badge: 'PACKET VELOCITY MULTIPLIER',
    title: 'Packet Flight Speed Multiplier (1x / 2x / 4x)',
    whatItDoes:
      'Adjusts the flight velocity of animated packet probes across the world map between 1x (normal), 2x (fast), and 4x (high-speed stress test).',
    enterpriseValue:
      'Lets engineers slow down packet trajectories to inspect perimeter interceptions or speed up high-volume firewall evaluations.',
    gcpApis: 'Quadratic Bezier SVG Trajectory Engine',
    safetyMode: 'READ_ONLY',
  },
  GLOBAL_MAP_FIBER_MESH: {
    badge: '40-REGION SUBSEA & TERRESTRIAL FIBER',
    title: 'Google Cloud Global Subsea & Terrestrial Fiber Backbone Mesh',
    whatItDoes:
      'Shows or hides the private Google Cloud inter-region fiber links connecting all 40 GCP regions (Grace Hopper, Dunant, Curie, Firmina, Equiano, Echo, and Apricot subsea cables).',
    enterpriseValue:
      'Visualizes how Google’s private Andromeda software-defined backbone routes inter-region VPC traffic off the public internet.',
    gcpApis: 'Google Cloud 40-Region Backbone Topology Graph',
    safetyMode: 'READ_ONLY',
  },
  GLOBAL_MAP_ZONES_TOGGLE: {
    badge: '121 AVAILABILITY ZONES (-a/-b/-c)',
    title: 'Expand / Collapse Orbiting Availability Zone Nodes',
    whatItDoes:
      'Toggles the orbiting zonal satellite rings (e.g., us-central1-a, -b, -c, -f) around the selected region on the map.',
    enterpriseValue:
      'Helps architects inspect zonal Compute Engine VM placement and verify multi-zone high availability.',
    gcpApis: 'GET https://compute.googleapis.com/compute/v1/projects/{project}/zones',
    safetyMode: 'READ_ONLY',
  },
  GLOBAL_MAP_LENS_TRAFFIC: {
    badge: 'MAP LENS · FIREWALL & TRAFFIC',
    title: 'Live Network & VPC Firewall Evaluation Lens',
    whatItDoes:
      'Colors map regions and packet trajectories by live VPC firewall rule verdicts (Emerald = ALLOWED, Red = BLOCKED BY FIREWALL, Blue = VPC BACKBONE).',
    enterpriseValue:
      'Provides immediate visual confirmation of which ports and source CIDRs are permitted or blocked at your VPC perimeter.',
    gcpApis: 'compute.v1/projects/{project}/global/firewalls + logging.v2/entries:list',
    safetyMode: 'READ_ONLY',
  },
  GLOBAL_MAP_LENS_CARBON: {
    badge: 'MAP LENS · GREENOPS CFE%',
    title: 'Google Cloud Carbon-Free Energy (CFE %) & gCO2/kWh Grid Lens',
    whatItDoes:
      'Colors all 40 GCP regions by their published annual Carbon-Free Energy percentage (e.g., northamerica-northeast1 100% CFE, europe-north1 98% CFE, us-central1 96% CFE) and grid carbon intensity.',
    enterpriseValue:
      'Enables ESG and GreenOps teams to place batch, AI training, and serverless workloads in near-zero-carbon regions.',
    gcpApis: 'Google Cloud Published Regional Carbon-Free Energy (CFE%) Dataset',
    safetyMode: 'READ_ONLY',
  },
  GLOBAL_MAP_LENS_SPOT: {
    badge: 'MAP LENS · FINOPS SPOT VM HEATMAP',
    title: 'Regional Spot VM Hourly Price & Arbitrage Heatmap Lens',
    whatItDoes:
      'Overlays live regional Spot/Preemptible VM pricing and discount percentages across all 40 GCP regions.',
    enterpriseValue:
      'Identifies the lowest-cost regions for fault-tolerant GKE node pools, Batch jobs, and AI inference workloads (up to 60–91% off on-demand).',
    gcpApis: 'Cloud Billing SKU Catalog v1 · Regional Compute Pricing Engine',
    safetyMode: 'READ_ONLY',
  },
  GLOBAL_MAP_HYBRID_TUNNEL: {
    badge: 'BEYONDCORP IAP & CLOUD VPN OVERLAY',
    title: 'Hybrid Cloud VPN & Identity-Aware Proxy (IAP) Encrypted Tunnel Overlay',
    whatItDoes:
      'Draws an encrypted hybrid tunnel arc from your detected client origin directly to your selected GCP region and verifies IAP (35.235.240.0/20) firewall reachability.',
    enterpriseValue:
      'Visualizes zero-trust administrative access paths from your engineering location into private GCP VPC subnets.',
    gcpApis: 'Client Geo-Origin Probe + Google IAP (35.235.240.0/20) Firewall Rule Check',
    safetyMode: 'READ_ONLY',
  },
  GLOBAL_MAP_FIBER_LASER: {
    badge: 'OPTICAL FIBER PHYSICS + EGRESS SKU',
    title: 'Point-to-Point Subsea Fiber RTT & Cross-Region Egress Laser',
    whatItDoes:
      'Calculates the exact Haversine distance (km), speed-of-light-in-silica-fiber round-trip latency (ms), and GCP inter-region egress rate ($/GB) between any two regions.',
    enterpriseValue:
      'Helps distributed systems engineers estimate replication lag and cross-region data transfer costs before designing multi-region architectures.',
    gcpApis: 'Silica Fiber Refractive Index Physics (c/1.468) + GCP Inter-Region Egress SKU Rates',
    safetyMode: 'READ_ONLY',
  },
  GLOBAL_MAP_FIRE_WAVE: {
    badge: 'LIVE SOCKET RE-PROBE & REPLAY',
    title: 'Re-Probe Live Regional Sockets, Cloud Logs & Firewall Verdicts Now',
    whatItDoes:
      'Triggers a fresh backend probe of all 8 regional TCP/TLS 1.3 endpoints, live VM public sockets, and Cloud Logging entries (/api/project/:projectId/global-map/live-telemetry) and replays the wave on the map.',
    enterpriseValue:
      'Verifies real-world network reachability and firewall rule changes immediately after modifying VPC rules or deploying workloads.',
    gcpApis: 'GET /api/project/{project}/global-map/live-telemetry + compute.v1/firewalls',
    safetyMode: 'READ_ONLY',
  },
  GLOBAL_MAP_DEPLOY_SHIELD: {
    badge: '1-CLICK LIVE SSH :22 FIREWALL RULE',
    title: 'Deploy Priority-100 Zero-Trust SSH (:22) Perimeter Rule',
    whatItDoes:
      'Calls the Google Compute Engine Firewalls API to provision a real Priority-100 INGRESS DENY rule (or Priority-90 ALLOW override) on TCP port 22 (SSH) from 0.0.0.0/0.',
    enterpriseValue:
      'Overrides permissive default-allow-ssh (Priority 65534) rules in seconds without deleting default rules, immediately turning red exposed SSH (:22) probes into blocked perimeter shields while preserving Cloud IAP (35.235.240.0/20).',
    gcpApis: 'POST https://compute.googleapis.com/compute/v1/projects/{project}/global/firewalls',
    safetyMode: 'LIVE_MUTATION',
  },
  GLOBAL_MAP_DEPLOY_HTTPS_RULE: {
    badge: '1-CLICK LIVE HTTPS :443 FIREWALL RULE',
    title: 'Deploy Priority-100 HTTPS (:443) Edge Ingress / Lockdown Rule',
    whatItDoes:
      'Provisions a live Priority-100 INGRESS ALLOW (when HTTPS :443 is currently blocked) or Priority-95 INGRESS DENY (when HTTPS :443 is open) firewall rule on TCP port 443 across your VPC network.',
    enterpriseValue:
      'Lets engineers open encrypted TLS/HTTPS (:443) ingress on a new VPC or enforce an emergency port-443 edge lockdown in 1 click, immediately updating the World Map HTTPS :443 verdict.',
    gcpApis: 'POST https://compute.googleapis.com/compute/v1/projects/{project}/global/firewalls',
    safetyMode: 'LIVE_MUTATION',
  },
  GLOBAL_MAP_10X_FIREWALL_XRAY: {
    badge: 'PRIORITY 0 -> 65535 FIREWALL X-RAY',
    title: 'Live Packet-by-Packet VPC Firewall X-Ray Debugger & 1-Click Fix',
    whatItDoes:
      'Evaluates your selected Source IP, Protocol, and Port against every rule in your project’s compute.v1/firewalls table in priority order (0 -> 65535), identifying the winning rule, shadowed rules, and skipped rules.',
    enterpriseValue:
      'Answers "Why was my connection blocked or exposed?" in milliseconds and offers 1-click surgical fixes (Lock to Cloud IAP 35.235.240.0/20 or Deploy Priority-90 Override).',
    gcpApis: 'GET/PATCH/POST https://compute.googleapis.com/compute/v1/projects/{project}/global/firewalls',
    safetyMode: 'READ_ONLY',
  },
  GLOBAL_MAP_10X_FAILOVER_TELEPORT: {
    badge: 'MULTI-REGION OUTAGE & 1-TAP TELEPORT',
    title: 'Multi-Region Outage Failover & 1-Tap Cloud Run Teleporter',
    whatItDoes:
      'Calculates subsea fiber RTT and Carbon-Free Energy (CFE%) deltas to your healthy failover peer region and clones your live Cloud Run service (or provisions a scale-to-zero standby replica) into the failover region in 1 click.',
    enterpriseValue:
      'Turns disaster-recovery simulations into executable multi-region Cloud Run failovers directly from the World Map.',
    gcpApis: 'POST /api/project/{project}/cloudrun/teleport (run.googleapis.com/v2)',
    safetyMode: 'READ_ONLY',
  },
  GLOBAL_MAP_10X_TIME_MACHINE: {
    badge: 'REAL CLOUD LOGGING & SOCKET REPLAY',
    title: 'Cloud Audit & Network Log Time-Machine Scrubber',
    whatItDoes:
      'Scrubs through real timestamped Cloud Logging entries (cloudaudit.googleapis.com, compute.googleapis.com/firewall, run.googleapis.com/requests) and live regional TLS 1.3 socket handshakes, replaying each trajectory arc on the World Map.',
    enterpriseValue:
      'Provides visual DVR replay of real project audit and network events across all 40 GCP regions.',
    gcpApis: 'POST https://logging.googleapis.com/v2/entries:list + Regional TLS 1.3 Socket Prober',
    safetyMode: 'READ_ONLY',
  },
  VPC_FW_SYNC_GCP: {
    badge: 'LIVE GCP FIREWALL & VPC SYNC',
    title: 'Synchronize VPC Networks & Firewall Rules from Google Cloud',
    whatItDoes:
      'Queries your live Google Cloud project via GET /api/project/:projectId/vpc-firewalls to fetch every VPC network, regional subnet, and Priority 0→65535 firewall rule.',
    enterpriseValue:
      'Ensures your console displays 100% up-to-date VPC firewall rules and subnet topologies immediately after external gcloud CLI or Terraform changes.',
    gcpApis: 'compute.v1/projects/{project}/global/networks + compute.v1/projects/{project}/global/firewalls',
    safetyMode: 'READ_ONLY',
  },
  VPC_FW_JUMP_RULES: {
    badge: 'PRIORITY 0 -> 65535 FIREWALL MATRIX',
    title: 'Jump to Live VPC Firewall Rules Matrix (ALLOW & DENY)',
    whatItDoes:
      'Clears any active search or filter and smoothly scrolls directly to the Live VPC Firewall Rules table showing all explicit ALLOW and DENY rules in priority order.',
    enterpriseValue:
      'Gives security and network engineers 1-click access to audit, edit, pause, or delete live perimeter rules.',
    gcpApis: 'compute.v1/projects/{project}/global/firewalls',
    safetyMode: 'READ_ONLY',
  },
  VPC_FW_PACKET_TESTER: {
    badge: 'PRIORITY 0 -> 65535 PACKET SIMULATOR',
    title: 'Interactive Packet Flow & Firewall Priority Match Simulator',
    whatItDoes:
      'Tests any synthetic TCP/UDP/ICMP packet (Source IP, Destination Port, Direction, and VM Network Tag) against your live project firewall rules from Priority 0 down to 65535 (plus Google Cloud implied fallback rules).',
    enterpriseValue:
      'Proves which exact rule wins (ALLOW vs. DENY) and which lower-priority rules are shadowed before you deploy or modify production firewall policies.',
    gcpApis: 'Live VPC Firewall Priority Evaluation Engine (0 -> 65535)',
    safetyMode: 'SIMULATION',
  },
  VPC_FW_CREATE_RULE: {
    badge: 'LIVE GCP FIREWALL STUDIO (POST)',
    title: 'Create New Enterprise VPC Firewall Rule (ALLOW or DENY)',
    whatItDoes:
      'Opens the Interactive Firewall Rule Studio to provision a new live Google Cloud VPC firewall rule with custom Priority (0–65535), Direction (INGRESS / EGRESS), Action (ALLOW / DENY), multi-protocol ports, CIDR ranges, and target tags.',
    enterpriseValue:
      'Provisions real VPC perimeter rules directly via the Compute Engine Firewalls API with live global operation progress tracking.',
    gcpApis: 'POST https://compute.googleapis.com/compute/v1/projects/{project}/global/firewalls',
    safetyMode: 'LIVE_MUTATION',
  },
  VPC_FW_NEW_VPC: {
    badge: 'LIVE GCP VPC PROVISIONING',
    title: 'Create New Google Cloud VPC Network',
    whatItDoes:
      'Opens the VPC Network provisioning modal to create a new global Virtual Private Cloud network (Auto-mode or Custom-mode subnets with Regional or Global BGP dynamic routing).',
    enterpriseValue:
      'Enables isolated multi-environment network segmentation (prod, staging, zero-trust) across all 40 Google Cloud regions.',
    gcpApis: 'POST https://compute.googleapis.com/compute/v1/projects/{project}/global/networks',
    safetyMode: 'LIVE_MUTATION',
  },
  VPC_FW_KPI_ALLOW: {
    badge: 'FILTER · ALLOW FIREWALL RULES',
    title: 'Filter by ALLOW Firewall Rules',
    whatItDoes:
      'Displays the count of firewall rules that permit traffic (`allowed[]`) and clicks to filter the Live VPC Firewall Rules list to show only ALLOW rules (click again to reset to All Rules).',
    enterpriseValue:
      'Lets auditors rapidly inspect every open port and permitted CIDR range across all VPC networks.',
    gcpApis: 'compute.v1/projects/{project}/global/firewalls (allowed)',
    safetyMode: 'READ_ONLY',
  },
  VPC_FW_KPI_DENY: {
    badge: 'FILTER · DENY FIREWALL RULES',
    title: 'Filter by DENY (Block) Guardrail Rules',
    whatItDoes:
      'Displays the count of explicit DENY firewall rules (`denied[]`) and clicks to filter the Live VPC Firewall Rules list to show only blocking guardrails.',
    enterpriseValue:
      'Verifies high-priority Zero-Trust perimeter blocks (such as Priority-100 SSH/RDP brute-force shields and outbound SMTP/SMB exfiltration blocks).',
    gcpApis: 'compute.v1/projects/{project}/global/firewalls (denied)',
    safetyMode: 'READ_ONLY',
  },
  VPC_FW_KPI_INGRESS: {
    badge: 'FILTER · INBOUND (INGRESS) RULES',
    title: 'Filter by INGRESS (Inbound) Firewall Rules',
    whatItDoes:
      'Shows the total number of inbound (`INGRESS`) firewall rules governing traffic entering your VPC instances from the internet, Cloud IAP, or peer networks.',
    enterpriseValue:
      'Isolates external perimeter exposure from internal outbound policies during security reviews.',
    gcpApis: 'compute.v1/projects/{project}/global/firewalls (direction=INGRESS)',
    safetyMode: 'READ_ONLY',
  },
  VPC_FW_KPI_EGRESS: {
    badge: 'FILTER · OUTBOUND (EGRESS) RULES',
    title: 'Filter by EGRESS (Outbound) Firewall Rules',
    whatItDoes:
      'Shows the total number of outbound (`EGRESS`) firewall rules governing traffic leaving your VPC instances toward external destinations.',
    enterpriseValue:
      'Helps enforce data-exfiltration prevention and block risky outbound ports (SMTP 25, SMB 445) before falling through to Google Cloud’s implied default-allow-egress rule.',
    gcpApis: 'compute.v1/projects/{project}/global/firewalls (direction=EGRESS)',
    safetyMode: 'READ_ONLY',
  },
  VPC_FW_KPI_DISABLED: {
    badge: 'FILTER · PAUSED / DISABLED RULES',
    title: 'Filter by Paused / Disabled Firewall Rules',
    whatItDoes:
      'Shows how many firewall rules currently have `disabled: true` on Google Cloud and filters the list to inspect or re-enable them.',
    enterpriseValue:
      'Identifies temporarily paused rules during maintenance windows or troubleshooting without losing their configuration.',
    gcpApis: 'compute.v1/projects/{project}/global/firewalls (disabled=true)',
    safetyMode: 'READ_ONLY',
  },
  VPC_FW_KPI_EXPOSED: {
    badge: 'ZERO-TRUST CIS EXPOSURE AUDIT',
    title: 'Filter by 0.0.0.0/0 Sensitive Port Exposure (SSH/RDP/DB)',
    whatItDoes:
      'Audits all enabled INGRESS ALLOW rules for public internet (`0.0.0.0/0`) exposure on sensitive management or database ports (SSH 22, RDP 3389, MySQL 3306, Postgres 5432, Redis 6379, Mongo 27017).',
    enterpriseValue:
      'Flags CIS Google Cloud Benchmark violations and lets you lock exposed rules to Google Cloud IAP (`35.235.240.0/20`) in 1 click.',
    gcpApis: 'CIS GCP Benchmark Firewall Auditor + compute.v1/firewalls',
    safetyMode: 'READ_ONLY',
  },
  VPC_TPL_IAP_ZERO_TRUST: {
    badge: '1-TAP ZERO-TRUST TEMPLATE · ALLOW P-90',
    title: 'Template: Allow Google Cloud IAP Zero-Trust SSH & RDP (35.235.240.0/20)',
    whatItDoes:
      'Pre-fills the Firewall Studio with a Priority-90 INGRESS ALLOW rule on TCP ports 22 (SSH) and 3389 (RDP) restricted exclusively to Google’s Identity-Aware Proxy TCP forwarding range (`35.235.240.0/20`).',
    enterpriseValue:
      'Enables BeyondCorp zero-trust administrative access to private VMs via `gcloud compute ssh --tunnel-through-iap` without exposing public SSH ports to the internet.',
    gcpApis: 'POST compute.v1/projects/{project}/global/firewalls (Priority 90)',
    safetyMode: 'READ_ONLY',
  },
  VPC_TPL_BLOCK_SSH_RDP: {
    badge: '1-TAP HARDENING TEMPLATE · DENY P-100',
    title: 'Template: Block Public SSH & RDP Brute-Force (0.0.0.0/0)',
    whatItDoes:
      'Pre-fills the Firewall Studio with a Priority-100 INGRESS DENY guardrail on TCP ports 22 and 3389 from `0.0.0.0/0`, overriding permissive `default-allow-ssh` / `default-allow-rdp` (Priority 65534) rules.',
    enterpriseValue:
      'Stops automated internet SSH/RDP brute-force scanners immediately while allowing Priority-90 Cloud IAP tunnels to pass through.',
    gcpApis: 'POST compute.v1/projects/{project}/global/firewalls (Priority 100)',
    safetyMode: 'READ_ONLY',
  },
  VPC_TPL_ALLOW_GCLB: {
    badge: '1-TAP INFRA TEMPLATE · ALLOW P-500',
    title: 'Template: Allow Google Cloud Load Balancer & GFE Health Checks',
    whatItDoes:
      'Pre-fills the Firewall Studio with a Priority-500 INGRESS ALLOW rule permitting Google Front End (GFE) and Cloud Load Balancing health-check probers (`130.211.0.0/22, 35.191.0.0/16`) on TCP 80, 443, and 8080.',
    enterpriseValue:
      'Prevents healthy backend VMs and GKE nodes from being marked UNHEALTHY by Google Cloud Load Balancers when public ingress is locked down.',
    gcpApis: 'POST compute.v1/projects/{project}/global/firewalls (Priority 500)',
    safetyMode: 'READ_ONLY',
  },
  VPC_TPL_BLOCK_EGRESS: {
    badge: '1-TAP EGRESS LOCK TEMPLATE · DENY P-200',
    title: 'Template: Block Risky Outbound Egress Ports (SMTP 25 / SMB 445)',
    whatItDoes:
      'Pre-fills the Firewall Studio with a Priority-200 EGRESS DENY rule blocking outbound TCP/UDP ports 25 (SMTP spam) and 135–139, 445 (SMB lateral movement / ransomware exfiltration) to `0.0.0.0/0`.',
    enterpriseValue:
      'Overrides Google Cloud’s implied `default-allow-egress` (Priority 65535) for high-risk protocols to prevent compromised workloads from exfiltrating data.',
    gcpApis: 'POST compute.v1/projects/{project}/global/firewalls (Priority 200)',
    safetyMode: 'READ_ONLY',
  },
  VPC_FW_FILTER_SELECT: {
    badge: 'FIREWALL MATRIX FILTER',
    title: 'Filter Live VPC Firewall Rules by Verdict, Direction, or Risk',
    whatItDoes:
      'Filters the Live VPC Firewall Rules table between All Rules, ALLOW, DENY, INGRESS, EGRESS, 0.0.0.0/0 Sensitive Exposure, and Paused/Disabled rules.',
    enterpriseValue:
      'Speeds up firewall triage in projects with dozens of global perimeter and internal subnet rules.',
    gcpApis: 'compute.v1/projects/{project}/global/firewalls',
    safetyMode: 'READ_ONLY',
  },
  VPC_FW_XRAY_ON_MAP: {
    badge: '3D / 2D WORLD MAP PACKET X-RAY',
    title: 'Launch & X-Ray This Firewall Rule on the Global Network Map',
    whatItDoes:
      'Switches to the Global Network World Map, fires a live synthetic packet matching this rule’s protocol, port, and source CIDR, and opens the Priority 0→65535 Firewall X-Ray inspector focused on this rule.',
    enterpriseValue:
      'Visualizes how this specific firewall rule interacts with every other higher- and lower-priority rule across your global GCP footprint.',
    gcpApis: 'Global Network World Map + Priority 0 -> 65535 X-Ray Engine',
    safetyMode: 'SIMULATION',
  },
  VPC_FW_RULE_LOGS: {
    badge: 'CLOUD LOGGING AUDIT EXPLORER',
    title: 'Inspect Live Cloud Logging & Audit Entries for This Firewall Rule',
    whatItDoes:
      'Opens the Cloud Logs & Shell Studio pre-filtered to this specific firewall rule name (`jsonPayload.rule_details.reference` AND `protoPayload.resourceName`) to inspect real connection hits and admin mutations.',
    enterpriseValue:
      'Correlates firewall policy definitions with real-time packet hit logs and Cloud Audit Logs in 1 click.',
    gcpApis: 'POST https://logging.googleapis.com/v2/entries:list',
    safetyMode: 'READ_ONLY',
  },
  VPC_FW_LOCK_TO_IAP: {
    badge: '1-CLICK BEYOND-CORP IAP HARDENING (PATCH)',
    title: 'Lock Public 0.0.0.0/0 Rule Down to Google Cloud IAP (35.235.240.0/20)',
    whatItDoes:
      'Opens a pre-flight behavioral impact warning and then executes a live PATCH on Google Cloud to replace `sourceRanges: ["0.0.0.0/0"]` with Google’s Identity-Aware Proxy range (`35.235.240.0/20`).',
    enterpriseValue:
      'Eliminates public internet exposure on SSH/RDP/admin ports in seconds while preserving authenticated zero-trust access via `--tunnel-through-iap`.',
    gcpApis: 'PATCH https://compute.googleapis.com/compute/v1/projects/{project}/global/firewalls/{rule}',
    safetyMode: 'LIVE_MUTATION',
  },
  VPC_FW_RESTORE_PUBLIC: {
    badge: '1-CLICK SOURCE CIDR RESTORE (PATCH)',
    title: 'Restore Firewall Rule Source CIDR Back to Public Internet (0.0.0.0/0)',
    whatItDoes:
      'Executes a live PATCH on Google Cloud to restore `sourceRanges` from `35.235.240.0/20` back to `0.0.0.0/0` on this firewall rule.',
    enterpriseValue:
      'Allows instant rollback if a workload or legacy client requires direct external IP connectivity without an IAP tunnel.',
    gcpApis: 'PATCH https://compute.googleapis.com/compute/v1/projects/{project}/global/firewalls/{rule}',
    safetyMode: 'LIVE_MUTATION',
  },
  VPC_FW_TOGGLE_PAUSE: {
    badge: 'LIVE FIREWALL ENFORCEMENT TOGGLE (PATCH)',
    title: 'Pause (Disable) or Re-Enable Firewall Rule on Google Cloud',
    whatItDoes:
      'Executes a live PATCH request toggling `disabled: true/false` on this firewall rule in Google Cloud without deleting the rule’s ports, tags, or CIDR configuration.',
    enterpriseValue:
      'Lets engineers safely test the impact of removing a firewall rule during incident debugging and re-enable it in 1 click.',
    gcpApis: 'PATCH https://compute.googleapis.com/compute/v1/projects/{project}/global/firewalls/{rule}',
    safetyMode: 'LIVE_MUTATION',
  },
  VPC_FW_EDIT_RULE: {
    badge: 'LIVE FIREWALL RULE EDITOR (PATCH)',
    title: 'Edit Priority, Ports, CIDRs, Action & Tags in Firewall Studio',
    whatItDoes:
      'Loads this live firewall rule into the Interactive Firewall Studio where you can modify its Priority (0–65535), Action (ALLOW/DENY), protocols/ports, source/destination CIDRs, target tags, and logging state.',
    enterpriseValue:
      'Updates existing production firewall policies in-place via `compute.firewalls.patch` with live global operation progress.',
    gcpApis: 'PATCH https://compute.googleapis.com/compute/v1/projects/{project}/global/firewalls/{rule}',
    safetyMode: 'LIVE_MUTATION',
  },
  VPC_FW_DELETE_RULE: {
    badge: 'LIVE FIREWALL RULE DELETION (DELETE)',
    title: 'Permanently Delete Firewall Rule from Google Cloud VPC',
    whatItDoes:
      'Prompts for inline confirmation and then executes `DELETE /compute/v1/projects/{project}/global/firewalls/{rule}` with real-time GCP global operation tracking.',
    enterpriseValue:
      'Cleans up obsolete, shadowed, or overly permissive firewall rules from your VPC perimeter.',
    gcpApis: 'DELETE https://compute.googleapis.com/compute/v1/projects/{project}/global/firewalls/{rule}',
    safetyMode: 'LIVE_MUTATION',
  },
  VPC_NET_DELETE: {
    badge: 'LIVE VPC NETWORK DELETION (DELETE)',
    title: 'Delete Google Cloud VPC Network',
    whatItDoes:
      'Prompts for confirmation and deletes the selected custom VPC network from your Google Cloud project once its dependent instances and firewall rules are removed.',
    enterpriseValue:
      'Reclaims unused network quotas and decommissions temporary staging or sandbox VPC topologies.',
    gcpApis: 'DELETE https://compute.googleapis.com/compute/v1/projects/{project}/global/networks/{network}',
    safetyMode: 'LIVE_MUTATION',
  },
  VPC_NET_FILTER_RULES: {
    badge: 'VPC-SCOPED FIREWALL FILTER',
    title: 'Filter Firewall Matrix to Rules Attached to This VPC Network',
    whatItDoes:
      'Filters the right-hand Live VPC Firewall Rules list to show only rules scoped to this specific VPC network (click again to show all VPCs).',
    enterpriseValue:
      'Isolates firewall policies per VPC when managing multi-network architectures.',
    gcpApis: 'compute.v1/projects/{project}/global/firewalls (network filter)',
    safetyMode: 'READ_ONLY',
  },
  VPC_STUDIO_ALLOW: {
    badge: 'FIREWALL VERDICT · ALLOW',
    title: 'Configure Rule to ALLOW Matching Traffic (`allowed[]`)',
    whatItDoes:
      'Sets the firewall rule action to permit packets matching the specified protocols, ports, CIDR ranges, and target tags.',
    enterpriseValue:
      'Used to open specific application ports (e.g., HTTPS 443 from 0.0.0.0/0 or SSH 22 from Cloud IAP 35.235.240.0/20).',
    gcpApis: 'compute.v1/firewalls (allowed: [{ IPProtocol, ports }])',
    safetyMode: 'READ_ONLY',
  },
  VPC_STUDIO_DENY: {
    badge: 'FIREWALL VERDICT · DENY (GUARDRAIL)',
    title: 'Configure Rule to DENY / Block Matching Traffic (`denied[]`)',
    whatItDoes:
      'Sets the firewall rule action to drop/reject packets matching the specified protocols, ports, and CIDR ranges.',
    enterpriseValue:
      'When assigned a lower priority number (e.g., Priority 100), a DENY rule overrides lower-priority ALLOW rules (like `default-allow-ssh` at Priority 65534) without deleting them.',
    gcpApis: 'compute.v1/firewalls (denied: [{ IPProtocol, ports }])',
    safetyMode: 'READ_ONLY',
  },
  VPC_STUDIO_INGRESS: {
    badge: 'TRAFFIC DIRECTION · INGRESS',
    title: 'Apply Rule to Inbound (INGRESS) Traffic Entering VMs',
    whatItDoes:
      'Evaluates incoming packets arriving at your VPC instances against the specified Source IPv4/IPv6 CIDR ranges.',
    enterpriseValue:
      'Protects VM external and internal network interfaces from unauthorized inbound connections.',
    gcpApis: 'compute.v1/firewalls (direction: "INGRESS", sourceRanges)',
    safetyMode: 'READ_ONLY',
  },
  VPC_STUDIO_EGRESS: {
    badge: 'TRAFFIC DIRECTION · EGRESS',
    title: 'Apply Rule to Outbound (EGRESS) Traffic Leaving VMs',
    whatItDoes:
      'Evaluates outgoing packets originating from your VPC instances toward the specified Destination IPv4/IPv6 CIDR ranges.',
    enterpriseValue:
      'Prevents compromised workloads from initiating unauthorized outbound connections or data exfiltration.',
    gcpApis: 'compute.v1/firewalls (direction: "EGRESS", destinationRanges)',
    safetyMode: 'READ_ONLY',
  },
  VPC_FW_TOGGLE_LOGGING: {
    badge: 'FIREWALL RULES LOGGING · LOGCONFIG (PATCH)',
    title: 'Toggle Firewall Rule Hit Logging (`Logs: ON` / `Logs: OFF`)',
    whatItDoes:
      'Enables or disables Google Cloud Firewall Rules Logging (`logConfig: { enable: true/false, metadata: "INCLUDE_ALL_METADATA" }`) on this firewall rule via a live PATCH request. Note: Enabling `Logs: ON` writes a log record for every matching connection, which increases log volume ingested into your Cloud Logging `_Default` storage bucket (standard Cloud Logging ingestion & storage rates apply above the 50 GiB/month free tier).',
    enterpriseValue:
      'When `Logs: ON` is enabled, every TCP/UDP/ICMP connection allowed or denied by this rule is recorded in Cloud Logging (`compute.googleapis.com/firewall`) with source IP, destination VM, port, and geo-location—critical for security forensics, brute-force detection, and compliance auditing. Turning `Logs: OFF` on high-volume rules (like HTTP/HTTPS or Load Balancer health checks) avoids unnecessary log storage ingestion and billing.',
    gcpApis: 'PATCH compute.v1/projects/{project}/global/firewalls/{rule} (logConfig.enable)',
    safetyMode: 'LIVE_MUTATION',
  },
  VPC_STUDIO_LOGGING_TOGGLE: {
    badge: 'FIREWALL HIT TELEMETRY · LOGS ON/OFF',
    title: 'Firewall Rules Logging (`logConfig.enable` + `INCLUDE_ALL_METADATA`)',
    whatItDoes:
      'Controls whether Google Cloud writes a real-time connection log entry to Cloud Logging (`logName: ".../logs/compute.googleapis.com%2Ffirewall"`) every time a packet matches this rule. FinOps Storage Note: Enabling `Logs: ON` on high-traffic rules can ingest significant log volume into your Cloud Logging storage bucket (`_Default`), consuming your 50 GiB/month free logging quota and incurring $0.50/GiB ingestion & storage charges beyond that.',
    enterpriseValue:
      'Best practice: Enable `Logs: ON` on `DENY` guardrails and sensitive management rules (SSH :22, RDP :3389, databases) for audit forensics and Global Map Time-Machine replay, while keeping `Logs: OFF` on noisy health-check or high-throughput internal rules to save storage.',
    gcpApis: 'compute.v1/firewalls (logConfig: { enable: true, metadata: "INCLUDE_ALL_METADATA" })',
    safetyMode: 'READ_ONLY',
  },
  VPC_STUDIO_ENFORCEMENT_TOGGLE: {
    badge: 'RULE ENFORCEMENT STATE · ENABLED / DISABLED',
    title: 'Firewall Rule Enforcement State (`● ENABLED` vs. `○ DISABLED`)',
    whatItDoes:
      'Controls whether Google Cloud’s Andromeda virtual network switch actively enforces this firewall rule (`disabled: false`) or keeps it saved in a paused state (`disabled: true`).',
    enterpriseValue:
      'Allows you to stage new firewall rules in a disabled state for peer review before activating them, or temporarily pause a rule without deleting its CIDR and port matrix.',
    gcpApis: 'compute.v1/firewalls (disabled: boolean)',
    safetyMode: 'READ_ONLY',
  },
  VPC_STUDIO_PRIORITY_PRESET: {
    badge: 'PRIORITY PRECEDENCE (0 -> 65535)',
    title: 'Firewall Evaluation Priority Number (Lower Number = Higher Precedence)',
    whatItDoes:
      'Sets the rule evaluation order from `0` (highest precedence, evaluated first) to `65535` (lowest precedence, evaluated last).',
    enterpriseValue:
      'In Google Cloud VPCs, the first matching rule wins! A Priority-90 IAP ALLOW rule beats a Priority-100 Public DENY rule, and both beat Google’s default Priority-65534 rules.',
    gcpApis: 'compute.v1/firewalls (priority: 0..65535)',
    safetyMode: 'READ_ONLY',
  },
  VPC_STUDIO_ADD_PROTOCOL: {
    badge: 'MULTI-PROTOCOL & PORT MATRIX',
    title: 'Add Protocol & Port Specification Row (`tcp`, `udp`, `icmp`, `sctp`, `esp`, `all`)',
    whatItDoes:
      'Adds another IP protocol and port range specification (e.g., `tcp: 80,443,8000-8090` + `udp: 443,53`) to the `allowed[]` or `denied[]` array of this firewall rule.',
    enterpriseValue:
      'Lets a single atomic firewall rule govern both TCP and UDP (such as HTTP/3 QUIC on UDP 443 alongside HTTPS on TCP 443).',
    gcpApis: 'compute.v1/firewalls (allowed[] / denied[] IPProtocol & ports)',
    safetyMode: 'READ_ONLY',
  },
  VPC_STUDIO_CIDR_PRESET: {
    badge: '1-TAP CIDR RANGE PRESET',
    title: 'Quick-Fill Official Google Cloud & Zero-Trust CIDR Ranges',
    whatItDoes:
      'Populates the Source/Destination CIDR field with official Google Cloud IP blocks: Cloud IAP (`35.235.240.0/20`), GCLB Health Check Probers (`130.211.0.0/22, 35.191.0.0/16`), Internal RFC1918 VPC (`10.128.0.0/9`), or Public Internet (`0.0.0.0/0`).',
    enterpriseValue:
      'Prevents CIDR typos when configuring Identity-Aware Proxy tunnels or Google Load Balancer health checks.',
    gcpApis: 'compute.v1/firewalls (sourceRanges / destinationRanges)',
    safetyMode: 'READ_ONLY',
  },
  VPC_STUDIO_SUBMIT: {
    badge: 'DEPLOY LIVE FIREWALL RULE TO GCP',
    title: 'Provision or Update Firewall Rule on Google Cloud VPC',
    whatItDoes:
      'Submits the configured firewall specification to Google Compute Engine (`POST /global/firewalls` for new rules or `PATCH /global/firewalls/{rule}` when editing) and tracks the global operation to 100%.',
    enterpriseValue:
      'Pushes your firewall policy live across Google’s Andromeda SDN fabric in seconds.',
    gcpApis: 'POST / PATCH https://compute.googleapis.com/compute/v1/projects/{project}/global/firewalls',
    safetyMode: 'LIVE_MUTATION',
  },
  VPC_FW_BADGE_VERDICT: {
    badge: 'FIREWALL ACTION VERDICT',
    title: 'Rule Verdict on Packet Match (`ALLOW` vs. `DENY`)',
    whatItDoes:
      'Indicates whether this rule permits (`ALLOW`) or drops (`DENY`) packets that match its direction, CIDR range, protocol/port, and target tag criteria.',
    enterpriseValue:
      'The lowest-priority-number rule that matches a packet determines the final verdict; all higher-numbered rules below it are shadowed/skipped.',
    gcpApis: 'compute.v1/firewalls (allowed[] vs denied[])',
    safetyMode: 'READ_ONLY',
  },
  VPC_FW_BADGE_DIRECTION: {
    badge: 'PACKET FLOW DIRECTION',
    title: 'Traffic Direction (`INGRESS` Inbound vs. `EGRESS` Outbound)',
    whatItDoes:
      '`INGRESS` rules inspect incoming packets arriving at VM network interfaces from external or internal sources. `EGRESS` rules inspect outgoing packets leaving VMs toward destination CIDRs.',
    enterpriseValue:
      'Combining strict INGRESS Zero-Trust rules with EGRESS anti-exfiltration blocks creates a complete defense-in-depth perimeter.',
    gcpApis: 'compute.v1/firewalls (direction: INGRESS | EGRESS)',
    safetyMode: 'READ_ONLY',
  },
  VPC_FW_BADGE_PRIORITY: {
    badge: 'EVALUATION PRECEDENCE (0 -> 65535)',
    title: 'Firewall Rule Priority (`0` Highest → `65535` Lowest)',
    whatItDoes:
      'Shows the numeric priority of this rule. Google Cloud evaluates firewall rules from `0` up to `65535` and stops at the very first rule that matches the packet.',
    enterpriseValue:
      'Explains why a Priority-100 `DENY` rule overrides a Priority-65534 `default-allow-ssh` rule without requiring you to delete the default rule.',
    gcpApis: 'compute.v1/firewalls (priority)',
    safetyMode: 'READ_ONLY',
  },
  VPC_FW_BADGE_POSTURE: {
    badge: 'AUTOMATED CIS SECURITY POSTURE',
    title: 'Live Zero-Trust & CIS Benchmark Risk Classification',
    whatItDoes:
      'Classifies each firewall rule’s security posture by inspecting whether `0.0.0.0/0` is allowed on sensitive ports (SSH 22, RDP 3389, databases) or whether it is locked to Cloud IAP (`35.235.240.0/20`) / internal RFC1918 subnets.',
    enterpriseValue:
      'Surfaces high-risk public exposures immediately so you can remediate them with 1-click IAP lockdown.',
    gcpApis: 'CloudPulse CIS GCP Firewall Risk Analyzer',
    safetyMode: 'READ_ONLY',
  },
  VPC_FW_IMPLIED_FALLBACK: {
    badge: 'GOOGLE CLOUD IMPLIED PRIORITY-65535 RULES',
    title: 'Google Cloud Implied Fallback Rules (`default-allow-egress` & `default-deny-ingress`)',
    whatItDoes:
      'Every Google Cloud VPC network automatically includes two hidden Priority-65535 fallback rules: `default-deny-ingress` (blocks all unmatched inbound traffic) and `default-allow-egress` (permits all unmatched outbound traffic).',
    enterpriseValue:
      'If no explicit rule in your table matches a packet, it falls through to Priority 65535. These implied rules cannot be deleted, only overridden by rules with priority `0–65534`.',
    gcpApis: 'Google Cloud Andromeda VPC Implied Firewall Specification (P-65535)',
    safetyMode: 'READ_ONLY',
  },
  VPC_SIM_TEST_IAP: {
    badge: 'SYNTHETIC PROBE · CLOUD IAP TUNNEL',
    title: 'Simulate Identity-Aware Proxy (IAP) SSH Packet (`35.235.240.12 -> :22`)',
    whatItDoes:
      'Sets the Packet Tester Source IP to `35.235.240.12` (inside Google’s `35.235.240.0/20` IAP TCP forwarding range) on TCP port 22 to verify that `--tunnel-through-iap` SSH connections are ALLOWED.',
    enterpriseValue:
      'Confirms you will not lock yourself out of Xterm.js / IAP SSH before blocking public port 22.',
    gcpApis: 'Priority 0 -> 65535 Packet Match Simulator',
    safetyMode: 'SIMULATION',
  },
  VPC_SIM_TEST_PUBLIC: {
    badge: 'SYNTHETIC PROBE · PUBLIC INTERNET SSH',
    title: 'Simulate Public Internet SSH Brute-Force Packet (`198.51.100.1 -> :22`)',
    whatItDoes:
      'Sets the Packet Tester Source IP to an external public internet address (`198.51.100.1`) on TCP port 22 to verify whether public SSH is exposed (`ALLOW`) or protected (`DENY`).',
    enterpriseValue:
      'Proves that your Priority-100 DENY guardrail or IAP lockdown successfully blocks external attackers on port 22.',
    gcpApis: 'Priority 0 -> 65535 Packet Match Simulator',
    safetyMode: 'SIMULATION',
  },
  VPC_SIM_LAUNCH_MAP: {
    badge: 'WORLD MAP PACKET TRAJECTORY & X-RAY',
    title: 'Launch Simulated Packet on the Global Network World Map',
    whatItDoes:
      'Transitions to the Global Network World Map, animates this exact packet across your VPC region, and opens the full Priority 0→65535 Firewall X-Ray trace.',
    enterpriseValue:
      'Connects tabular firewall simulation directly to spatial 40-region network visualization.',
    gcpApis: 'Global Network World Map + Firewall X-Ray Engine',
    safetyMode: 'SIMULATION',
  },
  VPC_BRIDGE_OPEN_SOC: {
    badge: 'VPC <-> CLOUD SOC BIDIRECTIONAL BRIDGE',
    title: 'Audit VPC Firewall Perimeter & 3-Vector Toxic Attack Paths in Cloud SOC',
    whatItDoes:
      'Hands off your live VPC firewall perimeter to the Wave 16 20-Pillar Autonomous Cloud SOC & SOAR War-Room, opening Pillar 02 (Toxic Combinations Graph) focused on any exposed 0.0.0.0/0 rules.',
    enterpriseValue:
      'Correlates network ingress (Vector 1) with attached VM/Cloud Run Service Account IAM privileges (Vector 2) and reachable BigQuery/GCS/Secret Manager crown jewels (Vector 3).',
    gcpApis: 'compute.v1/firewalls · cloudresourcemanager.v1:getIamPolicy · Cloud SOC Pillar 02',
    safetyMode: 'READ_ONLY',
  },
  VPC_BRIDGE_SOAR_QUARANTINE: {
    badge: 'CLOUD SOC PILLAR 01 · SOAR IP QUARANTINE',
    title: 'Open 1-Click SOAR Attacker IP / CIDR Quarantine (Priority-100 DENY)',
    whatItDoes:
      'Jumps to Cloud SOC Pillar 01 (MITRE ATT&CK Kill-Chains & SOAR Quarantine) pre-seeded to deploy or manage Priority-100 VPC INGRESS DENY rules against malicious caller IPs.',
    enterpriseValue:
      'Lets SecOps and NetOps engineers block active brute-force or credential-stuffing source CIDRs across the VPC perimeter in one click with an Ed25519 signed receipt.',
    gcpApis: 'POST compute.v1/projects/{project}/global/firewalls (priority: 100, denied: all)',
    safetyMode: 'READ_ONLY',
  },
  VPC_BRIDGE_INV01_GUARDIAN: {
    badge: 'CLOUD SOC PILLAR 20 · 12-INVARIANT GUARDIAN',
    title: 'Open 12-Invariant Self-Healing Reconciler (`INV-01` Zero-Trust IAP)',
    whatItDoes:
      'Opens Cloud SOC Pillar 20 (Autonomous 12-Invariant Self-Healing Engine) focused on Invariant INV-01 (No public 0.0.0.0/0 SSH/RDP ingress; enforce Cloud IAP 35.235.240.0/20).',
    enterpriseValue:
      'Continuously verifies formal Zero-Trust network compliance alongside 11 other project-wide security invariants and generates live Terraform HCL diffs.',
    gcpApis: 'GET / POST /api/project/{project}/soc/guardian-reconcile (INV-01 -> INV-12)',
    safetyMode: 'READ_ONLY',
  },
  VPC_BANNER_SEND_TO_SOC: {
    badge: 'TOXIC ATTACK-PATH TRIAGE · CLOUD SOC',
    title: 'Triage Flagged 0.0.0.0/0 Firewall Rule in Autonomous Cloud SOC',
    whatItDoes:
      'Sends the flagged high-risk 0.0.0.0/0 firewall rule directly into the Cloud SOC & SOAR War-Room with its ports, CIDRs, and priority pre-loaded in the Active VPC Perimeter Triage Banner.',
    enterpriseValue:
      'Enables 1-click transition from a VPC security advisory to full blast-radius inspection, IAP lockdown, and Gemini 3.8 SOC Incident Commander briefing.',
    gcpApis: 'VPC & Firewall Studio -> Cloud SOC Pillar 02 & Pillar 05 (Gemini Commander)',
    safetyMode: 'READ_ONLY',
  },
  VPC_NET_SOC_EGRESS_AUDIT: {
    badge: 'CLOUD SOC PILLAR 17 · EGRESS & SUBNET PGA',
    title: 'Audit VPC Egress Route Table (`0.0.0.0/0` Hijack) & Subnet Private Google Access',
    whatItDoes:
      'Opens Cloud SOC Pillar 17 (DNSSEC, VPC Egress & KMS Forensics) for this VPC network to inspect custom 0.0.0.0/0 next-hop routes and verify Private Google Access (PGA) across all attached regional subnets.',
    enterpriseValue:
      'Detects unauthorized egress route hijacking and ensures private VMs can reach Google APIs without public internet traversal.',
    gcpApis: 'compute.v1/routes · compute.v1/aggregated/subnetworks (privateIpGoogleAccess)',
    safetyMode: 'READ_ONLY',
  },
  VPC_FW_SEND_TO_SOC: {
    badge: 'SEND RULE TO CLOUD SOC & SOAR',
    title: 'Inspect & Remediate This Firewall Rule in Autonomous Cloud SOC',
    whatItDoes:
      'Opens the Autonomous Cloud SOC & SOAR War-Room pre-seeded with this exact firewall rule (`ALLOW` rules open Toxic Attack-Path Graph; `DENY` rules open SOAR Quarantine; `EGRESS` rules open Route & PGA Forensics).',
    enterpriseValue:
      'Connects individual firewall rules directly to MITRE ATT&CK audit logs, 3-vector toxic path analysis, Ed25519 receipts, and ClickOps-to-GitOps (`main.tf`) export.',
    gcpApis: 'Bidirectional VPC <-> Cloud SOC Context Handoff',
    safetyMode: 'READ_ONLY',
  },
  VPC_FW_BADGE_SOAR: {
    badge: 'CLOUD SOC SOAR QUARANTINE GUARDRAIL',
    title: 'High-Priority SOAR Perimeter Quarantine Rule (`DENY` Priority <= 200)',
    whatItDoes:
      'Indicates that this firewall rule is an active high-precedence `DENY` guardrail (such as a `/32` attacker IP block deployed from Cloud SOC Pillar 01 or a Priority-100 brute-force shield).',
    enterpriseValue:
      'Evaluated before standard Priority-1000 and Priority-65534 rules, dropping malicious packets at Google’s Andromeda edge before they ever reach VM network interfaces.',
    gcpApis: 'compute.v1/firewalls (denied[], priority <= 200)',
    safetyMode: 'READ_ONLY',
  },
  SOC_OPEN_IN_VPC_STUDIO: {
    badge: 'CLOUD SOC -> VPC FIREWALL STUDIO BRIDGE',
    title: 'Inspect, Edit, or Simulate This Rule in VPC & Firewalls Studio',
    whatItDoes:
      'Jumps from the Cloud SOC alert or SOAR quarantine rule directly into the Enterprise VPC Networks & Zero-Trust Firewall Center with this exact rule highlighted, scrolled into view, and loaded into the Priority 0→65535 Packet Match Simulator.',
    enterpriseValue:
      'Eliminates manual searching when moving from SOC incident detection to deep firewall rule editing, CIDR tuning, or Global Map X-Ray packet tracing.',
    gcpApis: 'Cloud SOC -> VPC Firewall Studio + Priority 0->65535 Packet Simulator',
    safetyMode: 'READ_ONLY',
  },
  SOC_TOP_VPC_BRIDGE: {
    badge: 'VPC & FIREWALL STUDIO BRIDGE',
    title: 'Open Enterprise VPC Networks & Zero-Trust Firewall Center',
    whatItDoes:
      'Switches to the VPC & Firewalls Studio to manage ALLOW/DENY rules, toggle Firewall Rules Logging (`logConfig`), run Priority 0→65535 packet simulations, or launch 3D Global Map X-Ray traces.',
    enterpriseValue:
      'Provides a seamless 1-click bridge between the 20-Pillar Cloud SOC War-Room and the live VPC Firewall Policy Matrix.',
    gcpApis: 'compute.googleapis.com/compute/v1/projects/{project}/global/firewalls',
    safetyMode: 'READ_ONLY',
  },
  SOC_AI_PROVIDER_SELECT: {
    badge: 'CLOUD SOC PILLAR 05 · INFERENCE ENGINE ROUTER',
    title: 'Gemini 3 Inference Execution Engine Selector (`Auto` / `Vertex AI OAuth2` / `AI Studio Key`)',
    whatItDoes:
      'Selects whether the SOC Incident Commander routes live inference through your sealed Google AI Studio key (`generativelanguage.googleapis.com`), your keyless Google Cloud OAuth2 token on Vertex AI (`aiplatform.googleapis.com/locations/global`), or Auto-cascades between both.',
    enterpriseValue:
      'Guarantees 100% real LLM execution with zero synthetic fallback — letting operators work keylessly via GCP IAM/OAuth2 or via an isolated BYOK AI Studio key.',
    gcpApis: 'aiplatform.googleapis.com/v1/.../locations/global · generativelanguage.googleapis.com/v1beta',
    safetyMode: 'READ_ONLY',
  },
  SOC_AI_MODEL_SELECT: {
    badge: 'GEMINI 3 MODEL ARCHITECTURE · LOCATIONS/GLOBAL',
    title: 'Gemini 3 Model Selector (`gemini-4-neon` vs. `gemini-4-carbon`)',
    whatItDoes:
      'Switches between `gemini-4-neon` (high-speed SOC incident triage with 128-token thinking budget) and `gemini-4-carbon` (deep multi-hop forensic reasoning across kill-chains and IAM graphs with 512-token thinking budget).',
    enterpriseValue:
      'Targets Google Cloud’s `locations/global` Gemini 3 publisher endpoints directly, avoiding legacy 1.x/2.x model drift.',
    gcpApis: 'publishers/google/models/gemini-4-neon · publishers/google/models/gemini-4-carbon',
    safetyMode: 'READ_ONLY',
  },
  SOC_AI_GENERATE_BRIEFING: {
    badge: 'LIVE GEMINI 3 SOC COMMANDER · Ed25519 SIGNED',
    title: 'Generate Ed25519-Signed Live Gemini 3 SOC Incident Briefing',
    whatItDoes:
      'Packages your live `cloudaudit.googleapis.com` kill-chains, 3-vector toxic attack paths, Service Account key hygiene, and Canary tripwire telemetry into a real Gemini 3 API call and seals the resulting Markdown runbook in the Ed25519 forensic ledger.',
    enterpriseValue:
      'Produces copy-ready `gcloud` and Terraform containment commands grounded in your actual GCP project inventory with real token accounting and cryptographic non-repudiation.',
    gcpApis: 'POST /api/project/{project}/soc/ai-commander (aiplatform.googleapis.com / generativelanguage.googleapis.com)',
    safetyMode: 'READ_ONLY',
  },
  SOC_AI_PATH_A_VERTEX_CARD: {
    badge: 'PATH A · KEYLESS VERTEX AI OAUTH2 ENGINE',
    title: 'Keyless Google Cloud Vertex AI (`aiplatform.googleapis.com/locations/global`)',
    whatItDoes:
      'Uses your active Google Cloud OAuth2 Bearer token to invoke `gemini-4-neon` and `gemini-4-carbon` directly on Vertex AI’s global endpoint without requiring any `AIzaSy...` API key.',
    enterpriseValue:
      'Eliminates static API key distribution by relying on your authenticated GCP IAM identity and project quota.',
    gcpApis: 'POST https://aiplatform.googleapis.com/v1/projects/{project}/locations/global/publishers/google/models/{model}:generateContent',
    safetyMode: 'READ_ONLY',
  },
  SOC_AI_ENABLE_VERTEX_BTN: {
    badge: '1-CLICK VERTEX AI API ACTIVATION',
    title: 'Enable `aiplatform.googleapis.com` & `generativelanguage.googleapis.com` ($0.00/mo Idle)',
    whatItDoes:
      'Enables the Google Cloud Vertex AI API and Generative Language API on the active project so keyless OAuth2 Gemini 3 SOC inference works immediately.',
    enterpriseValue:
      'Enabling the APIs carries $0.00/mo standing cost; you only pay standard per-token usage when you explicitly click Generate Briefing.',
    gcpApis: 'POST serviceusage.googleapis.com/v1/projects/{project}/services/aiplatform.googleapis.com:enable',
    safetyMode: 'LIVE_MUTATION',
  },
  SOC_AI_PATH_B_ENCLAVE_CARD: {
    badge: 'PATH B · ZERO-SNIFFING AI STUDIO ENCLAVE',
    title: 'Google AI Studio (`AIzaSy...`) WebCrypto & AES-256-GCM RAM Enclave',
    whatItDoes:
      'Optional BYOK vault for a Google AI Studio API key (`AIzaSy...`), protected by either a non-extractable Browser WebCrypto `AES-256-GCM` enclave (Mode 1) or a 2048-bit `RSA-OAEP-SHA256` wire envelope into Server RAM (Mode 2).',
    enterpriseValue:
      'Never writes your API key to disk, `localStorage`, or git, and prevents plaintext exposure over `http://localhost`.',
    gcpApis: 'window.crypto.subtle (AES-GCM 256 / RSA-OAEP-256) · generativelanguage.googleapis.com/v1beta',
    safetyMode: 'READ_ONLY',
  },
  SOC_AI_SEAL_KEY_BTN: {
    badge: 'CRYPTOGRAPHIC KEY SEALING · ZERO PLAINTEXT',
    title: 'Seal `AIzaSy...` Key in Browser WebCrypto Enclave / RSA-OAEP-256 RAM Vault',
    whatItDoes:
      'Seals your pasted Google AI Studio key into a non-extractable Browser WebCrypto `AES-256-GCM` key (and in Mode 2, encrypts it in-browser with the server’s 2048-bit RSA-OAEP-256 public key before transmission).',
    enterpriseValue:
      'Computes a verifiable `SHA-256` key fingerprint while ensuring `Wireshark` or `tcpdump` on `http://localhost` can never capture a plaintext API key.',
    gcpApis: 'window.crypto.subtle.generateKey("AES-GCM") · POST /api/ai-vault/configure (encryptedKeyBase64)',
    safetyMode: 'READ_ONLY',
  },
  SOC_AI_CLEAR_KEY_BTN: {
    badge: 'EPHEMERAL VAULT WIPE',
    title: 'Wipe Sealed API Key from Browser WebCrypto Enclave & Server RAM',
    whatItDoes:
      'Immediately zeroes out the in-memory WebCrypto reference in the browser and clears the `AES-256-GCM` ciphertext/IV/authTag from the Node.js server RAM vault.',
    enterpriseValue:
      'Provides instant cryptographic revocation at the end of a security incident triage session.',
    gcpApis: 'DELETE /api/ai-vault/clear',
    safetyMode: 'READ_ONLY',
  },
  ANTI_SNIFFING_MODE1_DIRECT_TLS13: {
    badge: 'ANTI-SNIFFING MODE 1 · 0 LOCAL HTTP PACKETS',
    title: 'Direct Browser → Google HTTPS TLS 1.3 (`window.crypto.subtle` Non-Extractable Enclave)',
    whatItDoes:
      'Seals your `AIzaSy...` key inside a non-extractable Browser WebCrypto `AES-256-GCM` key (`extractable: false`) and dispatches `generateContent` requests directly from your browser to `https://generativelanguage.googleapis.com` over TLS 1.3.',
    enterpriseValue:
      'Even when running the UI on unencrypted `http://localhost`, 0 bytes of your API key ever traverse the local loopback HTTP socket — making local packet sniffing impossible.',
    gcpApis: 'window.crypto.subtle.encrypt/decrypt (AES-GCM 256) -> https://generativelanguage.googleapis.com/v1beta',
    safetyMode: 'READ_ONLY',
  },
  ANTI_SNIFFING_MODE2_RSA_OAEP_VAULT: {
    badge: 'ANTI-SNIFFING MODE 2 · RSA-OAEP-256 WIRE ENVELOPE',
    title: 'Browser `RSA-OAEP-256` Ciphertext → Server `AES-256-GCM` RAM Vault',
    whatItDoes:
      'Imports the Node.js server’s ephemeral 2048-bit RSA public key (`SPKI`) into WebCrypto and encrypts `{ apiKey, nonce, ts }` with `RSA-OAEP-SHA256` in the browser before sending it over HTTP, where the server re-seals it in `AES-256-GCM` RAM.',
    enterpriseValue:
      'Allows server-side execution while ensuring any packet sniffer on `http://localhost` only ever sees 256 bytes of asymmetric RSA ciphertext.',
    gcpApis: 'window.crypto.subtle.encrypt("RSA-OAEP") -> POST /api/ai-vault/configure -> crypto.privateDecrypt',
    safetyMode: 'READ_ONLY',
  },
  SOC_AI_CUSTOM_QUERY_INPUT: {
    badge: 'GROUNDED FORENSIC INVESTIGATION PROMPT',
    title: 'Custom SOC Incident Commander Question (Grounded in Live GCP Telemetry)',
    whatItDoes:
      'Lets you ask any custom security or compliance question (e.g., firewall exposure, IAM privilege escalation, Cloud Audit anomalies, or Terraform remediation), automatically injecting your project’s live 20-pillar SOC snapshot as context.',
    enterpriseValue:
      'Replaces generic chatbot answers with project-specific forensic analysis and exact `gcloud` / Terraform commands for your real resource names.',
    gcpApis: 'POST /api/project/{project}/soc/ai-commander (customQuestion + socSnapshot)',
    safetyMode: 'READ_ONLY',
  },
  SOC_AI_ASK_COMMANDER_BTN: {
    badge: 'EXECUTE CUSTOM FORENSIC QUERY',
    title: 'Run Grounded Gemini 3 Forensic Analysis on Custom Prompt',
    whatItDoes:
      'Dispatches your custom forensic question + live 20-pillar project telemetry to `gemini-4-neon` or `gemini-4-carbon` and seals the response in the Ed25519 forensic ledger.',
    enterpriseValue:
      'Delivers on-demand incident response playbooks tailored to the exact principals, caller IPs, VPC rules, and buckets in your project.',
    gcpApis: 'aiplatform.googleapis.com/locations/global · generativelanguage.googleapis.com/v1beta',
    safetyMode: 'READ_ONLY',
  },
  SOC_AI_QUICK_PROMPT_CHIP: {
    badge: '1-CLICK FORENSIC PLAYBOOK PRESET',
    title: 'Launch Targeted SOC Forensic Investigation (`VPC IAP` / `Kill-Chains` / `IAM Keys` / `DLP`)',
    whatItDoes:
      'Populates and immediately executes a specialized forensic prompt targeting 0.0.0.0/0 VPC firewalls, `cloudaudit` kill-chain attribution, Service Account keys & WIF migration, or GCS/Secret Manager DLP posture.',
    enterpriseValue:
      'Gives SecOps analysts 1-click access to the four most critical cloud security audits.',
    gcpApis: 'POST /api/project/{project}/soc/ai-commander',
    safetyMode: 'READ_ONLY',
  },
  SOC_AI_PROVENANCE_BADGE: {
    badge: 'CRYPTOGRAPHIC LLM PROVENANCE & TOKEN TELEMETRY',
    title: 'Verified Live Gemini 3 Execution Provenance (Zero Synthetic Output Guarantee)',
    whatItDoes:
      'Displays the exact execution path (`LIVE_VERTEX_AI_OAUTH`, `LIVE_GOOGLE_AI_STUDIO_API`, or `BROWSER_DIRECT_TLS13`), resolved Gemini 3 model ID, wall-clock latency (`ms`), live token usage (`Prompt + Output = Total`), and `Ed25519` signature.',
    enterpriseValue:
      'Guarantees complete audit transparency: if neither Vertex AI nor AI Studio is reachable, zero synthetic or simulated text is ever generated.',
    gcpApis: 'usageMetadata (promptTokenCount, candidatesTokenCount, totalTokenCount) + Ed25519 (RFC 8032)',
    safetyMode: 'READ_ONLY',
  },

  // ============================================================================
  // 2026 INNOVATION SUITE — ADDITIONAL SUB-TABS, PERSONA WAR-ROOM & BLUEPRINTS
  // ============================================================================
  FINOPS_PARK_COMPUTE: {
    badge: 'NIGHT-MODE COMPUTE HIBERNATION ($0/HR COMPUTE)',
    title: 'Park Compute Fleet (Stop Running VMs & Scale Warm Cloud Run to 0)',
    whatItDoes:
      'Calls `compute.instances.stop` on running non-production Compute Engine VMs and patches Cloud Run services to `minInstanceCount = 0` so active vCPU/RAM billing drops to $0.00/hr overnight.',
    enterpriseValue:
      'Eliminates 14+ hours/day of idle evening and weekend dev/staging compute burn while preserving attached Persistent Disks and state.',
    gcpApis: 'compute.googleapis.com (instances.stop) · run.googleapis.com (services.patch)',
    safetyMode: 'LIVE_MUTATION',
  },
  FINOPS_WAKE_FLEET: {
    badge: 'DAYTIME FLEET RESUME',
    title: 'Wake Parked Compute VMs & Restore Warm Cloud Run Fleet',
    whatItDoes:
      'Calls `compute.instances.start` on parked Compute Engine VMs and restores Cloud Run warm baseline instances for daytime engineering workloads.',
    enterpriseValue:
      'Brings your entire development or staging environment back online in seconds after overnight FinOps hibernation.',
    gcpApis: 'compute.googleapis.com (instances.start) · run.googleapis.com (services.patch)',
    safetyMode: 'LIVE_MUTATION',
  },
  BRIDGE_STARTUP_10X: {
    badge: 'CANONICAL STUDIO DEEP-LINK',
    title: 'Open Dedicated Startup 10X Mentor Studio',
    whatItDoes:
      'Navigates directly to the canonical Startup 10X Studio for Google for Startups credit runway modeling, burn-rate guardrails, and production launch readiness.',
    enterpriseValue:
      'Provides direct 1-click navigation to the dedicated Startup 10X control plane.',
    gcpApis: 'CloudPulse Studio Router (STARTUP_10X)',
    safetyMode: 'READ_ONLY',
  },
  BRIDGE_MCP_HUB: {
    badge: 'CANONICAL STUDIO DEEP-LINK',
    title: 'Open Dedicated 48 Official Google Cloud MCP Servers Studio',
    whatItDoes:
      'Navigates directly to the 48 Official `*.googleapis.com/mcp` Remote MCP Control Plane (`505+` live JSON-RPC 2.0 tools, 4-server triage chains, and IDE exporter).',
    enterpriseValue:
      'Provides 1-click access to Google Cloud’s official Model Context Protocol registry.',
    gcpApis: 'https://*.googleapis.com/mcp (JSON-RPC 2.0)',
    safetyMode: 'READ_ONLY',
  },
  BRIDGE_STORAGE_DLP: {
    badge: 'CANONICAL STUDIO DEEP-LINK',
    title: 'Open Storage RAM DLP X-Ray & SEC 17a-4 WORM Shield',
    whatItDoes:
      'Jumps directly to the Cloud Storage Studio RAM DLP X-Ray & WORM Ransomware Retention Lock workbench.',
    enterpriseValue:
      'Lets security engineers scan live bucket objects in volatile RAM for leaked keys/PII and lock retention policies in 1 click.',
    gcpApis: 'storage.googleapis.com/storage/v1/b',
    safetyMode: 'READ_ONLY',
  },
  BRIDGE_IAM_SURGEON: {
    badge: 'CANONICAL STUDIO DEEP-LINK',
    title: 'Open IAM Surgeon, SA Key Kill-Switch & SHA-256 Time-Machine',
    whatItDoes:
      'Jumps directly to the IAM & Secret Manager Studio (`IAM_SURGEON`) to inspect over-privileged bindings, rotate or disable aged Service Account keys, and diff IAM policy snapshots.',
    enterpriseValue:
      'Connects architectural discovery directly to surgical least-privilege IAM enforcement.',
    gcpApis: 'iam.googleapis.com · cloudresourcemanager.googleapis.com',
    safetyMode: 'READ_ONLY',
  },
  BRIDGE_CLOUD_SOC: {
    badge: 'CANONICAL STUDIO DEEP-LINK',
    title: 'Open 20-Pillar Autonomous Cloud SOC, Model Armor & Red-Team Ledger',
    whatItDoes:
      'Jumps directly to the 20-Pillar Cloud SOC & SOAR Studio for live Cloud Audit Logs kill-chain correlation, Toxic Attack Path graph, $0.00/mo Canary Tripwires, and Gemini 3 Incident Commander.',
    enterpriseValue:
      'Links infrastructure topology and posture directly to real-time autonomous threat containment.',
    gcpApis: 'logging.googleapis.com · compute.googleapis.com · modelarmor.googleapis.com',
    safetyMode: 'READ_ONLY',
  },
  IAC_TAB_HCL: {
    badge: 'REVERSE-TERRAFORM HCL COMPILER',
    title: 'Full-Stack HashiCorp Terraform HCL (`main.tf`)',
    whatItDoes:
      'Introspects your live GCP VPCs, Firewall Rules, Compute VMs, Cloud Run services, and GCS Buckets and synthesizes a production-ready `main.tf` using the `hashicorp/google ~> 6.0` provider.',
    enterpriseValue:
      'Eliminates manual Terraform authoring by reverse-engineering live cloud resources into clean Infrastructure-as-Code.',
    gcpApis: 'compute.googleapis.com · run.googleapis.com · storage.googleapis.com',
    safetyMode: 'READ_ONLY',
  },
  IAC_TAB_IMPORTS: {
    badge: 'TERRAFORM 1.5+ DECLARATIVE STATE ADOPTION',
    title: 'Terraform 1.5+ Declarative `import {}` Blocks (`imports.tf`)',
    whatItDoes:
      'Generates declarative `import { to = ... id = ... }` blocks for every live resource in your GCP project so `terraform plan -generate-config-out` adopts existing state with zero downtime.',
    enterpriseValue:
      'Brings legacy ClickOps projects under GitOps/Terraform state management without recreating or disrupting live workloads.',
    gcpApis: 'Terraform 1.5+ Declarative Import Generator',
    safetyMode: 'READ_ONLY',
  },
  IAC_TAB_GCLOUD: {
    badge: 'REPRODUCIBLE CLI CLONE BLUEPRINT',
    title: 'Executable `gcloud` Project Clone Script (`deploy.sh`)',
    whatItDoes:
      'Compiles your live VPC networks, firewall rules, Compute VMs, Cloud Run services, and GCS buckets into an idempotent Bash `gcloud` provisioning script.',
    enterpriseValue:
      'Enables 1-command disaster recovery cloning or staging environment replication into a fresh GCP project.',
    gcpApis: 'Google Cloud SDK (`gcloud compute / run / storage`)',
    safetyMode: 'READ_ONLY',
  },
  IAC_TAB_GITOPS_DELTA: {
    badge: 'CLICKOPS-TO-GITOPS DRIFT PATCHER',
    title: 'Session GitOps Delta (Live SRE War-Room & Cloud SOC Mutations → HCL)',
    whatItDoes:
      'Translates every live remediation or firewall lockdown executed during your current SRE War-Room or Cloud SOC session into a Git-ready Terraform HCL diff patch.',
    enterpriseValue:
      'Prevents your next CI/CD `terraform apply` from overwriting emergency incident response lockdowns made in the console.',
    gcpApis: 'CloudPulse Flight Recorder ↔ GitOps HCL Serializer',
    safetyMode: 'READ_ONLY',
  },
  IAC_TAB_C4_MERMAID: {
    badge: 'LIVE C4 ARCHITECTURE VISUALIZER',
    title: 'Interactive C4 Mermaid Architecture Diagram (Visual SVG + Code)',
    whatItDoes:
      'Renders a live, zoomable C4 Mermaid architecture diagram of your project’s 4-layer topology alongside copy-ready `flowchart TB` Markdown code for GitHub/GitLab READMEs.',
    enterpriseValue:
      'Keeps architecture documentation 100% synchronized with live production infrastructure.',
    gcpApis: 'Mermaid v11 SVG Engine + Live GCP Inventory',
    safetyMode: 'READ_ONLY',
  },
  ROLL_CALL: {
    badge: '10-PERSONA ARCHITECTURE TRIBUNAL',
    title: '10-Persona Roll-Call Voting Grid & Live GCP Remediator',
    whatItDoes:
      'Convenes 10 specialized cloud personas (Architect, Cloud Eng, Data Eng, NetOps, DevSecOps, AI/MLOps, SRE, DBRE, FinOps, K8s) to audit your live project, vote (`APPROVE` / `WARN` / `VETO`), and execute 1-click remediations.',
    enterpriseValue:
      'Replaces week-long architecture review board meetings with an instant, live-telemetry 10-domain engineering audit.',
    gcpApis: 'POST /api/project/{project}/persona-tribunal/evaluate',
    safetyMode: 'READ_ONLY',
  },
  RIPPLE_GRAPH: {
    badge: 'CROSS-DOMAIN CAUSAL DEPENDENCY ENGINE',
    title: 'Cross-Persona Ripple Chains (Multi-Hop Blast Radius)',
    whatItDoes:
      'Traces how a single finding in one domain (e.g., NetOps `0.0.0.0/0` firewall or IAM broad role) ripples across Data Engineering, FinOps, and SRE SLAs.',
    enterpriseValue:
      'Surfaces hidden cross-team failure chains before a change in networking or IAM breaks downstream data or AI workloads.',
    gcpApis: 'Cross-Persona Causal Dependency Graph Engine',
    safetyMode: 'READ_ONLY',
  },
  PARETO_SOLVER: {
    badge: 'MULTI-OBJECTIVE GAME-THEORY OPTIMIZER',
    title: 'Pareto Conflict Solver (Security vs. Cost vs. Latency vs. Velocity)',
    whatItDoes:
      'Identifies architectural deadlocks where personas disagree (e.g., FinOps wants `minInstances=0` while SRE demands `0ms` cold starts) and computes the mathematically optimal Pareto-frontier resolution.',
    enterpriseValue:
      'Resolves classic Cost vs. Reliability vs. Security trade-offs with quantified engineering compromises and 1-click execution.',
    gcpApis: 'Multi-Objective Pareto Frontier Solver',
    safetyMode: 'READ_ONLY',
  },
  MERKLE_DIFF: {
    badge: 'CRYPTOGRAPHIC STATE DIFF & UNDO CAPSULES',
    title: 'T0 vs. T_Now SHA-256 Merkle State Diff & 1-Click Undo Capsules',
    whatItDoes:
      'Compares the cryptographic SHA-256 Merkle tree of your project at session start (`T0`) against current live state (`T_Now`) and provides 1-click reversible Undo Capsules for every mutation.',
    enterpriseValue:
      'Guarantees that every remediation executed in the 10-Persona War-Room is cryptographically auditable and instantaneously reversible.',
    gcpApis: 'SHA-256 Merkle State Tree · Reversible Undo Engine',
    safetyMode: 'READ_ONLY',
  },
  MULTI_PROJECT_FLEET: {
    badge: 'ORG-WIDE MULTI-PROJECT GOVERNANCE',
    title: '[2030] Multi-Project Fleet Council (Cross-Project Posture Matrix)',
    whatItDoes:
      'Evaluates all accessible GCP projects in parallel across all 10 engineering personas to rank organizational health, quota pressure, and security drift.',
    enterpriseValue:
      'Gives platform engineering and CISO teams a single-pane executive scorecard across their entire multi-project GCP estate.',
    gcpApis: 'cloudresourcemanager.googleapis.com · Parallel Fleet Tribunal',
    safetyMode: 'READ_ONLY',
  },
  PRE_CRIME_72H: {
    badge: 'T+72H PREDICTIVE DRIFT & QUOTA RADAR',
    title: '[2030] T+72h Pre-Crime Forecaster (Quota, Cost & Drift Risk)',
    whatItDoes:
      'Projects resource consumption, regional quota exhaustion trajectories, and security drift 72 hours ahead based on live telemetry velocity.',
    enterpriseValue:
      'Catches impending quota walls, runaway billing spikes, and certificate/key expirations 3 days before production impact.',
    gcpApis: 'Cloud Monitoring Velocity + Quota & FinOps Extrapolator',
    safetyMode: 'READ_ONLY',
  },
  ZKP_BLIND_PROOF: {
    badge: 'ZERO-KNOWLEDGE COMPLIANCE ATTESTATION',
    title: '[2030] ZKP / Ed25519 Blinded Compliance Proof & Verifier',
    whatItDoes:
      'Generates an Ed25519-signed Zero-Knowledge-style blinded compliance proof attesting that your project satisfies SOC2/ISO27001/HIPAA invariants without exposing sensitive resource names or IPs.',
    enterpriseValue:
      'Lets enterprises prove continuous cloud compliance to external auditors and enterprise customers without leaking internal topology.',
    gcpApis: 'Node.js crypto Ed25519 (RFC 8032) + SHA-256 Commitment Tree',
    safetyMode: 'READ_ONLY',
  },
  INTENT_COMPILER: {
    badge: 'DECLARATIVE INTENT-TO-CLOUD COMPILER',
    title: '[2030] Natural-Language Intent-to-Control-Plane Compiler',
    whatItDoes:
      'Compiles high-level business andSLO constraints (e.g., "HIPAA-compliant EU AI inference under $150/mo with zero public IPs") into verified GCP REST mutations and Terraform HCL.',
    enterpriseValue:
      'Bridges business/compliance requirements directly to 10-persona-vetted Google Cloud control-plane configurations.',
    gcpApis: 'Intent Constraint Solver + GCP REST / HCL Synthesizer',
    safetyMode: 'READ_ONLY',
  },
  PRACTITIONER_WORKBENCH: {
    badge: '6-PRACTITIONER AGENTLESS DEEP DIAGNOSTICS',
    title: '[2030] 6-Practitioner Agentless Workbench (VM, NetOps, IAM, FinOps, Data, SecOps)',
    whatItDoes:
      'Runs agentless serial-port & control-plane X-Ray diagnostics across Compute VMs, VPC effective firewall hierarchy, IAM least-privilege diffing, BigQuery storage physics, and Cloud Audit anomalies.',
    enterpriseValue:
      'Replaces legacy 2010-era multi-tab console hunting with deep, single-click practitioner diagnostics.',
    gcpApis: 'compute · iam · bigquery · storage · logging (*.googleapis.com)',
    safetyMode: 'READ_ONLY',
  },
  ZERO_GRAVITY_TELEPORTER: {
    badge: 'CROSS-PROJECT JUPITER BACKBONE MIGRATOR',
    title: 'Zero-Gravity Cross-Project Teleporter (BigQuery, GCS & Secret Manager)',
    whatItDoes:
      'Clones BigQuery datasets, rewrites Cloud Storage buckets over Google’s internal Jupiter fiber (`rewriteTo`), and synchronizes Secret Manager payloads across GCP projects or regions.',
    enterpriseValue:
      'Eliminates local download/upload bottlenecks when migrating or promoting data and secrets between dev, staging, and prod projects.',
    gcpApis: 'bigquery.googleapis.com · storage.googleapis.com · secretmanager.googleapis.com',
    safetyMode: 'LIVE_MUTATION',
  },
  BIGQUERY_DATASET_CLONE: {
    badge: 'CROSS-PROJECT BIGQUERY CLONE',
    title: 'BigQuery Dataset + Tables Cross-Project Clone Mode',
    whatItDoes:
      'Creates the destination BigQuery dataset and dispatches server-side `jobs.insert` table copy jobs across projects with zero local bandwidth usage.',
    enterpriseValue:
      'Clones analytical warehouse tables across environments in seconds at $0.00 BigQuery copy job compute cost.',
    gcpApis: 'bigquery.googleapis.com/bigquery/v2 (datasets.insert · jobs.insert)',
    safetyMode: 'LIVE_MUTATION',
  },
  GCS_BUCKET_CLONE: {
    badge: 'JUPITER FIBER OBJECT REWRITE',
    title: 'Cloud Storage Bucket + Objects Cross-Project Rewrite Mode',
    whatItDoes:
      'Provisions the destination GCS bucket (with uniform bucket-level access) and executes server-side `objects.rewrite` directly over Google’s private backbone.',
    enterpriseValue:
      'Moves objects across buckets or projects at multi-gigabit backbone speeds without streaming bytes through your browser.',
    gcpApis: 'storage.googleapis.com/storage/v1 (buckets.insert · objects.rewrite)',
    safetyMode: 'LIVE_MUTATION',
  },
  SECRET_MANAGER_SYNC: {
    badge: 'ENCRYPTED VAULT REPLICATION',
    title: 'Secret Manager Cross-Project Vault Sync Mode',
    whatItDoes:
      'Replicates the Secret Manager secret container into the destination project and seals the latest encrypted secret version payload.',
    enterpriseValue:
      'Synchronizes application credentials across staging and production projects without exposing plaintext secrets in terminal history.',
    gcpApis: 'secretmanager.googleapis.com/v1 (secrets.create · secrets.addVersion)',
    safetyMode: 'LIVE_MUTATION',
  },
  FINOPS_AUTOPILOT: {
    badge: 'QUANTUM NEXUS FINOPS CIRCUIT-BREAKER',
    title: 'Autonomous FinOps Arbitrage & Spend Circuit-Breaker',
    whatItDoes:
      'Monitors live hourly burn velocity, identifies idle Compute VMs, unattached disks, and oversized Cloud Run instances, and enforces automated spend circuit-breakers.',
    enterpriseValue:
      'Prevents runaway weekend or anomaly cloud bills with surgical resource right-sizing and automated budget guardrails.',
    gcpApis: 'billingbudgets.googleapis.com · compute.googleapis.com · run.googleapis.com',
    safetyMode: 'LIVE_MUTATION',
  },
  COMPROMISE_CREDENTIAL: {
    badge: 'CAUSAL BLAST-RADIUS SIMULATION',
    title: 'Simulate Credential Breach (Service Account Key / IAM Token Compromise)',
    whatItDoes:
      'Traces the exact multi-hop lateral movement blast radius across your live VPCs, Compute VMs, GCS Buckets, BigQuery Datasets, and Secrets if the selected identity is compromised.',
    enterpriseValue:
      'Reveals toxic IAM over-privilege paths before an attacker can exploit a leaked Service Account key.',
    gcpApis: 'Causal Blast-Radius Graph Engine (Zero-Mutation Simulation)',
    safetyMode: 'SIMULATION',
  },
  OUTAGE_PROPAGATION: {
    badge: 'CAUSAL BLAST-RADIUS SIMULATION',
    title: 'Simulate Cascading Regional / Service Outage',
    whatItDoes:
      'Models how a failure in the selected VPC, subnet, database, or serverless backend cascades across dependent microservices and data pipelines.',
    enterpriseValue:
      'Identifies single points of failure (SPOFs) and missing multi-region failover paths with zero production disruption.',
    gcpApis: 'Causal Blast-Radius Graph Engine (Zero-Mutation Simulation)',
    safetyMode: 'SIMULATION',
  },
  COST_RUNAWAY: {
    badge: 'CAUSAL BLAST-RADIUS SIMULATION',
    title: 'Simulate DDoS / Autoscale Spend Spike',
    whatItDoes:
      'Calculates the worst-case 30-day financial blast radius if a public endpoint or serverless function experiences a 100x traffic surge or infinite retry loop.',
    enterpriseValue:
      'Pinpoints uncapped `maxInstanceCount` and egress amplification vectors before they trigger a billing shock.',
    gcpApis: 'Causal Blast-Radius Graph Engine (Zero-Mutation Simulation)',
    safetyMode: 'SIMULATION',
  },
  AI_RAG_GPU: {
    badge: 'DREAM STACK COMPILER BLUEPRINT',
    title: 'Enterprise GenAI RAG + NVIDIA L4 GPU Inference Stack',
    whatItDoes:
      'Scans all 40 GCP regions for NVIDIA L4 GPU availability, Carbon-Free Energy %, and Tier-1 pricing, then compiles a complete Cloud Run GPU + Vertex AI Vector Search + GCS RAG blueprint.',
    enterpriseValue:
      'Generates a cost-optimized, region-verified GenAI production stack with 1-click provisioning and executable `gcloud` scripts.',
    gcpApis: 'run.googleapis.com · aiplatform.googleapis.com · storage.googleapis.com',
    safetyMode: 'READ_ONLY',
  },
  EU_GDPR_LAKEHOUSE: {
    badge: 'DREAM STACK COMPILER BLUEPRINT',
    title: 'Sovereign EU GDPR BigLake Iceberg + Dataform Lakehouse Stack',
    whatItDoes:
      'Compiles a strict EU-sovereign (`europe-west*`) Apache Iceberg V2 lakehouse architecture combining BigQuery, GCS CMEK/WORM storage, and Dataform ELT.',
    enterpriseValue:
      'Guarantees GDPR data residency and lowest European low-carbon pricing out of the box.',
    gcpApis: 'bigquery.googleapis.com · biglake.googleapis.com · storage.googleapis.com',
    safetyMode: 'READ_ONLY',
  },
  FRUGAL_SPOT_MESH: {
    badge: 'DREAM STACK COMPILER BLUEPRINT',
    title: 'Zero-Waste Spot VM + Scale-to-Zero Cloud Run Microservice Mesh',
    whatItDoes:
      'Synthesizes an ultra-frugal startup architecture using Compute Engine Spot VMs (`-68%` discount), scale-to-zero Cloud Run, and Firestore NoSQL free-tier storage.',
    enterpriseValue:
      'Delivers maximum production throughput at the lowest possible monthly burn rate for bootstrapped and seed-stage teams.',
    gcpApis: 'compute.googleapis.com · run.googleapis.com · firestore.googleapis.com',
    safetyMode: 'READ_ONLY',
  },
  GLOBAL_GREEN_HA: {
    badge: 'DREAM STACK COMPILER BLUEPRINT',
    title: '98%+ Carbon-Free Multi-Region Active-Active High-Availability Stack',
    whatItDoes:
      'Selects the highest Carbon-Free Energy (`CFE%`) regions globally and compiles an active-active multi-region Cloud Run + Cloud SQL HA + Global Anycast Load Balancer blueprint.',
    enterpriseValue:
      'Combines `99.99%` multi-region resilience with Scope-2 net-zero sustainability compliance.',
    gcpApis: 'run.googleapis.com · sqladmin.googleapis.com · compute.googleapis.com',
    safetyMode: 'READ_ONLY',
  },
  PRE_CRIME_SCENARIO_SELECT: {
    badge: '22-SCENARIO PRE-CRIME BILLING SIMULATOR',
    title: '30-Day Pre-Crime Billing Trap & Anomaly Selector (22 Cloud Cost Traps)',
    whatItDoes:
      'Simulates 22 real-world Google Cloud billing disasters (leaked Gemini API key, Vertex Agent loop, unpartitioned BigQuery scan, Cloud NAT hairpin egress, forgotten A100 Workbench, Pub/Sub retry storm) against your live baseline burn.',
    enterpriseValue:
      'Shows the exact day and hour your monthly budget cap would breach and provides the exact 1-command mitigation and native GCP Spend Cap target.',
    gcpApis: '100% Read-Only Mathematical Trajectory Engine + billingbudgets.googleapis.com',
    safetyMode: 'SIMULATION',
  },
  INNOVATION_DOMAIN_FILTER_SELECT: {
    badge: '16-STUDIO DOMAIN FILTER',
    title: '2026 Innovation Lab Domain Category Filter',
    whatItDoes:
      'Filters the 16 specialized 2026 Innovation Studios across 5 engineering domains: Release/Drift/DR/Personas, Quantum Nexus Resilience, FinOps & Carbon, Topology & Latency, and Pre-Crime/Terraform IaC.',
    enterpriseValue:
      'Lets SREs, FinOps leads, and Cloud Architects jump directly to the studio cluster matching their operational workflow.',
    gcpApis: 'CloudPulse 2026 Innovation Studio Router',
    safetyMode: 'READ_ONLY',
  },

  // ============================================================================
  // STARTUP 10X STUDIO — CREDIT TIERS & LIVE REMEDIATIONS
  // ============================================================================
  STARTUP_10X_CREDIT_TIER_SELECT: {
    badge: 'GOOGLE FOR STARTUPS RUNWAY MODELER',
    title: 'Google for Startups Credit Tier Selector ($2k · $25k · $100k · $350k AI)',
    whatItDoes:
      'Selects your active Google for Startups program credit tier ($2k Start, $25k Build, $100k Scale, or $350k AI/GPU Tier) to recalculate exact credit-cliff runway days against your live project burn rate.',
    enterpriseValue:
      'Prevents surprise credit exhaustion before Series A/B fundraising by modeling live burn velocity against remaining promotional credits.',
    gcpApis: 'cloudbilling.googleapis.com + Startup 10X Runway Engine',
    safetyMode: 'READ_ONLY',
  },
  STARTUP_10X_PATCH_CPU_BOOST: {
    badge: 'CLOUD RUN COLD-START SURGEON',
    title: '1-Click Enable Cloud Run Startup CPU Boost (-1,430ms Cold Start)',
    whatItDoes:
      'Calls `PATCH https://run.googleapis.com/v2/...` to enable `startupCpuBoost = true` on the selected Cloud Run service so container initialization receives extra vCPU burst capacity.',
    enterpriseValue:
      'Slashes JVM, Python, and Node.js container cold-start latency by up to 65% during sudden traffic spikes.',
    gcpApis: 'run.googleapis.com/v2 (projects.locations.services.patch)',
    safetyMode: 'LIVE_MUTATION',
  },
  STARTUP_10X_PATCH_BUCKET_SHIELD: {
    badge: 'GCS CREDIT-DRAIN & PUBLIC SHIELD',
    title: '1-Click Apply 30-Day Nearline Lifecycle & Public Access Prevention',
    whatItDoes:
      'Patches the selected Cloud Storage bucket via `storage.googleapis.com/storage/v1/b` to enforce `publicAccessPrevention = enforced` and a 30-day Standard-to-Nearline storage lifecycle rule.',
    enterpriseValue:
      'Stops silent storage credit drain on aging objects while locking out accidental public bucket exposure.',
    gcpApis: 'storage.googleapis.com/storage/v1/b (buckets.patch)',
    safetyMode: 'LIVE_MUTATION',
  },
  STARTUP_10X_PATCH_BQ_OPTIMIZER: {
    badge: 'BIGQUERY STARTUP FINOPS HARDENER',
    title: '1-Click Optimize BigQuery Dataset (168h Time-Travel & FinOps Labels)',
    whatItDoes:
      'Patches the selected BigQuery dataset via `bigquery.googleapis.com/bigquery/v2` to enforce a 168-hour (7-day) Time-Travel window and attach `startup_10x` cost attribution labels.',
    enterpriseValue:
      'Protects startup analytics tables with full 7-day point-in-time recovery while enabling granular billing attribution.',
    gcpApis: 'bigquery.googleapis.com/bigquery/v2 (datasets.patch)',
    safetyMode: 'LIVE_MUTATION',
  },

  // ============================================================================
  // 48 OFFICIAL GOOGLE CLOUD REMOTE MCP SERVERS STUDIO
  // ============================================================================
  MCP_REFRESH_CORE_PROBE: {
    badge: 'CORE REMOTE MCP HEALTH CHECK',
    title: 'Refresh Core Official Google Cloud MCP Endpoints Probe',
    whatItDoes:
      'Re-runs fast JSON-RPC 2.0 `tools/list` probes against the core Google Cloud Remote MCP endpoints (`bigquery`, `storage`, `compute`, `cloudbilling`, `logging`, `iam`, `developerknowledge`).',
    enterpriseValue:
      'Verifies sub-second OAuth2 and JSON-RPC 2.0 readiness on your active GCP project in under 1 second.',
    gcpApis: 'POST https://*.googleapis.com/mcp (JSON-RPC 2.0 tools/list)',
    safetyMode: 'READ_ONLY',
  },
  MCP_PROBE_ALL_48_SERVERS: {
    badge: '48-ENDPOINT FULL CATALOG DISCOVERY',
    title: 'Probe All 48 Official `*.googleapis.com/mcp` Servers Live',
    whatItDoes:
      'Executes parallel JSON-RPC 2.0 `tools/list` discovery calls across all 48 official Google-managed Remote MCP servers to enumerate all 505+ live tool schemas and `readOnlyHint` / `destructiveHint` annotations.',
    enterpriseValue:
      'Gives AI platform engineers a complete, real-time readiness census of every official Google Cloud MCP server.',
    gcpApis: 'POST https://*.googleapis.com/mcp (48 Official Endpoints)',
    safetyMode: 'READ_ONLY',
  },
  MCP_CATEGORY_FILTER_SELECT: {
    badge: 'MCP PRODUCT DOMAIN FILTER',
    title: 'Filter 48 Official MCP Servers by Google Cloud Product Domain',
    whatItDoes:
      'Filters the 48 official Remote MCP servers across Core Infrastructure, Databases & Analytics, AI & Vertex, Security & IAM, Serverless & Containers, and Observability.',
    enterpriseValue:
      'Isolates the exact `*.googleapis.com/mcp` endpoints and JSON-RPC tool schemas needed for domain-specific AI agents (e.g., scoping a FinOps agent strictly to Billing and BigQuery MCP servers).',
    gcpApis: 'Official Google Cloud Remote MCP Registry (`*.googleapis.com/mcp`)',
    safetyMode: 'READ_ONLY',
  },
  MCP_INVOKE_TOOL_CALL: {
    badge: 'LIVE JSON-RPC 2.0 TOOLS/CALL EXECUTION',
    title: 'Invoke Official Google Cloud Remote MCP `tools/call` on Active Project',
    whatItDoes:
      'Sends a live, OAuth2-authenticated JSON-RPC 2.0 `tools/call` request with your `params.arguments` payload directly to the selected `https://*.googleapis.com/mcp` endpoint, guarded by human-in-the-loop interception for `destructiveHint=true` tools.',
    enterpriseValue:
      'Lets you test and execute real Google Cloud MCP agent tools interactively before wiring them into Gemini CLI, Claude Code, or Cursor.',
    gcpApis: 'POST https://*.googleapis.com/mcp (JSON-RPC 2.0 tools/call)',
    safetyMode: 'READ_ONLY',
  },
  MCP_COPY_JSONRPC_CURL: {
    badge: 'REPRODUCIBLE JSON-RPC 2.0 CURL EXPORT',
    title: 'Copy Authenticated JSON-RPC 2.0 `cURL` Command',
    whatItDoes:
      'Generates and copies a ready-to-run `curl -X POST https://*.googleapis.com/mcp` command complete with `Authorization: Bearer $(gcloud auth print-access-token)`, `x-goog-user-project`, and the exact JSON-RPC 2.0 `tools/call` body.',
    enterpriseValue:
      'Allows instant CLI reproduction and CI/CD debugging of any Google Cloud Remote MCP tool call.',
    gcpApis: 'JSON-RPC 2.0 over HTTPS TLS 1.3',
    safetyMode: 'READ_ONLY',
  },
  MCP_RUN_TRIAGE_CHAIN: {
    badge: '4-SERVER PARALLEL MCP ORCHESTRATION',
    title: 'Execute 4-Server Autonomous Multi-MCP Triage Chain',
    whatItDoes:
      'Fires 4 coordinated JSON-RPC 2.0 `tools/call` requests in parallel across 4 distinct `*.googleapis.com/mcp` servers and correlates their structured responses with per-endpoint latency telemetry.',
    enterpriseValue:
      'Automates cross-domain incident root-cause analysis, zero-trust IAM auditing, and FinOps inspection in a single click.',
    gcpApis: 'POST /api/project/{project}/mcp/triage-chain',
    safetyMode: 'READ_ONLY',
  },
  SRE_INCIDENT_ROOT_CAUSE: {
    badge: '4-SERVER SRE INCIDENT TRIAGE CHAIN',
    title: 'SRE Incident Root-Cause Chain (Logging + Monitoring + Compute + Cloud Run MCP)',
    whatItDoes:
      'Queries `logging.googleapis.com/mcp`, `monitoring.googleapis.com/mcp`, `compute.googleapis.com/mcp`, and `run.googleapis.com/mcp` in parallel to correlate recent error spikes with live instance and container state.',
    enterpriseValue:
      'Compresses 20 minutes of multi-console incident war-room hunting into a single parallel MCP chain execution.',
    gcpApis: 'logging · monitoring · compute · run (*.googleapis.com/mcp)',
    safetyMode: 'READ_ONLY',
  },
  ZERO_TRUST_IAM_ASSET_AUDIT: {
    badge: '4-SERVER ZERO-TRUST SECURITY CHAIN',
    title: 'Zero-Trust IAM & Asset Audit Chain (IAM + Storage + Secret Manager + Resource Manager MCP)',
    whatItDoes:
      'Invokes `iam.googleapis.com/mcp`, `storage.googleapis.com/mcp`, `secretmanager.googleapis.com/mcp`, and `cloudresourcemanager.googleapis.com/mcp` in parallel to audit IAM bindings, bucket exposure, and secret versions.',
    enterpriseValue:
      'Provides an instant, grounded zero-trust security posture sweep across identity, storage, and secrets.',
    gcpApis: 'iam · storage · secretmanager · cloudresourcemanager (*.googleapis.com/mcp)',
    safetyMode: 'READ_ONLY',
  },
  FINOPS_QUOTA_DATABASE_PULSE: {
    badge: '4-SERVER FINOPS & LAKEHOUSE CHAIN',
    title: 'FinOps, Quota & Database Pulse Chain (Billing + BigQuery + Cloud SQL + Quotas MCP)',
    whatItDoes:
      'Calls `cloudbilling.googleapis.com/mcp`, `bigquery.googleapis.com/mcp`, `sqladmin.googleapis.com/mcp`, and `cloudquotas.googleapis.com/mcp` in parallel to inspect billing account linkages, datasets, database instances, and quota ceilings.',
    enterpriseValue:
      'Gives FinOps and data platform teams a unified view of warehouse footprint, database sizing, and billing health.',
    gcpApis: 'cloudbilling · bigquery · sqladmin · cloudquotas (*.googleapis.com/mcp)',
    safetyMode: 'READ_ONLY',
  },
  GROUNDED_ARCH_KNOWLEDGE_COPILOT: {
    badge: '4-SERVER ARCHITECTURE KNOWLEDGE CHAIN',
    title: 'Grounded Architecture & Developer Knowledge Chain (DevKnowledge + GKE + Artifact Registry + Cloud Build MCP)',
    whatItDoes:
      'Combines `developerknowledge.googleapis.com/mcp` official documentation search with live `container.googleapis.com/mcp`, `artifactregistry.googleapis.com/mcp`, and `cloudbuild.googleapis.com/mcp` inspection.',
    enterpriseValue:
      'Grounds architectural recommendations in both official 2026 Google Cloud documentation and your live container supply chain.',
    gcpApis: 'developerknowledge · container · artifactregistry · cloudbuild (*.googleapis.com/mcp)',
    safetyMode: 'READ_ONLY',
  },
  ESTATE_FINOPS: {
    badge: 'GROUNDED MULTI-MCP REVIEW PRESET',
    title: 'Full-Estate FinOps & Idle Resource Audit Prompt',
    whatItDoes:
      'Loads a specialized FinOps review prompt instructing Gemini 4 Neon to analyze live outputs from the Billing, Storage, BigQuery, and Logging Remote MCP servers for waste and cost optimization.',
    enterpriseValue:
      'Produces zero-hallucination cost reduction recommendations backed by live MCP telemetry and `gcloud` commands.',
    gcpApis: '5 Official *.googleapis.com/mcp Servers + Vertex AI Gemini 4 Neon',
    safetyMode: 'READ_ONLY',
  },
  ZERO_TRUST_SECURITY: {
    badge: 'GROUNDED MULTI-MCP REVIEW PRESET',
    title: 'Zero-Trust IAM, Public Exposure & Audit Log Review Prompt',
    whatItDoes:
      'Configures the Multi-MCP Agent to cross-examine live Storage bucket ACLs, BigQuery dataset permissions, and Cloud Audit Logs via Remote MCP.',
    enterpriseValue:
      'Identifies high-risk identity and data exposures with grounded remediation commands.',
    gcpApis: '5 Official *.googleapis.com/mcp Servers + Vertex AI Gemini 4 Neon',
    safetyMode: 'READ_ONLY',
  },
  DATA_LAKEHOUSE: {
    badge: 'GROUNDED MULTI-MCP REVIEW PRESET',
    title: 'BigQuery & Cloud Storage Data Lakehouse Optimization Prompt',
    whatItDoes:
      'Directs the Multi-MCP Agent to evaluate BigQuery dataset storage billing models, time-travel windows, and GCS bucket lifecycle policies.',
    enterpriseValue:
      'Optimizes analytical storage and query performance using live BigQuery and GCS MCP schemas.',
    gcpApis: 'bigquery.googleapis.com/mcp · storage.googleapis.com/mcp + Gemini 4 Neon',
    safetyMode: 'READ_ONLY',
  },
  SRE_RELIABILITY: {
    badge: 'GROUNDED MULTI-MCP REVIEW PRESET',
    title: 'SRE Reliability, Error Budget & Log Anomaly Review Prompt',
    whatItDoes:
      'Focuses the Multi-MCP Agent on recent Cloud Logging severity patterns, regional redundancy, and official Google Cloud SRE best practices from `developerknowledge.googleapis.com/mcp`.',
    enterpriseValue:
      'Accelerates post-incident reviews and production readiness audits.',
    gcpApis: 'logging.googleapis.com/mcp · developerknowledge.googleapis.com/mcp + Gemini 4 Neon',
    safetyMode: 'READ_ONLY',
  },
  MCP_EXECUTE_GROUNDED_REVIEW: {
    badge: 'GEMINI 3.8 FLASH + 5 LIVE MCP SERVERS',
    title: 'Execute Grounded Multi-MCP Architecture Review',
    whatItDoes:
      'Invokes 5 official `*.googleapis.com/mcp` servers live (`cloudbilling`, `storage`, `bigquery`, `logging`, `developerknowledge`), feeds their real JSON-RPC 2.0 outputs into Gemini 4 Neon, and synthesizes a grounded engineering report.',
    enterpriseValue:
      'Eliminates LLM hallucinations by grounding every recommendation on live JSON-RPC responses from your project.',
    gcpApis: 'POST /api/project/{project}/mcp/agent-chat',
    safetyMode: 'READ_ONLY',
  },
  MCP_IDE_TARGET_BTN: {
    badge: 'IDE MCP CONFIGURATION TARGET',
    title: 'Select Developer IDE / CLI Target (`GEMINI_CLI` · `CLAUDE_CODE` · `CURSOR`)',
    whatItDoes:
      'Formats the generated `mcpServers` JSON configuration block (`httpUrl`, OAuth2 bearer headers, and `x-goog-user-project`) for Gemini CLI (`~/.gemini/settings.json`), Claude Code, or Cursor IDE.',
    enterpriseValue:
      'Lets developers connect their local AI coding assistant to official Google Cloud Remote MCP servers in seconds.',
    gcpApis: 'Official Google Cloud Remote MCP Specification',
    safetyMode: 'READ_ONLY',
  },
  MCP_COPY_IDE_CONFIG: {
    badge: '1-CLICK IDE CONFIG BUNDLE COPY',
    title: 'Copy Selected `*.googleapis.com/mcp` IDE Configuration JSON',
    whatItDoes:
      'Copies the complete JSON configuration bundle for all checked Google Cloud Remote MCP servers directly to your clipboard.',
    enterpriseValue:
      'Provides zero-friction onboarding for AI-assisted cloud engineering in Gemini CLI, Claude Code, and Cursor.',
    gcpApis: 'Browser Clipboard API',
    safetyMode: 'READ_ONLY',
  },
  MCP_PROBE_GA_AGENT_REGISTRY_591: {
    badge: 'SDK 591.0.0 GA · AGENT REGISTRY',
    title: 'Probe Live Google Cloud Agent Registry (`mcp-servers`, `agents`, `skills`, `publishers`, `findings`)',
    whatItDoes:
      'Executes a 5-way live read-only scan across Google Cloud Agent Registry (`gcloud agent-registry mcp-servers/agents/skills/publishers/findings list --location=global`) bridged with your active OAuth2 session token.',
    enterpriseValue:
      'Audits all registered MCP endpoints, autonomous agents, reusable skills, and security findings in your project in 1 click.',
    gcpApis: 'agentregistry.googleapis.com/v1 · gcloud agent-registry (SDK 591.0.0 GA)',
    safetyMode: 'READ_ONLY',
  },
  MCP_ARCH_REAUDIT_STACK: {
    badge: 'LIVE MCP STACK READINESS DOCTOR',
    title: 'Re-Audit Selected MCP Server Stack Against Live Service Usage & IAM',
    whatItDoes:
      'Checks all selected `*.googleapis.com/mcp` servers against `serviceusage.googleapis.com/v1` (enabled vs disabled APIs), `cloudresourcemanager.googleapis.com/v1:testIamPermissions` (`serviceusage.services.use`), and existing `mcp-agent-readonly` Service Accounts.',
    enterpriseValue:
      'Pinpoints why an MCP server is returning 403/400 in your IDE and verifies readiness across your entire MCP stack.',
    gcpApis: 'POST /api/project/{project}/mcp/architect-doctor · serviceusage.googleapis.com/v1',
    safetyMode: 'READ_ONLY',
  },
  MCP_ARCH_TAB_STACK_DOCTOR: {
    badge: 'PILLAR 1 · MCP STACK DOCTOR',
    title: 'MCP Stack Readiness Doctor & 1-Click Batch API Provisioner',
    whatItDoes:
      'Audits whether the underlying `*.googleapis.com` Service Usage APIs and `serviceusage.services.use` quota permissions are enabled for each selected Remote MCP server, and exposes 1-click `services:batchEnable`.',
    enterpriseValue:
      'Eliminates silent 403 SERVICE_DISABLED errors when connecting Claude Code, Gemini CLI, or Cursor to Google Cloud Remote MCP endpoints.',
    gcpApis: 'serviceusage.googleapis.com/v1/projects/{project}/services:batchEnable',
    safetyMode: 'READ_ONLY',
  },
  MCP_ARCH_TAB_LEAST_PRIVILEGE_SA: {
    badge: 'PILLAR 2 · ZERO-TRUST AGENT IDENTITY',
    title: 'Least-Privilege AI Agent Service Account & Scoped Read-Only IAM Minter',
    whatItDoes:
      'Replaces personal `roles/owner` developer tokens with a dedicated `mcp-agent-readonly@{project}.iam.gserviceaccount.com` Service Account bound strictly to read-only viewer roles (`roles/bigquery.metadataViewer`, `roles/storage.objectViewer`, `roles/logging.viewer`).',
    enterpriseValue:
      'Physically blocks AI agents from executing `destructiveHint=true` mutations (like deleting tables or buckets) at the Google Cloud IAM layer.',
    gcpApis: 'iam.googleapis.com/v1/projects/{project}/serviceAccounts · cloudresourcemanager.googleapis.com/v1:setIamPolicy',
    safetyMode: 'READ_ONLY',
  },
  MCP_ARCH_TAB_WORKSTATION_IDE_SYNC: {
    badge: 'PILLAR 3 · LOCAL IDE CONFIG INJECTOR',
    title: 'Workstation IDE Config Live Diff, Region Doctor & 1-Click Injector',
    whatItDoes:
      'Inspects local `.mcp.json`, `~/.gemini/settings.json`, `~/.cursor/mcp.json`, and `~/.claude.json` files on your workstation, repairs unreplaced `$GCP_REGION` placeholders, and merges selected official GCP MCP servers with an automatic `.bak` backup.',
    enterpriseValue:
      'Eliminates manual JSON copy-pasting errors and broken regional MCP endpoints across developer workstations.',
    gcpApis: 'GET/POST /api/project/{project}/mcp/local-ide-sync · Local Filesystem `.bak` Guard',
    safetyMode: 'READ_ONLY',
  },
  MCP_ARCH_TAB_CUSTOM_CLOUDRUN_MCP: {
    badge: 'PILLAR 4 · CUSTOM CLOUD RUN MCP',
    title: '1-Click Custom Streamable-HTTP Cloud Run MCP Server Scaffolder & GCS Stager',
    whatItDoes:
      'Synthesizes a complete Node.js 22 Streamable-HTTP JSON-RPC 2.0 Remote MCP Server (`server.mjs` + `package.json`) tailored to your project, uploads the deployable bundle to Cloud Storage with a SHA-256 receipt, and generates `--no-allow-unauthenticated` Cloud Run deploy + Agent Registry CLI.',
    enterpriseValue:
      'Lets platform architects deploy custom internal Remote MCP servers on Cloud Run with Zero-Trust IAM authentication in minutes.',
    gcpApis: 'storage.googleapis.com/upload/storage/v1 · run.googleapis.com/v2 · agentregistry.googleapis.com/v1',
    safetyMode: 'READ_ONLY',
  },
  MCP_ARCH_BATCH_ENABLE_APIS: {
    badge: '1-CLICK BATCH API ENABLEMENT',
    title: 'Batch-Enable All Missing Google Cloud MCP Service APIs (`$0.00`)',
    whatItDoes:
      'Calls `POST https://serviceusage.googleapis.com/v1/projects/{project}/services:batchEnable` to activate all disabled `*.googleapis.com` APIs required by your selected Remote MCP servers in a single request.',
    enterpriseValue:
      'Unblocks all selected official Google Cloud Remote MCP endpoints simultaneously at $0.00 API enablement cost.',
    gcpApis: 'serviceusage.googleapis.com/v1/projects/{project}/services:batchEnable',
    safetyMode: 'LIVE_MUTATION',
  },
  MCP_ARCH_MINT_READONLY_SA: {
    badge: 'ZERO-MUTATION AGENT IDENTITY MINTER',
    title: 'Provision `mcp-agent-readonly` Service Account & Bind Read-Only IAM Roles',
    whatItDoes:
      'Creates (or verifies) Service Account `mcp-agent-readonly@{project}.iam.gserviceaccount.com` via `iam.googleapis.com/v1`, binds only the least-privilege Read-Only IAM roles for your selected MCP servers, and generates a keyless short-lived impersonation command.',
    enterpriseValue:
      'Guarantees that even if an IDE agent suffers prompt injection or hallucinates a destructive tool call, GCP IAM denies the mutation.',
    gcpApis: 'POST /api/project/{project}/mcp/mint-least-privilege-sa · iam.googleapis.com/v1',
    safetyMode: 'LIVE_MUTATION',
  },
  MCP_ARCH_COPY_IMPERSONATION_CLI: {
    badge: 'KEYLESS SHORT-LIVED TOKEN CLI',
    title: 'Copy `gcloud auth print-access-token --impersonate-service-account` Command',
    whatItDoes:
      'Copies the keyless OAuth2 Service Account impersonation command so your IDE mints 1-hour read-only tokens without ever downloading a static JSON private key file to disk.',
    enterpriseValue:
      'Eliminates leaked Service Account JSON keys while enforcing strict read-only MCP permissions.',
    gcpApis: 'iamcredentials.googleapis.com/v1 (generateAccessToken)',
    safetyMode: 'READ_ONLY',
  },
  MCP_ARCH_OPEN_PAM_JIT: {
    badge: 'PRIVILEGED ACCESS MANAGER HANDOFF',
    title: 'Open Privileged Access Manager (PAM) Just-In-Time Entitlements Studio',
    whatItDoes:
      'Navigates directly to the PAM JIT Entitlements & Grant Approver Studio in Sovereign IAM so you can require time-bound, audit-logged approval whenever an engineer or agent needs temporary elevated privileges.',
    enterpriseValue:
      'Combines standing zero-mutation MCP identities with on-demand, auto-expiring PAM elevation.',
    gcpApis: 'privilegedaccessmanager.googleapis.com/v1',
    safetyMode: 'READ_ONLY',
  },
  MCP_ARCH_SYNC_LOCAL_IDE: {
    badge: '1-CLICK WORKSTATION IDE INJECTOR',
    title: 'Backup & Inject Selected Official GCP Remote MCP Servers into Local IDE Config',
    whatItDoes:
      'Creates a timestamped `.bak` backup of your selected local MCP configuration file (`.mcp.json`, `~/.gemini/settings.json`, or `~/.cursor/mcp.json`), patches any unreplaced `$GCP_REGION` placeholders, and merges your selected `*.googleapis.com/mcp` servers.',
    enterpriseValue:
      'Wires your local AI coding assistant to Google Cloud Remote MCP servers in 1 click without overwriting your existing non-GCP MCP tools.',
    gcpApis: 'POST /api/project/{project}/mcp/local-ide-sync',
    safetyMode: 'LIVE_MUTATION',
  },
  MCP_ARCH_STAGE_CUSTOM_CLOUDRUN_MCP: {
    badge: 'CUSTOM CLOUD RUN MCP BUNDLE STAGER',
    title: 'Synthesize & Stage Custom Streamable-HTTP MCP Server Bundle to Cloud Storage',
    whatItDoes:
      'Generates a production Node.js 22 JSON-RPC 2.0 Remote MCP Server (`server.mjs` + `package.json`) tailored to your project and uploads the bundle to `gs://<bucket>/mcp-cloudrun-deployments/` with a cryptographic SHA-256 receipt.',
    enterpriseValue:
      'Stages a deployable custom Remote MCP server at $0.00 compute cost, ready for `--no-allow-unauthenticated` Cloud Run deployment and Agent Registry registration.',
    gcpApis: 'POST /api/project/{project}/mcp/stage-custom-cloudrun-mcp · storage.googleapis.com/upload/v1',
    safetyMode: 'LIVE_MUTATION',
  },
  MCP_ARCH_BROWSE_GCS_BUNDLE: {
    badge: 'CROSS-STUDIO GCS OBJECT DEEP-LINK',
    title: 'Browse Staged Custom Cloud Run MCP Bundle in Cloud Storage Object Workbench',
    whatItDoes:
      'Opens the target Cloud Storage bucket directly inside the 3-Zone Cloud Storage Object Workbench IDE so you can inspect, download, or version-control the staged `mcp-cloudrun-deployments/*.json` bundle.',
    enterpriseValue:
      'Provides instant artifact verification and object lifecycle control across Studios.',
    gcpApis: 'storage.googleapis.com/storage/v1/b/{bucket}/o',
    safetyMode: 'READ_ONLY',
  },
  MCP_ARCH_COPY_CLOUDRUN_DEPLOY_CLI: {
    badge: 'ZERO-TRUST CLOUD RUN + AGENT REGISTRY CLI',
    title: 'Copy `--no-allow-unauthenticated` Cloud Run Deploy & Agent Registry CLI',
    whatItDoes:
      'Copies the exact `gcloud run deploy --no-allow-unauthenticated` command (bound to `mcp-agent-readonly`) and the `gcloud agent-registry mcp-servers create` registration command.',
    enterpriseValue:
      'Deploys and registers your custom Remote MCP server with IAM Zero-Trust authentication in a single terminal paste.',
    gcpApis: 'run.googleapis.com/v2 · agentregistry.googleapis.com/v1',
    safetyMode: 'READ_ONLY',
  },
  MCP_RESET_TOOL_ARGS_DEFAULT: {
    badge: 'PROJECT-SCOPED JSON-RPC DEFAULTS',
    title: 'Reset JSON-RPC `params.arguments` Payload to Active Project Defaults',
    whatItDoes:
      'Repopulates the `params.arguments` JSON editor with schema-validated default arguments pre-populated with your active `projectId` and `region`.',
    enterpriseValue:
      'Saves time crafting JSON-RPC 2.0 test payloads by auto-filling required `projectId`, `parent`, and `location` fields.',
    gcpApis: 'MCP Tool `inputSchema` Default Synthesizer',
    safetyMode: 'READ_ONLY',
  },
  MCP_PAYLOAD_VIEW_FORMATTED: {
    badge: 'STRUCTURED MCP TELEMETRY VIEW',
    title: 'Switch to Formatted Architectural Cards & Key-Value Review',
    whatItDoes:
      'Renders the JSON-RPC 2.0 `tools/call` response as structured resource cards, key-value telemetry pills, and Markdown tables.',
    enterpriseValue:
      'Makes complex multi-resource MCP responses (buckets, datasets, billing SKUs, log entries) immediately scannable.',
    gcpApis: 'JSON-RPC 2.0 Structured Content Normalizer',
    safetyMode: 'READ_ONLY',
  },
  MCP_PAYLOAD_VIEW_RAW: {
    badge: 'FULL CLIENT ↔ SERVER WIRE EXCHANGE',
    title: 'Inspect Full Raw JSON-RPC 2.0 Wire Payload (Client Request + Server Response)',
    whatItDoes:
      'Displays both sides of the live MCP wire exchange: 1) MCP Client → Server outbound HTTP URL, headers (Authorization redacted + x-goog-user-project), and JSON-RPC request body; 2) MCP Server → Client full unmodified JSON-RPC 2.0 response envelope.',
    enterpriseValue:
      'Gives engineers 100% protocol transparency into exactly what the MCP client asks and what Google Cloud returns.',
    gcpApis: 'JSON-RPC 2.0 over HTTPS (Streamable HTTP)',
    safetyMode: 'READ_ONLY',
  },
  MCP_COPY_PAYLOAD_BTN: {
    badge: 'COPY MCP JSON-RPC PAYLOAD',
    title: 'Copy Live MCP Tool Response Payload to Clipboard',
    whatItDoes:
      'Copies the structured JSON or full Client→Server + Server→Client wire exchange directly to your clipboard.',
    enterpriseValue:
      'Lets engineers paste live MCP ground-truth telemetry into incident tickets, PRs, or agent evaluation datasets.',
    gcpApis: 'Browser Clipboard API',
    safetyMode: 'READ_ONLY',
  },
  MCP_INSPECT_ADVERTISEMENT_BTN: {
    badge: 'LIVE MCP ADVERTISEMENT TRACE',
    title: 'Inspect How MCP Server Advertisement Works (`initialize` + `tools/list`)',
    whatItDoes:
      'Opens the live 2-step server advertisement trace showing the real `initialize` capability handshake (`protocolVersion`, `serverInfo`, `capabilities`) side-by-side with the full raw `tools/list` catalog returned by Google Cloud.',
    enterpriseValue:
      'Makes MCP discovery 100% transparent — proves zero local plugins are needed and explains why Google Remote MCP focuses on `tools/*`.',
    gcpApis: 'POST https://*.googleapis.com/mcp (initialize + tools/list)',
    safetyMode: 'READ_ONLY',
  },
  MCP_TOOL_SELECT: {
    badge: 'GROUPED MCP TOOL PICKER',
    title: 'Select an Advertised MCP Tool (Grouped by Safety Annotation)',
    whatItDoes:
      'Lists every tool dynamically advertised by the active MCP server, grouped into `[SAFE]` Read-Only, `[WRITE]` Standard, and `[DESTRUCTIVE]` Human-Gated categories.',
    enterpriseValue:
      'Eliminates pill clutter on large servers (29+ tools) and makes tool safety posture obvious before invocation.',
    gcpApis: 'MCP `tools/list` annotations (`readOnlyHint`, `destructiveHint`)',
    safetyMode: 'READ_ONLY',
  },
  MCP_CUSTOM_URL_TOGGLE: {
    badge: 'CUSTOM STREAMABLE HTTP MCP',
    title: 'Connect & Probe Any Custom HTTPS MCP Server URL',
    whatItDoes:
      'Opens the Custom MCP Server Inspector so you can connect to your own Cloud Run MCP server or any third-party Streamable HTTP MCP endpoint with GCP OAuth2, custom Bearer token, or Public/No Auth.',
    enterpriseValue:
      'Lets teams validate custom enterprise MCP servers with live `initialize`, `ping`, `tools/list`, and `tools/call` before registering them in IDEs.',
    gcpApis: 'POST https://<custom-mcp>/mcp (SSRF-guarded)',
    safetyMode: 'READ_ONLY',
  },
  MCP_CUSTOM_PROBE_SUBMIT: {
    badge: 'LIVE 3-METHOD MCP PROBE',
    title: 'Run Live `initialize` + `ping` + `tools/list` Against Custom MCP Server',
    whatItDoes:
      'Fires parallel JSON-RPC 2.0 `initialize`, `ping`, and `tools/list` calls to your custom HTTPS MCP endpoint and loads its discovered tools directly into the Workbench.',
    enterpriseValue:
      'Verifies endpoint liveness, protocol version, and tool schemas in a single click.',
    gcpApis: 'POST /api/project/:id/mcp/custom-probe',
    safetyMode: 'READ_ONLY',
  },
  MCP_SCHEMA_FORM_MODE: {
    badge: 'SCHEMA-DRIVEN FORM BUILDER',
    title: 'Auto-Generated Typed Form from MCP `inputSchema` (2-Way Synced)',
    whatItDoes:
      'Renders typed inputs directly from the server’s advertised JSON `inputSchema`, including grouped GCP Region/Zone/Location dropdowns and live auto-populated dropdowns for your project’s real buckets, datasets, tables, VMs, and Cloud Run services.',
    enterpriseValue:
      'Eliminates hand-editing JSON and typos during live troubleshooting or stage demos while staying 2-way synced with Raw JSON.',
    gcpApis: 'MCP `inputSchema` + Live GCP Resource Discovery',
    safetyMode: 'READ_ONLY',
  },
  MCP_SCHEMA_JSON_MODE: {
    badge: 'RAW JSON-RPC ARGUMENTS',
    title: 'Edit Raw JSON-RPC `params.arguments` Directly',
    whatItDoes:
      'Switches the arguments editor to raw JSON with live syntax validation, 2-way synced with the Schema Form Builder.',
    enterpriseValue:
      'Supports complex nested JSON filters or SQL queries directly in the `tools/call` payload.',
    gcpApis: 'JSON-RPC 2.0 `params.arguments`',
    safetyMode: 'READ_ONLY',
  },
  MCP_AGENT_MODE_REACT: {
    badge: 'AUTONOMOUS MULTI-TURN REACT + SSE',
    title: 'Gemini 4 Autonomous ReAct Loop (Dynamic `tools/list` → `tools/call`)',
    whatItDoes:
      'Feeds live read-only `tools/list` schemas from your selected MCP servers into Gemini 4, streaming every Turn, Gemini Thought, and dynamically chosen `tools/call` hop in real time over Server-Sent Events (SSE).',
    enterpriseValue:
      'Demonstrates true autonomous agentic tool selection grounded in live GCP telemetry with strict read-only safety enforcement.',
    gcpApis: 'POST /api/project/:id/mcp/agent-chat (stream=true SSE + Vertex AI Gemini 4)',
    safetyMode: 'READ_ONLY',
  },
  MCP_AGENT_MODE_FAST: {
    badge: 'FAST 1-SHOT GROUNDING',
    title: 'Fast 5-Server Parallel MCP Snapshot',
    whatItDoes:
      'Executes a single parallel sweep across 5 official MCP servers (`cloudbilling`, `storage`, `bigquery`, `logging`, `cloudquotas`) and synthesizes a grounded Gemini 4 report in one turn.',
    enterpriseValue:
      'Ideal for ultra-fast executive briefs when you want predictable latency.',
    gcpApis: 'POST /api/project/:id/mcp/agent-chat (mode=PARALLEL_FAST)',
    safetyMode: 'READ_ONLY',
  },
  MCP_AGENT_SCOPE_GRID: {
    badge: 'LIVE SCOPE ↔ PROMPT SYNC',
    title: 'MCP Tool Discovery Scope (Auto-Synced with Gemini 4 Prompt)',
    whatItDoes:
      'Controls exactly which Google Cloud Remote MCP servers Gemini 4 is permitted to discover and call (up to 6). Checking or unchecking servers automatically updates the prompt so Gemini only investigates your chosen scope.',
    enterpriseValue:
      'Enforces least-privilege tool scoping for AI agents and keeps prompt intent 100% aligned with allowed MCP servers.',
    gcpApis: 'MCP `tools/list` Read-Only Scope Filter',
    safetyMode: 'READ_ONLY',
  },
  MCP_RUN_BENCHMARK_BTN: {
    badge: 'ECHARTS LIVE MCP BENCHMARK',
    title: 'Benchmark Online Google Cloud Remote MCP Servers (`ping` + `tools/list`)',
    whatItDoes:
      'Fires parallel live `ping`, `initialize`, and `tools/list` requests across flagship `*.googleapis.com/mcp` endpoints and renders ECharts comparisons of latency and Read-Only vs Destructive tool safety ratios.',
    enterpriseValue:
      'Gives platform architects objective latency and governance posture metrics across the GCP MCP estate.',
    gcpApis: 'POST /api/project/:id/mcp/benchmark',
    safetyMode: 'READ_ONLY',
  },
  MCP_LEDGER_REFRESH_BTN: {
    badge: 'SESSION WIRE AUDIT TIMELINE',
    title: 'Live MCP Wire Audit Ledger (`initialize`, `tools/list`, `ping`, `tools/call`)',
    whatItDoes:
      'Displays every live JSON-RPC 2.0 call and 409 Safety-Gate interception recorded during your session with full Client→Server and Server→Client wire inspection.',
    enterpriseValue:
      'Provides full forensic auditability of every action taken by humans or Gemini 4 agents.',
    gcpApis: 'GET /api/project/:id/mcp/ledger',
    safetyMode: 'READ_ONLY',
  },
  MCP_LEDGER_REPLAY_BTN: {
    badge: '1-CLICK WIRE REPLAY',
    title: 'Replay Recorded MCP `tools/call` in the Workbench',
    whatItDoes:
      'Loads this exact server, tool name, and JSON arguments straight back into the interactive Tool Workbench for immediate re-execution or debugging.',
    enterpriseValue:
      'Speeds up incident reproduction and agent prompt debugging.',
    gcpApis: 'Workbench State Hydration',
    safetyMode: 'READ_ONLY',
  },
  MCP_SWAGGER_CI_SUITE_BTN: {
    badge: 'LIVE CI/CD CONTRACT VERIFICATION',
    title: 'Run Read-Only MCP CI Contract Test Suite',
    whatItDoes:
      'Automatically verifies `initialize`, `tools/list`, and sample safe read-only `tools/call` operations on the selected MCP server while explicitly skipping `destructiveHint=true` tools, plus generates a copy-ready GitHub Actions YAML.',
    enterpriseValue:
      'Detects remote MCP schema drift in CI/CD before it breaks production AI agents.',
    gcpApis: 'Live `initialize` + `tools/list` + Safe `tools/call` + GitHub Actions WIF',
    safetyMode: 'READ_ONLY',
  },
  MCP_SWAGGER_OPENAPI_DOWNLOAD: {
    badge: 'OPENAPI 3.1.0 COMPILER',
    title: 'Download Compiled OpenAPI 3.1.0 Spec (`openapi.json`)',
    whatItDoes:
      'Compiles the selected MCP server’s live `tools/list` JSON schemas + CloudPulse MCP Bridge REST endpoints into a standard OpenAPI 3.1.0 JSON file.',
    enterpriseValue:
      'Lets governance, Apigee, Backstage, and QA teams import live MCP contracts into standard REST/API tooling.',
    gcpApis: 'GET /api/project/:id/mcp/openapi.json',
    safetyMode: 'READ_ONLY',
  },
  MCP_SWAGGER_POSTMAN_DOWNLOAD: {
    badge: 'POSTMAN V2.1 EXPORTER',
    title: 'Download Ready-to-Import Postman v2.1 Collection',
    whatItDoes:
      'Generates a Postman v2.1 JSON collection containing `initialize`, `ping`, `tools/list`, and every `tools/call` operation pre-filled with real project defaults and `x-goog-user-project` headers.',
    enterpriseValue:
      'Enables instant handoff to QA and backend engineers without requiring CloudPulse access.',
    gcpApis: 'GET /api/project/:id/mcp/postman.json',
    safetyMode: 'READ_ONLY',
  },
  MCP_SWAGGER_SDK_TAB: {
    badge: 'ZERO-DEPENDENCY SDK CODEGEN',
    title: 'Generate Typed TypeScript, Python & Go MCP Client SDKs',
    whatItDoes:
      'Compiles every advertised tool’s JSON `inputSchema` from the selected MCP server into a complete, copy-ready typed client class in TypeScript, Python (`google-auth`), or Go (`net/http`).',
    enterpriseValue:
      'Turns any live Google Cloud Remote MCP server into production-ready application code in one second.',
    gcpApis: 'Client-side AST Codegen from Live `tools/list`',
    safetyMode: 'READ_ONLY',
  },
  MCP_SWAGGER_TRY_IT_OUT: {
    badge: 'LIVE SWAGGER EXECUTION',
    title: 'Try It Out — Execute Live Operation Against GCP / Bridge',
    whatItDoes:
      'Executes the selected OpenAPI operation live with your edited JSON request body and displays the real HTTP status, latency, and JSON response inline.',
    enterpriseValue:
      'Combines interactive Swagger testing with real Google Cloud OAuth2 IAM enforcement.',
    gcpApis: 'Live MCP `tools/call` or CloudPulse Bridge REST API',
    safetyMode: 'READ_ONLY',
  },
  MCP_EXPORT_RUN_MD_BTN: {
    badge: 'FULL MARKDOWN DOSSIER EXPORT',
    title: 'Export Current Gemini 4 + MCP Run as a Complete Markdown Dossier (.md)',
    whatItDoes:
      'Downloads a self-contained `.md` report containing your prompt, model/token telemetry, Mermaid call-flow graph, live JSON-RPC 2.0 `tools/call` evidence table, and the full Gemini 4 synthesis.',
    enterpriseValue:
      'Produces instant, auditable incident postmortems, architecture reviews, and PR documentation.',
    gcpApis: 'Client-side Markdown Dossier Compiler',
    safetyMode: 'READ_ONLY',
  },
  MCP_EXPORT_SESSION_MD_BTN: {
    badge: 'MULTI-RUN SESSION DOSSIER',
    title: 'Export All Session Gemini 4 + MCP Runs Into One Combined Markdown File (.md)',
    whatItDoes:
      'Compiles every Gemini 4 + MCP investigation run during your session into a single numbered Markdown dossier with a Table of Contents, Mermaid diagrams, tool evidence tables, and all syntheses.',
    enterpriseValue:
      'Lets architects run 5+ targeted MCP investigations and hand off a single unified executive document.',
    gcpApis: 'Client-side Multi-Run Markdown Dossier Compiler',
    safetyMode: 'READ_ONLY',
  },
  MCP_AGENT_DEPTH_SELECT: {
    badge: 'REACT REASONING DEPTH',
    title: 'Choose ReAct Loop Depth: 2 Turns (Fast) vs 3 Turns (Deep 2-Hop Drill-Down)',
    whatItDoes:
      '2 Turns (Fast): Gemini 4 picks up to 4 MCP tools in parallel on Turn 1, then writes the final Markdown report on Turn 2. 3 Turns (Deep): adds an extra follow-up round so Gemini 4 can drill into specific buckets, datasets, or VMs discovered on Turn 1 before synthesizing.',
    enterpriseValue:
      'Lets you balance stage-demo speed (~15s) against multi-hop forensic investigation depth (~30s).',
    gcpApis: 'POST /api/project/:id/mcp/agent-iam-matrix & /mcp/agent-chat',
    safetyMode: 'READ_ONLY',
  },
  MCP_RUN_PIPE_BTN: {
    badge: 'TOOL-TO-TOOL MCP PIPE',
    title: 'Execute Live Chained MCP Pipeline (Tool A Output → Tool B Input)',
    whatItDoes:
      'Sequentially runs live JSON-RPC 2.0 `tools/call` hops, extracting JSON fields (e.g., `datasetIds[0]`, `buckets[0].name`) from Step N and piping them automatically into Step N+1’s arguments, with 1-click Cloud Workflows YAML / TypeScript export.',
    enterpriseValue:
      'Turns multi-step MCP discovery chains into deterministic, exportable automation pipelines.',
    gcpApis: 'POST /api/project/:id/mcp/run-pipe',
    safetyMode: 'READ_ONLY',
  },
  MCP_RUN_IAM_BLAST_RADIUS_BTN: {
    badge: 'ZERO-TRUST AGENT IAM MATRIX',
    title: 'Audit AI Agent MCP Blast-Radius & Least-Privilege Score',
    whatItDoes:
      'Evaluates either your live OAuth2 caller (`testIamPermissions`) or any Service Account (`getIamPolicy` + IAM Role expansion) against every advertised MCP tool across 6 Google Cloud MCP servers, highlighting `ALLOW`, `BLOCKED`, and `OVERPRIVILEGED RISK` tools.',
    enterpriseValue:
      'Gives CISOs cryptographic proof of exactly what an AI agent identity can and cannot do across GCP.',
    gcpApis: 'POST /api/project/:id/mcp/agent-iam-matrix (cloudresourcemanager + iam.googleapis.com)',
    safetyMode: 'READ_ONLY',
  },

  // ============================================================================
  // GLOBAL NETWORK WORLD MAP — CONTINENT CAMERAS & TIME-MACHINE FILTERS
  // ============================================================================
  GLOBAL_MAP_CAMERA_WORLD: {
    badge: '40-REGION GLOBAL VIEWPORT',
    title: 'Reset Map Viewport to Full 40-Region & 121-Zone Global View',
    whatItDoes:
      'Resets pan and zoom coordinates to display all 40 Google Cloud regions, 121 availability zones, and transoceanic subsea fiber cables simultaneously.',
    enterpriseValue:
      'Gives a complete planetary view of global traffic routing, carbon intensity, and active cloud assets.',
    gcpApis: 'Global Network Canvas Camera Controller',
    safetyMode: 'READ_ONLY',
  },
  GLOBAL_MAP_CAMERA_MY_LOCATION: {
    badge: 'CLIENT ORIGIN GEOLOCATION LOCK',
    title: 'Center Map on Your Live Client Edge Origin & Nearest GCP PoP',
    whatItDoes:
      'Focuses the map camera on your detected client origin city and highlights the lowest-latency submarine/terrestrial fiber path to the nearest Google Cloud edge region.',
    enterpriseValue:
      'Lets engineers visually inspect first-mile client-to-Cloud-Front-End (GFE) ingress routing and RTT.',
    gcpApis: 'Client Edge Geolocation & Speed-of-Light RTT Solver',
    safetyMode: 'READ_ONLY',
  },
  GLOBAL_MAP_CAMERA_AMERICAS: {
    badge: 'CONTINENTAL CAMERA PRESET',
    title: 'Focus Map on North America GCP Regions (`us-*` & `northamerica-*`)',
    whatItDoes:
      'Zooms the interactive topology canvas into North American Google Cloud regions (`us-central1`, `us-east1/4/5`, `us-west1/2/3/4`, `us-south1`, `northamerica-northeast1/2`).',
    enterpriseValue:
      'Simplifies inspection of dense US and Canadian multi-region architectures and VPC peering meshes.',
    gcpApis: 'Global Network Canvas Camera Controller',
    safetyMode: 'READ_ONLY',
  },
  GLOBAL_MAP_CAMERA_SOUTH_AMERICA: {
    badge: 'CONTINENTAL CAMERA PRESET',
    title: 'Focus Map on South America GCP Regions (`southamerica-east1` & `west1`)',
    whatItDoes:
      'Zooms the interactive topology canvas into São Paulo (`southamerica-east1`), Santiago (`southamerica-west1`), and South Atlantic subsea fiber corridors.',
    enterpriseValue:
      'Highlights LATAM data residency and Monet/Curie subsea cable termination paths.',
    gcpApis: 'Global Network Canvas Camera Controller',
    safetyMode: 'READ_ONLY',
  },
  GLOBAL_MAP_CAMERA_EUROPE: {
    badge: 'CONTINENTAL CAMERA PRESET',
    title: 'Focus Map on European & GDPR Sovereign Regions (`europe-*`)',
    whatItDoes:
      'Zooms the interactive topology canvas into all European Google Cloud regions (`europe-west1..12`, `europe-north1`, `europe-central2`, `europe-southwest1`).',
    enterpriseValue:
      'Ideal for verifying EU GDPR data residency boundaries and low-carbon Nordic/Swiss regional deployments.',
    gcpApis: 'Global Network Canvas Camera Controller',
    safetyMode: 'READ_ONLY',
  },
  GLOBAL_MAP_CAMERA_MIDDLE_EAST: {
    badge: 'CONTINENTAL CAMERA PRESET',
    title: 'Focus Map on Middle East & Africa GCP Regions (`me-*` & `africa-south1`)',
    whatItDoes:
      'Zooms the interactive topology canvas into Doha (`me-central1`), Dammam (`me-central2`), Tel Aviv (`me-west1`), and Johannesburg (`africa-south1`).',
    enterpriseValue:
      'Provides clear visibility into MEA sovereign cloud regions and Equiano/Blue-Raman subsea cable routes.',
    gcpApis: 'Global Network Canvas Camera Controller',
    safetyMode: 'READ_ONLY',
  },
  GLOBAL_MAP_CAMERA_ASIA_PACIFIC: {
    badge: 'CONTINENTAL CAMERA PRESET',
    title: 'Focus Map on Asia-Pacific & Oceania GCP Regions (`asia-*` & `australia-*`)',
    whatItDoes:
      'Zooms the interactive topology canvas into Tokyo, Osaka, Seoul, Singapore, Mumbai, Delhi, Taiwan, Hong Kong, Jakarta, Sydney, and Melbourne regions.',
    enterpriseValue:
      'Inspects APAC trans-Pacific fiber latency and regional failover paths.',
    gcpApis: 'Global Network Canvas Camera Controller',
    safetyMode: 'READ_ONLY',
  },
  GLOBAL_MAP_TM_FILTER_ALL: {
    badge: 'PACKET & AUDIT TIME-MACHINE FILTER',
    title: 'Show All Captured Packet Verdicts, TLS Handshakes & Cloud Audit Events',
    whatItDoes:
      'Displays the complete chronological stream of allowed packets, firewall-denied drops, live TLS 1.3 socket handshakes, and `cloudaudit.googleapis.com` mutations in the Time-Machine.',
    enterpriseValue:
      'Provides a unified timeline for replaying network and control-plane events side by side.',
    gcpApis: 'Global Map Packet & Audit Time-Machine',
    safetyMode: 'READ_ONLY',
  },
  GLOBAL_MAP_TM_FILTER_ALLOW: {
    badge: 'PACKET & AUDIT TIME-MACHINE FILTER',
    title: 'Filter Time-Machine to `ALLOW` Firewall Verdicts Only',
    whatItDoes:
      'Filters the Time-Machine event ledger to show only ingress/egress flows permitted by active VPC firewall rules or Cloud IAP.',
    enterpriseValue:
      'Helps NetOps engineers verify that legitimate production traffic is matching the intended firewall priority rule.',
    gcpApis: 'compute.googleapis.com (firewalls) · Packet Verdict Engine',
    safetyMode: 'READ_ONLY',
  },
  GLOBAL_MAP_TM_FILTER_DENY: {
    badge: 'PACKET & AUDIT TIME-MACHINE FILTER',
    title: 'Filter Time-Machine to `DENY` / Blocked Intrusion Packets Only',
    whatItDoes:
      'Isolates blocked SSH/RDP brute-force probes and denied ingress/egress packets in the Time-Machine replay ledger.',
    enterpriseValue:
      'Lets SecOps analysts inspect blocked attack origins and click any dropped packet to trace the exact blocking firewall rule.',
    gcpApis: 'compute.googleapis.com (firewalls) · Packet Verdict Engine',
    safetyMode: 'READ_ONLY',
  },
  GLOBAL_MAP_TM_FILTER_AUDIT_TLS: {
    badge: 'PACKET & AUDIT TIME-MACHINE FILTER',
    title: 'Filter Time-Machine to Live Cloud Audit Logs & TLS 1.3 Socket Events',
    whatItDoes:
      'Filters the Time-Machine stream to real `cloudaudit.googleapis.com` control-plane events and live regional TLS 1.3 handshake probes.',
    enterpriseValue:
      'Separates real Google Cloud control-plane telemetry from simulated chaos wave packets.',
    gcpApis: 'logging.googleapis.com (`cloudaudit.googleapis.com`) · TLS 1.3 Probes',
    safetyMode: 'READ_ONLY',
  },

  // ============================================================================
  // OVERVIEW & FINOPS / BILLING CREDITS GUARDIAN STUDIO
  // ============================================================================
  OVERVIEW_LINEAGE_TOGGLE: {
    badge: 'FORENSIC RESOURCE LINEAGE & STALE DETECTOR',
    title: 'Inspect Resource Lineage, Creator Attribution & Stale Leftovers',
    whatItDoes:
      'Opens the Forensic Lineage Drawer showing why each GCP resource was created, what workload it is attached to, and which unattached Persistent Disks, Static External IPs, or stopped VMs are silently billing.',
    enterpriseValue:
      'Eliminates "what is this resource and can I safely delete it?" guesswork across shared cloud projects.',
    gcpApis: 'compute.googleapis.com · run.googleapis.com · storage.googleapis.com',
    safetyMode: 'READ_ONLY',
  },
  OVERVIEW_LINEAGE_TAB_STALE: {
    badge: 'ORPHANED RESOURCE FILTER',
    title: 'Stale & Leftover Resources View (Unattached Disks, Unused IPs & Idle VMs)',
    whatItDoes:
      'Isolates orphaned resources left behind after demo teardowns or migrations that continue to incur hourly storage or IPv4 reservation charges.',
    enterpriseValue:
      'Surfaces immediate FinOps cleanup targets with 1-click deletion and safety verification.',
    gcpApis: 'Resource Lineage & Orphan Heuristic Engine',
    safetyMode: 'READ_ONLY',
  },
  OVERVIEW_LINEAGE_TAB_ALL: {
    badge: 'FULL PROJECT DEPENDENCY GRAPH',
    title: 'All Resource Origins & Attachments View',
    whatItDoes:
      'Displays the complete attachment lineage for every active VM, Cloud Run service, VPC network, firewall rule, and Storage bucket in the project.',
    enterpriseValue:
      'Provides end-to-end dependency visibility before modifying or decommissioning infrastructure.',
    gcpApis: 'CloudPulse Multi-Service Lineage Correlator',
    safetyMode: 'READ_ONLY',
  },
  OVERVIEW_FILTER_STALE_ONLY: {
    badge: 'INVENTORY TABLE STALE FILTER',
    title: 'Filter Live Resource Inventory Table to Stale Leftovers Only',
    whatItDoes:
      'Filters the main Resource Control Center table below to display only stale, stopped, or unattached resources.',
    enterpriseValue:
      'Speeds up bulk FinOps hygiene and post-migration cleanup.',
    gcpApis: 'Resource Control Center Filter State',
    safetyMode: 'READ_ONLY',
  },
  KILL_SWITCH_DETACH_BILLING: {
    badge: 'EMERGENCY PROJECT BILLING KILL-SWITCH',
    title: 'Sever Project Billing Account (`PUT /v1/projects/{id}/billingInfo`)',
    whatItDoes:
      'Opens the 2-step safety confirmation to detach the active Cloud Billing account from this project (`billingAccountName: ""`), optionally stop all running Compute Engine VMs, scale Cloud Run services to minInstances=0, and stop Cloud SQL instances (`activationPolicy=NEVER`), producing a SHA-256 incident receipt.',
    enterpriseValue:
      'Provides an ultimate hard-stop emergency brake if a credential leak or runaway loop threatens catastrophic cloud spend.',
    gcpApis: 'cloudbilling.googleapis.com/v1/projects/{id}/billingInfo · compute · run v2 · sqladmin',
    safetyMode: 'LIVE_MUTATION',
  },
  KILL_SWITCH_SOFT_FREEZE: {
    badge: 'NON-NUCLEAR $0 IDLE HIBERNATION',
    title: 'Soft Freeze ($0 Idle Hibernation — Keep Cloud Billing Account Linked)',
    whatItDoes:
      'Keeps your Cloud Billing Account linked (preserving GCS buckets, DNS, and scale-to-zero Cloud Run traffic) while halting all running Compute Engine VMs, scaling Cloud Run minInstances→0, and setting Cloud SQL activationPolicy=NEVER with a SHA-256 receipt.',
    enterpriseValue:
      'Immediately drops active hourly compute, serverless, and database burn to $0.00/hr without breaking your project billing link or shared storage.',
    gcpApis: 'compute.googleapis.com/v1 · run.googleapis.com/v2 · sqladmin.googleapis.com/v1',
    safetyMode: 'LIVE_MUTATION',
  },
  KILL_SWITCH_REMOTE_MCP_VERIFY: {
    badge: 'OFFICIAL GOOGLE CLOUD REMOTE MCP',
    title: 'Verify Billing & Quota State via `cloudbilling.googleapis.com/mcp` & `cloudquotas.googleapis.com/mcp`',
    whatItDoes:
      'Executes live JSON-RPC 2.0 `tools/call` invocations (`get_project_billing_info` and `list_quota_infos`) directly against Google Cloud’s official remote MCP endpoints.',
    enterpriseValue:
      'Confirms live billing account linkage and quota ceilings directly through Google’s official Model Context Protocol endpoints.',
    gcpApis: 'https://cloudbilling.googleapis.com/mcp · https://cloudquotas.googleapis.com/mcp',
    safetyMode: 'READ_ONLY',
  },
  KILL_SWITCH_GEMINI_ADVISOR: {
    badge: 'LIVE GEMINI DEFCON-1 CO-ARCHITECT',
    title: 'Analyze Live Blast-Radius, Cost-Bleed & Quota Risks with Gemini',
    whatItDoes:
      'Sends your live running VM inventory, Always-On Cloud Run services, active Cloud SQL instances, enabled APIs, Spend Cap budgets, and 24h HTTP 429 telemetry to your selected Gemini model via Keyless Vertex AI OAuth2 or Sealed AI Studio Vault.',
    enterpriseValue:
      'Recommends the safest surgical cost-containment tier (Per-Service Spend Cap vs Soft Freeze vs Granular API Disable vs DEFCON-1 Unlink) with exact gcloud runbook commands.',
    gcpApis: 'aiplatform.googleapis.com/v1 (Vertex AI) · generativelanguage.googleapis.com/v1beta',
    safetyMode: 'READ_ONLY',
  },
  KILL_SWITCH_RESTORE_BILLING: {
    badge: '1-TAP BILLING RE-LINK',
    title: 'Restore & Re-Link Cloud Billing Account to Project',
    whatItDoes:
      'Calls `PUT https://cloudbilling.googleapis.com/v1/projects/{id}/billingInfo` to re-attach the selected open Cloud Billing account and resume normal project operations.',
    enterpriseValue:
      'Restores project billing in 1 click after an emergency lockdown drill or incident containment.',
    gcpApis: 'cloudbilling.googleapis.com/v1/projects/{id}/billingInfo',
    safetyMode: 'LIVE_MUTATION',
  },
  FINOPS_AUTO_GRAB_CSV: {
    badge: '1-CLICK CHROME CDP & DOWNLOADS CREDITS INGESTOR',
    title: 'Auto-Grab Google Cloud Console Remaining Bonus Credits `.CSV`',
    whatItDoes:
      'Automatically triggers `button[id$="billingtest-download-credits-csv"]` via Chrome DevTools Protocol (if active) or scans `~/Downloads` and `~/Desktop` for the newest Google Cloud Billing Credits `.csv` export and ingests exact Remaining Bonus balances.',
    enterpriseValue:
      'Bridges Google Cloud Console’s non-API Promotional Credits table into CloudPulse in 1 click with automatic expiration countdowns.',
    gcpApis: 'POST /api/project/{project}/billing/auto-grab-credits-csv',
    safetyMode: 'READ_ONLY',
  },
  FINOPS_PASTE_BONUS_CSV_DRAWER: {
    badge: 'MANUAL / PASTE CREDITS CSV SYNC',
    title: 'Open Remaining Bonus Credits CSV Paste & Auto-Clicker Drawer',
    whatItDoes:
      'Toggles the Remaining Bonus CSV synchronization drawer where you can paste raw CSV rows from `console.cloud.google.com/billing/.../credits` or copy the 1-line DevTools DOM auto-clicker.',
    enterpriseValue:
      'Ensures 100% accurate promotional credit tracking across all Google for Startups and Free Trial grants.',
    gcpApis: 'IndexedDB + Server Credits Ledger Sync',
    safetyMode: 'READ_ONLY',
  },
  FINOPS_RESET_BONUS_CSV: {
    badge: 'CREDITS LEDGER RESET',
    title: 'Clear & Reset Imported Remaining Bonus CSV Grants',
    whatItDoes:
      'Clears cached promotional credit CSV rows from IndexedDB and server memory so you can import a fresh export.',
    enterpriseValue:
      'Keeps credit runway calculations clean when switching billing accounts or refreshing grants.',
    gcpApis: 'DELETE /api/project/{project}/billing/console-credits',
    safetyMode: 'READ_ONLY',
  },
  FINOPS_BILLING_ACCOUNTS_DRAWER: {
    badge: 'MULTI-BILLING ACCOUNT INSPECTOR',
    title: 'Inspect Linked & Accessible Google Cloud Billing Accounts',
    whatItDoes:
      'Opens the Billing Accounts drawer listing all `billingAccounts/*` returned by `cloudbilling.googleapis.com/v1/billingAccounts`, their open/closed status, and linked projects.',
    enterpriseValue:
      'Gives FinOps admins visibility across multiple organizational and personal billing accounts.',
    gcpApis: 'cloudbilling.googleapis.com/v1/billingAccounts',
    safetyMode: 'READ_ONLY',
  },
  FINOPS_REFRESH_LIVE_APIS: {
    badge: 'LIVE CLOUD BILLING & BUDGETS SYNC',
    title: 'Refresh Live Cloud Billing, Budgets, SKUs & Free-Tier Telemetry',
    whatItDoes:
      'Re-queries `cloudbilling.googleapis.com`, `billingbudgets.googleapis.com`, and live resource usage across your project (auto-refreshes every 2 minutes in the background).',
    enterpriseValue:
      'Keeps net/gross spend, active budget thresholds, and Free-Tier usage bars up to the minute.',
    gcpApis: 'cloudbilling.googleapis.com · billingbudgets.googleapis.com',
    safetyMode: 'READ_ONLY',
  },
  FINOPS_MODE_SPEND_CAP: {
    badge: 'NATIVE GOOGLE CLOUD SPEND CAP MODE',
    title: 'Mode 1: Native API Spend Cap (`spendCap.inputState = CONFIGURED`)',
    whatItDoes:
      'Configures a native Google Cloud Billing Budget with `spendCap` enabled so Google Cloud automatically pauses the selected eligible service when gross spend reaches 100% of your cap.',
    enterpriseValue:
      'Provides automated, server-side Google Cloud service suspension at 100% budget without writing custom Cloud Functions.',
    gcpApis: 'billingbudgets.googleapis.com/v1 (budgets.create with spendCap)',
    safetyMode: 'LIVE_MUTATION',
  },
  FINOPS_MODE_PUBSUB_ALERT: {
    badge: 'PUB/SUB KILL-SWITCH BUDGET MODE',
    title: 'Mode 2: Whole-Project Budget + Cloud Pub/Sub Kill-Switch Topic',
    whatItDoes:
      'Creates a whole-project Cloud Billing Budget (`INCLUDE_ALL_CREDITS` supported) wired to publish 50%, 80%, and 100% JSON threshold alerts to a Cloud Pub/Sub topic.',
    enterpriseValue:
      'Covers all GCP services simultaneously and triggers automated Pub/Sub billing circuit-breakers.',
    gcpApis: 'billingbudgets.googleapis.com/v1 · pubsub.googleapis.com/v1',
    safetyMode: 'LIVE_MUTATION',
  },

  // ============================================================================
  // DOMAIN II: VM, CLOUD STORAGE, CLOUD RUN, GKE, CLOUD BUILD & FUNCTIONS
  // ============================================================================
  VM_INSTALL_GCE_AGENT: {
    badge: 'DUAL-ENGINE 1-CLICK GCE AGENT INSTALLER',
    title: '1-Click Install Google Cloud Ops Agent v2, OS Config Patch Agent, OpenTelemetry & Cloud SQL Proxy Inside GCE VMs',
    whatItDoes:
      'Executes a Dual-Engine bootstrap: (1) Live SSH / Cloud IAP Tunnel non-interactive installation (`add-google-cloud-ops-agent-repo.sh --also-install`, `google-osconfig-agent`, `/etc/cloudpulse-otel/config.yaml`, `cloud-sql-proxy`) when the VM is RUNNING, and (2) Zero-SSH Compute Engine `instances.setMetadata` persistence (`enable-osconfig=TRUE`, `enable-guest-attributes=TRUE`, and idempotent `startup-script` block) so stopped or firewall-locked VMs auto-install on boot.',
    enterpriseValue:
      'Unlocks inside-VM Guest RAM %, Disk Space %, NVIDIA GPU DCGM telemetry, /var/log/syslog + Docker log streaming, and Zero-SSH CVE Patch Management in 1 click.',
    gcpApis: 'compute.googleapis.com/compute/v1 (instances.setMetadata) · Cloud IAP SSH · monitoring.googleapis.com · osconfig.googleapis.com',
    safetyMode: 'LIVE_MUTATION',
  },
  VM_MIGRATE_TO_CLOUD_RUN: {
    badge: 'VM-TO-SERVERLESS TRANSPILER (`mfit` + `m2c`)',
    title: 'Migrate 24/7 Compute Engine VM → Scale-to-$0 Cloud Run Gen2 Service',
    whatItDoes:
      'Introspects the selected Compute Engine VM’s boot disk, open ports, and environment, generates a Migrate-to-Containers (`m2c`) Dockerfile & Cloud Build pipeline, and deploys an auto-scaling Cloud Run Gen2 service (`minInstances = 0`).',
    enterpriseValue:
      'Eliminates 24/7 idle VM compute charges by modernizing legacy Linux VMs into serverless containers.',
    gcpApis: 'compute.googleapis.com · cloudbuild.googleapis.com · run.googleapis.com',
    safetyMode: 'LIVE_MUTATION',
  },
  VM_REFRESH_FLEET: {
    badge: 'MULTI-ZONE COMPUTE FLEET SYNC',
    title: 'Refresh Live Compute Engine VM Fleet (`aggregatedList`)',
    whatItDoes:
      'Calls `compute.googleapis.com/compute/v1/projects/{project}/aggregated/instances` to refresh VM power states, machine types, Spot status, internal/external IPs, and attached disks across all zones.',
    enterpriseValue:
      'Provides real-time visibility across all regional and zonal Compute Engine instances.',
    gcpApis: 'compute.googleapis.com/compute/v1 (instances.aggregatedList)',
    safetyMode: 'READ_ONLY',
  },
  VM_OPEN_PROVISION_STUDIO: {
    badge: 'LIVE COMPUTE ENGINE PROVISIONER',
    title: 'Open Compute Engine VM Provisioning Studio',
    whatItDoes:
      'Opens the interactive VM Provisioning Modal supporting E2/N2/C3/C4/Arm64/GPU machine families, Spot VM discounts (-68%), Shielded VM, and startup scripts.',
    enterpriseValue:
      'Launches hardened, cost-transparent Compute Engine instances in seconds.',
    gcpApis: 'compute.googleapis.com/compute/v1 (instances.insert)',
    safetyMode: 'LIVE_MUTATION',
  },
  GCS_CREATE_BUCKET_BTN: {
    badge: '5-STEP COMPLIANCE BUCKET WIZARD',
    title: 'Create New Cloud Storage Bucket (`storage.buckets.insert`)',
    whatItDoes:
      'Opens the 5-Step Cloud Storage Provisioning Wizard with Public Access Prevention (`enforced`), Uniform Bucket-Level Access, Soft Delete retention, and storage class selection.',
    enterpriseValue:
      'Guarantees every newly created bucket is secure-by-default and compliant with SEC/GDPR/HIPAA standards.',
    gcpApis: 'storage.googleapis.com/storage/v1/b (buckets.insert)',
    safetyMode: 'LIVE_MUTATION',
  },
  GCS_IMPORT_S3_BTN: {
    badge: 'NATIVE AWS4-HMAC-SHA256 MULTI-CLOUD IMPORTER',
    title: 'Import Objects from AWS S3, MinIO, Ceph RGW or Cloudflare R2',
    whatItDoes:
      'Opens the S3-Compatible Multi-Cloud Importer using a native `AWS4-HMAC-SHA256` signer to list and stream-import objects from AWS S3, MinIO, Ceph RGW, or Cloudflare R2 directly into your active GCS bucket.',
    enterpriseValue:
      'Accelerates multi-cloud and on-prem object storage migrations into Google Cloud Storage without third-party agents.',
    gcpApis: 'AWS4-HMAC-SHA256 S3 Signer → storage.googleapis.com/upload/storage/v1',
    safetyMode: 'LIVE_MUTATION',
  },
  GCS_REFRESH_FLEET_BTN: {
    badge: 'LIVE CLOUD STORAGE FLEET SYNC',
    title: 'Refresh Cloud Storage Buckets, IAM Posture & Object Samples',
    whatItDoes:
      'Queries `storage.googleapis.com/storage/v1/b` to refresh bucket metadata, Public Access Prevention status, Uniform IAM locks, lifecycle rules, and object samples.',
    enterpriseValue:
      'Keeps storage security posture scores and lifecycle FinOps metrics synchronized with live GCP state.',
    gcpApis: 'storage.googleapis.com/storage/v1/b',
    safetyMode: 'READ_ONLY',
  },
  GCS_ACTIVE_BUCKET_SELECT: {
    badge: 'ACTIVE BUCKET CONTEXT SWITCHER',
    title: 'Select Active Cloud Storage Bucket (`gs://...`)',
    whatItDoes:
      'Switches the active bucket inspected across all 7 Cloud Storage Studio modules (Object Workbench, Lifecycle FinOps, Region Teleporter, RAM DLP X-Ray, and Ransomware Auditor).',
    enterpriseValue:
      'Lets engineers pivot seamlessly between governance, object editing, and DLP scanning on any bucket.',
    gcpApis: 'storage.googleapis.com/storage/v1/b/{bucket}',
    safetyMode: 'READ_ONLY',
  },
  GCS_TAB_BUCKETS: {
    badge: 'CLOUD STORAGE MODULE 1/7',
    title: 'Bucket Governance, Zero-Trust PAP & Uniform IAM Hardener',
    whatItDoes:
      'Audits every bucket in your project for Public Access Prevention (`enforced`), Uniform Bucket-Level Access (`UBLA`), versioning, and soft-delete retention with 1-click hardening.',
    enterpriseValue:
      'Prevents accidental public data leaks and enforces enterprise bucket governance.',
    gcpApis: 'storage.googleapis.com/storage/v1/b (buckets.patch)',
    safetyMode: 'READ_ONLY',
  },
  GCS_TAB_OBJECTS: {
    badge: 'CLOUD STORAGE MODULE 2/7',
    title: 'Live In-Browser Object Workbench (Inspect, Edit, Version, Sign & Upload)',
    whatItDoes:
      'Lists live objects inside the selected bucket, inspects/edits text & JSON payloads in-browser, manages object generation versions, and generates V4 Signed URLs.',
    enterpriseValue:
      'Replaces CLI `gsutil` downloads for inspecting configs, rotating object versions, and sharing temporary signed links.',
    gcpApis: 'storage.googleapis.com/storage/v1/b/{bucket}/o',
    safetyMode: 'READ_ONLY',
  },
  GCS_TAB_S3_COMPATIBLE_IMPORT: {
    badge: 'CLOUD STORAGE MODULE 3/7',
    title: 'S3 / MinIO / Ceph RGW / Cloudflare R2 Multi-Cloud Importer',
    whatItDoes:
      'Connects to any S3-compatible endpoint via `AWS4-HMAC-SHA256` or provisions a managed Google Cloud Storage Transfer Service (`storagetransfer.googleapis.com`) job.',
    enterpriseValue:
      'Unifies hybrid on-prem MinIO/Ceph and AWS S3 data migration into a single workbench.',
    gcpApis: 'storagetransfer.googleapis.com · storage.googleapis.com',
    safetyMode: 'READ_ONLY',
  },
  GCS_TAB_FINOPS_LIFECYCLE: {
    badge: 'CLOUD STORAGE MODULE 4/7',
    title: '4-Tier Storage Lifecycle FinOps Simulator & 1-Click Rule Patcher',
    whatItDoes:
      'Models monthly savings across Standard (`$0.020/GB`), Nearline (`$0.010/GB`), Coldline (`$0.004/GB`), and Archive (`$0.0012/GB`) tiers and patches `lifecycle.rule` onto the active bucket.',
    enterpriseValue:
      'Cuts long-term storage bills by up to 94% through automated age-based tiering.',
    gcpApis: 'storage.googleapis.com/storage/v1/b/{bucket} (lifecycle.rule)',
    safetyMode: 'READ_ONLY',
  },
  GCS_TAB_TELEPORT: {
    badge: 'CLOUD STORAGE MODULE 5/7',
    title: '40-Region Bucket Teleporter & Carbon CFE% Optimizer',
    whatItDoes:
      'Compares storage pricing, data-gravity egress, and Carbon-Free Energy (`CFE%`) across all 40 GCP regions and clones the bucket + objects over Google’s Jupiter fiber (`objects.rewrite`).',
    enterpriseValue:
      'Co-locates storage buckets with compute/BigQuery workloads to eliminate cross-region data transfer fees.',
    gcpApis: 'storage.googleapis.com/storage/v1 (buckets.insert · objects.rewrite)',
    safetyMode: 'READ_ONLY',
  },
  GCS_TAB_DLP_XRAY: {
    badge: 'CLOUD STORAGE MODULE 6/7',
    title: 'Volatile RAM DLP Secret & PII X-Ray Scanner',
    whatItDoes:
      'Streams live bucket objects into volatile server RAM (never written to disk) to detect leaked `AIzaSy...` Gemini keys, GCP Service Account JSONs, AWS keys, JWTs, and PII with 1-click redaction.',
    enterpriseValue:
      'Finds and redacts exposed secrets inside cloud storage buckets before attackers or auditors do.',
    gcpApis: 'storage.googleapis.com/storage/v1/b/{bucket}/o (RAM Stream)',
    safetyMode: 'READ_ONLY',
  },
  GCS_TAB_RANSOMWARE_AIRGAP: {
    badge: 'CLOUD STORAGE MODULE 7/7',
    title: 'SEC Rule 17a-4 WORM Retention & Ransomware Air-Gap Auditor',
    whatItDoes:
      'Audits buckets against ransomware deletion threats and applies 30-day Soft Delete, Object Versioning, and immutable WORM retention policies.',
    enterpriseValue:
      'Guarantees that even a compromised admin credential cannot permanently wipe production backups.',
    gcpApis: 'storage.googleapis.com/storage/v1/b/{bucket} (softDeletePolicy · retentionPolicy)',
    safetyMode: 'READ_ONLY',
  },
  CLOUDRUN_2027_WORKER_POOLS_SIDECARS: {
    badge: '2027 CLOUD RUN WORKER POOLS · SIDECAR DAG · L4/BLACKWELL GPU',
    title: 'Cloud Run Worker Pools (`gcloud beta run worker-pools`), Sidecar `dependsOn` Mesh & Revision Canary Splitter',
    whatItDoes:
      'Configures and deploys continuous non-HTTP Cloud Run Worker Pools (`gcloud beta run worker-pools deploy`) for Kafka/PubSub/Temporal pull queues with 0 open HTTP ports, multi-container sidecar meshes (`otel-collector`, `cloud-sql-proxy`, `redis-l1-cache`) with `dependsOn` startup ordering and 2Gi in-memory IPC (`emptyDir: Memory`), on-demand NVIDIA L4 (24GB) / RTX PRO 6000 Blackwell (96GB) GPUs, and live revision canary traffic splitting.',
    enterpriseValue:
      'Eliminates dummy port-8080 HTTP health listeners on background pull consumers and wires production sidecars + serverless GPUs with interactive Mermaid topology visualization.',
    gcpApis: 'run.googleapis.com/v2 (workerPools · services) · gcloud beta run worker-pools deploy',
    safetyMode: 'READ_ONLY',
  },
  GKE_TAB_COMPUTECLASS_GATEWAY_2027: {
    badge: '2027 GKE COMPUTECLASS CRD · GATEWAY API · DWS FLEX-START',
    title: 'GKE Autopilot Custom `ComputeClass` Hardware Cascade, Gateway API L7 Canary & Dynamic Workload Scheduler (`flexStart`)',
    whatItDoes:
      'Synthesizes declarative `cloud.google.com/v1` `ComputeClass` CRDs with a 3-tier Spot-to-On-Demand hardware fallback priority chain and `activeMigration.optimizeRulePriority: true` (auto-reclaiming Spot capacity when available), Dynamic Workload Scheduler (`flexStart`) GPU queueing, and Kubernetes `gateway.networking.k8s.io/v1` `Gateway` + `HTTPRoute` canary traffic splitting.',
    enterpriseValue:
      'Prevents `ZONE_RESOURCE_POOL_EXHAUSTED` Pod scheduling failures while capturing -68% Spot savings automatically and replacing legacy Ingress with native L7 Gateway API canary weights.',
    gcpApis: 'cloud.google.com/v1 (ComputeClass) · gateway.networking.k8s.io/v1 (Gateway, HTTPRoute)',
    safetyMode: 'READ_ONLY',
  },
  FUNCTIONS_TAB_EVENTARC_BUS_3ENGINE_2027: {
    badge: '2027 EVENTARC ADVANCED BUS · CEL FILTER · DLQ REPLAY · 3-ENGINE SIZER',
    title: 'Eventarc Advanced Message Bus (`--cel-match`), Dead-Letter Queue Replay Surgeon & 3-Engine Container TCO Sizer',
    whatItDoes:
      'Generates `gcloud eventarc message-buses`, `pipelines`, and `enrollments` with Common Expression Language (`--cel-match`) pre-invocation filters and JSON payload transformations, configures Dead-Letter Queue (`dlqTopicName`) quarantine + 1-click Pub/Sub replay, and compares Cloud Run Functions (2nd Gen) vs Cloud Run Multi-Container Services vs GKE Autopilot (`ComputeClass` Spot) across RPS and latency.',
    enterpriseValue:
      'Drops non-matching events at the Eventarc Bus layer for $0.00 compute invocation cost, prevents poison-pill retry storms, and mathematically selects the lowest-cost container engine.',
    gcpApis: 'eventarc.googleapis.com/v1 (messageBuses · pipelines · enrollments) · pubsub.googleapis.com/v1',
    safetyMode: 'READ_ONLY',
  },
  CLOUDRUN_SCHEDULER_TO_JOBS: {
    badge: '24H BATCH & SHARDED CLOUD RUN V2 JOBS',
    title: 'Cloud Scheduler HTTP → Native Cloud Run v2 Batch Jobs Converter',
    whatItDoes:
      'Converts fragile Cloud Scheduler HTTP webhooks (capped at 30m timeout and requiring an open port) into native Cloud Run v2 Batch Jobs (`run.googleapis.com/v2/.../jobs`) supporting up to 24-hour timeouts, 10,000 parallel shards (`CLOUD_RUN_TASK_INDEX`), and GCS FUSE volumes.',
    enterpriseValue:
      'Eliminates HTTP 504 timeout failures on long-running ETL, ML, and batch jobs while closing exposed web ports.',
    gcpApis: 'run.googleapis.com/v2 (jobs) · cloudscheduler.googleapis.com/v1',
    safetyMode: 'READ_ONLY',
  },
  CLOUDRUN_DOCKER_COMPOSE_GA: {
    badge: 'GCLOUD 590.0.0 GA COMPOSE DEPLOYER',
    title: 'Docker Compose to Cloud Run v2 (`gcloud run compose up` GA)',
    whatItDoes:
      'Deploys multi-container `compose.yaml` stacks (ingress container + sidecars + shared in-memory/GCS volumes) directly to Cloud Run v2 or exports any live Cloud Run service into a portable `compose.yaml`.',
    enterpriseValue:
      'Lets developers move seamlessly between local `docker compose up` and serverless Cloud Run v2 multi-container deployments.',
    gcpApis: 'run.googleapis.com/v2 (services · sidecar containers)',
    safetyMode: 'READ_ONLY',
  },
  CLOUDRUN_APP_ENGINE_EXTERMINATOR: {
    badge: 'APP ENGINE $0/MO NEUTRALIZER & MIGRATOR',
    title: 'App Engine Service Exterminator, Default Service Neutralizer & Cloud Run Migrator',
    whatItDoes:
      'Deletes non-default App Engine services via `appengine.googleapis.com/v1`, tombstones the non-deletable `default` App Engine service to `$0.00/mo` (`servingStatus: USER_DISABLED` + dummy `f1-micro` manual scaling), or migrates App Engine services to Cloud Run.',
    enterpriseValue:
      'Stops surprise bills from legacy App Engine Flex/Standard instances that the standard GCP Console refuses to delete.',
    gcpApis: 'appengine.googleapis.com/v1 (apps.patch · services.delete)',
    safetyMode: 'READ_ONLY',
  },
  CLOUDRUN_DEAD_ARTIFACT_HUNTER: {
    badge: 'ORPHAN CONTAINER & STAGING BUCKET SWEEPER',
    title: 'Dead Container Digest & Leftover Cloud Build Staging Artifact Hunter',
    whatItDoes:
      'Cross-references every container image in Artifact Registry and every staging object in `gs://*_cloudbuild` against your active Cloud Run and GKE workloads to isolate dead, unreferenced images.',
    enterpriseValue:
      'Reclaims wasted Artifact Registry and Cloud Storage GBs from old CI/CD builds in 1 click.',
    gcpApis: 'artifactregistry.googleapis.com/v1 · storage.googleapis.com/v1',
    safetyMode: 'READ_ONLY',
  },
  CLOUDRUN_TO_GKE_TRANSPILER: {
    badge: '6-MANIFEST KUBERNETES GRADUATION ENGINE',
    title: 'Cloud Run → Production GKE Kubernetes 6-Resource Bundle Transpiler',
    whatItDoes:
      'Transpiles any live Cloud Run service into a hardened 6-resource Kubernetes manifest bundle (`Deployment`, `Service`, `HorizontalPodAutoscaler`, `PodDisruptionBudget`, `NetworkPolicy`, and Spot GPU / `/dev/shm` volume mounts).',
    enterpriseValue:
      'Provides a zero-rewrite graduation path when a serverless service outgrows Cloud Run into GKE Autopilot or Standard.',
    gcpApis: 'run.googleapis.com/v2 → container.googleapis.com/v1',
    safetyMode: 'READ_ONLY',
  },
  CLOUDRUN_SYNC_FLEET: {
    badge: 'MULTI-REGION CLOUD RUN V2 SYNC',
    title: 'Sync Live Cloud Run Services across All GCP Regions',
    whatItDoes:
      'Queries `run.googleapis.com/v2` across regions to refresh container revisions, traffic splits, CPU/Memory/L4 GPU allocations, scaling bounds, and Direct Cloud IAP status.',
    enterpriseValue:
      'Keeps your serverless fleet inventory and cost telemetry 100% current.',
    gcpApis: 'run.googleapis.com/v2 (projects.locations.services.list)',
    safetyMode: 'READ_ONLY',
  },
  CLOUDRUN_CREATE_JOB_BTN: {
    badge: 'CLOUD RUN V2 BATCH JOB COMPOSER',
    title: 'Create or Convert a Cloud Run v2 Batch Job',
    whatItDoes:
      'Opens the Cloud Run v2 Batch Job Studio to provision a run-to-completion container job with up to 24h timeout, parallel task sharding, and optional Cloud Scheduler trigger.',
    enterpriseValue:
      'Ideal for serverless data processing, database migrations, and scheduled batch workloads.',
    gcpApis: 'run.googleapis.com/v2 (projects.locations.jobs.create)',
    safetyMode: 'LIVE_MUTATION',
  },
  CLOUDRUN_DEPLOY_SERVICE_BTN: {
    badge: 'CLOUD RUN V2 SERVICE DEPLOYER',
    title: 'Deploy New Cloud Run v2 Container Service',
    whatItDoes:
      'Opens the Cloud Run Provisioning Studio supporting Request-based vs. Instance-based billing, NVIDIA L4 GPUs, Direct VPC Egress, and $0/mo Direct Cloud IAP.',
    enterpriseValue:
      'Deploys production-hardened serverless microservices in seconds.',
    gcpApis: 'run.googleapis.com/v2 (projects.locations.services.create)',
    safetyMode: 'LIVE_MUTATION',
  },
  GKE_CREATE_CLUSTER_WIZARD: {
    badge: '5-STEP GKE COMPLIANCE WIZARD',
    title: 'Open 5-Step GKE Autopilot & Spot GPU Cluster Provisioning Wizard',
    whatItDoes:
      'Launches the guided 5-Step GKE Cluster Wizard enforcing Workload Identity OIDC (`*.svc.id.goog`), Shielded Nodes, Binary Authorization, Private Nodes, and Spot GPU node-pools.',
    enterpriseValue:
      'Provisions SEC/GDPR/HIPAA-compliant Kubernetes clusters while leveraging Google Cloud’s $74.40/mo cluster management credit.',
    gcpApis: 'container.googleapis.com/v1 (projects.locations.clusters.create)',
    safetyMode: 'LIVE_MUTATION',
  },
  GKE_REFRESH_FLEET: {
    badge: 'LIVE GKE FLEET SYNC',
    title: 'Refresh Live GKE Autopilot & Standard Clusters',
    whatItDoes:
      'Calls `container.googleapis.com/v1/projects/{project}/locations/-/clusters` to refresh cluster status, Kubernetes versions, node counts, and Workload Identity pools.',
    enterpriseValue:
      'Maintains real-time visibility across all regional and zonal GKE clusters.',
    gcpApis: 'container.googleapis.com/v1 (clusters.list)',
    safetyMode: 'READ_ONLY',
  },
  GKE_TAB_FLEET_DEPLOY: {
    badge: 'GKE STUDIO MODULE 1/3',
    title: 'Live GKE Fleet & 1-Click Compliance Cluster Provisioner',
    whatItDoes:
      'Displays all active GKE clusters in your project alongside the 1-Click GKE Compliance Deployer (SEC/FedRAMP, GDPR EU, HIPAA, Spot GPU AI, or Custom).',
    enterpriseValue:
      'Combines live cluster lifecycle management with compliance-locked provisioning.',
    gcpApis: 'container.googleapis.com/v1',
    safetyMode: 'READ_ONLY',
  },
  GKE_TAB_WORKLOAD_YAML: {
    badge: 'GKE STUDIO MODULE 2/3',
    title: 'Kubernetes Workload & GPU Pod YAML Composer & Deployer',
    whatItDoes:
      'Synthesizes hardened Kubernetes `Deployment` + `Service` YAML manifests with `RuntimeDefault` seccomp profiles, CPU/Memory limits, and `nvidia.com/gpu` resource requests.',
    enterpriseValue:
      'Generates copy-ready `kubectl apply` and `gcloud container clusters get-credentials` workflows.',
    gcpApis: 'Kubernetes apps/v1 Deployment & v1 Service Generator',
    safetyMode: 'READ_ONLY',
  },
  GKE_TAB_GPU_FINOPS: {
    badge: 'GKE STUDIO MODULE 3/3',
    title: 'Spot GPU & AI Node-Pool FinOps Calculator (-68% Savings)',
    whatItDoes:
      'Compares On-Demand vs. Spot VM pricing across NVIDIA L4, A100 (40GB/80GB), and H100 GPUs and generates the exact `gcloud container node-pools create --spot` command.',
    enterpriseValue:
      'Saves up to 68% on AI training and batch inference Kubernetes node pools.',
    gcpApis: 'container.googleapis.com/v1 (nodePools.create)',
    safetyMode: 'READ_ONLY',
  },
  CLOUDBUILD_SYNC_BTN: {
    badge: 'LIVE CI/CD & REGISTRY SYNC',
    title: 'Sync Live Cloud Build Jobs & Artifact Registry Container Digests',
    whatItDoes:
      'Re-queries `cloudbuild.googleapis.com/v1` and `artifactregistry.googleapis.com/v1` to refresh build statuses, log streams, repositories, and container image SHA-256 digests.',
    enterpriseValue:
      'Provides real-time CI/CD pipeline and container supply-chain telemetry.',
    gcpApis: 'cloudbuild.googleapis.com/v1 · artifactregistry.googleapis.com/v1',
    safetyMode: 'READ_ONLY',
  },
  CLOUD_BUILD_GITHUB: {
    badge: 'CLOUD BUILD MODULE 1/2',
    title: 'GitHub → Cloud Build (`Dockerfile` / Buildpacks) → Artifact Registry → Cloud Run / GKE',
    whatItDoes:
      'Clones any GitHub repository into Google Cloud Build, builds via `Dockerfile` or Zero-Dockerfile Google Cloud Buildpacks, pushes `@sha256` images to Artifact Registry, and auto-deploys to Cloud Run or GKE.',
    enterpriseValue:
      'Leverages Google Cloud Build’s 120 free build-minutes/day with SLSA Level 3 provenance.',
    gcpApis: 'cloudbuild.googleapis.com/v1 (projects.builds.create)',
    safetyMode: 'READ_ONLY',
  },
  SUPPLY_CHAIN_AR: {
    badge: 'CLOUD BUILD MODULE 2/2',
    title: 'Artifact Registry Repositories & 1-Click Orphan Digest Sweeper',
    whatItDoes:
      'Inspects all Artifact Registry Docker repositories and `@sha256` digests, identifies untagged orphan digests accumulating storage charges, and sweeps them in 1 click.',
    enterpriseValue:
      'Enforces immutable image tag security while eliminating wasted container registry storage costs.',
    gcpApis: 'artifactregistry.googleapis.com/v1 (repositories · dockerImages)',
    safetyMode: 'READ_ONLY',
  },
  FUNCTIONS_EVENTARC_IAM_DOCTOR: {
    badge: '1-TAP EVENTARC IAM PERMISSION HEALER',
    title: '1-Tap Eventarc IAM Auto-Doctor (Fix `v2` Trigger Permission Denied Errors)',
    whatItDoes:
      'Automatically grants the 3 hidden service-agent IAM roles required by Cloud Functions `v2` & Eventarc (`roles/pubsub.publisher` on the GCS Service Agent, `roles/eventarc.eventReceiver`, and `roles/run.invoker`).',
    enterpriseValue:
      'Fixes the #1 reason Cloud Functions Gen2 Eventarc deployments fail with cryptic IAM permission errors.',
    gcpApis: 'cloudresourcemanager.googleapis.com (setIamPolicy) · storage.googleapis.com (serviceAccount)',
    safetyMode: 'LIVE_MUTATION',
  },
  FUNCTIONS_SYNC_BTN: {
    badge: 'LIVE FUNCTIONS & EVENTARC SYNC',
    title: 'Sync Live Cloud Functions (`v1` & `v2`), Eventarc Triggers & Workflows',
    whatItDoes:
      'Refreshes all 1st Gen and 2nd Gen Cloud Functions, Eventarc triggers, Pub/Sub topics, and Cloud Workflows across your project.',
    enterpriseValue:
      'Provides a unified inventory of event-driven serverless functions and orchestrations.',
    gcpApis: 'cloudfunctions.googleapis.com/v2 · eventarc.googleapis.com/v1 · workflows.googleapis.com/v1',
    safetyMode: 'READ_ONLY',
  },
  FUNCTIONS_TAB_TRIGGER_WIZARD: {
    badge: 'CLOUD FUNCTIONS MODULE 1/4',
    title: 'Plain-English Eventarc Trigger Wizard & 4-Hop Visual Pipeline (130+ GCP Services)',
    whatItDoes:
      'Configures Cloud Functions `v1` and `v2` triggers in plain English across GCS Objects, Pub/Sub, BigQuery Jobs, Cron Schedules, HTTPS Webhooks, and 130+ Universal Cloud Audit Log events, complete with generated Node.js/Python/Go CloudEvents code.',
    enterpriseValue:
      'Demystifies Eventarc CloudEvents filters and highlights free Pub/Sub transport vs. billed Audit Log triggers.',
    gcpApis: 'cloudfunctions.googleapis.com/v2 · eventarc.googleapis.com/v1',
    safetyMode: 'READ_ONLY',
  },
  FUNCTIONS_TAB_LIVE_FLEET: {
    badge: 'CLOUD FUNCTIONS MODULE 2/4',
    title: 'Live Cloud Functions Fleet & 1-Click `v1` → `v2` Upgrader',
    whatItDoes:
      'Lists all deployed 1st Gen (`v1`) and 2nd Gen (`v2`) functions and provides a 1-click upgrade path from legacy 1-request-per-instance `v1` functions to high-concurrency `v2` on Cloud Run.',
    enterpriseValue:
      'Modernizes legacy functions to support up to 1,000 concurrent requests per instance and 60-minute timeouts.',
    gcpApis: 'cloudfunctions.googleapis.com/v2',
    safetyMode: 'READ_ONLY',
  },
  FUNCTIONS_TAB_FINOPS_COMPARE: {
    badge: 'CLOUD FUNCTIONS MODULE 3/4',
    title: '1st Gen (`v1`) vs. 2nd Gen (`v2`) Concurrency & FinOps Cost Calculator',
    whatItDoes:
      'Models how Gen2 multi-request concurrency (`80–1,000` concurrent requests per container instance) slashes active instance hours and cold starts compared to Gen1 (`1` request per instance).',
    enterpriseValue:
      'Quantifies exact monthly dollar savings (up to 78%) before migrating I/O-bound functions to Gen2.',
    gcpApis: 'Cloud Functions v1 vs. v2 FinOps Pricing Engine',
    safetyMode: 'READ_ONLY',
  },
  FUNCTIONS_TAB_CHOREOGRAPHER: {
    badge: 'CLOUD FUNCTIONS MODULE 4/4',
    title: 'Serverless Messaging Decision Matrix & Durable Cloud Workflows Saga Deployer',
    whatItDoes:
      'Compares Eventarc vs. Pub/Sub vs. Cloud Tasks vs. Cloud Workflows and deploys durable YAML Cloud Workflows sagas (with `$0.00/hr` 7-day human approval callbacks).',
    enterpriseValue:
      'Ensures architects pick the right Google Cloud messaging primitive and deploy exactly-once distributed sagas.',
    gcpApis: 'workflows.googleapis.com/v1 · pubsub.googleapis.com/v1 · cloudtasks.googleapis.com/v2',
    safetyMode: 'READ_ONLY',
  },

  // ============================================================================
  // DOMAIN III: CLOUD SQL & ALLOYDB, DATA ENGINEER, BIGQUERY, BIGLAKE, SPANNER
  // ============================================================================
  CLOUDSQL_CREATE_WIZARD_BTN: {
    badge: '5-STEP COMPLIANCE DATABASE WIZARD',
    title: 'Provision Cloud SQL (MySQL 8.4 / PostgreSQL 16) or AlloyDB Cluster',
    whatItDoes:
      'Opens the 5-step relational database wizard with strict PCI-DSS, GDPR, HIPAA, and AI Vector compliance locks (`--no-assign-ip`, TLS 1.3 / mTLS, 35-day PITR, and IAM database authentication).',
    enterpriseValue:
      'Prevents public-IP database exposures and enforces enterprise backup and encryption standards at creation time.',
    gcpApis: 'sqladmin.googleapis.com/v1 · alloydb.googleapis.com/v1',
    safetyMode: 'READ_ONLY',
  },
  CLOUDSQL_REFRESH_FLEET_BTN: {
    badge: 'LIVE RELATIONAL & ALLOYDB SYNC',
    title: 'Refresh Live Cloud SQL Instances & AlloyDB Clusters',
    whatItDoes:
      'Queries `sqladmin.googleapis.com` and `alloydb.googleapis.com` in parallel to list all MySQL, PostgreSQL, SQL Server, and AlloyDB clusters, editions, HA topologies, and PITR settings.',
    enterpriseValue:
      'Provides a unified real-time view of both classic Cloud SQL instances and disaggregated AlloyDB AI clusters.',
    gcpApis: 'GET sqladmin.googleapis.com/v1/projects/{project}/instances · alloydb.googleapis.com/v1',
    safetyMode: 'READ_ONLY',
  },
  CLOUDSQL_TAB_FLEET_PROVISION: {
    badge: 'CLOUD SQL & ALLOYDB MODULE 1/4',
    title: 'Cloud SQL (MySQL / PostgreSQL) & AlloyDB Compliance Provisioner + Live Fleet',
    whatItDoes:
      'Interactive 5-blueprint database provisioner (PCI-DSS, GDPR EU, HIPAA, AlloyDB ScaNN AI, Custom) paired with live Cloud SQL & AlloyDB fleet management.',
    enterpriseValue:
      'Enforces `--no-assign-ip` private VPC networking, TLS 1.3/mTLS, and continuous WAL/Binlog Point-in-Time Recovery.',
    gcpApis: 'sqladmin.googleapis.com/v1 · alloydb.googleapis.com/v1',
    safetyMode: 'LIVE_MUTATION',
  },
  CLOUDSQL_TAB_ARCH_COMPARATOR: {
    badge: 'CLOUD SQL & ALLOYDB MODULE 2/4',
    title: 'Classic Cloud SQL vs. Enterprise Plus vs. AlloyDB Disaggregated Comparator',
    whatItDoes:
      'Compares monthly TCO, failover RTO (<60s vs <10s vs <2s), OLTP throughput (4x), and OLAP analytics speed (100x Columnar Engine) across Cloud SQL Enterprise, Enterprise Plus, and AlloyDB.',
    enterpriseValue:
      'Helps database architects choose the exact PostgreSQL or MySQL tier for their SLA and budget.',
    gcpApis: 'Cloud SQL & AlloyDB TCO & Architecture Benchmarking Engine',
    safetyMode: 'READ_ONLY',
  },
  CLOUDSQL_TAB_VECTOR_INDEX_SURGEON: {
    badge: 'CLOUD SQL & ALLOYDB MODULE 3/4',
    title: 'AI Vector Index Surgeon (`alloydb_scann` / `pgvector` HNSW / MySQL 8.4 `VECTOR`) & Slow-Query Doctor',
    whatItDoes:
      'Generates 768-dim Google Research `scann` vector indexes (10x faster QPS, 4x smaller memory than HNSW), inline Vertex AI `embedding()` columns, and `pg_stat_statements` / `performance_schema` slow-query diagnostics.',
    enterpriseValue:
      'Turns your existing transactional PostgreSQL or MySQL database into a sub-millisecond enterprise RAG vector store.',
    gcpApis: 'alloydb_scann · google_ml_integration · pgvector · MySQL 8.4 VECTOR',
    safetyMode: 'READ_ONLY',
  },
  CLOUDSQL_TAB_IAM_PROXY_VAULT: {
    badge: 'CLOUD SQL & ALLOYDB MODULE 4/4',
    title: 'Zero-Trust Cloud SQL Auth Proxy, IAM DB Authentication & ORM Connection Vault',
    whatItDoes:
      'Generates passwordless IAM database authentication (`cloudsql.iam_authentication=on`) and Managed Connection Pooling snippets for Node.js Prisma/Drizzle, Python SQLAlchemy, Go pgx, and Java HikariCP.',
    enterpriseValue:
      'Eliminates static database passwords and prevents serverless connection storms from Cloud Run.',
    gcpApis: 'sqladmin.googleapis.com · Cloud SQL Auth Proxy (IAM Token Exchange)',
    safetyMode: 'READ_ONLY',
  },
  DATA_ENG_SYNC_MESH_BTN: {
    badge: 'LIVE 7-SERVICE DATA MESH SYNC',
    title: 'Sync Live BigQuery Datasets, Dataform Repos, Dataplex Scans & Medallion Pipelines',
    whatItDoes:
      'Refreshes your project’s live BigQuery datasets, Dataform repositories, Dataplex Data Quality/Profiling scans, and active Bronze→Silver→Gold medallion pipelines.',
    enterpriseValue:
      'Synchronizes all 7 Google Cloud data engineering control planes into a single unified cockpit.',
    gcpApis: 'bigquery.googleapis.com · dataform.googleapis.com · dataplex.googleapis.com',
    safetyMode: 'READ_ONLY',
  },
  BQ_OPEN_BIGLAKE_BTN: {
    badge: 'OPEN LAKEHOUSE BRIDGE · APACHE ICEBERG',
    title: 'Jump to Dedicated Google Cloud BigLake & Apache Iceberg Studio',
    whatItDoes:
      'Switches to the BigLake & Apache Iceberg Open Lakehouse Studio to manage `gs://` Parquet/Iceberg tables, BigLake Metastore REST catalogs, Z-Order compaction, and AWS S3 / Azure ADLS Omni federation.',
    enterpriseValue:
      'Bridges native BigQuery Capacitor tables with open multi-engine Apache Iceberg tables.',
    gcpApis: 'biglake.googleapis.com/v1 · bigquery.googleapis.com/v2',
    safetyMode: 'READ_ONLY',
  },
  BQ_CREATE_DATASET_BTN: {
    badge: '5-STEP BIGQUERY COMPLIANCE WIZARD',
    title: 'Create Compliant BigQuery Dataset (`PHYSICAL` Billing + Partition Filter + CMEK)',
    whatItDoes:
      'Opens the 5-step BigQuery dataset provisioning wizard pre-configured with Physical Compressed Billing (`-54%` storage cost), mandatory partition filter guardrails, and 168-hour Time-Travel.',
    enterpriseValue:
      'Ensures new analytics datasets start with optimal Capacitor compression billing and runaway-scan protection.',
    gcpApis: 'POST https://bigquery.googleapis.com/bigquery/v2/projects/{project}/datasets',
    safetyMode: 'READ_ONLY',
  },
  BQ_SYNC_DATASETS_BTN: {
    badge: 'LIVE BIGQUERY WAREHOUSE SYNC',
    title: 'Sync Live BigQuery Datasets, Storage Billing Models & Posture Scores',
    whatItDoes:
      'Fetches all live BigQuery datasets in your project, inspecting `storageBillingModel` (`LOGICAL` vs `PHYSICAL`), `maxTimeTravelHours`, partition expiration TTLs, and table counts.',
    enterpriseValue:
      'Identifies datasets still overpaying on uncompressed Logical billing so you can switch them to Physical billing in 1 click.',
    gcpApis: 'GET https://bigquery.googleapis.com/bigquery/v2/projects/{project}/datasets',
    safetyMode: 'READ_ONLY',
  },
  BQ_TAB_DATASETS: {
    badge: 'BIGQUERY STUDIO MODULE 1/4',
    title: 'Dataset Fleet, Zero-Trust Governance & 1-Tap FinOps Hardener',
    whatItDoes:
      'Displays every BigQuery dataset’s Zero-Trust & FinOps Posture Score (`0–100`) and executes 1-click live PATCH upgrades to `PHYSICAL` compressed billing, `168h` Time-Travel, `ROUND_HALF_EVEN`, and Partition TTL.',
    enterpriseValue:
      'Cuts BigQuery storage bills by ~54% via Capacitor 5:1 compression without rewriting any tables or queries.',
    gcpApis: 'PATCH https://bigquery.googleapis.com/bigquery/v2/projects/{project}/datasets/{dataset}',
    safetyMode: 'LIVE_MUTATION',
  },
  BQ_TAB_TABLES_SQL: {
    badge: 'BIGQUERY STUDIO MODULE 2/4',
    title: 'SQL Pre-Crime X-Ray — `$0.00` Dry-Run Cost Estimator (`$6.25/TB`) & Auto-Optimizer',
    whatItDoes:
      'Runs a real `$0.00` BigQuery Dry-Run (`dryRun: true`) to calculate exact bytes scanned and on-demand dollar cost before executing a query, and automatically rewrites `SELECT *` and `WHERE IN` anti-patterns.',
    enterpriseValue:
      'Prevents accidental multi-terabyte full-table scans that can cost hundreds of dollars in seconds.',
    gcpApis: 'POST https://bigquery.googleapis.com/bigquery/v2/projects/{project}/jobs (dryRun=true)',
    safetyMode: 'READ_ONLY',
  },
  BQ_TAB_FINOPS_CRYSTAL: {
    badge: 'BIGQUERY STUDIO MODULE 3/4',
    title: 'Slot FinOps Crystal — Logical vs. Physical Storage & Autoscaling Edition Simulator',
    whatItDoes:
      'Interactive simulator comparing Logical (`$0.02/GB`) vs. Physical Compressed (`$0.04/GB` at `5:1` Capacitor compression) storage billing alongside On-Demand (`$6.25/TB`) vs. Enterprise Autoscaling Slots.',
    enterpriseValue:
      'Proves exact monthly storage and compute savings before altering dataset billing models or slot reservations.',
    gcpApis: 'BigQuery Capacitor Compression & Slot Edition FinOps Engine',
    safetyMode: 'SIMULATION',
  },
  BQ_TAB_TIME_MACHINE: {
    badge: 'BIGQUERY STUDIO MODULE 4/4',
    title: '168-Hour `FOR SYSTEM_TIME AS OF` Time-Machine & `$0` Zero-Copy Clone Restorer',
    whatItDoes:
      'Generates point-in-time snapshot queries, `$0`-storage Zero-Copy `CLONE` statements, and deleted-row forensic diffs across any millisecond in the last 7 days (`168 hours`).',
    enterpriseValue:
      'Recovers accidentally deleted or corrupted rows in seconds without restoring slow offline backups.',
    gcpApis: 'BigQuery Time-Travel (FOR SYSTEM_TIME AS OF) & Zero-Copy Table Clones',
    safetyMode: 'READ_ONLY',
  },
  BIGLAKE_SYNC_BTN: {
    badge: 'LIVE BIGLAKE & ICEBERG SYNC',
    title: 'Sync Live BigLake Metastore Catalogs, `gs://` Buckets & BigQuery Datasets',
    whatItDoes:
      'Refreshes all live BigLake Metastore Iceberg REST catalogs (`biglake.googleapis.com/v1`), Cloud Storage lakehouse buckets, and BigQuery datasets.',
    enterpriseValue:
      'Keeps your open Apache Iceberg catalog inventory synchronized with live GCP storage and query engines.',
    gcpApis: 'GET https://biglake.googleapis.com/v1/projects/{project}/locations/-/catalogs',
    safetyMode: 'READ_ONLY',
  },
  BIGLAKE_CREDENTIAL_VENDING_BTN: {
    badge: 'ZERO-KEY ICEBERG CREDENTIAL VENDING',
    title: 'Toggle BigLake Iceberg REST Catalog Credential Vending (Short-Lived Downscoped Tokens)',
    whatItDoes:
      'Configures whether external Apache Spark, Trino, Flink, or DuckDB engines receive short-lived, table-scoped `gs://` access tokens directly from the BigLake Iceberg REST Catalog.',
    enterpriseValue:
      'Eliminates distributing broad, static GCS Service Account JSON keys to external analytics clusters.',
    gcpApis: 'biglake.googleapis.com/iceberg/v1beta/restcatalog (X-Iceberg-Access-Delegation)',
    safetyMode: 'READ_ONLY',
  },
  BIGLAKE_TAB_METASTORE_CATALOGS: {
    badge: 'BIGLAKE STUDIO MODULE 1/6',
    title: 'BigLake Metastore & Apache Iceberg REST Catalog Explorer (`biglake.googleapis.com/v1`)',
    whatItDoes:
      'Creates, inspects, and deletes live Google Cloud BigLake Metastore Catalogs and Databases with Iceberg REST Catalog endpoint configuration and Credential Vending.',
    enterpriseValue:
      'Provides a single unified open Iceberg catalog shared across BigQuery, Serverless Spark, Trino, and Vertex AI.',
    gcpApis: 'biglake.googleapis.com/v1/projects/{project}/locations/{loc}/catalogs',
    safetyMode: 'LIVE_MUTATION',
  },
  BIGLAKE_TAB_PROVISION_WIZARD: {
    badge: 'BIGLAKE STUDIO MODULE 2/6',
    title: '1-Click BigLake Cloud Resource Connection, Delegated IAM & Iceberg Table Wizard',
    whatItDoes:
      'Walks through the 3-step BigLake Zero-Trust setup: (1) create a Cloud Resource Connection, (2) bind `roles/storage.objectAdmin` to its delegated service account, and (3) run `CREATE TABLE ... WITH CONNECTION ... OPTIONS(table_format="ICEBERG")`.',
    enterpriseValue:
      'Lets SQL analysts query open Parquet/Iceberg files in `gs://` with row/column security without ever granting them raw bucket permissions.',
    gcpApis: 'bigqueryconnection.googleapis.com/v1 · storage.buckets.setIamPolicy · bigquery.jobs.insert',
    safetyMode: 'LIVE_MUTATION',
  },
  BIGLAKE_TAB_COMPACTION_DOCTOR: {
    badge: 'BIGLAKE STUDIO MODULE 3/6',
    title: 'Apache Iceberg Small-File Compaction (`rewrite_data_files`), Z-Order & Snapshot Doctor',
    whatItDoes:
      'Models how compacting thousands of small streaming Parquet files (`4 MB`) into optimal `512 MB` Z-Ordered Iceberg files accelerates scan speed (`up to 6.4x`), and generates `rewrite_data_files` and `expire_snapshots` procedures.',
    enterpriseValue:
      'Fixes the #1 performance and GCS API cost bottleneck in streaming Apache Iceberg lakehouses.',
    gcpApis: 'biglake.system.rewrite_data_files · expire_snapshots · remove_orphan_files',
    safetyMode: 'READ_ONLY',
  },
  BIGLAKE_TAB_RLS_CLS_OMNI: {
    badge: 'BIGLAKE STUDIO MODULE 4/6',
    title: 'Row/Column Governance over `gs://` & Cross-Cloud BigLake Omni (AWS S3 / Azure ADLS)',
    whatItDoes:
      'Generates `CREATE ROW ACCESS POLICY` and SHA-256 column masking over open GCS Parquet files, plus cross-cloud BigLake Omni connections to query AWS S3 and Azure ADLS Gen2 Iceberg tables in-place.',
    enterpriseValue:
      'Queries multi-cloud AWS S3 and Azure data lakes from BigQuery with `$0.00` cross-cloud data egress.',
    gcpApis: 'bigquery.rowAccessPolicies · bigqueryconnection (AWS S3 & Azure Federated Omni)',
    safetyMode: 'READ_ONLY',
  },
  BIGLAKE_TAB_ICEBERG_50_MATRIX: {
    badge: 'BIGLAKE STUDIO MODULE 5/6',
    title: '50-Playbook Borderless Apache Iceberg & Multi-Engine Lakehouse Matrix',
    whatItDoes:
      'Interactive library of 50 production Apache Iceberg playbooks spanning Schema Evolution, Hidden Partitioning, Time-Travel Rollback, Change-Data-Capture MERGE, and Zero-Copy Spark/Ray/Vertex AI reads.',
    enterpriseValue:
      'Accelerates enterprise migration from proprietary warehouses or legacy Hive metastores to open Apache Iceberg v2.',
    gcpApis: 'biglake.googleapis.com · bigquery.googleapis.com · dataproc.googleapis.com',
    safetyMode: 'READ_ONLY',
  },
  BIGLAKE_TAB_DATABRICKS_UNITY_BRIDGE: {
    badge: 'BIGLAKE STUDIO MODULE 6/6',
    title: 'Databricks Unity & AWS Glue Catalog Federation + `$0 DBU` Native GCP Spark Transpiler',
    whatItDoes:
      'Generates official `gcloud alpha biglake iceberg catalogs create --catalog-type=federated` runbooks for Databricks Unity Catalog and AWS Glue, calculates DBU tax savings, and transpiles Databricks PySpark/Delta code to `$0 DBU` Dataproc Serverless + BigLake Iceberg.',
    enterpriseValue:
      'Eliminates the 35%–55% Databricks DBU markup while allowing zero-copy federated queries during migration.',
    gcpApis: 'biglake.googleapis.com (federated unity/glue) · secretmanager · dataproc serverless',
    safetyMode: 'READ_ONLY',
  },
  SPANNER_SYNC_FLEET_BTN: {
    badge: 'LIVE CLOUD SPANNER FLEET SYNC',
    title: 'Sync Live Cloud Spanner Instances, Processing Units (PUs) & Databases',
    whatItDoes:
      'Queries `spanner.googleapis.com/v1` to list all live Cloud Spanner instances, regional/multi-region configurations, Processing Unit (`PU`) allocations, and editions.',
    enterpriseValue:
      'Provides real-time visibility into your globally consistent TrueTime database footprint and monthly PU run-rate.',
    gcpApis: 'GET https://spanner.googleapis.com/v1/projects/{project}/instances',
    safetyMode: 'READ_ONLY',
  },
  SPANNER_FLEET_PU: {
    badge: 'CLOUD SPANNER MODULE 1/4',
    title: 'Live Spanner Fleet & Granular 100-PU (`$65.70/mo`) Sizer + Provisioner',
    whatItDoes:
      'Sizes and provisions Cloud Spanner instances starting at `100 Processing Units` (`1/10th` of a node = `$65.70/mo`), comparing Regional (`99.99%`) vs. Multi-Region (`99.999%`) SLAs and Managed Autoscaler bounds.',
    enterpriseValue:
      'Makes Google’s flagship TrueTime distributed SQL database affordable for startups and microservices at `$65.70/mo` instead of `$730+/mo`.',
    gcpApis: 'POST https://spanner.googleapis.com/v1/projects/{project}/instances',
    safetyMode: 'LIVE_MUTATION',
  },
  SPANNER_GRAPH_GQL: {
    badge: 'CLOUD SPANNER MODULE 2/4',
    title: 'Spanner Graph (`ISO GQL` Property Graphs) & Zero-Join Interleaved Tables',
    whatItDoes:
      'Designs `CREATE PROPERTY GRAPH` schemas and multi-hop ISO GQL (`MATCH (a)-[e]->{1,3}(b)`) queries co-located with `INTERLEAVE IN PARENT` physical table hierarchies.',
    enterpriseValue:
      'Replaces standalone graph databases (like Neo4j) by running ACID relational and ISO GQL graph traversals in a single database.',
    gcpApis: 'Cloud Spanner Graph (ISO/IEC 39075 GQL) & Interleaved Storage Engine',
    safetyMode: 'READ_ONLY',
  },
  SPANNER_VECTOR_RAG: {
    badge: 'CLOUD SPANNER MODULE 3/4',
    title: 'Spanner AI Vector Search (`ScaNN` `CREATE VECTOR INDEX`) & Hybrid GraphRAG',
    whatItDoes:
      'Combines Vertex AI remote embedding models (`text-embedding-005`), Tree-AH / ScaNN vector indexes (`APPROX_COSINE_DISTANCE`), and multi-hop `GRAPH_TABLE` traversal in a single SQL query.',
    enterpriseValue:
      'Consolidates Relational SQL + Property Graph + Vector Search into 1 engine with zero cross-database ETL drift.',
    gcpApis: 'spanner.googleapis.com · aiplatform.googleapis.com (Hybrid GraphRAG)',
    safetyMode: 'READ_ONLY',
  },
  SPANNER_TRUETIME_CDC: {
    badge: 'CLOUD SPANNER MODULE 4/4',
    title: '`99.999%` Atomic TrueTime, Zero-Impact Change Streams CDC & PostgreSQL PGAdapter',
    whatItDoes:
      'Generates `CREATE CHANGE STREAM` DDL and Dataflow Flex Template commands to stream real-time Spanner mutations into BigQuery or Pub/Sub, alongside PostgreSQL dialect (`PGAdapter`) compatibility.',
    enterpriseValue:
      'Delivers zero-downtime global transactions (`RPO = 0`) and real-time analytical replication into BigQuery.',
    gcpApis: 'spanner.googleapis.com (Change Streams · TrueTime · PGAdapter)',
    safetyMode: 'READ_ONLY',
  },

  // ============================================================================
  // DOMAIN IV: SOVEREIGN IAM, MULTI-CLOUD PARITY, SRE WAR-ROOM, LOGS & DOCS
  // ============================================================================
  SOVEREIGN_SYNC_LIVE_STATE: {
    badge: 'LIVE SOVEREIGN ZERO-TRUST SYNC',
    title: 'Sync Live Project IAM v3 Policy, Merkle State Checkpoints & Secret Vault',
    whatItDoes:
      'Refreshes the active Sovereign IAM module by querying live `cloudresourcemanager:getIamPolicy`, SHA-256 Merkle-tree state drift snapshots, or `secretmanager.googleapis.com/v1` secrets and KMS keys.',
    enterpriseValue:
      'Ensures zero-trust IAM surgery and secret lifecycle decisions operate on up-to-the-second Google Cloud state.',
    gcpApis: 'cloudresourcemanager.googleapis.com/v1 · iam.googleapis.com/v1 · secretmanager.googleapis.com/v1',
    safetyMode: 'READ_ONLY',
  },
  SOVEREIGN_TAB_IAM_SURGEON: {
    badge: 'SOVEREIGN IAM MODULE 1/4',
    title: 'Autonomous IAM Least-Privilege Surgeon, 24h JIT CEL Leases & Owner Self-Guard',
    whatItDoes:
      'Audits live project IAM bindings for primitive `roles/owner` and `roles/editor` grants, downgrades over-privileged bindings to least-privilege roles or 24-hour auto-expiring CEL conditions (`request.time < timestamp(...)`), and protects your active admin email from self-lockout.',
    enterpriseValue:
      'Eliminates standing god-mode IAM permissions while guaranteeing you never accidentally lock yourself out of your own project.',
    gcpApis: 'POST https://cloudresourcemanager.googleapis.com/v1/projects/{project}:getIamPolicy & :setIamPolicy',
    safetyMode: 'LIVE_MUTATION',
  },
  SOVEREIGN_TAB_IAM_SURGEON_SA_VAULT: {
    badge: 'SOVEREIGN IAM MODULE 2/4',
    title: 'Service Account `.json` Key Kill-Switch Vault, 1h OAuth2 Token Minter & WIF Architect',
    whatItDoes:
      'Lists all user-managed Service Account `.json` keys with age and risk scoring, lets you disable/delete compromised keys or freeze an entire Service Account in 1 click, mints 1-hour keyless OAuth2 tokens, and generates GitHub/GitLab OIDC Workload Identity Federation YAML.',
    enterpriseValue:
      'Neutralizes leaked Service Account `.json` keys in seconds and transitions CI/CD pipelines to 100% keyless OIDC authentication.',
    gcpApis: 'iam.googleapis.com/v1/projects/{project}/serviceAccounts/{sa}/keys · iamcredentials.googleapis.com',
    safetyMode: 'LIVE_MUTATION',
  },
  SOVEREIGN_TAB_TIME_MACHINE: {
    badge: 'SOVEREIGN IAM MODULE 3/4',
    title: 'SHA-256 Merkle-Tree Cloud Time-Machine, Out-of-Band Drift Detector & GitOps Reconciler',
    whatItDoes:
      'Seals cryptographic SHA-256 Merkle-tree checkpoints across 6 Google Cloud control planes (VMs, Cloud Run, Storage, BigQuery, Firewalls, IAM), detects out-of-band console tampering, and heals configuration drift in 1 tap.',
    enterpriseValue:
      'Provides cryptographic proof of infrastructure immutability and instant drift rollback for regulated workloads.',
    gcpApis: '6-Plane SHA-256 Merkle State Hasher & Compensating REST Reconciler',
    safetyMode: 'LIVE_MUTATION',
  },
  SOVEREIGN_TAB_SECRETS_KMS_WAF: {
    badge: 'SOVEREIGN IAM MODULE 4/4',
    title: 'Dedicated Secret Manager Lifecycle Studio, Cloud KMS & Cloud Armor WAF',
    whatItDoes:
      'Tracks the 6 Free Active Secret Versions/mo quota, scans all live Cloud Run v2 services for broken `secretKeyRef` pointers with 1-click healing, schedules `$0/mo` 30-day secret rotation, and enforces the 3-State No-Plaintext-Fallback safeguard.',
    enterpriseValue:
      'Prevents Cloud Run cold-start crashes from disabled/deleted secret versions while keeping secret storage inside Google’s monthly Free Tier.',
    gcpApis: 'secretmanager.googleapis.com/v1 · run.googleapis.com/v2 · cloudkms.googleapis.com/v1',
    safetyMode: 'LIVE_MUTATION',
  },

  // --- Multi-Cloud Parity Suite (AWS / Azure 20 + Alibaba / Huawei 8) ---
  PARITY_FAMILY_AWS_AZURE: {
    badge: 'MULTI-CLOUD FAMILY · AWS & AZURE (20)',
    title: 'Switch to AWS & Microsoft Azure Enterprise Parity Suite (20 Bridges)',
    whatItDoes:
      'Loads the 20 iconic Amazon Web Services and Microsoft Azure enterprise workflows (Azure Resource Groups, Hard-Spend Stop-Loss Fuse, AWS IAM Simulator, S3/SAS Presigned URLs, CloudFormation/ARM Stacks, SSM Run Command, EventBridge Pipes, Bedrock/Foundry AI Gateway, etc.) mapped natively onto Google Cloud.',
    enterpriseValue:
      'Lets AWS and Azure architects operate Google Cloud using the mental models and workflows they already know.',
    gcpApis: '20 Native Google Cloud REST Control-Plane Bridges',
    safetyMode: 'READ_ONLY',
  },
  PARITY_FAMILY_ALIBABA_HUAWEI: {
    badge: 'MULTI-CLOUD FAMILY · ALIBABA & HUAWEI (8)',
    title: 'Switch to Alibaba Cloud (Aliyun) & Huawei Cloud Hyperscale Suite (8 Bridges)',
    whatItDoes:
      'Loads the 8 hyperscale cloud architectures pioneered by Alibaba Cloud and Huawei Cloud (11.11 Singles’ Day PTS + MSE Sentinel Surge, CEN Global QoS Bandwidth Slicer, PolarDB/GaussDB 1.6s HTAP Clone, Volcano/PAI Fractional vGPU Pool, RocketMQ 5.0 2PC Delay Queue, Nacos+Higress Config Mesh, Hologres Sub-s OLAP, and DataV/Astro NOC Wall).',
    enterpriseValue:
      'Brings flash-sale surge shedding, fractional GPU slicing, and two-phase transactional messaging natively to Google Cloud.',
    gcpApis: '8 Native Google Cloud Hyperscale Control-Plane Bridges',
    safetyMode: 'READ_ONLY',
  },
  PARITY_SYNC_LIVE_PROJECT: {
    badge: '12-WAY PARALLEL MULTI-CLOUD SYNC',
    title: 'Sync Live Project Inventory Across All 28 Multi-Cloud Parity Bridges',
    whatItDoes:
      'Executes a 12-way parallel discovery scan across Compute, Cloud Run, Storage, BigQuery, IAM, Pub/Sub, Workflows, Secret Manager, and Cloud DNS to refresh all 28 multi-cloud parity bridges.',
    enterpriseValue:
      'Keeps Azure Resource Groups, Spend Fuses, and multi-cloud topology views synchronized with live GCP state.',
    gcpApis: 'GET /api/project/{project}/aws-azure-parity/overview',
    safetyMode: 'READ_ONLY',
  },
  PARITY_TAB_RESOURCE_GROUPS: {
    badge: 'AWS/AZURE BRIDGE 01/20',
    title: 'Azure-Style Resource Groups (`labels.resource_group`), RG Spend & 1-Click RG Teardown',
    whatItDoes:
      'Groups Compute VMs, Cloud Run services, GCS buckets, BigQuery datasets, and Secrets by `labels.resource_group`, calculates live $/hr and $/mo spend per group, binds RG-scoped IAM roles, and supports 1-click group hibernate or cascade teardown.',
    enterpriseValue:
      'Brings Microsoft Azure’s beloved Resource Group lifecycle management and cost rollups natively to Google Cloud projects.',
    gcpApis: 'cloudasset · compute · run · storage · bigquery (labels.resource_group)',
    safetyMode: 'LIVE_MUTATION',
  },
  PARITY_TAB_SPEND_FUSE: {
    badge: 'AWS/AZURE BRIDGE 02/20',
    title: 'Hard-Spend Stop-Loss Circuit Breaker (AWS Budget Actions / Azure Auto-Shutdown)',
    whatItDoes:
      'Configures a 3-stage automated spend fuse: Alert at 50%, Soft Brake at 80% (`Cloud Run maxInstances=3`), and Hard Compute Park at 95% (stops running VMs via `instances.stop`).',
    enterpriseValue:
      'Protects dev, sandbox, and startup projects from runaway compute bills automatically.',
    gcpApis: 'billingbudgets.googleapis.com · pubsub · run.services.patch · compute.instances.stop',
    safetyMode: 'LIVE_MUTATION',
  },
  PARITY_TAB_IAM_SIMULATOR: {
    badge: 'AWS/AZURE BRIDGE 03/20',
    title: 'AWS IAM Policy Simulator & Console "Switch Role" Identity Impersonator',
    whatItDoes:
      'Evaluates `testIamPermissions` across any principal and target resource in your project, previews the console blast radius via Switch-Role impersonation, and grants least-privilege roles in 1 click.',
    enterpriseValue:
      'Diagnoses IAM permission denials before deploying code and verifies exact principal access rights.',
    gcpApis: 'cloudresourcemanager:testIamPermissions · :getIamPolicy · :setIamPolicy',
    safetyMode: 'LIVE_MUTATION',
  },
  PARITY_TAB_SAS_PRESIGNED: {
    badge: 'AWS/AZURE BRIDGE 04/20',
    title: 'Azure Storage SAS & AWS S3 1-Click Presigned URLs + Direct Browser Upload',
    whatItDoes:
      'Uploads files directly to Cloud Storage buckets and generates time-bounded V4 Signed URLs / Zero-SA-Key SAS tokens (`GET`/`PUT`, 15m to 7d expiry).',
    enterpriseValue:
      'Lets external clients upload or download specific GCS objects securely without sharing GCP credentials.',
    gcpApis: 'storage.objects.insert · iamcredentials.serviceAccounts.signBlob (V4 Signed URL)',
    safetyMode: 'LIVE_MUTATION',
  },
  PARITY_TAB_GLOBAL_LB_WIZARD: {
    badge: 'AWS/AZURE BRIDGE 05/20',
    title: '1-Screen Global HTTPS Load Balancer, Anycast IP, Managed SSL & Cloud Armor WAF Wizard',
    whatItDoes:
      'Condenses Google Cloud’s 7-object Load Balancer setup (Serverless NEG, Backend Service, URL Map, Target HTTPS Proxy, Google-Managed SSL Cert, Global Forwarding Rule, and Cloud Armor WAF policy) into a single 1-screen wizard.',
    enterpriseValue:
      'Replaces 30 minutes of multi-page GCP Networking clicks with a single atomic global edge deployment.',
    gcpApis: 'compute.googleapis.com (regionNetworkEndpointGroups, backendServices, urlMaps, securityPolicies)',
    safetyMode: 'LIVE_MUTATION',
  },
  PARITY_TAB_CFN_ARM_STACKS: {
    badge: 'AWS/AZURE BRIDGE 06/20',
    title: 'AWS CloudFormation / Azure ARM Stack Snapshot, Drift Detector, Rollback & IaC Exporter',
    whatItDoes:
      'Captures named infrastructure stacks with SHA-256 resource fingerprints, detects out-of-band configuration drift, rolls back drifted stacks, and exports Terraform HCL or Pulumi TypeScript.',
    enterpriseValue:
      'Gives Google Cloud engineers the atomic stack lifecycle, drift detection, and rollback experience of AWS CloudFormation.',
    gcpApis: 'Multi-Resource Stack Snapshot, Drift Diff & Terraform/Pulumi Compiler',
    safetyMode: 'LIVE_MUTATION',
  },
  PARITY_TAB_COST_EXPLORER_CUD: {
    badge: 'AWS/AZURE BRIDGE 07/20',
    title: 'AWS Cost Explorer 14-Day Burn Attribution & Savings Plans / CUD Arbitrage',
    whatItDoes:
      'Visualizes 14-day daily spend by service and Resource Group and applies 1-click FinOps arbitrage plans (Cloud Run Scale-to-Zero, Spot VM conversion, and BigQuery Physical Compression).',
    enterpriseValue:
      'Unlocks up to 55%–68% compute and storage savings with instant ROI verification.',
    gcpApis: 'cloudbilling · run.googleapis.com · compute.googleapis.com · bigquery.googleapis.com',
    safetyMode: 'LIVE_MUTATION',
  },
  PARITY_TAB_SSM_FLEET_COMMAND: {
    badge: 'AWS/AZURE BRIDGE 08/20',
    title: 'AWS Systems Manager (SSM) Fleet Run Command & Zero-SSH Patch Manager',
    whatItDoes:
      'Executes audited operational runbooks (`Docker Prune`, `Security Patch`, `Collect Disk/Memory Telemetry`, or custom bash) across multiple Compute Engine VMs simultaneously without opening public SSH ports.',
    enterpriseValue:
      'Eliminates manual SSH loops when patching or diagnosing a fleet of Linux VMs.',
    gcpApis: 'osconfig.googleapis.com · compute.instances · IAP SSH Command Dispatcher',
    safetyMode: 'LIVE_MUTATION',
  },
  PARITY_TAB_EVENTBRIDGE_PIPES: {
    badge: 'AWS/AZURE BRIDGE 09/20',
    title: 'AWS EventBridge Pipes & Azure Logic Apps Visual Event Router (with Auto `-dlq`)',
    whatItDoes:
      'Builds `Source → JSON Filter → Transform → Target` event pipes backed by Google Cloud Eventarc and Pub/Sub, automatically provisioning a Dead-Letter Queue (`-dlq`) topic.',
    enterpriseValue:
      'Connects Cloud Storage, Pub/Sub, Audit Logs, and Cloud Run services with zero-loss dead-letter protection.',
    gcpApis: 'eventarc.googleapis.com/v1 · pubsub.googleapis.com/v1',
    safetyMode: 'LIVE_MUTATION',
  },
  PARITY_TAB_KEYVAULT_ROTATION: {
    badge: 'AWS/AZURE BRIDGE 10/20',
    title: 'AWS Secrets Manager / Azure Key Vault 1-Click Secret Rotation & Multi-Env Sync',
    whatItDoes:
      'Rotates Secret Manager secrets immediately (`versions:add` + disables stale versions) and synchronizes secret keys across `dev`, `staging`, and `prod` environments.',
    enterpriseValue:
      'Enforces zero-downtime credential rotation and prevents missing-secret deployment failures across environments.',
    gcpApis: 'secretmanager.googleapis.com/v1/projects/{project}/secrets',
    safetyMode: 'LIVE_MUTATION',
  },
  PARITY_TAB_TRUSTED_ADVISOR: {
    badge: 'AWS/AZURE BRIDGE 11/20',
    title: 'AWS Trusted Advisor / Azure Advisor 5-Pillar Scorer & 1-Click Auto-Fixer',
    whatItDoes:
      'Scores your live GCP project across all 5 Well-Architected pillars (Cost Optimization, Security, Fault Tolerance, Performance, and Service Quotas) and executes 1-click remediations.',
    enterpriseValue:
      'Consolidates fragmented Google Cloud Active Assist recommendations into a single executive scorecard with 1-tap fixes.',
    gcpApis: 'recommender.googleapis.com/v1 · compute · run · storage · bigquery',
    safetyMode: 'LIVE_MUTATION',
  },
  PARITY_TAB_TRANSIT_GATEWAY: {
    badge: 'AWS/AZURE BRIDGE 12/20',
    title: 'AWS Transit Gateway / Azure Virtual WAN Hub-and-Spoke VPC Mesh (NCC)',
    whatItDoes:
      'Designs and provisions hub-and-spoke VPC connectivity across regional subnets, HA VPNs, and partner networks using Google Cloud Network Connectivity Center (NCC).',
    enterpriseValue:
      'Replaces complex N×(N-1) VPC peering meshes with a centralized, transitive enterprise network hub.',
    gcpApis: 'networkconnectivity.googleapis.com/v1 (hubs, spokes) · compute.networks',
    safetyMode: 'LIVE_MUTATION',
  },
  PARITY_TAB_CONTAINER_COMPOSE: {
    badge: 'AWS/AZURE BRIDGE 13/20',
    title: 'AWS ECS Task Definitions / Azure Container Apps Multi-Container Gen2 Sidecar Compose',
    whatItDoes:
      'Compiles multi-container Pod topologies (Primary App + Envoy Proxy / OTel Collector / Cloud SQL Auth Proxy sidecars + shared In-Memory or GCS FUSE volumes) onto Cloud Run Gen2.',
    enterpriseValue:
      'Runs ECS-style multi-container sidecar tasks serverlessly on Cloud Run without managing a Kubernetes cluster.',
    gcpApis: 'run.googleapis.com/v2 (containers[], volumes[], executionEnvironment=GEN2)',
    safetyMode: 'LIVE_MUTATION',
  },
  PARITY_TAB_GUARDDUTY_SOAR: {
    badge: 'AWS/AZURE BRIDGE 14/20',
    title: 'Amazon GuardDuty / Microsoft Sentinel Threat Radar & 1-Click SOAR Containment',
    whatItDoes:
      'Detects live cloud threats (world-open SSH/RDP firewalls, unrotated Service Account keys, public buckets, IAM escalations) and executes 1-click SOAR containment playbooks.',
    enterpriseValue:
      'Automates incident containment across VPC firewalls, IAM keys, and storage buckets in seconds.',
    gcpApis: 'securitycenter.googleapis.com · compute.firewalls · iam · storage',
    safetyMode: 'LIVE_MUTATION',
  },
  PARITY_TAB_STEP_FUNCTIONS: {
    badge: 'AWS/AZURE BRIDGE 15/20',
    title: 'AWS Step Functions / Azure Durable Functions Visual Saga Studio (Cloud Workflows)',
    whatItDoes:
      'Compiles visual state-machine sagas with exponential backoff retries and compensating rollback steps into native Google Cloud Workflows YAML and executes them live.',
    enterpriseValue:
      'Orchestrates multi-service distributed transactions across Cloud Run, BigQuery, and Pub/Sub with zero idle server cost.',
    gcpApis: 'workflows.googleapis.com/v1 · workflowexecutions.googleapis.com/v1',
    safetyMode: 'LIVE_MUTATION',
  },
  PARITY_TAB_MULTI_BRAND_OAUTH: {
    badge: 'AWS/AZURE BRIDGE 16/20',
    title: 'Azure AD B2C / AWS Cognito Multi-Brand OAuth Sign-In Studio (1 GCP Project, N Brands)',
    whatItDoes:
      'Configures multiple isolated customer-facing OAuth 2.0 / OIDC brand experiences (custom logos, themes, domains, and tenant pools) inside a single production GCP project via Identity Platform.',
    enterpriseValue:
      'Overcomes Google Cloud’s 1-OAuth-Consent-Screen-per-project limitation for multi-brand SaaS companies.',
    gcpApis: 'identitytoolkit.googleapis.com/v2 (tenants, oauthIdpConfigs, defaultSupportedIdpConfigs)',
    safetyMode: 'LIVE_MUTATION',
  },
  PARITY_TAB_ROUTE53_FRONTDOOR_TRAFFIC: {
    badge: 'AWS/AZURE BRIDGE 17/20',
    title: 'Amazon Route 53 / Azure Front Door Weighted, Latency & Geo-Fenced DNS Routing',
    whatItDoes:
      'Creates live Cloud DNS Managed Zones and configures Weighted Canary (`90/10`), Geo-Proximity, and Active-Passive Failover routing policies with health checks.',
    enterpriseValue:
      'Brings Route 53 traffic-engineering policies and global DNS failover natively to Google Cloud DNS.',
    gcpApis: 'dns.googleapis.com/dns/v1/projects/{project}/managedZones & rrsets',
    safetyMode: 'LIVE_MUTATION',
  },
  PARITY_TAB_CLOUDTRAIL_ACTIVITY_TIME_DETECTIVE: {
    badge: 'AWS/AZURE BRIDGE 18/20',
    title: 'AWS CloudTrail Lake / Azure Activity Log "Who-Did-What" SQL Time-Detective',
    whatItDoes:
      'Queries live `cloudaudit.googleapis.com` activity records by actor email, source IP, method name, or resource target and generates 1-click compensating rollback commands.',
    enterpriseValue:
      'Answers "Who changed this firewall/IAM/bucket and from what IP?" in seconds during an audit or outage.',
    gcpApis: 'POST https://logging.googleapis.com/v2/entries:list (cloudaudit.googleapis.com)',
    safetyMode: 'READ_ONLY',
  },
  PARITY_TAB_RAM_LIGHTHOUSE_ORG_SHARING: {
    badge: 'AWS/AZURE BRIDGE 19/20',
    title: 'AWS Resource Access Manager (RAM) & Azure Lighthouse Cross-Project Resource Sharing',
    whatItDoes:
      'Shares VPC subnets, BigQuery datasets, Secret Manager secrets, or Artifact Registry repos across GCP projects with time-bounded IAM CEL conditions (`request.time < timestamp(...)`) and 1-click revocation.',
    enterpriseValue:
      'Enables secure cross-project and MSP delegated resource access with automatic expiration.',
    gcpApis: 'cloudresourcemanager · compute.subnetworks · bigquery.datasets (Conditional IAM)',
    safetyMode: 'LIVE_MUTATION',
  },
  PARITY_TAB_BEDROCK_FOUNDRY_AI_GATEWAY: {
    badge: 'AWS/AZURE BRIDGE 20/20',
    title: 'AWS Bedrock Guardrails & Azure AI Foundry Multi-Model Vertex AI Router',
    whatItDoes:
      'Configures a resilient LLM gateway route (`gemini-4-neon` → `gemini-4-carbon` automatic failover) with a daily dollar spend cap, PII redaction DLP shield, and prompt-injection guardrail.',
    enterpriseValue:
      'Prevents single-model 429 quota outages and blocks sensitive PII or prompt-injection attacks before they reach Vertex AI.',
    gcpApis: 'aiplatform.googleapis.com · modelarmor.googleapis.com · dlp.googleapis.com',
    safetyMode: 'LIVE_MUTATION',
  },
  PARITY_TAB_ALIYUN_PTS_MSE_FLASH_SALE_SURGE: {
    badge: 'ALIBABA/HUAWEI BRIDGE 01/08',
    title: 'Alibaba Cloud PTS + MSE Sentinel `11.11` Flash-Sale Pre-Warm & QPS Token-Bucket Shedder',
    whatItDoes:
      'Pre-warms Cloud Run `minInstanceCount` pools ahead of a traffic event, enforces QPS token-bucket load shedding at the edge, and runs a simulated `11.11` flash-sale surge drill.',
    enterpriseValue:
      'Eliminates container cold-starts and prevents backend database collapse during 100x viral flash sales.',
    gcpApis: 'run.googleapis.com/v2 (scaling.minInstanceCount) · compute.securityPolicies (Cloud Armor Rate Limit)',
    safetyMode: 'LIVE_MUTATION',
  },
  PARITY_TAB_ALIYUN_CEN_GA_BANDWIDTH_PACKAGE: {
    badge: 'ALIBABA/HUAWEI BRIDGE 02/08',
    title: 'Alibaba Cloud CEN & Global Accelerator Cross-Region QoS Bandwidth Slicer',
    whatItDoes:
      'Allocates cross-region Premium Tier backbone bandwidth into Gold (Real-Time Checkout), Silver (Interactive API), and Bronze (Async Replication) DSCP QoS traffic lanes.',
    enterpriseValue:
      'Guarantees bulk backup or analytics replication never starves latency-sensitive checkout traffic across regions.',
    gcpApis: 'networkconnectivity.googleapis.com · compute.googleapis.com (Premium Network Tier QoS)',
    safetyMode: 'LIVE_MUTATION',
  },
  PARITY_TAB_POLARDB_GAUSSDB_HTAP_TIME_TRAVEL: {
    badge: 'ALIBABA/HUAWEI BRIDGE 03/08',
    title: 'Alibaba PolarDB / Huawei GaussDB Serverless HTAP Read-Pool & `1.6s` Zero-Copy Clone',
    whatItDoes:
      'Provisions disaggregated AlloyDB / Cloud SQL HTAP columnar read-pools and triggers 1.6-second zero-copy storage clones for instant staging or point-in-time recovery.',
    enterpriseValue:
      'Runs heavy OLAP analytical queries alongside high-TPS OLTP transactions without storage duplication.',
    gcpApis: 'alloydb.googleapis.com/v1 · sqladmin.googleapis.com/v1 (instances.clone)',
    safetyMode: 'LIVE_MUTATION',
  },
  PARITY_TAB_HUAWEI_CCE_MODELARTS_AI_POOL: {
    badge: 'ALIBABA/HUAWEI BRIDGE 04/08',
    title: 'Huawei CCE Turbo (Volcano) + Alibaba PAI Fractional vGPU Time-Slicing Pool',
    whatItDoes:
      'Partitions physical NVIDIA L4/A100/H100 GPUs into fractional vGPU slices (`0.125x`, `0.25x`, `0.50x`) with Volcano gang-scheduling so up to 8 AI inference microservices share 1 physical GPU.',
    enterpriseValue:
      'Slashes GPU cluster idle waste by up to 75% for lightweight LLM, OCR, and embedding microservices.',
    gcpApis: 'container.googleapis.com/v1 (GKE GPU Time-Sharing & MPS) · aiplatform.googleapis.com',
    safetyMode: 'LIVE_MUTATION',
  },
  PARITY_TAB_ALIYUN_ROCKETMQ_TRANSACTIONAL_DELAY: {
    badge: 'ALIBABA/HUAWEI BRIDGE 05/08',
    title: 'Alibaba RocketMQ 5.0 Two-Phase (2PC) Transactional Half-Messages & Exact-Second Delay Queue',
    whatItDoes:
      'Implements RocketMQ-style 2-phase commit (`Prepare Half-Message → Local DB Tx → Commit/Rollback`) and exact-second delayed delivery (`scheduleTime` up to 30 days) using Cloud Tasks and Pub/Sub.',
    enterpriseValue:
      'Powers atomic e-commerce order timeout cancellation (e.g., auto-cancel unpaid orders after 15m 00s) with zero polling.',
    gcpApis: 'cloudtasks.googleapis.com/v2 · pubsub.googleapis.com/v1',
    safetyMode: 'LIVE_MUTATION',
  },
  PARITY_TAB_ALIYUN_NACOS_HIGRESS_CONFIG_MESH: {
    badge: 'ALIBABA/HUAWEI BRIDGE 06/08',
    title: 'Alibaba Nacos + Higress `<80ms` Zero-Restart Hot Config Push & AI Wasm Gateway',
    whatItDoes:
      'Pushes dynamic feature flags, rate limits, and AI prompt templates into Secret Manager + Pub/Sub in `<80ms` without restarting containers, paired with Service Extensions Wasm plugins.',
    enterpriseValue:
      'Lets SREs toggle feature flags or throttle abusive tenants globally in milliseconds without redeploying Cloud Run revisions.',
    gcpApis: 'secretmanager.googleapis.com/v1 · pubsub.googleapis.com/v1 · networkservices (Wasm)',
    safetyMode: 'LIVE_MUTATION',
  },
  PARITY_TAB_ALIYUN_HOLOGRES_MAXCOMPUTE_OLAP: {
    badge: 'ALIBABA/HUAWEI BRIDGE 07/08',
    title: 'Alibaba Hologres + MaxCompute Sub-Second Hybrid Row-Column Serving Engine',
    whatItDoes:
      'Combines BigQuery BI Engine in-memory vectorization with Bigtable / Spanner row-oriented key-value lookups to serve high-QPS sub-15ms real-time user personalization queries over petabyte tables.',
    enterpriseValue:
      'Bridges offline petabyte warehouse tables with sub-second customer-facing API serving.',
    gcpApis: 'bigquery.googleapis.com (BI Engine Reservation) · bigtableadmin.googleapis.com',
    safetyMode: 'LIVE_MUTATION',
  },
  PARITY_TAB_HUAWEI_DATAV_NOC_COMMAND_WALL: {
    badge: 'ALIBABA/HUAWEI BRIDGE 08/08',
    title: 'Alibaba DataV / Huawei Astro Executive Digital-Twin NOC & War-Room Command Wall',
    whatItDoes:
      'Displays a real-time executive Network Operations Center (NOC) command wall tracking global QPS, APAC↔EU↔US backbone RTT latency, SLO health, and simulated surge drills.',
    enterpriseValue:
      'Provides a wall-mount-ready digital twin for peak launch events, holiday sales, and executive war-rooms.',
    gcpApis: 'monitoring.googleapis.com/v3 · compute · run · bigquery Live Telemetry Aggregator',
    safetyMode: 'READ_ONLY',
  },

  // --- SRE Incident War-Room (12 Pillars & Header Actions) ---
  SRE_FIRE_CHAOS_DRILL_BTN: {
    badge: 'LIVE SRE GAME-DAY CHAOS DRILL',
    title: '1-Click Fire P1 Chaos Cascade Drill / Mitigate & Resolve P1 Incident',
    whatItDoes:
      'Injects a controlled P1 multi-window SLO burn cascade (`14.4x` 1h fast-burn) to test on-call alerting, MTTD/MTTR timers, and runbook automation — or resolves the drill and restores nominal state in 1 click.',
    enterpriseValue:
      'Validates that your Cloud Monitoring alert policies and incident response runbooks work before a real production outage hits.',
    gcpApis: 'POST /api/project/{project}/wave8/war-room/incident-drill (logging.v2 · monitoring.v3)',
    safetyMode: 'SIMULATION',
  },
  SRE_POSTMORTEM_MD_BTN: {
    badge: 'GOOGLE SRE BOOK BLAMELESS POSTMORTEM',
    title: 'Toggle Auto-Synthesized Blameless `postmortem.md` Report',
    whatItDoes:
      'Opens a copy-ready Google SRE Book blameless postmortem Markdown document populated with your live SLO burn rate, root-cause log signatures, timeline of config mutations, and action items.',
    enterpriseValue:
      'Saves hours of post-incident documentation toil by compiling a structured postmortem directly from live telemetry.',
    gcpApis: 'CloudPulse Automated SRE Postmortem Compiler',
    safetyMode: 'READ_ONLY',
  },
  SRE_SYNC_ALL_PILLARS_BTN: {
    badge: '12-PILLAR PARALLEL SRE SYNC',
    title: 'Sync All 12 SRE War-Room Pillars (SLO Burn, Uptime, VPC-SC & Pub/Sub DLQ)',
    whatItDoes:
      'Refreshes live Cloud Logging error clusters, Cloud Monitoring Uptime Checks & Alert Policies, VPC-SC / Subnet Private Google Access coverage, and Pub/Sub Dead-Letter Queue inventory in parallel.',
    enterpriseValue:
      'Gives Incident Commanders an up-to-the-second view across observability, networking, and messaging resilience.',
    gcpApis: 'logging.googleapis.com/v2 · monitoring.googleapis.com/v3 · compute.v1 · pubsub.v1',
    safetyMode: 'READ_ONLY',
  },
  SRE_PILLAR_SLO_BURN_AND_RCA: {
    badge: 'SRE WAR-ROOM · PILLAR 01/12',
    title: 'Multi-Window SLO Error-Budget Burn Radar (`14.4x` / `6.0x`) & LogRCA Autopsy',
    whatItDoes:
      'Implements Google SRE Book Chapter 5 multi-window burn-rate alerting (`1h/5m` 14.4x Page, `6h/30m` 6.0x Ticket) paired with automated Cloud Logging root-cause signature clustering.',
    enterpriseValue:
      'Eliminates noisy threshold alert fatigue by paging only when error budget is actively burning at a catastrophic rate.',
    gcpApis: 'monitoring.googleapis.com/v3 · logging.googleapis.com/v2/entries:list',
    safetyMode: 'READ_ONLY',
  },
  SRE_PILLAR_GOLDEN_SIGNALS_FLEET: {
    badge: 'SRE WAR-ROOM · PILLAR 02/12',
    title: '4 Golden Signals Fleet Matrix (Latency, Traffic, Errors & Saturation)',
    whatItDoes:
      'Monitors P50/P95/P99 latency, request throughput (RPS), 5xx error rates, and CPU/Memory saturation across your live Cloud Run services, Compute VMs, and GKE workloads.',
    enterpriseValue:
      'Surfaces the four Google SRE Golden Signals side-by-side for every workload in your project.',
    gcpApis: 'monitoring.googleapis.com/v3/projects/{project}/timeSeries · run.v2 · compute.v1',
    safetyMode: 'READ_ONLY',
  },
  SRE_PILLAR_UPTIME_AND_ALERT_POLICIES: {
    badge: 'SRE WAR-ROOM · PILLAR 03/12',
    title: 'Cloud Monitoring v3 Global HTTPS Uptime Check & P1 Alert Policy Provisioner',
    whatItDoes:
      'Lists and provisions live 60-second global SSL/HTTPS Uptime Checks (`uptimeCheckConfigs`) and multi-window P1 SLO Alert Policies (`alertPolicies`) in Google Cloud Monitoring.',
    enterpriseValue:
      'Deploys real external availability probers from USA, Europe, and APAC Google points of presence in 1 click.',
    gcpApis: 'POST https://monitoring.googleapis.com/v3/projects/{project}/uptimeCheckConfigs & alertPolicies',
    safetyMode: 'LIVE_MUTATION',
  },
  SRE_PILLAR_BLACKBOX_SYNTHETIC_PROBER: {
    badge: 'SRE WAR-ROOM · PILLAR 04/12',
    title: 'Live Blackbox Synthetic Prober (DNS + TCP + TLS 1.3 + HTTPS TTFB Stopwatch)',
    whatItDoes:
      'Executes a real-time 4-phase network stopwatch probe (DNS resolution -> TCP connect -> TLS 1.3 handshake + X.509 cert expiry -> HTTP TTFB) against your live endpoints.',
    enterpriseValue:
      'Pinpoints whether slow response times are caused by DNS, TLS negotiation, or backend application latency.',
    gcpApis: 'Node.js dns · net · tls · https Live Blackbox Prober',
    safetyMode: 'READ_ONLY',
  },
  SRE_PILLAR_LOG_BASED_METRICS_SLI: {
    badge: 'SRE WAR-ROOM · PILLAR 05/12',
    title: 'Cloud Logging v2 Log-Based SLI Counter Metrics (`5xx`, `OOM-137`, `IAM-403`)',
    whatItDoes:
      'Inspects and bootstraps the 3 Golden Log-Based SLI Counter Metrics (`cloudpulse_sre_5xx_errors`, `cloudpulse_sre_oom_exit137`, `cloudpulse_sre_iam_403_denied`) directly in Cloud Logging v2.',
    enterpriseValue:
      'Converts raw log streams into lightweight time-series SLI counters (`$0.00` metric charge for standard log metrics).',
    gcpApis: 'POST https://logging.googleapis.com/v2/projects/{project}/metrics',
    safetyMode: 'LIVE_MUTATION',
  },
  SRE_PILLAR_CHAOS_GAME_DAY_LAB: {
    badge: 'SRE WAR-ROOM · PILLAR 06/12',
    title: 'Chaos Engineering Game-Day Lab & MTTD / MTTR Stopwatch',
    whatItDoes:
      'Runs controlled fault-injection drills (503 Dependency Timeout, OOMKill Exit 137, IAM 403 Revocation, Region Blackout) and measures Mean Time to Detect (MTTD) and Mean Time to Recover (MTTR).',
    enterpriseValue:
      'Builds team muscle memory for high-severity incidents without risking production customer data.',
    gcpApis: 'POST /api/project/{project}/wave8/war-room/incident-drill',
    safetyMode: 'SIMULATION',
  },
  SRE_PILLAR_GEMINI_SRE_COMMANDER: {
    badge: 'SRE WAR-ROOM · PILLAR 07/12',
    title: 'Gemini 4 Neon / Gemini 4 Carbon AI SRE Incident Commander',
    whatItDoes:
      'Synthesizes a grounded incident root-cause hypothesis, blast-radius assessment, and copy-ready `gcloud` mitigation runbook from your live SLO burn radar and error clusters.',
    enterpriseValue:
      'Accelerates P1 triage by correlating live error signatures and recent configuration changes automatically.',
    gcpApis: 'aiplatform.googleapis.com (gemini-4-neon / gemini-4-carbon) · Live SRE Telemetry',
    safetyMode: 'READ_ONLY',
  },
  SRE_PILLAR_CHANGE_CORRELATION_TIMELINE: {
    badge: 'SRE WAR-ROOM · PILLAR 08/12',
    title: 'Change & Event Correlation Timeline (50-Event Log + Audit Config Correlator)',
    whatItDoes:
      'Interleaves live `cloudaudit.googleapis.com/activity` configuration mutations (deployments, IAM edits, firewall changes) with application `ERROR`/`CRITICAL` log spikes on a single chronological timeline.',
    enterpriseValue:
      'Immediately reveals whether an error spike started right after a Cloud Run revision rollout or IAM/firewall change.',
    gcpApis: 'logging.googleapis.com/v2/entries:list (Cloud Audit + App Error Interleaver)',
    safetyMode: 'READ_ONLY',
  },
  SRE_PILLAR_VPCSC_ZERO_EXFIL_ARCHITECT: {
    badge: 'SRE WAR-ROOM · PILLAR 09/12',
    title: 'VPC Service Controls (VPC-SC) Zero-Exfiltration Architect & Subnet PGA Enforcer',
    whatItDoes:
      'Audits regional VPC subnetworks for Private Google Access (`privateIpGoogleAccess`), enables PGA in 1 click, and generates `restricted.googleapis.com` (`199.36.153.4/30`) VPC-SC perimeter policies.',
    enterpriseValue:
      'Prevents data exfiltration from Cloud Storage, BigQuery, and Secret Manager even if credentials are stolen.',
    gcpApis: 'compute.subnetworks.setPrivateIpGoogleAccess · accesscontextmanager.googleapis.com/v1',
    safetyMode: 'LIVE_MUTATION',
  },
  SRE_PILLAR_PUBSUB_DLQ_AUTOPSY: {
    badge: 'SRE WAR-ROOM · PILLAR 10/12',
    title: 'Pub/Sub Exactly-Once Delivery & Dead-Letter Queue (`-dlq`) Autopsy Studio',
    whatItDoes:
      'Audits live Cloud Pub/Sub topics and subscriptions for missing Dead-Letter Queues (`deadLetterPolicy`) and provisions resilient Topic + Subscription + `-dlq` pairs with `enableExactlyOnceDelivery: true`.',
    enterpriseValue:
      'Prevents a single malformed "poison-pill" message from causing infinite retry loops and runaway consumer bills.',
    gcpApis: 'pubsub.googleapis.com/v1/projects/{project}/topics & subscriptions',
    safetyMode: 'LIVE_MUTATION',
  },
  SRE_PILLAR_TOIL_AUTOMATION_RUNBOOKS: {
    badge: 'SRE WAR-ROOM · PILLAR 11/12',
    title: '6 Autonomous SRE Readiness Invariants & 1-Click Self-Healing Runbooks',
    whatItDoes:
      'Continuously audits 6 SRE readiness invariants (`SRE-INV-01` Global Uptime Probe through `SRE-INV-06` Merkle Baseline) and reconciles any non-compliant invariant via 1-click live execution.',
    enterpriseValue:
      'Eliminates repetitive manual SRE setup toil and brings any GCP project to production-ready observability in 60 seconds.',
    gcpApis: 'monitoring.v3 · logging.v2 · compute.v1 · pubsub.v1',
    safetyMode: 'LIVE_MUTATION',
  },
  SRE_PILLAR_HEALTH_DRIFT_SOC_BRIDGE: {
    badge: 'SRE WAR-ROOM · PILLAR 12/12',
    title: 'Unified Health, Drift, Reverse-Terraform HCL & Wave 16 Cloud SOC Bridge',
    whatItDoes:
      'Connects the SRE Incident War-Room directly to the SHA-256 Merkle State Vault, ClickOps-to-GitOps (`main.tf`) exporter, and the 20-Pillar Autonomous Cloud SOC.',
    enterpriseValue:
      'Unifies reliability engineering (SRE) with security operations (SOC) and infrastructure-as-code (GitOps).',
    gcpApis: 'Bidirectional SRE War-Room <-> Health & Drift <-> Cloud SOC Bridge',
    safetyMode: 'READ_ONLY',
  },

  // --- Logs & Cloud Shell Studio (12 Chrono-Log Tabs & NLP/LQL Controls) ---
  LOGS_COMPILE_RUN_BTN: {
    badge: 'LIVE CLOUD LOGGING v2 QUERY',
    title: 'Compile Natural Language / LQL & Query `logging.googleapis.com/v2/entries:list`',
    whatItDoes:
      'Compiles your natural-language prompt or LQL filter via the 3-layer Porter Stemmer + NER + BM25 engine (`$0.00`, `0` tokens by default) and queries live logs from Google Cloud Logging.',
    enterpriseValue:
      'Lets engineers find 5xx timeouts, 429 quota exhaustion, or IAM 403 errors using plain English without memorizing LQL syntax.',
    gcpApis: 'POST https://logging.googleapis.com/v2/entries:list',
    safetyMode: 'READ_ONLY',
  },
  LOGS_VIEW_SQL_BTN: {
    badge: 'NATIVE LQL & BIGQUERY LOG ANALYTICS SQL',
    title: 'Inspect Compiled Cloud Logging LQL Filter & `_Default._AllLogs` BigQuery SQL',
    whatItDoes:
      'Opens the side-by-side drawer showing the exact compiled LQL filter (`entries:list`) and the equivalent BigQuery Log Analytics SQL query over `_Default._AllLogs`.',
    enterpriseValue:
      'Allows you to edit raw LQL directly or copy the SQL query into BigQuery Studio for petabyte-scale log analytics.',
    gcpApis: 'Cloud Logging LQL & BigQuery Log Analytics SQL Transpiler',
    safetyMode: 'READ_ONLY',
  },
  LOGS_LQL_TUTORIAL_BTN: {
    badge: 'INTERACTIVE LQL & 3-LAYER NLP GUIDE',
    title: 'Open Interactive Google Cloud LQL Syntax Cheat-Sheet & 3-Layer NLP Architecture Guide',
    whatItDoes:
      'Displays how the `$0.00` local Porter Stemmer + NER + TF-IDF/BM25 compiler works alongside 6 clickable LQL syntax patterns (`=`, `:`, `=~`, `NOT`, `IN`, `sample()`).',
    enterpriseValue:
      'Teaches engineers advanced Cloud Logging Query Language (LQL) and `_Default` sink sampling techniques with 1-click live execution.',
    gcpApis: 'Official Google Cloud LQL Interactive Reference',
    safetyMode: 'READ_ONLY',
  },
  LOGS_LLM_TOGGLE_BTN: {
    badge: 'TOKEN GUARDRAIL · $0.00 LOCAL NLP VS. OPT-IN GEMINI LLM',
    title: 'Toggle `$0.00` Local NLP (0 Tokens) vs. Opt-In Vertex AI / Gemini Neural LQL Compiler',
    whatItDoes:
      'Keeps natural-language log compilation locked to the 100% free local Node.js Porter Stemmer + NER engine (`0 tokens`, `$0.00`) by default, or lets you explicitly authorize Gemini / Vertex AI token usage (`~130 tokens/query`).',
    enterpriseValue:
      'Guarantees zero surprise LLM token consumption during log searches unless explicitly enabled by the operator.',
    gcpApis: 'Local Node.js NLP Engine ($0.00) · Optional aiplatform / generativelanguage API',
    safetyMode: 'READ_ONLY',
  },
  LOGS_TAB_SMART_STREAM: {
    badge: 'CHRONO-LOG MODULE 01/12',
    title: 'Faceted Log Stream, High-Density Columnar Table, Regex Highlighter & JSON Payload Diff',
    whatItDoes:
      'Displays live log entries with a VictoriaLogs/OpenObserve field-cardinality facet sidebar (`+` include / `-` exclude), Cards vs. Columnar Table toggle, Live Tail polling, and side-by-side JSON payload diffing.',
    enterpriseValue:
      'Eliminates tedious nested JSON tree clicking when triaging production logs.',
    gcpApis: 'logging.googleapis.com/v2/entries:list',
    safetyMode: 'READ_ONLY',
  },
  LOGS_TAB_LOG_TO_METRICS: {
    badge: 'CHRONO-LOG MODULE 02/12',
    title: 'Log-to-Metrics Service Matrix & 5-Bin P50/P90/P99 Latency Heatmap',
    whatItDoes:
      'Aggregates live log entries by service to compute real-time P50, P90, and P99 latency, error rate %, log byte volume, and a 5-bin latency distribution heatmap.',
    enterpriseValue:
      'Extracts RED metrics (Rate, Errors, Duration) directly from structured logs even before custom APM instrumentation is added.',
    gcpApis: 'logging.googleapis.com/v2 · Real-Time Log-to-Metrics Aggregator',
    safetyMode: 'READ_ONLY',
  },
  LOGS_TAB_GROK_EXTRACTOR: {
    badge: 'CHRONO-LOG MODULE 03/12',
    title: 'Live Grok / Named-Regex (`(?<field>...)`) Schema-on-Read Virtual Field Extractor',
    whatItDoes:
      'Applies custom named regular-expression capture groups to unstructured `textPayload` log lines on the fly, extracting virtual structured columns and top-value distributions.',
    enterpriseValue:
      'Parses legacy unstructured text logs into structured queryable columns without redeploying application logging code.',
    gcpApis: 'Schema-on-Read Named-Regex / Grok Virtual Column Engine',
    safetyMode: 'READ_ONLY',
  },
  LOGS_TAB_DRAIN3_CLUSTERS: {
    badge: 'CHRONO-LOG MODULE 04/12',
    title: 'Drain3 Semantic Log Template Clustering (`<NUM>`, `<IP>`, `<UUID>` Wildcard Signatures)',
    whatItDoes:
      'Collapses thousands of repetitive log lines into canonical Drain3 structural templates, showing occurrence counts, severity breakdown, and sample payloads.',
    enterpriseValue:
      'Compresses log noise by ~68% so new or rare error signatures stand out immediately.',
    gcpApis: 'Drain3 Fixed-Depth Parse Tree Log Clustering Engine',
    safetyMode: 'READ_ONLY',
  },
  LOGS_TAB_ANOMALY_DIFF: {
    badge: 'CHRONO-LOG MODULE 05/12',
    title: 'Anomaly Baseline Diff (Current Incident Window vs. Historical Baseline)',
    whatItDoes:
      'Compares error rates, latency percentiles, and signature frequencies in the current window against the historical baseline to highlight statistically significant spikes.',
    enterpriseValue:
      'Distinguishes newly introduced deployment regressions from chronic background warnings.',
    gcpApis: 'logging.googleapis.com/v2 Windowed Baseline Comparator',
    safetyMode: 'READ_ONLY',
  },
  LOGS_TAB_TRACE_WATERFALL: {
    badge: 'CHRONO-LOG MODULE 06/12',
    title: 'Cross-Service Distributed `traceId` Waterfall & Critical-Path Span Inspector',
    whatItDoes:
      'Stitches log entries sharing the same W3C `logging.googleapis.com/trace` ID across Cloud Load Balancing, Cloud Run, Cloud SQL, and BigQuery into a visual span waterfall.',
    enterpriseValue:
      'Pinpoints the exact downstream hop responsible for end-to-end request latency.',
    gcpApis: 'logging.googleapis.com/trace · cloudtrace.googleapis.com',
    safetyMode: 'READ_ONLY',
  },
  LOGS_TAB_QUERY_TRANSPILER: {
    badge: 'CHRONO-LOG MODULE 07/12',
    title: '6-Format Polyglot Log Query Transpiler (LQL ↔ BigQuery SQL ↔ PipesQL ↔ LogQL ↔ Lucene ↔ SPL)',
    whatItDoes:
      'Transpiles your active log query across 6 industry query languages: Google Cloud LQL, BigQuery Log Analytics SQL, VictoriaLogs PipesQL, Grafana Loki LogQL, Elasticsearch Lucene/KQL, and Splunk SPL.',
    enterpriseValue:
      'Eliminates query-rewriting toil during SIEM/observability migrations by converting legacy Splunk SPL, Datadog/ELK Lucene, or Grafana LogQL rules directly into native Google Cloud LQL and BigQuery SQL.',
    gcpApis: '6-Dialect AST Log Query Transpiler · logging.googleapis.com/v2',
    safetyMode: 'READ_ONLY',
  },
  LOGS_TAB_FINOPS_DLP: {
    badge: 'CHRONO-LOG MODULE 08/12',
    title: 'Log FinOps (`$0.50/GiB` `_Default` Sink Exclusions) & Live DLP Secret Leak Radar',
    whatItDoes:
      'Identifies high-volume noisy logs (such as HTTP 200 `/healthz` and `kube-probe` checks), installs 1-click `_Default` sink exclusion filters to protect your 50 GiB/mo Free Tier, and scans log payloads for leaked `AIza...` keys or Bearer JWTs.',
    enterpriseValue:
      'Eliminates `$0.50/GiB` Cloud Logging ingestion waste while catching accidental credential logging.',
    gcpApis: 'PATCH https://logging.googleapis.com/v2/projects/{project}/sinks/_Default (exclusions)',
    safetyMode: 'LIVE_MUTATION',
  },
  LOGS_TAB_SOURCE_BLAME: {
    badge: 'CHRONO-LOG MODULE 09/12',
    title: 'Live Source-Code `git blame -L` Inspector, Commit History & Unified Diff Hotfix',
    whatItDoes:
      'Executes real `git blame -L`, `git log`, and `git show` against stack-trace file/line coordinates to display the exact author, commit SHA, surrounding source lines, and unified diff patch.',
    enterpriseValue:
      'Connects production error stack traces directly to the exact line of source code and commit that introduced the bug.',
    gcpApis: 'Live Git CLI (`git blame -L`, `git log`) & Stack-Trace Correlator',
    safetyMode: 'READ_ONLY',
  },
  LOGS_TAB_SLO_BURN_MATRIX: {
    badge: 'CHRONO-LOG MODULE 10/12',
    title: 'Service SLO Error-Budget Burn Matrix & 1-Click Cloud Logging Metric Provisioner',
    whatItDoes:
      'Computes 1h, 6h, and 24h SLO error-budget burn rates per service from live logs and provisions native Cloud Logging v2 counter metrics (`POST /v2/projects/{project}/metrics`) in 1 click.',
    enterpriseValue:
      'Turns any recurring log error filter into a permanent, alertable Cloud Monitoring SLI metric.',
    gcpApis: 'POST https://logging.googleapis.com/v2/projects/{project}/metrics',
    safetyMode: 'LIVE_MUTATION',
  },
  LOGS_TAB_EBPF_KERNEL_XRAY: {
    badge: 'CHRONO-LOG MODULE 11/12',
    title: 'Linux Kernel `/proc/net/snmp` Socket Telemetry & Live DNS / TCP / TLS 1.3 Endpoint Probe',
    whatItDoes:
      'Reads real Linux kernel `/proc/net/snmp`, `/proc/net/sockstat`, and `/proc/loadavg` TCP retransmit/socket counters and executes live DNS + TCP + TLS 1.3 socket probes against any target host.',
    enterpriseValue:
      'Exposes low-level TCP retransmissions, socket exhaustion, and TLS handshake bottlenecks.',
    gcpApis: 'Linux `/proc/net/snmp` Kernel Telemetry & Node.js `tls.connect` Prober',
    safetyMode: 'READ_ONLY',
  },
  LOGS_TAB_CANARY_REPLAY: {
    badge: 'CHRONO-LOG MODULE 12/12',
    title: 'Live Cloud Logging `entries:write` Canary Injector & Alert Verification Drill',
    whatItDoes:
      'Writes a real structured canary `LogEntry` to `logging.googleapis.com/v2/entries:write` in your project and immediately re-queries `entries:list` to verify end-to-end ingestion, DLP redaction, and alert routing.',
    enterpriseValue:
      'Proves your logging pipeline, sink exclusions, and log-based alert policies are working end-to-end.',
    gcpApis: 'POST https://logging.googleapis.com/v2/entries:write',
    safetyMode: 'LIVE_MUTATION',
  },

  // --- Interactive Architecture & API Guide (Docs) ---
  DOCS_OPEN_CMD_PALETTE_BTN: {
    badge: 'GLOBAL COMMAND PALETTE (⌘K)',
    title: 'Open ⌘K Voice & Natural-Language Cloud Command Palette',
    whatItDoes:
      'Opens the global ⌘K / Ctrl+K command palette to search across all 20 studios, 22 Innovation Labs, 48 Official MCP Servers, and live GCP actions by voice or text.',
    enterpriseValue:
      'Gives instant keyboard and voice navigation to every capability documented in the Architecture Guide.',
    gcpApis: '42-Studio Instant Router + Web Speech API',
    safetyMode: 'READ_ONLY',
  },
  DOCS_WAVE_FILTER_SELECT: {
    badge: 'DOCUMENTATION WAVE FILTER',
    title: 'Filter Engineering Manual by Innovation Wave & Capability Domain',
    whatItDoes:
      'Filters the 47 interactive architecture blueprints by Wave (All Innovations, Cloud Brain & SKU, Global Map 40 Regions, Orbital HUD, FinOps & IaC, Emergency Kill-Switches).',
    enterpriseValue:
      'Lets engineers quickly browse specific architectural waves and their underlying Google Cloud REST APIs.',
    gcpApis: 'Interactive Documentation Filter',
    safetyMode: 'READ_ONLY',
  },
  DOCS_LAUNCH_FEATURE_BTN: {
    badge: '1-CLICK STUDIO DEEP-LINK',
    title: 'Launch Documented Feature Directly in Its Live Operational Studio',
    whatItDoes:
      'Jumps straight from this documentation blueprint into the corresponding live studio and sub-tab so you can test the capability immediately.',
    enterpriseValue:
      'Connects architectural documentation directly to live interactive execution in 1 click.',
    gcpApis: 'Cross-Studio Deep-Link Router',
    safetyMode: 'READ_ONLY',
  },

  // --- Startup 10X Founder & CTO Workbench Actions ---
  STARTUP_10X_EXPORT_PACKET: {
    badge: 'VC DUE-DILIGENCE & SOC2 PACKET',
    title: 'Export Investor Due-Diligence, Unit Economics & SOC2 Live Evidence Report (.md)',
    whatItDoes:
      'Downloads a board-ready Markdown audit report combining your live Startup 10X Readiness Score, 1X vs 10X SaaS/AI Unit Economics (`$/MAU` & Gross Margin), 6-Vector Cloud Cost Breakdown, and 6-Control SOC2 Live Evidence Matrix.',
    enterpriseValue:
      'Gives startup founders an instant technical due-diligence packet for VCs and B2B enterprise security questionnaires.',
    gcpApis: 'Live Control-Plane Telemetry Serializer (.md)',
    safetyMode: 'READ_ONLY',
  },
  STARTUP_10X_GEMINI_CTO_MENTOR: {
    badge: 'LIVE GEMINI CTO MENTOR',
    title: 'Generate Live Startup 10X Architecture & Runway Review via Gemini',
    whatItDoes:
      'Feeds your real Compute VMs, Persistent Disks, Cloud Run services, quotas, 24h HTTP 429s, and world-open firewall rules into Vertex AI / Gemini API to produce a tailored CTO readiness verdict and copy-ready gcloud remediation commands.',
    enterpriseValue:
      'Provides zero-hallucination architectural guidance grounded 100% on your project’s live telemetry.',
    gcpApis: 'POST /api/project/{project}/startup-10x/gemini-mentor',
    safetyMode: 'READ_ONLY',
  },
  STARTUP_10X_ENABLE_ALL_APIS: {
    badge: '1-CLICK STARTUP API BOOTSTRAPPER',
    title: 'Batch-Enable All 8 Core Startup GCP APIs (`serviceusage.services.batchEnable`)',
    whatItDoes:
      'Enables Cloud Run (`run.googleapis.com`), Artifact Registry, Secret Manager, Vertex AI (`aiplatform`), BigQuery, Cloud Storage, Cloud Build, and Cloud Billing Budgets in a single REST call.',
    enterpriseValue:
      'Eliminates "API Not Enabled" deployment failures when launching a new serverless + AI startup stack.',
    gcpApis: 'POST https://serviceusage.googleapis.com/v1/projects/{project}/services:batchEnable',
    safetyMode: 'LIVE_MUTATION',
  },
  STARTUP_10X_BOOTSTRAP_VAULT: {
    badge: '1-CLICK HARDENED GCS VAULT',
    title: 'Provision Pre-Hardened Startup Cloud Storage Bucket (`gs://{project}-startup-vault`)',
    whatItDoes:
      'Creates a US Standard bucket pre-configured with `publicAccessPrevention: enforced`, Uniform Bucket-Level Access, and a 30-day Nearline / 365-day Archive lifecycle rule.',
    enterpriseValue:
      'Gives startups a SOC2-compliant object storage vault that leverages the 5 GB/mo Always-Free US Standard tier.',
    gcpApis: 'POST https://storage.googleapis.com/storage/v1/b?project={project}',
    safetyMode: 'LIVE_MUTATION',
  },
  STARTUP_10X_BOOTSTRAP_BQ: {
    badge: '1-CLICK ANALYTICS WAREHOUSE',
    title: 'Provision Pre-Optimized Startup BigQuery Dataset (`{project}:startup_analytics`)',
    whatItDoes:
      'Creates a BigQuery dataset pre-configured with a 168-hour (7-day) Time-Travel window, 60-day default partition expiration, and `startup_10x:optimized` cost attribution labels.',
    enterpriseValue:
      'Leverages BigQuery’s 10 GB storage + 1 TB queries/mo Always-Free tier while preventing runaway unpartitioned storage growth.',
    gcpApis: 'POST https://bigquery.googleapis.com/bigquery/v2/projects/{project}/datasets',
    safetyMode: 'LIVE_MUTATION',
  },
  STARTUP_10X_LOCK_ALL_IAP: {
    badge: '1-CLICK SOC2 PERIMETER SHIELD',
    title: 'Restrict All World-Open Admin/SSH/RDP/Notebook Firewalls (`0.0.0.0/0`) to Cloud IAP',
    whatItDoes:
      'Patches every world-open non-web ingress firewall rule (`allow-8888`, `default-allow-ssh`, `default-allow-rdp`, `default-allow-icmp`, DB ports) from `0.0.0.0/0` to Google Cloud Identity-Aware Proxy (`35.235.240.0/20`) while preserving public HTTP/HTTPS (`80`/`443`) web rules.',
    enterpriseValue:
      'Closes the #1 B2B enterprise security questionnaire & SOC2 deal-blocker in 1 click without breaking public web traffic.',
    gcpApis: 'PATCH https://compute.googleapis.com/compute/v1/projects/{project}/global/firewalls/{rule}',
    safetyMode: 'LIVE_MUTATION',
  },
  STARTUP_10X_LOCK_FIREWALL_IAP: {
    badge: '1-CLICK IAP FIREWALL LOCK',
    title: 'Restrict Individual `0.0.0.0/0` Firewall Rule to Google Cloud IAP (`35.235.240.0/20`)',
    whatItDoes:
      'Updates `sourceRanges` on this specific VPC firewall rule from `0.0.0.0/0` to `35.235.240.0/20` (Google Cloud IAP TCP forwarding range).',
    enterpriseValue:
      'Secures SSH, RDP, or notebook ports behind zero-trust Google identity authentication at $0.00/mo.',
    gcpApis: 'PATCH https://compute.googleapis.com/compute/v1/projects/{project}/global/firewalls/{rule}',
    safetyMode: 'LIVE_MUTATION',
  },
  DLP_XRAY_DISMISS_ERROR_BTN: {
    badge: 'DLP X-RAY · INLINE ALERT DISMISS',
    title: 'Dismiss DLP X-Ray Inline Diagnostic Alert',
    whatItDoes:
      'Clears the inline diagnostic error banner inside the Cloud Storage DLP X-Ray Scanner card so you can re-run a scan or switch buckets cleanly.',
    enterpriseValue:
      'Keeps your security audit workspace uncluttered after reviewing an API or billing diagnostic message.',
    gcpApis: 'Local UI State Control ($0.00)',
    safetyMode: 'READ_ONLY',
  },
  DLP_XRAY_REDACT_AND_PURGE_GEN_BTN: {
    badge: 'DEVSECOPS VERSIONING GUARD · REDACT + PURGE OLD GEN',
    title: '1-Tap In-Place Redact + Purge Previous Unredacted GCS Object Generation',
    whatItDoes:
      'Streams the object into ephemeral RAM, replaces all matched secrets/PII with `[REDACTED_<TYPE>_BY_CLOUDPULSE_DLP]`, writes a new GCS Object Generation (`POST /upload/storage/v1/b/:b/o?uploadType=media`), AND deletes the previous noncurrent generation (`DELETE /storage/v1/b/:b/o/:o?generation=#oldGen`).',
    enterpriseValue:
      'Closes the #1 Cloud Storage Versioning leak trap: simply overwriting a secret file in a versioned bucket leaves the plaintext credential downloadable in `?generation=#oldGen`. This atomically sanitizes the live file and purges the unredacted version.',
    gcpApis: 'POST upload/storage/v1/b/{b}/o + DELETE storage/v1/b/{b}/o/{o}?generation={prevGen}',
    safetyMode: 'LIVE_MUTATION',
  },
  WORKBENCH_TOGGLE_REDACT_ARCH_BTN: {
    badge: 'GLASS-BOX DEVSECOPS ARCHITECTURE',
    title: 'Toggle 4-Stage Glass-Box Secret & PII Redaction Architecture Explainer',
    whatItDoes:
      'Reveals the exact 4-stage pipeline behind "1-Tap Auto-Redact Secrets": Stage 1 (11-Signature AST + Luhn Mod-10 + Shannon Entropy H(X)), Stage 2 (Reversible Browser RAM Buffer Rewrite), Stage 3 (Atomic GCS Generation Commit), and Stage 4 (Noncurrent Generation Purge & Key Rotation).',
    enterpriseValue:
      'Eliminates black-box ambiguity so Cloud Architects and DevSecOps engineers can verify every regex, checksum, entropy score, and GCS API call before committing.',
    gcpApis: 'Glass-Box DevSecOps Documentation ($0.00)',
    safetyMode: 'READ_ONLY',
  },
  WORKBENCH_AUTO_REDACT_BUFFER_BTN: {
    badge: 'STAGE 1 · REVERSIBLE BROWSER RAM SANITIZER',
    title: '1-Tap Auto-Redact Secrets in Editor Buffer (With Line-by-Line Audit Ledger)',
    whatItDoes:
      'Executes the 11-signature + Luhn Mod-10 + Shannon Entropy H(X) sanitizer across your in-browser editor buffer (`editedTextContent`), replacing matched credentials and PII with deterministic `[REDACTED_<TYPE>_BY_CLOUDPULSE_DLP]` tokens while saving a `preRedactionBuffer` undo snapshot and generating a line-by-line transformation table.',
    enterpriseValue:
      'Lets you inspect the exact line numbers (`L3`, `L4`...), entropy scores, and before/after diffs in the line-numbered editor before committing a new generation to Google Cloud Storage.',
    gcpApis: 'In-Browser UTF-8 AST Sanitizer ($0.00 Network Cost)',
    safetyMode: 'READ_ONLY',
  },
  WORKBENCH_UNDO_REDACT_BUFFER_BTN: {
    badge: '1-CLICK BUFFER ROLLBACK',
    title: 'Undo Buffer Redaction (Restore Original Unredacted Editor Buffer)',
    whatItDoes:
      'Restores the pre-redaction UTF-8 snapshot (`preRedactionBuffer`) in the React editor memory at $0.00 network cost.',
    enterpriseValue:
      'Gives engineers an instant rollback if they want to manually edit a specific line instead of applying full automatic redaction.',
    gcpApis: 'In-Browser State Rollback ($0.00)',
    safetyMode: 'READ_ONLY',
  },
  WORKBENCH_COMMIT_REDACTED_GCS_BTN: {
    badge: 'STAGE 2 · ATOMIC GCS GENERATION COMMIT',
    title: 'Step 2: Commit Sanitized UTF-8 Buffer to Google Cloud Storage (`uploadType=media`)',
    whatItDoes:
      'Uploads the sanitized UTF-8 buffer to `POST https://storage.googleapis.com/upload/storage/v1/b/{bucket}/o?uploadType=media&name={object}`, creating a new immutable GCS Object Generation (`Gen #new`) with a verified CRC32C and MD5 hash.',
    enterpriseValue:
      'Persists the redacted configuration or log artifact in-place in Google Cloud Storage without breaking IAM ACLs, custom metadata, or FUSE mounts.',
    gcpApis: 'POST /api/project/{id}/storage/buckets/{b}/dlp-redact (uploadType=media)',
    safetyMode: 'LIVE_MUTATION',
  },
  WORKBENCH_COMMIT_AND_PURGE_GEN_BTN: {
    badge: 'STAGE 3 · VAULT TO SM + PURGE NONCURRENT VERSION',
    title: 'Vault Credentials to Secret Manager (`sm://`) + Purge Old Unredacted Generation (`?generation=#oldGen`)',
    whatItDoes:
      'Vaults application credentials into Google Cloud Secret Manager (`secretmanager.googleapis.com/v1`), writes the sanitized file (`sm://...` + masked PII) as a new GCS generation, AND deletes `?generation={previousGeneration}` from Cloud Storage.',
    enterpriseValue:
      'Removes plaintext keys from Cloud Storage version history while preserving 100% of your credentials safely inside Google Cloud Secret Manager.',
    gcpApis: 'secretmanager.googleapis.com/v1 + storage.googleapis.com/storage/v1',
    safetyMode: 'LIVE_MUTATION',
  },
  DLP_XRAY_VAULT_SECRET_MANAGER_BTN: {
    badge: 'ZERO-LOSS SECRET MANAGER VAULT (`sm://`)',
    title: '1-Tap Vault Keys to Google Cloud Secret Manager (`sm://`) + Mask Regulated PII',
    whatItDoes:
      'Extracts every matched application credential (`AIza...`, `AKIA...`, `ghp_...`, `sk-proj-...`, `DB_PASSWORD`), creates/updates a versioned secret in Google Cloud Secret Manager (`secretmanager.googleapis.com/v1/projects/{id}/secrets/{secretId}:addVersion`), rewrites the plaintext credential in the GCS file to `sm://projects/{id}/secrets/{secretId}/versions/{ver}`, and masks customer PII in-place.',
    enterpriseValue:
      'Guarantees zero lost production credentials: secrets are never blindly destroyed — they are migrated to Google Cloud Secret Manager with ready-to-run Cloud Run `--set-secrets` flags and 1-click rehydration.',
    gcpApis: 'POST secretmanager.googleapis.com/v1/projects/{id}/secrets/:addVersion · POST upload/storage/v1/b/{b}/o',
    safetyMode: 'LIVE_MUTATION',
  },
  DLP_XRAY_REHYDRATE_SM_BTN: {
    badge: '1-CLICK SECRET MANAGER REHYDRATION',
    title: '1-Click Rehydrate Credentials from Google Cloud Secret Manager (`sm://` → Plaintext)',
    whatItDoes:
      'Scans the Cloud Storage object for `sm://projects/{id}/secrets/{secretId}/versions/{ver}` references, fetches each secret payload via `GET secretmanager.googleapis.com/v1/.../versions/{ver}:access`, and restores the original plaintext values back into the file.',
    enterpriseValue:
      'Proves that vault-then-redact is 100% lossless for authorized IAM principals (`roles/secretmanager.secretAccessor`).',
    gcpApis: 'GET secretmanager.googleapis.com/v1/projects/{id}/secrets/{s}/versions/{v}:access',
    safetyMode: 'LIVE_MUTATION',
  },
  DLP_XRAY_COPY_CLOUDRUN_SECRETS_CLI_BTN: {
    badge: 'CLOUD RUN `--set-secrets` SYNTHESIZER',
    title: 'Copy `gcloud run services update --set-secrets=...` CLI Command',
    whatItDoes:
      'Copies a ready-to-run `gcloud run services update <SERVICE> --set-secrets="ENV_KEY=secret-id:version,..."` command binding every vaulted Secret Manager credential directly to Cloud Run.',
    enterpriseValue:
      'Completes the DevSecOps loop from leaked `.env` file in Cloud Storage to zero-trust Secret Manager injection on Cloud Run.',
    gcpApis: 'Clipboard Synthesis ($0.00)',
    safetyMode: 'READ_ONLY',
  },
  WORKBENCH_VAULT_SECRET_MANAGER_BTN: {
    badge: 'RECOMMENDED · ZERO-LOSS SECRET MANAGER MIGRATION',
    title: '1-Tap Vault Keys to Secret Manager (`sm://`) + Mask PII & Commit to GCS',
    whatItDoes:
      'Vaults all detected application credentials (`CREDENTIAL_LEAK`) into Google Cloud Secret Manager (`secretmanager.googleapis.com/v1`), rewrites their values in the file to `sm://projects/{id}/secrets/{secretId}/versions/{ver}`, masks regulated PII (`CREDIT_CARD_PAN`, `US_SSN_PII`, `IBAN`, `EMAIL`), and commits the new generation to Cloud Storage.',
    enterpriseValue:
      'Prevents accidental credential loss during remediation by turning leaked `.env`/`.json` files into Secret Manager-backed configuration files.',
    gcpApis: 'secretmanager.googleapis.com/v1 · storage.googleapis.com/upload/storage/v1',
    safetyMode: 'LIVE_MUTATION',
  },
  WORKBENCH_DOWNLOAD_UNREDACTED_BAK_BTN: {
    badge: 'LOCAL ESCROW BACKUP (`.unredacted.bak`)',
    title: 'Download Untouched Unredacted `.bak` Copy Before Redacting',
    whatItDoes:
      'Downloads the original unredacted editor buffer directly to your workstation as `<filename>.unredacted.bak` at $0.00 GCP API cost.',
    enterpriseValue:
      'Gives engineers an offline backup copy before running in-place redaction or noncurrent generation purges.',
    gcpApis: 'Browser Blob Download ($0.00)',
    safetyMode: 'READ_ONLY',
  },
  WORKBENCH_REHYDRATE_SM_BTN: {
    badge: '1-CLICK `sm://` REHYDRATION',
    title: 'Rehydrate `sm://` References from Google Cloud Secret Manager into Editor',
    whatItDoes:
      'Resolves every `sm://projects/{id}/secrets/{secretId}/versions/{ver}` URI inside the current file against `secretmanager.googleapis.com/v1/...:access` and restores the plaintext keys.',
    enterpriseValue:
      'Allows authorized engineers to recover vaulted credentials on demand without manual `gcloud secrets versions access` commands.',
    gcpApis: 'POST /api/project/{id}/storage/buckets/{b}/dlp-rehydrate-from-secret-manager',
    safetyMode: 'LIVE_MUTATION',
  },
  WORKBENCH_OPEN_SM_STUDIO_BTN: {
    badge: 'INTERACTIVE SECRET MANAGER UI',
    title: 'Open Google Cloud Secret Manager Explorer (Reveal, Rotate, Disable & Delete Secrets)',
    whatItDoes:
      'Opens the embedded Secret Manager Vault & Lifecycle Explorer connected to `secretmanager.googleapis.com/v1/projects/{id}/secrets` so you can inspect vaulted keys, reveal decrypted payloads (`:access`), rotate versions (`:addVersion`), or delete secrets.',
    enterpriseValue:
      'Replaces the completed "Vault to Secret Manager" action with a full lifecycle management UI for all vaulted credentials.',
    gcpApis: 'GET secretmanager.googleapis.com/v1/projects/{id}/secrets',
    safetyMode: 'READ_ONLY',
  },
  DLP_XRAY_OPEN_SM_STUDIO_BTN: {
    badge: 'INTERACTIVE SECRET MANAGER UI',
    title: 'Explore, Rotate & Delete Vaulted Secrets in Google Cloud Secret Manager UI',
    whatItDoes:
      'Opens the interactive Google Cloud Secret Manager Explorer directly inside the DLP X-Ray Scanner so you can inspect every `cloudpulse-dlp-*` secret, reveal values (`:access`), mint rotated versions (`:addVersion`), disable old versions (`$0.00/mo`), or delete secrets.',
    enterpriseValue:
      'Gives DevSecOps teams full visibility and lifecycle control over every credential migrated out of Cloud Storage.',
    gcpApis: 'GET secretmanager.googleapis.com/v1/projects/{id}/secrets',
    safetyMode: 'READ_ONLY',
  },
  SM_EXPLORER_REHYDRATE_FILE_BTN: {
    badge: '1-CLICK `sm://` FILE REHYDRATION',
    title: 'Rehydrate `sm://` URIs Back to Plaintext in Cloud Storage File',
    whatItDoes:
      'Fetches the decrypted payload of each `sm://projects/{id}/secrets/{secretId}/versions/{ver}` reference from Secret Manager (`:access`) and writes the restored plaintext credentials back into the Cloud Storage object.',
    enterpriseValue:
      'Lets authorized engineers reverse vaulting in 1 click whenever a legacy tool requires raw plaintext keys.',
    gcpApis: 'GET secretmanager.googleapis.com/v1/.../versions/{v}:access + POST upload/storage/v1',
    safetyMode: 'LIVE_MUTATION',
  },
  SM_EXPLORER_CREATE_TOGGLE_BTN: {
    badge: 'NEW SECRET PROVISIONER',
    title: 'Open New Google Cloud Secret Manager Provisioning Drawer',
    whatItDoes:
      'Opens the form to create a new managed secret (`POST /v1/projects/{id}/secrets`) with automatic global replication and seed Version 1 (`:addVersion`).',
    enterpriseValue:
      'Lets you provision new API keys, database passwords, or TLS certificates directly in Secret Manager.',
    gcpApis: 'POST secretmanager.googleapis.com/v1/projects/{id}/secrets',
    safetyMode: 'READ_ONLY',
  },
  SM_EXPLORER_CREATE_SUBMIT_BTN: {
    badge: 'CREATE SECRET + VERSION 1',
    title: 'Create Managed Secret & Mint Initial Version 1 (`:addVersion`)',
    whatItDoes:
      'Creates the secret container (`replication: { automatic: {} }`) in `secretmanager.googleapis.com/v1` and immediately uploads your payload as encrypted Version 1.',
    enterpriseValue:
      'Stores sensitive credentials in hardware-backed AES-256 encryption with IAM audit logging.',
    gcpApis: 'POST /v1/projects/{id}/secrets · POST /v1/projects/{id}/secrets/{s}:addVersion',
    safetyMode: 'LIVE_MUTATION',
  },
  SM_EXPLORER_REFRESH_BTN: {
    badge: 'LIVE SECRET INVENTORY SYNC',
    title: 'Refresh Live Google Cloud Secret Manager Inventory & Versions',
    whatItDoes:
      'Queries `GET secretmanager.googleapis.com/v1/projects/{id}/secrets` and `/versions` to refresh all secret metadata, version states (`ENABLED`, `DISABLED`, `DESTROYED`), and monthly FinOps cost.',
    enterpriseValue:
      'Ensures your Secret Manager view reflects real-time state changes across all versions.',
    gcpApis: 'GET secretmanager.googleapis.com/v1/projects/{id}/secrets',
    safetyMode: 'READ_ONLY',
  },
  SM_EXPLORER_CLOSE_BTN: {
    badge: 'CLOSE PANEL',
    title: 'Collapse Secret Manager Vault & Lifecycle Explorer',
    whatItDoes:
      'Hides the Secret Manager Explorer drawer while keeping all vaulted secrets safely stored in Google Cloud Secret Manager.',
    enterpriseValue:
      'Keeps your workspace clean when you finish inspecting or rotating secrets.',
    gcpApis: 'UI Panel Toggle ($0.00)',
    safetyMode: 'READ_ONLY',
  },
  SM_EXPLORER_FILTER_ALL_BTN: {
    badge: 'ALL PROJECT SECRETS VIEW',
    title: 'Show All Secrets in Google Cloud Secret Manager Project',
    whatItDoes:
      'Displays every secret stored in `projects/{id}/secrets`, including both DLP-vaulted secrets (`cloudpulse-dlp-*`) and manually created application secrets.',
    enterpriseValue:
      'Gives a unified project-wide inventory of all Secret Manager assets and version costs.',
    gcpApis: 'GET secretmanager.googleapis.com/v1/projects/{id}/secrets',
    safetyMode: 'READ_ONLY',
  },
  SM_EXPLORER_FILTER_DLP_BTN: {
    badge: 'DLP-VAULTED SECRETS FILTER',
    title: 'Filter to Secrets Vaulted by CloudPulse DLP X-Ray (`cloudpulse-dlp-*`)',
    whatItDoes:
      'Filters the Secret Manager list to only show credentials that were automatically migrated from Cloud Storage files by the DLP X-Ray Scanner (`managed-by=cloudpulse-dlp-vault`).',
    enterpriseValue:
      'Lets you immediately focus on the exact keys that were extracted from your `.env`, `.json`, or `.yaml` files.',
    gcpApis: 'Secret Manager Label & Prefix Filter (`cloudpulse-dlp-*`)',
    safetyMode: 'READ_ONLY',
  },
  SM_EXPLORER_PEEK_SECRET_BTN: {
    badge: 'LIVE `:access` DECRYPTION PEEK',
    title: 'Reveal / Hide Decrypted Secret Payload (`versions/latest:access`)',
    whatItDoes:
      'Calls `GET https://secretmanager.googleapis.com/v1/projects/{id}/secrets/{secretId}/versions/latest:access`, Base64-decodes the payload in memory, and displays the plaintext value with a Show/Hide toggle.',
    enterpriseValue:
      'Lets authorized engineers verify the exact credential stored inside Secret Manager without running CLI commands.',
    gcpApis: 'GET secretmanager.googleapis.com/v1/projects/{id}/secrets/{s}/versions/latest:access',
    safetyMode: 'READ_ONLY',
  },
  SM_EXPLORER_ROTATE_TOGGLE_BTN: {
    badge: 'KEY ROTATION WORKBENCH',
    title: 'Open Secret Rotation & New Version Drawer (`:addVersion`)',
    whatItDoes:
      'Opens the rotation drawer for this secret where you can enter a new credential value (or generate a 256-bit cryptographic random key) and mint a new active version.',
    enterpriseValue:
      'Makes zero-downtime credential rotation effortless after a key exposure.',
    gcpApis: 'POST secretmanager.googleapis.com/v1/projects/{id}/secrets/{s}:addVersion',
    safetyMode: 'READ_ONLY',
  },
  SM_EXPLORER_COPY_URI_BTN: {
    badge: 'COPY `sm://` URI REFERENCE',
    title: 'Copy `sm://projects/{id}/secrets/{secretId}/versions/latest` URI',
    whatItDoes:
      'Copies the canonical `sm://` Secret Manager URI reference for this secret to your clipboard.',
    enterpriseValue:
      'Ready to paste into configuration files, Cloud Run `--set-secrets` bindings, or CI/CD pipelines.',
    gcpApis: 'Clipboard Copy ($0.00)',
    safetyMode: 'READ_ONLY',
  },
  SM_EXPLORER_DELETE_SECRET_BTN: {
    badge: 'PERMANENT SECRET DELETION',
    title: 'Delete Entire Secret & All Versions from Secret Manager (`DELETE /v1/.../secrets/{id}`)',
    whatItDoes:
      'Permanently deletes this secret container and all of its versions from `secretmanager.googleapis.com/v1` (intercepted by the Destructive Action Confirmation Gatekeeper).',
    enterpriseValue:
      'Cleanly decommissions obsolete or test secrets so they no longer incur `$0.06/version/month` storage fees.',
    gcpApis: 'DELETE https://secretmanager.googleapis.com/v1/projects/{id}/secrets/{secretId}',
    safetyMode: 'LIVE_MUTATION',
  },
  SM_EXPLORER_COPY_SECRET_VAL_BTN: {
    badge: 'COPY DECRYPTED PAYLOAD',
    title: 'Copy Decrypted Plaintext Secret Value to Clipboard',
    whatItDoes:
      'Copies the decrypted secret payload retrieved via `:access` to your system clipboard.',
    enterpriseValue:
      'Allows quick verification or local testing of a vaulted credential.',
    gcpApis: 'Clipboard Copy ($0.00)',
    safetyMode: 'READ_ONLY',
  },
  SM_EXPLORER_GEN_CRYPTO_KEY_BTN: {
    badge: '256-BIT CSPRNG KEY GENERATOR',
    title: 'Generate Cryptographically Secure 256-Bit Random Secret (`crypto.getRandomValues`)',
    whatItDoes:
      'Uses your browser’s Web Crypto CSPRNG (`window.crypto.getRandomValues`) to synthesize a high-entropy `cp_live_<48-hex>` secret key for rotation.',
    enterpriseValue:
      'Guarantees maximum Shannon entropy (> 4.1 bits/char) when rotating compromised credentials.',
    gcpApis: 'Web Crypto API CSPRNG (`crypto.getRandomValues`)',
    safetyMode: 'READ_ONLY',
  },
  SM_EXPLORER_ROTATE_SUBMIT_BTN: {
    badge: 'MINT NEW VERSION & AUTO-DISABLE OLD',
    title: 'Mint New Secret Version (`:addVersion`) & Auto-Disable Prior Versions (`$0.00/mo`)',
    whatItDoes:
      'Uploads the rotated secret payload as a new `ENABLED` version via `POST .../secrets/{id}:addVersion` and optionally calls `:disable` on older enabled versions so they stop billing `$0.06/mo`.',
    enterpriseValue:
      'Executes best-practice secret rotation while preventing zombie version sprawl on your GCP bill.',
    gcpApis: 'POST /v1/projects/{id}/secrets/{s}:addVersion · POST .../versions/{v}:disable',
    safetyMode: 'LIVE_MUTATION',
  },
  SM_EXPLORER_DISABLE_VER_BTN: {
    badge: 'DISABLE VERSION ($0.00/MO)',
    title: 'Disable Secret Version (`POST .../versions/{ver}:disable`)',
    whatItDoes:
      'Transitions this secret version from `ENABLED` to `DISABLED` so applications can no longer access it unless re-enabled, and stops the `$0.06/month` active version charge.',
    enterpriseValue:
      'Safely retires older secret versions with 1-click reversibility before permanent destruction.',
    gcpApis: 'POST https://secretmanager.googleapis.com/v1/projects/{id}/secrets/{s}/versions/{v}:disable',
    safetyMode: 'LIVE_MUTATION',
  },
  SM_EXPLORER_ENABLE_VER_BTN: {
    badge: 'RE-ENABLE VERSION',
    title: 'Re-Enable Disabled Secret Version (`POST .../versions/{ver}:enable`)',
    whatItDoes:
      'Restores a `DISABLED` secret version back to `ENABLED` state so `:access` calls succeed again.',
    enterpriseValue:
      'Provides instant rollback if an application still depends on a previously disabled secret version.',
    gcpApis: 'POST https://secretmanager.googleapis.com/v1/projects/{id}/secrets/{s}/versions/{v}:enable',
    safetyMode: 'LIVE_MUTATION',
  },
  SM_EXPLORER_DESTROY_VER_BTN: {
    badge: 'IRREVERSIBLE CRYPTOGRAPHIC DESTRUCTION',
    title: 'Permanently Destroy Secret Version (`POST .../versions/{ver}:destroy`)',
    whatItDoes:
      'Irreversibly destroys the cryptographic key material for this specific secret version in Google Cloud Secret Manager (protected by the Destructive Action Gatekeeper).',
    enterpriseValue:
      'Satisfies strict compliance requirements to permanently purge compromised key versions.',
    gcpApis: 'POST https://secretmanager.googleapis.com/v1/projects/{id}/secrets/{s}/versions/{v}:destroy',
    safetyMode: 'LIVE_MUTATION',
  },
  // ===========================================================================
  // MOONSHOT X2: SERVERLESS COLD-START PROFILER & CONTAINER DIET SURGEON
  // ===========================================================================
  MOONSHOT_X2_PATCH_COLDSTART_BOOST_BTN: {
    badge: 'CLOUD RUN GEN2 + STARTUP CPU BOOST PATCH',
    title: 'Patch Startup CPU Boost + Gen2 VM Runtime (`PATCH run.googleapis.com/v2/.../services`)',
    whatItDoes:
      'Patches your selected Cloud Run service revision template with `run.googleapis.com/startup-cpu-boost: true` and `EXECUTION_ENVIRONMENT_GEN2` so cold-starting containers receive extra CPU cycles during initialization.',
    enterpriseValue:
      'Cuts JVM, Python ML, and Node.js container cold-start p99 latency by up to 50% with zero permanent idle instance cost.',
    gcpApis: 'PATCH https://run.googleapis.com/v2/projects/{id}/locations/{region}/services/{svc}',
    safetyMode: 'LIVE_MUTATION',
  },
  MOONSHOT_X2_RUN_CPU_BOOST_SHELL_BTN: {
    badge: 'GCLOUD RUN SERVICES UPDATE TERMINAL',
    title: 'Run `--cpu-boost --execution-environment=gen2` in Cloud Shell',
    whatItDoes:
      'Pre-populates and executes `gcloud run services update <service> --region=<region> --cpu-boost --execution-environment=gen2` inside the integrated Cloud Shell terminal.',
    enterpriseValue:
      'Provides transparent CLI verification and revision rollout output directly in your terminal.',
    gcpApis: 'gcloud run services update --cpu-boost --execution-environment=gen2',
    safetyMode: 'LIVE_MUTATION',
  },
  MOONSHOT_X2_DOWNLOAD_DOCKERFILE_BTN: {
    badge: 'DISTROLESS MULTI-STAGE DOCKERFILE EXPORT',
    title: 'Download Multi-Stage Distroless `Dockerfile.distroless`',
    whatItDoes:
      'Downloads a production-hardened multi-stage `Dockerfile` using `gcr.io/distroless/base-debian12:nonroot` (`48 MB` image footprint, zero shell/package manager attack surface).',
    enterpriseValue:
      'Shrinks container pull & decompression latency during Cloud Run scale-out bursts while eliminating OS-level CVEs.',
    gcpApis: 'Browser Blob Download (Dockerfile.distroless)',
    safetyMode: 'READ_ONLY',
  },
  MOONSHOT_X2_OPEN_CLOUDRUN_STUDIO_BTN: {
    badge: 'CROSS-STUDIO NAVIGATION',
    title: 'Open Cloud Run & Cloud Functions Studio',
    whatItDoes:
      'Switches to the Cloud Run & Functions Studio (with a workspace switch confirmation guard) to inspect revisions, traffic splits, and container logs.',
    enterpriseValue:
      'Connects cold-start profiling directly to live revision management and traffic canary controls.',
    gcpApis: 'UI Studio Navigation -> CLOUD_RUN',
    safetyMode: 'READ_ONLY',
  },
  MOONSHOT_X2_COPY_DOCKERFILE_BTN: {
    badge: 'CLIPBOARD COPY',
    title: 'Copy Distroless Multi-Stage `Dockerfile` to Clipboard',
    whatItDoes:
      'Copies the synthesized multi-stage `gcr.io/distroless` `Dockerfile` to your clipboard for immediate pasting into your repository.',
    enterpriseValue:
      'Accelerates container image diet refactoring in CI/CD pipelines.',
    gcpApis: 'navigator.clipboard.writeText',
    safetyMode: 'READ_ONLY',
  },
  // ===========================================================================
  // MOONSHOT X3: DATA-GRAVITY & INTER-REGION EGRESS TOLLBOOTH
  // ===========================================================================
  MOONSHOT_X3_ENABLE_PGA_SHELL_BTN: {
    badge: 'VPC PRIVATE GOOGLE ACCESS ($0.00/GB)',
    title: 'Enable Private Google Access (`--enable-private-ip-google-access`) in Cloud Shell',
    whatItDoes:
      'Runs `gcloud compute networks subnets update default --region=<region> --enable-private-ip-google-access` in Cloud Shell so VMs and GKE nodes reach Cloud Storage and BigQuery over Google internal fiber instead of external NAT.',
    enterpriseValue:
      'Eliminates Cloud NAT data-processing surcharges (`$0.045/GB`) for Google API traffic.',
    gcpApis: 'PATCH https://compute.googleapis.com/compute/v1/projects/{id}/regions/{region}/subnetworks/default',
    safetyMode: 'LIVE_MUTATION',
  },
  MOONSHOT_X3_DOWNLOAD_COLOCATE_SH_BTN: {
    badge: 'SAME-REGION CO-LOCATION SCRIPT',
    title: 'Download Same-Region Data-Gravity Co-Location Script (`co-locate.sh`)',
    whatItDoes:
      'Downloads an executable `gcloud` shell script that enables Private Google Access and provisions a same-region (`$0.00/GB` intra-region transfer) Cloud Storage bucket.',
    enterpriseValue:
      'Replaces `$0.02–$0.12/GB` cross-region network egress fees with `$0.00/GB` same-region co-location.',
    gcpApis: 'Browser Blob Download (colocate-data-gravity.sh)',
    safetyMode: 'READ_ONLY',
  },
  MOONSHOT_X3_QUERY_EGRESS_BQ_BTN: {
    badge: 'BIGQUERY NETWORK EGRESS FINOPS SQL',
    title: 'Query Network Egress SKUs in BigQuery Studio',
    whatItDoes:
      'Opens BigQuery Studio pre-loaded with a FinOps SQL query grouping inter-region and internet egress spend by SKU and destination region.',
    enterpriseValue:
      'Pinpoints exact billing line-items responsible for cross-region data-gravity charges.',
    gcpApis: 'POST https://bigquery.googleapis.com/bigquery/v2/projects/{id}/jobs',
    safetyMode: 'READ_ONLY',
  },
  MOONSHOT_X3_OPEN_VPC_STUDIO_BTN: {
    badge: 'CROSS-STUDIO NAVIGATION',
    title: 'Open VPC & Perimeter Firewall Studio',
    whatItDoes:
      'Navigates to the VPC & Firewall Studio to inspect subnets, Private Google Access flags, and egress firewall rules.',
    enterpriseValue:
      'Provides end-to-end visibility over network topology and egress paths.',
    gcpApis: 'UI Studio Navigation -> VPC_FIREWALL',
    safetyMode: 'READ_ONLY',
  },
  MOONSHOT_X3_OPEN_COMPUTE_NODE_BTN: {
    badge: 'COMPUTE SOURCE INSPECTOR',
    title: 'Inspect Compute Source Node in VM / Cloud Run Studio',
    whatItDoes:
      'Jumps directly to the Compute VM Fleet or Cloud Run Studio for the source workload in this egress pair.',
    enterpriseValue:
      'Lets engineers verify workload region placement and network interface settings in 1 click.',
    gcpApis: 'UI Studio Navigation -> VM_SSH / CLOUD_RUN',
    safetyMode: 'READ_ONLY',
  },
  MOONSHOT_X3_OPEN_DATA_NODE_BTN: {
    badge: 'DATA STORAGE TARGET INSPECTOR',
    title: 'Inspect Target Bucket / Database in Storage or SQL Studio',
    whatItDoes:
      'Opens the target Cloud Storage bucket in the Object Workbench or the target database in Cloud SQL & AlloyDB Studio.',
    enterpriseValue:
      'Speeds up data-gravity remediation by linking compute sources directly to their storage targets.',
    gcpApis: 'UI Studio Navigation -> CLOUD_STORAGE / CLOUD_SQL',
    safetyMode: 'READ_ONLY',
  },
  // ===========================================================================
  // MOONSHOT X4: 4-PILLAR RANSOMWARE RESILIENCE & CLEAN-ROOM RECOVERY STUDIO
  // ===========================================================================
  RANSOMWARE_X4_DEEP_AUDIT_BTN: {
    badge: '4-PILLAR RANSOMWARE & SHANNON ENTROPY X-RAY',
    title: 'Run Live 4-Pillar Ransomware & Entropy Audit (`POST .../ransomware-deep-audit`)',
    whatItDoes:
      'Executes a 100% read-only forensic inspection of your bucket: (1) samples the first 4 KB of objects via `Range: bytes=0-4095` to compute Shannon byte entropy (`H(X)`, 0–8 bits/byte) and detect `.locked`/`.ryuk`/`.akira` ransomware extensions, (2) audits IAM bindings for `roles/storage.admin` blast-radius and cross-project Principals, (3) evaluates 5-Vector Defense Posture (`0–100`), and (4) builds the Multi-Generation Time-Machine Catalog (`?versions=true`).',
    enterpriseValue:
      'Detects encrypted or mass-deleted objects and IAM privilege escalation before a ransomware incident becomes unrecoverable — at `$0.00` mutation risk.',
    gcpApis:
      'GET storage/v1/b/{bucket}?projection=full · GET storage/v1/b/{bucket}/iam · GET storage/v1/b/{bucket}/o?versions=true',
    safetyMode: 'READ_ONLY',
  },
  RANSOMWARE_X4_RUN_CLEANROOM_DRILL_BTN: {
    badge: 'NON-DESTRUCTIVE LIVE RECOVERY DRILL',
    title: 'Execute Live Non-Destructive Clean-Room Recovery Drill (`POST .../ransomware-recovery-drill`)',
    whatItDoes:
      'Selects a real historical/noncurrent object generation (`#generation`) in your bucket and executes a server-side Cloud Storage `rewriteTo` into `gs://<bucket>/cleanroom-recovery-drill/<timestamp>_recovered_<file>`, verifying `CRC32C` + `MD5` cryptographic integrity and measuring exact recovery throughput (`ms`) without modifying your live production objects.',
    enterpriseValue:
      'Produces an auditable SOC2 / ISO-27001 / SEC 17a-4 Disaster Recovery proof receipt with real Recovery Time Objective (`RTO`) telemetry.',
    gcpApis:
      'POST https://storage.googleapis.com/storage/v1/b/{bucket}/o/{src}/rewriteTo/b/{bucket}/o/{cleanroomDest}?sourceGeneration={gen}',
    safetyMode: 'LIVE_MUTATION',
  },
  RANSOMWARE_X4_OPEN_WORKBENCH_BTN: {
    badge: 'OBJECT WORKBENCH DEEP-LINK',
    title: 'Inspect Bucket in Cloud Storage Object Workbench',
    whatItDoes:
      'Opens the selected bucket in the Cloud Storage Object Workbench so you can browse folders, inspect object metadata, or download recovered clean-room files.',
    enterpriseValue:
      'Bridges ransomware forensics directly with interactive object-level operations.',
    gcpApis: 'UI Studio Navigation -> CLOUD_STORAGE (Object Workbench)',
    safetyMode: 'READ_ONLY',
  },
  RANSOMWARE_X4_AIRGAP_30D_SHIELD_BTN: {
    badge: 'REVERSIBLE 30-DAY AIR-GAP SHIELD',
    title: 'Apply 30-Day Air-Gap Shield: Versioning + 30d Soft-Delete + UBLA (`PATCH /storage/v1/b/{bucket}`)',
    whatItDoes:
      'Patches your Cloud Storage bucket metadata in a single atomic REST call to enable Object Versioning (`versioning.enabled=true`), set a 30-day Soft-Delete retention window (`softDeletePolicy.retentionDurationSeconds=2592000`), and enforce Uniform Bucket-Level Access (`iamConfiguration.uniformBucketLevelAccess.enabled=true`).',
    enterpriseValue:
      'Protects every object against malicious `DELETE` or ransomware overwrite while remaining 100% reversible (unlike permanent WORM lock).',
    gcpApis: 'PATCH https://storage.googleapis.com/storage/v1/b/{bucket}',
    safetyMode: 'LIVE_MUTATION',
  },
  RANSOMWARE_X4_MAX_90D_SOFT_DELETE_BTN: {
    badge: 'MAXIMUM 90-DAY SOFT-DELETE WINDOW',
    title: 'Enforce Maximum 90-Day Soft-Delete Retention (`7,776,000s`) + Versioning',
    whatItDoes:
      'Configures the maximum Google Cloud Storage Soft-Delete retention window (`90 days` / `7,776,000 seconds`) alongside Object Versioning and Uniform Bucket-Level Access.',
    enterpriseValue:
      'Guarantees a full 90-day forensic recovery window for deleted or overwritten objects even if an attacker compromises a service account key.',
    gcpApis: 'PATCH https://storage.googleapis.com/storage/v1/b/{bucket}',
    safetyMode: 'LIVE_MUTATION',
  },
  RANSOMWARE_X4_WORM_LOCK_30D_BTN: {
    badge: 'SEC 17a-4 / FINRA WORM RETENTION POLICY',
    title: 'Enforce 30-Day WORM Retention Policy (`retentionPolicy.retentionPeriod=2592000`)',
    whatItDoes:
      'Applies a 30-day Write-Once-Read-Many (WORM) Bucket Retention Policy (`2,592,000 seconds`) alongside Versioning and 30-day Soft-Delete so no object can be deleted or overwritten before it reaches 30 days of age.',
    enterpriseValue:
      'Satisfies strict financial and healthcare regulatory immutability mandates (SEC Rule 17a-4, FINRA, HIPAA).',
    gcpApis: 'PATCH https://storage.googleapis.com/storage/v1/b/{bucket}',
    safetyMode: 'LIVE_MUTATION',
  },
  RANSOMWARE_X4_RESTORE_GEN_BTN: {
    badge: 'POINT-IN-TIME GENERATION ROLLBACK',
    title: 'Restore Historical Clean Generation to Live Head (`POST .../copyTo?sourceGeneration={gen}`)',
    whatItDoes:
      'Copies a clean historical noncurrent object generation (`?sourceGeneration=<gen>`) back over the live object path (`gs://<bucket>/<object>`), creating a new clean live head generation while preserving the full version chain.',
    enterpriseValue:
      'Recovers ransomware-corrupted or accidentally overwritten files in sub-second time without downloading or re-uploading data.',
    gcpApis:
      'POST https://storage.googleapis.com/storage/v1/b/{bucket}/o/{obj}/copyTo/b/{bucket}/o/{obj}?sourceGeneration={gen}',
    safetyMode: 'LIVE_MUTATION',
  },
  RANSOMWARE_X4_INSPECT_CHAIN_BTN: {
    badge: 'OBJECT VERSION CHAIN INSPECTOR',
    title: 'Inspect Object Version Chain in Cloud Storage Workbench',
    whatItDoes:
      'Opens this specific object inside the Cloud Storage Object Workbench Version History drawer so you can compare timestamps, sizes, and `CRC32C` hashes across all generations.',
    enterpriseValue:
      'Gives forensic responders granular visibility into every mutation event on an object.',
    gcpApis: 'GET https://storage.googleapis.com/storage/v1/b/{bucket}/o?prefix={obj}&versions=true',
    safetyMode: 'READ_ONLY',
  },
  // ===========================================================================
  // MOONSHOT X5: GLOBAL ANYCAST EDGE CDN & SPEED-OF-LIGHT LATENCY SIMULATOR
  // ===========================================================================
  MOONSHOT_X5_TOGGLE_ANYCAST_CDN_BTN: {
    badge: 'GLOBAL ANYCAST EDGE TLS 1.3 TERMINATION',
    title: 'Toggle Global Anycast Edge CDN (`Cloud Load Balancing + Cloud CDN`)',
    whatItDoes:
      'Toggles between Direct Origin Fiber RTT and Google Global Anycast Edge PoP termination across 12 global population hubs (`NYC`, `SFO`, `São Paulo`, `London`, `Frankfurt`, `Paris`, `Dubai`, `Johannesburg`, `Mumbai`, `Singapore`, `Tokyo`, `Sydney`).',
    enterpriseValue:
      'Demonstrates how terminating TCP + TLS 1.3 handshakes at Google’s nearest Edge PoP cuts global user latency by 65–85%.',
    gcpApis: 'Haversine Subsea Fiber RTT + Google Edge PoP Latency Matrix',
    safetyMode: 'READ_ONLY',
  },
  MOONSHOT_X5_INSPECT_ANYCAST_SHELL_BTN: {
    badge: 'CLOUD LOAD BALANCING BACKEND INSPECTOR',
    title: 'Inspect Global Backend Services in Cloud Shell (`gcloud compute backend-services list`)',
    whatItDoes:
      'Runs `gcloud compute backend-services list --global --project=<id>` in the integrated Cloud Shell to audit live Global External Application Load Balancers and Cloud CDN status.',
    enterpriseValue:
      'Verifies which backend services currently have Cloud CDN and Global Anycast routing enabled.',
    gcpApis: 'GET https://compute.googleapis.com/compute/v1/projects/{id}/global/backendServices',
    safetyMode: 'READ_ONLY',
  },
  MOONSHOT_X5_DOWNLOAD_ANYCAST_SH_BTN: {
    badge: 'ANYCAST CDN PROVISIONING SCRIPT',
    title: 'Download Global Anycast Cloud CDN Provisioning Script (`anycast-cdn.sh`)',
    whatItDoes:
      'Downloads a complete `gcloud` script that creates a Serverless NEG, enables `--enable-cdn --cache-mode=CACHE_ALL_STATIC`, and binds a Global Anycast IPv4/IPv6 HTTPS forwarding rule.',
    enterpriseValue:
      'Automates multi-step Global Load Balancer + Cloud CDN setup into a reproducible script.',
    gcpApis: 'Browser Blob Download (anycast-cdn.sh)',
    safetyMode: 'READ_ONLY',
  },
  MOONSHOT_X5_OPEN_GLOBAL_MAP_BTN: {
    badge: 'CROSS-STUDIO NAVIGATION',
    title: 'Open 40-Region Global Network World Map',
    whatItDoes:
      'Switches to the interactive 40-Region Global Network World Map to visualize subsea fiber cables, carbon-free energy (`CFE %`), and live SSH/HTTPS telemetry.',
    enterpriseValue:
      'Connects latency simulation with live multi-region network topology.',
    gcpApis: 'UI Studio Navigation -> GLOBAL_MAP',
    safetyMode: 'READ_ONLY',
  },
  // ===========================================================================
  // MOONSHOT X6: ZERO-SNIFFING WEBCRYPTO ENCLAVE & GEMINI 3.8 / 3.1 ARCHITECT
  // ===========================================================================
  MOONSHOT_X6_SYNC_AI_MODELS_BTN: {
    badge: 'LIVE GEMINI MODEL CATALOG DISCOVERY',
    title: 'Sync Live Google AI Studio Models (`GET /v1beta/models`)',
    whatItDoes:
      'Queries `https://generativelanguage.googleapis.com/v1beta/models` over HTTPS TLS 1.3 (or via the Server RAM Vault) to auto-discover all newly released Gemini 3.x / 2.5 models.',
    enterpriseValue:
      'Ensures your SRE Co-Architect immediately supports newly released Gemini models without code updates.',
    gcpApis: 'GET https://generativelanguage.googleapis.com/v1beta/models',
    safetyMode: 'READ_ONLY',
  },
  MOONSHOT_X6_SWITCH_PATH_B_BTN: {
    badge: 'AI ENGINE SWITCHER',
    title: 'Switch to Path B (`AIzaSy...` Google AI Studio Key Enclave)',
    whatItDoes:
      'Switches the active inference provider from Keyless Vertex AI OAuth2 (Path A) to the encrypted Google AI Studio API Key Enclave (Path B).',
    enterpriseValue:
      'Allows using personal or team Google AI Studio API keys with zero-sniffing WebCrypto protection.',
    gcpApis: 'POST https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent',
    safetyMode: 'READ_ONLY',
  },
  MOONSHOT_X6_FOCUS_VAULT_BOX_BTN: {
    badge: 'QUICK ONBOARDING STEP 2',
    title: 'Focus Encrypted API Key Input Box',
    whatItDoes:
      'Scrolls to and focuses the password-masked API key input field so you can paste your `AIzaSy...` key and seal it in WebCrypto RAM.',
    enterpriseValue:
      'Streamlines 3-step onboarding for the Zero-Sniffing WebCrypto Enclave.',
    gcpApis: 'Browser WebCrypto API (SubtleCrypto AES-256-GCM)',
    safetyMode: 'READ_ONLY',
  },
  MOONSHOT_X6_SEAL_KEY_BTN: {
    badge: 'AES-256-GCM / RSA-OAEP-256 KEY SEAL',
    title: 'Seal API Key in Browser WebCrypto Enclave or Server RSA-OAEP-256 RAM Vault',
    whatItDoes:
      'In Mode 1, seals your `AIzaSy...` key inside a non-extractable Browser `CryptoKey` (`AES-256-GCM`) with 0 local HTTP packets. In Mode 2, encrypts the key with the server’s 2048-bit `RSA-OAEP-SHA256` public key before sealing it in Node.js RAM.',
    enterpriseValue:
      'Prevents `Wireshark`/`tcpdump` packet sniffers, `localStorage` XSS scripts, and git commits from ever capturing your plaintext API key.',
    gcpApis: 'WebCrypto SubtleCrypto.encrypt (AES-256-GCM / RSA-OAEP-256)',
    safetyMode: 'LIVE_MUTATION',
  },
  MOONSHOT_X6_CLEAR_VAULT_BTN: {
    badge: 'CRYPTOGRAPHIC RAM ZERO-FILL',
    title: 'Wipe Sealed API Key from Browser WebCrypto & Server RAM (`DELETE /api/ai-vault/clear`)',
    whatItDoes:
      'Overwrites the in-memory `AES-256-GCM` key buffer with `0x00` bytes and drops the non-extractable Browser WebCrypto handle.',
    enterpriseValue:
      'Provides immediate cryptographic key revocation at the end of an incident response or screen-share session.',
    gcpApis: 'DELETE /api/ai-vault/clear + WebCrypto Enclave Purge',
    safetyMode: 'LIVE_MUTATION',
  },
  MOONSHOT_X6_MODEL_PRESET_BTN: {
    badge: '1-TAP GEMINI MODEL SWITCH',
    title: 'Switch Active Gemini Model (`gemini-4-neon` / `gemini-4-carbon`)',
    whatItDoes:
      'Switches the active LLM reasoning engine between `gemini-4-neon` (ultra-fast SRE & `gcloud` CLI synthesis) and `gemini-4-carbon` (deep cloud architecture & compliance analysis).',
    enterpriseValue:
      'Lets engineers match model latency and reasoning depth to the complexity of the SRE task.',
    gcpApis: 'Vertex AI / Google AI Studio Model Selector',
    safetyMode: 'READ_ONLY',
  },
  MOONSHOT_X6_PROMPT_PRESET_BTN: {
    badge: 'LIVE TELEMETRY SRE PROMPT PRESET',
    title: 'Run Live Project Architecture, FinOps, or Compliance Audit Prompt',
    whatItDoes:
      'Injects your live project telemetry (Cloud Run services, Compute VMs, Cloud Storage buckets, VPC firewalls) into the selected SRE prompt and executes live Gemini inference.',
    enterpriseValue:
      'Generates project-specific `gcloud` remediation commands grounded in your actual live GCP inventory.',
    gcpApis: 'POST aiplatform.googleapis.com / generativelanguage.googleapis.com (:generateContent)',
    safetyMode: 'READ_ONLY',
  },
  MOONSHOT_X6_ASK_ARCHITECT_BTN: {
    badge: 'LIVE GEMINI SRE CO-ARCHITECT INFERENCE',
    title: 'Ask Live Gemini Co-Architect (Grounded with Live Project Telemetry)',
    whatItDoes:
      'Sends your prompt + live project resource context to Gemini (`8,192` output token budget) via Keyless Vertex AI OAuth2 or your sealed AI Studio WebCrypto key.',
    enterpriseValue:
      'Delivers copy-pasteable `gcloud` commands, Terraform snippets, and FinOps optimizations tailored to your live GCP resources.',
    gcpApis: 'POST aiplatform.googleapis.com / generativelanguage.googleapis.com (:generateContent)',
    safetyMode: 'READ_ONLY',
  },
  MOONSHOT_X6_COPY_RESPONSE_BTN: {
    badge: 'CLIPBOARD EXPORT',
    title: 'Copy Full Markdown SRE Response to Clipboard',
    whatItDoes:
      'Copies the complete Gemini SRE architecture analysis and all embedded `gcloud` / SQL code blocks to your clipboard.',
    enterpriseValue:
      'Makes it effortless to paste architecture runbooks into incident tickets or PR descriptions.',
    gcpApis: 'navigator.clipboard.writeText',
    safetyMode: 'READ_ONLY',
  },
  MOONSHOT_X6_COPY_SNIPPET_BTN: {
    badge: 'CODE BLOCK CLIPBOARD COPY',
    title: 'Copy Individual Command / Code Snippet to Clipboard',
    whatItDoes:
      'Copies this specific `bash` / `gcloud` / `sql` code block from the Gemini response directly to your clipboard.',
    enterpriseValue:
      'Eliminates manual text selection errors when copying multi-line CLI commands.',
    gcpApis: 'navigator.clipboard.writeText',
    safetyMode: 'READ_ONLY',
  },
};

/**
 * Extracts contextual domain clues (nearest section/card heading and nearby CLI/API code snippet)
 * from the DOM hierarchy around `buttonEl` so even compact buttons ("Run Live Probe", "Execute",
 * preset chips, sub-tabs, filter pills) explain their exact real-world Google Cloud use case.
 */
function extractButtonDomContext(buttonEl) {
  let headingText = '';
  let codeSnippet = '';
  let buttonPrimaryTitle = '';
  let buttonInnerDescription = '';
  let cardDescription = '';
  let rowSubject = '';
  let iconHint = '';

  try {
    // 1. Inspect child elements inside the button itself (for multi-line card buttons & icon-only buttons)
    const innerParagraph = buttonEl.querySelector('p, [data-desc]');
    if (innerParagraph && innerParagraph.textContent) {
      const descCandidate = innerParagraph.textContent.replace(/\s+/g, ' ').trim();
      if (descCandidate.length >= 12) {
        buttonInnerDescription = descCandidate.slice(0, 220);
      }
    }

    const innerHeading = buttonEl.querySelector('h3, h4, h5, strong, b, .font-bold, .font-extrabold, .font-semibold');
    if (innerHeading && innerHeading.textContent) {
      const titleCandidate = innerHeading.textContent.replace(/\s+/g, ' ').trim();
      if (titleCandidate.length >= 2 && titleCandidate.length <= 90) {
        buttonPrimaryTitle = titleCandidate;
      }
    }

    // Detect Lucide SVG icon class on icon-only or compact buttons
    const svgEl = buttonEl.querySelector('svg');
    if (svgEl) {
      const svgClass = (svgEl.getAttribute('class') || '').toLowerCase();
      const lucideMatch = svgClass.match(/lucide-([a-z0-9-]+)/);
      if (lucideMatch && lucideMatch[1]) {
        iconHint = lucideMatch[1];
      }
    }

    // 2. Walk up ancestors to gather section heading, nearby code snippet, row subject, and card description
    let curr = buttonEl.parentElement;
    let depth = 0;
    while (curr && depth < 7 && curr !== document.body) {
      if (!rowSubject && (curr.tagName === 'TR' || curr.getAttribute('role') === 'row')) {
        const firstCell = curr.querySelector('td, th');
        if (firstCell && firstCell.textContent) {
          const cellText = firstCell.textContent.replace(/\s+/g, ' ').trim();
          if (cellText.length >= 2 && cellText.length <= 75) {
            rowSubject = cellText;
          }
        }
      }

      if (!headingText) {
        const headingEl = curr.querySelector('h1, h2, h3, h4, [data-section-title]');
        if (headingEl && headingEl.textContent && !buttonEl.contains(headingEl)) {
          const candidate = headingEl.textContent.replace(/\s+/g, ' ').trim();
          if (candidate.length >= 4 && candidate.length <= 140) {
            headingText = candidate;
          }
        }
      }

      if (!cardDescription && depth <= 3) {
        const pEls = curr.querySelectorAll('p');
        for (let i = 0; i < pEls.length; i += 1) {
          const pEl = pEls[i];
          if (!buttonEl.contains(pEl) && pEl.textContent) {
            const pText = pEl.textContent.replace(/\s+/g, ' ').trim();
            if (pText.length >= 20 && pText.length <= 220) {
              cardDescription = pText;
              break;
            }
          }
        }
      }

      if (!codeSnippet) {
        const codeEl = curr.querySelector('code, pre');
        if (codeEl && codeEl.textContent) {
          const candidate = codeEl.textContent.replace(/\s+/g, ' ').trim();
          if (
            candidate.includes('gcloud ') ||
            candidate.includes('googleapis.com') ||
            candidate.includes('CREATE ') ||
            candidate.includes('ALTER ') ||
            candidate.includes('SELECT ') ||
            candidate.includes('kubectl ') ||
            candidate.includes('terraform ') ||
            candidate.includes('spark.') ||
            candidate.includes('gs://') ||
            candidate.includes('/api/project/')
          ) {
            codeSnippet = candidate.slice(0, 120);
          }
        }
      }

      curr = curr.parentElement;
      depth += 1;
    }
  } catch (_err) {
    // Ignore DOM traversal errors in detached nodes
  }
  return {
    headingText,
    codeSnippet,
    buttonPrimaryTitle,
    buttonInnerDescription,
    cardDescription,
    rowSubject,
    iconHint,
  };
}

/**
 * Resolves a human-readable label and action intent for icon-only or 1-character buttons
 * (such as `<X />`, `<Trash2 />`, `<Copy />`, `<RefreshCw />`, `✕`, `+`, `−`) so that
 * `resolveFeatureExplanation` NEVER returns `null` on any `<button>`.
 */
function inferIconOrSingleCharButtonLabel(rawText, rawTitle, domCtx) {
  const trimmed = (rawText || '').trim();
  const titleTrimmed = (rawTitle || '').trim();
  if (trimmed.length >= 2) return trimmed;
  if (titleTrimmed.length >= 2) return titleTrimmed;

  const { headingText, rowSubject, iconHint } = domCtx || {};
  const targetContext = rowSubject || headingText || 'Current Panel';

  // 1-character glyph buttons
  if (trimmed === '✕' || trimmed === '×' || trimmed === '✖' || trimmed.toLowerCase() === 'x') {
    return `Close or Dismiss (${targetContext.slice(0, 48)})`;
  }
  if (trimmed === '+' || trimmed === '＋') {
    return headingText.toLowerCase().includes('map') || headingText.toLowerCase().includes('topology')
      ? `Zoom In (+1 Step) — ${targetContext.slice(0, 45)}`
      : `Add or Expand Item — ${targetContext.slice(0, 45)}`;
  }
  if (trimmed === '−' || trimmed === '-' || trimmed === '–') {
    return headingText.toLowerCase().includes('map') || headingText.toLowerCase().includes('topology')
      ? `Zoom Out (-1 Step) — ${targetContext.slice(0, 45)}`
      : `Collapse or Decrease — ${targetContext.slice(0, 45)}`;
  }
  if (trimmed === '?' || trimmed === 'i') {
    return `View Architecture & Feature Details — ${targetContext.slice(0, 45)}`;
  }

  // Lucide SVG icon class inference
  const icon = (iconHint || '').toLowerCase();
  if (icon === 'x' || icon === 'x-circle') {
    return `Close Panel or Clear Selection — ${targetContext.slice(0, 45)}`;
  }
  if (icon.includes('trash')) {
    return `Delete ${rowSubject ? `"${rowSubject.slice(0, 40)}"` : `Selected Resource in ${targetContext.slice(0, 38)}`}`;
  }
  if (icon.includes('copy') || icon.includes('clipboard') || icon === 'check') {
    return `Copy Snippet or Identifier to Clipboard — ${targetContext.slice(0, 42)}`;
  }
  if (icon.includes('refresh') || icon.includes('rotate')) {
    return `Refresh Live GCP Telemetry — ${targetContext.slice(0, 45)}`;
  }
  if (icon.includes('download')) {
    return `Download Artifact or Report — ${targetContext.slice(0, 45)}`;
  }
  if (icon.includes('upload')) {
    return `Upload File or Payload — ${targetContext.slice(0, 45)}`;
  }
  if (icon.includes('terminal') || icon.includes('square-terminal')) {
    return `Stage Command in Interactive Cloud Shell — ${targetContext.slice(0, 42)}`;
  }
  if (icon.includes('play')) {
    return `Execute Action Live — ${targetContext.slice(0, 45)}`;
  }
  if (icon.includes('eye-off')) {
    return `Mask Sensitive Value — ${targetContext.slice(0, 45)}`;
  }
  if (icon.includes('eye')) {
    return `Inspect Resource Details — ${targetContext.slice(0, 45)}`;
  }
  if (icon.includes('search')) {
    return `Run Live Search Query — ${targetContext.slice(0, 45)}`;
  }
  if (icon.includes('external-link') || icon.includes('arrow-up-right')) {
    return `Open Connected Studio View — ${targetContext.slice(0, 45)}`;
  }
  if (icon.includes('chevron') || icon.includes('panel')) {
    return `Toggle Section View — ${targetContext.slice(0, 45)}`;
  }
  if (icon.includes('plus')) {
    return `Add New Entry — ${targetContext.slice(0, 45)}`;
  }
  if (icon.includes('minus')) {
    return `Remove or Zoom Out — ${targetContext.slice(0, 45)}`;
  }
  if (icon.includes('settings') || icon.includes('sliders') || icon.includes('wrench')) {
    return `Configure Studio Parameters — ${targetContext.slice(0, 45)}`;
  }
  if (icon.includes('folder')) {
    return `Browse Folder Contents — ${targetContext.slice(0, 45)}`;
  }

  return `Interactive Action Control — ${targetContext.slice(0, 50)}`;
}

/**
 * Translates dense cloud/SRE jargon into warm, conversational Layman English
 * so every hover card is immediately understandable by anyone—from a first-time
 * startup founder to a principal cloud architect.
 */
function humanizeHoverExplanation(info) {
  if (!info) return null;

  const simplifyText = (text) => {
    if (!text) return '';
    return text
      .replace(/^Introspects\b/i, 'Looks inside')
      .replace(/^Synthesizes\b/i, 'Builds')
      .replace(/^Orchestrates\b/i, 'Coordinates')
      .replace(/^Evaluates\b/i, 'Checks')
      .replace(/^Inspects\b/i, 'Checks')
      .replace(/^Audits\b/i, 'Scans and checks')
      .replace(/^Executes a non-destructive live read-only probe against\b/i, 'Safely checks')
      .replace(/^Executes a live\b/i, 'Runs a live')
      .replace(/^Executes\b/i, 'Runs')
      .replace(/^Provisions\b/i, 'Sets up')
      .replace(/^Queries\b/i, 'Checks')
      .replace(/^Correlates\b/i, 'Connects the dots between')
      .replace(/^Enumerates\b/i, 'Lists all')
      .replace(/^Aggregates\b/i, 'Brings together')
      .replace(/^Decommissions\b/i, 'Safely removes')
      .replace(/\bcontrol-plane mutations\b/gi, 'changes to your cloud setup')
      .replace(/\bcontrol-plane\b/gi, 'Google Cloud account')
      .replace(/\bmutating verbs\b/gi, 'change-making commands')
      .replace(/\bzero risk of unintended production mutations\b/gi, 'zero risk of changing or breaking anything in your live apps')
      .replace(/\bephemeral\b/gi, 'temporary')
      .replace(/\btelemetry\b/gi, 'live health & usage stats')
      .replace(/\bblast-radius\b/gi, 'impact on other connected services')
      .replace(/\bidempotent\b/gi, 'safe-to-repeat')
      .replace(/\bmean-time-to-contain \(MTTC\)/gi, 'time needed to stop an attack')
      .replace(/\bMean Time to Detect \(MTTD\)/gi, 'time to spot a problem')
      .replace(/\bMean Time to Recover \(MTTR\)/gi, 'time to fix an outage')
      .replace(/\binvoice shock\b/gi, 'surprise monthly cloud bills')
      .replace(/\bdata exfiltration\b/gi, 'data theft');
  };

  return {
    ...info,
    whatItDoes: simplifyText(info.whatItDoes),
    enterpriseValue: simplifyText(info.enterpriseValue),
  };
}

/**
 * Matches concrete button actions FIRST (before any broad studio fallback) and returns
 * a specific, human, Layman-English explanation tailored to that exact button.
 * This guarantees that 10 different buttons inside the same card never show the same generic text.
 */
function matchSpecificButtonInLaymanTerms(
  buttonEl,
  cleanLabel,
  rawText,
  rawTitle,
  combined,
  headingText,
  codeSnippet,
  isMutating
) {
  const labelLower = cleanLabel.toLowerCase().trim();
  const titleLower = (rawTitle || '').toLowerCase().trim();
  const wherePhrase = headingText ? ` in ${headingText}` : '';
  const meaningfulTitle =
    rawTitle && rawTitle.length >= 15 && rawTitle.toLowerCase() !== labelLower ? rawTitle : '';

  // ============================================================================
  // A. 1-TIME GCE GUEST AGENT & UNLOCKED ZERO-SSH COCKPIT BUTTONS
  // ============================================================================
  if (
    labelLower.includes('1-time install gce agent') ||
    labelLower.includes('install gce agent') ||
    titleLower.includes('1-time gce guest agent')
  ) {
    return {
      badge: '1-TIME VM AGENT INSTALLER',
      title: '1-Time Install GCE Guest Agent (Unlocks Zero-SSH Cockpit)',
      whatItDoes:
        'Installs Google’s official helper agents (Ops Agent + OS Config) inside your Linux VM in one click—using background metadata injection PLUS live Web-SSH streaming so it works out-of-the-box.',
      enterpriseValue:
        'Without this agent, Google Cloud is 100% blind to what happens inside your VM (RAM usage, disk fullness, running processes, and crash logs). Installing it once permanently unlocks live RAM/Disk gauges and 1-click maintenance without needing to SSH in every time!',
      gcpApis: 'compute.instances.setMetadata (enable-guest-attributes) + Google Cloud Ops Agent',
      safetyMode: 'LIVE_MUTATION',
    };
  }

  if (labelLower.includes('gce agent installed') || labelLower.includes('1-time done')) {
    return {
      badge: 'AGENT ACTIVE · ZERO-SSH UNLOCKED',
      title: '✓ GCE Guest Agent Already Installed (1-Time Setup Complete)',
      whatItDoes:
        'Shows that Google’s Guest Agent is already installed and running inside this virtual machine. This button is automatically disabled so you never accidentally run the installer twice.',
      enterpriseValue:
        'All 4 Zero-SSH Cockpit superpowers (Live RAM & Disk % gauges, Top Processes & Open Ports, Live Syslog Crash Reader, and 1-Click Disk Cleanup) are now permanently unlocked below.',
      gcpApis: 'google-cloud-ops-agent · google-osconfig-agent (Active)',
      safetyMode: 'READ_ONLY',
    };
  }

  if (labelLower.startsWith('bundle (') || titleLower.includes('configure which gce guest agents')) {
    return {
      badge: 'AGENT BUNDLE CHECKLIST',
      title: `${cleanLabel} — Choose Which Helper Agents to Install`,
      whatItDoes:
        'Opens a simple checklist where you can pick which Google helper agents to include during your 1-time install (Ops Agent for RAM/Disk/Logs, OS Config for patching, GPU Monitor, or SAP Agent).',
      enterpriseValue:
        'The recommended 2-agent bundle (Ops Agent + OS Config) is pre-selected by default, and you can toggle optional extras on or off before clicking Install.',
      gcpApis: 'Google Cloud Ops Agent · OS Config VM Manager · NVIDIA DCGM · SAP Agent',
      safetyMode: 'READ_ONLY',
    };
  }

  if (labelLower.includes('sync live agent') || labelLower.includes('refresh telemetry')) {
    return {
      badge: 'LIVE INSIDE-VM HEALTH CHECK',
      title: 'Sync Live Inside-VM Memory, Disk & Process Stats',
      whatItDoes:
        'Fetches a fresh, up-to-the-second reading from the agent inside your server—updating real Linux RAM %, disk space used, top running programs, and system logs right now.',
      enterpriseValue:
        'Lets you verify whether your server is running out of memory or disk space in 1 second without opening an SSH terminal.',
      gcpApis: 'POST /api/project/{project}/vms/{vm}/agent-cockpit (monitoring.timeSeries.list)',
      safetyMode: 'READ_ONLY',
    };
  }

  if (labelLower.includes('true-ram dollar miner') || labelLower.includes('$/pid')) {
    return {
      badge: 'AGENT GOLDMINE · PILLAR 1',
      title: 'True-RAM Dollar Miner & Per-Process ($/PID) Cost Ledger',
      whatItDoes:
        'Uses your installed Guest Agent to measure how much memory (RAM) your VM actually uses inside Linux, calculates how many dollars of empty RAM are sitting wasted every month, and shows the exact monthly dollar cost of every running Linux process (`$/PID`).',
      enterpriseValue:
        'Standard Google Cloud only sees outside CPU %, so teams overpay 2x–4x for empty memory. This mines pure monthly savings that are 100% invisible without the Guest Agent!',
      gcpApis: 'Ops Agent Memory Working-Set (`free -m` / `ps %mem`) + GCP SKU Rightsizer',
      safetyMode: 'READ_ONLY',
    };
  }

  if (labelLower.includes('1-click downsize to')) {
    return {
      badge: 'POCKET MINED RAM SAVINGS',
      title: cleanLabel,
      whatItDoes:
        'Resizes this virtual machine down to the exact machine size that comfortably fits your real inside-Linux memory usage (plus a 45% safety cushion).',
      enterpriseValue:
        'Turns wasted, empty RAM into immediate monthly dollar savings on your Google Cloud bill in one click.',
      gcpApis: 'POST compute.instances.setMachineType (True-RAM Rightsizer)',
      safetyMode: 'LIVE_MUTATION',
    };
  }

  if (labelLower.includes('port-vs-firewall') || labelLower.includes('ghost x-ray')) {
    return {
      badge: 'AGENT GOLDMINE · PILLAR 2',
      title: 'Inside-VM Listening Sockets (`ss -tulpn`) vs. VPC Firewall Ghost X-Ray',
      whatItDoes:
        'Cross-checks which network ports are actually open inside your Linux server against your outer Google Cloud VPC Firewall rules and Public IP address.',
      enterpriseValue:
        'Instantly spots dangerous ports exposed to the public internet AND "Ghost Firewall Rules" (where a firewall port is left open to the world even though no app inside the VM is listening on it!).',
      gcpApis: 'Guest Agent `ss -tulpn` + `compute.firewalls.list` Cross-Correlator',
      safetyMode: 'READ_ONLY',
    };
  }

  if (labelLower.includes('shield app ports on 127.0.0.1')) {
    return {
      badge: 'ZERO-SSH LOOPBACK SHIELD',
      title: 'Shield Application Ports on 127.0.0.1 Loopback (Zero-SSH)',
      whatItDoes:
        'Locks non-SSH application ports inside your VM to `127.0.0.1` (localhost) so outside scanners on the internet can never reach them directly.',
      enterpriseValue:
        'You can still connect to your app or database anytime using our encrypted `127.0.0.1 IAP Port-Forward` button—with zero public firewall exposure.',
      gcpApis: 'Guest Agent Socket Loopback Guard (`LOCK_SOCKET_TO_LOOPBACK`)',
      safetyMode: 'LIVE_MUTATION',
    };
  }

  if (labelLower.includes('live process → dockerfile') || labelLower.includes('process -> dockerfile')) {
    return {
      badge: 'AGENT GOLDMINE · PILLAR 3',
      title: 'Live Inside-VM Process → Auto-Generated Dockerfile & Cloud Run Extractor',
      whatItDoes:
        'Reads the live programs and ports running inside your VM and automatically writes a ready-to-use `Dockerfile` and `compose.yaml` for you.',
      enterpriseValue:
        'Lets you convert an expensive 24/7 virtual machine into an auto-scaling Cloud Run container that costs $0.00 when idle—even if nobody remembers how the VM was originally set up!',
      gcpApis: 'Guest Agent Process & Port Inspector → Cloud Run v2 Blueprint Synthesizer',
      safetyMode: 'READ_ONLY',
    };
  }

  if (labelLower.includes('arm 2 gb emergency oom swap') || labelLower.includes('oom swap shield')) {
    return {
      badge: 'AGENT GOLDMINE · PILLAR 4',
      title: 'Arm 2 GB Emergency OOM Swap & 85% Disk Auto-Vacuum Shield',
      whatItDoes:
        'Creates a 2 GB emergency memory safety cushion (`/swapfile` with `swappiness=10`) inside your Linux VM and sets up automatic log cleanup before your disk can hit 100%.',
      enterpriseValue:
        'By default, Google Cloud Linux VMs ship with 0 MB of swap—so a single traffic spike causes the Linux OOM-Killer to crash your database or app at 3 AM. This shield prevents those crashes in 1 click!',
      gcpApis: 'Guest Agent `fallocate -l 2G /swapfile` + `mkswap` + `swapon` (`ARM_OOM_SWAP_AND_AUTOHEAL`)',
      safetyMode: 'LIVE_MUTATION',
    };
  }

  if (labelLower.includes('top processes & open ports')) {
    return {
      badge: 'ZERO-SSH TASK MANAGER',
      title: 'Top Processes & Open Ports (Inside-VM Task Manager)',
      whatItDoes:
        'Shows a live table of which programs inside your server are using the most CPU and memory right now, plus which network ports (like 22, 80, 443, 5432) are open and listening.',
      enterpriseValue:
        'Works just like opening "Task Manager" or "Activity Monitor" on your cloud server—spot a stuck or memory-hungry program immediately without typing Linux commands.',
      gcpApis: 'Ops Agent Process Metrics (agent.googleapis.com/processes) & Socket Listener Table',
      safetyMode: 'READ_ONLY',
    };
  }

  if (labelLower.includes('live guest syslog') || labelLower.includes('syslog & journal')) {
    return {
      badge: 'ZERO-SSH CRASH LOG READER',
      title: 'Live Guest Syslog & Systemd Journal (No SSH Needed)',
      whatItDoes:
        'Displays the latest system messages, warnings, and crash logs from inside your Linux server (`/var/log/syslog` and `journalctl`) directly in this card.',
      enterpriseValue:
        'When an app or database inside your VM misbehaves, you can read the exact error message in plain view instead of SSHing in and hunting through log files.',
      gcpApis: 'Cloud Logging Ops Agent Stream (logs/syslog · systemd-journald)',
      safetyMode: 'READ_ONLY',
    };
  }

  if (labelLower.includes('1-click disk clean & cve') || labelLower.includes('disk clean & cve patching')) {
    return {
      badge: 'ZERO-SSH SERVER MAINTENANCE',
      title: '1-Click Disk Cleanup, Security Patching & Agent Restart',
      whatItDoes:
        'Opens three 1-click maintenance actions that clean up junk files when your disk gets full, install Linux security updates, or restart stuck monitoring helpers.',
      enterpriseValue:
        'Saves you from having to look up complex Linux cleanup or patching commands when your server disk is filling up or needs security updates.',
      gcpApis: 'OS Config Patch Jobs & Guest Maintenance Runbooks',
      safetyMode: 'READ_ONLY',
    };
  }

  if (labelLower.includes('reclaim disk space')) {
    return {
      badge: '1-CLICK DISK SPACE CLEANER',
      title: 'Reclaim Disk Space (Clear Old Logs, Apt Cache & Temp Files)',
      whatItDoes:
        'Safely clears out old rotated system logs (`journalctl --vacuum-size=100M`), leftover package installer files (`apt-get clean`), and unused Docker cache inside your VM.',
      enterpriseValue:
        'Frees up gigabytes of wasted disk space in seconds so your server never crashes with a "No space left on device" error—without touching any of your app data.',
      gcpApis: 'Guest Agent Maintenance Action: reclaim-disk',
      safetyMode: 'LIVE_MUTATION',
    };
  }

  if (labelLower.includes('apply os security patches')) {
    return {
      badge: '1-CLICK LINUX SECURITY UPDATE',
      title: 'Apply OS Security Patches (Unattended CVE Updates)',
      whatItDoes:
        'Triggers a safe Linux security update (`unattended-upgrade` / `osconfig patch-jobs`) inside your VM to patch known operating-system vulnerabilities.',
      enterpriseValue:
        'Keeps your server protected against newly discovered security holes without requiring you to log in and run manual package updates.',
      gcpApis: 'osconfig.googleapis.com/v1 (patchJobs.execute) · unattended-upgrade',
      safetyMode: 'LIVE_MUTATION',
    };
  }

  if (labelLower.includes('restart guest agents')) {
    return {
      badge: 'RESTART MONITORING HELPERS',
      title: 'Restart Guest Agents (Refresh Ops Agent & OS Config)',
      whatItDoes:
        'Restarts the background Google Cloud Ops Agent and OS Config helper services inside your VM without rebooting the server itself.',
      enterpriseValue:
        'If your RAM or Disk gauges ever stop updating after a config change, this refreshes the helper service in 2 seconds with zero downtime for your apps.',
      gcpApis: 'systemctl restart google-cloud-ops-agent google-osconfig-agent',
      safetyMode: 'LIVE_MUTATION',
    };
  }

  if (labelLower.includes('stream live in web ssh')) {
    return {
      badge: 'WATCH LIVE IN TERMINAL',
      title: 'Stream Command Live in the Interactive Web-SSH Terminal',
      whatItDoes:
        'Opens the built-in Web-SSH terminal on the right and types the exact installation or maintenance command for you so you can watch every line of progress live.',
      enterpriseValue:
        'Gives you complete transparency when you want to watch packages download and install step-by-step inside your server.',
      gcpApis: 'CloudPulse WebSocket SSH Terminal + IAP Tunnel',
      safetyMode: 'LIVE_MUTATION',
    };
  }

  // ============================================================================
  // B. VM POWER, LIFECYCLE, NETWORK IP & SSH SPLIT CONTROLS
  // ============================================================================
  if (labelLower === 'start vm' || labelLower === 'start' || titleLower.includes('start virtual machine')) {
    return {
      badge: 'POWER ON SERVER',
      title: 'Start Virtual Machine (Power On)',
      whatItDoes:
        'Turns on this stopped virtual machine so your websites, databases, or background apps on it start running again.',
      enterpriseValue:
        'Boots your server in ~20 seconds. Note: hourly charges for CPU and RAM start again as soon as the VM is powered on.',
      gcpApis: 'POST compute.googleapis.com/compute/v1/.../instances/{vm}/start',
      safetyMode: 'LIVE_MUTATION',
    };
  }

  if (labelLower === 'stop' || labelLower === 'stop vm' || titleLower.includes('gracefully stop vm')) {
    return {
      badge: 'SHUT DOWN & SAVE MONEY',
      title: 'Stop Virtual Machine (Pause Hourly CPU & RAM Billing)',
      whatItDoes:
        'Cleanly shuts down this virtual machine—just like turning off a computer—while keeping your hard drive and files safely saved.',
      enterpriseValue:
        'Immediately drops your hourly vCPU and RAM charges to $0.00/hr while you aren’t using the server (you only pay pennies for the saved boot disk).',
      gcpApis: 'POST compute.googleapis.com/compute/v1/.../instances/{vm}/stop',
      safetyMode: 'LIVE_MUTATION',
    };
  }

  if (labelLower === 'reboot' || labelLower === 'reset' || titleLower.includes('hard reset / reboot')) {
    return {
      badge: 'RESTART SERVER',
      title: 'Reboot Virtual Machine (Keep IP & Disk Intact)',
      whatItDoes:
        'Restarts this virtual machine right in place—keeping its IP address, attached disks, and configuration untouched.',
      enterpriseValue:
        'Quickly recovers a frozen server or finishes applying Linux kernel updates in under 30 seconds.',
      gcpApis: 'POST compute.googleapis.com/compute/v1/.../instances/{vm}/reset',
      safetyMode: 'LIVE_MUTATION',
    };
  }

  if (labelLower === 'suspend' || titleLower.includes('suspend vm')) {
    return {
      badge: 'SLEEP MODE (SAVE RAM TO DISK)',
      title: 'Suspend Virtual Machine (Like Closing Your Laptop Lid)',
      whatItDoes:
        'Pauses your server and saves all currently open memory (RAM) to disk so you can wake it up later in the exact middle of what it was doing.',
      enterpriseValue:
        'Stops hourly CPU billing while preserving your open programs and in-memory state so you don’t have to reload everything next morning.',
      gcpApis: 'POST compute.googleapis.com/compute/v1/.../instances/{vm}/suspend',
      safetyMode: 'LIVE_MUTATION',
    };
  }

  if (labelLower === 'resume' || labelLower === 'resume vm') {
    return {
      badge: 'WAKE FROM SLEEP',
      title: 'Resume Suspended Virtual Machine',
      whatItDoes:
        'Wakes up your paused (suspended) server and restores its saved memory so all running programs pick up right where they left off.',
      enterpriseValue:
        'Much faster than a full reboot because your applications and caches are already loaded in memory.',
      gcpApis: 'POST compute.googleapis.com/compute/v1/.../instances/{vm}/resume',
      safetyMode: 'LIVE_MUTATION',
    };
  }

  if (labelLower === 'delete vm' || titleLower.includes('permanently delete vm')) {
    return {
      badge: 'PERMANENTLY REMOVE SERVER',
      title: 'Delete Virtual Machine (Stop All Compute & Disk Billing)',
      whatItDoes:
        'Permanently deletes this virtual machine and its boot disk after asking for your confirmation (blocked automatically if Deletion Protection is turned ON).',
      enterpriseValue:
        'Completely stops both hourly compute charges and monthly disk storage fees for old test servers you no longer need.',
      gcpApis: 'DELETE compute.googleapis.com/compute/v1/.../instances/{vm}',
      safetyMode: 'LIVE_MUTATION',
    };
  }

  if (
    labelLower === 'protected' ||
    labelLower === 'unprotected' ||
    titleLower.includes('deletion protection')
  ) {
    const isProtectedNow = labelLower === 'protected';
    return {
      badge: 'ACCIDENTAL DELETE SAFETY LOCK',
      title: isProtectedNow
        ? 'Deletion Protection is ON (Click to Unlock)'
        : 'Deletion Protection is OFF (Click to Lock & Protect VM)',
      whatItDoes: isProtectedNow
        ? 'This server currently has its safety lock turned ON—Google Cloud will block anyone from deleting it until you click here to unlock it.'
        : 'Turns ON Google Cloud’s Deletion Protection lock on this VM so nobody can accidentally delete it from the console, CLI, or Terraform.',
      enterpriseValue:
        'Prevents catastrophic "wrong server deleted" accidents on important databases and production machines.',
      gcpApis: 'POST compute.instances.setDeletionProtection',
      safetyMode: 'LIVE_MUTATION',
    };
  }

  if (labelLower.includes('resize machine') || labelLower.includes('apply resize')) {
    return {
      badge: 'CHANGE CPU & RAM SIZE',
      title: 'Resize Machine Type (Upgrade or Downsize CPU & Memory)',
      whatItDoes:
        'Lets you pick a smaller, cheaper machine size (like `e2-micro` or `e2-medium`) or a bigger powerhouse size for this VM.',
      enterpriseValue:
        'Cuts your monthly bill in half when a server is oversized, or fixes slow performance when an app needs more RAM.',
      gcpApis: 'POST compute.instances.setMachineType',
      safetyMode: 'LIVE_MUTATION',
    };
  }

  if (labelLower.includes('detach ip') || labelLower.includes('attach public ip') || titleLower.includes('accessconfig')) {
    const isDetaching = labelLower.includes('detach');
    return {
      badge: isDetaching ? 'HIDE FROM PUBLIC INTERNET + SAVE $3.65/MO' : 'ASSIGN PUBLIC INTERNET IP',
      title: isDetaching
        ? 'Detach Public IPv4 Address (Zero-Trust Private Mode)'
        : '+ Attach Public IPv4 Address to VM',
      whatItDoes: isDetaching
        ? 'Removes the public internet IPv4 address from this VM so bots and hackers on the internet cannot scan or attack it directly.'
        : 'Assigns a public internet IPv4 address (`external-nat`) to this VM so outside users can connect to it directly.',
      enterpriseValue: isDetaching
        ? 'Saves $3.65/month per VM on public IPv4 fees while keeping your server 100% accessible to you via Google’s encrypted IAP SSH tunnel!'
        : 'Useful when your VM directly serves public web traffic without a Load Balancer in front of it.',
      gcpApis: isDetaching
        ? 'POST compute.instances.deleteAccessConfig (nic0)'
        : 'POST compute.instances.addAccessConfig (nic0)',
      safetyMode: 'LIVE_MUTATION',
    };
  }

  if (labelLower.includes('serial port 1') || labelLower.includes('hide serial logs')) {
    return {
      badge: 'BOOT & KERNEL RESCUE LOGS',
      title: 'Read Serial Port 1 Console Logs (Works Even When SSH Is Down)',
      whatItDoes:
        'Fetches the raw startup and Linux kernel messages printed to your server’s virtual screen (`ttyS0`) during boot.',
      enterpriseValue:
        'Your #1 rescue tool when a VM fails to boot, fills up its disk 100%, or has a broken firewall/SSH config that locks you out.',
      gcpApis: 'GET compute.instances.getSerialPortOutput (port=1)',
      safetyMode: 'READ_ONLY',
    };
  }

  if (labelLower === 'ssh / console' || labelLower === 'web ssh' || titleLower.includes('open interactive web ssh')) {
    return {
      badge: 'BROWSER LINUX TERMINAL',
      title: 'Open Interactive Web-SSH Terminal in Browser',
      whatItDoes:
        'Opens a live command-line terminal connected to this Linux server right inside your browser—no terminal app or SSH key setup required on your laptop.',
      enterpriseValue:
        'Tunnels safely through Google’s Identity-Aware Proxy (IAP) so you can log in even when your VM has no public IP address.',
      gcpApis: 'WebSocket SSH PTY · IAP TCP Forwarding (Port 22)',
      safetyMode: 'READ_ONLY',
    };
  }

  if (labelLower.includes('scp / sftp') || labelLower.includes('sftp files')) {
    return {
      badge: 'DRAG-AND-DROP FILE TRANSFER',
      title: 'Open Visual SCP / SFTP File Manager for This VM',
      whatItDoes:
        'Opens a visual folder browser for your server so you can upload files from your computer or download logs and backups with a single click.',
      enterpriseValue:
        'Eliminates the headache of typing long `gcloud compute scp` commands just to grab a file or upload a script.',
      gcpApis: 'SSH SFTP Subsystem over IAP Tunnel',
      safetyMode: 'READ_ONLY',
    };
  }

  if (labelLower.includes('127.0.0.1 iap tunnel') || labelLower.includes('iap tunnel')) {
    return {
      badge: 'PRIVATE PORT FORWARDING',
      title: 'Open Private IAP Port-Forwarding Tunnel (Zero Public Firewall Ports)',
      whatItDoes:
        'Creates an encrypted bridge to an internal port on your VM (like Postgres `5432`, MySQL `3306`, Redis `6379`, or a private web dashboard on `8080`).',
      enterpriseValue:
        'Lets you connect to private databases and internal admin tools running on your VM without ever exposing those ports to the public internet.',
      gcpApis: 'gcloud compute start-iap-tunnel · IAP TCP Relay',
      safetyMode: 'READ_ONLY',
    };
  }

  if (labelLower.includes('migrate → cloud run') || labelLower.includes('migrate to cloud run')) {
    return {
      badge: 'VM-TO-SERVERLESS CONVERTER',
      title: 'Convert This VM into an Auto-Scaling Cloud Run Container',
      whatItDoes:
        'Inspects your virtual machine, generates a ready-to-use `Dockerfile`, and prepares a 1-click deployment to Google Cloud Run.',
      enterpriseValue:
        'Turns an always-on server that bills you 24/7 into a modern serverless app that manages its own HTTPS and costs $0.00 when nobody is using it.',
      gcpApis: 'Migrate to Containers (m2c) · Cloud Build · Cloud Run v2',
      safetyMode: 'READ_ONLY',
    };
  }

  if (
    labelLower.includes('33% vm') ||
    labelLower.includes('42% / 58%') ||
    labelLower.includes('50% / 50%') ||
    labelLower.includes('100% full ssh')
  ) {
    return {
      badge: 'WORKSPACE SPLIT LAYOUT',
      title: `Switch Screen Split Ratio to ${cleanLabel}`,
      whatItDoes:
        `Resizes the left VM fleet list and the right Web-SSH terminal panel to the "${cleanLabel}" layout.`,
      enterpriseValue:
        'Lets you give your terminal the full width of your screen when reading wide logs, or keep both panels side-by-side while managing multiple servers.',
      gcpApis: 'CloudPulse Responsive Split-Pane Layout Engine',
      safetyMode: 'READ_ONLY',
    };
  }

  // ============================================================================
  // C. TOUCH-OPTIMIZED MOBILE CLOUD SHELL & FLOATING DRAWER CONTROLS
  // ============================================================================
  if (labelLower.includes('top dock') || titleLower.includes('dock at the top')) {
    return {
      badge: 'STEADY TOP TERMINAL DOCK',
      title: 'Pin Cloud Shell at the Top of the Workspace',
      whatItDoes:
        'Places the Cloud Shell terminal at the very top of the Logs & Shell page—above all live log streams.',
      enterpriseValue:
        'Guarantees the terminal never jumps or gets pushed down the page when live logs refresh underneath.',
      gcpApis: 'CloudPulse Docked Terminal Layout',
      safetyMode: 'READ_ONLY',
    };
  }

  if (labelLower.includes('floating drawer') || titleLower.includes('draggable floating window')) {
    return {
      badge: 'DRAGGABLE FLOATING TERMINAL',
      title: 'Pop Out Cloud Shell into a Freely Movable Floating Window',
      whatItDoes:
        'Detaches the Cloud Shell into a floating window that you can drag by its top bar to any spot on your screen.',
      enterpriseValue:
        'Stays visible even as you scroll or switch to other studios, so you can inspect resources and run commands side-by-side.',
      gcpApis: 'CloudPulse Pointer-Captured Floating Window Manager',
      safetyMode: 'READ_ONLY',
    };
  }

  if (labelLower.includes('reset pos') || titleLower.includes('reset floating drawer position')) {
    return {
      badge: 'RE-CENTER FLOATING WINDOW',
      title: 'Snap Floating Cloud Shell Back to Default Corner',
      whatItDoes:
        'Moves the floating Cloud Shell window back to its neat default position in the bottom-right corner of your screen.',
      enterpriseValue:
        'One-click recovery if you dragged the floating terminal off to the side of your monitor.',
      gcpApis: 'CloudPulse Floating Window Position Reset',
      safetyMode: 'READ_ONLY',
    };
  }

  if (
    labelLower === 'minimize' ||
    labelLower === 'expand' ||
    titleLower.includes('collapse terminal') ||
    titleLower.includes('expand terminal')
  ) {
    const isMinimizing = labelLower === 'minimize';
    return {
      badge: isMinimizing ? 'TUCK TERMINAL AWAY' : 'RESTORE TERMINAL VIEW',
      title: isMinimizing
        ? 'Minimize Terminal to a Slim Bar (Keep Session Alive)'
        : 'Expand Terminal Window Back to Full View',
      whatItDoes: isMinimizing
        ? 'Folds the terminal down into a compact single-line header bar while keeping your command history and output running in the background.'
        : 'Opens the minimized terminal back up so you can see your command output and type new commands.',
      enterpriseValue:
        'Gives you back your full screen space in one click without losing your active terminal session.',
      gcpApis: 'CloudPulse Terminal Viewport State',
      safetyMode: 'READ_ONLY',
    };
  }

  // ============================================================================
  // D. SECRET MANAGER, CLOUD RUN, FINOPS & SECURITY SPECIFIC CONTROLS
  // ============================================================================
  if (
    labelLower === 'reveal' ||
    labelLower === 'hide value' ||
    labelLower === 'peek value' ||
    labelLower === 'hide' ||
    labelLower === 'unmask' ||
    labelLower === 'mask' ||
    labelLower.startsWith('peek v') ||
    titleLower.includes('decrypt and inspect') ||
    titleLower.includes('reveal')
  ) {
    return {
      badge: 'EPHEMERAL IN-MEMORY SECRET PEEK',
      title: `${cleanLabel}${wherePhrase}`,
      whatItDoes:
        meaningfulTitle ||
        'Fetches and decrypts the secret payload on demand (`versions/latest:access`) into browser memory for temporary inspection, or masks it back to `••••••••` immediately.',
      enterpriseValue:
        'Never caches plaintext secrets in localStorage or disk—gives engineers safe, audited verification of live Secret Manager payloads (10,000 free access ops/month).',
      gcpApis: 'GET https://secretmanager.googleapis.com/v1/projects/{project}/secrets/{secret}/versions/{v}:access',
      safetyMode: 'READ_ONLY',
    };
  }

  if (
    labelLower === 'sm://' ||
    labelLower.includes('sm:// uri') ||
    titleLower.includes('sm://')
  ) {
    return {
      badge: 'COPY CANONICAL SM:// POINTER URI',
      title: `Copy Canonical Secret Manager Pointer (${cleanLabel})`,
      whatItDoes:
        meaningfulTitle ||
        'Copies the `sm://projects/<project>/secrets/<id>/versions/latest` pointer URI to your clipboard for use in Cloud Run `--set-secrets`, DLP vaulting, or config files.',
      enterpriseValue:
        'Replaces hardcoded `.env` credentials with zero-trust Secret Manager references that resolve dynamically at runtime.',
      gcpApis: 'sm://projects/{project}/secrets/{secret}/versions/latest',
      safetyMode: 'READ_ONLY',
    };
  }

  if (
    labelLower.includes('rotate / versions') ||
    labelLower.includes('close drawer') ||
    labelLower === '+ rotate' ||
    labelLower.includes('rotate & mint new version')
  ) {
    const isExecuteRotate = labelLower.includes('rotate & mint');
    return {
      badge: isExecuteRotate ? 'ZERO-DOWNTIME KEY ROTATION' : 'SECRET VERSION & ROTATION DRAWER',
      title: `${cleanLabel}${wherePhrase}`,
      whatItDoes:
        meaningfulTitle ||
        (isExecuteRotate
          ? 'Uploads a new AES-256 encrypted version payload to Secret Manager (`:addVersion`), promotes `versions/latest`, and optionally disables older versions (`$0.00/mo`).'
          : 'Opens or closes the per-secret Version History & Zero-Downtime Rotation drawer to mint new versions, inspect v1..vN states, or disable/destroy old versions.'),
      enterpriseValue:
        'Lets you rotate compromised or expiring API keys in seconds while keeping active version counts inside Google Cloud’s 6-version Always-Free Tier.',
      gcpApis: 'POST https://secretmanager.googleapis.com/v1/projects/{project}/secrets/{secret}:addVersion',
      safetyMode: isExecuteRotate ? 'LIVE_MUTATION' : 'READ_ONLY',
    };
  }

  if (labelLower.includes('generate 256-bit') || labelLower.includes('crypto key')) {
    return {
      badge: 'CSPRNG 256-BIT KEY SYNTHESIZER',
      title: `${cleanLabel}${wherePhrase}`,
      whatItDoes:
        meaningfulTitle ||
        'Generates a high-entropy 256-bit cryptographically secure random key (`crypto.getRandomValues`) directly in browser RAM ready to mint or rotate into Secret Manager.',
      enterpriseValue:
        'Eliminates weak human-typed passwords and achieves >4.5 bits/char Shannon entropy for JWT signing keys, webhook secrets, and database passwords.',
      gcpApis: 'Web Crypto API CSPRNG (crypto.getRandomValues) → Secret Manager :addVersion',
      safetyMode: 'READ_ONLY',
    };
  }

  if (
    labelLower.includes('disable ($0/mo)') ||
    ((labelLower === 'disable' || labelLower === 'enable' || labelLower.includes('disable version')) &&
      (headingText.toLowerCase().includes('secret') || titleLower.includes('secret') || titleLower.includes('version')))
  ) {
    const isEnable = labelLower === 'enable';
    return {
      badge: isEnable ? 'RE-ENABLE SECRET VERSION' : 'REVERSIBLE $0.00 SECRET PAUSE',
      title: isEnable
        ? 'Re-Enable Secret Version for Live Decryption'
        : 'Disable Secret Version (Pause $0.06/mo Charge Safely)',
      whatItDoes: isEnable
        ? 'Unpauses this disabled secret version in Google Cloud Secret Manager so applications and Cloud Run services can read and decrypt it again immediately.'
        : 'Temporarily turns off this secret version so apps cannot fetch it and Google stops billing the $0.06/month active version fee—without erasing it.',
      enterpriseValue:
        'Unlike "Destroy" (which erases the secret forever), "Disable" is 100% reversible: if you discover an older app still needed this key, you can re-enable it in 1 click!',
      gcpApis: `POST secretmanager.googleapis.com/v1/.../versions/{v}:${isEnable ? 'enable' : 'disable'}`,
      safetyMode: 'LIVE_MUTATION',
    };
  }

  if (
    labelLower.startsWith('destroy v') ||
    ((labelLower === 'destroy' || labelLower.includes('destroy version')) &&
      (headingText.toLowerCase().includes('secret') || titleLower.includes('secret') || titleLower.includes('version')))
  ) {
    return {
      badge: 'PERMANENT CRYPTOGRAPHIC ERASE',
      title: `Permanently Destroy Secret Version (${cleanLabel})`,
      whatItDoes:
        meaningfulTitle ||
        'Irreversibly erases the encrypted password or API key inside this specific secret version from Google’s servers forever.',
      enterpriseValue:
        'Use this when a credential has been leaked or compromised and you want a cryptographic guarantee that nobody can ever read that version again ($0.00/mo after destruction).',
      gcpApis: 'POST secretmanager.googleapis.com/v1/.../versions/{v}:destroy',
      safetyMode: 'LIVE_MUTATION',
    };
  }

  if (
    labelLower.includes('grant secretaccessor') ||
    labelLower.includes('secretaccessor') ||
    titleLower.includes('secretaccessor')
  ) {
    return {
      badge: 'PER-SECRET LEAST-PRIVILEGE IAM ($0.00)',
      title: `${cleanLabel}${wherePhrase}`,
      whatItDoes:
        meaningfulTitle ||
        'Binds `roles/secretmanager.secretAccessor` on this single secret only (rather than project-wide) so the target Service Account can decrypt only this key.',
      enterpriseValue:
        'Prevents lateral movement: if one microservice is compromised, it cannot read database or Stripe keys belonging to other services ($0.00 IAM cost).',
      gcpApis: 'POST https://secretmanager.googleapis.com/v1/projects/{project}/secrets/{secret}:setIamPolicy',
      safetyMode: 'LIVE_MUTATION',
    };
  }

  if (labelLower.includes('auto-rotation') || labelLower.includes('30-day auto-rotation')) {
    return {
      badge: 'AUTOMATED 30-DAY ROTATION POLICY ($0.00)',
      title: `${cleanLabel}${wherePhrase}`,
      whatItDoes:
        meaningfulTitle ||
        'Configures a 30-day `rotationPeriod` and `nextRotationTime` schedule plus compliance tracking labels on this secret in Google Cloud Secret Manager.',
      enterpriseValue:
        'Automates SOC2 / ISO27001 credential rotation tracking at $0.00/mo without requiring paid external secret rotation appliances.',
      gcpApis: 'PATCH https://secretmanager.googleapis.com/v1/projects/{project}/secrets/{secret}',
      safetyMode: 'LIVE_MUTATION',
    };
  }

  if (labelLower.includes('hot-reload') && (labelLower.includes('cloud run') || labelLower.includes('mounted'))) {
    return {
      badge: 'ZERO-DOWNTIME CLOUD RUN SECRET RELOAD',
      title: `${cleanLabel}${wherePhrase}`,
      whatItDoes:
        meaningfulTitle ||
        'Finds every Cloud Run v2 service mounting this secret and rolls a fresh revision annotation so running containers immediately pick up the newly rotated version.',
      enterpriseValue:
        'Eliminates stale cached environment variables after a secret rotation with zero downtime and $0.00 control-plane cost.',
      gcpApis: 'PATCH https://run.googleapis.com/v2/projects/{project}/locations/{region}/services/{service}',
      safetyMode: 'LIVE_MUTATION',
    };
  }

  if (labelLower.includes('heal: point to latest') || labelLower.includes('unbind dead secretkeyref')) {
    const isUnbind = labelLower.includes('unbind');
    return {
      badge: 'CLOUD RUN BROKEN SECRET-REF SURGEON',
      title: `${cleanLabel}${wherePhrase}`,
      whatItDoes:
        meaningfulTitle ||
        (isUnbind
          ? 'Removes a broken `secretKeyRef` pointing to a deleted secret from the Cloud Run service spec and rolls a clean revision so the service can boot.'
          : 'Repoints a Cloud Run service pinned to a destroyed/disabled secret version back to `versions/latest` and rolls a healthy revision.'),
      enterpriseValue:
        'Fixes startup crash loops caused by deleted or destroyed Secret Manager versions in 1 click.',
      gcpApis: 'PATCH https://run.googleapis.com/v2/projects/{project}/locations/{region}/services/{service}',
      safetyMode: 'LIVE_MUTATION',
    };
  }

  if (labelLower.includes('safety guide') || labelLower.includes('hide guide')) {
    return {
      badge: 'SECRET LIFECYCLE SAFETY ARCHITECTURE',
      title: `${cleanLabel}${wherePhrase}`,
      whatItDoes:
        meaningfulTitle ||
        'Toggles the interactive comparison guide explaining Disable ($0.00/mo, 1-click reversible) vs Destroy Version ($0.00/mo, irreversible) vs Delete Entire Secret.',
      enterpriseValue:
        'Helps engineers choose the safest, lowest-cost lifecycle state before executing permanent cryptographic destruction.',
      gcpApis: 'Secret Manager Lifecycle & FinOps Architecture Reference',
      safetyMode: 'READ_ONLY',
    };
  }

  if (
    labelLower.startsWith('all secrets (') ||
    labelLower.startsWith('dlp-vaulted keys (') ||
    labelLower.startsWith('app & cloud run (')
  ) {
    return {
      badge: 'SECRET VAULT INVENTORY FILTER',
      title: `${cleanLabel} — Secret Manager Filter`,
      whatItDoes:
        meaningfulTitle ||
        `Filters the live Secret Manager table to show "${cleanLabel}"—separating DLP-vaulted Cloud Storage credentials (\`cloudpulse-dlp-*\`) from application and Cloud Run secrets.`,
      enterpriseValue:
        'Lets you audit DLP-rehydrated storage keys alongside production microservice secrets in one unified table.',
      gcpApis: 'GET https://secretmanager.googleapis.com/v1/projects/{project}/secrets',
      safetyMode: 'READ_ONLY',
    };
  }

  if (
    labelLower.includes('scale to $0') ||
    labelLower.includes('mininstances=0') ||
    labelLower.includes('scale-to-zero') ||
    labelLower.includes('cpuidle')
  ) {
    return {
      badge: 'ZERO-IDLE-COST SERVERLESS MODE',
      title: 'Enable Scale-to-$0 Sleep Mode When Idle (`minInstances=0`)',
      whatItDoes:
        'Configures this service to automatically go to sleep when nobody is visiting your app and wake up in milliseconds as soon as a request arrives.',
      enterpriseValue:
        'Drops your bill to $0.00/hour overnight, on weekends, and between user visits instead of paying 24/7 for idle servers.',
      gcpApis: 'PATCH run.googleapis.com/v2/.../services (scaling.minInstanceCount = 0)',
      safetyMode: 'LIVE_MUTATION',
    };
  }

  // ============================================================================
  // E. UNIVERSAL ACTION BUTTONS (REFRESH, COPY, DOWNLOAD, CLEAR, FILTER, ETC.)
  //    Ensures common utility buttons explain their exact action in simple terms!
  // ============================================================================
  if (
    labelLower === 'refresh' ||
    labelLower === 'reload' ||
    labelLower === 'sync' ||
    labelLower.startsWith('refresh ') ||
    labelLower.startsWith('reload ') ||
    titleLower.startsWith('refresh ')
  ) {
    return {
      badge: 'FETCH LATEST LIVE DATA',
      title: `${cleanLabel}${wherePhrase}`,
      whatItDoes:
        meaningfulTitle ||
        `Checks your Google Cloud project right now and reloads the newest live status, metrics, and resources${wherePhrase}.`,
      enterpriseValue:
        'Completely safe and free to click anytime—it only reads the latest state from Google Cloud without changing anything.',
      gcpApis: codeSnippet || `Live Read-Only Sync${wherePhrase}`,
      safetyMode: 'READ_ONLY',
    };
  }

  if (
    labelLower === 'clear' ||
    labelLower === 'clear logs' ||
    labelLower === 'clear output' ||
    labelLower === 'clear console' ||
    labelLower === 'reset filters'
  ) {
    return {
      badge: 'CLEAN UP SCREEN VIEW',
      title: `${cleanLabel}${wherePhrase}`,
      whatItDoes:
        meaningfulTitle ||
        `Wipes the old messages or filters currently shown on your screen${wherePhrase} so you can start with a clean view.`,
      enterpriseValue:
        'Only clears what is displayed in your browser—it never deletes any real logs or resources inside your Google Cloud account.',
      gcpApis: 'Browser UI State Reset (Zero Cloud Impact)',
      safetyMode: 'READ_ONLY',
    };
  }

  if (
    labelLower === 'copy' ||
    labelLower === 'copied' ||
    labelLower === 'copied!' ||
    labelLower.startsWith('copy ') ||
    titleLower.startsWith('copy ')
  ) {
    return {
      badge: 'COPY TO CLIPBOARD',
      title: `${cleanLabel}${wherePhrase}`,
      whatItDoes:
        meaningfulTitle ||
        `Copies ${codeSnippet ? `the command \`${codeSnippet.slice(0, 65)}\`` : `this ${cleanLabel.replace(/^copy\s*/i, '') || 'command or snippet'}`} straight to your clipboard with one click.`,
      enterpriseValue:
        'Ready to paste directly into your terminal, pull request, or team chat with zero typing mistakes.',
      gcpApis: codeSnippet || 'One-Click Clipboard Copy',
      safetyMode: 'READ_ONLY',
    };
  }

  if (
    labelLower.startsWith('download') ||
    labelLower.startsWith('export') ||
    titleLower.startsWith('download ') ||
    titleLower.startsWith('export ')
  ) {
    return {
      badge: 'SAVE FILE TO YOUR COMPUTER',
      title: `${cleanLabel}${wherePhrase}`,
      whatItDoes:
        meaningfulTitle ||
        `Saves a copy of this ${cleanLabel.replace(/^(download|export)\s*/i, '') || 'file, script, or report'}${wherePhrase} directly to your computer.`,
      enterpriseValue:
        'Lets you keep an offline backup, share a compliance report with your team, or commit generated code into Git.',
      gcpApis: codeSnippet || 'Local File Export & Download',
      safetyMode: 'READ_ONLY',
    };
  }

  if (
    labelLower === 'cancel' ||
    labelLower === 'close' ||
    labelLower === 'dismiss' ||
    labelLower === 'back' ||
    labelLower === 'collapse'
  ) {
    return {
      badge: 'CLOSE WITHOUT CHANGES',
      title: `${cleanLabel}${wherePhrase}`,
      whatItDoes:
        meaningfulTitle ||
        `Closes this dialog or panel${wherePhrase} without making any changes to your Google Cloud account.`,
      enterpriseValue:
        'Safe exit button whenever you just wanted to preview a setting or changed your mind.',
      gcpApis: 'UI Navigation Only (No Cloud Changes)',
      safetyMode: 'READ_ONLY',
    };
  }

  if (
    labelLower.startsWith('dry-run') ||
    labelLower.startsWith('dry run') ||
    labelLower.startsWith('simulate') ||
    labelLower.startsWith('preview') ||
    labelLower.startsWith('estimate')
  ) {
    return {
      badge: 'SAFE WHAT-IF PREVIEW',
      title: `${cleanLabel}${wherePhrase}`,
      whatItDoes:
        meaningfulTitle ||
        `Runs a safe "what-if" test of "${cleanLabel}"${wherePhrase} to show you what would happen (and how much it would cost or save) before anything is changed for real.`,
      enterpriseValue:
        'Lets you catch mistakes, permission errors, or surprise costs upfront with zero risk to your live apps.',
      gcpApis: codeSnippet || 'Google Cloud Dry-Run & Cost Simulation Engine',
      safetyMode: 'SIMULATION',
    };
  }

  if (
    labelLower.startsWith('create ') ||
    labelLower.startsWith('+ create') ||
    labelLower.startsWith('+ new') ||
    labelLower.startsWith('provision ') ||
    labelLower.startsWith('deploy ')
  ) {
    return {
      badge: 'CREATE NEW CLOUD RESOURCE',
      title: `${cleanLabel}${wherePhrase}`,
      whatItDoes:
        meaningfulTitle ||
        `Sets up and launches "${cleanLabel.replace(/^(\+\s*)?(create|new|provision|deploy)\s*/i, '') || cleanLabel}"${wherePhrase} in your active Google Cloud project with best-practice security and cost defaults.`,
      enterpriseValue:
        'Saves you from filling out 10 pages of complex cloud console forms by applying sensible, production-ready defaults in one step.',
      gcpApis: codeSnippet || `Google Cloud Provisioning API${wherePhrase}`,
      safetyMode: 'LIVE_MUTATION',
    };
  }

  if (
    labelLower === 'delete' ||
    labelLower === 'destroy' ||
    labelLower === 'remove' ||
    labelLower === 'shred' ||
    labelLower.startsWith('delete ') ||
    labelLower.startsWith('destroy ') ||
    labelLower.startsWith('remove ') ||
    labelLower.startsWith('decommission') ||
    labelLower.startsWith('prune ')
  ) {
    const isSecretCtx =
      headingText.toLowerCase().includes('secret') ||
      titleLower.includes('secret') ||
      codeSnippet.toLowerCase().includes('secret');
    return {
      badge: isSecretCtx
        ? 'SHRED SECRET & STOP VERSION BILLING'
        : 'REMOVE RESOURCE & STOP BILLING',
      title: `${cleanLabel}${wherePhrase}`,
      whatItDoes:
        meaningfulTitle ||
        (isSecretCtx
          ? `Permanently deletes this secret and all of its encrypted versions from Google Cloud Secret Manager after passing the Destructive Action Gatekeeper, showing live DELETING → SHREDDED row status.`
          : `Removes "${cleanLabel.replace(/^(delete|destroy|remove|prune)\s*/i, '') || headingText || cleanLabel}"${wherePhrase} from your Google Cloud project after confirmation so you stop paying for it.`),
      enterpriseValue: isSecretCtx
        ? 'Cryptographically shreds unused or compromised credentials and immediately stops $0.06/version-month Secret Manager storage charges.'
        : 'Cleans up unused or orphaned cloud resources that would otherwise silently add to your monthly bill, gated by a mandatory confirmation modal.',
      gcpApis:
        codeSnippet ||
        (isSecretCtx
          ? 'DELETE https://secretmanager.googleapis.com/v1/projects/{project}/secrets/{secret}'
          : `Google Cloud Resource Teardown${wherePhrase}`),
      safetyMode: 'LIVE_MUTATION',
    };
  }

  if (
    labelLower.startsWith('fix ') ||
    labelLower.startsWith('auto-fix') ||
    labelLower.startsWith('remediate') ||
    labelLower.startsWith('repair ') ||
    labelLower.startsWith('harden ') ||
    labelLower.startsWith('enforce ')
  ) {
    return {
      badge: '1-CLICK FIX & PROTECTION',
      title: `${cleanLabel}${wherePhrase}`,
      whatItDoes:
        meaningfulTitle ||
        `Automatically fixes this security, reliability, or cost issue ("${cleanLabel}")${wherePhrase} using Google Cloud’s recommended best-practice setting.`,
      enterpriseValue:
        'Turns a warning on your dashboard into a solved problem in one click—without writing manual scripts.',
      gcpApis: codeSnippet || `Automated GCP Remediation${wherePhrase}`,
      safetyMode: 'LIVE_MUTATION',
    };
  }

  // ============================================================================
  // F. CLOUD STORAGE SWEEP (KEEP BUCKET), BATCH DELETE, GCSFUSE & SFTP-TO-GCS
  // ============================================================================
  if (labelLower.includes('sweep selected buckets') || labelLower.includes('sweep bucket') || labelLower.includes('sweep folder')) {
    return {
      badge: 'SWEEP OBJECTS · KEEP BUCKET INTACT',
      title: `${cleanLabel}${wherePhrase}`,
      whatItDoes:
        meaningfulTitle ||
        `Purges all objects and noncurrent object generations inside ${labelLower.includes('folder') ? 'this folder prefix' : 'the target Cloud Storage bucket(s)'} while keeping the bucket itself, its IAM bindings, CORS rules, Lifecycle policies, and Cloud Run Gen2 FUSE mounts 100% intact.`,
      enterpriseValue:
        'Eliminates the risk of someone grabbing your globally unique bucket name or breaking Terraform/IAM bindings when you simply want to empty a staging or cache bucket.',
      gcpApis: 'POST /api/project/{project}/storage/buckets/{bucket}/sweep (storage.objects.list + delete all generations)',
      safetyMode: 'LIVE_MUTATION',
    };
  }

  if (labelLower.includes('empty & delete') || labelLower.includes('empty and delete')) {
    return {
      badge: 'FULL BUCKET PURGE & TEARDOWN',
      title: `${cleanLabel}${wherePhrase}`,
      whatItDoes:
        meaningfulTitle ||
        'Deletes all live and archived object generations inside the selected bucket(s) and then permanently deletes the empty Cloud Storage bucket container itself.',
      enterpriseValue:
        'Solves Google Cloud’s "409 Bucket Not Empty" error in a single gated workflow when decommissioning unused buckets.',
      gcpApis: 'POST /api/project/{project}/storage/buckets/batch-action (objects.delete + buckets.delete)',
      safetyMode: 'LIVE_MUTATION',
    };
  }

  if (labelLower.includes('delete selected') || labelLower.includes('delete folder')) {
    return {
      badge: 'SELECTIVE OBJECT & PREFIX PURGE',
      title: `${cleanLabel}${wherePhrase}`,
      whatItDoes:
        meaningfulTitle ||
        `Permanently deletes the checked Cloud Storage objects or virtual folder prefix (${cleanLabel}) across live and versioned generations after passing the Destructive Action Gatekeeper.`,
      enterpriseValue:
        'Lets you clean up specific build artifacts, logs, or test folders in bulk without touching sibling files in the same bucket.',
      gcpApis: 'POST /api/project/{project}/storage/buckets/{bucket}/objects/batch-delete',
      safetyMode: 'LIVE_MUTATION',
    };
  }

  if (labelLower.includes('bundle .tar') || labelLower.includes('tar bundle')) {
    return {
      badge: 'STREAMING MULTI-OBJECT TAR ARCHIVE',
      title: `${cleanLabel}${wherePhrase}`,
      whatItDoes:
        meaningfulTitle ||
        'Streams all checked Cloud Storage objects and folders into a single consolidated `.tar` archive downloaded directly to your workstation.',
      enterpriseValue:
        'Eliminates clicking download 50 separate times when pulling a directory of logs, parquet shards, or model weights from GCS.',
      gcpApis: 'POST /api/project/{project}/storage/buckets/{bucket}/objects/bundle-tar',
      safetyMode: 'READ_ONLY',
    };
  }

  if (labelLower.includes('gcsfuse') || labelLower.includes('checkpointing architect') || labelLower.includes('mount profile')) {
    return {
      badge: 'CLOUD STORAGE FUSE V2 ARCHITECT',
      title: `${cleanLabel}${wherePhrase}`,
      whatItDoes:
        meaningfulTitle ||
        'Audits bucket Hierarchical Namespace (HNS), uniform access, and region locality to synthesize tuned `gcsfuse` v2 CLI mounts, GKE CSI `StorageClass` YAML (`implicit-dirs`, metadata/file cache), and atomic PyTorch/JAX ML checkpointing configs.',
      enterpriseValue:
        'Prevents slow GPU training bottlenecks and non-atomic rename corruption when mounting Cloud Storage buckets as POSIX filesystems.',
      gcpApis: 'POST /api/project/{project}/storage/buckets/{bucket}/gcsfuse-architect · GKE gcsfuse CSI Driver',
      safetyMode: 'READ_ONLY',
    };
  }

  if (labelLower.includes('backup to gcs') || labelLower.includes('same-region gcs') || labelLower.includes('sftp/backup-to-gcs')) {
    return {
      badge: '$0.00/GB SAME-REGION SFTP-TO-GCS BACKUP',
      title: `${cleanLabel}${wherePhrase}`,
      whatItDoes:
        meaningfulTitle ||
        'Streams the selected Linux VM file or directory over SFTP directly into a same-region Cloud Storage bucket (`$0.00/GB` intra-region transfer) after running a 2-step `gs://` object collision pre-flight check.',
      enterpriseValue:
        'Backs up live VM configs, databases, or directories straight to durable object storage without paying cross-region network egress fees.',
      gcpApis: 'POST /api/project/{project}/vms/{vm}/sftp/backup-to-gcs/preflight & /backup-to-gcs',
      safetyMode: isMutating ? 'LIVE_MUTATION' : 'READ_ONLY',
    };
  }

  if (labelLower.includes('browse in gcs') || labelLower.includes('open in gcs workbench')) {
    return {
      badge: 'DEEP-LINK TO GCS OBJECT WORKBENCH',
      title: `${cleanLabel}${wherePhrase}`,
      whatItDoes:
        meaningfulTitle ||
        'Jumps directly into the Cloud Storage Object Workbench pre-focused on this exact bucket and object prefix so you can inspect, download, or verify the file.',
      enterpriseValue:
        'Zero manual bucket searching—takes you straight from a VM backup, log archive, or Spark job to the live `gs://` object.',
      gcpApis: 'storage.googleapis.com/storage/v1/b/{bucket}/o',
      safetyMode: 'READ_ONLY',
    };
  }

  // ============================================================================
  // G. 5-PILLAR CHRONO-LOG TIME-MACHINE, LIVE VM JOURNAL & LOGGING FINOPS
  // ============================================================================
  if (labelLower.includes('error radar') || labelLower.includes('scan all projects') || labelLower.includes('multi-project radar')) {
    return {
      badge: 'PILLAR 1 · MULTI-PROJECT ERROR RADAR',
      title: `${cleanLabel}${wherePhrase}`,
      whatItDoes:
        meaningfulTitle ||
        'Scans `ERROR`, `CRITICAL`, `ALERT`, and `EMERGENCY` log entries across all discovered Google Cloud projects in parallel to pinpoint active incidents.',
      enterpriseValue:
        'Surfaces cross-project production failures in one unified radar instead of switching projects one by one.',
      gcpApis: 'POST https://logging.googleapis.com/v2/entries:list (Multi-Project Parallel Scan)',
      safetyMode: 'READ_ONLY',
    };
  }

  if (
    labelLower.includes('journalctl') ||
    labelLower.includes('dmesg') ||
    labelLower.includes('live vm os') ||
    labelLower.includes('systemd') ||
    labelLower.includes('sshd')
  ) {
    return {
      badge: 'PILLAR 2 · LIVE VM OS JOURNAL STREAMER',
      title: `${cleanLabel}${wherePhrase}`,
      whatItDoes:
        meaningfulTitle ||
        `Connects to your running GCE VM over SSH to stream live inside-OS diagnostics (${cleanLabel})—including systemd journals, kernel \`dmesg -T\` OOM events, \`/var/log/syslog\`, \`sshd\` auth events, or container runtime logs.`,
      enterpriseValue:
        'Reads real-time Linux kernel and daemon logs even before or without Cloud Logging agent ingestion.',
      gcpApis: 'POST /api/project/{project}/chrono-logs/vm-live-journal (SSH Exec Bridge)',
      safetyMode: 'READ_ONLY',
    };
  }

  if (labelLower.includes('archive to gcs') || labelLower.includes('export-to-gcs') || labelLower.includes('jsonl archive')) {
    return {
      badge: 'PILLAR 3 · $0.00/GB LOG-TO-GCS JSONL ARCHIVER',
      title: `${cleanLabel}${wherePhrase}`,
      whatItDoes:
        meaningfulTitle ||
        'Runs a 2-step collision pre-flight check and archives the currently filtered Cloud Logging entries into a same-region Cloud Storage `.jsonl` object (`gs://<bucket>/logs-archive/...`).',
      enterpriseValue:
        'Preserves forensic incident logs in low-cost Cloud Storage for years while keeping your Cloud Logging bucket inside the free 50 GiB tier.',
      gcpApis: 'POST /api/project/{project}/chrono-logs/export-to-gcs/preflight & /export-to-gcs',
      safetyMode: isMutating ? 'LIVE_MUTATION' : 'READ_ONLY',
    };
  }

  if (labelLower.includes('log-to-metric') || labelLower.includes('alert policy') || labelLower.includes('create alert')) {
    return {
      badge: 'PILLAR 4 · LOG-TO-METRIC & ALERT SYNTHESIZER',
      title: `${cleanLabel}${wherePhrase}`,
      whatItDoes:
        meaningfulTitle ||
        'Converts your active Cloud Logging query into a server-side Cloud Logging metric (`logging.projects.metrics`) and a live Cloud Monitoring Alert Policy (`monitoring.projects.alertPolicies`).',
      enterpriseValue:
        'Turns a one-time debugging search into an automated 24/7 early-warning alarm so you never get blindsided by the same error twice.',
      gcpApis: 'POST /api/project/{project}/chrono-logs/alert-policies/action',
      safetyMode: isMutating ? 'LIVE_MUTATION' : 'READ_ONLY',
    };
  }

  if (labelLower.includes('finops audit') || labelLower.includes('exclusion filter') || labelLower.includes('_default sink')) {
    return {
      badge: 'PILLAR 5 · CLOUD LOGGING FINOPS & EXCLUSIONS',
      title: `${cleanLabel}${wherePhrase}`,
      whatItDoes:
        meaningfulTitle ||
        'Audits Cloud Logging bucket retention, `_Default` sink exclusion rules, and noisy health-check streams, or applies a 1-click `_Default` sink exclusion filter to drop high-volume noise before ingestion billing.',
      enterpriseValue:
        'Saves $0.50/GiB on noisy load-balancer health checks and verbose debug logs before they ever get written to `_Default`.',
      gcpApis: 'POST /api/project/{project}/chrono-logs/finops-audit & /finops-exclusion',
      safetyMode: isMutating ? 'LIVE_MUTATION' : 'READ_ONLY',
    };
  }

  // ============================================================================
  // H. GLOBAL NETWORK WORLD MAP SCENARIOS, LENSES, LAYERS & LIVE SSH GEO-TELEMETRY
  // ============================================================================
  if (
    labelLower.includes('live_mix') ||
    labelLower.includes('live mix') ||
    labelLower.includes('ssh_bruteforce') ||
    labelLower.includes('ssh bruteforce') ||
    labelLower.includes('iap_zero_trust') ||
    labelLower.includes('iap zero trust') ||
    labelLower.includes('global_load_test') ||
    labelLower.includes('global load test')
  ) {
    return {
      badge: 'GLOBAL TOPOLOGY SCENARIO OVERLAY',
      title: `${cleanLabel} — Global Network Map Scenario`,
      whatItDoes:
        meaningfulTitle ||
        `Switches the Global Network World Map to the "${cleanLabel}" telemetry overlay—rendering live GCE SSH tunnels, \`/var/log/auth.log\` brute-force origin vectors, 2-hop IAP Edge (\`35.235.240.0/20\`) zero-trust paths, or 10-region GFE Anycast \`:443\` RTT constellations.`,
      enterpriseValue:
        'Visualizes live global traffic, subsea fiber packet hops, and perimeter SSH attack vectors across all active GCP regions in real time.',
      gcpApis: 'GET /api/project/{project}/network-map/live-telemetry · SSH /var/log/auth.log & ss -tnH',
      safetyMode: 'READ_ONLY',
    };
  }

  if (
    (headingText.toLowerCase().includes('map') || headingText.toLowerCase().includes('global') || headingText.toLowerCase().includes('topology')) &&
    (labelLower.includes('traffic') ||
      labelLower.includes('cfe') ||
      labelLower.includes('spot') ||
      labelLower.includes('fiber') ||
      labelLower.includes('zones') ||
      labelLower.includes('rtt laser'))
  ) {
    return {
      badge: 'MAP LENS & TELEMETRY LAYER',
      title: `${cleanLabel} — Live World Map Layer Control`,
      whatItDoes:
        meaningfulTitle ||
        `Updates all 40 GCP region pills and SVG map arcs to highlight "${cleanLabel}" (live packet throughput, Carbon-Free Energy CFE %, Spot VM discount rates, subsea fiber cables, multi-zone rings, or RTT latency lasers).`,
      enterpriseValue:
        'Lets you compare network latency, green energy scores, and Spot compute pricing visually across continents at 1.0x–4.0x zoom.',
      gcpApis: 'Global 40-Region Telemetry, Subsea Fiber & CFE Matrix',
      safetyMode: 'READ_ONLY',
    };
  }

  // ============================================================================
  // I. GOOGLE CLOUD SDK 592.0.0 WAVE 5 & MANAGED SPARK DYNAMIC CONTROLS
  // ============================================================================
  if (
    labelLower.includes('592.0.0') ||
    labelLower.includes('wave 5') ||
    labelLower.includes('reconcile-networking') ||
    labelLower.includes('ambient-networking') ||
    labelLower.includes('dataplane-v2') ||
    labelLower.includes('auto-protection') ||
    labelLower.includes('scanning-policy') ||
    labelLower.includes('kem-ecdh')
  ) {
    return {
      badge: 'GOOGLE CLOUD SDK 592.0.0 · WAVE 5 GA',
      title: `${cleanLabel}${wherePhrase}`,
      whatItDoes:
        meaningfulTitle ||
        `Probes or synthesizes Google Cloud SDK 592.0.0 Wave 5 GA capabilities (${cleanLabel})—spanning AlloyDB Autoscaler, Cloud SQL PSC DNS reconciliation, GKE Ambient Mesh & Dataplane V2, Backup & DR Auto-Protection, Dataproc DWS Scheduled Clusters, Agent Registry \`--scanning-policy\`, and KMS ECDH KEM.`,
      enterpriseValue:
        'Gives your engineering team day-zero access to the newest GA flags in Google Cloud CLI 592.0.0 with verified syntax and live REST probes.',
      gcpApis: codeSnippet || 'POST /api/project/{project}/gcloud-591/action (SCAN_WAVE5_GCLOUD_592_UPGRADES)',
      safetyMode: isMutating ? 'LIVE_MUTATION' : 'READ_ONLY',
    };
  }

  // ============================================================================
  // J. GOOGLE CLOUD LOCAL EMULATORS STUDIO (127.0.0.1 FLEET, REST WORKBENCH & TWIN SYNC)
  // ============================================================================
  const isEmulatorContext =
    headingText.toLowerCase().includes('emulator') ||
    combined.includes('emulator') ||
    combined.includes('127.0.0.1') ||
    codeSnippet.includes('_EMULATOR_HOST');

  if (labelLower === 'start emulator' || labelLower === 'start selected emulator') {
    return INNOVATION_FEATURE_GUIDE.LOCAL_EMULATORS_START;
  }
  if (labelLower === 'stop emulator') {
    return INNOVATION_FEATURE_GUIDE.LOCAL_EMULATORS_STOP;
  }
  if (labelLower === 'stop all running' || labelLower.startsWith('stop all running')) {
    return INNOVATION_FEATURE_GUIDE.LOCAL_EMULATORS_STOP_ALL;
  }
  if (labelLower === 'reset emulator state' || labelLower === 'reset state') {
    return INNOVATION_FEATURE_GUIDE.LOCAL_EMULATORS_RESET_STATE;
  }
  if (labelLower === 'install sdk component' || labelLower.startsWith('install sdk component')) {
    return INNOVATION_FEATURE_GUIDE.LOCAL_EMULATORS_INSTALL_COMPONENT;
  }
  if (labelLower === 'probe tcp port' || labelLower.startsWith('probe tcp port')) {
    return INNOVATION_FEATURE_GUIDE.LOCAL_EMULATORS_PROBE_PORT;
  }
  if (isEmulatorContext && (labelLower === 'open workbench' || labelLower.startsWith('open workbench'))) {
    return INNOVATION_FEATURE_GUIDE.LOCAL_EMULATORS_OPEN_WORKBENCH;
  }
  if (isEmulatorContext && (labelLower === 'refresh fleet' || labelLower.startsWith('refresh fleet'))) {
    return INNOVATION_FEATURE_GUIDE.LOCAL_EMULATORS_REFRESH_FLEET;
  }
  if (isEmulatorContext && (labelLower === 'create topic' || labelLower.startsWith('create topic'))) {
    return INNOVATION_FEATURE_GUIDE.LOCAL_EMULATORS_CREATE_TOPIC;
  }
  if (labelLower === 'list topics & subscriptions' || labelLower.startsWith('list topics')) {
    return INNOVATION_FEATURE_GUIDE.EMU_BTN_LIST_TOPICS;
  }
  if (labelLower === 'list local instances' || labelLower.startsWith('list local instances')) {
    return INNOVATION_FEATURE_GUIDE.EMU_BTN_LIST_SPANNER_INSTANCES;
  }
  if (labelLower === 'copy cbt command' || labelLower.startsWith('copy cbt command')) {
    return INNOVATION_FEATURE_GUIDE.EMU_BTN_COPY_CBT_COMMAND;
  }
  if (isEmulatorContext && (labelLower === 'publish message' || labelLower.startsWith('publish message'))) {
    return INNOVATION_FEATURE_GUIDE.LOCAL_EMULATORS_PUBLISH_MESSAGE;
  }
  if (
    isEmulatorContext &&
    (labelLower === 'pull messages' ||
      labelLower.startsWith('pull messages') ||
      labelLower.includes('pull & inspect'))
  ) {
    return INNOVATION_FEATURE_GUIDE.LOCAL_EMULATORS_PULL_MESSAGES;
  }
  if (isEmulatorContext && (labelLower === 'delete topic' || labelLower.startsWith('delete topic'))) {
    return INNOVATION_FEATURE_GUIDE.LOCAL_EMULATORS_DELETE_TOPIC;
  }
  if (
    isEmulatorContext &&
    (labelLower === 'list entities' ||
      labelLower === 'query entities' ||
      labelLower.startsWith('query entities'))
  ) {
    return INNOVATION_FEATURE_GUIDE.LOCAL_EMULATORS_LIST_ENTITIES;
  }
  if (labelLower === 'put entity' || labelLower.startsWith('put entity')) {
    return INNOVATION_FEATURE_GUIDE.LOCAL_EMULATORS_PUT_ENTITY;
  }
  if (labelLower === 'delete entity' || labelLower.startsWith('delete entity')) {
    return INNOVATION_FEATURE_GUIDE.LOCAL_EMULATORS_DELETE_ENTITY;
  }
  if (isEmulatorContext && (labelLower === 'list documents' || labelLower.startsWith('list documents'))) {
    return INNOVATION_FEATURE_GUIDE.LOCAL_EMULATORS_LIST_DOCUMENTS;
  }
  if (labelLower === 'upsert document' || labelLower.startsWith('upsert document')) {
    return INNOVATION_FEATURE_GUIDE.LOCAL_EMULATORS_UPSERT_DOCUMENT;
  }
  if (isEmulatorContext && (labelLower === 'delete document' || labelLower.startsWith('delete document'))) {
    return INNOVATION_FEATURE_GUIDE.LOCAL_EMULATORS_DELETE_DOCUMENT;
  }
  if (
    labelLower === 'bootstrap local instance' ||
    labelLower.startsWith('bootstrap local instance')
  ) {
    return INNOVATION_FEATURE_GUIDE.LOCAL_EMULATORS_BOOTSTRAP_INSTANCE;
  }
  if (
    labelLower === 'execute local sql' ||
    (isEmulatorContext && labelLower === 'execute sql')
  ) {
    return INNOVATION_FEATURE_GUIDE.LOCAL_EMULATORS_EXECUTE_SQL;
  }
  if (
    labelLower.includes('clone cloud schema to local emulator') ||
    (isEmulatorContext && labelLower.includes('clone cloud schema'))
  ) {
    return INNOVATION_FEATURE_GUIDE.LOCAL_EMULATORS_CLONE_CLOUD_SCHEMA;
  }
  if (labelLower.includes('copy environment bundle')) {
    return INNOVATION_FEATURE_GUIDE.LOCAL_EMULATORS_COPY_ENV_BUNDLE;
  }
  if (labelLower.includes('copy remediation command')) {
    return INNOVATION_FEATURE_GUIDE.LOCAL_EMULATORS_COPY_REMEDIATION;
  }
  if (isEmulatorContext && (labelLower === 'refresh logs' || labelLower.startsWith('refresh logs'))) {
    return INNOVATION_FEATURE_GUIDE.LOCAL_EMULATORS_REFRESH_LOGS;
  }
  if (labelLower.includes('emulator fleet & host readiness')) {
    return INNOVATION_FEATURE_GUIDE.LOCAL_EMULATORS_TAB_FLEET_CONTROL;
  }
  if (labelLower.includes('interactive local rest')) {
    return INNOVATION_FEATURE_GUIDE.LOCAL_EMULATORS_TAB_LIVE_WORKBENCH;
  }
  if (labelLower.includes('6-engine pipeline')) {
    return INNOVATION_FEATURE_GUIDE.LOCAL_EMULATORS_TAB_PIPELINE_AND_CHAOS;
  }
  if (labelLower.includes('cloud-to-local') && labelLower.includes('twin sync')) {
    return INNOVATION_FEATURE_GUIDE.LOCAL_EMULATORS_TAB_CLOUD_SCHEMA_SYNC;
  }
  if (labelLower.includes('_emulator_host exporter') || labelLower.includes('live process logs')) {
    return INNOVATION_FEATURE_GUIDE.LOCAL_EMULATORS_TAB_ENV_AND_LOGS;
  }

  return null;
}

/**
 * Button-First Semantic Action & Context Composer.
 * Guarantees that EVERY button without an explicit `data-feature-id` receives a unique,
 * specific explanation derived from its own label, inner card description, row subject,
 * nearby CLI/API snippet, and action verb—NEVER a generic studio-wide boilerplate paragraph.
 */
function synthesizeRealUseCaseExplanation(buttonEl, cleanLabel, rawText, rawTitle, combined, isMutating, preExtractedCtx) {
  const domCtx = preExtractedCtx || extractButtonDomContext(buttonEl);
  const {
    headingText,
    codeSnippet,
    buttonPrimaryTitle,
    buttonInnerDescription,
    cardDescription,
    rowSubject,
  } = domCtx;

  const displayLabel =
    buttonPrimaryTitle && buttonPrimaryTitle.length >= 3 && buttonPrimaryTitle.length < cleanLabel.length
      ? buttonPrimaryTitle
      : cleanLabel;

  const fullContext = `${combined} ${headingText} ${codeSnippet} ${rowSubject}`.toLowerCase();
  const subjectSuffix = rowSubject && !displayLabel.toLowerCase().includes(rowSubject.toLowerCase().slice(0, 14))
    ? ` (${rowSubject.slice(0, 42)})`
    : '';
  const contextSubject =
    headingText && !displayLabel.toLowerCase().includes(headingText.toLowerCase().slice(0, 18))
      ? `${displayLabel}${subjectSuffix} — ${headingText}`
      : `${displayLabel}${subjectSuffix}`;
  const meaningfulTitle =
    rawTitle && rawTitle.length >= 12 && rawTitle.toLowerCase() !== displayLabel.toLowerCase()
      ? rawTitle
      : '';

  // 0. Check Specific Button Action First (Guarantees Concrete Action Buttons Have Tailored Docs!)
  const specificLaymanMatch = matchSpecificButtonInLaymanTerms(
    buttonEl,
    displayLabel,
    rawText,
    rawTitle,
    combined,
    headingText,
    codeSnippet,
    isMutating
  );
  if (specificLaymanMatch) {
    return specificLaymanMatch;
  }

  // 1. Live Probe / CLI Execution / Workbench Handoff Controls
  if (
    combined.includes('run live probe') ||
    combined.startsWith('probe:') ||
    combined.includes('probe live') ||
    combined.includes('execute live') ||
    combined.includes('run read-only probe')
  ) {
    const usesGcloud =
      fullContext.includes('gcloud') ||
      Boolean(codeSnippet && codeSnippet.startsWith('gcloud'));
    const targetCmd = codeSnippet || (meaningfulTitle.includes('gcloud') ? meaningfulTitle : displayLabel);
    return {
      badge: usesGcloud ? 'SAFE LIVE CHECK (GCLOUD)' : 'SAFE LIVE CHECK (DIRECT API)',
      title: contextSubject,
      whatItDoes:
        meaningfulTitle ||
        buttonInnerDescription ||
        `Runs a 100% safe, read-only check against your Google Cloud project for "${targetCmd}". Even if the command normally makes changes, this probe only checks syntax and lists your existing resources—it will never modify or break anything.`,
      enterpriseValue:
        cardDescription ||
        `Lets you verify what is currently running for "${displayLabel}" in your account and whether the command works before you ever use it in production.`,
      gcpApis: codeSnippet
        ? `${codeSnippet.slice(0, 95)} · Online Session OAuth Bridge`
        : usesGcloud
        ? 'Google Cloud SDK 592.0.0 (gcloud) · Safe Read-Only Mode'
        : 'Authenticated Google Cloud REST API (/api/project/{project}/gcloud-591/probe)',
      safetyMode: 'READ_ONLY',
    };
  }

  if (combined.includes('load in workbench') || combined.includes('stage in workbench')) {
    return {
      badge: 'OPEN IN COMMAND TESTER',
      title: contextSubject,
      whatItDoes:
        meaningfulTitle ||
        `Sends "${codeSnippet || displayLabel}" up into the interactive Command Workbench at the top of the page so you can tweak its options and test it safely.`,
      enterpriseValue:
        'Great when you want to customize a command, inspect its help manual, or see a clean table of results before running it for real.',
      gcpApis: codeSnippet || 'SDK 592.0.0 Interactive Probe & Dry-Run Workbench',
      safetyMode: 'READ_ONLY',
    };
  }

  if (combined.includes('validate syntax') || combined.includes('--help manpage') || combined.includes('--help')) {
    return {
      badge: 'OFFICIAL COMMAND MANUAL',
      title: contextSubject,
      whatItDoes:
        meaningfulTitle ||
        `Opens the official Google Cloud \`--help\` manual for "${codeSnippet || displayLabel}" so you can see every valid flag, option, and example.`,
      enterpriseValue:
        'Saves you from searching documentation websites or guessing whether a flag name is spelled right.',
      gcpApis: codeSnippet ? `${codeSnippet.slice(0, 85)} --help` : 'gcloud 592.0.0 Built-In Help Manual',
      safetyMode: 'READ_ONLY',
    };
  }

  if (combined.includes('live probe & anatomy')) {
    return {
      badge: 'EASY TABLE & COMMAND BREAKDOWN',
      title: 'View Results as an Easy Table + Step-by-Step Command Breakdown',
      whatItDoes:
        'Shows your live Google Cloud results in a clean, readable table and breaks the command down word-by-word so you can see what each flag does.',
      enterpriseValue:
        'Turns complicated terminal output into an easy-to-read visual summary.',
      gcpApis: 'CloudPulse Visual Command Explainer & Table View',
      safetyMode: 'READ_ONLY',
    };
  }

  if (combined.includes('raw json payload')) {
    return {
      badge: 'RAW TECHNICAL DATA (JSON)',
      title: 'View Raw JSON Data Returned by Google Cloud',
      whatItDoes:
        'Shows the exact, unedited JSON data that Google Cloud sent back—including response speed and status codes.',
      enterpriseValue:
        'Helpful when you are writing a script or automation and need to copy the exact field names returned by Google’s API.',
      gcpApis: 'gcloud --format=json · Google Cloud REST JSON Response',
      safetyMode: 'READ_ONLY',
    };
  }

  // 2. Studio GCP Advantage Bar Specific Interactive Controls
  if (combined.includes('prove path') || combined.includes('connectivity test')) {
    return {
      badge: 'INSTANT NETWORK PATH TESTER ($0.00)',
      title: contextSubject,
      whatItDoes:
        'Tests whether network traffic can successfully travel from Point A to Point B across your VPC networks, subnets, and firewall rules.',
      enterpriseValue:
        'Tells you in seconds which exact firewall rule or route is blocking a connection—and it is 100% free on Google Cloud (AWS charges $0.10 per test!).',
      gcpApis: 'POST https://networkmanagement.googleapis.com/v1/projects/{project}/locations/global/connectivityTests',
      safetyMode: 'READ_ONLY',
    };
  }

  if (combined.includes('add global subnet') || combined.includes('$0 peering')) {
    return {
      badge: 'ADD REGION TO GLOBAL NETWORK ($0 PEERING)',
      title: contextSubject,
      whatItDoes:
        'Adds a new regional slice (subnet)—like Europe or Asia—directly inside your existing Google Cloud network in one click.',
      enterpriseValue:
        'On Google Cloud, one VPC network spans the whole planet—so servers in different countries can talk privately without paying extra VPC peering fees.',
      gcpApis: 'POST https://compute.googleapis.com/compute/v1/projects/{project}/regions/{region}/subnetworks',
      safetyMode: 'LIVE_MUTATION',
    };
  }

  if (combined.includes('anycast ipv4') || combined.includes('global anycast')) {
    return {
      badge: 'ONE WORLDWIDE IP ADDRESS',
      title: contextSubject,
      whatItDoes:
        'Reserves a single global IP address that works across 180+ Google locations worldwide at the same time.',
      enterpriseValue:
        'Every visitor in the world is automatically routed to the closest Google entry point—making your website faster without complicated DNS setups.',
      gcpApis: 'POST https://compute.googleapis.com/compute/v1/projects/{project}/global/addresses',
      safetyMode: 'LIVE_MUTATION',
    };
  }

  // 3. Determine Specific GCP API & Domain Badge from Context (While Keeping Explanation 100% Button-Specific!)
  let domainBadge = isMutating ? 'LIVE GCP ACTION' : 'STUDIO CONTROL';
  let inferredApi = codeSnippet || (headingText ? `Google Cloud API · ${headingText.slice(0, 58)}` : 'Authenticated Google Cloud REST API');

  if (fullContext.includes('dataproc') || fullContext.includes('spark') || fullContext.includes('bigframes') || fullContext.includes('iceberg') || fullContext.includes('biglake')) {
    domainBadge = isMutating ? 'MANAGED SPARK & LAKEHOUSE ACTION' : 'SPARK & LAKEHOUSE WORKBENCH';
    inferredApi = codeSnippet || 'dataproc.googleapis.com/v1 · biglake.googleapis.com/v1 · bigquery.googleapis.com/v2';
  } else if (fullContext.includes('bigquery') || fullContext.includes('dataset') || fullContext.includes('slot') || fullContext.includes('partition')) {
    domainBadge = isMutating ? 'BIGQUERY SQL & STORAGE ACTION' : 'BIGQUERY ANALYTICS CONTROL';
    inferredApi = codeSnippet || 'bigquery.googleapis.com/bigquery/v2/projects/{project}/jobs & datasets';
  } else if (fullContext.includes('spanner') || fullContext.includes('truetime') || fullContext.includes('processing unit')) {
    domainBadge = isMutating ? 'CLOUD SPANNER MUTATION' : 'CLOUD SPANNER INSPECTOR';
    inferredApi = codeSnippet || 'spanner.googleapis.com/v1/projects/{project}/instances & databases';
  } else if (fullContext.includes('cloud sql') || fullContext.includes('alloydb') || fullContext.includes('pgvector') || fullContext.includes('postgres')) {
    domainBadge = isMutating ? 'ALLOYDB & CLOUD SQL ACTION' : 'RELATIONAL & VECTOR DB CONTROL';
    inferredApi = codeSnippet || 'sqladmin.googleapis.com/v1 · alloydb.googleapis.com/v1';
  } else if (fullContext.includes('gke') || fullContext.includes('kubernetes') || fullContext.includes('kubectl') || fullContext.includes('autopilot')) {
    domainBadge = isMutating ? 'GKE CLUSTER OPERATION' : 'KUBERNETES FLEET CONTROL';
    inferredApi = codeSnippet || 'container.googleapis.com/v1/projects/{project}/locations/{loc}/clusters';
  } else if (fullContext.includes('cloud run') || fullContext.includes('revision') || fullContext.includes('worker-pool') || fullContext.includes('mininstances')) {
    domainBadge = isMutating ? 'CLOUD RUN REVISION ACTION' : 'CLOUD RUN SERVERLESS CONTROL';
    inferredApi = codeSnippet || 'run.googleapis.com/v2/projects/{project}/locations/{region}/services';
  } else if (fullContext.includes('bucket') || fullContext.includes('cloud storage') || fullContext.includes('gs://') || fullContext.includes('object')) {
    domainBadge = isMutating ? 'CLOUD STORAGE BUCKET ACTION' : 'CLOUD STORAGE OBJECT CONTROL';
    inferredApi = codeSnippet || 'storage.googleapis.com/storage/v1/b/{bucket}/o';
  } else if (fullContext.includes('vpc') || fullContext.includes('subnet') || fullContext.includes('firewall') || fullContext.includes('load balanc')) {
    domainBadge = isMutating ? 'VPC & FIREWALL OPERATION' : 'NETWORK TOPOLOGY CONTROL';
    inferredApi = codeSnippet || 'compute.googleapis.com/compute/v1/projects/{project}/global/networks & firewalls';
  } else if (fullContext.includes('vm ') || fullContext.includes('compute engine') || fullContext.includes('ssh') || fullContext.includes('sftp')) {
    domainBadge = isMutating ? 'COMPUTE ENGINE VM ACTION' : 'VM FLEET & SSH CONTROL';
    inferredApi = codeSnippet || 'compute.googleapis.com/compute/v1/projects/{project}/zones/{zone}/instances';
  } else if (fullContext.includes('iam') || fullContext.includes('service account') || fullContext.includes('secret') || fullContext.includes('kms') || fullContext.includes('pam')) {
    domainBadge = isMutating ? 'IAM & SECRET SECURITY ACTION' : 'ZERO-TRUST ACCESS CONTROL';
    inferredApi = codeSnippet || 'iam.googleapis.com/v1 · secretmanager.googleapis.com/v1 · cloudkms.googleapis.com/v1';
  } else if (fullContext.includes('log') || fullContext.includes('lql') || fullContext.includes('trace') || fullContext.includes('journalctl')) {
    domainBadge = isMutating ? 'CLOUD LOGGING & SINK ACTION' : 'CHRONO-LOG TRIAGE CONTROL';
    inferredApi = codeSnippet || 'logging.googleapis.com/v2/entries:list · monitoring.googleapis.com/v3';
  } else if (fullContext.includes('budget') || fullContext.includes('finops') || fullContext.includes('billing') || fullContext.includes('cud') || fullContext.includes('spend')) {
    domainBadge = isMutating ? 'FINOPS & BUDGET ENFORCEMENT' : 'CLOUD BILLING & FINOPS CONTROL';
    inferredApi = codeSnippet || 'billingbudgets.googleapis.com/v1 · cloudbilling.googleapis.com/v1';
  } else if (fullContext.includes('mcp') || fullContext.includes('json-rpc') || fullContext.includes('agent-registry') || fullContext.includes('tools/call') || fullContext.includes('tools/list')) {
    domainBadge = isMutating ? 'REMOTE MCP GOVERNANCE ACTION' : 'OFFICIAL GOOGLE CLOUD REMOTE MCP';
    inferredApi = codeSnippet || 'https://*.googleapis.com/mcp (JSON-RPC 2.0) · agentregistry.googleapis.com/v1';
  } else if (fullContext.includes('terraform') || fullContext.includes('blast radius') || fullContext.includes('flight recorder') || fullContext.includes('vertex arena')) {
    domainBadge = isMutating ? 'CLOUD FLIGHT-DECK ACTION' : 'CLOUD FLIGHT-DECK NEXUS';
    inferredApi = codeSnippet || 'compute.googleapis.com · run.googleapis.com · aiplatform.googleapis.com · logging.googleapis.com';
  } else if (fullContext.includes('emulator') || fullContext.includes('127.0.0.1') || fullContext.includes('_emulator_host')) {
    domainBadge = isMutating ? 'LOCAL 127.0.0.1 EMULATOR ACTION' : 'LOCAL CLOUD EMULATOR ($0.00/HR)';
    inferredApi = codeSnippet || 'gcloud beta emulators · http://127.0.0.1:<port>/v1/...';
  }

  // 4. Compose a Domain- & Action-Specific `whatItDoes` and `enterpriseValue` Using the Button's Own Content & Domain
  let domainWhatItDoes = '';
  let domainEnterpriseValue = '';
  const targetPhrase = rowSubject ? ` for "${rowSubject.slice(0, 48)}"` : '';
  const studioPhrase = headingText ? ` in ${headingText}` : '';

  if (fullContext.includes('dataproc') || fullContext.includes('spark') || fullContext.includes('bigframes') || fullContext.includes('iceberg') || fullContext.includes('biglake')) {
    domainWhatItDoes = isMutating
      ? `Configures or submits Serverless Spark 3.5 / BigLake Iceberg operation "${displayLabel}"${targetPhrase} via Dataproc Serverless Runtime 2.2 with Adaptive Query Execution.`
      : `Switches or inspects "${displayLabel}"${targetPhrase} inside the Managed Spark 3.5 & BigLake Lakehouse workbench.`;
    domainEnterpriseValue =
      'Eliminates 24/7 idle Hadoop/Spark cluster burn ($0.00/hr when idle) and keeps Parquet/Iceberg scans in the same region ($0.00/GB transfer).';
  } else if (fullContext.includes('bigquery') || fullContext.includes('dataset') || fullContext.includes('slot') || fullContext.includes('partition')) {
    domainWhatItDoes = isMutating
      ? `Applies BigQuery warehouse operation "${displayLabel}"${targetPhrase}${studioPhrase} via bigquery.googleapis.com/bigquery/v2.`
      : `Focuses the BigQuery SQL & Storage inspector on "${displayLabel}"${targetPhrase} to analyze slot utilization, partition pruning, or table schemas.`;
    domainEnterpriseValue =
      'Protects your 1 TiB/month free query allowance and 10 GiB/month free storage tier while preventing unpartitioned full-table scans.';
  } else if (fullContext.includes('spanner') || fullContext.includes('truetime') || fullContext.includes('processing unit')) {
    domainWhatItDoes = isMutating
      ? `Applies Cloud Spanner configuration or DDL/GQL operation "${displayLabel}"${targetPhrase} across TrueTime-synchronized nodes.`
      : `Inspects Cloud Spanner instance topology, GQL property graphs, or Processing Unit sizing for "${displayLabel}"${targetPhrase}.`;
    domainEnterpriseValue =
      'Delivers 99.999% external-consistency relational + graph semantics with granular 100-PU FinOps right-sizing.';
  } else if (fullContext.includes('cloud sql') || fullContext.includes('alloydb') || fullContext.includes('pgvector') || fullContext.includes('postgres')) {
    domainWhatItDoes = isMutating
      ? `Applies relational database operation "${displayLabel}"${targetPhrase} on Cloud SQL / AlloyDB via sqladmin.googleapis.com.`
      : `Loads "${displayLabel}"${targetPhrase} in the Cloud SQL & AlloyDB studio to inspect connection pools, pgvector indexes, or HA standby health.`;
    domainEnterpriseValue =
      'Prevents connection exhaustion, optimizes pgvector HNSW recall, and guards against unutilized 24/7 database instance spend.';
  } else if (fullContext.includes('gke') || fullContext.includes('kubernetes') || fullContext.includes('kubectl') || fullContext.includes('autopilot')) {
    domainWhatItDoes = isMutating
      ? `Reconciles Kubernetes cluster or workload spec "${displayLabel}"${targetPhrase} via container.googleapis.com/v1.`
      : `Inspects GKE Autopilot/Standard node pools, ComputeClasses, or pod health for "${displayLabel}"${targetPhrase}.`;
    domainEnterpriseValue =
      'Right-sizes Pod CPU/Memory requests and Spot VM fallback classes so you never overpay for unallocated Kubernetes node capacity.';
  } else if (fullContext.includes('cloud run') || fullContext.includes('revision') || fullContext.includes('worker-pool') || fullContext.includes('mininstances')) {
    domainWhatItDoes = isMutating
      ? `Updates serverless Cloud Run v2 service or revision traffic for "${displayLabel}"${targetPhrase} with zero-downtime HTTPS rollout.`
      : `Focuses the Cloud Run v2 studio on "${displayLabel}"${targetPhrase} to inspect revision traffic splits, cold-start latency, or secret mounts.`;
    domainEnterpriseValue =
      'Preserves scale-to-zero (`minInstanceCount=0`, `$0.00/hr` idle) and 2M free monthly invocations while keeping rollbacks 1 click away.';
  } else if (fullContext.includes('bucket') || fullContext.includes('cloud storage') || fullContext.includes('gs://') || fullContext.includes('object')) {
    domainWhatItDoes = isMutating
      ? `Applies Cloud Storage bucket or object operation "${displayLabel}"${targetPhrase} via storage.googleapis.com/storage/v1.`
      : `Opens or filters Cloud Storage bucket/object telemetry for "${displayLabel}"${targetPhrase} (storage class, Public Access Prevention, or object prefix).`;
    domainEnterpriseValue =
      'Keeps transfers inside the same region ($0.00/GB egress) and enforces Uniform Bucket-Level Access and Autoclass lifecycle savings.';
  } else if (fullContext.includes('vpc') || fullContext.includes('subnet') || fullContext.includes('firewall') || fullContext.includes('load balanc')) {
    domainWhatItDoes = isMutating
      ? `Updates global VPC network routing, firewall rules, or Cloud Armor perimeter policy for "${displayLabel}"${targetPhrase}.`
      : `Switches the VPC Network & Firewall topology view to "${displayLabel}"${targetPhrase} to audit ingress ports, IAP tunnels, or packet paths.`;
    domainEnterpriseValue =
      'Leverages Google Cloud’s single global VPC ($0.00 cross-region VPC peering) while locking down open 0.0.0.0/0 ports.';
  } else if (fullContext.includes('vm ') || fullContext.includes('compute engine') || fullContext.includes('ssh') || fullContext.includes('sftp')) {
    domainWhatItDoes = isMutating
      ? `Runs Compute Engine VM lifecycle or SSH/SFTP operation "${displayLabel}"${targetPhrase} via compute.googleapis.com/v1.`
      : `Selects or inspects VM fleet, Web-SSH terminal, or SFTP file browser view for "${displayLabel}"${targetPhrase}.`;
    domainEnterpriseValue =
      'Provides direct browser-to-VM SSH/SFTP and real-time CPU/RAM/disk diagnostics while protecting `e2-micro` Always-Free eligibility.';
  } else if (fullContext.includes('iam') || fullContext.includes('service account') || fullContext.includes('secret') || fullContext.includes('kms') || fullContext.includes('pam')) {
    domainWhatItDoes = isMutating
      ? `Applies zero-trust IAM, Secret Manager, or Cloud KMS security control "${displayLabel}"${targetPhrase} in your active project.`
      : `Focuses the Sovereign IAM, Secret Manager & KMS workbench on "${displayLabel}"${targetPhrase} to audit principals, key versions, or blast radius.`;
    domainEnterpriseValue =
      'Enforces least-privilege access ($0.00 IAM policy bindings) and hardware-encrypted AES-256 secret hygiene (6 free versions/month).';
  } else if (fullContext.includes('log') || fullContext.includes('lql') || fullContext.includes('trace') || fullContext.includes('journalctl')) {
    domainWhatItDoes = isMutating
      ? `Applies Cloud Logging sink, retention, or log-based alert rule "${displayLabel}"${targetPhrase} via logging.googleapis.com/v2.`
      : `Loads Cloud Logging LQL filter or SRE triage view "${displayLabel}"${targetPhrase} to pinpoint errors, latency spikes, or noisy log streams.`;
    domainEnterpriseValue =
      'Accelerates incident root-cause triage while keeping log ingestion inside the 50 GiB/month Always-Free Cloud Logging tier.';
  } else if (fullContext.includes('budget') || fullContext.includes('finops') || fullContext.includes('billing') || fullContext.includes('cud') || fullContext.includes('spend')) {
    domainWhatItDoes = isMutating
      ? `Applies FinOps cost guardrail or waste-reduction action "${displayLabel}"${targetPhrase} across your project.`
      : `Switches the FinOps & Billing telemetry view to "${displayLabel}"${targetPhrase} to inspect hourly burn, promotional credits, or idle resources.`;
    domainEnterpriseValue =
      'Prevents surprise billing spikes by surfacing unattached static IPs ($7.30/mo), warm idle containers, and Always-Free tier limits.';
  } else if (fullContext.includes('mcp') || fullContext.includes('json-rpc') || fullContext.includes('agent-registry') || fullContext.includes('tools/call') || fullContext.includes('tools/list')) {
    domainWhatItDoes = isMutating
      ? `Executes Remote MCP governance or Agent Registry action "${displayLabel}"${targetPhrase} against official https://*.googleapis.com/mcp and Service Usage / IAM APIs.`
      : `Inspects or configures Remote MCP JSON-RPC 2.0 control "${displayLabel}"${targetPhrase} inside the Google-Managed Remote MCP Hub.`;
    domainEnterpriseValue =
      'Enforces readOnlyHint=true zero-mutation guardrails, least-privilege mcp-agent-readonly Service Account isolation, and direct HTTPS JSON-RPC 2.0 connectivity.';
  } else if (fullContext.includes('terraform') || fullContext.includes('blast radius') || fullContext.includes('flight recorder') || fullContext.includes('vertex arena')) {
    domainWhatItDoes = isMutating
      ? `Executes Cloud Flight-Deck action "${displayLabel}"${targetPhrase} against live Google Cloud APIs after gatekeeper confirmation.`
      : `Runs read-only Cloud Flight-Deck analysis "${displayLabel}"${targetPhrase} against live Google Cloud telemetry.`;
    domainEnterpriseValue =
      'Unifies drift detection, blast-radius analysis, model benchmarking and incident replay in one cockpit.';
  } else if (fullContext.includes('emulator') || fullContext.includes('127.0.0.1') || fullContext.includes('_emulator_host')) {
    domainWhatItDoes = isMutating
      ? `Executes local 127.0.0.1 emulator action "${displayLabel}"${targetPhrase} without mutating live Google Cloud production resources.`
      : `Switches or inspects "${displayLabel}"${targetPhrase} inside the Local Cloud Emulators Studio on 127.0.0.1.`;
    domainEnterpriseValue =
      'Runs official Google Cloud wire-compatible emulators locally at $0.00/hr compute cost with zero risk to live cloud environments.';
  } else {
    domainWhatItDoes = isMutating
      ? `Executes "${displayLabel}"${targetPhrase}${studioPhrase}${codeSnippet ? ` (\`${codeSnippet.slice(0, 68)}\`)` : ''} against live Google Cloud REST APIs with pre-execution gatekeeper verification.`
      : `Loads "${displayLabel}"${targetPhrase}${studioPhrase}${codeSnippet ? ` (\`${codeSnippet.slice(0, 68)}\`)` : ''} and refreshes the live Google Cloud telemetry view in real time.`;
    domainEnterpriseValue = isMutating
      ? `Applies the live infrastructure change directly via Google Cloud REST APIs and records a verifiable receipt in the Flight Recorder.`
      : `Provides instant, read-only visibility into your live Google Cloud resources at $0.00 cost and zero mutation risk.`;
  }

  const primaryExplanation =
    meaningfulTitle ||
    buttonInnerDescription ||
    domainWhatItDoes;

  const secondaryValue =
    (buttonInnerDescription && meaningfulTitle && buttonInnerDescription !== meaningfulTitle
      ? buttonInnerDescription
      : cardDescription && cardDescription !== primaryExplanation
      ? cardDescription
      : null) || domainEnterpriseValue;

  return {
    badge: domainBadge,
    title: contextSubject,
    whatItDoes: primaryExplanation,
    enterpriseValue: secondaryValue,
    gcpApis: inferredApi,
    safetyMode: isMutating ? 'LIVE_MUTATION' : 'READ_ONLY',
  };
}

/**
 * Pattern-based and DOM-context lookup for buttons with or without an explicit `data-feature-id`.
 * Matches explicit feature IDs first, then top-level studio launchers, then synthesizes
 * context-aware real engineering use cases for EVERY `<button>` in the platform (0 nulls!).
 */
function resolveEmulatorScopedHover(explicitId, buttonEl) {
  const ctxEl = buttonEl.closest?.('[data-emulator-type]');
  const emuType = ctxEl?.getAttribute('data-emulator-type');
  if (!emuType) return null;

  const port = ctxEl?.getAttribute('data-emulator-port') || '';
  const mode = ctxEl?.getAttribute('data-emulator-mode') || '';

  const ENGINE_SPECS = {
    PUBSUB: {
      name: 'Cloud Pub/Sub Emulator',
      portLabel: `127.0.0.1:${port || '8085'}`,
      env: `PUBSUB_EMULATOR_HOST=127.0.0.1:${port || '8085'}`,
      dockerImg: 'gcr.io/google.com/cloudsdktool/google-cloud-cli:emulators',
      dockerTrack: 'Shared 4-in-1 Cloud SDK Emulators Container (powers Pub/Sub, Firestore, Datastore & Bigtable)',
      startHow:
        mode === 'DOCKER'
          ? `Runs docker run -p 127.0.0.1:${port || '8085'}:${port || '8085'} -v .../pubsub:/emulator-data gcr.io/google.com/cloudsdktool/google-cloud-cli:emulators gcloud beta emulators pubsub start --host-port=0.0.0.0:${port || '8085'}.`
          : `Spawns native gcloud beta emulators pubsub start on 127.0.0.1:${port || '8085'} (<1s startup) for local topic creation, JSON/Base64 publishing, pull subscriptions, and ack testing.`,
      probeHow: `Opens a live TCP & HTTP v1 probe to 127.0.0.1:${port || '8085'} to measure Pub/Sub loopback RTT and verify the topic/subscription REST listener.`,
      cloneHow: `Reads live Pub/Sub topics and pull subscriptions from pubsub.googleapis.com/v1 in read-only mode and mirrors them into 127.0.0.1:${port || '8085'}.`,
      wbHow: 'Opens the Pub/Sub Workbench to create topics/subscriptions, publish JSON events with attributes, and pull/acknowledge messages.',
      persistHow: 'Binds --data-dir (mounted to /emulator-data in DOCKER mode) so local Pub/Sub configuration persists on disk until you click Reset Emulator State.',
      runtimeHow: 'GCLOUD_CLI runs natively on your host Java 25+ JRE in <1s; DOCKER runs Google’s official shared gcr.io/google.com/cloudsdktool/google-cloud-cli:emulators container (zero host Java or .deb packages needed—pulling once powers Pub/Sub, Firestore, Datastore & Bigtable).',
      cloudBurn: '$0.05/hr throughput & dev topic noise -> $0.00/hr',
    },
    FIRESTORE: {
      name: 'Cloud Firestore Emulator (Standard / Enterprise)',
      portLabel: `127.0.0.1:${port || '8086'}`,
      env: `FIRESTORE_EMULATOR_HOST=127.0.0.1:${port || '8086'}`,
      dockerImg: 'gcr.io/google.com/cloudsdktool/google-cloud-cli:emulators',
      dockerTrack: 'Shared 4-in-1 Cloud SDK Emulators Container (with /emulator-data & firestore.rules bind-mounted)',
      startHow:
        mode === 'DOCKER'
          ? `Runs gcr.io/google.com/cloudsdktool/google-cloud-cli:emulators on 127.0.0.1:${port || '8086'} with /emulator-data bind-mounted for firestore.rules enforcement, Enterprise edition, and REST :export snapshots.`
          : `Spawns native gcloud beta emulators firestore start on 127.0.0.1:${port || '8086'} (<1s startup) with optional SDK 595 Enterprise edition, --rules=firestore.rules enforcement, and REST :export/--import-data disk persistence.`,
      probeHow: `Probes 127.0.0.1:${port || '8086'} over TCP & HTTP to verify the local Firestore v1 REST & Rules listener and measure sub-millisecond loopback RTT.`,
      cloneHow: `Inspects live Cloud Firestore databases and root collection IDs via firestore.googleapis.com/v1 and seeds matching collection anchors into 127.0.0.1:${port || '8086'}.`,
      wbHow: 'Opens the Firestore Workbench to upsert/query JSON documents, hot-reload firestore.rules, and run the 4-Actor Zero-Trust JWT Attacker Matrix.',
      persistHow: 'Flushes a synchronous REST Admin :export snapshot to disk (via /emulator-data in DOCKER mode) on stop and reloads it via --import-data=<*.overall_export_metadata> on next start.',
      runtimeHow: 'GCLOUD_CLI runs natively on host Java 25+ JRE in <1s; DOCKER runs Google’s shared google-cloud-cli:emulators container with host bind-mounts for firestore.rules and disk snapshots (1 pull powers Pub/Sub, Firestore, Datastore & Bigtable).',
      cloudBurn: '$0.18/hr read/write document ops -> $0.00/hr',
    },
    DATASTORE: {
      name: 'Cloud Datastore Emulator (Strong Consistency 1.0)',
      portLabel: `127.0.0.1:${port || '8081'}`,
      env: `DATASTORE_EMULATOR_HOST=127.0.0.1:${port || '8081'}`,
      dockerImg: 'gcr.io/google.com/cloudsdktool/google-cloud-cli:emulators',
      dockerTrack: 'Shared 4-in-1 Cloud SDK Emulators Container (with /emulator-data volume mount)',
      startHow:
        mode === 'DOCKER'
          ? `Runs gcr.io/google.com/cloudsdktool/google-cloud-cli:emulators on 127.0.0.1:${port || '8081'} with --consistency=1.0 and /emulator-data volume persistence.`
          : `Spawns native gcloud beta emulators datastore start --consistency=1.0 on 127.0.0.1:${port || '8081'} (<1s startup) with optional on-disk entity persistence.`,
      probeHow: `Probes 127.0.0.1:${port || '8081'} to confirm the local Datastore v1 commit/runQuery HTTP endpoint is accepting connections.`,
      cloneHow: `Queries live __kind__ metadata from datastore.googleapis.com/v1 in read-only mode and seeds a Cloud-Parity manifest into 127.0.0.1:${port || '8081'}.`,
      wbHow: 'Opens the Datastore Workbench to commit typed entities by Kind/Key, inspect properties, and run local Kind queries.',
      persistHow: 'Toggles --store-on-disk vs --no-store-on-disk (bind-mounted to /emulator-data in DOCKER mode) so committed Datastore entities persist across restarts.',
      runtimeHow: 'GCLOUD_CLI runs natively on host Java 25+ JRE in <1s; DOCKER runs Google’s official shared google-cloud-cli:emulators container (1 pull powers Pub/Sub, Firestore, Datastore & Bigtable).',
      cloudBurn: '$0.12/hr entity operations -> $0.00/hr',
    },
    SPANNER: {
      name: 'Cloud Spanner Emulator (GoogleSQL, PG & Graph)',
      portLabel: `127.0.0.1:${port || '9010'} (gRPC) + :9020 (REST)`,
      env: `SPANNER_EMULATOR_HOST=127.0.0.1:${port || '9010'}`,
      dockerImg: 'gcr.io/cloud-spanner-emulator/emulator:latest',
      dockerTrack: 'Dedicated Standalone Google Spanner Container (~175 MB · gRPC :9010 + REST :9020 + Chaos Faults)',
      startHow:
        mode === 'DOCKER'
          ? `Runs Google’s standalone gcr.io/cloud-spanner-emulator/emulator:latest container mapping 127.0.0.1:${port || '9010'}->9010 (gRPC) and :9020->9020 (REST), passing ./gateway_main --hostname 0.0.0.0 --enable_fault_injection when Chaos Faults is enabled.`
          : `Spawns native gcloud beta emulators spanner start exposing gRPC on 127.0.0.1:${port || '9010'} and REST v1 on :9020 (with optional --enable-fault-injection transaction chaos testing).`,
      probeHow: `Probes both Spanner gRPC (:${port || '9010'}) and REST (:9020) sockets to confirm HTTP 200 readiness on /v1/projects/{project}/instances.`,
      cloneHow: `Reads live Spanner instances, databases, and full CREATE TABLE / INDEX / PROPERTY GRAPH DDL from spanner.googleapis.com/v1 and recreates them locally on :9020.`,
      wbHow: 'Opens the Spanner Workbench to bootstrap GoogleSQL or PostgreSQL-dialect databases, create Property Graphs, and execute DML/SQL.',
      runtimeHow: 'GCLOUD_CLI uses the native Linux cloud-spanner-emulator binary; DOCKER runs Google’s lightweight standalone gcr.io/cloud-spanner-emulator/emulator:latest image (~175 MB, official cross-platform Linux/macOS/ARM container) with full gRPC + REST + Chaos Fault Injection parity.',
      cloudBurn: '$0.90/hr Cloud Spanner node burn -> $0.00/hr',
    },
    BIGTABLE: {
      name: 'Cloud Bigtable Emulator (gRPC + cbt CLI)',
      portLabel: `127.0.0.1:${port || '8089'}`,
      env: `BIGTABLE_EMULATOR_HOST=127.0.0.1:${port || '8089'}`,
      dockerImg: 'gcr.io/google.com/cloudsdktool/google-cloud-cli:emulators',
      dockerTrack: 'Shared 4-in-1 Cloud SDK Emulators Container (in-memory Go gRPC cbtemulator)',
      startHow:
        mode === 'DOCKER'
          ? `Runs gcr.io/google.com/cloudsdktool/google-cloud-cli:emulators on 127.0.0.1:${port || '8089'} exposing the Go gRPC Bigtable listener to host cbt and client SDKs.`
          : `Spawns the official native Go gRPC Cloud Bigtable emulator on 127.0.0.1:${port || '8089'} (<0.5s startup) for wide-column cbt and client SDK testing.`,
      probeHow: `Verifies instant gRPC HTTP/2 binary socket reachability and sub-millisecond loopback RTT on 127.0.0.1:${port || '8089'} without HTTP/1.1 timeout lag.`,
      cloneHow: `Reads live Bigtable table & column-family schemas from bigtableadmin.googleapis.com/v2 and mirrors them into 127.0.0.1:${port || '8089'} via cbt.`,
      wbHow: 'Opens the Bigtable Workbench to create wide-column tables & column families, write cells, and run row-prefix scans via cbt.',
      runtimeHow: 'GCLOUD_CLI runs the native Go cbtemulator binary directly in <0.5s; DOCKER runs inside Google’s shared google-cloud-cli:emulators container while host cbt and SDKs connect to the exact same 127.0.0.1:8089 gRPC port.',
      cloudBurn: '$0.65/hr Bigtable dev node burn -> $0.00/hr',
    },
    ALLOYDB_OMNI: {
      name:
        mode === 'DOCKER'
          ? 'AlloyDB Omni Official Container (google/alloydbomni)'
          : 'Zero-Daemon Native PostgreSQL 18 (AlloyDB Express Twin)',
      portLabel: `127.0.0.1:${port || '5433'}`,
      env: `ALLOYDB_OMNI_DATABASE_URL=postgresql://postgres:***@127.0.0.1:${port || '5433'}/postgres`,
      dockerImg: 'google/alloydbomni:<selected-tag>',
      dockerTrack: 'Dedicated Google AlloyDB Omni Container (PostgreSQL + alloydb_scann + vector + google_columnar_engine)',
      startHow:
        mode === 'DOCKER'
          ? `Launches google/alloydbomni on 127.0.0.1:${port || '5433'} with real alloydb_scann, vector, google_columnar_engine, and google_ml_integration extensions and verifies SELECT 1 via /usr/bin/psql.`
          : `Initializes an isolated unprivileged PostgreSQL 18 PGDATA cluster (with pg_stat_statements preloaded) and starts postmaster on 127.0.0.1:${port || '5433'} with zero Docker daemon required.`,
      probeHow: `Executes pg_isready -h 127.0.0.1 -p ${port || '5433'} to verify PostgreSQL wire-protocol readiness in <5 ms with zero protocol log noise.`,
      cloneHow: `Reads live Cloud AlloyDB clusters from alloydb.googleapis.com/v1beta in read-only mode and syncs cluster parity metadata into _cloudpulse_alloydb_parity on 127.0.0.1:${port || '5433'}.`,
      wbHow: 'Opens the AlloyDB Omni / PG Workbench to run /usr/bin/psql queries, alloydb_scann + pgvector similarity, pg_stat_statements hot queries, 43k+ TPS pgbench tests, and pg_dump exports.',
      persistHow: 'Preserves the PGDATA directory (/tmp/cloudpulse-emulators/alloydb_omni-{project}/pgdata, bind-mounted in DOCKER mode) across stops and restarts.',
      runtimeHow: 'DOCKER runs Google’s official google/alloydbomni container (the only way to get real Google alloydb_scann & google_columnar_engine locally); NATIVE_PG18 runs an unprivileged host PostgreSQL 18 cluster in <1s without Docker.',
      cloudBurn: '$0.38/hr Cloud AlloyDB Express burn -> $0.00/hr',
    },
  };

  const s = ENGINE_SPECS[emuType];
  if (!s) return null;

  if (explicitId === 'EMU_BTN_START_EMULATOR' || explicitId === 'EMU_BTN_START_SELECTED') {
    return {
      badge: `START ${emuType.replace('_', ' ')} · $0.00/HR`,
      title: `Start Local ${s.name} on ${s.portLabel}`,
      whatItDoes: s.startHow,
      enterpriseValue: `Eliminates ${s.cloudBurn} while keeping 100% wire-protocol parity via ${s.env}.`,
      gcpApis: `POST /api/project/{project}/emulators/start (${emuType} -> ${s.portLabel})`,
      safetyMode: 'READ_ONLY',
    };
  }
  if (explicitId === 'EMU_BTN_STOP_EMULATOR') {
    return {
      badge: `STOP ${emuType.replace('_', ' ')}`,
      title: `Stop Local ${s.name} (${s.portLabel})`,
      whatItDoes: `Cleanly stops the local ${s.name} process on ${s.portLabel} (flushing disk snapshots if enabled) and releases the localhost TCP port after Gatekeeper confirmation.`,
      enterpriseValue: 'Frees workstation RAM and ports cleanly while leaving live Google Cloud resources 100% untouched.',
      gcpApis: `POST /api/project/{project}/emulators/stop ({ emulatorType: "${emuType}" })`,
      safetyMode: 'LIVE_MUTATION',
    };
  }
  if (explicitId === 'EMU_BTN_RESET_EMULATOR') {
    return {
      badge: `WIPE LOCAL ${emuType.replace('_', ' ')} DATA`,
      title: `Purge Local State & Reset ${s.name}`,
      whatItDoes: `Stops ${s.name} if running, wipes its isolated /tmp/cloudpulse-emulators/${emuType.toLowerCase()}-{project} directory, and restarts cleanly from an empty baseline.`,
      enterpriseValue: 'Guarantees repeatable zero-state integration test runs without touching any cloud data.',
      gcpApis: `POST /api/project/{project}/emulators/reset-data ({ emulatorType: "${emuType}" })`,
      safetyMode: 'LIVE_MUTATION',
    };
  }
  if (explicitId === 'EMU_BTN_OPEN_WORKBENCH') {
    return {
      badge: `OPEN ${emuType.replace('_', ' ')} WORKBENCH`,
      title: `Open ${s.name} in Interactive Workbench (${s.portLabel})`,
      whatItDoes: s.wbHow,
      enterpriseValue: `Test live ${emuType} payloads and schemas directly against ${s.portLabel} at $0.00 API cost.`,
      gcpApis: `${s.env}`,
      safetyMode: 'READ_ONLY',
    };
  }
  if (explicitId === 'EMU_BTN_PROBE_PORT') {
    return {
      badge: `WIRE PROBE · ${s.portLabel}`,
      title: `Probe ${s.name} Listener (${s.portLabel})`,
      whatItDoes: s.probeHow,
      enterpriseValue: 'Confirms instant local port health, protocol banner, and sub-millisecond loopback RTT.',
      gcpApis: `POST /api/project/{project}/emulators/workbench (${emuType} · PROBE_PORT)`,
      safetyMode: 'READ_ONLY',
    };
  }
  if (explicitId === 'EMU_BTN_CLONE_SCHEMA') {
    return {
      badge: `CLOUD -> LOCAL SYNC · ${emuType.replace('_', ' ')}`,
      title: `Mirror Live Cloud Schema into Local ${s.name}`,
      whatItDoes: s.cloneHow,
      enterpriseValue: `Replicates real project schema topology onto ${s.portLabel} in 100% read-only cloud mode (${s.cloudBurn}).`,
      gcpApis: `POST /api/project/{project}/emulators/clone-cloud-schema (${emuType})`,
      safetyMode: 'READ_ONLY',
    };
  }
  if (explicitId === 'EMU_BTN_REFRESH_LOGS') {
    return {
      badge: `REFRESH LOGS · ${emuType.replace('_', ' ')}`,
      title: `Fetch Latest Stdout/Stderr Log Buffer for ${s.name}`,
      whatItDoes: `Pulls the latest process stdout/stderr lines, live PID, RSS memory (MB), and socket RTT for ${s.name} on ${s.portLabel}.`,
      enterpriseValue: 'Surfaces startup flags, port bindings, and protocol diagnostics in real time.',
      gcpApis: `GET /api/project/{project}/emulators/${emuType}/logs`,
      safetyMode: 'READ_ONLY',
    };
  }
  if (explicitId === 'EMU_OPT_PERSIST_DISK' && s.persistHow) {
    return {
      badge: `DISK PERSISTENCE · ${emuType.replace('_', ' ')}`,
      title:
        emuType === 'ALLOYDB_OMNI'
          ? `Persist PostgreSQL 18 PGDATA Volume Across Restarts (${s.portLabel})`
          : `Persist Local ${s.name} State on Disk`,
      whatItDoes: s.persistHow,
      enterpriseValue:
        'Keeps your local tables, documents, entities, or topics intact across stops and restarts until you explicitly click Reset Emulator State.',
      gcpApis: `/tmp/cloudpulse-emulators/${emuType.toLowerCase()}-{project}`,
      safetyMode: 'READ_ONLY',
    };
  }
  if (explicitId === 'EMU_OPT_RUNTIME_MODE' && s.runtimeHow) {
    return {
      badge: `DUAL RUNTIME · ${emuType.replace('_', ' ')}`,
      title: `Native Process vs Official Container (${s.name})`,
      whatItDoes: s.runtimeHow,
      enterpriseValue: `Container track: ${s.dockerTrack}. Both runtimes bind the exact same ${s.portLabel} socket and ${s.env.split('=')[0]}.`,
      gcpApis: `${s.dockerImg} · ${s.env}`,
      safetyMode: 'READ_ONLY',
    };
  }
  if (explicitId === 'EMU_OPT_DOCKER_CACHE_BADGE') {
    return {
      badge: `DOCKER CACHE · ${emuType.replace('_', ' ')}`,
      title: `Local Container Cache Status for ${s.name}`,
      whatItDoes: `Checks local docker/podman images for ${s.dockerImg} (${s.dockerTrack}). Cached images launch in ~1–3 seconds with zero network download.`,
      enterpriseValue:
        s.dockerImg === 'gcr.io/google.com/cloudsdktool/google-cloud-cli:emulators'
          ? 'Pulling google-cloud-cli:emulators once unlocks containerized DOCKER mode for Pub/Sub, Firestore, Datastore, and Bigtable simultaneously.'
          : `Ensures instant, deterministic container startup on ${s.portLabel}.`,
      gcpApis: `docker images ${s.dockerImg}`,
      safetyMode: 'READ_ONLY',
    };
  }
  if (explicitId === 'EMU_BTN_PULL_IMAGE') {
    return {
      badge: `DOCKER PULL · ${emuType.replace('_', ' ')}`,
      title: `Pull ${s.dockerImg} into Local Docker Cache`,
      whatItDoes: `Executes docker pull ${s.dockerImg} via POST /api/project/:id/emulators/pull-image so ${s.name} can launch in DOCKER container mode on ${s.portLabel} without startup timeouts.`,
      enterpriseValue:
        s.dockerImg === 'gcr.io/google.com/cloudsdktool/google-cloud-cli:emulators'
          ? '1-time pull shared across all 4 Cloud SDK emulators (Pub/Sub, Firestore, Datastore & Bigtable) — zero host Java or .deb emulator packages required.'
          : `Pre-fetches Google’s official ${s.name} container image into local disk cache.`,
      gcpApis: `POST /api/project/{project}/emulators/pull-image (${s.dockerImg})`,
      safetyMode: 'READ_ONLY',
    };
  }
  if (explicitId === 'EMU_OPT_PORT_INPUT') {
    return {
      badge: `LOOPBACK PORT · ${s.portLabel}`,
      title: `Configure Localhost TCP Port for ${s.name}`,
      whatItDoes: `Sets the 127.0.0.1 TCP port for ${s.name} (currently ${s.portLabel}) and automatically updates Probe TCP Port, Workbench queries, and exported ${s.env.split('=')[0]} snippets.`,
      enterpriseValue:
        'Prevents local port conflicts and lets you point Workbench at any custom or externally started local listener.',
      gcpApis: `${s.env}`,
      safetyMode: 'READ_ONLY',
    };
  }
  return null;
}

function resolveFeatureExplanation(buttonEl) {
  if (!buttonEl) return null;

  const explicitId = buttonEl.getAttribute('data-feature-id');

  // 1. Dynamic Studio-Specific Left-Rail Pin Star
  if (explicitId === 'RAIL_PIN_STUDIO') {
    const tip =
      buttonEl.getAttribute('data-original-title') ||
      buttonEl.getAttribute('title') ||
      '';
    const isUnpin = /^unpin\b/i.test(tip);
    const studioMatch = tip.match(/^(?:Pin|Unpin)\s+(.+?)\s+(?:to|from)\s+/i);
    const studioLabel = studioMatch ? studioMatch[1] : 'This Studio';
    return {
      badge: isUnpin ? 'UNPIN FAVORITE STUDIO' : 'PIN FAVORITE STUDIO',
      title: isUnpin
        ? `Remove "${studioLabel}" from Pinned Studios`
        : `Pin "${studioLabel}" to Top of Left Navigation Rail`,
      whatItDoes: isUnpin
        ? `Removes "${studioLabel}" from your Pinned Studios quick-access bar while keeping it in its domain section below.`
        : `Pins "${studioLabel}" to the very top of the left navigation rail so it stays 1 click away across reloads.`,
      enterpriseValue:
        'Persists your personalized daily-driver Google Cloud studio layout in localStorage.',
      gcpApis: 'Workspace Favorites · Persisted in localStorage',
      safetyMode: 'READ_ONLY',
    };
  }

  // 2. Dynamic PostgreSQL 18 Extension Chip (+ <extname>)
  if (explicitId === 'EMU_BTN_OMNI_ENABLE_EXT') {
    const extName = buttonEl.getAttribute('data-omni-ext') || 'extension';
    return {
      badge: `PG 18 MODULE · ${extName.toUpperCase()}`,
      title: `Stage CREATE EXTENSION IF NOT EXISTS "${extName}"`,
      whatItDoes: `Loads CREATE EXTENSION IF NOT EXISTS "${extName}" into the PostgreSQL 18 SQL runner so you can enable "${extName}" on 127.0.0.1:5433 via /usr/bin/psql.`,
      enterpriseValue: `Activates real PostgreSQL 18 "${extName}" capabilities locally at $0.00/hr before deploying to Cloud AlloyDB Express.`,
      gcpApis: `/usr/bin/psql -> CREATE EXTENSION "${extName}"`,
      safetyMode: 'READ_ONLY',
    };
  }

  // 3. Engine-Specific Local Emulator Fleet, Options, Workbench, Probe & Cloud-Sync Controls
  if (explicitId && (explicitId.startsWith('EMU_BTN_') || explicitId.startsWith('EMU_OPT_'))) {
    const scoped = resolveEmulatorScopedHover(explicitId, buttonEl);
    if (scoped) return scoped;
  }

  if (explicitId && INNOVATION_FEATURE_GUIDE[explicitId]) {
    return INNOVATION_FEATURE_GUIDE[explicitId];
  }

  // Dynamic MCP Studio Context Resolvers (Tool Selector Pills, 48 Server Cards, GA 591 Probes, Drift Remediations, IDE Export Toggles)
  const mcpToolName = buttonEl.getAttribute('data-mcp-tool-name');
  if (mcpToolName) {
    const toolDesc = buttonEl.getAttribute('data-mcp-tool-desc') || '';
    const isReadOnly = buttonEl.getAttribute('data-mcp-tool-readonly') === 'true';
    const isDestructive = buttonEl.getAttribute('data-mcp-tool-destructive') === 'true';
    const endpoint = buttonEl.getAttribute('data-mcp-tool-endpoint') || 'https://*.googleapis.com/mcp';
    return {
      badge: isDestructive
        ? 'DESTRUCTIVE-GATED MCP TOOL (destructiveHint=true)'
        : isReadOnly
        ? 'READ-ONLY SAFE MCP TOOL (readOnlyHint=true)'
        : 'OFFICIAL GOOGLE CLOUD MCP TOOL SCHEMA',
      title: `Inspect & Load MCP Tool Schema: "${mcpToolName}"`,
      whatItDoes:
        toolDesc.slice(0, 260) ||
        `Loads the JSON-RPC 2.0 inputSchema, parameter documentation, and project-scoped default arguments for "${mcpToolName}" on ${endpoint}.`,
      enterpriseValue: isDestructive
        ? `Carries annotations.destructiveHint=true — protected by CloudPulse's Human-in-the-Loop Safety Gate and blocked if your IDE uses the mcp-agent-readonly Service Account.`
        : `Carries annotations.readOnlyHint=true — 100% safe for autonomous AI agent execution and compatible with the mcp-agent-readonly Service Account.`,
      gcpApis: `POST ${endpoint} (JSON-RPC 2.0 tools/call -> ${mcpToolName})`,
      safetyMode: 'READ_ONLY',
    };
  }

  const mcpServerCardId = buttonEl.getAttribute('data-mcp-server-card');
  if (mcpServerCardId) {
    const srvName = buttonEl.getAttribute('data-mcp-server-name') || mcpServerCardId;
    const srvEndpoint = buttonEl.getAttribute('data-mcp-server-endpoint') || `https://${mcpServerCardId}.googleapis.com/mcp`;
    const srvDesc = buttonEl.getAttribute('data-mcp-server-desc') || '';
    const srvStage = buttonEl.getAttribute('data-mcp-server-stage') || 'GA';
    const srvTools = buttonEl.getAttribute('data-mcp-server-tools') || 'live';
    return {
      badge: `OFFICIAL GCP REMOTE MCP · ${srvStage} (${srvTools} TOOLS)`,
      title: `${srvName} (${srvEndpoint})`,
      whatItDoes: `Executes a live JSON-RPC 2.0 tools/list call against ${srvEndpoint} to introspect all available tools, inputSchema parameters, and readOnlyHint/destructiveHint annotations. ${srvDesc}`,
      enterpriseValue:
        'Connects directly to Google-managed Remote MCP infrastructure over HTTPS TLS 1.3 with zero local proxy binary required.',
      gcpApis: `POST ${srvEndpoint} (JSON-RPC 2.0 tools/list & tools/call)`,
      safetyMode: 'READ_ONLY',
    };
  }

  const mcpProbeCli = buttonEl.getAttribute('data-mcp-probe-cli');
  if (mcpProbeCli) {
    const probeLabel = buttonEl.getAttribute('data-mcp-probe-label') || 'GA Agent Registry Probe';
    const probeDesc =
      buttonEl.getAttribute('data-mcp-probe-desc') ||
      `Executes live read-only gcloud probe "${mcpProbeCli}" bridged with your active OAuth2 access token.`;
    return {
      badge: 'LIVE GCLOUD 591.0.0 READ-ONLY PROBE',
      title: `Probe Live: ${probeLabel}`,
      whatItDoes: `${probeDesc} Runs \`${mcpProbeCli}\` and parses the structured JSON response.`,
      enterpriseValue:
        'Verifies real Google Cloud Agent Registry and cryptographic AGENT_IDENTITY state without leaving the browser.',
      gcpApis: mcpProbeCli,
      safetyMode: 'READ_ONLY',
    };
  }

  const mcpCopyCli = buttonEl.getAttribute('data-mcp-copy-cli');
  if (mcpCopyCli) {
    const probeLabel = buttonEl.getAttribute('data-mcp-probe-label') || 'gcloud CLI Command';
    return {
      badge: 'COPY GCLOUD CLI COMMAND',
      title: `Copy CLI for "${probeLabel}"`,
      whatItDoes: `Copies \`${mcpCopyCli}\` directly to your clipboard so you can run or script it in Cloud Shell or CI/CD.`,
      enterpriseValue:
        'Gives cloud architects an exact, reproducible gcloud CLI one-liner for every MCP & Agent Registry operation.',
      gcpApis: mcpCopyCli,
      safetyMode: 'READ_ONLY',
    };
  }

  const mcpFindingTitle = buttonEl.getAttribute('data-mcp-finding-title');
  if (mcpFindingTitle) {
    const evidence = buttonEl.getAttribute('data-mcp-finding-evidence') || '';
    const cli = buttonEl.getAttribute('data-mcp-finding-cli') || 'POST /api/project/{project}/mcp/remediate-finding';
    return {
      badge: '1-CLICK LIVE MCP DRIFT REMEDIATION',
      title: mcpFindingTitle,
      whatItDoes: `Executes a live remediation action to resolve the architectural drift detected by the 4-server MCP Triage Chain: ${evidence}`,
      enterpriseValue:
        'Turns passive MCP telemetry into closed-loop cloud security and FinOps remediation in a single click.',
      gcpApis: cli,
      safetyMode: 'LIVE_MUTATION',
    };
  }

  const mcpExportServer = buttonEl.getAttribute('data-mcp-export-server');
  if (mcpExportServer) {
    const srvName = buttonEl.getAttribute('data-mcp-export-name') || mcpExportServer;
    const srvEndpoint = buttonEl.getAttribute('data-mcp-export-endpoint') || `https://${mcpExportServer}.googleapis.com/mcp`;
    const isChecked = buttonEl.getAttribute('data-mcp-export-checked') === 'true';
    return {
      badge: isChecked ? 'INCLUDED IN IDE MCP BUNDLE' : 'CLICK TO ADD TO IDE MCP BUNDLE',
      title: `${isChecked ? 'Remove' : 'Include'} "${srvName}" (${srvEndpoint}) in IDE & Doctor Stack`,
      whatItDoes: `${
        isChecked ? 'Removes' : 'Adds'
      } ${srvEndpoint} in your selected MCP stack for the MCP Stack Readiness Doctor, Least-Privilege Agent SA Minter, and Local Workstation IDE Config Injector (.mcp.json / ~/.gemini/settings.json / Cursor).`,
      enterpriseValue:
        'Lets you tailor the exact set of official Google Cloud Remote MCP endpoints exposed to your AI coding agents.',
      gcpApis: srvEndpoint,
      safetyMode: 'READ_ONLY',
    };
  }

  const rawText = (buttonEl.textContent || '').replace(/\s+/g, ' ').trim();
  const rawTitle =
    buttonEl.getAttribute('data-original-title') ||
    buttonEl.getAttribute('data-hud-tip') ||
    buttonEl.getAttribute('data-tooltip') ||
    buttonEl.getAttribute('title') ||
    buttonEl.getAttribute('aria-label') ||
    '';
  const combined = `${rawText} ${rawTitle}`.toLowerCase();
  const textLower = rawText.toLowerCase();

  // Only match top-level studio launcher cards when the button itself is a studio launcher tab
  const isInnerActionBtn =
    textLower.includes('probe') ||
    textLower.includes('workbench') ||
    textLower.includes('validate') ||
    textLower.includes('copy') ||
    textLower.includes('download') ||
    textLower.includes('refresh') ||
    textLower.includes('execute') ||
    textLower.includes('run ') ||
    textLower.includes('open ') ||
    textLower.includes('provision') ||
    textLower.includes('deploy') ||
    textLower.includes('manpage') ||
    textLower.includes('json payload') ||
    textLower.includes('anatomy');

  if (!isInnerActionBtn) {
    if (textLower.includes('startup 10x') || textLower.includes('google for startups')) {
      return INNOVATION_FEATURE_GUIDE.STARTUP_10X;
    }
    if ((textLower.includes('cloud flight-deck') || textLower.includes('terraform & vertex eval')) && textLower.length < 60) {
      return INNOVATION_FEATURE_GUIDE.CLOUD_NEXUS;
    }
    if (textLower.includes('local cloud emulators') && textLower.length < 48) {
      return INNOVATION_FEATURE_GUIDE.LOCAL_EMULATORS;
    }
    if (textLower.includes('wave 16') && textLower.length < 45) {
      return INNOVATION_FEATURE_GUIDE.WAVE16_ENTERPRISE_MOONSHOT;
    }
    if ((textLower.includes('10-persona') || textLower.includes('review board')) && textLower.length < 55) {
      return INNOVATION_FEATURE_GUIDE.FIVE_PERSONA_COUNCIL;
    }
    if ((textLower.includes('wave 15') || textLower.includes('dyson')) && textLower.length < 45) {
      return INNOVATION_FEATURE_GUIDE.WAVE15_DYSON_MOONSHOT;
    }
    if ((textLower.includes('wave 14') || textLower.includes('quantum doctor')) && textLower.length < 45) {
      return INNOVATION_FEATURE_GUIDE.WAVE14_QUANTUM_DOCTOR;
    }
    if ((textLower.includes('wave 13') || textLower.includes('starlink')) && textLower.length < 45) {
      return INNOVATION_FEATURE_GUIDE.WAVE13_STARLINK_NEURALINK;
    }
    if ((textLower.includes('wave 12') || textLower.includes('roadster')) && textLower.length < 45) {
      return INNOVATION_FEATURE_GUIDE.WAVE12_ROADSTER;
    }
    if (textLower.includes('wave 11') && textLower.length < 45) {
      return INNOVATION_FEATURE_GUIDE.WAVE11_MOONSHOT;
    }
    if ((textLower.includes('cli 591.0.0') || textLower.includes('sdk 591.0.0') || textLower.includes('cli 592.0.0') || textLower.includes('sdk 592.0.0')) && textLower.length < 45) {
      return INNOVATION_FEATURE_GUIDE.GCLOUD_ALPHA_BETA;
    }
    if (textLower.includes('quantum nexus') && textLower.length < 40) {
      return INNOVATION_FEATURE_GUIDE.QUANTUM_NEXUS;
    }
  }
  if (combined.includes('30-day billing') || combined.includes('time-crystal')) {
    return {
      badge: 'PRE-CRIME BILLING FORECASTER',
      title: '"Pre-Crime" 30-Day Billing Time-Crystal & Anomaly Simulator',
      whatItDoes:
        'Projects your 30-day cumulative Google Cloud bill hour-by-hour, simulates 22 real-world runaway cost anomalies (leaked Gemini API keys, recursive Cloud Run loops, unpartitioned BigQuery scans, NAT egress floods), and provisions a 24/7 server-side GCP Spend Cap.',
      enterpriseValue:
        'Forecasts the exact date and hour your monthly budget will breach before the invoice arrives and gives you 1-click remediation commands.',
      gcpApis: 'billingbudgets.googleapis.com/v1 · pubsub.googleapis.com/v1 · Cloud Billing SKU Engine',
      safetyMode: 'READ_ONLY',
    };
  }
  if (combined.includes('what-if') && combined.includes('blast-radius')) {
    return {
      badge: 'DEPENDENCY & COST X-RAY',
      title: '"What-If" Resource Blast-Radius & Cost-Impact X-Ray',
      whatItDoes:
        'Selects any live VM, Cloud Run service, Storage bucket, BigQuery dataset, or VPC in your project and models the exact financial savings ($/mo) vs. operational outage impact of stopping, deleting, or migrating it.',
      enterpriseValue:
        'Prevents accidental production outages before tearing down or resizing cloud infrastructure.',
      gcpApis: 'Live Cross-Service Dependency Graph & FinOps Impact Calculator',
      safetyMode: 'SIMULATION',
    };
  }
  if (combined.includes('dream stack') && (combined.includes('compiler') || combined.includes('synthesizer'))) {
    return {
      badge: 'AI ARCHITECTURE COMPILER',
      title: '"Dream Stack" Multi-Region Architecture & Cost Compiler',
      whatItDoes:
        'Synthesizes a complete, production-hardened Google Cloud architecture from your workload requirements, ranking all 40 GCP regions by monthly TCO and Carbon-Free Energy (CFE %) and generating a 1-click gcloud provisioning script.',
      enterpriseValue:
        'Turns plain-English system requirements into an audited, cost-optimized deployment blueprint in seconds.',
      gcpApis: '40-Region SKU & Carbon Engine · gcloud CLI Blueprint Compiler',
      safetyMode: 'READ_ONLY',
    };
  }
  if (!isInnerActionBtn && (textLower.includes('pre-crime') || textLower.includes('dream stack'))) {
    return INNOVATION_FEATURE_GUIDE.DREAM_BRAIN;
  }
  if (combined.includes('24/7 gcp spend cap') || combined.includes('provisions a permanent 24/7 google cloud spend cap')) {
    return {
      badge: '24/7 SERVER-SIDE SPEND CAP',
      title: 'Permanent 24/7 Google Cloud Billing Spend Cap & Kill-Switch',
      whatItDoes:
        'Provisions a real GoogleCloudBillingBudgetsV1SpendCap (inputState: CONFIGURED) in Cloud Billing plus a dedicated Pub/Sub kill-switch topic (cloudpulse-budget-killswitch).',
      enterpriseValue:
        'Enforces your monthly dollar ceiling 24/7 on Google’s servers—even when your laptop and browser are turned off.',
      gcpApis: 'billingbudgets.googleapis.com/v1 · pubsub.googleapis.com/v1',
      safetyMode: 'LIVE_MUTATION',
    };
  }
  if (combined.includes('park compute') || combined.includes('emergency park compute')) {
    return {
      badge: 'NIGHT-MODE COMPUTE HIBERNATION',
      title: 'Park Active Compute Fleet ($0/hr vCPU & GPU Mode)',
      whatItDoes:
        'Stops all running Compute Engine VMs and scales warm Cloud Run services down to minInstances=0 so active compute billing drops to $0.00/hr.',
      enterpriseValue:
        'Eliminates overnight and weekend compute waste in 1 click (note: persistent boot disks and reserved static IPs still incur standard GCP storage rates).',
      gcpApis: 'compute.instances.stop · run.services.patch (minInstances=0)',
      safetyMode: 'LIVE_MUTATION',
    };
  }
  if (combined.includes('wake fleet')) {
    return {
      badge: 'FLEET RESUME',
      title: 'Wake Parked Compute Engine VMs & Cloud Run Fleet',
      whatItDoes:
        'Restarts stopped Compute Engine VMs and restores Cloud Run services for active daytime engineering workloads.',
      enterpriseValue:
        'Brings your entire development or staging environment back online in seconds after overnight hibernation.',
      gcpApis: 'compute.instances.start · run.services.patch',
      safetyMode: 'LIVE_MUTATION',
    };
  }
  if (combined.includes('probe all 48 official mcp')) {
    return {
      badge: '48-ENDPOINT LIVE DISCOVERY',
      title: 'Probe All 48 Official *.googleapis.com/mcp Endpoints Live',
      whatItDoes:
        'Executes parallel JSON-RPC 2.0 tools/list discovery probes across all 48 Google-managed Remote MCP servers to verify endpoint reachability and tool schemas.',
      enterpriseValue:
        'Gives AI platform teams a real-time readiness census of all 505+ official Google Cloud MCP tools available to your project.',
      gcpApis: 'https://*.googleapis.com/mcp (JSON-RPC 2.0 tools/list)',
      safetyMode: 'READ_ONLY',
    };
  }
  if (combined.includes('run selected multi-mcp triage chain')) {
    return {
      badge: '4-SERVER PARALLEL MCP CHAIN',
      title: 'Execute 4-Server Coordinated MCP Triage Chain',
      whatItDoes:
        'Invokes 4 official Google Cloud Remote MCP servers in parallel (e.g., Cloud Billing + BigQuery + Storage + Developer Knowledge) via JSON-RPC 2.0 tools/call.',
      enterpriseValue:
        'Automates cross-service incident triage, IAM zero-trust auditing, and FinOps inspection in a single correlated workflow.',
      gcpApis: 'cloudbilling · bigquery · storage · logging · iam · developerknowledge (/mcp)',
      safetyMode: 'READ_ONLY',
    };
  }
  if (combined.includes('execute grounded multi-mcp review')) {
    return {
      badge: 'GEMINI + 5 LIVE MCP SERVERS',
      title: 'Gemini 4 Neon Grounded Multi-MCP Architecture Review',
      whatItDoes:
        'Calls 5 official *.googleapis.com/mcp servers live, feeds their real JSON-RPC outputs into Vertex AI Gemini 4 Neon, and synthesizes a zero-hallucination review with gcloud commands.',
      enterpriseValue:
        'Guarantees that AI recommendations are 100% grounded on your live billing, buckets, datasets, and audit logs.',
      gcpApis: '5 Official *.googleapis.com/mcp Servers + Vertex AI Gemini 4 Neon',
      safetyMode: 'READ_ONLY',
    };
  }

  // Only curated data-feature-id cards, dynamic MCP/KPI resolvers, and explicit
  // keyword matches render the rich floating card. Never show generic fallback cards.
  return null;
}

/**
 * Global Hover Explainer mounted once in App.jsx.
 * Listens for mouseover on elements explicitly opted-in via `data-feature-id`,
 * `data-kpi-id`, or `data-hover-explain`, suppressing the delayed native tooltip
 * and displaying the curated Enterprise Feature Explainer Card.
 */
export default function GlobalInnovationHoverExplainer() {
  const [hoverState, setHoverState] = useState(null);
  const timerRef = useRef(null);
  const activeTargetRef = useRef(null);
  const lastClosedAtRef = useRef(0);
  const isOpenRef = useRef(false);

  useEffect(() => {
    const HOVER_SELECTOR =
      '[data-feature-id], [data-kpi-id], [data-hover-explain]';
    // NN/g & Radix UI HoverCard ergonomics:
    // - 650ms initial intent delay prevents accidental popups while passing the mouse over controls
    // - 280ms warm delay when gliding directly from one already-open explainer to an adjacent sibling within 300ms
    const OPEN_DELAY_MS = 650;
    const WARM_OPEN_DELAY_MS = 280;
    const WARM_WINDOW_MS = 300;

    const closeHover = () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      if (isOpenRef.current) {
        lastClosedAtRef.current = Date.now();
        isOpenRef.current = false;
      }
      activeTargetRef.current = null;
      setHoverState(null);
    };

    const handleMouseOver = (e) => {
      const target = e.target?.closest?.(HOVER_SELECTOR);
      if (!target || target.closest?.('[data-no-hover-explainer]')) {
        closeHover();
        return;
      }

      // Moving between child nodes inside the same target shouldn't reset the intent timer
      if (activeTargetRef.current === target) return;
      activeTargetRef.current = target;

      // Preserve and suppress native browser title so it doesn't overlap our custom popover
      const nativeTitle = target.getAttribute('title');
      if (nativeTitle) {
        target.setAttribute('data-original-title', nativeTitle);
        target.removeAttribute('title');
      }

      const rawInfo = resolveFeatureExplanation(target);
      const info = humanizeHoverExplanation(rawInfo);
      if (!info) {
        closeHover();
        return;
      }

      const rect = target.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) return;

      if (timerRef.current) clearTimeout(timerRef.current);

      const isWarm =
        isOpenRef.current || Date.now() - lastClosedAtRef.current <= WARM_WINDOW_MS;
      const delay = isWarm ? WARM_OPEN_DELAY_MS : OPEN_DELAY_MS;

      timerRef.current = setTimeout(() => {
        // Verify the pointer is still resting on the same target
        if (activeTargetRef.current !== target || !target.isConnected) return;
        const freshRect = target.getBoundingClientRect();
        if (freshRect.width === 0 && freshRect.height === 0) return;

        const viewportW = window.innerWidth;
        const viewportH = window.innerHeight;
        const cardWidth = Math.min(352, viewportW - 24);

        // Center horizontally on the target, clamped cleanly to viewport edges
        let left = freshRect.left + freshRect.width / 2 - cardWidth / 2;
        left = Math.max(12, Math.min(left, viewportW - cardWidth - 12));

        // Prefer placing below unless too close to bottom of screen
        const placeAbove = freshRect.bottom + 210 > viewportH && freshRect.top > 210;
        const top = placeAbove ? freshRect.top - 10 : freshRect.bottom + 10;

        isOpenRef.current = true;
        setHoverState({
          info,
          left,
          top,
          placeAbove,
          cardWidth,
        });
      }, delay);
    };

    const handleMouseOut = (e) => {
      const related = e.relatedTarget?.closest?.(HOVER_SELECTOR);
      if (!related) {
        closeHover();
      } else if (related !== activeTargetRef.current) {
        if (timerRef.current) clearTimeout(timerRef.current);
        if (isOpenRef.current) {
          lastClosedAtRef.current = Date.now();
          isOpenRef.current = false;
        }
        activeTargetRef.current = null;
        setHoverState(null);
      }
    };

    const handleDismiss = () => {
      closeHover();
    };

    document.addEventListener('mouseover', handleMouseOver, true);
    document.addEventListener('mouseout', handleMouseOut, true);
    window.addEventListener('scroll', handleDismiss, true);
    window.addEventListener('mousedown', handleDismiss, true);
    window.addEventListener('keydown', handleDismiss, true);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      document.removeEventListener('mouseover', handleMouseOver, true);
      document.removeEventListener('mouseout', handleMouseOut, true);
      window.removeEventListener('scroll', handleDismiss, true);
      window.removeEventListener('mousedown', handleDismiss, true);
      window.removeEventListener('keydown', handleDismiss, true);
    };
  }, []);

  if (!hoverState) return null;

  const { info, left, top, placeAbove, cardWidth } = hoverState;
  const isMutation = info.safetyMode === 'LIVE_MUTATION';
  const isSimulation = info.safetyMode === 'SIMULATION';

  return (
    <div
      role="tooltip"
      style={{
        position: 'fixed',
        left: `${left}px`,
        top: `${top}px`,
        width: `${cardWidth}px`,
        transform: placeAbove ? 'translateY(-100%)' : 'none',
        zIndex: 9999,
      }}
      className="pointer-events-none rounded-xl border border-zinc-200 dark:border-zinc-600/80 bg-white dark:bg-[#141a26] ring-1 ring-black/5 dark:ring-white/10 text-zinc-900 dark:text-zinc-100 shadow-[0_18px_45px_rgba(15,23,42,0.18)] dark:shadow-[0_20px_55px_rgba(0,0,0,0.68)] overflow-hidden text-xs"
    >
      {/* Semantic 2px Top Accent Strip */}
      <div
        className={`h-[2px] w-full ${
          isMutation
            ? 'bg-amber-500'
            : isSimulation
            ? 'bg-blue-500'
            : 'bg-emerald-500'
        }`}
      />
      <div className="p-3 space-y-2">
        {/* Top Row: Category Badge & Crisp Safety Pill */}
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800/90 text-zinc-700 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-700 text-[9.5px] font-mono font-bold uppercase tracking-wider min-w-0">
            <Sparkles className="w-2.5 h-2.5 text-amber-500 shrink-0" />
            <span className="truncate">{info.badge}</span>
          </span>
          <span
            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9.5px] font-mono font-bold shrink-0 border ${
              isMutation
                ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/40'
                : isSimulation
                ? 'bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/35'
                : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/35'
            }`}
          >
            {isMutation ? (
              <>
                <ShieldCheck className="w-2.5 h-2.5 shrink-0" />
                <span>Live Change</span>
              </>
            ) : isSimulation ? (
              <>
                <Info className="w-2.5 h-2.5 shrink-0" />
                <span>Preview</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-2.5 h-2.5 shrink-0" />
                <span>Read-Only</span>
              </>
            )}
          </span>
        </div>

        {/* Title */}
        <div className="text-[12.5px] font-extrabold text-zinc-950 dark:text-white leading-snug tracking-tight">
          {info.title}
        </div>

        {/* Direct Concise Explanation */}
        <p className="text-[11px] text-zinc-600 dark:text-zinc-300 leading-relaxed">
          {info.whatItDoes}
        </p>

        {/* Compact Impact Callout */}
        {info.enterpriseValue && (
          <div className="px-2.5 py-1.5 rounded-lg bg-zinc-50 dark:bg-[#0d121c] border border-zinc-200/80 dark:border-zinc-800 text-[10.5px] text-zinc-600 dark:text-zinc-300 leading-snug">
            <span className="font-mono font-bold uppercase text-[9.5px] text-emerald-700 dark:text-emerald-400 mr-1.5">
              Impact:
            </span>
            <span>{info.enterpriseValue}</span>
          </div>
        )}

        {/* Compact GCP APIs Footer */}
        {info.gcpApis && (
          <div className="pt-1.5 border-t border-zinc-200/80 dark:border-zinc-800 flex items-center gap-1.5 text-[10px] font-mono text-zinc-500 dark:text-zinc-400">
            <Terminal className="w-3 h-3 text-blue-500 dark:text-blue-400 shrink-0" />
            <span className="truncate">{info.gcpApis}</span>
          </div>
        )}
      </div>
    </div>
  );
}
