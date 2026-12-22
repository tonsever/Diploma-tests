import { test as base } from '@playwright/test';
import { HomePage } from './pages/HomePage';
import { AboutPage } from './pages/AboutPage';

/**
 * Форма мок-статьи в формате NewsAPI (как ожидает приложение):
 * { source: { name }, title, description, url, urlToImage, publishedAt }
 */
export interface NewsArticle {
  source: { name: string };
  title: string;
  description: string;
  url: string;
  urlToImage: string | null;
  publishedAt: string;
}

/**
 * Паттерн перехвата API новостей NewsAnalyzer.
 * Если приложение переедет на другой бэкенд — обновить здесь (единая точка).
 */
export const NEWS_API_PATTERN = '**/nomoreparties.co/news/v2/everything**';

/** 1x1 PNG (data URI) — используется как urlToImage в моках, чтобы картинка гарантированно «загрузилась»
 *  и onerror-фолбэк приложения не подменил src. */
const TINY_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

/** Детерминированная мок-статья №i (0-based). У каждой третьей (i % 3 === 2) urlToImage = null —
 *  приложение должно подставить ./images/not-found.png. */
export function makeArticle(i: number): NewsArticle {
  return {
    source: { name: `Source ${i + 1}` },
    title: `Article ${i + 1}: Test headline`,
    description: `Description of article ${i + 1}.`,
    url: `https://example.com/news/${i + 1}`,
    urlToImage: i % 3 === 2 ? null : TINY_PNG,
    publishedAt: '2026-12-15T10:00:00.000Z',
  };
}

/** Фабрика массива из `count` детерминированных мок-статей (порядок сохраняется). */
export function makeArticles(count: number): NewsArticle[] {
  return Array.from({ length: count }, (_, i) => makeArticle(i));
}

export type NewsApiMockOptions = {
  /** HTTP-статус ответа мок-API (по умолчанию 200). >= 400 имитирует ошибку сервера. */
  status?: number;
  /** Фабрика статей в зависимости от параметра запроса q (по умолчанию 5 статей). */
  articlesFactory?: (query: string) => NewsArticle[];
};

/** Возвращаемое значение фикстуры mockNewsApi: массив URL фактических запросов к API. */
export type MockNewsApiInstaller = (options?: NewsApiMockOptions) => { requests: string[] };

// --- GitHub commits mock (specs/about.spec.md, раздел 8.2) ---

/**
 * Паттерн перехвата GitHub API коммитов (единая точка; если репозиторий сменится — обновить здесь).
 */
export const GITHUB_API_PATTERN = '**/api.github.com/repos/tonsever/Diploma/commits**';

/**
 * Форма коммита GitHub API (то поле, которое читает приложение: specs/about.spec.md, раздел 4.2).
 */
export interface GitHubCommit {
  sha: string;
  html_url: string;
  /** null воспроизводит хрупкость рендера (TC-11): приложение читает author.avatar_url без защиты. */
  author: { avatar_url: string } | null;
  commit: {
    committer: { name: string; email: string; date: string };
    message: string;
  };
}

/**
 * Детерминированный мок-коммит №i (0-based) в формате GitHub API.
 * opts.withNullAuthor → author = null (сценарий TC-11).
 */
export function makeCommit(i: number, opts?: { withNullAuthor?: boolean }): GitHubCommit {
  const sha = `mockcommit${String(i).padStart(4, '0')}`;
  return {
    sha,
    html_url: `https://github.com/tonsever/Diploma/commit/${sha}`,
    author: opts?.withNullAuthor ? null : { avatar_url: TINY_PNG },
    commit: {
      committer: {
        name: `Committer ${i + 1}`,
        email: `committer${i + 1}@example.com`,
        date: '2026-12-21T10:00:00.000Z',
      },
      message: `Commit message ${i + 1}`,
    },
  };
}

/**
 * Фабрика массива из `count` детерминированных мок-коммитов (порядок сохраняется).
 * opts.nullAuthorAt — индексы коммитов (0-based), у которых author = null (TC-11).
 */
export function makeCommits(count: number, opts?: { nullAuthorAt?: number[] }): GitHubCommit[] {
  const nullAuthorAt = new Set(opts?.nullAuthorAt ?? []);
  return Array.from({ length: count }, (_, i) => makeCommit(i, { withNullAuthor: nullAuthorAt.has(i) }));
}

export type GitHubApiMockOptions = {
  /** HTTP-статус ответа мок-API (по умолчанию 200; >= 400 имитирует ошибку/rate-limit). */
  status?: number;
  /** Имитация сетевой ошибки (route.abort()). */
  abort?: boolean;
  /** Фабрика коммитов (по умолчанию makeCommits(20)). */
  commitsFactory?: () => GitHubCommit[];
};

/** Возвращаемое значение фикстуры mockGitHubApi: массив URL фактических запросов к API. */
export type MockGitHubApiInstaller = (options?: GitHubApiMockOptions) => { requests: string[] };

type MyFixtures = {
  homePage: HomePage;
  aboutPage: AboutPage;
  /** Устанавливает page.route на API новостей; возвращает функцию-установщик с накопителем запросов. */
  mockNewsApi: MockNewsApiInstaller;
  /** Устанавливает page.route на GitHub API коммитов; возвращает функцию-установщик с накопителем запросов. */
  mockGitHubApi: MockGitHubApiInstaller;
};

export const test = base.extend<MyFixtures>({
  homePage: async ({ page }, use) => {
    await use(new HomePage(page));
  },
  aboutPage: async ({ page }, use) => {
    await use(new AboutPage(page));
  },
  mockNewsApi: async ({ page }, use) => {
    const install: MockNewsApiInstaller = (options = {}) => {
      const requests: string[] = [];
      const { status = 200, articlesFactory = () => makeArticles(5) } = options;

      page.route(NEWS_API_PATTERN, (route) => {
        requests.push(route.request().url());
        const query = new URL(route.request().url()).searchParams.get('q') ?? '';
        const articles = articlesFactory(query);

        if (status >= 400) {
          route.fulfill({
            status,
            contentType: 'application/json',
            body: JSON.stringify({ status: 'error', message: 'Mocked server error' }),
          });
        } else {
          route.fulfill({
            status,
            contentType: 'application/json',
            body: JSON.stringify({ status: 'ok', totalResults: articles.length, articles }),
          });
        }
      });

      return { requests };
    };

    await use(install);
  },
  mockGitHubApi: async ({ page }, use) => {
    const install: MockGitHubApiInstaller = (options = {}) => {
      const requests: string[] = [];
      const { status = 200, abort = false, commitsFactory = () => makeCommits(20) } = options;

      page.route(GITHUB_API_PATTERN, (route) => {
        requests.push(route.request().url());

        if (abort) {
          route.abort();
          return;
        }

        route.fulfill({
          status,
          contentType: 'application/json',
          body: JSON.stringify(commitsFactory()),
        });
      });

      return { requests };
    };

    await use(install);
  },
});

export { expect } from '@playwright/test';