import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'nodejs',
  topicId: 'url',
  title: 'url',
  level: 'beginner',
  minutes: 10,
  summary: 'Working with URLs in Node.js: the WHATWG URL class, reading protocol, host, pathname and query parameters, URLSearchParams for building and parsing queries, resolving relative URLs, file URLs with fileURLToPath, and validating user-supplied URLs.',

  definition: [
    'The global `URL` class parses and builds URLs according to the WHATWG standard used by browsers, and `URLSearchParams` manages query strings.',
  ],
  why: [
    'APIs read query parameters, build redirect and callback URLs and call other services; hand-built URL strings cause encoding bugs, open redirects and SSRF vulnerabilities.',
  ],
  internals: [
    '`new URL(input, base)` parses; invalid input throws, and `URL.canParse()` checks without throwing.',
    'Properties: `protocol`, `hostname`, `port`, `pathname`, `search`, `searchParams`, `hash`, `origin`.',
    '`URLSearchParams` handles encoding: `get`, `getAll`, `set`, `append`, `toString`.',
    '`url.fileURLToPath(import.meta.url)` converts module URLs to paths; `pathToFileURL` does the reverse.',
    'The legacy `url.parse()` is deprecated; use `URL`.',
  ],
  syntax: [
    {
      title: 'Parse a URL',
      level: 'beginner',
      language: 'javascript',
      code: `const u = new URL('https://tuc.dev/courses?level=beginner');
console.log(u.hostname, u.searchParams.get('level'));`,
    },
  ],
  examples: [
    {
      title: 'Reading URL parts',
      level: 'beginner',
      language: 'javascript',
      filename: 'parts.js',
      code: `const u = new URL('https://student:pw@api.tuc.dev:8443/v1/courses/node?level=beginner&tag=js&tag=api#reviews');

console.log(u.protocol);
console.log(u.hostname, u.port);
console.log(u.pathname);
console.log(u.searchParams.get('level'));
console.log(u.searchParams.getAll('tag'));
console.log(u.hash);
console.log(u.origin);
console.log(URL.canParse('not a url'), URL.canParse('/relative', 'https://tuc.dev'));`,
      output: `https:
api.tuc.dev 8443
/v1/courses/node
beginner
[ 'js', 'api' ]
#reviews
https://api.tuc.dev:8443
false true`,
      runnable: true,
      steps: [
        'Each part of the URL is available as a property.',
        '`getAll` returns every value of a repeated parameter.',
        '`canParse` validates without throwing; relative URLs need a base.',
      ],
    },
    {
      title: 'Building URLs safely',
      level: 'intermediate',
      language: 'javascript',
      filename: 'build.js',
      code: `const base = 'https://api.tuc.dev';

const url = new URL('/v1/search', base);
url.searchParams.set('q', 'C++ & Java basics');
url.searchParams.set('page', 2);
url.searchParams.append('tag', 'oop');
console.log(url.href);

const params = new URLSearchParams('sort=name&dir=asc');
params.delete('dir');
params.set('limit', '20');
console.log(params.toString());

console.log(new URL('../images/logo.png', 'https://tuc.dev/courses/node/').href);
console.log(Object.fromEntries(new URLSearchParams('a=1&b=two')));`,
      output: `https://api.tuc.dev/v1/search?q=C%2B%2B+%26+Java+basics&page=2&tag=oop
sort=name&limit=20
https://tuc.dev/courses/images/logo.png
{ a: '1', b: 'two' }`,
      runnable: true,
      steps: [
        '`searchParams` encodes `+`, `&` and spaces correctly; concatenating would break the query.',
        'Relative URLs resolve against a base just like links in a browser.',
        '`Object.fromEntries` turns parameters into a plain object.',
      ],
    },
    {
      title: 'Preventing open redirects and SSRF',
      level: 'advanced',
      language: 'javascript',
      filename: 'validate.js',
      code: `const APP_ORIGIN = 'https://tuc.dev';

function safeReturnTo(value) {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//')) return '/';
  const u = new URL(value, APP_ORIGIN);
  return u.origin === APP_ORIGIN ? u.pathname + u.search : '/';
}

const ALLOWED_HOSTS = new Set(['images.tuc.dev', 'cdn.tuc.dev']);
function safeFetchUrl(value) {
  if (!URL.canParse(value)) return null;
  const u = new URL(value);
  if (u.protocol !== 'https:' || !ALLOWED_HOSTS.has(u.hostname) || u.username || u.password) return null;
  return u.href;
}

for (const r of ['/dashboard?tab=2', '//evil.com', 'https://evil.com', '/\\\\evil.com', 'javascript:alert(1)']) {
  console.log('returnTo', JSON.stringify(r), '->', safeReturnTo(r));
}
for (const f of ['https://images.tuc.dev/a.png', 'http://images.tuc.dev/a.png', 'https://169.254.169.254/latest', 'https://images.tuc.dev@evil.com/x']) {
  console.log('fetch', f, '->', safeFetchUrl(f));
}`,
      output: `returnTo "/dashboard?tab=2" -> /dashboard?tab=2
returnTo "//evil.com" -> /
returnTo "https://evil.com" -> /
returnTo "/\\\\evil.com" -> /
returnTo "javascript:alert(1)" -> /
fetch https://images.tuc.dev/a.png -> https://images.tuc.dev/a.png
fetch http://images.tuc.dev/a.png -> null
fetch https://169.254.169.254/latest -> null
fetch https://images.tuc.dev@evil.com/x -> null`,
      runnable: true,
      steps: [
        'Return URLs must be same-origin paths; `//evil.com` and `/\\evil.com` are treated as other hosts by browsers.',
        'Server-side fetches use an allowlist of hosts and require HTTPS, blocking the cloud metadata address.',
        'The URL parser reveals that `images.tuc.dev@evil.com` actually points to `evil.com`.',
      ],
    },
  ],
  lineByLine: [
    { code: 'fetch(`https://api.test/search?q=${userInput}`)', note: 'Unencoded input breaks or injects parameters; use searchParams.' },
    { code: 'res.redirect(req.query.returnTo)', note: 'Open redirect to any site.' },
  ],
  realWorld: [
    'A login page accepts a `returnTo` parameter; the server allows only same-origin relative paths to prevent open redirects.',
  ],
  mistakes: [
    { mistake: 'Using url.parse.', fix: 'It is deprecated and inconsistent; use URL.' },
    { mistake: 'Checking a URL with startsWith(\'https://tuc.dev\').', fix: 'https://tuc.dev.evil.com passes; compare origin.' },
  ],
  bestPractices: [
    'Build query strings with `URLSearchParams`, never string concatenation.',
    'Validate the protocol and host of user-supplied URLs.',
    'Use `URL.canParse` for validation without try/catch.',
  ],
  interview: [
    { level: 'beginner', question: 'How do you parse a URL in modern Node.js?', answer: 'Use the global WHATWG `URL` class, `new URL(input, base)`, which validates input and exposes protocol, host, pathname, searchParams and other parts.' },
    { level: 'beginner', question: 'What does URLSearchParams provide?', answer: 'A safe API to read and modify query strings with `get`, `getAll`, `set`, `append` and `delete`, handling percent-encoding automatically when converted to a string.' },
    { level: 'intermediate', question: 'How do you get the file path of the current ES module?', answer: 'Convert `import.meta.url` with `fileURLToPath` from `node:url`, or use `import.meta.filename` and `import.meta.dirname` in recent Node versions.' },
    { level: 'intermediate', question: 'Why is `url.parse()` discouraged?', answer: 'It is a legacy, non-standard parser that is deprecated and can interpret malformed URLs differently from browsers, which has led to security bugs; the WHATWG URL class is the standard.' },
    { level: 'advanced', question: 'What is an open redirect and how do you prevent it?', answer: 'A redirect to an attacker-controlled URL taken from user input, used in phishing; allow only same-origin relative paths or an allowlist of destinations and compare parsed origins.' },
    { level: 'scenario', question: 'An image proxy endpoint fetches any URL the user provides. A pentest reads cloud credentials through it. How do you fix it?', answer: 'That is SSRF: allowlist hosts and protocols, resolve DNS and block private and link-local addresses, disable redirects or revalidate them, and run the fetcher without access to metadata endpoints.' },
    { level: 'production', question: 'How would you compare two URLs for equality reliably?', answer: 'Parse both with `URL`, which normalises case of scheme and host, default ports and encoding, then compare `href` or the specific parts that matter, such as origin and pathname.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Parts', task: 'Print each part of five URLs.', expected: 'Repeated params use getAll.' },
    { level: 'intermediate', title: 'Build', task: 'Build a search URL from user input with searchParams.', expected: 'Special characters are encoded.' },
    { level: 'advanced', title: 'Guard', task: 'Implement safeReturnTo and test ten attack strings.', expected: 'All unsafe ones return /.' },
  ],
  quiz: [
    { question: 'Which class parses URLs in modern Node?', options: ['url.parse', 'URL', 'QueryString'], answer: 1, explanation: 'Modern Node uses the WHATWG `URL` class, the same API as browsers; `url.parse` is legacy.' },
    { question: 'How is a space encoded by URLSearchParams?', options: ['%20', '+', '_'], answer: 1, explanation: 'Form encoding uses +.' },
    { question: 'What does //evil.com as a redirect target do?', options: ['Stays on site', 'Goes to evil.com', 'Errors'], answer: 1, explanation: 'Protocol-relative URL.' },
  ],
  diagrams: [],
};
