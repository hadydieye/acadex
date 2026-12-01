import { expect, type Page } from '@playwright/test';
import { TEST_ACCOUNTS } from '../support/accounts';

export async function login(page: Page, who: keyof typeof TEST_ACCOUNTS = 'owner', next?: string) {
  await page.goto(next ? `/login?next=${encodeURIComponent(next)}` : '/login');
  await page.getByLabel('Adresse e-mail').fill(TEST_ACCOUNTS[who].email);
  await page.getByLabel('Mot de passe').fill(TEST_ACCOUNTS[who].password);
  await page.getByRole('button', { name: 'Se connecter' }).click();
}

export async function expectOnDashboard(page: Page) {
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Bienvenue sur ACADEX' })).toBeVisible();
}
