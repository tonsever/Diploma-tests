// spec: specs/search.spec.md
// seed: tests/seed.spec.ts (заготовка не используется — инфраструктура создана с нуля)
//
// Сценарий: «Поиск новостей» приложения NewsAnalyzer (https://tonsever.github.io/Diploma).
// Тесты импортируют test/expect из ../fixtures (test.extend + POM), локаторы — только в pages/.

import { test, expect, makeArticles } from '../fixtures';

test.describe('Поиск новостей', () => {
  /**
   * TC-01 ✅ Основной happy path: поиск выводит результаты (с моком API).
   * Предусловие: API новостей замочен (5 статей, у одной urlToImage = null → фолбэк not-found.png).
   */
  test('TC-01: Основной happy path — поиск выводит результаты (мок API)', async ({ homePage, mockNewsApi }) => {
    const keyword = 'typescript';
    const articles = makeArticles(5);
    // Предусловие: мокирование API через page.route (**/nomoreparties.co/news/v2/everything**)
    const { requests } = mockNewsApi({ articlesFactory: () => articles });

    // Шаг 1: открыть главную страницу
    await homePage.open();

    // Шаг 2: начальное состояние — заголовок, пустое поле, disabled-кнопка, все секции состояний скрыты
    await expect(homePage.searchTitle).toBeVisible();
    await expect(homePage.searchInput).toBeVisible();
    await expect(homePage.searchInput).toHaveValue('');
    await expect(homePage.searchButton).toBeDisabled();
    await expect(homePage.loader).toBeHidden();
    await expect(homePage.noResult).toBeHidden();
    await expect(homePage.errorBlock).toBeHidden();
    await expect(homePage.resultsBlock).toBeHidden();

    // Шаг 3: ввести в поле поиска запрос (fill генерирует событие input → валидация кнопки)
    await homePage.searchKeyword(keyword);

    // Шаг 4: кнопка «Искать» стала активной (disabled снят, класс .button_active)
    await expect(homePage.searchButton).toBeEnabled();
    await expect(homePage.searchButton).toHaveClass(/button_active/);
    expect(await homePage.isSearchButtonEnabled()).toBe(true);

    // Шаг 5: нажать кнопку «Искать»
    await homePage.submitSearch();

    // Шаг 6: дождаться исчезновения лоадера и появления блока результатов
    await homePage.waitForResults();
    await expect(homePage.loader).toBeHidden();

    // Запрос к API ушёл с q=typescript
    expect(requests).toHaveLength(1);
    expect(new URL(requests[0]).searchParams.get('q')).toBe(keyword);

    // Блок результатов виден, заголовок «Результаты поиска»
    await expect(homePage.resultsBlock).toBeVisible();
    await expect(homePage.resultsTitle).toHaveText('Результаты поиска');

    // В .cards отрендерено ровно 3 карточки (первые 3 из 5)
    await expect(homePage.newsCards).toHaveCount(3);

    // Каждая карточка: заголовок/описание/источник/дата из мока, ссылка target=_blank с href из мока,
    // картинка = urlToImage (или ./images/not-found.png при null)
    for (let i = 0; i < 3; i++) {
      const card = await homePage.getCardData(i);
      expect(card.title).toBe(articles[i].title);
      expect(card.description).toBe(articles[i].description);
      expect(card.source).toBe(articles[i].source.name);
      expect(card.date).toMatch(/\d{4}/); // дата в русском локеале приложения, содержит год
      expect(card.href).toBe(articles[i].url);
      expect(card.target).toBe('_blank');
      expect(card.imageSrc).toBe(articles[i].urlToImage ?? './images/not-found.png');
    }

    // Лоадер скрыт, секции no-result/error скрыты
    await expect(homePage.loader).toBeHidden();
    await expect(homePage.noResult).toBeHidden();
    await expect(homePage.errorBlock).toBeHidden();
  });

  /**
   * TC-02 ⚪ Happy path без мока (реальный API) — smoke.
   * Домен nomoreparties.co нестабилен (наблюдались 504/зависания), поэтому тест мягко
   * принимает любой из корректных исходов: результаты / нет результатов / ошибка,
   * проверяя, что видимо РОВНО одно состояние (план, раздел 6, TC-02).
   */
  test('TC-02: Happy path без мока (реальный API) — smoke', async ({ homePage }) => {
    // Шаг 1-2: открыть главную, ввести распространённое слово — БЕЗ page.route (реальный API)
    await homePage.open();
    await homePage.searchKeyword('bitcoin');

    // Шаг 3: нажать «Искать»
    await homePage.submitSearch();

    // Ожидание любого из трёх состояний (результаты / нет результатов / ошибка),
    // ограничено таймаутом: если API зависает — исход фиксируется как «ровно одно состояние не появилось»
    await expect
      .poll(
        async () => {
          const states = await Promise.all([
            homePage.resultsBlock.isVisible(),
            homePage.noResult.isVisible(),
            homePage.errorBlock.isVisible(),
          ]);
          return states.filter(Boolean).length;
        },
        { timeout: 25_000, message: 'Ожидалось появление ровно одного состояния: результаты / нет результатов / ошибка' }
      )
      .toBe(1);

    // Ровно одно из состояний видимо; если видны результаты — карточек >= 1
    const [resultsVisible, noResultVisible, errorVisible] = await Promise.all([
      homePage.resultsBlock.isVisible(),
      homePage.noResult.isVisible(),
      homePage.errorBlock.isVisible(),
    ]);
    expect([resultsVisible, noResultVisible, errorVisible].filter(Boolean)).toHaveLength(1);
    if (resultsVisible) {
      expect(await homePage.getCardsCount()).toBeGreaterThanOrEqual(1);
    }
  });

  /**
   * TC-03 ✅ Негативный: пустой запрос. Поиск с пустым запросом невозможен, запрос к API не уходит.
   */
  test('TC-03: Негативный — пустой запрос', async ({ homePage, mockNewsApi }) => {
    // Шаг 1: открыть главную страницу
    await homePage.open();

    // Шаг 2: установщик мока с подсчётом запросов к API
    const { requests } = mockNewsApi();

    // Шаг 3: кнопка «Искать» disabled в исходном состоянии (клик по ней невозможен — Playwright не даст)
    await expect(homePage.searchButton).toBeDisabled();
    expect(await homePage.isSearchButtonEnabled()).toBe(false);
    expect(requests).toHaveLength(0);

    // Шаг 4: нажать Enter в пустом поле — имплицитная отправка формы не срабатывает
    // (submit-кнопка disabled), запрос к API не уходит
    await homePage.searchByEnter();
    expect(requests).toHaveLength(0);
    await expect(homePage.resultsBlock).toBeHidden();

    // Шаг 5: ввести один пробел и удалить его — кнопка всё это время disabled,
    // .search__error виден при пробельном/пустом значении (inline display:block)
    await homePage.searchKeyword(' ');
    await expect(homePage.searchButton).toBeDisabled();
    await expect(homePage.searchError).toBeVisible();
    await expect(homePage.searchError).toHaveText('Нужно ввести ключевое слово');

    await homePage.searchKeyword(''); // удалить пробел — значение снова пустое
    await expect(homePage.searchButton).toBeDisabled();
    await expect(homePage.searchError).toBeVisible(); // пустое значение также невалидно
    expect(requests).toHaveLength(0);

    // Ни одного запроса к API, блок результатов не показан
    expect(requests).toHaveLength(0);
    await expect(homePage.resultsBlock).toBeHidden();
    await expect(homePage.newsCards).toHaveCount(0);
  });

  /**
   * TC-04 ✅ Негативный/граничный: запрос из пробелов (валидация value.replace(/\s/g,"")).
   */
  test('TC-04: Негативный/граничный — запрос из пробелов', async ({ homePage, mockNewsApi }) => {
    const { requests } = mockNewsApi();

    // Шаг 1: открыть главную страницу
    await homePage.open();

    // Шаг 2: ввести только пробелы
    await homePage.searchKeyword('     ');

    // Шаг 3: кнопка disabled, .search__error видима («Нужно ввести ключевое слово»)
    await expect(homePage.searchButton).toBeDisabled();
    await expect(homePage.searchError).toBeVisible();
    await expect(homePage.searchError).toHaveText('Нужно ввести ключевое слово');
    expect(requests).toHaveLength(0);

    // Шаг 4: дописать реальный текст — состояние изменилось на противоположное
    await homePage.searchKeyword('typescript');
    await expect(homePage.searchButton).toBeEnabled();
    await expect(homePage.searchButton).toHaveClass(/button_active/);
    await expect(homePage.searchError).toBeHidden();

    // Поиск не отправлялся — запросов к API нет
    expect(requests).toHaveLength(0);
  });

  /**
   * TC-05 ✅ Граничный: запрос без результатов (articles: []) → «Ничего не найдено».
   */
  test('TC-05: Граничный — запрос без результатов', async ({ homePage, mockNewsApi }) => {
    // Предусловие: мок API с пустым массивом статей
    mockNewsApi({ articlesFactory: () => [] });

    // Шаг 1: открыть главную, ввести запрос без результатов
    await homePage.open();
    await homePage.searchKeyword('zzznonexistentquery123');

    // Шаг 2: нажать «Искать»
    await homePage.submitSearch();

    // Шаг 3: дождаться завершения (лоадер исчез, состояние «Ничего не найдено»)
    await homePage.waitForNoResult();
    await expect(homePage.loader).toBeHidden();

    // Видна секция .no-result с заголовком «Ничего не найдено» и пояснением
    await expect(homePage.noResult).toBeVisible();
    await expect(homePage.noResult).toContainText('Ничего не найдено');
    await expect(homePage.noResult).toContainText('К сожалению по вашему запросу ничего не найдено.');

    // Блок результатов скрыт, карточек нет, ошибка скрыта
    await expect(homePage.resultsBlock).toBeHidden();
    await expect(homePage.newsCards).toHaveCount(0);
    await expect(homePage.errorBlock).toBeHidden();

    // Кнопка «Искать» после завершения снова активна (unlockButton в finally)
    await expect(homePage.searchButton).toBeEnabled();
  });

  /**
   * TC-06 ✅ Граничный: ошибка сервера/сети (мок 500) → «Ошибка!».
   * Наблюдение (потенциальный баг приложения): в finally происходит обращение к пустому
   * localStorage.news → необработанный exception в консоли браузера; на видимость секции
   * .error не влияет (план, разделы 4.2.5 и 9.3).
   */
  test('TC-06: Граничный — ошибка сервера/сети', async ({ homePage, mockNewsApi }) => {
    // Предусловие: мок API отвечает 500
    mockNewsApi({ status: 500 });

    // Шаг 1: открыть главную, ввести запрос
    await homePage.open();
    await homePage.searchKeyword('typescript');

    // Шаг 2: нажать «Искать»
    await homePage.submitSearch();

    // Шаг 3: дождаться завершения — видна секция «Ошибка!»
    await homePage.waitForError();
    await expect(homePage.errorBlock).toBeVisible();
    await expect(homePage.errorBlock).toContainText('Ошибка!');
    await expect(homePage.errorBlock).toContainText('проблема с соединением');

    // .result-background и .no-result скрыты, лоадер скрыт
    await expect(homePage.resultsBlock).toBeHidden();
    await expect(homePage.noResult).toBeHidden();
    await expect(homePage.loader).toBeHidden();

    // Кнопка «Искать» снова активна (возможность повторить попытку)
    await expect(homePage.searchButton).toBeEnabled();
  });

  /**
   * TC-07 ✅ Граничный: пагинация «Показать ещё» — догрузка порциями по 3, блокировка кнопки после всех новостей.
   */
  test('TC-07: Граничный — пагинация «Показать ещё»', async ({ homePage, mockNewsApi }) => {
    // Предусловие: мок API с 7 новостями
    const articles = makeArticles(7);
    mockNewsApi({ articlesFactory: () => articles });

    // Шаг 1: открыть страницу, ввести запрос, нажать «Искать»
    await homePage.open();
    await homePage.searchKeyword('typescript');
    await homePage.submitSearch();
    await homePage.waitForResults();

    // Шаг 2: после поиска — 3 карточки, кнопка «Показать еще» видима
    expect(await homePage.getCardsCount()).toBe(3);
    await expect(homePage.showMoreButton).toBeVisible();

    // Шаг 3: 1-й клик — 6 карточек
    await homePage.clickShowMore();
    expect(await homePage.getCardsCount()).toBe(6);
    expect(await homePage.isShowMoreVisible()).toBe(true);

    // Шаг 4: 2-й клик — все 7 карточек, кнопка скрыта (.button_disabled = display:none),
    // повторные клики невозможны
    await homePage.clickShowMore();
    expect(await homePage.getCardsCount()).toBe(7);
    await expect(homePage.showMoreButton).toBeHidden();
    expect(await homePage.isShowMoreVisible()).toBe(false);

    // Порядок карточек соответствует порядку в articles мока
    expect(await homePage.getCardTitles()).toEqual(articles.map((a) => a.title));
  });

  /**
   * TC-08 ⚪ Граничный: повторный поиск очищает предыдущие результаты.
   */
  test('TC-08: Граничный — повторный поиск очищает предыдущие результаты', async ({ homePage, mockNewsApi }) => {
    const alphaArticles = makeArticles(5);
    const betaArticles = makeArticles(1);
    // Мок, зависящий от параметра q: запрос A → 5 новостей, запрос B → 1 новость
    mockNewsApi({ articlesFactory: (q) => (q === 'alpha' ? alphaArticles : betaArticles) });

    // Шаг 1: поиск запроса A → 3 карточки
    await homePage.open();
    await homePage.searchKeyword('alpha');
    await homePage.submitSearch();
    await homePage.waitForResults();
    expect(await homePage.getCardsCount()).toBe(3);

    // Шаг 2: заменить запрос на B и нажать «Искать»
    await homePage.searchKeyword('beta');
    await homePage.submitSearch();
    await homePage.waitForResults();

    // Блок результатов содержит только карточки запроса B (1 карточка), карточек A нет
    expect(await homePage.getCardsCount()).toBe(1);
    expect(await homePage.getCardTitles()).toEqual([betaArticles[0].title]);

    // Заголовок «Результаты поиска» на месте
    await expect(homePage.resultsTitle).toHaveText('Результаты поиска');
    await expect(homePage.resultsBlock).toBeVisible();
  });

  /**
   * TC-09 ⚪ Навигация и смежные переходы из результатов.
   */
  test('TC-09: Навигация и смежные переходы из результатов', async ({ homePage, aboutPage, mockNewsApi }) => {
    mockNewsApi({ articlesFactory: () => makeArticles(5) });

    // Шаг 1: выполнить поиск (мок с результатами)
    await homePage.open();
    await homePage.searchKeyword('typescript');
    await homePage.submitSearch();
    await homePage.waitForResults();
    expect(await homePage.getCardsCount()).toBe(3);

    // Шаг 2: ссылка «Посмотреть аналитику >» ведёт на dailychart.html
    await expect(homePage.analyticsLink).toHaveText('Посмотреть аналитику >');
    await expect(homePage.analyticsLink).toHaveAttribute('href', /dailychart\.html/);

    // Шаг 3: перейти в «О проекте» через меню шапки
    await homePage.goToAbout();
    await expect(aboutPage.pageTitle).toBeVisible();
    await expect(aboutPage.pageTitle).toHaveText('О проекте');
    expect(homePage.page.url()).toContain('about.html');

    // Шаг 4: вернуться на «Главную». Фактическое поведение приложения: состояние поиска
    // восстанавливается из localStorage (поле предзаполнено, блок результатов показан) —
    // зафиксировано как специфичное поведение приложения (план, TC-09/TC-10).
    await aboutPage.goHome();
    expect(homePage.page.url()).toMatch(/index\.html$/);
    await expect(homePage.searchInput).toHaveValue('typescript');
    await expect(homePage.resultsBlock).toBeVisible();
    expect(await homePage.getCardsCount()).toBe(3);
  });

  /**
   * TC-10 ⚪ Восстановление состояния из localStorage после перезагрузки страницы.
   */
  test('TC-10: Восстановление состояния из localStorage после перезагрузки', async ({ page, homePage, mockNewsApi }) => {
    mockNewsApi({ articlesFactory: () => makeArticles(5) });

    // Шаг 1: выполнить успешный поиск (мок)
    await homePage.open();
    await homePage.searchKeyword('typescript');
    await homePage.submitSearch();
    await homePage.waitForResults();
    expect(await homePage.getCardsCount()).toBe(3);

    // Шаг 2: обновить страницу
    await page.reload();

    // Шаг 3: состояние восстановлено — блок результатов виден, поле предзаполнено keyWord,
    // отображаются первые 3 карточки из localStorage.news
    await expect(homePage.searchInput).toHaveValue('typescript');
    await expect(homePage.resultsBlock).toBeVisible();
    expect(await homePage.getCardsCount()).toBe(3);
    await expect(homePage.loader).toBeHidden();
    await expect(homePage.noResult).toBeHidden();
    await expect(homePage.errorBlock).toBeHidden();
    await expect(homePage.searchButton).toBeEnabled();
  });
});