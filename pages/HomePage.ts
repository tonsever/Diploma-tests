import { Page, Locator } from '@playwright/test';

/**
 * Данные одной отрендеренной карточки новости (a.cards__item).
 */
export interface NewsCardData {
  /** Текст заголовка (h3.cards__title) */
  title: string;
  /** Текст описания (p.cards__description) */
  description: string;
  /** Текст источника (p.cards__source) */
  source: string;
  /** Текст даты (p.cards__date), формат приложения («31 дек., 2026»-style) */
  date: string;
  /** href ссылки карточки */
  href: string | null;
  /** src изображения (img.cards__image) */
  imageSrc: string | null;
  /** атрибут target ссылки */
  target: string | null;
}

/**
 * Главная страница NewsAnalyzer: поиск новостей.
 *
 * Все локаторы хранятся только внутри этого класса (правило POM, см. AGENTS.md).
 * Стратегия локаторов — specs/search.spec.md, раздел 5:
 * role+accessible name → placeholder → текст → BEM-классы.
 */
export class HomePage {
  readonly page: Page;

  // --- Локаторы (только здесь!) ---

  /** Поле поиска: единственное input, ориентир — placeholder (label/aria нет) */
  readonly searchInput: Locator;
  /** Кнопка «Искать» (type=submit, изначально disabled) */
  readonly searchButton: Locator;
  /** Сообщение «Нужно ввести ключевое слово» (скрыто CSS, JS переключает inline-стилем) */
  readonly searchError: Locator;
  /** Заголовок страницы «Что в мире творится?» */
  readonly searchTitle: Locator;
  /** Секция загрузки «Идет поиск новостей...» (показывается классом .loader_is-visible) */
  readonly loader: Locator;
  /** Блок результатов (показывается классом .result-background_is-visible) */
  readonly resultsBlock: Locator;
  /** Заголовок «Результаты поиска» */
  readonly resultsTitle: Locator;
  /** Ссылка «Посмотреть аналитику >» → dailychart.html */
  readonly analyticsLink: Locator;
  /** Карточки новостей a.cards__item */
  readonly newsCards: Locator;
  /** Секция «Ничего не найдено» (показывается классом .no-result_is-visible) */
  readonly noResult: Locator;
  /** Секция «Ошибка!» (показывается классом .error_is-visible) */
  readonly errorBlock: Locator;
  /** Кнопка «Показать еще» (после загрузки всех новостей получает .button_disabled = display:none) */
  readonly showMoreButton: Locator;
  /** Ссылка меню шапки «О проекте» (в DOM header идет раньше footer → .first() детерминирован) */
  readonly navAboutLink: Locator;
  /** Ссылка меню шапки «Главная» */
  readonly navHomeLink: Locator;

  constructor(page: Page) {
    this.page = page;
    this.searchInput = page.getByPlaceholder('Введите тему новости');
    this.searchButton = page.getByRole('button', { name: 'Искать' });
    this.searchError = page.locator('.search__error');
    this.searchTitle = page.getByRole('heading', { level: 1, name: 'Что в мире творится?' });
    this.loader = page.locator('section.loader');
    this.resultsBlock = page.locator('.result-background');
    this.resultsTitle = page.locator('.result__title');
    this.analyticsLink = page.locator('.result__link');
    this.newsCards = page.locator('a.cards__item');
    this.noResult = page.locator('section.no-result');
    this.errorBlock = page.locator('section.error');
    this.showMoreButton = page.locator('.showmore button');
    this.navAboutLink = page.getByRole('link', { name: 'О проекте' }).first();
    this.navHomeLink = page.getByRole('link', { name: 'Главная' }).first();
  }

  // --- Навигация ---

  /** Открыть главную страницу (относительный путь разрешается в baseURL → /Diploma/index.html) */
  async open(): Promise<void> {
    await this.page.goto('index.html');
  }

  /** Перейти на страницу «О проекте» через меню шапки */
  async goToAbout(): Promise<void> {
    await this.navAboutLink.click();
  }

  // --- Поиск ---

  /** Ввести ключевое слово в поле поиска (fill генерирует событие input → валидация кнопки) */
  async searchKeyword(keyword: string): Promise<void> {
    await this.searchInput.fill(keyword);
  }

  /** Отправить форму: клик по кнопке «Искать» */
  async submitSearch(): Promise<void> {
    await this.searchButton.click();
  }

  /** Отправить форму нажатием Enter в поле ввода (нативный submit формы) */
  async searchByEnter(): Promise<void> {
    await this.searchInput.press('Enter');
  }

  /** Состояние кнопки «Искать»: enabled ⇔ не disabled */
  async isSearchButtonEnabled(): Promise<boolean> {
    return this.searchButton.isEnabled();
  }

  /** Видимость сообщения об ошибке ввода .search__error */
  async getSearchErrorVisibility(): Promise<boolean> {
    return this.searchError.isVisible();
  }

  /** Текущее значение поля поиска */
  async getSearchInputValue(): Promise<string> {
    return (await this.searchInput.inputValue()) ?? '';
  }

  // --- Состояния поиска ---

  /** Дождаться появления блока результатов (.result-background_is-visible) */
  async waitForResults(): Promise<void> {
    await this.resultsBlock.waitFor({ state: 'visible' });
  }

  /** Дождаться появления секции «Ничего не найдено» */
  async waitForNoResult(): Promise<void> {
    await this.noResult.waitFor({ state: 'visible' });
  }

  /** Дождаться появления секции «Ошибка!» */
  async waitForError(): Promise<void> {
    await this.errorBlock.waitFor({ state: 'visible' });
  }

  /** Дождаться исчезновения лоадера */
  async waitForLoaderHidden(timeout?: number): Promise<void> {
    await this.loader.waitFor({ state: 'hidden', timeout });
  }

  // --- Результаты / пагинация ---

  /** Количество отрендеренных карточек новостей */
  async getCardsCount(): Promise<number> {
    return this.newsCards.count();
  }

  /** Тексты заголовков всех карточек в DOM-порядке */
  async getCardTitles(): Promise<string[]> {
    return this.newsCards.locator('.cards__title').allTextContents();
  }

  /** Данные карточки по индексу (заголовок, описание, источник, дата, href, картинка, target) */
  async getCardData(index: number): Promise<NewsCardData> {
    const card = this.newsCards.nth(index);
    const title = (await card.locator('.cards__title').textContent()) ?? '';
    const description = (await card.locator('.cards__description').textContent()) ?? '';
    const source = (await card.locator('.cards__source').textContent()) ?? '';
    const date = (await card.locator('.cards__date').textContent()) ?? '';
    const href = await card.getAttribute('href');
    const imageSrc = await card.locator('.cards__image').getAttribute('src');
    const target = await card.getAttribute('target');
    return { title, description, source, date, href, imageSrc, target };
  }

  /** Клик по кнопке «Показать еще» */
  async clickShowMore(): Promise<void> {
    await this.showMoreButton.click();
  }

  /** Видимость кнопки догрузки (false когда display:none через .button_disabled или когда блок результатов скрыт) */
  async isShowMoreVisible(): Promise<boolean> {
    return this.showMoreButton.isVisible();
  }
}