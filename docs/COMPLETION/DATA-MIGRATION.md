# Data migration: guest progress to an account

Before sign-in existed, the app kept progress only in the browser. When a guest creates an account or signs in, that progress is copied to the server once. No data is lost along the way.

## What is stored where

| Key (localStorage) | Holds | Written by |
| --- | --- | --- |
| `fsm.progress.v1` | Guest progress: `{ version: 1, completed[], bookmarks[], recent[], notes{}, quizzes{} }` | `ProgressService` while signed out |
| `fsm.progress.user.<userId>` | Cached copy of the account's progress, for offline reading | `ProgressService` while signed in |
| `fsm.progress.v1.backup` | `{ savedAt, state }`: a copy of guest progress taken before the first upload | `ProgressSync.migrate`. The app never deletes it. |
| `fsm.import.pending.<userId>` | The `importId` of an upload the server has not confirmed yet | `ProgressSync.migrate` |
| `fsm.import.done.<userId>` | The confirmed `importId`, or `empty` when there was nothing to upload | `ProgressSync.migrate` |
| `fsm.outbox.v1.<userId>` | Changes the server has not received yet | `ProgressSync.enqueue` |

No tokens or secrets are kept in localStorage. The access token lives only in memory. The refresh token is in an HttpOnly cookie.

## Client flow

This flow is in `frontend/src/app/core/services/progress-sync.ts` and `progress.service.ts`.

1. On sign-in, `ProgressService.pull` calls `migrate(read('fsm.progress.v1'))`.
2. If `fsm.import.done.<userId>` exists, the upload already happened, so migration stops here.
3. The client cleans the data: it keeps only valid lesson keys, removes duplicates, and keeps notes up to 10,000 characters and quiz scores within range. If nothing is left, it records `empty` and stops.
4. It writes the backup, but only if no backup exists yet.
5. It reuses the pending `importId` if there is one; otherwise it creates one with `crypto.randomUUID()` and stores it as pending. **This happens before the request is sent**, so a retry after a crash or a lost connection uses the same id.
6. It sends `POST /api/v1/me/import`.
7. **Only after the server answers with success** does it record the id as done and remove the pending entry.
8. If the request fails, nothing is changed or deleted. `pull` tries again after 30 seconds, and again on the next sign-in.
9. The client then sends any queued outbox changes, and finally loads `GET /me/state` into the signed-in cache.

At no step does the client delete or clear the guest progress in `fsm.progress.v1`. When the user signs out, the app shows that guest data again.

When the server reports skipped lessons or note conflicts, `session-notice` shows them to the user.

## Server merge

This merge is `learningService.importLocal` in `backend/src/services/learning.service.ts`.

| Data | Rule |
| --- | --- |
| Repeat of the same `importId` | The server returns the first result with `replayed: true` (HTTP 200) and the current state. It writes nothing again. |
| Unknown or removed lessons | The server skips them and lists them in `skipped` (up to 200). |
| Completed lessons and bookmarks | The server adds the guest's entries to the account's (a union). Nothing is removed. |
| Notes | A note the server already holds is kept. When the browser's note differs from it, the lesson key is listed in `noteConflicts`, and the browser's text stays in the backup. Empty notes are ignored. |
| Quiz scores | The score is imported only when the account has no result for that lesson yet. |
| Recently viewed | These become `lesson_viewed` activity. Timestamps are kept within the last year and never in the future. |
| Two uploads at the same moment | The unique index on `{userId, importId}` records only one. A duplicate-key error is ignored, because the merge gives the same result either way. |

The server returns `{ importId, imported: { completed, bookmarks, notes, quizzes, recent }, skipped, noteConflicts, replayed, state }`.

## Ownership

The user id comes from the access token, never from the request body. One user cannot import into another user's account.

## Verified by

- The backend test *imports local progress once, keeps server notes, replays safely* (`backend/test/learning.test.ts`).
- The E2E journey *guest progress is migrated on registration* (`frontend/e2e/journeys.spec.ts`). A guest completes a lesson, bookmarks it and writes a note, then registers. The account page shows "1 lessons completed, 1 bookmarks". A new browser context then signs in and sees the same completion, bookmark and note, loaded from the server.

## Limitations

- Notes are not merged line by line. On a conflict the server's note wins, and the browser's version is only available in the backup key, which the UI does not show.
- If localStorage is full or blocked, the backup and the pending id cannot be written. The upload still runs, but a retry after a lost response gets a new `importId`. That is safe, because the merge is a union and causes no duplicates.
