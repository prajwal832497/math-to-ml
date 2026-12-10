import fs from 'node:fs';
import { defineConfig, devices } from '@playwright/test';

function resolveBrowserChannel(): 'msedge' | 'chrome' | undefined {
  const override = process.env.PW_BROWSER_CHANNEL;
  if (override === 'msedge' || override === 'chrome') {
    return override;
  }
  if (override === 'chromium') {
    return undefined;
  }

  if (process.platform === 'win32') {
    if (fs.existsSync('C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe')) {
      return 'msedge';
    }
    if (fs.existsSync('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe')) {
      return 'chrome';
    }
  }

  return undefined;
}

const channel = resolveBrowserChannel();
const useProdServer = process.env.PW_USE_PROD === '1';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  expect: {
    timeout: 10_000,
  },
  reporter: [
    ['list'],
    ['html', { open: 'never', outputFolder: 'playwright-report' }],
  ],
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'off',
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
    viewport: { width: 1440, height: 900 },
  },
  projects: [
    {
      name: channel ?? 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        ...(channel ? { channel } : {}),
      },
    },
  ],
  webServer: {
    command: useProdServer ? 'npm run start' : 'npm run dev',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    stdout: 'pipe',
    stderr: 'pipe',
  },
});
