import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 60_000,
  retries: process.env.CI ? 2 : 0,
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:3210',
    trace: 'on-first-retry',
  },
  webServer: {
    command: 'npx next dev -p 3210',
    url: 'http://localhost:3210/api/health',
    timeout: 180_000,
    reuseExistingServer: !process.env.CI,
    env: {
      PORT: '3210',
      RATE_LIMIT_AUTH: '200',
      RATE_LIMIT_MESSAGES: '200',
      RATE_LIMIT_REPORT_CREATE: '200',
      RATE_LIMIT_UPLOAD: '200',
      RATE_LIMIT_ABUSE: '200',
      RATE_LIMIT_ADMIN: '200',
      RATE_LIMIT_DEFAULT: '500',
    },
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
