import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'html',
  topicId: 'html-best-practices',
  title: 'HTML Best Practices',
  level: 'advanced',
  minutes: 35,
  summary: 'A working standard for production HTML: valid structure, fast loading, accessible controls, safe embedding, and automated checks that keep it that way.',

  definition: [
    'HTML best practices are the habits that keep markup correct, quick, accessible and safe as a project grows.',
    'They cover four areas: valid semantic structure, loading performance, accessibility, and security through attributes and headers such as Content Security Policy.',
  ],
  why: [
    'Browsers never refuse bad HTML. They repair it silently, so mistakes stay hidden until a layout breaks, a form loses data or a screen reader user gives up.',
    'A written standard with automated checks removes these points from code review, leaving time for design and logic.',
  ],
  internals: [
    'Validation compares your markup with the content models in the standard. It finds problems that browsers hide, such as duplicate ids, wrong nesting and missing attributes.',
    'A Content Security Policy is a response header that lists which sources may provide scripts, styles, frames and other resources. If an attacker manages to inject a `<script>`, the browser refuses to run it because it does not match the policy.',
    'Scripts are allowed by nonce or hash. A nonce is a random value created for every response and repeated on each trusted script tag. A hash matches the exact content of an inline script, which suits static pages.',
    'Subresource Integrity protects files from other servers. The `integrity` attribute contains a hash, and the browser rejects the file if the content differs.',
  ],
  syntax: [
    {
      title: 'A page that follows the standard',
      level: 'beginner',
      language: 'html',
      code: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Orders · TUC Shop</title>
    <link rel="stylesheet" href="/app.css" />
    <script src="/app.js" defer></script>
  </head>
  <body>
    <a class="skip-link" href="#main">Skip to main content</a>
    <header><nav aria-label="Primary"><a href="/orders">Orders</a></nav></header>
    <main id="main">
      <h1>Orders</h1>
      <img src="/img/empty-box.svg" alt="" width="200" height="160" />
      <p>You have no orders yet.</p>
    </main>
    <footer><p>© 2026 TUC Shop</p></footer>
  </body>
</html>`,
    },
  ],
  examples: [
    {
      title: 'Reviewing a snippet',
      level: 'beginner',
      language: 'html',
      filename: 'review.html',
      code: `<!-- Submitted -->
<div class="title">Contact</div>
<img src="/team.jpg">
<input placeholder="Email">
<a href="javascript:void(0)" onclick="send()">Send</a>
<a href="https://partner.example.com/" target="_blank">here</a>

<!-- After review -->
<h2>Contact</h2>
<img src="/team.jpg" alt="Our support team at the Pune office" width="800" height="450" loading="lazy">
<form action="/contact" method="post">
  <label for="email">Email</label>
  <input id="email" name="email" type="email" autocomplete="email" required>
  <button type="submit">Send</button>
</form>
<a href="https://partner.example.com/">Visit our partner</a>`,
      output: `Found: no heading, missing alt and size, no label or name, a link used as a button,
inline JavaScript, unclear link text`,
      steps: [
        'The title was only styled to look like a heading, so it was missing from the page outline.',
        'The image lacked a text alternative, and its missing size caused a layout shift.',
        'The field had no label and no `name`, so its value could never be submitted.',
        '"Send" performs an action, so it is a button in a form, which also supports the Enter key.',
        'Removing the inline handler allows a strict Content Security Policy.',
      ],
    },
    {
      title: 'A small markup checker',
      level: 'intermediate',
      language: 'javascript',
      filename: 'lint-html.mjs',
      code: `// Teaching example. Use a real parser-based tool such as html-validate in projects.
const rules = [
  ['img needs alt', /<img(?![^>]*\\balt=)[^>]*>/g],
  ['img needs width and height', /<img(?!(?=[^>]*\\bwidth=)(?=[^>]*\\bheight=))[^>]*>/g],
  ['no inline event handlers', /<[^>]+\\son\\w+=/g],
  ['no positive tabindex', /tabindex="[1-9]/g],
];

function lint(html) {
  const problems = [];
  for (const [message, pattern] of rules) {
    for (const match of html.matchAll(pattern)) {
      const line = html.slice(0, match.index).split('\\n').length;
      problems.push({ line, message });
    }
  }
  const ids = [...html.matchAll(/\\sid="([^"]+)"/g)].map((m) => m[1]);
  for (const id of new Set(ids.filter((id, i) => ids.indexOf(id) !== i))) {
    problems.push({ line: 0, message: 'duplicate id "' + id + '"' });
  }
  return problems.sort((a, b) => a.line - b.line);
}

const page = [
  '<main id="main">',
  '  <img src="a.jpg">',
  '  <button onclick="save()" tabindex="3">Save</button>',
  '  <img src="b.jpg" alt="" width="10" height="10">',
  '  <p id="main">Text</p>',
  '</main>',
].join('\\n');

for (const p of lint(page)) console.log((p.line || 'page') + ': ' + p.message);`,
      output: `page: duplicate id "main"
2: img needs alt
2: img needs width and height
3: no inline event handlers
3: no positive tabindex`,
      runnable: true,
      steps: [
        'Each rule is a message with a pattern that finds violations.',
        'The line number comes from counting line breaks before the match.',
        'Ids are collected and compared, because uniqueness concerns the whole page.',
        'The image in line 4 passes: an empty `alt` is correct for decoration.',
        'Regular expressions cannot truly parse HTML. An attribute value that contains `>` would confuse this script, which is why real tools use a parser.',
      ],
    },
    {
      title: 'A Content Security Policy with a nonce',
      level: 'advanced',
      language: 'javascript',
      filename: 'csp.mjs',
      code: `import { randomBytes } from 'node:crypto';
import { createServer } from 'node:http';

const server = createServer((req, res) => {
  const nonce = randomBytes(16).toString('base64'); // new for every response
  res.setHeader(
    'Content-Security-Policy',
    [
      "default-src 'self'",
      "script-src 'nonce-" + nonce + "'",
      "object-src 'none'",
      "base-uri 'none'",
      "frame-ancestors 'none'",
    ].join('; '),
  );
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.end(
    '<!doctype html><html lang="en"><title>CSP</title>' +
      '<script nonce="' + nonce + '">console.log("trusted");</script>' +
      '<script>console.log("injected");</script></html>',
  );
});

server.listen(0, async () => {
  const url = 'http://localhost:' + server.address().port;
  const nonceOf = async () => (await fetch(url)).headers.get('content-security-policy').match(/nonce-([^']+)/)[1];
  const [first, second] = [await nonceOf(), await nonceOf()];
  console.log('nonce length:', first.length, '| different each time:', first !== second);

  const html = await (await fetch(url)).text();
  for (const [, attributes, code] of html.matchAll(/<script([^>]*)>(.*?)<\\/script>/g)) {
    console.log(attributes.includes('nonce=') ? 'runs   ' : 'blocked', code);
  }
  server.close();
});`,
      output: `nonce length: 24 | different each time: true
runs    console.log("trusted");
blocked console.log("injected");`,
      runnable: true,
      steps: [
        'Each response gets a new random nonce, which an attacker cannot guess.',
        'The header lists the nonce, and trusted script tags carry the same value.',
        'An injected script has no valid nonce, so a browser refuses to run it and reports the violation in the console. The script here only prints what a browser would decide.',
        '`base-uri \'none\'` stops an injected `<base>` from redirecting relative script addresses.',
        'A page cached by a CDN would repeat its nonce, so use hashes for static pages.',
      ],
    },
  ],
  lineByLine: [
    { code: "script-src 'nonce-…'", note: 'Only scripts with this nonce run. Inline handlers such as `onclick` are blocked.' },
    { code: "object-src 'none'", note: 'Blocks old plugin content.' },
    { code: 'X-Content-Type-Options: nosniff', note: 'The browser must trust the declared content type.' },
    { code: '<a class="skip-link" href="#main">', note: 'The first focusable element, hidden until it receives focus.' },
  ],
  realWorld: [
    'Angular supports CSP through the `ngCspNonce` attribute on the root element or the `CSP_NONCE` token, so its generated styles are allowed.',
    'Teams first send `Content-Security-Policy-Report-Only`, collect violation reports for some weeks, and then enforce the policy.',
    'Pull request pipelines usually run a formatter, an HTML linter and axe, so reviewers do not need to look for these problems.',
  ],
  mistakes: [
    { mistake: 'Believing that a page is right because it looks right.', fix: 'Validate it. The browser hides errors by repairing them.' },
    { mistake: 'Adding `unsafe-inline` to `script-src` to silence CSP errors.', fix: 'Move the code to files, or use nonces or hashes. `unsafe-inline` removes most of the protection.' },
    { mistake: 'Loading a library from a CDN without `integrity`.', fix: 'Add the hash and `crossorigin="anonymous"`, or bundle the library yourself.' },
    { mistake: 'Nesting many `<div>` elements for layout.', fix: 'Use Grid or Flexbox on the semantic parent.' },
    { mistake: 'Treating accessibility and speed as a final phase.', fix: 'Check both in every pull request. Late fixes cost much more.' },
  ],
  bestPractices: [
    'Structure: valid markup, one `<h1>`, landmarks, unique ids.',
    'Speed: dimensions on images, `defer` on scripts, lazy loading below the first screen.',
    'Accessibility: labels, visible focus, sufficient contrast, keyboard support.',
    'Security: CSP, sandboxed frames, integrity hashes, escaped output.',
    'Automation: formatter, linter and axe in CI, with a short manual check for new screens.',
  ],
  interview: [
    { level: 'beginner', question: 'Which HTML best practices do you follow?', answer: 'I use semantic elements and a logical heading order, label every form field, add alt text and dimensions to images, keep ids unique, and load scripts with `defer`. I separate styling and behaviour from the markup and check pages with a validator and axe.' },
    { level: 'beginner', question: 'Why should you validate HTML if browsers accept errors?', answer: 'Browsers repair invalid markup silently, and the resulting DOM can differ from what you wrote. This can cause broken layouts, form bugs and accessibility failures that are hard to trace. A validator shows the mistake at its source.' },
    { level: 'intermediate', question: 'What is a Content Security Policy?', answer: 'It is a response header that tells the browser which sources may supply scripts, styles, images and frames. It limits the damage of cross-site scripting, because injected scripts that do not match the policy are not run. It is a second layer, so output must still be escaped.' },
    { level: 'intermediate', question: 'What does Subresource Integrity protect against?', answer: 'It protects against a file on another server being changed, for example when a CDN is compromised. The `integrity` attribute holds a hash of the expected file, and the browser refuses to use anything that does not match. It needs a fixed version, as an auto-updating file would change the hash.' },
    { level: 'advanced', question: 'When do you use nonces and when hashes in a CSP?', answer: 'Use nonces when a server creates each response, since the value must be random and used once. Use hashes for static or CDN-cached pages, where a nonce would repeat and become guessable. A hash changes with every edit of the script, so the build should generate it. `strict-dynamic` lets trusted scripts load others, which suits both approaches.' },
    { level: 'scenario', question: 'You inherit a site with thousands of validation and accessibility errors. Where do you start?', answer: 'Group the errors by cause, because a few shared templates usually produce most of them. Fix those first, ordered by effect on users: missing form labels, keyboard traps, then contrast. Record the current number as a baseline in CI and fail only when it rises. Reduce it in small steps alongside normal work, and test main flows before and after so nothing breaks.' },
    { level: 'production', question: 'How do you introduce a strict CSP on a running site?', answer: 'List the scripts and third parties in use, and move inline handlers into files. Send a nonce-based policy as `Content-Security-Policy-Report-Only` with a reporting endpoint. Filter out noise from browser extensions, and fix real violations until the reports settle. Then enforce it gradually, starting with low-risk pages, with a quick way back. Keep reporting on, and require review for each new third-party script.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Review your own page', task: 'Check one of your pages against the five points in the best practices list.', expected: 'A list of findings with fixes, and a page that validates.' },
    { level: 'intermediate', title: 'Checks in CI', task: 'Add html-validate or an equivalent linter to a project and run it on every pull request.', expected: 'A pull request with a missing `alt` fails with a clear message.' },
    { level: 'advanced', title: 'Enforce a policy', task: 'Add a nonce-based CSP to an Express app that has at least one inline script and one CDN library.', expected: 'The app works without `unsafe-inline`, and an injected script is blocked.' },
  ],
  quiz: [
    { question: 'What does the integrity attribute do?', options: ['Encrypts the file', 'Rejects the file if its hash differs', 'Caches the file', 'Checks the HTML syntax'], answer: 1, explanation: 'The browser compares the hash of the downloaded file with the attribute before using it.' },
    { question: 'Why must a CSP nonce change with every response?', options: ['To improve caching', 'So an attacker cannot reuse a known value', 'Browsers delete it', 'It contains the date'], answer: 1, explanation: 'A predictable nonce could simply be added to an injected script.' },
    { question: 'Which CSP setting removes most protection against injected scripts?', options: ["object-src 'none'", "base-uri 'none'", "script-src 'unsafe-inline'", "default-src 'self'"], answer: 2, explanation: 'It allows any inline script, which is exactly what a typical injection adds.' },
  ],
  diagrams: [],
};
