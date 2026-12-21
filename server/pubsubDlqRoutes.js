import { diagnosePubSubDlq } from './pubsubDlqEngine.js';

const SUB_NAME_RE = /^[a-zA-Z][a-zA-Z0-9._~+-]{2,254}$/;

function isValidSubName(name) {
  if (!name || name === '.' || name === '..' || name.includes('..') || name.includes('%')) {
    return false;
  }
  return SUB_NAME_RE.test(name);
}

function extractShortName(fullName, segment) {
  const raw = String(fullName || '').trim();
  const marker = `/${segment}/`;
  const idx = raw.lastIndexOf(marker);
  if (idx !== -1) return raw.slice(idx + marker.length);
  const parts = raw.split('/').filter(Boolean);
  return parts.length > 0 ? parts[parts.length - 1] : raw;
}

function escapeLogFilterValue(val) {
  return String(val || '')
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/[\r\n]+/g, ' ');
}

function extractLatestMetricValue(timeSeriesResp, { sumAllPoints = false } = {}) {
  const series = Array.isArray(timeSeriesResp?.timeSeries)
    ? timeSeriesResp.timeSeries
    : [];
  let sum = 0;
  let found = false;
  for (const ts of series) {
    const points = Array.isArray(ts?.points) ? ts.points : [];
    const targetPoints = sumAllPoints ? points : points.slice(0, 1);
    for (const pt of targetPoints) {
      if (!pt?.value) continue;
      const v =
        pt.value.int64Value !== undefined
          ? Number(pt.value.int64Value)
          : pt.value.doubleValue !== undefined
            ? Number(pt.value.doubleValue)
            : NaN;
      if (Number.isFinite(v)) {
        sum += v;
        found = true;
      }
    }
  }
  return found ? Math.round(sum) : 0;
}

async function fetchSubscriptionMetric({
  projectId,
  subShortName,
  metricType,
  token,
  gcpFetch,
  sumAllPoints = false,
}) {
  const now = new Date();
  const start = new Date(now.getTime() - 30 * 60 * 1000);
  const safeSub = escapeLogFilterValue(subShortName);
  const filter = `metric.type="${metricType}" AND resource.type="pubsub_subscription" AND resource.labels.subscription_id="${safeSub}"`;
  const qs = new URLSearchParams({
    filter,
    'interval.startTime': start.toISOString(),
    'interval.endTime': now.toISOString(),
    pageSize: '10',
  });
  if (sumAllPoints) {
    qs.set('aggregation.alignmentPeriod', '1800s');
    qs.set('aggregation.perSeriesAligner', 'ALIGN_SUM');
  }
  const url = `https://monitoring.googleapis.com/v3/projects/${encodeURIComponent(
    projectId
  )}/timeSeries?${qs.toString()}`;
  const data = await gcpFetch(url, token, projectId, { timeout: 7000 });
  return extractLatestMetricValue(data, { sumAllPoints });
}

async function callDualEngineGemini4PubSub({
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
                maxOutputTokens: 1200,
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
        return {
          ok: true,
          modelUsed: `Gemini API Key RAM Vault (${model})`,
          json: JSON.parse(cleaned),
        };
      } catch {
        // try next model
      }
    }
    if (!allowVertex) {
      return {
        ok: false,
        modelUsed: null,
        json: null,
        reason: 'Gemini API Key call failed or no key unlocked in RAM Vault.',
      };
    }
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
              maxOutputTokens: 1200,
              responseMimeType: 'application/json',
            },
          },
        });
        const text =
          data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('').trim() || '';
        if (!text) continue;
        const cleaned = text.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
        return {
          ok: true,
          modelUsed: `Vertex AI (${model})`,
          json: JSON.parse(cleaned),
        };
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

function summarizeSubscriptionForList(sub, dlqTopicSet) {
  const fullName = String(sub?.name || '');
  const shortName = extractShortName(fullName, 'subscriptions');
  const fullTopic = String(sub?.topic || '');
  const shortTopic = extractShortName(fullTopic, 'topics');
  const pushEndpoint = String(sub?.pushConfig?.pushEndpoint || '').trim();
  const dlqTopic = String(sub?.deadLetterPolicy?.deadLetterTopic || '').trim();

  return {
    name: fullName,
    shortName,
    topic: fullTopic,
    shortTopic,
    deliveryType: pushEndpoint ? 'PUSH' : 'PULL',
    pushEndpoint,
    ackDeadlineSeconds: Number(sub?.ackDeadlineSeconds ?? 10),
    hasDeadLetterPolicy: Boolean(dlqTopic),
    deadLetterTopic: dlqTopic,
    shortDeadLetterTopic: dlqTopic ? extractShortName(dlqTopic, 'topics') : '',
    maxDeliveryAttempts: Number(sub?.deadLetterPolicy?.maxDeliveryAttempts || 0),
    isDlqInspectorSub: dlqTopicSet.has(fullTopic),
    state: String(sub?.state || 'ACTIVE').toUpperCase(),
    rawSubscription: sub,
  };
}

function summarizeTriggerForList(t) {
  const fullName = String(t?.name || '');
  const shortName = extractShortName(fullName, 'triggers');
  const locMatch = fullName.match(/locations\/([^/]+)\/triggers\//);
  const location = locMatch ? locMatch[1] : 'global';
  const cloudRun = t?.destination?.cloudRun || t?.destination?.cloudRunService || null;
  const gke = t?.destination?.gke || null;
  const workflow = t?.destination?.workflow || '';
  const destinationType = cloudRun
    ? 'CLOUD_RUN'
    : gke
      ? 'GKE'
      : workflow
        ? 'WORKFLOW'
        : 'CUSTOM';
  const destinationTarget =
    cloudRun?.service || gke?.service || workflow || t?.destination?.httpEndpoint?.uri || 'unknown';
  const eventTypeFilter = Array.isArray(t?.eventFilters)
    ? t.eventFilters.find((f) => f.attribute === 'type')?.value || ''
    : '';
  const transportSub = t?.transport?.pubsub?.subscription || '';

  return {
    name: fullName,
    shortName,
    location,
    destinationType,
    destinationTarget,
    serviceAccount: t?.serviceAccount || '',
    eventType: eventTypeFilter,
    transportTopic: t?.transport?.pubsub?.topic || '',
    transportSubscription: transportSub,
    shortTransportSubscription: transportSub
      ? extractShortName(transportSub, 'subscriptions')
      : '',
    rawTrigger: t,
  };
}

/**
 * Live Pub/Sub & Eventarc DLQ Workbench Routes
 * 100% Live Pub/Sub API v1 + Eventarc API v1 + Cloud Monitoring v3 + Cloud Logging v2
 */
export function registerPubSubDlqRoutes(
  app,
  { resolveRequestAuth, gcpFetch, decryptApiKeyFromMemory }
) {
  // 1. Live Pub/Sub topics, subscriptions & Eventarc triggers topology
  app.get('/api/project/:projectId/pubsub-dlq/topology', async (req, res) => {
    const { projectId } = req.params;
    const { token } = await resolveRequestAuth(req);
    if (!token) {
      return res.status(401).json({
        ok: false,
        error: 'No active Google Cloud session token found.',
      });
    }

    const enc = encodeURIComponent(projectId);
    const [topicsRes, subsRes, triggersRes] = await Promise.allSettled([
      gcpFetch(
        `https://pubsub.googleapis.com/v1/projects/${enc}/topics?pageSize=100`,
        token,
        projectId,
        { timeout: 8000 }
      ),
      gcpFetch(
        `https://pubsub.googleapis.com/v1/projects/${enc}/subscriptions?pageSize=100`,
        token,
        projectId,
        { timeout: 8000 }
      ),
      gcpFetch(
        `https://eventarc.googleapis.com/v1/projects/${enc}/locations/-/triggers?pageSize=50`,
        token,
        projectId,
        { timeout: 8000 }
      ),
    ]);

    const rawTopics =
      topicsRes.status === 'fulfilled' && Array.isArray(topicsRes.value?.topics)
        ? topicsRes.value.topics
        : [];
    const rawSubs =
      subsRes.status === 'fulfilled' && Array.isArray(subsRes.value?.subscriptions)
        ? subsRes.value.subscriptions
        : [];
    const rawTriggers =
      triggersRes.status === 'fulfilled' && Array.isArray(triggersRes.value?.triggers)
        ? triggersRes.value.triggers
        : [];

    const dlqTopicSet = new Set(
      rawSubs
        .map((s) => s?.deadLetterPolicy?.deadLetterTopic)
        .filter(Boolean)
    );

    const pubsubNote =
      subsRes.status === 'rejected'
        ? subsRes.reason?.message || 'Cloud Pub/Sub API is not enabled or has no subscriptions.'
        : null;
    const eventarcNote =
      triggersRes.status === 'rejected'
        ? triggersRes.reason?.message || 'Eventarc API is not enabled or has no triggers.'
        : null;

    return res.json({
      ok: true,
      projectId,
      topics: rawTopics.map((t) => ({
        name: t.name,
        shortName: extractShortName(t.name, 'topics'),
        isDeadLetterTopic: dlqTopicSet.has(t.name),
      })),
      subscriptions: rawSubs.map((s) => summarizeSubscriptionForList(s, dlqTopicSet)),
      eventarcTriggers: rawTriggers.map(summarizeTriggerForList),
      pubsubNote,
      eventarcNote,
    });
  });

  // 2. Run live Pub/Sub & Eventarc DLQ diagnosis
  app.post('/api/project/:projectId/pubsub-dlq/diagnose', async (req, res) => {
    const { projectId } = req.params;
    const { token } = await resolveRequestAuth(req);
    if (!token) {
      return res.status(401).json({
        ok: false,
        error: 'No active Google Cloud session token found.',
      });
    }

    const rawSubInput = String(
      req.body?.subscriptionName || req.body?.subscriptionObj?.name || ''
    ).trim();
    const subShortName = extractShortName(rawSubInput, 'subscriptions');
    const providedSub =
      req.body?.subscriptionObj && typeof req.body.subscriptionObj === 'object'
        ? req.body.subscriptionObj
        : null;

    if (!subShortName) {
      return res.status(400).json({
        ok: false,
        error: 'Provide a subscriptionName to diagnose.',
      });
    }

    if (!isValidSubName(subShortName)) {
      return res.status(400).json({
        ok: false,
        error:
          'Invalid subscriptionName format. Must start with a letter, be 3-255 characters matching [a-zA-Z0-9._~+-], and must not contain ".." or "%".',
      });
    }

    const engine = String(req.body?.engine || 'DETERMINISTIC').toUpperCase();
    const aiModel = String(req.body?.aiModel || 'gemini-4-helium');
    const preferredProvider = String(req.body?.preferredProvider || 'AUTO');

    const encProj = encodeURIComponent(projectId);
    const encSub = encodeURIComponent(subShortName);
    const safeSubFilter = escapeLogFilterValue(subShortName);
    const logStartIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

    const [
      subRes,
      undeliveredRes,
      oldestAgeRes,
      dlqCountRes,
      logsRes,
      triggersRes,
    ] = await Promise.allSettled([
      gcpFetch(
        `https://pubsub.googleapis.com/v1/projects/${encProj}/subscriptions/${encSub}`,
        token,
        projectId,
        { timeout: 8000 }
      ),
      fetchSubscriptionMetric({
        projectId,
        subShortName,
        metricType: 'pubsub.googleapis.com/subscription/num_undelivered_messages',
        token,
        gcpFetch,
      }),
      fetchSubscriptionMetric({
        projectId,
        subShortName,
        metricType: 'pubsub.googleapis.com/subscription/oldest_unacked_message_age',
        token,
        gcpFetch,
      }),
      fetchSubscriptionMetric({
        projectId,
        subShortName,
        metricType: 'pubsub.googleapis.com/subscription/dead_letter_message_count',
        token,
        gcpFetch,
        sumAllPoints: true,
      }),
      gcpFetch('https://logging.googleapis.com/v2/entries:list', token, projectId, {
        method: 'POST',
        timeout: 9000,
        body: {
          resourceNames: [`projects/${projectId}`],
          filter: `timestamp>="${logStartIso}" AND ((resource.type="pubsub_subscription" AND resource.labels.subscription_id="${safeSubFilter}") OR (resource.type="pubsub_topic" AND textPayload:"${safeSubFilter}") OR (protoPayload.serviceName="eventarc.googleapis.com" AND severity>=WARNING AND (protoPayload.resourceName:"${safeSubFilter}" OR textPayload:"${safeSubFilter}")))`,
          orderBy: 'timestamp desc',
          pageSize: 50,
        },
      }),
      gcpFetch(
        `https://eventarc.googleapis.com/v1/projects/${encProj}/locations/-/triggers?pageSize=50`,
        token,
        projectId,
        { timeout: 7000 }
      ),
    ]);

    const liveSub =
      subRes.status === 'fulfilled' && subRes.value ? subRes.value : providedSub;

    if (!liveSub) {
      return res.status(404).json({
        ok: false,
        error:
          subRes.status === 'rejected'
            ? subRes.reason?.message || `Unable to fetch Pub/Sub subscription "${subShortName}".`
            : `Pub/Sub subscription "${subShortName}" not found.`,
      });
    }

    const metrics = {
      numUndeliveredMessages:
        undeliveredRes.status === 'fulfilled' ? undeliveredRes.value : 0,
      oldestUnackedMessageAgeSec:
        oldestAgeRes.status === 'fulfilled' ? oldestAgeRes.value : 0,
      deadLetterMessageCount:
        dlqCountRes.status === 'fulfilled' ? dlqCountRes.value : 0,
    };

    const rawEntries =
      logsRes.status === 'fulfilled' && Array.isArray(logsRes.value?.entries)
        ? logsRes.value.entries
        : [];
    const logEntries = rawEntries
      .slice()
      .reverse()
      .map((e) => ({
        timestamp: e.timestamp || '',
        severity: e.severity || 'INFO',
        httpRequest: e.httpRequest || null,
        message:
          e.textPayload ||
          e.jsonPayload?.message ||
          e.protoPayload?.status?.message ||
          (e.jsonPayload ? JSON.stringify(e.jsonPayload).slice(0, 280) : ''),
      }))
      .filter((e) => e.message);

    const eventarcTriggers =
      triggersRes.status === 'fulfilled' && Array.isArray(triggersRes.value?.triggers)
        ? triggersRes.value.triggers
        : [];

    const deadLetterTopicName = liveSub?.deadLetterPolicy?.deadLetterTopic || '';
    const diagnosis = diagnosePubSubDlq({
      subscription: liveSub,
      deadLetterTopic: deadLetterTopicName ? { name: deadLetterTopicName } : null,
      metrics,
      logEntries,
      eventarcTriggers,
      projectId,
    });

    let aiAnalysis = null;
    if (engine === 'GEMINI_4') {
      const prompt = [
        'You are a Principal Google Cloud Pub/Sub, Eventarc & SRE Messaging Architect.',
        'Analyze this live Pub/Sub & Eventarc DLQ diagnosis and return ONLY valid JSON with keys:',
        '- diagnosis: 2 concise sentences explaining the exact root cause',
        '- actionPlan: array of 2-3 concrete remediation steps',
        '- recommendedCli: single exact gcloud command to fix or verify the issue',
        '',
        'LIVE PUB/SUB DLQ DIAGNOSIS:',
        `- Project: ${projectId}`,
        `- Subscription: ${diagnosis.subscriptionSummary.shortName} (${diagnosis.subscriptionSummary.deliveryType})`,
        `- Topic: ${diagnosis.subscriptionSummary.shortTopic}`,
        `- Dead-Letter Topic: ${diagnosis.subscriptionSummary.shortDeadLetterTopic || 'NONE'}`,
        `- Root Cause Classification: ${diagnosis.rootCauseCode}`,
        `- Vitals: ${JSON.stringify(diagnosis.vitals)}`,
        `- Evidence: ${diagnosis.evidenceSnippet}`,
        `- Recent Error Logs: ${JSON.stringify(diagnosis.errorLogs.slice(0, 8))}`,
      ].join('\n');

      const aiRes = await callDualEngineGemini4PubSub({
        projectId,
        token,
        gcpFetch,
        decryptApiKeyFromMemory,
        preferredProvider,
        selectedModel: aiModel,
        prompt,
      });

      aiAnalysis =
        aiRes.ok && aiRes.json
          ? { ok: true, modelUsed: aiRes.modelUsed, ...aiRes.json }
          : { ok: false, reason: aiRes.reason };
    }

    return res.json({
      ok: true,
      projectId,
      evaluatedAt: new Date().toISOString(),
      ...diagnosis,
      aiAnalysis,
    });
  });

  // 3. Read-only Non-Destructive DLQ Message Peek (NEVER calls acknowledge!)
  app.post('/api/project/:projectId/pubsub-dlq/peek', async (req, res) => {
    const { projectId } = req.params;
    const { token } = await resolveRequestAuth(req);
    if (!token) {
      return res.status(401).json({
        ok: false,
        error: 'No active Google Cloud session token found.',
      });
    }

    const rawSubInput = String(req.body?.subscriptionName || '').trim();
    const subShortName = extractShortName(rawSubInput, 'subscriptions');
    if (!isValidSubName(subShortName)) {
      return res.status(400).json({
        ok: false,
        error:
          'Invalid subscriptionName format. Must start with a letter, be 3-255 characters matching [a-zA-Z0-9._~+-], and must not contain ".." or "%".',
      });
    }

    const requestedMax = Number(req.body?.maxMessages ?? 5);
    const maxMessages = Math.max(
      1,
      Math.min(5, Number.isFinite(requestedMax) ? Math.floor(requestedMax) : 5)
    );

    const encProj = encodeURIComponent(projectId);
    const encSub = encodeURIComponent(subShortName);

    try {
      // Strictly non-destructive pull: NEVER calls subscriptions:acknowledge
      const pullData = await gcpFetch(
        `https://pubsub.googleapis.com/v1/projects/${encProj}/subscriptions/${encSub}:pull`,
        token,
        projectId,
        {
          method: 'POST',
          timeout: 10000,
          body: { maxMessages },
        }
      );

      const received = Array.isArray(pullData?.receivedMessages)
        ? pullData.receivedMessages
        : [];

      const messages = received.map((rm) => {
        const msg = rm?.message || {};
        const attrs = msg.attributes && typeof msg.attributes === 'object' ? msg.attributes : {};
        const rawB64 = String(msg.data || '');
        let decodedData = '';
        let byteLength = 0;
        if (rawB64) {
          try {
            const buf = Buffer.from(rawB64, 'base64');
            byteLength = buf.length;
            decodedData = buf.toString('utf8');
          } catch {
            decodedData = rawB64;
          }
        }
        let parsedJson = null;
        if (decodedData) {
          try {
            parsedJson = JSON.parse(decodedData);
          } catch {
            parsedJson = null;
          }
        }

        return {
          messageId: msg.messageId || '',
          publishTime: msg.publishTime || '',
          orderingKey: msg.orderingKey || '',
          deliveryAttempt:
            rm.deliveryAttempt !== undefined && rm.deliveryAttempt !== null
              ? Number(rm.deliveryAttempt)
              : null,
          deadLetterSourceDeliveryCount:
            attrs.CloudPubSubDeadLetterSourceDeliveryCount || null,
          deadLetterSourceSubscription:
            attrs.CloudPubSubDeadLetterSourceSubscription || null,
          deadLetterSourcePublishTime:
            attrs.CloudPubSubDeadLetterSourceTopicPublishTime || null,
          attributes: attrs,
          decodedData,
          parsedJson,
          byteLength,
        };
      });

      return res.json({
        ok: true,
        projectId,
        subscriptionName: subShortName,
        nonDestructive: true,
        pulledAt: new Date().toISOString(),
        messageCount: messages.length,
        messages,
      });
    } catch (err) {
      return res.status(err?.status || 500).json({
        ok: false,
        error:
          err?.message ||
          `Failed to peek messages from "${subShortName}". Push subscriptions cannot be pulled directly — select a Pull or DLQ subscription.`,
      });
    }
  });
}
