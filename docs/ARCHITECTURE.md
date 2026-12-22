# TUC — The Ultimate Coders — Architecture

An interactive learning platform covering 25 full-stack domains (Angular 22, SSR, zoneless).
This document describes how the app is built, how content is modelled, and what is still to do.

## Status by phase

| Phase | Scope | Status |
| --- | --- | --- |
| 1 | Curriculum + architecture | Done — complete syllabus for all 20 domains (~118 modules, ~724 topics) |
| 2 | App shell (topbar, sidebar, search, themes, routing) | Done |
| 3 | Lesson pages (12-part template, quiz, notes, rail) | Done |
| 4 | Interactive diagrams | Done — 12 diagrams in a reusable player |
| 5 | Auth, progress, search, quizzes | **Client side done** (localStorage). Server API not built — see "Backend plan" |
| 6 | Content | **In progress** — 12 full lessons written; every other topic has syllabus entries only |
| 7 | Testing, accessibility, deployment | Content-integrity + unit tests, axe audit at 0 violations. CI/deploy not set up |

## Source layout

```
src/app/
  core/
    models/curriculum.models.ts   All content types (Domain, Module, Topic, Lesson, Diagram…)
    services/                     curriculum, diagram, progress, search, theme
  content/                        DATA ONLY — no components
    domains.ts                    25 domain definitions + lazy syllabus loaders
    paths.ts                      MEAN and Java Full Stack paths (shared foundations)
    syllabus/*.ts                 Syllabi, grouped into 8 lazy chunks
    lessons/index.ts              Lesson registry: "domain/topic" → lazy import
    lessons/<domain>/<topic>.lesson.ts
    diagrams/*.diagrams.ts        Diagram definitions (separate from lessons)
  shared/                         code-block + highlighter, diagram player, quiz, rich text, breadcrumbs
  layout/                         topbar, sidebar, command palette
  features/                       dashboard, paths, domain, lesson, diagrams, library, interview, not-found
docs/references/                  Data extracted verbatim from the two reference syllabi
```

## Content model

`Domain → Module → Topic → Subtopic`, plus `Lesson` (keyed by `domainId/topicId`) and `Diagram` (referenced by id).

- **Domain page order is fixed:** 1 syllabus → 2 lessons → 3 interview prep → 4 diagrams. The syllabus is always first.
- **Lesson template (12 sections):** definition, why, internals, syntax, examples (beginner → advanced, with output and execution steps), line-by-line, real-world use, mistakes, best practices, interview Q&A (beginner / intermediate / advanced / scenario / production), assignments, visual explanation. Each lesson also has a quiz and notes.
- **Topics without a lesson** appear in the syllabus with their subtopics. They do not link to empty pages: no placeholder lessons are generated.
- Inline code in prose uses backticks and is rendered as `<code>` by `RichText`. Content is bound as text, never `innerHTML`.

### Adding a lesson

1. Create `content/lessons/<domain>/<topic>.lesson.ts` exporting `LESSON: Lesson`. `topicId` must match a syllabus topic id.
2. Register it in `content/lessons/index.ts`.
3. Run `ng test`. `content-integrity.spec.ts` fails if the topic does not exist, a section is empty, a quiz answer index is out of range, or a referenced diagram is missing.

The lesson route is prerendered automatically (`app.routes.server.ts` reads the registry).

### Adding a diagram

Add a `Diagram` to a `*.diagrams.ts` file and include it in `diagrams/index.ts`. Nodes are positioned in a fixed `width × height` canvas. Steps list the active node and edge ids, with a title and narration. The tests check ids, edges and bounds. The player provides play/pause, previous/next, replay, keyboard control (←/→, K/Space), tooltips, a live-region narration and a text version of every step.

## Reference syllabi coverage

Both reference sites are client-rendered single-file bundles, so a normal page fetch only returned a loading screen. Their embedded data arrays were extracted, without executing them, into `docs/references/`:

- **Java syllabus** (9 months × 4 weeks, Month 1 day by day, capstone checklist) → Core Java, Advanced Java, JDBC, Hibernate/JPA, Spring, Spring Boot, Spring Security, SQL, Projects, Interview. Modules carry `sources` tags such as `Java M3 W2` that show the mapping.
- **Node/Express/MongoDB syllabus** (8 weeks × 5 days, practicals, machine tests, interview questions) → Node.js, Express.js, MongoDB, REST APIs, Backend, Projects, Interview. Tags such as `Node W2 D3`.

## Client state

`ProgressService` stores `{ completed, bookmarks, recent, notes, quizzes }` in `localStorage` under the key `fsm.progress.v1`. It initialises only in the browser after the first render, so SSR output stays deterministic. Writes are ignored until it has loaded, so stored data is never overwritten. The theme is applied before first paint by an inline script in `index.html`.

## Backend plan (Phase 5 — not yet implemented)

An Express + MongoDB API mounted under `/api` in `src/server.ts` (or as a separate service):

| Collection | Fields | Indexes |
| --- | --- | --- |
| `users` | email, passwordHash (bcrypt), name, role, createdAt | unique `email` |
| `refreshTokens` | userId, tokenHash, family, expiresAt, revokedAt | `tokenHash` unique, TTL on `expiresAt` |
| `progress` | userId, lessonKey, completedAt | unique `{userId, lessonKey}` |
| `bookmarks` | userId, lessonKey, createdAt | unique `{userId, lessonKey}` |
| `notes` | userId, lessonKey, text, updatedAt | unique `{userId, lessonKey}` |
| `quizAttempts` | userId, lessonKey, score, total, answers, createdAt | `{userId, lessonKey, createdAt: -1}` |

- **Auth:** short-lived access JWT held in memory, plus a rotating refresh token in an `HttpOnly`, `Secure`, `SameSite` cookie. This is the same design taught in `rest-api/jwt`.
- **Client:** keep `ProgressService`'s public signals and swap persistence to the API when signed in. On first sign-in, merge the existing localStorage state into the account.
- **API:** validation with zod, helmet, rate-limited auth routes, and one centralized error handler.

## Running and verifying

```bash
npm start                      # dev server
npx ng build                   # production build + prerender (54 routes)
npx ng test --watch=false      # unit + content-integrity tests
NG_ALLOWED_HOSTS=localhost PORT=4000 node dist/TUC/server/server.mjs
```

`NG_ALLOWED_HOSTS` is required because Angular SSR rejects unknown host names to prevent SSRF. In production, set it to the real domain.

## Next steps

1. Write lessons for the remaining topics, prioritising the topics on both learning paths.
2. Build the Phase 5 API and the sign-in UI.
3. Add Playwright + axe tests to the repo and to CI. They currently live outside the repo.
4. Add more diagrams (SQL joins, Spring bean lifecycle, MongoDB aggregation, Git branching, CI/CD pipeline, microservice patterns).
