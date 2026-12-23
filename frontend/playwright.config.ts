import { defineConfig, devices } from '@playwright/test';

/**
 * End-to-end tests. Playwright starts its own API (port 3100) and Angular dev server (port 4300),
 * so they never collide with `npm start` (4200) or the API on 3000.
 *
 * The API reads no .env file here: every setting comes from the variables below and points at a
 * local, throwaway database (E2E_MONGODB_URI, default mongodb://127.0.0.1:27018, database tuc_e2e).
 * Start MongoDB first, for example `docker start tuc-mongo`.
 */
const API_PORT = 3100;
const WEB_PORT = 4300;
const reuse = !process.env['CI'];

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 2,
  retries: process.env['CI'] ? 1 : 0,
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${WEB_PORT}`,
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: 'node src/index.ts',
      cwd: '../backend',
      url: `http://127.0.0.1:${API_PORT}/api/v1/health`,
      reuseExistingServer: reuse,
      timeout: 60_000,
      env: {
        NODE_ENV: 'development',
        API_PORT: String(API_PORT),
        MONGODB_URI: process.env['E2E_MONGODB_URI'] ?? 'mongodb://127.0.0.1:27018',
        MONGODB_DB: 'tuc_e2e',
        // A throwaway secret for this local test server only.
        JWT_ACCESS_SECRET: 'e2e-only-secret-not-for-any-real-deployment-0123456789',
        COOKIE_SECURE: 'false',
        SCRYPT_N: '16384',
        RATE_LIMIT_ENABLED: 'false',
        LOG_REQUESTS: 'false',
      },
    },
    {
      command: `npx ng serve --port ${WEB_PORT} --proxy-config e2e/proxy.e2e.json`,
      url: `http://localhost:${WEB_PORT}`,
      reuseExistingServer: reuse,
      timeout: 240_000,
    },
  ],
});
