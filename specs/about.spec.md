# Тест-план: E2E-сценарии страницы «О проекте»

**Приложение:** NewsAnalyzer — <https://tonsever.github.io/Diploma/about.html>
**Стек тестов:** Playwright + TypeScript (Page Object Model + фикстуры `test.extend`)
**Дата составления:** 21.12.2026
**Автор:** тест-планировщик (по результатам реального изучения DOM, JS-бандла `about.ee0a6472e993139ed8bf.js`, живого GitHub API и headless-верификации в Chromium / Playwright 1.66.1)

---

## 1. Цель

Покрыть **весь функционал страницы «О проекте»** (`about.html`):

1. Загрузка страницы и начальное состояние (заголовок вкладки «About», активная ссылка меню, видимость всех статических секций).
2. Контент статических секций: «О проекте» (5 абзацев), «Используемые технологии» (4 иконки), «Об авторе» (фото + 3 абзаца), футер.
3. Навигация: шапка (логотип, «Главная», «О проекте»), футер («Главная», «О проекте», «Яндекс.Практикум», github/facebook), кросс-страничные переходы home↔about и состояние активной ссылки на каждой странице.
4. **Карусель коммитов GitHub** — ключевой async-функционал: fetch к `api.github.com` → рендер 20 карточек → инициализация Swiper (bullets, next/prev, loop). Позитив (с моком), негатив (ошибка API → пустая карусель без user-facing ошибки), навигация.
5. Внешние ссылки (`target="_blank"`): «Открыть в Github >» (ссылка), кнопка формы «Открыть в Github», «Яндекс.Практикум», github/facebook в футере — проверка атрибутов без открытия реальных сайтов.
6. Кросс-страничные сценарии: поиск на главной → «О проекте» → возврат (сохранение состояния главной из localStorage), прямое открытие `about.html` по URL.

---

## 2. Объект тестирования и окружение

| Параметр | Значение |
|------|
| URL страницы | `https://tonsever.github.io/Diploma/about.html` |
| База для `baseURL` | `https://tonsever.github.io/Diploma/` (в `playwright.config.ts`, **с trailing slash** — относительные пути `about.html`/`index.html` резолвятся корректно) |
| Браузеры | Chromium (основной); при возможности Firefox/WebKit |
| Viewport | 1440×900 (desktop-брейкпоинт Swiper) |
| Внешняя зависимость | GitHub API: `GET https://api.github.com/repos/tonsever/Diploma/commits` (без токена, **rate-limit 60 запросов/час на IP**) |
| JS-бандл | `./js/about.ee0a6472e993139ed8bf.js` — имя хэшировано и **меняется при каждом деплое**; в тестах не ссылаться на имя файла |
| CSS | `./css/about.fe261b90a87084ff27c9.css` — аналогично, не ссылаться |
| Хранилище | **about.html не использует localStorage** (в отличие от index.html); состояние карусели не персистится |
| Title вкладки | `About` (проверено фактически) |

### 2.1. Состояние тестового репозитория (важно!)

По факту на диске в `C:\Diploma\e2e`:

- ✅ `playwright.config.ts` — есть (`baseURL: 'https://tonsever.github.io/Diploma/'`, viewport 1440×900, reporters list+html, `fullyParallel: true`, `retries: 0`);
- ✅ `fixtures.ts` — есть: экспортирует `test` (`base.extend` с фикстурами `homePage`, `aboutPage`, `mockNewsApi`), `expect`, а также `makeArticle`/`makeArticles` и `NEWS_API_PATTERN`. Фикстура `mockNewsApi` перехватывает только news API — **на about.html не используется**;
- ✅ `pages/HomePage.ts` — реализован полностью;
- ⚠️ `pages/AboutPage.ts` — существует, но **минимален** (только `pageTitle`, `navHomeLink`, `navAboutLink`, `open()`, `goHome()`) → план предписывает **расширить этот класс** (раздел 8), не создавая параллельный;
- ✅ `tests/search.spec.ts` — существуют (10 сценариев поиска);
- ❌ нет `tests/about.spec.ts` → **создать** (раздел 8.3).

Следовательно, из инфраструктуры требуется: расширение `pages/AboutPage.ts` и `fixtures.ts` (новая фикстура мока GitHub API + фабрика коммитов) и создание `tests/about.spec.ts`.

---

## 3. Предварительные условия (общие для всех сценариев)

1. Выполнить `npm install` (если `node_modules` отсутствует/устарел).
2. Тесты импортируют `test` и `expect` **только из `fixtures.ts`** (не из `@playwright/test`), согласно AGENTS.md.
3. Page Objects внедряются через фикстуры (`aboutPage`, `homePage` из `fixtures.ts`), локаторы — только внутри классов страниц.
4. Каждый тест запускается в свежем browser context → полная изоляция (about.html не использует localStorage, но контекст чист и для сетевых перехватчиков).
5. Для детерминированности карусели использовать мокирование GitHub API через `page.route()` (паттерн — раздел 8.2). Реальный API — только smoke (TC-09) из-за rate-limit 60/час.
6. Сеть доступна (приложение хостится на GitHub Pages; проверено: страница, все изображения и GitHub API отвечают 200 на дату составления плана).
7. Публичные сигнатуры существующих методов `AboutPage` (`open()`, `goHome()`) и полей (`pageTitle`, `navHomeLink`, `navAboutLink`) **не менять** (могут использоваться в `tests/search.spec.ts` TC-09).

---

## 4. Структура приложения, observed в DOM (фактическая)

Проверено открытием живой страницы 21.12.2026: статический DOM полностью соответствует исходнику; ниже — фактическая структура.

### 4.1. Статический DOM (`about.html`)

| Блок | Элементы (классы) | Примечания |
|---|---|---|
| Шапка | `header.header.header_dark` → `a.header__title.header__title_dark` («NewsAnalyzer» → `index.html`); `nav.header__menu` → `a.header__link.header__link_dark` («Главная» → `index.html`) и `a.header__link.header__link_selected.header__link_selected-dark` («О проекте» → `about.html`) | На about.html активной является ссылка «О проекте» (классы `_selected`); на index.html активной является «Главная» |
| О проекте | `section.client` → `h3.client__title` («О проекте») + **5× `p.client__description`** (дипломный проект, БЭМ, асинхронность, Webpack, проверка экспертами Яндекс.Практикума) | |
| Технологии | `section.technologies` → `h3.technologies__title` («Используемые технологии») + `div.technologies__images` с **4× `img.technologies__image`**: src `./images/html.png`, `./images/сss.png` (**в имени файла css кириллическая «с»**, URL — `%D1%81ss.png`; проверено: отдаётся 200), `./images/js.png`, `./images/wp.png`; alt: «иконка html», «иконка css», «иконка Java Script», «иконка Webpack» | Кириллическое имя файла — фактическое состояние приложения, тесты проверяют src «как есть», не «исправляя» |
| Об авторе | `section.author` → `img.author__image` (`./images/ava.jpg`, alt «фото автора») + `div.author__content` → `h3.author__title` («Об авторе») + **3× `p.author__description`** | |
| Карусель коммитов | `div.git-background` → `section.git`: `div.git__header` → `h3.git__title` («История коммитов из GitHub») + `a.git__link` («Открыть в Github >» → `https://github.com/tonsever`, `target=_blank`); Swiper: `div.swiper-container` → `div.swiper-wrapper.swiper-wrapper-custom` (**пуст в статике**, наполняется JS), `div.swiper-pagination.swiper-pagination-bullet-custom`, `div.swiper-button-prev-custom`, `div.swiper-button-next-custom`; `form[action="https://github.com/tonsever"][target=_blank]` → `button.git__button[type=submit]` («Открыть в Github») | Дублирование «Открыть в Github» (ссылка + форма) — зафиксировать как наблюдение/потенциальный дефект UX |
| Футер | `footer.footer`: `p.footer__copyright` («© 2020. Anton Severinenko»); `ul.footer__links` → 3× `a.footer__link` («Главная» → `index.html`, «О проекте» → `about.html`, «Яндекс.Практикум» → `https://praktikum.yandex.ru/`, `target=_blank`); `ul.footer__socialss` → 2× `a.footer__link[target=_blank]` с `img.footer__icon` (github → `https://github.com/tonsever`, alt «гитхаб»; facebook → `https://www.facebook.com/yandex.praktikum/`, alt «фейсбук») | Всего `a.footer__link` на странице — 5 |

### 4.2. Структура карточки коммита (рендерится JS-ом)

Фактическая иерархия (разобрана из минифицированного бандла, подтверждена headless-проверкой):

```
a.swiper-slide.swiper-slide-custom   (href = html_url коммита, target="_blank")
├── p.git__date                      (форматированная дата коммита)
├── div.git__data
│   ├── img.git__image                (src = author.avatar_url, alt="аватар комментатора")
│   └── div.git__paragraps            (опечатка в классе — фактическая, не исправлять)
│       ├── p.git__author             (commit.committer.name)
│       └── p.git__mail               (commit.committer.email)
└── p.git__comment-text               (commit.message) — прямой ребёнок слайда,
                                       НЕ внутри .git__paragraps
```

### 4.3. Ключевое поведение JS (влияет на ожидания тестов)

1. **Fetch при загрузке**: бандл выполняет `fetch('https://api.github.com/repos/tonsever/Diploma/commits')`; если `response.ok` → `json()`, иначе `Promise.reject('Произошла ошибка')`.
2. **Усеечение до 20**: рендерятся только **первые 20** коммитов (`slice(0, 20)`). Реальный API сейчас отдаёт 30 коммитов (дефолтный `per_page=30`) → в карусели должно быть ровно 20 уникальных коммитов (проверено на моке 25 → 20 уникальных href).
3. **Формат даты**: `Date.parse(committer.date)` → `toLocaleString('ru', {year:'numeric', month:'long', day:'2-digit'})` → пересборка в вид «**21 декабря, 2026**» (день + полное название месяца + `, ` + год). Формат зависит от ICU-данных браузера; в Chromium/Firefox поддержка русской локали есть (полный ICU).
4. **Swiper инициализируется только после успешной загрузки** (`init: false`, затем `he.init()` в `.then()`). Успешно инициализированный контейнер получает классы `swiper-container-initialized swiper-container-horizontal` — удобный признак успеха/провала.
5. **Параметры Swiper (desktop 1440px)**: `slidesPerView: 'auto'`, `spaceBetween: 16`, `slidesPerGroup: 3`, `centeredSlides: true`, `loop: true`, bullets в `.swiper-pagination`, навигация `.swiper-button-next-custom`/`.swiper-button-prev-custom`; брейкпоинты 1024/768/320 (на 768: `loop:false`, `slidesPerGroup:2`).
6. **Loop-дубликаты**: при `loop:true` Swiper дублирует слайды — для 20 коммитов в DOM фактически **60 элементов `.swiper-slide-custom`** (20 уникальных + 40 дубликатов; первый слайд в DOM имеет класс `swiper-slide-duplicate`). ⚠️ Нельзя утверждать точное общее число слайдов; детерминированная метрика — **уникальные href**.
7. **Bullets не кликабельны**: Swiper инициализирован с дефолтным `pagination.clickable: false` (вычислено: `cursor: auto` у bullet). Клик по bullet **не переключает** слайд — фактическое поведение (потенциальный UX-дефект); активный bullet обновляется при кликах next/prev.
8. **Ошибка fetch → только `console.log('ошибка', e)`**: пользовательскому интерфейсу состояние ошибки **не показывается**, карусель остаётся пустой (0 слайдов, 0 bullets, контейнер без `-initialized`), статические секции и навигация работают. Проверено headless-проверкой (console: «ошибка TypeError: Failed to fetch»).
9. **Хрупкость к `author: null`**: рендер читает `e[t].author.avatar_url` без защиты; если у любого из первых 20 коммитов `author === null` (аккаунт автора удалён с GitHub) — TypeError внутри `.then()` → карусель пуста и Swiper не инициализируется. Сейчас в репозитории `tonsever/Diploma` таких коммитов нет (проверено: 0 из 30), но это реальный риск в продакшене.
10. **about.html не персистит состояние** (нет localStorage): после reload карусель загружается заново. В отличие от index.html, где состояние поиска восстанавливается.
11. **GitHub API rate-limit**: 60 запросов/час на IP без токена (проверено: `X-RateLimit-Limit: 60`). При исчерпании — 403 → сценарий TC-05 (пустая карусель). Тесты с реальным API не чаще 1–2 раз в час.

---

## 5. Стратегия локаторов

Приоритет (от более устойчивого к менее):

1. **BEM-классы** — основной способ для элементов страницы (`.client__title`, `.client__description`, `.technologies__image`, `.author__image`, `.git__title`, `.git__link`, `.git__button`, `.swiper-slide-custom`, `.git__date`, `.git__author`, `.git__mail`, `.git__comment-text`, `.git__image`, `.swiper-pagination-bullet`, `.swiper-button-next-custom`, `.swiper-button-prev-custom`, `.footer__copyright`, `.footer__link`, `.footer__icon`, `.header__link_selected`). Классы статичны (хэшируются только имена файлов бандла/CSS, не классы), стабильны между сборками.
2. **Role + accessible name** (`getByRole`) — для навигационных ссылок и кнопки с уникальным/стабильным текстом: «Главная», «О проекте», «Открыть в Github». ⚠️ Тексты «Главная»/«О проекте» встречаются и в шапке, и в футере → использовать `.first()` (header в DOM раньше footer, как уже сделано в `AboutPage.navHomeLink`) или скоупинг через `.header__menu`/`.footer__links`.
3. **Атрибуты** — `href`/`target`/`src`/`alt` как предмет утверждений (`toHaveAttribute`, `toHaveJSProperty`), а не как локаторы; для поиска карточки коммита — `filter({ has: page.locator(...) })` или `getByText` по тексту автора/email из мока.
4. **Текст** — для заголовков секций («О проекте», «Используемые технологии», «Об авторе», «История коммитов из GitHub»).

Не использовать: XPath по индексам, абсолютные пути, локаторы по position, имена хэшированных бандлов. Все локаторы — только внутри классов страниц (AGENTS.md).

---

## 6. Тестовые сценарии

> Обозначения: ✅ — обязательный, ⚪ — желательный (nice to have).
> Каждый сценарий независим и запускается в свежем контексте.
> Паттерн мока GitHub API (для сценариев, где требуется детерминированность):
> `page.route(GITHUB_API_PATTERN, route => route.fulfill({ json: makeCommits(25) }))`,
> где `GITHUB_API_PATTERN = '**/api.github.com/repos/tonsever/Diploma/commits**'`,
> а `makeCommit(i)` возвращает объект в формате GitHub API:
> `{ sha, html_url, author: { avatar_url } | null, commit: { committer: { name, email, date }, message } }`.

### TC-01 ✅ Загрузка страницы и начальное состояние

**Цель:** страница «О проекте» загружается, статическая структура полная, активная ссылка меню установлена, title вкладки корректен.

**Предусловия:** GitHub API замочен через `page.route(GITHUB_API_PATTERN, ...)` с 25 коммитами (детерминированность; для TC-01 достаточно любого успешного мока).

**Шаги:**
1. Открыть страницу (`aboutPage.open()` → `page.goto('about.html')`).
2. Проверить title вкладки.
3. Проверить шапку: логотип «NewsAnalyzer» (ссылка → `index.html`), меню из двух ссылок.
4. Проверить состояние активной ссылки меню.
5. Проверить видимость всех секций: `.client`, `.technologies`, `.author`, `.git-background`, футер.
6. Проверить футер: копирайт и количество ссылок.

**Ожидаемые результаты:**
- `document.title === 'About'` (`await expect(page).toHaveTitle('About')`);
- `h3.client__title` виден, текст «О проекте»;
- в шапке: `a.header__title` («NewsAnalyzer», href `index.html`); `nav.header__menu` содержит 2 ссылки: «Главная» (href `index.html`, **без** класса `_selected`) и «О проекте» (href `about.html`, **с** классами `.header__link_selected.header__link_selected-dark`);
- все секции видимы; `p.footer__copyright` содержит «© 2020. Anton Severinenko»; `a.footer__link` — ровно 5 штук;
- URL оканчивается на `about.html`.

**Критерии успеха:** все утверждения выше выполняются.
**Критерии провала:** title отличается; активный класс отсутствует/ стоит не на той ссылке; секция скрыта; ссылки футера ≠ 5.

---

### TC-02 ✅ Контент статических секций

**Цель:** полнота и корректность статического контента: 5 абзацев «О проекте», 4 загруженные иконки технологий с alt-текстами, блок «Об авторе» (фото + 3 абзаца), контент футера.

**Предусловия:** нет (страница открывается; изображения грузятся с GitHub Pages).

**Шаги:**
1. Открыть страницу.
2. Посчитать `p.client__description` и сверить текст первого абзаца.
3. Посчитать `img.technologies__image`; для каждого проверить: alt-текст, загрузку (`naturalWidth > 0` через `evaluate`), соответствие src ожидаемому (`./images/html.png`, `./images/сss.png` — **кириллическая «с»**, `./images/js.png`, `./images/wp.png`).
4. Проверить блок автора: `img.author__image` (alt «фото автора», загружено), `h3.author__title` («Об авторе»), 3× `p.author__description` (первый — «Здравствуйте!»).
5. Проверить футер: `ul.footer__links` (3 ссылки: «Главная» → `index.html`, «О проекте» → `about.html`, «Яндекс.Практикум» → `https://praktikum.yandex.ru/`), `ul.footer__socialss` (2 ссылки с `img.footer__icon`: alt «гитхаб»/«фейсбук»).

**Ожидаемые результаты:**
- `.client__description` — ровно 5; первый содержит «дипломный проект студента Яндекс.Практикума»;
- `.technologies__image` — ровно 4; alt: «иконка html», «иконка css», «иконка Java Script», «иконка Webpack»; все загружены (`naturalWidth > 0`); src файла CSS содержит `%D1%81ss.png` (кириллическая «с»);
- `.author__description` — ровно 3; фото загружено;
- футер: 5 ссылок, у «Яндекс.Практикум» `target="_blank"`, у внутренних — без target.

**Критерии провала:** количество элементов ≠ ожидаемого; изображение не загрузилось (`naturalWidth === 0`); alt-тексты не совпадают.

---

### TC-03 ✅ Карусель коммитов: рендер 20 карточек (позитив, с моком)

**Цель:** ключевой async-сценарий: fetch → усечение до 20 коммитов → рендер карточек с правильной структурой → инициализация Swiper (bullets, активный bullet).

**Предусловия:** `page.route(GITHUB_API_PATTERN, ...)` отвечает JSON-массивом из **25** детерминированных коммитов в формате GitHub API (`makeCommits(25)`: `sha`, `html_url`, `author.avatar_url`, `commit.committer.{name,email,date}`, `commit.message`). 25 > 20 — чтобы проверить усечение `slice(0, 20)`.

**Шаги:**
1. Установить мок, открыть страницу.
2. Дождаться появления первого слайда (`aboutPage.waitForCommitsLoaded()` → ожидание `.swiper-slide-custom`; явное ожидание, не `sleep`).
3. Собрать все href слайдов и посчитать **уникальные**.
4. Найти карточку первого коммита мока (фильтр по `href` его `html_url`) и проверить структуру: дата, аватар, автор, email, текст коммита, target.
5. Проверить bullets: количество и ровно один активный.
6. Проверить признаки инициализации Swiper у контейнера.
7. Проверить, что карточка с `html_url` 21-го коммита мока **отсутствует** (усечение до 20).

**Ожидаемые результаты:**
- уникальных href слайдов — **ровно 20**, они совпадают с `html_url` первых 20 коммитов мока, порядок соответствует;
- общее число `.swiper-slide-custom` в DOM ≥ 20 (фактически 60 из-за loop-дубликатов — точное общее число **не утверждать**, см. п. 4.3.6);
- у карточки: `p.git__date` соответствует регулярному выражению `/^\d{1,2}\s+[а-яё]+,\s*\d{4}$/` (фактический формат приложения — «21 декабря, 2026»); `img.git__image[src]` = `author.avatar_url`, `alt="аватар комментатора"`; `p.git__author` = `commit.committer.name`; `p.git__mail` = `commit.committer.email`; `p.git__comment-text` = `commit.message`; ссылка `a` имеет `href` = `html_url` и `target="_blank"`;
- bullets: ≥ 1 (для 20 слайдов фактически 7 = `ceil(20/3)`), активный — ровно один (класс `swiper-pagination-bullet-active`);
- контейнер `.swiper-container` получил классы `swiper-container-initialized` и `swiper-container-horizontal`;
- запрос к API ушёл ровно один раз (счётчик в фикстуре мока).

**Критерии провала:** уникальных href ≠ 20; структура карточки неполна; Swiper не инициализирован (нет `-initialized`); запрос к API не ушёл/ушёл более одного раза.

---

### TC-04 ✅ Карусель коммитов: навигация (next/prev, loop, bullets)

**Цель:** кнопки prev/next листают карусель, loop-режим обеспечивает бесконечную прокрутку, активный bullet синхронизирован.

**Предусловия:** мок GitHub API с **20** коммитами (минимально достаточное количество для проверки group-навигации).

**Шаги:**
1. Открыть страницу, дождаться рендера слайдов.
2. Зафиксировать transform обёртки (`.swiper-wrapper-custom`, атрибут `style`).
3. Кликнуть `.swiper-button-next-custom` → дождаться изменения transform.
4. Кликнуть `.swiper-button-prev-custom` → transform вернулся/изменился.
5. Выполнить серию кликов next (≥ 7 — больше числа bullets) и после каждого клика проверять: активный bullet существует и ровно один; его индекс меняется при прокрутке.
6. Проверить loop: после серии кликов next карточка первого коммита мока (по его `href`) снова видимая/существующая в viewport-области карусели (loop не «заканчивается»).

**Ожидаемые результаты:**
- transform обёртки меняется на каждый клик next/prev;
- ровно один активный bullet в любой момент; индекс активного bullet меняется при прокрутке;
- навигация работает неограниченно (loop:true — нет «конца» списка);
- клики по самим bullets **не** переключают слайд (фактическое поведение: `pagination.clickable:false`, `cursor:auto`) — зафиксировать как наблюдение/потенциальный дефект UX, тест **не требует** перехода по клику на bullet.

**Критерии провала:** transform не меняется после клика; активных bullets 0 или > 1; навигация «упирается» в конец (loop не работает).

---

### TC-05 ✅ Карусель коммитов: ошибка API (негативный)

**Цель:** при недоступном/ошибочном GitHub API карусель пуста, **пользователю ошибка не показывается**, страница остаётся полностью работоспособной.

**Предусловия:** два варианта мока (прогнать оба): (а) `route.fulfill({ status: 403, ... })` — имитация исчерпания rate-limit; (б) `route.abort()` — имитация сетевой ошибки.

**Шаги:**
1. Установить мок ошибки, открыть страницу.
2. Дождаться завершения запроса (ожидание networkidle или фиксированный таймаут — состояние «пусто» устанавливается в `.catch`).
3. Проверить: `.swiper-slide-custom` — 0; bullets — 0; у контейнера `.swiper-container` **нет** класса `swiper-container-initialized`; кноки next/prev присутствуют в DOM, но неактивны (клик не меняет transform).
4. Проверить, что **никакого user-facing сообщения об ошибке нет** (нет видимого текста об ошибке в секции `.git`; страница не «падает»).
5. Проверить работоспособность страницы: статические секции видимы, навигация в шапке/футере работает (`aboutPage.goHome()` → index.html).
6. (Опционально) Перехватить console: ожидается сообщение «ошибка …» (единственный признак ошибки).

**Ожидаемые результаты:** карусель пуста (0 слайдов, 0 bullets, контейнер не инициализирован); пользовательского сообщения об ошибке нет; весь остальной функционал страницы работает; ошибка видна только в консоли.

**Критерии провала:** появилось user-facing сообщение об ошибке (ожидалось бы — но его нет по коду; если появится, это изменение поведения → обновить план); страница стала неработоспособной.

**Примечание/потенциальный дефект:** «пустая карусель без объяснения причин» — дефект UX приложения (ошибка глотается в `console.log`). Зафиксировать в отчёте для разработки; тест документирует фактическое поведение, а не желаемое.

---

### TC-06 ✅ Внешние ссылки и форма «Открыть в Github»

**Цель:** все внешние ссылки имеют корректные `href`/`target`; переход на внешний сайт возможен двумя способами (ссылка и submit формы) — проверить атрибуты, **не открывая реальные сайты**.

**Предусловия:** нет (проверка атрибутов; реальные внешние домены не посещаются).

**Шаги:**
1. Открыть страницу.
2. Проверить `a.git__link`: текст «Открыть в Github >», `href="https://github.com/tonsever"`, `target="_blank"`.
3. Проверить форму в `.git-background`: `action="https://github.com/tonsever"`, `target="_blank"`; внутри — `button.git__button[type=submit]` с текстом «Открыть в Github».
4. Проверить футер: «Яндекс.Практикум» → `https://praktikum.yandex.ru/` (`target="_blank"`); github-иконка → `https://github.com/tonsever` (`target="_blank"`); facebook-иконка → `https://www.facebook.com/yandex.praktikum/` (`target="_blank"`).
5. Проверить внутренние ссылки (без `target`): шапка-логотип и «Главная» → `index.html`; шапка «О проекте» и футер «О проекте» → `about.html`; футер «Главная» → `index.html`.
6. ⚪ (опционально) Поведение формы: установить `context.route('https://github.com/**', route => route.abort())`, кликнуть `button.git__button`, дождаться события `popup` и убедиться, что popup создан с целевым URL — зафиксировать фактическое поведение открытия новой вкладки (без реальной навигации на github.com).

**Ожидаемые результаты:** все `href`/`target` совпадают с таблицей п. 4.1; внешние ссылки открываются в новой вкладке (`target="_blank"`); внутренние — в текущей.

**Критерии провала:** href/target не совпадает; у внутренней ссылки появился `target="_blank"` (или наоборот).

**Примечание:** дублирование «Открыть в Github» (ссылка `a.git__link` + форма с кнопкой) — фактическое состояние UI; зафиксировать как наблюдение (потенциальный дефект: два элемента с одной целью, форма — нетипичный способ перехода).

---

### TC-07 ✅ Навигация home↔about и состояние активной ссылки

**Цель:** все пути навигации между страницами работают; активная ссылка меню соответствует текущей странице.

**Предусловия:** нет (для stability карусели на about можно мокировать GitHub API — не обязательно).

**Шаги:**
1. Открыть `about.html` (прямой URL). Проверить: активна ссылка «О проекте» (`.header__link_selected`), у «Главная» — нет.
2. Кликнуть ссылку меню шапки «Главная» (`aboutPage.navHomeLink`) → URL `index.html`; на главной активной является «Главная» (`.header__link_selected`), у «О проекте» — нет.
3. Вернуться через `homePage.goToAbout()` (ссылка шапки «О проекте») → URL `about.html`; снова активна «О проекте».
4. Кликнуть логотип «NewsAnalyzer» в шапке about → `index.html`.
5. На/about кликнуть футер-ссылку «О проекте» → остаёмся на `about.html` (self-link, страница перезагружается).
6. На/about кликнуть футер-ссылку «Главная» → `index.html`.

**Ожидаемые результаты:** все переходы приводят к корректному URL; класс `.header__link_selected` присутствует ровно у одной ссылки меню и соответствует текущей странице на обеих страницах.

**Критерии провала:** переход не сработал/URL не тот; активная ссылка не соответствует странице; на обеих страницах активно более одной ссылки или ни одной.

---

### TC-08 ⚪ Кросс-страничный сценарий: поиск на главной → «О проекте» → возврат

**Цель:** задокументировать фактическое поведение сохранения состояния главной страницы при переходе в «О проекте» и обратно (localStorage: `keyWord`, `news`, `day`).

**Предусловия:** замокан news API (`mockNewsApi` из `fixtures.ts`, 5 статей) и GitHub API (мок 20 коммитов).

**Шаги:**
1. Открыть главную, выполнить поиск (мок) → 3 карточки результатов.
2. Перейти в «О проекте» (`homePage.goToAbout()`): страница загрузилась, карусель заполняется (мок).
3. Вернуться на главную (`aboutPage.goHome()`).
4. Зафиксировать фактическое состояние главной: поле поиска, блок результатов, карточки.
5. Обновить главную (`page.reload()`) и снова зафиксировать состояние.

**Ожидаемые результаты (по факту работы приложения, подтверждено в `tests/search.spec.ts` TC-09/TC-10):** после возврата поле поиска предзаполнено запросом, блок результатов видим, 3 карточки на месте (состояние восстанавливается из localStorage). Если фактическое поведение отличается — зафиксировать как баг приложения в отчёте.

**Критерии провала:** переходы home→about→home ломаются (404/пустая страница); состояние главной теряется **без** документирования (ожидание — поведение задокументировано, любое из двух допустимо, но должно быть одним и тем же от прогона к прогону).

---

### TC-09 ⚪ Карусель против реального GitHub API (smoke)

**Цель:** проверить сценарий на живом бэкенде без моков.

**Предусловия:** rate-limit 60 запросов/час на IP. Тест запускать не чаще 1–2 раз в час; при 403 переходить в режим TC-05 (ожидание пустой карусели) и зафиксировать состояние лимита в отчёте.

**Шаги:**
1. Открыть `about.html` **без** `page.route` на GitHub API.
2. Дождаться появления первого слайда (или зафиксировать пустую карусель в пределах таймаута).
3. Посчитать уникальные href; сверить структуру нескольких карточек с ответом реального API (сравнить с `GET .../commits` через `request`/`fetch` того же теста — **дополнительных запросов к API избегать: использовать не более одного запроса на прогон теста**).

**Ожидаемые результаты:** при доступном API — ровно 20 уникальных коммитов (API отдаёт 30, приложение берёт `slice(0,20)`), структура карточек соответствует API; при 403/недоступности — пустая карусель (поведение TC-05), тест не «падает» молча, а фиксирует исход.

**Примечание/риск:** история доступности `api.github.com` без токена стабильна, но лимит общий на IP — в CI с параллельными прогонами лимит может исчерпываться; этот сценарий — единственный источник «живых» запросов к GitHub API в наборе.

---

### TC-10 ⚪ Прямое открытие по URL и перезагрузка

**Цель:** `about.html` доступен по прямому URL; после reload карусель загружается заново; состояние на about.html не персистится (в отличие от index.html).

**Шаги:**
1. Открыть `about.html` по полному прямому URL (`page.goto('https://tonsever.github.io/Diploma/about.html')` или через `aboutPage.open()`).
2. Дождаться рендера карусели (мок).
3. Выполнить `page.reload()`; снова дождаться рендера карусели.
4. Проверить, что на about.html не создаются ключи localStorage (сравнить `Object.keys(localStorage)` до и после).

**Ожидаемые результаты:** обе загрузки успешны, карусель заполняется дважды (запрос к API — 2 раза при моке со счётчиком); localStorage на about.html пуст (нет ключей приложения).

**Критерии провала:** reload ломает страницу; карусель после reload пуста при успешном моке.

---

### TC-11 ⚪ Хрупкость приложения: коммит с `author: null`

**Цель:** задокументировать уязвимость рендера: если у одного из первых 20 коммитов `author === null` (аккаунт автора удалён с GitHub), `e[t].author.avatar_url` бросает TypeError внутри `.then()` → **вся карусель пуста и Swiper не инициализируется**.

**Предусловия:** мок GitHub API с 20 коммитами, у одного из которых (например, №5) `author: null`.

**Шаги:**
1. Установить мок, открыть страницу, дождаться завершения запроса.
2. Зафиксировать фактическое состояние: число `.swiper-slide-custom`, bullets, классы контейнера, console.

**Ожидаемые результаты (по коду приложения):** карусель пуста (0 слайдов), контейнер не инициализирован, в консоли — необработанный TypeError. Это **потенциальный дефект приложения** (отсутствие защиты от `author: null`); тест документирует поведение. Сейчас в `tonsever/Diploma` таких коммитов нет (проверено: 0 из 30), но сценарий реален для публичного репозитория.

**Критерии провала:** если приложение начнёт корректно обрабатывать `author: null` (рендерить остальные коммиты) — это улучшение; обновить план и ожидание.

---

### TC-12 ⚪ Адаптивный брейкпоинт 768 (Swiper-конфигурация)

**Цель:** при ширине вьюпорта ≤ 768 Swiper переключается на другой брейкпоинт (`loop:false`, `slidesPerGroup:2`, `centeredSlides:false`) — карусель остаётся работоспособной.

**Предусловия:** context с viewport 768×1024; мок GitHub API (20 коммитов).

**Шаги:**
1. Открыть страницу в узком вьюпорте, дождаться рендера.
2. Проверить: слайды видны, next/prev работают (transform меняется).
3. Зафиксировать отличие от desktop: при `loop:false` прокрутка «конечна» (после достаточного числа кликов next further не листает) — задокументировать фактическое поведение.

**Ожидаемые результаты:** карусель отображается и листается; конфигурация брейкпоинта применяется (классы контейнера/transform отличаются от desktop-прогона).

**Примечание:** сценарий желательный; брейкпоинты меняют только параметры Swiper, классы не меняются — риск хрупких утверждений низкий, но не включать в обязательный набор.

---

## 7. Матрица покрытия

| Сценарий | Тип | Покрывает |
|---|---|---|
| TC-01 | Happy path | Загрузка страницы, title «About», активная ссылка меню, видимость всех секций, футер |
| TC-02 | Happy path | Контент: 5 абзацев «О проекте», 4 иконки технологий (src/alt/загрузка), блок «Об авторе», футер-ссылки |
| TC-03 | Happy path (мок) | Карусель: fetch → `slice(0,20)` → структура карточек (дата/аватар/автор/email/коммент/href/target), bullets, инициализация Swiper |
| TC-04 | Happy path (мок) | Карусель: next/prev, loop-бесконечность, синхронизация активного bullet; наблюдение «bullets не кликабельны» |
| TC-05 | Негативный (мок 403/abort) | Ошибка API → пустая карусель без user-facing ошибки, страница работоспособна |
| TC-06 | Атрибуты/навигация | Все внешние ссылки (`target=_blank`): git__link, форма git__button, Практикум, github/facebook; внутренние ссылки; дублирование «Открыть в Github» |
| TC-07 | Навигация | Все пути home↔about (шапка, логотип, футер), состояние `.header__link_selected` на обеих страницах |
| TC-08 | Кросс-страничный | Поиск на главной → about → возврат; сохранение состояния главной из localStorage |
| TC-09 | Happy path (реальный API) | Smoke против живого GitHub API; rate-limit |
| TC-10 | Граничный | Прямой URL, reload, отсутствие персистентности на about.html |
| TC-11 | Негативный (мок) | Хрупкость к `author: null` → пустая карусель (документирование дефекта) |
| TC-12 | Адаптивность | Брейкпоинт 768: иная конфигурация Swiper |

---

## 8. Предлагаемая POM-структура

### 8.1. `pages/AboutPage.ts` — РАСШИРИТЬ существующий класс

Существующие публичные члены (`pageTitle`, `navHomeLink`, `navAboutLink`, `open()`, `goHome()`) **оставить без изменений** (используются в `tests/search.spec.ts`). Добавить readonly-поля локаторов (внутри класса — правило AGENTS.md):

| Свойство | Локатор | Назначение |
|---|---|---|
| `clientTitle` | `page.locator('.client__title')` | заголовок «О проекте» (дубль `pageTitle` — можно переиспользовать `pageTitle`) |
| `clientDescriptions` | `page.locator('.client__description')` | 5 абзацев секции |
| `technologiesTitle` | `page.locator('.technologies__title')` | «Используемые технологии» |
| `technologyImages` | `page.locator('.technologies__image')` | 4 иконки технологий |
| `authorImage` | `page.locator('.author__image')` | фото автора |
| `authorTitle` | `page.locator('.author__title')` | «Об авторе» |
| `authorDescriptions` | `page.locator('.author__description')` | 3 абзаца об авторе |
| `gitTitle` | `page.locator('.git__title')` | «История коммитов из GitHub» |
| `gitLink` | `page.locator('.git__link')` | «Открыть в Github >» (внешняя ссылка) |
| `gitForm` | `page.locator('.git-background form')` | форма перехода на GitHub |
| `gitButton` | `page.locator('.git__button')` | кнопка «Открыть в Github» (submit формы) |
| `swiperContainer` | `page.locator('.swiper-container')` | контейнер карусели (классы инициализации) |
| `swiperWrapper` | `page.locator('.swiper-wrapper-custom')` | обёртка слайдов (transform) |
| `commitSlides` | `page.locator('a.swiper-slide-custom')` | карточки коммитов |
| `commitDates` | `page.locator('.git__date')` | даты коммитов |
| `commitAvatars` | `page.locator('img.git__image')` | аватары |
| `commitAuthors` | `page.locator('.git__author')` | имена коммиттеров |
| `commitMails` | `page.locator('.git__mail')` | email коммиттеров |
| `commitComments` | `page.locator('.git__comment-text')` | тексты коммитов |
| `paginationBullets` | `page.locator('.swiper-pagination-bullet')` | bullets пагинации |
| `activeBullet` | `page.locator('.swiper-pagination-bullet-active')` | активный bullet |
| `prevButton` | `page.locator('.swiper-button-prev-custom')` | кнопка prev |
| `nextButton` | `page.locator('.swiper-button-next-custom')` | кнопка next |
| `footerCopyright` | `page.locator('.footer__copyright')` | копирайт |
| `footerLinks` | `page.locator('.footer__link')` | все 5 ссылок футера |
| `footerSocialIcons` | `page.locator('.footer__icon')` | иконки github/facebook |
| `headerLogo` | `page.locator('.header__title')` | логотип «NewsAnalyzer» |
| `headerSelectedLink` | `page.locator('.header__link_selected')` | активная ссылка меню |
| `headerMenuLinks` | `page.locator('.header__menu .header__link')` | ссылки меню шапки |

Методы (добавить к существующим `open()`/`goHome()`):

| Метод | Описание |
|---|---|
| `getUniqueCommitHrefs(): Promise<string[]>` | собрать href всех `commitSlides`, вернуть уникальные (детерминированная метрика карусели, игнорирует loop-дубликаты) |
| `getCommitCount(): Promise<number>` | `commitSlides.count()` |
| `findCommitSlideByHref(href: string): Locator` | `commitSlides.filter({ has: page.locator(`a[href="..."]`) })`-style поиск карточки по href коммита |
| `getCommitData(slide: Locator): Promise<CommitCardData>` | данные карточки: `{ date, author, email, comment, href, target, avatarSrc, avatarAlt }` |
| `waitForCommitsLoaded(timeout?: number): Promise<void>` | `commitSlides.first().waitFor({ state: 'visible' })` — явное ожидание асинхронного рендера |
| `waitForNoCommits(timeout?: number): Promise<boolean>` | дождаться подтверждения пустой карусели (для негативных сценариев; использовать с коротким таймаутом и `catch`) |
| `getBulletsCount(): Promise<number>` / `getActiveBulletsCount(): Promise<number>` | подсчёт bullets |
| `getWrapperTransform(): Promise<string | null>` | атрибут `style` обёртки (детект прокрутки) |
| `clickNextSlide()` / `clickPrevSlide()` | клики по кастомным кнопкам навигации |
| `isCarouselInitialized(): Promise<boolean>` | класс контейнера содержит `swiper-container-initialized` |
| `getHeaderSelectedLinkText(): Promise<string>` | текст активной ссылки меню (пусто, если нет) |
| `getTechnologyImagesAlt(): Promise<string[]>` | alt-тексты иконок технологий |
| `getLinkAttrs(link: Locator): Promise<{ href: string \| null; target: string \| null }>` | утилитарный метод проверки href/target |
| `goHome()` — **существующий, не менять** | возврат на главную |

### 8.2. `fixtures.ts` — расширить (новая фикстура мока GitHub API + фабрика коммитов)

По образцу существующей `mockNewsApi`:

```ts
// --- GitHub commits mock ---

/** Паттерн перехвата GitHub API коммитов (единая точка; если репозиторий сменится — обновить здесь). */
export const GITHUB_API_PATTERN = '**/api.github.com/repos/tonsever/Diploma/commits**';

/** Форма коммита GitHub API (то поле, которое читает приложение). */
export interface GitHubCommit {
  sha: string;
  html_url: string;
  author: { avatar_url: string } | null;
  commit: {
    committer: { name: string; email: string; date: string };
    message: string;
  };
}

/** Детерминированный мок-коммит №i (0-based). option: withNullAuthor → author = null (TC-11). */
export function makeCommit(i: number, opts?: { withNullAuthor?: boolean }): GitHubCommit { /* sha, html_url, author.avatar_url, committer.{name,email,date}, message */ }

/** Фабрика массива из count мок-коммитов (порядок сохраняется). */
export function makeCommits(count: number, opts?: { nullAuthorAt?: number[] }): GitHubCommit[] { /* ... */ }

export type GitHubApiMockOptions = {
  /** HTTP-статус ответа (по умолчанию 200; >=400 имитирует ошибку/rate-limit). */
  status?: number;
  /** Имитация сетевой ошибки (route.abort()). */
  abort?: boolean;
  /** Фабрика коммитов (по умолчанию makeCommits(20)). */
  commitsFactory?: () => GitHubCommit[];
};

// Новая фикстура в MyFixtures:
//   mockGitHubApi: (options?) => { requests: string[] }
//   page.route(GITHUB_API_PATTERN, route => { requests.push(url); abort ? route.abort() : route.fulfill({ status, json: commitsFactory() }) })
```

Фикстуру `mockGitHubApi` добавить в тип `MyFixtures` и в `base.extend` рядом с `mockNewsApi`. Сигнатуры существующих фикстура (`mockNewsApi`) и экспортов (`makeArticle`, `makeArticles`, `NEWS_API_PATTERN`) не менять.

### 8.3. `tests/about.spec.ts` — создать

Тесты TC-01…TC-12; импорт `test`/`expect` **только из `../fixtures`**; локаторы — только через `aboutPage`/`homePage`. Структура файла — по образцу `tests/search.spec.ts` (комментарий-ссылка на `specs/about.spec.md`, JSDoc с TC-номером у каждого теста).

Пример установки мока в тесте:

```ts
test('TC-03: Карусель коммитов — рендер 20 карточек', async ({ aboutPage, mockGitHubApi }) => {
  const commits = makeCommits(25); // 25 > 20 → проверка slice(0, 20)
  mockGitHubApi({ commitsFactory: () => commits });
  await aboutPage.open();
  await aboutPage.waitForCommitsLoaded();
  expect(await aboutPage.getUniqueCommitHrefs()).toHaveLength(20);
  // ...
});
```

---

## 9. Риски и примечания

1. **Rate-limit GitHub API (60/час на IP без токена).** Все позитивные проверки карусели — с моком (`page.route(GITHUB_API_PATTERN, ...)`); реальный API — только TC-09 (1–2 запросов за прогон). При исчерпании лимита реальный API отдаёт 403 → поведение как в TC-05 (пустая карусель); тест TC-09 должен это мягко фиксировать, а не «падать неясно».
2. **Пустая карусель без сообщения об ошибке — потенциальный дефект приложения** (ошибка глотается в `console.log`). TC-05 документирует фактическое поведение; завести наблюдение для разработки (не блокировать тесты).
3. **Дублирующая цель «Открыть в Github»** — ссылка `a.git__link` и форма с кнопкой `button.git__button`. Проверять оба элемента (TC-06); не кликать форму без перехвата `https://github.com/**` (иначе реальная навигация на внешний сайт в новой вкладке).
4. **Loop-дубликаты Swiper:** для 20 коммитов в DOM 60 `.swiper-slide-custom` (проверено headless). Никогда не утверждать точное общее число слайдов — использовать **уникальные href** как метрику.
5. **`author: null` ломает всю карусель** (TypeError в `.then()` → 0 слайдов, Swiper не инициализируется). Сейчас в репозитории автора таких коммитов нет (0 из 30), но риск реален; TC-11 документирует. Не считать падением теста — фиксировать как дефект приложения.
6. **Кириллическая «с» в имени `./images/сss.png`** (`%D1%81ss.png`) — фактическое состояние (проверено: 200). Тесты проверяют src «как есть»; не «исправлять» имя в тестах и не строить на нём хрупких предположений о кодировках.
7. **Хэшированные имена бандла/CSS меняются при каждом деплое** (`about.ee0a6472e993139ed8bf.js`, `about.fe261b90a87084ff27c9.css`) — никогда не ссылаться на эти имена в тестах; BEM-классы стабильны.
8. **Bullets не кликабельны** (`pagination.clickable: false` по умолчанию Swiper; `cursor: auto`). Навигация — только через next/prev; TC-04 не требует перехода по клику на bullet, но фиксирует наблюдение.
9. **Формат даты карусели** («21 декабря, 2026») зависит от ICU-данных браузера (`toLocaleString('ru', ...)`). В Chromium/Firefox поддержка русской локали есть; утверждать мягким регулярным выражением `/^\d{1,2}\s+[а-яё]+,\s*\d{4}$/`, а не точной строкой.
10. **about.html не персистит состояние** (нет localStorage) — в отличие от index.html. TC-08/TC-10 документируют это отличие; не ожидать персистентности на about.
11. **Класс `.git__paragraps` — с опечаткой** (фактический). Локаторы должны использовать его «как есть»; не исправлять в тестах.
12. **Параллельный запуск** (`fullyParallel: true` в конфиге): тесты независимы и изолированы контекстами; моки навешивются на `page` внутри теста — взаимного влияния нет. TC-09 (реальный API) при параллельных прогонах расходует лимит IP — учитывать при частых запусках CI.
13. Если приложение переедёт на другой домен/репозиторий — обновить `baseURL` в конфиге и `GITHUB_API_PATTERN` в `fixtures.ts` (единые точки).

---

## 10. Definition of Done для реализации

- [ ] `pages/AboutPage.ts` расширен (раздел 8.1): новые локаторы readonly-полями, новые методы; существующие публичные члены не изменены.
- [ ] `fixtures.ts` расширен (раздел 8.2): `GITHUB_API_PATTERN`, `makeCommit`/`makeCommits`, фикстура `mockGitHubApi`; существующие экспорты не изменены.
- [ ] Создан `tests/about.spec.ts`; тесты импортируют `test`/`expect` только из `../fixtures`.
- [ ] Реализованы TC-01, TC-02, TC-03, TC-04, TC-05, TC-06, TC-07 (обязательные) — зелёные прогоном `npx playwright test tests/about.spec.ts`.
- [ ] TC-08…TC-12 (желательные) реализованы и прогнаны; фактические результаты наблюдений (bullets не кликабельны, loop-дубликаты, `author: null`, дубль «Открыть в Github») зафиксированы в отчёте.
- [ ] TC-09 прогнан против реального GitHub API; состояние rate-limit зафиксировано в отчёте.
- [ ] Локаторы — только внутри POM; фикстуры используются для внедрения Page Objects (AGENTS.md).
- [ ] Отчёт Playwright сохранён (`npx playwright show-report`).