import {
  parseGcpPermissionError,
  recommendLeastPrivilegeRole,
  buildRemediationArtifacts,
  WORKLOAD_PREFLIGHT_BUNDLES,
} from './iamDebuggerEngine.js';

/**
 * Live IAM "Why Did This Fail?" Debugger & Least-Privilege Policy Simulator Routes
 * 100% Live GCP REST APIs (Policy Troubleshooter + Resource Manager IAM + IAM Role Expansion + testIamPermissions)
 */
export function registerIamDebuggerRoutes(app, { resolveRequestAuth, gcpFetch }) {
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

    if (!permission) {
      return res.status(400).json({
        ok: false,
        error: 'Provide a GCP permission (e.g. storage.objects.get) or paste a 403 PERMISSION_DENIED error.',
      });
    }

    // Run live checks in parallel:
    // A) Project IAM policy (always available)
    // B) Caller's own testIamPermissions (live verification of active session)
    // C) Official Policy Troubleshooter API (if enabled)
    const [iamRes, callerTestRes, ptRes] = await Promise.allSettled([
      gcpFetch(
        `https://cloudresourcemanager.googleapis.com/v1/projects/${enc}:getIamPolicy`,
        token,
        projectId,
        { method: 'POST', body: {}, timeout: 7000 }
      ),
      gcpFetch(
        `https://cloudresourcemanager.googleapis.com/v1/projects/${enc}:testIamPermissions`,
        token,
        projectId,
        { method: 'POST', body: { permissions: [permission] }, timeout: 6000 }
      ),
      principalEmail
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
    if (principalEmail) {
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

    // Optional Multi-Permission Workload Preflight Batch Check
    const batchPermissions = Array.isArray(req.body?.batchPermissions)
      ? req.body.batchPermissions.map((p) => String(p || '').trim()).filter(Boolean).slice(0, 8)
      : [];
    let batchResults = null;
    if (batchPermissions.length > 0) {
      const expandedPermsSet = new Set();
      let hasOwner = false;
      expandedResults.forEach((r, idx) => {
        if (rolesToCheck[idx].role === 'roles/owner') hasOwner = true;
        if (r.status === 'fulfilled' && Array.isArray(r.value?.includedPermissions)) {
          for (const p of r.value.includedPermissions) expandedPermsSet.add(p);
        }
      });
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
      const missingRoles = [...new Set(checks.filter((c) => !c.granted && c.recommendedRole).map((c) => c.recommendedRole))];
      batchResults = {
        total: checks.length,
        grantedCount: checks.filter((c) => c.granted).length,
        missingCount: checks.filter((c) => !c.granted).length,
        checks,
        consolidatedMissingRoles: missingRoles,
        consolidatedFixScript: missingRoles
          .map((role) =>
            buildRemediationArtifacts({
              projectId,
              principal: normalizedPrincipal,
              permission: 'workload-preflight',
              recommendedRole: role,
              ttlMinutes,
            }).tempCelCli
          )
          .join('\n'),
      };
    }

    return res.json({
      ok: true,
      projectId,
      evaluatedAt: new Date().toISOString(),
      parsedFromError: parsed.parsedFromError,
      input: {
        principal: normalizedPrincipal || '(active session caller)',
        permission,
        fullResourceName,
      },
      verdict: {
        access: finalAccess,
        grantedByRole: grantedByLiveRole,
        callerHasPermission,
        summary:
          finalAccess === 'GRANTED'
            ? `${normalizedPrincipal} ALREADY has "${permission}" via ${grantedByLiveRole || 'inherited Org/Folder policy'}. If it still failed, check VPC Service Controls, IAM Deny Policies, or a conditional binding.`
            : finalAccess === 'CALLER_GRANTED'
              ? `Your active gcloud session HAS "${permission}" on ${projectId}. Select a specific Service Account to debug workload-level 403s.`
              : `${normalizedPrincipal || 'Target principal'} is MISSING "${permission}" across its ${targetRoles.length} project-level IAM role(s). Grant "${recommendation.role}" (least-privilege) instead of Owner/Editor.`,
      },
      targetRoles: roleExpansions,
      policyTroubleshooter,
      recommendation,
      remediation,
      batchResults,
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
        const resourceName = String(e.protoPayload?.resourceName || '');
        const parsed = parseGcpPermissionError(msg, projectId);
        return {
          timestamp: e.timestamp || '',
          principal,
          methodName,
          resourceName,
          message: msg.slice(0, 260),
          extractedPermission: parsed.permission || '',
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
}
