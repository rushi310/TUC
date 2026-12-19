import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'javascript',
  topicId: 'cookies',
  title: 'Cookies',
  level: 'intermediate',
  minutes: 30,
  summary: 'Small pieces of data that travel with each request, the attributes that protect them, and why logins use them.',

  definition: [
    'A cookie is a small text that the browser stores for a website and sends with each matching request to its server.',
    'It is usually set by the server with the header `Set-Cookie`. JavaScript can also do it with `document.cookie`.',
  ],
  why: [
    'HTTP has no memory. Each request stands alone. With a cookie, the server recognises that several requests come from the same browser.',
    'A cookie can be hidden from JavaScript. No other storage in the browser offers this, so it is the best place for a login.',
  ],
  internals: [
    '`HttpOnly`: scripts cannot read the cookie. `Secure`: it is sent only over HTTPS. `localhost` is an exception in most browsers.',
    '`SameSite` says whether it is sent with requests that come from other sites. `Strict`: never. `Lax`: only when the user follows a link. `None`: always, but only with `Secure`. Without a value, Chrome treats it as `Lax`.',
    '`Domain` extends it to subdomains. Without `Domain` it applies only to the exact host, which is safer. `Path` limits the address, but is no protection.',
    '`Max-Age` or `Expires` sets the lifetime. Without them it is a session cookie and ends with the browser, unless the browser restores its session.',
    'Names with the prefix `__Host-` are accepted only with `Secure`, with `Path=/` and without `Domain`.',
    'The limit is about 4 KB per cookie. As they are sent with each request, large ones slow everything down.',
  ],
  syntax: [
    {
      title: 'Setting and reading',
      level: 'beginner',
      language: 'javascript',
      code: `// Server (HTTP header):
// Set-Cookie: __Host-session=abc123; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=604800

// Browser: one assignment sets ONE cookie, others remain
document.cookie = 'theme=dark; path=/; max-age=31536000; samesite=lax; secure';
document.cookie = 'name=' + encodeURIComponent('Asha; Pune');

document.cookie;                                 // 'theme=dark; name=Asha%3B%20Pune'
document.cookie = 'theme=; path=/; max-age=0';   // delete: same name, path and domain

// Newer, asynchronous, only over HTTPS
// await cookieStore.set('theme', 'dark');
// await cookieStore.get('theme');`,
    },
  ],
  examples: [
    {
      title: 'Reading the cookie text',
      level: 'beginner',
      language: 'javascript',
      filename: 'parse.js',
      code: `function parseCookies(text) {
  const result = new Map();
  for (const part of text.split('; ')) {
    const position = part.indexOf('=');
    if (position === -1) continue;
    result.set(part.slice(0, position), decodeURIComponent(part.slice(position + 1)));
  }
  return result;
}

// In the browser: parseCookies(document.cookie)
const cookies = parseCookies('theme=dark; name=Asha%3B%20Pune; token=a=b==');
console.log(cookies.get('theme'));
console.log(cookies.get('name'));
console.log(cookies.get('token'));
console.log(cookies.get('missing'));

console.log('name=' + encodeURIComponent('Asha; Pune'));`,
      output: `dark
Asha; Pune
a=b==
undefined
name=Asha%3B%20Pune`,
      runnable: true,
      steps: [
        '`document.cookie` gives all readable cookies in one text, separated by a semicolon and a space.',
        'The position of the first `=` separates name and value. The value may contain further ones.',
        'A semicolon in the value would end it. So it is encoded with `encodeURIComponent`.',
        'Cookies with `HttpOnly` do not appear in this text.',
      ],
    },
    {
      title: 'A login with a session cookie',
      level: 'intermediate',
      language: 'javascript',
      filename: 'session.mjs',
      code: `import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';

const sessions = new Map();
const readCookie = (req, name) =>
  req.headers.cookie?.split('; ').find((c) => c.startsWith(name + '='))?.slice(name.length + 1);

const server = createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/login') {
    const id = randomBytes(32).toString('base64url');      // cannot be guessed
    sessions.set(id, { user: 'Asha' });
    res.setHeader('Set-Cookie', \`sid=\${id}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=3600\`);
    return res.end('logged in');
  }
  const id = readCookie(req, 'sid');
  if (req.method === 'POST' && req.url === '/logout') {
    sessions.delete(id);                                   // invalid on the server as well
    res.setHeader('Set-Cookie', 'sid=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0');
    return res.end('logged out');
  }
  const session = sessions.get(id);
  res.statusCode = session ? 200 : 401;
  res.end(session ? 'Hello ' + session.user : 'please log in');
}).listen(0);
await new Promise((resolve) => server.once('listening', resolve));
const base = 'http://localhost:' + server.address().port;

const show = async (label, response) => console.log(label, response.status, await response.text());
await show('without:', await fetch(base + '/me'));

const login = await fetch(base + '/login', { method: 'POST' });
const [setCookie] = login.headers.getSetCookie();
console.log(setCookie.replace(/sid=[^;]+/, 'sid=…'));

const cookie = setCookie.split(';')[0];                    // the browser does this itself
await show('with:', await fetch(base + '/me', { headers: { cookie } }));
await fetch(base + '/logout', { method: 'POST', headers: { cookie } });
await show('old cookie:', await fetch(base + '/me', { headers: { cookie } }));
server.close();`,
      output: `without: 401 please log in
sid=…; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=3600
with: 200 Hello Asha
old cookie: 401 please log in`,
      runnable: true,
      steps: [
        'The cookie contains only a random id. The data is on the server.',
        '`HttpOnly` hides it from scripts, so it cannot be stolen by cross-site scripting.',
        'The browser sends it with each request. In Node.js, the example does this by hand.',
        'When logging out, the session is deleted on the server. Only deleting the cookie would not be enough, since someone could have a copy.',
        'The password check is left out here to keep the example short.',
      ],
    },
    {
      title: 'When is a cookie sent?',
      level: 'advanced',
      language: 'javascript',
      filename: 'rules.js',
      code: `// A simplified model of the browser rules
function isSent(cookie, request) {
  const url = new URL(request.url);
  const hostFits = cookie.domain
    ? url.hostname === cookie.domain || url.hostname.endsWith('.' + cookie.domain)
    : url.hostname === cookie.host;
  if (!hostFits) return 'no: host';
  if (cookie.secure && url.protocol !== 'https:') return 'no: not HTTPS';
  if (request.crossSite) {
    if (cookie.sameSite === 'Strict') return 'no: SameSite=Strict';
    const isNavigation = request.topLevel && request.method === 'GET';
    if (cookie.sameSite === 'Lax' && !isNavigation) return 'no: SameSite=Lax';
  }
  return 'yes';
}

const session = { host: 'shop.example', secure: true, sameSite: 'Lax' };
const requests = {
  'own page': { url: 'https://shop.example/cart', method: 'GET' },
  'subdomain': { url: 'https://blog.shop.example/', method: 'GET' },
  'plain http': { url: 'http://shop.example/', method: 'GET' },
  'link from a mail': { url: 'https://shop.example/', method: 'GET', crossSite: true, topLevel: true },
  'form on evil.example': { url: 'https://shop.example/pay', method: 'POST', crossSite: true, topLevel: true },
  'fetch from evil.example': { url: 'https://shop.example/api', method: 'GET', crossSite: true },
};
for (const [name, request] of Object.entries(requests)) console.log(name.padEnd(24), isSent(session, request));

console.log('Strict, link from a mail:', isSent({ ...session, sameSite: 'Strict' }, requests['link from a mail']));
console.log('None, form on evil:', isSent({ ...session, sameSite: 'None' }, requests['form on evil.example']));`,
      output: `own page                 yes
subdomain                no: host
plain http               no: not HTTPS
link from a mail         yes
form on evil.example     no: SameSite=Lax
fetch from evil.example  no: SameSite=Lax
Strict, link from a mail: no: SameSite=Strict
None, form on evil: yes`,
      runnable: true,
      steps: [
        'Without `Domain`, the cookie applies only to the exact host.',
        '`Lax` allows links from other sites, so a user coming from a mail is still logged in.',
        'A form on a foreign page does not get the cookie. This prevents the simple form of cross-site request forgery (CSRF).',
        'With `Strict`, the user appears logged out when arriving from a mail.',
        'With `None`, the attack works, so additional protection is needed.',
        'Subdomains count as the same site. An unsafe subdomain can therefore get around `SameSite`, so a CSRF token or a check of `Origin` is still useful for important actions.',
      ],
    },
  ],
  lineByLine: [
    { code: 'HttpOnly; Secure; SameSite=Lax', note: 'The basic set for every login cookie.' },
    { code: 'Max-Age=0', note: 'Deletes the cookie. Path and domain must match.' },
    { code: "encodeURIComponent('Asha; Pune')", note: 'Protects special characters.' },
    { code: 'response.headers.getSetCookie()', note: 'Only in Node.js. Browsers hide this header from scripts.' },
  ],
  realWorld: [
    'Express uses `res.cookie(name, value, { httpOnly: true, secure: true, sameSite: "lax" })`.',
    'In the EU and other places, cookies that are not technically necessary need the consent of the user.',
    'Safari and Firefox block or separate third-party cookies by default, so logins in embedded pages need other solutions.',
  ],
  mistakes: [
    { mistake: 'Login cookie without `HttpOnly` and `Secure`.', fix: 'Always set both.' },
    { mistake: 'Trusting the content, for example `role=admin`.', fix: 'Users can change cookies. Store only an id or a signed value.' },
    { mistake: 'Deleting with another path than when setting.', fix: 'Name, path and domain must be the same.' },
    { mistake: 'Using cookies for large data.', fix: 'They are sent with each request. Use the server or web storage.' },
    { mistake: 'Setting `SameSite=None` to solve a problem quickly.', fix: 'Only for real use across sites, and then with CSRF protection.' },
  ],
  bestPractices: [
    'Set login cookies on the server only, with all protective attributes.',
    'Use the prefix `__Host-` if no subdomain needs the cookie.',
    'Create a new session id after login, against session fixation.',
    'Choose a short lifetime and extend it with use.',
    'Set as few cookies as possible and document their purpose.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a cookie used for?', answer: 'The browser stores it for a site and sends it with each request. Thus the server recognises the browser again. Typical uses are logins, shopping baskets and settings, and also tracking for statistics and advertising.' },
    { level: 'beginner', question: 'What is the difference between a session cookie and a persistent cookie?', answer: 'A session cookie has no expiry date and ends when the browser is closed, unless the browser restores its session. A persistent cookie has `Max-Age` or `Expires` and remains until then. "Remember me" uses the second kind.' },
    { level: 'intermediate', question: 'What do the attributes HttpOnly, Secure and SameSite do?', answer: '`HttpOnly` prevents JavaScript from reading the cookie, which protects it from theft through cross-site scripting. `Secure` sends it only over HTTPS. `SameSite` limits sending with requests from other sites and so protects against CSRF: `Strict`, `Lax` or `None`.' },
    { level: 'intermediate', question: 'How do you delete a cookie with JavaScript?', answer: 'Set it again with the same name, path and domain and `max-age=0`. If path or domain differ, another cookie is created, and the old one stays. Cookies with `HttpOnly` can only be deleted by the server.' },
    { level: 'advanced', question: 'Does SameSite=Lax replace CSRF tokens?', answer: 'It blocks the common attacks, since foreign forms and scripts with POST do not get the cookie. But gaps remain: actions by GET, attacks from subdomains, which count as the same site, older browsers, and applications that need `None`. For important actions also check the `Origin` or `Sec-Fetch-Site` header, or use a token. And GET must never change data.' },
    { level: 'scenario', question: 'Login works locally, but in production the cookie is not sent from app.example.com to api.example.com. What do you check?', answer: 'The request needs `credentials: "include"`, since it is another origin. The server must answer with the exact origin in `Access-Control-Allow-Origin` and with `Access-Control-Allow-Credentials: true`; `*` is not allowed. Both hosts belong to the same site, so `SameSite=Lax` is fine. `Secure` requires HTTPS, and behind a proxy Express needs `trust proxy`. Look at the Cookies tab in the Network panel: it names the reason why a cookie was blocked.' },
    { level: 'production', question: 'How would you design the session handling of a web shop?', answer: 'A random id of at least 128 bits in a `__Host-` cookie with `HttpOnly`, `Secure` and `SameSite=Lax`, and the session data in Redis. A new id after login and after changes of rights. Limits for inactivity and total duration, shorter for administrators, and a new password request before important changes. Logging out deletes the session on the server, and users can end all sessions. CSRF protection for changes, a limit on login attempts, and no session ids in logs.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Cookie helper', task: 'Write `setCookie`, `getCookie` and `deleteCookie`.', expected: 'Values with semicolons and umlauts work.' },
    { level: 'intermediate', title: 'Inspect', task: 'Examine the cookies of three websites in DevTools and assess their attributes.', expected: 'A table with at least two reasoned suggestions.' },
    { level: 'advanced', title: 'Extend the session', task: 'Extend the server example with inactivity expiry and "log out everywhere".', expected: 'Tests prove that old ids are refused in each case.' },
  ],
  quiz: [
    { question: 'Which attribute hides a cookie from JavaScript?', options: ['Secure', 'HttpOnly', 'SameSite', 'Path'], answer: 1, explanation: 'It is still sent with requests, but does not appear in document.cookie.' },
    { question: 'What happens with "document.cookie = \'a=1\'" if a cookie b exists?', options: ['b is deleted', 'Both exist', 'An error is thrown', 'b becomes 1'], answer: 1, explanation: 'An assignment sets only one cookie and leaves the others.' },
    { question: 'Is a Lax cookie sent when a foreign page submits a POST form to your site?', options: ['Yes', 'No', 'Only over HTTPS', 'Only with JavaScript'], answer: 1, explanation: 'Lax allows only top-level navigation with safe methods such as GET.' },
  ],
  diagrams: ['jwt-auth'],
};
