import { defineConfig } from '@playwright/test'

const baseURL = 'http://127.0.0.1:5185'
export default defineConfig({
  testDir: './tests',
  reporter: 'list',
  use: {
    baseURL,
    ...(process.env.PW_BROWSER === 'webkit'
      ? { browserName: 'webkit' as const }
      : { channel: process.env.PW_CHANNEL || 'chromium' }),
    reducedMotion: 'reduce',
    screenshot: 'only-on-failure',
    actionTimeout: 4500,
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 950 } } },
    {
      name: 'mobile',
      use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
    },
  ],
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 5185 --strictPort',
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 15000,
  },
})
