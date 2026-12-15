import { defineConfig, devices } from '@playwright/test';
import { basePlaywrightConfig, E2E_SERVER_TIMEOUT } from '../../tools/playwright/playwright.base';
import { e2ePort } from '../../tools/playwright/free-port';
import { CONTACT_DEVICE_PROJECTS, CONTACT_DEVICES_SPEC } from './playwright.contact-devices';

const E2E_PORT = e2ePort(4201);
const BASE_URL = `http://localhost:${E2E_PORT}`;
const isCI = !!process.env['CI'];

export default defineConfig({
  ...basePlaywrightConfig,
  testDir: './e2e',
  expect: isCI
    ? basePlaywrightConfig.expect
    : { ...basePlaywrightConfig.expect, timeout: 5000 },
  projects: [
    {
      name: 'desktop',
      testIgnore: CONTACT_DEVICES_SPEC,
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } }
    },
    {
      name: 'mobile',
      testIgnore: CONTACT_DEVICES_SPEC,
      use: { ...devices['Pixel 5'], viewport: { width: 375, height: 844 } }
    },
    {
      name: 'desktop-safari',
      testIgnore: CONTACT_DEVICES_SPEC,
      use: { ...devices['Desktop Safari'], viewport: { width: 1440, height: 900 } }
    },
    {
      name: 'mobile-safari',
      testIgnore: CONTACT_DEVICES_SPEC,
      use: {
        ...devices['iPhone 15 Pro'],
        viewport: { width: 402, height: 874 },
        isMobile: true,
        hasTouch: true
      }
    },
    ...CONTACT_DEVICE_PROJECTS
  ],
  use: {
    ...basePlaywrightConfig.use,
    baseURL: BASE_URL,
    ...(isCI ? {} : { actionTimeout: 5000, navigationTimeout: 10000 })
  },
  webServer: {
    command: `npx nx run ibid-website:serve-e2e --port=${E2E_PORT}`,
    cwd: '../..',
    url: BASE_URL,
    reuseExistingServer: false,
    timeout: E2E_SERVER_TIMEOUT,
    stdout: 'pipe',
    stderr: 'pipe'
  }
});
