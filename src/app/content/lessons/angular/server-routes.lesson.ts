import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'server-routes',
  title: 'Server Routes',
  level: 'advanced',
  minutes: 15,
  summary: 'Determining the render mode for each address: ServerRoute, parameters when prerendering, fallbacks, status and headers.',

  definition: [
    'Server routes determine how the server creates each page of the application: new with each request, in advance during the build, or only in the browser.',
    'They are a separate list beside the routes of the application and are registered with `provideServerRendering(withRoutes(...))`.',
  ],
  why: [
    'Different pages have different requirements. A start page rarely changes, a product is current, and an account is personal.',
  ],
  internals: [
    'The most specific path wins. `**` covers the rest.',
    'With `Prerender` and parameters, `getPrerenderParams` states for which values pages are created. It may use `inject()` and load data.',
    '`fallback` determines what happens with values that were not prerendered: `Server` (default), `Client` or `None`.',
    '`headers` and `status` belong to the answer. `status` is not possible with `Prerender`, because static files have no status of their own.',
    'Every route of the application must be covered, otherwise the build reports an error.',
    'Redirects with `redirectTo` as a text are recognised and answered as a real redirect.',
    '`outputMode: \'static\'` in `angular.json` creates only files, without a server. Then only `Prerender` and `Client` are sensible.',
  ],
  syntax: [
    {
      title: 'Kinds of routes',
      level: 'beginner',
      language: 'typescript',
      code: `import { PrerenderFallback, RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  { path: '', renderMode: RenderMode.Prerender },
  { path: 'search', renderMode: RenderMode.Server, headers: { 'Cache-Control': 'no-store' } },
  { path: 'account/**', renderMode: RenderMode.Client },
  {
    path: 'blog/:slug',
    renderMode: RenderMode.Prerender,
    fallback: PrerenderFallback.Server,
    getPrerenderParams: async () => [{ slug: 'hello' }, { slug: 'angular-22' }],
  },
  { path: '**', renderMode: RenderMode.Server, status: 404 },
];`,
    },
  ],
  examples: [
    {
      title: 'Choosing a mode per page',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.routes.server.ts',
      code: `import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  { path: '', renderMode: RenderMode.Prerender },              // same for everyone
  { path: 'about', renderMode: RenderMode.Prerender },
  { path: 'products/:id', renderMode: RenderMode.Server },     // price must be current
  { path: 'cart', renderMode: RenderMode.Client },             // is in the browser of the user
  { path: '**', renderMode: RenderMode.Server, status: 404 },
];`,
      output: `Build:             browser/index.html, browser/about/index.html
GET /products/7    rendered by the server
GET /cart          empty shell, rendered in the browser
GET /unknown       status 404 with the page "not found"`,
      steps: [
        'The two prerendered pages are ready as files and can be delivered by a CDN.',
        'For the cart, the server would have nothing to display.',
        'The last entry ensures a correct status for unknown addresses.',
      ],
    },
    {
      title: 'Many pages from data',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.routes.server.ts',
      code: `import { Service, inject } from '@angular/core';
import { PrerenderFallback, RenderMode, ServerRoute } from '@angular/ssr';

interface Entry { readonly category: string; readonly slug: string; readonly visits: number; }

@Service()
export class Catalogue {
  /** During the build: from a file, a database or an API. */
  async entries(): Promise<readonly Entry[]> {
    return [
      { category: 'lamps', slug: 'desk-lamp', visits: 900 },
      { category: 'lamps', slug: 'floor-lamp', visits: 500 },
      { category: 'desks', slug: 'oak-desk', visits: 3 },
    ];
  }
}

export const serverRoutes: ServerRoute[] = [
  {
    path: 'shop/:category/:slug',
    renderMode: RenderMode.Prerender,
    fallback: PrerenderFallback.Server,                         // rarely visited ones are created on request
    headers: { 'Cache-Control': 'public, max-age=600' },
    async getPrerenderParams() {
      const entries = await inject(Catalogue).entries();
      return entries.filter((e) => e.visits > 100).map(({ category, slug }) => ({ category, slug }));
    },
  },
  { path: '**', renderMode: RenderMode.Prerender },
];`,
      output: `Prerendered 2 routes of shop/:category/:slug:
  /shop/lamps/desk-lamp
  /shop/lamps/floor-lamp
GET /shop/desks/oak-desk    rendered by the server (fallback)`,
      steps: [
        'The names in the objects must match the parameters of the path.',
        '`inject()` must come before the first `await`.',
        'With 100,000 products, prerendering everything would take a long time. Frequently visited ones in advance, the others on request is a good compromise.',
        'If the data change, the prerendered pages are outdated until the next build.',
      ],
    },
    {
      title: 'Redirects, languages and caching',
      level: 'advanced',
      language: 'typescript',
      filename: 'routes.ts',
      code: `import { Component, RESPONSE_INIT, REQUEST, inject } from '@angular/core';
import { Routes } from '@angular/router';
import { RenderMode, ServerRoute } from '@angular/ssr';

@Component({ selector: 'app-offer', template: \`<h1>Offer</h1>\` })
export class Offer {
  constructor() {
    const response = inject(RESPONSE_INIT, { optional: true });
    const request = inject(REQUEST, { optional: true });
    if (!response) return;                                           // browser or prerendering
    const headers = new Headers(response.headers);
    const signedIn = request?.headers.get('cookie')?.includes('session=') ?? false;
    // Personal content must never be in a shared cache
    headers.set('Cache-Control', signedIn ? 'private, no-store' : 'public, max-age=60, stale-while-revalidate=300');
    headers.append('Vary', 'Cookie');
    response.headers = headers;
  }
}

export const routes: Routes = [
  { path: 'old-offer', redirectTo: 'offer' },                        // the server answers with a redirect
  { path: 'offer', component: Offer },
];

export const serverRoutes: ServerRoute[] = [
  { path: 'old-offer', renderMode: RenderMode.Server, status: 301 },   // permanent instead of temporary
  { path: 'offer', renderMode: RenderMode.Server },
  { path: '**', renderMode: RenderMode.Server, status: 404 },
];`,
      output: `GET /old-offer                       301, Location: /offer
GET /offer                           200, Cache-Control: public, max-age=60, stale-while-revalidate=300
GET /offer with a session cookie     200, Cache-Control: private, no-store`,
      steps: [
        'Search engines take over the new address only with a permanent redirect.',
        'Fixed headers belong in the route, dependent ones in the component through `RESPONSE_INIT`.',
        'A personal page in a shared cache would be delivered to strangers. When in doubt, use `no-store`.',
        '`Vary: Cookie` practically prevents sharing as soon as there are many cookies. It is safer to create the public page without personal content and to load that part in the browser.',
      ],
    },
  ],
  lineByLine: [
    { code: 'renderMode', note: 'Server, Prerender or Client.' },
    { code: 'getPrerenderParams()', note: 'Parameter values for which pages are created.' },
    { code: 'fallback', note: 'Behaviour for values that were not prerendered.' },
    { code: 'status, headers', note: 'Part of the server\'s answer.' },
  ],
  realWorld: [
    'This platform prerenders each lesson with `getPrerenderParams`.',
    'Shops prerender bestsellers and render the rest on request.',
    'A last route with status 404 for unknown addresses.',
  ],
  mistakes: [
    { mistake: 'Forgetting a new route of the application.', fix: 'The build reports it, or `**` catches it with the wrong status. Enter it.' },
    { mistake: 'Calling `inject()` after an `await`.', fix: 'There is no context any more. Call it before.' },
    { mistake: 'Prerendering pages with personal content.', fix: 'Everyone receives the same file. Use `Client` or `Server`.' },
    { mistake: '`Server` for everything.', fix: 'Unnecessary load. Use `Prerender` for static content.' },
  ],
  bestPractices: [
    'Choose the simplest mode that meets the requirements.',
    'Always have a `**` with status 404 at the end.',
    'Set caching headers deliberately.',
    'Limit the number of prerendered pages.',
    'Check status and headers automatically after the deployment.',
  ],
  interview: [
    { level: 'beginner', question: 'What are server routes for?', answer: 'They state for each address how it is rendered: on the server with each request, in advance during the build or only in the browser. In addition, status and headers for the answer can be stated.' },
    { level: 'beginner', question: 'What does getPrerenderParams return?', answer: 'A promise with a list of objects whose names correspond to the parameters in the path, such as `[{ id: "1" }, { id: "2" }]`. A page is created during the build for each object.' },
    { level: 'intermediate', question: 'What happens when a visitor requests a page that was not prerendered?', answer: 'This is decided by `fallback`. By default, the server renders it on request. With `Client`, the browser receives the empty shell and renders itself. With `None`, the server does not handle the request, which usually results in a 404.' },
    { level: 'intermediate', question: 'Why is the status 404 on the catch-all route important?', answer: 'Without it, the server would answer unknown addresses with 200 and the page "not found". Search engines would include such pages in the index, and monitoring would not recognise errors. With `status: 404`, people and machines receive the correct information.' },
    { level: 'advanced', question: 'Your shop has 200,000 products whose prices change several times a day. How do you combine the modes?', answer: 'Prerendering everything is out of the question because of build time and up-to-dateness. Product pages are rendered with `Server` and cached in the CDN for a short time with `stale-while-revalidate`, and the cache is cleared specifically for changed products. The price can additionally be loaded in the browser, since it must be correct at the latest in the cart. Category and information pages are prerendered. Account and checkout are `Client`. The load of the server is limited by the CDN, and for failures it delivers an older version (`stale-if-error`). Measure hit rate and response time.' },
    { level: 'scenario', question: 'The build has been running for 40 minutes since the blog was prerendered with 30,000 articles. What do you do?', answer: 'Prerender only what brings benefit, for example the newest and the most visited thousand articles, and leave the rest to the server with `fallback: PrerenderFallback.Server` and caching in the CDN. Check why each page takes so long: perhaps each one queries the API individually, and loading everything once and keeping it in memory would help. Separate the content from the code, so that a new article does not trigger a build at all. If a server is not possible, create only changed pages with a suitable tool. Set a target for the build time, and monitor it.' },
    { level: 'production', question: 'After a deployment, Google reports thousands of "soft 404" pages. How do you find the cause and solve it?', answer: '"Soft 404" means that a page looks like an error but has the status 200. Request some of the addresses with `curl -I`. Probably the application shows "not found" for missing products, but the status is not set. For unknown addresses, the route `**` needs `status: 404`, for missing records the component sets `RESPONSE_INIT.status` when the API answers with 404. With prerendered pages and a static host, the host must deliver a `404.html` with the right status. For permanently removed products, 410 or a redirect to a suitable category is useful. Then request a new check in the Search Console, and add a test that checks the status for a missing product.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Assigning', task: 'Write server routes for an application with ten pages, including headers.', expected: 'Every page has a justified mode, and unknown addresses return 404.' },
    { level: 'intermediate', title: 'Prerendering with parameters', task: 'Prerender pages from a JSON file with two parameters, and let the rest be rendered on request.', expected: 'The folder contains exactly the expected files.' },
    { level: 'advanced', title: 'Status', task: 'Let a page for a missing record answer with 404.', expected: '`curl -I` proves it.' },
  ],
  quiz: [
    { question: 'Which mode fits a personal account page?', options: ['Prerender', 'Client', 'None', 'Static'], answer: 1, explanation: 'It brings nothing for search engines, and the data belong to one user.' },
    { question: 'Where is status not permitted?', options: ['With Server', 'With Client', 'With Prerender', 'Nowhere'], answer: 2, explanation: 'Static files have no status of their own.' },
    { question: 'What does fallback: PrerenderFallback.Server do?', options: ['It prerenders everything', 'It renders missing pages on request', 'It returns a 404', 'It redirects'], answer: 1, explanation: 'This is also the default.' },
  ],
  diagrams: [],
};
