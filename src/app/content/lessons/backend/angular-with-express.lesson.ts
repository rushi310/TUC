import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'backend',
  topicId: 'angular-with-express',
  title: 'Angular with Express',
  level: 'intermediate',
  minutes: 16,
  summary: 'How to connect Angular to an Express 5 API: serve the built Angular app and the API from one Express process, keep the access token in memory and the refresh token in an HttpOnly cookie, rotate refresh tokens and detect reuse, and accept uploads with type and size limits while Angular reports progress.',

  definition: [
    'Integrating Angular with Express means deciding how the built front end is served, how sessions are carried between browser and API, and how features such as uploads cross the boundary, using Express middleware on the server and HttpClient on the client.',
  ],
  why: [
    'Express gives full control and very little by default; a missing SPA fallback breaks deep links, a refresh token in localStorage turns one XSS into account takeover, and an unchecked upload route fills the disk.',
  ],
  internals: [
    'Serving: express.static serves the hashed Angular build with long cache headers, index.html is sent with no-cache, and a catch-all route returns index.html for client-side routes while unknown /api paths still return JSON 404.',
    'Dev proxy: during development ng serve proxies /api to Express exactly as it does for Spring, so the browser sees one origin; the cors middleware is only needed for real cross-origin deployments.',
    'Sessions: login returns a short-lived access token in the response body (kept in an Angular signal) and sets a refresh token cookie with HttpOnly, Secure, SameSite=Strict and a narrow Path; refresh rotates the cookie and rejects reused tokens.',
    'Uploads: Angular sends FormData or a Blob with reportProgress: true and observe: \'events\', receiving HttpEventType.UploadProgress events; Express validates the content type and size while streaming, usually with multer or busboy for multipart forms.',
    'SSR note: Angular\'s own SSR server is also Express-based (server.ts), but the planned TUC architecture keeps the API in a separate Express application with its own security middleware.',
  ],
  syntax: [
    {
      title: 'Upload progress in Angular',
      level: 'advanced',
      language: 'typescript',
      code: `export class AvatarUpload {
  private readonly http = inject(HttpClient);
  protected readonly percent = signal(0);

  upload(file: File) {
    this.http
      .post('/api/v1/uploads', file, { headers: { 'Content-Type': file.type }, reportProgress: true, observe: 'events' })
      .subscribe((event) => {
        if (event.type === HttpEventType.UploadProgress && event.total) {
          this.percent.set(Math.round((100 * event.loaded) / event.total));
        }
      });
  }
}`,
    },
  ],
  examples: [
    {
      title: 'One Express server for the Angular build and the API',
      level: 'beginner',
      language: 'javascript',
      filename: 'serve-spa.js',
      code: `const express = require('express');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

// Stand-in for dist/tuc/browser produced by ng build
const dist = fs.mkdtempSync(path.join(os.tmpdir(), 'tuc-dist-'));
fs.writeFileSync(path.join(dist, 'index.html'), '<!doctype html><title>TUC</title><app-root></app-root>');
fs.writeFileSync(path.join(dist, 'main-7XK2QF.js'), 'console.log("app");');

const app = express();
app.get('/api/v1/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api', (req, res) => res.status(404).json({ error: \`No API route for \${req.method} \${req.originalUrl}\` }));
app.use(express.static(dist, {
  setHeaders: (res, file) => res.setHeader('Cache-Control', file.endsWith('.html') ? 'no-cache' : 'public, max-age=31536000, immutable'),
}));
app.get('/{*splat}', (req, res) => {
  res.set('Cache-Control', 'no-cache');
  res.sendFile(path.join(dist, 'index.html'));
});

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  for (const url of ['/', '/main-7XK2QF.js', '/api/v1/health', '/dashboard/progress', '/api/v1/missing']) {
    const res = await fetch(base + url);
    const body = await res.text();
    console.log(\`GET \${url} -> \${res.status} [\${res.headers.get('cache-control') ?? 'no cache header'}] \${body.includes('<app-root>') ? 'index.html' : body}\`);
  }
  server.close();
  fs.rmSync(dist, { recursive: true, force: true });
});`,
      output: `GET / -> 200 [no-cache] index.html
GET /main-7XK2QF.js -> 200 [public, max-age=31536000, immutable] console.log("app");
GET /api/v1/health -> 200 [no cache header] {"status":"ok"}
GET /dashboard/progress -> 200 [no-cache] index.html
GET /api/v1/missing -> 404 [no cache header] {"error":"No API route for GET /api/v1/missing"}`,
      runnable: true,
      steps: [
        'Run with `node serve-spa.js` after `npm install express`; it creates a temporary folder that imitates the browser output of `ng build`.',
        'Order matters: API routes first, then a JSON 404 for any other /api path, then static files, then the SPA fallback. Without the /api 404, a typo in an API URL would return index.html with status 200 and confuse the client.',
        'Hashed bundles can be cached for a year because a new build produces new file names; index.html must be revalidated so users pick up the new bundle names. Express 5 needs the named wildcard /{*splat}; the Express 4 form \'*\' no longer works.',
      ],
    },
    {
      title: 'Access token in memory, refresh token in an HttpOnly cookie',
      level: 'intermediate',
      language: 'javascript',
      filename: 'refresh-cookie.js',
      code: `const express = require('express');
const crypto = require('node:crypto');

// Opaque random tokens keep the demo short; the TUC plan signs a short-lived access JWT.
const newToken = () => crypto.randomBytes(32).toString('base64url');
const accessTokens = new Map();
const refreshTokens = new Map();

const app = express();
app.use(express.json());

function issueSession(res, userId) {
  const access = newToken();
  const refresh = newToken();
  accessTokens.set(access, userId);
  refreshTokens.set(refresh, { userId, used: false });
  res.cookie('refresh', refresh, { httpOnly: true, secure: true, sameSite: 'strict', path: '/api/v1/auth', maxAge: 7 * 24 * 60 * 60 * 1000 });
  return { accessToken: access, expiresIn: 900 };
}

app.post('/api/v1/auth/login', (req, res) => {
  if (req.body.email !== 'asha@example.com' || req.body.password !== 'correct horse battery staple') {
    return res.status(401).json({ error: 'invalid email or password' });
  }
  res.json(issueSession(res, 'u1'));
});

app.post('/api/v1/auth/refresh', (req, res) => {
  const presented = /(?:^|;\\s*)refresh=([^;]+)/.exec(req.get('Cookie') ?? '')?.[1];
  const entry = presented ? refreshTokens.get(presented) : undefined;
  if (!entry) return res.status(401).json({ error: 'no valid refresh token' });
  if (entry.used) {
    for (const [token, value] of refreshTokens) if (value.userId === entry.userId) refreshTokens.delete(token);
    return res.status(401).json({ error: 'refresh token reuse detected, all sessions revoked' });
  }
  entry.used = true;
  res.json(issueSession(res, entry.userId));
});

app.get('/api/v1/me', (req, res) => {
  const bearer = /^Bearer (.+)$/.exec(req.get('Authorization') ?? '')?.[1];
  const userId = bearer ? accessTokens.get(bearer) : undefined;
  if (!userId) return res.status(401).json({ error: 'missing or invalid access token' });
  res.json({ id: userId, name: 'Asha' });
});

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}/api/v1\`;
  const login = await fetch(\`\${base}/auth/login\`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'asha@example.com', password: 'correct horse battery staple' }),
  });
  const { accessToken, expiresIn } = await login.json();
  const setCookie = login.headers.getSetCookie()[0];
  console.log(\`login -> \${login.status}, access token in body (\${accessToken.length} chars, expires in \${expiresIn} s)\`);
  console.log(\`Set-Cookie: \${setCookie.replace(/^refresh=[^;]+/, 'refresh=<opaque>').replace(/; Expires=[^;]+/, '')}\`);
  const cookie = setCookie.split(';')[0];

  const anonymous = await fetch(\`\${base}/me\`);
  console.log(\`GET /me without a token -> \${anonymous.status} \${await anonymous.text()}\`);
  const me = await fetch(\`\${base}/me\`, { headers: { Authorization: \`Bearer \${accessToken}\` } });
  console.log(\`GET /me with the Bearer token -> \${me.status} \${await me.text()}\`);

  const refreshed = await fetch(\`\${base}/auth/refresh\`, { method: 'POST', headers: { Cookie: cookie } });
  const next = await refreshed.json();
  const rotated = refreshed.headers.getSetCookie()[0].split(';')[0];
  console.log(\`refresh -> \${refreshed.status}, new access token: \${next.accessToken !== accessToken}, cookie rotated: \${rotated !== cookie}\`);

  const replay = await fetch(\`\${base}/auth/refresh\`, { method: 'POST', headers: { Cookie: cookie } });
  console.log(\`replaying the old cookie -> \${replay.status} \${await replay.text()}\`);
  const afterRevoke = await fetch(\`\${base}/auth/refresh\`, { method: 'POST', headers: { Cookie: rotated } });
  console.log(\`using the newest cookie after reuse -> \${afterRevoke.status} \${await afterRevoke.text()}\`);
  server.close();
});`,
      output: `login -> 200, access token in body (43 chars, expires in 900 s)
Set-Cookie: refresh=<opaque>; Max-Age=604800; Path=/api/v1/auth; HttpOnly; Secure; SameSite=Strict
GET /me without a token -> 401 {"error":"missing or invalid access token"}
GET /me with the Bearer token -> 200 {"id":"u1","name":"Asha"}
refresh -> 200, new access token: true, cookie rotated: true
replaying the old cookie -> 401 {"error":"refresh token reuse detected, all sessions revoked"}
using the newest cookie after reuse -> 401 {"error":"no valid refresh token"}`,
      runnable: true,
      steps: [
        'Run with `node refresh-cookie.js` after `npm install express`. Node\'s fetch has no cookie jar, so the demo copies the cookie by hand exactly as a browser would for same-site requests to /api/v1/auth.',
        'The access token travels in the JSON body and Angular keeps it in a signal; the refresh token only exists in a cookie that JavaScript cannot read (HttpOnly), that is never sent over plain HTTP in browsers (Secure), and that is only sent to /api/v1/auth (Path) from the same site (SameSite=Strict).',
        'Each refresh marks the old token used and issues a new one. When a used token comes back, someone copied it, so the server revokes every session of that user; that is why even the newest cookie stops working. Real systems store hashed refresh tokens in the database rather than in memory.',
      ],
    },
    {
      title: 'Uploads with server-side limits',
      level: 'advanced',
      language: 'javascript',
      filename: 'upload-limits.js',
      code: `const express = require('express');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const MAX_BYTES = 256 * 1024;
const ALLOWED_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const storage = fs.mkdtempSync(path.join(os.tmpdir(), 'tuc-uploads-'));
let nextId = 1;

const app = express();
app.post('/api/v1/uploads', async (req, res) => {
  const type = req.get('Content-Type');
  if (!ALLOWED_TYPES.has(type)) {
    req.resume();
    return res.status(415).json({ error: \`\${type} is not allowed\` });
  }
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size <= MAX_BYTES) chunks.push(chunk);
  }
  if (size > MAX_BYTES) return res.status(413).json({ error: \`file exceeds \${MAX_BYTES} bytes\` });
  const id = \`up-\${nextId++}\`;
  fs.writeFileSync(path.join(storage, id), Buffer.concat(chunks));
  res.status(201).json({ id, bytes: size });
});

const server = app.listen(0, '127.0.0.1', async () => {
  const url = \`http://127.0.0.1:\${server.address().port}/api/v1/uploads\`;
  const files = [
    ['avatar.png', 'image/png', 200000],
    ['lecture.png', 'image/png', 300000],
    ['animation.gif', 'image/gif', 1000],
  ];
  for (const [name, type, bytes] of files) {
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': type }, body: Buffer.alloc(bytes) });
    console.log(\`\${name} (\${type}, \${bytes} bytes) -> \${res.status} \${await res.text()}\`);
  }
  console.log(\`files stored: \${fs.readdirSync(storage).length}\`);
  server.close();
  fs.rmSync(storage, { recursive: true, force: true });
});`,
      output: `avatar.png (image/png, 200000 bytes) -> 201 {"id":"up-1","bytes":200000}
lecture.png (image/png, 300000 bytes) -> 413 {"error":"file exceeds 262144 bytes"}
animation.gif (image/gif, 1000 bytes) -> 415 {"error":"image/gif is not allowed"}
files stored: 1`,
      runnable: true,
      steps: [
        'Run with `node upload-limits.js` after `npm install express`; it stores accepted files in a temporary folder and deletes it at the end.',
        'The body is streamed and counted instead of trusting Content-Length, so a client that lies about the size is still stopped; bytes past the limit are read and discarded so the connection ends cleanly with a 413 response.',
        'The declared Content-Type is only a first filter. Production code also checks the file signature (magic bytes), stores uploads outside the web root under generated names, and uses multer or busboy with limits for multipart FormData sent by Angular.',
      ],
    },
  ],
  lineByLine: [
    { code: 'app.get(\'/{*splat}\', ...)', note: 'Express 5 named wildcard used as the SPA fallback.' },
    { code: 'res.cookie(\'refresh\', refresh, { httpOnly: true, secure: true, sameSite: \'strict\', path: \'/api/v1/auth\' })', note: 'Refresh cookie hidden from scripts and scoped to the auth routes.' },
    { code: 'if (size <= MAX_BYTES) chunks.push(chunk);', note: 'Counts streamed bytes and keeps only data within the limit.' },
  ],
  realWorld: [
    'The planned TUC backend is Express 5 with an access JWT held in memory and a rotating refresh token in an HttpOnly cookie, matching the session flow shown in this lesson.',
  ],
  mistakes: [
    { mistake: 'Returning index.html for unknown API paths.', fix: 'Add a JSON 404 for /api before the SPA fallback.' },
    { mistake: 'Keeping refresh tokens in localStorage.', fix: 'Use an HttpOnly, Secure, SameSite cookie.' },
    { mistake: 'Trusting the client\'s file type and size.', fix: 'Check both on the server while streaming.' },
  ],
  bestPractices: [
    'Serve index.html with no-cache and hashed assets with immutable caching.',
    'Keep refresh tokens in HttpOnly cookies scoped to the auth path.',
    'Validate upload type and size on the server.',
  ],
  interview: [
    { level: 'beginner', question: 'How do you serve an Angular build from Express without breaking deep links?', answer: 'Serve the browser build with express.static, register API routes and an API 404 first, then add a catch-all route that returns index.html so the Angular router handles paths like /dashboard.' },
    { level: 'beginner', question: 'Which cache headers suit an Angular build served by Express?', answer: 'Hashed JavaScript and CSS bundles can use a long max-age with immutable, while index.html needs no-cache so browsers revalidate and discover new bundle names after each deploy.' },
    { level: 'intermediate', question: 'Why keep the access token in memory and the refresh token in an HttpOnly cookie?', answer: 'A memory-only access token disappears on reload and is short-lived, and the HttpOnly refresh cookie cannot be read by injected scripts, so XSS cannot steal a long-lived credential.' },
    { level: 'intermediate', question: 'What is refresh token rotation and reuse detection?', answer: 'Every refresh issues a new refresh token and invalidates the old one; if an invalidated token is presented again, it must have been copied, so the server revokes the whole token family and forces a new login.' },
    { level: 'advanced', question: 'How does Angular report upload progress?', answer: 'Send the request with reportProgress: true and observe: \'events\', then read HttpEventType.UploadProgress events whose loaded and total values drive a progress signal; the fetch backend may not provide upload progress, so use the XHR backend where needed.' },
    { level: 'scenario', question: 'Users report being logged out every time they open the app in a second tab. What could cause it?', answer: 'Concurrent refreshes with rotation: both tabs send the same refresh cookie, the second looks like reuse and revokes the family; coordinate refreshes across tabs or allow a short grace period for the previous token.' },
    { level: 'production', question: 'How do you protect an Express upload endpoint in production?', answer: 'Enforce size limits while streaming, verify type by signature, rename files, store them outside the web root or in object storage, scan if needed, rate-limit uploads and require authentication.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Serve', task: 'Serve an Angular build and an API from one Express app.', expected: 'Deep links and API 404s both work.' },
    { level: 'intermediate', title: 'Session', task: 'Implement login, refresh rotation and reuse detection.', expected: 'Replayed refresh tokens revoke the session.' },
    { level: 'advanced', title: 'Upload', task: 'Add an upload endpoint with progress in Angular and limits in Express.', expected: 'Oversized files get 413.' },
  ],
  quiz: [
    { question: 'Which route syntax is the Express 5 catch-all?', options: ['\'*\'', '\'/{*splat}\'', '\'/**\''], answer: 1, explanation: 'Express 5 requires named wildcards.' },
    { question: 'Where should the refresh token live in a browser?', options: ['localStorage', 'An HttpOnly cookie', 'A global variable'], answer: 1, explanation: 'HttpOnly cookies are unreadable by scripts.' },
    { question: 'What status fits an upload that is too large?', options: ['400', '413', '415'], answer: 1, explanation: '413 means the content is too large.' },
  ],
  diagrams: [],
};
