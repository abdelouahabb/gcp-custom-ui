import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  isAllowedOrigin,
  isPrivateOrBlockedIp,
  assertSafeOutboundUrl,
  assertSafeTcpHost,
  isTrustedGcpOAuthHost,
  redactSecretsDeep,
} from '../../server/lib/securityGuards.js';

describe('Security Guards — isAllowedOrigin', () => {
  it('allows empty/absent Origin for CLI, curl, and non-browser clients', () => {
    assert.equal(isAllowedOrigin(undefined), true);
    assert.equal(isAllowedOrigin(null), true);
    assert.equal(isAllowedOrigin(''), true);
    assert.equal(isAllowedOrigin('   '), true);
  });

  it('allows localhost, 127.0.0.1, and [::1] on any port', () => {
    assert.equal(isAllowedOrigin('http://localhost:5173'), true);
    assert.equal(isAllowedOrigin('http://localhost:4000'), true);
    assert.equal(isAllowedOrigin('https://localhost:8443'), true);
    assert.equal(isAllowedOrigin('http://127.0.0.1:5173'), true);
    assert.equal(isAllowedOrigin('http://127.0.0.1'), true);
    assert.equal(isAllowedOrigin('http://[::1]:5173'), true);
    assert.equal(isAllowedOrigin('https://[::1]:4000'), true);
  });

  it('rejects untrusted origins, null origin, and localhost lookalikes', () => {
    assert.equal(isAllowedOrigin('null'), false);
    assert.equal(isAllowedOrigin('https://evil.example.com'), false);
    assert.equal(isAllowedOrigin('http://localhost.evil.com:5173'), false);
    assert.equal(isAllowedOrigin('http://127.0.0.1.nip.io'), false);
    assert.equal(isAllowedOrigin('javascript:alert(1)'), false);
  });

  it('respects comma-separated process.env.ALLOWED_ORIGINS', () => {
    const prev = process.env.ALLOWED_ORIGINS;
    try {
      process.env.ALLOWED_ORIGINS = 'https://cockpit.example.org, https://ops.example.net:8443';
      assert.equal(isAllowedOrigin('https://cockpit.example.org'), true);
      assert.equal(isAllowedOrigin('https://ops.example.net:8443'), true);
      assert.equal(isAllowedOrigin('https://other.example.org'), false);
    } finally {
      if (prev === undefined) delete process.env.ALLOWED_ORIGINS;
      else process.env.ALLOWED_ORIGINS = prev;
    }
  });

  it('allows same-origin requests matching reqHost while still rejecting null and mismatched hosts', () => {
    assert.equal(
      isAllowedOrigin('https://cloudpulse-abc123-uc.a.run.app', 'cloudpulse-abc123-uc.a.run.app'),
      true
    );
    assert.equal(
      isAllowedOrigin('https://CloudPulse.Example.com:8443', 'cloudpulse.example.com:8443'),
      true
    );
    assert.equal(isAllowedOrigin('null', 'cloudpulse-abc123-uc.a.run.app'), false);
    assert.equal(
      isAllowedOrigin('https://evil.example.com', 'cloudpulse-abc123-uc.a.run.app'),
      false
    );
    assert.equal(
      isAllowedOrigin('https://cloudpulse-abc123-uc.a.run.app.evil.com', 'cloudpulse-abc123-uc.a.run.app'),
      false
    );
  });
});

describe('Security Guards — isPrivateOrBlockedIp', () => {
  it('blocks loopback, metadata, RFC1918, unspecified, and private IPv6 addresses', () => {
    const blocked = [
      '127.0.0.1',
      '127.0.0.2',
      '169.254.169.254',
      '10.0.0.1',
      '172.16.0.1',
      '172.31.255.254',
      '192.168.1.10',
      '0.0.0.0',
      '::1',
      '::',
      'fc00::1',
      'fd12:3456:789a::1',
      'fe80::1',
      '::ffff:127.0.0.1',
      '::ffff:169.254.169.254',
      '::ffff:10.0.0.5',
      '::127.0.0.1',
      '::169.254.169.254',
      '::10.0.0.1',
      '::7f00:1',
      '64:ff9b::169.254.169.254',
      '64:ff9b::127.0.0.1',
      '64:ff9b::7f00:1',
      '64:ff9b:1::1',
    ];
    for (const ip of blocked) {
      assert.equal(isPrivateOrBlockedIp(ip), true, `Expected ${ip} to be blocked`);
    }
  });

  it('allows public IPv4 and IPv6 addresses', () => {
    const allowed = ['8.8.8.8', '142.250.190.78', '1.1.1.1', '2606:4700:4700::1111'];
    for (const ip of allowed) {
      assert.equal(isPrivateOrBlockedIp(ip), false, `Expected ${ip} to be allowed`);
    }
  });
});

describe('Security Guards — assertSafeOutboundUrl', () => {
  const stubPublicLookup = async () => [{ address: '142.250.190.78', family: 4 }];
  const stubPrivateLookup = async () => [{ address: '10.128.0.2', family: 4 }];
  const stubMetadataLookup = async () => [{ address: '169.254.169.254', family: 4 }];

  it('blocks metadata, loopback, RFC1918, and .internal URLs', async () => {
    const blockedUrls = [
      'http://169.254.169.254/computeMetadata/v1/',
      'http://metadata.google.internal/computeMetadata/v1/',
      'http://service.c.my-proj.internal/secret',
      'http://127.0.0.1:4000/api/context',
      'http://127.0.0.2/admin',
      'http://localhost:8080/health',
      'http://[::1]:4000/',
      'http://10.0.0.1/internal',
      'http://172.16.5.4/internal',
      'http://192.168.1.1/router',
      'http://0.0.0.0:4000/',
      'file:///etc/passwd',
    ];
    for (const u of blockedUrls) {
      await assert.rejects(
        () => assertSafeOutboundUrl(u, { lookupFn: stubPublicLookup }),
        `Expected ${u} to be rejected`
      );
    }
  });

  it('blocks DNS rebinding / hostnames resolving to private or metadata IPs', async () => {
    await assert.rejects(
      () => assertSafeOutboundUrl('https://rebind.example.com/api', { lookupFn: stubPrivateLookup }),
      /private\/internal IP/i
    );
    await assert.rejects(
      () => assertSafeOutboundUrl('https://meta.example.com/', { lookupFn: stubMetadataLookup }),
      /private\/internal IP/i
    );
  });

  it('allows public googleapis.com URLs and enforces optional allowlistDomains', async () => {
    const res = await assertSafeOutboundUrl('https://storage.googleapis.com/generate_204', {
      lookupFn: stubPublicLookup,
    });
    assert.equal(res.hostname, 'storage.googleapis.com');
    assert.deepEqual(res.resolvedIps, ['142.250.190.78']);

    const allowlisted = await assertSafeOutboundUrl('https://run.googleapis.com/v2/projects', {
      allowlistDomains: ['googleapis.com', 'run.app'],
      lookupFn: stubPublicLookup,
    });
    assert.equal(allowlisted.hostname, 'run.googleapis.com');

    await assert.rejects(
      () =>
        assertSafeOutboundUrl('https://example.com/hook', {
          allowlistDomains: ['googleapis.com', 'run.app'],
          lookupFn: stubPublicLookup,
        }),
      /not in the allowed domain list/i
    );
  });

  it('identifies trusted GCP OAuth hosts accurately and rejects bare suffix forms', () => {
    assert.equal(isTrustedGcpOAuthHost('compute.googleapis.com'), true);
    assert.equal(isTrustedGcpOAuthHost('COMPUTE.GOOGLEAPIS.COM.'), true);
    assert.equal(isTrustedGcpOAuthHost('my-mcp-abc123-uc.a.run.app'), true);
    assert.equal(isTrustedGcpOAuthHost('.googleapis.com'), false);
    assert.equal(isTrustedGcpOAuthHost('.run.app'), false);
    assert.equal(isTrustedGcpOAuthHost('googleapis.com'), false);
    assert.equal(isTrustedGcpOAuthHost('run.app'), false);
    assert.equal(isTrustedGcpOAuthHost('foo..googleapis.com'), false);
    assert.equal(isTrustedGcpOAuthHost('evil-googleapis.com'), false);
    assert.equal(isTrustedGcpOAuthHost('attacker.example.com'), false);
  });
});

describe('Security Guards — assertSafeTcpHost', () => {
  const stubPublicLookup = async () => [{ address: '142.250.190.78', family: 4 }];
  const stubLoopbackLookup = async () => [{ address: '127.0.0.1', family: 4 }];

  it('blocks loopback, metadata, internal, and RFC1918 hosts', async () => {
    for (const host of ['127.0.0.1', '169.254.169.254', '10.0.0.1', '192.168.0.1', 'localhost', 'metadata.google.internal', 'db.internal']) {
      await assert.rejects(
        () => assertSafeTcpHost(host, { lookupFn: stubPublicLookup }),
        `Expected TCP host ${host} to be rejected`
      );
    }
    await assert.rejects(
      () => assertSafeTcpHost('sneaky.example.com', { lookupFn: stubLoopbackLookup }),
      /private\/internal IP/i
    );
  });

  it('allows public TCP hosts', async () => {
    const res = await assertSafeTcpHost('storage.googleapis.com', { lookupFn: stubPublicLookup });
    assert.equal(res.host, 'storage.googleapis.com');
    assert.deepEqual(res.resolvedIps, ['142.250.190.78']);

    const ipRes = await assertSafeTcpHost('8.8.8.8', { lookupFn: stubPublicLookup });
    assert.equal(ipRes.host, '8.8.8.8');
  });
});

describe('Security Guards — redactSecretsDeep', () => {
  it('recursively redacts sensitive keys in nested objects and arrays', () => {
    const input = {
      projectId: 'demo-proj',
      config: {
        apiKey: 'AIzaSyFakeKey123',
        nested: [
          {
            client_secret: 'super-secret',
            refresh_token: '1//0gFakeRefresh',
            ssh_key: 'ssh-rsa AAAAB3...',
            dsn: 'postgres://user:pass@host/db',
            safeField: 'visible',
          },
        ],
      },
      headers: {
        Authorization: 'Bearer ya29.fake-token',
        cookie: 'session=abc',
      },
    };

    const out = redactSecretsDeep(input);
    assert.equal(out.projectId, 'demo-proj');
    assert.equal(out.config.apiKey, '[REDACTED]');
    assert.equal(out.config.nested[0].client_secret, '[REDACTED]');
    assert.equal(out.config.nested[0].refresh_token, '[REDACTED]');
    assert.equal(out.config.nested[0].ssh_key, '[REDACTED]');
    assert.equal(out.config.nested[0].dsn, '[REDACTED]');
    assert.equal(out.config.nested[0].safeField, 'visible');
    assert.equal(out.headers.Authorization, '[REDACTED]');
    assert.equal(out.headers.cookie, '[REDACTED]');
  });

  it('redacts inline PEM private keys, JWTs, and Bearer values even under generic keys', () => {
    const fakeJwt =
      'eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.signaturePayloadValue123';
    const fakePem = '-----BEGIN RSA PRIVATE KEY-----\nMIIEpAIBAAKCAQEA...\n-----END RSA PRIVATE KEY-----';

    const out = redactSecretsDeep({
      note: fakeJwt,
      blob: fakePem,
      authLine: 'Bearer ya29.a0AfH6SMFake',
      normalText: 'Cloud Run deployment healthy',
    });

    assert.equal(out.note, '[REDACTED_JWT]');
    assert.equal(out.blob, '[REDACTED_PEM]');
    assert.equal(out.authLine, 'Bearer [REDACTED]');
    assert.equal(out.normalText, 'Cloud Run deployment healthy');
  });

  it('caps recursion at depth 8', () => {
    let deep = { leaf: 'ok' };
    for (let i = 0; i < 12; i++) {
      deep = { child: deep };
    }
    const out = redactSecretsDeep(deep);
    let cursor = out;
    for (let i = 0; i < 8; i++) {
      cursor = cursor.child;
    }
    assert.equal(cursor, '[REDACTED_MAX_DEPTH]');
  });

  it('preserves Date, Error, Buffer safely and guards against circular references', () => {
    const ts = new Date('2026-12-20T18:00:00.000Z');
    const err = new TypeError('Failed with Bearer ya29.secret-token');
    const buf = Buffer.from('super-secret-binary-payload');
    const cyclic = { name: 'root' };
    cyclic.self = cyclic;

    const mutualA = { label: 'A' };
    const mutualB = { label: 'B', a: mutualA };
    mutualA.b = mutualB;

    const out = redactSecretsDeep({
      createdAt: ts,
      failure: err,
      rawBytes: buf,
      cyclic,
      mutualA,
    });

    assert.equal(out.createdAt, '2026-12-20T18:00:00.000Z');
    assert.deepEqual(out.failure, {
      name: 'TypeError',
      message: 'Failed with Bearer ya29.secret-token',
    });
    assert.equal(out.rawBytes, '[BUFFER_REDACTED]');
    assert.equal(out.cyclic.name, 'root');
    assert.equal(out.cyclic.self, '[CIRCULAR]');
    assert.equal(out.mutualA.label, 'A');
    assert.equal(out.mutualA.b.label, 'B');
    assert.equal(out.mutualA.b.a, '[CIRCULAR]');
  });
});
