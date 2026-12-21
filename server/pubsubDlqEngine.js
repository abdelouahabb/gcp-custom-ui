/**
 * Pure, deterministic Pub/Sub & Eventarc Live DLQ Diagnostic Engine
 * (Zero I/O, 100% unit-testable).
 */

function extractShortName(fullResourceName, segment = 'subscriptions') {
  const raw = String(fullResourceName || '').trim();
  if (!raw) return '';
  const marker = `/${segment}/`;
  const idx = raw.lastIndexOf(marker);
  if (idx !== -1) return raw.slice(idx + marker.length);
  const parts = raw.split('/').filter(Boolean);
  return parts.length > 0 ? parts[parts.length - 1] : raw;
}

function extractProjectFromResource(fullResourceName) {
  const m = String(fullResourceName || '').match(/^projects\/([^/]+)\//);
  return m ? m[1] : '';
}

function extractCloudRunServiceFromUrl(url) {
  const raw = String(url || '').trim();
  if (!raw) return '';
  const m = raw.match(/https?:\/\/([a-z0-9-]+?)(?:-[a-z0-9]{10,}-[a-z]{2})?\.a\.run\.app/i);
  if (m) return m[1];
  const m2 = raw.match(/https?:\/\/([a-z0-9-]+)\.run\.app/i);
  return m2 ? m2[1] : '';
}

function normalizeLogEntries(logEntries = []) {
  return (Array.isArray(logEntries) ? logEntries : [])
    .map((entry, idx) => {
      if (typeof entry === 'string') {
        const statusMatch = entry.match(/\b(401|403|404|429|500|502|503|504)\b/);
        return {
          index: idx,
          timestamp: '',
          severity: /error|fail|denied|forbidden|timeout|500|502|503|504|403|401/i.test(entry)
            ? 'ERROR'
            : 'INFO',
          statusCode: statusMatch ? Number(statusMatch[1]) : null,
          message: entry.trim(),
        };
      }
      const msg =
        entry.message ||
        entry.textPayload ||
        entry.jsonPayload?.message ||
        entry.jsonPayload?.errorMessage ||
        entry.protoPayload?.status?.message ||
        (entry.jsonPayload ? JSON.stringify(entry.jsonPayload).slice(0, 320) : '');
      const statusCode =
        Number(entry.httpRequest?.status || entry.statusCode || 0) ||
        (() => {
          const m = String(msg).match(/\b(401|403|404|429|500|502|503|504)\b/);
          return m ? Number(m[1]) : null;
        })();
      return {
        index: idx,
        timestamp: entry.timestamp || '',
        severity: String(entry.severity || (statusCode && statusCode >= 400 ? 'ERROR' : 'INFO')).toUpperCase(),
        statusCode,
        message: String(msg || '').trim(),
      };
    })
    .filter((e) => e.message.length > 0);
}

function extractMatchingLine(logs, regex, fallback = '') {
  const hit = logs.find((l) => regex.test(l.message));
  if (hit) return hit.message.slice(0, 360);
  return String(fallback || '').slice(0, 360);
}

function normalizeMetrics(metrics = {}) {
  const numUndeliveredMessages = Number(
    metrics.numUndeliveredMessages ??
      metrics.num_undelivered_messages ??
      0
  );
  const oldestUnackedMessageAgeSec = Number(
    metrics.oldestUnackedMessageAgeSec ??
      metrics.oldest_unacked_message_age ??
      0
  );
  const deadLetterMessageCount = Number(
    metrics.deadLetterMessageCount ??
      metrics.dead_letter_message_count ??
      0
  );
  const pushRequestErrorCount = Number(
    metrics.pushRequestErrorCount ??
      metrics.push_request_error_count ??
      0
  );
  const ackExpiredCount = Number(
    metrics.ackExpiredCount ??
      metrics.expired_ack_deadlines_count ??
      0
  );
  return {
    numUndeliveredMessages: Number.isFinite(numUndeliveredMessages) ? numUndeliveredMessages : 0,
    oldestUnackedMessageAgeSec: Number.isFinite(oldestUnackedMessageAgeSec)
      ? oldestUnackedMessageAgeSec
      : 0,
    deadLetterMessageCount: Number.isFinite(deadLetterMessageCount) ? deadLetterMessageCount : 0,
    pushRequestErrorCount: Number.isFinite(pushRequestErrorCount) ? pushRequestErrorCount : 0,
    ackExpiredCount: Number.isFinite(ackExpiredCount) ? ackExpiredCount : 0,
  };
}

function summarizeTrigger(trigger) {
  const fullName = String(trigger?.name || '').trim();
  const shortName = extractShortName(fullName, 'triggers');
  const locMatch = fullName.match(/locations\/([^/]+)\/triggers\//);
  const location = locMatch ? locMatch[1] : String(trigger?.location || 'us-central1');
  const cloudRunDest = trigger?.destination?.cloudRun || trigger?.destination?.cloudRunService || null;
  const gkeDest = trigger?.destination?.gke || null;
  const workflowDest = trigger?.destination?.workflow || '';
  const destinationType = cloudRunDest
    ? 'CLOUD_RUN'
    : gkeDest
      ? 'GKE'
      : workflowDest
        ? 'WORKFLOW'
        : 'CUSTOM';
  const destinationTarget =
    cloudRunDest?.service ||
    gkeDest?.service ||
    workflowDest ||
    trigger?.destination?.httpEndpoint?.uri ||
    'unknown';
  const conditions = Array.isArray(trigger?.conditions) ? trigger.conditions : [];
  const failingCondition = conditions.find(
    (c) =>
      String(c?.status || '').toUpperCase() === 'FALSE' ||
      String(c?.state || '').toUpperCase() === 'FAILED' ||
      Boolean(c?.error)
  );
  const state = String(trigger?.state || (failingCondition ? 'FAILED' : 'ACTIVE')).toUpperCase();
  const isFailing =
    ['FAILED', 'ERROR', 'INACTIVE', 'DISABLED', 'SUSPENDED'].includes(state) ||
    Boolean(failingCondition);

  return {
    name: fullName,
    shortName: shortName || 'eventarc-trigger',
    location,
    destinationType,
    destinationTarget,
    destinationRegion: cloudRunDest?.region || location,
    transportTopic: trigger?.transport?.pubsub?.topic || '',
    transportSubscription: trigger?.transport?.pubsub?.subscription || '',
    serviceAccount: String(trigger?.serviceAccount || '').trim(),
    state,
    isFailing,
    failureMessage:
      failingCondition?.message ||
      failingCondition?.error ||
      trigger?.statusMessage ||
      '',
  };
}

function sanitizeTfId(name, fallback = 'pubsub_sub') {
  const cleaned = String(name || fallback).replace(/[^a-zA-Z0-9_]/g, '_');
  return /^[a-zA-Z_]/.test(cleaned) ? cleaned : `sub_${cleaned}`;
}

function formatIamPrincipal(email) {
  const raw = String(email || '').trim();
  if (!raw || raw.includes('<PROJECT_NUMBER>')) return '';
  if (/^(serviceAccount|user|group|domain|principal|principalSet):/i.test(raw)) {
    return raw;
  }
  return `serviceAccount:${raw}`;
}

/**
 * Pure diagnostic engine for Google Cloud Pub/Sub & Eventarc DLQ failures.
 */
export function diagnosePubSubDlq({
  subscription = {},
  deadLetterTopic = null,
  metrics = {},
  logEntries = [],
  eventarcTriggers = [],
  projectId = '',
}) {
  const safeProject = String(
    projectId ||
      extractProjectFromResource(subscription?.name) ||
      extractProjectFromResource(subscription?.topic) ||
      'my-project'
  ).trim();

  const fullSubName = String(subscription?.name || `projects/${safeProject}/subscriptions/unknown-sub`).trim();
  const shortSubName = extractShortName(fullSubName, 'subscriptions') || 'unknown-sub';
  const fullTopicName = String(subscription?.topic || `projects/${safeProject}/topics/unknown-topic`).trim();
  const shortTopicName = extractShortName(fullTopicName, 'topics') || 'unknown-topic';

  const pushEndpoint = String(subscription?.pushConfig?.pushEndpoint || '').trim();
  const isPush = Boolean(pushEndpoint);
  const isCloudRunPush = /\.run\.app\b/i.test(pushEndpoint);
  const cloudRunServiceName = extractCloudRunServiceFromUrl(pushEndpoint);

  const ackDeadlineSeconds = Number(subscription?.ackDeadlineSeconds ?? 10);
  const dlqPolicy = subscription?.deadLetterPolicy || null;
  const deadLetterTopicFull = String(
    dlqPolicy?.deadLetterTopic ||
      (typeof deadLetterTopic === 'string' ? deadLetterTopic : deadLetterTopic?.name) ||
      ''
  ).trim();
  const hasDeadLetterPolicy = Boolean(dlqPolicy?.deadLetterTopic);
  const shortDlqTopicName =
    extractShortName(deadLetterTopicFull, 'topics') || `${shortSubName}-dlq`;
  const maxDeliveryAttempts = Number(dlqPolicy?.maxDeliveryAttempts || 0);

  const normalizedMetrics = normalizeMetrics(metrics);
  const normalizedLogs = normalizeLogEntries(logEntries);
  const safeTriggers = (Array.isArray(eventarcTriggers) ? eventarcTriggers : []).map(
    summarizeTrigger
  );

  // Match triggers linked to this subscription/topic, or keep all passed triggers if none explicitly match
  const linkedTriggers = safeTriggers.filter((t) => {
    const subMatch =
      t.transportSubscription &&
      (t.transportSubscription === fullSubName ||
        extractShortName(t.transportSubscription, 'subscriptions') === shortSubName);
    const topicMatch =
      t.transportTopic &&
      (t.transportTopic === fullTopicName ||
        extractShortName(t.transportTopic, 'topics') === shortTopicName);
    return subMatch || topicMatch;
  });
  const relevantTriggers = linkedTriggers.length > 0 ? linkedTriggers : safeTriggers;

  const combinedText = [
    subscription?.state || '',
    ...relevantTriggers.map((t) => `${t.shortName} ${t.state} ${t.failureMessage}`),
    ...normalizedLogs.map((l) => l.message),
  ]
    .filter(Boolean)
    .join('\n');

  const errorLogs = normalizedLogs.filter(
    (l) =>
      l.severity === 'ERROR' ||
      l.severity === 'CRITICAL' ||
      l.severity === 'WARNING' ||
      (l.statusCode !== null && l.statusCode >= 400) ||
      /\b(error|failed|denied|forbidden|permission|timeout|unacked|expired|dead.?letter|401|403|404|500|502|503|504)\b/i.test(
        l.message
      )
  );

  // Extract project number if seen in service agent email inside logs or subscription metadata
  const saNumMatch = combinedText.match(/service-(\d+)@gcp-sa-pubsub\.iam\.gserviceaccount\.com/i);
  const projectNumberToken = saNumMatch ? saNumMatch[1] : '<PROJECT_NUMBER>';
  const pubsubServiceAgent = `service-${projectNumberToken}@gcp-sa-pubsub.iam.gserviceaccount.com`;

  const tfSubId = sanitizeTfId(shortSubName, 'pubsub_subscription');
  const tfDlqId = sanitizeTfId(shortDlqTopicName, 'pubsub_dlq_topic');

  const seekReplayCli = `gcloud pubsub subscriptions seek ${shortSubName} --time="$(date -u +%Y-%m-%dT%H:%M:%SZ)" --project=${safeProject}`;

  const subscriptionSummary = {
    name: fullSubName,
    shortName: shortSubName,
    topic: fullTopicName,
    shortTopic: shortTopicName,
    deliveryType: isPush ? 'PUSH' : 'PULL',
    pushEndpoint,
    isCloudRunPush,
    cloudRunServiceName,
    ackDeadlineSeconds,
    hasDeadLetterPolicy,
    deadLetterTopic: deadLetterTopicFull,
    shortDeadLetterTopic: hasDeadLetterPolicy ? shortDlqTopicName : '',
    maxDeliveryAttempts,
    messageRetentionDuration: subscription?.messageRetentionDuration || '604800s',
    retryMinBackoff: subscription?.retryPolicy?.minimumBackoff || '',
    retryMaxBackoff: subscription?.retryPolicy?.maximumBackoff || '',
    state: String(subscription?.state || 'ACTIVE').toUpperCase(),
    eventarcTriggerCount: relevantTriggers.length,
  };

  const vitals = {
    numUndeliveredMessages: normalizedMetrics.numUndeliveredMessages,
    oldestUnackedMessageAgeSec: normalizedMetrics.oldestUnackedMessageAgeSec,
    deadLetterMessageCount: normalizedMetrics.deadLetterMessageCount,
    ackDeadlineSeconds,
  };

  // -------------------------------------------------------------------------
  // 1. DLQ_SERVICE_AGENT_IAM_MISSING
  // -------------------------------------------------------------------------
  const dlqIamExplicit =
    Boolean(deadLetterTopic?.iamMissing) ||
    Boolean(subscription?.dlqIamMissing) ||
    Boolean(metrics?.dlqIamMissing);

  const dlqIamRe =
    /\b(gcp-sa-pubsub\.iam\.gserviceaccount\.com|pubsub\.topics\.publish|pubsub\.subscriptions\.consume|roles\/pubsub\.publisher|roles\/pubsub\.subscriber|dead[\s_-]?letter.*(?:permission|denied|403|forbidden|iam)|(?:permission_denied|403).*(?:dead[\s_-]?letter|pubsub\.topics\.publish|gcp-sa-pubsub))\b/i;

  const generic403NotPushOrEventarc =
    /\b(PERMISSION_DENIED|Error 403|HTTP 403)\b/i.test(combinedText) &&
    !isPush &&
    !/\b(eventarc|eventReceiver|run\.invoker|pushEndpoint|push_request)\b/i.test(combinedText);

  if (dlqIamExplicit || dlqIamRe.test(combinedText) || generic403NotPushOrEventarc) {
    const snippet = extractMatchingLine(
      normalizedLogs,
      /gcp-sa-pubsub|PERMISSION_DENIED|403|pubsub\.topics\.publish|pubsub\.subscriptions\.consume|dead[\s_-]?letter/i,
      `Pub/Sub service agent (${pubsubServiceAgent}) lacks roles/pubsub.publisher on DLQ topic "${shortDlqTopicName}" or roles/pubsub.subscriber on "${shortSubName}".`
    );

    const dlqIamCli = [
      `PROJECT_NUMBER=$(gcloud projects describe ${safeProject} --format="value(projectNumber)")`,
      `gcloud pubsub topics add-iam-policy-binding ${shortDlqTopicName} --project=${safeProject} --member="serviceAccount:service-\${PROJECT_NUMBER}@gcp-sa-pubsub.iam.gserviceaccount.com" --role="roles/pubsub.publisher"`,
      `gcloud pubsub subscriptions add-iam-policy-binding ${shortSubName} --project=${safeProject} --member="serviceAccount:service-\${PROJECT_NUMBER}@gcp-sa-pubsub.iam.gserviceaccount.com" --role="roles/pubsub.subscriber"`,
    ].join(' && \\\n  ');

    return {
      rootCauseCode: 'DLQ_SERVICE_AGENT_IAM_MISSING',
      severity: 'CRITICAL',
      title: `Pub/Sub Service Agent Missing DLQ IAM Binding (${shortDlqTopicName})`,
      summary: `Cloud Pub/Sub cannot forward poison-pill messages from "${shortSubName}" to dead-letter topic "${shortDlqTopicName}" because the Google-managed Pub/Sub service agent (${pubsubServiceAgent}) is missing roles/pubsub.publisher on the DLQ topic or roles/pubsub.subscriber on the source subscription.`,
      evidenceSnippet: snippet,
      handoff: {
        studio: 'SOVEREIGN_STUDIO',
        subTab: 'IAM_DEBUGGER',
        permission: 'pubsub.topics.publish',
        principal: formatIamPrincipal(pubsubServiceAgent),
        errorText: snippet,
        source: 'PUBSUB_DLQ_WORKBENCH',
      },
      remediationCli: dlqIamCli,
      seekReplayCli,
      terraformHcl: `data "google_project" "current" {\n  project_id = "${safeProject}"\n}\n\nresource "google_pubsub_topic_iam_member" "${tfDlqId}_publisher" {\n  project = "${safeProject}"\n  topic   = "${shortDlqTopicName}"\n  role    = "roles/pubsub.publisher"\n  member  = "serviceAccount:service-\${data.google_project.current.number}@gcp-sa-pubsub.iam.gserviceaccount.com"\n}\n\nresource "google_pubsub_subscription_iam_member" "${tfSubId}_subscriber" {\n  project      = "${safeProject}"\n  subscription = "${shortSubName}"\n  role         = "roles/pubsub.subscriber"\n  member       = "serviceAccount:service-\${data.google_project.current.number}@gcp-sa-pubsub.iam.gserviceaccount.com"\n}`,
      recommendations: [
        `Grant roles/pubsub.publisher on dead-letter topic "${shortDlqTopicName}" to service-<PROJECT_NUMBER>@gcp-sa-pubsub.iam.gserviceaccount.com.`,
        `Grant roles/pubsub.subscriber on source subscription "${shortSubName}" to the same Pub/Sub service agent so it can acknowledge forwarded messages.`,
        'Verify at least one pull subscription exists on the DLQ topic so forwarded messages are not dropped immediately.',
      ],
      subscriptionSummary,
      vitals,
      associatedTriggers: relevantTriggers,
      errorLogs: errorLogs.slice(0, 40),
      totalLogCount: normalizedLogs.length,
    };
  }

  // -------------------------------------------------------------------------
  // 2. EVENTARC_TRIGGER_MISCONFIGURED
  // -------------------------------------------------------------------------
  const failingTrigger = relevantTriggers.find((t) => t.isFailing) || null;
  const eventarcErrorRe =
    /\b(eventarc\.eventReceiver|roles\/eventarc\.eventReceiver|eventarc.*(?:denied|403|404|failed|invalid|inactive|not found|missing|invoker)|trigger.*(?:inactive|failed|destination|misconfigured)|roles\/run\.invoker.*eventarc|eventarc.*roles\/run\.invoker)\b/i;

  const triggerMissingSaWithErrors =
    relevantTriggers.length > 0 &&
    relevantTriggers.some((t) => t.destinationType === 'CLOUD_RUN' && !t.serviceAccount) &&
    errorLogs.length > 0;

  if (failingTrigger || eventarcErrorRe.test(combinedText) || triggerMissingSaWithErrors) {
    const activeTrigger = failingTrigger || relevantTriggers[0] || {
      shortName: 'eventarc-trigger',
      location: 'us-central1',
      destinationType: 'CLOUD_RUN',
      destinationTarget: cloudRunServiceName || 'target-service',
      destinationRegion: 'us-central1',
      serviceAccount: `eventarc-invoker@${safeProject}.iam.gserviceaccount.com`,
      state: 'FAILED',
      failureMessage: '',
    };
    const triggerSa =
      activeTrigger.serviceAccount || `eventarc-invoker@${safeProject}.iam.gserviceaccount.com`;
    const isIamRelated = /\b(403|PERMISSION_DENIED|eventReceiver|run\.invoker|invoker|unauthorized)\b/i.test(
      combinedText
    );
    const snippet = extractMatchingLine(
      normalizedLogs,
      /eventarc|eventReceiver|run\.invoker|trigger|403|404|destination/i,
      activeTrigger.failureMessage ||
        `Eventarc trigger "${activeTrigger.shortName}" is in state ${activeTrigger.state} targeting ${activeTrigger.destinationTarget}.`
    );

    const handoff = isIamRelated
      ? {
          studio: 'SOVEREIGN_STUDIO',
          subTab: 'IAM_DEBUGGER',
          permission: /eventReceiver/i.test(combinedText)
            ? 'eventarc.events.receiveEvent'
            : 'run.routes.invoke',
          principal: formatIamPrincipal(triggerSa),
          errorText: snippet,
          source: 'PUBSUB_DLQ_WORKBENCH',
        }
      : activeTrigger.destinationType === 'CLOUD_RUN'
        ? {
            studio: 'CLOUD_RUN',
            subTab: 'CRASH_AUTOPSY',
            serviceName: activeTrigger.destinationTarget,
            region: activeTrigger.destinationRegion,
            source: 'PUBSUB_DLQ_WORKBENCH',
          }
        : null;

    const eventarcCli = [
      `gcloud eventarc triggers describe ${activeTrigger.shortName} --location=${activeTrigger.location} --project=${safeProject}`,
      `gcloud projects add-iam-policy-binding ${safeProject} --member="serviceAccount:${triggerSa}" --role="roles/eventarc.eventReceiver"`,
      activeTrigger.destinationType === 'CLOUD_RUN'
        ? `gcloud run services add-iam-policy-binding ${activeTrigger.destinationTarget} --region=${activeTrigger.destinationRegion} --project=${safeProject} --member="serviceAccount:${triggerSa}" --role="roles/run.invoker"`
        : null,
    ]
      .filter(Boolean)
      .join(' && \\\n  ');

    return {
      rootCauseCode: 'EVENTARC_TRIGGER_MISCONFIGURED',
      severity: 'CRITICAL',
      title: `Eventarc Trigger Misconfigured or Failing (${activeTrigger.shortName})`,
      summary: `Eventarc trigger "${activeTrigger.shortName}" (${activeTrigger.location}) targeting ${activeTrigger.destinationType} "${activeTrigger.destinationTarget}" is failing delivery. Verify the trigger's destination exists and that service account "${triggerSa}" holds both roles/eventarc.eventReceiver and roles/run.invoker.`,
      evidenceSnippet: snippet,
      handoff,
      remediationCli: eventarcCli,
      seekReplayCli,
      terraformHcl: `resource "google_project_iam_member" "eventarc_receiver" {\n  project = "${safeProject}"\n  role    = "roles/eventarc.eventReceiver"\n  member  = "serviceAccount:${triggerSa}"\n}\n\nresource "google_cloud_run_v2_service_iam_member" "eventarc_run_invoker" {\n  project  = "${safeProject}"\n  location = "${activeTrigger.destinationRegion}"\n  name     = "${activeTrigger.destinationTarget}"\n  role     = "roles/run.invoker"\n  member   = "serviceAccount:${triggerSa}"\n}`,
      recommendations: [
        `Ensure trigger Service Account (${triggerSa}) has roles/eventarc.eventReceiver on project "${safeProject}".`,
        `If targeting Cloud Run ("${activeTrigger.destinationTarget}"), grant roles/run.invoker on the target service to ${triggerSa}.`,
        'Inspect the Eventarc-managed Pub/Sub push subscription for 403/404 delivery responses and verify destination path/region match.',
      ],
      subscriptionSummary,
      vitals,
      associatedTriggers: relevantTriggers,
      errorLogs: errorLogs.slice(0, 40),
      totalLogCount: normalizedLogs.length,
    };
  }

  // -------------------------------------------------------------------------
  // 3. PUSH_ENDPOINT_4XX_5XX_FAILURE
  // -------------------------------------------------------------------------
  const pushStatusCodes = new Set([401, 403, 404, 500, 502, 503, 504]);
  const pushHttpLog = normalizedLogs.find(
    (l) =>
      (l.statusCode !== null && pushStatusCodes.has(l.statusCode)) ||
      /\b(HTTP\s*(?:401|403|404|500|502|503|504)|status[=:\s]+(?:401|403|404|500|502|503|504)|push_request.*(?:fail|error|5xx|4xx)|503 Service Unavailable|504 Gateway Timeout|500 Internal Server Error|401 Unauthorized|403 Forbidden|404 Not Found)\b/i.test(
        l.message
      )
  );

  if (
    (isPush && (Boolean(pushHttpLog) || normalizedMetrics.pushRequestErrorCount > 0)) ||
    (Boolean(pushHttpLog) && /\b(push|run\.app|webhook|endpoint)\b/i.test(combinedText))
  ) {
    const detectedStatus = pushHttpLog?.statusCode || 500;
    const isAuthStatus = detectedStatus === 401 || detectedStatus === 403;
    const snippet =
      pushHttpLog?.message.slice(0, 360) ||
      `Push endpoint ${pushEndpoint || 'configured target'} returned HTTP ${detectedStatus} errors (${normalizedMetrics.pushRequestErrorCount} failed requests).`;

    const handoff = isCloudRunPush
      ? {
          studio: 'CLOUD_RUN',
          subTab: 'CRASH_AUTOPSY',
          serviceName: cloudRunServiceName,
          pushEndpoint,
          httpStatus: detectedStatus,
          source: 'PUBSUB_DLQ_WORKBENCH',
        }
      : isAuthStatus
        ? {
            studio: 'SOVEREIGN_STUDIO',
            subTab: 'IAM_DEBUGGER',
            permission: 'run.routes.invoke',
            errorText: snippet,
            source: 'PUBSUB_DLQ_WORKBENCH',
          }
        : null;

    const pushFixCli = isAuthStatus
      ? `gcloud pubsub subscriptions update ${shortSubName} --project=${safeProject} --push-auth-service-account="pubsub-invoker@${safeProject}.iam.gserviceaccount.com" --min-retry-delay=10s --max-retry-delay=600s`
      : `gcloud pubsub subscriptions update ${shortSubName} --project=${safeProject} --ack-deadline=60 --min-retry-delay=10s --max-retry-delay=600s${
          !hasDeadLetterPolicy
            ? ` --dead-letter-topic=projects/${safeProject}/topics/${shortDlqTopicName} --max-delivery-attempts=5`
            : ''
        }`;

    return {
      rootCauseCode: 'PUSH_ENDPOINT_4XX_5XX_FAILURE',
      severity: 'CRITICAL',
      title: `Push Endpoint Returning HTTP ${detectedStatus} (${cloudRunServiceName || shortSubName})`,
      summary: isCloudRunPush
        ? `Push subscription "${shortSubName}" is receiving HTTP ${detectedStatus} failures from Cloud Run target "${pushEndpoint}". ${
            isAuthStatus
              ? 'Verify the OIDC push-auth service account holds roles/run.invoker on the target Cloud Run service.'
              : 'Open Cloud Run Crash Autopsy to inspect container crashes, OOMKills, or cold-start timeouts causing Pub/Sub retries.'
          }`
        : `Push subscription "${shortSubName}" is failing delivery to "${pushEndpoint || 'push target'}" with HTTP ${detectedStatus}. Configure exponential backoff and a dead-letter topic to prevent poison-pill retry storms.`,
      evidenceSnippet: snippet,
      handoff,
      remediationCli: pushFixCli,
      seekReplayCli,
      terraformHcl: `resource "google_pubsub_subscription" "${tfSubId}" {\n  project              = "${safeProject}"\n  name                 = "${shortSubName}"\n  topic                = "${shortTopicName}"\n  ack_deadline_seconds = 60\n\n  push_config {\n    push_endpoint = "${pushEndpoint || 'https://your-service.a.run.app/pubsub'}"\n    oidc_token {\n      service_account_email = "pubsub-invoker@${safeProject}.iam.gserviceaccount.com"\n    }\n  }\n\n  retry_policy {\n    minimum_backoff = "10s"\n    maximum_backoff = "600s"\n  }\n\n  dead_letter_policy {\n    dead_letter_topic     = "projects/${safeProject}/topics/${shortDlqTopicName}"\n    max_delivery_attempts = 5\n  }\n}`,
      recommendations: [
        isCloudRunPush
          ? `Click "Open Cloud Run Autopsy" to inspect live revisions, OOMKilled containers, and 5xx stack traces on ${cloudRunServiceName || 'the target Cloud Run service'}.`
          : `Inspect HTTP ${detectedStatus} error logs at ${pushEndpoint || 'the push endpoint'} and return 2xx only after durable processing.`,
        isAuthStatus
          ? 'Verify OIDC push authentication service account has roles/run.invoker and matches the expected audience.'
          : 'Enable exponential retry_policy (10s–600s) so transient 503/504 spikes do not overwhelm the target.',
        !hasDeadLetterPolicy
          ? `Attach dead-letter topic "${shortDlqTopicName}" (max_delivery_attempts=5) to quarantine poison-pill payloads.`
          : `Inspect quarantined messages in DLQ topic "${shortDlqTopicName}" using Non-Destructive Peek below.`,
      ],
      subscriptionSummary,
      vitals,
      associatedTriggers: relevantTriggers,
      errorLogs: errorLogs.slice(0, 40),
      totalLogCount: normalizedLogs.length,
    };
  }

  // -------------------------------------------------------------------------
  // 4. UNACKED_BACKLOG_AND_ACK_EXPIRY
  // -------------------------------------------------------------------------
  const ackExpiryRe =
    /\b(ack[\s_-]?deadline|expired_ack_deadlines|ack[\s_-]?expir|redelivery storm|nack|unacked backlog|exceeded ack deadline)\b/i;

  const hasSevereBacklogOrExpiry =
    normalizedMetrics.oldestUnackedMessageAgeSec > 300 ||
    normalizedMetrics.numUndeliveredMessages >= 500 ||
    normalizedMetrics.ackExpiredCount > 0 ||
    ackExpiryRe.test(combinedText);

  if (hasSevereBacklogOrExpiry) {
    const shortAck = ackDeadlineSeconds <= 20;
    const snippet = extractMatchingLine(
      normalizedLogs,
      ackExpiryRe,
      `Undelivered backlog: ${normalizedMetrics.numUndeliveredMessages.toLocaleString()} messages · Oldest unacked age: ${normalizedMetrics.oldestUnackedMessageAgeSec}s · Ack deadline: ${ackDeadlineSeconds}s.`
    );

    const recommendedAck = Math.max(60, Math.min(600, ackDeadlineSeconds < 60 ? 120 : ackDeadlineSeconds * 2));
    const backlogCli = `gcloud pubsub subscriptions update ${shortSubName} --project=${safeProject} --ack-deadline=${recommendedAck} --min-retry-delay=10s --max-retry-delay=600s${
      !hasDeadLetterPolicy
        ? ` --dead-letter-topic=projects/${safeProject}/topics/${shortDlqTopicName} --max-delivery-attempts=5`
        : ''
    }`;

    return {
      rootCauseCode: 'UNACKED_BACKLOG_AND_ACK_EXPIRY',
      severity: 'HIGH',
      title: shortAck
        ? `Unacked Backlog & Short Ack Deadline (${ackDeadlineSeconds}s) Causing Redeliveries`
        : `Growing Unacked Backlog (${normalizedMetrics.numUndeliveredMessages.toLocaleString()} msgs · ${normalizedMetrics.oldestUnackedMessageAgeSec}s old)`,
      summary: `Subscription "${shortSubName}" has ${normalizedMetrics.numUndeliveredMessages.toLocaleString()} undelivered messages with oldest unacked age ${normalizedMetrics.oldestUnackedMessageAgeSec}s (threshold > 300s). ${
        shortAck
          ? `The current ackDeadlineSeconds (${ackDeadlineSeconds}s) is too short for slow workers, triggering duplicate redelivery storms before processing finishes.`
          : 'Consumers are either stalled, under-scaled, or repeatedly failing without acknowledging messages.'
      }`,
      evidenceSnippet: snippet,
      handoff: null,
      remediationCli: backlogCli,
      seekReplayCli,
      terraformHcl: `resource "google_pubsub_subscription" "${tfSubId}" {\n  project              = "${safeProject}"\n  name                 = "${shortSubName}"\n  topic                = "${shortTopicName}"\n  ack_deadline_seconds = ${recommendedAck}\n\n  retry_policy {\n    minimum_backoff = "10s"\n    maximum_backoff = "600s"\n  }\n\n  dead_letter_policy {\n    dead_letter_topic     = "projects/${safeProject}/topics/${shortDlqTopicName}"\n    max_delivery_attempts = ${maxDeliveryAttempts || 5}\n  }\n}`,
      recommendations: [
        `Increase ack_deadline_seconds from ${ackDeadlineSeconds}s to ${recommendedAck}s (or enable subscriber lease extension in client libraries).`,
        'Configure exponential retry backoff (10s–600s) to stop tight redelivery loops.',
        !hasDeadLetterPolicy
          ? `Attach a dead-letter topic ("${shortDlqTopicName}") so poison-pill messages cannot block the queue indefinitely.`
          : `Use Non-Destructive DLQ Peek to inspect failing payloads before running gcloud pubsub subscriptions seek.`,
      ],
      subscriptionSummary,
      vitals,
      associatedTriggers: relevantTriggers,
      errorLogs: errorLogs.slice(0, 40),
      totalLogCount: normalizedLogs.length,
    };
  }

  // -------------------------------------------------------------------------
  // 5. NO_DEAD_LETTER_POLICY
  // -------------------------------------------------------------------------
  if (
    !hasDeadLetterPolicy &&
    (normalizedMetrics.numUndeliveredMessages > 0 ||
      normalizedMetrics.oldestUnackedMessageAgeSec > 30 ||
      errorLogs.length > 0 ||
      subscriptionSummary.state !== 'ACTIVE')
  ) {
    const snippet =
      errorLogs[0]?.message.slice(0, 360) ||
      `Subscription "${shortSubName}" has ${normalizedMetrics.numUndeliveredMessages} undelivered message(s) (oldest ${normalizedMetrics.oldestUnackedMessageAgeSec}s) and NO deadLetterPolicy configured.`;

    const attachDlqCli = [
      `gcloud pubsub topics create ${shortDlqTopicName} --project=${safeProject}`,
      `gcloud pubsub subscriptions create ${shortDlqTopicName}-sub --topic=${shortDlqTopicName} --project=${safeProject}`,
      `gcloud pubsub subscriptions update ${shortSubName} --project=${safeProject} --dead-letter-topic=projects/${safeProject}/topics/${shortDlqTopicName} --max-delivery-attempts=5`,
    ].join(' && \\\n  ');

    return {
      rootCauseCode: 'NO_DEAD_LETTER_POLICY',
      severity: 'HIGH',
      title: `Poison-Pill Risk — No Dead-Letter Policy on "${shortSubName}"`,
      summary: `Subscription "${shortSubName}" has active backlog or delivery errors without a deadLetterPolicy. Any malformed poison-pill message will retry continuously for up to ${subscriptionSummary.messageRetentionDuration}, wasting compute and masking downstream failures.`,
      evidenceSnippet: snippet,
      handoff: null,
      remediationCli: attachDlqCli,
      seekReplayCli,
      terraformHcl: `resource "google_pubsub_topic" "${tfDlqId}" {\n  project = "${safeProject}"\n  name    = "${shortDlqTopicName}"\n}\n\nresource "google_pubsub_subscription" "${tfDlqId}_inspector" {\n  project = "${safeProject}"\n  name    = "${shortDlqTopicName}-sub"\n  topic   = google_pubsub_topic.${tfDlqId}.id\n}\n\nresource "google_pubsub_subscription" "${tfSubId}" {\n  project              = "${safeProject}"\n  name                 = "${shortSubName}"\n  topic                = "${shortTopicName}"\n  ack_deadline_seconds = ${Math.max(30, ackDeadlineSeconds)}\n\n  dead_letter_policy {\n    dead_letter_topic     = google_pubsub_topic.${tfDlqId}.id\n    max_delivery_attempts = 5\n  }\n}`,
      recommendations: [
        `Create dead-letter topic "${shortDlqTopicName}" and an inspector pull subscription "${shortDlqTopicName}-sub".`,
        `Update "${shortSubName}" with --dead-letter-topic and --max-delivery-attempts=5.`,
        'Remember to grant roles/pubsub.publisher (on DLQ topic) and roles/pubsub.subscriber (on source sub) to service-<PROJECT_NUMBER>@gcp-sa-pubsub.iam.gserviceaccount.com.',
      ],
      subscriptionSummary,
      vitals,
      associatedTriggers: relevantTriggers,
      errorLogs: errorLogs.slice(0, 40),
      totalLogCount: normalizedLogs.length,
    };
  }

  // -------------------------------------------------------------------------
  // 6. HEALTHY_DELIVERY
  // -------------------------------------------------------------------------
  return {
    rootCauseCode: 'HEALTHY_DELIVERY',
    severity: 'INFO',
    title: `Healthy Delivery on "${shortSubName}" (${subscriptionSummary.deliveryType})`,
    summary: hasDeadLetterPolicy
      ? `Subscription "${shortSubName}" is delivering nominally with ${normalizedMetrics.numUndeliveredMessages} undelivered messages, oldest unacked age ${normalizedMetrics.oldestUnackedMessageAgeSec}s, and dead-letter topic "${shortDlqTopicName}" (max ${maxDeliveryAttempts || 5} attempts) properly configured.`
      : `Subscription "${shortSubName}" currently has zero backlog and no delivery errors. Best practice: attach a dead-letter topic before production traffic ramps up.`,
    evidenceSnippet: `Backlog: ${normalizedMetrics.numUndeliveredMessages} msgs · Oldest Unacked: ${normalizedMetrics.oldestUnackedMessageAgeSec}s · Dead-Letter Count: ${normalizedMetrics.deadLetterMessageCount} · Ack Deadline: ${ackDeadlineSeconds}s`,
    handoff: null,
    remediationCli: `gcloud pubsub subscriptions describe ${shortSubName} --project=${safeProject}`,
    seekReplayCli,
    terraformHcl: `resource "google_pubsub_subscription" "${tfSubId}" {\n  project              = "${safeProject}"\n  name                 = "${shortSubName}"\n  topic                = "${shortTopicName}"\n  ack_deadline_seconds = ${ackDeadlineSeconds}\n${
      hasDeadLetterPolicy
        ? `\n  dead_letter_policy {\n    dead_letter_topic     = "${deadLetterTopicFull}"\n    max_delivery_attempts = ${maxDeliveryAttempts || 5}\n  }\n`
        : ''
    }}`,
    recommendations: [
      hasDeadLetterPolicy
        ? `Dead-letter policy is active (${shortDlqTopicName}, max ${maxDeliveryAttempts || 5} attempts).`
        : 'Consider configuring a deadLetterPolicy proactively to guard against future poison-pill payloads.',
      'Use Non-Destructive DLQ Peek anytime to inspect queued payloads without acknowledging or deleting messages.',
    ],
    subscriptionSummary,
    vitals,
    associatedTriggers: relevantTriggers,
    errorLogs: errorLogs.slice(0, 40),
    totalLogCount: normalizedLogs.length,
  };
}
