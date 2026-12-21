/**
 * CloudPulse 2026 — L1 Governance Identity, RBAC & 2-Person Approval Routes
 *
 * Mounts:
 *  - GET  /api/governance/identity
 *  - GET  /api/governance/approvals
 *  - POST /api/governance/approvals
 *  - POST /api/governance/approvals/:id/decide
 */

import {
  ROLE_RANK,
  resolveOperatorIdentity,
  getRoleCapabilities,
} from './middleware/iapRbacMiddleware.js';
import {
  APPROVAL_ID_RE,
  VALID_STATUSES,
  listApprovals,
  createApprovalRequest,
  decideApproval,
} from './approvalQueueStore.js';

export function buildIapDeploymentSnippet({
  serviceName = 'cloudpulse-control-plane',
  region = 'europe-west1',
  admins = 'platform-admin@example.com',
  operators = 'sre-oncall@example.com',
} = {}) {
  return [
    '# 1. Deploy CloudPulse privately on Cloud Run (no unauthenticated access)',
    '# Note: --max-instances=1 keeps the local-file approval queue consistent (use Firestore/GCS for multi-instance).',
    `gcloud run deploy ${serviceName} \\`,
    '  --source . \\',
    `  --region ${region} \\`,
    '  --max-instances=1 \\',
    '  --no-allow-unauthenticated \\',
    `  --set-env-vars "RBAC_ADMINS=${admins},RBAC_OPERATORS=${operators},RBAC_DEFAULT_ROLE=VIEWER"`,
    '',
    '# 2. Enable Identity-Aware Proxy (IAP) on the Cloud Run HTTPS Load Balancer backend',
    `gcloud compute backend-services update ${serviceName}-backend \\`,
    '  --global \\',
    '  --iap=enabled',
    '',
    '# 3. Grant IAP-secured Web App User access to your SRE & Platform Engineering group',
    `gcloud iap web add-iam-policy-binding \\`,
    '  --resource-type=backend-services \\',
    `  --service=${serviceName}-backend \\`,
    '  --member="group:cloud-platform-team@example.com" \\',
    '  --role="roles/iap.httpsResourceAccessor"',
  ].join('\n');
}

function summarizeCounts(approvals) {
  let pending = 0;
  let approved = 0;
  let rejected = 0;
  for (const item of approvals) {
    if (item.status === 'PENDING') pending += 1;
    else if (item.status === 'APPROVED') approved += 1;
    else if (item.status === 'REJECTED') rejected += 1;
  }
  return { pending, approved, rejected, total: approvals.length };
}

export function registerApprovalQueueRoutes(app, { resolveRequestAuth } = {}) {
  async function requireCloudRunAuth(req, res, { requireIapVerified = false } = {}) {
    const identity = resolveOperatorIdentity(req);
    const isCloudRun = Boolean(process.env.K_SERVICE) || identity.mode === 'CLOUD_RUN_IAP';
    if (!isCloudRun) return true;
    if (identity.iapVerified && identity.email !== 'anonymous@unauthenticated') {
      return true;
    }
    if (requireIapVerified) {
      res.status(401).json({
        ok: false,
        error: 'Verified Cloud Run IAP identity required for approval mutations.',
        code: 'IAP_UNVERIFIED',
      });
      return false;
    }
    if (typeof resolveRequestAuth === 'function') {
      try {
        const auth = (await resolveRequestAuth(req)) || {};
        if (auth.token) return true;
      } catch {
        // fall through to 401
      }
    }
    res.status(401).json({
      ok: false,
      error: 'Authentication required on Cloud Run (IAP identity or bearer token missing).',
      code: 'AUTH_REQUIRED',
    });
    return false;
  }

  // 1. Live Operator Identity + RBAC Capability Matrix + IAP Deployment Snippet
  app.get('/api/governance/identity', async (req, res) => {
    const identity = resolveOperatorIdentity(req);
    const capabilities = getRoleCapabilities(identity.role);
    return res.json({
      ok: true,
      identity,
      capabilities,
      roleRank: ROLE_RANK,
      twoPersonEnforced: identity.mode !== 'LOCAL_SINGLE_OPERATOR',
      iapDeploymentSnippet: buildIapDeploymentSnippet(),
    });
  });

  // 2. List 2-person approval requests (?status=&projectId=)
  app.get('/api/governance/approvals', async (req, res) => {
    if (!(await requireCloudRunAuth(req, res))) return;
    try {
      const status = String(req.query?.status || '').trim().toUpperCase();
      const projectId = String(req.query?.projectId || '').trim();
      if (status && status !== 'ALL' && !VALID_STATUSES.includes(status)) {
        return res.status(400).json({
          ok: false,
          error: `Invalid status filter "${status}". Allowed: ${VALID_STATUSES.join(', ')}, ALL.`,
        });
      }

      const identity = resolveOperatorIdentity(req);
      const canSeeApprovalTokens = (ROLE_RANK[identity.role] || 0) >= ROLE_RANK.ADMIN;

      const allForProject = listApprovals({ projectId });
      const filtered =
        status && status !== 'ALL'
          ? allForProject.filter((item) => item.status === status)
          : allForProject;

      // Never leak active single-use approval tokens to VIEWER/OPERATOR callers
      const approvals = canSeeApprovalTokens
        ? filtered
        : filtered.map((item) => ({
            ...item,
            approvalToken: null,
          }));

      return res.json({
        ok: true,
        approvals,
        counts: summarizeCounts(allForProject),
        identity,
      });
    } catch (err) {
      return res.status(500).json({
        ok: false,
        error: err?.message || 'Failed to load approval queue.',
      });
    }
  });

  // 3. Create a new high-blast-radius 2-person approval request
  app.post('/api/governance/approvals', async (req, res) => {
    if (!(await requireCloudRunAuth(req, res, { requireIapVerified: true }))) return;
    try {
      const identity = resolveOperatorIdentity(req);
      const isLocalSingleOperator = identity.mode === 'LOCAL_SINGLE_OPERATOR';
      if (!isLocalSingleOperator && (ROLE_RANK[identity.role] || 0) < ROLE_RANK.OPERATOR) {
        return res.status(403).json({
          ok: false,
          error: `Insufficient RBAC role: requires OPERATOR to submit change requests, current role is ${identity.role}.`,
          requiredRole: 'OPERATOR',
          currentRole: identity.role,
          code: 'RBAC_INSUFFICIENT_ROLE',
        });
      }

      const {
        projectId = '',
        actionType = '',
        resource = '',
        method = 'POST',
        path: requestPath = '',
        reason = '',
        blastRadius = 'HIGH',
        requestedBy = '',
        meta = undefined,
      } = req.body || {};

      // Only allow body requestedBy overrides in single-operator local loopback mode.
      const effectiveRequester = isLocalSingleOperator
        ? String(requestedBy || '').trim() || identity.email
        : identity.email;

      const approval = createApprovalRequest({
        projectId,
        actionType,
        resource,
        method,
        path: requestPath,
        reason,
        requestedBy: effectiveRequester,
        blastRadius,
        meta,
      });

      return res.status(201).json({ ok: true, approval });
    } catch (err) {
      return res.status(400).json({
        ok: false,
        error: err?.message || 'Failed to create approval request.',
        code: err?.code || 'APPROVAL_CREATE_FAILED',
      });
    }
  });

  // 4. Decide (APPROVE / REJECT) a pending approval request
  app.post('/api/governance/approvals/:id/decide', async (req, res) => {
    if (!(await requireCloudRunAuth(req, res, { requireIapVerified: true }))) return;
    try {
      const id = String(req.params?.id || '').trim();
      if (!APPROVAL_ID_RE.test(id)) {
        return res.status(400).json({
          ok: false,
          error: 'Invalid approval request ID format.',
          code: 'INVALID_APPROVAL_ID',
        });
      }

      const identity = resolveOperatorIdentity(req);
      const isLocalSingleOperator = identity.mode === 'LOCAL_SINGLE_OPERATOR';
      if (!isLocalSingleOperator && (ROLE_RANK[identity.role] || 0) < ROLE_RANK.ADMIN) {
        return res.status(403).json({
          ok: false,
          error: `Insufficient RBAC role: requires ADMIN to decide approvals, current role is ${identity.role}.`,
          requiredRole: 'ADMIN',
          currentRole: identity.role,
          code: 'RBAC_INSUFFICIENT_ROLE',
        });
      }

      const {
        decision,
        note = '',
        decidedBy = '',
        enforceTwoPerson = true,
      } = req.body || {};

      // Gate body overrides strictly to local single-operator loopback mode;
      // in Cloud Run IAP or non-loopback mode, enforce 2-person separation of duties
      // and bind decidedBy strictly to the server-resolved identity.
      const effectiveDecidedBy = isLocalSingleOperator
        ? String(decidedBy || '').trim() || identity.email
        : identity.email;
      const effectiveEnforceTwoPerson = isLocalSingleOperator
        ? enforceTwoPerson !== false
        : true;

      const approval = decideApproval(id, {
        decision,
        decidedBy: effectiveDecidedBy,
        note,
        enforceTwoPerson: effectiveEnforceTwoPerson,
      });

      return res.json({ ok: true, approval });
    } catch (err) {
      const code = err?.code || 'APPROVAL_DECIDE_FAILED';
      const status =
        code === 'SELF_APPROVAL_BLOCKED'
          ? 403
          : code === 'APPROVAL_NOT_FOUND'
          ? 404
          : code === 'APPROVAL_ALREADY_DECIDED'
          ? 409
          : 400;
      return res.status(status).json({
        ok: false,
        error: err?.message || 'Failed to decide approval request.',
        code,
      });
    }
  });
}
