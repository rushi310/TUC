import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'performance-optimization',
  title: 'Angular Performance Optimization',
  level: 'advanced',
  minutes: 25,
  summary: 'Measuring first, then improving: track, expensive calls in templates, images with NgOptimizedImage, less JavaScript and profiling.',

  definition: [
    'Performance has two parts: how fast the page appears (loading) and how quickly it reacts (interaction).',
    'Important measurements are LCP (largest content visible, good up to 2.5 s), INP (reaction to input, good up to 200 ms) and CLS (layout shift, good up to 0.1).',
  ],
  why: [
    'Slow pages cost customers, and on weak devices they are hardly usable. Optimising without measuring usually improves the wrong thing.',
  ],
  internals: [
    'Lists: `track` with a stable id lets Angular move existing rows instead of recreating them.',
    'Templates: a method is called with every check of the view. `computed` is calculated only when its sources change.',
    'Loading: lazy routes, `@defer`, budgets, prerendering or SSR.',
    'Images: `NgOptimizedImage` (`ngSrc`) sets `loading`, `fetchpriority`, sizes and `srcset`, and warns about mistakes.',
    'Long work blocks the main thread. Divide it up, move it to a web worker, or do less.',
    'Tools: Angular DevTools (which component was checked, how long), the performance panel of Chrome with the Angular track, Lighthouse, and field data.',
    'Always measure in the production build, with a throttled CPU and network.',
  ],
  syntax: [
    {
      title: 'Frequent measures',
      level: 'beginner',
      language: 'typescript',
      code: `import { Component, computed, signal } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';

interface Product { readonly id: number; readonly name: string; readonly price: number; }

@Component({
  selector: 'app-shop',
  imports: [NgOptimizedImage],
  template: \`
    <img ngSrc="/hero.webp" width="1200" height="400" priority alt="Summer sale">
    <p>{{ total() }}</p>
    @for (p of products(); track p.id) { <p>{{ p.name }}</p> }
    @defer (on viewport) { <p>Recommendations</p> } @placeholder { <div class="space"></div> }
  \`,
})
export class Shop {
  protected readonly products = signal<readonly Product[]>([]);
  protected readonly total = computed(() => this.products().reduce((sum, p) => sum + p.price, 0));
}`,
    },
  ],
  examples: [
    {
      title: 'Method or computed',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, computed, signal } from '@angular/core';

let methodCalls = 0;
let computedCalls = 0;
const expensive = (items: readonly number[]): number => items.reduce((a, b) => a + b, 0);

@Component({
  selector: 'app-root',
  template: \`
    <p>{{ sum() }}</p>
    <p>{{ sumByMethod() }}</p>
    <button type="button" (click)="clicks.set(clicks() + 1)">Click {{ clicks() }}</button>
    <button type="button" (click)="report()">Report</button>
  \`,
})
export class App {
  private readonly items = signal([1, 2, 3]);
  protected readonly clicks = signal(0);
  protected readonly sum = computed(() => { computedCalls++; return expensive(this.items()); });
  protected sumByMethod(): number { methodCalls++; return expensive(this.items()); }
  protected report(): void { console.log('computed', computedCalls, '| method more than 3:', methodCalls > 3); }
}`,
      output: `6
6
[Click 0] [Report]
→ click "Click 0"
[Click 1] [Report]
→ click "Click 1"
[Click 2] [Report]
→ click "Click 2"
[Click 3] [Report]
→ click "Report"
console: computed 1 | method more than 3: true`,
      runnable: true,
      steps: [
        'The list never changes. `computed` calculates once, the method with every check.',
        'With three numbers, this is irrelevant. With sorting 5000 entries, it is noticeable.',
        'Signals read in the template such as `clicks()` are cheap. It is about functions that calculate something.',
      ],
    },
    {
      title: 'track decides about the work',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, OnDestroy, input, signal } from '@angular/core';

const log = { created: 0, destroyed: 0 };

@Component({ selector: 'app-row', template: \`{{ name() }} \` })
export class Row implements OnDestroy {
  readonly name = input.required<string>();
  constructor() { log.created++; }
  ngOnDestroy(): void { log.destroyed++; }
}

@Component({
  selector: 'app-root',
  imports: [Row],
  template: \`
    <button type="button" (click)="reload()">Reload</button>
    <p>@for (u of users(); track u) { <app-row [name]="u.name" /> }</p>
    <button type="button" (click)="report('by object')">Object</button>
    <p>@for (u of other(); track u.id) { <app-row [name]="u.name" /> }</p>
  \`,
})
export class App {
  private load() { return [{ id: 1, name: 'Asha' }, { id: 2, name: 'Ben' }, { id: 3, name: 'Chen' }]; }      // new objects each time
  protected readonly users = signal(this.load());
  protected readonly other = signal(this.load());
  protected reload(): void {
    Object.assign(log, { created: 0, destroyed: 0 });
    this.users.set(this.load());
    this.other.set(this.load());
  }
  protected report(text: string): void { console.log(text, 'created', log.created, 'destroyed', log.destroyed); }
}`,
      output: `[Reload]
Asha Ben Chen
[Object]
Asha Ben Chen
→ click "Reload"
console: NG0956: The configured tracking expression (track by identity) caused re-creation of the entire collection of size 3. This is an expensive operation requiring destruction and subsequent creation of DOM nodes, directives, components etc. Please review the "track expression" and make sure that it uniquely identifies items in a collection. Find more at https://v22.angular.dev/errors/NG0956
→ click "Object"
console: by object created 3 destroyed 3`,
      runnable: true,
      steps: [
        'Both lists received new objects with the same content. Together, three rows were recreated.',
        'All three belong to the first list, because `track u` compares the objects. The second keeps its rows thanks to `track u.id`.',
        'In development mode, Angular notices this itself and warns with NG0956 when a whole list is recreated.',
        'Recreating also costs the focus, the scroll position and entries in the rows.',
        '`track $index` is only suitable for lists that never change their order.',
      ],
    },
    {
      title: 'Dividing long work',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, signal } from '@angular/core';

/** Gives the browser the opportunity to react to input. */
const pause = (): Promise<void> => {
  const scheduler = (globalThis as { scheduler?: { yield?: () => Promise<void> } }).scheduler;
  return scheduler?.yield ? scheduler.yield() : new Promise((resolve) => setTimeout(resolve));
};

/** Processes in portions of at most \`budget\` milliseconds. */
export async function inPortions<T>(items: readonly T[], work: (item: T) => void, options: { budget: number; signal?: AbortSignal; progress?: (done: number) => void }): Promise<void> {
  let start = performance.now();
  for (let i = 0; i < items.length; i++) {
    options.signal?.throwIfAborted();
    work(items[i]);
    if (performance.now() - start > options.budget || (i + 1) % 250 === 0) {
      options.progress?.(i + 1);
      await pause();
      start = performance.now();
    }
  }
}

@Component({
  selector: 'app-root',
  template: \`<button type="button" (click)="run()">Start</button> <button type="button" (click)="stop()">Stop</button> <p role="status">{{ text() }}</p>\`,
})
export class App {
  protected readonly text = signal('ready');
  private controller?: AbortController;

  protected async run(): Promise<void> {
    this.controller?.abort();
    const controller = (this.controller = new AbortController());
    const steps: number[] = [];
    try {
      await inPortions(Array.from({ length: 1000 }, (_, i) => i), () => undefined, { budget: 50, signal: controller.signal, progress: (n) => steps.push(n) });
      console.log('portions', steps.join(' '));
      this.text.set('finished');
    } catch { this.text.set('cancelled'); }
  }
  protected stop(): void { this.controller?.abort(); this.text.set('cancelled'); }
}`,
      output: `[Start] [Stop]
ready
→ click "Start"
console: portions 250 500 750 1000
finished`,
      runnable: true,
      steps: [
        'After each portion, the browser can process clicks and draw. INP stays low, although the total duration is slightly longer.',
        '`scheduler.yield()` continues with priority. `setTimeout` is the substitute for browsers without it.',
        'The process can be cancelled, for example when the user changes the input.',
        'For pure calculation that takes several hundred milliseconds, a web worker is better, as it does not block at all.',
      ],
    },
  ],
  lineByLine: [
    { code: 'track item.id', note: 'Recognises entries after reloading.' },
    { code: 'computed(() => ...)', note: 'Calculates only when a source changes.' },
    { code: 'ngSrc ... priority', note: 'Optimised image, preloaded if it is the main one.' },
    { code: 'scheduler.yield()', note: 'Interrupts long work for inputs.' },
  ],
  realWorld: [
    'Shops measure how loading time affects sales.',
    'Dashboards with live data limit the updates.',
    'Mobile users with older devices benefit the most.',
  ],
  mistakes: [
    { mistake: 'Optimising by feeling.', fix: 'First measure, then change one thing, then measure again.' },
    { mistake: 'Measuring in development mode.', fix: 'It contains additional checks. Use the production build.' },
    { mistake: '`track $index` for editable lists.', fix: 'Wrong rows keep state. Use an id.' },
    { mistake: '`priority` on all images.', fix: 'Then none has priority. Only the largest in the visible area.' },
  ],
  bestPractices: [
    'Set goals and budgets, and check them in the pipeline.',
    'Reduce JavaScript first.',
    'Give images and embedded content fixed dimensions.',
    'Load only the data that is displayed.',
    'Collect field data, because your computer is faster than that of the users.',
  ],
  interview: [
    { level: 'beginner', question: 'Why does @for need a track expression?', answer: 'So that Angular can assign entries to the existing rows after a change. With a stable id, only new rows are created, removed ones deleted and the others moved. Without a suitable expression, everything would be rebuilt after each reload.' },
    { level: 'beginner', question: 'Why should you not call expensive methods in the template?', answer: 'They run at every check of the view, even if their result has not changed. Use `computed`, which stores the result and calculates again only when a signal read in it changes, or a pure pipe.' },
    { level: 'intermediate', question: 'What does NgOptimizedImage do?', answer: 'It loads images outside the visible area later, gives the main image priority with `priority`, requires width and height against layout shifts, and creates suitable sizes with `srcset` if an image service has been set up. During development, it warns about typical mistakes.' },
    { level: 'intermediate', question: 'What do LCP, INP and CLS measure, and how does Angular influence them?', answer: 'LCP: when the largest visible element appears; SSR, small bundles and a preloaded main image help. INP: how long it takes until the page reacts to an input; short tasks, few checks and `@defer` help. CLS: how much content shifts; fixed dimensions and placeholders of the same height help.' },
    { level: 'advanced', question: 'How do you analyse a page whose INP is 600 ms in the field, but which is fast on your computer?', answer: 'First determine the interaction: the `web-vitals` library with attribution provides the element, the type and the division into input delay, processing and presentation. Reproduce it with a throttled CPU (4 to 6 times) in the production build, and record it. A long input delay points to other tasks, such as hydration or third-party scripts, long processing to the handler or a large change detection, and a long presentation to many DOM changes. Depending on this: show feedback immediately and do the rest after `scheduler.yield()`, split components, shorten the list, or remove scripts. Then check the 75th percentile in the field.' },
    { level: 'scenario', question: 'A table with 5000 rows and an input in each takes four seconds to appear. What do you suggest?', answer: 'Nobody edits 5000 rows at the same time. First ask about the task: usually filtering and pages on the server are the best solution. If everything must be in the browser, virtual scrolling with about 40 rows. Display values as text and create an input only for the row being edited. `track` by id, one component per row, and calculations in `computed`. Avoid a form with 15,000 controls. Measure the proportions before: request, creation of the components, and layout. Set a target such as "visible after one second on an average laptop", and secure it with a test.' },
    { level: 'production', question: 'After a release, LCP rises from 2.1 to 3.9 seconds in the field. How do you proceed?', answer: 'Determine which pages, devices and regions are affected and whether the time matches the release. Break LCP down into server response, start of loading, loading duration and display. Compare the two versions: bundle size, number of requests, the main image (missing `priority`, larger file), fonts, new third-party scripts, SSR suddenly switched off, or caching headers changed. If the cause is not clear quickly, roll back, since every hour counts. Correct it, measure in the laboratory with the same conditions and then in the field, where the figures react with a delay. Add a budget and a check for LCP in the pipeline, so that it is noticed before the release.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Measuring', task: 'Record the start of your application with a 4 times throttled CPU, and name the three longest tasks.', expected: 'For each, there is a cause and a suggestion.' },
    { level: 'intermediate', title: 'Faster list', task: 'Improve a list of 2000 entries in three steps and measure each.', expected: 'A table shows the duration before and after each step.' },
    { level: 'advanced', title: 'Images', task: 'Convert all images of a page to `NgOptimizedImage` with suitable priorities.', expected: 'CLS is 0, and only one image has `priority`.' },
  ],
  quiz: [
    { question: 'What comes first when optimising?', options: ['OnPush', 'A web worker', 'Measuring', 'Deleting code'], answer: 2, explanation: 'Otherwise you improve the wrong thing.' },
    { question: 'What is good for track?', options: ['$index', 'A stable id', 'Math.random()', 'The whole object after reloading'], answer: 1, explanation: 'With a stable id, Angular can match items between updates and keep existing DOM rows instead of recreating them.' },
    { question: 'Which image gets priority?', options: ['All images', 'Images at the bottom', 'None', 'The largest image in the visible area at the start'], answer: 3, explanation: 'The largest image visible at load usually determines Largest Contentful Paint, so it should get `priority`.' },
  ],
  diagrams: [],
};
