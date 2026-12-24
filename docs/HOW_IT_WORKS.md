# Пошаговая инструкция: как работает код в проекте `dojo.lms.e2e`

> **Визуальное объяснение работы кода и карта тестов:**
> - [Интерактивная визуальная схема (открыть в браузере)](./architecture-visual.html) — пошаговый симулятор потока выполнения, схема фикстур/auth-кэша, карта Page Objects и интерактивный реестр всех 15 тестов.
> - [Последовательность, шаги и зависимости всех 15 тестов (TESTS_EXECUTION_GUIDE.md)](./TESTS_EXECUTION_GUIDE.md) — подробный разбор того, что за чем запускается и от чего зависит каждый сценарий.

---

## Общая карта архитектуры

Проект построен по слоистой архитектуре **Playwright + TypeScript**: тесты не содержат локаторов и прямых HTTP-вызовов — они читаются как бизнес-сценарии, а вся техническая логика разнесена по чётким слоям.

```mermaid
flowchart LR
  A["1. Конфиг<br/>playwright.config.ts<br/>tsconfig.json"] --> B["2. Auth-кэш<br/>fixtures/auth.ts<br/>.auth/*.json"]
  B --> C["3. Фикстуры + Console<br/>fixtures/index.ts<br/>fixtures/console.ts"]
  C --> F["6. Тесты (15 E2E)<br/>tests/*.spec.ts"]
  C --> D["4. API и Данные<br/>api/LmsApiClient.ts<br/>data/testData.ts"]
  C --> E["5. Page Objects<br/>pages/BasePage.ts<br/>pages/*Page.ts"]
  F -->|быстрый сидинг и проверки| D
  F -->|UI-шаги| E
  F --> G["7. Teardown и Отчёт<br/>courseCleanup + consoleErrors<br/>playwright-report/"]
  G -->|DELETE /api/courses/:id| D
```

---

## Жизненный цикл одного теста (шаг за шагом)

Ниже — точный порядок того, что происходит от момента запуска `npm test` до появления HTML-отчёта.

### Шаг 1. Конфигурация, алиасы и статические правила

При запуске `npm test` (см. [package.json](../package.json)) выполняются настройки из трёх корневых файлов:

1. **[playwright.config.ts](../playwright.config.ts)**:
   - Считывает `BASE_URL` из переменной окружения (по умолчанию `http://localhost:3000`).
   - Ищет все тесты по шаблону `tests/**/*.spec.ts`.
   - Запускает браузер `Desktop Chrome` (Chromium) в **1 воркер** (`workers: 1`, `fullyParallel: false`), чтобы тесты с общей БД не конфликтовали между собой.
   - Устанавливает таймауты: `45_000` мс на тест и `10_000` мс на `expect`.
   - Включает `screenshot: "only-on-failure"`, `trace: "on-first-retry"` и `retries: 2` в CI.
   - Формирует отчёты: в консоль (`list` локально / `github` в CI) и в папку `playwright-report/` (`html`).
2. **[tsconfig.json](../tsconfig.json)**:
   - Включён `strict: true`.
   - Настроены удобные path-алиасы:
     - `@fixtures` → `fixtures/index.ts`
     - `@api` → `api/LmsApiClient.ts`
     - `@data` → `data/testData.ts`
     - `@pages/*` → `pages/*`
3. **[eslint.config.mjs](../eslint.config.mjs)**:
   - Запрещает `console.log` (`no-console: error`) и тип `any` (`@typescript-eslint/no-explicit-any: error`).
   - В тестах запрещает нестабильные ожидания: `playwright/no-wait-for-timeout` и `playwright/no-networkidle`.
   - Проверить проект целиком можно командой `npm run check` (`eslint . && tsc --noEmit`).

---

### Шаг 2. API-авторизация и двухуровневый кэш сессий

Файл: **[fixtures/auth.ts](../fixtures/auth.ts)**

Вместо того чтобы логиниться через UI-форму в начале каждого теста, в `test.describe` достаточно указать роль:

```ts
test.use({ userToLogin: adminUser });   // или studentUser
```

Далее срабатывает фикстура `storageState` и функция `ensureAuthState()`:

```mermaid
sequenceDiagram
  participant Test as Тест (describe)
  participant Auth as fixtures/auth.ts
  participant Cache as verifiedCache + .auth/*.json
  participant API as LmsApiClient / Сервер

  Test->>Auth: userToLogin = studentUser (или null)
  alt userToLogin === null
    Auth-->>Test: Пустой storageState (гость)
  else Пользователь задан
    Auth->>Cache: Есть в verifiedCache и на диске?
    alt Да
      Cache-->>Auth: Вернуть путь .auth/<origin>__<email>.json
    else Есть файл на диске, но не проверен
      Auth->>API: GET /dashboard (maxRedirects: 0)
      alt Статус 200
        Auth->>Cache: Добавить в verifiedCache
      else Сессия истекла (не 200)
        Auth->>API: POST /api/auth/sign-in
        Auth->>Cache: Сохранить новый storageState в .auth/*.json
      end
    end
    Auth-->>Test: Передать storageState в браузерный контекст
  end
```

Результат:
- Авторизация выполняется по API один раз и переиспользуется между тестами и запусками.
- Разные стенды (`BASE_URL`) не мешают друг другу, потому что имя файла включает и `origin`, и `email`: `.auth/<safeOrigin>__<safeEmail>.json`.

---

### Шаг 3. Автоматический контроль ошибок консоли браузера

Файл: **[fixtures/console.ts](../fixtures/console.ts)**

Фикстура `consoleErrors` помечена флагом `{ auto: true }` — она запускается в **каждом тесте автоматически**, даже если тест не указывает её в аргументах:

1. До выполнения тела теста подписывается на `page.on("console")` (собирает сообщения типа `"error"`) и `page.on("pageerror")` (неперехваченные исключения JS).
2. После завершения теста отписывается от слушателей и фильтрует ошибки по опции `ignoredConsoleErrors: RegExp[]`.
   - Например, в негативных тестах (`E2E-0002..0004`, `E2E-0006`, `E2E-0015`) ожидаемые HTTP-ошибки браузера (`400`, `401`, `409`) явно добавлены в `test.use({ ignoredConsoleErrors: [...] })`.
3. Если были ошибки, прикрепляет вложение `browser-console-errors` к отчёту Playwright.
4. Если `failOnConsoleErrors` включён (по умолчанию `true`; отключается через `FAIL_ON_CONSOLE_ERRORS=false`) и остались неигнорируемые ошибки — тест гарантированно падает.

---

### Шаг 4. Сборка всех фикстур (`mergeTests`)

Файл: **[fixtures/index.ts](../fixtures/index.ts)**

Единая точка входа для всех тестов (`import { test } from "@fixtures"`):

```ts
export const test = mergeTests(appTest, authTest, consoleTest);
```

`appTest` лениво создаёт и внедряет в тест только те зависимости, которые указаны в параметрах функции `async ({ ... }) => {}`:

| Категория | Фикстуры | Назначение |
| --- | --- | --- |
| **Page Objects (8 шт.)** | `signInPage`, `signUpPage`, `coursesPage`, `courseDetailPage`, `dashboardPage`, `lessonPage`, `adminCoursesPage`, `adminCourseDetailPage` | Обёртки над текущим `page` для UI-действий и проверок |
| **API-клиенты (4 шт.)** | `guestApi`, `browserApi`, `adminApi`, `studentApi` | Анонимный контекст, контекст с cookies текущего браузера, авторизованный админ и авторизованный студент |
| **Авто-очистка** | `courseCleanup` | Функция `courseCleanup(courseId)` запоминает созданные курсы и удаляет их в обратном порядке после завершения теста |

> Важно: `guestApi`, `adminApi` и `studentApi` создают изолированные `APIRequestContext` и гарантированно закрывают их в `finally { await ctx.dispose(); }`.

---

### Шаг 5. Фабрики тестовых данных и DDT

Файл: **[data/testData.ts](../data/testData.ts)**

Здесь собраны все данные и генераторы, чтобы тесты оставались независимыми:

- **Seed-аккаунты**: `adminUser` (`admin@dojo.test` / `SEED_ADMIN_*`) и `studentUser` (`student@dojo.test` / `SEED_STUDENT_*`).
- **Демо-курс**: `demoCourse` (`"Перші кроки в автоматизації"`, категория `"Автоматизація"`).
- **Генераторы уникальности**:
  - `createUniqueUser(prefix)` — уникальный `email` на базе `Date.now()`, счётчика и случайного числа.
  - `createCourseTitle(prefix)` — уникальное название курса.
- **DDT-массив**: `invalidRegistrationCases` — набор негативных кейсов валидации регистрации (`E2E-0003` некорректный email, `E2E-0004` короткий пароль), по которому в `auth.spec.ts` генерируются тесты в цикле `.forEach(...)`.
- **Учебные шаблоны**: `sampleQuiz` (вопрос + варианты + правильный индекс), `sampleCode` (функция `solve(a, b)`, 3 теста, неправильное решение, синтаксическая ошибка, бесконечный цикл, верное решение) и `fileSamples` (`validTxt`, `invalidExe`, `emptyTxt`).

---

### Шаг 6. Единый API-клиент для сидинга, проверок и уборки

Файл: **[api/LmsApiClient.ts](../api/LmsApiClient.ts)**

Используется для трёх задач:
1. **Быстрый сидинг (Setup)** — создаёт тестовые сущности за доли секунды вместо кликов по UI:
   - `signIn`, `signUp`, `isSessionActive`
   - `createCourse`, `createChapter`, `createQuiz`, `createCodeExercise`
   - `grantAccess`, `uploadFile`
2. **Проверки прав и API-контрактов (Verification)**:
   - `expectCreateCourseForbidden` — студент получает `403` на `POST /api/courses`.
   - `expectCoursePublicStatus` — черновик возвращает `404`, опубликованный курс — `200`.
   - `expectChapterStatus`, `expectFileStatus`, `expectFileContent` — проверка изоляции приватных глав и вложений (`403` ↔ `200`, заголовок `content-disposition: attachment;`, точное содержимое).
   - `reviewHomework` — получает ID сабмита со страницы `/admin/courses/:id` и отправляет `PATCH /api/courses/:id/reviews/:submissionId` со статусом `"REVISION"` или `"ACCEPTED"`.
3. **Очистка (Cleanup)**:
   - `deleteCourse` — удаляет курс (`DELETE /api/courses/:id`), допускает статусы `200` и `404` (идемпотентность, если курс уже удалил сам тест).

> Все мутирующие запросы (`POST`, `PATCH`, `DELETE`) автоматически отправляют заголовок `{ Origin: this.origin }`, чтобы проходить CSRF-защиту приложения.

---

### Шаг 7. Page Object Model, компоненты и модалки

Папка: **[pages/](../pages/)** (все классы строго на TypeScript, по одному файлу на страницу)

- **[pages/BasePage.ts](../pages/BasePage.ts)** — абстрактный базовый класс для всех страниц:
  - Содержит композиционный компонент `this.header = new Header(page)`.
  - Предоставляет общие методы `open()`, `reload()`.
  - Проверяет безопасность cookies: `expectSessionCookieAttributes()` (наличие `dojo_session`, `httpOnly: true`, `sameSite: "Lax"`, длина токена `> 30`) и `expectNoSessionCookie()`.
- **[pages/components/Header.ts](../pages/components/Header.ts)** — проверка имени вошедшего пользователя (`.username`), скрытие ссылки «Керування курсами» для студента, выход через `POST /api/auth/sign-out` с ожиданием редиректа на `/sign-in`.
- **[pages/modals/ConfirmDialog.ts](../pages/modals/ConfirmDialog.ts)** — метод `acceptDuring(action, expectedText)` вешает `page.once("dialog", ...)` до клика, принимает нативный `window.confirm`, проверяет, что диалог действительно показался и содержит нужный текст.
- **8 Page Object классов**:
  1. [SignInPage.ts](../pages/SignInPage.ts) (`/sign-in`) — успешный вход (200 → `/dashboard`) и ошибка (401 + alert).
  2. [SignUpPage.ts](../pages/SignUpPage.ts) (`/sign-up`) — регистрация (201), дубликат (409), а в `submitInvalidCase()` умная ветка: сначала проверяет HTML5 `form.checkValidity()`, и если браузер пропускает форму — ждёт серверный `400`.
  3. [CoursesPage.ts](../pages/CoursesPage.ts) (`/courses`) — фильтрация по запросу/категории, сброс, проверка карточек и пустого состояния.
  4. [CourseDetailPage.ts](../pages/CourseDetailPage.ts) (`/courses/:id`) — запись на курс (`POST .../enroll`) и переход к уроку.
  5. [DashboardPage.ts](../pages/DashboardPage.ts) (`/dashboard`) — проверка приветствия, empty state и прогресса курса (`0%` / `100%`, статус `"У процесі"` / `"Завершено"`).
  6. [LessonPage.ts](../pages/LessonPage.ts) (`/learn/:courseId/:chapterId`) — сайдбар глав, переключение вперёд/назад, отметка конспекта прочитанным, квиз (`POST .../attempt`), JS-раннер (`pass` / `wrong` / `syntax-error` / `timeout`), отправка и повторная отправка ДЗ, скачивание вложения с проверкой имени и содержимого файла на диске.
  7. [AdminCoursesPage.ts](../pages/AdminCoursesPage.ts) (`/admin/courses`) — создание курса (201 + возврат `id` + проверка URL) и проверка удаления из списка.
  8. [AdminCourseDetailPage.ts](../pages/AdminCourseDetailPage.ts) (`/admin/courses/:id`) — редактирование/публикация курса, изменение порядка глав, добавление/отзыв студента через `ConfirmDialog`, загрузка валидных (201) и невалидных (400) файлов, удаление курса.

**Главный паттерн синхронизации во всех Page Objects**:
```ts
// 1. Сначала запускаем ожидание сетевого ответа
const responsePromise = this.page.waitForResponse(
  (res) => res.url().includes("/api/auth/sign-in") && res.request().method() === "POST",
);
// 2. Затем выполняем клик
await this.submitButton.click();
// 3. Проверяем статус и итоговое состояние UI
expect((await responsePromise).status()).toBe(200);
```
Это полностью исключает гонки (race conditions) и заменяет `waitForTimeout` / `networkidle`.

---

### Шаг 8. Тестовые спецификации (15 E2E-кейсов)

Все тесты находятся в папке **[tests/](../tests/)**, структурированы через `test.step(...)` и помечены тегами (`@smoke`, `@auth`, `@ddt`, `@security`, `@crud` и др.):

1. **[tests/auth.spec.ts](../tests/auth.spec.ts)** (`E2E-0001` – `E2E-0007`):
   - Регистрация нового студента + проверка `httpOnly` cookie (`E2E-0001`).
   - Негативные проверки: дубликат email (`E2E-0002`) и DDT-валидация (`E2E-0003`, `E2E-0004`).
   - Вход, сохранение сессии после `reload`, выход и редирект гостя с `/dashboard` (`E2E-0005`).
   - Ошибка входа при неверном пароле (`E2E-0006`).
   - Изоляция роли студента: скрытая ссылка в хедере, редирект с `/admin/courses`, `403` на `POST /api/courses` (`E2E-0007`).
2. **[tests/courses.spec.ts](../tests/courses.spec.ts)** (`E2E-0008` – `E2E-0009`):
   - Полный CRUD курса админом: черновик (`404` в публичном API) → публикация и переименование (`200`) → удаление через `ConfirmDialog` (`E2E-0008`).
   - Поиск по названию и категории в каталоге, проверка empty state и сброс фильтров (`E2E-0009`).
3. **[tests/learning.spec.ts](../tests/learning.spec.ts)** (`E2E-0010` – `E2E-0012`):
   - Отображение только опубликованных глав в нужном порядке, скрытие черновика и навигация вперёд/назад (`E2E-0010`).
   - Выдача и отзыв доступа студенту админом с API-проверкой переключения `403 → 200 → 403` на главу и файл (`E2E-0011`).
   - Самозапись на курс, неверный ответ в квизе → верный ответ → сохранение прогресса после перезагрузки (`E2E-0012`).
4. **[tests/practice.spec.ts](../tests/practice.spec.ts)** (`E2E-0013` – `E2E-0015`):
   - JS-раннер: неверный вывод, синтаксическая ошибка, таймаут бесконечного цикла (5с), успешное прохождение (`E2E-0013`).
   - Правила завершения курса: чтение конспекта оставляет `0%`, далее квиз + сдача ДЗ → `REVISION` от админа → повторная отправка → `ACCEPTED` → `100% ("Завершено")` (`E2E-0014`).
   - Загрузка файлов: отклонение `.exe` и пустого `.txt` (`400`), загрузка валидного `.txt` и сверка точного содержимого скачанного файла (`E2E-0015`).

---

### Шаг 9. Teardown, отчёты и CI-пайплайн

1. **После каждого теста** (даже при падении шага):
   - `courseCleanup` удаляет все зарегистрированные `courseId` в обратном порядке.
   - `consoleErrors` проверяет накопленные ошибки консоли.
   - `guestApi` / `adminApi` / `studentApi` освобождают свои HTTP-контексты.
2. **Локальный просмотр отчёта**:
   ```bash
   npm run report
   ```
3. **CI/CD в GitHub Actions** (**[.github/workflows/playwright.yml](../.github/workflows/playwright.yml)**):
   - Запускается на `push` в `main`, `pull_request` и вручную (`workflow_dispatch` с опциональным `base_url`).
   - Шаги: `npm ci` → `npm run check` (ESLint + TypeScript) → установка Chromium → если `base_url` не задан, автоматически выкачивает и собирает `qa-senpai/dojo.lms.lite` в `_app/`, поднимает изолированный сервер на `http://127.0.0.1:3106` и ждёт `/api/health` → запускает `npx playwright test` → загружает `playwright-report/` и `test-results/` как артефакт на 30 дней.

---

## Полезные команды

| Команда | Что делает |
| --- | --- |
| `npm test` | Запуск всех E2E-тестов в headless Chromium |
| `npm run test:headed` | Запуск с видимым окном браузера |
| `npm run test:ui` | Интерактивный Playwright UI Mode |
| `npx playwright test --grep @smoke` | Запуск только smoke-тестов |
| `npm run check` | Проверка ESLint и TypeScript (`tsc --noEmit`) |
| `npm run report` | Открыть последний HTML-отчёт |

---

## Как добавить новый E2E-тест (короткий чеклист)

1. При необходимости добавьте тестовые фабрики/константы в [data/testData.ts](../data/testData.ts).
2. Если нужен новый API-метод для сидинга или проверки — добавьте его в [api/LmsApiClient.ts](../api/LmsApiClient.ts) (не забывая `headers: this.headers` для мутаций).
3. Если появилась новая страница или действие UI — расширьте соответствующий класс в [pages/](../pages/) (наследуясь от `BasePage`, используя `waitForResponse` перед кликом) и при создании новой страницы зарегистрируйте её в [fixtures/index.ts](../fixtures/index.ts).
4. Напишите тест в нужном файле [tests/](../tests/) с использованием `test.step(...)`, `test.use({ userToLogin: ... })` и `courseCleanup(courseId)`.
5. Прогоните `npm run check` и `npm test`.
