# TUC — The Ultimate Coders

An interactive learning platform for full-stack development. It covers 22 domains and 766 lessons (including Microservices and Spring AI), with 29 interactive diagrams, quizzes, notes, interview preparation and two learning paths (MEAN and Java Full Stack). You can use it as a guest, with progress saved in the browser, or with an account that saves progress on the server.

| Folder | What it is |
| --- | --- |
| [`frontend/`](frontend/) | Angular 22: SSR, all routes prerendered, zoneless, signals |
| [`backend/`](backend/) | Express 5 API on Node 24, with MongoDB |
| [`docs/`](docs/) | [Architecture](docs/ARCHITECTURE.md) and the [completion reports](docs/COMPLETION/) |

## Requirements

- Node.js 24
- MongoDB 7 or later, for the API and its tests. For example: `docker run -d --name tuc-mongo -p 127.0.0.1:27018:27017 mongo:8`

## Run locally

```bash
# 1. API
cd backend
npm install
cp .env.example .env        # then fill in MONGODB_URI and JWT_ACCESS_SECRET (at least 32 characters)
npm start                   # http://127.0.0.1:3000/api/v1/health

# 2. App (in a second terminal)
cd frontend
npm install
npm start                   # http://localhost:4200, /api is proxied to port 3000
```

The app works without the API: you can still use it as a guest, but sign-in does not work.

## Test

```bash
cd frontend && npx ng test --watch=false   # unit and content-integrity tests
cd frontend && npm run check:examples      # runs every lesson's code example and compares the output
cd frontend && npx ng build                # production build, prerenders 825 routes
cd backend  && npm test                    # API integration tests (starts an in-memory MongoDB)
cd frontend && npm run e2e                 # Playwright journeys and axe checks (needs MongoDB on 127.0.0.1:27018)
```

The E2E run starts its own API on port 3100 and its own app on port 4300, with a separate `tuc_e2e` database. Results are in [docs/COMPLETION/TESTING-REPORT.md](docs/COMPLETION/TESTING-REPORT.md).

## Deploy

- **Frontend on Vercel:**

  | Setting | Value |
  | --- | --- |
  | Root Directory | `frontend` |
  | Build Command | `npm run build` |
  | Output Directory | `dist/TUC/browser` |
  | Node.js Version | 24.x |

- **API:** any Node 24 host with MongoDB Atlas. Use a rewrite so the browser reaches the API at `/api` on the same site.

The full steps are in [docs/COMPLETION/DEPLOYMENT-GUIDE.md](docs/COMPLETION/DEPLOYMENT-GUIDE.md).

## Secrets

Keep real values only in `backend/.env`, which git ignores, or in your host's secret settings. `backend/.env.example` must contain placeholders only. Nothing under `frontend/` may contain a secret, because everything there is shipped to browsers.
