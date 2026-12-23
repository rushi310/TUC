import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'rest-api',
  topicId: 'headers',
  title: 'Headers',
  level: 'beginner',
  minutes: 14,
  summary: 'HTTP header fields used every day in APIs: Content-Type and Accept for content negotiation, Authorization for credentials, Cache-Control, ETag and If-None-Match for caching and conditional requests, and the CORS headers browsers check, with an Express example that negotiates formats and returns 304.',

  definition: [
    'HTTP headers are case-insensitive name-value fields sent with requests and responses that carry metadata about the message, the body, the client, caching, authentication and security policy.',
  ],
  why: [
    'Many API bugs are header bugs: a missing Content-Type breaks body parsing, a missing Vary breaks caching, and a missing CORS header blocks the Angular app entirely.',
  ],
  internals: [
    'Content-Type describes the body sent (`application/json; charset=utf-8`); Accept lists what the client wants back; the server picks a format or replies 406 and sets `Vary: Accept`.',
    'Authorization carries credentials such as `Bearer <token>` or `Basic <base64>`; the server answers missing credentials with 401 and a WWW-Authenticate challenge.',
    'Caching: Cache-Control (`no-store`, `private, max-age=60`, `public, max-age=31536000, immutable`); ETag is a version tag, and the client sends If-None-Match to get 304 when nothing changed.',
    'CORS: Origin on the request; Access-Control-Allow-Origin, -Allow-Methods, -Allow-Headers and -Allow-Credentials on the response decide whether the browser lets JavaScript read it.',
    'Custom headers no longer need an X- prefix (RFC 6648), but names such as X-Request-Id remain common; never trust client-sent headers like X-Forwarded-For unless a trusted proxy sets them.',
  ],
  syntax: [
    {
      title: 'Common headers',
      level: 'beginner',
      language: 'text',
      code: `Content-Type: application/json; charset=utf-8
Accept: application/json
Authorization: Bearer <access-token>
Cache-Control: private, max-age=60
ETag: "v42"                       If-None-Match: "v42"
Location: /api/v1/students/42
Retry-After: 30
Vary: Accept, Authorization`,
    },
  ],
  examples: [
    {
      title: 'Sending headers with fetch',
      level: 'beginner',
      language: 'javascript',
      filename: 'headers.client.js',
      code: `const res = await fetch('http://localhost:3000/api/v1/me', {
  headers: {
    Accept: 'application/json',
    Authorization: \`Bearer \${accessToken}\`,
  },
});
console.log(res.status, res.headers.get('content-type'));
console.log(res.headers.get('cache-control'));`,
      output: `200 application/json; charset=utf-8
no-store`,
      steps: [
        'This assumes an ES module in a browser or Node 18+ with a valid `accessToken` variable and a running API that sets `Cache-Control: no-store` on /me.',
        'Header names are case-insensitive, so `res.headers.get(\'content-type\')` finds `Content-Type`.',
        'In the browser, JavaScript can only read cross-origin response headers that the server exposes with Access-Control-Expose-Headers, apart from a few safelisted ones like Content-Type.',
      ],
    },
    {
      title: 'Content negotiation and conditional GET',
      level: 'intermediate',
      language: 'javascript',
      filename: 'negotiate.js',
      code: `const express = require('express');
const app = express();
const scores = [{ topic: 'html', score: 9 }, { topic: 'css', score: 7 }];

app.get('/scores', (req, res) => {
  res.set('Cache-Control', 'private, max-age=0, must-revalidate');
  res.format({
    'application/json': () => res.json(scores),
    'text/csv': () => res.type('text/csv').send('topic,score\\n' + scores.map((s) => \`\${s.topic},\${s.score}\`).join('\\n')),
  });
});

const server = app.listen(0, '127.0.0.1', async () => {
  const url = \`http://127.0.0.1:\${server.address().port}/scores\`;
  const first = await fetch(url, { headers: { Accept: 'application/json' } });
  const etag = first.headers.get('etag');
  console.log(first.status, first.headers.get('content-type'), '| vary:', first.headers.get('vary'), '| weak etag:', etag.startsWith('W/'));
  await first.text();
  const again = await fetch(url, { cache: 'no-cache', headers: { Accept: 'application/json', 'If-None-Match': etag } });
  console.log(again.status, 'body length', (await again.text()).length);
  const csv = await fetch(url, { headers: { Accept: 'text/csv' } });
  console.log(csv.status, csv.headers.get('content-type'));
  console.log(await csv.text());
  const xml = await fetch(url, { headers: { Accept: 'application/xml' } });
  console.log(xml.status, 'for application/xml');
  server.close();
});`,
      output: `200 application/json; charset=utf-8 | vary: Accept | weak etag: true
304 body length 0
200 text/csv; charset=utf-8
topic,score
html,9
css,7
406 for application/xml`,
      runnable: true,
      steps: [
        '`res.format` reads Accept, calls the matching handler, sets `Vary: Accept` so caches keep one copy per format, and answers 406 Not Acceptable when nothing matches.',
        'Express adds a weak ETag to the JSON body; sending it back in If-None-Match makes Express reply 304 with no body. `cache: \'no-cache\'` matters: without it fetch adds `Cache-Control: no-cache` to a conditional request, and Express then always sends the full 200.',
        '`must-revalidate` with max-age 0 tells the browser to revalidate every time, which is cheap because unchanged data costs only a 304.',
      ],
    },
    {
      title: 'Security headers for an API',
      level: 'advanced',
      language: 'javascript',
      filename: 'security-headers.js',
      code: `const express = require('express');
const app = express();
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.set({
    'Cache-Control': 'no-store',
    'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
    'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
  });
  next();
});
app.get('/api/v1/me', (req, res) => res.json({ id: 'u1', name: 'Asha' }));

const server = app.listen(0, '127.0.0.1', async () => {
  const res = await fetch(\`http://127.0.0.1:\${server.address().port}/api/v1/me\`);
  for (const name of ['x-powered-by', 'cache-control', 'content-security-policy', 'strict-transport-security', 'x-content-type-options', 'referrer-policy']) {
    console.log(name.padEnd(26), res.headers.get(name) ?? '(absent)');
  }
  server.close();
});`,
      output: `x-powered-by               (absent)
cache-control              no-store
content-security-policy    default-src 'none'; frame-ancestors 'none'
strict-transport-security  max-age=31536000; includeSubDomains
x-content-type-options     nosniff
referrer-policy            no-referrer`,
      runnable: true,
      steps: [
        'Removing X-Powered-By stops advertising the framework; in real projects the helmet package sets most of these headers with safe defaults.',
        'A JSON API needs a strict CSP because it should never render as a page, and `nosniff` stops browsers guessing a different content type.',
        'HSTS only takes effect over HTTPS; browsers ignore it on plain HTTP like this local test.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Sending JSON without Content-Type', note: 'Body parsers ignore it; set application/json.' },
    { code: 'Caching personalised responses as public', note: 'Shared caches leak data; use private or no-store.' },
    { code: 'Reading X-Forwarded-For directly', note: 'Spoofable; trust only your proxy\'s value.' },
  ],
  realWorld: [
    'TUC\'s planned API sends `Cache-Control: no-store` on authenticated responses such as /api/v1/me so learner data is never cached by shared proxies.',
  ],
  mistakes: [
    { mistake: 'Forgetting Vary when negotiating formats.', fix: 'Caches serve the wrong format.' },
    { mistake: 'Putting tokens in custom query parameters instead of Authorization.', fix: 'Use the Authorization header.' },
  ],
  bestPractices: [
    'Always send accurate Content-Type.',
    'Add Vary when responses differ by a header.',
    'Never cache personal data publicly.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between Content-Type and Accept?', answer: 'Content-Type describes the media type of the body being sent in this message, while Accept tells the server which media types the client is willing to receive in the response.' },
    { level: 'beginner', question: 'How do the ETag and If-None-Match headers enable conditional requests?', answer: 'The server sends an ETag identifying the representation version; the client later sends it in If-None-Match, and the server replies 304 without a body if it still matches.' },
    { level: 'intermediate', question: 'What does the Vary header do?', answer: 'It tells caches which request headers changed the response, such as Accept or Accept-Encoding, so they store and serve separate variants correctly.' },
    { level: 'intermediate', question: 'What does Cache-Control: no-store mean compared with no-cache?', answer: 'no-store forbids storing the response anywhere, while no-cache allows storing it but requires revalidation with the server before each reuse.' },
    { level: 'advanced', question: 'Which headers are involved in CORS?', answer: 'The request\'s Origin, and for preflights Access-Control-Request-Method and -Headers; the response\'s Access-Control-Allow-Origin, -Methods, -Headers, -Credentials and -Max-Age.' },
    { level: 'scenario', question: 'Users sometimes see another user\'s profile page after logout on a shared computer behind a proxy. Which headers would you check?', answer: 'Cache-Control on personalised responses: they should be private or no-store, and Vary or CDN rules must not let shared caches reuse authenticated content.' },
    { level: 'production', question: 'An Angular app cannot read a custom X-Total-Count header from a cross-origin API, though DevTools shows it. Why?', answer: 'Browsers hide non-safelisted response headers from JavaScript in CORS requests unless the server lists them in Access-Control-Expose-Headers.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Inspect', task: 'List all response headers from three APIs and explain each.', expected: 'Headers explained.' },
    { level: 'intermediate', title: 'Negotiate', task: 'Support JSON and CSV with Vary and 406 handling.', expected: 'Formats work.' },
    { level: 'advanced', title: 'Harden', task: 'Add security headers to an Express API with helmet.', expected: 'Headers verified.' },
  ],
  quiz: [
    { question: 'Which header carries a bearer token?', options: ['Cookie', 'Authorization', 'Accept'], answer: 1, explanation: 'Authorization header.' },
    { question: 'What does a matching If-None-Match produce?', options: ['200', '304', '204'], answer: 1, explanation: 'If the ETag in If-None-Match still matches, the server answers 304 Not Modified without a body.' },
    { question: 'Which header tells caches the response depends on Accept?', options: ['ETag', 'Vary', 'Allow'], answer: 1, explanation: '`Vary: Accept` tells caches to store separate responses for different Accept header values.' },
  ],
  diagrams: [],
};
