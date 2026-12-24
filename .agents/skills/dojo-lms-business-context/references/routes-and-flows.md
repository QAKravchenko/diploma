# Routes, API Contracts & Business Flows (`Dojo LMS Lite`)

## UI Routes & Access Matrix

| Route | Guest | Student | Admin | Notes |
| --- | --- | --- | --- | --- |
| `/sign-in` | ✅ | ✅ | ✅ | Sign-in form (`"Увійти до навчання"`) |
| `/sign-up` | ✅ | ✅ | ✅ | Registration form (`"Зареєструватися"`) |
| `/courses` | ✅ | ✅ | ✅ | Public catalog with search (`Пошук`), category filter, reset (`Скинути`) |
| `/courses/:id` | ✅ (published) | ✅ (published) | ✅ | Course detail + self-enroll (`"Записатися на курс"` → `"Перейти до навчання"`) |
| `/dashboard` | Redirect → `/sign-in` | ✅ | ✅ | Enrolled courses, `%` progress, status badge (`"У процесі"` / `"Завершено"`) |
| `/learn/:courseId/:chapterId` | Redirect / 403 | Enrolled + published chapters only | ✅ | Lesson player: sidebar, notes, `"Вправи"` tab (Quiz & JS), `"ДЗ"` tab, attachments |
| `/admin/courses` | Redirect → `/sign-in` | Redirect → `/dashboard` | ✅ | Course creation form & admin course list |
| `/admin/courses/:id` | Redirect → `/sign-in` | Redirect → `/dashboard` | ✅ | Edit/publish course, reorder chapters, manage student roster, upload files, review homework, delete course |

## REST API Endpoints (used by `api/LmsApiClient.ts`)

> All `POST`, `PATCH`, and `DELETE` endpoints require `Origin: <baseURL>`.

| Method & Path | Expected Status | Purpose |
| --- | --- | --- |
| `POST /api/auth/sign-in` | `200` (ok), `401` (invalid) | Authenticate and set `dojo_session` cookie |
| `POST /api/auth/sign-up` | `201` (ok), `400` (invalid), `409` (duplicate) | Register new student |
| `POST /api/auth/sign-out` | `200` | Invalidate session & clear `dojo_session` |
| `POST /api/courses` | `201` (admin), `403` (student) | Create course → `{ id }` |
| `GET /api/courses/:id` | `200` (published), `404` (draft/missing) | Public course check |
| `DELETE /api/courses/:id` | `200` (deleted), `404` (missing) | Delete course (used in `courseCleanup`) |
| `POST /api/courses/:id/enroll` | `200` | Student self-enrollment |
| `POST /api/courses/:id/students` | `200` | Admin grants student access by `{ email }` |
| `POST /api/courses/:id/chapters` | `201` | Create chapter (`title`, `notes`, `homework`, `published`) → `{ id }` |
| `GET /api/courses/:id/chapters/:chapterId` | `200` (authorized), `403` (unenrolled) | Private chapter gating |
| `POST /api/courses/:id/chapters/:chapterId/exercises` | `201` | Create `QUIZ` or `CODE` exercise |
| `POST .../exercises/:exerciseId/attempt` | `200` | Submit quiz/code attempt → `{ passed: boolean }` |
| `POST /api/courses/:id/attachments` | `201` (valid), `400` (disallowed/empty) | Upload multipart file → `{ id }` |
| `GET /api/courses/:id/attachments/:fileId` | `200` (`attachment;`), `403` (unenrolled) | Download file attachment |
| `PATCH /api/courses/:id/reviews/:submissionId` | `200` | Review homework (`status: "REVISION" \| "ACCEPTED"`, `feedback`) |
