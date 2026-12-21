import test from 'node:test';
import assert from 'node:assert/strict';
import { diagnosePubSubDlq } from '../../server/pubsubDlqEngine.js';

test('1. DLQ_SERVICE_AGENT_IAM_MISSING: detects missing Pub/Sub service agent publisher/subscriber IAM and emits IAM Debugger handoff', () => {
  const res = diagnosePubSubDlq({
    projectId: 'demo-proj',
    subscription: {
      name: 'projects/demo-proj/subscriptions/orders-sub',
      topic: 'projects/demo-proj/topics/orders-topic',
      ackDeadlineSeconds: 30,
      deadLetterPolicy: {
        deadLetterTopic: 'projects/demo-proj/topics/orders-dlq',
        maxDeliveryAttempts: 5,
      },
    },
    deadLetterTopic: {
      name: 'projects/demo-proj/topics/orders-dlq',
    },
    metrics: {
      numUndeliveredMessages: 42,
      oldestUnackedMessageAgeSec: 180,
      deadLetterMessageCount: 0,
    },
    logEntries: [
      {
        severity: 'ERROR',
        message:
          'PERMISSION_DENIED: service-123456789012@gcp-sa-pubsub.iam.gserviceaccount.com lacks pubsub.topics.publish on dead-letter topic orders-dlq (403)',
      },
    ],
  });

  assert.equal(res.rootCauseCode, 'DLQ_SERVICE_AGENT_IAM_MISSING');
  assert.equal(res.severity, 'CRITICAL');
  assert.equal(res.handoff?.studio, 'SOVEREIGN_STUDIO');
  assert.equal(res.handoff?.subTab, 'IAM_DEBUGGER');
  assert.equal(res.handoff?.permission, 'pubsub.topics.publish');
  assert.match(res.remediationCli, /gcp-sa-pubsub\.iam\.gserviceaccount\.com/);
  assert.match(res.remediationCli, /roles\/pubsub\.publisher/);
  assert.match(res.remediationCli, /roles\/pubsub\.subscriber/);
  assert.match(res.terraformHcl, /google_pubsub_topic_iam_member/);
  assert.match(res.terraformHcl, /google_pubsub_subscription_iam_member/);
});

test('2. PUSH_ENDPOINT_4XX_5XX_FAILURE: detects Cloud Run push 503/500 failure and emits Cloud Run Autopsy handoff', () => {
  const res = diagnosePubSubDlq({
    projectId: 'demo-proj',
    subscription: {
      name: 'projects/demo-proj/subscriptions/payments-push-sub',
      topic: 'projects/demo-proj/topics/payments-topic',
      ackDeadlineSeconds: 20,
      pushConfig: {
        pushEndpoint: 'https://payments-worker-abc123def4-uc.a.run.app/pubsub',
      },
      deadLetterPolicy: {
        deadLetterTopic: 'projects/demo-proj/topics/payments-dlq',
        maxDeliveryAttempts: 5,
      },
    },
    metrics: {
      numUndeliveredMessages: 120,
      oldestUnackedMessageAgeSec: 240,
      deadLetterMessageCount: 8,
    },
    logEntries: [
      {
        severity: 'ERROR',
        httpRequest: { status: 503 },
        message:
          'Push delivery to https://payments-worker-abc123def4-uc.a.run.app/pubsub failed with HTTP 503 Service Unavailable',
      },
    ],
  });

  assert.equal(res.rootCauseCode, 'PUSH_ENDPOINT_4XX_5XX_FAILURE');
  assert.equal(res.severity, 'CRITICAL');
  assert.equal(res.subscriptionSummary.deliveryType, 'PUSH');
  assert.equal(res.subscriptionSummary.isCloudRunPush, true);
  assert.equal(res.handoff?.studio, 'CLOUD_RUN');
  assert.equal(res.handoff?.subTab, 'CRASH_AUTOPSY');
  assert.match(res.remediationCli, /gcloud pubsub subscriptions update payments-push-sub/);
  assert.match(res.seekReplayCli, /gcloud pubsub subscriptions seek payments-push-sub/);
  assert.match(res.terraformHcl, /push_config/);
});

test('3. UNACKED_BACKLOG_AND_ACK_EXPIRY: detects high undelivered backlog, >300s unacked age, and short ack deadline', () => {
  const res = diagnosePubSubDlq({
    projectId: 'demo-proj',
    subscription: {
      name: 'projects/demo-proj/subscriptions/analytics-pull-sub',
      topic: 'projects/demo-proj/topics/analytics-events',
      ackDeadlineSeconds: 10,
      deadLetterPolicy: {
        deadLetterTopic: 'projects/demo-proj/topics/analytics-dlq',
        maxDeliveryAttempts: 5,
      },
    },
    metrics: {
      num_undelivered_messages: 4250,
      oldest_unacked_message_age: 740,
      dead_letter_message_count: 15,
    },
    logEntries: [
      {
        severity: 'WARNING',
        message: 'Subscriber ack deadline expired repeatedly, causing redelivery storm',
      },
    ],
  });

  assert.equal(res.rootCauseCode, 'UNACKED_BACKLOG_AND_ACK_EXPIRY');
  assert.equal(res.severity, 'HIGH');
  assert.equal(res.vitals.numUndeliveredMessages, 4250);
  assert.equal(res.vitals.oldestUnackedMessageAgeSec, 740);
  assert.match(res.remediationCli, /--ack-deadline=120/);
  assert.match(res.seekReplayCli, /gcloud pubsub subscriptions seek analytics-pull-sub/);
  assert.match(res.terraformHcl, /ack_deadline_seconds = 120/);
});

test('4. NO_DEAD_LETTER_POLICY: detects poison-pill risk when backlog/errors exist without deadLetterPolicy', () => {
  const res = diagnosePubSubDlq({
    projectId: 'demo-proj',
    subscription: {
      name: 'projects/demo-proj/subscriptions/invoices-sub',
      topic: 'projects/demo-proj/topics/invoices-topic',
      ackDeadlineSeconds: 30,
    },
    metrics: {
      numUndeliveredMessages: 35,
      oldestUnackedMessageAgeSec: 120,
      deadLetterMessageCount: 0,
    },
    logEntries: [
      {
        severity: 'ERROR',
        message: 'Malformed JSON payload caused worker exception; message nacked',
      },
    ],
  });

  assert.equal(res.rootCauseCode, 'NO_DEAD_LETTER_POLICY');
  assert.equal(res.severity, 'HIGH');
  assert.equal(res.subscriptionSummary.hasDeadLetterPolicy, false);
  assert.match(res.remediationCli, /--dead-letter-topic=projects\/demo-proj\/topics\/invoices-sub-dlq/);
  assert.match(res.terraformHcl, /dead_letter_policy/);
});

test('5. EVENTARC_TRIGGER_MISCONFIGURED: detects failing Eventarc trigger or missing eventReceiver/run.invoker role', () => {
  const res = diagnosePubSubDlq({
    projectId: 'demo-proj',
    subscription: {
      name: 'projects/demo-proj/subscriptions/eventarc-us-central1-gcs-trigger-sub',
      topic: 'projects/demo-proj/topics/eventarc-us-central1-gcs-trigger-topic',
      ackDeadlineSeconds: 30,
    },
    eventarcTriggers: [
      {
        name: 'projects/demo-proj/locations/us-central1/triggers/gcs-upload-trigger',
        state: 'FAILED',
        serviceAccount: 'eventarc-sa@demo-proj.iam.gserviceaccount.com',
        destination: {
          cloudRun: {
            service: 'ingest-handler',
            region: 'us-central1',
          },
        },
        transport: {
          pubsub: {
            topic: 'projects/demo-proj/topics/eventarc-us-central1-gcs-trigger-topic',
            subscription: 'projects/demo-proj/subscriptions/eventarc-us-central1-gcs-trigger-sub',
          },
        },
      },
    ],
    logEntries: [
      {
        severity: 'ERROR',
        message:
          'Eventarc trigger delivery failed: 403 PERMISSION_DENIED missing roles/eventarc.eventReceiver or roles/run.invoker',
      },
    ],
  });

  assert.equal(res.rootCauseCode, 'EVENTARC_TRIGGER_MISCONFIGURED');
  assert.equal(res.severity, 'CRITICAL');
  assert.equal(res.handoff?.studio, 'SOVEREIGN_STUDIO');
  assert.equal(res.handoff?.subTab, 'IAM_DEBUGGER');
  assert.match(res.remediationCli, /roles\/eventarc\.eventReceiver/);
  assert.match(res.remediationCli, /roles\/run\.invoker/);
  assert.match(res.terraformHcl, /google_cloud_run_v2_service_iam_member/);
});

test('6. HEALTHY_DELIVERY: reports nominal delivery when backlog is zero and DLQ is configured', () => {
  const res = diagnosePubSubDlq({
    projectId: 'demo-proj',
    subscription: {
      name: 'projects/demo-proj/subscriptions/notifications-sub',
      topic: 'projects/demo-proj/topics/notifications-topic',
      ackDeadlineSeconds: 60,
      state: 'ACTIVE',
      deadLetterPolicy: {
        deadLetterTopic: 'projects/demo-proj/topics/notifications-dlq',
        maxDeliveryAttempts: 5,
      },
    },
    metrics: {
      numUndeliveredMessages: 0,
      oldestUnackedMessageAgeSec: 0,
      deadLetterMessageCount: 0,
    },
    logEntries: [],
  });

  assert.equal(res.rootCauseCode, 'HEALTHY_DELIVERY');
  assert.equal(res.severity, 'INFO');
  assert.equal(res.handoff, null);
  assert.equal(res.subscriptionSummary.hasDeadLetterPolicy, true);
  assert.match(res.remediationCli, /gcloud pubsub subscriptions describe notifications-sub/);
});
