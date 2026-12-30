# Инструкция по работе тестов: последовательность, шаги и зависимости (`dojo.lms.e2e`)

> **Связанные материалы:**
> - [Как работает архитектура проекта (HOW_IT_WORKS.md)](./HOW_IT_WORKS.md)
> - [Интерактивная визуальная схема (architecture-visual.html)](./architecture-visual.html)

Этот документ описывает **именно работу самих E2E-тестов**: порядок запуска, внутренний жизненный цикл фикстур, зависимости от преднастроенных данных и пошаговую цепочку всех 15 сценариев.

---

## 1. Порядок запуска и параллельность

Согласно [playwright.config.ts](../playwright.config.ts):
- **Локально:** `fullyParallel: true`, `workers: 2` — независимые тесты выполняются в 2 параллельных воркера (все 15 тестов проходят примерно за ~15–20 секунд). Атомарная запись кэша `.auth/` в [app/utils/auth/storageState.ts](../app/utils/auth/storageState.ts) исключает гонки между воркерами.
- **В CI (`process.env.CI`):** `workers: 1`, `retries: 2` — последовательный прогон для максимальной стабильности на shared runner.
- Файлы находятся в `tests/e2e/` по доменам:

| № | Файл | Тесты | Количество |
| --- | --- | --- | --- |
| 1 | [tests/e2e/auth/auth.spec.ts](../tests/e2e/auth/auth.spec.ts) (+ [sign-up.data.ts](../tests/e2e/auth/sign-up.data.ts)) | `E2E-0001` – `E2E-0007` | 7 |
| 2 | [tests/e2e/courses/courses.spec.ts](../tests/e2e/courses/courses.spec.ts) | `E2E-0008` – `E2E-0009` | 2 |
| 3 | [tests/e2e/learning/learning.spec.ts](../tests/e2e/learning/learning.spec.ts) | `E2E-0010` – `E2E-0012` | 3 |
| 4 | [tests/e2e/practice/practice.spec.ts](../tests/e2e/practice/practice.spec.ts) | `E2E-0013` – `E2E-0015` | 3 |

---

## 2. Жизненный цикл и граф зависимостей внутри каждого теста

Каждый тест импортирует `test` из [tests/fixtures/index.ts](../tests/fixtures/index.ts) (`mergeTests(pagesTest, apiTest, authTest, consoleTest)`):

```mermaid
flowchart TD
  A["1. test.use({ userToLogin, ignoredConsoleErrors })"] --> B["2. storageState (tests/fixtures/authFixtures.ts)"]
  B -->|"userToLogin = null"| B1["Пустые cookies (Гость)"]
  B -->|"adminUser / studentUser"| B2["ensureAuthState(): verifiedCache → .auth/*.json → atomic API sign-in"]
  B1 --> C["3. context → page"]
  B2 --> C
  C --> D["4. consoleErrors [auto: true] (tests/fixtures/consoleFixtures.ts)"]
  D --> E["5. Ленивые фикстуры (pagesFixtures.ts + apiFixtures.ts)"]
  E --> F["6. Тело теста: test.step(...) по порядку"]
  F --> G["7. Teardown (в обратном порядке, даже при падении)"]
  G --> G1["courseCleanup: DELETE /api/courses/:id (LIFO)"]
  G1 --> G2["guestApi / adminApi / studentApi: ctx.dispose()"]
  G2 --> G3["consoleErrors: проверка ошибок и вложение лога"]
  G3 --> G4["Закрытие page / context + retain-on-failure trace"]
```

### Граф зависимостей фикстур
- **`storageState`** (`authFixtures.ts`) зависит от `userToLogin`, `playwright`, `baseURL` и вызывает `ensureAuthState` из `@utils`.
- **8 Page Objects** (`pagesFixtures.ts`) зависят от `page` и уже получают готовую авторизованную сессию.
- **`browserApi`** (`apiFixtures.ts`) зависит от `context` (использует cookies текущего браузера).
- **`guestApi` / `adminApi` / `studentApi`** (`apiFixtures.ts`) создают изолированные `APIRequestContext` и закрывают их в `finally`.
- **`courseCleanup`** (`apiFixtures.ts`) **зависит от `adminApi`** — Playwright автоматически поднимает `adminApi` ради уборки, даже если тест не запрашивал его напрямую (`E2E-0008`).
- **`consoleErrors`** (`consoleFixtures.ts`, `{ auto: true }`) запускается в каждом тесте автоматически.

---

## 3. Зависимости тестов

### Между собой
- **Тесты полностью независимы** — любой тест можно запускать изолированно (`npx playwright test -g "E2E-0014"`).
- Уникальные данные создаются через `createUniqueUser()` и `createCourseTitle()` ([tests/data/](../tests/data/index.ts)), а курсы удаляются в `courseCleanup(courseId)`.

### Внешние зависимости (`dojo.lms.lite` после `db:seed`)
Если рядом лежит `../dojo.lms.lite`, `playwright.config.ts` сам поднимает `scripts/e2e-server.mjs` на `http://127.0.0.1:3106` со свежей сидированной SQLite-БД:

| Преднастроенная сущность (`db:seed`) | Константа (`@data`) | Где используется |
| --- | --- | --- |
| Администратор (`admin@dojo.test`) | `adminUser` | `E2E-0008`, `E2E-0010` – `E2E-0015`, `adminApi`, `courseCleanup` |
| Студент (`student@dojo.test`) | `studentUser` | `E2E-0002`, `E2E-0007`, `E2E-0010` – `E2E-0014` |
| Демо-курс `"Перші кроки в автоматизації"` (`"Автоматизація"`) | `demoCourse` | `E2E-0009` |

---

## 4. Пошаговая последовательность всех 15 тестов

### 1. [tests/e2e/auth/auth.spec.ts](../tests/e2e/auth/auth.spec.ts)
- **`E2E-0001`** *(Гость · `signUpPage`, `dashboardPage`)*: регистрация `createUniqueUser("reg")` (`POST /api/auth/sign-up` → `201` → `/dashboard`) → проверка приветствия, empty state, имени в `header`, атрибутов `httpOnly` cookie `dojo_session`.
- **`E2E-0002`** *(Гость · `ignoredConsoleErrors: [/40[09]/]`)*: `signUpPage.expectDuplicateRegistration(...)` с email `studentUser` → `409` + `SIGN_UP_TEXTS.duplicateEmailError`.
- **`E2E-0003` – `E2E-0004`** *(DDT из [sign-up.data.ts](../tests/e2e/auth/sign-up.data.ts) · Гость · `ignoredConsoleErrors: [/40[09]/]`)*: `signUpPage.expectInvalidRegistration(testCase)` для невалидного email и короткого пароля (HTML5 `checkValidity()` или серверный `400`).
- **`E2E-0005`** *(Гость · `guestApi`, `signInPage`, `dashboardPage`)*: `guestApi.signUp(user)` → вход через UI (`200` → `/dashboard`) → `reload()` → `header.signOut()` (`200` → `/sign-in`) → проверка удаления cookie и редиректа с `/dashboard`.
- **`E2E-0006`** *(Гость · `ignoredConsoleErrors: [/401/]`)*: `signInPage.expectInvalidCredentials(...)` → `401` + `SIGN_IN_TEXTS.invalidCredentialsError`.
- **`E2E-0007`** *(Студент `userToLogin: studentUser` · `dashboardPage`, `adminCoursesPage`, `browserApi`)*: скрытая админ-ссылка в `header` → редирект с `/admin/courses` на `/dashboard` → `browserApi.expectCreateCourseForbidden(...)` (`403`).

### 2. [tests/e2e/courses/courses.spec.ts](../tests/e2e/courses/courses.spec.ts)
- **`E2E-0008`** *(Админ · `adminCoursesPage`, `adminCourseDetailPage`, `guestApi`, `courseCleanup`)*: создание черновика (`201` + `courseCleanup`) → `guestApi` получает `404` → публикация и переименование → `guestApi` получает `200` → удаление через `ConfirmDialog` и проверка отсутствия в списке.
- **`E2E-0009`** *(Гость · `coursesPage` · `demoCourse`)*: фильтр по названию и категории `demoCourse` → несовпадающий запрос и empty state → сброс фильтров → возврат `demoCourse`.

### 3. [tests/e2e/learning/learning.spec.ts](../tests/e2e/learning/learning.spec.ts)
- **`E2E-0010`** *(Студент · `adminApi`, `lessonPage`, `courseCleanup`)*: сидинг курса, 2 опубликованных глав, 1 черновика и доступа → проверка порядка в сайдбаре, скрытия черновика и навигации «Наступний» / «Попередній».
- **`E2E-0011`** *(Админ · `adminApi`, `studentApi`, `adminCourseDetailPage`, `courseCleanup`)*: сидинг курса, главы и файла → `studentApi` получает `403` → выдача доступа в UI → `studentApi` получает `200` и содержимое файла → отзыв доступа через `ConfirmDialog` → снова `403`.
- **`E2E-0012`** *(Студент · `adminApi`, `courseDetailPage`, `lessonPage`, `courseCleanup`)*: сидинг курса с квизом → самозапись (`POST .../enroll`) → `lessonPage.quiz.submit(wrong, false)` → `lessonPage.quiz.submit(correct, true)` → `reload()` → `lessonPage.quiz.expectPassed()`.

### 4. [tests/e2e/practice/practice.spec.ts](../tests/e2e/practice/practice.spec.ts)
- **`E2E-0013`** *(Студент · `adminApi`, `lessonPage`, `courseCleanup`)*: сидинг JS-задачи → `lessonPage.codeExercise.run(...)` для 4 режимов: `wrong`, `syntax-error`, `timeout` (5с), `pass` → `lessonPage.codeExercise.expectPassed()`.
- **`E2E-0014`** *(Студент · `adminApi`, `lessonPage`, `dashboardPage`, `courseCleanup`)*: отметка конспекта (`0%`, `"У процесі"`) → `lessonPage.quiz.submit(...)` + `lessonPage.homework.submit(...)` → `adminApi.reviewHomework("REVISION")` → `lessonPage.homework.expectRevision(...)` + повторная отправка → `adminApi.reviewHomework("ACCEPTED")` → `lessonPage.homework.expectAccepted()` → `dashboardPage` (`100%`, `"Завершено"`).
- **`E2E-0015`** *(Админ · `ignoredConsoleErrors: [/400/]` · `adminApi`, `adminCourseDetailPage`, `lessonPage`, `courseCleanup`)*: отклонение `blocked.exe` и `empty.txt` (`400`) → загрузка `lesson-handout.txt` (`201`) → `lessonPage.expectDownloadedFileContent(...)` с проверкой имени и точного содержимого на диске.

---

## 5. Команды запуска

```bash
npm test                                           # Все 15 тестов (2 воркера локально)
npx playwright test tests/e2e/learning/learning.spec.ts
npx playwright test -g "E2E-0014"
npx playwright test --grep @smoke
npm run check                                      # eslint . --max-warnings 0 && tsc --noEmit
```
