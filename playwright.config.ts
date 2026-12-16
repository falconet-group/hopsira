import { defineConfig, devices } from '@playwright/test';

// E2E runs against the production build on separate ports, with a throwaway in-memory database.
// Uses the Chrome already installed on this PC (no browser download to C:).
// E2E_WEB_PORT / E2E_API_PORT let two checkouts run their tests at the same time.
const WEB = Number(process.env.E2E_WEB_PORT) || 3100;
const API = Number(process.env.E2E_API_PORT) || 3101;
/** Never fetched: the demo test answers it locally (tests/e2e/demo.spec.ts). */
export const REVIEW_URL = 'https://g.page/r/hopsira-e2e/review';

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 30_000,
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  outputDir: 'test-results',
  use: {
    baseURL: `http://127.0.0.1:${WEB}`,
    channel: 'chrome',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'mobile', use: { ...devices['Pixel 7'], channel: 'chrome' } },
  ],
  webServer: [
    {
      command: 'node --import tsx src/index.ts',
      cwd: 'apps/api',
      url: `http://127.0.0.1:${API}/api/v1/health`,
      reuseExistingServer: false,
      env: {
        API_PORT: String(API),
        PGLITE_DIR: 'memory://',
        DEMO_ORDER_LIMIT_PER_HOUR: '100',
        LEAD_LIMIT_PER_HOUR: '100',
        DEMO_LAN_HINT: '0',
        DEMO_GOOGLE_REVIEW_URL: REVIEW_URL,
        LOG_LEVEL: 'warn',
      },
    },
    {
      command: 'node server.js',
      cwd: 'apps/web',
      url: `http://127.0.0.1:${WEB}/`,
      reuseExistingServer: false,
      env: { WEB_PORT: String(WEB), WEB_HOST: '127.0.0.1', API_INTERNAL_URL: `http://127.0.0.1:${API}` },
    },
  ],
});
