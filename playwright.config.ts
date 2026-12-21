import { defineConfig } from '@playwright/test';

/**
 * E2E-тесты приложения NewsAnalyzer.
 * Приложение хостится на GitHub Pages: https://tonsever.github.io/Diploma
 */
export default defineConfig({
  timeout: 30_000,
  expect: {
    timeout: 7_000,
  },
  fullyParallel: true,
  retries: 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    // Trailing slash важен: относительный путь ('index.html') разрешается в path baseURL (/Diploma/),
    // а не в корень origin (иначе GitHub Pages отдаст 404).
    baseURL: 'https://tonsever.github.io/Diploma/',
    viewport: { width: 1440, height: 900 },
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
});