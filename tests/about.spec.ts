// spec: specs/about.spec.md
//
// Сценарии: страница «О проекте» (about.html) приложения NewsAnalyzer (https://tonsever.github.io/Diploma).
// Тесты импортируют test/expect из ../fixtures (test.extend + POM), локаторы — только в pages/.
// Логические этапы сценариев сгруппированы в test.step (правила AGENTS.md): имена шагов —
// от лица пользователя, каждый шаг — логический этап (не каждое действие), box не используется.
// Фактические наблюдения приложения зафиксированы в JSDoc соответствующих тестов (план, разделы 4.3 и 9).

import { test, expect, makeArticles, makeCommits } from '../fixtures';

test.describe('Страница «О проекте»', () => {
  /**
   * TC-01 ✅ Загрузка страницы и начальное состояние.
   * Title вкладки «About», активная ссылка меню «О проекте», все секции видимы, футер из 5 ссылок.
   */
  test('TC-01: Загрузка страницы и начальное состояние', async ({ page, aboutPage, mockGitHubApi }) => {
    // Предусловие: GitHub API замочен (25 коммитов — детерминированность)
    mockGitHubApi({ commitsFactory: () => makeCommits(25) });

    await test.step('Открыть страницу «О проекте»', async () => {
      await aboutPage.open();
    });

    await test.step('Проверить заголовок вкладки, шапку и активную ссылку меню', async () => {
      // Title вкладки и URL
      await expect(page).toHaveTitle('About');
      expect(aboutPage.page.url()).toMatch(/about\.html$/);

      // Шапка: логотип «NewsAnalyzer» (ссылка на index.html), меню из двух ссылок
      await expect(aboutPage.headerLogo).toHaveText('NewsAnalyzer');
      const logoAttrs = await aboutPage.getLinkAttrs(aboutPage.headerLogo);
      expect(logoAttrs.href).toBe('index.html');
      expect(logoAttrs.target).toBeNull();
      await expect(aboutPage.headerMenuLinks).toHaveCount(2);

      // Активная ссылка меню — «О проекте» (классы _selected), у «Главная» — нет
      expect(await aboutPage.getHeaderSelectedLinkText()).toBe('О проекте');
      await expect(aboutPage.navAboutLink).toHaveClass(/header__link_selected/);
      expect((await aboutPage.getLinkAttrs(aboutPage.navAboutLink)).href).toBe('about.html');
      await expect(aboutPage.navHomeLink).not.toHaveClass(/header__link_selected/);
      expect((await aboutPage.getLinkAttrs(aboutPage.navHomeLink)).href).toBe('index.html');
    });

    await test.step('Проверить видимость всех секций и футер', async () => {
      // Все статические секции видимы
      await expect(aboutPage.clientSection).toBeVisible();
      await expect(aboutPage.technologiesSection).toBeVisible();
      await expect(aboutPage.authorSection).toBeVisible();
      await expect(aboutPage.gitSection).toBeVisible();
      await expect(aboutPage.footerSection).toBeVisible();
      await expect(aboutPage.pageTitle).toHaveText('О проекте');

      // Футер: копирайт и количество ссылок
      await expect(aboutPage.footerCopyright).toHaveText('© 2020. Anton Severinenko');
      await expect(aboutPage.footerLinks).toHaveCount(5);
    });
  });

  /**
   * TC-02 ✅ Контент статических секций.
   * 5 абзацев «О проекте», 4 иконки технологий (src/alt/загрузка), блок «Об авторе», футер.
   * Наблюдение: в имени файла иконки CSS кириллическая «с» (./images/сss.png) — фактическое
   * состояние приложения, src проверяется «как есть» (план, раздел 9, п.6).
   */
  test('TC-02: Контент статических секций', async ({ aboutPage, mockGitHubApi }) => {
    mockGitHubApi(); // любой успешный мок (карусель в этом тесте не проверяется)

    await test.step('Открыть страницу «О проекте»', async () => {
      await aboutPage.open();
    });

    await test.step('Проверить секцию «О проекте»', async () => {
      // Ровно 5 абзацев, первый содержит «дипломный проект студента Яндекс.Практикума»
      await expect(aboutPage.clientDescriptions).toHaveCount(5);
      await expect(aboutPage.clientDescriptions.first()).toContainText('дипломный проект студента Яндекс.Практикума');
    });

    await test.step('Проверить иконки технологий', async () => {
      // Заголовок и количество
      await expect(aboutPage.technologiesTitle).toHaveText('Используемые технологии');
      await expect(aboutPage.technologyImages).toHaveCount(4);

      // Alt-тексты
      expect(await aboutPage.getTechnologyImagesAlt()).toEqual([
        'иконка html',
        'иконка css',
        'иконка Java Script',
        'иконка Webpack',
      ]);

      // Загрузка (naturalWidth > 0) и src «как есть»: html, css (кириллическая «с»), js, wp
      const expectedSrcs = ['./images/html.png', './images/сss.png', './images/js.png', './images/wp.png'];
      for (let i = 0; i < 4; i++) {
        const image = aboutPage.technologyImages.nth(i);
        expect(await image.evaluate((el) => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
        expect(await image.getAttribute('src')).toBe(expectedSrcs[i]);
      }
    });

    await test.step('Проверить блок «Об авторе»', async () => {
      // Заголовок, фото (загружено, alt «фото автора»), 3 абзаца
      await expect(aboutPage.authorTitle).toHaveText('Об авторе');
      await expect(aboutPage.authorImage).toHaveAttribute('alt', 'фото автора');
      expect(await aboutPage.authorImage.evaluate((el) => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
      await expect(aboutPage.authorDescriptions).toHaveCount(3);
      await expect(aboutPage.authorDescriptions.first()).toContainText('Здравствуйте');
    });

    await test.step('Проверить ссылки футера', async () => {
      // 5 ссылок; «Яндекс.Практикум» c target=_blank, внутренние — без target
      await expect(aboutPage.footerLinks).toHaveCount(5);
      expect((await aboutPage.getLinkAttrs(aboutPage.getFooterLink('Яндекс.Практикум'))).href).toBe(
        'https://praktikum.yandex.ru/'
      );
      expect((await aboutPage.getLinkAttrs(aboutPage.getFooterLink('Яндекс.Практикум'))).target).toBe('_blank');
      expect((await aboutPage.getLinkAttrs(aboutPage.getFooterLink('Главная'))).href).toBe('index.html');
      expect((await aboutPage.getLinkAttrs(aboutPage.getFooterLink('Главная'))).target).toBeNull();
      expect((await aboutPage.getLinkAttrs(aboutPage.getFooterLink('О проекте'))).href).toBe('about.html');
      expect((await aboutPage.getLinkAttrs(aboutPage.getFooterLink('О проекте'))).target).toBeNull();

      // Социальные ссылки футера: github и facebook, обе c target=_blank
      await expect(aboutPage.footerSocialLinks).toHaveCount(2);
      const socialAlts = await aboutPage.footerSocialIcons.evaluateAll((icons) =>
        icons.map((icon) => icon.getAttribute('alt'))
      );
      expect(socialAlts).toEqual(['гитхаб', 'фейсбук']);
      expect((await aboutPage.getLinkAttrs(aboutPage.footerSocialLinks.nth(0))).href).toBe('https://github.com/tonsever');
      expect((await aboutPage.getLinkAttrs(aboutPage.footerSocialLinks.nth(0))).target).toBe('_blank');
      expect((await aboutPage.getLinkAttrs(aboutPage.footerSocialLinks.nth(1))).href).toBe(
        'https://www.facebook.com/yandex.praktikum/'
      );
      expect((await aboutPage.getLinkAttrs(aboutPage.footerSocialLinks.nth(1))).target).toBe('_blank');
    });
  });

  /**
   * TC-03 ✅ Карусель коммитов: рендер 20 карточек (позитив, мок 25 коммитов → slice(0, 20)).
   * Наблюдение: при loop:true Swiper дублирует слайды (для 20 коммитов в DOM ~60 элементов),
   * детерминированная метрика — уникальные href (план, раздел 4.3.6).
   */
  test('TC-03: Карусель коммитов — рендер 20 карточек (мок 25 коммитов)', async ({ aboutPage, mockGitHubApi }) => {
    // Предусловие: мок GitHub API с 25 коммитами (25 > 20 — проверка усечения slice(0, 20))
    const commits = makeCommits(25);
    const { requests } = mockGitHubApi({ commitsFactory: () => commits });

    await test.step('Открыть страницу и дождаться загрузки карусели', async () => {
      await aboutPage.open();
      // Явное ожидание асинхронного рендера (не sleep)
      await aboutPage.waitForCommitsLoaded();
    });

    await test.step('Проверить количество и порядок коммитов', async () => {
      // Уникальных href — ровно 20, совпадают с html_url первых 20 коммитов мока
      const uniqueHrefs = await aboutPage.getUniqueCommitHrefs();
      expect(uniqueHrefs).toHaveLength(20);
      expect(new Set(uniqueHrefs)).toEqual(new Set(commits.slice(0, 20).map((commit) => commit.html_url)));

      // Общее число слайдов в DOM >= 20 (точное число не утверждается: loop-дубликаты)
      expect(await aboutPage.getCommitCount()).toBeGreaterThanOrEqual(20);
    });

    await test.step('Проверить структуру карточки первого коммита', async () => {
      // Дата/аватар/автор/email/коммент/href/target
      const firstSlide = aboutPage.findCommitSlideByHref(commits[0].html_url);
      expect(await firstSlide.count()).toBeGreaterThanOrEqual(1);
      await expect(firstSlide.first()).toBeVisible();
      const data = await aboutPage.getCommitData(firstSlide.first());
      expect(data.date).toMatch(/^\d{1,2}\s+[а-яё]+,\s*\d{4}$/); // фактический формат: «21 декабря, 2026»
      expect(data.href).toBe(commits[0].html_url);
      expect(data.target).toBe('_blank');
      expect(data.avatarSrc).toBe(commits[0].author?.avatar_url);
      expect(data.avatarAlt).toBe('аватар комментатора');
      expect(data.author).toBe(commits[0].commit.committer.name);
      expect(data.email).toBe(commits[0].commit.committer.email);
      expect(data.comment).toBe(commits[0].commit.message);
    });

    await test.step('Проверить пагинацию и инициализацию Swiper', async () => {
      // Bullets: не менее 1, активный ровно один
      expect(await aboutPage.getBulletsCount()).toBeGreaterThanOrEqual(1);
      expect(await aboutPage.getActiveBulletsCount()).toBe(1);

      // Признаки инициализации Swiper у контейнера
      expect(await aboutPage.isCarouselInitialized()).toBe(true);
    });

    await test.step('Проверить усечение до 20 коммитов', async () => {
      // Карточки 21-го коммита мока нет; запрос к GitHub API ушёл ровно один раз
      expect(await aboutPage.findCommitSlideByHref(commits[20].html_url).count()).toBe(0);
      expect(requests).toHaveLength(1);
    });
  });

  /**
   * TC-04 ✅ Карусель коммитов: навигация (next/prev, loop, bullets).
   * Наблюдения (фактическое поведение приложения):
   * 1. Bullets НЕ кликабельны (pagination.clickable: false по умолчанию в Swiper) —
   *    клик по bullet не переключает слайд (потенциальный UX-дефект; план, раздел 4.3.7).
   * 2. Клики по next/prev во время 300ms-transition игнорируются каруселью (быстрые клики
   *    «слипаются»); с паузой ≥ длительности transition (~350ms) каждый клик листает слайд.
   *    Поэтому серия кликов выполняется с выдержкой пауз — детерминированно.
   */
  test('TC-04: Карусель коммитов — навигация (next/prev, loop, bullets)', async ({ aboutPage, mockGitHubApi }) => {
    // Предусловие: мок GitHub API с 20 коммитами
    const commits = makeCommits(20);
    mockGitHubApi({ commitsFactory: () => commits });

    // Переменные, общие между шагами
    let initialTransform: string | null = null;
    let afterNext: string | null = null;
    const activeIndices: number[] = [];
    let bulletsCount = 0;

    await test.step('Открыть страницу и дождаться рендера слайдов', async () => {
      await aboutPage.open();
      await aboutPage.waitForCommitsLoaded();
      initialTransform = await aboutPage.getWrapperTransform();
    });

    await test.step('Проверить перелистывание кнопки next и возврата prev', async () => {
      // Клик next (с паузой ≥ 300ms transition) — transform изменился
      await aboutPage.clickNextSlide();
      await aboutPage.page.waitForTimeout(350);
      afterNext = await aboutPage.getWrapperTransform();
      expect(afterNext).not.toBe(initialTransform);

      // Клик prev — transform снова изменился (возврат прокрутки)
      await aboutPage.clickPrevSlide();
      await aboutPage.page.waitForTimeout(350);
      expect(await aboutPage.getWrapperTransform()).not.toBe(afterNext);
    });

    await test.step('Проверить серию кликов next, loop и активный bullet', async () => {
      // Серия кликов next (10 > числа bullets=7): активный bullet всегда существует и ровно один,
      // индекс меняется при прокрутке, loop обеспечивает «бесконечную» прокрутку (индекс зацикливается)
      bulletsCount = await aboutPage.getBulletsCount();
      expect(bulletsCount).toBeGreaterThanOrEqual(1);
      for (let i = 0; i < 10; i++) {
        await aboutPage.clickNextSlide();
        await aboutPage.page.waitForTimeout(350);
        expect(await aboutPage.getActiveBulletsCount()).toBe(1);
        const index = await aboutPage.getActiveBulletIndex();
        expect(index).toBeGreaterThanOrEqual(0);
        expect(index).toBeLessThan(bulletsCount);
        activeIndices.push(index);
      }
      // Индекс активного bullet меняется при прокрутке
      expect(new Set(activeIndices).size).toBeGreaterThanOrEqual(2);
      // Loop работает: за 10 кликов (больше числа bullets) индекс хотя бы раз зациклился (<= предыдущего)
      expect(activeIndices.some((value, i) => i > 0 && value <= activeIndices[i - 1])).toBe(true);

      // Loop не «заканчивается» — карточка первого коммита мока по-прежнему присутствует в DOM
      expect(await aboutPage.findCommitSlideByHref(commits[0].html_url).count()).toBeGreaterThanOrEqual(1);
    });

    await test.step('Зафиксировать: клик по bullet не переключает слайд', async () => {
      // Наблюдение: bullets не кликабельны (pagination.clickable: false) — фактическое
      // поведение приложения, зафиксировано как потенциальный UX-дефект
      const transformBeforeBulletClick = await aboutPage.getWrapperTransform();
      await aboutPage.paginationBullets.first().click();
      expect(await aboutPage.getWrapperTransform()).toBe(transformBeforeBulletClick);
    });
  });

  /**
   * TC-05 ✅ Карусель коммитов: ошибка API — вариант (а) HTTP 403 (исчерпание rate-limit).
   * Фактическое поведение: карусель пуста (0 слайдов, 0 bullets, контейнер не инициализирован),
   * пользовательского сообщения об ошибке НЕТ, ошибка только в console.log (план, раздел 4.3.8).
   * Наблюдение для разработки: «пустая карусель без объяснения причин» — дефект UX.
   */
  test('TC-05: Ошибка API (403 rate-limit) — пустая карусель без user-facing ошибки', async ({ page, aboutPage, mockGitHubApi }) => {
    // Предусловие: мок GitHub API отвечает 403 (имитация исчерпания rate-limit)
    mockGitHubApi({ status: 403 });
    const consoleMessages: string[] = [];
    page.on('console', (message) => consoleMessages.push(message.text()));

    await test.step('Открыть страницу при ошибке API', async () => {
      // Ошибка глотается в .catch приложения — ждём завершения запроса (networkidle)
      await aboutPage.open();
      await page.waitForLoadState('networkidle');
    });

    await test.step('Проверить, что карусель пуста', async () => {
      // 0 слайдов, 0 bullets, контейнер не инициализирован
      expect(await aboutPage.getCommitCount()).toBe(0);
      expect(await aboutPage.getBulletsCount()).toBe(0);
      expect(await aboutPage.getActiveBulletsCount()).toBe(0);
      expect(await aboutPage.isCarouselInitialized()).toBe(false);

      // Кнопки next/prev присутствуют в DOM, но неактивны (клик не меняет transform)
      await expect(aboutPage.nextButton).toBeAttached();
      await expect(aboutPage.prevButton).toBeAttached();
      const transformBefore = await aboutPage.getWrapperTransform();
      await aboutPage.clickNextSlide();
      expect(await aboutPage.getWrapperTransform()).toBe(transformBefore);
    });

    await test.step('Проверить отсутствие сообщения об ошибке в интерфейсе', async () => {
      // User-facing сообщения об ошибке нет (текст ошибки не появляется в секции карусели)
      const gitSectionText = (await aboutPage.gitSection.innerText()).toLowerCase();
      expect(gitSectionText).not.toContain('ошибк');
      expect(gitSectionText).not.toContain('error');

      // Ошибка видна только в консоли браузера (единственный признак)
      expect(consoleMessages.some((message) => message.includes('ошибка'))).toBe(true);
    });

    await test.step('Проверить работоспособность страницы', async () => {
      // Статические секции видимы, навигация в шапке работает
      await expect(aboutPage.clientSection).toBeVisible();
      await expect(aboutPage.technologiesSection).toBeVisible();
      await expect(aboutPage.authorSection).toBeVisible();
      await aboutPage.goHome();
      expect(page.url()).toMatch(/index\.html$/);
    });
  });

  /**
   * TC-05 ✅ Карусель коммитов: ошибка API — вариант (б) сетевая ошибка (route.abort()).
   * Фактическое поведение то же: пустая карусель, ошибка только в консоли.
   */
  test('TC-05: Ошибка API (сетевая ошибка/abort) — пустая карусель без user-facing ошибки', async ({ page, aboutPage, mockGitHubApi }) => {
    // Предусловие: имитация сетевой ошибки (route.abort)
    mockGitHubApi({ abort: true });
    const consoleMessages: string[] = [];
    page.on('console', (message) => consoleMessages.push(message.text()));

    await test.step('Открыть страницу при сетевой ошибке', async () => {
      await aboutPage.open();
      await page.waitForLoadState('networkidle');
    });

    await test.step('Проверить, что карусель пуста', async () => {
      // 0 слайдов, 0 bullets, контейнер не инициализирован
      expect(await aboutPage.getCommitCount()).toBe(0);
      expect(await aboutPage.getBulletsCount()).toBe(0);
      expect(await aboutPage.isCarouselInitialized()).toBe(false);
    });

    await test.step('Проверить отсутствие сообщения об ошибке в интерфейсе', async () => {
      // User-facing сообщения об ошибке нет
      const gitSectionText = (await aboutPage.gitSection.innerText()).toLowerCase();
      expect(gitSectionText).not.toContain('ошибк');
      expect(gitSectionText).not.toContain('error');

      // Ошибка только в консоли («ошибка TypeError: Failed to fetch» и т.п.)
      expect(consoleMessages.some((message) => message.includes('ошибка'))).toBe(true);
    });

    await test.step('Проверить работоспособность страницы', async () => {
      await expect(aboutPage.clientSection).toBeVisible();
      await aboutPage.goHome();
      expect(page.url()).toMatch(/index\.html$/);
    });
  });

  /**
   * TC-06 ✅ Внешние ссылки и форма «Открыть в Github».
   * Наблюдение: дублирование «Открыть в Github» (ссылка a.git__link + форма с кнопкой) —
   * фактическое состояние UI, потенциальный дефект UX (план, раздел 9, п.3).
   */
  test('TC-06: Внешние ссылки и форма «Открыть в Github»', async ({ page, aboutPage, mockGitHubApi }) => {
    // Предусловие: GitHub API замокан (не расходуем rate-limit реального API)
    mockGitHubApi();

    await test.step('Открыть страницу «О проекте»', async () => {
      await aboutPage.open();
    });

    await test.step('Проверить ссылку «Открыть в Github»', async () => {
      // Текст, href → https://github.com/tonsever, target=_blank
      await expect(aboutPage.gitLink).toHaveText('Открыть в Github >');
      expect((await aboutPage.getLinkAttrs(aboutPage.gitLink)).href).toBe('https://github.com/tonsever');
      expect((await aboutPage.getLinkAttrs(aboutPage.gitLink)).target).toBe('_blank');
    });

    await test.step('Проверить форму «Открыть в Github»', async () => {
      // Форма: action=https://github.com/tonsever, target=_blank;
      // внутри — button[type=submit] с текстом «Открыть в Github»
      await expect(aboutPage.gitForm).toHaveAttribute('action', 'https://github.com/tonsever');
      await expect(aboutPage.gitForm).toHaveAttribute('target', '_blank');
      await expect(aboutPage.gitButton).toHaveAttribute('type', 'submit');
      await expect(aboutPage.gitButton).toHaveText('Открыть в Github');
    });

    await test.step('Проверить внешние и внутренние ссылки шапки и футера', async () => {
      // Внешние ссылки футера — Практикум, github, facebook (все target=_blank)
      expect((await aboutPage.getLinkAttrs(aboutPage.getFooterLink('Яндекс.Практикум'))).href).toBe(
        'https://praktikum.yandex.ru/'
      );
      expect((await aboutPage.getLinkAttrs(aboutPage.getFooterLink('Яндекс.Практикум'))).target).toBe('_blank');
      expect((await aboutPage.getLinkAttrs(aboutPage.footerSocialLinks.nth(0))).href).toBe('https://github.com/tonsever');
      expect((await aboutPage.getLinkAttrs(aboutPage.footerSocialLinks.nth(0))).target).toBe('_blank');
      expect((await aboutPage.getLinkAttrs(aboutPage.footerSocialLinks.nth(1))).href).toBe(
        'https://www.facebook.com/yandex.praktikum/'
      );
      expect((await aboutPage.getLinkAttrs(aboutPage.footerSocialLinks.nth(1))).target).toBe('_blank');

      // Внутренние ссылки — без target (шапка: логотип и «Главная» → index.html,
      // «О проекте» → about.html; футер: «Главная» → index.html, «О проекте» → about.html)
      for (const link of [aboutPage.headerLogo, aboutPage.navHomeLink, aboutPage.getFooterLink('Главная')]) {
        const attrs = await aboutPage.getLinkAttrs(link);
        expect(attrs.href).toBe('index.html');
        expect(attrs.target).toBeNull();
      }
      for (const link of [aboutPage.navAboutLink, aboutPage.getFooterLink('О проекте')]) {
        const attrs = await aboutPage.getLinkAttrs(link);
        expect(attrs.href).toBe('about.html');
        expect(attrs.target).toBeNull();
      }
    });

    await test.step('Проверить открытие формы в новой вкладке', async () => {
      // Фактическое поведение: button.git__button виден только на узком вьюпорте (display:none при ширине
      // >= 480; взаимоисключающий media-query с a.git__link — на desktop видна ссылка, на mobile кнопка).
      // Перехват github.com/** не даёт реальной навигации на внешний сайт; фиксируется создание popup.
      await page.setViewportSize({ width: 320, height: 900 });
      await page.context().route('https://github.com/**', (route) => route.abort());
      const [popup] = await Promise.all([
        page.context().waitForEvent('page'),
        aboutPage.gitButton.click(),
      ]);
      await popup.close();
    });
  });

  /**
   * TC-07 ✅ Навигация home↔about и состояние активной ссылки.
   * Класс .header__link_selected присутствует ровно у одной ссылки меню и соответствует текущей странице.
   */
  test('TC-07: Навигация home↔about и состояние активной ссылки', async ({ page, homePage, aboutPage, mockGitHubApi }) => {
    // Предусловие: GitHub APIмок (20 коммитов) — для stability карусели на about
    mockGitHubApi();

    await test.step('Открыть страницу «О проекте» напрямую', async () => {
      await aboutPage.open();
      // Активна ссылка «О проекте», у «Главная» — нет
      expect(await aboutPage.getHeaderSelectedLinkText()).toBe('О проекте');
      await expect(aboutPage.navAboutLink).toHaveClass(/header__link_selected/);
      await expect(aboutPage.navHomeLink).not.toHaveClass(/header__link_selected/);
      await expect(aboutPage.headerMenuLinks).toHaveCount(2);
    });

    await test.step('Перейти на главную через меню шапки', async () => {
      await aboutPage.navHomeLink.click();
      await expect(page).toHaveURL(/index\.html$/);
      // На главной активна «Главная», у «О проекте» — нет
      expect(await aboutPage.getHeaderSelectedLinkText()).toBe('Главная');
      await expect(homePage.navAboutLink).not.toHaveClass(/header__link_selected/);
    });

    await test.step('Вернуться на «О проекте» через главную', async () => {
      await homePage.goToAbout();
      await expect(page).toHaveURL(/about\.html$/);
      // Снова активна «О проекте»
      expect(await aboutPage.getHeaderSelectedLinkText()).toBe('О проекте');
    });

    await test.step('Проверить логотип и футер-ссылки', async () => {
      // Логотип «NewsAnalyzer» в шапке about → index.html
      await aboutPage.open();
      await aboutPage.headerLogo.click();
      await expect(page).toHaveURL(/index\.html$/);

      // Футер-ссылка «О проекте» на about.html — self-link (страница перезагружается)
      await aboutPage.open();
      await aboutPage.getFooterLink('О проекте').click();
      await expect(page).toHaveURL(/about\.html$/);
      expect(await aboutPage.getHeaderSelectedLinkText()).toBe('О проекте');

      // Футер-ссылка «Главная» на about.html → index.html
      await aboutPage.open();
      await aboutPage.getFooterLink('Главная').click();
      await expect(page).toHaveURL(/index\.html$/);
    });
  });

  /**
   * TC-08 ⚪ Кросс-страничный сценарий: поиск на главной → «О проекте» → возврат.
   * Фактическое поведение приложения: состояние главной восстанавливается из localStorage
   * (поле предзаполнено, блок результатов видим, 3 карточки) — подтверждено tests/search.spec.ts TC-09/TC-10.
   */
  test('TC-08: Кросс-страничный сценарий — поиск на главной → «О проекте» → возврат', async ({ page, homePage, aboutPage, mockNewsApi, mockGitHubApi }) => {
    // Предусловия: мок news API (5 статей) и GitHub API (20 коммитов)
    mockNewsApi({ articlesFactory: () => makeArticles(5) });
    mockGitHubApi({ commitsFactory: () => makeCommits(20) });

    await test.step('Выполнить поиск на главной', async () => {
      await homePage.open();
      await homePage.searchKeyword('typescript');
      await homePage.submitSearch();
      await homePage.waitForResults();
      // 3 карточки результатов
      expect(await homePage.getCardsCount()).toBe(3);
    });

    await test.step('Перейти в «О проекте»', async () => {
      await homePage.goToAbout();
      await expect(page).toHaveURL(/about\.html$/);
      // Страница загрузилась, карусель заполняется (мок)
      await expect(aboutPage.pageTitle).toBeVisible();
      await aboutPage.waitForCommitsLoaded();
      expect(await aboutPage.getUniqueCommitHrefs()).toHaveLength(20);
    });

    await test.step('Вернуться на главную и проверить сохранение состояния', async () => {
      await aboutPage.goHome();
      await expect(page).toHaveURL(/index\.html$/);
      // Фактическое состояние главной: поле предзаполнено, блок результатов видим, 3 карточки
      await expect(homePage.searchInput).toHaveValue('typescript');
      await expect(homePage.resultsBlock).toBeVisible();
      expect(await homePage.getCardsCount()).toBe(3);
    });

    await test.step('Проверить состояние после перезагрузки главной', async () => {
      // Состояние сохраняется (localStorage: keyWord/news/day)
      await page.reload();
      await expect(homePage.searchInput).toHaveValue('typescript');
      await expect(homePage.resultsBlock).toBeVisible();
      expect(await homePage.getCardsCount()).toBe(3);
    });
  });

  /**
   * TC-09 ⚪ Карусель против реального GitHub API (smoke).
   * Единственный сценарий, использующий живое API (rate-limit 60 запросов/час на IP).
   * При исчерпании лимита (403) тест мягко фиксирует пустую карусель (поведение TC-05), не падая.
   */
  test('TC-09: Карусель против реального GitHub API (smoke)', async ({ aboutPage }) => {
    // БЕЗ page.route на GitHub API — реальный запрос (расходует не более 1 из лимита 60/час на прогон)
    const apiRequests: string[] = [];
    aboutPage.page.on('request', (request) => {
      if (request.url().includes('api.github.com/repos/tonsever/Diploma/commits')) {
        apiRequests.push(request.url());
      }
    });

    await test.step('Открыть страницу «О проекте» без мока', async () => {
      await aboutPage.open();
    });

    await test.step('Зафиксировать состояние карусели', async () => {
      // Дождаться первого слайда или зафиксировать пустую карусель (403/rate-limit → поведение TC-05)
      const isEmpty = await aboutPage.waitForNoCommits(20_000);

      if (isEmpty) {
        // Лимит исчерпан или API недоступен — карусель пуста, пользовательского сообщения нет (TC-05)
        test.info().annotations.push({
          type: 'note',
          description: 'Пустая карусель: лимит GitHub API (403) исчерпан или API недоступен',
        });
        expect(await aboutPage.getCommitCount()).toBe(0);
        expect(await aboutPage.getBulletsCount()).toBe(0);
        expect(await aboutPage.isCarouselInitialized()).toBe(false);
      } else {
        // API доступен: приложение берёт slice(0, 20) → ровно 20 уникальных коммитов
        expect(await aboutPage.getUniqueCommitHrefs().then((hrefs) => hrefs.length)).toBe(20);

        // Структура карточки внутренне согласована (дата в формате приложения, alt аватара, автор/email/коммент)
        const data = await aboutPage.getCommitData(aboutPage.commitSlides.first());
        expect(data.date).toMatch(/^\d{1,2}\s+[а-яё]+,\s*\d{4}$/);
        expect(data.avatarAlt).toBe('аватар комментатора');
        expect(data.author.length).toBeGreaterThan(0);
        expect(data.email.length).toBeGreaterThan(0);
        expect(data.comment.length).toBeGreaterThan(0);
      }

      // Не более одного запроса к GitHub API на прогон теста
      expect(apiRequests.length).toBeLessThanOrEqual(1);
    });
  });

  /**
   * TC-10 ⚪ Прямое открытие по URL и перезагрузка.
   * about.html НЕ использует localStorage (в отличие от index.html): после reload карусель
   * загружается заново (запрос к API — 2 раза при моке со счётчиком), ключи приложения отсутствуют.
   */
  test('TC-10: Прямое открытие по URL, reload, отсутствие персистентности на about.html', async ({ page, aboutPage, mockGitHubApi }) => {
    const { requests } = mockGitHubApi(); // по умолчанию 20 коммитов

    await test.step('Открыть страницу и дождаться загрузки карусели', async () => {
      await aboutPage.open();
      await aboutPage.waitForCommitsLoaded();
      expect(await aboutPage.getUniqueCommitHrefs().then((hrefs) => hrefs.length)).toBe(20);
    });

    await test.step('Перезагрузить страницу и снова дождаться карусели', async () => {
      await page.reload();
      await aboutPage.waitForCommitsLoaded();
      expect(await aboutPage.getUniqueCommitHrefs().then((hrefs) => hrefs.length)).toBe(20);

      // Запрос к GitHub API при каждой загрузке — ровно 2 за прогон
      expect(requests).toHaveLength(2);
    });

    await test.step('Проверить отсутствие ключей приложения в localStorage', async () => {
      // Состояние на about.html не персистится (в отличие от index.html)
      const storageKeys = await page.evaluate(() => Object.keys(localStorage));
      expect(storageKeys).toEqual([]);
    });
  });

  /**
   * TC-11 ⚪ Хрупкость приложения: коммит с author: null.
   * Рендер читает author.avatar_url без защиты: при author === null TypeError внутри .then().
   * ФАКТИЧЕСКОЕ поведение (отличается от предсказания плана «0 слайдов»): приложение добавляет
   * слайды инкрементально, поэтому в DOM остаётся ЧАСТИЧНЫЙ рендер — первые 4 коммита (индексы 0–3,
   * т.е. все коммиты до коммита с author:null), Swiper НЕ инициализируется (0 bullets), ошибка
   * только в консоли. Тест документирует фактическое поведение (потенциальный дефект приложения;
   * план, разделы 4.3.9 и 9, п.5). Если приложение начнёт корректно обрабатывать author:null —
   * это улучшение: обновить план и ожидание.
   */
  test('TC-11: Хрупкость к author: null — частичный рендер и отсутствие инициализации (документирование дефекта)', async ({ page, aboutPage, mockGitHubApi }) => {
    const consoleMessages: string[] = [];
    const pageErrors: string[] = [];
    page.on('console', (message) => consoleMessages.push(message.text()));
    page.on('pageerror', (error) => pageErrors.push(error.message));

    // Предусловие: 20 коммитов, у коммита №5 (индекс 4) author = null
    const commits = makeCommits(20, { nullAuthorAt: [4] });
    mockGitHubApi({ commitsFactory: () => commits });

    await test.step('Открыть страницу с коммитом без автора', async () => {
      await aboutPage.open();
      await page.waitForLoadState('networkidle');
    });

    await test.step('Зафиксировать частичный рендер и ошибку в консоли', async () => {
      // Частичный рендер: отрендерены только коммиты до коммита с
      // author:null (индексы 0–3); Swiper не инициализирован (0 слайдов пагинации, нет -initialized)
      expect(await aboutPage.getCommitCount()).toBe(4);
      expect(await aboutPage.getUniqueCommitHrefs()).toEqual(
        commits.slice(0, 4).map((commit) => commit.html_url)
      );
      expect(await aboutPage.getBulletsCount()).toBe(0);
      expect(await aboutPage.isCarouselInitialized()).toBe(false);

      // Ошибка зафиксирована (console.log приложения и/или необработанный exception) —
      // пользовательскому интерфейсу состояние ошибки НЕ показывается
      const errorLogged =
        consoleMessages.some((message) => /ошибка|TypeError/i.test(message)) || pageErrors.length > 0;
      expect(errorLogged).toBe(true);
    });
  });

  /**
   * TC-12 ⚪ Адаптивный брейкпоинт 768 (Swiper-конфигурация).
   * ФАКТИЧЕСКОЕ поведение (отличается от ожиданий плана «next/prev работают»): при ширине 768
   * кнопки next/prev скрыты CSS (display:none; видны только при >= 1024) — навигация кликами
   * на этом брейкпоинте недоступна. Конфигурация Swiper при этом действительно иная (подтверждено):
   * bullets = 10 (= ceil(20/2) → slidesPerGroup:2), слайдов в DOM = 20 (loop:false — без дубликатов,
   * на desktop при loop:true ~60). Тест документирует фактическое поведение.
   */
  test('TC-12: Адаптивный брейкпоинт 768 — Swiper-конфигурация', async ({ page, aboutPage, mockGitHubApi }) => {
    // Предусловие: мок GitHub API (20 коммитов), узкий вьюпорт 768×1024
    mockGitHubApi({ commitsFactory: () => makeCommits(20) });

    await test.step('Открыть страницу в узком вьюпорте', async () => {
      await page.setViewportSize({ width: 768, height: 1024 });
      await aboutPage.open();
      await aboutPage.waitForCommitsLoaded();
    });

    await test.step('Проверить конфигурацию карусели на брейкпоинте 768', async () => {
      // Инициализирована; 20 уникальных коммитов; слайдов в DOM ровно 20 (loop:false — без дубликатов);
      // bullets = 10 (= ceil(20 / slidesPerGroup:2)) — конфигурация отличается от desktop (7 bullets)
      expect(await aboutPage.isCarouselInitialized()).toBe(true);
      expect(await aboutPage.getUniqueCommitHrefs().then((hrefs) => hrefs.length)).toBe(20);
      expect(await aboutPage.getCommitCount()).toBe(20);
      expect(await aboutPage.getBulletsCount()).toBe(10);
    });

    await test.step('Зафиксировать скрытые кнопки навигации', async () => {
      // Фактическое поведение: кнопки next/prev скрыты CSS на этом брейкпоинте
      // (display:none при ширине < 1024): навигация кликами недоступна, прокрутка «конечна» (loop:false)
      await expect(aboutPage.nextButton).toBeHidden();
      await expect(aboutPage.prevButton).toBeHidden();
    });
  });
});