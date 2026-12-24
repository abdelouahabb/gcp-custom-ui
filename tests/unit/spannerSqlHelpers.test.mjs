import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  extractSpannerError,
  stripLeadingSqlComments,
  splitSqlStatements,
  classifySpannerStatement,
  extractReferencedTableNames,
  buildSpannerErrorHint,
} from '../../server/lib/spannerSqlHelpers.js';

describe('Spanner SQL Helpers', () => {
  it('extractSpannerError reads gRPC-gateway top-level message and code', () => {
    const res = {
      status: 400,
      data: {
        code: 3,
        message: 'Error parsing Spanner DDL statement: syntax error at or near "INT64"',
        details: [{ description: 'Invalid DDL in POSTGRESQL dialect.' }],
      },
    };
    const out = extractSpannerError(res, 'Spanner DDL failed (HTTP 400).');
    assert.equal(out.grpcCode, 3);
    assert.equal(out.httpStatus, 400);
    assert.match(out.message, /syntax error at or near "INT64"/);
    assert.match(out.message, /Invalid DDL in POSTGRESQL dialect/);
  });

  it('extractSpannerError reads nested Google API / LRO error.message', () => {
    const res = {
      status: 200,
      data: {
        name: 'projects/p/instances/i/databases/d/operations/op1',
        done: true,
        error: { code: 6, message: 'Duplicate name in schema: FinAccount.' },
      },
    };
    const out = extractSpannerError(res, 'Fallback');
    assert.equal(out.grpcCode, 6);
    assert.equal(out.message, 'Duplicate name in schema: FinAccount.');
  });

  it('stripLeadingSqlComments removes -- and /* */ comments', () => {
    const sql = '-- bootstrap table\n/* multi\nline */\n  CREATE TABLE t (id INT64) PRIMARY KEY (id)';
    assert.equal(stripLeadingSqlComments(sql), 'CREATE TABLE t (id INT64) PRIMARY KEY (id)');
  });

  it('splitSqlStatements respects quoted semicolons and comments', () => {
    const sql = `
      -- create table; with semicolon in comment
      CREATE TABLE IF NOT EXISTS Notes (
        id INT64 NOT NULL,
        body STRING(MAX) DEFAULT 'a;b'
      ) PRIMARY KEY (id);
      INSERT INTO Notes (id, body) VALUES (1, 'hello; world');
    `;
    const stmts = splitSqlStatements(sql);
    assert.equal(stmts.length, 2);
    assert.equal(classifySpannerStatement(stmts[0]), 'DDL');
    assert.equal(classifySpannerStatement(stmts[1]), 'DML');
    assert.match(stmts[1], /'hello; world'/);
  });

  it('buildSpannerErrorHint detects PostgreSQL vs GoogleSQL dialect mismatch', () => {
    const hint = buildSpannerErrorHint({
      message: 'syntax error at or near "INT64"',
      sql: 'CREATE TABLE FinAccount (id INT64 NOT NULL, owner STRING(128)) PRIMARY KEY (id)',
      databaseDialect: 'POSTGRESQL',
      instanceId: 'local-instance2',
      databaseId: 'local-db',
      httpStatus: 400,
    });
    assert.match(hint, /Dialect mismatch/i);
    assert.match(hint, /POSTGRESQL/);
    assert.match(hint, /BIGINT/);
  });

  it('buildSpannerErrorHint detects duplicate schema objects and missing databases', () => {
    const dupHint = buildSpannerErrorHint({
      message: 'Duplicate name in schema: FinAccount.',
      databaseDialect: 'GOOGLE_STANDARD_SQL',
    });
    assert.match(dupHint, /IF NOT EXISTS/);

    const missingHint = buildSpannerErrorHint({
      message: 'Database not found: projects/p/instances/i/databases/d',
      instanceId: 'local-instance',
      databaseId: 'local-db',
      httpStatus: 404,
    });
    assert.match(missingHint, /Bootstrap Local Instance & DB/);

    const marshalHint = buildSpannerErrorHint({
      message: 'failed to marshal error message',
      sql: "INSERT INTO FinAccount (id, owner) VALUES (1, 'Vault')",
      databaseDialect: 'GOOGLE_STANDARD_SQL',
      httpStatus: 500,
    });
    assert.match(marshalHint, /duplicate primary key/i);
    assert.match(marshalHint, /INSERT OR UPDATE/i);

    const missingTableHint = buildSpannerErrorHint({
      message: 'Table not found: FinAccount does not exist in "empty-inst/empty-db".',
      sql: "INSERT OR UPDATE INTO FinAccount (id, owner) VALUES (1, 'Vault')",
      databaseDialect: 'GOOGLE_STANDARD_SQL',
      instanceId: 'empty-inst',
      databaseId: 'empty-db',
      existingTables: [],
      missingTables: ['FinAccount'],
    });
    assert.match(missingTableHint, /Table\(s\) not found/);
    assert.match(missingTableHint, /FinAccount/);
    assert.match(missingTableHint, /1\. Graph Tables DDL/);

    assert.deepEqual(
      extractReferencedTableNames("INSERT OR UPDATE INTO FinAccount (id) VALUES (1)"),
      ['FinAccount']
    );
    assert.deepEqual(
      extractReferencedTableNames('SELECT * FROM FinAccount JOIN FinTransfer USING (id)'),
      ['FinAccount', 'FinTransfer']
    );
  });
});
