import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';

function req(method, path, body) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const r = http.request(
      {
        hostname: '127.0.0.1',
        port: 4000,
        path,
        method,
        timeout: 10000,
        headers: data
          ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) }
          : {},
      },
      (res) => {
        let buf = '';
        res.on('data', (c) => (buf += c));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, json: JSON.parse(buf) });
          } catch {
            resolve({ status: res.statusCode, text: buf.slice(0, 300) });
          }
        });
      }
    );
    r.on('error', reject);
    if (data) r.write(data);
    r.end();
  });
}

async function getLiveContext() {
  try {
    const health = await req('GET', '/api/health');
    if (health.status !== 200) return null;
    const ctx = await req('GET', '/api/context');
    return {
      up: true,
      authenticated: Boolean(ctx.json?.authenticated),
      projectId: ctx.json?.projectId || ctx.json?.defaultProject || '',
    };
  } catch {
    return null;
  }
}

test('API contract: /api/health returns 200 ok', async (t) => {
  const live = await getLiveContext();
  if (!live) return t.skip('Local Express server (:4000) not running');
  const res = await req('GET', '/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.json?.ok, true);
});

test('API contract: extracted pipelineGlueRoutes serves /enterprise-pipeline/blueprint', async (t) => {
  const live = await getLiveContext();
  if (!live || !live.authenticated || !live.projectId) {
    return t.skip('Requires live authenticated Express server');
  }
  const res = await req(
    'GET',
    `/api/project/${encodeURIComponent(live.projectId)}/enterprise-pipeline/blueprint`
  );
  assert.equal(res.status, 200);
  assert.ok(Array.isArray(res.json?.stages) || res.json?.ok !== false);
});

test('API contract: extracted governanceArchitectRoutes serves /pam/overview & /workload-manager/overview', async (t) => {
  const live = await getLiveContext();
  if (!live || !live.authenticated || !live.projectId) {
    return t.skip('Requires live authenticated Express server');
  }
  const pam = await req('GET', `/api/project/${encodeURIComponent(live.projectId)}/pam/overview`);
  const wm = await req(
    'GET',
    `/api/project/${encodeURIComponent(live.projectId)}/workload-manager/overview`
  );
  assert.equal(pam.status, 200);
  assert.equal(wm.status, 200);
});

test('API contract: cloudInnovationRoutes /custom-detectors/backtest validates invalid regex', async (t) => {
  const live = await getLiveContext();
  if (!live || !live.authenticated || !live.projectId) {
    return t.skip('Requires live authenticated Express server');
  }
  const res = await req(
    'POST',
    `/api/project/${encodeURIComponent(live.projectId)}/innovation/custom-detectors/backtest`,
    {
      lookbackDays: 7,
      customRule: { name: 'Bad Regex', severity: 'HIGH', methodPattern: '[unclosed(' },
    }
  );
  assert.equal(res.status, 200);
  assert.equal(res.json?.ok, true);
  assert.equal(res.json?.customResult?.auditMatchCount, 0);
  assert.ok(Boolean(res.json?.customResult?.regexError));
});

test('API contract: cloudInnovationRoutes /estate-canvas emits 100% valid Terraform HCL resource labels', async (t) => {
  const live = await getLiveContext();
  if (!live || !live.authenticated || !live.projectId) {
    return t.skip('Requires live authenticated Express server');
  }
  const res = await req(
    'GET',
    `/api/project/${encodeURIComponent(live.projectId)}/innovation/estate-canvas`
  );
  assert.equal(res.status, 200);
  assert.equal(res.json?.ok, true);
  assert.ok((res.json?.nodes || []).length >= 1);
  for (const node of res.json.nodes) {
    const m = String(node.terraformHcl || '').match(/resource\s+"[^"]+"\s+"([^"]+)"/);
    if (m) {
      assert.match(m[1], /^[a-zA-Z_][a-zA-Z0-9_]*$/, `Invalid TF label: ${m[1]}`);
    }
  }
});

test('API contract: cloudInnovationRoutes /terraform-zero-trust returns HCSEC-2026-64 artifacts & auto-hardens', async (t) => {
  const live = await getLiveContext();
  if (!live || !live.authenticated || !live.projectId) {
    return t.skip('Requires live authenticated Express server');
  }
  const res = await req(
    'POST',
    `/api/project/${encodeURIComponent(live.projectId)}/innovation/terraform-zero-trust`,
    {
      hclText: 'terraform { cloud { organization = "x" } }',
    }
  );
  assert.equal(res.status, 200);
  assert.equal(res.json?.ok, true);
  assert.equal(res.json?.advisoryId, 'HCSEC-2026-64');
  assert.ok(res.json?.artifacts?.sovereignBackendTf?.includes('backend "gcs"'));
  assert.ok(res.json?.artifacts?.cloudBuildYaml?.includes('iac-validation-reports'));
});

test('API contract: iamDebuggerRoutes lists principals & troubleshoots 403 permission live', async (t) => {
  const live = await getLiveContext();
  if (!live || !live.authenticated || !live.projectId) {
    return t.skip('Requires live authenticated Express server');
  }
  const pRes = await req(
    'GET',
    `/api/project/${encodeURIComponent(live.projectId)}/iam-debugger/principals`
  );
  assert.equal(pRes.status, 200);
  assert.equal(pRes.json?.ok, true);
  assert.ok(Array.isArray(pRes.json?.principals));

  const tRes = await req(
    'POST',
    `/api/project/${encodeURIComponent(live.projectId)}/iam-debugger/troubleshoot`,
    {
      errorText: "Error 403: Permission 'secretmanager.versions.access' denied",
      principal: pRes.json.principals[0]?.member || '',
    }
  );
  assert.equal(tRes.status, 200);
  assert.equal(tRes.json?.ok, true);
  assert.equal(tRes.json?.input?.permission, 'secretmanager.versions.access');
  assert.equal(tRes.json?.recommendation?.role, 'roles/secretmanager.secretAccessor');
  assert.ok(tRes.json?.remediation?.tempCelCli?.includes('request.time < timestamp('));

  const cmpRes = await req(
    'POST',
    `/api/project/${encodeURIComponent(live.projectId)}/iam-debugger/compare-sas`,
    { permissions: ['storage.objects.get', 'bigquery.jobs.create'] }
  );
  assert.equal(cmpRes.status, 200);
  assert.equal(cmpRes.json?.ok, true);
  assert.ok(Array.isArray(cmpRes.json?.matrix));
});

test('API contract: vpcReachabilityRoutes lists endpoints & traces live VPC firewall path', async (t) => {
  const live = await getLiveContext();
  if (!live || !live.authenticated || !live.projectId) {
    return t.skip('Requires live authenticated Express server');
  }
  const ep = await req(
    'GET',
    `/api/project/${encodeURIComponent(live.projectId)}/vpc-debugger/endpoints`
  );
  assert.equal(ep.status, 200);
  assert.equal(ep.json?.ok, true);
  assert.ok(Array.isArray(ep.json?.networks));

  const tr = await req(
    'POST',
    `/api/project/${encodeURIComponent(live.projectId)}/vpc-debugger/trace`,
    {
      network: ep.json.networks[0]?.name || 'default',
      sourceIp: '35.235.240.0/20',
      destIp: ep.json.endpoints?.[0]?.ip || '10.128.0.2',
      protocol: 'tcp',
      port: 22,
      checkEgress: false,
    }
  );
  assert.equal(tr.status, 200);
  assert.equal(tr.json?.ok, true);
  assert.equal((tr.json?.hops || []).length, 3);
  assert.ok(tr.json?.remediation?.gcloudCli?.includes('gcloud compute firewall-rules create'));
});

test('API contract: cloudRunAutopsyRoutes lists live services & quotaGuardianRoutes simulates preflight', async (t) => {
  const live = await getLiveContext();
  if (!live || !live.authenticated || !live.projectId) {
    return t.skip('Requires live authenticated Express server');
  }
  const cr = await req(
    'GET',
    `/api/project/${encodeURIComponent(live.projectId)}/cloudrun-autopsy/services`
  );
  assert.equal(cr.status, 200);
  assert.equal(cr.json?.ok, true);
  assert.ok(Array.isArray(cr.json?.services));

  const qOv = await req(
    'GET',
    `/api/project/${encodeURIComponent(live.projectId)}/quota-guardian/overview`
  );
  assert.equal(qOv.status, 200);
  assert.equal(qOv.json?.ok, true);

  const qPre = await req(
    'POST',
    `/api/project/${encodeURIComponent(live.projectId)}/quota-guardian/preflight`,
    { region: 'us-central1', plan: { vcpus: 8, instances: 2 } }
  );
  assert.equal(qPre.status, 200);
  assert.equal(qPre.json?.ok, true);
  assert.ok(['PASS', 'WILL_FAIL', 'UNVERIFIED'].includes(qPre.json?.overallVerdict));
});

test('API contract: gkePodAutopsyRoutes lists live GKE clusters', async (t) => {
  const live = await getLiveContext();
  if (!live || !live.authenticated || !live.projectId) {
    return t.skip('Requires live authenticated Express server');
  }
  const res = await req(
    'GET',
    `/api/project/${encodeURIComponent(live.projectId)}/gke-autopsy/clusters`
  );
  assert.equal(res.status, 200);
  assert.equal(res.json?.ok, true);
  assert.ok(Array.isArray(res.json?.clusters));
});
