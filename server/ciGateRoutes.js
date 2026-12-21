import { runHeadlessGate } from '../cli/cloudpulse-gate.mjs';

const MAX_HCL_BYTES = 256 * 1024; // 256 KB cap
const MAX_LOCKFILE_BYTES = 128 * 1024; // 128 KB cap

function buildGithubActionsYaml({ projectId, failOn, checks }) {
  const safeProj = String(projectId || 'my-gcp-project').replace(/[^a-z0-9-]/gi, '');
  const checksArg = Array.isArray(checks) && checks.length > 0 ? checks.join(',') : 'terraform';
  return `name: CloudPulse Headless PR Gate

on:
  pull_request:
    paths:
      - '**.tf'
      - '**/.terraform.lock.hcl'

permissions:
  contents: read
  pull-requests: write

jobs:
  cloudpulse-preflight-gate:
    name: CloudPulse HCSEC-2026-64 & Quota PR Gate
    runs-on: ubuntu-latest
    steps:
      - name: Checkout PR Branch
        uses: actions/checkout@v4

      - name: Setup Node.js 22
        uses: actions/setup-node@v4
        with:
          node-version: '22'

      - name: Run CloudPulse Headless PR Gate
        id: gate
        continue-on-error: true
        env:
          GCP_PROJECT_ID: \${{ vars.GCP_PROJECT_ID || '${safeProj}' }}
        run: |
          set +e
          node cli/cloudpulse-gate.mjs \\
            --tf=./infra \\
            --check=${checksArg} \\
            --fail-on=${failOn} \\
            --format=markdown > cloudpulse-pr-gate.md
          GATE_EXIT=$?
          echo "exit_code=\${GATE_EXIT}" >> "$GITHUB_OUTPUT"
          cat cloudpulse-pr-gate.md
          exit \${GATE_EXIT}

      - name: Post PR Gate Report Comment
        if: always()
        uses: actions/github-script@v7
        with:
          script: |
            const fs = require('node:fs');
            const body = fs.readFileSync('cloudpulse-pr-gate.md', 'utf8');
            const marker = '<!-- cloudpulse-pr-gate -->';
            const { data: comments } = await github.rest.issues.listComments({
              owner: context.repo.owner,
              repo: context.repo.repo,
              issue_number: context.issue.number,
            });
            const existing = comments.find((c) => c.body && c.body.includes(marker));
            if (existing) {
              await github.rest.issues.updateComment({
                owner: context.repo.owner,
                repo: context.repo.repo,
                comment_id: existing.id,
                body: marker + '\\n' + body,
              });
            } else {
              await github.rest.issues.createComment({
                owner: context.repo.owner,
                repo: context.repo.repo,
                issue_number: context.issue.number,
                body: marker + '\\n' + body,
              });
            }

      - name: Enforce Gate Verdict
        if: steps.gate.outputs.exit_code != '0'
        run: |
          echo "CloudPulse Headless PR Gate blocked merge (exit code \${{ steps.gate.outputs.exit_code }})."
          exit 1
`;
}

function buildCloudBuildYaml({ projectId, failOn, checks }) {
  const rawProj = String(projectId || '').trim();
  const safeProj =
    !rawProj || rawProj === '$PROJECT_ID'
      ? '$PROJECT_ID'
      : rawProj.replace(/[^a-z0-9-]/gi, '') || '$PROJECT_ID';
  const checksArg = Array.isArray(checks) && checks.length > 0 ? checks.join(',') : 'terraform';
  return `# Cloud Build Headless PR Pre-Flight Gate (cloudbuild-pr-gate.yaml)
# Runs CloudPulse deterministic HCSEC-2026-64 & Quota gate before terraform plan/apply.
steps:
  - id: 'cloudpulse-pr-gate'
    name: 'node:22-alpine'
    entrypoint: 'sh'
    args:
      - '-c'
      - |
        node cli/cloudpulse-gate.mjs \\
          --tf=./infra \\
          --project=${safeProj} \\
          --check=${checksArg} \\
          --fail-on=${failOn} \\
          --format=markdown > /workspace/cloudpulse-pr-gate.md
        GATE_EXIT=$?
        cat /workspace/cloudpulse-pr-gate.md
        exit \${GATE_EXIT}

artifacts:
  objects:
    location: 'gs://${safeProj}-build-reports/pr-gate/$BUILD_ID'
    paths:
      - '/workspace/cloudpulse-pr-gate.md'

options:
  logging: CLOUD_LOGGING_ONLY
`;
}

function buildSlackBlockKitJson({ projectId, result }) {
  const isBlocked = result.verdict === 'BLOCKED';
  const topFindings = (result.findings || []).slice(0, 5);
  const payload = {
    text: `CloudPulse PR Gate ${result.verdict} (Exit Code ${result.exitCode}) — ${projectId}`,
    blocks: [
      {
        type: 'header',
        text: {
          type: 'plain_text',
          text: `CloudPulse PR Gate: ${result.verdict} (Exit Code ${result.exitCode})`,
          emoji: false,
        },
      },
      {
        type: 'section',
        fields: [
          { type: 'mrkdwn', text: `*Project:*\n\`${projectId}\`` },
          { type: 'mrkdwn', text: `*Fail-On Threshold:*\n\`${result.failOn}\`` },
          {
            type: 'mrkdwn',
            text: `*Critical / High:*\n${result.summary.criticalCount} CRITICAL · ${result.summary.highCount} HIGH`,
          },
          {
            type: 'mrkdwn',
            text: `*Blocking Findings:*\n${result.summary.blockingCount} of ${result.summary.totalFindings}`,
          },
        ],
      },
      ...(topFindings.length > 0
        ? [
            {
              type: 'section',
              text: {
                type: 'mrkdwn',
                text:
                  '*Top Findings:*\n' +
                  topFindings
                    .map((f) => `• *[${f.severity}]* \`${f.id}\`: ${f.title}`)
                    .join('\n'),
              },
            },
          ]
        : [
            {
              type: 'section',
              text: {
                type: 'mrkdwn',
                text: '*Status:* All HCSEC-2026-64 supply-chain and pre-flight checks passed with zero blocking findings.',
              },
            },
          ]),
      {
        type: 'context',
        elements: [
          {
            type: 'mrkdwn',
            text: isBlocked
              ? 'Action Required: Remediate blocking findings before merging. Generated by CloudPulse Headless PR Gate.'
              : 'Ready to Merge: Verified by CloudPulse Headless PR Gate.',
          },
        ],
      },
    ],
    pagerduty: {
      event_action: isBlocked ? 'trigger' : 'resolve',
      payload: {
        summary: `CloudPulse PR Gate ${result.verdict}: ${result.summary.blockingCount} blocking finding(s) in ${projectId}`,
        severity: isBlocked ? 'critical' : 'info',
        source: `cloudpulse-ci-gate/${projectId}`,
        custom_details: {
          verdict: result.verdict,
          exit_code: result.exitCode,
          fail_on: result.failOn,
          critical_count: result.summary.criticalCount,
          high_count: result.summary.highCount,
        },
      },
    },
  };
  return JSON.stringify(payload, null, 2);
}

/**
 * Registers Headless CI/CD Pre-Flight PR Gate API routes.
 */
export function registerCiGateRoutes(app, { resolveRequestAuth } = {}) {
  app.post('/api/project/:projectId/ci-gate/simulate', async (req, res) => {
    try {
      if (process.env.K_SERVICE && typeof resolveRequestAuth === 'function') {
        const { token } = await resolveRequestAuth(req);
        if (!token) {
          return res.status(401).json({
            ok: false,
            error: 'Authentication required to run CI/CD Pre-Flight Gate simulation.',
          });
        }
      }

      const { projectId } = req.params;
      const body = req.body || {};

      const tfContent = String(body.tfContent ?? body.hclText ?? '');
      const lockfileContent = String(body.lockfileContent ?? body.lockfileText ?? '');

      if (Buffer.byteLength(tfContent, 'utf8') > MAX_HCL_BYTES) {
        return res.status(413).json({
          ok: false,
          error: `Terraform HCL input exceeds maximum allowed size (${MAX_HCL_BYTES / 1024} KB).`,
        });
      }
      if (Buffer.byteLength(lockfileContent, 'utf8') > MAX_LOCKFILE_BYTES) {
        return res.status(413).json({
          ok: false,
          error: `Lockfile input exceeds maximum allowed size (${MAX_LOCKFILE_BYTES / 1024} KB).`,
        });
      }

      const failOn = String(body.failOn || 'CRITICAL').toUpperCase() === 'HIGH' ? 'HIGH' : 'CRITICAL';
      const checks = body.checks || (body.quotaPlan ? ['terraform', 'quota'] : ['terraform']);
      const quotaPlan = body.quotaPlan || null;
      const regionalQuotas = Array.isArray(body.regionalQuotas) ? body.regionalQuotas : [];
      const region = String(body.region || quotaPlan?.region || 'us-central1').trim();

      const gateResult = runHeadlessGate({
        tfContent,
        lockfileContent,
        quotaPlan,
        regionalQuotas,
        region,
        checks,
        projectId,
        failOn,
      });

      const workflows = {
        githubActionsYaml: buildGithubActionsYaml({
          projectId,
          failOn: gateResult.failOn,
          checks: gateResult.checks,
        }),
        cloudBuildYaml: buildCloudBuildYaml({
          projectId,
          failOn: gateResult.failOn,
          checks: gateResult.checks,
        }),
        slackBlockKitJson: buildSlackBlockKitJson({
          projectId,
          result: gateResult,
        }),
      };

      return res.json({
        ok: true,
        evaluatedAt: new Date().toISOString(),
        ...gateResult,
        workflows,
      });
    } catch (err) {
      return res.status(500).json({
        ok: false,
        error: err?.message || 'CI/CD Pre-Flight Gate simulation failed.',
      });
    }
  });
}
