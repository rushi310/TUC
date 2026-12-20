# Implementation tracker

Resume from the first row that is not **Done**. Statuses: Done, In progress, Not started, Blocked.
Lesson counts per domain and per topic: [CURRICULUM-COMPLETION-REPORT.md](CURRICULUM-COMPLETION-REPORT.md).

## Phase Zero: audit

| ID | Requirement | Status | Files | Verification |
| --- | --- | --- | --- | --- |
| P0-1 | Baseline audit | Done | `docs/COMPLETION/BASELINE-AUDIT.md` | Build, tests and `npm audit` run before changes |
| P0-2 | Tracker | Done | this file | |

## Order of work

On 2026-12-19 the project owner decided to build everything first and to run tests only at the end. Work written after that date is marked "not yet checked" here until the final test pass, which starts with `bash scripts/authoring/verify.sh <domain>` for every such domain.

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
| P1-B3 | Batch 3: Angular 22 | Written, not fully checked | `content/lessons/angular/` | Modules 1–4 done and checked. Modules 5 to 7 (routing, forms and HTTP, 43 lessons) written but **not yet checked**: their expected outputs were written by hand. Modules 8 to 11 (RxJS, advanced, testing, migration; 65 lessons) are written and also not yet checked; examples with `@angular/material`, `@angular/cdk`, `@ngrx`, ESLint, Playwright and axe need these packages (install with `--no-save` for the final check). Checks, build and axe audit still to run |
| P1-B4 | Batch 4: Java and Advanced Java | In progress | `content/lessons/core-java/`, `content/lessons/advanced-java/` | Core Java: all 80 lessons written, **not yet checked** (expected outputs written by hand). Advanced Java: 22 lessons still to write |
| P1-B5 | Batch 5: JDBC, Hibernate, Spring | Not started | | |
| P1-B6 | Batch 6: Spring Boot, Spring Security | Not started | | |
| P1-B7 | Batch 7: Node.js, Express.js | Not started | | 2 earlier lessons |
| P1-B8 | Batch 8: MongoDB, REST, Backend | Not started | | 1 earlier lesson |
| P1-B9 | Batch 9: SQL | Not started | | Git removed from scope |
| P1-B10 | Batch 10: System Design, Microservices | Removed from scope | | |
| P1-B11 | Batch 11: Testing, DevOps | Removed from scope | | |
| P1-B12 | Batch 12: Projects, Interview | Not started | | |

## Later phases

| ID | Requirement | Status | Notes |
| --- | --- | --- | --- |
| P2 | Backend, authentication, MongoDB | Not started | The Docker engine must be running, or another MongoDB supplied, for real integration tests |
| P3 | Frontend integration and data migration | Not started | Depends on P2 |
| P4 | Tests inside the repository | Not started | Working Playwright and axe scripts exist outside the repository and will be ported |
| P5 | Production readiness | Not started | |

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

The browser scripts need Playwright, which becomes a project dependency in Phase Four. Until then: `npm install --no-save playwright @axe-core/playwright`.

Examples that need a browser are checked for valid syntax by the script. For the HTML and CSS domains their behaviour was confirmed in Chromium, for CSS both with and without a doctype.

## Known gaps

- Java examples that depend on libraries, and Bash and YAML examples, are not checked automatically.
- Explanations are not reviewed by a second person. Automated checks cover structure and code, not the accuracy of prose.
- Choosing "All domains" in the interview bank downloads every lesson. It is opt-in; revisit it when more domains are complete.
