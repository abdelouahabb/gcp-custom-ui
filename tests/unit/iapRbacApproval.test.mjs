import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import {
  ROLE_RANK,
  resolveOperatorIdentity,
  requireRole,
  getRoleCapabilities,
} from '../../server/middleware/iapRbacMiddleware.js';
import {
  listApprovals,
  createApprovalRequest,
  decideApproval,
  consumeApprovalToken,
  APPROVAL_ID_RE,
} from '../../server/approvalQueueStore.js';

function buildUnsignedJwt(payloadObj) {
  const header = Buffer.from(JSON.stringify({ alg: 'ES256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(JSON.stringify(payloadObj)).toString('base64url');
  return `${header}.${payload}.signature_placeholder`;
}

function createMockRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

test('iapRbacMiddleware: ROLE_RANK defines VIEWER < OPERATOR < ADMIN', () => {
  assert.equal(ROLE_RANK.VIEWER, 1);
  assert.equal(ROLE_RANK.OPERATOR, 2);
  assert.equal(ROLE_RANK.ADMIN, 3);
  assert.deepEqual(getRoleCapabilities('VIEWER'), {
    canRead: true,
    canMutate: false,
    canApprove: false,
    canAdmin: false,
  });
  assert.deepEqual(getRoleCapabilities('ADMIN'), {
    canRead: true,
    canMutate: true,
    canApprove: true,
    canAdmin: true,
  });
});

test('resolveOperatorIdentity: local loopback without K_SERVICE resolves to LOCAL_SINGLE_OPERATOR ADMIN', () => {
  const ipv4Req = { ip: '127.0.0.1', headers: {} };
  const ipv4Identity = resolveOperatorIdentity(ipv4Req, {});
  assert.equal(ipv4Identity.email, 'local-operator@localhost');
  assert.equal(ipv4Identity.mode, 'LOCAL_SINGLE_OPERATOR');
  assert.equal(ipv4Identity.role, 'ADMIN');
  assert.equal(ipv4Identity.iapVerified, false);

  const ipv6Req = { ip: '::1', headers: {} };
  const ipv6Identity = resolveOperatorIdentity(ipv6Req, {});
  assert.equal(ipv6Identity.mode, 'LOCAL_SINGLE_OPERATOR');
  assert.equal(ipv6Identity.role, 'ADMIN');
});

test('resolveOperatorIdentity: Cloud Run IAP maps ADMIN / OPERATOR / default VIEWER and decodes JWT claims', () => {
  const env = {
    K_SERVICE: 'cloudpulse-prod',
    RBAC_ADMINS: 'alice@corp.example, lead-sre@corp.example',
    RBAC_OPERATORS: 'bob@corp.example',
    IAP_AUDIENCE: '/projects/12345/global/backendServices/999',
  };

  const futureExp = Math.floor(Date.now() / 1000) + 3600;
  const jwt = buildUnsignedJwt({
    email: 'alice@corp.example',
    sub: 'accounts.google.com:111',
    aud: '/projects/12345/global/backendServices/999',
    iss: 'https://cloud.google.com/iap',
    exp: futureExp,
  });

  const adminIdentity = resolveOperatorIdentity(
    {
      ip: '10.128.0.5',
      headers: {
        'x-goog-authenticated-user-email': 'accounts.google.com:alice@corp.example',
        'x-goog-iap-jwt-assertion': jwt,
      },
    },
    env
  );
  assert.equal(adminIdentity.email, 'alice@corp.example');
  assert.equal(adminIdentity.mode, 'CLOUD_RUN_IAP');
  assert.equal(adminIdentity.role, 'ADMIN');
  assert.equal(adminIdentity.iapVerified, true);
  assert.equal(adminIdentity.iapAudienceConfigured, true);
  assert.equal(adminIdentity.iapAudienceMatched, true);

  const bobJwt = buildUnsignedJwt({
    email: 'bob@corp.example',
    aud: '/projects/12345/global/backendServices/999',
    iss: 'https://cloud.google.com/iap',
    exp: futureExp,
  });
  const operatorIdentity = resolveOperatorIdentity(
    {
      ip: '10.128.0.6',
      headers: {
        'x-goog-authenticated-user-email': 'accounts.google.com:bob@corp.example',
        'x-goog-iap-jwt-assertion': bobJwt,
      },
    },
    env
  );
  assert.equal(operatorIdentity.email, 'bob@corp.example');
  assert.equal(operatorIdentity.role, 'OPERATOR');
  assert.equal(operatorIdentity.iapVerified, true);

  const charlieJwt = buildUnsignedJwt({
    email: 'charlie@corp.example',
    aud: '/projects/12345/global/backendServices/999',
    iss: 'https://cloud.google.com/iap',
    exp: futureExp,
  });
  const viewerIdentity = resolveOperatorIdentity(
    {
      ip: '10.128.0.7',
      headers: {
        'x-goog-authenticated-user-email': 'accounts.google.com:charlie@corp.example',
        'x-goog-iap-jwt-assertion': charlieJwt,
      },
    },
    env
  );
  assert.equal(viewerIdentity.email, 'charlie@corp.example');
  assert.equal(viewerIdentity.role, 'VIEWER');
  assert.equal(viewerIdentity.iapVerified, true);
});

test('resolveOperatorIdentity: IAP_AUDIENCE mismatch, missing JWT, wrong iss, or expired exp fails closed to VIEWER + iapVerified=false even with forged admin email header', () => {
  const env = {
    K_SERVICE: 'cloudpulse-prod',
    RBAC_ADMINS: 'alice@corp.example',
    IAP_AUDIENCE: '/projects/12345/global/backendServices/999',
  };
  const futureExp = Math.floor(Date.now() / 1000) + 3600;
  const pastExp = Math.floor(Date.now() / 1000) - 60;

  // 1. Forged X-Goog-Authenticated-User-Email with NO JWT
  const noJwt = resolveOperatorIdentity(
    {
      ip: '10.128.0.20',
      headers: {
        'x-goog-authenticated-user-email': 'accounts.google.com:alice@corp.example',
      },
    },
    env
  );
  assert.equal(noJwt.email, 'anonymous@unauthenticated');
  assert.equal(noJwt.role, 'VIEWER');
  assert.equal(noJwt.iapVerified, false);

  // 2. Forged header + JWT with wrong audience
  const wrongAudJwt = buildUnsignedJwt({
    email: 'alice@corp.example',
    aud: '/projects/99999/global/backendServices/evil',
    iss: 'https://cloud.google.com/iap',
    exp: futureExp,
  });
  const wrongAud = resolveOperatorIdentity(
    {
      ip: '10.128.0.21',
      headers: {
        'x-goog-authenticated-user-email': 'accounts.google.com:alice@corp.example',
        'x-goog-iap-jwt-assertion': wrongAudJwt,
      },
    },
    env
  );
  assert.equal(wrongAud.email, 'anonymous@unauthenticated');
  assert.equal(wrongAud.role, 'VIEWER');
  assert.equal(wrongAud.iapVerified, false);
  assert.equal(wrongAud.iapAudienceMatched, false);

  // 3. Expired JWT
  const expiredJwt = buildUnsignedJwt({
    email: 'alice@corp.example',
    aud: '/projects/12345/global/backendServices/999',
    iss: 'https://cloud.google.com/iap',
    exp: pastExp,
  });
  const expiredIdentity = resolveOperatorIdentity(
    {
      ip: '10.128.0.22',
      headers: {
        'x-goog-authenticated-user-email': 'accounts.google.com:alice@corp.example',
        'x-goog-iap-jwt-assertion': expiredJwt,
      },
    },
    env
  );
  assert.equal(expiredIdentity.email, 'anonymous@unauthenticated');
  assert.equal(expiredIdentity.role, 'VIEWER');
  assert.equal(expiredIdentity.iapVerified, false);

  // 4. Wrong issuer JWT
  const wrongIssJwt = buildUnsignedJwt({
    email: 'alice@corp.example',
    aud: '/projects/12345/global/backendServices/999',
    iss: 'https://evil.example.com',
    exp: futureExp,
  });
  const wrongIssIdentity = resolveOperatorIdentity(
    {
      ip: '10.128.0.23',
      headers: {
        'x-goog-authenticated-user-email': 'accounts.google.com:alice@corp.example',
        'x-goog-iap-jwt-assertion': wrongIssJwt,
      },
    },
    env
  );
  assert.equal(wrongIssIdentity.email, 'anonymous@unauthenticated');
  assert.equal(wrongIssIdentity.role, 'VIEWER');
  assert.equal(wrongIssIdentity.iapVerified, false);
});

test('requireRole: returns 401 IAP_UNVERIFIED when !iapVerified on Cloud Run', () => {
  const env = {
    K_SERVICE: 'cloudpulse-prod',
    RBAC_ADMINS: 'alice@corp.example',
    IAP_AUDIENCE: '/projects/12345/global/backendServices/999',
  };

  const forgedReq = {
    ip: '10.0.0.99',
    headers: {
      'x-goog-authenticated-user-email': 'accounts.google.com:alice@corp.example',
    },
  };
  const res = createMockRes();
  let nextCalled = false;
  requireRole('VIEWER', { env })(forgedReq, res, () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, false);
  assert.equal(res.statusCode, 401);
  assert.equal(res.body.ok, false);
  assert.equal(res.body.code, 'IAP_UNVERIFIED');
});

test('requireRole: blocks VIEWER with 403 RBAC_INSUFFICIENT_ROLE on OPERATOR/ADMIN routes and allows sufficient roles', () => {
  const env = {
    K_SERVICE: 'cloudpulse-prod',
    RBAC_ADMINS: 'alice@corp.example',
    RBAC_OPERATORS: 'bob@corp.example',
  };

  const viewerReq = {
    ip: '10.0.0.10',
    headers: { 'x-goog-authenticated-user-email': 'accounts.google.com:charlie@corp.example' },
  };
  const res1 = createMockRes();
  let nextCalled1 = false;
  requireRole('OPERATOR', { env })(viewerReq, res1, () => {
    nextCalled1 = true;
  });
  assert.equal(nextCalled1, false);
  assert.equal(res1.statusCode, 403);
  assert.equal(res1.body.ok, false);
  assert.equal(res1.body.code, 'RBAC_INSUFFICIENT_ROLE');
  assert.equal(res1.body.requiredRole, 'OPERATOR');
  assert.equal(res1.body.currentRole, 'VIEWER');

  const operatorReq = {
    ip: '10.0.0.11',
    headers: { 'x-goog-authenticated-user-email': 'accounts.google.com:bob@corp.example' },
  };
  const res2 = createMockRes();
  let nextCalled2 = false;
  requireRole('ADMIN', { env })(operatorReq, res2, () => {
    nextCalled2 = true;
  });
  assert.equal(nextCalled2, false);
  assert.equal(res2.statusCode, 403);
  assert.equal(res2.body.requiredRole, 'ADMIN');
  assert.equal(res2.body.currentRole, 'OPERATOR');

  const adminReq = {
    ip: '10.0.0.12',
    headers: { 'x-goog-authenticated-user-email': 'accounts.google.com:alice@corp.example' },
  };
  const res3 = createMockRes();
  let nextCalled3 = false;
  requireRole('ADMIN', { env })(adminReq, res3, () => {
    nextCalled3 = true;
  });
  assert.equal(nextCalled3, true);
  assert.equal(res3.statusCode, 200);
});

test('approvalQueueStore: create, 2-person self-approval block, second-person approve, single-use token consumption & replay rejection', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cloudpulse-approval-test-'));
  const storePath = path.join(tmpDir, 'approval-queue.json');

  try {
    // 1. Create request (verify secret redaction on payload)
    const created = createApprovalRequest(
      {
        projectId: 'proj-alpha',
        actionType: 'IAM_POLICY_BINDING',
        resource: 'roles/editor -> sa@proj-alpha.iam.gserviceaccount.com',
        method: 'POST',
        path: '/api/project/proj-alpha/iam/grant',
        reason: 'Emergency fix with Bearer supersecrettoken12345',
        requestedBy: 'bob@corp.example',
        blastRadius: 'CRITICAL',
        meta: { apiKey: 'AIzaSyFakeKey12345678901234567890', ticket: 'CHG-101' },
      },
      { storePath }
    );

    assert.match(created.id, APPROVAL_ID_RE);
    assert.equal(created.status, 'PENDING');
    assert.equal(created.requestedBy, 'bob@corp.example');
    assert.equal(created.meta.apiKey, '[REDACTED]');
    assert.ok(!created.reason.includes('supersecrettoken12345'));

    // 2. List with filters
    const pendingList = listApprovals({ status: 'PENDING', projectId: 'proj-alpha' }, { storePath });
    assert.equal(pendingList.length, 1);
    assert.equal(pendingList[0].id, created.id);

    // 3. Self-approval blocked in 2-person mode
    assert.throws(
      () =>
        decideApproval(
          created.id,
          {
            decision: 'APPROVE',
            decidedBy: 'bob@corp.example',
            note: 'Self approving',
            enforceTwoPerson: true,
          },
          { storePath }
        ),
      (err) => err?.code === 'SELF_APPROVAL_BLOCKED'
    );

    // 4. Second-person Admin approves and mints single-use 15m token
    const approved = decideApproval(
      created.id,
      {
        decision: 'APPROVE',
        decidedBy: 'alice@corp.example',
        note: 'Verified change ticket CHG-101',
        enforceTwoPerson: true,
      },
      { storePath }
    );
    assert.equal(approved.status, 'APPROVED');
    assert.equal(approved.decidedBy, 'alice@corp.example');
    assert.ok(approved.approvalToken && approved.approvalToken.startsWith('aprtok_'));
    assert.ok(approved.approvalTokenExpiresAt);

    // 5. consumeApprovalToken succeeds once and rejects replay
    const firstUse = consumeApprovalToken(approved.approvalToken, { storePath });
    assert.equal(firstUse.valid, true);
    assert.equal(firstUse.approvalId, created.id);
    assert.equal(firstUse.decidedBy, 'alice@corp.example');

    const replayUse = consumeApprovalToken(approved.approvalToken, { storePath });
    assert.equal(replayUse.valid, false);
    assert.equal(replayUse.code, 'APPROVAL_TOKEN_ALREADY_CONSUMED');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
