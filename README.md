# Dojo LMS Lite — Playwright E2E Project (`dojo.lms.e2e`)

Простой, чистый и поддерживаемый отдельный проект автотестов на TypeScript + Playwright для **Dojo LMS Lite**.

## Структура проекта

```text
dojo.lms.e2e/
├── api/LmsApiClient.ts        # Единый API-клиент (логин, создание курсов/глав/упражнений, ДЗ, очистка)
├── data/testData.ts           # Тестовые аккаунты, фабрики и DDT-данные
├── fixtures/
│   ├── auth.ts                # API-авторизация и кэш storageState (.auth/)
│   ├── console.ts             # Автоматический контроль консольных ошибок браузера
│   └── index.ts               # Page Objects, API-клиенты и courseCleanup (mergeTests)
├── pages/
│   ├── components/Header.ts   # Композиционный компонент шапки
│   ├── modals/ConfirmDialog.ts# Модальное окно подтверждения
│   ├── BasePage.ts            # Базовая страница (Header + проверка cookies)
│   └── *Page.ts               # 8 Page Object классов (по 1 файлу на страницу)
├── tests/
│   ├── auth.spec.ts           # [E2E-0001..0007] Регистрация (+DDT), Вход/reload/logout, Роли (403)
│   ├── courses.spec.ts        # [E2E-0008..0009] Курсы CRUD, поиск, категория, empty state
│   ├── learning.spec.ts       # [E2E-0010..0012] Главы/черновики/навигация, Доступ/отзыв, Quiz
│   └── practice.spec.ts       # [E2E-0013..0015] JS sandbox, ДЗ + Completion, Файлы
├── .agents/                   # Агенты и скиллы Antigravity
├── .github/workflows/playwright.yml
├── eslint.config.mjs
├── playwright.config.ts
└── tsconfig.json
```

## Быстрый старт

```bash
npm install
npx playwright install chromium
```

### Запуск против локального сервера (`http://localhost:3000`)
Убедитесь, что в `dojo.lms.lite` запущен сервер (`npm run db:seed && npm run dev`), затем выполните:

```bash
npm test
```

### Запуск против другого URL
```powershell
$env:BASE_URL="http://127.0.0.1:3106"; npm test
```

### Проверка ESLint и TypeScript
```bash
npm run check
```
