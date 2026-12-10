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

      // 7. Verify Cloud Storage Studio & StudioGcpAdvantageBar mount cleanly with zero ReferenceErrors
      await page.getByPlaceholder(/Filter .* studios/i).fill('Cloud Storage');
      await page
        .locator('aside')
        .getByText('Cloud Storage', { exact: false })
        .first()
        .click();
      await expect(
        page.getByText(/Inspect via storage MCP/i).first()
      ).toBeVisible();
      await expect(page).toHaveURL(/studio=CLOUD_STORAGE/);

      // 8. Verify direct URL deep-linking (?studio=BIGQUERY_STUDIO&tab=DATA_LINEAGE) & Browser Back/Forward (popstate)
      await page.goto('/?studio=BIGQUERY_STUDIO&tab=DATA_LINEAGE');
      await expect(
        page.getByText('BigQuery Analytics & Lineage Studio')
      ).toBeVisible();
      await expect(page).toHaveURL(/studio=BIGQUERY_STUDIO/);
      await expect(page).toHaveURL(/tab=DATA_LINEAGE/);

      await page.locator('aside').getByText('Overview', { exact: true }).first().click();
      await expect(
        page.getByText('Project Overview & Control Center').first()
      ).toBeVisible();
      await expect(page).toHaveURL(/studio=OVERVIEW/);

      await page.goBack();
      await expect(
        page.getByText('BigQuery Analytics & Lineage Studio')
      ).toBeVisible();
      await expect(page).toHaveURL(/studio=BIGQUERY_STUDIO/);
    }

    expect(pageErrors).toEqual([]);
  });
});
