/**
 * Pure, deterministic Cloud SQL, Spanner & AlloyDB Live Query / Lock Doctor Engine
 * (Zero I/O, 100% unit-testable).
 */

function parseResourceTail(name) {
  const raw = String(name || '').trim();
  if (!raw) return '';
  const parts = raw.split('/').filter(Boolean);
  return parts[parts.length - 1] || raw;
}

function parseLocationFromResource(name) {
  const m = String(name || '').match(/\/locations\/([^/]+)/i);
  return m ? m[1] : '';
}

function toFiniteNumber(val) {
  if (val === null || val === undefined || val === '') return null;
  const n = Number(val);
  return Number.isFinite(n) ? n : null;
}

function roundPct(val) {
  const n = toFiniteNumber(val);
  if (n === null) return null;
  return Number(Math.max(0, Math.min(100, n)).toFixed(1));
}

function detectDialect(engineType, instance) {
  const eng = String(engineType || 'CLOUD_SQL').toUpperCase();
  if (eng === 'SPANNER') return 'SPANNER';
  if (eng === 'ALLOYDB') return 'POSTGRES';
  const ver = String(instance?.databaseVersion || '').toUpperCase();
  if (ver.includes('MYSQL')) return 'MYSQL';
  if (ver.includes('SQLSERVER')) return 'SQLSERVER';
  return 'POSTGRES';
}

function extractDatabaseFlag(instance, flagName) {
  const flags = Array.isArray(instance?.settings?.databaseFlags)
    ? instance.settings.databaseFlags
    : [];
  const hit = flags.find(
    (f) => String(f?.name || '').toLowerCase() === String(flagName || '').toLowerCase()
  );
  return hit ? hit.value : null;
}

function inferDefaultMaxConnections(dialect, tier) {
  if (dialect === 'SPANNER') return null;
  const t = String(tier || '').toLowerCase();
  if (t.includes('f1-micro')) return 25;
  if (t.includes('g1-small')) return 50;
  if (t.includes('1-3840') || t.includes('1-4096')) return 100;
  if (t.includes('2-7680') || t.includes('2-8192')) return 200;
  if (t.includes('4-15360') || t.includes('4-16384')) return 400;
  if (t.includes('8-30720') || t.includes('8-32768')) return 500;
  return 100;
}

function normalizeLogEntries(logEntries = []) {
  return (Array.isArray(logEntries) ? logEntries : [])
    .map((entry, idx) => {
      if (typeof entry === 'string') {
        return {
          index: idx,
          timestamp: '',
          severity: /error|fatal|panic|deadlock|denied|oom|aborted|timeout|too many/i.test(entry)
            ? 'ERROR'
            : 'INFO',
          message: entry.trim(),
        };
      }
      const msg =
        entry.message ||
        entry.textPayload ||
        entry.jsonPayload?.message ||
        entry.protoPayload?.status?.message ||
        (entry.jsonPayload ? JSON.stringify(entry.jsonPayload).slice(0, 320) : '');
      return {
        index: idx,
        timestamp: entry.timestamp || '',
        severity: String(entry.severity || 'INFO').toUpperCase(),
        message: String(msg || '').trim(),
      };
    })
    .filter((e) => e.message.length > 0);
}

function extractMatchingLine(logs, regex, fallback = '') {
  const hit = logs.find((l) => regex.test(l.message));
  if (hit) return hit.message.slice(0, 360);
  return String(fallback || '').slice(0, 360);
}

function buildDiagnosticQueries(dialect) {
  if (dialect === 'SPANNER') {
    return [
      {
        id: 'spanner-lock-stats',
        title: 'Top Lock-Contended Row Keys (1-Min Window)',
        purpose: 'Identifies exact row key ranges causing ABORTED transactions and lock wait spikes.',
        readOnly: true,
        sql: `SELECT\n  interval_end,\n  row_range_start_key,\n  lock_wait_seconds,\n  sample_lock_requests\nFROM SPANNER_SYS.LOCK_STATS_TOP_MINUTE\nORDER BY lock_wait_seconds DESC\nLIMIT 20;`,
      },
      {
        id: 'spanner-query-stats',
        title: 'Top CPU & High-Latency Queries',
        purpose: 'Pinpoints full-table scans or unindexed queries saturating Spanner processing units.',
        readOnly: true,
        sql: `SELECT\n  text_fingerprint,\n  text,\n  execution_count,\n  avg_latency_seconds,\n  avg_cpu_seconds,\n  avg_rows_scanned\nFROM SPANNER_SYS.QUERY_STATS_TOP_MINUTE\nORDER BY avg_cpu_seconds DESC\nLIMIT 20;`,
      },
      {
        id: 'spanner-txn-stats',
        title: 'Top Aborted & Contended Transactions',
        purpose: 'Surfaces transaction fingerprints with the highest abort and retry counts.',
        readOnly: true,
        sql: `SELECT\n  fprint,\n  read_columns,\n  write_constructive_columns,\n  total_abort_count,\n  avg_total_latency_seconds\nFROM SPANNER_SYS.TXN_STATS_TOP_MINUTE\nORDER BY total_abort_count DESC\nLIMIT 20;`,
      },
      {
        id: 'spanner-oldest-queries',
        title: 'Oldest Running Active Queries',
        purpose: 'Finds long-running queries currently holding read/write sessions open.',
        readOnly: true,
        sql: `SELECT\n  session_id,\n  start_time,\n  text\nFROM SPANNER_SYS.OLDEST_ACTIVE_QUERIES\nORDER BY start_time ASC\nLIMIT 20;`,
      },
    ];
  }

  if (dialect === 'MYSQL') {
    return [
      {
        id: 'mysql-innodb-trx',
        title: 'Active InnoDB Transactions & Lock Waits',
        purpose: 'Shows long-running transactions and blocking threads inside InnoDB.',
        readOnly: true,
        sql: `SELECT\n  trx_id,\n  trx_state,\n  trx_started,\n  trx_mysql_thread_id AS thread_id,\n  trx_rows_locked,\n  LEFT(trx_query, 180) AS query_preview\nFROM information_schema.innodb_trx\nORDER BY trx_started ASC\nLIMIT 25;`,
      },
      {
        id: 'mysql-lock-waits',
        title: 'Blocking vs Blocked Queries (Performance Schema)',
        purpose: 'Maps exact blocking thread IDs to waiting queries for lock contention triage.',
        readOnly: true,
        sql: `SELECT\n  r.trx_id AS waiting_trx_id,\n  r.trx_mysql_thread_id AS waiting_thread,\n  LEFT(r.trx_query, 120) AS waiting_query,\n  b.trx_id AS blocking_trx_id,\n  b.trx_mysql_thread_id AS blocking_thread,\n  LEFT(b.trx_query, 120) AS blocking_query\nFROM performance_schema.data_lock_waits w\nJOIN information_schema.innodb_trx b ON b.trx_id = w.BLOCKING_ENGINE_TRANSACTION_ID\nJOIN information_schema.innodb_trx r ON r.trx_id = w.REQUESTING_ENGINE_TRANSACTION_ID;`,
      },
      {
        id: 'mysql-connections',
        title: 'Connection Pool Breakdown by User & State',
        purpose: 'Checks active vs sleeping connections against max_connections.',
        readOnly: true,
        sql: `SELECT\n  USER,\n  COMMAND,\n  STATE,\n  COUNT(*) AS conn_count,\n  MAX(TIME) AS max_age_sec\nFROM information_schema.processlist\nGROUP BY USER, COMMAND, STATE\nORDER BY conn_count DESC;`,
      },
      {
        id: 'mysql-kill-blocker',
        title: 'Terminate Blocking Thread (Manual Mutating Action)',
        purpose: 'Kills a confirmed runaway blocking thread ID after inspecting innodb_trx.',
        readOnly: false,
        sql: `-- Replace <BLOCKING_THREAD_ID> with trx_mysql_thread_id from the query above:\nKILL QUERY <BLOCKING_THREAD_ID>;\n-- Or terminate entire session:\n-- KILL <BLOCKING_THREAD_ID>;`,
      },
    ];
  }

  if (dialect === 'SQLSERVER') {
    return [
      {
        id: 'mssql-blocking',
        title: 'Blocked Requests & Head Blockers',
        purpose: 'Identifies blocking session IDs, wait types, and active T-SQL statements.',
        readOnly: true,
        sql: `SELECT\n  r.session_id,\n  r.blocking_session_id,\n  r.wait_type,\n  r.wait_time AS wait_ms,\n  r.status,\n  SUBSTRING(t.text, 1, 200) AS sql_preview\nFROM sys.dm_exec_requests r\nCROSS APPLY sys.dm_exec_sql_text(r.sql_handle) t\nWHERE r.blocking_session_id <> 0 OR r.wait_time > 1000\nORDER BY r.wait_time DESC;`,
      },
      {
        id: 'mssql-sessions',
        title: 'Connection Pool Breakdown by Program & Login',
        purpose: 'Counts open connections per client application and login.',
        readOnly: true,
        sql: `SELECT\n  login_name,\n  program_name,\n  status,\n  COUNT(*) AS session_count\nFROM sys.dm_exec_sessions\nWHERE is_user_process = 1\nGROUP BY login_name, program_name, status\nORDER BY session_count DESC;`,
      },
    ];
  }

  // Default: PostgreSQL (Cloud SQL for PostgreSQL & AlloyDB)
  return [
    {
      id: 'pg-blocking-tree',
      title: 'Blocked Queries & Blocking PIDs (pg_stat_activity)',
      purpose: 'Pinpoints every blocked query alongside its exact blocking PIDs and wait duration.',
      readOnly: true,
      sql: `SELECT\n  pid,\n  usename,\n  application_name,\n  state,\n  wait_event_type,\n  wait_event,\n  pg_blocking_pids(pid) AS blocked_by_pids,\n  now() - query_start AS duration,\n  LEFT(query, 180) AS query_preview\nFROM pg_stat_activity\nWHERE datname = current_database()\n  AND state <> 'idle'\nORDER BY duration DESC\nLIMIT 25;`,
    },
    {
      id: 'pg-locks-inspector',
      title: 'Active Lock Contention Inspector (pg_locks)',
      purpose: 'Lists ungranted locks and the exact holder sessions blocking them.',
      readOnly: true,
      sql: `SELECT\n  blocked_locks.pid AS blocked_pid,\n  blocked_activity.usename AS blocked_user,\n  blocking_locks.pid AS blocking_pid,\n  blocking_activity.usename AS blocking_user,\n  blocked_locks.locktype,\n  blocked_locks.mode,\n  LEFT(blocked_activity.query, 140) AS blocked_query,\n  LEFT(blocking_activity.query, 140) AS blocking_query\nFROM pg_catalog.pg_locks blocked_locks\nJOIN pg_catalog.pg_stat_activity blocked_activity ON blocked_activity.pid = blocked_locks.pid\nJOIN pg_catalog.pg_locks blocking_locks\n  ON blocking_locks.locktype = blocked_locks.locktype\n  AND blocking_locks.database IS NOT DISTINCT FROM blocked_locks.database\n  AND blocking_locks.relation IS NOT DISTINCT FROM blocked_locks.relation\n  AND blocking_locks.pid != blocked_locks.pid\nJOIN pg_catalog.pg_stat_activity blocking_activity ON blocking_activity.pid = blocking_locks.pid\nWHERE NOT blocked_locks.granted\nLIMIT 25;`,
    },
    {
      id: 'pg-connection-pool',
      title: 'Connection Pool Saturation Breakdown',
      purpose: 'Groups all active and idle-in-transaction connections by role and client app.',
      readOnly: true,
      sql: `SELECT\n  usename,\n  application_name,\n  state,\n  COUNT(*) AS conn_count,\n  MAX(now() - state_change) AS max_state_age\nFROM pg_stat_activity\nGROUP BY usename, application_name, state\nORDER BY conn_count DESC;`,
    },
    {
      id: 'pg-lock-killer',
      title: 'Cancel / Terminate Runaway Blocker (Manual Mutating Action)',
      purpose: 'Gracefully cancels a blocking query first, or terminates an idle-in-transaction PID.',
      readOnly: false,
      sql: `-- 1. Graceful query cancel (preferred first step):\nSELECT pg_cancel_backend(<BLOCKING_PID>);\n\n-- 2. Force-terminate stuck idle-in-transaction session if cancel does not release lock:\n-- SELECT pg_terminate_backend(<BLOCKING_PID>);`,
    },
  ];
}

function suggestUpgradedTier(currentTier) {
  const t = String(currentTier || 'db-custom-2-7680');
  if (t.includes('f1-micro') || t.includes('g1-small')) return 'db-custom-2-7680';
  if (t.includes('db-custom-1-')) return 'db-custom-2-7680';
  if (t.includes('db-custom-2-')) return 'db-custom-4-15360';
  if (t.includes('db-custom-4-')) return 'db-custom-8-30720';
  if (t.includes('db-perf-optimized-N-2')) return 'db-perf-optimized-N-4';
  if (t.includes('db-perf-optimized-N-4')) return 'db-perf-optimized-N-8';
  return 'db-custom-4-15360';
}

function sanitizeTfId(name) {
  const cleaned = String(name || 'db_instance').replace(/[^a-zA-Z0-9_]/g, '_');
  return /^[a-zA-Z_]/.test(cleaned) ? cleaned : `db_${cleaned}`;
}

function formatIamPrincipal(email) {
  const raw = String(email || '').trim();
  if (!raw || raw.includes('<PROJECT_NUMBER>')) return '';
  if (/^(serviceAccount|user|group|domain|principal|principalSet):/i.test(raw)) {
    return raw;
  }
  return `serviceAccount:${raw}`;
}

/**
 * Pure diagnostic engine for Cloud SQL, Spanner & AlloyDB health, locks, and vitals.
 */
export function diagnoseSqlAndSpannerHealth({
  engineType = 'CLOUD_SQL',
  instance = {},
  metrics = {},
  logEntries = [],
  projectId = '',
} = {}) {
  const normalizedEngine = String(engineType || 'CLOUD_SQL').toUpperCase();
  const safeProject = String(projectId || instance?.project || 'my-project').trim();
  const instanceName =
    parseResourceTail(instance?.name) ||
    String(instance?.instanceId || instance?.id || 'unknown-instance').trim();
  const region =
    instance?.region ||
    parseLocationFromResource(instance?.name) ||
    parseResourceTail(instance?.config).replace(/^regional-/, '') ||
    'us-central1';
  const dialect = detectDialect(normalizedEngine, instance);
  const tfResourceId = sanitizeTfId(instanceName);

  const normalizedLogs = normalizeLogEntries(logEntries);
  const combinedText = normalizedLogs.map((l) => l.message).join('\n');

  const tier =
    instance?.settings?.tier ||
    (normalizedEngine === 'SPANNER'
      ? `${instance?.processingUnits || (instance?.nodeCount ? instance.nodeCount * 1000 : 100)} PU`
      : instance?.machineConfig?.cpuCount
        ? `${instance.machineConfig.cpuCount} vCPU`
        : 'standard');

  const storageSizeGb = toFiniteNumber(instance?.settings?.dataDiskSizeGb) ?? 100;
  const storageAutoResize =
    instance?.settings?.storageAutoResize !== undefined
      ? Boolean(instance.settings.storageAutoResize)
      : true;

  const flagMaxConns = toFiniteNumber(extractDatabaseFlag(instance, 'max_connections'));
  const maxConnections =
    toFiniteNumber(metrics?.maxConnections) ??
    flagMaxConns ??
    inferDefaultMaxConnections(dialect, tier);

  const cpuPct = roundPct(metrics?.cpuPct);
  const memoryPct = roundPct(metrics?.memoryPct);
  const diskPct = roundPct(metrics?.diskPct);
  const connections = toFiniteNumber(metrics?.connections);
  const connectionPct =
    roundPct(metrics?.connectionPct) ??
    (connections !== null && maxConnections && maxConnections > 0
      ? roundPct((connections / maxConnections) * 100)
      : null);

  const defaultPort = dialect === 'MYSQL' ? 3306 : dialect === 'SQLSERVER' ? 1433 : 5432;
  const privateNetwork =
    instance?.settings?.ipConfiguration?.privateNetwork ||
    instance?.networkConfig?.network ||
    instance?.network ||
    '';

  const errorLogs = normalizedLogs.filter(
    (l) =>
      l.severity === 'ERROR' ||
      l.severity === 'CRITICAL' ||
      l.severity === 'WARNING' ||
      /\b(error|fatal|panic|deadlock|lock|denied|403|oom|memory|space|too many|aborted|timeout|refused|unreachable)\b/i.test(
        l.message
      )
  );

  const vitals = {
    cpuPct,
    memoryPct,
    diskPct,
    connections,
    maxConnections,
    connectionPct,
    storageSizeGb,
    storageAutoResize,
  };

  const instanceSummary = {
    name: instanceName,
    engineType: normalizedEngine,
    dialect,
    region,
    tier,
    state: String(instance?.state || 'RUNNABLE').toUpperCase(),
    databaseVersion:
      instance?.databaseVersion ||
      (normalizedEngine === 'SPANNER' ? 'SPANNER_GOOGLESQL' : 'POSTGRES_16'),
    connectionName: instance?.connectionName || `${safeProject}:${region}:${instanceName}`,
    privateNetwork,
    hasPublicIp: Boolean(instance?.settings?.ipConfiguration?.ipv4Enabled),
    storageSizeGb,
    storageAutoResize,
  };

  const diagnosticQueries = buildDiagnosticQueries(dialect);

  const basePayload = {
    vitals,
    instanceSummary,
    diagnosticQueries,
    errorLogs: errorLogs.slice(0, 50),
    totalLogCount: normalizedLogs.length,
  };

  // -------------------------------------------------------------------------
  // 1. IAM_OR_NETWORK_AUTH_FAILURE
  // -------------------------------------------------------------------------
  const iamAuthRe =
    /\b(PERMISSION_DENIED|Error 403|HTTP 403|\b403\b.*(?:denied|forbidden|permission|not authorized)|cloudsql\.instances\.connect|roles\/cloudsql\.client|spanner\.sessions\.create|alloydb\.instances\.connect|IAM authentication failed|Caller does not have permission|not authorized to access instance)\b/i;
  const vpcUnreachableRe =
    /\b(connection refused|dial tcp .* i\/o timeout|no route to host|private[- ]ip.*unreachable|ETIMEDOUT|ECONNREFUSED|could not connect to server|private service access|VPC peering.*fail|connect: network is unreachable|firewall.*blocked)\b/i;

  if (iamAuthRe.test(combinedText)) {
    const snippet = extractMatchingLine(
      normalizedLogs,
      iamAuthRe,
      '403 PERMISSION_DENIED connecting to database instance'
    );
    const permission =
      normalizedEngine === 'SPANNER'
        ? 'spanner.sessions.create'
        : normalizedEngine === 'ALLOYDB'
          ? 'alloydb.instances.connect'
          : 'cloudsql.instances.connect';
    const recommendedRole =
      normalizedEngine === 'SPANNER'
        ? 'roles/spanner.databaseUser'
        : normalizedEngine === 'ALLOYDB'
          ? 'roles/alloydb.client'
          : 'roles/cloudsql.client';
    const saMatch = combinedText.match(/([a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.iam\.gserviceaccount\.com)/);
    const principal = saMatch ? saMatch[1] : `app-runner@${safeProject}.iam.gserviceaccount.com`;

    return {
      rootCauseCode: 'IAM_OR_NETWORK_AUTH_FAILURE',
      subType: 'IAM_PERMISSION_DENIED',
      severity: 'CRITICAL',
      title: `IAM 403 Auth Failure — Missing ${recommendedRole} on ${instanceName}`,
      summary: `Client principal (${principal}) was denied database access because it lacks "${permission}". Grant least-privilege ${recommendedRole} (and roles/cloudsql.instanceUser if using IAM DB Authentication).`,
      evidenceSnippet: snippet,
      handoff: {
        studio: 'SOVEREIGN_STUDIO',
        subTab: 'IAM_DEBUGGER',
        permission,
        principal: formatIamPrincipal(principal),
        errorText: snippet,
        source: 'SQL_LOCK_DOCTOR',
      },
      remediationCli: `gcloud projects add-iam-policy-binding ${safeProject} --member="serviceAccount:${principal}" --role="${recommendedRole}"`,
      terraformHcl: `resource "google_project_iam_member" "${tfResourceId}_db_client" {\n  project = "${safeProject}"\n  role    = "${recommendedRole}"\n  member  = "serviceAccount:${principal}"\n}`,
      recommendations: [
        `Grant ${recommendedRole} to serviceAccount:${principal} so Cloud SQL Auth Proxy / Spanner SDK can establish sessions.`,
        'Click "Debug 403 in IAM" to run a live IAM Policy X-Ray and verify whether an org policy or deny policy blocks access.',
        'If using Cloud SQL IAM Database Authentication, also grant roles/cloudsql.instanceUser and create the matching DB user.',
      ],
      ...basePayload,
    };
  }

  if (vpcUnreachableRe.test(combinedText)) {
    const snippet = extractMatchingLine(
      normalizedLogs,
      vpcUnreachableRe,
      `Private-IP VPC connectivity timeout reaching ${instanceName}:${defaultPort}`
    );
    const networkName = parseResourceTail(privateNetwork) || 'default';
    const ipAddresses = Array.isArray(instance?.ipAddresses) ? instance.ipAddresses : [];
    const privateIp =
      ipAddresses.find((ip) => String(ip?.type || '').toUpperCase() === 'PRIVATE')?.ipAddress ||
      String(instance?.privateIp || '').trim() ||
      '';

    return {
      rootCauseCode: 'IAM_OR_NETWORK_AUTH_FAILURE',
      subType: 'VPC_PRIVATE_IP_UNREACHABLE',
      severity: 'CRITICAL',
      title: `Private-IP VPC Network Unreachable (${instanceName}:${defaultPort})`,
      summary: `Clients failed to establish a TCP connection to ${instanceName} on port ${defaultPort}. Verify Private Service Access (servicenetworking.googleapis.com) peering, Serverless VPC Access / Direct VPC Egress, and egress firewall rules.`,
      evidenceSnippet: snippet,
      handoff: {
        studio: 'VPC_NETWORKS',
        subTab: 'REACHABILITY_DEBUGGER',
        network: networkName,
        protocol: 'tcp',
        port: defaultPort,
        checkEgress: true,
        vmName: instanceName,
        destIp: privateIp,
        target: instanceName,
        reason: snippet,
        source: 'SQL_LOCK_DOCTOR',
      },
      remediationCli: `gcloud services vpc-peerings list --network=${networkName} --project=${safeProject} && gcloud compute firewall-rules list --filter="network:${networkName}" --project=${safeProject}`,
      terraformHcl: `resource "google_compute_firewall" "${tfResourceId}_allow_db_egress" {\n  project   = "${safeProject}"\n  name      = "allow-db-egress-${instanceName.slice(0, 32)}"\n  network   = "${networkName}"\n  direction = "EGRESS"\n  priority  = 1000\n  allow {\n    protocol = "tcp"\n    ports    = ["${defaultPort}"]\n  }\n  destination_ranges = ["10.0.0.0/8"]\n}`,
      recommendations: [
        `Click "Trace VPC Path" to inspect firewall rules, Private Service Access peering, and routes to port ${defaultPort}.`,
        'Confirm your Cloud Run / GKE workload uses Direct VPC Egress or a VPC Connector attached to the same peered VPC.',
        'Verify servicenetworking-googleapis-com peering is ACTIVE and custom routes are exported if traversing a Shared VPC.',
      ],
      ...basePayload,
    };
  }

  // -------------------------------------------------------------------------
  // 2. CONNECTION_POOL_SATURATION
  // -------------------------------------------------------------------------
  const connPoolRe =
    /\b(too many clients|remaining connection slots are reserved|FATAL:\s*sorry,\s*too many clients already|Too many connections|max_connections|connection pool exhausted|connection limit exceeded|non-superuser connections)\b/i;

  if (connPoolRe.test(combinedText) || (connectionPct !== null && connectionPct >= 85)) {
    const snippet = extractMatchingLine(
      normalizedLogs,
      connPoolRe,
      `Active connections (${connections ?? 'N/A'} / ${maxConnections ?? 'N/A'}, ${connectionPct ?? 'N/A'}%) reached saturation threshold`
    );
    const nextMaxConns = Math.max(200, Math.round((maxConnections || 100) * 1.5));
    const remediationCli =
      normalizedEngine === 'SPANNER'
        ? `gcloud spanner instances describe ${instanceName} --project=${safeProject} # Tune client SessionPool maxSessions & idle timeout`
        : normalizedEngine === 'ALLOYDB'
          ? `gcloud alloydb instances update ${instanceName} --cluster=${instanceName} --region=${region} --database-flags=max_connections=${nextMaxConns} --project=${safeProject}`
          : `gcloud sql instances patch ${instanceName} --database-flags=max_connections=${nextMaxConns} --project=${safeProject}`;

    const terraformHcl =
      normalizedEngine === 'SPANNER'
        ? `# Tune Spanner client SessionPool (minSessions / maxSessions) and scale PU if needed:\nresource "google_spanner_instance" "${tfResourceId}" {\n  project          = "${safeProject}"\n  name             = "${instanceName}"\n  config           = "regional-${region}"\n  display_name     = "${instanceName}"\n  processing_units = ${Math.max(200, (instance?.processingUnits || 100) * 2)}\n}`
        : `resource "google_sql_database_instance" "${tfResourceId}" {\n  project          = "${safeProject}"\n  name             = "${instanceName}"\n  region           = "${region}"\n  database_version = "${instanceSummary.databaseVersion}"\n\n  settings {\n    tier = "${tier}"\n    database_flags {\n      name  = "max_connections"\n      value = "${nextMaxConns}"\n    }\n  }\n}`;

    return {
      rootCauseCode: 'CONNECTION_POOL_SATURATION',
      severity: 'CRITICAL',
      title: `Connection Pool Saturation on ${instanceName}${connectionPct !== null ? ` (${connectionPct}% of max)` : ''}`,
      summary: `Database "${instanceName}" is exhausting its available connection slots (${connections ?? 'high'} active vs ${maxConnections ?? 'default'} max). New client requests are failing with "too many clients" or queuing behind idle sessions.`,
      evidenceSnippet: snippet,
      handoff: null,
      remediationCli,
      terraformHcl,
      recommendations: [
        'Run the Connection Pool Breakdown diagnostic SQL below to find which application or microservice is leaking idle connections.',
        `Raise max_connections to ${nextMaxConns} as immediate relief (note: Cloud SQL restarts when changing max_connections).`,
        'Deploy PgBouncer / AlloyDB Managed Connection Pooling or cap per-container pool size (e.g., max=5 on Cloud Run) to prevent fan-out storms.',
      ],
      ...basePayload,
    };
  }

  // -------------------------------------------------------------------------
  // 3. LOCK_CONTENTION_OR_DEADLOCK
  // -------------------------------------------------------------------------
  const lockRe =
    /\b(deadlock detected|could not obtain lock|Lock wait timeout exceeded|idle in transaction|lock timeout|waiting for .* lock|ABORTED.*(?:lock|contention|transaction)|transaction aborted|row lock contention|SPANNER_SYS\.LOCK_STATS)\b/i;

  if (lockRe.test(combinedText)) {
    const snippet = extractMatchingLine(
      normalizedLogs,
      lockRe,
      'Database lock contention or deadlock detected in error logs'
    );
    const remediationCli =
      normalizedEngine === 'SPANNER'
        ? `gcloud spanner databases execute-sql <DATABASE_ID> --instance=${instanceName} --project=${safeProject} --sql="SELECT interval_end, row_range_start_key, lock_wait_seconds FROM SPANNER_SYS.LOCK_STATS_TOP_MINUTE ORDER BY lock_wait_seconds DESC LIMIT 10"`
        : dialect === 'MYSQL'
          ? `gcloud sql instances patch ${instanceName} --database-flags=innodb_lock_wait_timeout=15,innodb_print_all_deadlocks=on --project=${safeProject}`
          : `gcloud sql instances patch ${instanceName} --database-flags=lock_timeout=5000,idle_in_transaction_session_timeout=30000,log_lock_waits=on --project=${safeProject}`;

    const terraformHcl =
      normalizedEngine === 'SPANNER'
        ? `# Spanner lock contention is resolved via schema/query design (avoid monotonic keys, use read-only txns):\nresource "google_spanner_instance" "${tfResourceId}" {\n  project          = "${safeProject}"\n  name             = "${instanceName}"\n  config           = "regional-${region}"\n  display_name     = "${instanceName}"\n  processing_units = ${instance?.processingUnits || 200}\n}`
        : `resource "google_sql_database_instance" "${tfResourceId}" {\n  project          = "${safeProject}"\n  name             = "${instanceName}"\n  region           = "${region}"\n  database_version = "${instanceSummary.databaseVersion}"\n\n  settings {\n    tier = "${tier}"\n    database_flags {\n      name  = "${dialect === 'MYSQL' ? 'innodb_lock_wait_timeout' : 'lock_timeout'}"\n      value = "${dialect === 'MYSQL' ? '15' : '5000'}"\n    }\n    database_flags {\n      name  = "${dialect === 'MYSQL' ? 'innodb_print_all_deadlocks' : 'idle_in_transaction_session_timeout'}"\n      value = "${dialect === 'MYSQL' ? 'on' : '30000'}"\n    }\n  }\n}`;

    return {
      rootCauseCode: 'LOCK_CONTENTION_OR_DEADLOCK',
      severity: 'CRITICAL',
      title:
        normalizedEngine === 'SPANNER'
          ? `Spanner ABORTED Lock Contention on ${instanceName}`
          : `Lock Contention / Deadlock Detected on ${instanceName}`,
      summary:
        normalizedEngine === 'SPANNER'
          ? `Spanner instance "${instanceName}" is aborting concurrent read-write transactions due to row/key lock contention. Inspect SPANNER_SYS.LOCK_STATS_TOP_MINUTE to pinpoint hot keys and convert read-only paths to stale/strong read-only transactions.`
          : `Database "${instanceName}" is experiencing active lock waits, deadlocks, or long-lived "idle in transaction" sessions blocking concurrent writes. Inspect the blocking PID tree below and enforce lock_timeout / idle_in_transaction_session_timeout guardrails.`,
      evidenceSnippet: snippet,
      handoff: null,
      remediationCli,
      terraformHcl,
      recommendations:
        normalizedEngine === 'SPANNER'
          ? [
              'Query SPANNER_SYS.LOCK_STATS_TOP_MINUTE (SQL below) to identify exact hot row keys causing ABORTED retries.',
              'Ensure read-only queries use ReadOnlyTransaction instead of ReadWriteTransaction so they never acquire shared locks.',
              'Avoid monotonically increasing primary keys (use UUIDv4 or bit-reversed sequences) to eliminate split hotspots.',
            ]
          : [
              'Run the Blocked Queries & Blocking PIDs SQL below to inspect the head blocker before terminating any session.',
              'Set idle_in_transaction_session_timeout=30000 and lock_timeout=5000 so stuck app workers cannot hold row locks indefinitely.',
              'Order multi-row UPDATE statements consistently by primary key to prevent circular deadlocks.',
            ],
      ...basePayload,
    };
  }

  // -------------------------------------------------------------------------
  // 4. DISK_STORAGE_CRITICAL
  // -------------------------------------------------------------------------
  const diskFullRe =
    /\b(No space left on device|ENOSPC|disk full|storage capacity exceeded|PANIC:\s*could not write to file|out of disk space|storage utilization)\b/i;
  const isDiskCritical =
    (diskPct !== null && diskPct >= 85) ||
    diskFullRe.test(combinedText) ||
    (diskPct !== null && diskPct >= 75 && storageAutoResize === false);

  if (isDiskCritical) {
    const snippet = extractMatchingLine(
      normalizedLogs,
      diskFullRe,
      `Disk utilization at ${diskPct ?? 'critical'}% (${storageSizeGb} GB, auto-storage-increase: ${storageAutoResize ? 'ON' : 'DISABLED'})`
    );
    const nextDiskGb = Math.max(storageSizeGb + 50, Math.round(storageSizeGb * 1.5));
    const remediationCli =
      normalizedEngine === 'SPANNER'
        ? `gcloud spanner instances update ${instanceName} --processing-units=${Math.max(200, (instance?.processingUnits || 100) * 2)} --project=${safeProject}`
        : `gcloud sql instances patch ${instanceName} --storage-auto-increase --storage-size=${nextDiskGb} --project=${safeProject}`;

    const terraformHcl =
      normalizedEngine === 'SPANNER'
        ? `resource "google_spanner_instance" "${tfResourceId}" {\n  project          = "${safeProject}"\n  name             = "${instanceName}"\n  config           = "regional-${region}"\n  display_name     = "${instanceName}"\n  processing_units = ${Math.max(200, (instance?.processingUnits || 100) * 2)}\n}`
        : `resource "google_sql_database_instance" "${tfResourceId}" {\n  project          = "${safeProject}"\n  name             = "${instanceName}"\n  region           = "${region}"\n  database_version = "${instanceSummary.databaseVersion}"\n\n  settings {\n    tier            = "${tier}"\n    disk_size       = ${nextDiskGb}\n    disk_autoresize = true\n  }\n}`;

    return {
      rootCauseCode: 'DISK_STORAGE_CRITICAL',
      severity: 'CRITICAL',
      title: `Disk Storage Critical on ${instanceName}${diskPct !== null ? ` (${diskPct}% Full)` : ''}`,
      summary: `Storage utilization on "${instanceName}" has crossed the critical threshold${!storageAutoResize ? ' with automatic storage increase DISABLED' : ''}. Running out of disk space forces an immediate crash or read-only lockup.`,
      evidenceSnippet: snippet,
      handoff: null,
      remediationCli,
      terraformHcl,
      recommendations: [
        normalizedEngine === 'SPANNER'
          ? 'Scale Spanner processing units (each 1000 PU / 1 node adds 4 TB–10 TB storage capacity) and configure Row Deletion Policies (TTL).'
          : `Enable --storage-auto-increase and expand disk size to ${nextDiskGb} GB immediately.`,
        'Audit WAL / binary log retention, abandoned replication slots, and bloated tables (VACUUM / pg_repack) to reclaim space.',
        'Configure a Cloud Monitoring alert at 75% disk utilization to prevent emergency outages.',
      ],
      ...basePayload,
    };
  }

  // -------------------------------------------------------------------------
  // 5. CPU_OR_MEMORY_EXHAUSTION
  // -------------------------------------------------------------------------
  const computeOomRe =
    /\b(OOM|out of memory|OutOfMemory|Cannot allocate memory|killed by signal 9|signal:\s*killed|OOMKilled|CPU utilization exceeded)\b/i;
  const isCpuHigh = cpuPct !== null && cpuPct >= 85;
  const isMemHigh = memoryPct !== null && memoryPct >= 85;

  if (isCpuHigh || isMemHigh || computeOomRe.test(combinedText)) {
    const isOom = isMemHigh || /\b(OOM|out of memory|OutOfMemory|Cannot allocate memory|signal 9)\b/i.test(combinedText);
    const snippet = extractMatchingLine(
      normalizedLogs,
      computeOomRe,
      `Compute saturation detected — CPU: ${cpuPct ?? 'N/A'}%, Memory: ${memoryPct ?? 'N/A'}%`
    );
    const upgradedTier = suggestUpgradedTier(tier);
    const nextPu = Math.max(200, (instance?.processingUnits || 100) * 2);

    const remediationCli =
      normalizedEngine === 'SPANNER'
        ? `gcloud spanner instances update ${instanceName} --processing-units=${nextPu} --project=${safeProject}`
        : normalizedEngine === 'ALLOYDB'
          ? `gcloud alloydb instances update ${instanceName} --cluster=${instanceName} --region=${region} --cpu-count=8 --project=${safeProject}`
          : `gcloud sql instances patch ${instanceName} --tier=${upgradedTier} --project=${safeProject}`;

    const terraformHcl =
      normalizedEngine === 'SPANNER'
        ? `resource "google_spanner_instance" "${tfResourceId}" {\n  project          = "${safeProject}"\n  name             = "${instanceName}"\n  config           = "regional-${region}"\n  display_name     = "${instanceName}"\n  processing_units = ${nextPu}\n}`
        : `resource "google_sql_database_instance" "${tfResourceId}" {\n  project          = "${safeProject}"\n  name             = "${instanceName}"\n  region           = "${region}"\n  database_version = "${instanceSummary.databaseVersion}"\n\n  settings {\n    tier = "${upgradedTier}"\n  }\n}`;

    return {
      rootCauseCode: 'CPU_OR_MEMORY_EXHAUSTION',
      severity: 'CRITICAL',
      title: isOom
        ? `Memory Exhaustion / OOM Pressure on ${instanceName}${memoryPct !== null ? ` (${memoryPct}% RAM)` : ''}`
        : `CPU Saturation on ${instanceName}${cpuPct !== null ? ` (${cpuPct}% CPU)` : ''}`,
      summary: isOom
        ? `Memory pressure on "${instanceName}" (${memoryPct ?? 'critical'}% RAM) risks OOM kills and sudden failover. Right-size the instance tier, cap work_mem / shared_buffers, and eliminate unindexed full-table sorts.`
        : `Sustained CPU utilization on "${instanceName}" (${cpuPct ?? 'critical'}% CPU) is throttling query latency. Inspect top CPU queries using the diagnostic SQL below or scale compute capacity.`,
      evidenceSnippet: snippet,
      handoff: null,
      remediationCli,
      terraformHcl,
      recommendations: [
        normalizedEngine === 'SPANNER'
          ? `Scale Spanner instance to ${nextPu} processing units (or enable Spanner Managed Autoscaler) and inspect SPANNER_SYS.QUERY_STATS_TOP_MINUTE.`
          : `Upgrade instance tier from ${tier} to ${upgradedTier} or offload read-heavy analytics to a Read Replica.`,
        'Inspect slow/unindexed queries (Query Insights / pg_stat_statements) and add missing composite indexes.',
        isOom
          ? 'Verify work_mem is conservative (e.g. 4MB–16MB) so concurrent hash joins do not multiply RAM usage.'
          : 'Enable Query Insights to correlate CPU spikes with exact SQL fingerprints.',
      ],
      ...basePayload,
    };
  }

  // -------------------------------------------------------------------------
  // 6. HEALTHY_BASELINE
  // -------------------------------------------------------------------------
  const describeCli =
    normalizedEngine === 'SPANNER'
      ? `gcloud spanner instances describe ${instanceName} --project=${safeProject}`
      : normalizedEngine === 'ALLOYDB'
        ? `gcloud alloydb clusters describe ${instanceName} --region=${region} --project=${safeProject}`
        : `gcloud sql instances describe ${instanceName} --project=${safeProject}`;

  return {
    rootCauseCode: 'HEALTHY_BASELINE',
    severity: 'INFO',
    title: `Database ${instanceName} Is Healthy (All Vitals Nominal)`,
    summary: `Live Cloud Monitoring vitals and Cloud Logging error streams for "${instanceName}" (${normalizedEngine}) show no connection pool saturation, deadlocks, disk pressure, CPU/RAM exhaustion, or IAM/VPC auth errors.`,
    evidenceSnippet: `CPU: ${cpuPct !== null ? `${cpuPct}%` : 'N/A'} | Memory: ${memoryPct !== null ? `${memoryPct}%` : 'N/A'} | Disk: ${diskPct !== null ? `${diskPct}%` : 'N/A'} | Connections: ${connections !== null ? connections : 'N/A'}`,
    handoff: null,
    remediationCli: describeCli,
    terraformHcl: `# ${instanceName} is operating within nominal baselines.\n# Best practice: keep automated backups, Query Insights, and storage autoresize enabled.\n# Run: ${describeCli}`,
    recommendations: [
      'All live database vitals are within nominal thresholds — no emergency remediation required.',
      'Use the copyable Diagnostic SQL queries below anytime to inspect live query plans, lock graphs, or connection pools.',
      storageAutoResize
        ? 'Automatic storage resize is enabled.'
        : 'Recommendation: enable --storage-auto-increase to prevent unexpected disk-full lockups during traffic spikes.',
    ],
    ...basePayload,
  };
}
