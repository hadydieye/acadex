import { defineConfig, devices } from '@playwright/test';

// 3 tailles d'écran (CRITERES §3, NFR-COMP-002 à 004). La matrice complète des navigateurs
// tourne sur develop/main ; ailleurs, Chromium seulement (ACADEX_E2E_FULL non défini).
const full = process.env.ACADEX_E2E_FULL === '1';
/** Scénarios qui modifient le cursus du propriétaire de test (exécution en série). */
const CURSUS = /p03-cursus\.spec\.ts$/;
const port = Number(process.env.PORT ?? 3000);

const sizes = [
  { name: 'desktop', viewport: { width: 1440, height: 900 } },
  { name: 'tablet', viewport: { width: 820, height: 1180 } },
  { name: 'mobile', viewport: { width: 390, height: 844 } },
] as const;

const browsers = full
  ? ([
      ['chromium', devices['Desktop Chrome']],
      ['firefox', devices['Desktop Firefox']],
      ['webkit', devices['Desktop Safari']],
    ] as const)
  : ([['chromium', devices['Desktop Chrome']]] as const);

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${port}`,
    locale: 'fr-FR',
    timezoneId: 'Africa/Conakry',
    trace: 'retain-on-failure',
  },
  projects: [
    ...browsers.flatMap(([browser, device]) =>
      sizes.map((size) => ({
        name: `${browser}-${size.name}`,
        testIgnore: CURSUS,
        use: { ...device, viewport: size.viewport },
      })),
    ),
    // Le cursus du propriétaire de test est un état partagé (une seule année courante) : ces
    // scénarios tournent un navigateur après l'autre, jamais en parallèle entre eux.
    ...browsers.map(([browser, device], i) => ({
      name: `${browser}-cursus`,
      testMatch: CURSUS,
      use: { ...device, viewport: sizes[0].viewport },
      ...(i > 0 ? { dependencies: [`${browsers[i - 1]![0]}-cursus`] } : {}),
    })),
  ],
  webServer: {
    command: `pnpm start --port ${port}`,
    port,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
