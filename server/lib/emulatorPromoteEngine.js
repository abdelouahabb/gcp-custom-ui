/**
 * Pure Local -> Cloud Promote Engine for CloudPulse Local Emulators Studio.
 *
 * Strictly ADDITIVE across all 6 emulators:
 *   PUBSUB | SPANNER | BIGTABLE | FIRESTORE | DATASTORE | ALLOYDB_OMNI
 *
 * Cloud-only resources are preserved and reported in `diff.cloudOnly` — never dropped.
 */

export const SUPPORTED_PROMOTE_EMULATORS = new Set([
  'PUBSUB',
  'SPANNER',
  'BIGTABLE',
  'FIRESTORE',
  'DATASTORE',
  'ALLOYDB_OMNI',
]);

/**
 * Extract the trailing resource ID from a full GCP resource path.
 */
export function extractShortName(raw) {
  const text = String(raw || '').trim();
  if (!text) return '';
  const parts = text.split('/');
  return parts[parts.length - 1] || text;
}

/**
 * POSIX single-quoted shell escaping.
 * Wraps value in single quotes and replaces embedded `'` with `'\''`.
 */
export function shellSingleQuote(value) {
  const str = String(value ?? '');
  return `'${str.replace(/'/g, "'\\''")}'`;
}

/**
 * Escape a string for safe inclusion inside a Terraform HCL double-quoted literal.
 */
export function hclQuote(value) {
  const escaped = String(value ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\r/g, '\\r')
    .replace(/\n/g, '\\n')
    .replace(/\$\{/g, () => '$${')
    .replace(/%\{/g, () => '%%{');
  return `"${escaped}"`;
}

/**
 * Sanitize an arbitrary resource name into a valid Terraform HCL identifier.
 * HCL identifiers must start with a letter or underscore and contain only [a-zA-Z0-9_-].
 * We normalize to lowercase [a-z0-9_] with an optional prefix and collision tracker.
 */
export function sanitizeHclIdent(raw, prefix = 'res', usedSet = null) {
  let cleaned = String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .replace(/_+/g, '_');

  if (!cleaned) {
    cleaned = String(prefix || 'res').toLowerCase().replace(/[^a-z0-9_]/g, '_') || 'res';
  }
  if (!/^[a-z_]/.test(cleaned)) {
    const safePrefix = String(prefix || 'res').toLowerCase().replace(/[^a-z_]/g, '') || 'res';
    cleaned = `${safePrefix}_${cleaned}`;
  }
  if (cleaned.length > 60) {
    cleaned = cleaned.slice(0, 60).replace(/_+$/, '') || 'res';
  }

  if (usedSet) {
    let candidate = cleaned;
    let suffix = 2;
    while (usedSet.has(candidate)) {
      candidate = `${cleaned}_${suffix}`;
      suffix += 1;
    }
    usedSet.add(candidate);
    return candidate;
  }

  return cleaned;
}

/**
 * Sanitize a string for single-line `# ...` comments in `.tf` and `.sh` files
 * so embedded newlines cannot break out of a comment into HCL/bash code.
 */
function sanitizeCommentText(value) {
  return String(value ?? '').replace(/[\r\n]+/g, ' ').trim();
}

/**
 * Pick a heredoc delimiter that does not collide with any line (trimmed or exact)
 * in `content`, preventing heredoc breakout in both `<<EOF` and `<<-EOF` forms.
 */
function pickSafeHeredocDelimiter(base, content) {
  const lines = String(content ?? '').split(/\r?\n/);
  let delim = base;
  let suffix = 1;
  while (lines.some((line) => line.trim() === delim)) {
    delim = `${base}_${suffix}`;
    suffix += 1;
  }
  return delim;
}

/**
 * Escape HCL template interpolation/directive sequences (`${` and `%{`) inside
 * a Terraform heredoc body so literal templates (e.g. Firestore `${uid}`) are
 * preserved and cannot inject HCL expressions.
 */
function escapeHclHeredoc(value) {
  return String(value ?? '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\$\{/g, () => '$${')
    .replace(/%\{/g, () => '%%{');
}

/**
 * Strip C-style line (`//`) and block (`/* ... *\/`) comments from Firestore rules
 * while preserving single- and double-quoted string literals (e.g. `"https://..."`)
 * so commented-out examples do not trigger false positives and URLs inside strings
 * do not swallow subsequent rules on the same line.
 */
function stripRulesComments(rulesText) {
  return String(rulesText || '').replace(
    /'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g,
    (match) => (match.startsWith("'") || match.startsWith('"') ? match : ' ')
  );
}

/**
 * Detect permissive / unauthenticated Firestore security rules (`if true`,
 * `if (true)`, `|| true`, `if !false`, unauthenticated open writes, or
 * `allow write;` without a guard).
 */
export function detectPermissiveFirestoreRules(rulesText) {
  const raw = String(rulesText || '').trim();
  if (!raw) {
    return { isPermissive: false, reasons: [] };
  }
  const stripped = stripRulesComments(raw);
  const reasons = [];

  if (
    /\ballow\b[^;{}]*:\s*if\s*\(*\s*true\b/i.test(stripped) ||
    /\ballow\b[^;{}]*:\s*if\b[^;{}]*\|\|\s*\(*\s*true\b/i.test(stripped) ||
    /\ballow\b[^;{}]*:\s*if\s*\(*\s*!\s*\(*\s*false\b/i.test(stripped) ||
    /\ballow\b[^;{}]*:\s*if\b[^;{}]*\|\|\s*\(*\s*!\s*\(*\s*false\b/i.test(stripped)
  ) {
    reasons.push('Contains permissive "if true" rule allowing unauthenticated access.');
  }

  if (/\ballow\b[^;{}]*\b(?:write|create|update|delete)\b[^;{}]*:\s*if\s+request\.auth\s*==\s*null\b/i.test(stripped)) {
    reasons.push('Contains write rule explicitly permitting unauthenticated (request.auth == null) callers.');
  }

  // `allow write;` or `allow read, write;` without any `: if ...` predicate
  const allowStmts = stripped.match(/\ballow\b[^;{}]*;/gi) || [];
  for (const stmt of allowStmts) {
    if (/\b(?:write|create|update|delete)\b/i.test(stmt) && !/:\s*if\b/i.test(stmt)) {
      reasons.push('Contains unconditional write rule without an "if" guard.');
      break;
    }
  }

  return {
    isPermissive: reasons.length > 0,
    reasons,
  };
}

function normalizeDdlForCompare(stmt) {
  return String(stmt || '')
    .trim()
    .replace(/;+\s*$/, '')
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

function extractDdlObjectName(stmt) {
  const cleaned = String(stmt || '').trim().replace(/\s+/g, ' ');
  const m = cleaned.match(
    /^CREATE\s+(?:UNIQUE\s+|NULL_FILTERED\s+)?(?:TABLE|INDEX|VIEW|CHANGE\s+STREAM|SEQUENCE|ROLE|MODEL|PROPERTY\s+GRAPH)\s+(?:IF\s+NOT\s+EXISTS\s+)?[`"]?([a-zA-Z0-9_.-]+)[`"]?/i
  );
  if (m) return m[1];
  return cleaned.slice(0, 64);
}

function normalizePgTableName(entry) {
  if (!entry) return '';
  if (typeof entry === 'string') {
    const trimmed = entry.trim();
    if (!trimmed) return '';
    return trimmed.includes('.') ? trimmed : `public.${trimmed}`;
  }
  const schema = String(entry.schema || entry.schemaname || 'public').trim() || 'public';
  const name = String(entry.tableName || entry.tablename || entry.name || '').trim();
  if (!name) return '';
  return name.includes('.') ? name : `${schema}.${name}`;
}

function isInternalTable(fullName) {
  const short = fullName.includes('.') ? fullName.split('.').slice(1).join('.') : fullName;
  return (
    short === '_cloudpulse_alloydb_parity' ||
    short.startsWith('pgbench_') ||
    fullName.startsWith('pg_catalog.') ||
    fullName.startsWith('information_schema.')
  );
}

/**
 * Compute strictly ADDITIVE diff between local emulator topology and live GCP cloud topology.
 * Cloud-only resources are always preserved in `cloudOnly` and never dropped.
 */
export function computeLocalToCloudDiff({
  emulatorType,
  projectId,
  targetInstanceId = null,
  targetDatabaseId = null,
  localTopology = {},
  cloudTopology = {},
} = {}) {
  const type = String(emulatorType || '').trim().toUpperCase();
  if (!SUPPORTED_PROMOTE_EMULATORS.has(type)) {
    throw new Error(`Unsupported emulatorType "${emulatorType}".`);
  }

  const toCreate = [];
  const alreadyInCloud = [];
  const cloudOnly = [];
  const warnings = [];

  const local = localTopology && typeof localTopology === 'object' ? localTopology : {};
  const cloud = cloudTopology && typeof cloudTopology === 'object' ? cloudTopology : {};

  if (type === 'PUBSUB') {
    const localTopics = new Map();
    for (const t of Array.isArray(local.topics) ? local.topics : []) {
      const shortName = extractShortName(typeof t === 'string' ? t : t?.shortName || t?.name);
      if (shortName) localTopics.set(shortName, { shortName });
    }

    const cloudTopics = new Map();
    for (const t of Array.isArray(cloud.topics) ? cloud.topics : []) {
      const shortName = extractShortName(typeof t === 'string' ? t : t?.shortName || t?.name);
      if (shortName) cloudTopics.set(shortName, { shortName });
    }

    for (const [shortName] of localTopics) {
      if (cloudTopics.has(shortName)) {
        alreadyInCloud.push({ kind: 'PUBSUB_TOPIC', name: shortName });
      } else {
        toCreate.push({ kind: 'PUBSUB_TOPIC', name: shortName });
      }
    }
    for (const [shortName] of cloudTopics) {
      if (!localTopics.has(shortName)) {
        cloudOnly.push({ kind: 'PUBSUB_TOPIC', name: shortName });
      }
    }

    const localSubs = new Map();
    for (const s of Array.isArray(local.subscriptions) ? local.subscriptions : []) {
      const shortName = extractShortName(typeof s === 'string' ? s : s?.shortName || s?.name);
      if (!shortName) continue;
      const topicShortName = extractShortName(
        typeof s === 'string' ? '' : s?.topicShortName || s?.topic
      );
      const ackDeadlineSeconds = Number(s?.ackDeadlineSeconds) || 10;
      localSubs.set(shortName, { shortName, topicShortName, ackDeadlineSeconds });
    }

    const cloudSubs = new Map();
    for (const s of Array.isArray(cloud.subscriptions) ? cloud.subscriptions : []) {
      const shortName = extractShortName(typeof s === 'string' ? s : s?.shortName || s?.name);
      if (!shortName) continue;
      const topicShortName = extractShortName(
        typeof s === 'string' ? '' : s?.topicShortName || s?.topic
      );
      const ackDeadlineSeconds = Number(s?.ackDeadlineSeconds) || 10;
      cloudSubs.set(shortName, { shortName, topicShortName, ackDeadlineSeconds });
    }

    for (const [shortName, sub] of localSubs) {
      if (
        sub.topicShortName &&
        !localTopics.has(sub.topicShortName) &&
        !cloudTopics.has(sub.topicShortName)
      ) {
        warnings.push({
          severity: 'WARNING',
          code: 'ORPHAN_SUBSCRIPTION_TOPIC',
          resource: shortName,
          message: `Subscription "${shortName}" references topic "${sub.topicShortName}", which was not found locally or in cloud.`,
        });
      }
      if (cloudSubs.has(shortName)) {
        alreadyInCloud.push({
          kind: 'PUBSUB_SUBSCRIPTION',
          name: shortName,
          topicShortName: sub.topicShortName,
          ackDeadlineSeconds: sub.ackDeadlineSeconds,
        });
      } else {
        toCreate.push({
          kind: 'PUBSUB_SUBSCRIPTION',
          name: shortName,
          topicShortName: sub.topicShortName,
          ackDeadlineSeconds: sub.ackDeadlineSeconds,
        });
      }
    }
    for (const [shortName, sub] of cloudSubs) {
      if (!localSubs.has(shortName)) {
        cloudOnly.push({
          kind: 'PUBSUB_SUBSCRIPTION',
          name: shortName,
          topicShortName: sub.topicShortName,
        });
      }
    }
  } else if (type === 'SPANNER') {
    if (!targetInstanceId || !targetDatabaseId) {
      warnings.push({
        severity: 'WARNING',
        code: 'SPANNER_TARGET_REQUIRED',
        message:
          'Provide both targetInstanceId and targetDatabaseId to diff against and apply DDL to a live Cloud Spanner database.',
      });
    }

    const rawLocalStmts = Array.isArray(local.statements)
      ? local.statements
      : Array.isArray(local.ddlStatements)
        ? local.ddlStatements
        : [];
    const rawCloudStmts = Array.isArray(cloud.statements)
      ? cloud.statements
      : Array.isArray(cloud.ddlStatements)
        ? cloud.ddlStatements
        : [];

    const cloudMap = new Map();
    for (const stmt of rawCloudStmts) {
      const cleaned = String(stmt || '').trim().replace(/;+\s*$/, '');
      if (!cleaned) continue;
      cloudMap.set(normalizeDdlForCompare(cleaned), cleaned);
    }

    const localMap = new Map();
    for (const stmt of rawLocalStmts) {
      const cleaned = String(stmt || '').trim().replace(/;+\s*$/, '');
      if (!cleaned) continue;
      if (/^DROP\s+/i.test(cleaned)) {
        warnings.push({
          severity: 'WARNING',
          code: 'ADDITIVE_ONLY_SKIPPED_DROP',
          message: `Skipped destructive DDL statement in additive-only promote: ${cleaned.slice(0, 80)}`,
        });
        continue;
      }
      const key = normalizeDdlForCompare(cleaned);
      if (!localMap.has(key)) {
        localMap.set(key, cleaned);
      }
    }

    for (const [key, stmt] of localMap) {
      const item = {
        kind: 'SPANNER_DDL',
        name: extractDdlObjectName(stmt),
        statement: stmt,
      };
      if (cloudMap.has(key)) {
        alreadyInCloud.push(item);
      } else {
        toCreate.push(item);
      }
    }
    for (const [key, stmt] of cloudMap) {
      if (!localMap.has(key)) {
        cloudOnly.push({
          kind: 'SPANNER_DDL',
          name: extractDdlObjectName(stmt),
          statement: stmt,
        });
      }
    }
  } else if (type === 'BIGTABLE') {
    if (!targetInstanceId) {
      warnings.push({
        severity: 'WARNING',
        code: 'BIGTABLE_INSTANCE_REQUIRED',
        message:
          'Provide targetInstanceId to diff against and apply tables/column families to a live Cloud Bigtable instance.',
      });
    }

    const normalizeTables = (list) => {
      const map = new Map();
      for (const t of Array.isArray(list) ? list : []) {
        const tableName = extractShortName(
          typeof t === 'string' ? t : t?.tableName || t?.name
        );
        if (!tableName) continue;
        const rawFams = Array.isArray(t?.columnFamilies)
          ? t.columnFamilies
          : t?.columnFamilies && typeof t.columnFamilies === 'object'
            ? Object.keys(t.columnFamilies)
            : [];
        const fams = [...new Set(rawFams.map((f) => String(f || '').trim()).filter(Boolean))];
        map.set(tableName, fams);
      }
      return map;
    };

    const localTables = normalizeTables(local.tables);
    const cloudTables = normalizeTables(cloud.tables);

    for (const [tableName, localFams] of localTables) {
      if (!cloudTables.has(tableName)) {
        toCreate.push({
          kind: 'BIGTABLE_TABLE',
          name: tableName,
          tableName,
          columnFamilies: localFams,
        });
      } else {
        const cloudFams = new Set(cloudTables.get(tableName) || []);
        alreadyInCloud.push({
          kind: 'BIGTABLE_TABLE',
          name: tableName,
          tableName,
          columnFamilies: [...cloudFams],
        });
        const localFamSet = new Set(localFams);
        for (const fam of localFams) {
          if (!cloudFams.has(fam)) {
            toCreate.push({
              kind: 'BIGTABLE_COLUMN_FAMILY',
              name: `${tableName}:${fam}`,
              tableName,
              columnFamily: fam,
            });
          }
        }
        for (const fam of cloudFams) {
          if (!localFamSet.has(fam)) {
            cloudOnly.push({
              kind: 'BIGTABLE_COLUMN_FAMILY',
              name: `${tableName}:${fam}`,
              tableName,
              columnFamily: fam,
            });
          }
        }
      }
    }

    for (const [tableName, cloudFams] of cloudTables) {
      if (!localTables.has(tableName)) {
        cloudOnly.push({
          kind: 'BIGTABLE_TABLE',
          name: tableName,
          tableName,
          columnFamilies: cloudFams,
        });
      }
    }
  } else if (type === 'FIRESTORE') {
    const localRules = String(local.rulesText || '').trim();
    const cloudRules = String(cloud.rulesText || '').trim();

    if (localRules) {
      const permissive = detectPermissiveFirestoreRules(localRules);
      if (permissive.isPermissive) {
        warnings.push({
          severity: 'CRITICAL',
          code: 'FIRESTORE_PERMISSIVE_RULES',
          resource: 'firestore.rules',
          message: `CRITICAL: Local Firestore rules contain permissive/unauthenticated access (${permissive.reasons.join(' ')}) Live apply is blocked unless allowPermissiveRules=true is explicitly confirmed.`,
        });
      }
      const normalizedLocal = localRules.replace(/\r\n/g, '\n').trim();
      const normalizedCloud = cloudRules.replace(/\r\n/g, '\n').trim();
      if (normalizedLocal === normalizedCloud) {
        alreadyInCloud.push({
          kind: 'FIRESTORE_RULES',
          name: 'firestore.rules',
        });
      } else {
        toCreate.push({
          kind: 'FIRESTORE_RULES',
          name: 'firestore.rules',
          rulesText: localRules,
          isPermissive: permissive.isPermissive,
        });
      }
    } else if (cloudRules) {
      cloudOnly.push({
        kind: 'FIRESTORE_RULES',
        name: 'firestore.rules',
      });
    }

    const filterCols = (list) =>
      [...new Set((Array.isArray(list) ? list : []).map((c) => String(c || '').trim()).filter((c) => c && c !== '_cloudpulse_parity'))];

    const localCols = new Set(filterCols(local.collections));
    const cloudCols = new Set(filterCols(cloud.collections));

    for (const col of localCols) {
      if (cloudCols.has(col)) {
        alreadyInCloud.push({ kind: 'FIRESTORE_COLLECTION', name: col });
      } else {
        toCreate.push({
          kind: 'FIRESTORE_COLLECTION',
          name: col,
          detail: 'Schemaless collection (created implicitly on first document write).',
        });
      }
    }
    for (const col of cloudCols) {
      if (!localCols.has(col)) {
        cloudOnly.push({ kind: 'FIRESTORE_COLLECTION', name: col });
      }
    }
  } else if (type === 'DATASTORE') {
    const filterKinds = (list) =>
      [
        ...new Set(
          (Array.isArray(list) ? list : [])
            .map((k) => String(k || '').trim())
            .filter((k) => k && !k.startsWith('__') && k !== '_CloudSchemaSync')
        ),
      ];

    const localKinds = new Set(filterKinds(local.kinds));
    const cloudKinds = new Set(filterKinds(cloud.kinds));

    for (const kind of localKinds) {
      if (cloudKinds.has(kind)) {
        alreadyInCloud.push({ kind: 'DATASTORE_KIND', name: kind });
      } else {
        toCreate.push({
          kind: 'DATASTORE_KIND',
          name: kind,
          detail: 'Schema-on-write Datastore Kind (promote indexes via Terraform / gcloud).',
        });
      }
    }
    for (const kind of cloudKinds) {
      if (!localKinds.has(kind)) {
        cloudOnly.push({ kind: 'DATASTORE_KIND', name: kind });
      }
    }

    warnings.push({
      severity: 'INFO',
      code: 'DATASTORE_TERRAFORM_ONLY',
      message:
        'Cloud Datastore Kinds are created on write; use the generated Terraform HCL or gcloud index/import script to promote schema & composite indexes.',
    });
  } else if (type === 'ALLOYDB_OMNI') {
    const localTables = new Set(
      (Array.isArray(local.tables) ? local.tables : [])
        .map(normalizePgTableName)
        .filter((t) => t && !isInternalTable(t))
    );
    const cloudTables = new Set(
      (Array.isArray(cloud.tables) ? cloud.tables : [])
        .map(normalizePgTableName)
        .filter((t) => t && !isInternalTable(t))
    );
    const localDdl = String(local.ddl || '').trim();

    for (const tbl of localTables) {
      if (cloudTables.has(tbl)) {
        alreadyInCloud.push({ kind: 'ALLOYDB_TABLE', name: tbl });
      } else {
        toCreate.push({ kind: 'ALLOYDB_TABLE', name: tbl });
      }
    }
    for (const tbl of cloudTables) {
      if (!localTables.has(tbl)) {
        cloudOnly.push({ kind: 'ALLOYDB_TABLE', name: tbl });
      }
    }

    if (localDdl) {
      if (toCreate.length === 0 && localTables.size === 0) {
        toCreate.push({
          kind: 'ALLOYDB_DDL',
          name: 'schema.sql',
          ddl: localDdl,
        });
      } else if (toCreate.length > 0) {
        // Attach DDL to the first table item or store as dedicated DDL artifact metadata
        toCreate[0].ddl = localDdl;
      }
    }

    warnings.push({
      severity: 'INFO',
      code: 'ALLOYDB_SQL_MIGRATION_REQUIRED',
      message:
        'AlloyDB PostgreSQL schema migrations are applied via psql over private VPC / AlloyDB Auth Proxy or Terraform — live REST apply is intentionally disabled.',
    });
  }

  return {
    toCreate,
    alreadyInCloud,
    cloudOnly,
    warnings,
    summary: {
      toCreateCount: toCreate.length,
      alreadyInCloudCount: alreadyInCloud.length,
      cloudOnlyCount: cloudOnly.length,
    },
  };
}

/**
 * Compile strictly additive Terraform HCL (.tf) for items in `diff.toCreate`.
 */
export function compilePromoteTerraform({
  emulatorType,
  projectId,
  targetInstanceId = null,
  targetDatabaseId = null,
  diff = {},
} = {}) {
  const type = String(emulatorType || '').trim().toUpperCase();
  if (!SUPPORTED_PROMOTE_EMULATORS.has(type)) {
    throw new Error(`Unsupported emulatorType "${emulatorType}".`);
  }

  const safeProject = String(projectId || 'my-gcp-project').trim();
  const toCreate = Array.isArray(diff?.toCreate) ? diff.toCreate : [];
  const usedIdents = new Set();

  const blocks = [
    `# CloudPulse Local -> Cloud Additive Promote (${type})`,
    `# Target GCP Project: ${sanitizeCommentText(safeProject)}`,
    `# Strictly additive: existing cloud-only resources are untouched.`,
    '',
    'terraform {',
    '  required_providers {',
    '    google = {',
    '      source  = "hashicorp/google"',
    '      version = ">= 6.0.0"',
    '    }',
    '  }',
    '}',
    '',
    'provider "google" {',
    `  project = ${hclQuote(safeProject)}`,
    '}',
    '',
  ];

  if (toCreate.length === 0) {
    blocks.push('# No additive resources to create — local and cloud topologies are already in sync.');
    return `${blocks.join('\n')}\n`;
  }

  if (type === 'PUBSUB') {
    const topicIdentByName = new Map();
    for (const item of toCreate) {
      if (item.kind !== 'PUBSUB_TOPIC') continue;
      const ident = sanitizeHclIdent(item.name, 'topic', usedIdents);
      topicIdentByName.set(item.name, ident);
      blocks.push(
        `resource "google_pubsub_topic" "${ident}" {`,
        `  name    = ${hclQuote(item.name)}`,
        `  project = ${hclQuote(safeProject)}`,
        '}',
        ''
      );
    }
    for (const item of toCreate) {
      if (item.kind !== 'PUBSUB_SUBSCRIPTION') continue;
      const ident = sanitizeHclIdent(item.name, 'sub', usedIdents);
      const topicIdent = item.topicShortName ? topicIdentByName.get(item.topicShortName) : null;
      const topicExpr = topicIdent
        ? `google_pubsub_topic.${topicIdent}.id`
        : hclQuote(`projects/${safeProject}/topics/${item.topicShortName || 'default-topic'}`);
      const ack = Number(item.ackDeadlineSeconds) || 10;
      blocks.push(
        `resource "google_pubsub_subscription" "${ident}" {`,
        `  name                 = ${hclQuote(item.name)}`,
        `  project              = ${hclQuote(safeProject)}`,
        `  topic                = ${topicExpr}`,
        `  ack_deadline_seconds = ${ack}`,
        '}',
        ''
      );
    }
  } else if (type === 'SPANNER') {
    const inst = String(targetInstanceId || 'REPLACE_SPANNER_INSTANCE_ID').trim();
    const db = String(targetDatabaseId || 'REPLACE_SPANNER_DATABASE_ID').trim();
    const stmts = toCreate
      .filter((i) => i.kind === 'SPANNER_DDL' && i.statement)
      .map((i) => i.statement);
    const dbIdent = sanitizeHclIdent(`${inst}_${db}`, 'spanner_db', usedIdents);
    blocks.push(
      `resource "google_spanner_database" "${dbIdent}" {`,
      `  project             = ${hclQuote(safeProject)}`,
      `  instance            = ${hclQuote(inst)}`,
      `  name                = ${hclQuote(db)}`,
      '  deletion_protection = true',
      '  ddl = ['
    );
    for (const stmt of stmts) {
      blocks.push(`    ${hclQuote(stmt)},`);
    }
    blocks.push('  ]', '}', '');
  } else if (type === 'BIGTABLE') {
    const inst = String(targetInstanceId || 'REPLACE_BIGTABLE_INSTANCE_ID').trim();
    for (const item of toCreate) {
      if (item.kind === 'BIGTABLE_TABLE') {
        const ident = sanitizeHclIdent(item.tableName || item.name, 'bt_table', usedIdents);
        blocks.push(
          `resource "google_bigtable_table" "${ident}" {`,
          `  project       = ${hclQuote(safeProject)}`,
          `  instance_name = ${hclQuote(inst)}`,
          `  name          = ${hclQuote(item.tableName || item.name)}`
        );
        for (const fam of Array.isArray(item.columnFamilies) ? item.columnFamilies : []) {
          blocks.push('  column_family {', `    family = ${hclQuote(fam)}`, '  }');
        }
        blocks.push('}', '');
      }
    }

    const familyAdditions = toCreate.filter((i) => i.kind === 'BIGTABLE_COLUMN_FAMILY');
    if (familyAdditions.length > 0) {
      const grouped = new Map();
      for (const item of familyAdditions) {
        const list = grouped.get(item.tableName) || [];
        list.push(item.columnFamily);
        grouped.set(item.tableName, list);
      }
      blocks.push('# Additive column families for existing Cloud Bigtable tables (import table before apply):');
      for (const [tableName, fams] of grouped) {
        const ident = sanitizeHclIdent(`${tableName}_families`, 'bt_fam', usedIdents);
        blocks.push(
          `resource "google_bigtable_table" "${ident}" {`,
          `  project       = ${hclQuote(safeProject)}`,
          `  instance_name = ${hclQuote(inst)}`,
          `  name          = ${hclQuote(tableName)}`
        );
        for (const fam of fams) {
          blocks.push('  column_family {', `    family = ${hclQuote(fam)}`, '  }');
        }
        blocks.push('}', '');
      }
    }
  } else if (type === 'FIRESTORE') {
    const rulesItem = toCreate.find((i) => i.kind === 'FIRESTORE_RULES' && i.rulesText);
    if (rulesItem) {
      const safeRules = escapeHclHeredoc(rulesItem.rulesText);
      const delim = pickSafeHeredocDelimiter('RULES_EOF', safeRules);
      blocks.push(
        'resource "google_firebaserules_ruleset" "firestore_rules" {',
        `  project = ${hclQuote(safeProject)}`,
        '  source {',
        '    files {',
        '      name    = "firestore.rules"',
        `      content = <<${delim}`,
        safeRules,
        delim,
        '    }',
        '  }',
        '}',
        '',
        'resource "google_firebaserules_release" "firestore_release" {',
        `  project      = ${hclQuote(safeProject)}`,
        '  name         = "cloud.firestore"',
        '  ruleset_name = google_firebaserules_ruleset.firestore_rules.name',
        '}',
        ''
      );
    }
    const cols = toCreate.filter((i) => i.kind === 'FIRESTORE_COLLECTION');
    if (cols.length > 0) {
      blocks.push('# Local Firestore root collections (created automatically on first document write):');
      for (const col of cols) {
        blocks.push(`#   - ${sanitizeCommentText(col.name)}`);
      }
      blocks.push('');
    }
  } else if (type === 'DATASTORE') {
    const kinds = toCreate.filter((i) => i.kind === 'DATASTORE_KIND');
    blocks.push(
      '# Cloud Datastore Kinds discovered locally (schema-on-write).',
      '# Define composite indexes below as needed for production queries:',
      ''
    );
    for (const item of kinds) {
      const ident = sanitizeHclIdent(item.name, 'ds_index', usedIdents);
      blocks.push(
        `resource "google_datastore_index" "${ident}" {`,
        `  project = ${hclQuote(safeProject)}`,
        `  kind    = ${hclQuote(item.name)}`,
        '  properties {',
        '    name      = "created_at"',
        '    direction = "DESCENDING"',
        '  }',
        '}',
        ''
      );
    }
  } else if (type === 'ALLOYDB_OMNI') {
    const clusterId = String(targetInstanceId || 'alloydb-primary-cluster').trim();
    const clusterIdent = sanitizeHclIdent(clusterId, 'alloydb', usedIdents);
    blocks.push(
      '# AlloyDB PostgreSQL Cluster reference (apply local SQL schema via psql migration script):',
      `resource "google_alloydb_cluster" "${clusterIdent}" {`,
      `  project          = ${hclQuote(safeProject)}`,
      `  cluster_id       = ${hclQuote(clusterId)}`,
      '  location         = "us-central1"',
      '  database_version = "POSTGRES_18"',
      '  network_config {',
      `    network = ${hclQuote(`projects/${safeProject}/global/networks/default`)}`,
      '  }',
      '}',
      ''
    );
    const tables = toCreate.filter((i) => i.kind === 'ALLOYDB_TABLE');
    if (tables.length > 0) {
      blocks.push('# Local AlloyDB Omni tables queued for additive psql schema migration:');
      for (const t of tables) {
        blocks.push(`#   - ${sanitizeCommentText(t.name)}`);
      }
      blocks.push('');
    }
  }

  return `${blocks.join('\n').trimEnd()}\n`;
}

/**
 * Compile a POSIX-safe `#!/usr/bin/env bash` script (`set -euo pipefail`) using
 * `gcloud` / `cbt` / `psql` with single-quoted arguments.
 */
export function compilePromoteGcloudScript({
  emulatorType,
  projectId,
  targetInstanceId = null,
  targetDatabaseId = null,
  diff = {},
} = {}) {
  const type = String(emulatorType || '').trim().toUpperCase();
  if (!SUPPORTED_PROMOTE_EMULATORS.has(type)) {
    throw new Error(`Unsupported emulatorType "${emulatorType}".`);
  }

  const safeProject = String(projectId || 'my-gcp-project').trim();
  const qProject = shellSingleQuote(safeProject);
  const toCreate = Array.isArray(diff?.toCreate) ? diff.toCreate : [];

  const lines = [
    '#!/usr/bin/env bash',
    'set -euo pipefail',
    '',
    `# CloudPulse Local -> Cloud Additive Promote (${type})`,
    `# Target GCP Project: ${sanitizeCommentText(safeProject)}`,
    '# Strictly additive — existing cloud-only resources are never dropped.',
    '',
  ];

  if (toCreate.length === 0) {
    lines.push("echo 'No additive resources to promote — local and cloud topologies are in sync.'");
    return `${lines.join('\n')}\n`;
  }

  if (type === 'PUBSUB') {
    for (const item of toCreate) {
      if (item.kind !== 'PUBSUB_TOPIC') continue;
      const qTopic = shellSingleQuote(item.name);
      lines.push(`gcloud pubsub topics create ${qTopic} --project=${qProject} || true`);
    }
    for (const item of toCreate) {
      if (item.kind !== 'PUBSUB_SUBSCRIPTION') continue;
      const qSub = shellSingleQuote(item.name);
      const qTopic = shellSingleQuote(item.topicShortName || 'default-topic');
      const qAck = shellSingleQuote(String(Number(item.ackDeadlineSeconds) || 10));
      lines.push(
        `gcloud pubsub subscriptions create ${qSub} --topic=${qTopic} --ack-deadline=${qAck} --project=${qProject} || true`
      );
    }
  } else if (type === 'SPANNER') {
    const qInst = shellSingleQuote(targetInstanceId || 'REPLACE_SPANNER_INSTANCE_ID');
    const qDb = shellSingleQuote(targetDatabaseId || 'REPLACE_SPANNER_DATABASE_ID');
    for (const item of toCreate) {
      if (item.kind !== 'SPANNER_DDL' || !item.statement) continue;
      const qStmt = shellSingleQuote(item.statement);
      lines.push(
        `gcloud spanner databases ddl update ${qDb} --instance=${qInst} --project=${qProject} --ddl=${qStmt}`
      );
    }
  } else if (type === 'BIGTABLE') {
    const qInst = shellSingleQuote(targetInstanceId || 'REPLACE_BIGTABLE_INSTANCE_ID');
    for (const item of toCreate) {
      if (item.kind === 'BIGTABLE_TABLE') {
        const qTable = shellSingleQuote(item.tableName || item.name);
        lines.push(`cbt -project=${qProject} -instance=${qInst} createtable ${qTable} || true`);
        for (const fam of Array.isArray(item.columnFamilies) ? item.columnFamilies : []) {
          const qFam = shellSingleQuote(fam);
          lines.push(
            `cbt -project=${qProject} -instance=${qInst} createfamily ${qTable} ${qFam} || true`
          );
        }
      } else if (item.kind === 'BIGTABLE_COLUMN_FAMILY') {
        const qTable = shellSingleQuote(item.tableName);
        const qFam = shellSingleQuote(item.columnFamily);
        lines.push(
          `cbt -project=${qProject} -instance=${qInst} createfamily ${qTable} ${qFam} || true`
        );
      }
    }
  } else if (type === 'FIRESTORE') {
    const rulesItem = toCreate.find((i) => i.kind === 'FIRESTORE_RULES' && i.rulesText);
    if (rulesItem) {
      const rulesContent = String(rulesItem.rulesText).replace(/\r\n/g, '\n').replace(/\r/g, '\n');
      const delim = pickSafeHeredocDelimiter('FIRESTORE_RULES_EOF', rulesContent);
      lines.push(
        `cat <<'${delim}' > firestore.rules`,
        rulesContent,
        delim,
        '',
        `# Deploy ruleset to Cloud Firestore project ${sanitizeCommentText(safeProject)}:`,
        `firebase deploy --only firestore:rules --project=${qProject}`
      );
    }
    const cols = toCreate.filter((i) => i.kind === 'FIRESTORE_COLLECTION');
    if (cols.length > 0) {
      lines.push('', '# Discovered local Firestore collections (created automatically on first write):');
      for (const col of cols) {
        lines.push(`#   ${sanitizeCommentText(col.name)}`);
      }
    }
  } else if (type === 'DATASTORE') {
    lines.push(
      '# Cloud Datastore Kinds are schema-on-write. Deploy composite indexes with gcloud:',
      `gcloud datastore indexes create 'index.yaml' --project=${qProject}`,
      '',
      '# Local Datastore Kinds discovered:'
    );
    for (const item of toCreate) {
      if (item.kind === 'DATASTORE_KIND') {
        lines.push(`#   - ${sanitizeCommentText(item.name)}`);
      }
    }
  } else if (type === 'ALLOYDB_OMNI') {
    const qDb = shellSingleQuote(targetDatabaseId || 'postgres');
    const ddlItem = toCreate.find((i) => i.ddl);
    lines.push(
      '# Connect via AlloyDB Auth Proxy or Private Service Connect before running:',
      'ALLOYDB_HOST="${ALLOYDB_HOST:-127.0.0.1}"',
      'ALLOYDB_PORT="${ALLOYDB_PORT:-5432}"',
      'ALLOYDB_USER="${ALLOYDB_USER:-postgres}"',
      `ALLOYDB_DB=${qDb}`,
      ''
    );
    if (ddlItem?.ddl) {
      const ddlContent = String(ddlItem.ddl).replace(/\r\n/g, '\n').replace(/\r/g, '\n');
      const delim = pickSafeHeredocDelimiter('ALLOYDB_DDL_EOF', ddlContent);
      lines.push(
        `psql -v ON_ERROR_STOP=1 -h "$ALLOYDB_HOST" -p "$ALLOYDB_PORT" -U "$ALLOYDB_USER" -d "$ALLOYDB_DB" <<'${delim}'`,
        ddlContent,
        delim
      );
    } else {
      lines.push(
        '# Export local AlloyDB Omni schema and apply to Cloud AlloyDB:',
        `pg_dump --schema-only --no-owner --no-privileges -h '127.0.0.1' -p '5433' -U 'postgres' -d ${qDb} | psql -v ON_ERROR_STOP=1 -h "$ALLOYDB_HOST" -p "$ALLOYDB_PORT" -U "$ALLOYDB_USER" -d "$ALLOYDB_DB"`
      );
    }
  }

  return `${lines.join('\n').trimEnd()}\n`;
}
