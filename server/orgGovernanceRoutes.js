import {
  CRITICAL_ORG_CONSTRAINTS,
  validateBillingTableRef,
  analyzeOrgPolicies,
  parseBigQueryQueryRows,
  summarizeBillingExportRows,
} from './orgGovernanceEngine.js';

/**
 * CloudPulse 2026 — M4 Org-Level Policy Inheritance & BigQuery Billing Export Routes
 * 100% Live Google Cloud Org Policy v2 + Cloud Resource Manager Ancestry + BigQuery Billing Export APIs
 */
export function registerOrgGovernanceRoutes(app, { resolveRequestAuth, gcpFetch }) {
  // 1. Live Org Policy v2 + Resource Manager Ancestry Rollup
  app.get('/api/project/:projectId/org-governance/policies', async (req, res) => {
    const { projectId } = req.params;
    const { token } = await resolveRequestAuth(req);
    if (!token) {
      return res
        .status(401)
        .json({ ok: false, error: 'No active Google Cloud session token found.' });
    }

    const enc = encodeURIComponent(projectId);
    const apiWarnings = [];

    const [policiesRes, ancestryRes, effectiveResults] = await Promise.all([
      gcpFetch(
        `https://orgpolicy.googleapis.com/v2/projects/${enc}/policies?pageSize=100`,
        token,
        projectId,
        { timeout: 9000 }
      ).then(
        (value) => ({ status: 'fulfilled', value }),
        (reason) => ({ status: 'rejected', reason })
      ),
      gcpFetch(
        `https://cloudresourcemanager.googleapis.com/v1/projects/${enc}:getAncestry`,
        token,
        projectId,
        { method: 'POST', body: {}, timeout: 7000 }
      ).then(
        (value) => ({ status: 'fulfilled', value }),
        (reason) => ({ status: 'rejected', reason })
      ),
      Promise.allSettled(
        CRITICAL_ORG_CONSTRAINTS.map((c) =>
          gcpFetch(
            `https://orgpolicy.googleapis.com/v2/projects/${enc}/policies/${encodeURIComponent(c.id)}:getEffectivePolicy`,
            token,
            projectId,
            { timeout: 7000 }
          ).then((policy) => ({ constraintId: c.id, policy }))
        )
      ),
    ]);

    let policies = [];
    if (policiesRes.status === 'fulfilled') {
      policies = Array.isArray(policiesRes.value?.policies)
        ? policiesRes.value.policies
        : [];
    } else {
      const status = policiesRes.reason?.response?.status;
      const msg =
        policiesRes.reason?.response?.data?.error?.message ||
        policiesRes.reason?.message ||
        'Org Policy API unavailable.';
      apiWarnings.push({
        source: 'orgpolicy.googleapis.com',
        status: status || 500,
        message: msg,
        hint:
          status === 403
            ? 'Enable orgpolicy.googleapis.com and grant roles/orgpolicy.policyViewer (or this project may not belong to a Cloud Organization).'
            : 'Org Policy API could not be queried for this project.',
      });
    }

    // Merge effective policies (including org/folder-inherited guardrails) for the 8 critical constraints
    const listedByConstraint = new Map();
    for (const p of policies) {
      const rawName = String(p?.name || p?.constraint || '');
      const idx = rawName.lastIndexOf('/policies/');
      const cid = (idx >= 0 ? rawName.slice(idx + '/policies/'.length) : rawName).replace(/^constraints\//, '');
      if (cid) listedByConstraint.set(cid, p);
    }

    for (const eff of effectiveResults) {
      if (eff.status !== 'fulfilled') continue;
      const { constraintId, policy } = eff.value || {};
      if (!policy || typeof policy !== 'object') continue;
      const hasRules =
        (Array.isArray(policy.spec?.rules) && policy.spec.rules.length > 0) ||
        Boolean(policy.booleanPolicy) ||
        Boolean(policy.listPolicy);
      if (!hasRules) continue;
      const listed = listedByConstraint.get(constraintId);
      policies.push({
        ...policy,
        name: policy.name || `projects/${projectId}/policies/${constraintId}`,
        spec: policy.spec
          ? {
              ...policy.spec,
              inheritFromParent:
                policy.spec.inheritFromParent !== undefined
                  ? policy.spec.inheritFromParent
                  : !listed || Boolean(listed?.spec?.inheritFromParent),
            }
          : policy.spec,
      });
    }

    let ancestry = [];
    if (ancestryRes.status === 'fulfilled') {
      ancestry = Array.isArray(ancestryRes.value?.ancestor)
        ? ancestryRes.value.ancestor
        : [];
    } else {
      const status = ancestryRes.reason?.response?.status;
      const msg =
        ancestryRes.reason?.response?.data?.error?.message ||
        ancestryRes.reason?.message ||
        'Project ancestry lookup unavailable.';
      apiWarnings.push({
        source: 'cloudresourcemanager.googleapis.com',
        status: status || 500,
        message: msg,
        hint: 'Standalone projects without a Cloud Organization return only the project node.',
      });
    }

    const analysis = analyzeOrgPolicies({ policies, ancestry, projectId });
    return res.json({
      ok: true,
      evaluatedAt: new Date().toISOString(),
      apiWarnings,
      ...analysis,
    });
  });

  // 2. Auto-Discover BigQuery Billing Export Tables (`gcp_billing_export*`)
  app.get('/api/project/:projectId/org-governance/billing-tables', async (req, res) => {
    const { projectId } = req.params;
    const { token } = await resolveRequestAuth(req);
    if (!token) {
      return res
        .status(401)
        .json({ ok: false, error: 'No active Google Cloud session token found.' });
    }

    const enc = encodeURIComponent(projectId);
    let datasets = [];
    try {
      const dsRes = await gcpFetch(
        `https://bigquery.googleapis.com/bigquery/v2/projects/${enc}/datasets?maxResults=50`,
        token,
        projectId,
        { timeout: 8000 }
      );
      datasets = Array.isArray(dsRes?.datasets) ? dsRes.datasets : [];
    } catch (err) {
      const msg =
        err?.response?.data?.error?.message ||
        err?.message ||
        'Failed to list BigQuery datasets.';
      return res.json({
        ok: true,
        projectId,
        datasetsScanned: 0,
        tables: [],
        warning: msg,
      });
    }

    const targetDatasets = datasets
      .map((d) => ({
        datasetId: d?.datasetReference?.datasetId || '',
        dsProject: d?.datasetReference?.projectId || projectId,
        location: d?.location || 'US',
      }))
      .filter((d) => d.datasetId)
      .slice(0, 15);

    const tableResults = await Promise.allSettled(
      targetDatasets.map((ds) =>
        gcpFetch(
          `https://bigquery.googleapis.com/bigquery/v2/projects/${encodeURIComponent(
            ds.dsProject
          )}/datasets/${encodeURIComponent(ds.datasetId)}/tables?maxResults=100`,
          token,
          projectId,
          { timeout: 7000 }
        ).then((data) => ({ ds, tables: Array.isArray(data?.tables) ? data.tables : [] }))
      )
    );

    const discovered = [];
    for (const r of tableResults) {
      if (r.status !== 'fulfilled') continue;
      const { ds, tables } = r.value;
      for (const t of tables) {
        const tableId = t?.tableReference?.tableId || '';
        if (!/^gcp_billing_export/i.test(tableId)) continue;
        const tProj = t?.tableReference?.projectId || ds.dsProject;
        const tDs = t?.tableReference?.datasetId || ds.datasetId;
        const tableRef = `${tProj}.${tDs}.${tableId}`;
        if (!validateBillingTableRef(tableRef).valid) continue;
        discovered.push({
          tableRef,
          projectId: tProj,
          datasetId: tDs,
          tableId,
          location: ds.location,
          type: t?.type || 'TABLE',
          isResourceLevel: /_resource_/i.test(tableId),
        });
      }
    }

    discovered.sort((a, b) => a.tableRef.localeCompare(b.tableRef));

    return res.json({
      ok: true,
      projectId,
      datasetsScanned: targetDatasets.length,
      tables: discovered,
    });
  });

  // 3. Execute Bounded Multi-Project BigQuery Billing Export Rollup (or $0 Dry-Run)
  app.post('/api/project/:projectId/org-governance/billing-export', async (req, res) => {
    const { projectId } = req.params;
    const { token } = await resolveRequestAuth(req);
    if (!token) {
      return res
        .status(401)
        .json({ ok: false, error: 'No active Google Cloud session token found.' });
    }

    const validation = validateBillingTableRef(req.body?.billingTable);
    if (!validation.valid) {
      return res.status(400).json({
        ok: false,
        error: validation.error,
      });
    }

    const rawDays = Number(req.body?.days);
    const days = Number.isFinite(rawDays)
      ? Math.max(1, Math.min(90, Math.floor(rawDays)))
      : 30;
    const dryRun = Boolean(req.body?.dryRun);

    const sql = [
      'SELECT',
      "  COALESCE(project.id, '(unattributed)') AS project_id,",
      "  COALESCE(project.name, project.id, '(unattributed)') AS project_name,",
      "  COALESCE(service.description, 'Unknown Service') AS service_description,",
      "  COALESCE(sku.description, 'Unknown SKU') AS sku_description,",
      "  FORMAT_TIMESTAMP('%Y-%m-%d', usage_start_time) AS usage_date,",
      "  COALESCE(ANY_VALUE(currency), 'USD') AS currency,",
      '  ROUND(SUM(cost), 4) AS gross_cost,',
      '  ROUND(SUM(IFNULL((SELECT SUM(c.amount) FROM UNNEST(credits) c), 0)), 4) AS credits_total,',
      "  ROUND(SUM(IFNULL((SELECT SUM(c.amount) FROM UNNEST(credits) c WHERE LOWER(IFNULL(c.type, '')) LIKE '%committed%' OR LOWER(IFNULL(c.name, '')) LIKE '%committed%'), 0)), 4) AS cud_credits,",
      "  ROUND(SUM(IFNULL((SELECT SUM(c.amount) FROM UNNEST(credits) c WHERE LOWER(IFNULL(c.type, '')) LIKE '%sustained%' OR LOWER(IFNULL(c.name, '')) LIKE '%sustained%'), 0)), 4) AS sud_credits,",
      "  ROUND(SUM(IFNULL((SELECT SUM(c.amount) FROM UNNEST(credits) c WHERE (LOWER(IFNULL(c.type, '')) LIKE '%promo%' OR LOWER(IFNULL(c.name, '')) LIKE '%promo%' OR LOWER(IFNULL(c.type, '')) LIKE '%discount%') AND LOWER(IFNULL(c.type, '')) NOT LIKE '%committed%' AND LOWER(IFNULL(c.type, '')) NOT LIKE '%sustained%'), 0)), 4) AS promo_credits",
      `FROM \`${validation.tableRef}\``,
      `WHERE usage_start_time >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL ${days} DAY)`,
      'GROUP BY project_id, project_name, service_description, sku_description, usage_date',
      'ORDER BY gross_cost DESC',
      'LIMIT 500',
    ].join('\n');

    const enc = encodeURIComponent(projectId);
    try {
      const bqRes = await gcpFetch(
        `https://bigquery.googleapis.com/bigquery/v2/projects/${enc}/queries`,
        token,
        projectId,
        {
          method: 'POST',
          timeout: 25000,
          body: {
            query: sql,
            useLegacySql: false,
            dryRun,
            maxResults: 500,
            timeoutMs: 22000,
          },
        }
      );

      const totalBytesProcessed = Number(bqRes?.totalBytesProcessed || 0);
      const estimatedGib = Math.round((totalBytesProcessed / 1024 ** 3) * 1000) / 1000;
      // On-demand BigQuery pricing: $6.25 per TiB scanned
      const estimatedQueryCostUsd =
        Math.round((totalBytesProcessed / 1024 ** 4) * 6.25 * 10000) / 10000;

      if (dryRun) {
        return res.json({
          ok: true,
          dryRun: true,
          projectId,
          billingTable: validation.tableRef,
          days,
          totalBytesProcessed,
          estimatedGib,
          estimatedQueryCostUsd,
          evaluatedAt: new Date().toISOString(),
        });
      }

      const parsedRows = parseBigQueryQueryRows(bqRes);
      const summary = summarizeBillingExportRows({
        rows: parsedRows,
        billingTable: validation.tableRef,
      });

      return res.json({
        ok: true,
        dryRun: false,
        projectId,
        days,
        jobComplete: bqRes?.jobComplete !== false,
        totalBytesProcessed,
        estimatedGib,
        estimatedQueryCostUsd,
        evaluatedAt: new Date().toISOString(),
        ...summary,
      });
    } catch (err) {
      const status = err?.response?.status || 500;
      const message =
        err?.response?.data?.error?.message ||
        err?.message ||
        'BigQuery billing export query failed.';
      return res.status(status >= 400 && status < 600 ? status : 500).json({
        ok: false,
        error: message,
        billingTable: validation.tableRef,
        days,
      });
    }
  });
}
