# Final acceptance report

Date: 2026-12-22. Every result below was produced by a run on this date unless it says otherwise.

## 1. Completion summary

- All 766 topics in the 22 domains have a full lesson. There are 29 interactive diagrams.
- An Express 5 and MongoDB API provides accounts and server-side progress, bookmarks, notes, quiz history and activity.
- The Angular app is connected to the API and still works for guests. Guest progress is moved into the account on first sign-in, and nothing is deleted.
- In-repo tests cover units, every code example, the API and browser journeys with axe.

## 2. Curriculum

| Measure | Count |
| --- | --- |
| Domains | 20 (5 empty Engineering domains removed at the owner's request) |
| Modules | 118 |
| Topics | 766 |
| Lessons | 766 (100%) |
| Interactive diagrams | 29 |
| Learning paths | 2 (MEAN, Java Full Stack) |

Source: [CURRICULUM-COMPLETION-REPORT.md](CURRICULUM-COMPLETION-REPORT.md), generated from the content.

## 3. Backend

The backend is in `backend/`: Express 5, MongoDB driver 7, zod and helmet. Auth uses scrypt for passwords, a JWT access token kept in memory, and a rotating refresh token in an HttpOnly cookie, with reuse detection, CSRF protection and account lockout. Every data query is scoped to the user id from the token.

See [BACKEND-IMPLEMENTATION.md](BACKEND-IMPLEMENTATION.md) and [API-DOCUMENTATION.md](API-DOCUMENTATION.md).

## 4. Frontend integration

The frontend gained:
- Login, register and account pages
- An auth interceptor and guards
- A session restored after a page reload
- A per-user offline outbox
- A one-time import of guest progress that can safely be repeated, with a backup copy

See [DATA-MIGRATION.md](DATA-MIGRATION.md).

## 5. Testing

| Suite | Result |
| --- | --- |
| Unit tests (Vitest) | 14/14 |
| Code examples | all 22 domains pass |
| Backend integration | 17/17 |
| Production build | passes, 825 routes prerendered |
| Playwright journeys | 12/12 |
| axe (dark and light themes, desktop and mobile) | 53/53, 0 violations |

The changes made to the checkers are disclosed in [TESTING-REPORT.md](TESTING-REPORT.md).

## 6. Security and performance

- `npm audit`: 0 vulnerabilities in the frontend and in the backend's production dependencies. There are 3 critical advisories in a dev-only test dependency.
- The initial JS is 456 kB raw, 136 kB gzip, under the 500 kB budget.
- No Lighthouse run was done.

See [SECURITY-AUDIT.md](SECURITY-AUDIT.md) and [PERFORMANCE-REPORT.md](PERFORMANCE-REPORT.md).

## 7. Deployment

The frontend can be deployed to Vercel as static files: Root Directory `frontend`, Output Directory `dist/TUC/browser`, Node 24. The API is not deployed. Its hosting needs, environment variables, the same-site rewrite and the `NG_ALLOWED_HOSTS` rules are in [DEPLOYMENT-GUIDE.md](DEPLOYMENT-GUIDE.md).

## 8. Changes in this work (not committed)

- 243 tracked files changed, mostly lesson content fixes found by the example checker.
- New: `frontend/e2e/`, `frontend/playwright.config.ts`, and eight documents in this folder.
- Updated: `README.md`, `docs/ARCHITECTURE.md`, the implementation tracker, `.gitignore`, and the path in the curriculum report script.

## 9. Acceptance criteria not fully met

| Criterion | State |
| --- | --- |
| Signed-in features work in production | **Not verified.** The API has no host yet. On the Vercel frontend alone, sign-in fails and guest mode works. |
| Forms work from the first moment | Typing into `/login` or `/register` before hydration finishes loses the text, and `NG0950` is logged. |
| Accessibility | Automated checks only. No manual screen-reader testing. |
| Performance | Bundle sizes only. No Lighthouse or Core Web Vitals measurements. |
| Secrets | `backend/.env.example` in the working copy holds a real Atlas credential. Remove it before committing, and change that password. |
| Dependencies | 3 critical advisories in a dev-only backend test dependency, not fixed (the fix is a breaking change and needs approval). |
| Account recovery | No email verification, password reset or account deletion. |

## 10. Verdict

**Implemented with known limitations.**
