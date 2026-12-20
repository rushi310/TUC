import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'angular-ssr',
  title: 'Angular SSR',
  level: 'advanced',
  minutes: 25,
  summary: 'Rendering on the server: the three render modes, what is missing on the server, loading data once, and security with the host name.',

  definition: [
    'With server-side rendering (SSR), the server creates the finished HTML of a page. The browser shows it immediately, and Angular then takes it over (hydration).',
    'There are three modes: `Server` (new for each request), `Prerender` (once during the build) and `Client` (only in the browser).',
  ],
  why: [
    'Visitors see content earlier, search engines and previews in messengers receive complete HTML, and weak devices have less to do at first.',
    'It costs a server, more complexity and care in the code. For applications behind a login, it is often not worthwhile.',
  ],
  internals: [
    '`ng add @angular/ssr` or `ng new --ssr` sets everything up: `main.server.ts`, `server.ts` (Express) and `app.routes.server.ts`.',
    'On the server there is no `window`, `localStorage` and no size of elements. `document` exists only in a simple form.',
    'Constructor, `ngOnInit`, signals, `computed` and `effect` run on the server. `afterNextRender`, `afterEveryRender` and `afterRenderEffect` run only in the browser.',
    'The server waits until the application is stable, that is, until registered tasks such as `HttpClient` requests are finished.',
    'Answers of GET requests are transferred with the HTML, so that the browser does not request them again.',
    'For each request, its own application is created. Variables at the level of a file, however, are shared by all users.',
    'The server checks the host name of the request. Permitted ones are in `security.allowedHosts` in `angular.json` or in the variable `NG_ALLOWED_HOSTS`.',
  ],
  syntax: [
    {
      title: 'Configuration',
      level: 'beginner',
      language: 'typescript',
      code: `// --- app.routes.server.ts
import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  { path: '', renderMode: RenderMode.Prerender },            // the same for everyone, rarely changes
  { path: 'products/:id', renderMode: RenderMode.Server },   // must be up to date
  { path: 'account/**', renderMode: RenderMode.Client },     // behind the login
  { path: '**', renderMode: RenderMode.Server },
];

// --- app.config.server.ts
import { ApplicationConfig } from '@angular/core';
import { provideServerRendering, withRoutes } from '@angular/ssr';
import { serverRoutes } from './app.routes.server';

export const serverConfig: ApplicationConfig = { providers: [provideServerRendering(withRoutes(serverRoutes))] };`,
    },
  ],
  examples: [
    {
      title: 'Code that only fits the browser',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, PLATFORM_ID, Service, afterNextRender, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

@Service()
export class Preferences {
  private readonly inBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  read(key: string): string | null { return this.inBrowser ? localStorage.getItem(key) : null; }      // no error on the server
}

@Component({ selector: 'app-root', template: \`<p>theme {{ theme() }}</p><p>width known: {{ measured() }}</p>\` })
export class App {
  private readonly preferences = inject(Preferences);
  protected readonly theme = signal('light');             // the server displays the default
  protected readonly measured = signal(false);

  constructor() {
    console.log('constructor: server and browser');
    afterNextRender(() => {
      console.log('afterNextRender: browser only');
      this.theme.set(this.preferences.read('theme') ?? 'dark');
      this.measured.set(typeof window.innerWidth === 'number');
    });
  }
}`,
      output: `console: constructor: server and browser
console: afterNextRender: browser only
theme dark
width known: true`,
      runnable: true,
      steps: [
        'The output is that of the browser. On the server, only the first line would appear, and the HTML would contain "theme light" and "width known: false".',
        '`localStorage` in the constructor would cause "localStorage is not defined" on the server.',
        'The server and the browser must display the same at first. Therefore the stored value is read only afterwards.',
        '`afterNextRender` is usually more suitable than checking the platform.',
      ],
    },
    {
      title: 'Request, status and headers',
      level: 'intermediate',
      language: 'typescript',
      filename: 'product-page.ts',
      code: `import { Component, PLATFORM_ID, REQUEST, RESPONSE_INIT, computed, effect, inject, input } from '@angular/core';
import { isPlatformServer } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { Meta, Title } from '@angular/platform-browser';

interface Product { readonly id: string; readonly name: string; readonly description: string; }

@Component({
  selector: 'app-product-page',
  template: \`
    @if (product.hasValue()) { <h1>{{ product.value().name }}</h1> <p>{{ product.value().description }}</p> }
    @else if (product.error()) { <h1>Product not found</h1> }
    @else { <p>Loading</p> }
  \`,
})
export class ProductPage {
  readonly id = input.required<string>();
  protected readonly product = httpResource<Product>(() => \`/api/products/\${encodeURIComponent(this.id())}\`);

  private readonly response = inject(RESPONSE_INIT, { optional: true });      // null in the browser and when prerendering
  private readonly request = inject(REQUEST, { optional: true });
  private readonly onServer = isPlatformServer(inject(PLATFORM_ID));

  constructor() {
    const title = inject(Title);
    const meta = inject(Meta);
    const language = this.request?.headers.get('accept-language')?.slice(0, 2) ?? 'en';
    effect(() => {
      if (this.product.hasValue()) {
        title.setTitle(this.product.value().name);
        meta.updateTag({ name: 'description', content: this.product.value().description, lang: language });
      } else if (this.product.error() && this.onServer && this.response) {
        this.response.status = 404;                                             // search engines should not include the page
      }
    });
  }
  protected readonly loading = computed(() => this.product.isLoading());
}`,
      output: `GET /products/7      200, <title>Desk lamp</title>, complete HTML
GET /products/999    404, <h1>Product not found</h1>
Browser: no second request to /api/products/7, the answer comes from the transferred state`,
      steps: [
        '`REQUEST` gives access to headers and cookies, `RESPONSE_INIT` to status and headers of the answer. In the browser, both are `null`.',
        'Without the status 404, search engines would record the error page as a valid page.',
        'The title and description are in the HTML, which previews in messengers need.',
        'Relative addresses need a base on the server, for example through an interceptor with the internal address of the API.',
      ],
    },
    {
      title: 'Shared state between users, and unsafe hosts',
      level: 'advanced',
      language: 'typescript',
      filename: 'server-safety.ts',
      code: `import { createEnvironmentInjector, EnvironmentInjector, Injector, Service, inject, provideEnvironmentInitializer } from '@angular/core';

// WRONG: one variable per server process, shared by all requests
let currentUserGlobal: string | null = null;

// RIGHT: a service, one instance per application and thus per request
@Service({ autoProvided: false })
export class CurrentUser { name: string | null = null; }

const root = Injector.create({ providers: [] }) as unknown as EnvironmentInjector;

/** Imitates two simultaneous requests: both set the user, then wait for data, then render. */
async function handle(user: string, wait: number): Promise<string> {
  const request = createEnvironmentInjector([CurrentUser, provideEnvironmentInitializer(() => { inject(CurrentUser); })], root);
  currentUserGlobal = user;
  request.get(CurrentUser).name = user;
  await new Promise((resolve) => setTimeout(resolve, wait));
  return \`\${user} sees global \${currentUserGlobal}, service \${request.get(CurrentUser).name}\`;
}

/** The host header comes from the client and can be forged. */
export function isAllowedHost(host: string, allowed: readonly string[]): boolean {
  const name = host.toLowerCase().replace(/:\\d+$/, '');
  return allowed.some((rule) => (rule.startsWith('*.') ? name.endsWith(rule.slice(1)) && name.length > rule.length - 1 : name === rule));
}

Promise.all([handle('asha', 20), handle('ben', 10)]).then((lines) => {
  lines.forEach((line) => console.log(line));
  const allowed = ['shop.example', '*.shop.example'];
  for (const host of ['shop.example', 'shop.example:443', 'eu.shop.example', 'evil.example', 'evilshop.example']) console.log(host, isAllowedHost(host, allowed));
});`,
      output: `asha sees global ben, service asha
ben sees global ben, service ben
shop.example true
shop.example:443 true
eu.shop.example true
evil.example false
evilshop.example false`,
      runnable: true,
      steps: [
        'With the global variable, Asha sees Ben\'s data. This is a serious data protection error that hardly ever occurs with only one tester.',
        'Services belong to the application of the respective request and are separate.',
        'If the server uses the host name for its own requests, a forged one could divert them to a foreign server (SSRF). Angular therefore rejects unknown hosts.',
        'The function shows the principle. In a real project, you only configure the list: `NG_ALLOWED_HOSTS=shop.example,www.shop.example`.',
        'Never permit every host with `*`, unless a proxy in front of it reliably checks the name.',
      ],
    },
  ],
  lineByLine: [
    { code: 'RenderMode.Server / Prerender / Client', note: 'Where and when the page is created.' },
    { code: 'afterNextRender(...)', note: 'Only in the browser, after the first display.' },
    { code: 'inject(REQUEST, { optional: true })', note: 'The request on the server, otherwise `null`.' },
    { code: 'NG_ALLOWED_HOSTS', note: 'Permitted host names, separated by commas.' },
  ],
  realWorld: [
    'Online shops and magazines render product and article pages on the server.',
    'Documentation and marketing pages are prerendered.',
    'This learning platform prerenders all its lessons.',
  ],
  mistakes: [
    { mistake: 'Accessing `window` or `localStorage` in the constructor.', fix: 'Error on the server. Use `afterNextRender`.' },
    { mistake: 'Keeping user data in variables outside of classes.', fix: 'It is visible to other users. Use services.' },
    { mistake: 'Caching pages with personal content in a CDN.', fix: 'Others receive them. Set `Cache-Control: private, no-store`.' },
    { mistake: 'Disabling the host check because the deployment returns an error.', fix: 'Enter the right names.' },
  ],
  bestPractices: [
    'Choose the mode per route.',
    'Render only what visitors without a login see, and the rest in the browser.',
    'Set status, title and description on the server.',
    'Limit the duration of requests from the server.',
    'Test the production build with `curl`, without JavaScript.',
  ],
  interview: [
    { level: 'beginner', question: 'What is server-side rendering?', answer: 'The server executes the Angular application for the requested address and sends finished HTML. The user sees the content before the JavaScript has been loaded. The browser then starts the application and takes over the existing HTML.' },
    { level: 'beginner', question: 'Which three render modes are there, and when do you use which?', answer: '`Prerender` creates the page during the build: for content that is the same for everyone and rarely changes. `Server` creates it with each request: for current or request-dependent content. `Client` creates it only in the browser: for areas behind a login without benefit for search engines.' },
    { level: 'intermediate', question: 'Why does an application with SSR fail with "window is not defined"?', answer: 'The code runs on the server in Node.js, where this object does not exist. Move access to the browser into `afterNextRender`, which is only executed there, or check with `isPlatformBrowser`. Third-party libraries that access `window` when being loaded are loaded dynamically in `afterNextRender`.' },
    { level: 'intermediate', question: 'How does Angular avoid requesting data twice?', answer: 'The answers of GET and HEAD requests that the server makes with `HttpClient` are written into the HTML as transferred state. During hydration, the browser uses them instead of asking again. Requests with sensitive headers are excluded by default, and this can be configured with `withHttpTransferCacheOptions`. For your own data, there is `TransferState`.' },
    { level: 'advanced', question: 'What are the security aspects of SSR compared to a pure browser application?', answer: 'State at the level of files is shared by all requests, so user data can leak. The transferred state is visible in the source code, so nothing secret may be in it. The host header can be forged, and with it addresses formed from it, hence the list of permitted hosts. The server can reach internal networks, so user input in addresses for requests is dangerous (SSRF). Cached pages with personal content are a risk, as are cookies passed on to wrong addresses. Rendering costs computing time and needs limits against overload. HTML from users must be sanitised as in the browser.' },
    { level: 'scenario', question: 'The marketing department wants SSR for an internal administration tool "because it is faster". How do you advise them?', answer: 'Ask for the aim and measure. Behind the login there is no search engine, users come back daily and have the files in the cache, and every page is personal, so it cannot be cached. SSR would bring a Node server, operation, more complicated code and little benefit. The time until data appears depends mainly on the API. I would first reduce the bundle, load areas lazily, show a shell immediately and speed up slow requests. A prerendered login page may be useful. If measurements later show a need, SSR can be added per route.' },
    { level: 'production', question: 'After the deployment, every page returns the status 400 with a message about a host that is not permitted. The team wants to disable the check. What do you do?', answer: 'The check protects against forged host headers and must stay. The server does not know the new name: enter the public names in `NG_ALLOWED_HOSTS` or in `security.allowedHosts`, without `*`. Check which name really arrives at the application, because a load balancer may pass on an internal one, and whether `X-Forwarded-Host` is evaluated only from your trusted proxy. The health checks of the platform often use an IP address or an internal name, so give them their own address outside of Angular. Document the variable for every environment, and add a check to the deployment that requests a page with the right and a wrong host.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Choosing modes', task: 'Assign a render mode to ten pages of a shop and justify it.', expected: 'Each justification names up-to-dateness, personalisation and search engines.' },
    { level: 'intermediate', title: 'Making code safe', task: 'Make a component with `localStorage`, window size and a chart library usable on the server.', expected: 'The server renders without an error, and the display does not jump.' },
    { level: 'advanced', title: 'Checking without JavaScript', task: 'Request three pages with `curl` and check the status, title and content.', expected: 'A page that does not exist returns 404.' },
  ],
  quiz: [
    { question: 'Where does afterNextRender run?', options: ['On the server', 'Only in the browser', 'In both', 'Only during the build'], answer: 1, explanation: 'It is therefore suitable for access to the DOM.' },
    { question: 'Where may user data not be on the server?', options: ['In a service of the application', 'In a signal of a component', 'In a variable at the level of a file', 'In the session store'], answer: 2, explanation: 'It would be shared by all requests.' },
    { question: 'What do you do with the message that the host is not permitted?', options: ['Switch off the check', 'Permit *', 'Enter the right host names', 'Switch off SSR'], answer: 2, explanation: 'The check protects against forged host headers.' },
  ],
  diagrams: [],
};
