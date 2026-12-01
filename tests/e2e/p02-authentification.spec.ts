import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { expectOnDashboard, login } from './helpers';

// Parcours P02 — E2E-01 (TESTING_STRATEGY §4).

test('TC-AUTH-003 — sans session, une page protégée redirige vers /login avec next', async ({
  page,
}) => {
  await page.goto('/planner');
  await expect(page).toHaveURL(/\/login\?next=%2Fplanner$/);
});

test('TC-AUTH-001 — le propriétaire se connecte et arrive sur le Dashboard', async ({ page }) => {
  await login(page);
  await expectOnDashboard(page);
});

test('TC-AUTH-001 — aucune route d’inscription n’existe', async ({ page }) => {
  for (const path of ['/register', '/signup']) {
    const response = await page.goto(path);
    // Sans session, le middleware redirige vers /login ; avec session, la route répond 404.
    expect(page.url()).toContain('/login');
    expect(response?.status()).toBe(200);
  }
  await login(page);
  await expectOnDashboard(page);
  for (const path of ['/register', '/signup']) {
    const response = await page.goto(path);
    expect(response?.status()).toBe(404);
  }
});

test('FR-AUTH-003 — redirection vers la page demandée après connexion', async ({ page }) => {
  await login(page, 'owner', '/planner');
  await expect(page).toHaveURL(/\/planner$/);
});

test('M00 §4.1 — identifiants faux : message unique non discriminant', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Adresse e-mail').fill('inconnu@acadex.test');
  await page.getByLabel('Mot de passe').fill('mauvais-mot-de-passe');
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(
    page.getByRole('alert').filter({ hasText: 'Identifiants incorrects.' }),
  ).toBeVisible();
  await expect(page.getByLabel('Mot de passe')).toHaveValue('');
});

test('M00 §4.2 — un compte non propriétaire obtient l’écran 403', async ({ page }) => {
  await login(page, 'intruder');
  await expect(page).toHaveURL(/\/acces-refuse$/);
  await expect(page.getByRole('heading', { name: 'Accès refusé' })).toBeVisible();
  await page.getByRole('button', { name: 'Se déconnecter' }).click();
  await expect(page).toHaveURL(/\/login$/);
});

test('TC-AUTH-007 — la déconnexion invalide la session', async ({ page }) => {
  await login(page);
  await expectOnDashboard(page);
  await page.getByRole('button', { name: 'Menu du profil' }).click();
  await page.getByRole('menuitem', { name: 'Se déconnecter' }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto('/');
  await expect(page).toHaveURL(/\/login/);
});

test('NFR-A11Y-007 — la page de connexion ne présente aucune violation grave', async ({ page }) => {
  await page.goto('/login');
  const results = await new AxeBuilder({ page }).analyze();
  const serious = results.violations.filter(
    (v) => v.impact === 'serious' || v.impact === 'critical',
  );
  expect(serious, JSON.stringify(serious.map((v) => v.id))).toEqual([]);
});
