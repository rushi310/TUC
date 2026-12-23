import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'rest-api',
  topicId: 'status-codes',
  title: 'Status Codes',
  level: 'beginner',
  minutes: 14,
  summary: 'HTTP status codes and how to choose them: the five classes, the success codes 200, 201 and 204, redirects and 304 Not Modified, the client errors 400, 401, 403, 404, 409, 422 and 429, and the server errors 500, 502 and 503, with an Express API that returns each one deliberately.',

  definition: [
    'An HTTP status code is the three-digit number in a response that tells the client the outcome of its request; the first digit gives the class: 1xx informational, 2xx success, 3xx redirection, 4xx client error, 5xx server error.',
  ],
  why: [
    'Clients, monitoring, caches and retry logic act on status codes before reading bodies; returning 200 with an error message or 500 for bad input misleads them all.',
  ],
  internals: [
    '200 OK with a body; 201 Created with a Location header for new resources; 204 No Content for success without a body.',
    '301/308 permanent and 302/307 temporary redirects (307/308 keep the method); 304 Not Modified answers conditional requests so the cached copy is reused.',
    '400 malformed request; 401 not authenticated (missing or invalid credentials); 403 authenticated but not allowed; 404 not found (also used to hide resources the user may not see); 409 conflict with current state; 422 well-formed but semantically invalid; 429 too many requests with Retry-After.',
    '500 unexpected server error; 502 bad gateway (an upstream gave an invalid response); 503 service unavailable (overloaded or in maintenance, optionally with Retry-After); 504 gateway timeout.',
    '4xx means the client should change the request; 5xx means the client may retry later. Never leak stack traces in 5xx bodies.',
  ],
  syntax: [
    {
      title: 'Status code classes',
      level: 'beginner',
      language: 'text',
      code: `1xx informational   101 Switching Protocols
2xx success         200 OK · 201 Created · 204 No Content
3xx redirection     301 Moved Permanently · 304 Not Modified
4xx client error    400 · 401 · 403 · 404 · 409 · 422 · 429
5xx server error    500 Internal Server Error · 502 · 503 · 504`,
    },
  ],
  examples: [
    {
      title: 'Seeing status codes in the browser',
      level: 'beginner',
      language: 'text',
      filename: 'devtools-network.txt',
      code: `Name            Method  Status  Type
login           POST    200     fetch
notes           POST    201     fetch
notes/42        DELETE  204     fetch
progress        GET     401     fetch
admin/users     GET     403     fetch
notes/999       GET     404     fetch`,
      output: `login: credentials accepted, tokens returned
notes: created, Location /api/v1/notes/42
notes/42: deleted, no body
progress: access token expired, refresh needed
admin/users: logged in but not an admin
notes/999: no such note for this user`,
      steps: [
        'This is an illustrative Network panel from Chrome DevTools for an API session, with the meaning of each row written underneath.',
        'The status column alone tells you whether to fix the request (4xx) or look at the server (5xx).',
        '401 and 403 are different problems: the first needs new credentials, the second needs different permissions.',
      ],
    },
    {
      title: 'Returning precise codes from Express',
      level: 'intermediate',
      language: 'javascript',
      filename: 'status.js',
      code: `const express = require('express');
const app = express();
app.use(express.json());
const users = new Set(['asha@tuc.dev']);

app.post('/register', (req, res) => {
  const { email, password } = req.body ?? {};
  if (typeof email !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ error: 'email and password are required strings' });
  }
  if (password.length < 12) return res.status(422).json({ error: 'password must be at least 12 characters' });
  if (users.has(email)) return res.status(409).json({ error: 'email already registered' });
  users.add(email);
  res.status(201).location('/users/' + encodeURIComponent(email)).json({ email });
});
app.get('/boom', () => {
  throw new Error('db password=secret in stack');
});
app.use((err, req, res, next) => {
  res.status(500).json({ error: 'Internal server error' });
});

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  const post = (body) => fetch(base + '/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  for (const body of [{ email: 'ravi@tuc.dev' }, { email: 'ravi@tuc.dev', password: 'short' }, { email: 'asha@tuc.dev', password: 'long-enough-pass' }, { email: 'ravi@tuc.dev', password: 'long-enough-pass' }]) {
    const res = await post(body);
    console.log(res.status, res.headers.get('location') ?? '', await res.text());
  }
  const missing = await fetch(base + '/nope');
  console.log(missing.status, 'unknown route');
  const boom = await fetch(base + '/boom');
  console.log(boom.status, await boom.text());
  server.close();
});`,
      output: `400  {"error":"email and password are required strings"}
422  {"error":"password must be at least 12 characters"}
409  {"error":"email already registered"}
201 /users/ravi%40tuc.dev {"email":"ravi@tuc.dev"}
404 unknown route
500 {"error":"Internal server error"}`,
      runnable: true,
      steps: [
        'A missing field is a malformed request (400), a too-short password is understood but invalid (422), and an existing email conflicts with current state (409).',
        '201 comes with a Location header pointing to the new resource; the other lines show two spaces because there is no Location.',
        'The error handler hides the thrown message, so the secret in the error never reaches the client.',
      ],
    },
    {
      title: 'Choosing 401, 403, 404 and 429 for protected resources',
      level: 'advanced',
      language: 'javascript',
      filename: 'access-status.js',
      code: `const notes = { n1: { owner: 'u1', text: 'mine' }, n2: { owner: 'u2', text: 'theirs' } };
const hits = new Map();

function getNote(user, noteId, now) {
  if (!user) return { status: 401, headers: { 'WWW-Authenticate': 'Bearer' } };
  const recent = (hits.get(user.id) ?? []).filter((t) => now - t < 60_000);
  if (recent.length >= 2) return { status: 429, headers: { 'Retry-After': String(Math.ceil((recent[0] + 60_000 - now) / 1000)) } };
  hits.set(user.id, [...recent, now]);
  const note = notes[noteId];
  if (!note || (note.owner !== user.id && user.role !== 'admin')) return { status: 404 };
  if (user.role === 'suspended') return { status: 403 };
  return { status: 200, body: note.text };
}
const u1 = { id: 'u1', role: 'student' };
const show = (r) => console.log([r.status, JSON.stringify(r.headers ?? {}), r.body].filter((x) => x !== undefined).join(' '));
show(getNote(null, 'n1', 0));
show(getNote(u1, 'n1', 1_000));
show(getNote(u1, 'n2', 2_000));
show(getNote({ id: 'u2', role: 'suspended' }, 'n2', 3_000));
show(getNote(u1, 'n1', 4_000));
show(getNote(u1, 'n1', 65_000));`,
      output: `401 {"WWW-Authenticate":"Bearer"}
200 {} mine
404 {}
403 {}
429 {"Retry-After":"57"}
200 {} mine`,
      runnable: true,
      steps: [
        'No credentials gives 401 with a WWW-Authenticate challenge; a valid user reading their own note gets 200.',
        'Asking for someone else\'s note returns 404 instead of 403, so the API does not confirm that note n2 exists; its owner, whose account is suspended, gets 403 because the note exists but the action is not allowed.',
        'The limit here is two requests a minute, so u1\'s third call gets 429 with Retry-After seconds until the oldest hit expires (1000 + 60000 - 4000 ms, rounded up to 57 s); after the window has moved on, the request succeeds.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Returning 200 with { error } in the body', note: 'Clients and monitors see success; use 4xx or 5xx.' },
    { code: 'Using 401 for permission failures', note: '401 means unauthenticated; use 403 or 404.' },
    { code: 'Returning 500 for validation failures', note: 'Client mistakes are 4xx.' },
  ],
  realWorld: [
    'TUC\'s planned API returns 201 when a note is created, 409 when an email is already registered, 422 for failed validation, and 401 when an access token has expired.',
  ],
  mistakes: [
    { mistake: 'Forgetting the Location header on 201.', fix: 'Point to the created resource.' },
    { mistake: 'Sending a body with 204.', fix: '204 must not have a body.' },
  ],
  bestPractices: [
    'Choose the most specific code.',
    'Keep 4xx for client mistakes and 5xx for server faults.',
    'Pair codes with a consistent error body.',
  ],
  interview: [
    { level: 'beginner', question: 'What are the five classes of HTTP status codes?', answer: '1xx informational, 2xx success, 3xx redirection, 4xx client errors that the caller must fix, and 5xx server errors that are the server\'s responsibility.' },
    { level: 'beginner', question: 'Which status code fits missing credentials, and which fits a lack of permission?', answer: '401 Unauthorized means the request lacks valid authentication credentials, while 403 Forbidden means the identity is known but not permitted to perform the action.' },
    { level: 'intermediate', question: 'When would you use 409 versus 422?', answer: '409 when the request conflicts with the current resource state, like a duplicate email or version mismatch; 422 when the content is syntactically valid but fails validation rules.' },
    { level: 'intermediate', question: 'What is 304 Not Modified?', answer: 'A response to a conditional request with If-None-Match or If-Modified-Since telling the client its cached copy is still valid, so no body is transferred.' },
    { level: 'advanced', question: 'What is the difference between 502, 503 and 504?', answer: '502 means a gateway got an invalid response from upstream, 503 means the service is temporarily unavailable, and 504 means the gateway timed out waiting for upstream.' },
    { level: 'scenario', question: 'Monitoring shows zero errors, but users see failures. You find responses like 200 { success: false }. What do you change?', answer: 'Return real 4xx and 5xx codes with a consistent error body, update clients to branch on status, and alert on error-rate metrics by status class.' },
    { level: 'production', question: 'Should a user requesting another user\'s private note get 403 or 404?', answer: 'Usually 404, because 403 confirms the resource exists; returning not found avoids leaking information while the authorization check still blocks access.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Map', task: 'List the status codes your API returns per endpoint.', expected: 'Table reviewed.' },
    { level: 'intermediate', title: 'Implement', task: 'Return 400, 409, 422 and 201 correctly in a register route.', expected: 'Tests pass.' },
    { level: 'advanced', title: 'Errors', task: 'Add an error handler that hides internals on 500.', expected: 'No stack traces leaked.' },
  ],
  quiz: [
    { question: 'Which code fits a duplicate email?', options: ['400', '409', '500'], answer: 1, explanation: '409 Conflict fits a duplicate email because the request conflicts with existing data.' },
    { question: 'Which code means not authenticated?', options: ['403', '401', '404'], answer: 1, explanation: '401 needs credentials.' },
    { question: 'Which code should accompany Retry-After for throttling?', options: ['503 only', '429', '302'], answer: 1, explanation: '429 Too Many Requests.' },
  ],
  diagrams: [],
};
