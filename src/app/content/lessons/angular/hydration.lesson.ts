import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'hydration',
  title: 'Hydration',
  level: 'advanced',
  minutes: 20,
  summary: 'Taking over the HTML of the server in the browser without rebuilding it: prerequisites, replaying events, and avoiding mismatches.',

  definition: [
    'Hydration means that Angular reuses the HTML delivered by the server, connects it with the components and adds the event listeners.',
    'It is switched on with `provideClientHydration()`.',
  ],
  why: [
    'Without hydration, Angular would delete the HTML and create it anew. The page would flicker, lose the scroll position and entries, and measurements such as CLS and LCP would be worse.',
  ],
  internals: [
    'Angular walks through the components and expects exactly the DOM nodes that the server has created. If it finds others, it reports NG0500 or a related error.',
    'Typical causes of a mismatch: different values on the server and in the browser, changing the DOM directly, invalid HTML such as `<div>` in `<p>` or a table without `<tbody>`, and tools that change the HTML on the way.',
    'Comments and empty spaces in the HTML belong to the structure. A CDN that removes them breaks hydration.',
    '`withEventReplay()` records clicks made before hydration and executes them afterwards.',
    '`ngSkipHydration` on a component excludes it: it is created anew in the browser.',
    'Answers of `HttpClient` are taken over from the transferred state.',
    'Since Angular 22, incremental hydration is active by default. `withNoIncrementalHydration()` switches it off.',
  ],
  syntax: [
    {
      title: 'Switching on',
      level: 'beginner',
      language: 'typescript',
      code: `import { ApplicationConfig } from '@angular/core';
import { provideClientHydration, withEventReplay, withHttpTransferCacheOptions } from '@angular/platform-browser';

export const appConfig: ApplicationConfig = {
  providers: [
    provideClientHydration(
      withEventReplay(),                                                      // do not lose early clicks
      withHttpTransferCacheOptions({ includeHeaders: ['etag'], filter: (request) => !request.url.includes('/private/') }),
    ),
  ],
};`,
    },
  ],
  examples: [
    {
      title: 'The same first display',
      level: 'beginner',
      language: 'typescript',
      filename: 'greeting.ts',
      code: `import { Component, afterNextRender, signal } from '@angular/core';
import { DatePipe } from '@angular/common';

// Problem: server and browser calculate different values
@Component({ selector: 'app-bad', template: \`<p>{{ now }}</p> <p>{{ lucky }}</p>\` })
export class Bad {
  protected readonly now = new Date().toLocaleTimeString();      // different time and time zone
  protected readonly lucky = Math.random();                      // always different
}

// Solution: first a neutral value, then the real one in the browser
@Component({ selector: 'app-good', imports: [DatePipe], template: \`<p>{{ now() ? (now() | date: 'shortTime') : '--:--' }}</p>\` })
export class Good {
  protected readonly now = signal<Date | null>(null);
  constructor() { afterNextRender(() => this.now.set(new Date())); }
}`,
      output: `Bad:   Server 12:00:00, browser 14:00:03. The text jumps, and the random number changes.
Good:  Server and browser first --:--, shortly afterwards the time of the user.`,
      steps: [
        'Angular replaces different texts without an error, but the user sees a jump.',
        'If the structure differs, for example because of an `@if` with a random value, NG0500 follows.',
        'Values that depend on the browser belong in `afterNextRender`.',
      ],
    },
    {
      title: 'Finding and removing a mismatch',
      level: 'intermediate',
      language: 'html',
      filename: 'page.html',
      code: `<!-- 1) Invalid nesting: the browser closes <p> before <div>, so the structure is different -->
<p>Address <div>Pune</div></p>
<!-- correct: -->
<div>Address <div>Pune</div></div>

<!-- 2) The browser inserts <tbody> itself -->
<table><tr><td>1</td></tr></table>
<!-- correct: -->
<table><tbody><tr><td>1</td></tr></tbody></table>

<!-- 3) A library changes the DOM of the component by itself: exclude only this one -->
<app-legacy-chart ngSkipHydration />`,
      output: `NG0500: During hydration Angular expected <div> but found text.
Angular expected this DOM: ...
Actual DOM is: ...`,
      steps: [
        'The message shows the expected and the actual structure. The first difference is the important one.',
        'In the first two cases, the HTML is invalid. The browser repairs it while reading, the server does not.',
        '`ngSkipHydration` is a makeshift: this component is created anew with all of its children. It is only permitted on components.',
        'Angular checks such nesting during the build in many cases and reports it.',
      ],
    },
    {
      title: 'Transferring your own data',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, PLATFORM_ID, Service, TransferState, inject, makeStateKey, signal } from '@angular/core';
import { isPlatformServer } from '@angular/common';

interface Config { readonly currency: string; }
const CONFIG = makeStateKey<Config>('config');

/** Not loaded with HttpClient, therefore transferred by hand. */
async function readFromDatabase(): Promise<Config> { console.log('expensive query'); return { currency: 'EUR' }; }

@Service()
export class ConfigLoader {
  private readonly state = inject(TransferState);
  private readonly onServer = isPlatformServer(inject(PLATFORM_ID));

  async load(): Promise<Config> {
    const transferred = this.state.get(CONFIG, null);
    if (transferred) { this.state.remove(CONFIG); console.log('taken from the HTML'); return transferred; }     // once, later fresh
    const config = await readFromDatabase();
    if (this.onServer) this.state.set(CONFIG, config);         // is written into the HTML: nothing secret!
    return config;
  }
}

@Component({ selector: 'app-root', template: \`<button type="button" (click)="load()">Load</button> <p>{{ currency() }}</p>\` })
export class App {
  private readonly loader = inject(ConfigLoader);
  protected readonly currency = signal('-');
  constructor() { inject(TransferState).set(CONFIG, { currency: 'INR' }); }        // imitates the state from the server
  protected async load(): Promise<void> { this.currency.set((await this.loader.load()).currency); }
}`,
      output: `[Load]
-
→ click "Load"
console: taken from the HTML
INR
→ click "Load"
console: expensive query
EUR`,
      runnable: true,
      steps: [
        'The first call uses what the server has already determined. There is no second query.',
        'Afterwards the entry is removed, so that later calls receive fresh data.',
        'The state is in a script element in the HTML and readable for everyone. Passwords, tokens and internal data do not belong in it.',
        'For `HttpClient`, Angular does this automatically.',
      ],
    },
  ],
  lineByLine: [
    { code: 'provideClientHydration()', note: 'Reuses the HTML of the server.' },
    { code: 'withEventReplay()', note: 'Executes early clicks afterwards.' },
    { code: 'ngSkipHydration', note: 'Excludes one component.' },
    { code: 'TransferState', note: 'Passes data from the server to the browser.' },
  ],
  realWorld: [
    'All pages rendered on the server, from shops to documentation.',
    'Clicking "Add to cart" while the JavaScript is still loading.',
    'This platform uses hydration with event replay.',
  ],
  mistakes: [
    { mistake: 'Deciding in the template by platform.', fix: 'Structure differs. First display the same, then change.' },
    { mistake: 'Removing comments and spaces in the CDN.', fix: 'Breaks hydration. Switch off this option.' },
    { mistake: 'Putting `ngSkipHydration` on the root.', fix: 'The benefit is lost completely. Only on the component concerned.' },
    { mistake: 'Adding DOM nodes with `document.createElement` in the constructor.', fix: 'Use `afterNextRender`.' },
  ],
  bestPractices: [
    'Write valid HTML.',
    'Move everything that depends on the browser to after the first display.',
    'Pay attention to warnings in the console during development.',
    'Check the jump of the layout with CLS.',
    'Keep the transferred state small.',
  ],
  interview: [
    { level: 'beginner', question: 'What is hydration?', answer: 'Angular takes over the HTML that the server has delivered, assigns the nodes to the components and adds the listeners, instead of creating everything anew. The page becomes usable without flickering.' },
    { level: 'beginner', question: 'What does withEventReplay() do?', answer: 'The HTML is visible before Angular has started. Clicks during this time would be lost. With event replay, they are recorded and executed after hydration.' },
    { level: 'intermediate', question: 'Name three causes for a hydration error.', answer: 'Different values on the server and in the browser, for example time or random numbers that influence the structure, invalid HTML that the browser repairs, such as `<div>` within `<p>`, and changing the DOM directly before hydration. Also a CDN that removes comments or whitespace.' },
    { level: 'intermediate', question: 'When do you use ngSkipHydration?', answer: 'If a component cannot be made compatible in the short term, such as a wrapped library that builds its own DOM. It is then created anew in the browser, including its children. It should remain as small as possible and be given a comment, because it loses the advantage for this area.' },
    { level: 'advanced', question: 'Explain the difference between full hydration, incremental hydration and islands.', answer: 'With full hydration, the code of all components on the page is loaded and connected at the start, even if it is never used. With incremental hydration in Angular, parts marked with `@defer (hydrate on ...)` stay as static HTML until their trigger fires, and only then is their code loaded. The whole remains one application with common injectors and state. Islands, as in Astro, are separate small applications in a static page that know nothing of each other by default. The second saves JavaScript without giving up a common application.' },
    { level: 'scenario', question: 'After switching on a CDN, NG0500 appears in production, but not locally. What do you suspect?', answer: 'The CDN changes the HTML: minifying removes comments and spaces that Angular needs as markers, or a function such as "email obfuscation" or "Rocket Loader" inserts elements and scripts. Compare the answer of the server with that of the CDN using `curl`. Switch off these functions for HTML and leave compression on. Also check whether an old HTML version is cached that no longer matches the new JavaScript. Set `no-cache` for HTML, and add a check after the deployment that loads the page through the CDN and looks for console errors.' },
    { level: 'production', question: 'Analytics shows that users on slow mobile phones click on "Buy" several times, and nothing happens. The page is rendered with SSR. How do you improve it?', answer: 'The page looks finished but is not usable until the JavaScript has been loaded. First switch on `withEventReplay()`, so that the click is not lost. Then shorten the time: reduce the bundle, hydrate areas further down only when needed, and defer third-party scripts. The form should also work without JavaScript if possible, as a normal HTML form. A visible reaction at the click, for example with `:active`, helps. Make sure that several recorded clicks lead to only one order, with a key on the server. Measure INP and the time to the first reaction in the field before and after.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Causing a mismatch', task: 'Build three different mismatches and assign the messages.', expected: 'You correct each one without `ngSkipHydration`.' },
    { level: 'intermediate', title: 'Local settings', task: 'Display a theme stored in `localStorage` without flickering.', expected: 'A small script in the head sets a class before the first display, and hydration works.' },
    { level: 'advanced', title: 'Transferring data', task: 'Transfer data from a source without `HttpClient`, and prove that the browser does not query it again.', expected: 'The log shows one query, on the server.' },
  ],
  quiz: [
    { question: 'What does Angular do with the HTML of the server during hydration?', options: ['It deletes it', 'It reuses it', 'It copies it', 'It hides it'], answer: 1, explanation: 'Only listeners and connections are added.' },
    { question: 'What is a typical cause of NG0500?', options: ['A missing pipe', 'Too large images', 'Invalid nesting such as div in p', 'A slow server'], answer: 2, explanation: 'The browser repairs the HTML, so the structure differs.' },
    { question: 'What must not be in TransferState?', options: ['Product names', 'The currency', 'Texts', 'Secrets such as tokens'], answer: 3, explanation: 'The state is in the HTML and readable for everyone.' },
  ],
  diagrams: [],
};
