// spec: specs/search.spec.md
// seed: tests/seed.spec.ts (заготовка не используется — инфраструктура создана с нуля)
//
// Сценарий: «Поиск новостей» приложения NewsAnalyzer (https://tonsever.github.io/Diploma).
// Тесты импортируют test/expect из ../fixtures (test.extend + POM), локаторы — только в pages/.
// Логические этапы сценариев сгруппированы в test.step (правила AGENTS.md): имена шагов —
// от лица пользователя, каждый шаг — логический этап (не каждое действие), box не используется.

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

    await test.step('Открыть главную страницу', async () => {
      await homePage.open();
    });

    await test.step('Проверить начальное состояние', async () => {
      // Заголовок, пустое поле, disabled-кнопка, все секции состояний скрыты
      await expect(homePage.searchTitle).toBeVisible();
      await expect(homePage.searchInput).toBeVisible();
      await expect(homePage.searchInput).toHaveValue('');
      await expect(homePage.searchButton).toBeDisabled();
      await expect(homePage.loader).toBeHidden();
      await expect(homePage.noResult).toBeHidden();
      await expect(homePage.errorBlock).toBeHidden();
      await expect(homePage.resultsBlock).toBeHidden();
    });

    await test.step('Ввести поисковый запрос', async () => {
      // fill генерирует событие input → валидация кнопки
      await homePage.searchKeyword(keyword);

      // Кнопка «Искать» стала активной (disabled снят, класс .button_active)
      await expect(homePage.searchButton).toBeEnabled();
      await expect(homePage.searchButton).toHaveClass(/button_active/);
      expect(await homePage.isSearchButtonEnabled()).toBe(true);
    });

    await test.step('Выполнить поиск', async () => {
      await homePage.submitSearch();

      // Дождаться исчезновения лоадера и появления блока результатов
      await homePage.waitForResults();
      await expect(homePage.loader).toBeHidden();

      // Запрос к API ушёл с q=typescript
      expect(requests).toHaveLength(1);
      expect(new URL(requests[0]).searchParams.get('q')).toBe(keyword);
    });

    await test.step('Проверить результаты поиска', async () => {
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
  });

  /**
   * TC-02 ⚪ Happy path без мока (реальный API) — smoke.
   * Домен nomoreparties.co нестабилен (наблюдались 504/зависания), поэтому тест мягко
   * принимает любой из корректных исходов: результаты / нет результатов / ошибка,
   * проверяя, что видимо РОВНО одно состояние (план, раздел 6, TC-02).
   */
  test('TC-02: Happy path без мока (реальный API) — smoke', async ({ homePage }) => {
    await test.step('Выполнить поиск', async () => {
      // Открыть главную, ввести распространённое слово — БЕЗ page.route (реальный API)
      await homePage.open();
      await homePage.searchKeyword('bitcoin');
      await homePage.submitSearch();
    });

    await test.step('Проверить состояние результатов', async () => {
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
  });

  /**
   * TC-03 ✅ Негативный: пустой запрос. Поиск с пустым запросом невозможен, запрос к API не уходит.
   */
  test('TC-03: Негативный — пустой запрос', async ({ homePage, mockNewsApi }) => {
    // Установщик мока с подсчётом запросов к API (область теста — используется в нескольких шагах)
    const { requests } = mockNewsApi();

    await test.step('Открыть главную страницу', async () => {
      await homePage.open();
    });

    await test.step('Проверить начальное состояние', async () => {
      // Кнопка «Искать» disabled в исходном состоянии (клик по ней невозможен — Playwright не даст)
      await expect(homePage.searchButton).toBeDisabled();
      expect(await homePage.isSearchButtonEnabled()).toBe(false);
      expect(requests).toHaveLength(0);
    });

    await test.step('Проверить, что пустой запрос отправить нельзя', async () => {
      // Нажать Enter в пустом поле — имплицитная отправка формы не срабатывает
      // (submit-кнопка disabled), запрос к API не уходит
      await homePage.searchByEnter();
      expect(requests).toHaveLength(0);
      await expect(homePage.resultsBlock).toBeHidden();

      // Ввести один пробел и удалить его — кнопка всё это время disabled,
      // .search__error виден при пробельном/пустом значении (inline display:block)
      await homePage.searchKeyword(' ');
      await expect(homePage.searchButton).toBeDisabled();
      await expect(homePage.searchError).toBeVisible();
      await expect(homePage.searchError).toHaveText('Нужно ввести ключевое слово');

      await homePage.searchKeyword(''); // удалить пробел — значение снова пустое
      await expect(homePage.searchButton).toBeDisabled();
      await expect(homePage.searchError).toBeVisible(); // пустое значение также невалидно
      expect(requests).toHaveLength(0);
    });

    await test.step('Проверить, что запрос к API не уходил', async () => {
      // Ни одного запроса к API, блок результатов не показан
      expect(requests).toHaveLength(0);
      await expect(homePage.resultsBlock).toBeHidden();
      await expect(homePage.newsCards).toHaveCount(0);
    });
  });

  /**
   * TC-04 ✅ Негативный/граничный: запрос из пробелов (валидация value.replace(/\s/g,"")).
   */
  test('TC-04: Негативный/граничный — запрос из пробелов', async ({ homePage, mockNewsApi }) => {
    const { requests } = mockNewsApi();

    await test.step('Открыть главную страницу', async () => {
      await homePage.open();
    });

    await test.step('Ввести только пробелы', async () => {
      await homePage.searchKeyword('     ');

      // Кнопка disabled, .search__error видима («Нужно ввести ключевое слово»)
      await expect(homePage.searchButton).toBeDisabled();
      await expect(homePage.searchError).toBeVisible();
      await expect(homePage.searchError).toHaveText('Нужно ввести ключевое слово');
      expect(requests).toHaveLength(0);
    });

    await test.step('Дописать реальный текст', async () => {
      // Состояние изменилось на противоположное
      await homePage.searchKeyword('typescript');
      await expect(homePage.searchButton).toBeEnabled();
      await expect(homePage.searchButton).toHaveClass(/button_active/);
      await expect(homePage.searchError).toBeHidden();

      // Поиск не отправлялся — запросов к API нет
      expect(requests).toHaveLength(0);
    });
  });

  /**
   * TC-05 ✅ Граничный: запрос без результатов (articles: []) → «Ничего не найдено».
   */
  test('TC-05: Граничный — запрос без результатов', async ({ homePage, mockNewsApi }) => {
    // Предусловие: мок API с пустым массивом статей
    mockNewsApi({ articlesFactory: () => [] });

    await test.step('Выполнить поиск', async () => {
      // Открыть главную, ввести запрос без результатов, нажать «Искать»
      await homePage.open();
      await homePage.searchKeyword('zzznonexistentquery123');
      await homePage.submitSearch();
    });

    await test.step('Проверить состояние «Ничего не найдено»', async () => {
      // Дождаться завершения (лоадер исчез, состояние «Ничего не найдено»)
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

    await test.step('Выполнить поиск', async () => {
      // Открыть главную, ввести запрос, нажать «Искать»
      await homePage.open();
      await homePage.searchKeyword('typescript');
      await homePage.submitSearch();
    });

    await test.step('Проверить состояние «Ошибка!»', async () => {
      // Дождаться завершения — видна секция «Ошибка!»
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
  });

  /**
   * TC-07 ✅ Граничный: пагинация «Показать ещё» — догрузка порциями по 3, блокировка кнопки после всех новостей.
   */
  test('TC-07: Граничный — пагинация «Показать ещё»', async ({ homePage, mockNewsApi }) => {
    // Предусловие: мок API с 7 новостями
    const articles = makeArticles(7);
    mockNewsApi({ articlesFactory: () => articles });

    await test.step('Выполнить поиск', async () => {
      // Открыть страницу, ввести запрос, нажать «Искать»
      await homePage.open();
      await homePage.searchKeyword('typescript');
      await homePage.submitSearch();
      await homePage.waitForResults();
    });

    await test.step('Догрузить новости кнопкой «Показать ещё»', async () => {
      // После поиска — 3 карточки, кнопка «Показать еще» видима
      expect(await homePage.getCardsCount()).toBe(3);
      await expect(homePage.showMoreButton).toBeVisible();

      // 1-й клик — 6 карточек
      await homePage.clickShowMore();
      expect(await homePage.getCardsCount()).toBe(6);
      expect(await homePage.isShowMoreVisible()).toBe(true);

      // 2-й клик — все 7 карточек, кнопка скрыта (.button_disabled = display:none),
      // повторные клики невозможны
      await homePage.clickShowMore();
      expect(await homePage.getCardsCount()).toBe(7);
      await expect(homePage.showMoreButton).toBeHidden();
      expect(await homePage.isShowMoreVisible()).toBe(false);

      // Порядок карточек соответствует порядку в articles мока
      expect(await homePage.getCardTitles()).toEqual(articles.map((a) => a.title));
    });
  });

  /**
   * TC-08 ⚪ Граничный: повторный поиск очищает предыдущие результаты.
   */
  test('TC-08: Граничный — повторный поиск очищает предыдущие результаты', async ({ homePage, mockNewsApi }) => {
    const alphaArticles = makeArticles(5);
    const betaArticles = makeArticles(1);
    // Мок, зависящий от параметра q: запрос A → 5 новостей, запрос B → 1 новость
    mockNewsApi({ articlesFactory: (q) => (q === 'alpha' ? alphaArticles : betaArticles) });

    await test.step('Найти запрос A', async () => {
      await homePage.open();
      await homePage.searchKeyword('alpha');
      await homePage.submitSearch();
      await homePage.waitForResults();
      expect(await homePage.getCardsCount()).toBe(3);
    });

    await test.step('Найти запрос B', async () => {
      // Заменить запрос на B и нажать «Искать»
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
  });

  /**
   * TC-09 ⚪ Навигация и смежные переходы из результатов.
   */
  test('TC-09: Навигация и смежные переходы из результатов', async ({ homePage, aboutPage, mockNewsApi }) => {
    mockNewsApi({ articlesFactory: () => makeArticles(5) });

    await test.step('Выполнить поиск', async () => {
      // Мок с результатами
      await homePage.open();
      await homePage.searchKeyword('typescript');
      await homePage.submitSearch();
      await homePage.waitForResults();
      expect(await homePage.getCardsCount()).toBe(3);
    });

    await test.step('Проверить ссылку «Посмотреть аналитику»', async () => {
      await expect(homePage.analyticsLink).toHaveText('Посмотреть аналитику >');
      await expect(homePage.analyticsLink).toHaveAttribute('href', /dailychart\.html/);
    });

    await test.step('Перейти в «О проекте» через меню шапки', async () => {
      await homePage.goToAbout();
      await expect(aboutPage.pageTitle).toBeVisible();
      await expect(aboutPage.pageTitle).toHaveText('О проекте');
      expect(homePage.page.url()).toContain('about.html');
    });

    await test.step('Вернуться на главную и проверить восстановление состояния', async () => {
      // Фактическое поведение приложения: состояние поиска восстанавливается из localStorage
      // (поле предзаполнено, блок результатов показан) — зафиксировано как специфичное
      // поведение приложения (план, TC-09/TC-10).
      await aboutPage.goHome();
      expect(homePage.page.url()).toMatch(/index\.html$/);
      await expect(homePage.searchInput).toHaveValue('typescript');
      await expect(homePage.resultsBlock).toBeVisible();
      expect(await homePage.getCardsCount()).toBe(3);
    });
  });

  /**
   * TC-10 ⚪ Восстановление состояния из localStorage после перезагрузки страницы.
   */
  test('TC-10: Восстановление состояния из localStorage после перезагрузки', async ({ page, homePage, mockNewsApi }) => {
    mockNewsApi({ articlesFactory: () => makeArticles(5) });

    await test.step('Выполнить поиск', async () => {
      // Успешный поиск (мок)
      await homePage.open();
      await homePage.searchKeyword('typescript');
      await homePage.submitSearch();
      await homePage.waitForResults();
      expect(await homePage.getCardsCount()).toBe(3);
    });

    await test.step('Перезагрузить страницу и проверить восстановление состояния', async () => {
      await page.reload();

      // Состояние восстановлено — блок результатов виден, поле предзаполнено keyWord,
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
});