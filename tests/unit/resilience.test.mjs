import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  createLruCache,
  withRetryBackoff,
  parseRetryAfterMs,
  isTransientHttpError,
} from '../../server/lib/cache.js';

describe('Resilience — createLruCache', () => {
  it('supports basic get/set/has/delete/clear and size tracking', () => {
    const cache = createLruCache({ max: 5 });
    assert.equal(cache.size, 0);
    assert.equal(cache.get('missing'), undefined);
    assert.equal(cache.has('missing'), false);

    cache.set('a', 1).set('b', 2);
    assert.equal(cache.size, 2);
    assert.equal(cache.has('a'), true);
    assert.equal(cache.get('a'), 1);
    assert.equal(cache.get('b'), 2);

    assert.equal(cache.delete('a'), true);
    assert.equal(cache.delete('a'), false);
    assert.equal(cache.size, 1);
    assert.equal(cache.has('a'), false);

    cache.clear();
    assert.equal(cache.size, 0);
    assert.equal(cache.get('b'), undefined);
  });

  it('evicts the least-recently-used key when exceeding max cap', () => {
    const cache = createLruCache({ max: 3 });
    cache.set('k1', 'v1');
    cache.set('k2', 'v2');
    cache.set('k3', 'v3');
    assert.equal(cache.size, 3);

    // Touch k1 so k2 becomes the oldest
    assert.equal(cache.get('k1'), 'v1');

    // Adding k4 must evict k2
    cache.set('k4', 'v4');
    assert.equal(cache.size, 3);
    assert.equal(cache.has('k2'), false);
    assert.equal(cache.get('k2'), undefined);
    assert.equal(cache.get('k1'), 'v1');
    assert.equal(cache.get('k3'), 'v3');
    assert.equal(cache.get('k4'), 'v4');

    // Overwriting k1 refreshes its recency; next insert evicts k3
    cache.set('k1', 'v1-updated');
    cache.set('k5', 'v5');
    assert.equal(cache.size, 3);
    assert.equal(cache.has('k3'), false);
    assert.equal(cache.get('k1'), 'v1-updated');
  });

  it('expires entries lazily using default ttlMs and per-key customTtlMs', async () => {
    const cache = createLruCache({ max: 10, ttlMs: 40 });
    cache.set('short', 'gone-soon');
    cache.set('longer', 'stays-longer', 250);

    assert.equal(cache.has('short'), true);
    assert.equal(cache.get('short'), 'gone-soon');

    await new Promise((r) => setTimeout(r, 65));

    assert.equal(cache.has('short'), false);
    assert.equal(cache.get('short'), undefined);
    assert.equal(cache.has('longer'), true);
    assert.equal(cache.get('longer'), 'stays-longer');
    assert.equal(cache.size, 1);
  });
});

describe('Resilience — withRetryBackoff', () => {
  it('retries HTTP 429 and 503 responses and succeeds on subsequent attempt', async () => {
    const delays = [];
    let calls = 0;

    const result = await withRetryBackoff(
      async () => {
        calls++;
        if (calls === 1) {
          const err = new Error('Too Many Requests');
          err.response = { status: 429, headers: {} };
          throw err;
        }
        if (calls === 2) {
          const err = new Error('Service Unavailable');
          err.response = { status: 503, headers: {} };
          throw err;
        }
        return { ok: true, calls };
      },
      {
        maxRetries: 2,
        baseDelayMs: 200,
        maxDelayMs: 2000,
        random: () => 0.5, // jitterFactor = 0.75
        sleep: async (ms) => {
          delays.push(ms);
        },
      }
    );

    assert.deepEqual(result, { ok: true, calls: 3 });
    assert.equal(calls, 3);
    // Attempt 0: 200 * 0.75 = 150; Attempt 1: 400 * 0.75 = 300
    assert.deepEqual(delays, [150, 300]);
  });

  it('honors Retry-After seconds header and caps delay at maxDelayMs', async () => {
    const delays = [];
    let calls = 0;

    const result = await withRetryBackoff(
      async () => {
        calls++;
        if (calls === 1) {
          const err = new Error('Rate limited');
          err.response = { status: 429, headers: { 'Retry-After': '1' } };
          throw err;
        }
        if (calls === 2) {
          const err = new Error('Long rate limit');
          err.response = { status: 429, headers: { 'retry-after': '120' } };
          throw err;
        }
        return 'recovered';
      },
      {
        maxRetries: 2,
        baseDelayMs: 200,
        maxDelayMs: 2000,
        sleep: async (ms) => {
          delays.push(ms);
        },
      }
    );

    assert.equal(result, 'recovered');
    assert.deepEqual(delays, [1000, 2000]);
  });

  it('fails immediately without retrying on HTTP 400 and 403', async () => {
    for (const status of [400, 403]) {
      let calls = 0;
      const delays = [];
      await assert.rejects(
        () =>
          withRetryBackoff(
            async () => {
              calls++;
              const err = new Error(`HTTP ${status}`);
              err.response = { status };
              throw err;
            },
            {
              maxRetries: 2,
              baseDelayMs: 200,
              maxDelayMs: 2000,
              sleep: async (ms) => {
                delays.push(ms);
              },
            }
          ),
        (err) => err?.response?.status === status
      );
      assert.equal(calls, 1);
      assert.deepEqual(delays, []);
    }
  });

  it('rethrows after exhausting maxRetries on persistent 503', async () => {
    let calls = 0;
    const delays = [];
    await assert.rejects(
      () =>
        withRetryBackoff(
          async () => {
            calls++;
            const err = new Error('Still unavailable');
            err.response = { status: 503 };
            throw err;
          },
          {
            maxRetries: 2,
            baseDelayMs: 100,
            maxDelayMs: 2000,
            random: () => 1,
            sleep: async (ms) => {
              delays.push(ms);
            },
          }
        ),
      /Still unavailable/
    );
    assert.equal(calls, 3);
    assert.deepEqual(delays, [100, 200]);
  });

  it('parses Retry-After helpers and classifies transient errors accurately', () => {
    assert.equal(parseRetryAfterMs({ response: { headers: { 'retry-after': '1.5' } } }), 1500);
    assert.equal(parseRetryAfterMs({ response: { headers: {} } }), null);
    assert.equal(isTransientHttpError({ response: { status: 429 } }), true);
    assert.equal(isTransientHttpError({ response: { status: 503 } }), true);
    assert.equal(isTransientHttpError({ response: { status: 400 } }), false);
    assert.equal(isTransientHttpError({ response: { status: 403 } }), false);
    assert.equal(isTransientHttpError({ response: { status: 404 } }), false);
  });
});
