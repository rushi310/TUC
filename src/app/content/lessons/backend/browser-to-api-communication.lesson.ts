import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'backend',
  topicId: 'browser-to-api-communication',
  title: 'Browser to API Communication',
  level: 'intermediate',
  minutes: 16,
  summary: 'What happens between an Angular HttpClient call and a database row: how browsers decide what counts as the same origin, when they send a CORS preflight and how servers answer it, why CORS protects users rather than servers, and the trade-offs between cookies and the Authorization header.',

  definition: [
    'Browser to API communication covers the rules a browser applies to requests that a page makes to a server (same-origin policy, CORS, cookie handling) and the path the request travels through interceptors, the network, the backend and the database.',
  ],
  why: [
    'Most "the API works in Postman but not in Angular" problems are browser rules, not server bugs; understanding origins, preflights and credential modes lets you configure the backend correctly instead of reaching for wildcards that weaken security.',
  ],
  internals: [
    'Origin: the scheme, host and port of a URL. http://localhost:4200 and http://localhost:3000 are different origins because the ports differ; https://tuc.example.com and https://tuc.example.com:443 are the same origin because 443 is the default https port.',
    'Same-origin policy: scripts may send many cross-origin requests but may only read the response when the server opts in with CORS headers. Site is a looser idea (scheme plus registrable domain) that SameSite cookies use.',
    'Preflight: for non-simple requests (methods other than GET, HEAD and POST, custom headers such as Authorization, or a JSON content type) the browser first sends OPTIONS with Origin, Access-Control-Request-Method and Access-Control-Request-Headers, and sends the real request only if the answer allows it.',
    'Credentials: cookies are sent cross-origin only when the client opts in (withCredentials in Angular, credentials: \'include\' in fetch) and the server answers with Access-Control-Allow-Credentials: true and an exact origin, never *. Responses that vary by origin need Vary: Origin.',
    'Cookies or Authorization header: cookies are attached automatically (convenient, but CSRF-prone without SameSite and CSRF tokens) and can be HttpOnly (invisible to XSS); bearer tokens must be attached by code (no CSRF) but readable tokens are exposed to XSS, which is why access tokens are kept in memory and refresh tokens in HttpOnly cookies.',
  ],
  syntax: [
    {
      title: 'Sending cookies on a cross-origin fetch',
      level: 'beginner',
      language: 'javascript',
      code: `// Browser code: cookies are only sent and stored cross origin when both sides opt in
const res = await fetch('https://api.tuc.example.com/api/v1/auth/refresh', {
  method: 'POST',
  credentials: 'include', // Angular: this.http.post(url, null, { withCredentials: true })
});
// Server must answer:
// Access-Control-Allow-Origin: https://tuc.example.com   (exact origin, not *)
// Access-Control-Allow-Credentials: true
// Vary: Origin`,
    },
  ],
  examples: [
    {
      title: 'Same origin, cross origin and same site',
      level: 'beginner',
      language: 'javascript',
      filename: 'origins.js',
      code: `// Naive registrable domain: the last two labels. Real browsers use the Public Suffix List.
const site = (url) => \`\${url.protocol}//\${url.hostname.split('.').slice(-2).join('.')}\`;

function compare(a, b) {
  const x = new URL(a);
  const y = new URL(b);
  if (x.origin === y.origin) return 'same origin';
  const reasons = [];
  if (x.protocol !== y.protocol) reasons.push('scheme');
  if (x.hostname !== y.hostname) reasons.push('host');
  if (x.port !== y.port) reasons.push('port');
  return \`cross origin (different \${reasons.join(' and ')}), \${site(x) === site(y) ? 'same site' : 'cross site'}\`;
}

const pairs = [
  ['http://localhost:4200/dashboard', 'http://localhost:3000/api/v1/progress'],
  ['https://tuc.example.com/learn', 'https://tuc.example.com:443/api/v1/progress'],
  ['https://tuc.example.com', 'http://tuc.example.com'],
  ['https://app.tuc.example.com', 'https://api.tuc.example.com'],
  ['https://tuc.example.com', 'https://tuc-api.example.net'],
];
for (const [page, api] of pairs) {
  console.log(\`\${new URL(page).origin} -> \${new URL(api).origin}: \${compare(page, api)}\`);
}`,
      output: `http://localhost:4200 -> http://localhost:3000: cross origin (different port), same site
https://tuc.example.com -> https://tuc.example.com: same origin
https://tuc.example.com -> http://tuc.example.com: cross origin (different scheme), cross site
https://app.tuc.example.com -> https://api.tuc.example.com: cross origin (different host), same site
https://tuc.example.com -> https://tuc-api.example.net: cross origin (different host), cross site`,
      runnable: true,
      steps: [
        'Run with `node origins.js`; it uses the WHATWG URL class built into Node.',
        'URL.origin normalizes the default port away, which is why the explicit :443 still counts as the same origin, while 4200 and 3000 on localhost do not.',
        'Subdomains of one registrable domain are cross origin but same site, so SameSite=Strict cookies flow between app and api subdomains while CORS rules still apply. The naive site() helper is only for illustration; browsers consult the Public Suffix List so that, for example, two different github.io sites are cross site.',
      ],
    },
    {
      title: 'Answering a CORS preflight in Express',
      level: 'intermediate',
      language: 'javascript',
      filename: 'cors-preflight.js',
      code: `const express = require('express');
const http = require('node:http');

const ALLOWED_ORIGINS = new Set(['http://localhost:4200', 'https://tuc.example.com']);
let handlerRuns = 0;

const app = express();
app.use((req, res, next) => {
  const origin = req.get('Origin');
  const allowed = origin !== undefined && ALLOWED_ORIGINS.has(origin);
  res.vary('Origin');
  if (allowed) {
    res.set('Access-Control-Allow-Origin', origin);
    res.set('Access-Control-Allow-Credentials', 'true');
  }
  if (req.method === 'OPTIONS' && req.get('Access-Control-Request-Method')) {
    if (allowed) {
      res.set('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE');
      res.set('Access-Control-Allow-Headers', 'Content-Type,Authorization');
      res.set('Access-Control-Max-Age', '600');
    }
    return res.sendStatus(204);
  }
  next();
});
app.get('/api/v1/progress', (req, res) => {
  handlerRuns += 1;
  res.json({ percent: 40 });
});

// node:http lets us send the Origin header exactly as a browser would
function send(port, method, headers) {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port, method, path: '/api/v1/progress', headers }, (res) => {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', (chunk) => (body += chunk));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body }));
    });
    req.on('error', reject);
    req.end();
  });
}

// What the browser checks before it lets the page continue
const browserAllows = (origin, res) =>
  res.headers['access-control-allow-origin'] === origin && res.headers['access-control-allow-credentials'] === 'true';

const server = app.listen(0, '127.0.0.1', async () => {
  const { port } = server.address();
  for (const origin of ['http://localhost:4200', 'https://evil.example']) {
    const preflight = await send(port, 'OPTIONS', { Origin: origin, 'Access-Control-Request-Method': 'PUT', 'Access-Control-Request-Headers': 'content-type' });
    console.log(\`OPTIONS preflight for PUT from \${origin} -> \${preflight.status}, allow-origin: \${preflight.headers['access-control-allow-origin'] ?? 'none'}\`);
    console.log(\`browser: \${browserAllows(origin, preflight) ? \`allowed methods \${preflight.headers['access-control-allow-methods']}, sends the PUT\` : 'blocks, the PUT is never sent'}\`);
  }
  for (const origin of ['http://localhost:4200', 'https://evil.example']) {
    const res = await send(port, 'GET', { Origin: origin, Cookie: 'refresh=demo' });
    console.log(\`GET with cookies from \${origin} -> \${res.status}, allow-origin: \${res.headers['access-control-allow-origin'] ?? 'none'}, vary: \${res.headers.vary}\`);
    console.log(\`browser: \${browserAllows(origin, res) ? \`script reads \${res.body}\` : \`script gets a CORS error although the server answered \${res.body}\`}\`);
  }
  console.log(\`GET handler ran \${handlerRuns} times\`);
  server.close();
});`,
      output: `OPTIONS preflight for PUT from http://localhost:4200 -> 204, allow-origin: http://localhost:4200
browser: allowed methods GET,POST,PUT,DELETE, sends the PUT
OPTIONS preflight for PUT from https://evil.example -> 204, allow-origin: none
browser: blocks, the PUT is never sent
GET with cookies from http://localhost:4200 -> 200, allow-origin: http://localhost:4200, vary: Origin
browser: script reads {"percent":40}
GET with cookies from https://evil.example -> 200, allow-origin: none, vary: Origin
browser: script gets a CORS error although the server answered {"percent":40}
GET handler ran 2 times`,
      runnable: true,
      steps: [
        'Run with `node cors-preflight.js` after `npm install express`. The cors package does the same work in real projects; writing it by hand shows exactly which headers matter.',
        'The preflight is answered without reaching any route, and a disallowed origin simply receives no Access-Control-Allow-Origin header, which is enough for the browser to block the real request.',
        'The last lines are the key lesson: a simple GET from an unknown origin still runs the handler; CORS only stops the attacker\'s page from reading the answer. State-changing endpoints therefore also need SameSite cookies or CSRF tokens, and authorization checks.',
      ],
    },
    {
      title: 'The Angular request path from interceptor to database',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.config.ts',
      code: `// app.config.ts: one HttpClient for the whole app
export const appConfig: ApplicationConfig = {
  providers: [
    provideHttpClient(withFetch(), withInterceptors([apiBaseUrlInterceptor, authInterceptor])),
  ],
};

// api-base-url.interceptor.ts: relative /api URLs work with the dev proxy and same-origin production
export const apiBaseUrlInterceptor: HttpInterceptorFn = (req, next) =>
  next(req.url.startsWith('/api/') ? req.clone({ url: \`\${environment.apiBaseUrl}\${req.url}\` }) : req);

// auth.interceptor.ts: attaches the in-memory access token and refreshes once on 401
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const session = inject(SessionService);
  const token = session.accessToken();
  const authed = token ? req.clone({ setHeaders: { Authorization: \`Bearer \${token}\` } }) : req;
  return next(authed).pipe(
    catchError((err: HttpErrorResponse) => {
      if (err.status !== 401 || req.url.includes('/auth/')) return throwError(() => err);
      // withCredentials sends the HttpOnly refresh cookie; the token itself is never readable by JS
      return session.refresh().pipe(
        switchMap((fresh) => next(req.clone({ setHeaders: { Authorization: \`Bearer \${fresh}\` } }))),
      );
    }),
  );
};

// progress.service.ts
@Service()
export class ProgressService {
  private readonly http = inject(HttpClient);
  save(topicId: string, percent: number) {
    return this.http.put<ProgressDto>(\`/api/v1/progress/\${topicId}\`, { percent });
  }
}`,
      output: `Network timeline for progress.save('jwt', 60) with an expired access token:
PUT  /api/v1/progress/jwt   Authorization: Bearer eyJ...   -> 401
POST /api/v1/auth/refresh   Cookie: refresh=... (HttpOnly)  -> 200 {"accessToken":"eyJ..."}  Set-Cookie: refresh=... (rotated)
PUT  /api/v1/progress/jwt   Authorization: Bearer eyJ...   -> 200 {"topicId":"jwt","percent":60}
Server side of the last request: auth middleware -> progress controller -> progress service -> progress repository -> MongoDB updateOne({ userId, topicId }, ...)`,
      steps: [
        'The snippet targets Angular 22 with standalone providers; SessionService is your own service holding the access token in a signal and exposing refresh(). The output is an illustrative network timeline.',
        'Interceptors run in the order listed, so the base URL is fixed before the Authorization header is added, and the refresh request itself is excluded from retry to avoid loops.',
        'On the server, the request passes through middleware and the controller, service and repository layers; the user id used in the database filter comes from the verified token, never from the URL or body.',
      ],
    },
  ],
  lineByLine: [
    { code: 'new URL(page).origin', note: 'Scheme, host and port, with default ports normalized away.' },
    { code: 'res.vary(\'Origin\')', note: 'Tells caches the response differs per requesting origin.' },
    { code: 'req.clone({ setHeaders: { Authorization: \'Bearer \' + token } })', note: 'Requests are immutable; interceptors clone them to add headers.' },
  ],
  realWorld: [
    'TUC serves Angular and the API from the same origin in production, so most requests need no CORS; in development the Angular dev-server proxy forwards /api to the backend, and the backend still keeps a strict origin allowlist for any cross-origin deployment.',
  ],
  mistakes: [
    { mistake: 'Answering Access-Control-Allow-Origin: * with credentials.', fix: 'Echo an allowlisted origin and add Vary: Origin.' },
    { mistake: 'Treating CORS as server-side access control.', fix: 'Authenticate and authorize every request on the server.' },
    { mistake: 'Storing access tokens in localStorage.', fix: 'Keep them in memory and refresh through an HttpOnly cookie.' },
  ],
  bestPractices: [
    'Allow exact origins, never * with credentials.',
    'Serve the SPA and the API from one origin when you can.',
    'Remember that CORS does not protect the server from requests.',
  ],
  interview: [
    { level: 'beginner', question: 'What makes two URLs the same origin?', answer: 'They must share scheme, host and port exactly; paths do not matter and default ports are normalized, so http and https or two different ports on localhost are different origins.' },
    { level: 'beginner', question: 'When does a browser send a CORS preflight request?', answer: 'When the request is not simple: methods such as PUT, PATCH or DELETE, non-safelisted headers like Authorization, or a Content-Type such as application/json; the browser asks with OPTIONS first and only proceeds if allowed.' },
    { level: 'intermediate', question: 'Why can Access-Control-Allow-Origin not be * for credentialed requests?', answer: 'The specification forbids the wildcard when cookies or HTTP authentication are included, because any site could then read authenticated responses; the server must echo one exact trusted origin.' },
    { level: 'intermediate', question: 'Does CORS protect an API from attackers?', answer: 'No. CORS only controls which pages may read responses in a browser; scripts, curl and other servers ignore it, and even blocked browser requests may still reach and change the server, so authentication, authorization and CSRF defences remain necessary.' },
    { level: 'advanced', question: 'Compare cookies and the Authorization header for sending credentials from a SPA.', answer: 'Cookies are sent automatically and can be HttpOnly, which hides them from XSS but requires CSRF protection; bearer headers are added by code, avoiding CSRF but exposing any token JavaScript can read, so many SPAs combine both.' },
    { level: 'scenario', question: 'A request works in Postman but fails in Angular with a CORS error. How do you debug it?', answer: 'Open the browser network tab, inspect the OPTIONS preflight and its response headers, compare the Origin with the server allowlist, check credentials settings and allowed headers, and consider the dev-server proxy for local work.' },
    { level: 'production', question: 'How do you design origin handling for production?', answer: 'Prefer a single origin behind a reverse proxy; otherwise keep an explicit allowlist from configuration, echo only matching origins, add Vary: Origin, cache preflights with Max-Age, and never reflect arbitrary origins.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Origins', task: 'Classify ten URL pairs as same origin, cross origin and same site.', expected: 'Each answer names the differing part.' },
    { level: 'intermediate', title: 'Preflight', task: 'Implement and test preflight handling for an allowlist.', expected: 'Unknown origins get no CORS headers.' },
    { level: 'advanced', title: 'Session', task: 'Keep the access token in memory and refresh via an HttpOnly cookie.', expected: 'No token is stored in localStorage.' },
  ],
  quiz: [
    { question: 'Are http://localhost:4200 and http://localhost:3000 the same origin?', options: ['Yes, same host', 'No, the ports differ', 'Only for GET'], answer: 1, explanation: 'Origins include the port, so these differ.' },
    { question: 'Which request triggers a preflight?', options: ['A simple GET without custom headers', 'A PUT with Content-Type application/json', 'A form POST with text/plain'], answer: 1, explanation: 'Non-simple methods and JSON content types need one.' },
    { question: 'Who enforces CORS?', options: ['The server', 'The browser', 'The database'], answer: 1, explanation: 'Browsers apply CORS to page scripts.' },
  ],
  diagrams: [],
};
