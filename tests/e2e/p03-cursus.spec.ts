import { expect, test, type Page } from '@playwright/test';
import { resetOwnerAcademics } from './db';
import { expectOnDashboard, login } from './helpers';

// P03 + E2E-02 (TESTING_STRATEGY §4) : configuration initiale puis hiérarchie complète jusqu'à
// une note Tiptap enregistrée. Le cursus du propriétaire de test est un état partagé : ce
// fichier tourne en série, dans des projets Playwright enchaînés (playwright.config.ts).
test.describe.configure({ mode: 'serial' });

const SUBJECT = 'Analyse';

async function createInDialog(page: Page, opener: string, title: string, submit: string) {
  await page.getByRole('button', { name: opener }).first().click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Titre').fill(title);
  await dialog.getByRole('button', { name: submit }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('link', { name: title, exact: true })).toBeVisible();
}

async function chapterOrder(page: Page) {
  return page.locator('ol li').getByRole('link').allTextContents();
}

test.beforeAll(async () => {
  await resetOwnerAcademics();
});

test('P03 — configuration initiale : profil, année et semestre courants, matière', async ({
  page,
}) => {
  await login(page);
  await expectOnDashboard(page);
  await page.getByRole('link', { name: 'Commencer la configuration' }).click();
  await expect(page).toHaveURL(/\/academics\/setup$/);

  // Étape 1 : profil pré-rempli.
  await expect(page.getByLabel('Université')).toHaveValue('UGANC');
  await page.getByRole('button', { name: 'Continuer' }).click();

  // Étape 2 : année et semestre (TC-ACAD-001).
  const year = page.getByRole('group', { name: 'Année universitaire courante' });
  await year.getByLabel('Libellé').fill('2026-2027');
  await year.getByLabel('Début').fill('2026-10-01');
  await year.getByLabel('Fin').fill('2027-07-31');
  const semester = page.getByRole('group', { name: 'Semestre courant' });
  await semester.getByLabel('Début').fill('2026-10-01');
  await semester.getByLabel('Fin').fill('2027-02-15');
  await page.getByRole('button', { name: 'Continuer' }).click();

  // Étape 3 : au moins une matière.
  await expect(page.getByRole('button', { name: 'Terminer la configuration' })).toBeDisabled();
  await page.getByLabel('Nom', { exact: true }).fill(SUBJECT);
  await page.getByLabel('Code (facultatif)').fill('MATH-101');
  await page.getByRole('button', { name: 'Ajouter la matière' }).click();
  await expect(page.getByRole('list', { name: 'Matières ajoutées' })).toContainText(SUBJECT);
  await page.getByRole('button', { name: 'Terminer la configuration' }).click();
  await expect(page.getByRole('heading', { name: 'Configuration terminée' })).toBeVisible();

  await page.goto('/academics');
  await expect(page.getByRole('heading', { level: 1, name: 'Cursus' })).toBeVisible();
  await expect(page.getByText('2026-2027 · Semestre 1')).toBeVisible();
});

test('E2E-02 — matière → chapitres ordonnés → leçons → note Tiptap enregistrée', async ({
  page,
}) => {
  await login(page);
  await expectOnDashboard(page);
  await page.goto('/academics');
  await page.getByRole('link', { name: new RegExp(SUBJECT) }).click();
  await expect(page.getByRole('heading', { level: 1, name: SUBJECT })).toBeVisible();

  // Chapitres (FR-ACAD-005) puis réordonnancement au clavier (TC-ACAD-008, TC-ACAD-007).
  for (const title of ['C1', 'C2', 'C3']) {
    await createInDialog(page, 'Nouveau chapitre', title, 'Créer le chapitre');
  }
  await expect.poll(() => chapterOrder(page)).toEqual(['C1', 'C2', 'C3']);
  await page.getByRole('button', { name: 'Monter C2' }).click();
  await expect.poll(() => chapterOrder(page)).toEqual(['C2', 'C1', 'C3']);
  await expect(page.getByRole('button', { name: 'Monter C2' })).toBeDisabled();
  await page.reload();
  await expect.poll(() => chapterOrder(page)).toEqual(['C2', 'C1', 'C3']);

  // Leçons et lecture explicite (FR-ACAD-007, FR-ACAD-008, TC-PROG-014).
  await page.getByRole('link', { name: 'C1', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'C1' })).toBeVisible();
  await expect(page.getByText(/Maîtrise plafonnée à 40 %/)).toBeVisible();
  for (const title of ['Cours 1', 'Cours 2']) {
    await createInDialog(page, 'Nouvelle leçon', title, 'Créer la leçon');
  }
  await page.getByRole('button', { name: 'Marquer comme lue' }).first().click();
  await expect(page.getByRole('button', { name: 'Marquer non lue' })).toHaveCount(1);
  await expect(page.getByText('1/2', { exact: true })).toBeVisible();

  // TC-PROG-009 : l'auto-évaluation est enregistrée sans lever le plafond de 40 %.
  await page.getByRole('radio', { name: 'Je sais refaire seul' }).click();
  await expect(page.getByRole('radio', { name: 'Je sais refaire seul' })).toHaveAttribute(
    'aria-checked',
    'true',
  );
  await expect(page.getByText('40 %', { exact: true })).toBeVisible();

  // TC-ACAD-016 : la matière affiche « 1/2 leçons lues » pour C1.
  await page.getByRole('link', { name: SUBJECT }).click();
  await expect(page.getByText(/1\/2 leçons lues/)).toBeVisible();

  // Note Tiptap enregistrée automatiquement (FR-ACAD-009, TC-ACAD-012).
  await page.getByRole('link', { name: 'C1', exact: true }).click();
  await page.getByRole('link', { name: 'Cours 1', exact: true }).click();
  await page.getByRole('button', { name: 'Nouvelle note' }).click();
  await expect(page).toHaveURL(/\/academics\/notes\/[0-9a-f-]{36}$/);
  const content = page.getByRole('textbox', { name: 'Contenu de la note' });
  await content.click();
  await page.keyboard.type('Une suite est convergente si elle admet une limite finie.');
  await page.getByRole('button', { name: 'Définition', exact: true }).click();
  await expect(
    page.getByRole('status').filter({ hasText: /Enregistré à \d{2}:\d{2}/ }),
  ).toBeVisible({
    timeout: 10_000,
  });

  await page.reload();
  await expect(page.getByRole('textbox', { name: 'Contenu de la note' })).toContainText(
    'Une suite est convergente',
  );
  await expect(page.locator('.note-callout[data-callout="definition"]')).toBeVisible();
});

test('TC-ACAD-013 — suppression d’une matière : impact chiffré et saisie du nom exact', async ({
  page,
}) => {
  await login(page);
  await expectOnDashboard(page);
  await page.goto('/academics');
  await page.getByRole('link', { name: new RegExp(SUBJECT) }).click();
  await page.getByRole('button', { name: 'Supprimer la matière' }).click();

  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('supprimera 3 chapitres, 2 leçons, 1 note');
  const confirm = dialog.getByRole('button', { name: 'Supprimer définitivement' });
  await expect(confirm).toBeDisabled();
  await dialog.getByLabel(`Saisissez « ${SUBJECT} » pour confirmer`).fill('analyse');
  await expect(confirm).toBeDisabled();
  await dialog.getByLabel(`Saisissez « ${SUBJECT} » pour confirmer`).fill(SUBJECT);
  await confirm.click();

  await expect(page).toHaveURL(/\/academics$/);
  await expect(page.getByText('Aucune matière dans ce semestre.')).toBeVisible();
});
