# TUC — The Ultimate Coders — Architecture

An interactive learning platform covering 20 full-stack domains. The repository holds two apps:

- `frontend/`: Angular 22 with SSR and prerendering, zoneless.
- `backend/`: Express 5 on Node 24 with MongoDB.

This document describes how the app is built and how content is modelled. Status, test results and deployment are in [COMPLETION/](COMPLETION/).

## Status

| Area | Status |
| --- | --- |
| Curriculum | 22 domains, 128 modules, 766 topics, **766 lessons** (every topic has one) |
| Interactive diagrams | **29**, in one reusable player |
| App shell, lesson pages, quizzes, notes, search, themes, two learning paths | Done |
| Accounts and server sync | Done. The API is in `backend/`, and the Angular app is connected to it |
| Tests | Unit, example checks, backend and Playwright E2E with axe, all passing. See [COMPLETION/TESTING-REPORT.md](COMPLETION/TESTING-REPORT.md) |
| Deployment | The frontend is ready for Vercel. The API still needs a host. See [COMPLETION/DEPLOYMENT-GUIDE.md](COMPLETION/DEPLOYMENT-GUIDE.md) |

## Source layout

```
frontend/
  src/app/
    core/
      models/curriculum.models.ts   All content types (Domain, Module, Topic, Lesson, Diagram…)
      api/                          Typed client for the learning API
      auth/                         auth service, interceptor, guards, models
      services/                     curriculum, diagram, progress, progress-sync, search, theme
    content/                        DATA ONLY: no components
      domains.ts                    20 domain definitions and lazy syllabus loaders
      paths.ts                      The MEAN and Java Full Stack paths, which share foundations
      syllabus/*.ts                 Syllabi, in lazy chunks
      lessons/index.ts              Lesson registry, "domain/topic" → lazy import (generated)
      lessons/<domain>/<topic>.lesson.ts
      diagrams/*.diagrams.ts        Diagram definitions, kept apart from lessons
    shared/                         code block and highlighter, diagram player, quiz, rich text, breadcrumbs
    layout/                         top bar, sidebar, command palette, session notice
    features/                       dashboard, paths, domain, lesson, diagrams, library, interview, auth, account, not-found
  e2e/                              Playwright journeys and axe checks
  scripts/                          Lesson index generator, example checker, curriculum report, authoring helpers
backend/
  src/                              config, db, routes, services, repositories, middleware, lib
  test/                             node:test integration tests against an in-memory MongoDB
docs/references/                    Data copied exactly from the two reference syllabi
```

## Content model

`Domain → Module → Topic → Subtopic`, plus `Lesson` (keyed by `domainId/topicId`) and `Diagram` (referenced by id).

- **Domain page order is fixed:** 1 syllabus, 2 lessons, 3 interview prep, 4 diagrams. The syllabus always comes first.
- **Lesson template (12 sections):**
  - definition
  - why
  - internals
  - syntax
  - examples, from beginner to advanced, with output and execution steps
  - line by line
  - real-world use
  - mistakes
  - best practices
  - interview Q&A: beginner, intermediate, advanced, scenario and production
  - assignments
  - visual explanation

  Each lesson also has a quiz and notes.
- Inline code in prose is written in backticks, and `RichText` renders it as `<code>`. Content is always bound as text, never through `innerHTML`.

### Adding a lesson

1. Create `content/lessons/<domain>/<topic>.lesson.ts` exporting `LESSON: Lesson`. `topicId` must match a syllabus topic id.
2. Run `npm run generate:lessons` to update the registry.
3. Run `npm run check:examples -- <domain>` and `ng test`. `content-integrity.spec.ts` fails if the topic does not exist, a section is empty, a quiz answer index is out of range, or a referenced diagram is missing.

The lesson route is prerendered automatically (`app.routes.server.ts` reads the registry).

### Adding a diagram

Add a `Diagram` to a `*.diagrams.ts` file and include it in `diagrams/index.ts`. Nodes are positioned in a fixed `width × height` canvas. Steps list the active node and edge ids, with a title and narration. The tests check ids, edges and bounds. The player provides play/pause, previous/next, replay, keyboard control (←/→, K/Space), tooltips, a live-region narration and a text version of every step.

## Reference syllabi coverage

Both reference sites are client-rendered single-file bundles, so a normal page fetch only returned a loading screen. Their embedded data arrays were extracted, without executing them, into `docs/references/`:

- **Java syllabus** (9 months × 4 weeks, Month 1 day by day, capstone checklist) → Core Java, Advanced Java, JDBC, Hibernate/JPA, Spring, Spring Boot, Spring Security, SQL, Projects, Interview. Modules carry `sources` tags such as `Java M3 W2` that show the mapping.
- **Node/Express/MongoDB syllabus** (8 weeks × 5 days, practicals, machine tests, interview questions) → Node.js, Express.js, MongoDB, REST APIs, Backend, Projects, Interview. Tags such as `Node W2 D3`.

## Client state

`ProgressService` keeps `{ completed, bookmarks, recent, notes, quizzes }` in signals.

- **Signed out:** the state is stored in `localStorage` under `fsm.progress.v1`.
- **Signed in:** the server holds the state. Changes go through a per-user outbox (`ProgressSync`) that retries when the user is offline. A per-user copy is cached in localStorage.
- On the first sign-in, guest progress is imported once, and the local copy is never deleted. See [COMPLETION/DATA-MIGRATION.md](COMPLETION/DATA-MIGRATION.md).
- The service starts only in the browser, after the first render, so SSR output is always the same.
- The theme is applied before the first paint by an inline script in `index.html`.

## Authentication

- The access token (a JWT valid for 15 minutes) is kept only in memory.
- The refresh token rotates on every use and lives in an `HttpOnly`, `SameSite=Strict` cookie scoped to `/api/v1/auth`.
- After a page reload, the session is restored by calling refresh.
- An HTTP interceptor adds the Bearer token and retries once after a refresh.
- Route guards protect `/account` and send signed-in users away from `/login` and `/register`.

Details: [COMPLETION/BACKEND-IMPLEMENTATION.md](COMPLETION/BACKEND-IMPLEMENTATION.md) and [COMPLETION/SECURITY-AUDIT.md](COMPLETION/SECURITY-AUDIT.md).

## Running and verifying

See the [README](../README.md). In short:

```bash
cd backend  && npm start        # API on 127.0.0.1:3000 (needs backend/.env)
cd frontend && npm start        # ng serve; /api is proxied to port 3000
cd frontend && npx ng build     # production build, prerenders 825 routes
NG_ALLOWED_HOSTS=localhost PORT=4000 node dist/TUC/server/server.mjs
```

`NG_ALLOWED_HOSTS` is required because Angular SSR rejects unknown host names to prevent SSRF. In production, set it to the exact real host names. Never use a wildcard, and never turn the check off.
