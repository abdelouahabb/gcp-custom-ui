// Pure helpers for Cloud Spanner Emulator REST error extraction, SQL splitting,
// statement classification, and dialect-aware diagnostics.

const DDL_START_RE =
  /^(CREATE|ALTER|DROP|RENAME)\s+(OR\s+REPLACE\s+)?(TABLE|UNIQUE\s+INDEX|NULL_FILTERED\s+INDEX|INDEX|VIEW|CHANGE\s+STREAM|PROPERTY\s+GRAPH|SEQUENCE|SCHEMA|ROLE|MODEL|LOCALITY\s+GROUP|PROTO\s+BUNDLE|SEARCH\s+INDEX|VECTOR\s+INDEX|PLACEMENT)/i;

const DML_START_RE = /^(INSERT|UPDATE|DELETE|MERGE)\b/i;

const GOOGLESQL_SYNTAX_RE =
  /\b(INT64|FLOAT64|STRING\s*\(|BYTES\s*\(|STRUCT\s*<|ARRAY\s*<|INTERLEAVE\s+IN\s+PARENT|PROPERTY\s+GRAPH|NULL_FILTERED\s+INDEX)\b|`[^`]+`/i;

const POSTGRESQL_SYNTAX_RE =
  /\b(VARCHAR\s*\(|BIGINT|DOUBLE\s+PRECISION|SERIAL|BIGSERIAL|TIMESTAMPTZ|BYTEA|TEXT\b|BOOLEAN\b)\b|table_schema\s*=\s*'public'/i;

/**
 * Extracts the real human-readable error message from a Spanner Emulator REST
 * response (handles gRPC-gateway top-level `{ code, message, details }`,
 * nested `{ error: { code, message } }`, LRO errors, and plain strings).
 */
export function extractSpannerError(res, fallback = 'Spanner request failed.') {
  const httpStatus = Number(res?.status) || null;
  const data = res?.data;

  let rawMessage = '';
  let grpcCode = null;
  const detailNotes = [];

  if (typeof data === 'string' && data.trim()) {
    rawMessage = data.trim();
  } else if (data && typeof data === 'object') {
    const errObj = data.error && typeof data.error === 'object' ? data.error : null;
    if (errObj) {
      if (typeof errObj.message === 'string' && errObj.message.trim()) {
        rawMessage = errObj.message.trim();
      }
      if (errObj.code !== undefined && errObj.code !== null) {
        grpcCode = errObj.code;
      }
      if (Array.isArray(errObj.details)) {
        for (const d of errObj.details) {
          if (typeof d?.description === 'string' && d.description.trim()) {
            detailNotes.push(d.description.trim());
          }
        }
      }
    }

    if (!rawMessage && typeof data.message === 'string' && data.message.trim()) {
      rawMessage = data.message.trim();
    }
    if (grpcCode === null && data.code !== undefined && data.code !== null) {
      grpcCode = data.code;
    }
    if (Array.isArray(data.details)) {
      for (const d of data.details) {
        if (typeof d?.description === 'string' && d.description.trim()) {
          detailNotes.push(d.description.trim());
        }
        if (Array.isArray(d?.fieldViolations)) {
          for (const fv of d.fieldViolations) {
            if (fv?.description) {
              detailNotes.push(
                fv.field ? `${fv.field}: ${fv.description}` : String(fv.description)
              );
            }
          }
        }
      }
    }
  }

  let message = rawMessage || fallback;
  if (detailNotes.length > 0) {
    const extra = detailNotes.filter((n) => !message.includes(n)).slice(0, 2);
    if (extra.length > 0) {
      message = `${message} (${extra.join('; ')})`;
    }
  }

  return {
    message,
    grpcCode,
    httpStatus,
  };
}

/**
 * Strips leading whitespace, `-- ...` line comments, and `/* ... *\/` block comments.
 */
export function stripLeadingSqlComments(sql) {
  let s = String(sql || '');
  let changed = true;
  while (changed) {
    changed = false;
    const trimmed = s.trimStart();
    if (trimmed.length !== s.length) {
      s = trimmed;
      changed = true;
    }
    if (s.startsWith('--')) {
      const nl = s.indexOf('\n');
      s = nl === -1 ? '' : s.slice(nl + 1);
      changed = true;
    } else if (s.startsWith('/*')) {
      const end = s.indexOf('*/');
      s = end === -1 ? '' : s.slice(end + 2);
      changed = true;
    }
  }
  return s.trim();
}

/**
 * Splits a SQL script on semicolons while respecting single/double/backtick quotes
 * and `--` / `/* *\/` comments.
 */
export function splitSqlStatements(sql) {
  const input = String(sql || '');
  const statements = [];
  let current = '';
  let quote = null; // "'", '"', or '`'
  let inLineComment = false;
  let inBlockComment = false;

  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    const next = input[i + 1];

    if (inLineComment) {
      current += ch;
      if (ch === '\n') inLineComment = false;
      continue;
    }

    if (inBlockComment) {
      current += ch;
      if (ch === '*' && next === '/') {
        current += next;
        i += 1;
        inBlockComment = false;
      }
      continue;
    }

    if (quote) {
      current += ch;
      if (ch === '\\' && quote !== '`' && next !== undefined) {
        current += next;
        i += 1;
        continue;
      }
      if (ch === quote) {
        if (next === quote) {
          // Escaped doubled quote (e.g. '' in SQL)
          current += next;
          i += 1;
        } else {
          quote = null;
        }
      }
      continue;
    }

    if (ch === '-' && next === '-') {
      inLineComment = true;
      current += ch + next;
      i += 1;
      continue;
    }

    if (ch === '/' && next === '*') {
      inBlockComment = true;
      current += ch + next;
      i += 1;
      continue;
    }

    if (ch === "'" || ch === '"' || ch === '`') {
      quote = ch;
      current += ch;
      continue;
    }

    if (ch === ';') {
      const cleaned = stripLeadingSqlComments(current);
      if (cleaned) statements.push(cleaned);
      current = '';
      continue;
    }

    current += ch;
  }

  const tail = stripLeadingSqlComments(current);
  if (tail) statements.push(tail);
  return statements;
}

/**
 * Classifies a single SQL statement as DDL, DML, or QUERY.
 */
export function classifySpannerStatement(stmt) {
  const head = stripLeadingSqlComments(stmt);
  if (!head) return 'QUERY';
  if (DDL_START_RE.test(head)) return 'DDL';
  if (DML_START_RE.test(head)) return 'DML';
  return 'QUERY';
}

/**
 * Extracts table names referenced in FROM, JOIN, INSERT INTO, UPDATE, or DELETE FROM clauses.
 */
export function extractReferencedTableNames(sql) {
  const cleaned = stripLeadingSqlComments(sql);
  const found = new Set();
  const re =
    /\b(?:FROM|JOIN|INSERT\s+(?:OR\s+(?:UPDATE|IGNORE)\s+)?INTO|UPDATE|DELETE\s+FROM)\s+[`"]?([a-zA-Z_][a-zA-Z0-9_]*)[`"]?/gi;
  let m;
  while ((m = re.exec(cleaned)) !== null) {
    const name = m[1];
    if (name && !/^(SELECT|VALUES|SET|WHERE|INFORMATION_SCHEMA)$/i.test(name)) {
      found.add(name);
    }
  }
  return Array.from(found);
}

/**
 * Produces an actionable, dialect-aware troubleshooting hint for common Spanner Emulator errors.
 */
export function buildSpannerErrorHint({
  message = '',
  sql = '',
  databaseDialect = '',
  instanceId = 'local-instance',
  databaseId = 'local-db',
  httpStatus = null,
  existingTables = null,
  missingTables = null,
} = {}) {
  const msg = String(message || '');
  const stmt = String(sql || '');
  const dialect = String(databaseDialect || '').toUpperCase();

  if (Array.isArray(missingTables) && missingTables.length > 0) {
    const avail =
      Array.isArray(existingTables) && existingTables.length > 0
        ? existingTables.join(', ')
        : '(none — database is empty)';
    return `Table(s) not found in "${instanceId}/${databaseId}": ${missingTables.join(', ')}. Existing tables: ${avail}. Run "1. Graph Tables DDL" (or CREATE TABLE ...) first before inserting or querying rows.`;
  }

  if (/instance not found|database not found/i.test(msg) || httpStatus === 404) {
    return `Local database "${instanceId}/${databaseId}" does not exist yet. Click "Bootstrap Local Instance & DB" first, or pick an existing database chip on the left.`;
  }

  if (/failed to marshal error message/i.test(msg)) {
    const head = stripLeadingSqlComments(stmt);
    if (/^INSERT\b/i.test(head) && !/^INSERT\s+OR\s+(?:UPDATE|IGNORE)\b/i.test(head)) {
      return 'Spanner Emulator REST gateway quirk (gRPC 13): usually caused by a duplicate primary key, missing column, or foreign-key/constraint violation whose gRPC error detail cannot be JSON-marshaled by gateway_main. Use "INSERT OR UPDATE INTO ..." (GoogleSQL) or "ON CONFLICT DO NOTHING" (PostgreSQL), and verify column names/types in the Schema Explorer.';
    }
    return 'Spanner Emulator REST gateway quirk (gRPC 13): the emulator rejected this statement (typically a missing column, type mismatch, foreign-key violation, or syntax error) and gateway_main failed to JSON-marshal the gRPC error detail. Check column names and types in the Schema Explorer on the left.';
  }

  if (/duplicate name in schema|already exists/i.test(msg)) {
    return 'Object already exists in this local database. Use "CREATE TABLE IF NOT EXISTS ..." (or "CREATE OR REPLACE ..."), drop the existing object, or click "Reset State".';
  }

  if (dialect === 'POSTGRESQL' && GOOGLESQL_SYNTAX_RE.test(stmt)) {
    return `Dialect mismatch: "${instanceId}/${databaseId}" uses POSTGRESQL, but this statement uses GoogleSQL syntax (e.g. INT64, STRING(N), FLOAT64, or INTERLEAVE IN PARENT). Switch to a GoogleSQL database or use PostgreSQL DDL (BIGINT, VARCHAR(128), DOUBLE PRECISION, PRIMARY KEY inside parentheses).`;
  }

  if (dialect === 'GOOGLE_STANDARD_SQL' && POSTGRESQL_SYNTAX_RE.test(stmt)) {
    return `Dialect mismatch: "${instanceId}/${databaseId}" uses GOOGLE_STANDARD_SQL, but this statement uses PostgreSQL syntax (e.g. VARCHAR, BIGINT, table_schema = 'public'). Switch to a POSTGRESQL database or use GoogleSQL types (INT64, STRING(N), FLOAT64).`;
  }

  if (/property graph/i.test(stmt) && /syntax|unimplemented|not supported|invalid/i.test(msg)) {
    return 'Spanner Property Graph DDL requires a GOOGLE_STANDARD_SQL database and a recent cloud-spanner-emulator binary (ensure node/edge tables exist first).';
  }

  if (/syntax error|expecting|parse error|unrecognized/i.test(msg)) {
    const dialectLabel = dialect || 'GOOGLE_STANDARD_SQL';
    return `Check SQL syntax for the active database dialect (${dialectLabel}). Multi-statement DDL requires semicolons between statements.`;
  }

  if (/table not found|does not exist/i.test(msg)) {
    return 'Referenced table does not exist in this database yet. Run the Create Tables DDL template first.';
  }

  return '';
}
