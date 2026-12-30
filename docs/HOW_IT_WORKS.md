# Пошаговая инструкция: как работает код в проекте `dojo.lms.e2e`

> **Визуальное объяснение работы кода и карта тестов:**
> - [Интерактивная визуальная схема (открыть в браузере)](./architecture-visual.html) — пошаговый симулятор потока выполнения, схема фикстур/auth-кэша, карта Page Objects/компонентов и интерактивный реестр всех 15 тестов.
> - [Последовательность, шаги и зависимости всех 15 тестов (TESTS_EXECUTION_GUIDE.md)](./TESTS_EXECUTION_GUIDE.md) — подробный разбор порядка запуска, жизненного цикла фикстур и всех 15 сценариев.

---

## Общая карта архитектуры

Проект разделён на два верхнеуровневых корня — **`app/`** (абстракции приложения) и **`tests/`** (фикстуры, данные и сценарии), соединённые через 8 path-алиасов в [tsconfig.json](../tsconfig.json). Спеки не содержат локаторов и прямых HTTP-вызовов — они читаются как бизнес-сценарии, а ESLint запрещает импортировать `@pages` и `@components` напрямую в тестах.

```mermaid
flowchart LR
  A["1. Конфиг<br/>playwright.config.ts<br/>app/config/env.ts"] --> B["2. Auth-кэш<br/>app/utils/auth/storageState.ts<br/>tests/fixtures/authFixtures.ts"]
  B --> C["3. Фикстуры + Console<br/>tests/fixtures/index.ts<br/>consoleFixtures.ts"]
  C --> F["6. Тесты (15 E2E)<br/>tests/e2e/<domain>/*.spec.ts"]
  C --> D["4. API и Данные<br/>app/api/* (@api)<br/>tests/data/* (@data)"]
  C --> E["5. Page Objects + UI<br/>app/ui/pages/* (@pages)<br/>components/* · texts.ts"]
  F -->|сидинг и проверки| D
  F -->|UI-шаги| E
  F --> G["7. Teardown и Отчёт<br/>courseCleanup + consoleErrors<br/>playwright-report/"]
  G -->|DELETE /api/courses/:id| D
```

---

## Жизненный цикл теста (шаг за шагом)

### Шаг 1. Конфигурация, окружение, алиасы и ESLint

1. **[app/config/env.ts](../app/config/env.ts)** (`@config`):
   - Загружает `.env` (если файл существует) через `process.loadEnvFile(".env")`.
   - Автоматически определяет, можно ли поднять локальный `../dojo.lms.lite` (или путь из `APP_DIR`) через `scripts/e2e-server.mjs` на `http://127.0.0.1:3106`.
   - Экспортирует единый объект `env` (`BASE_URL`, `APP_DIR`, `CAN_START_LOCAL_APP`, `SEED_ADMIN_*`, `SEED_STUDENT_*`, `FAIL_ON_CONSOLE_ERRORS`).
2. **[playwright.config.ts](../playwright.config.ts)**:
   - Импортирует `env` из `@config`, запускает `webServer` автоматически при локальном прогоне (если не задан внешний `BASE_URL`).
   - Включает `fullyParallel: true` и `workers: process.env.CI ? 1 : 2` (2 воркера локально для скорости, 1 в CI для стабильности).
   - Таймауты: `45_000` мс на тест, `10_000` мс на `expect`; `trace: "retain-on-failure"`, `screenshot: "only-on-failure"`.
3. **[tsconfig.json](../tsconfig.json)**:
   - Строгий TypeScript (`strict: true`) + 8 алиасов: `@pages`, `@components`, `@texts`, `@api`, `@config`, `@utils`, `@fixtures`, `@data`.
4. **[eslint.config.mjs](../eslint.config.mjs)** и `npm run check` (`eslint . --max-warnings 0 && tsc --noEmit`):
   - Запрещает `console.log`, `any`, `waitForTimeout`, `networkidle`.
   - Правило `playwright/expect-expect` с `assertFunctionPatterns: ["^expect[A-Z]"]` гарантирует наличие хотя бы одной проверки в каждом тесте.
   - Правило `no-restricted-imports` запрещает тестам импортировать `@pages` или `@components` напрямую — только через `@fixtures` и `@texts`.

---

### Шаг 2. API-авторизация и атомарный кэш сессий

Файлы: **[app/utils/auth/storageState.ts](../app/utils/auth/storageState.ts)** + **[tests/fixtures/authFixtures.ts](../tests/fixtures/authFixtures.ts)**

В `test.describe` достаточно указать роль:
```ts
test.use({ userToLogin: adminUser }); // или studentUser
```

1. `authFixtures.ts` переопределяет встроенную фикстуру `storageState`. Если `userToLogin === null` — тест стартует гостем.
2. `ensureAuthState()` проверяет `verifiedCache` в памяти и файл `.auth/<origin>__<email>.json` через `AuthController.isSessionActive()` (`GET /dashboard`, `maxRedirects: 0`).
3. Если файл отсутствует или сессия устарела — логинится по API (`POST /api/auth/sign-in`), сохраняет `storageState` во временный `.tmp`-файл и атомарно переименовывает его (`renameSync`), чтобы параллельные воркеры не конфликтовали при записи.

---

### Шаг 3. Автоматический контроль ошибок консоли

Файл: **[tests/fixtures/consoleFixtures.ts](../tests/fixtures/consoleFixtures.ts)**

Фикстура `consoleErrors` (`{ auto: true }`) автоматически слушает `page.on("console")` (`error`) и `page.on("pageerror")` в каждом тесте:
- Фильтрует ожидаемые ошибки через `ignoredConsoleErrors: RegExp[]` (используется в негативных 4xx-тестах).
- При наличии ошибок прикладывает вложение `browser-console-errors` к отчёту и валит тест, если включён `failOnConsoleErrors` (по умолчанию `true`).

---

### Шаг 4. Модульные фикстуры (`mergeTests`)

Папка: **[tests/fixtures/](../tests/fixtures/index.ts)** (`@fixtures`)

```ts
export const test = mergeTests(pagesTest, apiTest, authTest, consoleTest);
```

- **[pagesFixtures.ts](../tests/fixtures/pagesFixtures.ts)** — лениво создаёт 8 Page Objects (`signInPage`, `signUpPage`, `coursesPage`, `courseDetailPage`, `dashboardPage`, `lessonPage`, `adminCoursesPage`, `adminCourseDetailPage`).
- **[apiFixtures.ts](../tests/fixtures/apiFixtures.ts)** — 4 API-клиента (`guestApi`, `browserApi`, `adminApi`, `studentApi`) с гарантированным `ctx.dispose()` в `finally` + LIFO-фикстура `courseCleanup(courseId)`.
- **[authFixtures.ts](../tests/fixtures/authFixtures.ts)** и **[consoleFixtures.ts](../tests/fixtures/consoleFixtures.ts)** — авторизация и контроль консоли.

---

### Шаг 5. Данные и генераторы уникальности

Папки: **[tests/data/](../tests/data/index.ts)** (`@data`), **[app/utils/random/uniqueSuffix.ts](../app/utils/random/uniqueSuffix.ts)** (`@utils`) и **[tests/e2e/auth/sign-up.data.ts](../tests/e2e/auth/sign-up.data.ts)**

- `users.ts` — `adminUser`, `studentUser` (читают креды из `@config`) и фабрика `createUniqueUser()`.
- `courses.ts` — `demoCourse` и `createCourseTitle()`.
- `exercises.ts` — `sampleQuiz` и `sampleCode`.
- `files.ts` — `fileSamples` (`validTxt`, `invalidExe`, `emptyTxt`) со ссылками на ошибки из `@texts`.
- `tests/e2e/auth/sign-up.data.ts` — локальная DDT-таблица `invalidRegistrationCases` (`E2E-0003`, `E2E-0004`) рядом со спеком `auth.spec.ts`.

---

### Шаг 6. Доменные API-контроллеры и фасад

Папка: **[app/api/](../app/api/index.ts)** (`@api`)

Каждый домен выделен в собственный контроллер поверх `APIRequestContext` (все мутации автоматически отправляют CSRF-заголовок `Origin`):
- [AuthController.ts](../app/api/AuthController.ts) — `signIn`, `signUp`, `isSessionActive`.
- [CourseController.ts](../app/api/CourseController.ts) — `createCourse`, `deleteCourse`, `grantAccess`, `expectCreateCourseForbidden`, `expectCoursePublicStatus`.
- [ChapterController.ts](../app/api/ChapterController.ts) — `createChapter`, `expectChapterStatus`.
- [ExerciseController.ts](../app/api/ExerciseController.ts) — `createQuiz`, `createCodeExercise`.
- [AttachmentController.ts](../app/api/AttachmentController.ts) — `uploadFile`, `expectFileStatus`, `expectFileContent`.
- [ReviewController.ts](../app/api/ReviewController.ts) — `reviewHomework` (`REVISION` / `ACCEPTED`).
- [LmsApiClient.ts](../app/api/LmsApiClient.ts) — единый фасад, объединяющий все 6 контроллеров для удобного использования через фикстуры.

---

### Шаг 7. Page Object Model, композиция компонентов и `@texts`

Папка: **[app/ui/](../app/ui/)**

- **Компоненты (`app/ui/components/`, `@components`):** наследуют [BaseComponent.ts](../app/ui/components/BaseComponent.ts) (`root: Locator`), каждый со своим `*Locators.ts` (и `*Texts.ts`):
  - [HeaderComponent](../app/ui/components/HeaderComponent/HeaderComponent.ts) — встроен в `BasePage` (доступен на каждой странице через `page.header`).
  - [QuizComponent](../app/ui/components/QuizComponent/QuizComponent.ts) — квизы внутри `LessonPage` (`lessonPage.quiz`).
  - [CodeExerciseComponent](../app/ui/components/CodeExerciseComponent/CodeExerciseComponent.ts) — JS-раннер внутри `LessonPage` (`lessonPage.codeExercise`).
  - [HomeworkComponent](../app/ui/components/HomeworkComponent/HomeworkComponent.ts) — ДЗ и статусы ревью внутри `LessonPage` (`lessonPage.homework`).
- **Модалки (`app/ui/modals/`):** [ConfirmDialog.ts](../app/ui/modals/ConfirmDialog.ts) — перехват нативных `window.confirm` через `acceptDuring(action, expectedText)`.
- **Страницы (`app/ui/pages/`, `@pages`):** [BaseLocator.ts](../app/ui/pages/BaseLocator.ts), [BasePage.ts](../app/ui/pages/BasePage.ts) и 8 доменных папок (`SignInPage/`, `SignUpPage/`, `CoursesPage/`, `CourseDetailPage/`, `DashboardPage/`, `LessonPage/`, `AdminCoursesPage/`, `AdminCourseDetailPage/`), разделённых на `*Page.ts` (действия + `expect*`), `*PageLocators.ts` и `*PageTexts.ts`.
- **UI-тексты (`@texts`):** [app/ui/texts.ts](../app/ui/texts.ts) реэкспортирует все константы текстов, чтобы при изменении формулировки в LMS править её в одном месте.

---

### Шаг 8. Доменные E2E-спеки (15 кейсов)

Папка: **[tests/e2e/](../tests/e2e/)**

1. **[tests/e2e/auth/auth.spec.ts](../tests/e2e/auth/auth.spec.ts)** (`E2E-0001` – `E2E-0007`) + [sign-up.data.ts](../tests/e2e/auth/sign-up.data.ts)
2. **[tests/e2e/courses/courses.spec.ts](../tests/e2e/courses/courses.spec.ts)** (`E2E-0008` – `E2E-0009`)
3. **[tests/e2e/learning/learning.spec.ts](../tests/e2e/learning/learning.spec.ts)** (`E2E-0010` – `E2E-0012`)
4. **[tests/e2e/practice/practice.spec.ts](../tests/e2e/practice/practice.spec.ts)** (`E2E-0013` – `E2E-0015`)

Подробный пошаговый разбор каждого из 15 тестов см. в [TESTS_EXECUTION_GUIDE.md](./TESTS_EXECUTION_GUIDE.md).

---

### Шаг 9. Teardown, отчёты и CI/CD

- После каждого теста `courseCleanup` удаляет курсы в обратном порядке (`DELETE /api/courses/:id`), API-контексты закрываются, `consoleErrors` проверяет отсутствие JS-ошибок.
- **[.github/workflows/playwright.yml](../.github/workflows/playwright.yml)**:
  - Кэширует `npm` (`actions/setup-node@v4`) и Chromium (`~/.cache/ms-playwright` через `actions/cache@v4`).
  - Запускает `npm run check` (`eslint . --max-warnings 0 && tsc --noEmit`), при отсутствии внешнего `base_url` поднимает изолированный `qa-senpai/dojo.lms.lite`, прогоняет `npx playwright test`, сохраняет `playwright-report` как артефакт и публикует HTML-отчёт в **GitHub Pages** (`publish-report`) на каждый `push` в `main`.
