# Baseline audit

Measured on 2026-12-19, before any change in the completion project.

## Results

| Check | Baseline |
| --- | --- |
| Production build | Succeeds, no warnings |
| Initial bundle | 332.49 kB raw, 91.68 kB estimated transfer |
| `dist/TUC/browser` | 6.5 MB |
| Prerendered routes | 54 |
| Unit tests | 12 passed in 2 files |
| `npm audit` | 0 vulnerabilities |
| axe | 0 violations on 12 pages, dark and light, plus one page at 390 px. Measured 2026-12-18 with scripts outside the repository |
| Git | One commit (`42d9d25`). The whole application is uncommitted |

## Stack

Angular 22 (standalone, signals, zoneless, SSR with prerendering), TypeScript 6.0, RxJS 7.8, Express 5, Vitest 5 with jsdom, Node.js 24 locally. No authentication, database or deployment configuration.

## Architecture

See [ARCHITECTURE.md](../ARCHITECTURE.md). Curriculum, lessons and diagrams are typed TypeScript data, lazy-loaded and separate from components. `ProgressService` is the only owner of learner data and stores it in `localStorage` under `fsm.progress.v1`.

## Curriculum

25 domains, 143 modules, 849 topics, 12 lessons, 12 diagrams.

## Existing tests

Content integrity (syllabus, lesson and diagram references) and the syntax highlighter. No component, service, backend or in-repository browser tests.

## Findings

1. **List pages loaded full lessons.** The interview bank and every diagram page loaded all lessons, and each domain page loaded all of its own. At 849 lessons that would be more than 10 MB per visit. Addressed before adding content.
2. **Example output was not verified.** Outputs were written by hand. `npm run check:examples` now executes examples marked `runnable`.
3. **Two items in the brief differ from the repository.** JWT authentication is a REST APIs lesson, not an Express.js one. Three lessons had six interview questions, below the required seven.
4. **Docker was installed but its engine was not running** at audit time, and MongoDB was not installed. This affects Phase Two.
5. Quiz storage keeps one result per lesson, so historical attempts before migration cannot be recovered.

## Missing requirements

837 lessons, the backend and authentication, API integration and data migration, in-repository E2E and accessibility tests, deployment configuration.

## Risks

- Nothing is committed, so there is no restore point for the application.
- Writing 837 lessons is by far the largest task. Accuracy needs review by a person, because automated checks cannot judge explanations.
- 800 more prerendered pages will increase build time and deployment size.

## Implementation order

Phases Zero to Five in the order given in the brief; see [IMPLEMENTATION-TRACKER.md](IMPLEMENTATION-TRACKER.md).
