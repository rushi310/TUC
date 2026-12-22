import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'expressjs',
  topicId: 'third-party-middleware',
  title: 'Third-party Middleware',
  level: 'intermediate',
  minutes: 15,
  summary: 'Common third-party Express middleware and how to use them well: morgan for request logs, cors for cross-origin access, helmet for security headers, cookie-parser, compression and express-rate-limit, plus how to evaluate packages, register them in the right order and avoid unmaintained dependencies.',

  definition: [
    'Third-party middleware are npm packages that export Express-compatible middleware functions, adding features such as logging, CORS, security headers, cookies and compression that Express deliberately leaves out.',
  ],
  why: [
    'Express\'s small core relies on the ecosystem; choosing well-maintained packages and configuring them carefully saves effort, while blindly installing them adds attack surface and slows the app.',
  ],
  internals: [
    'Install with npm, require the package, and register it with `app.use(pkg(options))` or on specific routes; most export a factory taking options.',
    'morgan logs requests (`morgan(\'combined\')` in Apache format, or `\'dev\'` coloured output); cors sets Access-Control-* headers; helmet sets about a dozen security headers; cookie-parser fills `req.cookies`; compression gzips responses.',
    'Order matters: helmet and cors early, then compression, body parsers and cookie-parser, then logging, then routes.',
    'Evaluate a package by weekly downloads, recent releases, open security advisories, dependencies count and TypeScript support; run `npm audit` regularly.',
    'Many packages are small; sometimes a few lines of custom middleware or a Node built-in is safer than another dependency.',
  ],
  syntax: [
    {
      title: 'Installing common middleware',
      level: 'beginner',
      language: 'bash',
      code: `npm install helmet cors cookie-parser morgan compression express-rate-limit
npm audit                 # check for known vulnerabilities
npm outdated              # see which packages have newer versions`,
    },
  ],
  examples: [
    {
      title: 'Registering common middleware',
      level: 'beginner',
      language: 'javascript',
      filename: 'app.js',
      code: `const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const morgan = require('morgan');
const compression = require('compression');

const app = express();
app.use(helmet());                                   // security headers
app.use(cors({ origin: ['http://localhost:4200'], credentials: true }));
app.use(compression());                              // gzip responses above 1 kB
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());                             // req.cookies
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

app.get('/api/v1/health', (req, res) => res.json({ ok: true, cookies: req.cookies }));
app.listen(3000);`,
      output: `GET /api/v1/health 200 2.103 ms - 27          (morgan 'dev' line for each request)
Response headers include Content-Security-Policy, Strict-Transport-Security,
X-Content-Type-Options: nosniff and Access-Control-Allow-Origin: http://localhost:4200`,
      steps: [
        'Install the packages first; none of them ship with Express.',
        'Each package exports a factory, so it is called with options and the result is passed to `app.use`.',
        'Run the server and call it with `curl -i http://localhost:3000/api/v1/health -H "Origin: http://localhost:4200"` to see the added headers.',
      ],
    },
    {
      title: 'What a logging package does, written by hand',
      level: 'intermediate',
      language: 'javascript',
      filename: 'mini-morgan.js',
      code: `const express = require('express');

// a tiny morgan-like factory: formats a line when each response finishes
function accessLog(format, write) {
  const tokens = {
    method: (req) => req.method,
    url: (req) => req.originalUrl,
    status: (req, res) => String(res.statusCode),
    length: (req, res) => res.get('Content-Length') ?? '-',
  };
  return (req, res, next) => {
    res.on('finish', () => write(format.replace(/:(\\w+)/g, (m, name) => (tokens[name] ? tokens[name](req, res) : m))));
    next();
  };
}

const lines = [];
const app = express();
app.use(accessLog(':method :url :status :length', (line) => lines.push(line)));
app.get('/courses', (req, res) => res.json([{ id: 'node' }]));

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  await (await fetch(\`\${base}/courses?page=1\`)).text();
  await (await fetch(\`\${base}/nothing\`)).text();
  setTimeout(() => { console.log(lines.join('\\n')); server.close(); }, 50);
});`,
      output: `GET /courses?page=1 200 15
GET /nothing 404 146`,
      runnable: true,
      steps: [
        'Real middleware packages are ordinary functions like this; reading their source demystifies them.',
        'Tokens such as `:status` are only known after the handler runs, which is why loggers hook into `finish`.',
        'Writing your own is fine for learning, but morgan or pino-http handle edge cases such as aborted requests, response time and log streams.',
      ],
    },
    {
      title: 'Choosing and isolating a dependency',
      level: 'advanced',
      language: 'javascript',
      filename: 'rate-limit-route.js',
      code: `const express = require('express');
const rateLimit = require('express-rate-limit');
const helmet = require('helmet');

const app = express();
app.set('trust proxy', 1);                       // correct client IPs behind one proxy
app.use(helmet({
  contentSecurityPolicy: { directives: { defaultSrc: ["'self'"], imgSrc: ["'self'", 'data:'] } },
}));

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,                      // 15 minutes
  limit: 10,                                     // 10 attempts per IP per window
  standardHeaders: 'draft-8',                    // RateLimit headers
  legacyHeaders: false,
  message: { error: 'Too many login attempts, try again later' },
});

app.post('/api/v1/auth/login', loginLimiter, express.json(), (req, res) => {
  res.json({ ok: true });                        // real login logic goes here
});
app.listen(3000);`,
      output: `Attempts 1-10 within 15 minutes: 200 {"ok":true}
Attempt 11: 429 {"error":"Too many login attempts, try again later"}
Responses include a RateLimit-Policy header and a RateLimit header with the remaining count`,
      steps: [
        'The limiter is applied only to the login route, where brute force is a risk, instead of globally.',
        'helmet\'s Content Security Policy is customised explicitly so the front end\'s real needs are allowed and nothing else.',
        'Without `trust proxy` behind a load balancer every client shares the proxy\'s IP, so one user could lock everyone out.',
      ],
    },
  ],
  lineByLine: [
    { code: 'app.use(cors())', note: 'With no options it allows every origin; pass an explicit origin allowlist.' },
    { code: 'npm install express-validatior', note: 'A misspelled name may install a malicious typosquatting package; check names and publishers.' },
  ],
  realWorld: [
    'TUC\'s backend uses helmet, cors with an origin allowlist, cookie-parser for the refresh-token cookie, express-rate-limit on auth routes and pino-http for logs; compression is handled by the reverse proxy instead.',
  ],
  mistakes: [
    { mistake: 'Installing a package for a five-line task.', fix: 'Weigh each dependency; small custom middleware or Node built-ins can be safer.' },
    { mistake: 'Registering helmet after routes.', fix: 'Headers are only added to requests that reach it; register security middleware first.' },
  ],
  bestPractices: [
    'Prefer well-maintained, widely used packages.',
    'Configure options explicitly instead of trusting defaults.',
    'Review npm audit output before every release.',
  ],
  interview: [
    { level: 'beginner', question: 'What is third-party middleware in Express?', answer: 'Middleware published as npm packages, such as cors, helmet, morgan and cookie-parser, that export functions compatible with app.use and add features not built into Express itself.' },
    { level: 'beginner', question: 'What do helmet, cors and morgan each do?', answer: 'helmet sets HTTP security headers such as CSP, HSTS and X-Content-Type-Options; cors adds Access-Control-* headers so permitted browser origins can call the API; morgan writes an access log line for every request.' },
    { level: 'intermediate', question: 'What does cookie-parser provide?', answer: 'It parses the Cookie header into req.cookies and, with a secret, verifies signed cookies into req.signedCookies; Express can set cookies with res.cookie without it but cannot read them.' },
    { level: 'intermediate', question: 'How should third-party middleware be ordered?', answer: 'Security headers and CORS first so they apply even to errors, then compression and body and cookie parsers, then logging and authentication, then routers, then 404 and error handlers.' },
    { level: 'advanced', question: 'How do you evaluate whether to adopt an npm middleware package?', answer: 'Check maintenance activity and release history, download counts, open issues and security advisories, number and quality of transitive dependencies, licence and types, and whether a few lines of your own code would suffice.' },
    { level: 'scenario', question: 'After adding a package, npm audit reports a high-severity vulnerability in a transitive dependency. What do you do?', answer: 'Read the advisory to see if the vulnerable code path is reachable, update the direct dependency or use npm overrides to a patched version, rerun tests, and if no fix exists consider replacing the package and document the risk.' },
    { level: 'production', question: 'When would you avoid compression middleware in Express?', answer: 'When a reverse proxy or CDN such as Nginx already compresses responses, for already-compressed content like images, and for secret-bearing responses exposed to BREACH-style attacks; offloading saves Node CPU.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Setup', task: 'Add helmet, cors with an allowlist and morgan to an API and inspect the headers.', expected: 'Headers visible with curl -i.' },
    { level: 'intermediate', title: 'Audit', task: 'Run npm audit and npm outdated and write a short upgrade plan.', expected: 'Plan lists packages and risks.' },
    { level: 'advanced', title: 'Compare', task: 'Write a five-line X-Response-Time middleware and compare it with the response-time package.', expected: 'Short comparison.' },
  ],
  quiz: [
    { question: 'What does cors() with no options allow?', options: ['Only the same origin', 'Any origin', 'No origins'], answer: 1, explanation: 'Default cors allows every origin, which is rarely what a private API wants.' },
    { question: 'Which package fills req.cookies?', options: ['helmet', 'cookie-parser', 'morgan'], answer: 1, explanation: 'cookie-parser parses the Cookie header.' },
    { question: 'Why apply a rate limiter to the login route?', options: ['To speed it up', 'To slow down password guessing', 'To cache tokens'], answer: 1, explanation: 'Limiting attempts per client makes brute-force attacks impractical.' },
  ],
  diagrams: [],
};
