import { test, expect } from '@playwright/test';

test.describe('CloudPulse 2026 Live End-to-End Smoke Suite', () => {
  test('renders live Overview, Command Palette, Keynote Autopilot, and lazy-loaded Studios with zero runtime errors', async ({
    page,
    request,
  }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => {
      pageErrors.push(err.message || String(err));
    });

    // 1. Verify live Express backend context dynamically (Zero Hardcoding)
    const ctxRes = await request.get('http://127.0.0.1:4000/api/context');
    expect(ctxRes.ok()).toBeTruthy();
    const ctxJson = await ctxRes.json();
    expect(typeof ctxJson.authenticated).toBe('boolean');

    // 2. Load CloudPulse frontend & verify main shell renders without uncaught exceptions
    await page.goto('/');
    await expect(page.locator('body')).toBeVisible();

    if (ctxJson.authenticated) {
      await expect(
        page.getByText('Project Overview & Control Center').first()
      ).toBeVisible();

      // 3. Open Keynote Autopilot (Alt+K) -> jump directly to BigQuery Studio (Stop 4) with zero modal friction
      await page.keyboard.press('Alt+k');
      await expect(
        page.getByText('Platform-Wide Keynote Autopilot (7-Studio Live Director)')
      ).toBeVisible();

      await page.getByRole('button', { name: /4\. BQ OBSERVABILITY/i }).click();
      await page.getByRole('button', { name: /Jump to Live Studio/i }).click();

      // Verify lazy-loaded BigQuery Studio mounted & outer <-> inner StudioWorkspaceTabs switch cleanly
      await expect(
        page.getByText('BigQuery Analytics & Lineage Studio')
      ).toBeVisible();
      await page
        .getByRole('button', { name: /Data Lineage & Blast Radius/i })
        .first()
        .click();
      await page.getByRole('button', { name: /SQL Workbench/i }).first().click();

      // 4. Open Keynote Autopilot (Alt+K) -> Stop 6 -> Open Sovereign Blueprint -> toggle back to IAM & Time Machine
      await page.keyboard.press('Alt+k');
      await page.getByRole('button', { name: /6\. INCIDENT SOVEREIGN/i }).click();
      await page
        .getByRole('button', { name: /Open Sovereign Blueprint/i })
        .click();

      await expect(
        page.getByText('Sovereign IAM, KMS & Compliance Studio')
      ).toBeVisible();
      await page
        .getByRole('button', { name: /IAM & Time Machine/i })
        .first()
        .click();
      await expect(
        page.getByText(/Secret Manager, KMS & WAF/i).first()
      ).toBeVisible();

      // 5. Open Command Palette (Alt+P) -> jump to 2026 Innovation Lab & verify deduplicated Warm-Amber grid
      await page.keyboard.press('Alt+p');
      const paletteInput = page.getByPlaceholder(
        /Search studios, resources, or run ops/i
      );
      await expect(paletteInput).toBeVisible();
      await paletteInput.fill('40-Region Carbon');
      await page.keyboard.press('Enter');

      await expect(
        page.getByText(/40-Region Carbon CFE%/i).first()
      ).toBeVisible();

      // 6. Verify VPC & Firewalls -> 2-Col Grid renders equal-width cards with zero horizontal overflow
      await page.getByPlaceholder(/Filter .* studios/i).fill('VPC');
      await page.locator('aside').getByText('VPC', { exact: true }).first().click();
      await expect(
        page.locator('#live-vpc-firewall-rules-section')
      ).toBeVisible();
      await page.getByRole('tab', { name: '2-Col Grid' }).click();
      const hasOverflow = await page.evaluate(() => {
        const sec = document.getElementById('live-vpc-firewall-rules-section');
        const cards = [...(sec?.lastElementChild?.children || [])];
        return cards.some((c) => c.scrollWidth > c.clientWidth + 1);
      });
      expect(hasOverflow).toBe(false);

      // 7. Verify Cloud Storage Studio & StudioGcpAdvantageBar mount cleanly on clean `/storage` path
      await page.getByPlaceholder(/Filter .* studios/i).fill('Cloud Storage');
      await page
        .locator('aside')
        .getByText('Cloud Storage', { exact: false })
        .first()
        .click();
      await expect(
        page.getByText(/Inspect via storage MCP/i).first()
      ).toBeVisible();
      await expect(page).toHaveURL(/\/storage$/);

      // 8. Verify direct clean-path deep-linking (/bigquery/lineage -> / -> Browser Back) with zero query clutter
      await page.goto('/bigquery/lineage');
      await expect(
        page.getByText('BigQuery Analytics & Lineage Studio')
      ).toBeVisible();
      await expect(page).toHaveURL(/\/bigquery\/lineage$/);

      await page.locator('aside').getByText('Overview', { exact: true }).first().click();
      await expect(
        page.getByText('Project Overview & Control Center').first()
      ).toBeVisible();
      await expect(page).toHaveURL(/\/$/);

      await page.goBack();
      await expect(
        page.getByText('BigQuery Analytics & Lineage Studio')
      ).toBeVisible();
      await expect(page).toHaveURL(/\/bigquery\/lineage$/);
    }

    expect(pageErrors).toEqual([]);
  });

  test('SDK 596.0.1 Wave 8 CLI Lab & Breaking-Change Migration Doctor auto-rewrites legacy commands and verifies clean repo', async ({
    page,
    request,
  }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => {
      pageErrors.push(err.message || String(err));
    });

    const ctxRes = await request.get('http://127.0.0.1:4000/api/context');
    const ctxJson = await ctxRes.json();
    test.skip(!ctxJson.authenticated, 'Requires authenticated gcloud session');

    // Open SDK 596.0.1 CLI Lab directly via clean SPA URL (/lab/cli)
    await page.goto('/lab/cli');
    await expect(
      page.getByText(/SDK 596\.0\.1 Breaking-Change & Migration Doctor/i)
    ).toBeVisible();
    await expect(
      page.getByText(/SDK 596\.0\.1 Live 6-Domain Explorer/i)
    ).toBeVisible();

    // Run Audit & Auto-Rewrite on sample legacy data-catalog/bq/gsutil script
    await page.getByTestId('sdk596-audit-script-btn').click();
    await expect(page.getByTestId('sdk596-migration-result')).toContainText(
      /Detected \d+ breaking removal/i
    );
    await expect(page.getByTestId('sdk596-rewritten-script')).toContainText(
      'gcloud dataplex entries search'
    );
    await expect(page.getByTestId('sdk596-rewritten-script')).toContainText(
      '--service_directory_service'
    );

    // Run live Workspace Repo Scan -> confirms 0 breaking calls in CloudPulse
    await page.getByTestId('sdk596-workspace-scan-btn').click();
    await expect(page.getByTestId('sdk596-migration-result')).toContainText(
      /Zero SDK .* breaking CLI calls found/i
    );

    expect(pageErrors).toEqual([]);
  });

  test('SDK 596.0.1 live API contract: version-matrix, manpage validator & migration-doctor', async ({
    request,
  }) => {
    const ctxRes = await request.get('http://127.0.0.1:4000/api/context');
    expect(ctxRes.ok()).toBeTruthy();
    const ctxJson = await ctxRes.json();
    const proj = ctxJson.defaultProject || ctxJson.projects?.[0]?.projectId;
    test.skip(!proj, 'No active GCP project discovered');

    const matrixRes = await request.get('http://127.0.0.1:4000/api/sdk/version-matrix');
    expect(matrixRes.ok()).toBeTruthy();
    const matrix = await matrixRes.json();
    expect(matrix.ok).toBe(true);
    expect(matrix.coreVersion).toMatch(/^596\./);
    expect(matrix.emulators?.SPANNER).toBeTruthy();

    const validateRes = await request.post(
      `http://127.0.0.1:4000/api/project/${encodeURIComponent(proj)}/alpha-beta/action`,
      {
        data: {
          action: 'VALIDATE_GCLOUD_COMMAND_SYNTAX',
          region: 'us-central1',
          commandText:
            'gcloud agent-identity auth-providers resolve-authorization demo --location=us-central1 --client-user-id=alice --quiet',
        },
      }
    );
    expect(validateRes.ok()).toBeTruthy();
    const validateJson = await validateRes.json();
    expect(validateJson.cliOk).toBe(true);
    expect(validateJson.syntaxValid).toBe(true);

    const scanRes = await request.post(
      `http://127.0.0.1:4000/api/project/${encodeURIComponent(proj)}/sdk596/migration-doctor`,
      { data: { mode: 'WORKSPACE_SCAN' } }
    );
    expect(scanRes.ok()).toBeTruthy();
    const scanJson = await scanRes.json();
    expect(scanJson.ok).toBe(true);
    expect(scanJson.breakingCount).toBe(0);

    const probeRes = await request.post(
      `http://127.0.0.1:4000/api/project/${encodeURIComponent(proj)}/sdk596/live-probe`,
      { data: { domain: 'GKE_TARGET_NODE_VERSION', region: 'us-central1' } }
    );
    expect(probeRes.ok()).toBeTruthy();
    const probeJson = await probeRes.json();
    expect(probeJson.ok).toBe(true);
    expect(probeJson.synthesizedCommands.some((c) => c.includes('--target-node-version'))).toBe(true);
  });

  test('Clean SPA deep-links (/emulators/workbench & /data-engineering) render with zero runtime errors', async ({
    page,
    request,
  }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => {
      pageErrors.push(err.message || String(err));
    });

    const ctxRes = await request.get('http://127.0.0.1:4000/api/context');
    const ctxJson = await ctxRes.json();
    test.skip(!ctxJson.authenticated, 'Requires authenticated gcloud session');

    await page.goto('/emulators/workbench');
    await expect(page).toHaveURL(/\/emulators\/workbench$/);
    await expect(page.getByText(/Local Cloud Emulators/i).first()).toBeVisible();

    await page.goto('/data-engineering/fabric');
    await expect(page).toHaveURL(/\/data-engineering\/fabric$/);
    await expect(
      page.getByText(/Live Dataplex Semantic Entry Search/i)
    ).toBeVisible();

    expect(pageErrors).toEqual([]);
  });

  test('2027 Horizon Studio (/horizon-2027) renders all 5 live pillars with zero runtime errors', async ({
    page,
    request,
  }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => {
      pageErrors.push(err.message || String(err));
    });

    const ctxRes = await request.get('http://127.0.0.1:4000/api/context');
    const ctxJson = await ctxRes.json();
    test.skip(!ctxJson.authenticated, 'Requires authenticated gcloud session');

    await page.goto('/horizon-2027');
    await expect(page).toHaveURL(/\/horizon-2027$/);
    await expect(
      page.getByText(/2027 HORIZON STUDIO/i).first()
    ).toBeVisible();

    // Switch to 2027 Deprecation Radar -> verify all 8 live checks + countdown badges render
    await page.getByRole('button', { name: /2027 Deprecation Radar/i }).click();
    await expect(page).toHaveURL(/\/horizon-2027\/readiness$/);
    await expect(
      page.getByText(/Google Cloud CLI Managed Python 3\.14\+/i)
    ).toBeVisible();
    await expect(
      page.getByText(/Post-Quantum Cryptography \(KMS ML-KEM/i)
    ).toBeVisible();

    // Switch to Carbon-Zero Arbiter -> verify live CFE% table, sovereignty filters & CO2 Saved/yr KPI
    await page.getByRole('button', { name: /Carbon-Zero & Sovereign Arbiter/i }).click();
    await expect(page).toHaveURL(/\/horizon-2027\/carbon$/);
    await expect(
      page.getByText(/CO₂ Saved\/yr/i)
    ).toBeVisible();

    // Switch to Agentic Zero-Trust Mesh -> verify live posture score & Interactive Policy Builder
    await page.getByRole('button', { name: /Agentic Identity Zero-Trust Mesh/i }).click();
    await expect(page).toHaveURL(/\/horizon-2027\/agentic$/);
    await expect(
      page.getByText(/Zero-Trust Score:/i)
    ).toBeVisible();
    await expect(
      page.getByText(/Interactive AI Semantic Governance Policy Builder/i)
    ).toBeVisible();

    // Switch to Scientific Hypothesis Lab -> verify A/B target pickers, Swap button & live Welch's t-test
    await page.getByRole('button', { name: /Scientific Hypothesis Lab/i }).click();
    await expect(page).toHaveURL(/\/horizon-2027\/lab$/);
    await expect(page.getByLabel('Select Target A Endpoint')).toBeVisible();
    await expect(page.getByLabel('Select Target B Endpoint')).toBeVisible();
    await expect(page.getByRole('button', { name: /Swap A \/ B/i })).toBeVisible();
    await page.getByTestId('h2027-run-experiment-btn').click();
    await expect(page.getByTestId('h2027-experiment-result')).toContainText(/Welch's t-stat/i);
    await expect(page.getByTestId('h2027-experiment-result')).toContainText(/p =/i);

    expect(pageErrors).toEqual([]);
  });

  test('Frontier Ops Suite (/frontier-ops) renders all 4 live pillars with zero runtime errors', async ({
    page,
    request,
  }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => {
      pageErrors.push(err.message || String(err));
    });

    const ctxRes = await request.get('http://127.0.0.1:4000/api/context');
    const ctxJson = await ctxRes.json();
    test.skip(!ctxJson.authenticated, 'Requires authenticated gcloud session');

    // Pillar 1: Cloud Time-Machine
    await page.goto('/frontier-ops');
    await expect(page).toHaveURL(/\/frontier-ops$/);
    await expect(page.getByText(/FRONTIER OPS COMMAND SUITE/i)).toBeVisible();
    await expect(page.getByTestId('fops-capture-snapshot-btn')).toBeVisible();

    // Pillar 2: Autonomous Red vs. Blue Purple-Team Arena
    await page.getByRole('button', { name: /Red vs\. Blue Purple-Team Arena/i }).click();
    await expect(page).toHaveURL(/\/frontier-ops\/purple-arena$/);
    await page.getByTestId('fops-run-arena-btn').click();
    await expect(page.getByText(/RED-TEAM ATTACK ASSESSMENT/i)).toBeVisible({ timeout: 25000 });
    await expect(page.getByText(/BLUE-TEAM DEFENSE STRATEGY/i)).toBeVisible();

    // Pillar 3: Interactive What-If Blast-Radius Simulator
    await page.getByRole('button', { name: /What-If Blast-Radius Simulator/i }).click();
    await expect(page).toHaveURL(/\/frontier-ops\/blast-radius$/);
    await expect(page.getByTestId('fops-simulate-blast-btn')).toBeVisible();

    // Pillar 4: Live Cloud Flight Recorder HUD
    await page.getByRole('button', { name: /Live Flight Recorder HUD/i }).click();
    await expect(page).toHaveURL(/\/frontier-ops\/flight-recorder$/);
    await expect(page.getByText(/Logging Ingest \(1h\)/i)).toBeVisible({ timeout: 15000 });
    await page.getByRole('button', { name: /Live Cloud Monitoring Metric Explorer/i }).click();
    await expect(page.getByTestId('fops-metric-query-btn')).toBeVisible();
    await expect(page.getByTestId('fops-freeze-plan-btn')).toBeVisible();

    expect(pageErrors).toEqual([]);
  });

  test('Cloud Innovations (/fleet, /soc/custom-detectors, /soc/terraform-security, /nexus/terraform-security, /lab/live-canvas) render cleanly with zero runtime errors', async ({
    page,
    request,
  }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => {
      pageErrors.push(err.message || String(err));
    });

    const ctxRes = await request.get('http://127.0.0.1:4000/api/context');
    const ctxJson = await ctxRes.json();
    test.skip(!ctxJson.authenticated, 'Requires authenticated gcloud session');

    await page.goto('/fleet');
    await expect(
      page.getByRole('heading', { name: /Live Multi-Project Fleet Command Matrix/i })
    ).toBeVisible({ timeout: 15000 });

    await page.goto('/soc/custom-detectors');
    await expect(
      page.getByRole('heading', { name: /Custom Security & AI Agent Detector Studio/i })
    ).toBeVisible({ timeout: 15000 });

    await page.goto('/soc/terraform-security');
    await expect(
      page.getByRole('heading', { name: /Terraform Zero-Trust & Sovereign State Shield/i })
    ).toBeVisible({ timeout: 15000 });

    await page.goto('/nexus/terraform-security');
    await expect(
      page.getByRole('heading', { name: /Terraform Zero-Trust & Sovereign State Shield/i })
    ).toBeVisible({ timeout: 15000 });

    await page.goto('/lab/live-canvas');
    await expect(
      page.getByRole('heading', { name: /Interactive Live Estate Topology/i })
    ).toBeVisible({ timeout: 15000 });

    expect(pageErrors).toEqual([]);
  });
});
