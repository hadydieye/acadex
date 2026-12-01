import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { expectOnDashboard, login } from './helpers';

test('TC-NAV-001 — navigation adaptée à la largeur', async ({ page }) => {
  await login(page);
  await expectOnDashboard(page);

  await page.setViewportSize({ width: 390, height: 844 });
  const bottom = page.locator('nav.fixed[aria-label="Navigation principale"]');
  await expect(bottom).toBeVisible();
  await expect(bottom.getByRole('link')).toHaveCount(5);
  await expect(page.locator('aside')).toBeHidden();

  await page.setViewportSize({ width: 800, height: 1180 });
  await expect(bottom).toBeHidden();
  await expect(page.locator('aside')).toBeVisible();
  // Icônes seules : le libellé reste lu par les lecteurs d'écran (sr-only, 1 px), que
  // Playwright considère « visible » ; on vérifie donc sa largeur rendue.
  const label = page.locator('aside').getByText('Tableau de bord');
  await expect(label).toHaveCSS('width', '1px');

  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(label).not.toHaveCSS('width', '1px');
  await expect(label).toBeVisible();
});

test('FR-SET-003 — le thème clair s’applique et persiste sans flash', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await login(page);
  await expectOnDashboard(page);
  await expect(page.locator('html')).toHaveClass(/dark/);
  await page.getByRole('button', { name: 'Changer de thème' }).click();
  await page.getByRole('menuitem', { name: 'Clair' }).click();
  await expect(page.locator('html')).toHaveClass(/light/);
  await page.reload();
  await expect(page.locator('html')).toHaveClass(/light/);
});

test('NFR-A11Y-007 — le Dashboard ne présente aucune violation grave (sombre et clair)', async ({
  page,
}) => {
  await login(page);
  await expectOnDashboard(page);
  for (const theme of ['dark', 'light']) {
    await page.evaluate((t) => localStorage.setItem('theme', t), theme);
    await page.reload();
    const results = await new AxeBuilder({ page }).analyze();
    const serious = results.violations.filter(
      (v) => v.impact === 'serious' || v.impact === 'critical',
    );
    expect(serious, `${theme}: ${JSON.stringify(serious.map((v) => v.id))}`).toEqual([]);
  }
});

test('API — /api/health est publique, les autres routes API exigent une session', async ({
  request,
}) => {
  const health = await request.get('/api/health');
  expect(health.status()).toBe(200);
  expect(await health.json()).toMatchObject({ status: 'ok' });
  const other = await request.get('/api/export/zip', { maxRedirects: 0 });
  expect(other.status()).toBe(401);
});

test('NFR-SEC-009 — en-têtes de sécurité présents', async ({ request }) => {
  const res = await request.get('/login');
  const h = res.headers();
  expect(h['x-frame-options']).toBe('DENY');
  expect(h['x-content-type-options']).toBe('nosniff');
  // HSTS uniquement en HTTPS (next.config.ts) : absent sur http://localhost.
  if ((process.env.NEXT_PUBLIC_APP_URL ?? '').startsWith('https://')) {
    expect(h['strict-transport-security']).toContain('max-age=63072000');
  } else {
    expect(h['strict-transport-security']).toBeUndefined();
  }
  expect(h['content-security-policy']).toMatch(/script-src 'self' 'nonce-/);
  expect(h['content-security-policy']).not.toContain('unsafe-eval');
});
