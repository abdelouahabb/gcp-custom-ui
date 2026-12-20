/**
 * Pure, deterministic Cloud Build & Artifact Registry Failure Autopsy Engine
 * (Zero I/O, 100% unit-testable).
 */

const PERMISSION_TO_ROLE = [
  {
    pattern: /artifactregistry\.|roles\/artifactregistry\.writer/i,
    permission: 'artifactregistry.repositories.uploadArtifacts',
    role: 'roles/artifactregistry.writer',
  },
  {
    pattern: /run\.services\.|run\.operations\.|roles\/run\.admin|roles\/run\.developer/i,
    permission: 'run.services.update',
    role: 'roles/run.admin',
  },
  {
    pattern: /iam\.serviceAccounts\.actAs|roles\/iam\.serviceAccountUser/i,
    permission: 'iam.serviceAccounts.actAs',
    role: 'roles/iam.serviceAccountUser',
  },
  {
    pattern: /storage\.objects\.|storage\.buckets\.|roles\/storage\.objectAdmin/i,
    permission: 'storage.objects.create',
    role: 'roles/storage.objectAdmin',
  },
  {
    pattern: /secretmanager\.versions\.access|roles\/secretmanager\.secretAccessor/i,
    permission: 'secretmanager.versions.access',
    role: 'roles/secretmanager.secretAccessor',
  },
  {
    pattern: /container\.clusters\.|roles\/container\.developer/i,
    permission: 'container.clusters.get',
    role: 'roles/container.developer',
  },
];

function parseIsoMs(ts) {
  if (!ts) return null;
  const ms = Date.parse(ts);
  return Number.isFinite(ms) ? ms : null;
}

function extractServiceAccountEmail(serviceAccount, projectId) {
  const raw = String(serviceAccount || '').trim();
  if (!raw) {
    return `<PROJECT_NUMBER>@cloudbuild.gserviceaccount.com`;
  }
  const idx = raw.lastIndexOf('/serviceAccounts/');
  if (idx !== -1) {
    return raw.slice(idx + '/serviceAccounts/'.length);
  }
  if (raw.includes('@')) return raw;
  return `${raw}@${projectId || 'my-project'}.iam.gserviceaccount.com`;
}

function extractWorkerPoolInfo(build) {
  const poolPath = String(
    build?.options?.pool?.name || build?.options?.workerPool || ''
  ).trim();
  if (!poolPath) {
    return { isPrivatePool: false, poolPath: '', poolName: '', location: '' };
  }
  const m = poolPath.match(
    /locations\/([^/]+)\/workerPools\/([^/]+)/i
  );
  return {
    isPrivatePool: true,
    poolPath,
    location: m ? m[1] : 'us-central1',
    poolName: m ? m[2] : poolPath,
  };
}

function normalizeLogEntries(logEntries = []) {
  return (Array.isArray(logEntries) ? logEntries : []).map((entry, idx) => {
    if (typeof entry === 'string') {
      return {
        index: idx,
        timestamp: '',
        severity: /error|fail|denied|fatal|exception|timeout|oom|killed/i.test(entry)
          ? 'ERROR'
          : 'INFO',
        message: entry.trim(),
      };
    }
    const msg =
      entry.message ||
      entry.textPayload ||
      entry.jsonPayload?.message ||
      entry.protoPayload?.status?.message ||
      (entry.jsonPayload ? JSON.stringify(entry.jsonPayload).slice(0, 320) : '');
    return {
      index: idx,
      timestamp: entry.timestamp || '',
      severity: String(entry.severity || 'INFO').toUpperCase(),
      message: String(msg || '').trim(),
    };
  }).filter((e) => e.message.length > 0);
}

function buildStepWaterfall(build) {
  const rawSteps = Array.isArray(build?.steps) ? build.steps : [];
  const buildStartMs =
    parseIsoMs(build?.startTime) ??
    parseIsoMs(build?.timing?.BUILD?.startTime) ??
    parseIsoMs(rawSteps[0]?.timing?.startTime);
  const buildEndMs =
    parseIsoMs(build?.finishTime) ??
    parseIsoMs(build?.timing?.BUILD?.endTime);

  const steps = rawSteps.map((step, index) => {
    const startMs = parseIsoMs(step?.timing?.startTime);
    const endMs = parseIsoMs(step?.timing?.endTime);
    const durationMs =
      startMs !== null && endMs !== null && endMs >= startMs
        ? endMs - startMs
        : 0;
    const status = String(step?.status || 'UNKNOWN').toUpperCase();
    const exitCode =
      step?.exitCode !== undefined && step?.exitCode !== null
        ? Number(step.exitCode)
        : null;
    const isFailing =
      status === 'FAILURE' ||
      status === 'TIMEOUT' ||
      status === 'INTERNAL_ERROR' ||
      (exitCode !== null && exitCode !== 0);

    return {
      index,
      stepNumber: index + 1,
      id: step?.id || `step-${index}`,
      name: step?.name || 'unknown-builder',
      entrypoint: step?.entrypoint || '',
      args: Array.isArray(step?.args) ? step.args : [],
      commandPreview: [
        step?.entrypoint || step?.name || '',
        ...(Array.isArray(step?.args) ? step.args : []),
      ]
        .filter(Boolean)
        .join(' ')
        .slice(0, 220),
      status,
      exitCode,
      startTime: step?.timing?.startTime || '',
      endTime: step?.timing?.endTime || '',
      durationMs,
      durationSec: Number((durationMs / 1000).toFixed(1)),
      offsetMs:
        buildStartMs !== null && startMs !== null && startMs >= buildStartMs
          ? startMs - buildStartMs
          : 0,
      widthPct: 0,
      offsetPct: 0,
      isFailing,
    };
  });

  const computedTotalMs =
    buildStartMs !== null && buildEndMs !== null && buildEndMs > buildStartMs
      ? buildEndMs - buildStartMs
      : Math.max(
          steps.reduce((acc, s) => Math.max(acc, s.offsetMs + s.durationMs), 0),
          steps.reduce((acc, s) => acc + s.durationMs, 0),
          1000
        );

  for (const s of steps) {
    s.offsetPct = Math.min(
      96,
      Math.max(0, Number(((s.offsetMs / computedTotalMs) * 100).toFixed(1)))
    );
    s.widthPct = Math.min(
      100 - s.offsetPct,
      Math.max(s.durationMs > 0 ? 4 : 2, Number(((s.durationMs / computedTotalMs) * 100).toFixed(1)))
    );
  }

  let failingStep = steps.find((s) => s.isFailing) || null;
  if (!failingStep && build?.failureInfo?.detail) {
    const stepMatch = String(build.failureInfo.detail).match(/step\s+#?(\d+)/i);
    if (stepMatch) {
      const idx = Number(stepMatch[1]);
      if (steps[idx]) {
        steps[idx].isFailing = true;
        failingStep = steps[idx];
      }
    }
  }

  return {
    steps,
    failingStep,
    totalDurationSec: Number((computedTotalMs / 1000).toFixed(1)),
  };
}

function detectArtifactRegistryTarget(build, combinedText) {
  const candidates = [
    ...(Array.isArray(build?.images) ? build.images : []),
    combinedText,
  ].join('\n');
  const pkgMatch = candidates.match(
    /([a-z0-9-]+)-docker\.pkg\.dev\/([a-z0-9-]+)\/([a-z0-9._-]+)(?:\/([a-z0-9._/-]+))?(?::([a-zA-Z0-9._-]+))?/i
  );
  if (pkgMatch) {
    return {
      host: `${pkgMatch[1]}-docker.pkg.dev`,
      location: pkgMatch[1],
      project: pkgMatch[2],
      repository: pkgMatch[3],
      image: pkgMatch[4] || '',
      tag: pkgMatch[5] || '',
    };
  }
  return null;
}

function extractMatchingLine(logs, regex, fallback = '') {
  const hit = logs.find((l) => regex.test(l.message));
  if (hit) return hit.message.slice(0, 360);
  return String(fallback || '').slice(0, 360);
}

/**
 * Pure diagnostic engine for Cloud Build & Artifact Registry failures.
 */
export function diagnoseCloudBuildFailure({
  build = {},
  logEntries = [],
  projectId = '',
  repositories = [],
}) {
  const safeProject = String(projectId || build?.projectId || 'my-project').trim();
  const buildId = String(build?.id || 'unknown-build').trim();
  const status = String(build?.status || 'UNKNOWN').toUpperCase();
  const statusDetail = String(build?.statusDetail || '').trim();
  const failureType = String(build?.failureInfo?.type || '').toUpperCase();
  const failureDetail = String(build?.failureInfo?.detail || '').trim();

  const normalizedLogs = normalizeLogEntries(logEntries);
  const { steps, failingStep, totalDurationSec } = buildStepWaterfall(build);
  const principal = extractServiceAccountEmail(build?.serviceAccount, safeProject);
  const poolInfo = extractWorkerPoolInfo(build);
  const safeRepos = Array.isArray(repositories) ? repositories : [];

  const combinedText = [
    statusDetail,
    failureType,
    failureDetail,
    failingStep ? `${failingStep.name} ${failingStep.args.join(' ')}` : '',
    ...normalizedLogs.map((l) => l.message),
  ]
    .filter(Boolean)
    .join('\n');

  const arTarget = detectArtifactRegistryTarget(build, combinedText);
  const arLocation = arTarget?.location || 'us-central1';
  const arRepoName = arTarget?.repository || 'app-images';
  const repoExistsInProject = arTarget
    ? safeRepos.some((r) => {
        const fullName = String(r?.name || '');
        return (
          fullName.endsWith(`/repositories/${arTarget.repository}`) &&
          fullName.includes(`/locations/${arTarget.location}/`)
        );
      })
    : null;

  const errorLogs = normalizedLogs.filter(
    (l) =>
      l.severity === 'ERROR' ||
      l.severity === 'CRITICAL' ||
      l.severity === 'WARNING' ||
      /\b(error|failed|failure|denied|permission|timeout|oom|killed|exception|fatal|unauthorized|not found|immutable)\b/i.test(
        l.message
      )
  );

  const buildSummary = {
    id: buildId,
    shortId: buildId.slice(0, 8),
    status,
    statusDetail,
    failureType,
    durationSec: totalDurationSec,
    serviceAccount: principal,
    isDefaultServiceAccount: !build?.serviceAccount,
    workerPool: poolInfo.isPrivatePool ? poolInfo.poolPath : 'Google-managed default pool',
    isPrivatePool: poolInfo.isPrivatePool,
    images: Array.isArray(build?.images) ? build.images : [],
    logUrl: build?.logUrl || '',
    createTime: build?.createTime || '',
    startTime: build?.startTime || '',
    finishTime: build?.finishTime || '',
    triggerId: build?.buildTriggerId || '',
    stepCount: steps.length,
    failedStepIndex: failingStep ? failingStep.index : -1,
    artifactTarget: arTarget,
    repoExistsInProject,
  };

  // -------------------------------------------------------------------------
  // 1. HEALTHY_OR_RUNNING
  // -------------------------------------------------------------------------
  if (
    ['SUCCESS', 'WORKING', 'QUEUED', 'PENDING'].includes(status) &&
    !failingStep
  ) {
    const isWorking = status !== 'SUCCESS';
    return {
      rootCauseCode: 'HEALTHY_OR_RUNNING',
      severity: 'INFO',
      title: isWorking
        ? `Build ${buildSummary.shortId} Is Currently ${status}`
        : `Build ${buildSummary.shortId} Succeeded (${steps.length} steps in ${totalDurationSec}s)`,
      summary: isWorking
        ? `Cloud Build execution ${buildSummary.shortId} is currently in state ${status}. Re-run autopsy after completion if any step fails.`
        : `All ${steps.length} build steps completed with exit code 0 and no IAM, Artifact Registry, OOM, or VPC egress errors were detected.`,
      evidenceSnippet: statusDetail || `Build status: ${status}`,
      handoff: null,
      remediationCli: `gcloud builds describe ${buildId} --project=${safeProject}`,
      terraformHcl: `# Build ${buildSummary.shortId} is healthy (${status}).\n# Consider pinning a dedicated least-privilege Cloud Build Service Account:\nresource "google_service_account" "cloudbuild_runner" {\n  project      = "${safeProject}"\n  account_id   = "cloudbuild-runner"\n  display_name = "Dedicated Cloud Build Runner SA"\n}`,
      recommendations: [
        isWorking
          ? 'Monitor live build logs until all steps finish.'
          : 'Build succeeded cleanly — no remediation required.',
        buildSummary.isDefaultServiceAccount
          ? 'Best practice: migrate from the default Cloud Build SA to a dedicated user-managed Service Account with least-privilege roles.'
          : `Using user-managed Service Account (${principal}).`,
      ],
      failingStep: null,
      stepWaterfall: steps,
      buildSummary,
      errorLogs: errorLogs.slice(0, 40),
      totalLogCount: normalizedLogs.length,
    };
  }

  // -------------------------------------------------------------------------
  // 2. PRIVATE_POOL_VPC_EGRESS
  // -------------------------------------------------------------------------
  const vpcEgressRe =
    /\b(no route to host|dial tcp .* i\/o timeout|Temporary failure in name resolution|Could not resolve host|ENOTFOUND|ETIMEDOUT|ECONNREFUSED|NO_PUBLIC_EGRESS|egressOption|private pool.*egress|vpc.*peering.*timeout|connect: network is unreachable)\b/i;
  const mentionsPrivatePool =
    poolInfo.isPrivatePool || /\b(workerPool|private\s+worker\s+pool|private\s+pool)\b/i.test(combinedText);

  if (
    vpcEgressRe.test(combinedText) &&
    (mentionsPrivatePool || /\b(NO_PUBLIC_EGRESS|private pool|vpc.*peering)\b/i.test(combinedText))
  ) {
    const snippet = extractMatchingLine(
      normalizedLogs,
      vpcEgressRe,
      failureDetail || statusDetail || 'Private worker pool network egress or DNS resolution failure'
    );
    const poolLocation = poolInfo.location || arLocation;
    const poolName = poolInfo.poolName || 'private-pool';
    return {
      rootCauseCode: 'PRIVATE_POOL_VPC_EGRESS',
      severity: 'CRITICAL',
      title: `Private Worker Pool VPC Egress / DNS Timeout (${poolName})`,
      summary: `Build running on private worker pool "${poolName}" failed to reach an external registry, package index, or private VPC endpoint. When NO_PUBLIC_EGRESS is enabled, workers require Cloud NAT, Private Google Access (PGA), or peered VPC firewall rules to reach dependencies.`,
      evidenceSnippet: snippet,
      handoff: {
        studio: 'VPC_NETWORKS',
        subTab: 'REACHABILITY_DEBUGGER',
        vmName: poolName || 'private-worker-pool',
        network: 'default',
        protocol: 'tcp',
        port: 443,
        checkEgress: true,
        workerPool: poolInfo.poolPath || poolName,
        location: poolLocation,
        reason: snippet,
        source: 'CLOUD_BUILD_AUTOPSY',
      },
      remediationCli: `gcloud builds worker-pools describe ${poolName} --region=${poolLocation} --project=${safeProject} && gcloud compute routers nats list --region=${poolLocation} --project=${safeProject}`,
      terraformHcl: `resource "google_cloudbuild_worker_pool" "${poolName.replace(/[^a-zA-Z0-9_]/g, '_')}" {\n  project  = "${safeProject}"\n  name     = "${poolName}"\n  location = "${poolLocation}"\n\n  worker_config {\n    disk_size_gb   = 100\n    machine_type   = "e2-standard-4"\n    no_external_ip = false # Or keep true and route via Cloud NAT + Private Google Access\n  }\n}`,
      recommendations: [
        'Inspect the VPC peering & Private Service Access routes between the Cloud Build Private Pool and your peered VPC.',
        'Verify Private Google Access (PGA) or restricted.googleapis.com DNS peering is configured for *.pkg.dev and googleapis.com.',
        'If workers have no external IP (NO_PUBLIC_EGRESS), configure Cloud NAT or mirror npm/PyPI/Docker packages in Artifact Registry Remote Repositories.',
      ],
      failingStep,
      stepWaterfall: steps,
      buildSummary,
      errorLogs: errorLogs.slice(0, 40),
      totalLogCount: normalizedLogs.length,
    };
  }

  // -------------------------------------------------------------------------
  // 3. STEP_OOM_OR_TIMEOUT
  // -------------------------------------------------------------------------
  const oomTimeoutRe =
    /\b(DEADLINE_EXCEEDED|build step .* timed out|build timed out|context deadline exceeded|exit code:?\s*137|OOMKilled|OutOfMemory|Cannot allocate memory|JavaScript heap out of memory|killed by signal 9|signal:\s*killed|FATAL ERROR:.*heap)\b/i;
  const isOomOrTimeout =
    status === 'TIMEOUT' ||
    failingStep?.status === 'TIMEOUT' ||
    failingStep?.exitCode === 137 ||
    oomTimeoutRe.test(combinedText);

  if (isOomOrTimeout) {
    const isOom =
      failingStep?.exitCode === 137 ||
      /\b(137|OOMKilled|OutOfMemory|Cannot allocate memory|heap out of memory|signal:\s*killed|signal 9)\b/i.test(
        combinedText
      );
    const snippet = extractMatchingLine(
      normalizedLogs,
      oomTimeoutRe,
      failureDetail || statusDetail || `Build ${status} (exit code ${failingStep?.exitCode ?? 'TIMEOUT'})`
    );
    return {
      rootCauseCode: 'STEP_OOM_OR_TIMEOUT',
      severity: 'CRITICAL',
      title: isOom
        ? `Build Step OOMKilled (Exit Code 137) on ${failingStep ? `Step #${failingStep.stepNumber} (${failingStep.id})` : 'Worker'}`
        : `Cloud Build Timeout / Deadline Exceeded (${build?.timeout || '600s'})`,
      summary: isOom
        ? `The build worker ran out of RAM and the Linux kernel OOM-killed ${failingStep ? `step "${failingStep.id}"` : 'the build process'} (exit code 137). Default e2-medium Cloud Build workers only have 4 GB RAM; switch to E2_HIGHCPU_8 / E2_HIGHCPU_32 or cap compiler/Node heap memory.`
        : `Cloud Build exceeded its configured deadline (${build?.timeout || '600s'}). Increase the build/step timeout, enable Docker layer caching (Kaniko / BuildKit), or upgrade the worker machineType.`,
      evidenceSnippet: snippet,
      handoff: null,
      remediationCli: `gcloud builds submit --project=${safeProject} --machine-type=E2_HIGHCPU_8 --timeout=1800s .`,
      terraformHcl: `resource "google_cloudbuild_trigger" "hardened_build" {\n  project  = "${safeProject}"\n  name     = "hardened-highcpu-build"\n  location = "${arLocation}"\n\n  build {\n    timeout = "1800s"\n    options {\n      machine_type = "E2_HIGHCPU_8"\n      logging      = "CLOUD_LOGGING_ONLY"\n    }\n  }\n}`,
      recommendations: [
        isOom
          ? 'Upgrade worker machineType to E2_HIGHCPU_8 (8 vCPU / 8 GB) or N1_HIGHCPU_32 in cloudbuild.yaml options.'
          : 'Increase build timeout in cloudbuild.yaml (e.g., timeout: "1800s") and set per-step timeouts on slow compile/push steps.',
        'Enable remote Docker layer caching (Artifact Registry cache repo with BuildKit or Kaniko --cache=true).',
        'For Node.js/JVM builds, set NODE_OPTIONS="--max-old-space-size=6144" or MAVEN_OPTS="-Xmx4g" matching worker RAM.',
      ],
      failingStep,
      stepWaterfall: steps,
      buildSummary,
      errorLogs: errorLogs.slice(0, 40),
      totalLogCount: normalizedLogs.length,
    };
  }

  // -------------------------------------------------------------------------
  // 4. IAM_PERMISSION_DENIED
  // -------------------------------------------------------------------------
  const iamDeniedRe =
    /\b(PERMISSION_DENIED|USER_PERMISSION_DENIED|Error 403|HTTP 403|\b403\b.*(?:denied|forbidden|permission)|does not have .* permission|Required .* permission|Caller does not have permission|missing roles\/|iam\.serviceAccounts\.actAs|roles\/artifactregistry\.writer|roles\/run\.admin|roles\/iam\.serviceAccountUser|roles\/storage\.objectAdmin)\b/i;

  if (failureType === 'USER_PERMISSION_DENIED' || iamDeniedRe.test(combinedText)) {
    const snippet = extractMatchingLine(
      normalizedLogs,
      iamDeniedRe,
      failureDetail || statusDetail || '403 PERMISSION_DENIED during Cloud Build step'
    );

    const explicitPermMatch = combinedText.match(
      /([a-z][a-z0-9]+\.[a-zA-Z0-9_]+\.[a-zA-Z0-9_]+)/
    );
    const explicitPerm =
      explicitPermMatch &&
      !/googleapis\.com|gserviceaccount\.com|pkg\.dev|gcr\.io/i.test(explicitPermMatch[1])
        ? explicitPermMatch[1]
        : '';

    const mapped = PERMISSION_TO_ROLE.find((r) => r.pattern.test(combinedText)) || {
      permission: explicitPerm || 'artifactregistry.repositories.uploadArtifacts',
      role: 'roles/artifactregistry.writer',
    };
    const detectedPermission = explicitPerm || mapped.permission;
    const recommendedRole = mapped.role;

    return {
      rootCauseCode: 'IAM_PERMISSION_DENIED',
      severity: 'CRITICAL',
      title: `IAM 403 PERMISSION_DENIED — Missing ${recommendedRole}`,
      summary: `The Cloud Build Service Account (${principal}) lacks permission "${detectedPermission}" required by ${failingStep ? `Step #${failingStep.stepNumber} (${failingStep.id})` : 'this build'}. Grant the least-privilege role ${recommendedRole} (never roles/owner or roles/editor).`,
      evidenceSnippet: snippet,
      handoff: {
        studio: 'SOVEREIGN_STUDIO',
        subTab: 'IAM_DEBUGGER',
        permission: detectedPermission,
        principal,
        errorText: snippet,
        source: 'CLOUD_BUILD_AUTOPSY',
      },
      remediationCli: `gcloud projects add-iam-policy-binding ${safeProject} --member="serviceAccount:${principal}" --role="${recommendedRole}"`,
      terraformHcl: `resource "google_project_iam_member" "cloudbuild_least_priv" {\n  project = "${safeProject}"\n  role    = "${recommendedRole}"\n  member  = "serviceAccount:${principal}"\n}`,
      recommendations: [
        `Grant ${recommendedRole} to serviceAccount:${principal} (or scope it at the Artifact Registry repository / Cloud Run service level for tighter least-privilege).`,
        'Click "Debug 403 in IAM" to run a live IAM Policy X-Ray and generate a time-bounded CEL auto-expiry binding.',
        'If deploying to Cloud Run, ensure the Cloud Build SA also has roles/iam.serviceAccountUser on the target Cloud Run runtime Service Account.',
      ],
      failingStep,
      stepWaterfall: steps,
      buildSummary,
      errorLogs: errorLogs.slice(0, 40),
      totalLogCount: normalizedLogs.length,
    };
  }

  // -------------------------------------------------------------------------
  // 5. ARTIFACT_REGISTRY_PUSH_FAILED
  // -------------------------------------------------------------------------
  const logOnlyText = [
    statusDetail,
    failureDetail,
    ...normalizedLogs.map((l) => l.message),
  ]
    .filter(Boolean)
    .join('\n');
  const arPushFailRe =
    /\b(docker\.pkg\.dev|artifactregistry)\b[\s\S]{0,180}\b(denied|not found|name unknown|immutable|unauthenticated|unauthorized|manifest unknown|failed to push|cannot be overwritten|does not exist)\b|\b(Unauthenticated request|docker-credential-gcr|configure-docker|tag .* is immutable|Repository .* not found|failed to push image)\b/i;

  if (arPushFailRe.test(logOnlyText) || (arTarget && repoExistsInProject === false)) {
    const isImmutable = /\b(immutable|cannot be overwritten)\b/i.test(combinedText);
    const isRepoNotFound =
      /\b(not found|name unknown|does not exist)\b/i.test(combinedText) ||
      repoExistsInProject === false;
    const isUnauth = /\b(Unauthenticated|unauthorized|configure-docker|docker-credential)\b/i.test(
      combinedText
    );
    const snippet = extractMatchingLine(
      normalizedLogs,
      arPushFailRe,
      failureDetail || statusDetail || `Artifact Registry push failed for ${arLocation}-docker.pkg.dev/${safeProject}/${arRepoName}`
    );

    const subReason = isImmutable
      ? 'Immutable Tag Collision'
      : isRepoNotFound
        ? 'Repository Not Found'
        : isUnauth
          ? 'Unauthenticated Docker Push'
          : 'Registry Push Denied';

    const remediationCli = isRepoNotFound
      ? `gcloud artifacts repositories create ${arRepoName} --repository-format=docker --location=${arLocation} --project=${safeProject}`
      : isUnauth
        ? `gcloud auth configure-docker ${arLocation}-docker.pkg.dev --quiet`
        : isImmutable
          ? `# Use unique immutable commit SHA tags ($SHORT_SHA) instead of overwriting :latest\ngcloud artifacts repositories describe ${arRepoName} --location=${arLocation} --project=${safeProject}`
          : `gcloud artifacts repositories add-iam-policy-binding ${arRepoName} --location=${arLocation} --project=${safeProject} --member="serviceAccount:${principal}" --role="roles/artifactregistry.writer"`;

    return {
      rootCauseCode: 'ARTIFACT_REGISTRY_PUSH_FAILED',
      severity: 'HIGH',
      title: `Artifact Registry Push Failed — ${subReason} (${arRepoName})`,
      summary: isImmutable
        ? `Artifact Registry repository "${arRepoName}" (${arLocation}) enforces immutable tags. Pushing the same tag (e.g. :latest) is rejected — tag images with $SHORT_SHA or $BUILD_ID.`
        : isRepoNotFound
          ? `Target Artifact Registry repository "${arRepoName}" does not exist in location "${arLocation}" for project "${safeProject}". Create the repository before pushing.`
          : isUnauth
            ? `Docker client inside the build step is not authenticated against ${arLocation}-docker.pkg.dev. Configure Docker credentials or use the official gcr.io/cloud-builders/docker step with Cloud Build images: [].`
            : `Image push to ${arLocation}-docker.pkg.dev/${safeProject}/${arRepoName} was rejected. Verify repository existence, tag mutability policy, and roles/artifactregistry.writer on ${principal}.`,
      evidenceSnippet: snippet,
      handoff: null,
      remediationCli,
      terraformHcl: `resource "google_artifact_registry_repository" "${arRepoName.replace(/[^a-zA-Z0-9_]/g, '_')}" {\n  project       = "${safeProject}"\n  location      = "${arLocation}"\n  repository_id = "${arRepoName}"\n  format        = "DOCKER"\n  docker_config {\n    immutable_tags = ${isImmutable ? 'true' : 'false'}\n  }\n}\n\nresource "google_artifact_registry_repository_iam_member" "cloudbuild_writer" {\n  project    = "${safeProject}"\n  location   = google_artifact_registry_repository.${arRepoName.replace(/[^a-zA-Z0-9_]/g, '_')}.location\n  repository = google_artifact_registry_repository.${arRepoName.replace(/[^a-zA-Z0-9_]/g, '_')}.name\n  role       = "roles/artifactregistry.writer"\n  member     = "serviceAccount:${principal}"\n}`,
      recommendations: [
        isRepoNotFound
          ? `Create Docker repository "${arRepoName}" in ${arLocation} before running the build.`
          : isImmutable
            ? 'Tag pushed images with $SHORT_SHA or $COMMIT_SHA instead of mutable tags like :latest.'
            : `Verify ${principal} holds roles/artifactregistry.writer on repository "${arRepoName}".`,
        `Ensure cloudbuild.yaml pushes to ${arLocation}-docker.pkg.dev/${safeProject}/${arRepoName}/<image>:$SHORT_SHA.`,
      ],
      failingStep,
      stepWaterfall: steps,
      buildSummary,
      errorLogs: errorLogs.slice(0, 40),
      totalLogCount: normalizedLogs.length,
    };
  }

  // -------------------------------------------------------------------------
  // 6. DOCKERFILE_OR_BUILD_SCRIPT_ERROR (Default for failed builds)
  // -------------------------------------------------------------------------
  const scriptErrRe =
    /\b(error|failed|syntax error|command not found|exit status|exit code|returned a non-zero code|ENOENT|ModuleNotFoundError|npm ERR!|Cannot find module|Dockerfile|COPY failed|RUN .* failed)\b/i;
  const snippet = extractMatchingLine(
    normalizedLogs,
    scriptErrRe,
    failureDetail ||
      statusDetail ||
      (failingStep
        ? `Step #${failingStep.stepNumber} (${failingStep.name}) exited with code ${failingStep.exitCode ?? 'non-zero'}`
        : `Build failed with status ${status}`)
  );

  return {
    rootCauseCode: 'DOCKERFILE_OR_BUILD_SCRIPT_ERROR',
    severity: 'HIGH',
    title: failingStep
      ? `Build Step #${failingStep.stepNumber} Failed (Exit Code ${failingStep.exitCode ?? 'Non-Zero'}) — ${failingStep.id}`
      : `Dockerfile or Build Script Error (${status})`,
    summary: failingStep
      ? `Step #${failingStep.stepNumber} ("${failingStep.commandPreview}") exited with code ${failingStep.exitCode ?? 'non-zero'}. Inspect the error log snippet below and reproduce locally before re-submitting.`
      : `Build ${buildSummary.shortId} failed during execution (${statusDetail || status}). Review the failing command and build logs below.`,
    evidenceSnippet: snippet,
    handoff: null,
    remediationCli: `gcloud builds log ${buildId} --project=${safeProject} | tail -n 80`,
    terraformHcl: `# Tip: Add fast-fail health/lint gates in cloudbuild.yaml before docker build\nresource "google_cloudbuild_trigger" "validated_build" {\n  project  = "${safeProject}"\n  name     = "validated-ci-build"\n  location = "${arLocation}"\n  build {\n    options {\n      logging = "CLOUD_LOGGING_ONLY"\n    }\n  }\n}`,
    recommendations: [
      failingStep
        ? `Reproduce the failing command locally: ${failingStep.commandPreview}`
        : 'Pull the full build log stream via gcloud builds log to inspect the exact stack trace.',
      'Pin base image digests and lockfiles (package-lock.json / poetry.lock / go.sum) to eliminate non-deterministic build breaks.',
      'Run unit tests and linter in an earlier lightweight step so failures surface in seconds.',
    ],
    failingStep,
    stepWaterfall: steps,
    buildSummary,
    errorLogs: errorLogs.slice(0, 40),
    totalLogCount: normalizedLogs.length,
  };
}
