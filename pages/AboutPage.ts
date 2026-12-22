import { Page, Locator } from '@playwright/test';

/**
 * Структура одной отрендеренной карточки коммита в карусели (a.swiper-slide-custom).
 * Фактическая DOM-иерархия — specs/about.spec.md, раздел 4.2.
 * ВНИМАНИЕ: класс `.git__paragraps` содержит опечатку (фактическое состояние приложения) — используется «как есть».
 */
export interface CommitCardData {
  /** Текст p.git__date (формат приложения «21 декабря, 2026»; см. регулярку в TC-03) */
  date: string;
  /** Текст p.git__author (commit.committer.name) */
  author: string;
  /** Текст p.git__mail (commit.committer.email) */
  email: string;
  /** Текст p.git__comment-text (commit.message) — прямой ребёнок слайда, НЕ внутри .git__paragraps */
  comment: string;
  /** href ссылки слайда (html_url коммита) */
  href: string | null;
  /** атрибут target ссылки слайда (_blank) */
  target: string | null;
  /** src изображения img.git__image (author.avatar_url) */
  avatarSrc: string | null;
  /** alt изображения img.git__image («аватар комментатора») */
  avatarAlt: string | null;
}

/**
 * Страница «О проекте» (about.html).
 * Расширенный POM по specs/about.spec.md, раздел 8.1.
 * Все локаторы хранятся только внутри этого класса (правило POM, см. AGENTS.md).
 * Публичные члены исходной минимальной версии (pageTitle, navHomeLink, navAboutLink,
 * open(), goHome()) сохранены без изменений — их использует tests/search.spec.ts.
 */
export class AboutPage {
  readonly page: Page;

  // --- Локаторы (только здесь!) ---

  /** Заголовок страницы «О проекте» (h3.client__title) */
  readonly pageTitle: Locator;
  /** Ссылка меню шапки «Главная» (в DOM header идет раньше footer → .first() детерминирован) */
  readonly navHomeLink: Locator;
  /** Ссылка меню шапки «О проекте» (активная) */
  readonly navAboutLink: Locator;

  /** Секция «О проекте» (section.client) */
  readonly clientSection: Locator;
  /** Абзацы секции «О проекте» (p.client__description) — 5 штук */
  readonly clientDescriptions: Locator;
  /** Секция «Используемые технологии» (section.technologies) */
  readonly technologiesSection: Locator;
  /** Заголовок «Используемые технологии» (h3.technologies__title) */
  readonly technologiesTitle: Locator;
  /** Иконки технологий (img.technologies__image) — 4 штуки */
  readonly technologyImages: Locator;
  /** Секция «Об авторе» (section.author) */
  readonly authorSection: Locator;
  /** Фото автора (img.author__image) */
  readonly authorImage: Locator;
  /** Заголовок «Об авторе» (h3.author__title) */
  readonly authorTitle: Locator;
  /** Абзацы «Об авторе» (p.author__description) — 3 штуки */
  readonly authorDescriptions: Locator;
  /** Секция истории коммитов (div.git-background → section.git) */
  readonly gitSection: Locator;
  /** Заголовок «История коммитов из GitHub» (h3.git__title) */
  readonly gitTitle: Locator;
  /** Внешняя ссылка «Открыть в Github >» (a.git__link) */
  readonly gitLink: Locator;
  /** Форма перехода на GitHub (form в .git-background, action/target=_blank) */
  readonly gitForm: Locator;
  /** Кнопка submit формы «Открыть в Github» (button.git__button) */
  readonly gitButton: Locator;
  /** Контейнер карусели Swiper (классы инициализации) */
  readonly swiperContainer: Locator;
  /** Обёртка слайдов (transform детектит прокрутку) */
  readonly swiperWrapper: Locator;
  /** Карточки коммитов (a.swiper-slide-custom); при loop:true содержат дубликаты */
  readonly commitSlides: Locator;
  /** Даты коммитов (p.git__date) */
  readonly commitDates: Locator;
  /** Аватары комментаторов (img.git__image) */
  readonly commitAvatars: Locator;
  /** Имена коммиттеров (p.git__author) */
  readonly commitAuthors: Locator;
  /** Email коммиттеров (p.git__mail) */
  readonly commitMails: Locator;
  /** Тексты коммитов (p.git__comment-text) */
  readonly commitComments: Locator;
  /** Bullets пагинации (.swiper-pagination-bullet) */
  readonly paginationBullets: Locator;
  /** Активный bullet (.swiper-pagination-bullet-active) */
  readonly activeBullet: Locator;
  /** Кнопка prev (.swiper-button-prev-custom) */
  readonly prevButton: Locator;
  /** Кнопка next (.swiper-button-next-custom) */
  readonly nextButton: Locator;
  /** Копирайт футера (p.footer__copyright) */
  readonly footerCopyright: Locator;
  /** Футер страницы (footer.footer) */
  readonly footerSection: Locator;
  /** Все 5 ссылок футера (a.footer__link, включая социальные) */
  readonly footerLinks: Locator;
  /** Ссылки социальных сетей футера (ul.footer__socialss a) */
  readonly footerSocialLinks: Locator;
  /** Иконки социальных сетей (img.footer__icon) */
  readonly footerSocialIcons: Locator;
  /** Логотип «NewsAnalyzer» в шапке (a.header__title) */
  readonly headerLogo: Locator;
  /** Активная ссылка меню шапки (.header__link_selected) */
  readonly headerSelectedLink: Locator;
  /** Ссылки меню шапки (.header__menu .header__link) — 2 штуки */
  readonly headerMenuLinks: Locator;

  constructor(page: Page) {
    this.page = page;
    this.pageTitle = page.locator('.client__title');
    this.navHomeLink = page.getByRole('link', { name: 'Главная' }).first();
    this.navAboutLink = page.getByRole('link', { name: 'О проекте' }).first();

    this.clientSection = page.locator('section.client');
    this.clientDescriptions = page.locator('.client__description');
    this.technologiesSection = page.locator('section.technologies');
    this.technologiesTitle = page.locator('.technologies__title');
    this.technologyImages = page.locator('.technologies__image');
    this.authorSection = page.locator('section.author');
    this.authorImage = page.locator('.author__image');
    this.authorTitle = page.locator('.author__title');
    this.authorDescriptions = page.locator('.author__description');
    this.gitSection = page.locator('.git-background');
    this.gitTitle = page.locator('.git__title');
    this.gitLink = page.locator('.git__link');
    this.gitForm = page.locator('.git-background form');
    this.gitButton = page.locator('.git__button');
    this.swiperContainer = page.locator('.swiper-container');
    this.swiperWrapper = page.locator('.swiper-wrapper-custom');
    this.commitSlides = page.locator('a.swiper-slide-custom');
    this.commitDates = page.locator('.git__date');
    this.commitAvatars = page.locator('img.git__image');
    this.commitAuthors = page.locator('.git__author');
    this.commitMails = page.locator('.git__mail');
    this.commitComments = page.locator('.git__comment-text');
    this.paginationBullets = page.locator('.swiper-pagination-bullet');
    this.activeBullet = page.locator('.swiper-pagination-bullet-active');
    this.prevButton = page.locator('.swiper-button-prev-custom');
    this.nextButton = page.locator('.swiper-button-next-custom');
    this.footerCopyright = page.locator('.footer__copyright');
    this.footerSection = page.locator('footer.footer');
    this.footerLinks = page.locator('.footer__link');
    this.footerSocialLinks = page.locator('.footer__socialss a');
    this.footerSocialIcons = page.locator('.footer__icon');
    this.headerLogo = page.locator('.header__title');
    this.headerSelectedLink = page.locator('.header__link_selected');
    this.headerMenuLinks = page.locator('.header__menu .header__link');
  }

  // --- Навигация ---

  /** Открыть страницу «О проекте» напрямую (относительный путь → /Diploma/about.html) */
  async open(): Promise<void> {
    await this.page.goto('about.html');
  }

  /** Вернуться на главную через меню шапки */
  async goHome(): Promise<void> {
    await this.navHomeLink.click();
  }

  /** Ссылка футера по её тексту (например, «Главная», «О проекте», «Яндекс.Практикум») */
  getFooterLink(text: string): Locator {
    return this.footerLinks.filter({ hasText: text }).first();
  }

  // --- Карусель коммитов: счётчики и состояние ---

  /** Количество всех элементов .swiper-slide-custom в DOM (включая loop-дубликаты — точное общее число не детерминировано) */
  async getCommitCount(): Promise<number> {
    return this.commitSlides.count();
  }

  /**
   * Уникальные href всех слайдов карусели в DOM-порядке — детерминированная метрика
   * карусели (loop:true создаёт дубликаты слайдов, общее число утверждать нельзя).
   */
  async getUniqueCommitHrefs(): Promise<string[]> {
    const hrefs = await this.commitSlides.evaluateAll((slides) =>
      slides.map((slide) => slide.getAttribute('href'))
    );
    return [...new Set(hrefs.filter((href): href is string => href !== null))];
  }

  /** Найти карточку(ы) коммита по href (html_url). При loop:true может соответствовать нескольким (дубликаты). */
  findCommitSlideByHref(href: string): Locator {
    return this.page.locator(`a.swiper-slide-custom[href=${JSON.stringify(href)}]`);
  }

  /** Данные карточки коммита (дата, автор, email, текст коммита, href/target, аватар) */
  async getCommitData(slide: Locator): Promise<CommitCardData> {
    const [date, author, email, comment, href, target, avatarSrc, avatarAlt] = await Promise.all([
      slide.locator('.git__date').textContent(),
      slide.locator('.git__author').textContent(),
      slide.locator('.git__mail').textContent(),
      slide.locator('.git__comment-text').textContent(),
      slide.getAttribute('href'),
      slide.getAttribute('target'),
      slide.locator('img.git__image').getAttribute('src'),
      slide.locator('img.git__image').getAttribute('alt'),
    ]);
    return {
      date: date ?? '',
      author: author ?? '',
      email: email ?? '',
      comment: comment ?? '',
      href,
      target,
      avatarSrc,
      avatarAlt,
    };
  }

  /** Дождаться появления первого слайда карусели (явное ожидание асинхронного рендера, не sleep) */
  async waitForCommitsLoaded(timeout?: number): Promise<void> {
    await this.commitSlides.first().waitFor({ state: 'visible', timeout });
  }

  /**
   * Дождаться подтверждения пустой карусели (негативные сценарии: ошибка API, author:null).
   * Возвращает true, если за timeout слайдов так и не появилось.
   */
  async waitForNoCommits(timeout = 5_000): Promise<boolean> {
    const deadline = Date.now() + timeout;
    while (Date.now() < deadline) {
      if ((await this.commitSlides.count()) > 0) {
        return false;
      }
      await this.page.waitForTimeout(250);
    }
    return (await this.commitSlides.count()) === 0;
  }

  /** Количество bullets пагинации */
  async getBulletsCount(): Promise<number> {
    return this.paginationBullets.count();
  }

  /** Количество активных bullets (должно быть ровно 1 при инициализированной карусели) */
  async getActiveBulletsCount(): Promise<number> {
    return this.activeBullet.count();
  }

  /** Индекс активного bullets (-1, если нет активного) */
  async getActiveBulletIndex(): Promise<number> {
    return this.paginationBullets.evaluateAll((bullets) =>
      bullets.findIndex((bullet) => bullet.classList.contains('swiper-pagination-bullet-active'))
    );
  }

  /** Атрибут style обёртки слайдов (детект прокрутки через transform) */
  async getWrapperTransform(): Promise<string | null> {
    return this.swiperWrapper.getAttribute('style');
  }

  /** Клик по кнопке next карусели */
  async clickNextSlide(): Promise<void> {
    await this.nextButton.click();
  }

  /** Клик по кнопке prev карусели */
  async clickPrevSlide(): Promise<void> {
    await this.prevButton.click();
  }

  /** Инициализирован ли Swiper (контейнер получил класс swiper-container-initialized) */
  async isCarouselInitialized(): Promise<boolean> {
    const classes = ((await this.swiperContainer.getAttribute('class')) ?? '').split(/\s+/);
    return classes.includes('swiper-container-initialized');
  }

  // --- Контент страницы ---

  /** Текст активной ссылки меню шапки (пустая строка, если активной нет) */
  async getHeaderSelectedLinkText(): Promise<string> {
    if ((await this.headerSelectedLink.count()) === 0) {
      return '';
    }
    return ((await this.headerSelectedLink.first().textContent()) ?? '').trim();
  }

  /** Alt-тексты всех иконок технологий (в DOM-порядке) */
  async getTechnologyImagesAlt(): Promise<string[]> {
    const alts = await this.technologyImages.evaluateAll((images) =>
      images.map((image) => image.getAttribute('alt'))
    );
    return alts as string[];
  }

  /** Атрибуты href/target произвольной ссылки (утилитарный метод проверки внешних/внутренних ссылок) */
  async getLinkAttrs(link: Locator): Promise<{ href: string | null; target: string | null }> {
    return {
      href: await link.getAttribute('href'),
      target: await link.getAttribute('target'),
    };
  }
}