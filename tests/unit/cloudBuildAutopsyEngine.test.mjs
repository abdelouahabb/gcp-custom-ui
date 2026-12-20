import test from 'node:test';
import assert from 'node:assert/strict';
import { diagnoseCloudBuildFailure } from '../../server/cloudBuildAutopsyEngine.js';

const BASE_STEPS = [
  {
    id: 'install-deps',
    name: 'node:20',
    args: ['npm', 'ci'],
    status: 'SUCCESS',
    exitCode: 0,
    timing: {
      startTime: '2026-12-20T18:00:00Z',
      endTime: '2026-12-20T18:00:25Z',
    },
  },
  {
    id: 'docker-push',
    name: 'gcr.io/cloud-builders/docker',
    args: ['push', 'us-central1-docker.pkg.dev/demo-proj/app-repo/api:v1'],
    status: 'FAILURE',
    exitCode: 1,
    timing: {
      startTime: '2026-12-20T18:00:25Z',
      endTime: '2026-12-20T18:00:40Z',
    },
  },
];

test('1. IAM_PERMISSION_DENIED: detects 403 / missing role and emits IAM Debugger handoff', () => {
  const res = diagnoseCloudBuildFailure({
    projectId: 'demo-proj',
    build: {
      id: 'b-iam-403-0001',
      status: 'FAILURE',
      serviceAccount: 'projects/demo-proj/serviceAccounts/ci-runner@demo-proj.iam.gserviceaccount.com',
      startTime: '2026-12-20T18:00:00Z',
      finishTime: '2026-12-20T18:00:40Z',
      steps: BASE_STEPS,
    },
    logEntries: [
      {
        severity: 'ERROR',
        message:
          'ERROR: (gcloud.run.deploy) PERMISSION_DENIED: Caller does not have run.services.update permission on project demo-proj (403)',
      },
    ],
  });

  assert.equal(res.rootCauseCode, 'IAM_PERMISSION_DENIED');
  assert.equal(res.severity, 'CRITICAL');
  assert.equal(res.failingStep?.index, 1);
  assert.equal(res.failingStep?.id, 'docker-push');
  assert.equal(res.handoff?.studio, 'SOVEREIGN_STUDIO');
  assert.equal(res.handoff?.subTab, 'IAM_DEBUGGER');
  assert.equal(res.handoff?.permission, 'run.services.update');
  assert.equal(res.handoff?.principal, 'ci-runner@demo-proj.iam.gserviceaccount.com');
  assert.match(res.remediationCli, /roles\/run\.admin/);
  assert.match(res.terraformHcl, /google_project_iam_member/);
  assert.equal(res.stepWaterfall.length, 2);
  assert.equal(res.stepWaterfall[1].isFailing, true);
});

test('2. ARTIFACT_REGISTRY_PUSH_FAILED: detects missing repo / immutable tag / unauthenticated push', () => {
  const res = diagnoseCloudBuildFailure({
    projectId: 'demo-proj',
    build: {
      id: 'b-ar-push-0002',
      status: 'FAILURE',
      startTime: '2026-12-20T18:00:00Z',
      finishTime: '2026-12-20T18:00:40Z',
      images: ['us-central1-docker.pkg.dev/demo-proj/missing-repo/api:latest'],
      steps: BASE_STEPS,
    },
    repositories: [
      { name: 'projects/demo-proj/locations/us-central1/repositories/other-repo', format: 'DOCKER' },
    ],
    logEntries: [
      {
        severity: 'ERROR',
        message:
          'denied: Repository "us-central1-docker.pkg.dev/demo-proj/missing-repo" not found (name unknown)',
      },
    ],
  });

  assert.equal(res.rootCauseCode, 'ARTIFACT_REGISTRY_PUSH_FAILED');
  assert.equal(res.severity, 'HIGH');
  assert.equal(res.buildSummary.repoExistsInProject, false);
  assert.match(res.remediationCli, /gcloud artifacts repositories create missing-repo/);
  assert.match(res.terraformHcl, /google_artifact_registry_repository/);
});

test('3. STEP_OOM_OR_TIMEOUT: detects exit code 137 OOMKilled and TIMEOUT deadline exceeded', () => {
  const oomRes = diagnoseCloudBuildFailure({
    projectId: 'demo-proj',
    build: {
      id: 'b-oom-137-0003',
      status: 'FAILURE',
      startTime: '2026-12-20T18:00:00Z',
      finishTime: '2026-12-20T18:02:00Z',
      steps: [
        {
          id: 'vite-build',
          name: 'node:20',
          args: ['npm', 'run', 'build'],
          status: 'FAILURE',
          exitCode: 137,
          timing: { startTime: '2026-12-20T18:00:00Z', endTime: '2026-12-20T18:02:00Z' },
        },
      ],
    },
    logEntries: [
      { severity: 'ERROR', message: 'FATAL ERROR: Reached heap limit Allocation failed - JavaScript heap out of memory' },
    ],
  });

  assert.equal(oomRes.rootCauseCode, 'STEP_OOM_OR_TIMEOUT');
  assert.equal(oomRes.severity, 'CRITICAL');
  assert.equal(oomRes.failingStep?.exitCode, 137);
  assert.match(oomRes.remediationCli, /--machine-type=E2_HIGHCPU_8/);

  const timeoutRes = diagnoseCloudBuildFailure({
    projectId: 'demo-proj',
    build: {
      id: 'b-timeout-0004',
      status: 'TIMEOUT',
      timeout: '600s',
      steps: [],
    },
    logEntries: [{ severity: 'ERROR', message: 'DEADLINE_EXCEEDED: build step timed out' }],
  });
  assert.equal(timeoutRes.rootCauseCode, 'STEP_OOM_OR_TIMEOUT');
});

test('4. PRIVATE_POOL_VPC_EGRESS: detects private worker pool DNS/egress timeout and emits VPC handoff', () => {
  const res = diagnoseCloudBuildFailure({
    projectId: 'demo-proj',
    build: {
      id: 'b-vpc-pool-0005',
      status: 'FAILURE',
      options: {
        pool: {
          name: 'projects/demo-proj/locations/europe-west1/workerPools/corp-private-pool',
        },
      },
      steps: [
        {
          id: 'fetch-deps',
          name: 'node:20',
          args: ['npm', 'ci'],
          status: 'FAILURE',
          exitCode: 1,
        },
      ],
    },
    logEntries: [
      {
        severity: 'ERROR',
        message: 'npm ERR! request to https://registry.npmjs.org/vite failed, reason: dial tcp 104.16.25.34:443: i/o timeout',
      },
    ],
  });

  assert.equal(res.rootCauseCode, 'PRIVATE_POOL_VPC_EGRESS');
  assert.equal(res.severity, 'CRITICAL');
  assert.equal(res.handoff?.studio, 'VPC_NETWORKS');
  assert.equal(res.handoff?.subTab, 'REACHABILITY_DEBUGGER');
  assert.match(res.remediationCli, /gcloud builds worker-pools describe corp-private-pool --region=europe-west1/);
  assert.match(res.terraformHcl, /google_cloudbuild_worker_pool/);
});

test('5. DOCKERFILE_OR_BUILD_SCRIPT_ERROR: captures non-zero failing command and log snippet', () => {
  const res = diagnoseCloudBuildFailure({
    projectId: 'demo-proj',
    build: {
      id: 'b-script-err-0006',
      status: 'FAILURE',
      steps: [
        {
          id: 'build-image',
          name: 'gcr.io/cloud-builders/docker',
          args: ['build', '-t', 'my-app', '.'],
          status: 'FAILURE',
          exitCode: 2,
        },
      ],
    },
    logEntries: [
      {
        severity: 'ERROR',
        message: 'COPY failed: file not found in build context or excluded by .dockerignore: stat dist/index.html: file does not exist',
      },
    ],
  });

  assert.equal(res.rootCauseCode, 'DOCKERFILE_OR_BUILD_SCRIPT_ERROR');
  assert.equal(res.severity, 'HIGH');
  assert.equal(res.failingStep?.exitCode, 2);
  assert.match(res.evidenceSnippet, /COPY failed/);
  assert.match(res.remediationCli, /gcloud builds log b-script-err-0006/);
});

test('6. HEALTHY_OR_RUNNING: reports healthy status for SUCCESS and WORKING builds', () => {
  const successRes = diagnoseCloudBuildFailure({
    projectId: 'demo-proj',
    build: {
      id: 'b-ok-0007',
      status: 'SUCCESS',
      startTime: '2026-12-20T18:00:00Z',
      finishTime: '2026-12-20T18:01:00Z',
      steps: [
        {
          id: 'test',
          name: 'node:20',
          args: ['npm', 'test'],
          status: 'SUCCESS',
          exitCode: 0,
          timing: { startTime: '2026-12-20T18:00:00Z', endTime: '2026-12-20T18:01:00Z' },
        },
      ],
    },
    logEntries: [],
  });

  assert.equal(successRes.rootCauseCode, 'HEALTHY_OR_RUNNING');
  assert.equal(successRes.severity, 'INFO');
  assert.equal(successRes.failingStep, null);
  assert.equal(successRes.handoff, null);

  const workingRes = diagnoseCloudBuildFailure({
    projectId: 'demo-proj',
    build: {
      id: 'b-working-0008',
      status: 'WORKING',
      steps: [],
    },
  });
  assert.equal(workingRes.rootCauseCode, 'HEALTHY_OR_RUNNING');
});
