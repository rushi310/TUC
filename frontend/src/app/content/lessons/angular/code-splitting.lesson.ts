import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'code-splitting',
  title: 'Code Splitting',
  level: 'advanced',
  minutes: 15,
  summary: 'Dividing the application into parts that are loaded when needed: lazy routes, @defer, injectAsync, and how to find out what is in the bundle.',

  definition: [
    'Code splitting divides the JavaScript into several files (chunks). The browser loads the first immediately and others only when they are needed.',
  ],
  why: [
    'Every kilobyte of JavaScript must be loaded, parsed and executed. A user of the start page does not need the administration.',
  ],
  internals: [
    'Every dynamic `import()` is a point at which the build splits. Angular uses it for lazy routes and `@defer`.',
    'Three tools: `loadComponent` and `loadChildren` for pages, `@defer` for parts of a page, `injectAsync` for services, and `import()` for libraries.',
    'If a module is also statically imported somewhere, it ends up in the static part, and the splitting has no effect. This also applies to barrel files (`index.ts`).',
    'Code used in several chunks goes into a shared chunk.',
    'Many small chunks also cost something: each is a request and can lead to waterfalls.',
    '`ng build` lists the sizes. `--stats-json` creates data for an analysis, for example with the esbuild bundle analyzer.',
    'Budgets in `angular.json` let the build fail if a limit is exceeded.',
  ],
  syntax: [
    {
      title: 'Splitting points',
      level: 'beginner',
      language: 'typescript',
      code: `import { Component, injectAsync } from '@angular/core';
import { Routes } from '@angular/router';
import type { ExportService } from './export.service';   // a type only: does not load the chunk

export const routes: Routes = [
  { path: 'admin', loadChildren: () => import('./admin/admin.routes').then((m) => m.routes) },      // an area
  { path: 'report', loadComponent: () => import('./report/report').then((m) => m.Report) },        // a page
];

@Component({ selector: 'app-tools', template: \`@defer (on viewport) { <p>Chart</p> } @placeholder { <p>Loading soon</p> }\` })
export class Tools {
  private readonly exporter = injectAsync<ExportService>(() => import('./export.service').then((m) => m.ExportService));  // a service
  protected async exportFile(): Promise<void> { (await this.exporter()).run(); }
}`,
    },
  ],
  examples: [
    {
      title: 'The output of the build',
      level: 'beginner',
      language: 'bash',
      filename: 'terminal',
      code: `npx ng build`,
      output: `Initial chunk files   | Names         |  Raw size | Estimated transfer size
main-5XQ2.js          | main          | 210.40 kB |                58.90 kB
chunk-A7TR.js         | -             |  95.10 kB |                28.30 kB
styles-9LMD.css       | styles        |   6.20 kB |                 1.80 kB

                      | Initial total | 311.70 kB |                89.00 kB

Lazy chunk files      | Names         |  Raw size | Estimated transfer size
chunk-K2PL.js         | admin-routes  | 120.00 kB |                30.10 kB
chunk-W8VN.js         | report        |  40.30 kB |                11.20 kB`,
      steps: [
        'The numbers are an example. What matters is the division into "initial" and "lazy".',
        'Every visitor pays for the initial part. The lazy ones are loaded with the page or block concerned.',
        'The transfer size is compressed. For executing, the raw size counts.',
        'If a page is missing in the lower list, it is in the initial part, for example because of a static import.',
      ],
    },
    {
      title: 'Loading a library only on demand',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, signal } from '@angular/core';

/** Stands for import('big-library'). The browser keeps the module, so it is loaded only once. */
let loads = 0;
let loaded: Promise<{ format(rows: readonly string[]): string }> | undefined;
const importLibrary = () => (loaded ??= new Promise((resolve) => {
  loads++;
  setTimeout(() => resolve({ format: (rows) => rows.join(';') }), 200);
}));

@Component({
  selector: 'app-root',
  template: \`<button type="button" [attr.aria-busy]="busy()" (click)="exportRows()" (pointerenter)="prepare()">Export</button> <p role="status">{{ text() }}</p>\`,
})
export class App {
  protected readonly busy = signal(false);
  protected readonly text = signal('not exported');

  protected prepare(): void { void importLibrary(); }                       // already load when approaching

  protected async exportRows(): Promise<void> {
    this.busy.set(true);
    this.text.set('preparing');
    try {
      const library = await importLibrary();
      this.text.set(library.format(['a', 'b']) + ', loads: ' + loads);
    } catch { this.text.set('The export could not be loaded. Please try again.'); }
    finally { this.busy.set(false); }
  }
}`,
      output: `[Export]
not exported
→ click "Export"
preparing
→ wait 200 ms
a;b, loads: 1
→ click "Export"
(no change)`,
      runnable: true,
      steps: [
        'In a real project, it says `import(\'xlsx\')`. Only whoever exports loads the library.',
        'On the second click, it is already there, and the result appears immediately.',
        '`pointerenter` uses the time until the click. Keyboard users do not benefit, so `focus` can be added.',
        'Loading can fail, for example after a new deployment. The user needs a message.',
      ],
    },
    {
      title: 'Why a library still ends up in the initial part',
      level: 'advanced',
      language: 'typescript',
      filename: 'splitting.ts',
      code: `// --- shared/index.ts
export * from './format';
export * from './chart';              // imports a large chart library

// --- shared/format.ts
export const euro = (n: number): string => n.toFixed(2) + ' €';

// --- shared/chart.ts
export interface ChartOptions { readonly title: string; }
export class Chart { constructor(readonly options: ChartOptions) {} }

// --- page.ts
import type { ChartOptions } from './shared/chart';              // only a type: disappears during the build
import { euro } from './shared/format';                          // directly, not through index.ts

const options: ChartOptions = { title: 'Sales ' + euro(12) };

export async function show(): Promise<string> {
  const { Chart } = await import('./shared/chart');              // the only place with the value: own chunk
  return new Chart(options).options.title;
}

// Wrong, each of these lines would bring the library into the initial part:
//   import { euro } from './shared';                 barrel file, if the library has side effects
//   import { Chart } from './shared/chart';          static import of the value
//   if (x instanceof Chart) { ... }                  needs the value`,
      output: `initial: page.ts, shared/format.ts
lazy:    shared/chart.ts with the library`,
      steps: [
        '`import type` creates no dependency at run time.',
        'A single static import anywhere in the initial part is sufficient to undo the splitting.',
        'Barrel files connect what does not belong together. In the case of side effects, the build cannot separate it.',
        'Check with the analysis why a module is included: it shows the chain of imports.',
      ],
    },
  ],
  lineByLine: [
    { code: 'loadChildren / loadComponent', note: 'Splits by page.' },
    { code: '@defer', note: 'Splits part of a template.' },
    { code: 'injectAsync(() => import(...))', note: 'Loads a service on demand.' },
    { code: 'import type', note: 'Only types, no code.' },
  ],
  realWorld: [
    'Online shops load checkout and account separately.',
    'Editors, charts, maps and PDF tools are loaded on demand.',
    'Budgets in the pipeline prevent creeping growth.',
  ],
  mistakes: [
    { mistake: 'A static import beside the dynamic one.', fix: 'No separate chunk. Check with the analysis.' },
    { mistake: 'Splitting everything into tiny parts.', fix: 'Many requests one after the other. Combine what is used together.' },
    { mistake: 'Not handling loading errors.', fix: 'After a deployment, old chunks are missing. Offer reloading.' },
    { mistake: 'Loading the whole library for one function.', fix: 'Import only the necessary part.' },
  ],
  bestPractices: [
    'Split by routes first, then by heavy parts.',
    'Set budgets and keep them close to the actual value.',
    'Preload what is probably needed next.',
    'Keep old chunks on the server for a while.',
    'Look at the analysis regularly.',
  ],
  interview: [
    { level: 'beginner', question: 'What is code splitting?', answer: 'Dividing the JavaScript of an application into several files. At the start, only what is needed for the first page is loaded, and further parts follow when a page or function requires them. This makes the start faster.' },
    { level: 'beginner', question: 'How do you load a page lazily in Angular?', answer: 'In the route with `loadComponent: () => import("./report/report").then((m) => m.Report)`, for a whole area with `loadChildren`. The build creates a file of its own from the dynamic import.' },
    { level: 'intermediate', question: 'When do you use @defer instead of a lazy route?', answer: 'If it is about a part of a page: a chart further down, comments or a dialog. A lazy route divides by pages, `@defer` within a page, with triggers such as "visible" or "on interaction".' },
    { level: 'intermediate', question: 'Why is a component in the initial chunk although it is in a @defer block?', answer: 'It is also used elsewhere statically: in another template, outside the block, in a `viewChild` query, in TypeScript code or via a barrel file that is already loaded. `@defer` can only outsource components that are used exclusively in deferred blocks. The analysis of the bundle shows the import chain.' },
    { level: 'advanced', question: 'How do you find the right granularity of chunks?', answer: 'Based on use: what is always needed together belongs in one chunk. Too large chunks load unused code, too small ones cause many requests, worse compression and waterfalls if a chunk loads further ones. I start with routes, then outsource single large libraries, and look at the network tab for chains. HTTP/2 makes many requests cheaper but not free. Long-lived libraries in a separate chunk are kept in the cache over several releases. Finally, real measurements such as LCP and INP decide.' },
    { level: 'scenario', question: 'The initial bundle has grown from 300 to 900 kB within half a year. How do you proceed?', answer: 'Create an analysis with `--stats-json` and compare it with an older version. Typical finds: a date or chart library statically imported, duplicate versions, a shared module that pulls in everything, locale data for all languages, and pages that are no longer loaded lazily. Remove the largest items first. Then prevent it from recurring: lower the budgets to the new value, output the difference in size in each pull request, and set rules for new dependencies. Measure the effect for users in the field and not only the size.' },
    { level: 'production', question: 'After every release, some users see a blank page when they navigate. The log shows "Failed to fetch dynamically imported module". Explain and solve it.', answer: 'The user still has the old version open, which requests a chunk whose name with the hash no longer exists after the deployment. In the short term: keep the files of earlier versions on the server or the CDN for several days, and deliver `index.html` without caching. In the application: handle errors with `withNavigationErrorHandler`, recognise the failed import and load the target page completely anew, but only once, to avoid a loop. With a service worker, inform the user about new versions. Also check whether missing files are answered with `index.html` and status 200, as that makes the error message misleading. Monitor the frequency per release.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Analysing', task: 'Create an analysis of your application and name the five largest parts with the reason why they are initial.', expected: 'You move at least one into a lazy chunk.' },
    { level: 'intermediate', title: 'Library on demand', task: 'Load an export library only on the click, with preparation and error handling.', expected: 'The network tab shows one request on the first export.' },
    { level: 'advanced', title: 'Budgets', task: 'Set budgets just above the current value and break them on purpose.', expected: 'The build fails with an understandable message.' },
  ],
  quiz: [
    { question: 'What creates a separate chunk?', options: ['Every component', 'A dynamic import()', 'Every service', 'import type'], answer: 1, explanation: 'Static imports remain in the same part.' },
    { question: 'What prevents the outsourcing of a library?', options: ['import type', 'A budget', 'A static import anywhere in the initial part', 'HTTP/2'], answer: 2, explanation: 'A single static import in the initial bundle pulls the library in eagerly, so lazy chunks can no longer split it out.' },
    { question: 'What do budgets do?', options: ['They compress files', 'They load chunks in advance', 'They warn or stop the build when a size is exceeded', 'They limit the number of routes'], answer: 2, explanation: 'This prevents unnoticed growth.' },
  ],
  diagrams: [],
};
