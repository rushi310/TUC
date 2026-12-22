import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'authentication-headers',
  title: 'Authentication Headers',
  level: 'intermediate',
  minutes: 25,
  summary: 'Attaching access tokens to requests: an interceptor for the bearer token, the renewal after 401, and the safe storage of tokens.',

  definition: [
    'Most APIs expect an access token in the header: `Authorization: Bearer <token>`.',
    'An access token is short-lived. With a refresh token, the application gets a new one without a new login.',
  ],
  why: [
    'The server does not remember who sends a request. Every request must therefore prove its identity.',
    'An interceptor attaches the token in one place, so that no service forgets it.',
  ],
  internals: [
    'The token may be sent only to your own API. Otherwise a foreign server gets access to the account.',
    'Recommended storage: the access token in the memory of the application, the refresh token in a cookie with `HttpOnly`, `Secure` and `SameSite`. Scripts cannot read such a cookie.',
    '`localStorage` can be read by any script of the page. A single XSS gap is then enough to steal the token.',
    'If several requests receive 401 at the same time, only one renewal may take place. The others wait for it.',
    'Every request is repeated at most once after the renewal, otherwise there is an endless loop.',
    'The content of a JWT is only encoded and not encrypted. Everyone can read it. The client may use it for display, but only the server checks the signature.',
    'With cookies, the browser sends along automatically. Then protection against CSRF is needed. Angular reads the cookie `XSRF-TOKEN` and sends it as the header `X-XSRF-TOKEN` for changing requests to the same origin.',
  ],
  syntax: [
    {
      title: 'Interceptor for the token',
      level: 'beginner',
      language: 'typescript',
      code: `import { HttpInterceptorFn } from '@angular/common/http';
import { Service, inject, signal } from '@angular/core';

@Service() export class Session { readonly accessToken = signal<string | null>(null); }   // only in memory

export const tokenInterceptor: HttpInterceptorFn = (request, next) => {
  const token = inject(Session).accessToken();
  const ownApi = request.url.startsWith('/api/');
  return next(token && ownApi ? request.clone({ setHeaders: { Authorization: \`Bearer \${token}\` } }) : request);
};`,
    },
  ],
  examples: [
    {
      title: 'The token only for your own API',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { HttpBackend, HttpClient, HttpInterceptorFn, HttpRequest, HttpResponse, provideHttpClient, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, Component, Service, inject, signal } from '@angular/core';
import { of } from 'rxjs';

@Service()
export class Session { readonly accessToken = signal<string | null>(null); }

export const tokenInterceptor: HttpInterceptorFn = (request, next) => {
  const token = inject(Session).accessToken();
  return next(token && request.url.startsWith('/api/') ? request.clone({ setHeaders: { Authorization: 'Bearer ' + token } }) : request);
};

@Component({
  selector: 'app-root',
  template: \`<button type="button" (click)="send()">Send</button> <button type="button" (click)="session.accessToken.set('abc')">Sign in</button>\`,
})
export class App {
  protected readonly session = inject(Session);
  private readonly http = inject(HttpClient);
  protected send(): void {
    this.http.get('/api/me').subscribe();
    this.http.get('https://weather.example.com/today').subscribe();
  }
}

const server = { handle: (r: HttpRequest<unknown>) => { console.log(r.url, '->', r.headers.get('Authorization')); return of(new HttpResponse({ status: 200 })); } };
export const appConfig: ApplicationConfig = {
  providers: [provideHttpClient(withInterceptors([tokenInterceptor])), { provide: HttpBackend, useValue: server }],
};`,
      output: `[Send] [Sign in]
→ click "Send"
console: /api/me -> null
console: https://weather.example.com/today -> null
→ click "Sign in"
(no change)
→ click "Send"
console: /api/me -> Bearer abc
console: https://weather.example.com/today -> null`,
      runnable: true,
      steps: [
        'The token is added only after the login and only for addresses of your own API.',
        'The weather service never receives it.',
        '`abc` stands for a real token. Never write real tokens to the log.',
      ],
    },
    {
      title: 'Renewing after 401',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import {
  HttpBackend, HttpClient, HttpErrorResponse, HttpInterceptorFn, HttpRequest, HttpResponse, provideHttpClient, withInterceptors,
} from '@angular/common/http';
import { ApplicationConfig, Component, Service, inject, signal } from '@angular/core';
import { Observable, catchError, defer, delay, finalize, map, of, shareReplay, switchMap, tap, throwError } from 'rxjs';

@Service()
export class Session {
  private readonly http = inject(HttpClient);
  readonly accessToken = signal<string | null>('old');
  private renewal?: Observable<string>;

  /** All callers share the running renewal. */
  renew(): Observable<string> {
    return (this.renewal ??= this.http.post<{ accessToken: string }>('/api/auth/refresh', null).pipe(
      map((answer) => answer.accessToken),
      tap((token) => this.accessToken.set(token)),
      finalize(() => (this.renewal = undefined)),
      shareReplay({ bufferSize: 1, refCount: true }),
    ));
  }
}

const withToken = (request: HttpRequest<unknown>, token: string | null) =>
  token ? request.clone({ setHeaders: { Authorization: 'Bearer ' + token } }) : request;

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  if (!request.url.startsWith('/api/') || request.url.startsWith('/api/auth/')) return next(request);   // no loop
  const session = inject(Session);
  return next(withToken(request, session.accessToken())).pipe(
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse) || error.status !== 401) return throwError(() => error);
      return session.renew().pipe(switchMap((token) => next(withToken(request, token))));               // exactly one repetition
    }),
  );
};

@Component({ selector: 'app-root', template: \`<button type="button" (click)="load()">Load three</button>\` })
export class App {
  private readonly http = inject(HttpClient);
  protected load(): void {
    for (const part of ['orders', 'messages', 'profile']) this.http.get('/api/' + part).subscribe((v) => console.log(part, v));
  }
}

const server = {
  handle: (r: HttpRequest<unknown>): Observable<HttpResponse<unknown>> => defer(() => {
    if (r.url.endsWith('refresh')) { console.log('refresh'); return of(new HttpResponse({ body: { accessToken: 'new' } })).pipe(delay(100)); }
    return r.headers.get('Authorization') === 'Bearer new' ? of(new HttpResponse({ body: 'ok' })) : throwError(() => new HttpErrorResponse({ status: 401 }));
  }),
};
export const appConfig: ApplicationConfig = {
  providers: [provideHttpClient(withInterceptors([authInterceptor])), { provide: HttpBackend, useValue: server }],
};`,
      output: `[Load three]
→ click "Load three"
console: refresh
→ wait 100 ms
console: orders ok
console: messages ok
console: profile ok
→ click "Load three"
console: orders ok
console: messages ok
console: profile ok`,
      runnable: true,
      steps: [
        'All three requests receive 401, but only one renewal is sent, because they share the same Observable.',
        'Afterwards, each request is repeated with the new token. The components do not notice any of this.',
        'Requests to `/api/auth/` are excluded, so a failed renewal does not trigger another one.',
        'The repetition uses `next` directly. If it again receives 401, the error is passed on and not renewed endlessly.',
        '`refresh` sends no token in the body: the browser attaches the HttpOnly cookie itself.',
      ],
    },
    {
      title: 'Renewal fails, and reading a token for display',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import {
  HttpBackend, HttpClient, HttpErrorResponse, HttpInterceptorFn, HttpRequest, provideHttpClient, withInterceptors,
} from '@angular/common/http';
import { ApplicationConfig, Component, Service, inject, signal } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';

interface Claims { readonly name: string; readonly exp: number; }

/** Reads the content for display. This is NOT a check of the signature. */
export function readClaims(token: string): Claims | null {
  try {
    const part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const bytes = Uint8Array.from(atob(part), (c) => c.charCodeAt(0));
    const data: unknown = JSON.parse(new TextDecoder().decode(bytes));
    const { name, exp } = data as Partial<Claims>;
    return typeof name === 'string' && typeof exp === 'number' ? { name, exp } : null;
  } catch { return null; }
}

@Service()
export class Session {
  readonly token = signal<string | null>('header.' + btoa(JSON.stringify({ name: 'Asha', exp: 1_900_000_000 })) + '.signature');
  readonly state = signal<'signed in' | 'expired'>('signed in');
  end(): void { this.token.set(null); this.state.set('expired'); }
}

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  if (request.url.startsWith('/api/auth/')) return next(request);
  const session = inject(Session);
  const http = inject(HttpClient);
  return next(request).pipe(catchError((error: HttpErrorResponse) => {
    if (error.status !== 401) return throwError(() => error);
    return http.post('/api/auth/refresh', null).pipe(
      switchMap(() => next(request)),
      catchError((second: HttpErrorResponse) => {
        if (second.status === 401) session.end();                  // 0 or 503: the session may still be valid
        return throwError(() => second);
      }),
    );
  }));
};

@Component({
  selector: 'app-root',
  template: \`
    <p>{{ name() }}, {{ session.state() }}</p>
    <button type="button" (click)="load('a')">Service fails</button> <button type="button" (click)="load('b')">Session ended</button>
  \`,
})
export class App {
  protected readonly session = inject(Session);
  private readonly http = inject(HttpClient);
  protected readonly name = () => { const t = this.session.token(); return (t && readClaims(t)?.name) ?? 'Guest'; };
  protected load(id: string): void {
    refreshStatus = id === 'a' ? 503 : 401;
    this.http.get('/api/data').subscribe({ error: (e: HttpErrorResponse) => console.log('error', e.status) });
  }
}

let refreshStatus = 401;
const server = { handle: (r: HttpRequest<unknown>) => throwError(() => new HttpErrorResponse({ status: r.url.endsWith('refresh') ? refreshStatus : 401 })) };
export const appConfig: ApplicationConfig = {
  providers: [provideHttpClient(withInterceptors([authInterceptor])), { provide: HttpBackend, useValue: server }],
};`,
      output: `Asha, signed in
[Service fails] [Session ended]
→ click "Service fails"
console: error 503
→ click "Session ended"
console: error 401
Guest, expired`,
      runnable: true,
      steps: [
        'If the renewal service is only temporarily unavailable, the user remains signed in. Only a clear 401 ends the session.',
        '`readClaims` decodes the middle part of the JWT. Since anyone can create such a text, it must not be used for decisions about permissions.',
        'Base64url uses `-` and `_` instead of `+` and `/`. `TextDecoder` ensures that names with accents are read correctly.',
        'The server checks signature, expiry and issuer for each request.',
      ],
    },
  ],
  lineByLine: [
    { code: 'request.clone({ setHeaders: { Authorization } })', note: 'Attaches the token to a copy of the request.' },
    { code: 'this.renewal ??= ...', note: 'Starts the renewal only once.' },
    { code: 'shareReplay({ bufferSize: 1, refCount: true })', note: 'All waiting requests receive the same token.' },
    { code: 'if (request.url.startsWith(\'/api/auth/\'))', note: 'Exception against endless loops.' },
  ],
  realWorld: [
    'Almost all single-page applications with their own API use this pattern.',
    'With OAuth 2 and OpenID Connect, a library takes over login and renewal, usually with PKCE.',
    'With a backend for frontend, the browser has no tokens at all, only a session cookie.',
  ],
  mistakes: [
    { mistake: 'Attaching the token to every request.', fix: 'It reaches foreign servers. Check the address.' },
    { mistake: 'Saving tokens in `localStorage`.', fix: 'Every script can read them. Use memory and an HttpOnly cookie.' },
    { mistake: 'Starting a renewal for each 401.', fix: 'With rotating refresh tokens, the second renewal is invalid and the user is signed out. Share one.' },
    { mistake: 'Deriving permissions from the decoded token in the client.', fix: 'Only for display. The server decides.' },
  ],
  bestPractices: [
    'Keep access tokens short-lived, for example 5 to 15 minutes.',
    'Rotate refresh tokens and recognise their reuse on the server.',
    'Send tokens only over HTTPS and never in the URL.',
    'Invalidate the session on the server when logging out.',
    'Reduce the risk of XSS with a Content Security Policy.',
  ],
  interview: [
    { level: 'beginner', question: 'How does a bearer token get into the request?', answer: 'As a header: `Authorization: Bearer <token>`. In Angular, an interceptor adds it with `request.clone({ setHeaders: ... })`. "Bearer" means that whoever holds the token has access. It must therefore be protected like a password.' },
    { level: 'beginner', question: 'Why are there access tokens and refresh tokens?', answer: 'The access token is sent with each request and is short-lived, so a stolen one is soon worthless. The refresh token lives longer, is sent only to the endpoint for renewal and can be revoked by the server. So the user stays signed in without the security suffering greatly.' },
    { level: 'intermediate', question: 'Why should tokens not be stored in localStorage?', answer: 'Every script on the page can read it, including injected code and compromised libraries. A stolen token can be used from any computer. A cookie with `HttpOnly` cannot be read by scripts. The access token is kept only in memory and is fetched again after a reload.' },
    { level: 'intermediate', question: 'How does the interceptor prevent an endless loop when renewing?', answer: 'First, requests to the authentication endpoints are excluded, so that a 401 on renewal does not trigger another. Second, each request is repeated only once, by calling `next` directly after the renewal and passing on another 401. If the renewal fails with 401, the session is ended.' },
    { level: 'advanced', question: 'Ten requests receive 401 at the same time, and refresh tokens are rotated. What can go wrong, and how do you solve it?', answer: 'With rotation, each refresh token is valid only once. If ten renewals start, the first succeeds and the others use an old token. Many servers regard this as theft and revoke the whole session. In the client, all requests share one renewal, for example an Observable with `shareReplay` or a promise that is deleted afterwards. Several tabs need coordination too, for example with the Web Locks API. The server can also accept the previous token for a few seconds and return the same result.' },
    { level: 'scenario', question: 'After a reload, the user is always signed out, although the refresh cookie exists. What do you check?', answer: 'The access token was only in memory and is gone. At the start, the application must therefore call the renewal before guards decide. Then check the cookie in the network tab: is it sent? Typical causes are a `Path` that does not match the endpoint, `SameSite=Strict` with a different site, a missing `Secure` on HTTPS, or a missing `withCredentials: true` for another origin, with the server also having to permit credentials in CORS. Then check whether the guard waits for the answer. An end-to-end test signs in and reloads.' },
    { level: 'production', question: 'A third-party script on your page was compromised. Which risks do you have with the different token strategies, and what do you do immediately?', answer: 'With `localStorage`, all tokens of the visitors may have been copied and can be used from anywhere. With an HttpOnly cookie and the access token in memory, the attacker can send requests in the name of the user while the page is open, and perhaps intercept the access token, but cannot take the refresh token away. Immediately: remove the script, revoke all sessions and tokens of the period, examine the logs for unusual access, and inform users and authorities according to the rules. After that: a strict Content Security Policy, Subresource Integrity, fewer external scripts, shorter token lifetimes and a renewed confirmation for sensitive actions.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Token interceptor', task: 'Write it with a list of permitted addresses, and test your own, foreign and similar-looking addresses.', expected: '`/api-evil` and `https://api.example.com.evil.com` receive no token.' },
    { level: 'intermediate', title: 'Renewal', task: 'Build the complete flow with a simulated server that rotates refresh tokens.', expected: 'Ten simultaneous requests lead to one renewal.' },
    { level: 'advanced', title: 'Several tabs', task: 'Coordinate the renewal between tabs with the Web Locks API or a `BroadcastChannel`.', expected: 'Two tabs never use the same refresh token twice.' },
  ],
  quiz: [
    { question: 'Where is the refresh token kept most safely in the browser?', options: ['localStorage', 'sessionStorage', 'In an HttpOnly cookie', 'In the URL'], answer: 2, explanation: 'Scripts cannot read it.' },
    { question: 'To whom may the interceptor send the access token?', options: ['Only to your own API', 'To all servers', 'To all HTTPS addresses', 'To CDNs'], answer: 0, explanation: 'Whoever has the token has access.' },
    { question: 'What is the content of a JWT?', options: ['Encrypted', 'Encoded and readable by everyone', 'Empty', 'Only numbers'], answer: 1, explanation: 'The signature protects against changes but not against reading.' },
  ],
  diagrams: ['jwt-auth'],
};
