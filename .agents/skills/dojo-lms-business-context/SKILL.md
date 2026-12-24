---
name: dojo-lms-business-context
description: >-
  Domain rules, routes, seeded accounts, Ukrainian UI labels, API contracts,
  and known constraints for Dojo LMS Lite. Read before planning, generating,
  or healing tests in dojo.lms.e2e.
---

# Dojo LMS Lite — Business Context

Read the detailed references in this folder when planning or debugging flows:
- `references/routes-and-flows.md` — all UI routes, REST API endpoints, role permissions, and completion rules.
- `references/validation-and-quirks.md` — exact Ukrainian UI labels, validation messages, rate limits, and testing quirks.

## Quick Facts

- **Default URL:** `http://localhost:3000` (override with `BASE_URL`; CI isolated server runs on `http://127.0.0.1:3106`).
- **Seeded accounts** (created by `npm run db:seed` in `dojo.lms.lite`, overridable via env vars):
  - **Admin:** `admin@dojo.test` / `Admin-demo-2026!` (`SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, name: `"Адміністратор"`)
  - **Student:** `student@dojo.test` / `Student-demo-2026!` (`SEED_STUDENT_EMAIL`, `SEED_STUDENT_PASSWORD`, name: `"Студент"`)
- **Seeded public course:** `"Перші кроки в автоматизації"` (category: `"Автоматизація"`).
- **Authentication:** `httpOnly` cookie `dojo_session` (`SameSite=Lax`, token length `> 30`).
- **CSRF protection:** every mutating API call (`POST`, `PATCH`, `DELETE`) requires an `Origin` header matching `baseURL`.
- **Rate limit:** 20 auth attempts per email per 15 minutes — always reuse cached `storageState` via `test.use({ userToLogin })`, and always use `createUniqueUser()` for sign-up / logout scenarios.
- **Course completion rule:** reading notes alone keeps progress at `0%` (`"У процесі"`). A course reaches `100%` (`"Завершено"`) only after required exercises (quiz / JS code) pass AND homework (when defined on a chapter) is reviewed and `ACCEPTED`.
