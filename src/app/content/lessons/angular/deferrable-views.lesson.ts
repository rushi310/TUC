import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'deferrable-views',
  title: 'Deferrable Views',
  level: 'advanced',
  minutes: 15,
  summary: 'Loading and displaying parts of a template later with @defer: the blocks placeholder, loading and error, and what is really outsourced.',

  definition: [
    'A `@defer` block displays its content only when a condition is met, and loads the necessary code only then.',
    'Accompanying blocks: `@placeholder` (before), `@loading` (while loading) and `@error` (if loading fails).',
  ],
  why: [
    'Heavy parts such as charts, editors or comments should not delay the first display.',
  ],
  internals: [
    'The build puts components, directives and pipes that are used only in the block into a separate file.',
    'For this they must be standalone and must not be used directly elsewhere in the same file, neither in the template nor in the class.',
    'Without a trigger, `on idle` applies: as soon as the browser has nothing to do.',
    '`@placeholder (minimum 500ms)` and `@loading (after 100ms; minimum 1s)` prevent flickering.',
    'The content of the accompanying blocks is loaded immediately, so keep them small.',
    'Once displayed, the content remains. `@defer` does not become a placeholder again.',
    'On the server, the placeholder is rendered, unless a `hydrate` trigger is stated.',
    'In tests, the states can be set specifically with `fixture.getDeferBlocks()`.',
  ],
  syntax: [
    {
      title: 'All blocks',
      level: 'beginner',
      language: 'html',
      code: `@defer (on viewport) {
  <app-chart [data]="data()" />
} @placeholder (minimum 300ms) {
  <div class="chart-space">Chart follows</div>
} @loading (after 100ms; minimum 500ms) {
  <p role="status">Loading chart</p>
} @error {
  <p role="alert">The chart could not be loaded.</p>
}`,
    },
  ],
  examples: [
    {
      title: 'Showing something later',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, signal } from '@angular/core';

@Component({ selector: 'app-comments', template: \`<p>3 comments</p>\` })
export class Comments { constructor() { console.log('comments created'); } }

@Component({
  selector: 'app-root',
  imports: [Comments],
  template: \`
    <h1>Article</h1>
    <button type="button" (click)="open.set(!open())">Comments</button>
    @defer (when open()) { <app-comments /> } @placeholder { <p>closed</p> }
  \`,
})
export class App { protected readonly open = signal(false); }`,
      output: `Article
[Comments]
closed
→ click "Comments"
console: comments created
3 comments
→ click "Comments"
(no change)`,
      runnable: true,
      steps: [
        'Before the click, the component does not exist, and its code would not have been loaded either.',
        'After that, the content remains, even if the condition becomes false again. `@defer` is a one-time switch and no replacement for `@if`.',
        'For showing and hiding, combine both: `@defer` outside, `@if` inside.',
      ],
    },
    {
      title: 'Keeping the layout stable',
      level: 'intermediate',
      language: 'typescript',
      filename: 'report.ts',
      code: `import { Component, input } from '@angular/core';

@Component({ selector: 'app-chart', template: \`<svg role="img" aria-label="Sales by month" width="600" height="300"></svg>\`, styles: \`:host { display: block; block-size: 300px; }\` })
export class Chart { readonly data = input.required<readonly number[]>(); }

@Component({
  selector: 'app-report',
  imports: [Chart],
  template: \`
    <h1>Report</h1>
    @defer (on viewport; prefetch on idle) {
      <app-chart [data]="[3, 5, 2]" />
    } @placeholder {
      <div class="space">The chart is loaded when you scroll here.</div>
    } @loading (after 150ms; minimum 400ms) {
      <div class="space" role="status">Loading chart</div>
    } @error {
      <div class="space" role="alert">The chart could not be loaded. Please reload the page.</div>
    }
  \`,
  styles: \`.space { block-size: 300px; display: grid; place-items: center; }\`,
})
export class Report {}`,
      output: `Fast connection: placeholder -> chart (no loading display, because it took less than 150 ms)
Slow connection: placeholder -> "Loading chart" for at least 400 ms -> chart
No connection:   placeholder -> "The chart could not be loaded. Please reload the page."`,
      steps: [
        'All states have the same height, so the text below does not jump.',
        '`after` avoids a loading display that only flashes up. `minimum` ensures that it can be read.',
        '`prefetch on idle` fetches the code in advance, so the user usually does not notice any loading.',
        'The state displays have suitable roles for screen readers.',
      ],
    },
    {
      title: 'What is really outsourced',
      level: 'advanced',
      language: 'typescript',
      filename: 'dependencies.ts',
      code: `import { Component, input, signal, viewChild } from '@angular/core';

@Component({ selector: 'app-heavy', template: \`<p>heavy {{ title() }}</p>\` })
export class Heavy { readonly title = input(''); }

@Component({ selector: 'app-used-twice', template: \`<p>used twice</p>\` })
export class UsedTwice {}

@Component({
  selector: 'app-root',
  imports: [Heavy, UsedTwice],
  template: \`
    <app-used-twice />
    <button type="button" (click)="show.set(true)">Show</button>
    @defer (when show()) {
      <app-heavy title="content" #heavy />
      <app-used-twice />
      <button type="button" (click)="ask()">Ask</button>
    } @placeholder { <p>nothing loaded</p> }
  \`,
})
export class App {
  protected readonly show = signal(false);
  private readonly heavy = viewChild<{ title(): string }>('heavy');     // by name with a type of its own, not by the class
  protected ask(): void { console.log('title', this.heavy()?.title() ?? 'not there'); }
}`,
      output: `used twice
[Show]
nothing loaded
→ click "Show"
heavy content
used twice
[Ask]
→ click "Ask"
console: title content`,
      runnable: true,
      steps: [
        '`Heavy` can be outsourced, because it occurs only within the block.',
        '`UsedTwice` is also used outside and therefore belongs to the initial part. The block cannot change that.',
        '`viewChild(Heavy)` would use the class as a value and prevent the outsourcing. The query by the name `heavy` with an interface avoids this.',
        'The build does not report such a case as an error. Check in the output of `ng build` whether a separate file exists.',
        'In this example, all classes are in one file and thus in one chunk. In a project, each has its own file.',
      ],
    },
  ],
  lineByLine: [
    { code: '@defer { ... }', note: 'Loads and displays the content later.' },
    { code: '@placeholder (minimum ...)', note: 'Content before loading.' },
    { code: '@loading (after ...; minimum ...)', note: 'Display during loading, without flickering.' },
    { code: '@error { ... }', note: 'If loading the code fails.' },
  ],
  realWorld: [
    'Comments, maps, videos and charts below the visible area.',
    'Editors that are opened only on a click.',
    'Rarely used dialogs.',
  ],
  mistakes: [
    { mistake: 'Deferring content that is immediately visible.', fix: 'LCP becomes worse. Only for parts further down or rarely used.' },
    { mistake: 'A placeholder without a height.', fix: 'The page jumps. Reserve the space.' },
    { mistake: 'Using a class of the block in `viewChild` or in the code.', fix: 'No separate file. Query by name or type.' },
    { mistake: 'Expecting `@error` to show errors of requests.', fix: 'It concerns only loading the code. Handle data errors in the component.' },
  ],
  bestPractices: [
    'Use it for large parts with a low priority.',
    'Keep the accompanying blocks light.',
    'Avoid chains of nested blocks with the same trigger.',
    'Check the result in the build output.',
    'Make the states understandable for screen readers.',
  ],
  interview: [
    { level: 'beginner', question: 'What is @defer?', answer: 'A block in the template whose content is loaded and displayed only under a certain condition, for example when it becomes visible. The code of the components in it is put into a separate file, so that the start becomes faster.' },
    { level: 'beginner', question: 'Which accompanying blocks are there?', answer: '`@placeholder` shows something before loading, `@loading` during loading and `@error` if the code could not be loaded. All are optional. With `minimum` and `after`, you control times so that nothing flickers.' },
    { level: 'intermediate', question: 'What is the difference between @defer and @if?', answer: '`@if` creates and removes content but does not change when the code is loaded. `@defer` loads the code later and displays the content once; it is not removed if the condition no longer applies. Often both are used together.' },
    { level: 'intermediate', question: 'What are the prerequisites for a component to be outsourced by @defer?', answer: 'It must be standalone and may be used in the same file only within `@defer` blocks, not elsewhere in the template, not in `viewChild(Class)` and not in the code. It also must not be loaded statically from another initial part of the application.' },
    { level: 'advanced', question: 'How does @defer influence accessibility and search engines, and how do you deal with it?', answer: 'Content that appears later is not announced by screen readers on its own. The loading state needs `role="status"`, and the focus must not be lost when a focused placeholder is replaced. Content that is loaded with `viewport` must also be reachable by keyboard, and a link to an anchor in the block needs the content to exist. The server renders only the placeholder, so important content for search engines is missing. With `hydrate` triggers, the server delivers the real content. Space must be reserved, because jumps disturb everyone and are especially annoying with magnification.' },
    { level: 'scenario', question: 'A colleague has put the header of the start page in @defer "to load it faster". The measured LCP has become worse. Explain it.', answer: 'The header is the first thing visible and probably contains the largest element. With `@defer`, it waits for the application to start, then for the trigger, then for another request. Content in the visible area must be rendered directly, best by the server. `@defer` is intended for things that the user does not need at first. Instead, defer the parts below, preload the main image with `priority`, and reduce the initial bundle. Measure with field data and agree on the rule "nothing above the fold in @defer".' },
    { level: 'production', question: 'After a deployment, the monitoring reports many @error displays in deferred blocks. What happened, and how do you handle it?', answer: 'Users with an older page open request files that no longer exist after the deployment. Keep old files for a while. Since `@error` shows only text, offer a button there that reloads the page, with a hint if entries would be lost. Check whether the CDN answers missing files with `index.html` and status 200, which causes a misleading MIME type error. Also consider blockers and unstable networks, for which a retry helps. Compare the time of the errors with that of the releases, report the file name in the monitoring, and set an alarm for the rate.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Article page', task: 'Defer comments and recommendations with suitable accompanying blocks.', expected: 'The layout does not jump (CLS 0), and the build shows two additional files.' },
    { level: 'intermediate', title: 'Finding the mistake', task: 'Find out why a component is not outsourced although it is in `@defer`.', expected: 'After the correction, it is listed under "Lazy chunk files".' },
    { level: 'advanced', title: 'Testing the states', task: 'Write a test that checks placeholder, loading and finished state.', expected: 'The test uses `getDeferBlocks()` and no real waiting times.' },
  ],
  quiz: [
    { question: 'When is the content of a @defer block removed again?', options: ['When the condition becomes false', 'When leaving the visible area', 'Not by @defer itself', 'After one minute'], answer: 2, explanation: 'It is a one-time switch.' },
    { question: 'What does @error show?', options: ['Loading the code failed', 'A request for data failed', 'A type error', 'A 404 page'], answer: 0, explanation: 'Data errors must be handled by yourself.' },
    { question: 'Which content does not belong in @defer?', options: ['Comments', 'A map further down', 'The main heading at the top', 'A rarely used editor'], answer: 2, explanation: 'It would appear later.' },
  ],
  diagrams: [],
};
