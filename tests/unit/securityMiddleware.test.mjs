import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  securityHeadersMiddleware,
  createRateLimiter,
  serverSideDestructiveGatekeeper,
} from '../../server/middleware/securityMiddleware.js';

function createMockRes() {
  const headers = new Map();
  let statusCode = 200;
  let jsonBody = null;
  return {
    headers,
    get statusCode() {
      return statusCode;
    },
    get jsonBody() {
      return jsonBody;
    },
    setHeader(name, value) {
      headers.set(String(name).toLowerCase(), value);
    },
    getHeader(name) {
      return headers.get(String(name).toLowerCase());
    },
    status(code) {
      statusCode = code;
      return this;
    },
    json(payload) {
      jsonBody = payload;
      return this;
    },
  };
}

describe('Security Middleware — securityHeadersMiddleware', () => {
  it('sets all required hardening headers and invokes next()', () => {
    const req = {};
    const res = createMockRes();
    let nextCalled = false;

    securityHeadersMiddleware(req, res, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, true);
    assert.equal(res.getHeader('x-content-type-options'), 'nosniff');
    assert.equal(res.getHeader('x-frame-options'), 'DENY');
    assert.equal(res.getHeader('referrer-policy'), 'no-referrer');
    assert.equal(
      res.getHeader('permissions-policy'),
      'camera=(), microphone=(), geolocation=()'
    );
  });
});

describe('Security Middleware — createRateLimiter', () => {
  it('allows requests within the limit and returns 429 with Retry-After when exceeded', () => {
    const limiter = createRateLimiter({ windowMs: 10_000, max: 3, keyPrefix: 'test' });
    const req = { ip: '192.0.2.10' };

    for (let i = 0; i < 3; i += 1) {
      const res = createMockRes();
      let nextCalled = false;
      limiter(req, res, () => {
        nextCalled = true;
      });
      assert.equal(nextCalled, true, `Request #${i + 1} should pass`);
      assert.equal(res.statusCode, 200);
    }

    // 4th request exceeds max=3
    const blockedRes = createMockRes();
    let blockedNext = false;
    limiter(req, blockedRes, () => {
      blockedNext = true;
    });
    assert.equal(blockedNext, false);
    assert.equal(blockedRes.statusCode, 429);
    assert.equal(blockedRes.jsonBody?.ok, false);
    assert.equal(blockedRes.jsonBody?.code, 'RATE_LIMIT_EXCEEDED');
    const retryAfter = Number(blockedRes.getHeader('retry-after'));
    assert.ok(Number.isFinite(retryAfter) && retryAfter >= 1, 'Expected valid Retry-After header');
  });

  it('tracks distinct client IPs independently', () => {
    const limiter = createRateLimiter({ windowMs: 10_000, max: 1, keyPrefix: 'iso' });

    const resA1 = createMockRes();
    let nextA1 = false;
    limiter({ ip: '198.51.100.1' }, resA1, () => {
      nextA1 = true;
    });
    assert.equal(nextA1, true);

    const resB1 = createMockRes();
    let nextB1 = false;
    limiter({ ip: '198.51.100.2' }, resB1, () => {
      nextB1 = true;
    });
    assert.equal(nextB1, true);

    const resA2 = createMockRes();
    let nextA2 = false;
    limiter({ ip: '198.51.100.1' }, resA2, () => {
      nextA2 = true;
    });
    assert.equal(nextA2, false);
    assert.equal(resA2.statusCode, 429);
  });

  it('allows requests again once the sliding window expires', async () => {
    const limiter = createRateLimiter({ windowMs: 30, max: 1, keyPrefix: 'win' });
    const req = { ip: '203.0.113.5' };

    let passedFirst = false;
    limiter(req, createMockRes(), () => {
      passedFirst = true;
    });
    assert.equal(passedFirst, true);

    const blockedRes = createMockRes();
    limiter(req, blockedRes, () => {});
    assert.equal(blockedRes.statusCode, 429);

    await new Promise((r) => setTimeout(r, 45));

    let passedAfterWindow = false;
    limiter(req, createMockRes(), () => {
      passedAfterWindow = true;
    });
    assert.equal(passedAfterWindow, true);
  });
});

describe('Security Middleware — serverSideDestructiveGatekeeper', () => {
  it('blocks unconfirmed DELETE /api/project/p1/gke/... with HTTP 412', () => {
    const req = {
      method: 'DELETE',
      path: '/api/project/p1/gke/clusters/prod-cluster',
      headers: {},
    };
    const res = createMockRes();
    let nextCalled = false;

    serverSideDestructiveGatekeeper(req, res, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, false);
    assert.equal(res.statusCode, 412);
    assert.deepEqual(res.jsonBody, {
      ok: false,
      error:
        'Destructive DELETE blocked by server-side Gatekeeper: missing x-confirmed-delete: true confirmation header.',
      code: 'GATEKEEPER_CONFIRMATION_REQUIRED',
    });
  });

  it('blocks unconfirmed DELETE when mounted under app.use("/api", ...) with originalUrl', () => {
    const req = {
      method: 'DELETE',
      baseUrl: '/api',
      path: '/project/p1/gke/clusters/prod-cluster',
      originalUrl: '/api/project/p1/gke/clusters/prod-cluster?zone=us-central1-a',
      headers: {},
    };
    const res = createMockRes();
    let nextCalled = false;

    serverSideDestructiveGatekeeper(req, res, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, false);
    assert.equal(res.statusCode, 412);
    assert.equal(res.jsonBody?.code, 'GATEKEEPER_CONFIRMATION_REQUIRED');
  });

  it('allows DELETE /api/project/p1/gke/... when x-confirmed-delete: true is present', () => {
    const req = {
      method: 'DELETE',
      originalUrl: '/api/project/p1/gke/clusters/prod-cluster',
      headers: { 'x-confirmed-delete': 'true' },
    };
    const res = createMockRes();
    let nextCalled = false;

    serverSideDestructiveGatekeeper(req, res, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, true);
    assert.equal(res.statusCode, 200);
  });

  it('allows GET and POST requests without x-confirmed-delete header', () => {
    for (const method of ['GET', 'POST', 'PATCH', 'PUT']) {
      const req = {
        method,
        originalUrl: '/api/project/p1/gke/clusters',
        headers: {},
      };
      const res = createMockRes();
      let nextCalled = false;

      serverSideDestructiveGatekeeper(req, res, () => {
        nextCalled = true;
      });

      assert.equal(nextCalled, true, `Expected ${method} to pass`);
      assert.equal(res.statusCode, 200);
    }
  });

  it('exempts safe local emulator and local-audit-log DELETE helpers', () => {
    const exemptPaths = [
      '/api/emulators/firestore/reset',
      '/api/local-audit-log/clear',
    ];
    for (const originalUrl of exemptPaths) {
      const req = { method: 'DELETE', originalUrl, headers: {} };
      const res = createMockRes();
      let nextCalled = false;

      serverSideDestructiveGatekeeper(req, res, () => {
        nextCalled = true;
      });

      assert.equal(nextCalled, true, `Expected exempt path ${originalUrl} to pass`);
      assert.equal(res.statusCode, 200);
    }
  });
});
