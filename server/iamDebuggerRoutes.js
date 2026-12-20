import {
  parseGcpPermissionError,
  recommendLeastPrivilegeRole,
  buildRemediationArtifacts,
  buildCiPreflightGateScript,
  computeBlastRadiusComparison,
  WORKLOAD_PREFLIGHT_BUNDLES,
} from './iamDebuggerEngine.js';

async function callDualEngineGemini4({
  projectId,
  token,
  gcpFetch,
  decryptApiKeyFromMemory,
  preferredProvider = 'AUTO',
  selectedModel = 'gemini-4-helium',
  prompt,
}) {
  const models = [
    selectedModel || 'gemini-4-helium',
    'gemini-4-helium',
    'gemini-4-neon',
    'gemini-4-carbon',
  ].filter((v, i, a) => v && a.indexOf(v) === i);

  const apiKey =
    typeof decryptApiKeyFromMemory === 'function' ? decryptApiKeyFromMemory() : '';
  const allowApiKey = preferredProvider === 'AUTO' || preferredProvider === 'API_KEY';
  const allowVertex = preferredProvider === 'AUTO' || preferredProvider === 'VERTEX';

  if (allowApiKey && apiKey) {
    for (const model of models) {
      try {
        const resp = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
            model
          )}:generateContent?key=${encodeURIComponent(apiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ role: 'user', parts: [{ text: prompt }] }],
              generationConfig: {
                temperature: 0.15,
                maxOutputTokens: 1500,
                responseMimeType: 'application/json',
              },
            }),
            signal: AbortSignal.timeout(14000),
          }
        );
        if (!resp.ok) continue;
        const data = await resp.json();
        const text =
          data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('').trim() || '';
        if (!text) continue;
        const cleaned = text.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
        return { ok: true, modelUsed: `Gemini API Key RAM Vault (${model})`, json: JSON.parse(cleaned) };
      } catch {
        // try next model
      }
    }
    if (!allowVertex) return { ok: false, modelUsed: null, json: null, reason: 'Gemini API Key call failed or no key unlocked in RAM Vault.' };
  }

  if (allowVertex && token) {
    const region = 'us-central1';
    for (const model of models) {
      try {
        const url = `https://${region}-aiplatform.googleapis.com/v1/projects/${encodeURIComponent(
          projectId
        )}/locations/${region}/publishers/google/models/${encodeURIComponent(model)}:generateContent`;
        const data = await gcpFetch(url, token, projectId, {
          method: 'POST',
          timeout: 14000,
          body: {
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.15,
              maxOutputTokens: 1500,
              responseMimeType: 'application/json',
            },
          },
        });
        const text =
          data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('').trim() || '';
        if (!text) continue;
        const cleaned = text.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
        return { ok: true, modelUsed: `Vertex AI (${model})`, json: JSON.parse(cleaned) };
      } catch {
        // try next model
      }
    }
  }

  return {
    ok: false,
    modelUsed: null,
    json: null,
    reason: 'Vertex AI API not enabled or no Gemini API key unlocked in the RAM Vault bar above.',
  };
}

/**
 * Live IAM "Why Did This Fail?" Debugger & Least-Privilege Policy Simulator Routes
 * 100% Live GCP REST APIs (Policy Troubleshooter + Resource Manager IAM + IAM Role Expansion + testIamPermissions + Dual-Engine Gemini 4)
 */
export function registerIamDebuggerRoutes(
  app,
  { resolveRequestAuth, gcpFetch, decryptApiKeyFromMemory }
) {
  // 1. Live Discovery of Project Principals & Service Accounts
  app.get('/api/project/:projectId/iam-debugger/principals', async (req, res) => {
    const { projectId } = req.params;
    const { token } = await resolveRequestAuth(req);
    if (!token) {
      return res.status(401).json({ ok: false, error: 'No active Google Cloud session token found.' });
    }
    const enc = encodeURIComponent(projectId);
    const [iamRes, saRes] = await Promise.allSettled([
      gcpFetch(
        `https://cloudresourcemanager.googleapis.com/v1/projects/${enc}:getIamPolicy`,
        token,
        projectId,
        { method: 'POST', body: {}, timeout: 7000 }
      ),
      gcpFetch(
        `https://iam.googleapis.com/v1/projects/${enc}/serviceAccounts?pageSize=100`,
        token,
        projectId,
        { timeout: 7000 }
      ),
    ]);

    const roleMap = new Map();
    if (iamRes.status === 'fulfilled' && Array.isArray(iamRes.value?.bindings)) {
      for (const b of iamRes.value.bindings) {
        for (const m of Array.isArray(b.members) ? b.members : []) {
          if (!roleMap.has(m)) roleMap.set(m, []);
          roleMap.get(m).push(b.role);
        }
      }
    }
    if (saRes.status === 'fulfilled' && Array.isArray(saRes.value?.accounts)) {
      for (const sa of saRes.value.accounts) {
        const key = `serviceAccount:${sa.email}`;
        if (!roleMap.has(key)) roleMap.set(key, []);
      }
    }

    const principals = [...roleMap.entries()]
      .map(([member, roles]) => ({
        member,
        email: member.replace(/^(user:|serviceAccount:|group:)/, ''),
        kind: member.startsWith('serviceAccount:')
          ? 'SERVICE_ACCOUNT'
          : member.startsWith('group:')
            ? 'GROUP'
            : 'USER',
        roles: [...new Set(roles)],
      }))
      .sort((a, b) => b.roles.length - a.roles.length);

    return res.json({ ok: true, projectId, principals });
  });

  // 2. Live 3-Engine IAM "Why Did This Fail?" Troubleshooter
  app.post('/api/project/:projectId/iam-debugger/troubleshoot', async (req, res) => {
    const { projectId } = req.params;
    const { token } = await resolveRequestAuth(req);
    if (!token) {
      return res.status(401).json({ ok: false, error: 'No active Google Cloud session token found.' });
    }

    const enc = encodeURIComponent(projectId);
    const rawError = String(req.body?.errorText || '').trim();
    const parsed = parseGcpPermissionError(rawError, projectId);

    // If user pasted a 403 error containing a permission and didn't explicitly override it, prefer parsed.permission
    const permission = String(
      (req.body?.preferErrorParse && parsed.permission) ||
        req.body?.permission ||
        parsed.permission ||
        ''
    ).trim();
    const fullResourceName = String(
      (req.body?.preferErrorParse && parsed.resource) ||
        req.body?.resource ||
        parsed.resource ||
        `//cloudresourcemanager.googleapis.com/projects/${projectId}`
    ).trim();
    const rawPrincipal = String(req.body?.principal || parsed.principal || '').trim();
    const normalizedPrincipal = rawPrincipal
      ? rawPrincipal.includes(':')
        ? rawPrincipal
        : rawPrincipal.endsWith('.gserviceaccount.com')
          ? `serviceAccount:${rawPrincipal}`
          : `user:${rawPrincipal}`
      : '';
    const principalEmail = normalizedPrincipal.replace(/^(user:|serviceAccount:|group:)/, '');

    if (!permission && !rawError) {
      return res.status(400).json({
        ok: false,
        error: 'Provide a GCP permission (e.g. storage.objects.get) or paste a 403 PERMISSION_DENIED error.',
      });
    }

    // Run live checks in parallel:
    // A) Project IAM policy (always available)
    // B) Caller's own testIamPermissions (only when permission is non-empty)
    // C) Official Policy Troubleshooter API (only when principal + permission are non-empty)
    const [iamRes, callerTestRes, ptRes] = await Promise.allSettled([
      gcpFetch(
        `https://cloudresourcemanager.googleapis.com/v1/projects/${enc}:getIamPolicy`,
        token,
        projectId,
        { method: 'POST', body: {}, timeout: 7000 }
      ),
      permission
        ? gcpFetch(
            `https://cloudresourcemanager.googleapis.com/v1/projects/${enc}:testIamPermissions`,
            token,
            projectId,
            { method: 'POST', body: { permissions: [permission] }, timeout: 6000 }
          )
        : Promise.resolve(null),
      principalEmail && permission
        ? gcpFetch(
            'https://policytroubleshooter.googleapis.com/v1/iam:troubleshoot',
            token,
            projectId,
            {
              method: 'POST',
              timeout: 7000,
              body: {
                accessTuple: {
                  principal: principalEmail,
                  fullResourceName,
                  permission,
                },
              },
            }
          )
        : Promise.resolve(null),
    ]);

    // Extract target principal's live project roles
    const bindings = iamRes.status === 'fulfilled' && Array.isArray(iamRes.value?.bindings)
      ? iamRes.value.bindings
      : [];
    const targetRoles = [];
    for (const b of bindings) {
      const members = Array.isArray(b.members) ? b.members : [];
      if (
        normalizedPrincipal &&
        (members.includes(normalizedPrincipal) ||
          members.includes(`user:${principalEmail}`) ||
          members.includes(`serviceAccount:${principalEmail}`))
      ) {
        targetRoles.push({
          role: b.role,
          condition: b.condition || null,
        });
      }
    }

    // Live IAM Role Expansion (check up to 15 assigned roles in parallel via iam.googleapis.com/v1/roles/*)
    const roleExpansions = [];
    const rolesToCheck = targetRoles.slice(0, 15);
    const expandedResults = await Promise.allSettled(
      rolesToCheck.map((r) => {
        const url = `https://iam.googleapis.com/v1/${r.role}`;
        return gcpFetch(url, token, projectId, { timeout: 5000 });
      })
    );

    let grantedByLiveRole = null;
    expandedResults.forEach((r, idx) => {
      const roleName = rolesToCheck[idx].role;
      if (r.status === 'fulfilled' && Array.isArray(r.value?.includedPermissions)) {
        const perms = r.value.includedPermissions;
        const includesPerm = perms.includes(permission);
        if (includesPerm && !grantedByLiveRole) grantedByLiveRole = roleName;
        roleExpansions.push({
          role: roleName,
          title: r.value.title || roleName,
          totalPermissions: perms.length,
          grantsTargetPermission: includesPerm,
          expansionStatus: 'VERIFIED',
          condition: rolesToCheck[idx].condition,
        });
      } else {
        const implicitOwner = roleName === 'roles/owner';
        if (implicitOwner && !grantedByLiveRole) grantedByLiveRole = roleName;
        roleExpansions.push({
          role: roleName,
          title: roleName,
          totalPermissions: null,
          grantsTargetPermission: implicitOwner,
          expansionStatus: implicitOwner ? 'VERIFIED' : 'UNEXPANDED',
          condition: rolesToCheck[idx].condition,
        });
      }
    });

    // Official Policy Troubleshooter result (if enabled)
    let policyTroubleshooter = {
      status: 'SKIPPED_NO_PRINCIPAL',
      access: null,
      explanations: [],
      enableCli: `gcloud services enable policytroubleshooter.googleapis.com --project=${projectId} --quiet`,
    };
    if (principalEmail && permission) {
      if (ptRes.status === 'fulfilled' && ptRes.value) {
        policyTroubleshooter = {
          status: 'LIVE_API',
          access: ptRes.value.access || 'UNKNOWN_INFO_DENIED',
          explanations: (ptRes.value.explainedPolicies || []).slice(0, 4).map((p) => ({
            fullResourceName: p.fullResourceName,
            access: p.access,
            relevance: p.relevance,
            bindingCount: (p.bindingExplanations || []).length,
          })),
          enableCli: null,
        };
      } else {
        const errMsg = ptRes.reason?.message || 'Policy Troubleshooter API not enabled or insufficient permission';
        policyTroubleshooter = {
          status: 'FALLBACK_IAM_EXPANSION',
          access: null,
          note: errMsg.slice(0, 180),
          explanations: [],
          enableCli: `gcloud services enable policytroubleshooter.googleapis.com --project=${projectId} --quiet`,
        };
      }
    }

    // Active caller's own testIamPermissions
    const callerHasPermission =
      callerTestRes.status === 'fulfilled' &&
      Array.isArray(callerTestRes.value?.permissions) &&
      callerTestRes.value.permissions.includes(permission);

    // Final deterministic verdict
    const ptGranted = policyTroubleshooter.access === 'GRANTED';
    const finalAccess = ptGranted || Boolean(grantedByLiveRole)
      ? 'GRANTED'
      : normalizedPrincipal
        ? 'NOT_GRANTED'
        : callerHasPermission
          ? 'CALLER_GRANTED'
          : 'NOT_GRANTED';

    const recommendation = recommendLeastPrivilegeRole(permission);
    const ttlMinutes = Number(req.body?.ttlMinutes) || 120;
    const remediation = buildRemediationArtifacts({
      projectId,
      principal: normalizedPrincipal,
      permission,
      recommendedRole: recommendation.role,
      ttlMinutes,
    });

    // Optional Multi-Permission Workload Preflight Batch Check (supports 1-12 deduplicated custom or preset permissions)
    const batchPermissions = [
      ...new Set(
        (Array.isArray(req.body?.batchPermissions) ? req.body.batchPermissions : [])
          .map((p) => String(p || '').trim())
          .filter(Boolean)
      ),
    ].slice(0, 12);
    let batchResults = null;
    if (batchPermissions.length > 0) {
      const expandedPermsSet = new Set();
      let hasOwner = false;
      if (normalizedPrincipal) {
        expandedResults.forEach((r, idx) => {
          if (rolesToCheck[idx].role === 'roles/owner') hasOwner = true;
          if (r.status === 'fulfilled' && Array.isArray(r.value?.includedPermissions)) {
            for (const p of r.value.includedPermissions) expandedPermsSet.add(p);
          }
        });
      } else {
        // Active gcloud session caller: evaluate all batch permissions live via testIamPermissions
        try {
          const callerBatchRes = await gcpFetch(
            `https://cloudresourcemanager.googleapis.com/v1/projects/${enc}:testIamPermissions`,
            token,
            projectId,
            { method: 'POST', body: { permissions: batchPermissions }, timeout: 6000 }
          );
          for (const p of Array.isArray(callerBatchRes?.permissions) ? callerBatchRes.permissions : []) {
            expandedPermsSet.add(p);
          }
        } catch {
          // leave empty on error
        }
      }

      const checks = batchPermissions.map((bp) => {
        const granted = hasOwner || expandedPermsSet.has(bp);
        const rec = recommendLeastPrivilegeRole(bp);
        return {
          permission: bp,
          granted,
          recommendedRole: granted ? null : rec.role,
          reason: rec.reason,
        };
      });
      const missingRoles = [
        ...new Set(checks.filter((c) => !c.granted && c.recommendedRole).map((c) => c.recommendedRole)),
      ];
      const missingArtifacts = missingRoles.map((role) =>
        buildRemediationArtifacts({
          projectId,
          principal: normalizedPrincipal,
          permission: 'workload-preflight',
          recommendedRole: role,
          ttlMinutes,
        })
      );
      batchResults = {
        principalEvaluated: normalizedPrincipal || '(active session caller)',
        evaluationMethod: normalizedPrincipal ? 'LIVE_IAM_ROLE_EXPANSION' : 'LIVE_CALLER_TEST_IAM_PERMISSIONS',
        total: checks.length,
        grantedCount: checks.filter((c) => c.granted).length,
        missingCount: checks.filter((c) => !c.granted).length,
        checks,
        consolidatedMissingRoles: missingRoles,
        consolidatedFixScript: missingArtifacts.map((a) => a.tempCelCli).join('\n'),
        consolidatedTerraformHcl: missingArtifacts.map((a) => a.terraformHcl).join('\n\n'),
        ciPreflightScript: buildCiPreflightGateScript({
          projectId,
          principal: normalizedPrincipal,
          permissions: batchPermissions,
        }),
        blastRadiusComparison: computeBlastRadiusComparison({
          currentRoleCount: targetRoles.length,
          missingRoles,
          totalBundlePermissions: batchPermissions.length,
        }),
      };
    }

    // Optional Engine 2: Dual-Engine Gemini 4 Deep Stack-Trace & Hidden-Blocker Analyzer
    let aiAnalysis = null;
    if (req.body?.useAiAnalysis) {
      const prompt = [
        `You are a Principal Google Cloud IAM & Security Architect.`,
        `Analyze this real GCP permission/403 failure grounded strictly on the live project context below.`,
        `Return ONLY valid JSON with keys:`,
        `- rootCauseCategory: one of "MISSING_IAM_ROLE" | "VPC_SC_PERIMETER" | "ORG_POLICY_DENY" | "SA_IMPERSONATION_CHAIN" | "API_NOT_ENABLED" | "CONDITIONAL_IAM"`,
        `- extractedPermission: exact GCP permission string (e.g. "storage.objects.get")`,
        `- recommendedLeastPrivilegeRole: narrowest predefined GCP role (NEVER roles/owner or roles/editor)`,
        `- plainEnglishDiagnosis: 2 concise sentences explaining why it failed given the principal's actual live roles`,
        `- hiddenTrapsToCheck: array of 2-3 short concrete things to verify (e.g. VPC-SC, Org Policy, SA impersonation, disabled API)`,
        `- recommendedCli: single exact gcloud command to fix or verify`,
        ``,
        `LIVE CONTEXT:`,
        `- Project: ${projectId}`,
        `- Principal: ${normalizedPrincipal || '(active caller)'}`,
        `- Direct Project Roles Held: ${JSON.stringify(roleExpansions.map((r) => ({ role: r.role, grantsTarget: r.grantsTargetPermission })))}`,
        `- Deterministic Permission Parsed: ${permission || '(none - extract from raw stack trace)'}`,
        `- Resource: ${fullResourceName}`,
        `- Raw Error / Stack Trace: ${rawError || '(none provided)'}`,
      ].join('\n');

      const aiRes = await callDualEngineGemini4({
        projectId,
        token,
        gcpFetch,
        decryptApiKeyFromMemory,
        preferredProvider: String(req.body?.preferredProvider || 'AUTO'),
        selectedModel: String(req.body?.model || 'gemini-4-helium'),
        prompt,
      });

      if (aiRes.ok && aiRes.json) {
        aiAnalysis = {
          ok: true,
          modelUsed: aiRes.modelUsed,
          ...aiRes.json,
        };
      } else {
        aiAnalysis = {
          ok: false,
          reason: aiRes.reason,
        };
      }
    }

    // If Gemini 4 LLM extracted a permission or narrower least-privilege role from a cryptic error,
    // recompute recommendation, remediation, and live role check against that effective permission.
    const effectivePermission = String(
      permission || aiAnalysis?.extractedPermission || ''
    ).trim();
    const effectiveRecommendation =
      aiAnalysis?.ok && aiAnalysis.recommendedLeastPrivilegeRole
        ? {
            role: aiAnalysis.recommendedLeastPrivilegeRole,
            exactMatch: true,
            reason:
              aiAnalysis.plainEnglishDiagnosis ||
              recommendLeastPrivilegeRole(effectivePermission).reason,
          }
        : effectivePermission !== permission
          ? recommendLeastPrivilegeRole(effectivePermission)
          : recommendation;
    const effectiveRemediation =
      effectiveRecommendation.role !== recommendation.role ||
      effectivePermission !== permission
        ? buildRemediationArtifacts({
            projectId,
            principal: normalizedPrincipal,
            permission: effectivePermission,
            recommendedRole: effectiveRecommendation.role,
            ttlMinutes,
          })
        : remediation;

    return res.json({
      ok: true,
      projectId,
      evaluatedAt: new Date().toISOString(),
      parsedFromError: parsed.parsedFromError,
      input: {
        principal: normalizedPrincipal || '(active session caller)',
        permission: effectivePermission,
        fullResourceName,
      },
      verdict: {
        access: finalAccess,
        grantedByRole: grantedByLiveRole,
        callerHasPermission,
        summary:
          finalAccess === 'GRANTED'
            ? `${normalizedPrincipal} ALREADY has "${effectivePermission}" via ${grantedByLiveRole || 'inherited Org/Folder policy'}. If it still failed, check VPC Service Controls, IAM Deny Policies, or a conditional binding.`
            : finalAccess === 'CALLER_GRANTED'
              ? `Your active gcloud session HAS "${effectivePermission}" on ${projectId}. Select a specific Service Account to debug workload-level 403s.`
              : `${normalizedPrincipal || 'Target principal'} is MISSING "${effectivePermission || 'requested permission'}" across its ${targetRoles.length} project-level IAM role(s). Grant "${effectiveRecommendation.role}" (least-privilege) instead of Owner/Editor.`,
      },
      targetRoles: roleExpansions,
      policyTroubleshooter,
      recommendation: effectiveRecommendation,
      remediation: effectiveRemediation,
      batchResults,
      aiAnalysis,
      workloadBundles: WORKLOAD_PREFLIGHT_BUNDLES,
    });
  });

  // 3. Live Auto-Harvest Real 403 PERMISSION_DENIED Events From 7-Day Cloud Audit Logs
  app.get('/api/project/:projectId/iam-debugger/recent-denials', async (req, res) => {
    const { projectId } = req.params;
    const { token } = await resolveRequestAuth(req);
    if (!token) {
      return res.status(401).json({ ok: false, error: 'No active Google Cloud session token found.' });
    }
    const start7dIso = new Date(Date.now() - 7 * 86400 * 1000).toISOString();
    try {
      const data = await gcpFetch(
        'https://logging.googleapis.com/v2/entries:list',
        token,
        projectId,
        {
          method: 'POST',
          timeout: 8000,
          body: {
            resourceNames: [`projects/${projectId}`],
            filter: `logName:"cloudaudit.googleapis.com" AND protoPayload.status.code=7 AND timestamp>="${start7dIso}"`,
            orderBy: 'timestamp desc',
            pageSize: 25,
          },
        }
      );
      const entries = Array.isArray(data?.entries) ? data.entries : [];
      const denials = entries.map((e) => {
        const msg = e.protoPayload?.status?.message || '';
        const methodName = e.protoPayload?.methodName || '';
        const principal = e.protoPayload?.authenticationInfo?.principalEmail || 'unknown';
        const deniedAuth = Array.isArray(e.protoPayload?.authorizationInfo)
          ? e.protoPayload.authorizationInfo.find((a) => a && a.granted === false)
          : null;
        const resourceName = String(
          deniedAuth?.resource || e.protoPayload?.resourceName || ''
        );
        const parsed = parseGcpPermissionError(msg, projectId);
        return {
          timestamp: e.timestamp || '',
          principal,
          methodName,
          resourceName,
          message: msg.slice(0, 260),
          extractedPermission: String(deniedAuth?.permission || parsed.permission || '').trim(),
        };
      });
      return res.json({ ok: true, projectId, count: denials.length, denials });
    } catch (err) {
      return res.json({
        ok: true,
        projectId,
        count: 0,
        denials: [],
        note: err?.message || 'Unable to query Cloud Audit Logs for 403 denials.',
      });
    }
  });

  // 4. All-SA Readiness Matrix: Score Every Live Project Service Account Against a Permission Bundle
  app.post('/api/project/:projectId/iam-debugger/compare-sas', async (req, res) => {
    const { projectId } = req.params;
    const { token } = await resolveRequestAuth(req);
    if (!token) {
      return res.status(401).json({ ok: false, error: 'No active Google Cloud session token found.' });
    }
    const permissions = [
      ...new Set(
        (Array.isArray(req.body?.permissions) ? req.body.permissions : [])
          .map((p) => String(p || '').trim())
          .filter(Boolean)
      ),
    ].slice(0, 12);
    if (permissions.length === 0) {
      return res.status(400).json({ ok: false, error: 'Provide at least 1 permission to compare Service Accounts.' });
    }

    const enc = encodeURIComponent(projectId);
    const [iamRes, saRes] = await Promise.allSettled([
      gcpFetch(
        `https://cloudresourcemanager.googleapis.com/v1/projects/${enc}:getIamPolicy`,
        token,
        projectId,
        { method: 'POST', body: {}, timeout: 7000 }
      ),
      gcpFetch(
        `https://iam.googleapis.com/v1/projects/${enc}/serviceAccounts?pageSize=50`,
        token,
        projectId,
        { timeout: 7000 }
      ),
    ]);

    const saRoleMap = new Map();
    const saMetaMap = new Map();
    if (saRes.status === 'fulfilled' && Array.isArray(saRes.value?.accounts)) {
      for (const sa of saRes.value.accounts) {
        if (!sa?.email) continue;
        const memberKey = `serviceAccount:${sa.email}`;
        saRoleMap.set(memberKey, new Set());
        saMetaMap.set(memberKey, { disabled: Boolean(sa.disabled), conditionalRoleCount: 0 });
      }
    }
    if (iamRes.status === 'fulfilled' && Array.isArray(iamRes.value?.bindings)) {
      for (const b of iamRes.value.bindings) {
        for (const m of Array.isArray(b.members) ? b.members : []) {
          if (!m.startsWith('serviceAccount:')) continue;
          if (!saRoleMap.has(m)) saRoleMap.set(m, new Set());
          if (!saMetaMap.has(m)) saMetaMap.set(m, { disabled: false, conditionalRoleCount: 0 });
          saRoleMap.get(m).add(b.role);
          if (b.condition) saMetaMap.get(m).conditionalRoleCount += 1;
        }
      }
    }

    // Collect unique roles across all SAs and expand each role ONCE in parallel
    const uniqueRoles = [...new Set([...saRoleMap.values()].flatMap((s) => [...s]))].slice(0, 30);
    const rolePermMap = new Map();
    const expanded = await Promise.allSettled(
      uniqueRoles.map((role) =>
        gcpFetch(`https://iam.googleapis.com/v1/${role}`, token, projectId, { timeout: 5000 })
      )
    );
    expanded.forEach((r, idx) => {
      const role = uniqueRoles[idx];
      if (r.status === 'fulfilled' && Array.isArray(r.value?.includedPermissions)) {
        rolePermMap.set(role, new Set(r.value.includedPermissions));
      } else {
        rolePermMap.set(role, new Set());
      }
    });

    const matrix = [...saRoleMap.entries()]
      .map(([member, roleSet]) => {
        const roles = [...roleSet];
        const meta = saMetaMap.get(member) || { disabled: false, conditionalRoleCount: 0 };
        const hasOwner = roles.includes('roles/owner');
        const permSet = new Set();
        for (const role of roles) {
          const rp = rolePermMap.get(role);
          if (rp) for (const p of rp) permSet.add(p);
        }
        const granted = permissions.filter((p) => hasOwner || permSet.has(p));
        const missing = permissions.filter((p) => !hasOwner && !permSet.has(p));
        const missingRoles = [
          ...new Set(missing.map((p) => recommendLeastPrivilegeRole(p).role)),
        ];
        return {
          member,
          email: member.replace(/^serviceAccount:/, ''),
          disabled: meta.disabled,
          conditionalRoleCount: meta.conditionalRoleCount,
          roleCount: roles.length,
          grantedCount: granted.length,
          total: permissions.length,
          readinessPct: Math.round((granted.length / permissions.length) * 100),
          ready: !meta.disabled && missing.length === 0,
          missingPermissions: missing,
          missingRoles,
        };
      })
      .sort((a, b) => {
        if (a.disabled !== b.disabled) return a.disabled ? 1 : -1;
        if (b.readinessPct !== a.readinessPct) return b.readinessPct - a.readinessPct;
        return a.roleCount - b.roleCount; // prefer narrower / fewer roles on tie
      });

    return res.json({
      ok: true,
      projectId,
      permissions,
      totalServiceAccounts: matrix.length,
      readyCount: matrix.filter((m) => m.ready).length,
      matrix: matrix.slice(0, 25),
    });
  });
}
