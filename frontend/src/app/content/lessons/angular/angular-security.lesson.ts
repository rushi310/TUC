import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'angular-security',
  title: 'Angular Security',
  level: 'advanced',
  minutes: 25,
  summary: 'Protection that Angular provides, and its limits: sanitizing, bypassing, Trusted Types and CSP, XSRF, tokens, and why permissions are checked on the server.',

  definition: [
    'Angular treats all values in templates as untrusted and escapes or sanitises them depending on the place where they are used.',
    'Security in the browser protects the user. It does not protect the server, because anyone can change the code in their browser.',
  ],
  why: [
    'A single gap is enough to execute foreign code in the name of your users: read data, send messages, change passwords.',
  ],
  internals: [
    'Contexts: HTML (`innerHTML`), style, URL (`href`, `src`) and resource URL (`iframe src`, `script src`). Resource URLs cannot be sanitised and are rejected with an error (NG0904), unless marked as trusted.',
    '`DomSanitizer.bypassSecurityTrust...` switches off the protection for a value. Use it only for values whose origin you control completely.',
    'Trusted Types: with a content security policy `require-trusted-types-for \'script\'`, the browser rejects plain texts at dangerous places. Angular supports it with the policies `angular` and, if you bypass, `angular#unsafe-bypass`.',
    'A strict CSP with a nonce: Angular adds it to its style elements with `ngCspNonce` on the root element or the token `CSP_NONCE`. `autoCsp` in `angular.json` creates hashes for the scripts during the build.',
    'XSRF: `HttpClient` reads the cookie `XSRF-TOKEN` and sends it as the header `X-XSRF-TOKEN` with writing requests to your own origin. The server must check it.',
    'Session tokens belong in an `HttpOnly` cookie or only in memory, not in `localStorage`, where any injected script can read them.',
    'Never create templates from user input or on the server from text: this would be template injection.',
  ],
  syntax: [
    {
      title: 'Contexts',
      level: 'beginner',
      language: 'html',
      code: `<p>{{ comment() }}</p>                              <!-- text: escaped, always safe -->
<div [innerHTML]="comment()"></div>                 <!-- HTML: sanitised, scripts and handlers are removed -->
<a [href]="link()">Profile</a>                      <!-- URL: javascript: becomes unsafe:javascript: -->
<iframe [src]="videoUrl()" title="Video"></iframe>  <!-- resource URL: error, unless marked as trusted -->`,
    },
  ],
  examples: [
    {
      title: 'What Angular does with dangerous values',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, SecurityContext, inject } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';

@Component({ selector: 'app-root', template: \`<p>{{ evil }}</p><button type="button" (click)="show()">Show</button>\` })
export class App {
  private readonly sanitizer = inject(DomSanitizer);
  protected readonly evil = '<b>Hi</b><img src=x onerror="steal()">';

  protected show(): void {
    console.log('HTML:', this.sanitizer.sanitize(SecurityContext.HTML, this.evil));
    console.log('URL:', this.sanitizer.sanitize(SecurityContext.URL, 'javascript:steal()'));
    console.log('good URL:', this.sanitizer.sanitize(SecurityContext.URL, 'https://example.com/a?b=1'));
    try { this.sanitizer.sanitize(SecurityContext.RESOURCE_URL, 'https://evil.example'); }
    catch (error) { console.log('resource:', (error as Error).message.split(':')[0]); }
  }
}`,
      output: `<b>Hi</b><img src=x onerror="steal()">
[Show]
→ click "Show"
console: WARNING: sanitizing HTML stripped some content, see https://angular.dev/best-practices/security#preventing-cross-site-scripting-xss
console: HTML: <b>Hi</b><img src="x">
console: WARNING: sanitizing unsafe URL value javascript:steal() (see https://angular.dev/best-practices/security#preventing-cross-site-scripting-xss)
console: URL: unsafe:javascript:steal()
console: good URL: https://example.com/a?b=1
console: resource: NG05201`,
      runnable: true,
      steps: [
        'In the interpolation, the text is displayed as text. Nothing of it is executed.',
        'In the HTML context, `<b>` is allowed, while the handler is removed.',
        'Angular makes `javascript:` addresses harmless.',
        'For resource addresses, there is no cleaning, only yes or no: `sanitize` throws NG05201.',
        'In development mode, Angular additionally logs a warning about sanitised values (the WARNING lines).',
      ],
    },
    {
      title: 'Embedding a video safely',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, Pipe, PipeTransform, SecurityContext, inject } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';

const ID = /^[\\w-]{11}$/;

/** The only place with a bypass. It accepts an id and never a finished address. */
@Pipe({ name: 'videoUrl' })
export class VideoUrlPipe implements PipeTransform {
  private readonly sanitizer = inject(DomSanitizer);
  transform(id: string): SafeResourceUrl | null {
    if (!ID.test(id)) return null;                                                             // strictly check
    return this.sanitizer.bypassSecurityTrustResourceUrl('https://www.youtube-nocookie.com/embed/' + id);   // fixed origin
  }
}

@Component({ selector: 'app-root', providers: [VideoUrlPipe], template: \`<button type="button" (click)="test()">Test</button>\` })
export class App {
  private readonly pipe = inject(VideoUrlPipe);
  private readonly sanitizer = inject(DomSanitizer);
  protected test(): void {
    for (const id of ['dQw4w9WgXcQ', 'x"><script>', '../../evil', 'https://evil.example']) {
      const url = this.pipe.transform(id);
      console.log(id, '->', url ? this.sanitizer.sanitize(SecurityContext.RESOURCE_URL, url) : 'rejected');
    }
  }
}`,
      output: `[Test]
→ click "Test"
console: dQw4w9WgXcQ -> https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ
console: x"><script> -> rejected
console: ../../evil -> rejected
console: https://evil.example -> rejected`,
      runnable: true,
      steps: [
        'The pipe builds the address itself from a fixed beginning and a checked id.',
        'A general pipe `safeUrl` that trusts any value is one of the most frequent gaps in Angular projects.',
        'There should be few such places, with a comment and a review.',
        'In the template, add `sandbox` and `title` to the `iframe`.',
      ],
    },
    {
      title: 'Permissions, tokens and headers',
      level: 'advanced',
      language: 'typescript',
      filename: 'server.ts',
      code: `import express from 'express';
import { randomBytes, timingSafeEqual } from 'node:crypto';

const app = express();

// 1) Headers: restrict what the page may do at all
app.use((_req, res, next) => {
  const nonce = randomBytes(16).toString('base64');
  res.locals['nonce'] = nonce;                                         // also as ngCspNonce on <app-root>
  res.setHeader('Content-Security-Policy', [
    "default-src 'self'", \`script-src 'self' 'nonce-\${nonce}'\`, \`style-src 'self' 'nonce-\${nonce}'\`, "img-src 'self' data:",
    "object-src 'none'", "base-uri 'none'", "frame-ancestors 'none'", "require-trusted-types-for 'script'", 'trusted-types angular',
  ].join('; '));
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// 2) XSRF: compare the header with the cookie for writing requests
const cookie = (header: string | undefined, name: string): string =>
  header?.split('; ').find((c) => c.startsWith(name + '='))?.slice(name.length + 1) ?? '';

app.use('/api', (req, res, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const expected = Buffer.from(cookie(req.headers.cookie, 'XSRF-TOKEN'));
  const actual = Buffer.from(String(req.headers['x-xsrf-token'] ?? ''));
  if (expected.length === 0 || expected.length !== actual.length || !timingSafeEqual(expected, actual)) { res.status(403).json({ error: 'xsrf' }); return; }
  next();
});

// 3) Permissions: checked here with every request, regardless of what the interface shows
declare function currentUser(req: express.Request): { id: string; role: string } | null;
declare function findOrder(id: string, owner: string): Promise<unknown>;

app.get('/api/orders/:id', async (req, res) => {
  const user = currentUser(req);
  if (!user) { res.status(401).end(); return; }
  const order = await findOrder(req.params.id, user.id);               // the owner is part of the query
  if (!order) { res.status(404).end(); return; }                       // do not reveal that it exists
  res.json(order);
});`,
      output: `DELETE /api/orders/7 without X-XSRF-TOKEN       403
GET /api/orders/7 as the owner                  200
GET /api/orders/7 as someone else               404
Injected <script> without a nonce               blocked by the browser (CSP)`,
      steps: [
        'CSP and Trusted Types are a second line of defence if an injection succeeds.',
        'XSRF protection is needed if the browser sends cookies automatically. With a bearer token in memory, it does not apply.',
        'A route guard or a hidden button is only convenience. Decisive is the check on the server for the concrete record.',
        'Dependencies are also part of the attack surface. Check them with `npm audit`, and update regularly.',
      ],
    },
  ],
  lineByLine: [
    { code: '{{ value }}', note: 'Escaped, safe.' },
    { code: '[innerHTML]="value"', note: 'Sanitised.' },
    { code: 'bypassSecurityTrust...(value)', note: 'Protection switched off. Only for controlled values.' },
    { code: 'X-XSRF-TOKEN', note: 'Header that `HttpClient` sets automatically.' },
  ],
  realWorld: [
    'Comment functions, chats and profiles with user content.',
    'Embedded videos and maps.',
    'Strict CSP requirements in banks and public authorities.',
  ],
  mistakes: [
    { mistake: 'A pipe that trusts any HTML.', fix: 'It is the same as no protection. Remove it.' },
    { mistake: 'Keeping tokens in `localStorage`.', fix: 'Every injected script can read them. Use an `HttpOnly` cookie or memory.' },
    { mistake: 'Secrets in the environment file.', fix: 'Everything in the bundle is public. Keep them on the server.' },
    { mistake: 'Using `nativeElement.innerHTML` directly.', fix: 'This bypasses Angular. Use a binding.' },
  ],
  bestPractices: [
    'Keep Angular up to date, as security updates only exist for supported versions.',
    'Encapsulate each bypass in one place and check the input strictly.',
    'Set up CSP, first in report mode.',
    'Check permissions on the server for every record.',
    'Never log sensitive data in the browser.',
  ],
  interview: [
    { level: 'beginner', question: 'How does Angular protect against cross-site scripting?', answer: 'It treats all values as untrusted. Interpolated text is escaped, so HTML in it is displayed as text. With `[innerHTML]`, it removes dangerous elements and attributes, and it makes `javascript:` links harmless.' },
    { level: 'beginner', question: 'What does bypassSecurityTrustHtml do, and when may you use it?', answer: 'It marks a value as trusted, so that Angular does not sanitise it. It may be used only if the content comes from a source that is completely controlled by you and contains nothing from users. In most cases, it is not necessary, since `[innerHTML]` already displays ordinary formatting.' },
    { level: 'intermediate', question: 'Is a route guard sufficient to protect an administration area?', answer: 'No. It runs in the browser and can be bypassed, and the code of the page can be loaded by anyone. It improves the operation by leading users without permission elsewhere. The server must check the authorisation with every request.' },
    { level: 'intermediate', question: 'How does the XSRF protection of HttpClient work?', answer: 'The server sets a cookie `XSRF-TOKEN` that is readable by JavaScript. With writing requests to your own origin, `HttpClient` reads it and sends its value as the header `X-XSRF-TOKEN`. A foreign page can cause the browser to send cookies, but it cannot read the cookie and cannot set the header. The server compares both and rejects the request if they differ.' },
    { level: 'advanced', question: 'What do CSP with a nonce and Trusted Types each contribute, and what must be considered in Angular?', answer: 'CSP determines which scripts may run. With a nonce, only those with the right random value, so injected inline scripts and handlers are blocked. Trusted Types prevent texts from getting to places such as `innerHTML` in the first place, unless they pass through a permitted policy. Angular brings the policy `angular`. Anyone using `bypassSecurityTrust` also needs `angular#unsafe-bypass`, which shows how many gaps are possible. The nonce must be new for each answer, so it does not fit prerendered or cached HTML. There, hashes are used, created by `autoCsp`. Introduce both with `Content-Security-Policy-Report-Only` first.' },
    { level: 'scenario', question: 'In the review, you find a pipe safeHtml that is used in 45 places. What do you do?', answer: 'It switches off the protection for everything. First look at where the values come from: if user input, imported data or a CMS is among them, it is an acute gap that must be closed immediately. Remove the pipe and bind the value directly to `[innerHTML]`, since the sanitising of Angular permits ordinary formatting. If something legitimate is missing afterwards, such as certain styles, SVG or iframes, use a specific component with a strict check or a library such as DOMPurify with a narrow list. Additionally sanitise on the server when saving. Add a lint rule against `bypassSecurityTrust`, with a few documented exceptions, and check whether the gap has already been exploited.' },
    { level: 'production', question: 'A penetration test reports that a user can see the invoices of others by changing the number in the address. The developers say that the route is protected by a guard. How do you handle it?', answer: 'This is a broken object-level authorisation on the server and not a problem of Angular. The guard only checks whether somebody is signed in. Immediately correct the endpoint: query the invoice together with the owner, and answer with 404. Then examine all other endpoints with ids in the same way, including export, files and nested resources. Check the logs for whether someone has called up foreign numbers, and inform the data protection officer, as it may be notifiable. Permanently: a central check for authorisation, tests with two users for each endpoint, and non-guessable ids as an additional but not sole measure.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Trying out contexts', task: 'Enter ten known XSS examples in a comment field, and display them with interpolation and `[innerHTML]`.', expected: 'None is executed, and you explain what was removed.' },
    { level: 'intermediate', title: 'Bypass inventory', task: 'Search a project for bypasses and `nativeElement`, and evaluate each place.', expected: 'For each one, there is a decision: remove, encapsulate or justify.' },
    { level: 'advanced', title: 'CSP', task: 'Set up a CSP with a nonce for an SSR application, first in report mode.', expected: 'The application works without violations, and an injected script is blocked.' },
  ],
  quiz: [
    { question: 'What happens to {{ \'<script>...</script>\' }}?', options: ['It is executed', 'It is deleted', 'It is displayed as text', 'It causes an error'], answer: 2, explanation: 'Interpolation escapes.' },
    { question: 'Where must permissions be checked decisively?', options: ['In the guard', 'In the template', 'In the interceptor', 'On the server'], answer: 3, explanation: 'Everything in the browser can be bypassed.' },
    { question: 'Which place for a session token is the worst?', options: ['HttpOnly cookie', 'Memory', 'localStorage', 'None is bad'], answer: 2, explanation: 'Every injected script can read it there.' },
  ],
  diagrams: [],
};
