# E2E Tests — Diploma

## Проект
Playwright + TypeScript, E2E-тесты для приложения NewsAnalyzer (чистый JS).
Тесты лежат в этом репозитории (git submodule основного проекта Diploma).

## Команды
- Установка: `npm install`
- Запуск всех тестов: `npx playwright test`
- Запуск одного файла: `npx playwright test tests/<file>.spec.ts`
- Просмотр отчёта: `npx playwright show-report`

## Архитектура: Page Object Model
В проекте уже есть минимальный POM. **Новые тесты должны использовать существующие классы, а не создавать параллельные.**

- `pages/HomePage.ts` — главная страница (поиск, навигация, лента новостей)
- `pages/AboutPage.ts` — страница «О проекте»

Правила работы с POM:
- Новые страницы добавлять в `pages/` по тому же образцу: класс с локаторами и методами действий.
- Локаторы хранить внутри класса (как `readonly` поля или `get`-методы), не разбрасывать по тестам.
- Если для сценария не хватает метода — добавлять его в существующий класс, а не писать локаторы прямо в тесте.
- Не менять публичные сигнатуры существующих методов без явной просьбы (могут использоваться в других тестах).

## Fixtures (по документации Playwright)
Фикстуры — это предпочтительный способ подготовки окружения и внедрения Page Objects. **Не создавайте Page Objects вручную внутри тестов** (`new HomePage(page)`); вместо этого расширяйте `test` через `test.extend()` и берите готовые объекты из параметров теста.

- Определяйте фикстуры в отдельном файле, например `fixtures.ts`, и экспортируйте из него `test` и `expect`.
- Тесты должны импортировать `test` и `expect` из `fixtures.ts`, а не из `@playwright/test`.
- Каждая фикстура — это функция, которая получает зависимости (например, `page`), вызывает `use(value)` для передачи значения в тест и выполняет очистку после возврата из `use()`.
- Фикстуры могут зависеть друг от друга (например, `homePage` может зависеть от `page`), используйте это для композиции.
- Если подготовка должна выполняться один раз на воркер, используйте `{ scope: 'worker' }`.
- Если действие должно выполняться для каждого теста автоматически (аналог `beforeEach`), используйте `{ auto: true }`.

Пример правильного оформления:
```ts
// fixtures.ts
import { test as base } from '@playwright/test';
import { HomePage } from './pages/HomePage';
import { AboutPage } from './pages/AboutPage';

type MyFixtures = {
  homePage: HomePage;
  aboutPage: AboutPage;
};

export const test = base.extend<MyFixtures>({
  homePage: async ({ page }, use) => {
    await use(new HomePage(page));
  },
  aboutPage: async ({ page }, use) => {
    await use(new AboutPage(page));
  },
});

export { expect } from '@playwright/test';