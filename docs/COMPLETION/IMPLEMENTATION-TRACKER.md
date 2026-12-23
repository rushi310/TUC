# Implementation tracker

Resume from the first row that is not **Done**. Statuses: Done, In progress, Not started, Blocked.
Lesson counts per domain and per topic: [CURRICULUM-COMPLETION-REPORT.md](CURRICULUM-COMPLETION-REPORT.md).

## Phase Zero: audit

| ID | Requirement | Status | Files | Verification |
| --- | --- | --- | --- | --- |
| P0-1 | Baseline audit | Done | `docs/COMPLETION/BASELINE-AUDIT.md` | Build, tests and `npm audit` run before changes |
| P0-2 | Tracker | Done | this file | |

## Order of work

On 2026-12-19 the project owner decided to build everything first and to run tests only at the end. Work written after that date was checked in the final pass on 2026-12-22. Where an expected output was wrong, the lesson or its output was fixed; the changes to the checkers are listed in [TESTING-REPORT.md](TESTING-REPORT.md).

## Scope

On 2026-12-20 the project owner removed five domains from the platform: Git & GitHub, System Design, Microservices, Testing, and DevOps & Deployment. They had a syllabus but no lessons. Their entries in the sidebar, learning paths and syllabus are deleted; the old syllabus file `src/app/content/syllabus/engineering.ts` is still in Git history. Testing topics inside Angular, Node.js, Express.js and Spring Boot stay.

## Phase One: curriculum

| ID | Requirement | Status | Files | Verification |
| --- | --- | --- | --- | --- |
| P1-1 | Generated inventory and report | Done | `scripts/curriculum-report.mjs` | Originally 25 domains, 143 modules, 849 topics; see "Scope" for the reduced scope |
| P1-2 | List pages must not load full lessons | Done | `scripts/generate-lesson-index.mjs`, `content/lesson-summaries/`, `curriculum.service.ts`, domain, diagram and interview pages | Browser check; summary test |
| P1-3 | Lesson rules enforced by tests | Done | `content-integrity.spec.ts` | Three examples, all levels, 7–10 questions, unique questions, no placeholders |
| P1-4 | Code examples checked | Done | `scripts/check-examples.mjs` | HTML, CSS, JS, TS, JSON and JSONC parsed, SCSS compiled; `runnable` examples executed. TypeScript and Angular examples are type-checked in strict mode, Angular ones by the Angular compiler with strict templates |
| P1-5 | Angular examples executed | Done | `scripts/run-angular-example.mjs` | Runnable examples that export `App` are bootstrapped in jsdom; the actions written in `output` are performed and the rendered text compared |
| P1-B1 | Batch 1: HTML and CSS | Done | `content/lessons/html/`, `content/lessons/css/` | 59 lessons. Examples, 14 unit tests and build pass; axe found 0 violations on all lesson pages in dark, light and phone views |
| P1-B2 | Batch 2: JavaScript and TypeScript | Done | `content/lessons/javascript/`, `content/lessons/typescript/` | 94 lessons. Examples, 14 unit tests and build pass (202 prerendered routes); axe found 0 violations and no page scrolls sideways on 102 pages in dark, light and phone views |
| P1-B3 | Batch 3: Angular 22 | Done | `content/lessons/angular/` | Checked 2026-12-22: `check:examples` passes for this domain, 14 unit tests and build pass (781 prerendered routes). Modules 1–4 done and checked. Modules 5 to 7 (routing, forms and HTTP, 43 lessons) written but **checked in the final pass**: their expected outputs were written by hand. Modules 8 to 11 (RxJS, advanced, testing, migration; 65 lessons) are written and also checked in the final pass; examples with `@angular/material`, `@angular/cdk`, `@ngrx`, ESLint, Playwright and axe need these packages, now devDependencies. |
| P1-B4 | Batch 4: Java and Advanced Java | Done | `content/lessons/core-java/`, `content/lessons/advanced-java/` | Checked 2026-12-22: `check:examples` passes for this domain, 14 unit tests and build pass (781 prerendered routes). Core Java 80/80 and Advanced Java 22/22 written. |
| P1-B5 | Batch 5: JDBC, Hibernate, Spring | Done | `content/lessons/jdbc/`, `content/lessons/hibernate-jpa/`, `content/lessons/spring/` | Checked 2026-12-22: `check:examples` passes for this domain, 14 unit tests and build pass (781 prerendered routes). JDBC 12/12, Hibernate/JPA 17/17, Spring 8/8 written. |
| P1-B6 | Batch 6: Spring Boot, Spring Security | Done | `content/lessons/spring-boot/`, `content/lessons/spring-security/` | Checked 2026-12-22: `check:examples` passes for this domain, 14 unit tests and build pass (781 prerendered routes). Spring Boot 25/25, Spring Security 11/11 |
| P1-B7 | Batch 7: Node.js, Express.js | Done | `content/lessons/nodejs/`, `content/lessons/expressjs/` | Checked 2026-12-22: `check:examples` passes for this domain, 14 unit tests and build pass (781 prerendered routes). Node.js 43/43, Express.js 41/41 |
| P1-B8 | Batch 8: MongoDB, REST, Backend | Done | `content/lessons/mongodb/`, `content/lessons/rest-api/`, `content/lessons/backend/` | Checked 2026-12-22: `check:examples` passes for this domain, 14 unit tests and build pass (781 prerendered routes). MongoDB 41/41, REST API 31/31, Backend 15/15. |
| P1-B9 | Batch 9: SQL | Done | Portable example outputs generated by running the SQL in SQLite 3.53; PostgreSQL-only examples (PL/pgSQL, EXPLAIN ANALYZE, isolation and deadlock transcripts, backups) are labelled illustrative for PostgreSQL 16 / MySQL 8.4 | Checked 2026-12-22: `check:examples` passes for this domain, 14 unit tests and build pass (781 prerendered routes). Git removed from scope |
| P1-B10 | Batch 10: System Design, Microservices | Removed from scope | | |
| P1-B11 | Batch 11: Testing, DevOps | Removed from scope | | |
| P1-B12 | Batch 12: Projects, Interview | Done | `content/lessons/projects/`, `content/lessons/interview/` | Checked 2026-12-22: `check:examples` passes for this domain, 14 unit tests and build pass (781 prerendered routes). Projects 20/20, Interview 16/16. Runnable Node, Express and Java 21 examples were run and their real output saved; SQL outputs generated in SQLite 3.53; Git outputs captured from Git 2.56 in a scratch repository. Registry: 724 lessons in 20 domains (100% of the syllabus). |

## Branding

The site is branded **TUC — The Ultimate Coders** ("Where Preparation meets opportunity"): `public/tuc-logo.png`, `public/tuc-mark.png`, `public/favicon.png`, top bar, page titles and dashboard eyebrow. Storage keys (`fsm.*`) are unchanged so saved progress survives. Rendering in both themes is checked by the axe runs (dark and light, desktop and mobile).

## Later phases

| ID | Requirement | Status | Notes |
| --- | --- | --- | --- |
| P2 | Backend, authentication, MongoDB | Done | `backend/` (Express 5, MongoDB driver 7). 17 tests in `backend/test` pass. See [BACKEND-IMPLEMENTATION.md](BACKEND-IMPLEMENTATION.md) and [API-DOCUMENTATION.md](API-DOCUMENTATION.md) |
| P3 | Frontend integration and data migration | Done: tested in Chromium against the real API (E2E journeys 10–12) | Login, register and account pages; in-memory access token with refresh-cookie restore; auth interceptor; guards; per-user outbox sync with offline retry; idempotent localStorage import with backup copy (local data is never deleted) |
| P4 | Tests inside the repository | Done | `frontend/playwright.config.ts`, `frontend/e2e/`: 12 journeys and 53 axe checks, 65/65 pass. See [TESTING-REPORT.md](TESTING-REPORT.md) and [ACCESSIBILITY-REPORT.md](ACCESSIBILITY-REPORT.md) |
| P5 | Production readiness | Done, with known limitations | Docs in this folder: SECURITY-AUDIT, PERFORMANCE-REPORT, DEPLOYMENT-GUIDE, FINAL-ACCEPTANCE-REPORT. The frontend is deployable to Vercel; the API is not deployed yet |
| P6 | Microservices and Spring AI domains | Done (2026-12-23) | `content/syllabus/scale-ai.ts`, `content/lessons/microservices/` (11 lessons: Redis, Spring Cloud, Kafka), `content/lessons/spring-ai/` (31 lessons: LLM basics, ChatClient, embeddings, RAG, memory and advisors, tool calling and agents, MCP). Both domains are in the Java Full Stack path. Checked: `check:examples` passes for both domains (38 Java examples run), 14 unit tests pass, build prerenders 825 routes, catalog has 22 domains and 766 topics. E2E was not run again after this addition. |

## Writing a lesson

1. List what is missing: `npm run report:curriculum -- --missing css`.
2. Add `src/app/content/lessons/<domain>/<topicId>.lesson.ts`. Copy the shape of an existing lesson.
3. Mark an example `runnable: true` when it runs standalone, so its output is verified. For Angular, export the root component as `App` and write user actions into `output` as lines such as `→ click "Add"` (full list in `scripts/run-angular-example.mjs`).
4. Run `npm run generate:lessons`, then `npm run check:examples -- <domain>`, `npm test -- --watch=false` and `npm run report:curriculum`.

Helpers in `scripts/authoring/`:

- `verify.sh <domain>` runs all the checks of step 4 plus a search for duplicate questions.
- `accept.py <domain> "<topic>|<example title>" …` stores the actual output of examples. Read the output first and confirm that it is what the lesson claims.
- `sub.py` applies exact replacements to lesson files from standard input.
- `audit-domain.mjs <domain>` runs axe on every page of a domain in dark, light and phone views; `overflow.mjs <route> …` finds elements that are too wide. Both need a build.

The browser scripts use Playwright, which is now a devDependency of `frontend/`.

Examples that need a browser are checked for valid syntax by the script. For the HTML and CSS domains their behaviour was confirmed in Chromium, for CSS both with and without a doctype.

## Known gaps

- Java examples that depend on libraries, and Bash and YAML examples, are not checked automatically.
- Explanations are not reviewed by a second person. Automated checks cover structure and code, not the accuracy of prose.
- Choosing "All domains" in the interview bank downloads every lesson. It is opt-in; revisit it when more domains are complete.
