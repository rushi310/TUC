import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'expressjs',
  topicId: 'cors',
  title: 'CORS (Cross-Origin Resource Sharing)',
  level: 'intermediate',
  minutes: 15,
  summary: 'Understanding and configuring CORS for an Express 5 API used by an Angular app: origins and the same-origin policy, simple versus preflighted requests, Access-Control-Allow-Origin and related headers, credentials, writing an allowlist middleware, the cors package, Vary: Origin, and common unsafe configurations.',

  definition: [
    'Cross-Origin Resource Sharing is a browser mechanism by which a server uses Access-Control-* response headers to tell the browser which other origins may read its responses and which methods and headers they may use.',
  ],
  why: [
    'An Angular app on localhost:4200 calling an API on localhost:3000 is cross-origin; without correct CORS headers the browser blocks the response, and with overly permissive headers any website could use a logged-in user\'s session.',
  ],
  internals: [
    'An origin is scheme + host + port; `http://localhost:4200` and `http://localhost:3000` are different origins.',
    'CORS is enforced by browsers only; curl, Postman and servers ignore it, so CORS is not an access control mechanism for the API itself.',
    'Simple requests (GET, HEAD, or POST with form or text content types and no custom headers) are sent directly; others trigger a preflight `OPTIONS` request with `Access-Control-Request-Method` and `-Headers`.',
    'The server answers with `Access-Control-Allow-Origin` (a specific origin or `*`), `-Allow-Methods`, `-Allow-Headers`, `-Max-Age`, and `-Allow-Credentials: true` when cookies are involved; credentials cannot be combined with `*`.',
    'When echoing an allowed origin, also send `Vary: Origin` so caches do not serve one origin\'s headers to another.',
    'Prefer an exact allowlist from configuration; avoid reflecting every origin and avoid loose regular expressions.',
  ],
  syntax: [
    {
      title: 'The cors package (requires npm install cors)',
      level: 'intermediate',
      language: 'javascript',
      code: `const cors = require('cors');
const allowed = process.env.CORS_ORIGINS.split(',');        // e.g. http://localhost:4200,https://tuc.dev

app.use(cors({
  origin: (origin, cb) => cb(null, !origin || allowed.includes(origin)),   // no Origin: same-origin or non-browser
  credentials: true,
  methods: ['GET', 'POST', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  maxAge: 600,
}));`,
    },
  ],
  examples: [
    {
      title: 'Origins and preflight rules',
      level: 'beginner',
      language: 'javascript',
      filename: 'origins.js',
      code: `const page = new URL('http://localhost:4200/dashboard');

function classify(target) {
  const t = new URL(target);
  if (t.origin === page.origin) return 'same origin';
  const diffs = [];
  if (t.protocol !== page.protocol) diffs.push('scheme');
  if (t.hostname !== page.hostname) diffs.push('host');
  if (t.port !== page.port) diffs.push('port');
  return \`cross-origin: \${diffs.join(', ')}\`;
}

const SIMPLE_METHODS = ['GET', 'HEAD', 'POST'];
const SIMPLE_TYPES = ['application/x-www-form-urlencoded', 'multipart/form-data', 'text/plain'];
function needsPreflight(method, headers = {}) {          // simplified version of the browser's rules
  if (!SIMPLE_METHODS.includes(method)) return true;
  for (const [name, value] of Object.entries(headers)) {
    const n = name.toLowerCase();
    if (n === 'content-type') {
      if (!SIMPLE_TYPES.includes(value.split(';')[0].trim().toLowerCase())) return true;
    } else if (!['accept', 'accept-language', 'content-language'].includes(n)) {
      return true;
    }
  }
  return false;
}

console.log('page origin:', page.origin);
for (const url of ['http://localhost:4200/api/courses', 'http://localhost:3000/api/courses', 'https://localhost:4200/api', 'http://api.localhost:4200/x', 'https://tuc.dev/api']) {
  console.log(\`\${url} -> \${classify(url)}\`);
}
const requests = [
  ['GET', {}],
  ['POST', { 'Content-Type': 'text/plain' }],
  ['POST', { 'Content-Type': 'application/json' }],
  ['GET', { Authorization: 'Bearer x' }],
  ['DELETE', {}],
];
for (const [method, headers] of requests) {
  console.log(\`\${method} \${JSON.stringify(headers)} -> \${needsPreflight(method, headers) ? 'preflight first' : 'simple request'}\`);
}`,
      output: `page origin: http://localhost:4200
http://localhost:4200/api/courses -> same origin
http://localhost:3000/api/courses -> cross-origin: port
https://localhost:4200/api -> cross-origin: scheme
http://api.localhost:4200/x -> cross-origin: host
https://tuc.dev/api -> cross-origin: scheme, host, port
GET {} -> simple request
POST {"Content-Type":"text/plain"} -> simple request
POST {"Content-Type":"application/json"} -> preflight first
GET {"Authorization":"Bearer x"} -> preflight first
DELETE {} -> preflight first`,
      runnable: true,
      steps: [
        'Any difference in scheme, host or port makes a request cross-origin.',
        'Angular\'s HttpClient sends JSON and often an Authorization header, so almost every API call from the app is preflighted.',
        'The preflight is an OPTIONS request the browser sends automatically; your server must answer it before the real request is made.',
      ],
    },
    {
      title: 'An allowlist CORS middleware',
      level: 'intermediate',
      language: 'javascript',
      filename: 'cors-middleware.js',
      code: `const express = require('express');

const ALLOWED = new Set(['http://localhost:4200', 'https://tuc.dev']);    // from configuration

function corsMiddleware(req, res, next) {
  const origin = req.get('Origin');
  res.vary('Origin');
  const allowed = origin !== undefined && ALLOWED.has(origin);
  if (allowed) {
    res.set('Access-Control-Allow-Origin', origin);
    res.set('Access-Control-Allow-Credentials', 'true');
  }
  if (req.method === 'OPTIONS' && req.get('Access-Control-Request-Method')) {
    if (allowed) {
      res.set('Access-Control-Allow-Methods', 'GET,POST,PATCH,DELETE');
      res.set('Access-Control-Allow-Headers', 'Content-Type,Authorization');
      res.set('Access-Control-Max-Age', '600');
    }
    return res.sendStatus(204);
  }
  next();
}

const app = express();
app.use(corsMiddleware);
app.get('/api/courses', (req, res) => res.json(['Node.js']));
app.patch('/api/courses/:id', (req, res) => res.json({ updated: req.params.id }));

const server = app.listen(0, '127.0.0.1', async () => {
  const url = \`http://127.0.0.1:\${server.address().port}/api/courses\`;
  const show = async (label, method, path, headers) => {
    const res = await fetch(url + path, { method, headers });
    const h = (n) => res.headers.get(n) ?? '-';
    console.log(\`\${label}: \${res.status} allow-origin=\${h('access-control-allow-origin')} credentials=\${h('access-control-allow-credentials')} methods=\${h('access-control-allow-methods')} vary=\${h('vary')}\`);
  };
  const preflight = (origin) => ({ Origin: origin, 'Access-Control-Request-Method': 'PATCH', 'Access-Control-Request-Headers': 'authorization,content-type' });
  await show('GET from app', 'GET', '', { Origin: 'http://localhost:4200' });
  await show('GET from evil', 'GET', '', { Origin: 'https://evil.example' });
  await show('preflight from app', 'OPTIONS', '/7', preflight('http://localhost:4200'));
  await show('preflight from evil', 'OPTIONS', '/7', preflight('https://evil.example'));
  await show('curl (no Origin)', 'GET', '', {});
  server.close();
});`,
      output: `GET from app: 200 allow-origin=http://localhost:4200 credentials=true methods=- vary=Origin
GET from evil: 200 allow-origin=- credentials=- methods=- vary=Origin
preflight from app: 204 allow-origin=http://localhost:4200 credentials=true methods=GET,POST,PATCH,DELETE vary=Origin
preflight from evil: 204 allow-origin=- credentials=- methods=- vary=Origin
curl (no Origin): 200 allow-origin=- credentials=- methods=- vary=Origin`,
      runnable: true,
      steps: [
        'The server still answers the request from evil.example, but without Access-Control-Allow-Origin the browser refuses to let that page read the response.',
        'The preflight for the PATCH succeeds only for the allowed origin; the browser then sends the real PATCH.',
        'Requests without an Origin header (curl, server-to-server) are unaffected, which is why CORS never replaces authentication.',
      ],
    },
    {
      title: 'Unsafe origin matching',
      level: 'advanced',
      language: 'javascript',
      filename: 'origin-matching.js',
      code: `const reflectAll = () => true;                                   // "works", but trusts every site
const looseRegex = (o) => /https:\\/\\/.*tuc\\.dev/.test(o);        // common copy-paste mistake
function suffixMatch(origin) {                                   // parse, then compare host exactly
  try {
    const u = new URL(origin);
    return u.protocol === 'https:' && u.port === '' && (u.hostname === 'tuc.dev' || u.hostname.endsWith('.tuc.dev'));
  } catch {
    return false;
  }
}
const exact = (o) => ['https://tuc.dev', 'https://admin.tuc.dev'].includes(o);

const origins = ['https://tuc.dev', 'https://admin.tuc.dev', 'https://tuc.dev.evil.com', 'https://eviltuc.dev', 'http://tuc.dev', 'null'];
for (const o of origins) {
  console.log(\`\${o}: reflectAll=\${reflectAll(o)} regex=\${looseRegex(o)} suffix=\${suffixMatch(o)} exact=\${exact(o)}\`);
}`,
      output: `https://tuc.dev: reflectAll=true regex=true suffix=true exact=true
https://admin.tuc.dev: reflectAll=true regex=true suffix=true exact=true
https://tuc.dev.evil.com: reflectAll=true regex=true suffix=false exact=false
https://eviltuc.dev: reflectAll=true regex=true suffix=false exact=false
http://tuc.dev: reflectAll=true regex=false suffix=false exact=false
null: reflectAll=true regex=false suffix=false exact=false`,
      runnable: true,
      steps: [
        'Reflecting every origin with credentials lets any website read authenticated responses for a logged-in user.',
        'The unanchored regular expression accepts attacker-controlled domains such as tuc.dev.evil.com and eviltuc.dev.',
        'The origin "null" is sent by sandboxed iframes and local files; never add it to an allowlist.',
        'An exact list from configuration is the simplest correct choice; use parsed suffix matching only if you really need every subdomain.',
      ],
    },
  ],
  lineByLine: [
    { code: 'app.use(cors()) with credentials in production', note: 'Default cors() allows every origin; configure an explicit allowlist.' },
    { code: 'res.set(\'Access-Control-Allow-Origin\', req.get(\'Origin\'))', note: 'Reflecting any origin is equivalent to no protection; check an allowlist first.' },
    { code: 'Access-Control-Allow-Origin: * with Allow-Credentials: true', note: 'Browsers reject this combination; specify the exact origin.' },
  ],
  realWorld: [
    'TUC\'s API reads `CORS_ORIGINS=http://localhost:4200,https://tuc.dev` from the environment, allows credentials for the refresh cookie, and caches preflights for 10 minutes; in production the Angular app is served from the same origin behind a reverse proxy, so CORS is rarely needed there.',
  ],
  mistakes: [
    { mistake: 'Treating CORS as API security.', fix: 'CORS only limits browsers reading responses; authenticate and authorize every request.' },
    { mistake: 'Forgetting to handle OPTIONS preflights before auth middleware.', fix: 'Answer preflights before requiring tokens, since browsers send them without credentials.' },
  ],
  bestPractices: [
    'Use an explicit origin allowlist from configuration.',
    'Never combine credentials with a wildcard or reflected origin.',
    'Send Vary: Origin when the response depends on it.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the same-origin policy?', answer: 'A browser rule that lets a page read responses only from its own origin, meaning the same scheme, host and port, unless the other origin explicitly allows it through CORS headers.' },
    { level: 'beginner', question: 'What is a CORS preflight request?', answer: 'An automatic OPTIONS request the browser sends before a non-simple cross-origin request, carrying Access-Control-Request-Method and -Headers, so the server can approve the method, headers and origin before the real request is made.' },
    { level: 'intermediate', question: 'Why can\'t Access-Control-Allow-Origin be * when credentials are used?', answer: 'Allowing any site to read responses that include the user\'s cookies would expose private data to every website, so browsers require an explicit origin together with Access-Control-Allow-Credentials: true.' },
    { level: 'intermediate', question: 'Why send Vary: Origin?', answer: 'When the Access-Control-Allow-Origin value depends on the request\'s Origin, caches and CDNs must store separate responses per origin; otherwise one site\'s response headers could be served to another.' },
    { level: 'advanced', question: 'Does CORS protect your API from unauthorized access?', answer: 'No; it only instructs browsers whether a page may read a response, while curl, scripts and servers ignore it, so the API must still authenticate and authorize every request.' },
    { level: 'scenario', question: 'The Angular app works locally but production calls fail with CORS errors. How do you debug it?', answer: 'Inspect the preflight in DevTools, compare the exact Origin including scheme and port with the configured allowlist, check that OPTIONS is answered before auth middleware, that the proxy forwards CORS headers, and that credentials settings match.' },
    { level: 'production', question: 'How can you avoid CORS entirely in production?', answer: 'Serve the Angular app and the API from the same origin, for example by routing /api through a reverse proxy such as Nginx to the Node server, so browser requests are same-origin; in development use the Angular dev-server proxy.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Middleware', task: 'Implement an allowlist CORS middleware reading origins from an environment variable.', expected: 'Allowed and blocked origins verified.' },
    { level: 'intermediate', title: 'Angular', task: 'Call the API from Angular on port 4200 with credentials and observe the preflight in DevTools.', expected: 'Screenshot of preflight headers.' },
    { level: 'advanced', title: 'Proxy', task: 'Configure the Angular dev-server proxy to avoid CORS during development.', expected: 'Requests are same-origin.' },
  ],
  quiz: [
    { question: 'What defines an origin?', options: ['Domain only', 'Scheme, host and port', 'Path and query'], answer: 1, explanation: 'All three must match for same origin.' },
    { question: 'Who enforces CORS?', options: ['The server', 'The browser', 'The database'], answer: 1, explanation: 'Servers only send headers; browsers enforce them.' },
    { question: 'Which origin check is safe?', options: ['Reflect any Origin', '/tuc\\.dev/ regex', 'An exact allowlist'], answer: 2, explanation: 'Exact matching avoids attacker-controlled lookalike domains.' },
  ],
  diagrams: [],
};
