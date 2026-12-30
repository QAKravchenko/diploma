---
name: playwright-project-structure
description: >-
  Створює з нуля або підтримує структуру E2E-проєкту Playwright Test +
  TypeScript за зразком dojo.lms.e2e (або переносить тести, Page Objects,
  фікстури й дані у відповідні шари). Використовуй для початкового налаштування
  або реорганізації тестового проєкту.
---

# Структура Playwright-проєкту (`dojo.lms.e2e`)

Працюй у вказаному каталозі. Спочатку оглянь його вміст, включно з прихованими конфігураціями (`.agents/`, `.github/`, `.vscode/`), `AGENTS.md` та локальними інструкціями.

## Цільова структура `dojo.lms.e2e`

Шляхи вказано від кореня E2E-пакета.

```text
dojo.lms.e2e/
├── app/
│   ├── api/                      # Доменні API-контролери + фасад LmsApiClient (@api)
│   ├── config/env.ts             # Централізована конфігурація середовища (@config)
│   ├── ui/
│   │   ├── components/           # BaseComponent + HeaderComponent (@components)
│   │   ├── modals/               # ConfirmDialog
│   │   ├── pages/                # BaseLocator, BasePage + <Name>Page/ (Page, Locators, Texts) (@pages)
│   │   └── texts.ts              # Єдина точка експорту UI-текстів (@texts)
│   └── utils/                    # auth/storageState.ts + random/uniqueSuffix.ts (@utils)
├── tests/
│   ├── fixtures/                 # pagesFixtures, apiFixtures, authFixtures, consoleFixtures + index (@fixtures)
│   ├── data/                     # users, courses, exercises, files + index (@data)
│   └── e2e/<domain>/             # Доменні специфікації (*.spec.ts + *.data.ts)
├── specs/                        # Структуровані тест-плани (<feature>.plan.md)
├── docs/                         # Документація та візуальні схеми архітектури
├── .agents/
│   ├── agents/                   # Subagents: planner, generator, healer
│   └── skills/                   # Локальні скіли проєкту
├── AGENTS.md                     # Головні правила репозиторію
├── .env.example                  # Шаблон змінних середовища
├── .prettierrc                   # Налаштування форматування
├── eslint.config.mjs             # ESLint + TypeScript + eslint-plugin-playwright + no-restricted-imports
├── playwright.config.ts          # Конфігурація Playwright (env.BASE_URL, webServer, workers: 1)
└── tsconfig.json                 # Strict TypeScript + 8 path aliases
```

## Ключові принципи шарів

- **Page Objects (`pages/`)**: у `BasePage` тримай `page`, `url`, `header`, `open()`, `reload()` та перевірки сесійних cookies. У кожному `<Name>Page.ts` тримай `private readonly` локатори, дії користувача та методи `expect*` із web-first assertions. Спільні блоки винось у `pages/components/`, діалоги/модалки — у `pages/modals/`.
- **Фікстури (`fixtures/`)**: реєструй кожен новий Page Object у `fixtures/index.ts` (назва у camelCase: `SignInPage` → `signInPage`). Незалежні набори (`appTest`, `authTest`, `consoleTest`) об'єднуй через `mergeTests`. Тести завжди імпортують `{ test }` із `@fixtures`.
- **API-контролер (`api/`)**: усі мутації, сидинг і перевірки доступу через HTTP тримай у `api/LmsApiClient.ts` (`@api`) і передавай у тести лише через фікстури (`guestApi`, `browserApi`, `adminApi`, `studentApi`).
- **Дані (`data/`)**: фабрики унікальних даних (`createUniqueUser`, `createCourseTitle`), seed-користувачі (`adminUser`, `studentUser`) і DDT-набори тримай у `data/testData.ts` (`@data`).
- **Аліаси `tsconfig.json`**: підтримуй точну відповідність `@pages/*`, `@api`, `@data`, `@fixtures` фактичним файлам.
- **Гігієна репозиторію**: `.auth/`, `playwright-report/`, `test-results/`, `node_modules/` і локальні `.env` мають бути у `.gitignore`.

## Створення з нуля або реорганізація

1. Перевір `package.json`, `tsconfig.json`, `playwright.config.ts`, `eslint.config.mjs` та CI-workflow.
2. Зафіксуй поточний список тестів через `npx playwright test --list` до початку змін.
3. При перенесенні файлів оновлюй імпорти, path-аліаси, `testDir`/`testMatch`, скрипти в `package.json` та CI.
4. Зберігай назви, `[E2E-xxxx]` ID, теги `{ tag: [...] }`, `test.step(...)` і порядок setup/teardown.

## Перевірка результату

Після змін обов'язково запусти:

```bash
npm run check
npx playwright test --list
```

За можливості прогони репрезентативний тест через `npx playwright test <spec>` і відзвітуй про фактичні результати перевірок.
