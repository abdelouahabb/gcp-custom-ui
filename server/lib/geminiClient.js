import { withRetryBackoff } from './cache.js';

export const OFFICIAL_GEMINI_4_MODELS = Object.freeze([
  'gemini-4-helium',
  'gemini-4-carbon',
  'gemini-4-neon',
  'gemini-4-hydrogen',
  'gemini-3.8-flash-cyber',
]);

/**
 * Strictly validates and normalizes a requested model identifier to one of the
 * official Gemini 4 family models. Rejects legacy Gemini 1.5/2.x/3.1/4-argon IDs.
 *
 * @param {string | undefined | null} requestedModel
 * @param {string} [fallback='gemini-4-neon']
 * @returns {string}
 */
export function resolveGemini4Model(requestedModel, fallback = 'gemini-4-neon') {
  const safeFallback = OFFICIAL_GEMINI_4_MODELS.includes(fallback)
    ? fallback
    : 'gemini-4-neon';

  if (typeof requestedModel !== 'string') {
    return safeFallback;
  }

  const normalized = requestedModel
    .trim()
    .toLowerCase()
    .replace(/^(?:publishers\/google\/)?models\//, '');

  return OFFICIAL_GEMINI_4_MODELS.includes(normalized) ? normalized : safeFallback;
}

function tryParseJsonObject(candidate) {
  if (typeof candidate !== 'string' || !candidate.trim()) return null;
  try {
    const parsed = JSON.parse(candidate);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed;
    }
  } catch {
    // non-JSON or malformed
  }
  return null;
}

/**
 * Safely extracts and parses a JSON object from raw or markdown-fenced LLM output.
 * Never throws; returns null when no valid JSON object can be extracted.
 *
 * @param {string | undefined | null} text
 * @returns {Record<string, any> | null}
 */
export function extractJsonObjectFromText(text) {
  if (typeof text !== 'string') return null;
  const trimmed = text.trim();
  if (!trimmed) return null;

  const direct = tryParseJsonObject(trimmed);
  if (direct) return direct;

  const fenceRe = /```(?:json)?\s*([\s\S]*?)```/gi;
  let match;
  while ((match = fenceRe.exec(trimmed)) !== null) {
    const fenced = tryParseJsonObject(match[1].trim());
    if (fenced) return fenced;
  }

  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    const sliced = tryParseJsonObject(trimmed.slice(firstBrace, lastBrace + 1));
    if (sliced) return sliced;
  }

  return null;
}

function buildVertexUrl(projectId, location, model) {
  const safeLocation = String(location || 'global').trim() || 'global';
  const host =
    safeLocation === 'global'
      ? 'aiplatform.googleapis.com'
      : `${encodeURIComponent(safeLocation)}-aiplatform.googleapis.com`;
  return `https://${host}/v1/projects/${encodeURIComponent(
    projectId
  )}/locations/${encodeURIComponent(
    safeLocation
  )}/publishers/google/models/${encodeURIComponent(model)}:generateContent`;
}

function buildAiStudioUrl(model) {
  return `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`;
}

function scrubApiKeyFromError(text, apiKey) {
  let out = String(text || '');
  if (apiKey) {
    out = out.split(apiKey).join('[REDACTED_API_KEY]');
    const encoded = encodeURIComponent(apiKey);
    if (encoded && encoded !== apiKey) {
      out = out.split(encoded).join('[REDACTED_API_KEY]');
    }
  }
  return out.replace(/([?&]key=)[^&\s"']+/gi, '$1[REDACTED_API_KEY]');
}

function resolveProviderPlan({ preferredProvider, hasApiKey, hasVertex }) {
  const pref = String(preferredProvider || 'VERTEX_AI').trim().toUpperCase();

  if (pref === 'AUTO') {
    const plan = [];
    if (hasApiKey) plan.push('API_KEY');
    if (hasVertex) plan.push('VERTEX_AI');
    return plan;
  }

  if (pref === 'API_KEY' || pref === 'AI_STUDIO') {
    return hasApiKey ? ['API_KEY'] : [];
  }

  return hasVertex ? ['VERTEX_AI'] : [];
}

/**
 * Unified Gemini 4 client supporting both Vertex AI (OAuth accessToken + projectId)
 * and AI Studio (API key), with timeout enforcement and HTTP 429/503 retry backoff.
 *
 * @param {{
 *   prompt: string,
 *   systemInstruction?: string,
 *   model?: string,
 *   preferredProvider?: 'VERTEX_AI' | 'VERTEX' | 'API_KEY' | 'AI_STUDIO' | 'AUTO',
 *   projectId?: string,
 *   location?: string,
 *   accessToken?: string,
 *   apiKey?: string,
 *   temperature?: number,
 *   maxOutputTokens?: number,
 *   timeoutMs?: number,
 *   responseMimeType?: string,
 *   fetchImpl?: typeof fetch,
 *   retryOptions?: { maxRetries?: number, baseDelayMs?: number, maxDelayMs?: number, sleep?: (ms: number) => Promise<void> },
 * }} params
 * @returns {Promise<{
 *   ok: boolean,
 *   text: string,
 *   json: Record<string, any> | null,
 *   model: string,
 *   provider: 'VERTEX_AI' | 'API_KEY' | null,
 *   error: string | null,
 * }>}
 */
export async function invokeGemini4({
  prompt,
  systemInstruction,
  model,
  preferredProvider = 'VERTEX_AI',
  projectId,
  location = 'global',
  accessToken,
  apiKey,
  temperature = 0.2,
  maxOutputTokens = 2048,
  timeoutMs = 25000,
  responseMimeType,
  fetchImpl,
  retryOptions,
} = {}) {
  const resolvedModel = resolveGemini4Model(model);
  const promptText = typeof prompt === 'string' ? prompt.trim() : '';
  if (!promptText) {
    return {
      ok: false,
      text: '',
      json: null,
      model: resolvedModel,
      provider: null,
      error: 'Prompt is required.',
    };
  }

  const cleanApiKey = typeof apiKey === 'string' ? apiKey.trim() : '';
  const cleanToken = typeof accessToken === 'string' ? accessToken.trim() : '';
  const cleanProject = typeof projectId === 'string' ? projectId.trim() : '';
  const hasApiKey = Boolean(cleanApiKey);
  const hasVertex = Boolean(cleanToken && cleanProject);

  const providers = resolveProviderPlan({ preferredProvider, hasApiKey, hasVertex });
  if (providers.length === 0) {
    return {
      ok: false,
      text: '',
      json: null,
      model: resolvedModel,
      provider: null,
      error:
        'No Gemini 4 credentials available (provide Vertex AI accessToken + projectId or an AI Studio apiKey).',
    };
  }

  const fetcher = typeof fetchImpl === 'function' ? fetchImpl : globalThis.fetch;
  if (typeof fetcher !== 'function') {
    return {
      ok: false,
      text: '',
      json: null,
      model: resolvedModel,
      provider: null,
      error: 'No fetch implementation available.',
    };
  }

  const effectiveTimeoutMs = Math.max(1000, Number(timeoutMs) || 25000);
  const payload = {
    contents: [{ role: 'user', parts: [{ text: promptText }] }],
    generationConfig: {
      temperature,
      maxOutputTokens,
      ...(responseMimeType ? { responseMimeType } : {}),
    },
  };
  if (typeof systemInstruction === 'string' && systemInstruction.trim()) {
    payload.systemInstruction = {
      parts: [{ text: systemInstruction.trim() }],
    };
  }

  let lastProvider = null;
  let lastError = 'Gemini 4 invocation failed.';

  for (const provider of providers) {
    lastProvider = provider;
    const isApiKey = provider === 'API_KEY';
    const url = isApiKey
      ? buildAiStudioUrl(resolvedModel)
      : buildVertexUrl(cleanProject, location, resolvedModel);
    const headers = isApiKey
      ? {
          'Content-Type': 'application/json',
          'x-goog-api-key': cleanApiKey,
        }
      : {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${cleanToken}`,
          'x-goog-user-project': cleanProject,
        };

    try {
      const data = await withRetryBackoff(
        async () => {
          const resp = await fetcher(url, {
            method: 'POST',
            headers,
            body: JSON.stringify(payload),
            signal: AbortSignal.timeout(effectiveTimeoutMs),
          });

          if (!resp.ok) {
            const rawErrBody =
              typeof resp.text === 'function'
                ? await resp.text().catch(() => '')
                : '';
            const safeErrBody = scrubApiKeyFromError(rawErrBody, cleanApiKey);
            const httpErr = new Error(
              `Gemini 4 ${provider} HTTP ${resp.status}${safeErrBody ? `: ${safeErrBody.slice(0, 240)}` : ''}`
            );
            httpErr.status = resp.status;
            httpErr.headers = resp.headers;
            throw httpErr;
          }

          return resp.json();
        },
        {
          maxRetries: 2,
          baseDelayMs: 200,
          maxDelayMs: 2000,
          ...retryOptions,
        }
      );

      const text =
        data?.candidates?.[0]?.content?.parts
          ?.map((p) => (typeof p?.text === 'string' ? p.text : ''))
          .join('')
          .trim() || '';

      if (!text) {
        lastError = `Empty response from Gemini 4 (${provider}/${resolvedModel}).`;
        continue;
      }

      return {
        ok: true,
        text,
        json: extractJsonObjectFromText(text),
        model: resolvedModel,
        provider,
        error: null,
      };
    } catch (err) {
      lastError = scrubApiKeyFromError(
        err?.message || `Gemini 4 ${provider} request failed.`,
        cleanApiKey
      );
    }
  }

  return {
    ok: false,
    text: '',
    json: null,
    model: resolvedModel,
    provider: lastProvider,
    error: scrubApiKeyFromError(lastError, cleanApiKey),
  };
}
