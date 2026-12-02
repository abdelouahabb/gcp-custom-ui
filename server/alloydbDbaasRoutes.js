import { execFile, spawn } from 'child_process';
import { promisify } from 'util';
import fs from 'fs';
import os from 'os';
import path from 'path';
import axios from 'axios';

const execFileAsync = promisify(execFile);
const activeStarterDeployJobs = new Map();

const INTERNAL_SCHEMA_SQL_FILTER = `
  table_schema NOT IN ('pg_catalog', 'information_schema', 'pgsnap', 'perfsnap', 'ai', 'google_ml', 'google_columnar_engine', 'google_vacuum_mgmt', 'alloydb_internal')
  AND table_schema NOT LIKE 'pg\\_%' ESCAPE '\\'
  AND table_schema NOT LIKE 'google\\_%' ESCAPE '\\'
  AND table_schema NOT LIKE 'alloydb\\_%' ESCAPE '\\'
  AND table_schema NOT LIKE 'g\\_%' ESCAPE '\\'
  AND table_name NOT LIKE 'g$%'
  AND table_name NOT LIKE 'g\\_%' ESCAPE '\\'
  AND table_name NOT LIKE 'google\\_%' ESCAPE '\\'
  AND table_name NOT LIKE 'alloydb\\_%' ESCAPE '\\'
`;

const CURATED_EXTENSIONS = [
  { name: 'vector', category: 'AI & Vectors', summary: 'pgvector similarity search (L2, cosine, inner product) for RAG & embeddings.' },
  { name: 'alloydb_scann', category: 'AI & Vectors', summary: 'Google ScaNN tree-quantization vector index (4x–10x faster than HNSW).' },
  { name: 'google_ml_integration', category: 'AI & Vectors', summary: 'Invoke Vertex AI Gemini 4 & text-embedding-005 directly inside SQL.' },
  { name: 'pg_stat_statements', category: 'Observability', summary: 'Track execution statistics, latency, and I/O of all SQL statements.' },
  { name: 'pg_trgm', category: 'Search', summary: 'Trigram fuzzy text search and similarity indexing (GIN/GiST).' },
  { name: 'uuid-ossp', category: 'Core', summary: 'Generate RFC 4122 UUIDs (uuid_generate_v4) directly in PostgreSQL.' },
  { name: 'pgcrypto', category: 'Security', summary: 'Cryptographic hashing, gen_random_uuid(), and PGP encryption functions.' },
  { name: 'postgis', category: 'Geospatial', summary: 'Full geospatial geometry/geography types and spatial indexing.' },
  { name: 'pglogical', category: 'Replication', summary: 'Zero-lock-in logical replication to/from external PostgreSQL fleets.' },
  { name: 'citext', category: 'Core', summary: 'Case-insensitive character string type ideal for emails and usernames.' },
  { name: 'hstore', category: 'Core', summary: 'Key-value store data type inside a single PostgreSQL column.' },
  { name: 'btree_gin', category: 'Indexing', summary: 'Combine B-tree scalar columns with GIN full-text or JSONB indexes.' },
];

function parseCsvRows(csvText) {
  const rows = [];
  let cur = [];
  let field = '';
  let inQuotes = false;
  for (let i = 0; i < csvText.length; i += 1) {
    const ch = csvText[i];
    if (inQuotes) {
      if (ch === '"') {
        if (csvText[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      cur.push(field);
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && csvText[i + 1] === '\n') i += 1;
      cur.push(field);
      field = '';
      if (cur.length > 1 || cur[0] !== '') rows.push(cur);
      cur = [];
    } else {
      field += ch;
    }
  }
  if (field !== '' || cur.length > 0) {
    cur.push(field);
    rows.push(cur);
  }
  if (rows.length === 0) return { columns: [], rows: [], objects: [] };
  const columns = rows[0];
  const dataRows = rows.slice(1);
  const objects = dataRows.map((r) => {
    const obj = {};
    columns.forEach((c, idx) => {
      obj[c] = r[idx] ?? '';
    });
    return obj;
  });
  return { columns, rows: dataRows, objects };
}

function buildMermaidErd(tables, columnsByTable, foreignKeys) {
  if (!tables.length) return '';
  const safeId = (schema, name) =>
    `${schema === 'public' ? '' : `${schema}_`}${name}`.replace(/[^a-zA-Z0-9_]/g, '_');

  const lines = ['erDiagram'];
  for (const t of tables.slice(0, 20)) {
    const key = `${t.table_schema}.${t.table_name}`;
    const entity = safeId(t.table_schema, t.table_name);
    const cols = (columnsByTable.get(key) || []).slice(0, 12);
    lines.push(`  ${entity} {`);
    for (const col of cols) {
      const cleanType = String(col.data_type || 'text').replace(/[^a-zA-Z0-9_]/g, '_');
      const cleanName = String(col.column_name || 'col').replace(/[^a-zA-Z0-9_]/g, '_');
      const tag = col.is_pk === 't' ? ' PK' : col.is_fk === 't' ? ' FK' : '';
      lines.push(`    ${cleanType} ${cleanName}${tag}`);
    }
    lines.push('  }');
  }
  for (const fk of foreignKeys.slice(0, 40)) {
    const fromE = safeId(fk.table_schema, fk.table_name);
    const toE = safeId(fk.foreign_table_schema, fk.foreign_table_name);
    const lbl = String(fk.column_name || 'fk').replace(/[^a-zA-Z0-9_]/g, '_');
    lines.push(`  ${toE} ||--o{ ${fromE} : "${lbl}"`);
  }
  return lines.join('\n');
}

export function registerAlloydbDbaasRoutes(app, deps) {
  const { resolveRequestAuth, gcpFetch, recordFlightEvent } = deps;

  async function resolvePsqlEnv(req, projectId, conn) {
    const cleanHost = String(conn?.host || '').trim().replace(/\.$/, '');
    if (!cleanHost) {
      const err = new Error('Connect to AlloyDB first (start Auth Proxy or enable /32 Authorized IP).');
      err.statusCode = 400;
      throw err;
    }
    const authMode = String(conn?.authMode || 'PASSWORD').toUpperCase();
    let effectiveUser = String(conn?.user || 'postgres').trim() || 'postgres';
    let effectivePassword = String(conn?.password || '');

    if (authMode === 'PASSWORD') {
      if (!effectivePassword.trim()) {
        const err = new Error('PostgreSQL password is required in Password Auth mode.');
        err.statusCode = 400;
        throw err;
      }
    } else if (authMode === 'IAM_TOKEN') {
      const auth = await resolveRequestAuth(req);
      if (!auth?.token) {
        const err = new Error('Not authenticated — cannot mint GCP OAuth token for AlloyDB IAM Auth.');
        err.statusCode = 401;
        throw err;
      }
      const isServiceAccount =
        /\.gserviceaccount\.com$/i.test(effectiveUser) ||
        /(?:\.iam|@developer|@appspot)$/i.test(effectiveUser);
      if (isServiceAccount) {
        const saEmail = /\.gserviceaccount\.com$/i.test(effectiveUser)
          ? effectiveUser
          : `${effectiveUser}.gserviceaccount.com`;
        effectiveUser = saEmail.replace(/\.gserviceaccount\.com$/i, '');
        try {
          const impRes = await gcpFetch(
            `https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/${encodeURIComponent(saEmail)}:generateAccessToken`,
            auth.token,
            projectId,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: { scope: ['https://www.googleapis.com/auth/cloud-platform'] },
              timeout: 10000,
            }
          );
          if (!impRes?.accessToken) throw new Error('Empty accessToken from IAM Credentials API.');
          effectivePassword = impRes.accessToken;
        } catch (impErr) {
          const detail = impErr?.response?.data?.error?.message || impErr?.message || 'Impersonation failed';
          const err = new Error(
            `Cannot mint OAuth token for Service Account "${saEmail}": ${detail}. Grant roles/iam.serviceAccountTokenCreator or use your active Google Account.`
          );
          err.statusCode = 403;
          throw err;
        }
      } else {
        effectivePassword = auth.token;
      }
    }

    return {
      ...process.env,
      PGCONNECT_TIMEOUT: '10',
      PGHOST: cleanHost,
      PGPORT: String(conn?.port || 5432),
      PGDATABASE: String(conn?.database || 'postgres').trim() || 'postgres',
      PGUSER: effectiveUser,
      PGPASSWORD: effectivePassword,
      PGSSLMODE: cleanHost === '127.0.0.1' || cleanHost === 'localhost' ? 'prefer' : String(conn?.sslmode || 'require'),
    };
  }

  async function runPsqlCsv(env, sql, { timeout = 15000, csv = true } = {}) {
    const args = ['-w', '-v', 'ON_ERROR_STOP=1', '-P', 'pager=off'];
    if (csv) args.push('--csv');
    args.push('-c', sql);
    const { stdout, stderr } = await execFileAsync('/usr/bin/psql', args, {
      timeout,
      maxBuffer: 4 * 1024 * 1024,
      env,
    });
    return {
      raw: String(stdout || '').trim(),
      stderr: String(stderr || '').trim(),
      parsed: csv ? parseCsvRows(String(stdout || '')) : null,
    };
  }

  // 1. POST /api/project/:projectId/alloydb/dbaas/introspect
  // Live PostgreSQL 18 DBaaS introspection: Databases, Schema+ERD, Extensions, Live Sessions & Metrics
  app.post('/api/project/:projectId/alloydb/dbaas/introspect', async (req, res) => {
    const { projectId } = req.params;
    const { section = 'ALL' } = req.body || {};
    const startedAt = Date.now();
    try {
      const env = await resolvePsqlEnv(req, projectId, req.body);
      const wantAll = section === 'ALL';
      const payload = { ok: true, database: env.PGDATABASE, section };

      const tasks = [];

      if (wantAll || section === 'DATABASES') {
        tasks.push(
          runPsqlCsv(
            env,
            `SELECT d.datname, pg_catalog.pg_get_userbyid(d.datdba) AS owner, pg_size_pretty(pg_database_size(d.datname)) AS size, pg_database_size(d.datname) AS size_bytes, d.datconnlimit, (SELECT count(*) FROM pg_stat_activity a WHERE a.datname = d.datname) AS active_connections FROM pg_database d WHERE d.datistemplate = false ORDER BY d.datname;`
          )
            .then((r) => {
              payload.databases = r.parsed.objects.map((o) => ({
                name: o.datname,
                owner: o.owner,
                size: o.size,
                sizeBytes: Number(o.size_bytes || 0),
                connLimit: Number(o.datconnlimit || -1),
                activeConnections: Number(o.active_connections || 0),
              }));
            })
            .catch((e) => {
              payload.databases = [];
              payload.databasesError = e?.stderr || e?.message;
            })
        );
      }

      if (wantAll || section === 'SCHEMA_ERD') {
        tasks.push(
          Promise.all([
            runPsqlCsv(
              env,
              `SELECT t.table_schema, t.table_name, t.table_type, COALESCE(s.n_live_tup, 0) AS est_rows, CASE WHEN t.table_type = 'BASE TABLE' THEN pg_size_pretty(pg_total_relation_size(format('%I.%I', t.table_schema, t.table_name)::regclass)) ELSE 'view' END AS total_size FROM information_schema.tables t LEFT JOIN pg_stat_user_tables s ON s.schemaname = t.table_schema AND s.relname = t.table_name WHERE ${INTERNAL_SCHEMA_SQL_FILTER} AND has_table_privilege(format('%I.%I', t.table_schema, t.table_name), 'SELECT') ORDER BY t.table_schema, t.table_name LIMIT 100;`
            ),
            runPsqlCsv(
              env,
              `SELECT c.table_schema, c.table_name, c.column_name, c.data_type, c.is_nullable, c.column_default, EXISTS (SELECT 1 FROM information_schema.table_constraints tc JOIN information_schema.key_column_usage kcu ON tc.constraint_name = kcu.constraint_name AND tc.table_schema = kcu.table_schema WHERE tc.constraint_type = 'PRIMARY KEY' AND kcu.table_schema = c.table_schema AND kcu.table_name = c.table_name AND kcu.column_name = c.column_name) AS is_pk, EXISTS (SELECT 1 FROM information_schema.table_constraints tc JOIN information_schema.key_column_usage kcu ON tc.constraint_name = kcu.constraint_name AND tc.table_schema = kcu.table_schema WHERE tc.constraint_type = 'FOREIGN KEY' AND kcu.table_schema = c.table_schema AND kcu.table_name = c.table_name AND kcu.column_name = c.column_name) AS is_fk FROM information_schema.columns c WHERE ${INTERNAL_SCHEMA_SQL_FILTER.replace(/table_schema/g, 'c.table_schema').replace(/table_name/g, 'c.table_name')} ORDER BY c.table_schema, c.table_name, c.ordinal_position LIMIT 600;`
            ),
            runPsqlCsv(
              env,
              `SELECT tc.table_schema, tc.table_name, kcu.column_name, ccu.table_schema AS foreign_table_schema, ccu.table_name AS foreign_table_name, ccu.column_name AS foreign_column_name, tc.constraint_name FROM information_schema.table_constraints AS tc JOIN information_schema.key_column_usage AS kcu ON tc.constraint_name = kcu.constraint_name AND tc.table_schema = kcu.table_schema JOIN information_schema.constraint_column_usage AS ccu ON ccu.constraint_name = tc.constraint_name AND ccu.table_schema = tc.table_schema WHERE tc.constraint_type = 'FOREIGN KEY' AND ${INTERNAL_SCHEMA_SQL_FILTER.replace(/table_schema/g, 'tc.table_schema').replace(/table_name/g, 'tc.table_name')} LIMIT 150;`
            ),
            runPsqlCsv(
              env,
              `SELECT schemaname AS table_schema, tablename AS table_name, indexname, indexdef FROM pg_indexes WHERE schemaname NOT IN ('pg_catalog', 'information_schema', 'pgsnap', 'perfsnap', 'ai', 'google_ml', 'google_columnar_engine', 'google_vacuum_mgmt', 'alloydb_internal') AND schemaname NOT LIKE 'pg\\_%' ESCAPE '\\' AND tablename NOT LIKE 'g$%' ORDER BY schemaname, tablename, indexname LIMIT 200;`
            ),
          ])
            .then(([tRes, cRes, fkRes, idxRes]) => {
              const tables = tRes.parsed.objects;
              const colsByTable = new Map();
              for (const col of cRes.parsed.objects) {
                const k = `${col.table_schema}.${col.table_name}`;
                if (!colsByTable.has(k)) colsByTable.set(k, []);
                colsByTable.get(k).push(col);
              }
              const idxByTable = new Map();
              for (const idx of idxRes.parsed.objects) {
                const k = `${idx.table_schema}.${idx.table_name}`;
                if (!idxByTable.has(k)) idxByTable.set(k, []);
                idxByTable.get(k).push({ name: idx.indexname, definition: idx.indexdef });
              }
              payload.schema = {
                tables: tables.map((t) => {
                  const k = `${t.table_schema}.${t.table_name}`;
                  return {
                    schema: t.table_schema,
                    name: t.table_name,
                    type: t.table_type,
                    estRows: Number(t.est_rows || 0),
                    totalSize: t.total_size,
                    columns: (colsByTable.get(k) || []).map((c) => ({
                      name: c.column_name,
                      type: c.data_type,
                      nullable: c.is_nullable === 'YES',
                      defaultValue: c.column_default || null,
                      isPk: c.is_pk === 't',
                      isFk: c.is_fk === 't',
                    })),
                    indexes: idxByTable.get(k) || [],
                  };
                }),
                foreignKeys: fkRes.parsed.objects,
                erdMermaid: buildMermaidErd(tables, colsByTable, fkRes.parsed.objects),
              };
            })
            .catch((e) => {
              payload.schema = { tables: [], foreignKeys: [], erdMermaid: '', error: e?.stderr || e?.message };
            })
        );
      }

      if (wantAll || section === 'EXTENSIONS') {
        tasks.push(
          runPsqlCsv(
            env,
            `SELECT a.name, a.default_version, e.extversion AS installed_version, a.comment FROM pg_available_extensions a LEFT JOIN pg_extension e ON e.extname = a.name ORDER BY (e.extversion IS NULL), a.name;`
          )
            .then((r) => {
              const byName = new Map(r.parsed.objects.map((o) => [o.name, o]));
              const curated = CURATED_EXTENSIONS.map((c) => {
                const live = byName.get(c.name);
                return {
                  ...c,
                  available: Boolean(live),
                  installed: Boolean(live?.installed_version),
                  installedVersion: live?.installed_version || null,
                  defaultVersion: live?.default_version || null,
                };
              });
              const installedAll = r.parsed.objects
                .filter((o) => Boolean(o.installed_version))
                .map((o) => ({
                  name: o.name,
                  installedVersion: o.installed_version,
                  defaultVersion: o.default_version,
                  comment: o.comment,
                }));
              payload.extensions = {
                curated,
                installedAll,
                totalAvailable: r.parsed.objects.length,
              };
            })
            .catch((e) => {
              payload.extensions = { curated: [], installedAll: [], error: e?.stderr || e?.message };
            })
        );
      }

      if (wantAll || section === 'ACTIVITY') {
        tasks.push(
          Promise.all([
            runPsqlCsv(
              env,
              `SELECT pid, COALESCE(usename, '') AS usename, COALESCE(datname, '') AS datname, COALESCE(state, 'unknown') AS state, COALESCE(host(client_addr), 'local') AS client_addr, COALESCE(wait_event_type, '') AS wait_event_type, COALESCE(wait_event, '') AS wait_event, ROUND(EXTRACT(EPOCH FROM (now() - COALESCE(query_start, backend_start))) * 1000) AS duration_ms, LEFT(REGEXP_REPLACE(COALESCE(query, ''), E'[\\r\\n]+', ' ', 'g'), 240) AS query FROM pg_stat_activity WHERE pid <> pg_backend_pid() AND datname IS NOT NULL ORDER BY (state = 'active') DESC, duration_ms DESC LIMIT 40;`
            ),
            runPsqlCsv(
              env,
              `SELECT datname, numbackends, xact_commit, xact_rollback, blks_read, blks_hit, CASE WHEN (blks_hit + blks_read) > 0 THEN ROUND((blks_hit::numeric / (blks_hit + blks_read)) * 100, 2) ELSE 100.00 END AS cache_hit_ratio, pg_size_pretty(pg_database_size(datname)) AS db_size FROM pg_stat_database WHERE datname = current_database();`
            ),
            runPsqlCsv(
              env,
              `SELECT calls, ROUND(total_exec_time::numeric, 2) AS total_ms, ROUND(mean_exec_time::numeric, 2) AS mean_ms, rows, LEFT(REGEXP_REPLACE(query, E'[\\r\\n]+', ' ', 'g'), 220) AS query FROM pg_stat_statements ORDER BY total_exec_time DESC LIMIT 12;`
            ).catch(() => ({ parsed: { objects: [] }, unavailable: true })),
          ])
            .then(([sessRes, statsRes, slowRes]) => {
              const dbStat = statsRes.parsed.objects[0] || {};
              payload.activity = {
                sessions: sessRes.parsed.objects.map((s) => ({
                  pid: Number(s.pid),
                  user: s.usename,
                  database: s.datname,
                  state: s.state,
                  clientAddr: s.client_addr,
                  waitEvent: s.wait_event ? `${s.wait_event_type}:${s.wait_event}` : 'None',
                  durationMs: Number(s.duration_ms || 0),
                  query: s.query,
                })),
                metrics: {
                  database: dbStat.datname || env.PGDATABASE,
                  activeBackends: Number(dbStat.numbackends || 0),
                  commits: Number(dbStat.xact_commit || 0),
                  rollbacks: Number(dbStat.xact_rollback || 0),
                  cacheHitRatio: Number(dbStat.cache_hit_ratio || 100),
                  dbSize: dbStat.db_size || '—',
                },
                slowQueriesAvailable: !slowRes.unavailable,
                slowQueries: (slowRes.parsed?.objects || []).map((q) => ({
                  calls: Number(q.calls || 0),
                  totalMs: Number(q.total_ms || 0),
                  meanMs: Number(q.mean_ms || 0),
                  rows: Number(q.rows || 0),
                  query: q.query,
                })),
              };
            })
            .catch((e) => {
              payload.activity = { sessions: [], metrics: null, slowQueries: [], error: e?.stderr || e?.message };
            })
        );
      }

      await Promise.all(tasks);
      payload.durationMs = Date.now() - startedAt;
      return res.json(payload);
    } catch (err) {
      return res.status(err.statusCode || 400).json({
        ok: false,
        error: err?.stderr || err?.message || 'AlloyDB DBaaS introspection failed.',
      });
    }
  });

  // 2. POST /api/project/:projectId/alloydb/dbaas/explain
  // Safe EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) wrapped in BEGIN ... ROLLBACK so DML never persists
  app.post('/api/project/:projectId/alloydb/dbaas/explain', async (req, res) => {
    const { projectId } = req.params;
    const { sql = '', analyze = true } = req.body || {};
    const cleanSql = String(sql || '').trim().replace(/;\s*$/, '');
    if (!cleanSql) return res.status(400).json({ error: 'SQL statement is required for EXPLAIN.' });
    // Enforce single-statement EXPLAIN to prevent transaction breakout (e.g. "; COMMIT;")
    const strippedForCheck = cleanSql
      .replace(/--[^\n]*/g, '')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/'(?:''|[^'])*'/g, "''")
      .trim();
    if (strippedForCheck.includes(';')) {
      return res.status(400).json({
        error: 'EXPLAIN ANALYZE supports a single SQL statement at a time. Select or leave only one query in the editor.',
      });
    }
    if (/\b(COMMIT|ROLLBACK|SAVEPOINT|BEGIN)\b/i.test(strippedForCheck)) {
      return res.status(400).json({
        error: 'Transaction control statements (BEGIN/COMMIT/ROLLBACK) cannot be passed to EXPLAIN.',
      });
    }
    const startedAt = Date.now();
    try {
      const env = await resolvePsqlEnv(req, projectId, req.body);
      const opts = analyze ? 'ANALYZE, BUFFERS, FORMAT JSON' : 'FORMAT JSON';
      const explainQuery = `BEGIN;\nSET LOCAL statement_timeout = '10000';\nEXPLAIN (${opts}) ${cleanSql};\nROLLBACK;`;
      const { stdout } = await execFileAsync(
        '/usr/bin/psql',
        ['-w', '-t', '-A', '-v', 'ON_ERROR_STOP=1', '-P', 'pager=off', '-c', explainQuery],
        { timeout: 15000, maxBuffer: 4 * 1024 * 1024, env }
      );
      const raw = String(stdout || '').trim();
      const jsonStart = raw.indexOf('[');
      const jsonEnd = raw.lastIndexOf(']');
      let planJson = null;
      if (jsonStart >= 0 && jsonEnd > jsonStart) {
        try {
          planJson = JSON.parse(raw.slice(jsonStart, jsonEnd + 1));
        } catch {
          planJson = null;
        }
      }
      const root = Array.isArray(planJson) ? planJson[0] : null;
      return res.json({
        ok: true,
        analyze: Boolean(analyze),
        durationMs: Date.now() - startedAt,
        planningTimeMs: root?.['Planning Time'] ?? null,
        executionTimeMs: root?.['Execution Time'] ?? null,
        topNodeType: root?.Plan?.['Node Type'] || null,
        totalCost: root?.Plan?.['Total Cost'] ?? null,
        actualRows: root?.Plan?.['Actual Rows'] ?? root?.Plan?.['Plan Rows'] ?? null,
        sharedHitBlocks: root?.Plan?.['Shared Hit Blocks'] ?? null,
        sharedReadBlocks: root?.Plan?.['Shared Read Blocks'] ?? null,
        plan: root?.Plan || null,
        rawJson: planJson,
      });
    } catch (err) {
      return res.status(err.statusCode || 400).json({
        ok: false,
        error: String(err?.stderr || err?.message || 'EXPLAIN failed.').trim(),
      });
    }
  });

  // 3. POST /api/project/:projectId/alloydb/dbaas/nl2sql
  // Schema-aware Gemini 4 NL2SQL Copilot for PostgreSQL 18 / AlloyDB Express
  app.post('/api/project/:projectId/alloydb/dbaas/nl2sql', async (req, res) => {
    const { projectId } = req.params;
    const { prompt = '', model = 'gemini-4-neon', schemaSnapshot = null } = req.body || {};
    const cleanPrompt = String(prompt || '').trim();
    if (!cleanPrompt) return res.status(400).json({ error: 'Enter a natural language request for Gemini 4 NL2SQL.' });

    try {
      const { token } = await resolveRequestAuth(req);
      if (!token) return res.status(401).json({ error: 'Not authenticated with Google Cloud.' });

      let schemaContext = '';
      let tablesUsed = [];
      if (Array.isArray(schemaSnapshot) && schemaSnapshot.length > 0) {
        tablesUsed = schemaSnapshot.map((t) => `${t.schema}.${t.name}`);
        schemaContext = schemaSnapshot
          .slice(0, 25)
          .map(
            (t) =>
              `- ${t.schema}.${t.name} (${t.type}, ~${t.estRows || 0} rows): ${(t.columns || [])
                .map((c) => `${c.name} ${c.type}${c.isPk ? ' PK' : ''}${c.isFk ? ' FK' : ''}`)
                .join(', ')}`
          )
          .join('\n');
      } else if (req.body?.host) {
        try {
          const env = await resolvePsqlEnv(req, projectId, req.body);
          const colRes = await runPsqlCsv(
            env,
            `SELECT c.table_schema, c.table_name, c.column_name, c.data_type FROM information_schema.columns c WHERE ${INTERNAL_SCHEMA_SQL_FILTER.replace(/table_schema/g, 'c.table_schema').replace(/table_name/g, 'c.table_name')} ORDER BY c.table_schema, c.table_name, c.ordinal_position LIMIT 300;`,
            { timeout: 10000 }
          );
          const grouped = new Map();
          for (const row of colRes.parsed.objects) {
            const k = `${row.table_schema}.${row.table_name}`;
            if (!grouped.has(k)) grouped.set(k, []);
            grouped.get(k).push(`${row.column_name} ${row.data_type}`);
          }
          tablesUsed = Array.from(grouped.keys());
          schemaContext = Array.from(grouped.entries())
            .slice(0, 25)
            .map(([k, cols]) => `- ${k}: ${cols.join(', ')}`)
            .join('\n');
        } catch {
          schemaContext = '(No user tables discovered yet — generate standard PostgreSQL 18 / AlloyDB SQL)';
        }
      }

      const safeModel = /^gemini-4-(carbon|argon|neon|hydrogen)$/.test(model) ? model : 'gemini-4-neon';
      const systemPrompt = [
        'You are a Principal Google Cloud AlloyDB for PostgreSQL 18 DBaaS SQL Architect.',
        'Generate clean, executable, production-safe PostgreSQL 18 SQL for the user request.',
        'Support AlloyDB features when relevant: pgvector (vector), alloydb_scann, google_ml_integration, JSONB, CTEs, window functions.',
        'Respond strictly as compact JSON with keys: {"sql": "...", "explanation": "..."} — no markdown code fences.',
      ].join(' ');

      const userContent = `Live Database Schema (${req.body?.database || 'postgres'}):\n${schemaContext || '(empty database — create tables if asked)'}\n\nUser Request:\n${cleanPrompt}`;

      let textOut = '';
      let usedEndpoint = '';
      const endpoints = [
        `https://aiplatform.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/locations/global/publishers/google/models/${safeModel}:generateContent`,
        `https://us-central1-aiplatform.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/locations/us-central1/publishers/google/models/${safeModel}:generateContent`,
      ];

      let lastErr = null;
      for (const ep of endpoints) {
        try {
          const aiRes = await gcpFetch(ep, token, projectId, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: {
              systemInstruction: { parts: [{ text: systemPrompt }] },
              contents: [{ role: 'user', parts: [{ text: userContent }] }],
              generationConfig: {
                temperature: 0.15,
                maxOutputTokens: 8192,
                responseMimeType: 'application/json',
              },
            },
            timeout: 25000,
          });
          const parts = aiRes?.candidates?.[0]?.content?.parts || [];
          textOut = parts
            .filter((p) => !p.thought && typeof p.text === 'string')
            .map((p) => p.text)
            .join('');
          usedEndpoint = ep;
          if (textOut) break;
        } catch (e) {
          lastErr = e;
        }
      }

      if (!textOut) {
        throw lastErr || new Error(`Vertex AI ${safeModel} returned an empty response.`);
      }

      let parsed = null;
      try {
        const cleaned = textOut.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
        parsed = JSON.parse(cleaned);
      } catch {
        parsed = { sql: textOut.replace(/^```sql\s*/i, '').replace(/```$/i, '').trim(), explanation: 'Generated by Gemini 4.' };
      }

      return res.json({
        ok: true,
        model: safeModel,
        endpoint: usedEndpoint.includes('/global/') ? 'global' : 'us-central1',
        tablesUsed,
        sql: String(parsed?.sql || '').trim(),
        explanation: String(parsed?.explanation || '').trim(),
      });
    } catch (err) {
      return res.status(400).json({
        ok: false,
        error: err?.response?.data?.error?.message || err?.message || 'Gemini 4 NL2SQL generation failed.',
      });
    }
  });

  // 4. POST /api/project/:projectId/alloydb/dbaas/mutate
  // Gated DB-level mutations: CREATE_DATABASE, ENABLE_EXTENSION, CANCEL_BACKEND, TERMINATE_BACKEND
  app.post('/api/project/:projectId/alloydb/dbaas/mutate', async (req, res) => {
    const { projectId } = req.params;
    const { action = '', dbName = '', extensionName = '', pid = 0 } = req.body || {};
    try {
      const env = await resolvePsqlEnv(req, projectId, req.body);

      if (action === 'CREATE_DATABASE') {
        const cleanDb = String(dbName || '').trim();
        if (!/^[a-zA-Z_][a-zA-Z0-9_-]{0,62}$/.test(cleanDb)) {
          return res.status(400).json({ error: 'Invalid database name. Use letters, digits, underscores, or hyphens.' });
        }
        await runPsqlCsv(env, `CREATE DATABASE "${cleanDb}";`, { csv: false });
        recordFlightEvent(projectId, {
          action: 'ALLOYDB_DB_CREATED',
          resourceType: 'ALLOYDB_DATABASE',
          resourceName: cleanDb,
          summary: `Created PostgreSQL database "${cleanDb}"`,
        });
        return res.json({ ok: true, action, dbName: cleanDb, message: `Created database "${cleanDb}".` });
      }

      if (action === 'ENABLE_EXTENSION') {
        const cleanExt = String(extensionName || '').trim();
        if (!/^[a-zA-Z0-9_-]{1,64}$/.test(cleanExt)) {
          return res.status(400).json({ error: 'Invalid PostgreSQL extension name.' });
        }
        await runPsqlCsv(env, `CREATE EXTENSION IF NOT EXISTS "${cleanExt}" CASCADE;`, { csv: false });
        recordFlightEvent(projectId, {
          action: 'ALLOYDB_EXTENSION_ENABLED',
          resourceType: 'ALLOYDB_EXTENSION',
          resourceName: `${env.PGDATABASE}/${cleanExt}`,
          summary: `Enabled PostgreSQL extension "${cleanExt}" in database "${env.PGDATABASE}"`,
        });
        return res.json({
          ok: true,
          action,
          extensionName: cleanExt,
          message: `Enabled extension "${cleanExt}" in database "${env.PGDATABASE}".`,
        });
      }

      if (action === 'CANCEL_BACKEND' || action === 'TERMINATE_BACKEND') {
        const numPid = Number(pid);
        if (!Number.isInteger(numPid) || numPid <= 0) {
          return res.status(400).json({ error: 'Valid PostgreSQL backend PID is required.' });
        }
        const fn = action === 'TERMINATE_BACKEND' ? 'pg_terminate_backend' : 'pg_cancel_backend';
        const r = await runPsqlCsv(env, `SELECT ${fn}(${numPid}) AS ok;`);
        const succeeded = r.parsed?.objects?.[0]?.ok === 't';
        recordFlightEvent(projectId, {
          action: `ALLOYDB_${action}`,
          resourceType: 'ALLOYDB_SESSION',
          resourceName: `pid:${numPid}`,
          summary: `${fn}(${numPid}) on "${env.PGDATABASE}" -> ${succeeded}`,
        });
        return res.json({
          ok: true,
          action,
          pid: numPid,
          succeeded,
          message: succeeded
            ? `Executed ${fn}(${numPid}) successfully.`
            : `${fn}(${numPid}) returned false (session may have already ended).`,
        });
      }

      return res.status(400).json({ error: `Unsupported DBaaS mutate action "${action}".` });
    } catch (err) {
      return res.status(err.statusCode || 400).json({
        ok: false,
        error: String(err?.stderr || err?.message || 'AlloyDB DBaaS mutation failed.').trim(),
      });
    }
  });

  // 5. POST /api/project/:projectId/alloydb/dbaas/lifecycle
  // Gated AlloyDB Control Plane actions: DELETE_ALLOYDB_USER, CLONE_CLUSTER_PITR, RESTORE_BACKUP_CLUSTER, DELETE_BACKUP
  app.post('/api/project/:projectId/alloydb/dbaas/lifecycle', async (req, res) => {
    const { projectId } = req.params;
    const {
      action = '',
      region = 'us-west1',
      clusterId = '',
      userId = '',
      targetClusterId = '',
      pointInTime = '',
      backupName = '',
      backupId = '',
      network = '',
    } = req.body || {};

    try {
      const { token } = await resolveRequestAuth(req);
      if (!token) return res.status(401).json({ error: 'Not authenticated.' });
      const encProj = encodeURIComponent(projectId);
      const encReg = encodeURIComponent(region);

      if (action === 'DELETE_ALLOYDB_USER') {
        const cleanUser = String(userId || '').trim();
        if (!clusterId || !cleanUser) {
          return res.status(400).json({ error: 'clusterId and userId are required.' });
        }
        if (cleanUser.toLowerCase() === 'postgres') {
          return res.status(400).json({ error: 'Cannot delete the built-in "postgres" superuser.' });
        }
        await gcpFetch(
          `https://alloydb.googleapis.com/v1beta/projects/${encProj}/locations/${encReg}/clusters/${encodeURIComponent(clusterId)}/users/${encodeURIComponent(cleanUser)}`,
          token,
          projectId,
          { method: 'DELETE', timeout: 12000 }
        );
        recordFlightEvent(projectId, {
          action: 'ALLOYDB_USER_DELETED',
          resourceType: 'ALLOYDB_USER',
          resourceName: `${clusterId}/${cleanUser}`,
          region,
          summary: `Deleted AlloyDB user "${cleanUser}" from cluster "${clusterId}"`,
        });
        return res.json({ ok: true, action, message: `Deleted user "${cleanUser}" from cluster "${clusterId}".` });
      }

      if (action === 'CLONE_CLUSTER_PITR' || action === 'RESTORE_BACKUP_CLUSTER') {
        const newId = String(targetClusterId || `${clusterId || 'alloydb'}-branch-${Date.now().toString().slice(-4)}`)
          .toLowerCase()
          .replace(/[^a-z0-9-]/g, '-')
          .slice(0, 60);

        const body = {
          clusterId: newId,
          cluster: {
            ...(network ? { networkConfig: { network } } : { pscConfig: { pscEnabled: true } }),
            labels: {
              managed_by: 'cloudpulse_2026',
              branch_source: String(clusterId || backupId || 'backup').replace(/[^a-z0-9_-]/gi, '_').slice(0, 60).toLowerCase(),
            },
          },
        };

        if (action === 'CLONE_CLUSTER_PITR') {
          if (!clusterId) return res.status(400).json({ error: 'Source clusterId is required for PITR branching.' });
          const pitrIso = pointInTime && !Number.isNaN(Date.parse(pointInTime))
            ? new Date(pointInTime).toISOString()
            : new Date(Date.now() - 2 * 60 * 1000).toISOString();
          body.continuousBackupSource = {
            cluster: `projects/${projectId}/locations/${region}/clusters/${clusterId}`,
            pointInTime: pitrIso,
          };
        } else {
          const fullBackupName =
            backupName ||
            (backupId ? `projects/${projectId}/locations/${region}/backups/${backupId}` : '');
          if (!fullBackupName) return res.status(400).json({ error: 'backupName or backupId is required.' });
          body.backupSource = { backupName: fullBackupName };
        }

        const op = await gcpFetch(
          `https://alloydb.googleapis.com/v1beta/projects/${encProj}/locations/${encReg}/clusters:restore`,
          token,
          projectId,
          { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, timeout: 15000 }
        );
        recordFlightEvent(projectId, {
          action: action === 'CLONE_CLUSTER_PITR' ? 'ALLOYDB_CLUSTER_BRANCHED' : 'ALLOYDB_BACKUP_RESTORED',
          resourceType: 'ALLOYDB_CLUSTER',
          resourceName: newId,
          region,
          summary:
            action === 'CLONE_CLUSTER_PITR'
              ? `Branched AlloyDB cluster "${clusterId}" -> "${newId}" via PITR`
              : `Restored backup "${backupId || backupName}" -> new cluster "${newId}"`,
        });
        return res.json({
          ok: true,
          action,
          targetClusterId: newId,
          message:
            action === 'CLONE_CLUSTER_PITR'
              ? `Dispatched PITR branch cluster "${newId}" from "${clusterId}" in ${region}.`
              : `Dispatched restore of backup into new cluster "${newId}" in ${region}.`,
          operation: op,
        });
      }

      if (action === 'DELETE_BACKUP') {
        if (!backupName && !backupId) return res.status(400).json({ error: 'backupName or backupId is required.' });
        if (backupName) {
          const validBackupRe = /^projects\/([a-z0-9-]+)\/locations\/[a-z0-9-]+\/backups\/[a-z0-9-]+$/i;
          const m = String(backupName).match(validBackupRe);
          if (!m || m[1] !== projectId) {
            return res.status(400).json({ error: 'Invalid backupName resource path for this project.' });
          }
        }
        const targetBackupUrl = backupName
          ? `https://alloydb.googleapis.com/v1beta/${backupName}`
          : `https://alloydb.googleapis.com/v1beta/projects/${encProj}/locations/${encReg}/backups/${encodeURIComponent(backupId)}`;
        const op = await gcpFetch(targetBackupUrl, token, projectId, { method: 'DELETE', timeout: 12000 });
        recordFlightEvent(projectId, {
          action: 'ALLOYDB_BACKUP_DELETED',
          resourceType: 'ALLOYDB_BACKUP',
          resourceName: backupId || backupName,
          region,
          summary: `Deleted AlloyDB backup "${backupId || backupName}"`,
        });
        return res.json({
          ok: true,
          action,
          message: `Dispatched deletion of AlloyDB backup "${backupId || backupName}".`,
          operation: op,
        });
      }

      return res.status(400).json({ error: `Unsupported AlloyDB lifecycle action "${action}".` });
    } catch (err) {
      return res.status(400).json({
        ok: false,
        error: err?.response?.data?.error?.message || err?.message || 'AlloyDB lifecycle action failed.',
      });
    }
  });

  // 6. GET /api/project/:projectId/alloydb/dbaas/cloudrun-services
  // Live Cloud Run v2 services discovery for 1-click serverless AlloyDB Express wiring
  app.get('/api/project/:projectId/alloydb/dbaas/cloudrun-services', async (req, res) => {
    const { projectId } = req.params;
    try {
      const { token } = await resolveRequestAuth(req);
      if (!token) return res.status(401).json({ error: 'Not authenticated.' });
      const encProj = encodeURIComponent(projectId);
      const [runRes, projRes] = await Promise.all([
        gcpFetch(
          `https://run.googleapis.com/v2/projects/${encProj}/locations/-/services?pageSize=50`,
          token,
          projectId,
          { timeout: 10000 }
        ).catch((e) => ({ _error: e?.response?.data?.error?.message || e?.message, services: [] })),
        gcpFetch(
          `https://cloudresourcemanager.googleapis.com/v1/projects/${encProj}`,
          token,
          projectId,
          { timeout: 6000 }
        ).catch(() => null),
      ]);

      const projectNumber = projRes?.projectNumber || '';
      const defaultComputeSa = projectNumber ? `${projectNumber}-compute@developer.gserviceaccount.com` : '';

      const services = (Array.isArray(runRes?.services) ? runRes.services : []).map((svc) => {
        const parts = String(svc.name || '').split('/');
        const locIdx = parts.indexOf('locations');
        const region = locIdx >= 0 ? parts[locIdx + 1] : '';
        const serviceId = parts[parts.length - 1] || svc.name;
        const saEmail = svc.template?.serviceAccount || defaultComputeSa;
        const container = svc.template?.containers?.[0] || {};
        const envList = Array.isArray(container.env) ? container.env : [];
        const alloyEnv = {};
        for (const e of envList) {
          if (/^(ALLOYDB_|DATABASE_URL|PGHOST|PGUSER|PGDATABASE)/i.test(e.name || '')) {
            alloyEnv[e.name] = e.value || (e.valueSource ? '<secret>' : '');
          }
        }
        return {
          name: svc.name,
          serviceId,
          region,
          uri: svc.uri || '',
          latestReadyRevision: svc.latestReadyRevision ? svc.latestReadyRevision.split('/').pop() : '',
          ingress: svc.ingress || 'INGRESS_TRAFFIC_ALL',
          minInstanceCount: Number(svc.template?.scaling?.minInstanceCount || 0),
          maxInstanceCount: Number(svc.template?.scaling?.maxInstanceCount || 0),
          serviceAccount: saEmail,
          alloydbUsername: saEmail ? saEmail.replace(/\.gserviceaccount\.com$/i, '') : '',
          vpcAccess: svc.template?.vpcAccess || null,
          vpcMode: svc.template?.vpcAccess?.networkInterfaces?.length
            ? `Direct VPC (${svc.template.vpcAccess.egress || 'PRIVATE_RANGES_ONLY'})`
            : svc.template?.vpcAccess?.connector
            ? `VPC Connector`
            : 'Public IAM Connector (Zero VPC)',
          alloyEnv,
          wiredToAlloyDb: Boolean(alloyEnv.ALLOYDB_INSTANCE_URI || alloyEnv.ALLOYDB_PUBLIC_DNS),
          consoleUrl: `https://console.cloud.google.com/run/detail/${encodeURIComponent(region)}/${encodeURIComponent(serviceId)}/revisions?project=${encodeURIComponent(projectId)}`,
          updateTime: svc.updateTime || null,
        };
      });

      return res.json({
        ok: true,
        projectId,
        projectNumber,
        defaultComputeSa,
        apiError: runRes?._error || null,
        services,
      });
    } catch (err) {
      return res.status(400).json({
        ok: false,
        error: err?.response?.data?.error?.message || err?.message || 'Failed to discover Cloud Run services.',
      });
    }
  });

  // 7. POST /api/project/:projectId/alloydb/dbaas/wire-cloudrun
  // 1-Click Serverless Wiring: Register Cloud Run SA as ALLOYDB_IAM_USER + Grant roles/alloydb.client + Inject Env Vars
  app.post('/api/project/:projectId/alloydb/dbaas/wire-cloudrun', async (req, res) => {
    const { projectId } = req.params;
    const {
      serviceName = '',
      clusterId = '',
      region = 'us-west1',
      instanceId = '',
      publicDnsName = '',
      database = 'postgres',
      injectEnvVars = true,
    } = req.body || {};

    if (!serviceName || !clusterId) {
      return res.status(400).json({ error: 'serviceName and clusterId are required to wire Cloud Run to AlloyDB.' });
    }
    const validRunSvcRe = /^projects\/([a-z0-9-]+)\/locations\/[a-z0-9-]+\/services\/[a-z0-9-]+$/i;
    const svcMatch = String(serviceName).match(validRunSvcRe);
    if (!svcMatch || svcMatch[1] !== projectId) {
      return res.status(400).json({ error: 'Invalid Cloud Run v2 serviceName resource path for this project.' });
    }

    try {
      const { token } = await resolveRequestAuth(req);
      if (!token) return res.status(401).json({ error: 'Not authenticated.' });
      const encProj = encodeURIComponent(projectId);
      const encReg = encodeURIComponent(region);
      const steps = [];

      // Step 1: Fetch live Cloud Run v2 service + project number
      const [svc, projRes] = await Promise.all([
        gcpFetch(`https://run.googleapis.com/v2/${serviceName}`, token, projectId, { timeout: 10000 }),
        gcpFetch(`https://cloudresourcemanager.googleapis.com/v1/projects/${encProj}`, token, projectId, { timeout: 6000 }).catch(() => null),
      ]);
      const saEmail =
        svc?.template?.serviceAccount ||
        (projRes?.projectNumber ? `${projRes.projectNumber}-compute@developer.gserviceaccount.com` : '');
      if (!saEmail) {
        return res.status(400).json({ error: 'Could not determine the Cloud Run runtime Service Account.' });
      }
      const alloydbUsername = saEmail.replace(/\.gserviceaccount\.com$/i, '');
      steps.push({ step: 'Inspect Cloud Run Service', status: 'OK', detail: `Runtime SA: ${saEmail}` });

      // Step 2: Register Cloud Run SA as Zero-Password ALLOYDB_IAM_USER on AlloyDB cluster (idempotent)
      try {
        const usersRes = await gcpFetch(
          `https://alloydb.googleapis.com/v1beta/projects/${encProj}/locations/${encReg}/clusters/${encodeURIComponent(clusterId)}/users`,
          token,
          projectId,
          { timeout: 8000 }
        ).catch(() => ({ users: [] }));
        const alreadyExists = (usersRes?.users || []).some((u) => {
          const uid = String(u.name || '').split('/').pop() || '';
          return uid.toLowerCase() === alloydbUsername.toLowerCase();
        });
        if (alreadyExists) {
          steps.push({ step: 'Register AlloyDB IAM User', status: 'OK', detail: `"${alloydbUsername}" already registered on ${clusterId}` });
        } else {
          await gcpFetch(
            `https://alloydb.googleapis.com/v1beta/projects/${encProj}/locations/${encReg}/clusters/${encodeURIComponent(clusterId)}/users?userId=${encodeURIComponent(alloydbUsername)}`,
            token,
            projectId,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: {
                userType: 'ALLOYDB_IAM_USER',
                databaseRoles: ['alloydbsuperuser', 'alloydbiamuser'],
                keepExtraRoles: true,
              },
              timeout: 10000,
            }
          );
          steps.push({ step: 'Register AlloyDB IAM User', status: 'OK', detail: `Created ALLOYDB_IAM_USER "${alloydbUsername}"` });
        }
      } catch (uErr) {
        const msg = uErr?.response?.data?.error?.message || uErr?.message || '';
        steps.push({ step: 'Register AlloyDB IAM User', status: 'WARN', detail: msg });
      }

      // Step 3: Ensure Cloud Run SA has AlloyDB IAM Connector roles on project IAM policy (policy v3 compatible)
      try {
        const policy = await gcpFetch(
          `https://cloudresourcemanager.googleapis.com/v1/projects/${encProj}:getIamPolicy`,
          token,
          projectId,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: { options: { requestedPolicyVersion: 3 } },
            timeout: 10000,
          }
        );
        const bindings = Array.isArray(policy?.bindings) ? [...policy.bindings] : [];
        const member = `serviceAccount:${saEmail}`;
        const requiredRoles = [
          'roles/alloydb.client',
          'roles/alloydb.databaseUser',
          'roles/serviceusage.serviceUsageConsumer',
        ];
        const addedRoles = [];
        for (const role of requiredRoles) {
          const existingBinding = bindings.find((b) => b.role === role && !b.condition);
          if (!existingBinding || !Array.isArray(existingBinding.members) || !existingBinding.members.includes(member)) {
            if (existingBinding) {
              existingBinding.members = Array.from(new Set([...(existingBinding.members || []), member]));
            } else {
              bindings.push({ role, members: [member] });
            }
            addedRoles.push(role);
          }
        }
        if (addedRoles.length === 0) {
          steps.push({
            step: 'Verify AlloyDB IAM Roles',
            status: 'OK',
            detail: `${member} already has ${requiredRoles.join(', ')}`,
          });
        } else {
          await gcpFetch(
            `https://cloudresourcemanager.googleapis.com/v1/projects/${encProj}:setIamPolicy`,
            token,
            projectId,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: { policy: { ...policy, version: policy.version || 3, bindings } },
              timeout: 12000,
            }
          );
          steps.push({
            step: 'Grant AlloyDB IAM Roles',
            status: 'OK',
            detail: `Granted ${addedRoles.join(', ')} to ${member}`,
          });
        }
      } catch (iamErr) {
        steps.push({
          step: 'Grant AlloyDB IAM Roles',
          status: 'WARN',
          detail: iamErr?.response?.data?.error?.message || iamErr?.message || 'Could not update project IAM policy',
        });
      }

      // Step 4: Patch Cloud Run v2 service with AlloyDB Express env vars
      const instanceUri = `projects/${projectId}/locations/${region}/clusters/${clusterId}/instances/${instanceId || `${clusterId}-primary`}`;
      const cleanDns = String(publicDnsName || '').replace(/\.$/, '');
      const injectedMap = {
        ALLOYDB_INSTANCE_URI: instanceUri,
        ALLOYDB_CLUSTER: clusterId,
        ALLOYDB_REGION: region,
        ALLOYDB_DB: database || 'postgres',
        ALLOYDB_IAM_USER: alloydbUsername,
        ALLOYDB_AUTH_MODE: 'IAM_TOKEN',
        ...(cleanDns ? { ALLOYDB_PUBLIC_DNS: cleanDns } : {}),
      };

      let runOperation = null;
      if (injectEnvVars) {
        const containers = Array.isArray(svc?.template?.containers)
          ? svc.template.containers.map((c, idx) => {
              if (idx !== 0) return c;
              const existingEnv = Array.isArray(c.env) ? c.env.filter((e) => !Object.prototype.hasOwnProperty.call(injectedMap, e.name)) : [];
              const mergedEnv = [
                ...existingEnv,
                ...Object.entries(injectedMap).map(([name, value]) => ({ name, value })),
              ];
              return { ...c, env: mergedEnv };
            })
          : [];

        runOperation = await gcpFetch(
          `https://run.googleapis.com/v2/${serviceName}?updateMask=template.containers`,
          token,
          projectId,
          {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: {
              template: {
                ...(svc.template || {}),
                containers,
              },
            },
            timeout: 15000,
          }
        );

        // Wait for the new Cloud Run v2 revision rollout LRO to finish so GET /health hits the wired revision immediately
        let rolledOutRev = '';
        if (runOperation?.name && !runOperation.done) {
          const deadline = Date.now() + 45000;
          while (Date.now() < deadline) {
            await new Promise((r) => setTimeout(r, 1500));
            const polled = await gcpFetch(
              `https://run.googleapis.com/v2/${runOperation.name}`,
              token,
              projectId,
              { timeout: 10000 }
            ).catch(() => null);
            if (polled?.done) {
              runOperation = polled;
              rolledOutRev = polled?.response?.latestReadyRevision?.split('/').pop() || '';
              if (polled.error?.message) {
                throw new Error(`Cloud Run revision rollout failed: ${polled.error.message}`);
              }
              break;
            }
          }
        }

        steps.push({
          step: 'Inject Cloud Run Env Vars & Rollout',
          status: 'OK',
          detail: rolledOutRev
            ? `Patched ${Object.keys(injectedMap).length} ALLOYDB_* env vars — revision "${rolledOutRev}" is live and serving 100% traffic`
            : `Patched ${Object.keys(injectedMap).length} ALLOYDB_* env vars (new revision rolled out)`,
        });
      }

      recordFlightEvent(projectId, {
        action: 'ALLOYDB_WIRED_TO_CLOUD_RUN',
        resourceType: 'CLOUD_RUN_SERVICE',
        resourceName: serviceName.split('/').pop() || serviceName,
        region,
        summary: `Wired Cloud Run "${serviceName.split('/').pop()}" (${saEmail}) -> AlloyDB Express "${clusterId}"`,
      });

      return res.json({
        ok: true,
        serviceName,
        serviceAccount: saEmail,
        alloydbUsername,
        instanceUri,
        injectedEnv: injectedMap,
        steps,
        operation: runOperation,
        message: `Wired Cloud Run "${serviceName.split('/').pop()}" to AlloyDB Express "${clusterId}" with Zero-Password IAM.`,
      });
    } catch (err) {
      return res.status(400).json({
        ok: false,
        error: err?.response?.data?.error?.message || err?.message || 'Failed to wire Cloud Run service to AlloyDB.',
      });
    }
  });

  // 8. POST /api/project/:projectId/alloydb/dbaas/unwire-cloudrun
  // Cleanly removes ALLOYDB_* env vars from a Cloud Run v2 service
  app.post('/api/project/:projectId/alloydb/dbaas/unwire-cloudrun', async (req, res) => {
    const { projectId } = req.params;
    const { serviceName = '' } = req.body || {};
    const validRunSvcRe = /^projects\/([a-z0-9-]+)\/locations\/[a-z0-9-]+\/services\/[a-z0-9-]+$/i;
    const svcMatch = String(serviceName).match(validRunSvcRe);
    if (!svcMatch || svcMatch[1] !== projectId) {
      return res.status(400).json({ error: 'Invalid Cloud Run v2 serviceName resource path for this project.' });
    }
    try {
      const { token } = await resolveRequestAuth(req);
      if (!token) return res.status(401).json({ error: 'Not authenticated.' });
      const svc = await gcpFetch(`https://run.googleapis.com/v2/${serviceName}`, token, projectId, { timeout: 10000 });
      const removedKeys = [];
      const containers = Array.isArray(svc?.template?.containers)
        ? svc.template.containers.map((c, idx) => {
            if (idx !== 0) return c;
            const filtered = (Array.isArray(c.env) ? c.env : []).filter((e) => {
              if (/^ALLOYDB_/i.test(e.name || '')) {
                removedKeys.push(e.name);
                return false;
              }
              return true;
            });
            return { ...c, env: filtered };
          })
        : [];

      let op = await gcpFetch(
        `https://run.googleapis.com/v2/${serviceName}?updateMask=template.containers`,
        token,
        projectId,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: { template: { ...(svc.template || {}), containers } },
          timeout: 15000,
        }
      );
      // Wait for Cloud Run v2 unwire revision rollout so state is consistent before returning
      if (op?.name && !op.done) {
        const deadline = Date.now() + 45000;
        while (Date.now() < deadline) {
          await new Promise((r) => setTimeout(r, 1500));
          const polled = await gcpFetch(`https://run.googleapis.com/v2/${op.name}`, token, projectId, { timeout: 10000 }).catch(() => null);
          if (polled?.done) {
            op = polled;
            break;
          }
        }
      }
      recordFlightEvent(projectId, {
        action: 'ALLOYDB_UNWIRED_FROM_CLOUD_RUN',
        resourceType: 'CLOUD_RUN_SERVICE',
        resourceName: serviceName.split('/').pop() || serviceName,
        summary: `Removed ${removedKeys.length} ALLOYDB_* env vars from Cloud Run "${serviceName.split('/').pop()}"`,
      });
      return res.json({
        ok: true,
        serviceName,
        removedKeys,
        operation: op,
        message: `Unwired AlloyDB env vars (${removedKeys.join(', ') || 'none'}) from "${serviceName.split('/').pop()}".`,
      });
    } catch (err) {
      return res.status(400).json({
        ok: false,
        error: err?.response?.data?.error?.message || err?.message || 'Failed to unwire Cloud Run service.',
      });
    }
  });

  // 9. POST /api/project/:projectId/alloydb/dbaas/probe-cloudrun
  // Server-side live HTTP health & DB RTT probe against a *.run.app service (SSRF-restricted)
  app.post('/api/project/:projectId/alloydb/dbaas/probe-cloudrun', async (req, res) => {
    const { uri = '', probePath = '/health' } = req.body || {};
    const cleanUri = String(uri || '').trim().replace(/\/+$/, '');
    if (!/^https:\/\/[a-z0-9.-]+\.run\.app$/i.test(cleanUri)) {
      return res.status(400).json({ error: 'Probe target must be a valid https://*.run.app Cloud Run URL.' });
    }
    const safePath = String(probePath || '/health').startsWith('/')
      ? String(probePath || '/health').slice(0, 120)
      : `/${String(probePath || 'health').slice(0, 120)}`;
    const targetUrl = `${cleanUri}${safePath}`;
    const startedAt = Date.now();
    try {
      const resp = await axios.get(targetUrl, {
        timeout: 12000,
        validateStatus: () => true,
        maxRedirects: 2,
      });
      const rttMs = Date.now() - startedAt;
      const bodyPreview =
        typeof resp.data === 'object' && resp.data !== null
          ? resp.data
          : String(resp.data || '').slice(0, 1200);
      return res.json({
        ok: resp.status >= 200 && resp.status < 400,
        url: targetUrl,
        status: resp.status,
        rttMs,
        body: bodyPreview,
      });
    } catch (err) {
      return res.json({
        ok: false,
        url: targetUrl,
        status: 0,
        rttMs: Date.now() - startedAt,
        error: err?.message || 'Probe request failed.',
      });
    }
  });

  // 10. POST /api/project/:projectId/alloydb/dbaas/cloudrun-logs
  // Live Cloud Logging entries for a specific Cloud Run service
  app.post('/api/project/:projectId/alloydb/dbaas/cloudrun-logs', async (req, res) => {
    const { projectId } = req.params;
    const { serviceId = '', region = '', limit = 25 } = req.body || {};
    if (!/^[a-z0-9-]+$/i.test(serviceId)) {
      return res.status(400).json({ error: 'Valid Cloud Run serviceId is required.' });
    }
    try {
      const { token } = await resolveRequestAuth(req);
      if (!token) return res.status(401).json({ error: 'Not authenticated.' });
      const safeLimit = Math.min(50, Math.max(5, Number(limit) || 25));
      const filterParts = [
        'resource.type="cloud_run_revision"',
        `resource.labels.service_name="${serviceId}"`,
      ];
      if (region && /^[a-z0-9-]+$/i.test(region)) {
        filterParts.push(`resource.labels.location="${region}"`);
      }
      const logRes = await gcpFetch(
        'https://logging.googleapis.com/v2/entries:list',
        token,
        projectId,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: {
            resourceNames: [`projects/${projectId}`],
            filter: filterParts.join(' AND '),
            orderBy: 'timestamp desc',
            pageSize: safeLimit,
          },
          timeout: 12000,
        }
      );
      const entries = (Array.isArray(logRes?.entries) ? logRes.entries : []).map((e) => {
        const msg =
          e.textPayload ||
          (e.jsonPayload ? JSON.stringify(e.jsonPayload) : '') ||
          (e.httpRequest
            ? `${e.httpRequest.requestMethod || 'GET'} ${e.httpRequest.requestUrl || '/'} -> ${e.httpRequest.status || ''} (${e.httpRequest.latency || ''})`
            : '');
        return {
          timestamp: e.timestamp || e.receiveTimestamp || '',
          severity: e.severity || 'DEFAULT',
          revision: e.resource?.labels?.revision_name || '',
          message: String(msg).slice(0, 600),
        };
      });
      return res.json({ ok: true, serviceId, region, entries });
    } catch (err) {
      return res.status(400).json({
        ok: false,
        error: err?.response?.data?.error?.message || err?.message || 'Failed to fetch Cloud Run logs.',
      });
    }
  });

  // 11. GET /api/project/:projectId/alloydb/dbaas/deploy-jobs/:jobId
  // Poll real-time Cloud Run starter build/deploy/revision/traffic/health-probe stages & live gcloud output
  app.get('/api/project/:projectId/alloydb/dbaas/deploy-jobs/:jobId', (req, res) => {
    const { projectId, jobId } = req.params;
    const job = activeStarterDeployJobs.get(jobId);
    if (!job || job.projectId !== projectId) {
      return res.status(404).json({ ok: false, error: 'Deploy job not found or expired.' });
    }
    return res.json({
      ok: true,
      jobId: job.jobId,
      serviceId: job.serviceId,
      region: job.region,
      clusterId: job.clusterId,
      status: job.status, // 'RUNNING' | 'SUCCEEDED' | 'FAILED'
      elapsedMs: (job.finishedAt || Date.now()) - job.startedAt,
      stages: job.stages,
      logLines: job.logLines.slice(-40),
      url: job.url || '',
      buildLogUrl: job.buildLogUrl || '',
      serviceAccount: job.serviceAccount || '',
      alloydbUsername: job.alloydbUsername || '',
      instanceUri: job.instanceUri || '',
      healthProbe: job.healthProbe || null,
      error: job.error || null,
    });
  });

  // 12. POST /api/project/:projectId/alloydb/dbaas/deploy-starter-cloudrun
  // Starts an async, live-streamed Cloud Run deployment (IAM -> Build -> Revision -> Traffic/Endpoint -> /health DB Probe)
  app.post('/api/project/:projectId/alloydb/dbaas/deploy-starter-cloudrun', async (req, res) => {
    const { projectId } = req.params;
    const {
      serviceId = '',
      region = 'us-west1',
      clusterRegion = '',
      cloudRunRegion = '',
      clusterId = '',
      instanceId = '',
      publicDnsName = '',
      database = 'postgres',
      allowUnauthenticated = true,
      runtime = 'PYTHON_315_FASTAPI', // 'PYTHON_315_FASTAPI' | 'PYTHON_314_FASTAPI' | 'NODE_24' | 'GO_125'
    } = req.body || {};

    const effectiveClusterRegion = String(clusterRegion || region || 'us-west1').trim();
    const effectiveCloudRunRegion = String(cloudRunRegion || region || effectiveClusterRegion).trim();

    const rtUpper = String(runtime || 'PYTHON_315_FASTAPI').toUpperCase();
    const cleanRuntime = ['PYTHON_315_FASTAPI', 'PYTHON_314_FASTAPI', 'NODE_24', 'GO_125'].includes(rtUpper)
      ? rtUpper
      : rtUpper === 'PYTHON_FASTAPI'
      ? 'PYTHON_315_FASTAPI'
      : rtUpper === 'GO_123'
      ? 'GO_125'
      : 'NODE_24';
    const isPythonRuntime = cleanRuntime === 'PYTHON_315_FASTAPI' || cleanRuntime === 'PYTHON_314_FASTAPI';
    const pythonVersionTag = cleanRuntime === 'PYTHON_314_FASTAPI' ? '3.14' : '3.15';
    const runtimeLabel = isPythonRuntime
      ? `Python ${pythonVersionTag} FastAPI + google-cloud-alloydb-connector`
      : cleanRuntime === 'GO_125'
      ? 'Go 1.25 + alloydbconn + pgx/v5'
      : 'Node.js 24 LTS Express + @google-cloud/alloydb-connector';

    const cleanSvc = String(serviceId || `${clusterId}-api`)
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48);
    if (!/^[a-z][a-z0-9-]{1,47}$/.test(cleanSvc)) {
      return res.status(400).json({ error: 'Invalid Cloud Run serviceId. Must start with a letter and use lowercase letters, digits, or hyphens.' });
    }
    if (!clusterId || !/^[a-z0-9-]+$/i.test(effectiveClusterRegion) || !/^[a-z0-9-]+$/i.test(effectiveCloudRunRegion)) {
      return res.status(400).json({ error: 'clusterId and valid clusterRegion / cloudRunRegion are required.' });
    }

    const { token } = await resolveRequestAuth(req);
    if (!token) return res.status(401).json({ error: 'Not authenticated.' });

    const jobId = `deploy-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const instanceUri = `projects/${projectId}/locations/${effectiveClusterRegion}/clusters/${clusterId}/instances/${instanceId || `${clusterId}-primary`}`;
    const job = {
      jobId,
      projectId,
      serviceId: cleanSvc,
      region: effectiveCloudRunRegion,
      clusterRegion: effectiveClusterRegion,
      clusterId,
      instanceUri,
      status: 'RUNNING',
      startedAt: Date.now(),
      finishedAt: null,
      url: '',
      buildLogUrl: '',
      serviceAccount: '',
      alloydbUsername: '',
      healthProbe: null,
      error: null,
      logLines: [],
      stages: [
        { id: 'IAM_WIRE', label: 'Pre-Wire IAM & AlloyDB User', status: 'in_progress', detail: 'Resolving Cloud Run runtime Service Account…' },
        { id: 'BUILD', label: 'Build Container Image (Cloud Build)', status: 'pending', detail: 'Waiting for IAM pre-wiring…' },
        { id: 'REVISION', label: 'Create Cloud Run Revision', status: 'pending', detail: 'Waiting for container image…' },
        { id: 'TRAFFIC', label: 'Route Traffic & Live Endpoint', status: 'pending', detail: 'Waiting for revision…' },
        { id: 'HEALTH_PROBE', label: 'Live /health PostgreSQL 18 Probe', status: 'pending', detail: 'Waiting for live URL…' },
      ],
    };

    const setStage = (id, status, detail) => {
      const st = job.stages.find((s) => s.id === id);
      if (st) {
        st.status = status;
        if (detail !== undefined) st.detail = detail;
      }
    };
    const pushLog = (line) => {
      const clean = String(line || '').replace(/\x1b\[[0-9;]*m/g, '').trim();
      if (!clean) return;
      job.logLines.push(clean);
      if (job.logLines.length > 120) job.logLines.shift();
      const buildUrlMatch = clean.match(/https:\/\/console\.cloud\.google\.com\/cloud-build\/builds[^\s)]+/i);
      if (buildUrlMatch) job.buildLogUrl = buildUrlMatch[0];
      if (/building using dockerfile|uploading|creating build|step #/i.test(clean)) {
        const b = job.stages.find((s) => s.id === 'BUILD');
        if (b && b.status !== 'done') setStage('BUILD', 'in_progress', clean.slice(0, 120));
      }
      if (/creating revision|deploying container|deploying\.\.\./i.test(clean)) {
        setStage('BUILD', 'done', 'Container image built & pushed to Artifact Registry');
        setStage('REVISION', 'in_progress', clean.slice(0, 120));
      }
      if (/routing traffic|setting iam policy/i.test(clean)) {
        setStage('BUILD', 'done', 'Container image built & pushed to Artifact Registry');
        setStage('REVISION', 'done', 'Cloud Run revision created');
        setStage('TRAFFIC', 'in_progress', clean.slice(0, 120));
      }
    };

    activeStarterDeployJobs.set(jobId, job);
    // Prune jobs older than 30 minutes
    for (const [k, v] of activeStarterDeployJobs.entries()) {
      if (Date.now() - v.startedAt > 30 * 60 * 1000) activeStarterDeployJobs.delete(k);
    }

    // Respond immediately so the frontend can display real-time stepped progress
    res.json({
      ok: true,
      jobId,
      serviceId: cleanSvc,
      region: effectiveCloudRunRegion,
      clusterRegion: effectiveClusterRegion,
      clusterId,
      status: job.status,
      stages: job.stages,
      message: `Started live Cloud Run deployment pipeline for "${cleanSvc}" (${effectiveCloudRunRegion})…`,
    });

    // Run real pipeline asynchronously
    (async () => {
      let tmpDir = '';
      try {
        const encProj = encodeURIComponent(projectId);
        const encReg = encodeURIComponent(effectiveClusterRegion);

        // Stage 1: IAM & AlloyDB Pre-Wiring
        const [projRes, saListRes] = await Promise.all([
          gcpFetch(
            `https://cloudresourcemanager.googleapis.com/v1/projects/${encProj}`,
            token,
            projectId,
            { timeout: 6000 }
          ).catch(() => null),
          gcpFetch(
            `https://iam.googleapis.com/v1/projects/${encProj}/serviceAccounts?pageSize=100`,
            token,
            projectId,
            { timeout: 8000 }
          ).catch(() => ({ accounts: [] })),
        ]);
        const enabledSas = (saListRes?.accounts || []).filter((a) => a?.email && !a.disabled);
        const dedicatedSaId = 'alloydb-cloudrun-sa';
        const dedicatedSaEmail = `${dedicatedSaId}@${projectId}.iam.gserviceaccount.com`;
        const defaultComputeSa = projRes?.projectNumber
          ? `${projRes.projectNumber}-compute@developer.gserviceaccount.com`
          : '';

        let saEmail = '';
        if (enabledSas.some((a) => a.email.toLowerCase() === dedicatedSaEmail.toLowerCase())) {
          saEmail = dedicatedSaEmail;
          pushLog(`[IAM] Using dedicated Cloud Run SA: ${saEmail}`);
        } else if (defaultComputeSa && enabledSas.some((a) => a.email.toLowerCase() === defaultComputeSa.toLowerCase())) {
          saEmail = defaultComputeSa;
          pushLog(`[IAM] Using default Compute Engine SA: ${saEmail}`);
        } else {
          // Default Compute SA does not exist in this project — provision a dedicated least-privilege SA
          pushLog(
            `[IAM] Default Compute SA not found in ${projectId} — creating dedicated least-privilege SA "${dedicatedSaEmail}"…`
          );
          try {
            const createdSa = await gcpFetch(
              `https://iam.googleapis.com/v1/projects/${encProj}/serviceAccounts`,
              token,
              projectId,
              {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: {
                  accountId: dedicatedSaId,
                  serviceAccount: {
                    displayName: 'AlloyDB Express Cloud Run Runtime SA',
                    description: 'Zero-Password IAM service account for Cloud Run services connecting to AlloyDB',
                  },
                },
                timeout: 10000,
              }
            );
            saEmail = createdSa?.email || dedicatedSaEmail;
            pushLog(`[IAM] Created dedicated SA ${saEmail} — waiting 3s for IAM propagation…`);
            await new Promise((r) => setTimeout(r, 3000));
          } catch (saErr) {
            const saMsg = saErr?.response?.data?.error?.message || saErr?.message || '';
            if (/already exists/i.test(saMsg)) {
              saEmail = dedicatedSaEmail;
              pushLog(`[IAM] Reusing existing dedicated SA ${saEmail}`);
            } else if (enabledSas.length > 0) {
              saEmail = enabledSas[0].email;
              pushLog(`[IAM WARN] Could not create dedicated SA (${saMsg}) — falling back to existing SA ${saEmail}`);
            } else {
              pushLog(`[IAM WARN] No enabled service accounts found (${saMsg})`);
            }
          }
        }
        const alloydbUsername = saEmail ? saEmail.replace(/\.gserviceaccount\.com$/i, '') : '';
        job.serviceAccount = saEmail;
        job.alloydbUsername = alloydbUsername;

        if (alloydbUsername) {
          pushLog(`[IAM] Checking AlloyDB IAM user ${alloydbUsername} on ${clusterId}…`);
          try {
            const usersRes = await gcpFetch(
              `https://alloydb.googleapis.com/v1beta/projects/${encProj}/locations/${encReg}/clusters/${encodeURIComponent(clusterId)}/users`,
              token,
              projectId,
              { timeout: 8000 }
            ).catch(() => ({ users: [] }));
            const alreadyRegistered = (usersRes?.users || []).some((u) => {
              const uid = String(u.name || '').split('/').pop() || '';
              return uid.toLowerCase() === alloydbUsername.toLowerCase();
            });
            if (alreadyRegistered) {
              pushLog(`[IAM] "${alloydbUsername}" is already registered on ${clusterId} — skipping create.`);
            } else {
              await gcpFetch(
                `https://alloydb.googleapis.com/v1beta/projects/${encProj}/locations/${encReg}/clusters/${encodeURIComponent(clusterId)}/users?userId=${encodeURIComponent(alloydbUsername)}`,
                token,
                projectId,
                {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: {
                    userType: 'ALLOYDB_IAM_USER',
                    databaseRoles: ['alloydbsuperuser', 'alloydbiamuser'],
                    keepExtraRoles: true,
                  },
                  timeout: 10000,
                }
              );
              pushLog(`[IAM] Registered ALLOYDB_IAM_USER "${alloydbUsername}" on ${clusterId}`);
            }
          } catch (uErr) {
            const m = uErr?.response?.data?.error?.message || uErr?.message || '';
            pushLog(`[IAM WARN] ${m}`);
          }

          try {
            const policy = await gcpFetch(
              `https://cloudresourcemanager.googleapis.com/v1/projects/${encProj}:getIamPolicy`,
              token,
              projectId,
              {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: { options: { requestedPolicyVersion: 3 } },
                timeout: 10000,
              }
            );
            const bindings = Array.isArray(policy?.bindings) ? [...policy.bindings] : [];
            const member = `serviceAccount:${saEmail}`;
            const requiredRoles = [
              'roles/alloydb.client',
              'roles/alloydb.databaseUser',
              'roles/serviceusage.serviceUsageConsumer',
            ];
            const addedRoles = [];
            for (const role of requiredRoles) {
              const existing = bindings.find((b) => b.role === role && !b.condition);
              if (!existing || !existing.members?.includes(member)) {
                if (existing) existing.members = Array.from(new Set([...(existing.members || []), member]));
                else bindings.push({ role, members: [member] });
                addedRoles.push(role);
              }
            }
            if (addedRoles.length > 0) {
              await gcpFetch(
                `https://cloudresourcemanager.googleapis.com/v1/projects/${encProj}:setIamPolicy`,
                token,
                projectId,
                {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: { policy: { ...policy, version: policy.version || 3, bindings } },
                  timeout: 12000,
                }
              );
              pushLog(`[IAM] Granted ${addedRoles.join(', ')} to ${member}`);
            } else {
              pushLog(`[IAM] Verified ${requiredRoles.join(' + ')} on ${member}`);
            }
          } catch (iamErr) {
            const detail = iamErr?.response?.data?.error?.message || iamErr?.message || 'skipped';
            pushLog(`[IAM WARN] Could not update roles/alloydb.client: ${detail}`);
          }
        }
        setStage('IAM_WIRE', 'done', saEmail ? `SA ${saEmail} ready with Zero-Password IAM` : 'IAM pre-check complete');

        // Stage 2–4: Generate real multi-runtime AlloyDB Connector source & run gcloud run deploy
        setStage('BUILD', 'in_progress', `Packaging ${runtimeLabel} source…`);
        tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cloudpulse-alloyrun-'));

        if (isPythonRuntime) {
          fs.writeFileSync(
            path.join(tmpDir, 'requirements.txt'),
            [
              'fastapi>=0.115',
              'uvicorn[standard]>=0.34',
              'SQLAlchemy>=2.0',
              'pg8000>=1.31',
              'google-cloud-alloydb-connector[pg8000]>=1.4',
            ].join('\n')
          );
          fs.writeFileSync(
            path.join(tmpDir, 'Dockerfile'),
            [
              `FROM python:${pythonVersionTag}-slim`,
              'WORKDIR /app',
              'COPY requirements.txt ./',
              'RUN pip install --no-cache-dir -r requirements.txt',
              'COPY main.py ./',
              'ENV PORT=8080',
              'EXPOSE 8080',
              'CMD ["sh", "-c", "uvicorn main:app --host 0.0.0.0 --port ${PORT:-8080}"]',
            ].join('\n')
          );
          fs.writeFileSync(
            path.join(tmpDir, 'main.py'),
            `import os
import time
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from google.cloud.alloydb.connector import Connector, IPTypes
import sqlalchemy

app = FastAPI(title="${cleanSvc}")
_connector = None
_engine = None

def get_engine():
    global _connector, _engine
    if _engine is None:
        _connector = Connector()
        def getconn():
            return _connector.connect(
                os.environ["ALLOYDB_INSTANCE_URI"],
                "pg8000",
                user=os.environ["ALLOYDB_IAM_USER"],
                db=os.environ.get("ALLOYDB_DB", "postgres"),
                enable_iam_auth=True,
                ip_type=IPTypes.PUBLIC,
            )
        _engine = sqlalchemy.create_engine("postgresql+pg8000://", creator=getconn, pool_size=5, max_overflow=2)
    return _engine

@app.get("/")
def root():
    return {
        "service": os.environ.get("K_SERVICE", "${cleanSvc}"),
        "revision": os.environ.get("K_REVISION", "local"),
        "runtime": "Python ${pythonVersionTag} FastAPI",
        "alloydbCluster": os.environ.get("ALLOYDB_CLUSTER"),
        "alloydbRegion": os.environ.get("ALLOYDB_REGION"),
        "alloydbDatabase": os.environ.get("ALLOYDB_DB", "postgres"),
        "authMode": "Zero-Password IAM (google-cloud-alloydb-connector)",
        "endpoints": ["/health", "/api/tables", "/api/items"],
    }

@app.get("/health")
def health():
    t0 = time.time()
    try:
        eng = get_engine()
        with eng.connect() as conn:
            row = conn.execute(sqlalchemy.text("SELECT now() AS db_time, current_database() AS db, current_user AS usr, version() AS pg_version;")).fetchone()
            return {
                "ok": True,
                "dbLatencyMs": round((time.time() - t0) * 1000),
                "db_time": str(row[0]),
                "db": row[1],
                "usr": row[2],
                "pg_version": row[3],
            }
    except Exception as exc:
        return JSONResponse(status_code=500, content={"ok": False, "dbLatencyMs": round((time.time() - t0) * 1000), "error": str(exc)})

@app.get("/api/tables")
def list_tables():
    try:
        eng = get_engine()
        with eng.connect() as conn:
            rows = conn.execute(sqlalchemy.text("SELECT table_schema, table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name LIMIT 50;")).fetchall()
            return {"ok": True, "tables": [{"table_schema": r[0], "table_name": r[1]} for r in rows]}
    except Exception as exc:
        return JSONResponse(status_code=500, content={"ok": False, "error": str(exc)})

@app.get("/api/items")
def get_items():
    try:
        eng = get_engine()
        with eng.begin() as conn:
            conn.execute(sqlalchemy.text("CREATE TABLE IF NOT EXISTS cloudpulse_serverless_items (id SERIAL PRIMARY KEY, title TEXT NOT NULL, created_at TIMESTAMPTZ DEFAULT now());"))
            rows = conn.execute(sqlalchemy.text("SELECT id, title, created_at FROM cloudpulse_serverless_items ORDER BY id DESC LIMIT 25;")).fetchall()
            return {"ok": True, "items": [{"id": r[0], "title": r[1], "created_at": str(r[2])} for r in rows]}
    except Exception as exc:
        return JSONResponse(status_code=500, content={"ok": False, "error": str(exc)})

@app.post("/api/items")
async def create_item(request: Request):
    try:
        body = await request.json() if await request.body() else {}
        title = str(body.get("title", "Hello from Python FastAPI + AlloyDB Express"))[:200]
        eng = get_engine()
        with eng.begin() as conn:
            conn.execute(sqlalchemy.text("CREATE TABLE IF NOT EXISTS cloudpulse_serverless_items (id SERIAL PRIMARY KEY, title TEXT NOT NULL, created_at TIMESTAMPTZ DEFAULT now());"))
            row = conn.execute(sqlalchemy.text("INSERT INTO cloudpulse_serverless_items (title) VALUES (:t) RETURNING id, title, created_at;"), {"t": title}).fetchone()
            return JSONResponse(status_code=201, content={"ok": True, "item": {"id": row[0], "title": row[1], "created_at": str(row[2])}})
    except Exception as exc:
        return JSONResponse(status_code=500, content={"ok": False, "error": str(exc)})
`
          );
        } else if (cleanRuntime === 'GO_125') {
          fs.writeFileSync(
            path.join(tmpDir, 'go.mod'),
            `module alloydb-starter\n\ngo 1.25\n\nrequire (\n\tcloud.google.com/go/alloydbconn v1.12.2\n\tgithub.com/jackc/pgx/v5 v5.7.1\n)\n`
          );
          fs.writeFileSync(
            path.join(tmpDir, 'Dockerfile'),
            [
              'FROM golang:1.25-alpine AS build',
              'WORKDIR /src',
              'COPY go.mod main.go ./',
              'RUN go mod tidy && CGO_ENABLED=0 go build -o /app/server main.go',
              'FROM gcr.io/distroless/static-debian12',
              'COPY --from=build /app/server /server',
              'ENV PORT=8080',
              'EXPOSE 8080',
              'ENTRYPOINT ["/server"]',
            ].join('\n')
          );
          fs.writeFileSync(
            path.join(tmpDir, 'main.go'),
            `package main

import (
	"context"
	"encoding/json"
	"fmt"
	"log"
	"net"
	"net/http"
	"os"
	"sync"
	"time"

	"cloud.google.com/go/alloydbconn"
	"github.com/jackc/pgx/v5/pgxpool"
)

var (
	poolMu sync.Mutex
	dbPool *pgxpool.Pool
)

func getPool(ctx context.Context) (*pgxpool.Pool, error) {
	poolMu.Lock()
	defer poolMu.Unlock()
	if dbPool != nil {
		return dbPool, nil
	}
	dialer, err := alloydbconn.NewDialer(ctx, alloydbconn.WithIAMAuthN())
	if err != nil {
		return nil, err
	}
	dbName := os.Getenv("ALLOYDB_DB")
	if dbName == "" {
		dbName = "postgres"
	}
	dsn := fmt.Sprintf("user=%s dbname=%s sslmode=disable", os.Getenv("ALLOYDB_IAM_USER"), dbName)
	cfg, err := pgxpool.ParseConfig(dsn)
	if err != nil {
		return nil, err
	}
	instURI := os.Getenv("ALLOYDB_INSTANCE_URI")
	cfg.ConnConfig.DialFunc = func(ctx context.Context, _ string, _ string) (net.Conn, error) {
		return dialer.Dial(ctx, instURI, alloydbconn.WithPublicIP())
	}
	p, err := pgxpool.NewWithConfig(ctx, cfg)
	if err != nil {
		return nil, err
	}
	dbPool = p
	return dbPool, nil
}

func writeJSON(w http.ResponseWriter, code int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(code)
	_ = json.NewEncoder(w).Encode(v)
}

func main() {
	http.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, 200, map[string]any{
			"service":         os.Getenv("K_SERVICE"),
			"revision":        os.Getenv("K_REVISION"),
			"runtime":         "Go 1.23 (alloydbconn + pgx/v5)",
			"alloydbCluster":  os.Getenv("ALLOYDB_CLUSTER"),
			"alloydbRegion":   os.Getenv("ALLOYDB_REGION"),
			"alloydbDatabase": os.Getenv("ALLOYDB_DB"),
			"endpoints":       []string{"/health", "/api/tables", "/api/items"},
		})
	})
	http.HandleFunc("/health", func(w http.ResponseWriter, r *http.Request) {
		t0 := time.Now()
		p, err := getPool(r.Context())
		if err != nil {
			writeJSON(w, 500, map[string]any{"ok": false, "dbLatencyMs": time.Since(t0).Milliseconds(), "error": err.Error()})
			return
		}
		var dbTime time.Time
		var db, usr, ver string
		if err := p.QueryRow(r.Context(), "SELECT now(), current_database(), current_user, version();").Scan(&dbTime, &db, &usr, &ver); err != nil {
			writeJSON(w, 500, map[string]any{"ok": false, "dbLatencyMs": time.Since(t0).Milliseconds(), "error": err.Error()})
			return
		}
		writeJSON(w, 200, map[string]any{"ok": true, "dbLatencyMs": time.Since(t0).Milliseconds(), "db_time": dbTime.Format(time.RFC3339), "db": db, "usr": usr, "pg_version": ver})
	})
	http.HandleFunc("/api/tables", func(w http.ResponseWriter, r *http.Request) {
		p, err := getPool(r.Context())
		if err != nil {
			writeJSON(w, 500, map[string]any{"ok": false, "error": err.Error()})
			return
		}
		rows, err := p.Query(r.Context(), "SELECT table_schema, table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name LIMIT 50;")
		if err != nil {
			writeJSON(w, 500, map[string]any{"ok": false, "error": err.Error()})
			return
		}
		defer rows.Close()
		out := []map[string]string{}
		for rows.Next() {
			var s, n string
			_ = rows.Scan(&s, &n)
			out = append(out, map[string]string{"table_schema": s, "table_name": n})
		}
		writeJSON(w, 200, map[string]any{"ok": true, "tables": out})
	})
	http.HandleFunc("/api/items", func(w http.ResponseWriter, r *http.Request) {
		p, err := getPool(r.Context())
		if err != nil {
			writeJSON(w, 500, map[string]any{"ok": false, "error": err.Error()})
			return
		}
		_, _ = p.Exec(r.Context(), "CREATE TABLE IF NOT EXISTS cloudpulse_serverless_items (id SERIAL PRIMARY KEY, title TEXT NOT NULL, created_at TIMESTAMPTZ DEFAULT now());")
		if r.Method == http.MethodPost {
			var body map[string]any
			_ = json.NewDecoder(r.Body).Decode(&body)
			title, _ := body["title"].(string)
			if title == "" {
				title = "Hello from Go 1.23 + AlloyDB Express"
			}
			var id int
			var created time.Time
			if err := p.QueryRow(r.Context(), "INSERT INTO cloudpulse_serverless_items (title) VALUES ($1) RETURNING id, created_at;", title).Scan(&id, &created); err != nil {
				writeJSON(w, 500, map[string]any{"ok": false, "error": err.Error()})
				return
			}
			writeJSON(w, 201, map[string]any{"ok": true, "item": map[string]any{"id": id, "title": title, "created_at": created.Format(time.RFC3339)}})
			return
		}
		rows, err := p.Query(r.Context(), "SELECT id, title, created_at FROM cloudpulse_serverless_items ORDER BY id DESC LIMIT 25;")
		if err != nil {
			writeJSON(w, 500, map[string]any{"ok": false, "error": err.Error()})
			return
		}
		defer rows.Close()
		items := []map[string]any{}
		for rows.Next() {
			var id int
			var title string
			var created time.Time
			_ = rows.Scan(&id, &title, &created)
			items = append(items, map[string]any{"id": id, "title": title, "created_at": created.Format(time.RFC3339)})
		}
		writeJSON(w, 200, map[string]any{"ok": true, "items": items})
	})
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}
	log.Printf("AlloyDB Express Go API listening on :%s", port)
	log.Fatal(http.ListenAndServe(":"+port, nil))
}
`
          );
        } else {
          fs.writeFileSync(
            path.join(tmpDir, 'package.json'),
            JSON.stringify(
              {
                name: cleanSvc,
                version: '1.0.0',
                type: 'module',
                scripts: { start: 'node server.js' },
                dependencies: {
                  '@google-cloud/alloydb-connector': '^1.1.0',
                  express: '^4.21.2',
                  pg: '^8.13.1',
                },
              },
              null,
              2
            )
          );
          fs.writeFileSync(
            path.join(tmpDir, 'Dockerfile'),
            [
              'FROM node:24-slim',
              'WORKDIR /app',
              'COPY package.json ./',
              'RUN npm install --omit=dev',
              'COPY server.js ./',
              'ENV PORT=8080',
              'EXPOSE 8080',
              'CMD ["node", "server.js"]',
            ].join('\n')
          );
          fs.writeFileSync(
            path.join(tmpDir, 'server.js'),
            `import express from 'express';
import pg from 'pg';
import { Connector, AuthTypes, IpAddressTypes } from '@google-cloud/alloydb-connector';

const app = express();
app.use(express.json());

let poolPromise = null;
async function getPool() {
  if (!poolPromise) {
    poolPromise = (async () => {
      const connector = new Connector();
      const clientOpts = await connector.getOptions({
        instanceConnectionName: process.env.ALLOYDB_INSTANCE_URI,
        ipType: IpAddressTypes.PUBLIC,
        authType: AuthTypes.IAM,
      });
      return new pg.Pool({
        ...clientOpts,
        user: process.env.ALLOYDB_IAM_USER,
        database: process.env.ALLOYDB_DB || 'postgres',
        max: 5,
      });
    })();
  }
  return poolPromise;
}

app.get('/', (req, res) => {
  res.json({
    service: process.env.K_SERVICE || '${cleanSvc}',
    revision: process.env.K_REVISION || 'local',
    runtime: 'Node.js 22 Express',
    alloydbCluster: process.env.ALLOYDB_CLUSTER,
    alloydbRegion: process.env.ALLOYDB_REGION,
    alloydbDatabase: process.env.ALLOYDB_DB || 'postgres',
    authMode: 'Zero-Password IAM (@google-cloud/alloydb-connector)',
    endpoints: ['/health', '/api/tables', '/api/items'],
  });
});

app.get('/health', async (req, res) => {
  const t0 = Date.now();
  try {
    const pool = await getPool();
    const { rows } = await pool.query('SELECT now() AS db_time, current_database() AS db, current_user AS usr, version() AS pg_version;');
    res.json({ ok: true, dbLatencyMs: Date.now() - t0, ...rows[0] });
  } catch (err) {
    res.status(500).json({ ok: false, dbLatencyMs: Date.now() - t0, error: err.message });
  }
});

app.get('/api/tables', async (req, res) => {
  try {
    const pool = await getPool();
    const { rows } = await pool.query(
      "SELECT table_schema, table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name LIMIT 50;"
    );
    res.json({ ok: true, tables: rows });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.get('/api/items', async (req, res) => {
  try {
    const pool = await getPool();
    await pool.query('CREATE TABLE IF NOT EXISTS cloudpulse_serverless_items (id SERIAL PRIMARY KEY, title TEXT NOT NULL, created_at TIMESTAMPTZ DEFAULT now());');
    const { rows } = await pool.query('SELECT * FROM cloudpulse_serverless_items ORDER BY id DESC LIMIT 25;');
    res.json({ ok: true, items: rows });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.post('/api/items', async (req, res) => {
  try {
    const title = String(req.body?.title || 'Hello from Cloud Run + AlloyDB Express').slice(0, 200);
    const pool = await getPool();
    await pool.query('CREATE TABLE IF NOT EXISTS cloudpulse_serverless_items (id SERIAL PRIMARY KEY, title TEXT NOT NULL, created_at TIMESTAMPTZ DEFAULT now());');
    const { rows } = await pool.query('INSERT INTO cloudpulse_serverless_items (title) VALUES ($1) RETURNING *;', [title]);
    res.status(201).json({ ok: true, item: rows[0] });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

const port = Number(process.env.PORT || 8080);
app.listen(port, '0.0.0.0', () => console.log('AlloyDB Express Cloud Run API listening on port', port));
`
          );
        }

        const cleanDns = String(publicDnsName || '').replace(/\.$/, '');
        const envPairs = [
          `ALLOYDB_INSTANCE_URI=${instanceUri}`,
          `ALLOYDB_CLUSTER=${clusterId}`,
          `ALLOYDB_REGION=${effectiveClusterRegion}`,
          `ALLOYDB_DB=${database || 'postgres'}`,
          `ALLOYDB_IAM_USER=${alloydbUsername}`,
          `ALLOYDB_AUTH_MODE=IAM_TOKEN`,
          ...(cleanDns ? [`ALLOYDB_PUBLIC_DNS=${cleanDns}`] : []),
        ];

        const gcloudArgs = [
          'run',
          'deploy',
          cleanSvc,
          `--source=${tmpDir}`,
          `--region=${effectiveCloudRunRegion}`,
          `--project=${projectId}`,
          ...(saEmail ? [`--service-account=${saEmail}`] : []),
          `--set-env-vars=${envPairs.join(',')}`,
          allowUnauthenticated ? '--allow-unauthenticated' : '--no-allow-unauthenticated',
          '--quiet',
          '--format=json',
        ];

        const runGcloudDeployOnce = () =>
          new Promise((resolve, reject) => {
            const chunks = [];
            const errLines = [];
            const proc = spawn('gcloud', gcloudArgs, {
              stdio: ['ignore', 'pipe', 'pipe'],
              env: { ...process.env, CLOUDSDK_BILLING_QUOTA_PROJECT: projectId },
            });
            const timer = setTimeout(() => {
              try { proc.kill('SIGTERM'); } catch { /* ignore */ }
              reject(new Error('gcloud run deploy timed out after 5 minutes.'));
            }, 300000);
            proc.stdout?.on('data', (chunk) => {
              chunks.push(String(chunk));
            });
            proc.stderr?.on('data', (chunk) => {
              String(chunk)
                .split(/\r?\n/)
                .forEach((l) => {
                  if (l.trim()) errLines.push(l);
                  pushLog(l);
                });
            });
            proc.once('error', (e) => {
              clearTimeout(timer);
              reject(e);
            });
            proc.once('close', (code) => {
              clearTimeout(timer);
              resolve({ exitCode: code ?? 1, stdout: chunks.join(''), errText: errLines.join('\n') });
            });
          });

        pushLog(`[DEPLOY] gcloud ${gcloudArgs.slice(0, saEmail ? 7 : 6).join(' ')} …`);
        let deployAttempt = await runGcloudDeployOnce();
        if (
          deployAttempt.exitCode !== 0 &&
          /(status['":\s]+503|UNAVAILABLE|currently unavailable)/i.test(deployAttempt.errText)
        ) {
          pushLog('[DEPLOY] Transient Cloud Run 503 UNAVAILABLE detected — retrying once in 5s…');
          await new Promise((r) => setTimeout(r, 5000));
          deployAttempt = await runGcloudDeployOnce();
        }
        const exitCode = deployAttempt.exitCode;
        const stdoutChunks = [deployAttempt.stdout];

        if (exitCode !== 0) {
          const errLine =
            [...job.logLines].reverse().find((l) => /^ERROR:|"message":/i.test(l)) ||
            job.logLines.filter((l) => !/^[\s{}\[\]>]+$/.test(l)).slice(-2).join(' | ');
          throw new Error(errLine || `gcloud run deploy exited with code ${exitCode}`);
        }

        let deployed = null;
        try {
          deployed = JSON.parse(stdoutChunks.join('').trim() || '{}');
        } catch {
          deployed = null;
        }
        const serviceUrl = deployed?.status?.url || '';
        job.url = serviceUrl;
        setStage('BUILD', 'done', 'Container image built & pushed');
        setStage('REVISION', 'done', deployed?.status?.latestReadyRevisionName || 'New Cloud Run revision ready');
        setStage('TRAFFIC', 'done', serviceUrl || `100% traffic routed to "${cleanSvc}"`);

        // Stage 5: Live /health PostgreSQL 18 Probe (with automatic GCP IAM propagation retry up to 60s)
        if (serviceUrl && allowUnauthenticated) {
          const maxAttempts = 5;
          let finalProbe = null;
          for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
            setStage(
              'HEALTH_PROBE',
              'in_progress',
              attempt === 1
                ? `Probing GET ${serviceUrl}/health…`
                : `Waiting for GCP IAM propagation (attempt ${attempt}/${maxAttempts})…`
            );
            const t0 = Date.now();
            try {
              const pRes = await axios.get(`${serviceUrl}/health`, { timeout: 15000, validateStatus: () => true });
              const errStr = typeof pRes.data === 'object' ? String(pRes.data?.error || '') : String(pRes.data || '');
              const ok = pRes.status >= 200 && pRes.status < 400;
              finalProbe = {
                ok,
                status: pRes.status,
                rttMs: Date.now() - t0,
                body: pRes.data,
              };
              if (ok) {
                pushLog(`[PROBE] GET /health -> HTTP ${pRes.status} (DB RTT ${pRes.data?.dbLatencyMs ?? '?'}ms, user=${pRes.data?.usr || alloydbUsername})`);
                break;
              }
              const isIamPropagating = /(AlloyDB IAM user authentication failed|alloydb\.users\.login|28000)/i.test(errStr);
              if (isIamPropagating && attempt < maxAttempts) {
                pushLog(`[PROBE] GCP IAM policy (roles/alloydb.databaseUser) still propagating — retrying in 15s (${attempt}/${maxAttempts - 1})…`);
                setStage(
                  'HEALTH_PROBE',
                  'in_progress',
                  `IAM policy propagating to AlloyDB (normal 30–60s GCP delay) — retry ${attempt}/${maxAttempts - 1} in 15s…`
                );
                await new Promise((r) => setTimeout(r, 15000));
                continue;
              }
              break;
            } catch (pErr) {
              finalProbe = { ok: false, status: 0, rttMs: Date.now() - t0, body: { error: pErr?.message || 'Health probe timed out' } };
              if (attempt < maxAttempts) {
                pushLog(`[PROBE] Health probe error (${pErr?.message}) — retrying in 10s…`);
                await new Promise((r) => setTimeout(r, 10000));
                continue;
              }
              break;
            }
          }
          job.healthProbe = finalProbe;
          setStage(
            'HEALTH_PROBE',
            finalProbe?.ok ? 'done' : 'warn',
            finalProbe?.ok
              ? `HTTP ${finalProbe.status} · DB RTT ${finalProbe.body?.dbLatencyMs ?? '?'}ms (${finalProbe.body?.usr || alloydbUsername})`
              : `HTTP ${finalProbe?.status || 'ERR'}: ${finalProbe?.body?.error || 'IAM still propagating — retry GET /health in ~30s'}`
          );
        } else {
          setStage('HEALTH_PROBE', 'done', 'Private service deployed (authenticated access required)');
        }

        recordFlightEvent(projectId, {
          action: 'ALLOYDB_CLOUD_RUN_STARTER_DEPLOYED',
          resourceType: 'CLOUD_RUN_SERVICE',
          resourceName: cleanSvc,
          region: effectiveCloudRunRegion,
          summary: `Deployed pre-wired AlloyDB Express API "${cleanSvc}" to Cloud Run (${effectiveCloudRunRegion})`,
        });
        job.status = 'SUCCEEDED';
        job.finishedAt = Date.now();
      } catch (err) {
        const msg = String(err?.message || 'Cloud Run starter deployment failed.').slice(0, 1200);
        job.error = msg;
        job.status = 'FAILED';
        job.finishedAt = Date.now();
        const active = job.stages.find((s) => s.status === 'in_progress') || job.stages[1];
        if (active) active.status = 'failed';
        if (active) active.detail = msg.slice(0, 140);
        pushLog(`[ERROR] ${msg}`);
      } finally {
        if (tmpDir) {
          try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch { /* ignore */ }
        }
      }
    })();
  });

  // =========================================================================
  // BIGQUERY <-> ALLOYDB EXPRESS LIVE BI-DIRECTIONAL BRIDGE
  // =========================================================================

  // 13. GET /api/project/:projectId/alloydb/dbaas/bigquery-bridge/inventory
  // Lists live BigQuery datasets, tables, and external connections (for EXTERNAL_QUERY)
  app.get('/api/project/:projectId/alloydb/dbaas/bigquery-bridge/inventory', async (req, res) => {
    const { projectId } = req.params;
    try {
      const { token } = await resolveRequestAuth(req);
      if (!token) return res.status(401).json({ error: 'Not authenticated.' });
      const encProj = encodeURIComponent(projectId);

      const dsRes = await gcpFetch(
        `https://bigquery.googleapis.com/bigquery/v2/projects/${encProj}/datasets?maxResults=50`,
        token,
        projectId,
        { timeout: 10000 }
      ).catch((e) => ({ datasets: [], _err: e?.response?.data?.error?.message || e?.message }));

      const rawDatasets = Array.isArray(dsRes?.datasets) ? dsRes.datasets : [];
      const datasets = await Promise.all(
        rawDatasets.slice(0, 12).map(async (d) => {
          const datasetId = d.datasetReference?.datasetId || '';
          const location = d.location || 'US';
          const tblRes = await gcpFetch(
            `https://bigquery.googleapis.com/bigquery/v2/projects/${encProj}/datasets/${encodeURIComponent(datasetId)}/tables?maxResults=50`,
            token,
            projectId,
            { timeout: 8000 }
          ).catch(() => ({ tables: [] }));
          const tables = (tblRes?.tables || []).map((t) => ({
            tableId: t.tableReference?.tableId || '',
            type: t.type || 'TABLE',
          })).filter((t) => t.tableId);
          return { datasetId, location, tables };
        })
      );

      // Discover live BigQuery external connections across common regions
      const connLocations = ['us', 'eu', 'us-west1', 'us-central1', 'europe-west1'];
      const connResults = await Promise.all(
        connLocations.map(async (loc) => {
          const cRes = await gcpFetch(
            `https://bigqueryconnection.googleapis.com/v1/projects/${encProj}/locations/${encodeURIComponent(loc)}/connections?pageSize=25`,
            token,
            projectId,
            { timeout: 6000 }
          ).catch(() => ({ connections: [] }));
          return (cRes?.connections || []).map((c) => {
            const parts = String(c.name || '').split('/');
            return {
              name: c.name,
              connectionId: parts[parts.length - 1] || '',
              location: loc,
              friendlyName: c.friendlyName || '',
              type: c.cloudSql
                ? 'CLOUD_SQL'
                : c.cloudSpanner
                ? 'CLOUD_SPANNER'
                : c.cloudResource
                ? 'CLOUD_RESOURCE'
                : c.spark
                ? 'SPARK'
                : 'EXTERNAL',
            };
          });
        })
      );
      const connections = connResults.flat().filter((c) => c.connectionId);

      return res.json({
        ok: true,
        projectId,
        datasets,
        connections,
        apiError: dsRes?._err || '',
      });
    } catch (err) {
      return res.status(err.statusCode || 500).json({
        ok: false,
        error: err?.response?.data?.error?.message || err?.message || 'Failed to inspect BigQuery inventory.',
      });
    }
  });

  // 14. POST /api/project/:projectId/alloydb/dbaas/bigquery-bridge/alloydb-to-bq
  // Streams live rows from AlloyDB Express (NDJSON) -> BigQuery Load Job (autodetect)
  app.post('/api/project/:projectId/alloydb/dbaas/bigquery-bridge/alloydb-to-bq', async (req, res) => {
    const { projectId } = req.params;
    const {
      connection = {},
      sourceTable = '',
      customSql = '',
      targetDataset = '',
      targetTable = '',
      location = 'US',
      writeDisposition = 'WRITE_TRUNCATE',
      maxRows = 5000,
    } = req.body || {};

    const cleanDs = String(targetDataset || '').trim();
    const cleanTbl = String(targetTable || '').trim();
    if (!/^[a-zA-Z_][a-zA-Z0-9_]{0,127}$/.test(cleanDs) || !/^[a-zA-Z_][a-zA-Z0-9_]{0,127}$/.test(cleanTbl)) {
      return res.status(400).json({ error: 'Valid BigQuery targetDataset and targetTable names are required (letters, numbers, underscores).' });
    }
    const cleanDisp = writeDisposition === 'WRITE_APPEND' ? 'WRITE_APPEND' : 'WRITE_TRUNCATE';
    const limitRows = Math.max(1, Math.min(Number(maxRows) || 5000, 10000));

    let innerSelect = '';
    if (String(customSql || '').trim()) {
      const q = String(customSql).trim().replace(/;+\s*$/, '');
      if (!/^(SELECT|WITH)\b/i.test(q) || /;/.test(q)) {
        return res.status(400).json({ error: 'Custom SQL must be a single read-only SELECT or WITH statement.' });
      }
      innerSelect = `SELECT * FROM (${q}) AS _cp_src LIMIT ${limitRows}`;
    } else if (String(sourceTable || '').trim()) {
      const parts = String(sourceTable).trim().split('.');
      const schema = parts.length === 2 ? parts[0] : 'public';
      const tbl = parts.length === 2 ? parts[1] : parts[0];
      if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(schema) || !/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(tbl)) {
        return res.status(400).json({ error: 'Invalid AlloyDB sourceTable identifier.' });
      }
      innerSelect = `SELECT * FROM "${schema}"."${tbl}" LIMIT ${limitRows}`;
    } else {
      return res.status(400).json({ error: 'Provide either sourceTable or a customSql SELECT query.' });
    }

    const t0 = Date.now();
    try {
      const { token } = await resolveRequestAuth(req);
      if (!token) return res.status(401).json({ error: 'Not authenticated.' });
      const env = await resolvePsqlEnv(req, projectId, connection);

      // Step 1: Stream live NDJSON rows from AlloyDB Express
      const ndjsonSql = `SELECT row_to_json(t)::text FROM (${innerSelect}) AS t;`;
      const { stdout } = await execFileAsync(
        '/usr/bin/psql',
        ['-w', '-v', 'ON_ERROR_STOP=1', '-P', 'pager=off', '-A', '-t', '-c', ndjsonSql],
        { timeout: 30000, maxBuffer: 25 * 1024 * 1024, env }
      );
      const lines = String(stdout || '')
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter((l) => l.startsWith('{'));
      if (lines.length === 0) {
        return res.status(400).json({ error: 'AlloyDB query returned 0 rows — nothing to load into BigQuery.' });
      }
      const ndjsonPayload = `${lines.join('\n')}\n`;

      // Step 2: Ensure target BigQuery dataset exists
      const encProj = encodeURIComponent(projectId);
      const dsCheck = await gcpFetch(
        `https://bigquery.googleapis.com/bigquery/v2/projects/${encProj}/datasets/${encodeURIComponent(cleanDs)}`,
        token,
        projectId,
        { timeout: 8000 }
      ).catch(() => null);
      let effectiveLoc = dsCheck?.location || String(location || 'US').trim() || 'US';
      if (!dsCheck) {
        await gcpFetch(
          `https://bigquery.googleapis.com/bigquery/v2/projects/${encProj}/datasets`,
          token,
          projectId,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: {
              datasetReference: { projectId, datasetId: cleanDs },
              location: effectiveLoc,
              description: 'Created by CloudPulse AlloyDB Express -> BigQuery Bridge',
            },
            timeout: 10000,
          }
        );
      }

      // Step 3: Multipart BigQuery Load Job (NEWLINE_DELIMITED_JSON + autodetect)
      const boundary = `cloudpulse_bq_${Date.now()}`;
      const jobMeta = {
        configuration: {
          load: {
            destinationTable: { projectId, datasetId: cleanDs, tableId: cleanTbl },
            sourceFormat: 'NEWLINE_DELIMITED_JSON',
            autodetect: true,
            writeDisposition: cleanDisp,
            createDisposition: 'CREATE_IF_NEEDED',
          },
        },
        jobReference: { projectId, location: effectiveLoc },
      };
      const multipartBody = [
        `--${boundary}`,
        'Content-Type: application/json; charset=UTF-8',
        '',
        JSON.stringify(jobMeta),
        `--${boundary}`,
        'Content-Type: application/octet-stream',
        '',
        ndjsonPayload,
        `--${boundary}--`,
        '',
      ].join('\r\n');

      const uploadRes = await axios.post(
        `https://bigquery.googleapis.com/upload/bigquery/v2/projects/${encProj}/jobs?uploadType=multipart`,
        multipartBody,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': `multipart/related; boundary=${boundary}`,
            'X-Goog-User-Project': projectId,
          },
          timeout: 60000,
          maxBodyLength: 30 * 1024 * 1024,
        }
      );

      let bqJob = uploadRes.data;
      const jobId = bqJob?.jobReference?.jobId || '';
      const jobLoc = bqJob?.jobReference?.location || effectiveLoc;

      // Poll BigQuery Load Job until DONE
      if (jobId && bqJob?.status?.state !== 'DONE') {
        const deadline = Date.now() + 45000;
        while (Date.now() < deadline) {
          await new Promise((r) => setTimeout(r, 1200));
          const polled = await gcpFetch(
            `https://bigquery.googleapis.com/bigquery/v2/projects/${encProj}/jobs/${encodeURIComponent(jobId)}?location=${encodeURIComponent(jobLoc)}`,
            token,
            projectId,
            { timeout: 10000 }
          ).catch(() => null);
          if (polled?.status?.state === 'DONE') {
            bqJob = polled;
            break;
          }
        }
      }

      if (bqJob?.status?.errorResult?.message) {
        throw new Error(`BigQuery Load Job failed: ${bqJob.status.errorResult.message}`);
      }

      const previewSql = `SELECT * FROM \`${projectId}.${cleanDs}.${cleanTbl}\` LIMIT 100;`;
      recordFlightEvent(projectId, {
        action: 'ALLOYDB_TO_BIGQUERY_SYNC',
        resourceType: 'BIGQUERY_TABLE',
        resourceName: `${cleanDs}.${cleanTbl}`,
        region: jobLoc,
        summary: `Synced ${lines.length} rows from AlloyDB Express -> BigQuery ${cleanDs}.${cleanTbl}`,
      });

      return res.json({
        ok: true,
        rowCount: lines.length,
        datasetId: cleanDs,
        tableId: cleanTbl,
        location: jobLoc,
        jobId,
        writeDisposition: cleanDisp,
        previewSql,
        durationMs: Date.now() - t0,
        message: `Loaded ${lines.length} live rows from AlloyDB Express into BigQuery \`${projectId}.${cleanDs}.${cleanTbl}\`.`,
      });
    } catch (err) {
      return res.status(err.statusCode || 400).json({
        ok: false,
        error: err?.response?.data?.error?.message || err?.stderr || err?.message || 'AlloyDB -> BigQuery sync failed.',
      });
    }
  });

  // 15. POST /api/project/:projectId/alloydb/dbaas/bigquery-bridge/bq-to-alloydb
  // Executes live BigQuery SQL -> auto-creates PG 18 table -> bulk-inserts into AlloyDB Express
  app.post('/api/project/:projectId/alloydb/dbaas/bigquery-bridge/bq-to-alloydb', async (req, res) => {
    const { projectId } = req.params;
    const {
      connection = {},
      bqSql = '',
      targetSchema = 'public',
      targetTable = '',
      truncateFirst = true,
      maxRows = 1000,
    } = req.body || {};

    const cleanSchema = String(targetSchema || 'public').trim();
    const cleanTbl = String(targetTable || '').trim();
    const cleanSql = String(bqSql || '').trim();
    if (!cleanSql) {
      return res.status(400).json({ error: 'BigQuery SQL query is required.' });
    }
    if (!/^[a-zA-Z_][a-zA-Z0-9_]{0,62}$/.test(cleanSchema) || !/^[a-zA-Z_][a-zA-Z0-9_]{0,62}$/.test(cleanTbl)) {
      return res.status(400).json({ error: 'Valid PostgreSQL targetSchema and targetTable names are required.' });
    }

    const limitRows = Math.max(1, Math.min(Number(maxRows) || 1000, 2000));
    const t0 = Date.now();

    try {
      const { token } = await resolveRequestAuth(req);
      if (!token) return res.status(401).json({ error: 'Not authenticated.' });
      const env = await resolvePsqlEnv(req, projectId, connection);
      const encProj = encodeURIComponent(projectId);

      // Step 1: Run live BigQuery query
      const bqRes = await gcpFetch(
        `https://bigquery.googleapis.com/bigquery/v2/projects/${encProj}/queries`,
        token,
        projectId,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: {
            query: cleanSql,
            useLegacySql: false,
            maxResults: limitRows,
            timeoutMs: 30000,
          },
          timeout: 35000,
        }
      );

      const fields = Array.isArray(bqRes?.schema?.fields) ? bqRes.schema.fields : [];
      const rows = Array.isArray(bqRes?.rows) ? bqRes.rows : [];
      if (fields.length === 0) {
        return res.status(400).json({ error: 'BigQuery query returned no schema columns.' });
      }

      const mapBqToPg = (f) => {
        if (f.mode === 'REPEATED') return 'JSONB';
        const t = String(f.type || 'STRING').toUpperCase();
        if (t === 'INTEGER' || t === 'INT64') return 'BIGINT';
        if (t === 'FLOAT' || t === 'FLOAT64') return 'DOUBLE PRECISION';
        if (t === 'NUMERIC' || t === 'BIGNUMERIC') return 'NUMERIC';
        if (t === 'BOOLEAN' || t === 'BOOL') return 'BOOLEAN';
        if (t === 'TIMESTAMP') return 'TIMESTAMPTZ';
        if (t === 'DATE') return 'DATE';
        if (t === 'JSON' || t === 'RECORD' || t === 'STRUCT') return 'JSONB';
        return 'TEXT';
      };

      const colMeta = fields.map((f, idx) => ({
        name: String(f.name || `col_${idx}`).replace(/[^a-zA-Z0-9_]/g, '_').toLowerCase(),
        pgType: mapBqToPg(f),
        bqType: String(f.type || 'STRING').toUpperCase(),
        repeated: f.mode === 'REPEATED',
      }));

      const colDefs = colMeta.map((c) => `"${c.name}" ${c.pgType}`).join(', ');
      const colNames = colMeta.map((c) => `"${c.name}"`).join(', ');
      const fqTable = `"${cleanSchema}"."${cleanTbl}"`;

      const sqlLit = (val, meta) => {
        if (val === null || val === undefined) return 'NULL';
        if (meta.repeated || meta.pgType === 'JSONB') {
          const jsonStr = typeof val === 'string' ? val : JSON.stringify(val);
          return `'${jsonStr.replace(/'/g, "''")}'::jsonb`;
        }
        if (meta.pgType === 'BIGINT' || meta.pgType === 'DOUBLE PRECISION' || meta.pgType === 'NUMERIC') {
          const num = Number(val);
          return Number.isFinite(num) ? String(num) : 'NULL';
        }
        if (meta.pgType === 'BOOLEAN') {
          return String(val).toLowerCase() === 'true' ? 'TRUE' : 'FALSE';
        }
        if (meta.pgType === 'TIMESTAMPTZ') {
          const sec = Number(val);
          if (Number.isFinite(sec)) return `to_timestamp(${sec})`;
          return `'${String(val).replace(/'/g, "''")}'::timestamptz`;
        }
        return `'${String(val).replace(/'/g, "''")}'`;
      };

      const stmts = [
        'BEGIN;',
        `CREATE TABLE IF NOT EXISTS ${fqTable} (${colDefs});`,
        ...(truncateFirst ? [`TRUNCATE TABLE ${fqTable};`] : []),
      ];

      // Batch INSERTs in chunks of 100 rows
      for (let i = 0; i < rows.length; i += 100) {
        const chunk = rows.slice(i, i + 100);
        const valueTuples = chunk.map((r) => {
          const cells = Array.isArray(r.f) ? r.f : [];
          const vals = colMeta.map((m, ci) => {
            const rawV = cells[ci]?.v;
            const unwrapped = m.repeated && Array.isArray(rawV) ? rawV.map((x) => x?.v ?? x) : rawV;
            return sqlLit(unwrapped, m);
          });
          return `(${vals.join(', ')})`;
        });
        stmts.push(`INSERT INTO ${fqTable} (${colNames}) VALUES ${valueTuples.join(', ')};`);
      }
      stmts.push('COMMIT;');

      // Execute via psql stdin to avoid command-line length limits
      const sqlScript = stmts.join('\n');
      await new Promise((resolve, reject) => {
        const proc = spawn('/usr/bin/psql', ['-w', '-v', 'ON_ERROR_STOP=1', '-P', 'pager=off'], {
          stdio: ['pipe', 'pipe', 'pipe'],
          env,
        });
        let stderrText = '';
        const timer = setTimeout(() => {
          try { proc.kill('SIGTERM'); } catch { /* ignore */ }
          reject(new Error('PostgreSQL bulk load timed out after 30s.'));
        }, 30000);
        proc.stderr?.on('data', (c) => { stderrText += String(c); });
        proc.once('error', (e) => { clearTimeout(timer); reject(e); });
        proc.once('close', (code) => {
          clearTimeout(timer);
          if (code === 0) resolve();
          else reject(new Error(stderrText.trim() || `psql exited with code ${code}`));
        });
        proc.stdin.write(sqlScript);
        proc.stdin.end();
      });

      const previewSql = `SELECT * FROM ${fqTable} LIMIT 100;`;
      recordFlightEvent(projectId, {
        action: 'BIGQUERY_TO_ALLOYDB_SYNC',
        resourceType: 'ALLOYDB_TABLE',
        resourceName: `${cleanSchema}.${cleanTbl}`,
        summary: `Synced ${rows.length} rows from BigQuery -> AlloyDB Express ${cleanSchema}.${cleanTbl}`,
      });

      return res.json({
        ok: true,
        rowCount: rows.length,
        columns: colMeta,
        targetSchema: cleanSchema,
        targetTable: cleanTbl,
        previewSql,
        durationMs: Date.now() - t0,
        message: `Synced ${rows.length} rows from BigQuery into AlloyDB Express table ${fqTable}.`,
      });
    } catch (err) {
      return res.status(err.statusCode || 400).json({
        ok: false,
        error: err?.response?.data?.error?.message || err?.message || 'BigQuery -> AlloyDB sync failed.',
      });
    }
  });
}
