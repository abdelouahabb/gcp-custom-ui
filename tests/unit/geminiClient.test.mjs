import test from 'node:test';
import assert from 'node:assert/strict';

import {
  OFFICIAL_GEMINI_4_MODELS,
  resolveGemini4Model,
  extractJsonObjectFromText,
  invokeGemini4,
} from '../../server/lib/geminiClient.js';

function makeJsonResponse(body, { status = 200, headers = {} } = {}) {
  const headerMap = new Map(
    Object.entries(headers).map(([k, v]) => [k.toLowerCase(), String(v)])
  );
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: {
      get: (name) => headerMap.get(String(name).toLowerCase()) ?? null,
    },
    async json() {
      return body;
    },
    async text() {
      return typeof body === 'string' ? body : JSON.stringify(body);
    },
  };
}

test('OFFICIAL_GEMINI_4_MODELS exposes the exact official Gemini 4 allowlist', () => {
  assert.deepEqual(OFFICIAL_GEMINI_4_MODELS, [
    'gemini-4-helium',
    'gemini-4-carbon',
    'gemini-4-neon',
    'gemini-4-hydrogen',
    'gemini-3.8-flash-cyber',
  ]);
  assert.ok(Object.isFrozen(OFFICIAL_GEMINI_4_MODELS));
});

test('resolveGemini4Model: accepts official models, normalizes prefixes, and rejects legacy 1.5/2.x/3.1 IDs', () => {
  assert.equal(resolveGemini4Model('gemini-4-helium'), 'gemini-4-helium');
  assert.equal(resolveGemini4Model('  GEMINI-4-CARBON  '), 'gemini-4-carbon');
  assert.equal(resolveGemini4Model('models/gemini-4-hydrogen'), 'gemini-4-hydrogen');
  assert.equal(
    resolveGemini4Model('publishers/google/models/gemini-3.8-flash-cyber'),
    'gemini-3.8-flash-cyber'
  );

  // Legacy / deprecated models must be rejected and default cleanly
  assert.equal(resolveGemini4Model('gemini-1.5-pro'), 'gemini-4-neon');
  assert.equal(resolveGemini4Model('gemini-2.0-flash'), 'gemini-4-neon');
  assert.equal(resolveGemini4Model('gemini-2.5-pro'), 'gemini-4-neon');
  assert.equal(resolveGemini4Model('gemini-3.1-pro'), 'gemini-4-neon');
  assert.equal(resolveGemini4Model('gemini-4-argon'), 'gemini-4-neon');
  assert.equal(resolveGemini4Model('', 'gemini-4-helium'), 'gemini-4-helium');
  assert.equal(resolveGemini4Model(null, 'gemini-4-carbon'), 'gemini-4-carbon');
  // Invalid fallback itself falls back to gemini-4-neon
  assert.equal(resolveGemini4Model('gemini-1.5-flash', 'gemini-2.0-flash'), 'gemini-4-neon');
});

test('extractJsonObjectFromText: handles plain JSON, ```json fences, embedded prose, and malformed input without throwing', () => {
  assert.deepEqual(
    extractJsonObjectFromText('{"diagnosis":"OOMKilled","severity":"HIGH"}'),
    { diagnosis: 'OOMKilled', severity: 'HIGH' }
  );

  assert.deepEqual(
    extractJsonObjectFromText('```json\n{"diagnosis":"Deadlock","actionPlan":["Kill PID"]}\n```'),
    { diagnosis: 'Deadlock', actionPlan: ['Kill PID'] }
  );

  assert.deepEqual(
    extractJsonObjectFromText('Here is the result:\n```\n{"ok":true,"count":3}\n```\nDone.'),
    { ok: true, count: 3 }
  );

  assert.deepEqual(
    extractJsonObjectFromText('Leading commentary {"rootCause":"IAM_403"} trailing text.'),
    { rootCause: 'IAM_403' }
  );

  assert.equal(extractJsonObjectFromText('{ malformed json '), null);
  assert.equal(extractJsonObjectFromText('[1, 2, 3]'), null);
  assert.equal(extractJsonObjectFromText('plain text only'), null);
  assert.equal(extractJsonObjectFromText(''), null);
  assert.equal(extractJsonObjectFromText(null), null);
});

test('invokeGemini4: routes to Vertex AI with global & regional URLs, bearer token, and systemInstruction', async () => {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, init });
    return makeJsonResponse({
      candidates: [
        {
          content: {
            parts: [{ text: '```json\n{"diagnosis":"Ready","recommendedCli":"gcloud info"}\n```' }],
          },
        },
      ],
    });
  };

  const res = await invokeGemini4({
    prompt: 'Diagnose service',
    systemInstruction: 'Return strict JSON.',
    model: 'gemini-4-helium',
    preferredProvider: 'VERTEX_AI',
    projectId: 'my-gcp-project',
    location: 'global',
    accessToken: 'ya29.test-token',
    temperature: 0.1,
    maxOutputTokens: 512,
    timeoutMs: 5000,
    fetchImpl,
  });

  assert.equal(res.ok, true);
  assert.equal(res.provider, 'VERTEX_AI');
  assert.equal(res.model, 'gemini-4-helium');
  assert.equal(res.error, null);
  assert.deepEqual(res.json, { diagnosis: 'Ready', recommendedCli: 'gcloud info' });

  assert.equal(calls.length, 1);
  assert.equal(
    calls[0].url,
    'https://aiplatform.googleapis.com/v1/projects/my-gcp-project/locations/global/publishers/google/models/gemini-4-helium:generateContent'
  );
  assert.equal(calls[0].init.headers.Authorization, 'Bearer ya29.test-token');
  assert.equal(calls[0].init.headers['x-goog-user-project'], 'my-gcp-project');
  assert.ok(calls[0].init.signal instanceof AbortSignal);

  const sentBody = JSON.parse(calls[0].init.body);
  assert.equal(sentBody.systemInstruction.parts[0].text, 'Return strict JSON.');
  assert.equal(sentBody.generationConfig.temperature, 0.1);
  assert.equal(sentBody.generationConfig.maxOutputTokens, 512);
});

test('invokeGemini4: routes to AI Studio via x-goog-api-key header, only falls back on AUTO, and scrubs API keys from errors', async () => {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, init });
    return makeJsonResponse({
      candidates: [{ content: { parts: [{ text: '{"status":"ok"}' }] } }],
    });
  };

  // 1. Direct AI Studio route sends x-goog-api-key header (never ?key= in URL)
  const apiKeyRes = await invokeGemini4({
    prompt: 'Check status',
    model: 'gemini-2.0-flash', // legacy model should normalize to gemini-4-neon
    preferredProvider: 'API_KEY',
    apiKey: 'AIza-test-key',
    projectId: 'proj-1',
    accessToken: 'ya29.ignored',
    fetchImpl,
  });

  assert.equal(apiKeyRes.ok, true);
  assert.equal(apiKeyRes.provider, 'API_KEY');
  assert.equal(apiKeyRes.model, 'gemini-4-neon');
  assert.deepEqual(apiKeyRes.json, { status: 'ok' });
  assert.equal(
    calls[0].url,
    'https://generativelanguage.googleapis.com/v1beta/models/gemini-4-neon:generateContent'
  );
  assert.equal(calls[0].init.headers['x-goog-api-key'], 'AIza-test-key');

  // 2. Explicit API_KEY must NOT silently fall back to VERTEX_AI when apiKey is missing
  const noFallbackRes = await invokeGemini4({
    prompt: 'No silent fallback',
    model: 'gemini-4-carbon',
    preferredProvider: 'API_KEY',
    apiKey: '',
    projectId: 'proj-1',
    location: 'us-central1',
    accessToken: 'ya29.vertex-token',
    fetchImpl,
  });
  assert.equal(noFallbackRes.ok, false);
  assert.equal(noFallbackRes.provider, null);

  // 3. AUTO falls back cleanly to VERTEX_AI when apiKey is missing
  const fallbackRes = await invokeGemini4({
    prompt: 'Check AUTO fallback',
    model: 'gemini-4-carbon',
    preferredProvider: 'AUTO',
    apiKey: '',
    projectId: 'proj-1',
    location: 'us-central1',
    accessToken: 'ya29.vertex-token',
    fetchImpl,
  });

  assert.equal(fallbackRes.ok, true);
  assert.equal(fallbackRes.provider, 'VERTEX_AI');
  assert.equal(fallbackRes.model, 'gemini-4-carbon');
  assert.equal(
    calls[1].url,
    'https://us-central1-aiplatform.googleapis.com/v1/projects/proj-1/locations/us-central1/publishers/google/models/gemini-4-carbon:generateContent'
  );

  // 4. API key is scrubbed from returned error strings
  const leakyFetch = async () =>
    makeJsonResponse('Request failed for https://example.com?key=AIzaSecretLeak999 and AIzaSecretLeak999', {
      status: 400,
    });
  const scrubbedRes = await invokeGemini4({
    prompt: 'Test scrubbing',
    preferredProvider: 'API_KEY',
    apiKey: 'AIzaSecretLeak999',
    fetchImpl: leakyFetch,
    retryOptions: { maxRetries: 0 },
  });
  assert.equal(scrubbedRes.ok, false);
  assert.ok(!scrubbedRes.error.includes('AIzaSecretLeak999'));
  assert.match(scrubbedRes.error, /\[REDACTED_API_KEY\]/);
});

test('invokeGemini4: retries transient HTTP 429 / 503 with backoff and succeeds', async () => {
  let attempts = 0;
  const slept = [];
  const fetchImpl = async () => {
    attempts += 1;
    if (attempts === 1) {
      return makeJsonResponse('Rate limit exceeded', {
        status: 429,
        headers: { 'Retry-After': '0' },
      });
    }
    if (attempts === 2) {
      return makeJsonResponse('Service temporarily unavailable', { status: 503 });
    }
    return makeJsonResponse({
      candidates: [{ content: { parts: [{ text: '{"recovered":true}' }] } }],
    });
  };

  const res = await invokeGemini4({
    prompt: 'Retry test',
    model: 'gemini-4-helium',
    preferredProvider: 'VERTEX_AI',
    projectId: 'proj-retry',
    accessToken: 'ya29.tok',
    fetchImpl,
    retryOptions: {
      maxRetries: 2,
      baseDelayMs: 5,
      maxDelayMs: 20,
      sleep: async (ms) => {
        slept.push(ms);
      },
    },
  });

  assert.equal(res.ok, true);
  assert.equal(attempts, 3);
  assert.equal(slept.length, 2);
  assert.deepEqual(res.json, { recovered: true });
});

test('invokeGemini4: returns structured error on non-retryable HTTP 400, network error, or missing credentials', async () => {
  let calls = 0;
  const badRequestFetch = async () => {
    calls += 1;
    return makeJsonResponse('Invalid argument', { status: 400 });
  };

  const errRes = await invokeGemini4({
    prompt: 'Bad request',
    preferredProvider: 'API_KEY',
    apiKey: 'AIza-key',
    fetchImpl: badRequestFetch,
    retryOptions: { maxRetries: 2, sleep: async () => {} },
  });

  assert.equal(errRes.ok, false);
  assert.equal(calls, 1); // must NOT retry 400
  assert.equal(errRes.provider, 'API_KEY');
  assert.equal(errRes.json, null);
  assert.match(errRes.error, /HTTP 400/);

  const noCredsRes = await invokeGemini4({
    prompt: 'No creds',
    preferredProvider: 'VERTEX_AI',
    fetchImpl: badRequestFetch,
  });

  assert.equal(noCredsRes.ok, false);
  assert.equal(noCredsRes.provider, null);
  assert.match(noCredsRes.error, /No Gemini 4 credentials/i);
});
