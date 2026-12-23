# Deployment guide

The repository holds two apps that are deployed separately:

| Folder | What it is | Where it can run |
| --- | --- | --- |
| `frontend/` | The Angular 22 app. All 825 routes are prerendered to static HTML, and there is also an optional SSR server. | Vercel, or any static host. Node hosts can run the SSR server. |
| `backend/` | The Express 5 API with MongoDB | Any host that runs Node 24 with a database reachable from it, such as Render, Railway, Fly.io or a VM. **It is not deployed yet.** |

## 1. Frontend on Vercel (static)

Vercel project settings:

| Setting | Value |
| --- | --- |
| Root Directory | `frontend` |
| Framework Preset | Angular (or Other) |
| Install Command | `npm ci` (the default `npm install` also works) |
| Build Command | `npm run build` |
| Output Directory | `dist/TUC/browser` |
| Node.js Version | 24.x |

No environment variables are needed for the frontend. The app holds no secrets, and it calls the API at the relative path `/api/v1`.

**Without the API, the site still works as a guest learning site:**
- All lessons, diagrams, quizzes and search work.
- Progress, bookmarks and notes are saved in the browser.
- Sign-in and registration show an error, because `/api/v1` does not exist on the static host.

## 2. Backend

1. Create a MongoDB Atlas cluster (or another MongoDB 7+ server). Create a database user with access only to the app's database. Allow network access from the API host only.
2. On the host, use Node 24 with `backend/` as the root. Run `npm ci --omit=dev` to install, then start the server with `npm start`, which runs `node --env-file-if-exists=.env src/index.ts`.
3. Set these environment variables in the host's secret settings, **never in a committed file**:

| Variable | Production value |
| --- | --- |
| `NODE_ENV` | `production` |
| `API_HOST` / `API_PORT` | `0.0.0.0` and the port the host gives |
| `MONGODB_URI` | the Atlas connection string (secret) |
| `MONGODB_DB` | `tuc` |
| `JWT_ACCESS_SECRET` | at least 32 random characters, for example from `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"` (secret) |
| `CORS_ORIGINS` | the exact frontend origin, such as `https://your-app.vercel.app`. No `*`. |
| `COOKIE_SECURE` | `true`. The server refuses `false` in production. |
| `TRUST_PROXY` | `1` behind one proxy or load balancer, so rate limits see the real client IP |
| `SCRYPT_N` | `131072` (the default). Lower it to 65536 only if the host has little memory. |

4. When the API starts, it creates its indexes. Check that `GET https://<api-host>/api/v1/health` returns `{"status":"ok"}`.

### Connecting the frontend to the API

The refresh cookie is `SameSite=Strict` and is scoped to `/api/v1/auth`, so **the browser must see the API on the same site as the frontend**. The recommended way is a rewrite on Vercel. Add `frontend/vercel.json`:

```json
{
  "rewrites": [{ "source": "/api/:path*", "destination": "https://<api-host>/api/:path*" }]
}
```

With the rewrite in place, the API is same-origin for the browser, and CORS is not used. Set `CORS_ORIGINS` to the Vercel origin anyway.

This file has **not** been added, because deployment changes for the backend were not approved. Add it once the API has a URL.

## 3. Optional: the SSR server (`dist/TUC/server/server.mjs`)

Prerendered output is enough for Vercel. If you run the Node SSR server instead, Angular's host validation stays on. `angular.json` sets `"allowedHosts": []`, so you **must** list the exact public host names:

```bash
NG_ALLOWED_HOSTS=learn.example.com,www.learn.example.com PORT=4000 node dist/TUC/server/server.mjs
```

- Do not use a wildcard (`*`).
- Never turn host validation off to make a deployment work. A request with an unexpected `Host` header should fail.
- The SSR server does not forward `/api`. Put a reverse proxy in front that sends `/api/*` to the backend.

## 4. Secrets and `.env` files

- `backend/.env` is ignored by git. Keep local values there. Copy `backend/.env.example` and fill it in.
- `backend/.env.example` must contain **only placeholders**. The working copy currently holds a real Atlas connection string. Restore the placeholder before committing, and change that database user's password.
- Never put backend secrets in `frontend/src/environments` or anywhere under `frontend/`. Everything there is shipped to browsers.

## 5. Checklist before going live

- [ ] `npm run build` in `frontend/` passes, and the Vercel preview works as a guest.
- [ ] The API health check returns ok, and `npm test` in `backend/` passes against the release.
- [ ] The rewrite is added. Registration, sign-in, refresh after a reload, and sign-out all work on the preview URL.
- [ ] `COOKIE_SECURE=true`, the exact `CORS_ORIGINS`, and `TRUST_PROXY` are set.
- [ ] The Atlas password is changed, and no secret is in git (`git grep -n "mongodb+srv://"` finds nothing with a password).
- [ ] Lighthouse has been run on the live URL (see PERFORMANCE-REPORT).
