# Инструкция по работе тестов: последовательность, шаги и зависимости (`dojo.lms.e2e`)

> **Связанные материалы:**
> - [Как работает архитектура проекта (HOW_IT_WORKS.md)](./HOW_IT_WORKS.md)
> - [Интерактивная визуальная схема (architecture-visual.html)](./architecture-visual.html)

Этот документ описывает **именно работу самих E2E-тестов**: в какой последовательности запускаются файлы и сценарии, что происходит до, во время и после каждого теста, а также от каких данных и фикстур зависит каждый кейс.

---

## 1. Глобальный порядок запуска

Согласно [playwright.config.ts](../playwright.config.ts):
- `workers: 1` и `fullyParallel: false` — **все тесты выполняются строго последовательно**, один за другим в одном воркере Chromium (`Desktop Chrome`), чтобы тесты с общей БД не конкурировали друг с другом.
- `testDir: "./tests"`, `testMatch: "**/*.spec.ts"` — Playwright находит файлы в алфавитном порядке, а внутри каждого файла запускает блоки `test.describe` и `test` строго сверху вниз:

| Очередь | Файл | Тесты | Количество |
| --- | --- | --- | --- |
| 1 | [tests/auth.spec.ts](../tests/auth.spec.ts) | `E2E-0001` – `E2E-0007` | 7 |
| 2 | [tests/courses.spec.ts](../tests/courses.spec.ts) | `E2E-0008` – `E2E-0009` | 2 |
| 3 | [tests/learning.spec.ts](../tests/learning.spec.ts) | `E2E-0010` – `E2E-0012` | 3 |
| 4 | [tests/practice.spec.ts](../tests/practice.spec.ts) | `E2E-0013` – `E2E-0015` | 3 |

---

## 2. Жизненный цикл и граф зависимостей внутри каждого теста

Каждый тест импортирует `test` из [fixtures/index.ts](../fixtures/index.ts), где объединены `appTest`, `authTest` и `consoleTest` (`mergeTests`). Перед выполнением первой строки теста Playwright автоматически собирает все зависимости в строгой последовательности:

```mermaid
flowchart TD
  A["1. test.use({ userToLogin, ignoredConsoleErrors })"] --> B["2. storageState (fixtures/auth.ts)"]
  B -->|"userToLogin = null"| B1["Пустые cookies (Гость)"]
  B -->|"adminUser / studentUser"| B2["ensureAuthState(): verifiedCache → .auth/*.json → API sign-in"]
  B1 --> C["3. context → page"]
  B2 --> C
  C --> D["4. consoleErrors [auto: true] (fixtures/console.ts)"]
  D --> E["5. Ленивые фикстуры из аргументов теста (fixtures/index.ts)"]
  E --> F["6. Тело теста: test.step(...) по порядку"]
  F --> G["7. Teardown (в обратном порядке, даже при падении)"]
  G --> G1["courseCleanup: DELETE /api/courses/:id (reverse)"]
  G1 --> G2["guestApi / adminApi / studentApi: ctx.dispose()"]
  G2 --> G3["consoleErrors: проверка ошибок и вложение лога"]
  G3 --> G4["Закрытие page / context + screenshot/trace при сбое"]
```

### Как фикстуры зависят друг от друга

- **`storageState`** зависит от `userToLogin`, `playwright`, `baseURL`.
- **`page` и все 8 Page Objects** зависят от `context` (следовательно, открываются уже авторизованными, если задан `userToLogin`).
- **`browserApi`** зависит от `context` и использует cookies текущей браузерной сессии.
- **`guestApi`** создаёт отдельный чистый `APIRequestContext` без авторизации.
- **`adminApi` / `studentApi`** вызывают `ensureAuthState()` и создают независимые авторизованные `APIRequestContext`.
- **`courseCleanup`** **зависит от `adminApi`** — даже если тест явно не указал `adminApi` в параметрах (например, `E2E-0008`), Playwright автоматически инициализирует `adminApi`, чтобы удалить курсы в teardown.
- **`consoleErrors`** помечена `{ auto: true }` — активируется в каждом тесте автоматически.

---

## 3. Зависимости тестов

### 3.1. Зависимости между тестами
- **Между собой тесты НЕ зависят.** Ни один тест не опирается на состояние, созданное предыдущим тестом.
- Уникальность данных обеспечивают `createUniqueUser()` и `createCourseTitle()` из [data/testData.ts](../data/testData.ts).
- Все созданные курсы удаляются автоматически через `courseCleanup(courseId)` даже при падении теста.
- Любой сценарий можно запускать изолированно (`npx playwright test -g "E2E-0014"`).

### 3.2. Внешние зависимости от приложения (`dojo.lms.lite`)
Для запуска требуется работающий сервер на `BASE_URL` (по умолчанию `http://localhost:3000`) с выполненным `npm run db:seed`:

| Преднастроенная сущность (`db:seed`) | Константа в `data/testData.ts` | Какие тесты от неё зависят |
| --- | --- | --- |
| Администратор (`admin@dojo.test`) | `adminUser` | `E2E-0008`, `E2E-0010` – `E2E-0015` (а также `adminApi` и `courseCleanup`) |
| Студент (`student@dojo.test`) | `studentUser` | `E2E-0002`, `E2E-0007`, `E2E-0010` – `E2E-0014` |
| Демо-курс `"Перші кроки в автоматизації"` (`"Автоматизація"`) | `demoCourse` | `E2E-0009` |

> **Примечание об артефактах БД:** пользователи, создаваемые в `E2E-0001` и `E2E-0005` через `createUniqueUser()`, не удаляются после теста, но их email содержит `Date.now() + counter + random`, поэтому коллизии при повторных прогонах исключены.

---

## 4. Пошаговая последовательность всех 15 тестов

### Файл 1: [tests/auth.spec.ts](../tests/auth.spec.ts) — Регистрация, сессия и роли

#### `E2E-0001` — Регистрация нового студента и проверка cookie сессии
- **Роль:** Гость (`userToLogin: null`)
- **Фикстуры:** `signUpPage`, `dashboardPage`
- **Теги:** `@e2e`, `@auth`, `@smoke`
- **Последовательность:**
  1. Генерируется уникальный пользователь `createUniqueUser("reg")`.
  2. `signUpPage.open()` → открывает `/sign-up`.
  3. `signUpPage.register(user)` → заполняет форму, ждёт `POST /api/auth/sign-up` (`201`) и переход на `/dashboard`.
  4. `dashboardPage.expectOpened(user.name)` + `expectEmptyState()` + `header.expectSignedInAs(user.name)` + `expectSessionCookieAttributes()` (проверка `dojo_session`: `httpOnly: true`, `sameSite: "Lax"`, длина `> 30`).

#### `E2E-0002` — Запрет регистрации с уже существующим email
- **Роль:** Гость · **Опции:** `ignoredConsoleErrors: [/Failed to load resource.*status of 40[09]/]`
- **Фикстуры:** `signUpPage` · **Внешняя зависимость:** `studentUser` в БД
- **Теги:** `@e2e`, `@auth`, `@negative`
- **Последовательность:**
  1. Открывает `/sign-up`.
  2. Отправляет форму с `email: studentUser.email` → ждёт `POST /api/auth/sign-up` (`409`) и alert `"Цей email уже зареєстровано"`.

#### `E2E-0003` и `E2E-0004` — DDT-валидация невалидного email и короткого пароля
- **Роль:** Гость · **Опции:** `ignoredConsoleErrors: [/Failed to load resource.*status of 40[09]/]`
- **Фикстуры:** `signUpPage` · **Источник данных:** цикл `invalidRegistrationCases.forEach(...)` в [data/testData.ts](../data/testData.ts)
- **Теги:** `@e2e`, `@auth`, `@ddt`, `@negative`
- **Последовательность для каждого кейса:**
  1. Открывает `/sign-up`.
  2. `signUpPage.submitInvalidCase(testCase)` → заполняет поля (`E2E-0003`: `invalid-email@localhost`; `E2E-0004`: пароль `"short"`).
  3. Проверяет `form.checkValidity()`: если HTML5-валидация блокирует отправку — проверяет `input:invalid` и сохранение URL `/sign-up`; иначе ждёт `POST /api/auth/sign-up` (`400`) и текст `testCase.expectedError`.

#### `E2E-0005` — Вход, сохранение сессии после reload, выход и защита `/dashboard`
- **Роль:** Гость
- **Фикстуры:** `guestApi`, `signInPage`, `dashboardPage`
- **Теги:** `@e2e`, `@auth`, `@smoke`
- **Последовательность:**
  1. **API-сидинг:** `guestApi.signUp(user)` создаёт нового студента (`201`).
  2. **UI-вход и reload:** `signInPage.open()` → `signIn(email, password)` (`POST /api/auth/sign-in` → `200` → `/dashboard`) → `dashboardPage.expectOpened()` → `reload()` → повторная проверка `/dashboard`.
  3. **Выход и защита маршрута:** `dashboardPage.header.signOut()` (`POST /api/auth/sign-out` → `200` → `/sign-in`) → `expectNoSessionCookie()` → попытка `dashboardPage.open()` → проверка редиректа обратно на `/sign-in`.

#### `E2E-0006` — Ошибка входа при неверных учётных данных
- **Роль:** Гость · **Опции:** `ignoredConsoleErrors: [/Failed to load resource.*status of 401/]`
- **Фикстуры:** `signInPage`
- **Теги:** `@e2e`, `@auth`, `@negative`
- **Последовательность:**
  1. Открывает `/sign-in` → отправляет несуществующие `nobody@dojo.test` / `WrongPassword999!` → ждёт `401` и alert `"Неправильний email або пароль"`.

#### `E2E-0007` — Изоляция роли студента (UI + редирект + API 403)
- **Роль:** Студент (`test.use({ userToLogin: studentUser })`)
- **Фикстуры:** `dashboardPage`, `adminCoursesPage`, `browserApi`
- **Теги:** `@e2e`, `@roles`, `@security`
- **Последовательность:**
  1. Открывает `/dashboard` → проверяет имя студента и отсутствие ссылки `"Керування курсами"` в `Header`.
  2. Пытается открыть `/admin/courses` → проверяет редирект обратно на `/dashboard`.
  3. `browserApi.expectCreateCourseForbidden(...)` → от имени текущей студенческой сессии шлёт `POST /api/courses` и проверяет `403`.

---

### Файл 2: [tests/courses.spec.ts](../tests/courses.spec.ts) — CRUD курсов и публичный каталог

#### `E2E-0008` — Полный жизненный цикл курса (черновик → публикация → переименование → удаление)
- **Роль:** Админ (`test.use({ userToLogin: adminUser })`)
- **Фикстуры:** `adminCoursesPage`, `adminCourseDetailPage`, `guestApi`, `courseCleanup` *(неявно тянет `adminApi`)*
- **Теги:** `@e2e`, `@courses`, `@crud`
- **Последовательность:**
  1. Открывает `/admin/courses` → создаёт черновик (`published: false`, `POST /api/courses` → `201` → редирект на `/admin/courses/:id`) → сразу вызывает `courseCleanup(courseId)`.
  2. Через анонимный `guestApi` проверяет `GET /api/courses/:id` → `404` (черновик скрыт).
  3. Через `adminCourseDetailPage.updateCourse({ title: updatedTitle, published: true })` публикует и переименовывает курс (статус `"Збережено"` + обновление `<h1>`) → через `guestApi` проверяет `200`.
  4. `adminCourseDetailPage.deleteCourse()` подтверждает удаление через `ConfirmDialog` → проверяет редирект на `/admin/courses` и отсутствие курса в списке.
  5. **Teardown:** `courseCleanup` отправляет `DELETE /api/courses/:id` (получает допустимый `404`, если курс уже удалён).

#### `E2E-0009` — Фильтрация каталога, empty state и сброс фильтров
- **Роль:** Гость
- **Фикстуры:** `coursesPage` · **Внешняя зависимость:** `demoCourse` из `db:seed`
- **Теги:** `@e2e`, `@courses`, `@search`
- **Последовательность:**
  1. Открывает `/courses` → фильтрует по `demoCourse.title` и `demoCourse.category` → проверяет видимость карточки.
  2. Фильтрует по несуществующей строке `"no-such-course-xyz-9999"` → проверяет сообщение пустого состояния и `0` карточек.
  3. Нажимает `"Скинути"` (`resetFilters()`) → возвращается на `/courses` и снова видит `demoCourse`.

---

### Файл 3: [tests/learning.spec.ts](../tests/learning.spec.ts) — Главы, управление доступом и квиз

#### `E2E-0010` — Порядок опубликованных глав, скрытие черновика и навигация
- **Роль:** Студент (`test.use({ userToLogin: studentUser })`)
- **Фикстуры:** `adminApi`, `lessonPage`, `courseCleanup`
- **Теги:** `@e2e`, `@chapters`
- **Последовательность:**
  1. **API-сидинг (`adminApi`):** создаёт опубликованный курс (`courseCleanup`), две опубликованные главы (`"Розділ 1"`, `"Розділ 2"`), один черновик (`"Прихована чернетка"`, `published: false`) и выдаёт доступ `studentUser`.
  2. **UI-проверка:** открывает `"Розділ 1"` → проверяет заголовок, список сайдбара ровно из `["Розділ 1", "Розділ 2"]` и отсутствие черновика.
  3. Переходит `"Наступний розділ →"` (видит `"Розділ 2"`) → возвращается `"← Попередній розділ"` (видит `"Розділ 1"`).
  4. **Teardown:** удаляет курс через `courseCleanup`.

#### `E2E-0011` — Выдача и отзыв доступа студенту (403 → 200 → 403)
- **Роль:** Админ (`test.use({ userToLogin: adminUser })`)
- **Фикстуры:** `adminApi`, `studentApi`, `adminCourseDetailPage`, `courseCleanup`
- **Теги:** `@e2e`, `@access`, `@security`
- **Последовательность:**
  1. **API-сидинг (`adminApi`):** создаёт курс (`courseCleanup`), главу `"Приватний урок"` и загружает файл `lesson-handout.txt`.
  2. **Проверка до доступа (`studentApi`):** `GET` главы → `403`, `GET` файла → `403`.
  3. **Выдача доступа в UI:** открывает `/admin/courses/:id` → `addStudent(studentUser.email)` → через `studentApi` проверяет `200` на главу и точное содержимое файла (с `content-disposition: attachment;`).
  4. **Отзыв доступа в UI:** `revokeStudent(studentUser.email)` подтверждает отзыв через `ConfirmDialog` → через `studentApi` проверяет возврат `403` на главу и файл.
  5. **Teardown:** удаляет курс.

#### `E2E-0012` — Самозапись на курс, повторная попытка квиза и сохранение прогресса
- **Роль:** Студент (`test.use({ userToLogin: studentUser })`)
- **Фикстуры:** `adminApi`, `courseDetailPage`, `lessonPage`, `courseCleanup`
- **Теги:** `@e2e`, `@quiz`
- **Последовательность:**
  1. **API-сидинг (`adminApi`):** создаёт курс (`courseCleanup`), главу и квиз `sampleQuiz`.
  2. **Самозапись в UI:** открывает `/courses/:id` → нажимает `"Записатися на курс"` (`POST .../enroll` → `200`) → переходит к уроку → открывает вкладку `"Вправи"`.
  3. **Прохождение и persistence:** отправляет неверный ответ (`POST .../attempt` → `passed: false`, сообщение об ошибке) → отправляет правильный ответ (`passed: true`, `"✓ Правильно!"`) → делает `reload()`, снова открывает `"Вправи"` и проверяет статус `"✓ Виконано"`.
  4. **Teardown:** удаляет курс.

---

### Файл 4: [tests/practice.spec.ts](../tests/practice.spec.ts) — JS-раннер, ДЗ и вложения

#### `E2E-0013` — JavaScript-песочница: 4 сценария выполнения кода
- **Роль:** Студент (`test.use({ userToLogin: studentUser })`)
- **Фикстуры:** `adminApi`, `lessonPage`, `courseCleanup`
- **Теги:** `@e2e`, `@javascript`
- **Последовательность:**
  1. **API-сидинг (`adminApi`):** создаёт курс (`courseCleanup`), главу, кодовую задачу `sampleCode` (`solve(a, b)`) и выдаёт доступ `studentUser`.
  2. Открывает урок → вкладку `"Вправи"` и последовательно прогоняет 4 варианта кода:
     - неверное решение (`a - b`) → `"✗ Тест 1"`;
     - синтаксическая ошибка → видимый alert;
     - бесконечный цикл (`while (true) {}`) → `"Час виконання перевищено (5 секунд)"`;
     - верное решение (`a + b`) → `"✓ Тест 3"` и бейдж `"✓ Виконано"`.
  3. **Teardown:** удаляет курс.

#### `E2E-0014` — Правила завершения курса (0% → ДЗ → REVISION → ACCEPTED → 100%)
- **Роль:** Студент (`test.use({ userToLogin: studentUser })`)
- **Фикстуры:** `adminApi`, `lessonPage`, `dashboardPage`, `courseCleanup`
- **Теги:** `@e2e`, `@homework`, `@completion`
- **Последовательность:**
  1. **API-сидинг (`adminApi`):** создаёт курс (`courseCleanup`), главу с домашним заданием, квиз `sampleQuiz` и выдаёт доступ `studentUser`.
  2. **Проверка правила 0%:** открывает урок → отмечает конспект прочитанным (`"✓ Конспект прочитано"`) → открывает `/dashboard` → проверяет прогресс `0%` (`"У процесі"`).
  3. **Квиз + первая сдача ДЗ:** возвращается в урок → проходит квиз → на вкладке `"ДЗ"` отправляет первую версию (`"Очікує перевірки"`).
  4. **Доработка (`REVISION`):** `adminApi.reviewHomework(courseId, "REVISION", feedback)` → `lessonPage.reload()` → на вкладке `"ДЗ"` проверяет статус `"Потрібне доопрацювання"` и текст комментария → повторно отправляет ДЗ (`resubmit = true`).
  5. **Принятие (`ACCEPTED`) и 100%:** `adminApi.reviewHomework(courseId, "ACCEPTED", "Прийнято!")` → `reload()` → проверяет `"Зараховано"` и `"✓ Домашнє завдання зараховано"` → на `/dashboard` проверяет прогресс `100%` (`"Завершено"`).
  6. **Teardown:** удаляет курс.

#### `E2E-0015` — Валидация загрузки файлов и проверка скачанного содержимого
- **Роль:** Админ (`test.use({ userToLogin: adminUser, ignoredConsoleErrors: [/Failed to load resource.*status of 400/] })`)
- **Фикстуры:** `adminApi`, `adminCourseDetailPage`, `lessonPage`, `courseCleanup`
- **Теги:** `@e2e`, `@files`, `@validation`
- **Последовательность:**
  1. **API-сидинг (`adminApi`):** создаёт курс (`courseCleanup`) и опубликованную главу.
  2. **Негативная валидация (UI):** открывает `/admin/courses/:id` → загружает `blocked.exe` (`POST .../attachments` → `400`, ошибка допустимых форматов) → загружает пустой `empty.txt` (`400`, ошибка размера).
  3. **Позитивная загрузка и скачивание:** загружает `lesson-handout.txt` (`201`, появляется ссылка) → открывает урок → кликает по файлу в сайдбаре, перехватывает `page.waitForEvent("download")`, проверяет имя файла, отсутствие ошибки и сверяет байт-в-байт содержимое файла на диске с эталоном.
  4. **Teardown:** удаляет курс.

---

## 5. Точечный запуск отдельных тестов

```bash
# Запустить все 15 тестов по порядку
npm test

# Запустить один конкретный файл
npx playwright test tests/learning.spec.ts

# Запустить один конкретный кейс по ID
npx playwright test -g "E2E-0014"

# Запустить по тегу (например, только smoke или security)
npx playwright test --grep @smoke
npx playwright test --grep @security
```
