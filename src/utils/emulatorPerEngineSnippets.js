/**
 * Pure per-engine "Connect Your Code" environment & SDK snippet generator
 * for all 6 CloudPulse Local Cloud Emulators:
 *   PUBSUB, FIRESTORE, DATASTORE, SPANNER, BIGTABLE, ALLOYDB_OMNI
 *
 * Zero hardcoded personal project IDs or fixed ports: every snippet injects
 * the live projectId, hostPort, and (for AlloyDB Omni) pgUrl from the card.
 */

export const SUPPORTED_EMULATOR_TYPES = [
  'PUBSUB',
  'FIRESTORE',
  'DATASTORE',
  'SPANNER',
  'BIGTABLE',
  'ALLOYDB_OMNI',
];

function sanitizeProjectId(projectId) {
  const trimmed = String(projectId || '').trim();
  return trimmed || 'local-project';
}

function sanitizeHostPort(hostPort) {
  const trimmed = String(hostPort || '').trim();
  return trimmed || '127.0.0.1:0';
}

function escapePosixSingleQuoted(val) {
  return `'${String(val).replace(/'/g, `'\\''`)}'`;
}

function escapeJsSingleQuoted(val) {
  return String(val)
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/\r/g, '\\r')
    .replace(/\n/g, '\\n');
}

function escapeDoubleQuotedLiteral(val) {
  return JSON.stringify(String(val));
}

function formatDotenvValue(val) {
  const str = String(val);
  if (str === '') return '""';
  if (/[\s#"'`$\\\r\n]/.test(str)) {
    const escaped = str
      .replace(/\\/g, '\\\\')
      .replace(/"/g, '\\"')
      .replace(/\r/g, '\\r')
      .replace(/\n/g, '\\n');
    return `"${escaped}"`;
  }
  return str;
}

function resolvePgUrl(pgUrl, hostPort) {
  const explicit = String(pgUrl || '').trim();
  if (explicit) return explicit;
  return `postgresql://postgres:localdevpass@${hostPort}/postgres`;
}

function buildPubSubTabs(projectId, hostPort) {
  const jsHost = escapeJsSingleQuoted(hostPort);
  const jsProj = escapeJsSingleQuoted(projectId);
  const dqHost = escapeDoubleQuotedLiteral(hostPort);
  const dqProj = escapeDoubleQuotedLiteral(projectId);
  const urlTopics = escapePosixSingleQuoted(
    `http://${hostPort}/v1/projects/${encodeURIComponent(projectId)}/topics`
  );
  const urlCreateTopic = escapePosixSingleQuoted(
    `http://${hostPort}/v1/projects/${encodeURIComponent(projectId)}/topics/orders-events`
  );

  return [
    {
      id: 'node',
      label: 'Node.js (@google-cloud/pubsub)',
      shortLabel: 'Node.js',
      code: [
        `// npm install @google-cloud/pubsub`,
        `import { PubSub } from '@google-cloud/pubsub';`,
        ``,
        `process.env.PUBSUB_EMULATOR_HOST = '${jsHost}';`,
        `const pubsub = new PubSub({ projectId: '${jsProj}' });`,
        ``,
        `const [topic] = await pubsub.topic('orders-events').get({ autoCreate: true });`,
        `const messageId = await topic.publishMessage({ json: { event: 'order.created' } });`,
        `console.log('Published to local Pub/Sub:', messageId);`,
      ].join('\n'),
    },
    {
      id: 'python',
      label: 'Python (google-cloud-pubsub)',
      shortLabel: 'Python',
      code: [
        `# pip install google-cloud-pubsub`,
        `import os`,
        `from google.cloud import pubsub_v1`,
        ``,
        `os.environ["PUBSUB_EMULATOR_HOST"] = ${dqHost}`,
        `publisher = pubsub_v1.PublisherClient()`,
        `topic_path = publisher.topic_path(${dqProj}, "orders-events")`,
        ``,
        `future = publisher.publish(topic_path, b'{"event": "order.created"}')`,
        `print("Published message ID:", future.result())`,
      ].join('\n'),
    },
    {
      id: 'go',
      label: 'Go (cloud.google.com/go/pubsub)',
      shortLabel: 'Go',
      code: [
        `// go get cloud.google.com/go/pubsub`,
        `package main`,
        ``,
        `import (`,
        `\t"context"`,
        `\t"fmt"`,
        `\t"os"`,
        ``,
        `\t"cloud.google.com/go/pubsub"`,
        `)`,
        ``,
        `func main() {`,
        `\t_ = os.Setenv("PUBSUB_EMULATOR_HOST", ${dqHost})`,
        `\tctx := context.Background()`,
        `\tclient, err := pubsub.NewClient(ctx, ${dqProj})`,
        `\tif err != nil { panic(err) }`,
        `\tdefer client.Close()`,
        `\tmsgID, err := client.Topic("orders-events").Publish(ctx, &pubsub.Message{Data: []byte("hello")}).Get(ctx)`,
        `\tif err != nil { panic(err) }`,
        `\tfmt.Println("Published:", msgID)`,
        `}`,
      ].join('\n'),
    },
    {
      id: 'cli',
      label: 'cURL (REST)',
      shortLabel: 'cURL',
      code: [
        `# List topics on the local Pub/Sub emulator`,
        `curl -s ${urlTopics}`,
        ``,
        `# Create a topic`,
        `curl -s -X PUT ${urlCreateTopic}`,
      ].join('\n'),
    },
  ];
}

function buildFirestoreTabs(projectId, hostPort) {
  const jsHost = escapeJsSingleQuoted(hostPort);
  const jsProj = escapeJsSingleQuoted(projectId);
  const dqHost = escapeDoubleQuotedLiteral(hostPort);
  const dqProj = escapeDoubleQuotedLiteral(projectId);
  const urlList = escapePosixSingleQuoted(
    `http://${hostPort}/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/orders`
  );
  const urlUpsert = escapePosixSingleQuoted(
    `http://${hostPort}/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/orders/order-1001`
  );

  return [
    {
      id: 'node',
      label: 'Node.js (@google-cloud/firestore)',
      shortLabel: 'Node.js',
      code: [
        `// npm install @google-cloud/firestore`,
        `import { Firestore } from '@google-cloud/firestore';`,
        ``,
        `process.env.FIRESTORE_EMULATOR_HOST = '${jsHost}';`,
        `const db = new Firestore({ projectId: '${jsProj}' });`,
        ``,
        `const ref = db.collection('orders').doc('order-1001');`,
        `await ref.set({ status: 'PAID', updatedAt: new Date().toISOString() });`,
        `console.log((await ref.get()).data());`,
      ].join('\n'),
    },
    {
      id: 'python',
      label: 'Python (google-cloud-firestore)',
      shortLabel: 'Python',
      code: [
        `# pip install google-cloud-firestore`,
        `import os`,
        `from google.cloud import firestore`,
        ``,
        `os.environ["FIRESTORE_EMULATOR_HOST"] = ${dqHost}`,
        `db = firestore.Client(project=${dqProj})`,
        ``,
        `doc_ref = db.collection("orders").document("order-1001")`,
        `doc_ref.set({"status": "PAID"})`,
        `print(doc_ref.get().to_dict())`,
      ].join('\n'),
    },
    {
      id: 'go',
      label: 'Go (cloud.google.com/go/firestore)',
      shortLabel: 'Go',
      code: [
        `// go get cloud.google.com/go/firestore`,
        `package main`,
        ``,
        `import (`,
        `\t"context"`,
        `\t"fmt"`,
        `\t"os"`,
        ``,
        `\t"cloud.google.com/go/firestore"`,
        `)`,
        ``,
        `func main() {`,
        `\t_ = os.Setenv("FIRESTORE_EMULATOR_HOST", ${dqHost})`,
        `\tctx := context.Background()`,
        `\tclient, err := firestore.NewClient(ctx, ${dqProj})`,
        `\tif err != nil { panic(err) }`,
        `\tdefer client.Close()`,
        `\t_, err = client.Collection("orders").Doc("order-1001").Set(ctx, map[string]any{"status": "PAID"})`,
        `\tif err != nil { panic(err) }`,
        `\tfmt.Println("Wrote document to local Firestore")`,
        `}`,
      ].join('\n'),
    },
    {
      id: 'cli',
      label: 'cURL (REST)',
      shortLabel: 'cURL',
      code: [
        `# List documents in the "orders" collection`,
        `curl -s ${urlList}`,
        ``,
        `# Upsert a document`,
        `curl -s -X PATCH ${urlUpsert} \\`,
        `  -H 'Content-Type: application/json' \\`,
        `  -d '{"fields":{"status":{"stringValue":"PAID"}}}'`,
      ].join('\n'),
    },
  ];
}

function buildDatastoreTabs(projectId, hostPort) {
  const jsHost = escapeJsSingleQuoted(hostPort);
  const jsProj = escapeJsSingleQuoted(projectId);
  const dqHost = escapeDoubleQuotedLiteral(hostPort);
  const dqProj = escapeDoubleQuotedLiteral(projectId);
  const urlQuery = escapePosixSingleQuoted(
    `http://${hostPort}/v1/projects/${encodeURIComponent(projectId)}:runQuery`
  );

  return [
    {
      id: 'node',
      label: 'Node.js (@google-cloud/datastore)',
      shortLabel: 'Node.js',
      code: [
        `// npm install @google-cloud/datastore`,
        `import { Datastore } from '@google-cloud/datastore';`,
        ``,
        `process.env.DATASTORE_EMULATOR_HOST = '${jsHost}';`,
        `const datastore = new Datastore({ projectId: '${jsProj}' });`,
        ``,
        `const key = datastore.key(['Customer', 'customer-1001']);`,
        `await datastore.save({ key, data: { email: 'dev@example.com', active: true } });`,
        `const [entity] = await datastore.get(key);`,
        `console.log(entity);`,
      ].join('\n'),
    },
    {
      id: 'python',
      label: 'Python (google-cloud-datastore)',
      shortLabel: 'Python',
      code: [
        `# pip install google-cloud-datastore`,
        `import os`,
        `from google.cloud import datastore`,
        ``,
        `os.environ["DATASTORE_EMULATOR_HOST"] = ${dqHost}`,
        `client = datastore.Client(project=${dqProj})`,
        ``,
        `key = client.key("Customer", "customer-1001")`,
        `entity = datastore.Entity(key=key)`,
        `entity.update({"email": "dev@example.com", "active": True})`,
        `client.put(entity)`,
        `print(dict(client.get(key)))`,
      ].join('\n'),
    },
    {
      id: 'go',
      label: 'Go (cloud.google.com/go/datastore)',
      shortLabel: 'Go',
      code: [
        `// go get cloud.google.com/go/datastore`,
        `package main`,
        ``,
        `import (`,
        `\t"context"`,
        `\t"fmt"`,
        `\t"os"`,
        ``,
        `\t"cloud.google.com/go/datastore"`,
        `)`,
        ``,
        `type Customer struct { Email string; Active bool }`,
        ``,
        `func main() {`,
        `\t_ = os.Setenv("DATASTORE_EMULATOR_HOST", ${dqHost})`,
        `\tctx := context.Background()`,
        `\tclient, err := datastore.NewClient(ctx, ${dqProj})`,
        `\tif err != nil { panic(err) }`,
        `\tdefer client.Close()`,
        `\tkey := datastore.NameKey("Customer", "customer-1001", nil)`,
        `\t_, err = client.Put(ctx, key, &Customer{Email: "dev@example.com", Active: true})`,
        `\tif err != nil { panic(err) }`,
        `\tfmt.Println("Saved entity to local Datastore")`,
        `}`,
      ].join('\n'),
    },
    {
      id: 'cli',
      label: 'cURL (REST)',
      shortLabel: 'cURL',
      code: [
        `# Run a Datastore Kind query against the local emulator`,
        `curl -s -X POST ${urlQuery} \\`,
        `  -H 'Content-Type: application/json' \\`,
        `  -d '{"query":{"kind":[{"name":"Customer"}]}}'`,
      ].join('\n'),
    },
  ];
}

function buildSpannerTabs(projectId, hostPort) {
  const jsHost = escapeJsSingleQuoted(hostPort);
  const jsProj = escapeJsSingleQuoted(projectId);
  const dqHost = escapeDoubleQuotedLiteral(hostPort);
  const dqProj = escapeDoubleQuotedLiteral(projectId);
  const dqDbPath = escapeDoubleQuotedLiteral(
    `projects/${projectId}/instances/local-instance/databases/local-db`
  );
  const shHost = escapePosixSingleQuoted(hostPort);
  const shProj = escapePosixSingleQuoted(projectId);

  return [
    {
      id: 'node',
      label: 'Node.js (@google-cloud/spanner)',
      shortLabel: 'Node.js',
      code: [
        `// npm install @google-cloud/spanner`,
        `import { Spanner } from '@google-cloud/spanner';`,
        ``,
        `process.env.SPANNER_EMULATOR_HOST = '${jsHost}';`,
        `const spanner = new Spanner({ projectId: '${jsProj}' });`,
        `const db = spanner.instance('local-instance').database('local-db');`,
        ``,
        `const [rows] = await db.run({ sql: 'SELECT 1 AS ok' });`,
        `console.log(rows.map((r) => r.toJSON()));`,
      ].join('\n'),
    },
    {
      id: 'python',
      label: 'Python (google-cloud-spanner)',
      shortLabel: 'Python',
      code: [
        `# pip install google-cloud-spanner`,
        `import os`,
        `from google.cloud import spanner`,
        ``,
        `os.environ["SPANNER_EMULATOR_HOST"] = ${dqHost}`,
        `client = spanner.Client(project=${dqProj})`,
        `database = client.instance("local-instance").database("local-db")`,
        ``,
        `with database.snapshot() as snapshot:`,
        `    for row in snapshot.execute_sql("SELECT 1 AS ok"):`,
        `        print(row)`,
      ].join('\n'),
    },
    {
      id: 'go',
      label: 'Go (cloud.google.com/go/spanner)',
      shortLabel: 'Go',
      code: [
        `// go get cloud.google.com/go/spanner`,
        `package main`,
        ``,
        `import (`,
        `\t"context"`,
        `\t"fmt"`,
        `\t"os"`,
        ``,
        `\t"cloud.google.com/go/spanner"`,
        `)`,
        ``,
        `func main() {`,
        `\t_ = os.Setenv("SPANNER_EMULATOR_HOST", ${dqHost})`,
        `\tctx := context.Background()`,
        `\tdbPath := ${dqDbPath}`,
        `\tclient, err := spanner.NewClient(ctx, dbPath)`,
        `\tif err != nil { panic(err) }`,
        `\tdefer client.Close()`,
        `\titer := client.Single().Query(ctx, spanner.Statement{SQL: "SELECT 1"})`,
        `\tdefer iter.Stop()`,
        `\tfmt.Println("Connected to local Spanner emulator")`,
        `}`,
      ].join('\n'),
    },
    {
      id: 'cli',
      label: 'gcloud spanner',
      shortLabel: 'gcloud',
      code: [
        `export SPANNER_EMULATOR_HOST=${shHost}`,
        `gcloud spanner instances list --project=${shProj}`,
        `gcloud spanner databases execute-sql local-db \\`,
        `  --instance=local-instance \\`,
        `  --project=${shProj} \\`,
        `  --sql='SELECT 1 AS ok'`,
      ].join('\n'),
    },
  ];
}

function buildBigtableTabs(projectId, hostPort) {
  const jsHost = escapeJsSingleQuoted(hostPort);
  const jsProj = escapeJsSingleQuoted(projectId);
  const dqHost = escapeDoubleQuotedLiteral(hostPort);
  const dqProj = escapeDoubleQuotedLiteral(projectId);
  const shHost = escapePosixSingleQuoted(hostPort);
  const shProj = escapePosixSingleQuoted(projectId);

  return [
    {
      id: 'node',
      label: 'Node.js (@google-cloud/bigtable)',
      shortLabel: 'Node.js',
      code: [
        `// npm install @google-cloud/bigtable`,
        `import { Bigtable } from '@google-cloud/bigtable';`,
        ``,
        `process.env.BIGTABLE_EMULATOR_HOST = '${jsHost}';`,
        `const bigtable = new Bigtable({ projectId: '${jsProj}' });`,
        `const table = bigtable.instance('local-bt').table('telemetry');`,
        ``,
        `const [rows] = await table.getRows({ limit: 5 });`,
        `console.log('Bigtable rows:', rows.length);`,
      ].join('\n'),
    },
    {
      id: 'python',
      label: 'Python (google-cloud-bigtable)',
      shortLabel: 'Python',
      code: [
        `# pip install google-cloud-bigtable`,
        `import os`,
        `from google.cloud import bigtable`,
        ``,
        `os.environ["BIGTABLE_EMULATOR_HOST"] = ${dqHost}`,
        `client = bigtable.Client(project=${dqProj}, admin=True)`,
        `table = client.instance("local-bt").table("telemetry")`,
        ``,
        `for row in table.read_rows(limit=5):`,
        `    print(row.row_key)`,
      ].join('\n'),
    },
    {
      id: 'go',
      label: 'Go (cloud.google.com/go/bigtable)',
      shortLabel: 'Go',
      code: [
        `// go get cloud.google.com/go/bigtable`,
        `package main`,
        ``,
        `import (`,
        `\t"context"`,
        `\t"fmt"`,
        `\t"os"`,
        ``,
        `\t"cloud.google.com/go/bigtable"`,
        `)`,
        ``,
        `func main() {`,
        `\t_ = os.Setenv("BIGTABLE_EMULATOR_HOST", ${dqHost})`,
        `\tctx := context.Background()`,
        `\tclient, err := bigtable.NewClient(ctx, ${dqProj}, "local-bt")`,
        `\tif err != nil { panic(err) }`,
        `\tdefer client.Close()`,
        `\ttbl := client.Open("telemetry")`,
        `\t_ = tbl.ReadRows(ctx, bigtable.PrefixRange(""), func(r bigtable.Row) bool {`,
        `\t\tfmt.Println(r.Key())`,
        `\t\treturn true`,
        `\t})`,
        `}`,
      ].join('\n'),
    },
    {
      id: 'cli',
      label: 'cbt CLI',
      shortLabel: 'cbt CLI',
      code: [
        `export BIGTABLE_EMULATOR_HOST=${shHost}`,
        `cbt -project=${shProj} -instance=local-bt ls`,
        `cbt -project=${shProj} -instance=local-bt read telemetry count=5`,
      ].join('\n'),
    },
  ];
}

function buildAlloyDbOmniTabs(projectId, pgUrl) {
  const jsPgUrl = escapeJsSingleQuoted(pgUrl);
  const jsProj = escapeJsSingleQuoted(projectId);
  const dqPgUrl = escapeDoubleQuotedLiteral(pgUrl);
  const dqLogPrefix = escapeDoubleQuotedLiteral(`[${projectId}] AlloyDB Omni:`);
  const shPgUrl = escapePosixSingleQuoted(pgUrl);
  const safeCommentProj = String(projectId).replace(/[\r\n]/g, ' ');

  return [
    {
      id: 'node',
      label: 'Node.js (pg)',
      shortLabel: 'Node.js',
      code: [
        `// npm install pg`,
        `import pg from 'pg';`,
        ``,
        `const pool = new pg.Pool({`,
        `  connectionString: process.env.DATABASE_URL || '${jsPgUrl}',`,
        `});`,
        ``,
        `const { rows } = await pool.query('SELECT current_database() AS db, version() AS ver');`,
        `console.log('[${jsProj}] AlloyDB Omni:', rows[0]);`,
        `await pool.end();`,
      ].join('\n'),
    },
    {
      id: 'python',
      label: 'Python (psycopg)',
      shortLabel: 'Python',
      code: [
        `# pip install "psycopg[binary]"`,
        `import os`,
        `import psycopg`,
        ``,
        `dsn = os.getenv("DATABASE_URL", ${dqPgUrl})`,
        `with psycopg.connect(dsn) as conn:`,
        `    with conn.cursor() as cur:`,
        `        cur.execute("SELECT current_database(), version()")`,
        `        print(${dqLogPrefix}, cur.fetchone())`,
      ].join('\n'),
    },
    {
      id: 'go',
      label: 'Go (pgx)',
      shortLabel: 'Go',
      code: [
        `// go get github.com/jackc/pgx/v5`,
        `package main`,
        ``,
        `import (`,
        `\t"context"`,
        `\t"fmt"`,
        `\t"os"`,
        ``,
        `\t"github.com/jackc/pgx/v5"`,
        `)`,
        ``,
        `func main() {`,
        `\tdsn := os.Getenv("DATABASE_URL")`,
        `\tif dsn == "" { dsn = ${dqPgUrl} }`,
        `\tctx := context.Background()`,
        `\tconn, err := pgx.Connect(ctx, dsn)`,
        `\tif err != nil { panic(err) }`,
        `\tdefer conn.Close(ctx)`,
        `\tvar version string`,
        `\tif err := conn.QueryRow(ctx, "SELECT version()").Scan(&version); err != nil { panic(err) }`,
        `\tfmt.Println(${dqLogPrefix}, version)`,
        `}`,
      ].join('\n'),
    },
    {
      id: 'cli',
      label: 'psql CLI',
      shortLabel: 'psql CLI',
      code: [
        `# Connect directly to local AlloyDB Omni / PG 18 (${safeCommentProj})`,
        `export DATABASE_URL=${shPgUrl}`,
        `psql "$DATABASE_URL" -c 'SELECT current_database(), version();'`,
      ].join('\n'),
    },
  ];
}

const ENGINE_CONFIGS = {
  PUBSUB: {
    envKey: 'PUBSUB_EMULATOR_HOST',
    buildTabs: (projectId, hostPort) => buildPubSubTabs(projectId, hostPort),
  },
  FIRESTORE: {
    envKey: 'FIRESTORE_EMULATOR_HOST',
    buildTabs: (projectId, hostPort) => buildFirestoreTabs(projectId, hostPort),
  },
  DATASTORE: {
    envKey: 'DATASTORE_EMULATOR_HOST',
    buildTabs: (projectId, hostPort) => buildDatastoreTabs(projectId, hostPort),
  },
  SPANNER: {
    envKey: 'SPANNER_EMULATOR_HOST',
    buildTabs: (projectId, hostPort) => buildSpannerTabs(projectId, hostPort),
  },
  BIGTABLE: {
    envKey: 'BIGTABLE_EMULATOR_HOST',
    buildTabs: (projectId, hostPort) => buildBigtableTabs(projectId, hostPort),
  },
  ALLOYDB_OMNI: {
    envKey: 'DATABASE_URL',
    buildTabs: (projectId, _hostPort, pgUrl) => buildAlloyDbOmniTabs(projectId, pgUrl),
  },
};

/**
 * Generates a contextual, per-engine "Connect Your Code" kit for a single
 * CloudPulse local emulator card.
 *
 * @param {object} params
 * @param {string} params.emulatorType - One of SUPPORTED_EMULATOR_TYPES
 * @param {string} params.projectId - Active GCP project ID
 * @param {string} params.hostPort - Live host:port (e.g. "127.0.0.1:8080")
 * @param {string} [params.pgUrl] - Optional PostgreSQL DSN for ALLOYDB_OMNI
 * @param {boolean} [params.isRunning] - Whether the emulator is currently running
 */
export function getEmulatorConnectKit({
  emulatorType,
  projectId,
  hostPort,
  pgUrl,
  isRunning = false,
} = {}) {
  const normalizedType = String(emulatorType || '').toUpperCase().trim();
  const cfg = ENGINE_CONFIGS[normalizedType];
  if (!cfg) {
    throw new Error(
      `Unsupported emulatorType "${emulatorType}". Expected one of: ${SUPPORTED_EMULATOR_TYPES.join(', ')}`
    );
  }

  const safeProject = sanitizeProjectId(projectId);
  const safeHostPort = sanitizeHostPort(hostPort);
  const resolvedPgUrl =
    normalizedType === 'ALLOYDB_OMNI' ? resolvePgUrl(pgUrl, safeHostPort) : null;

  const envKey = cfg.envKey;
  const envValue = normalizedType === 'ALLOYDB_OMNI' ? resolvedPgUrl : safeHostPort;
  const exportCmd = `export ${envKey}=${escapePosixSingleQuoted(envValue)}`;
  const dotenvLine = `${envKey}=${formatDotenvValue(envValue)}`;
  const cliExecCmd = `node cli/cloudpulse-emulators.mjs exec --project=${escapePosixSingleQuoted(
    safeProject
  )} -- npm test`;
  const evalCmd = `eval "$(curl -s 'http://127.0.0.1:4000/api/project/${encodeURIComponent(
    safeProject
  )}/emulators/env?format=shell')"`;

  const tabs = cfg.buildTabs(safeProject, safeHostPort, resolvedPgUrl);

  return {
    emulatorType: normalizedType,
    envKey,
    envValue,
    exportCmd,
    dotenvLine,
    cliExecCmd,
    evalCmd,
    isRunning: Boolean(isRunning),
    tabs,
  };
}
