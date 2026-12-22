import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'expressjs',
  topicId: 'cookies',
  title: 'Cookies in Express',
  level: 'intermediate',
  minutes: 15,
  summary: 'Working with HTTP cookies in Express 5: setting cookies with res.cookie, reading them from the Cookie header, the HttpOnly, Secure, SameSite, Path, Domain, Max-Age and Partitioned attributes, the __Host- prefix, clearing cookies correctly, signing values with HMAC, and protecting cookie-authenticated endpoints from CSRF.',

  definition: [
    'A cookie is a small name-value pair that a server sets with the Set-Cookie response header and that the browser sends back automatically in the Cookie header on matching requests, according to the cookie\'s attributes.',
  ],
  why: [
    'Refresh tokens, sessions and preferences rely on cookies; getting the attributes wrong leads to stolen sessions through XSS, cross-site request forgery, or cookies that silently never clear.',
  ],
  internals: [
    '`res.cookie(name, value, options)` appends a Set-Cookie header; `maxAge` is given in milliseconds and becomes both Max-Age (seconds) and Expires.',
    'Express does not parse incoming cookies by itself; use the `cookie-parser` package (`req.cookies`, `req.signedCookies`) or parse `req.get(\'Cookie\')`.',
    '`HttpOnly` hides the cookie from JavaScript; `Secure` sends it only over HTTPS; `SameSite=Strict` or `Lax` stops most cross-site sending, while `None` requires Secure.',
    '`Path` and `Domain` limit where the cookie is sent; a name starting with `__Host-` must be Secure, have Path=/ and no Domain, which prevents subdomains from overwriting it.',
    'To delete a cookie, send it again with an expiry in the past and the same name, path and domain; `res.clearCookie(name, options)` does this.',
    'Cookies are sent automatically, so cookie-authenticated state-changing endpoints need CSRF protection: SameSite plus a CSRF token or Origin checks.',
  ],
  syntax: [
    {
      title: 'Reading cookies with cookie-parser (requires npm install cookie-parser)',
      level: 'beginner',
      language: 'javascript',
      code: `const cookieParser = require('cookie-parser');
app.use(cookieParser(process.env.COOKIE_SECRET));   // secret enables signed cookies

app.get('/theme', (req, res) => res.json({ theme: req.cookies.theme ?? 'light' }));
res.cookie('sid', id, { signed: true, httpOnly: true, secure: true, sameSite: 'lax' });
const sid = req.signedCookies.sid;                   // false if the signature does not match`,
    },
  ],
  examples: [
    {
      title: 'Setting, reading and clearing a cookie',
      level: 'beginner',
      language: 'javascript',
      filename: 'theme-cookie.js',
      code: `const express = require('express');

function parseCookies(header) {
  const out = {};
  for (const part of (header ?? '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

const app = express();
app.post('/theme/:value', (req, res) => {
  if (!['dark', 'light'].includes(req.params.value)) return res.status(400).json({ error: 'theme must be dark or light' });
  res.cookie('theme', req.params.value, { maxAge: 365 * 24 * 3600 * 1000, sameSite: 'lax' }).sendStatus(204);
});
app.get('/theme', (req, res) => res.json({ theme: parseCookies(req.get('Cookie')).theme ?? 'light (default)' }));
app.delete('/theme', (req, res) => res.clearCookie('theme', { sameSite: 'lax' }).sendStatus(204));

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}/theme\`;
  let res = await fetch(\`\${base}/dark\`, { method: 'POST' });
  const setCookie = res.headers.getSetCookie()[0];
  console.log('set  ', res.status, setCookie.replace(/Expires=[^;]+/, 'Expires=<one year from now>'));
  res = await fetch(base, { headers: { Cookie: setCookie.split(';')[0] } });
  console.log('read ', res.status, await res.text());
  res = await fetch(base);
  console.log('read without cookie', res.status, await res.text());
  res = await fetch(\`\${base}/purple\`, { method: 'POST' });
  console.log('set invalid', res.status, await res.text());
  res = await fetch(base, { method: 'DELETE' });
  console.log('clear', res.status, res.headers.getSetCookie()[0]);
  server.close();
});`,
      output: `set   204 theme=dark; Max-Age=31536000; Path=/; Expires=<one year from now>; SameSite=Lax
read  200 {"theme":"dark"}
read without cookie 200 {"theme":"light (default)"}
set invalid 400 {"error":"theme must be dark or light"}
clear 204 theme=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax`,
      runnable: true,
      steps: [
        '`maxAge` of one year in milliseconds becomes `Max-Age=31536000` seconds plus an absolute Expires date.',
        'The browser sends back only `theme=dark` in the Cookie header, never the attributes.',
        'Clearing works by resending the cookie with an empty value and an Expires date in 1970.',
      ],
    },
    {
      title: 'Cookie attributes side by side',
      level: 'intermediate',
      language: 'javascript',
      filename: 'cookie-attributes.js',
      code: `const express = require('express');

const app = express();
app.get('/cookies', (req, res) => {
  res.cookie('session', 'abc', { httpOnly: true, secure: true, sameSite: 'lax' });
  res.cookie('__Host-sid', 'xyz', { httpOnly: true, secure: true, sameSite: 'strict', path: '/' });
  res.cookie('scoped', '1', { domain: 'tuc.dev', path: '/api' });
  res.cookie('embed', '1', { secure: true, sameSite: 'none', partitioned: true });
  res.cookie('prefs', { theme: 'dark', lang: 'en' });
  res.sendStatus(204);
});

const server = app.listen(0, '127.0.0.1', async () => {
  const res = await fetch(\`http://127.0.0.1:\${server.address().port}/cookies\`);
  for (const c of res.headers.getSetCookie()) console.log(c);
  server.close();
});`,
      output: `session=abc; Path=/; HttpOnly; Secure; SameSite=Lax
__Host-sid=xyz; Path=/; HttpOnly; Secure; SameSite=Strict
scoped=1; Domain=tuc.dev; Path=/api
embed=1; Path=/; Secure; Partitioned; SameSite=None
prefs=j%3A%7B%22theme%22%3A%22dark%22%2C%22lang%22%3A%22en%22%7D; Path=/`,
      runnable: true,
      steps: [
        'Without maxAge or expires, a cookie is a session cookie that the browser discards when it closes.',
        '`__Host-sid` satisfies the prefix rules (Secure, Path=/, no Domain), so a compromised subdomain cannot overwrite it.',
        '`SameSite=None` must be combined with Secure; `Partitioned` (CHIPS) keeps third-party cookies separate per top-level site.',
        'Objects are stored as `j:` plus JSON and URL-encoded; cookie-parser decodes them back, but keep cookie contents small and non-sensitive.',
      ],
    },
    {
      title: 'Signed cookies and CSRF protection',
      level: 'advanced',
      language: 'javascript',
      filename: 'signed-csrf.js',
      code: `const express = require('express');
const { createHmac, randomBytes, timingSafeEqual } = require('node:crypto');

const SECRET = 'cookie-signing-secret-32-bytes!!!!';
const signValue = (v) => \`\${v}.\${createHmac('sha256', SECRET).update(v).digest('base64url')}\`;
function unsign(signed = '') {
  const i = signed.lastIndexOf('.');
  if (i < 0) return null;
  const value = signed.slice(0, i);
  const a = Buffer.from(signValue(value));
  const b = Buffer.from(signed);
  return a.length === b.length && timingSafeEqual(a, b) ? value : null;
}
function parseCookies(header) {
  const out = {};
  for (const part of (header ?? '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

const app = express();
app.post('/login', (req, res) => {
  res.cookie('sid', signValue('u1'), { httpOnly: true, secure: true, sameSite: 'lax' });
  res.cookie('csrf', randomBytes(16).toString('hex'), { secure: true, sameSite: 'lax' });   // readable by the page
  res.sendStatus(204);
});
app.post('/transfer', (req, res) => {
  const cookies = parseCookies(req.get('Cookie'));
  const userId = unsign(cookies.sid);
  if (!userId) return res.status(401).json({ error: 'invalid session' });
  const header = req.get('X-CSRF-Token') ?? '';
  if (!cookies.csrf || header.length !== cookies.csrf.length || !timingSafeEqual(Buffer.from(header), Buffer.from(cookies.csrf))) {
    return res.status(403).json({ error: 'CSRF token missing or wrong' });
  }
  res.json({ ok: true, user: userId });
});

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  const login = await fetch(\`\${base}/login\`, { method: 'POST' });
  const jar = Object.fromEntries(login.headers.getSetCookie().map((c) => c.split(';')[0].split(/=(.*)/s).slice(0, 2)));
  const cookieHeader = (sid) => \`sid=\${sid}; csrf=\${jar.csrf}\`;
  const transfer = async (label, sid, csrfHeader) => {
    const res = await fetch(\`\${base}/transfer\`, { method: 'POST', headers: { Cookie: cookieHeader(sid), ...(csrfHeader && { 'X-CSRF-Token': csrfHeader }) } });
    console.log(label, res.status, await res.text());
  };
  await transfer('forged form post (no header)', jar.sid, null);
  await transfer('app request with token', jar.sid, jar.csrf);
  await transfer('tampered sid', jar.sid.replace(/^u1/, 'u2'), jar.csrf);
  console.log('sid value looks like:', jar.sid.replace(/\\..*/, '.<signature>'));
  server.close();
});`,
      output: `forged form post (no header) 403 {"error":"CSRF token missing or wrong"}
app request with token 200 {"ok":true,"user":"u1"}
tampered sid 401 {"error":"invalid session"}
sid value looks like: u1.<signature>`,
      runnable: true,
      steps: [
        'A cross-site form can make the browser send cookies, but it cannot read the csrf cookie to copy it into the X-CSRF-Token header; this is the double-submit cookie pattern.',
        'The HMAC signature lets the server detect that "u2" was not issued by it; signing protects integrity, not confidentiality.',
        'SameSite=Lax already blocks cross-site POSTs in modern browsers; the token is defence in depth and covers older browsers and same-site subdomains.',
      ],
    },
  ],
  lineByLine: [
    { code: 'res.cookie(\'token\', jwt) // default options', note: 'Without HttpOnly, Secure and SameSite the token is exposed to scripts and cross-site requests.' },
    { code: 'res.clearCookie(\'rt\') after setting it with path \'/api/v1/auth\'', note: 'The path differs, so the browser keeps the cookie; pass the same path.' },
    { code: 'res.cookie(\'cart\', JSON.stringify(bigCart))', note: 'Browsers limit cookies to about 4 KB and send them on every request; store large data server-side.' },
  ],
  realWorld: [
    'TUC uses exactly one authentication cookie, the refresh token, with HttpOnly, Secure, SameSite=Strict and Path=/api/v1/auth; the theme preference is stored client-side because the server does not need it.',
  ],
  mistakes: [
    { mistake: 'Using SameSite=None without Secure.', fix: 'Browsers reject it; add Secure.' },
    { mistake: 'Relying on cookies for authentication without CSRF defences.', fix: 'Use SameSite plus CSRF tokens or Origin checks.' },
  ],
  bestPractices: [
    'Set HttpOnly, Secure and SameSite on every sensitive cookie.',
    'Clear cookies with the same path and domain.',
    'Keep cookies small and never store secrets in readable cookies.',
  ],
  interview: [
    { level: 'beginner', question: 'How does a server set and a browser return a cookie?', answer: 'The server sends a Set-Cookie header with the name, value and attributes; the browser stores it and automatically includes name=value pairs in the Cookie header of later requests that match its domain, path and other rules.' },
    { level: 'beginner', question: 'What do HttpOnly, Secure and SameSite do?', answer: 'HttpOnly hides the cookie from document.cookie so XSS cannot read it, Secure restricts it to HTTPS, and SameSite controls whether it is sent on cross-site requests, with Strict, Lax or None.' },
    { level: 'intermediate', question: 'What is the difference between SameSite Strict and Lax?', answer: 'Strict never sends the cookie on cross-site requests, even when following a link, while Lax sends it on top-level GET navigations from other sites but not on cross-site POSTs, images or fetches.' },
    { level: 'intermediate', question: 'How do you delete a cookie correctly?', answer: 'Send a Set-Cookie with the same name, path and domain and an expiry in the past or Max-Age=0, which res.clearCookie does; if path or domain differ, the browser treats it as a different cookie.' },
    { level: 'advanced', question: 'What is CSRF and how do you prevent it for cookie-based auth?', answer: 'Cross-site request forgery tricks a logged-in browser into sending an authenticated request from another site; prevent it with SameSite cookies, anti-CSRF tokens such as double-submit or synchronizer tokens, and Origin or Referer checks.' },
    { level: 'scenario', question: 'Users stay logged in after clicking logout in production but not locally. What do you check?', answer: 'Whether clearCookie uses the same path, domain and secure flags as the production cookie, whether a proxy or CDN strips Set-Cookie, and whether the server also deleted the refresh token record.' },
    { level: 'production', question: 'When would you use the __Host- cookie prefix?', answer: 'For session or refresh cookies that must not be set or overwritten by subdomains; browsers only accept __Host- cookies that are Secure, have Path=/ and no Domain attribute.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Preference', task: 'Implement set, read and clear for a language cookie with validation.', expected: 'Clear works in the browser.' },
    { level: 'intermediate', title: 'Attributes', task: 'Configure a refresh cookie with HttpOnly, Secure, SameSite=Strict and a narrow path.', expected: 'Headers inspected in DevTools.' },
    { level: 'advanced', title: 'CSRF', task: 'Add a double-submit CSRF check to one cookie-authenticated POST route.', expected: 'Forged request rejected.' },
  ],
  quiz: [
    { question: 'Which attribute hides a cookie from JavaScript?', options: ['Secure', 'HttpOnly', 'SameSite'], answer: 1, explanation: 'HttpOnly cookies are not exposed to document.cookie.' },
    { question: 'What must accompany SameSite=None?', options: ['HttpOnly', 'Secure', 'Domain'], answer: 1, explanation: 'Browsers require Secure for SameSite=None cookies.' },
    { question: 'Why might clearCookie not remove a cookie?', options: ['Cookies cannot be deleted', 'The path or domain differs from when it was set', 'It needs a restart'], answer: 1, explanation: 'Cookies are identified by name, domain and path.' },
  ],
  diagrams: [],
};
