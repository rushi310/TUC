import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'expressjs',
  topicId: 'authentication-middleware',
  title: 'Authentication Middleware and Profile API',
  level: 'intermediate',
  minutes: 16,
  summary: 'Writing authentication middleware for Express 5: reading Bearer tokens, verifying them, attaching req.user, distinguishing missing, invalid and expired tokens, loading the current user to honour suspensions, optional authentication for public pages, router-level protection pitfalls, and a practical profile (/me) API.',

  definition: [
    'Authentication middleware is a function that runs before protected route handlers, verifies the credential sent with the request, attaches the authenticated identity to `req.user`, and rejects the request with 401 when no valid credential is present.',
  ],
  why: [
    'Every protected endpoint depends on this one function; a bug here, such as accepting unverified tokens or mounting it in the wrong place, exposes or locks the entire API.',
  ],
  internals: [
    'Read `Authorization: Bearer <token>`; if missing, respond 401 with a `WWW-Authenticate: Bearer` header; if invalid or expired, respond 401 with a code the client can act on (for example TOKEN_EXPIRED triggers a refresh).',
    'After verifying the token, load the user (or a cached projection) to reject deleted or suspended accounts promptly; attach only what handlers need, such as `{ id, role }`.',
    '`optionalAuth` attaches a user when a valid token is present but lets anonymous requests through, for public pages that personalise for signed-in users; it should still reject broken tokens.',
    'Placement matters: `router.use(requireAuth)` protects everything registered after it on that router and also runs for unmatched paths, which can block later public routers.',
    'The profile API pattern: `GET /me` returns the current user\'s public profile, `PATCH /me` updates allowlisted fields, and neither takes a user id from the URL.',
  ],
  syntax: [
    {
      title: 'Applying middleware',
      level: 'beginner',
      language: 'javascript',
      code: `app.get('/api/v1/me', requireAuth, meController.get);          // one route
app.use('/api/v1/progress', requireAuth, progressRouter);      // a whole resource
app.get('/api/v1/lessons', optionalAuth, lessonsController.list); // public, personalised if signed in`,
    },
  ],
  examples: [
    {
      title: 'requireAuth and a profile API',
      level: 'beginner',
      language: 'javascript',
      filename: 'profile-api.js',
      code: `const express = require('express');
const { createHmac } = require('node:crypto');

const SECRET = 'demo-secret-32-bytes-minimum-length!';
const enc = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const mac = (s) => createHmac('sha256', SECRET).update(s).digest('base64url');
const signToken = (claims) => { const hp = \`\${enc({ alg: 'HS256', typ: 'JWT' })}.\${enc(claims)}\`; return \`\${hp}.\${mac(hp)}\`; };
function verifyToken(token, nowSec) {             // use timingSafeEqual in production (see the JWT lesson)
  const [h, p, s] = String(token).split('.');
  if (!s || mac(\`\${h}.\${p}\`) !== s) throw new Error('invalid token');
  const claims = JSON.parse(Buffer.from(p, 'base64url'));
  if (claims.exp <= nowSec) throw new Error('token expired');
  return claims;
}

const users = new Map([['u1', { id: 'u1', name: 'Asha', email: 'asha@tuc.dev', passwordHash: 'scrypt$16384$8$1$...' }]]);
const toProfile = ({ id, name, email }) => ({ id, name, email });

function requireAuth(req, res, next) {
  const [scheme, token] = (req.get('Authorization') ?? '').split(' ');
  if (scheme !== 'Bearer' || !token) {
    return res.status(401).set('WWW-Authenticate', 'Bearer').json({ error: 'authentication required' });
  }
  try {
    req.user = { id: verifyToken(token, Math.floor(Date.now() / 1000)).sub };
    next();
  } catch {
    res.status(401).set('WWW-Authenticate', 'Bearer error="invalid_token"').json({ error: 'invalid or expired token' });
  }
}

const app = express();
app.use(express.json());
app.get('/api/v1/me', requireAuth, (req, res) => res.json(toProfile(users.get(req.user.id))));
app.patch('/api/v1/me', requireAuth, (req, res) => {
  const user = users.get(req.user.id);
  if (typeof req.body?.name !== 'string' || req.body.name.trim().length < 2) {
    return res.status(422).json({ error: 'name must have at least 2 characters' });
  }
  user.name = req.body.name.trim();
  res.json(toProfile(user));
});

const server = app.listen(0, '127.0.0.1', async () => {
  const url = \`http://127.0.0.1:\${server.address().port}/api/v1/me\`;
  const token = signToken({ sub: 'u1', exp: Math.floor(Date.now() / 1000) + 900 });
  const call = async (label, method, auth, body) => {
    const headers = { 'Content-Type': 'application/json', ...(auth && { Authorization: auth }) };
    const res = await fetch(url, { method, headers, body: body && JSON.stringify(body) });
    console.log(method, label, res.status, res.headers.get('www-authenticate') ?? '-', await res.text());
  };
  await call('no token', 'GET');
  await call('bad token', 'GET', 'Bearer abc');
  await call('valid token', 'GET', \`Bearer \${token}\`);
  await call('valid token', 'PATCH', \`Bearer \${token}\`, { name: ' Asha Patil ' });
  await call('name too short', 'PATCH', \`Bearer \${token}\`, { name: 'A' });
  server.close();
});`,
      output: `GET no token 401 Bearer {"error":"authentication required"}
GET bad token 401 Bearer error="invalid_token" {"error":"invalid or expired token"}
GET valid token 200 - {"id":"u1","name":"Asha","email":"asha@tuc.dev"}
PATCH valid token 200 - {"id":"u1","name":"Asha Patil","email":"asha@tuc.dev"}
PATCH name too short 422 - {"error":"name must have at least 2 characters"}`,
      runnable: true,
      steps: [
        'The user id comes only from the verified token\'s `sub` claim; `/me` has no id in the URL that a client could change.',
        '`WWW-Authenticate` tells clients which scheme is expected and, with `error="invalid_token"`, that they should obtain a new token.',
        '`toProfile` keeps passwordHash out of every response, including the PATCH response.',
      ],
    },
    {
      title: 'Error codes, suspended users and optional auth',
      level: 'intermediate',
      language: 'javascript',
      filename: 'auth-states.js',
      code: `const express = require('express');
const { createHmac } = require('node:crypto');

const SECRET = 'demo-secret-32-bytes-minimum-length!';
const enc = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const mac = (s) => createHmac('sha256', SECRET).update(s).digest('base64url');
const signToken = (claims) => { const hp = \`\${enc({ alg: 'HS256', typ: 'JWT' })}.\${enc(claims)}\`; return \`\${hp}.\${mac(hp)}\`; };
const nowSec = 1767225600;

class AuthError extends Error {
  constructor(status, code) { super(code); this.status = status; this.code = code; }
}
function verifyToken(token) {
  const [h, p, s] = token.split('.');
  if (!s || mac(\`\${h}.\${p}\`) !== s) throw new AuthError(401, 'TOKEN_INVALID');
  const claims = JSON.parse(Buffer.from(p, 'base64url'));
  if (claims.exp <= nowSec) throw new AuthError(401, 'TOKEN_EXPIRED');
  return claims;
}

const users = new Map([['u1', { id: 'u1', name: 'Asha', status: 'active' }], ['u2', { id: 'u2', name: 'Ravi', status: 'suspended' }]]);
const progress = new Map([['u1', ['routing']]]);

function authenticate(req) {
  const header = req.get('Authorization');
  if (!header) return null;
  if (!header.startsWith('Bearer ')) throw new AuthError(401, 'TOKEN_INVALID');
  const claims = verifyToken(header.slice(7));
  const user = users.get(claims.sub);                  // fresh state, not just the token
  if (!user) throw new AuthError(401, 'USER_NOT_FOUND');
  if (user.status !== 'active') throw new AuthError(403, 'ACCOUNT_SUSPENDED');
  return { id: user.id, name: user.name };
}
const optionalAuth = (req, res, next) => { req.user = authenticate(req); next(); };
const requireAuth = (req, res, next) => {
  req.user = authenticate(req);
  if (!req.user) throw new AuthError(401, 'AUTH_REQUIRED');
  next();
};

const app = express();
app.get('/lessons', optionalAuth, (req, res) => res.json({ lessons: ['routing', 'crud'], completed: req.user ? progress.get(req.user.id) ?? [] : null }));
app.get('/me', requireAuth, (req, res) => res.json(req.user));
app.use((err, req, res, next) => res.status(err.status ?? 500).json({ error: err.code ?? 'INTERNAL' }));

const tokens = {
  none: null,
  valid: signToken({ sub: 'u1', exp: nowSec + 900 }),
  expired: signToken({ sub: 'u1', exp: nowSec - 1 }),
  tampered: \`\${signToken({ sub: 'u1', exp: nowSec + 900 })}x\`,
  suspended: signToken({ sub: 'u2', exp: nowSec + 900 }),
  deleted: signToken({ sub: 'u9', exp: nowSec + 900 }),
};

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  const call = async (path, kind) => {
    const res = await fetch(base + path, { headers: tokens[kind] ? { Authorization: \`Bearer \${tokens[kind]}\` } : {} });
    console.log(path, kind, res.status, await res.text());
  };
  await call('/lessons', 'none');
  await call('/lessons', 'valid');
  await call('/lessons', 'expired');
  for (const kind of ['none', 'valid', 'expired', 'tampered', 'suspended', 'deleted']) await call('/me', kind);
  server.close();
});`,
      output: `/lessons none 200 {"lessons":["routing","crud"],"completed":null}
/lessons valid 200 {"lessons":["routing","crud"],"completed":["routing"]}
/lessons expired 401 {"error":"TOKEN_EXPIRED"}
/me none 401 {"error":"AUTH_REQUIRED"}
/me valid 200 {"id":"u1","name":"Asha"}
/me expired 401 {"error":"TOKEN_EXPIRED"}
/me tampered 401 {"error":"TOKEN_INVALID"}
/me suspended 403 {"error":"ACCOUNT_SUSPENDED"}
/me deleted 401 {"error":"USER_NOT_FOUND"}`,
      runnable: true,
      steps: [
        'Distinct codes let the client react correctly: TOKEN_EXPIRED triggers a silent refresh, while TOKEN_INVALID or AUTH_REQUIRED sends the user to login.',
        'Loading the user on each request means a suspension takes effect immediately even though the token is still valid.',
        '`optionalAuth` lets anonymous visitors through but still rejects a broken token rather than silently treating it as anonymous.',
        'Express 5 forwards errors thrown synchronously in middleware to the error handler, so no try/catch is needed.',
      ],
    },
    {
      title: 'Router-level protection pitfalls',
      level: 'advanced',
      language: 'javascript',
      filename: 'auth-placement.js',
      code: `const express = require('express');

const requireAuth = (req, res, next) => (req.get('Authorization') === 'Bearer good' ? next() : res.status(401).json({ error: 'auth required' }));
const docs = express.Router().get('/docs', (req, res) => res.json({ docs: 'public' }));
const me = express.Router().get('/', (req, res) => res.json({ me: 'u1' }));

function buggyApp() {
  const app = express();
  const api = express.Router();
  api.get('/health', (req, res) => res.json({ ok: true }));
  api.use(requireAuth);                         // protects everything after it, on every path
  api.get('/me', (req, res) => res.json({ me: 'u1' }));
  app.use('/api/v1', api);
  app.use('/api/v1', docs);                     // never reached without a token
  return app;
}

function fixedApp() {
  const app = express();
  const publicApi = express.Router().get('/health', (req, res) => res.json({ ok: true }));
  app.use('/api/v1', publicApi);
  app.use('/api/v1', docs);
  app.use('/api/v1/me', requireAuth, me);       // protection scoped to its own path
  return app;
}

async function probe(name, app) {
  const server = app.listen(0, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  for (const [path, auth] of [['/api/v1/health'], ['/api/v1/docs'], ['/api/v1/me'], ['/api/v1/me', 'Bearer good'], ['/api/v1/nope']]) {
    const res = await fetch(base + path, { headers: auth ? { Authorization: auth } : {} });
    console.log(name, path + (auth ? ' +token' : ''), res.status);
  }
  server.close();
}

(async () => {
  await probe('buggy', buggyApp());
  await probe('fixed', fixedApp());
})();`,
      output: `buggy /api/v1/health 200
buggy /api/v1/docs 401
buggy /api/v1/me 401
buggy /api/v1/me +token 200
buggy /api/v1/nope 401
fixed /api/v1/health 200
fixed /api/v1/docs 200
fixed /api/v1/me 401
fixed /api/v1/me +token 200
fixed /api/v1/nope 404`,
      runnable: true,
      steps: [
        'In the buggy app, `api.use(requireAuth)` runs for every request that reaches the router, including paths it does not define, so the public docs router mounted later is blocked.',
        'Mounting `requireAuth` together with the protected router on its own path (`/api/v1/me`) leaves other paths unaffected.',
        'Note how unknown paths also change from 401 to 404; decide deliberately which behaviour your API should expose.',
      ],
    },
  ],
  lineByLine: [
    { code: 'req.user = jwt.decode(token)', note: 'decode skips signature checks; only verified claims may set req.user.' },
    { code: 'app.get(\'/users/:id/profile\', requireAuth, ...) using req.params.id', note: 'Any logged-in user could read others\' profiles; use req.user.id with /me.' },
    { code: 'catch (e) { next() }', note: 'Swallowing verification errors lets unauthenticated requests through; respond 401.' },
  ],
  realWorld: [
    'TUC\'s `requireAuth` reads the Bearer token, verifies it, loads `{ id, role, status }` from the Users collection and sets `req.user`; every progress, bookmark and note query uses `req.user.id`, never an id from the client.',
  ],
  mistakes: [
    { mistake: 'Returning 403 for a missing token.', fix: '401 means unauthenticated; 403 means authenticated but not allowed.' },
    { mistake: 'Trusting a role in the token after it was revoked.', fix: 'Load current user state or keep tokens short-lived.' },
  ],
  bestPractices: [
    'Return 401 with distinguishable error codes.',
    'Derive the user id from the token, never from the request body.',
    'Mount authentication on exactly the routes that need it.',
  ],
  interview: [
    { level: 'beginner', question: 'What does authentication middleware do in Express?', answer: 'It extracts the credential from the request, verifies it, attaches the identity to req.user for later handlers, and ends the request with 401 when the credential is missing, malformed, expired or invalid.' },
    { level: 'beginner', question: 'What is the difference between 401 and 403?', answer: '401 Unauthorized means the request lacks valid authentication and should include WWW-Authenticate; 403 Forbidden means the server knows who the caller is but they are not permitted to perform the action.' },
    { level: 'intermediate', question: 'Why should the middleware load the user from the database?', answer: 'A token stays valid until it expires, so checking current state catches deleted, suspended or role-changed accounts immediately; the lookup can be cached briefly or limited to a small projection for performance.' },
    { level: 'intermediate', question: 'What is optional authentication and when is it used?', answer: 'Middleware that attaches req.user when a valid token is present but allows anonymous requests, used for public pages that show extra personal information, such as completed lessons, to signed-in users.' },
    { level: 'advanced', question: 'What problem can router.use(requireAuth) cause?', answer: 'It applies to every request reaching that router, including unmatched paths, so routes or routers mounted later on the same prefix become unreachable without a token and unknown routes return 401 instead of 404.' },
    { level: 'scenario', question: 'A security review found that GET /users/:id returns any user\'s profile to any logged-in user. How do you fix it?', answer: 'Replace it with GET /me using req.user.id for self-service, and if admins need other users\' profiles, add an authorisation check such as requireRole(\'admin\') or an ownership rule, plus tests for cross-user access.' },
    { level: 'production', question: 'How should the Angular client react to TOKEN_EXPIRED versus TOKEN_INVALID?', answer: 'On TOKEN_EXPIRED an HTTP interceptor calls the refresh endpoint once, retries the original request and queues concurrent ones; on TOKEN_INVALID or AUTH_REQUIRED it clears in-memory auth state and redirects to login.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Middleware', task: 'Write requireAuth with WWW-Authenticate headers and attach req.user.', expected: 'Missing and invalid tokens return 401.' },
    { level: 'intermediate', title: 'Profile', task: 'Build GET and PATCH /api/v1/me with allowlisted fields.', expected: 'No other user\'s data reachable.' },
    { level: 'advanced', title: 'Placement', task: 'Reproduce the router.use pitfall and fix it by scoping protection.', expected: 'Public routes return 200.' },
  ],
  quiz: [
    { question: 'Which status means "not authenticated"?', options: ['403', '401', '404'], answer: 1, explanation: '401 indicates missing or invalid credentials.' },
    { question: 'Where should a profile endpoint get the user id?', options: ['The URL', 'The request body', 'The verified token via req.user'], answer: 2, explanation: 'Trusting client-supplied ids allows access to other users\' data.' },
    { question: 'What should optionalAuth do with an expired token?', options: ['Treat the user as anonymous silently', 'Reject it with 401 so the client can refresh', 'Accept it'], answer: 1, explanation: 'Broken credentials should be signalled, not ignored.' },
  ],
  diagrams: [],
};
