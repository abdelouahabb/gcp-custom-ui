# Live Stage Demo Runbook: Understanding MCP on Google Cloud

**Duration**: ~10 minutes (5 live beats + Q&A)  
**Target Audience**: Developers, Cloud Architects, SREs, and AI Engineers  
**Studio**: CloudPulse 2026 → **Google Cloud Remote MCP Studio** (`Stage Demo Mode`)  
**Prerequisite**: Active `gcloud` OAuth2 session (`npm run dev` on `http://localhost:5173/`) — zero mock data, 100% live `*.googleapis.com/mcp` JSON-RPC 2.0 calls.

---

## 0. The 45-Second Opener — "What Is MCP?" (Before Clicking Anything)

> **What to say:**
> "Before MCP, connecting `N` AI tools (Gemini CLI, Antigravity, Cursor, Claude Code, custom agents) to `M` cloud services meant writing `N × M` custom glue integrations — scraping CLIs, hardcoding wrappers, and re-implementing auth every time.
>
> **MCP (Model Context Protocol)** is **USB-C for AI Agents**: one open JSON-RPC 2.0 standard with two core methods — `tools/list` (discover what tools exist + their schemas + safety hints) and `tools/call` (execute a tool).
>
> And here is why **Google Cloud Remote MCP** is a game-changer: **you don't run or maintain local MCP servers.** Google hosts official Streamable-HTTP MCP endpoints directly at `https://<service>.googleapis.com/mcp` — protected by standard OAuth2, real GCP IAM, and `readOnlyHint` / `destructiveHint` safety metadata."

**Point to the 4-Step Visual Architecture Strip in `Stage Demo Mode`:**
1. **AI Host / IDE** (Gemini 4, Gemini CLI, Antigravity, Cursor, Claude Code)
2. **Standard Protocol** (HTTPS JSON-RPC 2.0: `tools/list` + `tools/call`)
3. **Google-Hosted Remote MCP** (`*.googleapis.com/mcp` — 0 local servers to install)
4. **Live Google Cloud** (Real OAuth2 + IAM + `x-goog-user-project` quota attribution)

---

## Beat 1: What is MCP? Live Tool Discovery (tools/list) [~1.5 min]

- **Click in Demo Director**: **`Run Beat 1: Discover BigQuery MCP Tools`** → optionally click **`Advertisement (initialize + tools/list)`** in the Workbench header.
- **What happens live**: Fires parallel JSON-RPC 2.0 `initialize` + `tools/list` requests to `https://bigquery.googleapis.com/mcp` and scrolls to the live Tool Workbench.
- **What to point out to attendees**:
  - Notice we did **not** install a BigQuery plugin or write an SDK wrapper.
  - **Step 1 (`initialize`)**: Google's ESF MCP frontend advertises `protocolVersion: "2025-03-26"` and `capabilities: { tools: { listChanged: false } }` — explaining why Google Remote MCP focuses on `tools/*`.
  - **Step 2 (`tools/list`)**: The server self-describes every tool (`execute_sql_readonly`, `list_dataset_ids`, `get_table_info`), its JSON `inputSchema` (exact arguments required from the client), AND its safety annotations (`readOnlyHint=true` vs `destructiveHint=true`).
  - That means an AI agent immediately knows **what it can call safely** without human approval vs what requires a safety gate.

---

## Beat 2: Zero Local Servers, Real IAM (tools/call) [~1.5 min]

- **Click in Demo Director**: **`Next →`** → **`Run Beat 2: Open Cloud Storage MCP Call`** → click **`Invoke MCP tools/call (list_buckets) on <projectId>`** → switch the output tab to **`Raw JSON-RPC`**.
- **What happens live**: Probes `https://storage.googleapis.com/storage/mcp` (`200 OK`) and executes `list_buckets` live in the JSON-RPC workbench.
- **What to point out to attendees**:
  - In **MCP Wire Protocol**, flip across **`1. initialize (Handshake)`** → **`2. tools/list (Discovery)`** → **`3. tools/call (list_buckets)`**, then show the **Raw JSON-RPC** split view (**1. MCP Client → Server** outbound HTTP + JSON-RPC request vs **2. MCP Server → Client** full raw JSON-RPC 2.0 response envelope).
  - **What is `x-goog-user-project`?** Because a human OAuth2 token (ADC / `gcloud auth`) isn't bound to one single GCP project (you may belong to 10+ projects), the HTTP header `x-goog-user-project: <project-id>` tells Google Cloud **which project to charge API quota and billing to** and **which project's enabled APIs to check** — with **zero JSON private keys on disk**, while Google Cloud IAM enforces your exact permissions at the API boundary.

---

## Beat 3: From Telemetry to Action (Multi-Server Playbook) [~2 min]

- **Click in Demo Director**: **`Next →`** → **`Run Beat 3: Execute FinOps MCP Playbook`**
- **What happens live**: Fires parallel JSON-RPC 2.0 `tools/call` requests across Compute + Storage MCP endpoints (`FINOPS_WASTE_AUDIT`) and synthesizes actionable remediation cards.
- **What to point out to attendees**:
  - One uniform protocol across Google Cloud services.
  - Because MCP returns structured payloads, our app (or an AI agent) turns live multi-service telemetry into concrete, prioritized actions in seconds.

---

## Beat 4: Zero-Hallucination SRE (Gemini 4 + 5 MCP Servers) [~2.5 min]

- **Click in Demo Director**: **`Next →`** → **`Run Beat 4: Gemini 4 Grounded Multi-MCP Review`**
- **What happens live**: Invokes **Gemini 4 (`gemini-4-neon`)** grounded strictly on live JSON-RPC outputs from 5 official Remote MCP servers (`cloudbilling`, `storage`, `bigquery`, `logging`, `cloudquotas`).
- **What to point out to attendees**:
  - An LLM alone guesses from training data; **Gemini 4 + Remote MCP** inspects your *actual* live project right now, producing a zero-hallucination architectural review.

---

## Beat 5: Take It Home in 30s (Safe IDE Config Merger) [~1.5 min]

- **Click in Demo Director**: **`Next →`** → **`Run Beat 5: Open Safe IDE Config Merger`**
- **Then click in order**: **`1. Auto-Read Existing`** (or click an existing IDE card) → **`2. Merge & Preview (8)`** → point to **`3. Save As…`**.
- **What to point out to attendees**:
  - Every developer in the room can wire Google Cloud Remote MCP into Gemini CLI, Antigravity, Cursor, or Claude Code in 30 seconds.
  - Notice the safety-first design: **Read → Merge & Preview in browser memory → Save As** (never blindly overwrites existing IDE settings).

---

## Top 5 Audience Q&A Cheat Sheet

1. **"How is MCP different from calling REST APIs directly?"**
   - REST APIs are built for human developers writing static client code (every service has different paths, pagination, and schemas). MCP is a uniform **runtime discovery + tool-calling protocol** (`tools/list` + `tools/call` + safety hints) built specifically so AI models can discover and invoke tools dynamically.
2. **"Do I have to host and patch MCP servers myself?"**
   - Not for Google Cloud services! Google hosts official managed Remote MCP endpoints at `https://<service>.googleapis.com/mcp` across 48+ products. You only host a custom MCP server (e.g., on Cloud Run — Pillar 4!) for your own internal company APIs.
3. **"Is it safe to give AI agents access to production GCP?"**
   - Yes, when done with Least Privilege: (a) mint a read-only Service Account with keyless short-lived impersonation (Pillar 2), (b) enforce `readOnlyHint` vs `destructiveHint` human-in-the-loop gates, and (c) rely on Google Cloud IAM + Cloud Audit Logs, which log every MCP `tools/call`.
4. **"Which AI tools and IDEs support Google Cloud Remote MCP today?"**
   - Gemini CLI, Antigravity, Cursor, Claude Code, Vertex AI Agent Builder / ADK, and any MCP-compatible client supporting Streamable HTTP.
5. **"How does billing/quota work for Remote MCP calls?"**
   - Every request carries `x-goog-user-project: <project-id>` and bills/attributes quota to the underlying Google Cloud API (BigQuery, Storage, Logging, etc.) just like normal API calls — no extra MCP surcharge.
