import { defineConfig } from '@playwright/test'

const PORT = 4173

/**
 * E2Eテスト（設計書のテスト方針）。ビルドしたアプリを vite preview で配信し、スマホの画面サイズで操作する。
 * ローカルでは手元のMicrosoft Edgeを使い、ブラウザのダウンロードを不要にする。CIではPlaywrightのChromiumを使う。
 */
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel: process.env.CI ? undefined : 'msedge',
    viewport: { width: 360, height: 740 },
    isMobile: true,
    hasTouch: true,
    locale: 'ja-JP',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: `npm run build && npm run preview -- --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
})
