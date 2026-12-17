import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.spec.ts',
  outputDir: 'test-results',
  workers: 2,
  use: {
    baseURL: process.env.BASE_URL ?? 'http://127.0.0.1:4322',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { browserName: 'chromium', channel: 'chrome' },
      testIgnore: '**/media/**',
    },
    {
      name: 'webkit',
      use: {
        browserName: 'webkit',
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      },
      testIgnore: '**/media/**',
    },
    {
      name: 'media-webkit',
      use: {
        browserName: 'webkit',
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      },
      testMatch: '**/media/**',
    },
    {
      name: 'media',
      use: {
        browserName: 'chromium',
        channel: 'chrome',
        viewport: { width: 390, height: 844 },
        isMobile: true,
      },
      testMatch: '**/media/**',
    },
  ],
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: 'bun run preview --host 127.0.0.1 --port 4322 --ignore-lock',
        url: 'http://127.0.0.1:4322',
        timeout: 30000,
        reuseExistingServer: false,
      },
})
