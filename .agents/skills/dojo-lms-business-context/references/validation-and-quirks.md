# Validation Messages, Ukrainian UI Labels & Testing Quirks

## Exact Ukrainian UI Labels

- **Header:** `"Керування курсами"` (admin link, hidden for students), `"Вийти"` (sign-out button), `.username` (signed-in user display name).
- **Auth:** `"Увійти до навчання"`, `"Ім’я"` (note typographic right single quotation mark `’`), `"Email"`, `"Пароль"`, `"Увійти"`, `"Зареєструватися"`.
- **Catalog:** `"Пошук"`, `"Знайти"`, `"Скинути"`, `"Курсів не знайдено. Спробуйте інший запит."`.
- **Course Detail:** `"Записатися на курс"`, `"Перейти до навчання"`.
- **Dashboard:** `"Моє навчання"`, `"Ви ще не записані на курси."`, `"У процесі"`, `"Завершено"`.
- **Lesson Player:** `"Позначити як прочитане"`, `"✓ Конспект прочитано"`, `"Вправи"`, `"ДЗ"`, `"Наступний розділ →"`, `"← Попередній розділ"`, `"Перевірити відповідь"`, `"✓ Правильно!"`, `"Відповідь неправильна. Спробуйте ще раз."`, `"✓ Виконано"`, `"JavaScript"`, `"Запустити тести"`, `"Відповідь або посилання"`, `"Надіслати роботу"`, `"Надіслати повторно"`, `"Очікує перевірки"`, `"Потрібне доопрацювання"`, `"Зараховано"`, `"✓ Домашнє завдання зараховано"`.
- **Admin:** `"Назва курсу"`, `"Опис курсу (Markdown)"`, `"Категорія"`, `"Опубліковано"`, `"Створити курс"`, `"Зберегти курс"`, `"Збережено"`, `"Email студента"`, `"Додати учасника"`, `"Відкликати доступ"`, `"Матеріали курсу"`, `"Файл до 5 MB"`, `"Додати файл"`, `"Видалити курс"`.

## Exact Validation & Error Messages

| Trigger | Status / Type | Exact Text |
| --- | --- | --- |
| Wrong email or password on sign-in | `401` | `Неправильний email або пароль` |
| Duplicate email on sign-up | `409` | `Цей email уже зареєстровано` |
| Invalid email format on sign-up | `400` / HTML5 | `Вкажіть коректний email` |
| Password shorter than 8 chars | `400` / HTML5 | `Пароль — щонайменше 8 символів` |
| JS exercise infinite loop (> 5s) | Client runner | `Час виконання перевищено (5 секунд)` |
| Disallowed attachment extension (`.exe`) | `400` | `Дозволено PDF, TXT, MD, CSV, JSON, PNG, JPG, ZIP` |
| Empty or > 5 MB attachment | `400` | `Файл має бути від 1 байта до 5 MB` |

## Testing Quirks & Guardrails

1. **Auth rate limit (20 / 15 min per email):** never log in via UI repeatedly with `student@dojo.test` or `admin@dojo.test`; always use `test.use({ userToLogin })` so `.auth/` `storageState` is reused.
2. **Logout invalidates server session:** never call `header.signOut()` while logged in as shared `studentUser` or `adminUser` — use a fresh `createUniqueUser()` account.
3. **Negative 4xx console errors:** Chromium emits `Failed to load resource: the server responded with a status of 400/401/409`. Because `fixtures/console.ts` fails tests on unexpected console errors by default, wrap negative tests in a `test.describe` with `test.use({ ignoredConsoleErrors: [/Failed to load resource.*status of 40[019]/] })`.
4. **Native `window.confirm`:** course deletion and student access revocation trigger browser `dialog` events — always wrap the click in `ConfirmDialog.acceptDuring(...)`.
5. **Single worker (`workers: 1`):** tests run sequentially against the shared local/CI database; always register created courses in `courseCleanup(courseId)`.
