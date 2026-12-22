import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'expressjs',
  topicId: 'helmet',
  title: 'Security Headers with Helmet',
  level: 'intermediate',
  minutes: 14,
  summary: 'Hardening Express 5 responses with HTTP security headers: what Helmet sets by default, Content-Security-Policy, Strict-Transport-Security, X-Content-Type-Options, frame protection, Referrer-Policy and Cross-Origin policies, removing X-Powered-By, writing the headers by hand to understand them, and tuning CSP for an API versus an HTML app.',

  definition: [
    'Helmet is an Express middleware package that sets a collection of HTTP response headers which instruct browsers to enable protections such as blocking framing, MIME sniffing, mixed content and untrusted scripts.',
  ],
  why: [
    'Security headers are cheap defence in depth: they reduce the impact of XSS, clickjacking and downgrade attacks, and their absence is flagged by every security scanner and penetration test.',
  ],
  internals: [
    '`app.use(helmet())` sets about a dozen headers with safe defaults; individual headers can be configured or disabled with options such as `helmet({ contentSecurityPolicy: { directives: {...} } })`.',
    'Content-Security-Policy restricts where scripts, styles, images and connections may load from; `default-src \'self\'` plus explicit sources blocks injected third-party scripts.',
    'Strict-Transport-Security (HSTS) tells browsers to use HTTPS only for the domain for a period; send it only over HTTPS and enable `includeSubDomains` carefully.',
    '`X-Content-Type-Options: nosniff` stops browsers guessing content types; `X-Frame-Options` or CSP `frame-ancestors` prevents clickjacking.',
    '`app.disable(\'x-powered-by\')` removes the header that advertises Express; Helmet does this too.',
    'A JSON-only API can use a very strict CSP such as `default-src \'none\'; frame-ancestors \'none\'`, because it never serves HTML.',
  ],
  syntax: [
    {
      title: 'Using the helmet package (requires npm install helmet)',
      level: 'beginner',
      language: 'javascript',
      code: `const helmet = require('helmet');

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      connectSrc: ["'self'", 'https://api.tuc.dev'],
      imgSrc: ["'self'", 'data:', 'https://res.cloudinary.com'],
    },
  },
  strictTransportSecurity: { maxAge: 31536000, includeSubDomains: true },
}));`,
    },
  ],
  examples: [
    {
      title: 'Default Express headers versus hardened headers',
      level: 'beginner',
      language: 'javascript',
      filename: 'headers-compare.js',
      code: `const express = require('express');

function securityHeaders(req, res, next) {
  res.set({
    'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
    'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer',
    'Cross-Origin-Opener-Policy': 'same-origin',
    'Cross-Origin-Resource-Policy': 'same-origin',
  });
  next();
}

const plain = express();
plain.get('/api/health', (req, res) => res.json({ ok: true }));

const hardened = express();
hardened.disable('x-powered-by');
hardened.use(securityHeaders);
hardened.get('/api/health', (req, res) => res.json({ ok: true }));

const IGNORE = new Set(['date', 'connection', 'keep-alive', 'content-length', 'etag']);
async function show(label, app) {
  const server = app.listen(0, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));
  const res = await fetch(\`http://127.0.0.1:\${server.address().port}/api/health\`);
  console.log(\`\${label}:\`);
  for (const [name, value] of res.headers) if (!IGNORE.has(name)) console.log(\`  \${name}: \${value}\`);
  server.close();
}

(async () => {
  await show('default express', plain);
  await show('hardened', hardened);
})();`,
      output: `default express:
  content-type: application/json; charset=utf-8
  x-powered-by: Express
hardened:
  content-security-policy: default-src 'none'; frame-ancestors 'none'
  content-type: application/json; charset=utf-8
  cross-origin-opener-policy: same-origin
  cross-origin-resource-policy: same-origin
  referrer-policy: no-referrer
  strict-transport-security: max-age=31536000; includeSubDomains
  x-content-type-options: nosniff
  x-frame-options: DENY`,
      runnable: true,
      steps: [
        'Express advertises itself with X-Powered-By and sends no protective headers by default.',
        'Fetch\'s Headers object lists names in lowercase alphabetical order, which is why the output is sorted.',
        'A JSON API never needs to load scripts or be framed, so `default-src \'none\'` is safe for it.',
      ],
    },
    {
      title: 'Building a Content-Security-Policy for an app',
      level: 'intermediate',
      language: 'javascript',
      filename: 'csp-builder.js',
      code: `function buildCsp(directives) {
  return Object.entries(directives)
    .map(([name, sources]) => [name.replace(/[A-Z]/g, (c) => \`-\${c.toLowerCase()}\`), ...sources].join(' '))
    .join('; ');
}

const config = { apiOrigin: 'https://api.tuc.dev', cdn: 'https://res.cloudinary.com' };
const appPolicy = {
  defaultSrc: ["'self'"],
  scriptSrc: ["'self'"],
  styleSrc: ["'self'", "'unsafe-inline'"],
  imgSrc: ["'self'", 'data:', config.cdn],
  connectSrc: ["'self'", config.apiOrigin],
  fontSrc: ["'self'"],
  objectSrc: ["'none'"],
  frameAncestors: ["'none'"],
  baseUri: ["'self'"],
  formAction: ["'self'"],
};
console.log(buildCsp(appPolicy).split('; ').join(';\\n'));

// which requests would this policy block?
const allowed = (directive, url) => {
  const sources = appPolicy[directive] ?? appPolicy.defaultSrc;
  const origin = new URL(url).origin;
  return sources.includes(\`'self'\`) && origin === 'https://tuc.dev' ? true : sources.includes(origin);
};
const attempts = [
  ['scriptSrc', 'https://tuc.dev/main.js'],
  ['scriptSrc', 'https://evil.example/steal.js'],
  ['connectSrc', 'https://api.tuc.dev/api/v1/courses'],
  ['connectSrc', 'https://evil.example/collect'],
  ['imgSrc', 'https://res.cloudinary.com/tuc/avatar.png'],
];
for (const [directive, url] of attempts) console.log(\`\${allowed(directive, url) ? 'allow' : 'BLOCK'} \${directive} \${url}\`);`,
      output: `default-src 'self';
script-src 'self';
style-src 'self' 'unsafe-inline';
img-src 'self' data: https://res.cloudinary.com;
connect-src 'self' https://api.tuc.dev;
font-src 'self';
object-src 'none';
frame-ancestors 'none';
base-uri 'self';
form-action 'self'
allow scriptSrc https://tuc.dev/main.js
BLOCK scriptSrc https://evil.example/steal.js
allow connectSrc https://api.tuc.dev/api/v1/courses
BLOCK connectSrc https://evil.example/collect
allow imgSrc https://res.cloudinary.com/tuc/avatar.png`,
      runnable: true,
      steps: [
        'Helmet\'s camelCase directive names map to the hyphenated CSP names, as the builder shows.',
        'Even if an attacker injects a script tag, the browser refuses to load `steal.js` or send data to `evil.example`.',
        '`\'unsafe-inline\'` for styles is a common compromise for frameworks that inject style tags; avoid it for scripts and prefer nonces instead.',
        'The allow and block decisions here are a simplified model of the browser\'s matching rules, for illustration.',
      ],
    },
    {
      title: 'Report-only rollout and HSTS only over HTTPS',
      level: 'advanced',
      language: 'javascript',
      filename: 'csp-rollout.js',
      code: `const express = require('express');

function securityHeaders({ enforce }) {
  const policy = "default-src 'self'; script-src 'self'; report-uri /csp-report";
  return (req, res, next) => {
    res.set(enforce ? 'Content-Security-Policy' : 'Content-Security-Policy-Report-Only', policy);
    if (req.secure) res.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    next();
  };
}

const reports = [];
const app = express();
app.set('trust proxy', 'loopback');
app.use(securityHeaders({ enforce: false }));
app.post('/csp-report', express.json({ type: ['application/csp-report', 'application/json'] }), (req, res) => {
  const r = req.body['csp-report'] ?? {};
  reports.push(\`\${r['violated-directive']} blocked \${r['blocked-uri']}\`);
  res.sendStatus(204);
});
app.get('/', (req, res) => res.type('html').send('<h1>TUC</h1>'));

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  let res = await fetch(\`\${base}/\`);
  console.log('http  report-only:', res.headers.get('content-security-policy-report-only'));
  console.log('http  hsts:', res.headers.get('strict-transport-security'));
  res = await fetch(\`\${base}/\`, { headers: { 'X-Forwarded-Proto': 'https' } });
  console.log('https hsts:', res.headers.get('strict-transport-security'));
  await fetch(\`\${base}/csp-report\`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/csp-report' },
    body: JSON.stringify({ 'csp-report': { 'violated-directive': 'script-src', 'blocked-uri': 'https://widgets.example/chat.js' } }),
  });
  console.log('reports:', reports);
  server.close();
});`,
      output: `http  report-only: default-src 'self'; script-src 'self'; report-uri /csp-report
http  hsts: null
https hsts: max-age=31536000; includeSubDomains
reports: [ 'script-src blocked https://widgets.example/chat.js' ]`,
      runnable: true,
      steps: [
        'Content-Security-Policy-Report-Only lets browsers report violations without blocking, so you can discover legitimate third-party scripts before enforcing.',
        'Once reports only show attacks or nothing, switch `enforce` to true.',
        'HSTS is sent only when the request arrived over HTTPS; behind a proxy, `trust proxy` lets `req.secure` read X-Forwarded-Proto.',
      ],
    },
  ],
  lineByLine: [
    { code: 'app.use(helmet()) after app.use(\'/api\', router)', note: 'Responses from earlier routes miss the headers; register helmet first.' },
    { code: 'contentSecurityPolicy: false', note: 'Disabling CSP to fix one widget removes XSS protection; add the specific source instead.' },
    { code: 'HSTS max-age=63072000; preload on a staging domain', note: 'Preload is hard to undo; use it only for domains that will always be HTTPS.' },
  ],
  realWorld: [
    'TUC\'s API sends a strict CSP and HSTS through Helmet; the Angular SSR server has its own CSP that allows the app\'s scripts and styles and the API origin in `connect-src`.',
  ],
  mistakes: [
    { mistake: 'Treating Helmet as complete security.', fix: 'Headers complement validation, auth and output encoding.' },
    { mistake: 'Copying a CSP with \'unsafe-inline\' and \'unsafe-eval\' for scripts.', fix: 'Use nonces or hashes for scripts.' },
  ],
  bestPractices: [
    'Apply helmet() before routes.',
    'Start with a strict CSP and loosen it deliberately.',
    'Check headers in production with a scanner.',
  ],
  interview: [
    { level: 'beginner', question: 'What does Helmet do?', answer: 'Helmet is Express middleware that sets protective HTTP response headers such as Content-Security-Policy, Strict-Transport-Security, X-Content-Type-Options and Referrer-Policy and removes X-Powered-By, with safe defaults that can be configured per header.' },
    { level: 'beginner', question: 'What problem does Content-Security-Policy solve?', answer: 'It limits the sources from which a page may load scripts, styles, images and connections, so even if an attacker injects markup, the browser refuses to run untrusted scripts or send data to unapproved origins, reducing XSS impact.' },
    { level: 'intermediate', question: 'What is HSTS and what are its risks?', answer: 'Strict-Transport-Security makes browsers use HTTPS only for a domain for max-age seconds, preventing downgrade attacks; misconfiguration such as preload or includeSubDomains on hosts without HTTPS can make sites unreachable for a long time.' },
    { level: 'intermediate', question: 'How do you prevent clickjacking?', answer: 'Send CSP frame-ancestors \'none\' or \'self\', or the older X-Frame-Options DENY or SAMEORIGIN header, so browsers refuse to render the page inside frames on other sites.' },
    { level: 'advanced', question: 'Why remove the X-Powered-By header?', answer: 'It reveals the framework, which helps attackers choose known exploits; removing it costs nothing, although it is minor hardening rather than real protection.' },
    { level: 'scenario', question: 'After enabling Helmet, the Angular app\'s images from a CDN stopped loading. What do you do?', answer: 'Check the browser console for the CSP violation, add the CDN origin to img-src or Cross-Origin-Resource-Policy as needed in the Helmet configuration, and keep the rest of the policy strict instead of disabling CSP.' },
    { level: 'production', question: 'How would you roll out a strict CSP on an existing production site?', answer: 'Deploy it first as Content-Security-Policy-Report-Only with a reporting endpoint, analyse the violation reports, add legitimate sources or nonces, then switch to the enforcing header and keep monitoring reports.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Headers', task: 'Add helmet() to your API and compare headers before and after with curl -I.', expected: 'Differences listed.' },
    { level: 'intermediate', title: 'CSP', task: 'Write a CSP for the Angular app allowing only your API and CDN.', expected: 'No console violations.' },
    { level: 'advanced', title: 'Rollout', task: 'Run a report-only CSP and collect violation reports.', expected: 'Reports logged.' },
  ],
  quiz: [
    { question: 'Which header blocks injected third-party scripts?', options: ['Referrer-Policy', 'Content-Security-Policy', 'X-Powered-By'], answer: 1, explanation: 'CSP controls allowed script sources.' },
    { question: 'When should HSTS be sent?', options: ['On every HTTP response', 'Only on HTTPS responses', 'Never in production'], answer: 1, explanation: 'Browsers ignore HSTS over plain HTTP, and it is meaningful only on secure connections.' },
    { question: 'What does X-Content-Type-Options: nosniff prevent?', options: ['Clickjacking', 'Browsers guessing content types', 'CORS errors'], answer: 1, explanation: 'It stops MIME sniffing.' },
  ],
  diagrams: [],
};
