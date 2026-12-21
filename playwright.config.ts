import { defineConfig } from '@playwright/test';
const prefix = (process.env.BASE_PATH || '/').replace(/\/?$/, '/');
const baseURL = `http://127.0.0.1:4321${prefix}`;
export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  workers: 3,
  timeout: 65000,
  reporter: 'line',
  use: {
    baseURL,
    channel: process.env.PW_CHANNEL || (process.platform === 'win32' ? 'msedge' : undefined),
  },
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 4321',
    url: baseURL,
    reuseExistingServer: true,
    timeout: 30000,
  },
});
