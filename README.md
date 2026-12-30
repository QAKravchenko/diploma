# Dojo LMS Lite — Playwright E2E Project (`dojo.lms.e2e`)

[![Playwright E2E Tests](https://github.com/QAKravchenko/diploma/actions/workflows/playwright.yml/badge.svg?branch=main)](https://github.com/QAKravchenko/diploma/actions/workflows/playwright.yml)
[![Latest Test Report](https://img.shields.io/badge/test%20report-latest-2EAD33)](https://qakravchenko.github.io/diploma/)

**[Открыть последний HTML-отчёт Playwright →](https://qakravchenko.github.io/diploma/)**

Проект автотестов на TypeScript + Playwright для **Dojo LMS Lite** с разделением слоёв `app/` (конфигурация, API-контроллеры, Page Objects + Locators + Texts, компоненты, утилиты) и `tests/` (фикстуры, данные, доменные E2E-спеки).

## Структура проекта

```text
dojo.lms.e2e/
├── app/
│   ├── api/                        # Доменные API-контроллеры + фасад LmsApiClient (@api)
│   │   ├── AuthController.ts
│   │   ├── CourseController.ts
│   │   ├── ChapterController.ts
│   │   ├── ExerciseController.ts
│   │   ├── AttachmentController.ts
│   │   ├── ReviewController.ts
│   │   ├── LmsApiClient.ts
│   │   └── index.ts
│   ├── config/
│   │   └── env.ts                  # Централизованная конфигурация окружения (@config)
│   ├── ui/
│   │   ├── components/             # BaseComponent + HeaderComponent (Actions + Locators) (@components)
│   │   ├── modals/                 # ConfirmDialog (@modals)
│   │   ├── pages/                  # BaseLocator, BasePage + папка на страницу (*Page.ts, *Locators.ts, *Texts.ts) (@pages)
│   │   └── texts.ts                # Единая точка экспорта UI-текстов (@texts)
│   └── utils/
│       ├── auth/storageState.ts    # Кэширование сессий в .auth/
│       ├── random/uniqueSuffix.ts  # Генератор уникальных суффиксов
│       └── index.ts                # (@utils)
├── tests/
│   ├── fixtures/                   # Модульные фикстуры (@fixtures)
│   │   ├── pagesFixtures.ts        # 8 Page Object фикстур
│   │   ├── apiFixtures.ts          # guestApi, browserApi, adminApi, studentApi, courseCleanup
│   │   ├── authFixtures.ts         # userToLogin + storageState override
│   │   ├── consoleFixtures.ts      # Auto-проверка консольных ошибок
│   │   └── index.ts                # mergeTests(...)
│   ├── data/                       # Типы, seed-данные и фабрики (@data)
│   │   ├── users.ts
│   │   ├── courses.ts
│   │   ├── exercises.ts
│   │   ├── files.ts
│   │   └── index.ts
│   └── e2e/
│       ├── auth/                   # [E2E-0001..0007] auth.spec.ts + sign-up.data.ts
│       ├── courses/                # [E2E-0008..0009] courses.spec.ts
│       ├── learning/               # [E2E-0010..0012] learning.spec.ts
│       └── practice/               # [E2E-0013..0015] practice.spec.ts
├── docs/                           # Документация и интерактивная визуальная схема
├── .agents/                        # Агенты и скилы Antigravity
├── .github/workflows/playwright.yml
├── AGENTS.md
├── eslint.config.mjs
├── playwright.config.ts
└── tsconfig.json
```

## Быстрый старт

```bash
npm ci
npx playwright install chromium
```

### Запуск тестов
Если рядом лежит собранный `../dojo.lms.lite`, Playwright **сам поднимает** `scripts/e2e-server.mjs` на `http://127.0.0.1:3106`:

```bash
npm test
```

### Запуск против внешнего URL
```powershell
$env:BASE_URL="http://localhost:3000"; npm test
```

### Проверка ESLint и TypeScript
```bash
npm run check
```
