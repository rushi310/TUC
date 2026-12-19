import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'javascript',
  topicId: 'security-fundamentals',
  title: 'JavaScript Security Fundamentals',
  level: 'advanced',
  minutes: 40,
  summary: 'How pages are attacked through foreign input, foreign sites and foreign packages, and which defences belong together.',

  definition: [
    'Security in the front end means that foreign data never becomes code, that requests come from your own page, and that no secrets are in the browser.',
    'The most important rule: everything in the browser can be read and changed by the user. The server decides what is allowed.',
  ],
  why: [
    'A single unsafe `innerHTML` can let an attacker act in the name of every visitor.',
    'Most of an app\'s code comes from packages by strangers. This code has the same rights as yours.',
  ],
  internals: [
    'Cross-site scripting (XSS) means that foreign text is executed as code. Stored: it comes from the database. Reflected: from the request. DOM-based: JavaScript takes it from the URL, for example, and puts it into the page.',
    'The right protection depends on the place: text needs other escaping than an attribute, a URL or a script. Frameworks do this automatically as long as you do not bypass them.',
    'Cross-site request forgery (CSRF): a foreign page triggers a request, and the browser adds the cookies. `SameSite` cookies, checking `Origin` and tokens protect against it.',
    'A Content Security Policy (CSP) is a header that says which scripts may run. It limits the damage if something slips through.',
    'The same-origin policy prevents foreign pages from reading your data. CORS loosens it deliberately and is no protection for the server.',
    'Supply chain: harmful packages, hijacked accounts and names similar to known packages. A lock file, few dependencies and checks reduce the risk.',
  ],
  syntax: [
    {
      title: 'Unsafe and safe',
      level: 'beginner',
      language: 'javascript',
      code: `const input = new URLSearchParams(location.search).get('name') ?? '';
const box = document.querySelector('#box');

// box.innerHTML = input;                      // ✗ executes foreign code
box.textContent = input;                       // ✓ stays text

// link.href = input;                          // ✗ javascript:… is possible
function safeUrl(value) {
  const url = URL.parse(value, location.origin);
  return url && ['http:', 'https:'].includes(url.protocol) ? url.href : '#';
}

// eval(input); new Function(input); setTimeout('text');   // ✗ never

addEventListener('message', (event) => {
  if (event.origin !== 'https://pay.example') return;      // ✓ check the sender
});

// HTTP headers:
// Content-Security-Policy: default-src 'self'; script-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'
// X-Content-Type-Options: nosniff
// Strict-Transport-Security: max-age=31536000; includeSubDomains`,
    },
  ],
  examples: [
    {
      title: 'Seeing and preventing cross-site scripting',
      level: 'beginner',
      language: 'html',
      filename: 'xss.html',
      code: `<div id="unsafe"></div>
<div id="safe"></div>

<script>
  // A comment that an attacker has saved
  const comment = '<img src="x" alt="" onerror="stolen()">Nice course!';
  let attacks = 0;
  function stolen() { attacks++; }

  document.getElementById('unsafe').innerHTML = comment;
  document.getElementById('safe').textContent = comment;

  setTimeout(() => {
    console.log('code was executed:', attacks, 'time');
    console.log('images in the safe box:', document.querySelectorAll('#safe img').length);
    console.log('text in the safe box:', document.getElementById('safe').textContent.slice(0, 12) + '…');
  }, 300);
</script>`,
      output: `code was executed: 1 time
images in the safe box: 0
text in the safe box: <img src="x"…`,
      steps: [
        'The comment contains an image that does not exist. Its error handler is foreign code.',
        'With `innerHTML`, it is executed. A real attack would now read data or send requests in the name of the user.',
        '`<script>` tags inserted with `innerHTML` do not run. This is no protection, as you can see.',
        'With `textContent`, the same comment is harmless text.',
      ],
    },
    {
      title: 'Checking addresses and inputs',
      level: 'intermediate',
      language: 'javascript',
      filename: 'validate.js',
      code: `const ORIGIN = 'https://shop.example';

// For links that users enter
function safeLink(value) {
  const url = URL.parse(value, ORIGIN);
  return url && ['http:', 'https:', 'mailto:'].includes(url.protocol) ? url.href : null;
}
for (const value of ['https://a.example/x', 'javascript:alert(1)', ' JaVaScRiPt:alert(1)', '/courses', 'data:text/html,x']) {
  console.log(JSON.stringify(value), '→', safeLink(value));
}

// For redirects after login: only to your own site
function safeRedirect(value) {
  const url = URL.parse(value, ORIGIN);
  return url?.origin === ORIGIN ? url.pathname + url.search : '/';
}
for (const value of ['/profile?tab=1', 'https://evil.example', '//evil.example', '/\\\\evil.example', 'https://shop.example.evil.example']) {
  console.log(value, '→', safeRedirect(value));
}`,
      output: `"https://a.example/x" → https://a.example/x
"javascript:alert(1)" → null
" JaVaScRiPt:alert(1)" → null
"/courses" → https://shop.example/courses
"data:text/html,x" → null
/profile?tab=1 → /profile?tab=1
https://evil.example → /
//evil.example → /
/\\evil.example → /
https://shop.example.evil.example → /`,
      runnable: true,
      steps: [
        '`URL.parse` reads the address like the browser does. Your own checks with `startsWith` or regular expressions are nearly always incomplete.',
        'Only certain protocols are allowed. A list of what is allowed is safer than a list of what is forbidden.',
        'An open redirect helps phishing: the link begins with your domain but leads elsewhere.',
        '`//evil.example` and `/\\evil.example` look like paths, but lead to another site. The comparison of the origin recognises this.',
      ],
    },
    {
      title: 'Several lines of defence on the server',
      level: 'advanced',
      language: 'javascript',
      filename: 'server.mjs',
      code: `import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapeHtml = (text) => String(text).replace(/[&<>"']/g, (c) => ESCAPES[c]);
// Data inside a script block: "<" must not end the block
const toScriptJson = (value) => JSON.stringify(value).replace(/</g, '\\\\u003c');

const server = createServer((req, res) => {
  const origin = 'http://' + req.headers.host;
  const url = new URL(req.url, origin);

  if (req.method !== 'GET') {
    const from = req.headers.origin;
    if (from !== origin) return res.writeHead(403).end('foreign origin');
    return res.end('changed');
  }

  const nonce = randomBytes(16).toString('base64');
  res.writeHead(200, {
    'Content-Type': 'text/html; charset=utf-8',
    'Content-Security-Policy':
      \`default-src 'self'; script-src 'nonce-\${nonce}'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'\`,
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
  });
  const q = url.searchParams.get('q') ?? '';
  res.end(\`<p>Results for \${escapeHtml(q)}</p><script nonce="\${nonce}">const data = \${toScriptJson({ q })};</script>\`);
}).listen(0);
await new Promise((resolve) => server.once('listening', resolve));
const base = 'http://localhost:' + server.address().port;

const attack = '</script><script>alert(1)</script>';
const page = await fetch(base + '/?q=' + encodeURIComponent(attack));
const html = await page.text();
console.log(html.split('<script')[0]);
console.log('script blocks:', html.match(/<script/g).length);
console.log(page.headers.get('content-security-policy').replace(/nonce-[^']+/, 'nonce-…').slice(0, 52));

const post = (origin) => fetch(base + '/email', { method: 'POST', headers: { origin } }).then((r) => r.text());
console.log(await post(base), '|', await post('https://evil.example'));
server.close();`,
      output: `<p>Results for &lt;/script&gt;&lt;script&gt;alert(1)&lt;/script&gt;</p>
script blocks: 1
default-src 'self'; script-src 'nonce-…'; object-src
changed | foreign origin`,
      runnable: true,
      steps: [
        'First line: the text is escaped for its place, once for HTML and once for a script block.',
        'Second line: the CSP allows only scripts with the random nonce of this response. An injected script would not have it.',
        'A change request is accepted only from your own origin. This protects against CSRF, in addition to `SameSite` cookies.',
        'Each measure can fail. Together they are strong. This is called defence in depth.',
        'In Express projects, use `helmet` for the headers and a template engine that escapes automatically.',
      ],
    },
  ],
  lineByLine: [
    { code: 'box.textContent = input', note: 'The simplest protection against XSS.' },
    { code: 'URL.parse(value, base)', note: 'Returns `null` for invalid addresses instead of an error.' },
    { code: "script-src 'nonce-…'", note: 'Only scripts with this random value may run.' },
    { code: 'event.origin !== …', note: 'Compulsory for each `message` listener.' },
  ],
  realWorld: [
    'Angular escapes values in templates and cleans `[innerHTML]`. Functions such as `bypassSecurityTrustHtml` switch this off, so look for them in reviews.',
    'The OWASP Top 10 and the OWASP Cheat Sheets are the best known collections of risks and countermeasures.',
    '`npm audit` reports known holes, and Dependabot or Renovate suggests updates.',
  ],
  mistakes: [
    { mistake: 'Checking rights only in the front end.', fix: 'Hidden buttons protect nothing. Check each request on the server.' },
    { mistake: 'API keys in the JavaScript bundle.', fix: 'They are public. Use your own server as a go-between.' },
    { mistake: 'Filtering input with your own regular expressions.', fix: 'Escape on output, and clean HTML with DOMPurify.' },
    { mistake: 'A CSP with `unsafe-inline` for scripts.', fix: 'It then hardly protects against XSS. Use nonces or hashes.' },
    { mistake: 'Including scripts from foreign servers without control.', fix: 'Host them yourself, or use `integrity`.' },
  ],
  bestPractices: [
    'Treat everything from outside as text.',
    'Use the protection of the framework and do not go around it.',
    'Keep login data in HttpOnly cookies.',
    'Set security headers and test them.',
    'Keep dependencies few and up to date, and install with `npm ci`.',
    'No single measure makes an application completely secure. Plan also for detection and reaction.',
  ],
  interview: [
    { level: 'beginner', question: 'What is cross-site scripting (XSS)?', answer: 'An attack in which foreign code runs in the page of a trustworthy site, because input is inserted as HTML without protection. The code can do everything the user can do. Protection: insert text with `textContent`, use the automatic escaping of frameworks, clean HTML and set a Content Security Policy.' },
    { level: 'beginner', question: 'Why must input be checked on the server, even if the form already checks it?', answer: 'Checks in the browser help the user but can be bypassed: anyone can send requests directly, for example with curl. Only the server can enforce rules. It must check type, length, range and permission for each request.' },
    { level: 'intermediate', question: 'What is the difference between XSS and CSRF?', answer: 'With XSS, foreign code runs inside your page and can also read data. With CSRF, a foreign page makes the browser send a request to your site, to which cookies are added. It cannot read the answer but can trigger an action. Against XSS, escaping and CSP help, and against CSRF, `SameSite`, origin checks and tokens. XSS bypasses every CSRF protection.' },
    { level: 'intermediate', question: 'How does a Content Security Policy limit the damage of XSS?', answer: 'An HTTP header that says from which sources a page may load and execute scripts, styles, images and more. With nonces or hashes only known scripts run, so injected ones are blocked. It is a second line of defence, not a replacement for escaping. With `Content-Security-Policy-Report-Only` you can test it first.' },
    { level: 'advanced', question: 'What is DOM-based XSS, and how do Trusted Types help?', answer: 'The hole is completely in the front end: a script takes data from a source such as `location.hash` and passes it to a dangerous place such as `innerHTML`, `eval` or `script.src`. The server sees nothing of it. With `require-trusted-types-for \'script\'` in the CSP, such places accept only objects created by a defined policy, and strings cause an error. So the few places that create HTML can be reviewed.' },
    { level: 'scenario', question: 'A security test reports that comments with HTML can execute scripts. What do you do, and in which order?', answer: 'First close the hole: display as text, or clean with DOMPurify at output. Check whether it has been used: search stored comments for suspicious content, and clean them. End sessions if tokens could have been read. Look for the same pattern elsewhere, such as `innerHTML` and `bypassSecurityTrust`. Add a test with attack strings and a CSP. Inform those affected if data has been lost, and record how it happened.' },
    { level: 'production', question: 'How do you protect a project against harmful npm packages?', answer: 'Keep dependencies few, and check new ones: maintenance, downloads, exact name. Commit the lock file and install in CI with `npm ci`. Do not take versions that are only hours old, since harmful ones are often discovered quickly. Restrict install scripts with `--ignore-scripts` where possible. Give the build only the secrets it needs, with short-lived tokens. Scan automatically, create a list of components (SBOM), and have a plan for exchanging secrets in an emergency.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Find the holes', task: 'Find five unsafe places in a given page with comments and links.', expected: 'For each, the attack, and the correction.' },
    { level: 'intermediate', title: 'Introduce a CSP', task: 'Give a small page a strict CSP without `unsafe-inline`.', expected: 'The page works, and an injected script is blocked.' },
    { level: 'advanced', title: 'Threat model', task: 'Create a table for a notes app with attackers, goals, ways and countermeasures.', expected: 'At least ten rows, and the remaining risks are named honestly.' },
  ],
  quiz: [
    { question: 'Which line is safe with foreign text?', options: ['el.innerHTML = t', 'el.textContent = t', 'eval(t)', 'el.outerHTML = t'], answer: 1, explanation: 'textContent never interprets the text as HTML.' },
    { question: 'Where must permissions be checked?', options: ['In the router', 'In the button', 'On the server', 'In the CSS'], answer: 2, explanation: 'Everything in the browser can be changed by the user.' },
    { question: 'What does CORS protect?', options: ['The API from all requests', 'Data from being read by foreign pages in the browser', 'Against XSS', 'Passwords'], answer: 1, explanation: 'Programs outside the browser are not affected by CORS.' },
  ],
  diagrams: ['jwt-auth'],
};
