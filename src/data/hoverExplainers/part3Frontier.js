// Auto-sharded hover explainer catalog (part3Frontier)
export const part3Frontier = {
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
      'Eliminates standing superuser IAM permissions while guaranteeing you never accidentally lock yourself out of your own project.',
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
  SDK596_BTN_SCAN_REPO: {
    badge: 'SDK 596.0.1 REPO AUDITOR',
    title: 'Scan Local Repository for SDK 596.0.1 Breaking CLI Calls',
    whatItDoes:
      'Scans scripts, server routes, and frontend code for removed gcloud data-catalog commands, removed bq --s3_service_directory_service flags, and Notebooks v1 removals.',
    enterpriseValue:
      'Catches silent CI/CD breakages immediately after upgrading Google Cloud SDK to 596.0.1.',
    gcpApis: 'POST /api/project/:id/sdk596/migration-doctor (mode=WORKSPACE_SCAN)',
    safetyMode: 'READ_ONLY',
  },
  SDK596_BTN_AUDIT_REWRITE: {
    badge: 'SDK 596.0.1 AUTO-MIGRATOR',
    title: 'Audit & Auto-Rewrite Legacy Scripts for SDK 596.0.1',
    whatItDoes:
      'Analyzes pasted shell scripts or CI YAML for SDK 596.0.1 breaking removals and deprecations, producing a copy-ready migrated script using gcloud dataplex and gcloud storage.',
    enterpriseValue:
      'Eliminates manual find-and-replace errors when migrating legacy data-catalog, gsutil, and bq scripts.',
    gcpApis: 'POST /api/project/:id/sdk596/migration-doctor (mode=PASTE)',
    safetyMode: 'READ_ONLY',
  },
  SDK596_BTN_DATAPLEX_SEARCH: {
    badge: 'DATAPLEX SEMANTIC SEARCH',
    title: 'Live Dataplex Semantic Entry Search (Replaces Removed data-catalog CLI)',
    whatItDoes:
      'Executes gcloud dataplex entries search --semantic-search against your live GCP project to discover tables, datasets, buckets, and governed assets.',
    enterpriseValue:
      'Replaces the removed gcloud data-catalog search command with Dataplex Knowledge Catalog semantic discovery.',
    gcpApis: 'POST /api/project/:id/sdk596/dataplex-search (dataplex.googleapis.com)',
    safetyMode: 'READ_ONLY',
  },
  SDK596_BTN_GOV_AUDIT: {
    badge: 'AI GOVERNANCE & RESIDENCY',
    title: 'Run Live AI Semantic Governance, Model Armor Residency & Agent Identity Audit',
    whatItDoes:
      'Probes ai semantic-governance-policies, model-armor floorsettings (--data-residency-compliant), and GA agent-identity auth-providers in parallel.',
    enterpriseValue:
      'Verifies agentic guardrails, MCP tool governance policies, and sovereign Model Armor floor settings in one click.',
    gcpApis: 'POST /api/project/:id/sdk596/governance-audit',
    safetyMode: 'READ_ONLY',
  },
  SDK596_BTN_DOMAIN_PROBE: {
    badge: 'SDK 596.0.1 LIVE PROBE',
    title: 'Probe Active SDK 596.0.1 Domain & Synthesize Project-Bound CLI',
    whatItDoes:
      'Discovers live resources for Filestore Volume Pools, GKE target-node-version, BigQuery bq 2.1.43 reservations, Cloud Build ranked pools, Bigtable/Backup-DR, or VPC Network Attachments.',
    enterpriseValue:
      'Generates exact, verified SDK 596.0.1 commands pre-populated with your real project ID, region, and resource names.',
    gcpApis: 'POST /api/project/:id/sdk596/live-probe',
    safetyMode: 'READ_ONLY',
  },
  SDK596_BTN_COMPONENTS_CHECK: {
    badge: 'SDK COMPONENT DRIFT',
    title: 'Check Live Installed gcloud Components & Available Updates',
    whatItDoes:
      'Runs gcloud components list --format=json --quiet to compare installed versions of core, bq, cbt, kubectl, and local emulators against the latest release.',
    enterpriseValue:
      'Keeps local developer workstations and CI runners aligned with security patches and emulator upgrades.',
    gcpApis: 'GET /api/sdk/components-status',
    safetyMode: 'READ_ONLY',
  },
  HORIZON_2027: {
    badge: '2027 HORIZON STUDIO',
    title: 'CloudPulse 2027 Horizon — Autonomous Cloud, Deprecation Radar, Carbon-Zero & Agentic Zero-Trust',
    whatItDoes:
      'Unifies four 2027-ready cloud control planes: Intent-to-Plan Autopilot (Gemini 4), Live 2027 Cutoff Radar, Carbon-Zero & Sovereign Placement Arbiter, and Agentic Identity Zero-Trust Mesh.',
    enterpriseValue:
      'Prepares your real GCP estate for 2027 runtime cutoffs, CFE% sustainability mandates, and non-human AI agent governance.',
    gcpApis: 'POST /api/project/:id/horizon2027/*',
    safetyMode: 'READ_ONLY',
  },
  H2027_TAB_AUTOPILOT: {
    badge: '2027 INTENT AUTOPILOT',
    title: 'Autonomous Multi-Agent Cloud Autopilot (Intent → Live Plan)',
    whatItDoes:
      'Grounds Gemini 4 in your live VMs, Cloud Run services, GCS buckets, Cloud SQL, and BigQuery datasets to synthesize a multi-step execution DAG with rollback commands.',
    enterpriseValue:
      'Replaces manual multi-console runbook drafting with live, estate-aware execution plans.',
    gcpApis: 'POST /api/project/:id/horizon2027/autopilot-intent',
    safetyMode: 'READ_ONLY',
  },
  H2027_TAB_READINESS: {
    badge: '2027 CUTOFF RADAR',
    title: 'Live 2027 Readiness & Deprecation Radar',
    whatItDoes:
      'Audits managed Python 3.14, Cloud Functions runtimes, Cloud SQL engine versions, GKE release channels, standing Owner/Editor IAM, and gsutil/Dataplex cutoffs.',
    enterpriseValue:
      'Prevents surprise 2027 breaking cutoffs with a real-time 0-100 readiness gauge and copyable remediation commands.',
    gcpApis: 'POST /api/project/:id/horizon2027/readiness-radar',
    safetyMode: 'READ_ONLY',
  },
  H2027_TAB_CARBON: {
    badge: 'CARBON-ZERO ARBITER',
    title: 'Carbon-Zero & Sovereign AI FinOps Arbiter',
    whatItDoes:
      'Maps your real deployed VMs, Cloud Run services, GCS buckets, and Cloud SQL instances onto live GCP CFE% and gCO2/kWh grid profiles within their sovereign boundaries.',
    enterpriseValue:
      'Quantifies exact carbon reductions and synthesizes sovereign-safe region migration commands.',
    gcpApis: 'POST /api/project/:id/horizon2027/carbon-sovereign-arbiter',
    safetyMode: 'READ_ONLY',
  },
  H2027_TAB_AGENTIC: {
    badge: '2027 AGENTIC ZERO-TRUST',
    title: 'Agentic Identity & MCP Zero-Trust Mesh Auditor',
    whatItDoes:
      'Probes GA Agent Identity auth providers, AI Semantic Governance policies, Model Armor data-residency floor settings, MCP servers, and over-privileged Service Accounts.',
    enterpriseValue:
      'Secures autonomous AI agents and MCP tool boundaries before production scale-out.',
    gcpApis: 'POST /api/project/:id/horizon2027/agentic-zero-trust',
    safetyMode: 'READ_ONLY',
  },
  H2027_BTN_SYNTHESIZE_PLAN: {
    badge: 'GEMINI 4 PLANNER',
    title: 'Synthesize Live 2027 Execution Plan',
    whatItDoes:
      'Collects live project inventory and generates an executable multi-step gcloud plan + collapsed Mermaid DAG.',
    enterpriseValue:
      'Produces verified, rollback-ready cloud operations tailored to your exact project resources.',
    gcpApis: 'POST /api/project/:id/horizon2027/autopilot-intent',
    safetyMode: 'READ_ONLY',
  },
  H2027_BTN_RUN_READINESS: {
    badge: '2027 READINESS SCAN',
    title: 'Rescan Live 2027 Deprecation & Cutoff Posture',
    whatItDoes:
      'Re-runs parallel REST and CLI checks across SDK 596.0.1, Functions, Cloud SQL, GKE, and IAM.',
    enterpriseValue:
      'Verifies immediately after remediation that your 2027 readiness score improves.',
    gcpApis: 'POST /api/project/:id/horizon2027/readiness-radar',
    safetyMode: 'READ_ONLY',
  },
  H2027_BTN_RUN_CARBON: {
    badge: 'CARBON ESTATE SCAN',
    title: 'Scan Live Workloads for Carbon-Zero Sovereign Placement',
    whatItDoes:
      'Discovers active VMs, Cloud Run services, GCS buckets, and SQL instances and computes CFE% optimization targets.',
    enterpriseValue:
      'Identifies high-carbon placements and generates exact same-sovereignty migration CLI commands.',
    gcpApis: 'POST /api/project/:id/horizon2027/carbon-sovereign-arbiter',
    safetyMode: 'READ_ONLY',
  },
  H2027_BTN_RUN_AGENTIC: {
    badge: 'AGENTIC MESH AUDIT',
    title: 'Run Live Agentic Identity & MCP Zero-Trust Audit',
    whatItDoes:
      'Queries Agent Identity, AI Semantic Governance, Model Armor Floor Settings, Agent Registry MCP servers, and IAM SA Owner/Editor bindings.',
    enterpriseValue:
      'Delivers a live 0-100 Agentic Zero-Trust posture score and 1-click SDK 596.0.1 hardening CLI.',
    gcpApis: 'POST /api/project/:id/horizon2027/agentic-zero-trust',
    safetyMode: 'READ_ONLY',
  },
  H2027_BTN_EXPORT_RUNBOOK: {
    badge: 'RUNBOOK EXPORTER',
    title: 'Export Executable 2027 Autopilot Shell Runbook (.sh)',
    whatItDoes:
      'Downloads a set -euo pipefail bash script containing all synthesized steps, rationales, and rollback commands.',
    enterpriseValue:
      'Turns live AI plans into version-controllable GitOps runbooks for peer review.',
    gcpApis: 'Client-side Blob export',
    safetyMode: 'READ_ONLY',
  },
  H2027_BTN_EXPORT_DOSSIER: {
    badge: 'EXECUTIVE DOSSIER',
    title: 'Export 2027 Readiness & Deprecation Dossier (.md)',
    whatItDoes:
      'Generates a Markdown executive report with your 2027 readiness score, cutoff countdown table, and remediation commands.',
    enterpriseValue:
      'Ready-to-share architecture review artifact for engineering leadership and compliance audits.',
    gcpApis: 'Client-side Blob export',
    safetyMode: 'READ_ONLY',
  },
  H2027_BTN_EXPORT_CARBON: {
    badge: 'CARBON MIGRATION PLAN',
    title: 'Export Carbon-Zero Sovereign Migration Plan (.sh)',
    whatItDoes:
      'Downloads an executable shell plan for moving optimizable workloads to 90%+ CFE regions within their sovereign zone.',
    enterpriseValue:
      'Operationalizes ESG and FinOps sustainability targets with zero cross-border residency drift.',
    gcpApis: 'Client-side Blob export',
    safetyMode: 'READ_ONLY',
  },
  H2027_TAB_SCIENTIFIC: {
    badge: 'SCIENTIFIC HYPOTHESIS LAB',
    title: 'Cloud Scientific Hypothesis & Live A/B Telemetry Lab',
    whatItDoes:
      'Runs real live HTTPS/TLS sample probes across two cloud endpoints, computes p50/p95/p99 latency, 95% confidence intervals, and evaluates statistical significance with Welch t-test.',
    enterpriseValue:
      'Replaces guesswork with rigorous, peer-reviewable empirical cloud measurements and exportable lab notebooks.',
    gcpApis: 'POST /api/project/:id/horizon2027/scientific-experiment',
    safetyMode: 'READ_ONLY',
  },
  H2027_BTN_RUN_EXPERIMENT: {
    badge: 'LIVE WELCH T-TEST',
    title: 'Execute Live A/B HTTPS Telemetry Experiment',
    whatItDoes:
      'Measures N live HTTPS requests per target, computes p50/p95/p99 and jitter, and returns a two-tailed Welch t-test p-value and verdict.',
    enterpriseValue:
      'Empirically validates regional latency, Cloud Run cold-start regressions, or endpoint SLO compliance.',
    gcpApis: 'POST /api/project/:id/horizon2027/scientific-experiment',
    safetyMode: 'READ_ONLY',
  },
  H2027_BTN_EXPORT_LAB_NOTEBOOK: {
    badge: 'LAB NOTEBOOK EXPORT',
    title: 'Export Scientific Lab Notebook (.md)',
    whatItDoes:
      'Downloads a Markdown scientific report containing hypothesis H1, Welch t-statistic, p-value, 95% CI table, and raw sample arrays.',
    enterpriseValue:
      'Attach empirical performance proof directly to RFCs, architecture decision records, and postmortems.',
    gcpApis: 'Client-side Blob export',
    safetyMode: 'READ_ONLY',
  },
  H2027_LAB_TARGET_A: {
    badge: 'CANDIDATE ENDPOINT A',
    title: 'Target A — Baseline / Candidate Endpoint Picker',
    whatItDoes:
      'Auto-discovers your live Cloud Run services, Cloud Functions v2, and enabled GCP APIs in a grouped selector, or accepts any custom public HTTPS URL as Variant A.',
    enterpriseValue:
      'Compare a new Cloud Run revision, regional edge, or canary deployment directly against a control endpoint without writing load-test scripts.',
    gcpApis: 'GET /api/project/:id/horizon2027/experiment-targets (run.googleapis.com, cloudfunctions.googleapis.com, serviceusage.googleapis.com)',
    safetyMode: 'READ_ONLY',
  },
  H2027_LAB_TARGET_B: {
    badge: 'CONTROL ENDPOINT B',
    title: 'Target B — Comparison / Control Endpoint Picker',
    whatItDoes:
      'Selects the reference endpoint (another Cloud Run service, Cloud Function, enabled GCP API, or custom HTTPS URL) that Target A is statistically benchmarked against.',
    enterpriseValue:
      'Provides an apples-to-apples live control group under identical network conditions so latency deltas reflect true endpoint performance.',
    gcpApis: 'GET /api/project/:id/horizon2027/experiment-targets',
    safetyMode: 'READ_ONLY',
  },
  H2027_LAB_SWAP_AB: {
    badge: 'INSTANT A/B INVERSION',
    title: 'Swap Target A and Target B Endpoints',
    whatItDoes:
      'Atomically swaps Target A and Target B URLs and auto-updates the Test Assertion claim so you can invert the hypothesis direction in one click.',
    enterpriseValue:
      'Eliminates copy-paste mistakes when testing bidirectional SLO claims or flipping canary vs. stable baselines.',
    gcpApis: 'Client-side state swap',
    safetyMode: 'READ_ONLY',
  },
  H2027_LAB_SAMPLES_N: {
    badge: 'STATISTICAL POWER (N)',
    title: 'Live HTTPS Probe Sample Size per Target (N = 4–16)',
    whatItDoes:
      'Controls how many sequential live HTTPS socket probes (DNS -> TCP -> TLS -> TTFB) are executed per target. Higher N tightens the 95% confidence interval and increases Welch t-test power.',
    enterpriseValue:
      'Balances fast interactive feedback (N=6–8) against higher statistical certainty (N=12–16) when proving small latency regressions.',
    gcpApis: 'POST /api/project/:id/horizon2027/scientific-experiment (sampleCount)',
    safetyMode: 'READ_ONLY',
  },
  H2027_LAB_P95_SLO: {
    badge: 'P95 SLO GATE (MS)',
    title: 'p95 Tail-Latency SLO Threshold (Milliseconds)',
    whatItDoes:
      'Sets the maximum acceptable 95th-percentile latency for Target A. The lab evaluates whether Target A stays under this SLO and updates the auto-synced Test Assertion live.',
    enterpriseValue:
      'Turns raw latency numbers into an explicit release gate (PASS / FAIL) aligned with your production SLA/SLO budget.',
    gcpApis: 'POST /api/project/:id/horizon2027/scientific-experiment (p95ThresholdMs)',
    safetyMode: 'READ_ONLY',
  },
  H2027_LAB_TEST_ASSERTION: {
    badge: 'AUTO-SYNCED HYPOTHESIS H1',
    title: 'Dynamic Test Assertion & Pass-Fail Claim',
    whatItDoes:
      'Automatically synthesizes a clear pass/fail hypothesis from Target A, Target B, and your p95 SLO threshold — or lets you write a custom claim that is recorded in the exported Lab Notebook (.md).',
    enterpriseValue:
      'Ensures every experiment is anchored to a falsifiable engineering claim rather than unlabelled latency charts.',
    gcpApis: 'POST /api/project/:id/horizon2027/scientific-experiment (hypothesis)',
    safetyMode: 'READ_ONLY',
  },
  H2027_BTN_INTENT_PRESET: {
    badge: 'AUTOPILOT PRESET',
    title: 'Load Architectural Intent Preset',
    whatItDoes:
      'Populates the Autonomous Intent Autopilot prompt with a production-grade 2027 cloud architecture objective ready for live estate-grounded planning.',
    enterpriseValue:
      'Accelerates multi-service architecture planning without writing prompts from scratch.',
    gcpApis: 'Client-side preset loader',
    safetyMode: 'READ_ONLY',
  },
  H2027_BTN_VERIFY_STEP: {
    badge: 'LIVE SDK 596 VERIFIER',
    title: 'Verify Autopilot Step Against Installed gcloud CLI',
    whatItDoes:
      'Validates the synthesized gcloud command syntax and flags live against your local Google Cloud SDK 596.0.1 manpages before execution.',
    enterpriseValue:
      'Catches hallucinated or deprecated CLI flags before a single command touches production.',
    gcpApis: 'POST /api/project/:id/horizon2027/verify-step',
    safetyMode: 'READ_ONLY',
  },
  H2027_AUTOPILOT_VERIFY_ALL: {
    badge: 'BATCH SDK 596 PRE-FLIGHT',
    title: 'Verify All Plan Steps in Parallel Against SDK 596.0.1',
    whatItDoes:
      'Runs parallel manpage syntax verification across every step in the execution plan at once, reporting pass/fail badges and latency per command.',
    enterpriseValue:
      'Eliminates manual one-by-one checking so you can approve or export an entire multi-step runbook in seconds.',
    gcpApis: 'POST /api/project/:id/horizon2027/verify-all-steps',
    safetyMode: 'READ_ONLY',
  },
  H2027_AUTOPILOT_RUN_READONLY: {
    badge: 'SAFE INLINE EXECUTION',
    title: 'Execute Read-Only Step Live & Preview Output Inline',
    whatItDoes:
      'Runs non-mutating discovery/audit steps (list, describe, search, get-iam-policy, bq ls) directly against your active project and streams real stdout inline, while strictly blocking any mutating verbs.',
    enterpriseValue:
      'Lets you inspect real live cloud state inside the plan before approving any mutating remediation step.',
    gcpApis: 'POST /api/project/:id/horizon2027/run-readonly-step',
    safetyMode: 'READ_ONLY',
  },
  H2027_AUTOPILOT_STEP_SELECT: {
    badge: 'SELECTIVE RUNBOOK EXPORT',
    title: 'Include or Exclude Step in Exported .sh Runbook',
    whatItDoes:
      'Controls whether this step (and its corresponding --rollback command) is included when you click Export .sh (+Rollback).',
    enterpriseValue:
      'Lets operators cherry-pick approved steps for staged change windows without hand-editing shell scripts.',
    gcpApis: 'Client-side runbook builder',
    safetyMode: 'READ_ONLY',
  },
  H2027_AUTOPILOT_COPY_ROLLBACK: {
    badge: 'INSTANT ROLLBACK CLI',
    title: 'Copy Verified Step Rollback Command',
    whatItDoes:
      'Copies the exact inverse/rollback gcloud command for this mutating step so you can revert changes immediately if needed.',
    enterpriseValue:
      'Enforces safe change-management discipline with a verified undo path for every production mutation.',
    gcpApis: 'Navigator Clipboard API',
    safetyMode: 'READ_ONLY',
  },
  H2027_AUTOPILOT_HISTORY_ITEM: {
    badge: 'PLAN HISTORY LEDGER',
    title: 'Restore Previously Synthesized Autopilot Plan',
    whatItDoes:
      'Reloads a saved Autopilot execution plan from your browser ledger for this project without waiting for re-synthesis.',
    enterpriseValue:
      'Compare or re-export earlier FinOps, Security, or Data plans in 1 click.',
    gcpApis: 'LocalStorage (cp_h2027_plans_<projectId>)',
    safetyMode: 'READ_ONLY',
  },
  H2027_AUTOPILOT_AUTH_MODE: {
    badge: 'DUAL-ENGINE GEMINI 4',
    title: 'Switch Between Google Cloud Vertex AI (OAuth2) and Gemini API Key',
    whatItDoes:
      'Lets you run Gemini 4 planning either through your active Google Cloud project Vertex AI OAuth2 session or directly via a Google AI Studio Gemini API Key (or CloudPulse RAM Vault).',
    enterpriseValue:
      'Works seamlessly in both enterprise GCP Vertex AI environments and Starter Tier / sandbox projects without Vertex AI enabled.',
    gcpApis: 'aiplatform.googleapis.com (Vertex AI) | generativelanguage.googleapis.com (API Key)',
    safetyMode: 'READ_ONLY',
  },
  H2027_AUTOPILOT_RUN_ALL_RO: {
    badge: 'CLOSED-LOOP DISCOVERY',
    title: 'Execute All Read-Only Steps Live in Sequence',
    whatItDoes:
      'Runs every non-mutating DISCOVER, VERIFY, and GOVERN step in the plan sequentially against your live project and streams real stdout inline for every step.',
    enterpriseValue:
      'Automates pre-change fact gathering so you can inspect real live telemetry before refining or approving mutating steps.',
    gcpApis: 'POST /api/project/:id/horizon2027/run-readonly-step',
    safetyMode: 'READ_ONLY',
  },
  H2027_AUTOPILOT_REFINE_PLAN: {
    badge: 'CLOSED-LOOP GEMINI 4',
    title: 'Refine Plan Using Live Discovery Outputs',
    whatItDoes:
      'Feeds the real stdout captured from your executed read-only steps back into Gemini 4 so it tightens and customizes the remediation commands around actual live output.',
    enterpriseValue:
      'Turns open-loop AI planning into a verified, closed-loop SRE workflow grounded in live command results.',
    gcpApis: 'POST /api/project/:id/horizon2027/autopilot-intent (liveDiscoveryContext)',
    safetyMode: 'READ_ONLY',
  },
  H2027_AUTOPILOT_SEAL_TM: {
    badge: 'CRYPTOGRAPHIC BASELINE',
    title: 'Seal Cloud Time-Machine Pre-Flight Baseline',
    whatItDoes:
      'Captures a 9-API SHA-256 live posture snapshot in your local Time-Machine ledger right before you run any mutating Autopilot commands.',
    enterpriseValue:
      'Guarantees an exact pre-change restore point for semantic diffing and Cloud Audit Log git blame afterward.',
    gcpApis: 'POST /api/project/:id/frontier-ops/time-machine/snapshot',
    safetyMode: 'READ_ONLY',
  },
  H2027_AUTOPILOT_EXPORT_CB: {
    badge: 'GITOPS CLOUD BUILD',
    title: 'Export Selected Steps as cloudbuild.yaml Pipeline',
    whatItDoes:
      'Compiles your checked (and optionally edited) Autopilot steps into a PR-gated Google Cloud Build YAML pipeline using the official google-cloud-cli:slim image.',
    enterpriseValue:
      'Promotes interactive operational plans directly into auditable, peer-reviewed GitOps CI/CD workflows.',
    gcpApis: 'Client-side Cloud Build YAML compiler',
    safetyMode: 'READ_ONLY',
  },
  H2027_AUTOPILOT_EDIT_CLI: {
    badge: 'INLINE CLI EDITOR',
    title: 'Edit Step Command Inline Before Verifying or Exporting',
    whatItDoes:
      'Lets you modify any step command directly in place (flags, zones, filters) and immediately re-verify against SDK 596.0.1, run inline, or export to .sh / Cloud Build YAML.',
    enterpriseValue:
      'Keeps human SREs in full control over every exact flag before execution.',
    gcpApis: 'Client-side inline editor',
    safetyMode: 'READ_ONLY',
  },
  H2027_RADAR_FILTER: {
    badge: 'CUTOFF STATUS FILTER',
    title: 'Filter 2027 Deprecation Checks by Readiness Status',
    whatItDoes:
      'Filters the 10 live 2027 platform cutoff checks by ALL, ACTION_REQUIRED, WARNING, or READY so you can focus immediately on urgent blockers.',
    enterpriseValue:
      'Turns a 10-point compliance matrix into an instant priority queue for platform engineering teams.',
    gcpApis: 'Client-side matrix filter',
    safetyMode: 'READ_ONLY',
  },
  H2027_RADAR_SORT: {
    badge: 'URGENCY SORT',
    title: 'Toggle Sort Order: Closest Cutoff Date vs. Severity',
    whatItDoes:
      'Sorts the live 2027 cutoff matrix either chronologically by fewest days remaining (T-Xd) or by highest severity (ACTION -> WARNING -> READY).',
    enterpriseValue:
      'Helps teams sequence upgrades ahead of imminent February/March 2027 SDK & runtime cutoffs.',
    gcpApis: 'Client-side matrix sort',
    safetyMode: 'READ_ONLY',
  },
  H2027_RADAR_EXPORT_SH: {
    badge: 'BATCH REMEDIATION .SH',
    title: 'Export 2027 Readiness Batch Fix Script (.sh)',
    whatItDoes:
      'Generates an executable bash script bundling all non-READY remediation gcloud commands with cutoff dates and strict set -euo pipefail safety.',
    enterpriseValue:
      'Ready to hand directly to CI/CD or change-management review for rapid 2027 compliance remediation.',
    gcpApis: 'Client-side Blob export',
    safetyMode: 'READ_ONLY',
  },
  H2027_RADAR_SEND_AUTOPILOT: {
    badge: 'CLOSED-LOOP HANDOFF',
    title: 'Send Live 2027 Blockers to Autonomous Intent Autopilot',
    whatItDoes:
      'Pre-populates Autonomous Cloud Intent Autopilot with your exact ACTION_REQUIRED and WARNING 2027 findings and switches you straight to Pillar 1 to synthesize a verified, rollback-sealed migration plan.',
    enterpriseValue:
      'Bridges deprecation detection directly to executable, rollback-safe remediation in one click.',
    gcpApis: 'Cross-pillar handoff -> POST /horizon2027/autopilot-intent',
    safetyMode: 'READ_ONLY',
  },
  H2027_RADAR_EXPORT_ICS: {
    badge: 'GOOGLE CALENDAR .ICS',
    title: 'Export 2027 Cutoff Reminders (.ics Calendar File)',
    whatItDoes:
      'Generates a standards-compliant RFC-5545 .ics calendar file containing all non-READY 2027 Google Cloud deprecation cutoff dates, details, and remediation CLIs.',
    enterpriseValue:
      'Import directly into Google Calendar or team on-call schedules so no 2027 EOL deadline is missed.',
    gcpApis: 'Client-side RFC-5545 .ics export',
    safetyMode: 'READ_ONLY',
  },
  H2027_RADAR_EXPORT_CSV: {
    badge: 'JIRA / SHEETS .CSV',
    title: 'Export 2027 Readiness Matrix (.csv)',
    whatItDoes:
      'Downloads a structured CSV containing all 10 live checks, cutoff dates, days remaining, affected resources, and remediation commands.',
    enterpriseValue:
      'Drop directly into Google Sheets, Jira, or Linear to track cross-team 2027 migration epics.',
    gcpApis: 'Client-side CSV export',
    safetyMode: 'READ_ONLY',
  },
  H2027_RADAR_CATEGORY: {
    badge: 'DOMAIN FILTER',
    title: 'Filter 2027 Cutoffs by Cloud Domain',
    whatItDoes:
      'Narrows the 10 live deprecation checks to a specific domain (Zero-Trust IAM, Serverless, Databases, Kubernetes, Storage & Catalog, CLI & Runtime, Post-Quantum Crypto).',
    enterpriseValue:
      'Lets platform, data, and security teams isolate only the 2027 cutoffs they own.',
    gcpApis: 'Client-side domain filter',
    safetyMode: 'READ_ONLY',
  },
  H2027_RADAR_RUN_AUDIT: {
    badge: 'LIVE INLINE AUDIT',
    title: 'Execute Read-Only Audit Command Live Inline',
    whatItDoes:
      'Runs this check’s safe read-only gcloud list/describe/get-iam-policy command against your active project and prints real stdout right inside the Radar card.',
    enterpriseValue:
      'Verifies live resource details on the spot without leaving the 2027 Readiness matrix.',
    gcpApis: 'POST /api/project/:id/horizon2027/run-readonly-step',
    safetyMode: 'READ_ONLY',
  },
  H2027_CARBON_ESG_MD: {
    badge: 'CSRD / ISO-14064 ESG',
    title: 'Export 2027 Carbon-Zero & Sovereign ESG Report (.md)',
    whatItDoes:
      'Downloads a board-ready Markdown ESG report with live Avg CFE%, grid gCO2/kWh intensity, annual kg CO2 saved, sovereign region matrix, and workload placement table.',
    enterpriseValue:
      'Directly supports EU CSRD, ISO-14064, and enterprise FinOps/GreenOps sustainability reporting.',
    gcpApis: 'Client-side Markdown ESG export',
    safetyMode: 'READ_ONLY',
  },
  H2027_CARBON_SEND_AUTOPILOT: {
    badge: 'CLOSED-LOOP GREENOPS',
    title: 'Send Carbon-Zero Migration Objective to Intent Autopilot',
    whatItDoes:
      'Loads your optimizable carbon-heavy workloads (or target 90%+ CFE sovereign region) straight into Autonomous Cloud Intent Autopilot to synthesize a verified, rollback-sealed migration plan.',
    enterpriseValue:
      'Turns GreenOps telemetry into an executable, pre-verified migration runbook in one click.',
    gcpApis: 'Cross-pillar handoff -> POST /horizon2027/autopilot-intent',
    safetyMode: 'READ_ONLY',
  },
  H2027_CARBON_SIMULATOR: {
    badge: 'WHAT-IF CARBON SIMULATOR',
    title: 'Interactive Sovereign Carbon Placement & Savings Calculator',
    whatItDoes:
      'Simulates moving any monthly compute budget from a baseline GCP region to the cleanest region inside your chosen sovereignty boundary (EU, US, CA, CH, APAC), computing annual kg CO2 saved and tree equivalents.',
    enterpriseValue:
      'Lets architects quantify carbon savings before deploying new AI, Cloud Run, or AlloyDB workloads.',
    gcpApis: 'Official Google Cloud CFE% × gCO2/kWh regional grid index',
    safetyMode: 'READ_ONLY',
  },
  H2027_CARBON_SYNC_LIVE: {
    badge: 'LIVE GOOGLE CARBON CSV',
    title: 'Force-Sync Latest GoogleCloudPlatform/region-carbon-info CSV',
    whatItDoes:
      'Fetches the latest yearly CFE% and gCO2eq/kWh CSV directly from Google Cloud’s official open-source region-carbon-info GitHub repository (auto-detecting 2025.csv, 2026.csv, etc.) across all 40+ regions.',
    enterpriseValue:
      'Guarantees your ESG reports and sovereign placement decisions always reflect Google’s newest published grid carbon data without code changes.',
    gcpApis: 'github.com/GoogleCloudPlatform/region-carbon-info/data/yearly/*.csv',
    safetyMode: 'READ_ONLY',
  },
  H2027_AGENTIC_TEMPLATE: {
    badge: 'ZERO-TRUST TEMPLATE',
    title: 'Load Production AI Semantic Governance Policy Template',
    whatItDoes:
      'Pre-fills Policy ID, Target Agent, governed --mcp-tools list, and natural-language guardrail constraint for common enterprise zero-trust scenarios.',
    enterpriseValue:
      'Accelerates safe deployment of SDK 596.0.1 AI Semantic Governance guardrails across ops, data, and FinOps agents.',
    gcpApis: 'Client-side policy template loader',
    safetyMode: 'READ_ONLY',
  },
  H2027_AGENTIC_VERIFY_POLICY: {
    badge: 'SDK 596 POLICY VERIFIER',
    title: 'Verify Synthesized Semantic Governance Policy CLI Live',
    whatItDoes:
      'Validates your generated gcloud ai semantic-governance-policies create command against your local Google Cloud SDK 596.0.1 manpages before dispatch.',
    enterpriseValue:
      'Ensures zero syntax or flag drift before applying AI agent governance policies.',
    gcpApis: 'POST /api/project/:id/horizon2027/verify-step',
    safetyMode: 'READ_ONLY',
  },
  H2027_AGENTIC_EXPORT_SH: {
    badge: 'ZERO-TRUST HARDENING .SH',
    title: 'Export Agentic Zero-Trust Hardening Script (.sh)',
    whatItDoes:
      'Bundles API enablement, Model Armor --data-residency-compliant floor settings, your synthesized Semantic Governance policy, and commented SA revocations into one executable bash script.',
    enterpriseValue:
      'Ready for security peer review and reproducible CI/CD rollout across projects.',
    gcpApis: 'Client-side Blob export',
    safetyMode: 'READ_ONLY',
  },
  H2027_AGENTIC_EXPORT_MD: {
    badge: 'BOARD SECURITY DOSSIER',
    title: 'Export Agentic Zero-Trust Posture Dossier (.md)',
    whatItDoes:
      'Downloads a Markdown security audit summarizing your Zero-Trust score, 4-pillar live control-plane status, Model Armor residency, over-privileged SAs, and synthesized policy CLI.',
    enterpriseValue:
      'Provides audit-ready documentation for AI security governance and ISO/DORA reviews.',
    gcpApis: 'Client-side Markdown export',
    safetyMode: 'READ_ONLY',
  },
  H2027_AGENTIC_SEND_AUTOPILOT: {
    badge: 'CLOSED-LOOP ZERO-TRUST',
    title: 'Send Agentic Zero-Trust Gaps to Intent Autopilot',
    whatItDoes:
      'Pre-fills Autonomous Cloud Intent Autopilot with your live Agentic Mesh gaps and over-privileged SA count to synthesize a verified, rollback-sealed hardening plan.',
    enterpriseValue:
      'Connects AI security posture detection directly to automated remediation planning.',
    gcpApis: 'Cross-pillar handoff -> POST /horizon2027/autopilot-intent',
    safetyMode: 'READ_ONLY',
  },
  H2027_AGENTIC_NEXT_ACTION: {
    badge: 'GUIDED REMEDIATION QUEUE',
    title: 'Prioritized Step-by-Step Zero-Trust Action Checklist',
    whatItDoes:
      'Translates your live Agentic Identity & MCP audit into a numbered, priority-ordered checklist (CRITICAL -> HIGH -> MEDIUM -> RECOMMENDED) with plain-English rationale and 1-click shell dispatch.',
    enterpriseValue:
      'Eliminates ambiguity so any cloud engineer immediately knows the exact next step to raise Zero-Trust posture to 100/100.',
    gcpApis: 'Computed live from POST /horizon2027/agentic-zero-trust',
    safetyMode: 'READ_ONLY',
  },
  H2027_AGENTIC_KPI_SCORE: {
    badge: 'ZERO-TRUST MATURITY SCORE',
    title: 'Live Agentic Zero-Trust Posture Score (0–100)',
    whatItDoes:
      'Aggregates live checks across Agent Identity GA, AI Semantic Governance Policies, Model Armor Data-Residency Compliance, MCP Server Registry, and non-human IAM least-privilege.',
    enterpriseValue:
      'Gives security and platform leads a single real-time KPI tracking readiness for autonomous AI agents in production.',
    gcpApis: 'POST /api/project/:id/horizon2027/agentic-zero-trust',
    safetyMode: 'READ_ONLY',
  },
  H2027_AGENTIC_KPI_CONTROLS: {
    badge: 'CONTROL PLANE STATUS',
    title: 'Active Agentic Zero-Trust Control Planes (4 Pillars)',
    whatItDoes:
      'Counts how many of the 4 Google Cloud 2027 AI governance APIs (Agent Identity, Semantic Governance, Model Armor, MCP Registry) are enabled and reachable in this project.',
    enterpriseValue:
      'Highlights missing foundational APIs before deploying autonomous agents or MCP tool servers.',
    gcpApis: 'gcloud agent-identity, ai semantic-governance-policies, model-armor, agent-registry',
    safetyMode: 'READ_ONLY',
  },
  H2027_AGENTIC_KPI_ARMOR: {
    badge: 'MODEL ARMOR RESIDENCY',
    title: 'Model Armor Data-Residency Floor Compliance',
    whatItDoes:
      'Checks whether your project’s global Model Armor floor setting enforces --data-residency-compliant, ensuring prompt-injection and PII screening never leaves your sovereign region.',
    enterpriseValue:
      'Required for EU GDPR/DORA and regulated AI deployments; click "Enforce in Shell" to enable it in one command.',
    gcpApis: 'gcloud model-armor floorsettings update --data-residency-compliant',
    safetyMode: 'MUTATION_GATED',
  },
  H2027_AGENTIC_KPI_BROAD_SA: {
    badge: 'NON-HUMAN IAM RISK',
    title: 'Over-Privileged Non-Human Service Accounts (Owner / Editor)',
    whatItDoes:
      'Identifies Service Accounts holding standing roles/owner or roles/editor that an AI agent or compromised workload could abuse for full-project lateral movement.',
    enterpriseValue:
      'Click "Revoke Top SA" to immediately dispatch a least-privilege IAM binding removal command to the shell.',
    gcpApis: 'cloudresourcemanager.googleapis.com:getIamPolicy',
    safetyMode: 'MUTATION_GATED',
  },
  H2027_LAB_PRESET: {
    badge: '1-CLICK BENCHMARK',
    title: 'Load Ready-to-Run Live GCP A/B Benchmark Pair',
    whatItDoes:
      'Pre-fills Target A and Target B with a curated pair of live Google Cloud endpoints and auto-syncs the Hypothesis H1 claim so you can run a statistical latency experiment in 1 click.',
    enterpriseValue:
      'Removes setup friction when comparing Google Cloud edge vs. regional API endpoints.',
    gcpApis: 'Client-side A/B preset loader',
    safetyMode: 'READ_ONLY',
  },
  H2027_LAB_EXPORT_CSV: {
    badge: 'RAW TELEMETRY .CSV',
    title: 'Export Paired Live HTTPS Probe Samples (.csv)',
    whatItDoes:
      'Downloads every measured RTT sample for Target A and Target B along with the computed Welch t-test p-value, Cohen d effect size, and verdict.',
    enterpriseValue:
      'Import directly into Python, R, BigQuery, or Google Sheets for deeper statistical analysis.',
    gcpApis: 'Client-side CSV export',
    safetyMode: 'READ_ONLY',
  },
  H2027_LAB_DECISION_BANNER: {
    badge: 'STATISTICAL VERDICT',
    title: 'Plain-English Cloud Decision Verdict (Welch t-test + p95 SLO)',
    whatItDoes:
      'Translates raw two-tailed Welch t-test p-values, 95% confidence intervals, and Cohen d effect sizes into an unmistakable engineering recommendation.',
    enterpriseValue:
      'Prevents teams from acting on random network jitter by separating statistically significant regressions from noise.',
    gcpApis: 'POST /api/project/:id/horizon2027/scientific-experiment',
    safetyMode: 'READ_ONLY',
  },
  H2027_LAB_LOAD_HISTORY: {
    badge: 'DRIFT RE-MEASUREMENT',
    title: 'Reload Historical A/B Endpoints to Re-Measure Latency Drift',
    whatItDoes:
      'Restores Target A and Target B from this past experiment run into the active cards so you can re-run the exact same benchmark and track latency changes over time.',
    enterpriseValue:
      'Makes longitudinal performance regression tracking effortless across releases.',
    gcpApis: 'LocalStorage (cp_h2027_exp_<projectId>)',
    safetyMode: 'READ_ONLY',
  },
  H2027_BTN_RUN_SHELL: {
    badge: 'LIVE TERMINAL DISPATCH',
    title: 'Send Command Directly to CloudPulse Interactive Shell',
    whatItDoes:
      'Dispatches the exact verified gcloud command into the embedded Xterm.js shell so you can inspect and execute it against your active project.',
    enterpriseValue:
      'Zero-friction handoff from AI/telemetry diagnosis to audited terminal execution.',
    gcpApis: 'Embedded Xterm.js WebSocket Shell',
    safetyMode: 'MUTATION_GATED',
  },
  H2027_BTN_COPY_CLI: {
    badge: 'CLIPBOARD COPY',
    title: 'Copy Verified gcloud CLI Command',
    whatItDoes:
      'Copies the exact project-scoped gcloud command to your system clipboard for CI/CD pipelines, runbooks, or peer review.',
    enterpriseValue:
      'Eliminates manual transcription errors across incident response and migration workflows.',
    gcpApis: 'Navigator Clipboard API',
    safetyMode: 'READ_ONLY',
  },
  H2027_BTN_OPEN_STUDIO: {
    badge: 'CROSS-STUDIO DEEP LINK',
    title: 'Jump to Owning CloudPulse Studio',
    whatItDoes:
      'Navigates directly to the specialized CloudPulse studio responsible for remediating this finding (e.g., IAM Surgeon, Sovereign Shield, Compute, or SQL).',
    enterpriseValue:
      'Cuts mean-time-to-remediation by linking every audit finding directly to its live operational control plane.',
    gcpApis: 'Client-side SPA Router',
    safetyMode: 'READ_ONLY',
  },
  H2027_BTN_CARBON_FILTER: {
    badge: 'SOVEREIGNTY FILTER',
    title: 'Filter Carbon-Zero Regions by Jurisdiction & CFE%',
    whatItDoes:
      'Filters the live Google Cloud CFE% × gCO2/kWh region matrix by All Regions, EU Sovereign (GDPR/DORA), US Low-Carbon, or 90%+ Carbon-Free Energy.',
    enterpriseValue:
      'Identifies greenest compliant deployment regions without violating data-residency mandates.',
    gcpApis: 'Client-side region filter over live CFE matrix',
    safetyMode: 'READ_ONLY',
  },
  H2027_BTN_SET_DEFAULT_REGION: {
    badge: 'DEFAULT REGION CLI',
    title: 'Copy gcloud Default Region Command',
    whatItDoes:
      'Copies `gcloud config set compute/region <region> --quiet` for this low-carbon region so future CLI deployments default to it.',
    enterpriseValue:
      'Makes carbon-aware region selection effortless across developer workstations.',
    gcpApis: 'gcloud config set compute/region',
    safetyMode: 'READ_ONLY',
  },
  H2027_BTN_RESET_HYPOTHESIS: {
    badge: 'AUTO-SYNC RESET',
    title: 'Restore Auto-Synced Test Assertion',
    whatItDoes:
      'Clears your manual hypothesis override and re-links the Test Assertion field to dynamically track Target A, Target B, and the p95 SLO threshold.',
    enterpriseValue:
      'Prevents stale hypothesis text from remaining attached after you switch A/B endpoints.',
    gcpApis: 'Client-side state reset',
    safetyMode: 'READ_ONLY',
  },
  H2027_BTN_CLEAR_EXP_HISTORY: {
    badge: 'EXPERIMENT LEDGER',
    title: 'Clear Local Experiment History Ledger',
    whatItDoes:
      'Clears the browser-persisted A/B telemetry run history for this project without affecting any cloud resources.',
    enterpriseValue:
      'Lets you start a clean benchmark series before exporting or presenting results.',
    gcpApis: 'LocalStorage (cp_h2027_exp_<projectId>)',
    safetyMode: 'READ_ONLY',
  },
  FOPS_TAB_TIME_MACHINE: {
    badge: 'CLOUD TIME-MACHINE',
    title: 'Cloud Time-Machine & Live Audit-Log git blame',
    whatItDoes:
      'Captures SHA-256 posture snapshots of live IAM, Firewalls, VMs, Cloud Run, GCS, SQL & APIs, diffs any two states semantically, and correlates Cloud Audit Logs for exact principal attribution.',
    enterpriseValue:
      'Provides instant "git blame" and 1-click rollback CLIs for unexpected GCP infrastructure drift.',
    gcpApis: 'GET/POST /api/project/:id/frontier-ops/time-machine/*',
    safetyMode: 'READ_ONLY',
  },
  FOPS_TAB_PURPLE_ARENA: {
    badge: 'AUTONOMOUS PURPLE-TEAM',
    title: 'Red-Team vs. Blue-Team Live Posture Arena',
    whatItDoes:
      'Runs an automated Red-Team attacker vs. Blue-Team defender duel grounded on your actual live GCP security posture, producing concrete attack chains, remediation CLIs, and a board-ready .md dossier.',
    enterpriseValue:
      'Transforms raw misconfigurations into prioritized multi-hop attack paths with measurable risk-score reduction.',
    gcpApis: 'POST /api/project/:id/frontier-ops/purple-arena',
    safetyMode: 'READ_ONLY',
  },
  FOPS_TAB_BLAST_RADIUS: {
    badge: 'WHAT-IF SIMULATOR',
    title: 'Interactive Cross-Service Blast-Radius Simulator',
    whatItDoes:
      'Simulates accidental deletion, outage, or IAM revocation on any live Service Account, Firewall, Cloud Run service, VM, Bucket, BigQuery Dataset, or Cloud SQL instance without mutating production.',
    enterpriseValue:
      'Reveals Tier-1 direct and Tier-2 cascading failures in an interactive ECharts dependency graph before running destructive changes.',
    gcpApis: 'GET/POST /api/project/:id/frontier-ops/blast-radius/*',
    safetyMode: 'READ_ONLY',
  },
  FOPS_TAB_FLIGHT_RECORDER: {
    badge: 'LIVE TELEMETRY HUD',
    title: 'Live Cloud Flight Recorder Oscilloscope & Spend Freeze',
    whatItDoes:
      'Streams real-time Cloud Monitoring, BigQuery scan volume, CloudPulse backend RSS, and local Emulator TCP health into a live oscilloscope, plus generates an audited Non-Prod Spend Freeze plan.',
    enterpriseValue:
      'Unifies live operational burn-rate telemetry with a 1-click reviewable stop/scale-to-zero savings script.',
    gcpApis: 'GET/POST /api/project/:id/frontier-ops/flight-recorder/*',
    safetyMode: 'READ_ONLY',
  },
  FOPS_BTN_CAPTURE_SNAPSHOT: {
    badge: 'LIVE POSTURE CAPTURE',
    title: 'Capture Cryptographic Live GCP Snapshot',
    whatItDoes:
      'Queries 9 live GCP APIs in parallel, computes a SHA-256 posture fingerprint, and stores the baseline in your local Time-Machine ledger.',
    enterpriseValue:
      'Creates a clean pre-deploy or pre-incident reference point in seconds.',
    gcpApis: 'POST /api/project/:id/frontier-ops/time-machine/snapshot',
    safetyMode: 'READ_ONLY',
  },
  FOPS_BTN_RUN_DIFF: {
    badge: 'SEMANTIC DIFF + BLAME',
    title: 'Run Semantic Infrastructure Diff & Cloud Audit git blame',
    whatItDoes:
      'Compares two snapshots (or a baseline vs. live GCP state right now), lists every added/removed/modified resource, queries Cloud Audit Logs for who changed it, and generates rollback CLIs.',
    enterpriseValue:
      'Pinpoints unauthorized or accidental drift and who triggered it in seconds.',
    gcpApis: 'POST /api/project/:id/frontier-ops/time-machine/diff + logging.googleapis.com',
    safetyMode: 'READ_ONLY',
  },
  FOPS_BTN_DELETE_SNAPSHOT: {
    badge: 'LEDGER CLEANUP',
    title: 'Delete Local Time-Machine Snapshot',
    whatItDoes:
      'Removes this saved snapshot from your local workspace ledger after Gatekeeper confirmation (never touches live GCP resources).',
    enterpriseValue:
      'Keeps your local Time-Machine baseline history tidy and focused.',
    gcpApis: 'DELETE /api/project/:id/frontier-ops/time-machine/snapshots/:id',
    safetyMode: 'DESTRUCTIVE_GATED',
  },
  FOPS_BTN_QUICK_DIFF: {
    badge: '1-CLICK DRIFT FORENSICS',
    title: 'Diff This Baseline Against Live GCP Estate Now',
    whatItDoes:
      'Immediately compares this saved SHA-256 snapshot against live GCP across all 9 domains (IAM, Firewalls, VMs, Cloud Run, GCS, Cloud SQL, APIs, BigQuery, Service Accounts) and fetches Cloud Audit Log attribution.',
    enterpriseValue:
      'Zero dropdown fiddling — pinpoint production drift and who caused it in one click.',
    gcpApis: 'POST /api/project/:id/frontier-ops/time-machine/diff',
    safetyMode: 'READ_ONLY',
  },
  FOPS_BTN_EXPORT_DIFF_MD: {
    badge: 'POST-MORTEM DOSSIER',
    title: 'Export Semantic Drift & Audit Blame Report (.md)',
    whatItDoes:
      'Downloads a Markdown report detailing the exact added, removed, and modified resources across all 9 domains, rollback commands, and Cloud Audit Log git blame.',
    enterpriseValue:
      'Attach directly to incident post-mortems, CAB change reviews, or SOC2 audit trails.',
    gcpApis: 'Client-side Blob export',
    safetyMode: 'READ_ONLY',
  },
  FOPS_BTN_EXPORT_ROLLBACK_SH: {
    badge: 'EXECUTABLE REWIND SCRIPT',
    title: 'Download Time-Machine Rollback Script (.sh)',
    whatItDoes:
      'Generates a reviewable bash script with set -euo pipefail containing every synthesized gcloud rollback command for the detected drift.',
    enterpriseValue:
      'Enables peer-reviewed, repeatable infrastructure rewind during incident response.',
    gcpApis: 'Client-side Blob export',
    safetyMode: 'READ_ONLY',
  },
  FOPS_TIME_MACHINE_DOMAIN_CARD: {
    badge: 'EXACT DRIFT INSPECTOR',
    title: 'Inspect Exact Added, Removed & Modified Resources',
    whatItDoes:
      'Expands this GCP domain to show every individual resource delta (+ Added, - Removed, ~ Modified before → after) instead of aggregate counts.',
    enterpriseValue:
      'Surfaces exact IAM role changes, firewall edits, UBLA toggles, or API activations at a glance.',
    gcpApis: '9-Domain Semantic State Diff',
    safetyMode: 'READ_ONLY',
  },
  FOPS_TM_TOGGLE_GUIDE: {
    badge: 'PLAIN-ENGLISH GUIDE',
    title: 'Toggle Cloud Time-Machine Explanation Guide',
    whatItDoes:
      'Shows or hides the plain-English walkthrough explaining how Cloud Time-Machine works like git commit + git diff + git blame for your live Google Cloud project.',
    enterpriseValue:
      'Helps engineers and stakeholders immediately understand what Time-Machine tracks and what actions to take.',
    gcpApis: 'Client-side UI guide',
    safetyMode: 'READ_ONLY',
  },
  FOPS_TM_KPI_BASELINES: {
    badge: 'CRYPTOGRAPHIC LEDGER',
    title: 'Saved SHA-256 Infrastructure Baselines',
    whatItDoes:
      'Displays how many 9-domain GCP posture snapshots are sealed locally and lets you capture a tagged Pre-Deploy Baseline in one click.',
    enterpriseValue:
      'Creates repeatable restore checkpoints before Terraform applies, IAM changes, or production releases.',
    gcpApis: 'POST /api/project/:id/frontier-ops/time-machine/snapshot',
    safetyMode: 'READ_ONLY',
  },
  FOPS_TM_KPI_DRIFT: {
    badge: 'LIVE DRIFT POSTURE',
    title: 'Current Infrastructure Drift vs. Latest Baseline',
    whatItDoes:
      'Reports whether your live GCP project matches your baseline (0 Drift) or has detected changes, with a 1-click button to run a live comparison.',
    enterpriseValue:
      'Detects out-of-band console edits and shadow changes before they cause security or outage regressions.',
    gcpApis: 'POST /api/project/:id/frontier-ops/time-machine/diff',
    safetyMode: 'READ_ONLY',
  },
  FOPS_TM_KPI_BLAME: {
    badge: 'AUDIT LOG ATTRIBUTION',
    title: 'Live Cloud Audit Log Admin Mutations (git blame)',
    whatItDoes:
      'Shows how many Admin Activity mutations were recorded in Google Cloud Audit Logs and lets you pull the live 24h or 7d feed in one click.',
    enterpriseValue:
      'Answers "who changed what and when?" directly from tamper-evident Google Cloud Audit Logs.',
    gcpApis: 'GET /api/project/:id/frontier-ops/time-machine/audit-blame',
    safetyMode: 'READ_ONLY',
  },
  FOPS_TM_KPI_XRAY: {
    badge: '9-DOMAIN ESTATE X-RAY',
    title: 'Inspect Captured Snapshot Resources & Export JSON',
    whatItDoes:
      'Opens the full 9-domain resource browser for your latest saved snapshot so you can inspect every IAM binding, firewall, bucket, API, and service account even when drift is zero.',
    enterpriseValue:
      'Turns every Time-Machine snapshot into an auditable, exportable compliance artifact.',
    gcpApis: 'GET /api/project/:id/frontier-ops/time-machine/snapshots/:id',
    safetyMode: 'READ_ONLY',
  },
  FOPS_BTN_LOAD_BLAME: {
    badge: 'DIRECT AUDIT QUERY',
    title: 'Load Live Cloud Audit Log Attribution (No Diff Required)',
    whatItDoes:
      'Queries cloudaudit.googleapis.com/activity directly for the last 24 hours or 7 days, ranking top mutating IAM principals and providing 1-click IAM inspection in Shell.',
    enterpriseValue:
      'Gives SREs and security teams instant visibility into who modified production infrastructure.',
    gcpApis: 'GET /api/project/:id/frontier-ops/time-machine/audit-blame + logging.googleapis.com',
    safetyMode: 'READ_ONLY',
  },
  FOPS_BTN_INSPECT_SNAPSHOT: {
    badge: 'SNAPSHOT X-RAY BROWSER',
    title: 'Browse All 9 Captured GCP Domains Inside This Snapshot',
    whatItDoes:
      'Loads the full saved JSON state of this snapshot so you can inspect IAM bindings, firewalls, VMs, Cloud Run, buckets, Cloud SQL, APIs, BigQuery datasets, and service accounts.',
    enterpriseValue:
      'Provides full transparency into every baseline checkpoint for audits and change reviews.',
    gcpApis: 'GET /api/project/:id/frontier-ops/time-machine/snapshots/:id',
    safetyMode: 'READ_ONLY',
  },
  FOPS_BTN_EXPORT_SNAPSHOT_JSON: {
    badge: 'JSON COMPLIANCE ARCHIVE',
    title: 'Download Full 9-Domain Snapshot as JSON',
    whatItDoes:
      'Exports the complete SHA-256 sealed snapshot JSON (all 9 GCP domains + metadata) to your local machine.',
    enterpriseValue:
      'Ideal for GitOps archival, SIEM ingestion, or offline compliance evidence.',
    gcpApis: 'Client-side Blob export',
    safetyMode: 'READ_ONLY',
  },
  FOPS_TM_MODE_SNAPSHOTS: {
    badge: 'BASELINE-DRIVEN DRIFT',
    title: 'Mode 1: State Snapshots, Semantic Drift Diff & Rewind',
    whatItDoes:
      'Focuses the workspace on capturing 9-domain SHA-256 baselines, inspecting full snapshot contents, comparing any baseline against live GCP, and generating rollback scripts.',
    enterpriseValue:
      'Clearly separates snapshot-based before/after state diffing from real-time Cloud Audit Log queries.',
    gcpApis: '9-Domain Live GCP State Capture + Diff',
    safetyMode: 'READ_ONLY',
  },
  FOPS_TM_MODE_BLAME: {
    badge: 'ALWAYS LIVE · NO SNAPSHOT NEEDED',
    title: 'Mode 2: Live Cloud Audit Log git blame',
    whatItDoes:
      'Focuses the workspace on querying Google Cloud Admin Activity Audit Logs (cloudaudit.googleapis.com/activity) directly over the last 24 hours or 7 days — no baseline snapshot required.',
    enterpriseValue:
      'Answers who mutated your project and lets you inspect any principal IAM bindings in Shell immediately.',
    gcpApis: 'POST https://logging.googleapis.com/v2/entries:list',
    safetyMode: 'READ_ONLY',
  },
  FOPS_BTN_RUN_ARENA: {
    badge: 'GEMINI 4 DUEL',
    title: 'Launch Live Red-Team vs. Blue-Team Duel',
    whatItDoes:
      'Audits live IAM, Firewalls, GCS, Cloud Run, and APIs, then runs a Red vs. Blue tactical duel to map real attack chains and exact Blue-Team countermeasures.',
    enterpriseValue:
      'Delivers actionable, verifiable security hardening with projected score lift.',
    gcpApis: 'POST /api/project/:id/frontier-ops/purple-arena + Vertex AI / Gemini API Key',
    safetyMode: 'READ_ONLY',
  },
  FOPS_ARENA_AUTH_MODE: {
    badge: 'DUAL-ENGINE GEMINI 4',
    title: 'Switch Between Google Cloud Vertex AI (OAuth2) and Gemini API Key',
    whatItDoes:
      'Choose whether the Red-Team vs. Blue-Team Arena calls Vertex AI using your active Google Cloud OAuth2 token or the Gemini Developer API using an API Key (or CloudPulse RAM Vault).',
    enterpriseValue:
      'Guarantees full Gemini 4 tactical reasoning even on projects where Vertex AI API is disabled.',
    gcpApis: 'aiplatform.googleapis.com | generativelanguage.googleapis.com',
    safetyMode: 'READ_ONLY',
  },
  FOPS_BTN_EXPORT_DOSSIER: {
    badge: 'BOARD DOSSIER',
    title: 'Export Purple-Team Penetration & Remediation Dossier (.md)',
    whatItDoes:
      'Downloads a Markdown executive report with before/after scores, Red/Blue briefs, and every round-by-round CLI command.',
    enterpriseValue:
      'Ready to attach to security reviews, SOC audits, or compliance tickets.',
    gcpApis: 'Client-side Blob export',
    safetyMode: 'READ_ONLY',
  },
  FOPS_ARENA_TOGGLE_GUIDE: {
    badge: 'PLAIN-ENGLISH GUIDE',
    title: 'Toggle Purple-Team Arena Explanation Guide',
    whatItDoes:
      'Shows or hides the plain-English walkthrough explaining how the automated Red-Team vs. Blue-Team duel inspects your live GCP posture and generates safe verification probes + hardening commands.',
    enterpriseValue:
      'Makes the Purple-Team workflow clear on first sight for both SREs and security reviewers.',
    gcpApis: 'Client-side UI guide',
    safetyMode: 'READ_ONLY',
  },
  FOPS_BTN_EXPORT_HARDENING_SH: {
    badge: 'BLUE-TEAM RUNBOOK',
    title: 'Download Blue-Team Hardening Script (.sh)',
    whatItDoes:
      'Compiles every Blue-Team remediation gcloud command from the duel into a single reviewable bash script with set -euo pipefail.',
    enterpriseValue:
      'Enables peer-reviewed, repeatable security hardening across staging and production.',
    gcpApis: 'Client-side Blob export',
    safetyMode: 'READ_ONLY',
  },
  FOPS_BTN_RED_PROBE: {
    badge: 'READ-ONLY VERIFICATION',
    title: 'Verify Red-Team Exposure in Shell (Read-Only Probe)',
    whatItDoes:
      'Dispatches a 100% read-only gcloud describe/get-iam-policy/list command into Shell so you can confirm the exact exposure live before applying any fix.',
    enterpriseValue:
      'Eliminates blind remediation — prove the finding first, then patch with confidence.',
    gcpApis: 'Embedded Xterm.js WebSocket Shell (Read-Only)',
    safetyMode: 'READ_ONLY',
  },
  FOPS_ARENA_KPI_BEFORE: {
    badge: 'LIVE RISK SCORE',
    title: 'Current Live Security Posture Score',
    whatItDoes:
      'Shows your project’s live baseline score out of 100 based on detected firewall, IAM, GCS, Cloud Run, and Model Armor exposures, with a 1-click button to verify the top risk in Shell.',
    enterpriseValue:
      'Quantifies real cloud attack surface without synthetic mock findings.',
    gcpApis: 'POST /api/project/:id/frontier-ops/purple-arena',
    safetyMode: 'READ_ONLY',
  },
  FOPS_ARENA_KPI_AFTER: {
    badge: 'HARDENED TARGET SCORE',
    title: 'Projected Security Score After Blue-Team Fixes',
    whatItDoes:
      'Estimates your improved security score once the generated Blue-Team countermeasures are applied, with 1-click download of the complete hardening script (.sh).',
    enterpriseValue:
      'Gives engineering leaders a clear before-vs-after ROI for security remediation sprints.',
    gcpApis: 'Blue-Team Countermeasure Synthesis',
    safetyMode: 'READ_ONLY',
  },
  FOPS_ARENA_KPI_LIFT: {
    badge: 'PROJECTED LIFT + SAFETY',
    title: 'Projected Risk Reduction & Pre-Fix Baseline Checkpoint',
    whatItDoes:
      'Displays the net posture score gain (+pts) and lets you seal a Time-Machine baseline checkpoint in 1 click before running any hardening command.',
    enterpriseValue:
      'Pairs security remediation with instant rollback safety.',
    gcpApis: 'POST /api/project/:id/frontier-ops/time-machine/snapshot',
    safetyMode: 'READ_ONLY',
  },
  FOPS_ARENA_KPI_ENGINE: {
    badge: 'DUAL-ENGINE GEMINI 4',
    title: 'Active Tactical Reasoning Engine & Dossier Export',
    whatItDoes:
      'Shows which Gemini 4 model & provider (Vertex AI OAuth2 or API Key RAM Vault) produced the Red/Blue analysis, with 1-click executive Markdown dossier export.',
    enterpriseValue:
      'Maintains full AI auditability and provenance for SOC and compliance teams.',
    gcpApis: 'aiplatform.googleapis.com | generativelanguage.googleapis.com',
    safetyMode: 'READ_ONLY',
  },
  FOPS_BTN_REFRESH_RESOURCES: {
    badge: 'LIVE INVENTORY',
    title: 'Refresh Selectable Blast-Radius Resources',
    whatItDoes:
      'Re-queries live Service Accounts, VPC Firewalls, Cloud Run, VMs, GCS Buckets, BigQuery Datasets, and Cloud SQL instances.',
    enterpriseValue:
      'Ensures your what-if simulation targets reflect the latest live project inventory.',
    gcpApis: 'GET /api/project/:id/frontier-ops/blast-radius/resources',
    safetyMode: 'READ_ONLY',
  },
  FOPS_BTN_SIMULATE_BLAST: {
    badge: 'ZERO-MUTATION SIMULATION',
    title: 'Simulate Cross-Service Failure Blast Radius',
    whatItDoes:
      'Correlates real live GCP dependencies to render Tier-1 direct impacts, Tier-2 cascading impacts, an interactive ECharts force graph, and a safe DR runbook.',
    enterpriseValue:
      'Prevents costly production outages before deleting or revoking shared cloud resources.',
    gcpApis: 'POST /api/project/:id/frontier-ops/blast-radius/simulate',
    safetyMode: 'READ_ONLY',
  },
  FOPS_BR_TOGGLE_GUIDE: {
    badge: 'PLAIN-ENGLISH GUIDE',
    title: 'Toggle Blast-Radius Simulator Explanation Guide',
    whatItDoes:
      'Shows or hides the plain-English walkthrough explaining how the read-only dependency simulator predicts Tier-1 and Tier-2 outages before you modify or delete a live GCP resource.',
    enterpriseValue:
      'Makes pre-change impact analysis effortless for SREs and change-advisory reviewers.',
    gcpApis: 'Client-side UI guide',
    safetyMode: 'READ_ONLY',
  },
  FOPS_BR_KPI_SEVERITY: {
    badge: 'BLAST SEVERITY + CHECKPOINT',
    title: 'Overall Outage Severity & Pre-Change Baseline Checkpoint',
    whatItDoes:
      'Classifies the simulated failure from LOW to CRITICAL based on direct live dependencies, with a 1-click button to seal a Time-Machine baseline before touching the resource.',
    enterpriseValue:
      'Enforces safe change hygiene before high-risk decommissions or IAM revocations.',
    gcpApis: 'POST /api/project/:id/frontier-ops/time-machine/snapshot',
    safetyMode: 'READ_ONLY',
  },
  FOPS_BR_KPI_TIER1: {
    badge: 'DIRECT FAILURES',
    title: 'Tier-1 Immediate Direct Impacts',
    whatItDoes:
      'Counts every live workload, IAM role, table, or endpoint that fails immediately if the target resource is deleted, revoked, or goes offline.',
    enterpriseValue:
      'Highlights immediate single points of failure before execution.',
    gcpApis: 'POST /api/project/:id/frontier-ops/blast-radius/simulate',
    safetyMode: 'READ_ONLY',
  },
  FOPS_BR_KPI_TIER2: {
    badge: 'CASCADING RIPPLES',
    title: 'Tier-2 Downstream Cascading Impacts',
    whatItDoes:
      'Counts downstream services, data pipelines, and control planes that degrade indirectly when Tier-1 dependencies break.',
    enterpriseValue:
      'Surfaces hidden second-order blast radius across analytics, apps, and CI/CD.',
    gcpApis: 'POST /api/project/:id/frontier-ops/blast-radius/simulate',
    safetyMode: 'READ_ONLY',
  },
  FOPS_BTN_BR_VERIFY_SHELL: {
    badge: 'PRE-CHANGE VERIFICATION',
    title: 'Verify Target Resource Live in Shell (Read-Only)',
    whatItDoes:
      'Sends a tailored read-only gcloud describe/get-iam-policy/list command for the simulated target into the embedded Shell so you can inspect its live configuration first.',
    enterpriseValue:
      'Confirms real-time state before any decommission or revocation action.',
    gcpApis: 'Embedded Xterm.js WebSocket Shell (Read-Only)',
    safetyMode: 'READ_ONLY',
  },
  FOPS_BTN_EXPORT_BR_MD: {
    badge: 'CHANGE-REVIEW RUNBOOK',
    title: 'Export Blast-Radius & DR Runbook (.md)',
    whatItDoes:
      'Downloads a Markdown report with the simulated target, severity, pre-change verification CLI, Tier-1 direct impacts, Tier-2 cascading ripples, and DR runbook steps.',
    enterpriseValue:
      'Ready to attach to Jira tickets, CAB approvals, or production change requests.',
    gcpApis: 'Client-side Blob export',
    safetyMode: 'READ_ONLY',
  },
  FOPS_BR_SPOF_CARD: {
    badge: 'RANKED LIVE SPOF',
    title: 'Simulate Top Single Point of Failure (SPOF) in 1 Click',
    whatItDoes:
      'Ranked automatically from your live 9-domain GCP state (IAM Owner/Editor bindings, 0.0.0.0/0 firewalls, shared service accounts, Cloud SQL primaries, and core APIs). Click to run an instant dry-run simulation.',
    enterpriseValue:
      'Highlights the highest-risk single points of failure without having to guess which resource to test.',
    gcpApis: 'GET /blast-radius/resources + POST /blast-radius/simulate',
    safetyMode: 'READ_ONLY',
  },
  FOPS_BR_HISTORY_REOPEN: {
    badge: 'SCENARIO COMPARISON',
    title: 'Re-Open Prior What-If Simulation Without Re-Running',
    whatItDoes:
      'Restores this previously simulated target, failure mode, ECharts dependency graph, and DR runbook so you can compare blast radius across multiple scenarios side by side.',
    enterpriseValue:
      'Speeds up architecture trade-off reviews and change-advisory board (CAB) planning.',
    gcpApis: 'Client-side Session History',
    safetyMode: 'READ_ONLY',
  },
  FOPS_BTN_TOGGLE_STREAM: {
    badge: 'LIVE 5S OSCILLOSCOPE',
    title: 'Pause or Resume Live 5-Second Telemetry Stream',
    whatItDoes:
      'Toggles automatic 5-second polling of Cloud Monitoring, BigQuery jobs, backend RSS, and local Emulator TCP health.',
    enterpriseValue:
      'Lets you freeze the oscilloscope trace to inspect spikes or resume continuous live monitoring.',
    gcpApis: 'GET /api/project/:id/frontier-ops/flight-recorder',
    safetyMode: 'READ_ONLY',
  },
  FOPS_BTN_POLL_HUD: {
    badge: 'INSTANT SAMPLE',
    title: 'Capture Immediate Live Telemetry Sample',
    whatItDoes:
      'Triggers an immediate live poll of Cloud Monitoring, BigQuery, Node memory, and local Emulator TCP ports.',
    enterpriseValue:
      'Refreshes all HUD KPIs and oscilloscope series on demand.',
    gcpApis: 'GET /api/project/:id/frontier-ops/flight-recorder',
    safetyMode: 'READ_ONLY',
  },
  FOPS_BTN_FREEZE_PLAN: {
    badge: 'FINOPS PANIC SWITCH',
    title: 'Build Non-Prod Spend Freeze Plan (Dry-Run)',
    whatItDoes:
      'Scans live running GCE VMs, always-on Cloud SQL instances, and Cloud Run services with min-instances > 0, and builds a reviewable stop/scale-down batch plan with estimated monthly savings.',
    enterpriseValue:
      'Gives you an instant, auditable cost-containment script without mutating resources until you explicitly run it.',
    gcpApis: 'POST /api/project/:id/frontier-ops/flight-recorder/freeze-plan',
    safetyMode: 'READ_ONLY',
  },
  FOPS_BTN_DOWNLOAD_FREEZE_SH: {
    badge: 'RUNBOOK EXPORT',
    title: 'Download Non-Prod Spend Freeze Script (.sh)',
    whatItDoes:
      'Downloads the generated executable bash script containing all gated gcloud stop/pause/scale-zero commands.',
    enterpriseValue:
      'Shareable with FinOps teams or executable in scheduled off-hours CI jobs.',
    gcpApis: 'Client-side Blob export',
    safetyMode: 'READ_ONLY',
  },
  FOPS_BTN_DOWNLOAD_THAW_SH: {
    badge: 'REVERSIBLE WAKE-UP',
    title: 'Download Non-Prod Wake-Up / Thaw Script (.sh)',
    whatItDoes:
      'Downloads the matching bash script that restarts stopped GCE VMs, restores Cloud SQL activation-policy=ALWAYS, and restores Cloud Run min-instances.',
    enterpriseValue:
      'Makes overnight/weekend non-prod spend freezes 100% reversible in one command.',
    gcpApis: 'Client-side Blob export',
    safetyMode: 'READ_ONLY',
  },
  FOPS_FR_TOGGLE_GUIDE: {
    badge: 'PLAIN-ENGLISH GUIDE',
    title: 'Toggle Flight Recorder HUD Explanation Guide',
    whatItDoes:
      'Shows or hides the plain-English overview explaining how the 5-second live telemetry oscilloscope and reversible Spend Freeze planner work.',
    enterpriseValue:
      'Gives SREs and FinOps operators instant clarity on telemetry sources and cost-containment safety.',
    gcpApis: 'Client-side UI guide',
    safetyMode: 'READ_ONLY',
  },
  FOPS_FR_KPI_LOGGING: {
    badge: 'CLOUD MONITORING V3',
    title: 'Live Cloud Logging Ingest Volume (Last 1 Hour)',
    whatItDoes:
      'Queries logging.googleapis.com/billing/bytes_ingested over the last 60 minutes, with a 1-click button to tail WARNING+ logs in Shell.',
    enterpriseValue:
      'Catches sudden log-storm billing spikes in real time.',
    gcpApis: 'monitoring.googleapis.com/v3/projects/:id/timeSeries',
    safetyMode: 'READ_ONLY',
  },
  FOPS_FR_KPI_RUN: {
    badge: 'CLOUD MONITORING V3',
    title: 'Live Cloud Run Request Volume (Last 1 Hour)',
    whatItDoes:
      'Queries run.googleapis.com/request_count over the last 60 minutes, with a 1-click button to list your Cloud Run fleet in Shell.',
    enterpriseValue:
      'Monitors live serverless traffic surges alongside backend telemetry.',
    gcpApis: 'monitoring.googleapis.com/v3/projects/:id/timeSeries',
    safetyMode: 'READ_ONLY',
  },
  FOPS_FR_KPI_BQ: {
    badge: 'BIGQUERY JOBS API',
    title: 'Recent BigQuery Bytes Scanned & Job Count',
    whatItDoes:
      'Sums totalBytesProcessed across your 10 most recent BigQuery jobs, with a 1-click button to inspect job IDs in Shell.',
    enterpriseValue:
      'Spots expensive runaway analytical scans before they blow monthly budgets.',
    gcpApis: 'bigquery.googleapis.com/bigquery/v2/projects/:id/jobs',
    safetyMode: 'READ_ONLY',
  },
  FOPS_FR_KPI_RSS: {
    badge: 'LOCAL RUNTIME HEALTH',
    title: 'CloudPulse Express Backend Memory (RSS) & Trace CSV Export',
    whatItDoes:
      'Reports live Node.js process resident memory and uptime, with a 1-click button to export the 5-second oscilloscope ring buffer to CSV.',
    enterpriseValue:
      'Lets engineers archive live incident telemetry traces for post-mortem analysis.',
    gcpApis: 'Node.js process.memoryUsage() + CSV Export',
    safetyMode: 'READ_ONLY',
  },
  FOPS_FR_KPI_EMULATORS: {
    badge: 'LOCAL TCP HEALTH',
    title: 'Local GCP Emulator TCP Probe Matrix',
    whatItDoes:
      'Probes local TCP ports for Pub/Sub (:8085), Firestore (:8080), Spanner (:9010), and AlloyDB Omni / PG18 (:5432) and reports live round-trip latency.',
    enterpriseValue:
      'Verifies $0.00/hr local development engines are online alongside live cloud metrics.',
    gcpApis: 'Local loopback TCP probes (127.0.0.1)',
    safetyMode: 'READ_ONLY',
  },
  FOPS_BTN_EXPORT_TELEMETRY_CSV: {
    badge: 'TRACE EXPORT',
    title: 'Export Live Oscilloscope Telemetry Samples (.csv)',
    whatItDoes:
      'Downloads all captured 5-second ring-buffer telemetry points (Logging KB, Cloud Run Reqs, BigQuery MB, Backend RSS) as a standard CSV file.',
    enterpriseValue:
      'Ready for spreadsheets, incident tickets, or capacity-planning notebooks.',
    gcpApis: 'Client-side Blob export',
    safetyMode: 'READ_ONLY',
  },
  FOPS_FR_CADENCE_SELECT: {
    badge: 'POLLING CADENCE',
    title: 'Switch Flight Recorder Sampling Interval (5s / 15s / 30s)',
    whatItDoes:
      'Adjusts how frequently the HUD polls Cloud Monitoring v3, BigQuery Jobs API, and local TCP emulator ports.',
    enterpriseValue:
      'Use 5s during active incidents for fine-grained spike detection, or 30s for low-quota background monitoring.',
    gcpApis: 'GET /api/project/:id/frontier-ops/flight-recorder',
    safetyMode: 'READ_ONLY',
  },
  FOPS_FR_ALERT_THRESHOLDS: {
    badge: 'LIVE SLO GUARDRAILS',
    title: 'Configure Live Anomaly Alert Thresholds (Log KB/h, BQ MB, RSS MB)',
    whatItDoes:
      'Evaluates every live telemetry sample against your thresholds and triggers an immediate red Breach Banner with 1-click Shell remediation whenever a metric exceeds its guardrail.',
    enterpriseValue:
      'Turns the oscilloscope from a passive chart into an active early-warning SRE cockpit.',
    gcpApis: 'Client-side real-time threshold evaluation',
    safetyMode: 'READ_ONLY',
  },
  FOPS_BTN_EXPORT_BLACKBOX_MD: {
    badge: 'INCIDENT BLACK-BOX',
    title: 'Export Live Incident Black-Box Dossier (.md)',
    whatItDoes:
      'Captures the current live telemetry KPIs, active threshold breaches, local emulator TCP latencies, and recent BigQuery jobs into a timestamped Markdown incident snapshot.',
    enterpriseValue:
      'Attach directly to incident war-rooms, PagerDuty post-mortems, or escalation handoffs.',
    gcpApis: 'Client-side Blob export',
    safetyMode: 'READ_ONLY',
  },
  FOPS_FR_MODE_TELEMETRY: {
    badge: 'LIVE OSCILLOSCOPE MODE',
    title: 'Mode 1: Live Telemetry Oscilloscope & SLO Guardrails',
    whatItDoes:
      'Focuses the workspace on real-time 5s/15s/30s Cloud Monitoring telemetry, configurable anomaly alert guardrails, Incident Black-Box exports, and live BigQuery job drill-down.',
    enterpriseValue:
      'Keeps real-time SRE observability clean and separate from FinOps spend-freeze workflows.',
    gcpApis: 'GET /api/project/:id/frontier-ops/flight-recorder',
    safetyMode: 'READ_ONLY',
  },
  FOPS_FR_MODE_METRIC_EXPLORER: {
    badge: 'LIVE METRIC EXPLORER',
    title: 'Mode 2: Live Cloud Monitoring Metric Explorer & Alert Policy Compiler',
    whatItDoes:
      'Queries any Google Cloud Monitoring v3 time series over 1h–7d, plots it live in ECharts, computes peak/avg/latest stats, and compiles a ready-to-deploy Alert Policy JSON + gcloud CLI.',
    enterpriseValue:
      'Turns Flight Recorder into a full live GCP observability & alerting workbench on every project.',
    gcpApis: 'POST /api/project/:id/frontier-ops/flight-recorder/metric-query',
    safetyMode: 'READ_ONLY',
  },
  FOPS_BTN_RUN_METRIC_QUERY: {
    badge: 'CLOUD MONITORING V3',
    title: 'Query Live Cloud Monitoring Time Series',
    whatItDoes:
      'Executes a live monitoring.googleapis.com/v3/projects/:id/timeSeries query for the selected or custom metric.type across your chosen time window (1h, 6h, 24h, or 7d).',
    enterpriseValue:
      'Gives instant live visibility into API traffic, logging volume, Cloud Run requests, GCS, BigQuery scans, or Compute CPU.',
    gcpApis: 'monitoring.googleapis.com/v3/projects/:id/timeSeries',
    safetyMode: 'READ_ONLY',
  },
  FOPS_BTN_EXPORT_ALERT_JSON: {
    badge: 'ALERT POLICY COMPILER',
    title: 'Download Compiled Cloud Monitoring Alert Policy (.json)',
    whatItDoes:
      'Exports a valid Cloud Monitoring Alert Policy JSON pre-calibrated at 1.25× observed peak for direct deployment with gcloud monitoring policies create.',
    enterpriseValue:
      'Turns live metric exploration directly into production SRE alerting in seconds.',
    gcpApis: 'Client-side Blob export',
    safetyMode: 'READ_ONLY',
  },
  FOPS_MX_WINDOW_SELECT: {
    badge: 'LOOKBACK WINDOW',
    title: 'Select Metric Time Window (1h / 6h / 24h / 7d)',
    whatItDoes:
      'Switches the Cloud Monitoring query interval and automatically adjusts alignment bucket size (60s for 1h, 300s for 6h, 900s for 24h, 3600s for 7d). Re-queries immediately when data is loaded.',
    enterpriseValue:
      'Lets you zoom into recent spikes or zoom out to inspect weekly traffic and cost trends.',
    gcpApis: 'monitoring.googleapis.com/v3/projects/:id/timeSeries',
    safetyMode: 'READ_ONLY',
  },
  FOPS_MX_KPI_MAX: {
    badge: 'PEAK BUCKET VALUE',
    title: 'Highest Observed Value Across the Selected Window',
    whatItDoes:
      'Shows the maximum aggregated value recorded in any single alignment bucket during the lookback window. Also anchors the auto-calibrated Alert Policy threshold (1.25× peak).',
    enterpriseValue:
      'Identifies burst capacity requirements and prevents alert fatigue by calibrating thresholds above normal peaks.',
    gcpApis: 'Cloud Monitoring v3 Time-Series Aggregation',
    safetyMode: 'READ_ONLY',
  },
  FOPS_MX_KPI_AVG: {
    badge: 'BASELINE AVERAGE',
    title: 'Mean Value Per Alignment Bucket (ALIGN_SUM / ALIGN_MEAN)',
    whatItDoes:
      'Displays the steady-state average across all non-empty time buckets using ALIGN_SUM for counters/bytes or ALIGN_MEAN for utilization gauges.',
    enterpriseValue:
      'Establishes your normal operating baseline so anomalies stand out immediately.',
    gcpApis: 'Cloud Monitoring v3 Time-Series Aggregation',
    safetyMode: 'READ_ONLY',
  },
  FOPS_MX_KPI_LATEST: {
    badge: 'CURRENT PULSE',
    title: 'Most Recent Alignment Bucket Value',
    whatItDoes:
      'Reports the newest live data point returned by Google Cloud Monitoring so you can tell immediately if a spike is still active or has already subsided.',
    enterpriseValue:
      'Essential during live incidents to verify whether a mitigation actually dropped traffic, errors, or ingest volume.',
    gcpApis: 'Cloud Monitoring v3 Time-Series Aggregation',
    safetyMode: 'READ_ONLY',
  },
  FOPS_MX_KPI_COVERAGE: {
    badge: 'SERIES COVERAGE',
    title: 'Time-Series Points & Distinct Resource Series Count',
    whatItDoes:
      'Shows how many timestamp buckets (pts) and distinct GCP metric streams (series, e.g., per API, service, or instance) were aggregated into the chart.',
    enterpriseValue:
      'Confirms telemetry completeness and tells you how many underlying GCP endpoints contributed to the aggregate.',
    gcpApis: 'monitoring.googleapis.com/v3/projects/:id/timeSeries',
    safetyMode: 'READ_ONLY',
  },
  MCP_ARCH_TAB_AGENTIC_MESH: {
    badge: 'AGENTIC ZERO-TRUST',
    title: 'Agentic Identity & MCP Zero-Trust Mesh Auditor',
    whatItDoes:
      'Audits Agent Identity GA, Interactive Semantic Governance Policies, Model Armor Data Residency, and over-privileged non-human service accounts right inside MCP Servers.',
    enterpriseValue:
      'Welds AI agent zero-trust governance directly beside your 48 Google Cloud Remote MCP endpoints.',
    gcpApis: 'POST /api/project/:id/horizon2027/agentic-mesh',
    safetyMode: 'READ_ONLY',
  },
  CLOUD_INNOVATION_TRACK_HORIZON: {
    badge: 'TRACK 1 · AUTONOMOUS CLOUD',
    title: 'Autonomous Cloud, 2027 Readiness & Scientific A/B Lab',
    whatItDoes:
      'Opens the 5 flagship Autonomous Cloud pillars: Intent Autopilot (Gemini 4), 10-Point 2027 Deprecation Radar, Carbon-Zero Sovereign Arbiter, Agentic Zero-Trust Mesh, and Scientific Hypothesis A/B Telemetry Lab.',
    enterpriseValue:
      'Unifies forward-looking AI automation, readiness, and scientific benchmarking in one timeless Cloud Innovation home.',
    gcpApis: 'POST /api/project/:id/horizon2027/*',
    safetyMode: 'READ_ONLY',
  },
  CLOUD_INNOVATION_TRACK_MOONSHOTS: {
    badge: 'TRACK 3 · SDK 596 & MOONSHOTS',
    title: 'SDK 596 CLI Lab, 5-Persona Council & 15 Frontier Moonshots',
    whatItDoes:
      'Opens the 15 specialized R&D studios including the SDK 596.0.1 Breaking-Change Migration Doctor, 5-Persona Executive Council, Post-Quantum Vault, DR GameDay Prover, Stress Arena P50/P95, and Cold-Start Surgeon.',
    enterpriseValue:
      'Keeps deep engineering labs and experimental moonshots 1 click away without cluttering the sidebar.',
    gcpApis: 'POST /api/project/:id/sdk596/* + Wave 11–16 APIs',
    safetyMode: 'READ_ONLY',
  },
  CLOUD_INNOVATION_TRACK_CANVAS: {
    badge: 'TRACK 2 · LIVE ESTATE MAP',
    title: 'Interactive Live Estate Topology & Click-to-Inspect Canvas',
    whatItDoes:
      'Maps your live 9-domain GCP project into a draggable, filterable force graph where clicking any node reveals its live metadata, synthesized Terraform HCL, and read-only Shell inspect CLI.',
    enterpriseValue:
      'Gives architects an instant visual inventory and Terraform reverse-compiler across the active project.',
    gcpApis: 'GET /api/project/:id/innovation/estate-canvas',
    safetyMode: 'READ_ONLY',
  },
  INNOV_FLEET_TOGGLE_GUIDE: {
    badge: 'PLAIN-ENGLISH GUIDE',
    title: 'Toggle Multi-Project Fleet Matrix Explanation Guide',
    whatItDoes:
      'Shows or hides the plain-English overview of how CloudPulse fans out across up to 10 active GCP projects in parallel.',
    enterpriseValue:
      'Helps executives and SREs immediately understand cross-project posture scoring.',
    gcpApis: 'Client-side UI guide',
    safetyMode: 'READ_ONLY',
  },
  INNOV_FLEET_SCAN_BTN: {
    badge: 'MULTI-PROJECT FAN-OUT',
    title: 'Scan All Accessible GCP Projects in Parallel',
    whatItDoes:
      'Queries IAM, Firewalls, VMs, Cloud Run, GCS, Cloud SQL, BigQuery, and Enabled APIs across up to 10 active GCP projects simultaneously in a single glass pane.',
    enterpriseValue:
      'Eliminates 1-project-at-a-time blindspots across dev, staging, and production estates.',
    gcpApis: 'POST /api/innovation/fleet-matrix',
    safetyMode: 'READ_ONLY',
  },
  INNOV_FLEET_EXPORT_MD: {
    badge: 'EXECUTIVE FLEET REPORT',
    title: 'Export Multi-Project Fleet Posture Report (.md)',
    whatItDoes:
      'Downloads a Markdown table comparing posture scores, standing Owner/Editor counts, open firewalls, and active compute across all scanned GCP projects.',
    enterpriseValue:
      'Ready for weekly engineering reviews, leadership updates, or security audits.',
    gcpApis: 'Client-side Blob export',
    safetyMode: 'READ_ONLY',
  },
  INNOV_FLEET_EXPORT_CSV: {
    badge: 'SPREADSHEET EXPORT',
    title: 'Export Multi-Project Fleet Matrix (.csv)',
    whatItDoes:
      'Exports the live multi-project inventory and posture metrics as a standard CSV file.',
    enterpriseValue:
      'Ready for BigQuery upload, Looker Studio dashboards, or FinOps spreadsheets.',
    gcpApis: 'Client-side Blob export',
    safetyMode: 'READ_ONLY',
  },
  INNOV_DETECTOR_TOGGLE_GUIDE: {
    badge: 'PLAIN-ENGLISH GUIDE',
    title: 'Toggle Custom Agent Detector & Backtester Guide',
    whatItDoes:
      'Explains how built-in and custom regex security detectors are backtested live against real 30-day Google Cloud Audit Logs.',
    enterpriseValue:
      'Clarifies zero-false-positive rule tuning before deploying production log-based alert metrics.',
    gcpApis: 'Client-side UI guide',
    safetyMode: 'READ_ONLY',
  },
  INNOV_DETECTOR_RUN_BTN: {
    badge: 'LIVE AUDIT BACKTESTER',
    title: 'Backtest Built-In & Custom Detector Rules Against Live GCP Logs',
    whatItDoes:
      'Evaluates 5 AI Agent & Zero-Trust detectors plus your custom regex rule against live 9-domain project state and 7d–30d Cloud Audit Logs, then compiles gcloud logging metrics create CLIs.',
    enterpriseValue:
      'Proves detector hit rates on real historical GCP activity before rolling out alerts.',
    gcpApis: 'POST /api/project/:id/innovation/custom-detectors/backtest',
    safetyMode: 'READ_ONLY',
  },
  INNOV_DETECTOR_EXPORT_MD: {
    badge: 'SOC BACKTEST DOSSIER',
    title: 'Export Detector Backtest Audit Dossier (.md)',
    whatItDoes:
      'Downloads a board-ready Markdown report containing all built-in and custom detector hit counts, real Cloud Audit Log samples, and ready-to-run gcloud alert metric CLIs.',
    enterpriseValue:
      'Provides an auditable pre-deployment proof pack for SecOps & compliance teams.',
    gcpApis: 'Client-side Blob export',
    safetyMode: 'READ_ONLY',
  },
  INNOV_CANVAS_TOGGLE_GUIDE: {
    badge: 'PLAIN-ENGLISH GUIDE',
    title: 'Toggle Live Estate Architecture Canvas Guide',
    whatItDoes:
      'Explains how the interactive force graph correlates 9 live GCP control-plane APIs and synthesizes per-node Terraform HCL and Shell inspect commands.',
    enterpriseValue:
      'Makes visual cloud exploration transparent and immediately actionable.',
    gcpApis: 'Client-side UI guide',
    safetyMode: 'READ_ONLY',
  },
  INNOV_CANVAS_REFRESH_BTN: {
    badge: '9-API LIVE TOPOLOGY',
    title: 'Refresh Live GCP Estate Architecture Canvas',
    whatItDoes:
      'Re-queries 9 live Google Cloud REST APIs to rebuild the interactive node-and-edge architecture map.',
    enterpriseValue:
      'Ensures the visual topology reflects newly deployed or deleted resources immediately.',
    gcpApis: 'GET /api/project/:id/innovation/estate-canvas',
    safetyMode: 'READ_ONLY',
  },
  INNOV_CANVAS_EXPORT_ALL_TF: {
    badge: 'FULL-ESTATE TERRAFORM',
    title: 'Export All Visible Canvas Nodes as a Single Terraform main.tf',
    whatItDoes:
      'Combines every currently visible node on the live estate canvas into one valid, provider-configured Terraform HCL blueprint (.tf).',
    enterpriseValue:
      'Turns live visual architecture discovery into instant Infrastructure-as-Code.',
    gcpApis: 'Client-side Blob export',
    safetyMode: 'READ_ONLY',
  },
  INNOV_TF_SHIELD_TOGGLE_GUIDE: {
    badge: 'HCSEC-2026-64 GUIDE',
    title: 'Toggle Terraform Zero-Trust & Sovereign State Shield Guide',
    whatItDoes:
      'Explains the December 2026 HCSEC-2026-64 HashiCorp CI & HCP Terraform SaaS incident and how Sovereign GCS state, exact provider pinning, and keyless WIF neutralize the blast radius.',
    enterpriseValue:
      'Gives platform and security teams an actionable zero-panic playbook for Terraform.',
    gcpApis: 'Client-side UI guide',
    safetyMode: 'READ_ONLY',
  },
  INNOV_TF_SHIELD_RUN_BTN: {
    badge: 'LIVE ZERO-TRUST AUDIT',
    title: 'Run Live GCP Terraform State, SA Key & HCL Supply-Chain Audit',
    whatItDoes:
      'Scans live GCS state buckets (UBLA/PAP/Versioning/CMEK), static Service Account JSON keys, Workload Identity Pools, 30-day Terraform audit log runners, and 12 shift-left HCL rules, then compiles Sovereign GCS + WIF + SCC CI artifacts.',
    enterpriseValue:
      'Eliminates HCP SaaS lock-in, static key exposure, and floating provider supply-chain risks.',
    gcpApis: 'POST /api/project/:id/innovation/terraform-zero-trust',
    safetyMode: 'READ_ONLY',
  },
  INNOV_TF_SHIELD_EXPORT_MD: {
    badge: 'HCSEC-2026-64 DOSSIER',
    title: 'Export Terraform Zero-Trust Audit Dossier (.md)',
    whatItDoes:
      'Downloads a Markdown security sign-off report with your live Zero-Trust score, static key exposure count, shift-left HCL findings, and exact-pinned Sovereign GCS backend.tf.',
    enterpriseValue:
      'Provides immediate audit evidence for leadership and security reviews post-HCSEC-2026-64.',
    gcpApis: 'Client-side Blob export',
    safetyMode: 'READ_ONLY',
  },
  INNOV_TF_SHIELD_AUTOHARDEN_BTN: {
    badge: 'DETERMINISTIC HCL PATCH',
    title: 'Auto-Harden Terraform HCL for Zero-Trust Compliance',
    whatItDoes:
      'Deterministically replaces hosted HCP cloud{} blocks with Sovereign GCS backend, pins floating provider versions, strips static credentials=file() keys, enables UBLA+PAP, and restricts 0.0.0.0/0 firewalls to IAP.',
    enterpriseValue:
      'Turns security findings into an immediately verified, re-scannable hardened .tf file in 1 click.',
    gcpApis: 'POST /api/project/:id/innovation/terraform-zero-trust',
    safetyMode: 'READ_ONLY',
  },
  NEXUS_TAB_TERRAFORM_ZERO_TRUST: {
    badge: 'HCSEC-2026-64 SHIELD',
    title: 'Terraform Zero-Trust & Sovereign State Shield',
    whatItDoes:
      'Opens the live GCS state-bucket audit, static SA key scanner, .terraform.lock.hcl SHA-256 verifier, 1-click HCL auto-hardener, and Sovereign GCS + WIF + SCC CI blueprint right inside Terraform & Vertex Eval.',
    enterpriseValue:
      'Keeps Terraform reverse-compilation, ClickOps drift, and Zero-Trust supply-chain security side by side.',
    gcpApis: 'POST /api/project/:id/innovation/terraform-zero-trust',
    safetyMode: 'READ_ONLY',
  },
  NEXUS_BTN_SCAN_TF_ZERO_TRUST: {
    badge: '1-CLICK ZERO-TRUST HANDOFF',
    title: 'Audit Reverse-Compiled main.tf in Terraform Zero-Trust Shield',
    whatItDoes:
      'Loads your live reverse-compiled main.tf directly into the Shift-Left HCL Supply-Chain Scanner to verify HCSEC-2026-64 compliance and auto-harden any findings.',
    enterpriseValue:
      'Ensures reverse-compiled infrastructure code meets Zero-Trust standards before committing to Git.',
    gcpApis: 'Client-side handoff -> POST /api/project/:id/innovation/terraform-zero-trust',
    safetyMode: 'READ_ONLY',
  },
  IAM_DEBUGGER_TOGGLE_GUIDE: {
    badge: 'PLAIN-ENGLISH GUIDE',
    title: 'Toggle IAM "Why Did This Fail?" Debugger Guide',
    whatItDoes:
      'Explains how CloudPulse parses 403 PERMISSION_DENIED stack traces, queries Policy Troubleshooter + live IAM role expansions, and compiles time-bound CEL least-privilege fixes.',
    enterpriseValue:
      'Eliminates hours of IAM guesswork and stops teams from over-granting roles/editor.',
    gcpApis: 'Client-side UI guide',
    safetyMode: 'READ_ONLY',
  },
  IAM_DEBUGGER_RUN_BTN: {
    badge: 'LIVE 3-ENGINE IAM TRACE',
    title: 'Trace Target Permission Live Across Policy Troubleshooter & IAM Roles',
    whatItDoes:
      'Evaluates whether your selected principal holds the target permission by combining Google Policy Troubleshooter API, live iam.googleapis.com/v1/roles/* expansion, and testIamPermissions.',
    enterpriseValue:
      'Gives an instant GRANTED/NOT_GRANTED root cause plus a 2-hour auto-expiring CEL grant and Terraform HCL.',
    gcpApis: 'POST /api/project/:id/iam-debugger/troubleshoot',
    safetyMode: 'READ_ONLY',
  },
  IAM_DEBUGGER_EXPORT_MD: {
    badge: 'IAM DEBUG DOSSIER',
    title: 'Export IAM Permission Debug Dossier (.md)',
    whatItDoes:
      'Downloads a Markdown root-cause dossier with the verdict, expanded live roles, 2h CEL grant CLI, and least-privilege Terraform HCL.',
    enterpriseValue:
      'Ready to attach to incident tickets, PR reviews, or security approval requests.',
    gcpApis: 'Client-side Blob export',
    safetyMode: 'READ_ONLY',
  },
  IAM_DEBUGGER_HARVEST_BTN: {
    badge: 'LIVE 403 AUDIT HARVESTER',
    title: 'Harvest Real 403 PERMISSION_DENIED Events From 7-Day Cloud Audit Logs',
    whatItDoes:
      'Queries Cloud Audit Logs (protoPayload.status.code=7) across the last 7 days so you can click any real failure and trace its exact missing permission and least-privilege fix in 1 click.',
    enterpriseValue:
      'Eliminates manual Cloud Logging filtering during live production incidents.',
    gcpApis: 'GET /api/project/:id/iam-debugger/recent-denials',
    safetyMode: 'READ_ONLY',
  },
  IAM_DEBUGGER_AI_ANALYZE_BTN: {
    badge: 'DUAL-ENGINE GEMINI 4',
    title: 'Run Gemini 4 Deep Stack-Trace & Hidden-Blocker Analysis',
    whatItDoes:
      'Feeds your messy multi-line 403 stack trace plus your principal\'s live GCP IAM roles into Gemini 4 (Vertex AI or API Key RAM Vault) to diagnose VPC-SC, Org Policy, SA impersonation chains, and disabled APIs.',
    enterpriseValue:
      'Solves cryptic multi-service GCP 403 errors that simple regex parsers cannot decode.',
    gcpApis: 'POST /api/project/:id/iam-debugger/troubleshoot (useAiAnalysis: true)',
    safetyMode: 'READ_ONLY',
  },
  IAM_DEBUGGER_CUSTOM_PERMS_BTN: {
    badge: 'CUSTOM PREFLIGHT',
    title: 'Build Custom Multi-Permission Workload Preflight (1–12 Permissions)',
    whatItDoes:
      'Opens a custom permission input so you can paste any 1–12 comma- or newline-separated GCP permissions and pre-flight them together against a single principal or every Service Account in the project.',
    enterpriseValue:
      'Validates exact microservice IAM requirements before deployment without relying only on preset bundles.',
    gcpApis: 'POST /api/project/:id/iam-debugger/troubleshoot (batchPermissions)',
    safetyMode: 'READ_ONLY',
  },
  IAM_DEBUGGER_COMPARE_SAS_BTN: {
    badge: 'ALL-SA MATRIX',
    title: 'Compare All Live Project Service Accounts Against This Bundle',
    whatItDoes:
      'Expands every unique IAM role in the project once in parallel and ranks all active Service Accounts from 100% READY down to 0%, flagging disabled SAs and conditional bindings.',
    enterpriseValue:
      'Prevents Service Account sprawl by immediately identifying which existing least-privilege SA can run your workload.',
    gcpApis: 'POST /api/project/:id/iam-debugger/compare-sas',
    safetyMode: 'READ_ONLY',
  },
  IAM_DEBUGGER_CI_GATE_BTN: {
    badge: 'CI/CD PRE-FLIGHT GATE',
    title: 'Export Executable CI/CD IAM Pre-Flight Gate Script (ci-preflight.sh)',
    whatItDoes:
      'Generates a bash script calling cloudresourcemanager:testIamPermissions that exits 1 if any required permission is missing (or exit 2 on GCP API/auth error) before terraform apply or gcloud deploy runs.',
    enterpriseValue:
      'Catches missing CI/CD runner permissions in 2 seconds instead of failing 15 minutes into a broken deploy.',
    gcpApis: 'Client-side script generator (targets :testIamPermissions)',
    safetyMode: 'READ_ONLY',
  },
  IAM_DEBUGGER_REVERIFY_BTN: {
    badge: 'LIVE RE-VERIFY',
    title: 'Re-Verify Permission Live Against GCP IAM API Right Now',
    whatItDoes:
      'Re-queries live GCP IAM bindings, role expansions, and Policy Troubleshooter immediately so you can confirm DENIED flipped to ALLOWED after applying a fix.',
    enterpriseValue:
      'Closes the loop in 1 click without copying or running manual gcloud verification commands.',
    gcpApis: 'POST /api/project/:id/iam-debugger/troubleshoot',
    safetyMode: 'READ_ONLY',
  },
  VPC_DEBUGGER_HARVEST_DENIES_BTN: {
    badge: '7D FIREWALL LOGS',
    title: 'Harvest Live 7-Day VPC Firewall Denied Packets From Cloud Logging',
    whatItDoes:
      'Queries Cloud Logging for compute.googleapis.com/firewall entries with disposition=DENIED over the last 7 days; click any dropped packet to auto-fill Source, Target, Port, and VPC.',
    enterpriseValue:
      'Turns real dropped network packets into an instant 3-hop root-cause trace without writing manual LQL queries.',
    gcpApis: 'GET /api/project/:id/vpc-debugger/recent-denies',
    safetyMode: 'READ_ONLY',
  },
  VPC_DEBUGGER_REFRESH_FLEET_BTN: {
    badge: 'LIVE FLEET DISCOVERY',
    title: 'Refresh Live VPC Networks, GCE VMs & Cloud SQL Private IPs',
    whatItDoes:
      'Re-queries Compute Engine global/networks, aggregated/instances, and Cloud SQL instances to populate fresh internal IPs, network tags, and VPC names.',
    enterpriseValue:
      'Ensures packet path traces always reflect newly created VMs, subnets, and tag changes.',
    gcpApis: 'GET /api/project/:id/vpc-debugger/endpoints',
    safetyMode: 'READ_ONLY',
  },
  VPC_DEBUGGER_EXPORT_MD_BTN: {
    badge: 'NETWORK DOSSIER',
    title: 'Export VPC Reachability Trace Dossier (.md)',
    whatItDoes:
      'Downloads a Markdown report containing the packet flow, 3-hop verdict, surgical least-privilege gcloud firewall CLI, and Terraform HCL.',
    enterpriseValue:
      'Ready to attach to firewall change-control tickets and security reviews.',
    gcpApis: 'Client-side Blob export',
    safetyMode: 'READ_ONLY',
  },
  VPC_DEBUGGER_SWAP_BTN: {
    badge: 'REVERSE PATH',
    title: 'Swap Source A ↔ Target B to Test Reverse Direction',
    whatItDoes:
      'Reverses Source IP/Tags and Target IP/Tags and enables Egress evaluation so you can immediately verify bidirectional or return-path connectivity.',
    enterpriseValue:
      'Catches asymmetric firewall rules and egress blocks in 1 click.',
    gcpApis: 'Client-side state swap',
    safetyMode: 'READ_ONLY',
  },
  VPC_DEBUGGER_RUN_TRACE_BTN: {
    badge: 'LIVE PACKET TRACE',
    title: 'Trace Packet Path Across Live VPC Firewalls, Routes & Subnet PGA',
    whatItDoes:
      'Evaluates Source Egress firewalls, Longest-Prefix VPC routes, Target Subnet Private Google Access (PGA), Target Ingress firewalls (including DENY-over-ALLOW and Implied 65535 rules), and a 6-port exposure matrix.',
    enterpriseValue:
      'Pinpoints the exact winning or shadowed firewall rule in milliseconds and compiles a zero-trust fix (never 0.0.0.0/0 on admin/DB ports).',
    gcpApis: 'POST /api/project/:id/vpc-debugger/trace',
    safetyMode: 'READ_ONLY',
  },
  VPC_DEBUGGER_AI_ENGINE_BTN: {
    badge: 'DUAL-ENGINE GEMINI 4',
    title: 'Enable Engine 2: Gemini 4 Deep Network-Trap Analyzer',
    whatItDoes:
      'Reveals the Vertex AI / API Key RAM Vault enclave bar and feeds the live VPC trace into Gemini 4 to spot Cloud NAT, Shared VPC host firewalls, PSC, and OS-level iptables/ufw traps.',
    enterpriseValue:
      'Uncovers non-firewall networking blockers beyond standard Compute Engine firewall rules.',
    gcpApis: 'POST /api/project/:id/vpc-debugger/trace (useAiAnalysis: true)',
    safetyMode: 'READ_ONLY',
  },
  CLOUDRUN_AUTOPSY_FLEET_RADAR_BTN: {
    badge: '72H FLEET RADAR',
    title: 'Scan Entire Cloud Run Fleet for 72h Errors & Crashes',
    whatItDoes:
      'Queries live Cloud Logging across all deployed Cloud Run services (region-scoped) for severity>=ERROR or HTTP 5xx over the last 72 hours and ranks bleeding services first.',
    enterpriseValue:
      'Surfaces failing microservices across every region in 1 click without inspecting services one by one.',
    gcpApis: 'GET /api/project/:id/cloudrun-autopsy/fleet-radar',
    safetyMode: 'READ_ONLY',
  },
  CLOUDRUN_AUTOPSY_RUN_BTN: {
    badge: 'LIVE REVISION AUTOPSY',
    title: 'Run Live Cloud Run Crash & Cold-Start Autopsy',
    whatItDoes:
      'Correlates live Cloud Run v2 service specs, recent revisions (with Revision-to-Revision Diff), Runtime Dependencies (Secrets/SQL/VPC/Ingress), and 72h Cloud Logging error streams.',
    enterpriseValue:
      'Pinpoints OOMKilled (exit 137), $PORT timeouts, IAM 403s (with 1-click IAM Debugger handoff), VPC timeouts, 503 saturation, and cold-start risks.',
    gcpApis: 'POST /api/project/:id/cloudrun-autopsy/analyze',
    safetyMode: 'READ_ONLY',
  },
  CLOUDRUN_AUTOPSY_PROBE_URL_BTN: {
    badge: 'LIVE LATENCY PROBE',
    title: 'Probe Live Cloud Run URL (SSRF-Safe TTFB Latency & HTTP Status)',
    whatItDoes:
      'Sends a live HTTPS request strictly to the official *.run.app endpoint, measuring exact TTFB latency in ms and classifying WARM, COLD_START (>1200ms), IAM_PROTECTED (401/403), or CRASHING_5XX.',
    enterpriseValue:
      'Verifies real-world responsiveness and cold-start behavior directly from the autopsy cockpit.',
    gcpApis: 'POST /api/project/:id/cloudrun-autopsy/probe',
    safetyMode: 'READ_ONLY',
  },
  CLOUDRUN_AUTOPSY_ROLLBACK_BTN: {
    badge: '1-CLICK ROLLBACK',
    title: 'Route 100% Traffic Back to Last Healthy Ready Revision',
    whatItDoes:
      'Sends the exact gcloud run services update-traffic --to-revisions=<last-healthy>=100 command to the integrated Cloud Shell for immediate outage recovery.',
    enterpriseValue:
      'Cuts MTTR from minutes to seconds when a bad container revision breaks production.',
    gcpApis: 'gcloud run services update-traffic (via Cloud Shell)',
    safetyMode: 'MUTATING_GATED',
  },
  CLOUDRUN_AUTOPSY_AI_ENGINE_BTN: {
    badge: 'DUAL-ENGINE GEMINI 4',
    title: 'Enable Engine 2: Gemini 4 Deep SRE Crash Synthesizer',
    whatItDoes:
      'Reveals the Vertex AI / API Key enclave bar and synthesizes raw application stack traces + live revision configuration into a prioritized stabilization plan.',
    enterpriseValue:
      'Decodes complex framework stack traces and multi-factor Cloud Run outages automatically.',
    gcpApis: 'POST /api/project/:id/cloudrun-autopsy/analyze (useAiAnalysis: true)',
    safetyMode: 'READ_ONLY',
  },
  QUOTA_GUARDIAN_REFRESH_BTN: {
    badge: 'LIVE QUOTA SYNC',
    title: 'Refresh Global & Regional Compute Engine Quotas Live',
    whatItDoes:
      'Queries Compute Engine project and regional quota limits and current usage across all GCP regions to refresh utilization hotspots and headroom.',
    enterpriseValue:
      'Gives real-time visibility into quotas approaching >=65% warning or >=85% critical thresholds.',
    gcpApis: 'GET /api/project/:id/quota-guardian/overview',
    safetyMode: 'READ_ONLY',
  },
  QUOTA_GUARDIAN_RUN_PREFLIGHT_BTN: {
    badge: 'DEPLOY PRE-FLIGHT',
    title: 'Simulate Planned Scale-Up Against Live Regional Quotas + Find Best-Fit Regions',
    whatItDoes:
      'Checks your planned +vCPUs, +VMs, +IPs, +SSD GB, and +GPUs against live regional headroom, flags exact QUOTA_EXCEEDED blockers, and ranks alternate GCP regions that can host the deploy today.',
    enterpriseValue:
      'Prevents mid-deploy Terraform/GKE quota failures and compiles 1-click gcloud beta quotas increase requests.',
    gcpApis: 'POST /api/project/:id/quota-guardian/preflight',
    safetyMode: 'READ_ONLY',
  },
  QUOTA_GUARDIAN_CI_GATE_BTN: {
    badge: 'CI/CD QUOTA GATE',
    title: 'Export Executable CI/CD Quota Pre-Flight Gate Script (ci-quota-preflight.sh)',
    whatItDoes:
      'Generates a bash script calling gcloud compute regions describe that exits 1 before terraform apply if vCPUs, instances, IPs, SSD GB, or GPUs would exceed regional quota.',
    enterpriseValue:
      'Automates capacity safety gates directly inside GitHub Actions or Cloud Build pipelines.',
    gcpApis: 'Client-side script generator (targets compute regions describe)',
    safetyMode: 'READ_ONLY',
  },
  GKE_AUTOPSY_REFRESH_BTN: {
    badge: 'LIVE GKE DISCOVERY',
    title: 'Refresh Live GKE Clusters Across All Regions & Zones',
    whatItDoes:
      'Queries container.googleapis.com/v1/projects/{project}/locations/-/clusters to list all live Autopilot and Standard clusters.',
    enterpriseValue:
      'Ensures newly created or upgraded GKE clusters are immediately available for Pod autopsy.',
    gcpApis: 'GET /api/project/:id/gke-autopsy/clusters',
    safetyMode: 'READ_ONLY',
  },
  GKE_AUTOPSY_AI_ENGINE_BTN: {
    badge: 'DUAL-ENGINE GEMINI 4',
    title: 'Enable Engine 2: Gemini 4 Deep Kubernetes SRE Synthesizer',
    whatItDoes:
      'Reveals the Vertex AI / API Key enclave bar and synthesizes live k8s_container / k8s_pod logs and cluster specs into prioritized kubectl fixes.',
    enterpriseValue:
      'Resolves multi-layer Kubernetes probe, scheduling, and Workload Identity failures rapidly.',
    gcpApis: 'POST /api/project/:id/gke-autopsy/analyze (useAiAnalysis: true)',
    safetyMode: 'READ_ONLY',
  },
  GKE_AUTOPSY_RUN_BTN: {
    badge: 'LIVE GKE AUTOPSY',
    title: 'Run Live GKE Pod CrashLoopBackOff / Pending / ImagePull Autopsy',
    whatItDoes:
      'Correlates live GKE cluster configuration with 72h Cloud Logging k8s_container and k8s_pod warnings/errors to diagnose ImagePullBackOff, OOMKilled (137), CrashLoopBackOff, Unschedulable pods, and Workload Identity 403s.',
    enterpriseValue:
      'Provides 1-click handoffs directly into IAM Debugger (for Artifact Registry / Workload Identity 403s) and Quota Pre-Flight Guardian (for capacity exhaustion).',
    gcpApis: 'POST /api/project/:id/gke-autopsy/analyze',
    safetyMode: 'READ_ONLY',
  },
  FOPS_BTN_OPEN_TIME_MACHINE: {
    badge: 'CROSS-PILLAR HANDOFF',
    title: 'Open Sealed Baseline Directly in Cloud Time-Machine',
    whatItDoes:
      'Switches immediately to Pillar 1 (Cloud Time-Machine) with your newly sealed SHA-256 baseline pre-selected as the diff anchor.',
    enterpriseValue:
      'Zero friction between sealing a pre-fix/incident checkpoint and inspecting drift or rewinding changes.',
    gcpApis: 'Client-side studio navigation',
    safetyMode: 'READ_ONLY',
  },
  FOPS_BTN_RUN_SHELL: {
    badge: 'LIVE SHELL DISPATCH',
    title: 'Send Verified Command to Interactive Shell',
    whatItDoes:
      'Dispatches the exact verified gcloud command into the embedded Xterm.js terminal for review and execution.',
    enterpriseValue:
      'Zero-friction handoff from Time-Machine, Purple Arena, or Spend Freeze to audited CLI execution.',
    gcpApis: 'Embedded Xterm.js WebSocket Shell',
    safetyMode: 'MUTATION_GATED',
  },
  FOPS_BTN_COPY_CLI: {
    badge: 'CLIPBOARD COPY',
    title: 'Copy Verified gcloud CLI Command',
    whatItDoes:
      'Copies the exact project-scoped gcloud command to your clipboard.',
    enterpriseValue:
      'Eliminates manual transcription errors across incident response and FinOps workflows.',
    gcpApis: 'Navigator Clipboard API',
    safetyMode: 'READ_ONLY',
  },
};
