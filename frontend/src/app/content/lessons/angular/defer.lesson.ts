import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'defer',
  title: '@defer',
  level: 'advanced',
  minutes: 15,
  summary: 'The triggers of @defer in detail: idle, viewport, interaction, hover, timer, immediate and when, as well as combining and preloading.',

  definition: [
    'A trigger determines when a `@defer` block loads and displays its content. Before it, `on` stands for an event and `when` for a condition.',
  ],
  why: [
    'The right moment decides: too early costs loading time, too late costs waiting time.',
  ],
  internals: [
    '`on idle` (default): when the browser has nothing to do.',
    '`on viewport`: when the placeholder or a named element becomes visible.',
    '`on interaction`: on a click or keystroke in it. `on hover`: when the pointer is over it or it receives the focus.',
    '`on timer(2s)`: after a time. `on immediate`: directly after the rest has been displayed.',
    '`when condition`: as soon as an expression is true. It is not reset.',
    'Several triggers are connected with "or": `on viewport; on timer(5s)`.',
    '`prefetch on ...` fetches only the code in advance and displays nothing.',
    '`viewport`, `interaction` and `hover` without a name need a `@placeholder` with exactly one root element, which is observed.',
  ],
  syntax: [
    {
      title: 'Overview',
      level: 'beginner',
      language: 'html',
      code: `<button type="button" #more>More</button>

@defer { <app-a /> }
@defer (on viewport) { <app-a /> } @placeholder { <div>here</div> }
@defer (on viewport({ trigger: more, rootMargin: '200px' })) { <app-a /> }
@defer (on interaction(more)) { <app-a /> }
@defer (on hover(more); prefetch on idle) { <app-a /> }
@defer (on timer(2s)) { <app-a /> }
@defer (on immediate) { <app-a /> }
@defer (when ready()) { <app-a /> }
@defer (on viewport; when ready()) { <app-a /> } @placeholder { <div>here</div> }`,
    },
  ],
  examples: [
    {
      title: 'After a time or on interaction',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component } from '@angular/core';

@Component({ selector: 'app-hint', template: \`<p>hint {{ '' }}visible</p>\` })
export class Hint {}

@Component({ selector: 'app-editor', template: \`<p>editor is ready</p>\` })
export class Editor {}

@Component({
  selector: 'app-root',
  imports: [Hint, Editor],
  template: \`
    @defer (on timer(2s)) { <app-hint /> }
    @defer (on interaction) { <app-editor /> } @placeholder { <button type="button">Write a comment</button> }
  \`,
})
export class App {}`,
      output: `[Write a comment]
→ click "Write a comment"
editor is ready
→ wait 2000 ms
hint visible`,
      runnable: true,
      steps: [
        'The button is the placeholder. The click loads the editor and replaces it.',
        'After the replacement, the focus on the button is lost. Set it into the editor, for example with `afterNextRender`.',
        'The hint appears after two seconds, regardless of the interaction.',
      ],
    },
    {
      title: 'Combining display and preloading',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, signal } from '@angular/core';

@Component({ selector: 'app-details', template: \`<p>details</p>\` })
export class Details { constructor() { console.log('created'); } }

@Component({
  selector: 'app-root',
  imports: [Details],
  template: \`
    <button type="button" #open>Open</button>
    <button type="button" (click)="forced.set(true)">Force</button>
    @defer (on interaction(open); when forced(); on timer(10s); prefetch on hover(open)) {
      <app-details />
    } @placeholder { <p>not open</p> }
  \`,
})
export class App { protected readonly forced = signal(false); }`,
      output: `[Open]
[Force]
not open
→ click "Force"
console: created
details
→ click "Open"
(no change)
→ wait 10000 ms
(no change)`,
      runnable: true,
      steps: [
        'Three triggers are possible, and the first that fires wins. After that, the others have no effect.',
        '`prefetch on hover(open)` loads the code as soon as the pointer is over the button. The click then shows the content almost immediately.',
        'The named element `#open` is in the same template. It may also be outside the block.',
      ],
    },
    {
      title: 'Choosing the trigger',
      level: 'advanced',
      language: 'typescript',
      filename: 'page.ts',
      code: `import { Component, input, signal } from '@angular/core';

@Component({ selector: 'app-map', template: \`<p>map</p>\` }) export class LocationMap {}
@Component({ selector: 'app-chat', template: \`<p>chat</p>\` }) export class Chat {}
@Component({ selector: 'app-admin-bar', template: \`<p>admin</p>\` }) export class AdminBar {}
@Component({ selector: 'app-reviews', template: \`<p>reviews</p>\` }) export class Reviews {}

@Component({
  selector: 'app-page',
  imports: [LocationMap, Chat, AdminBar, Reviews],
  template: \`
    <button type="button" #chatButton>Open chat</button>

    <!-- expensive, rarely used: load only on click, fetch on approaching -->
    @defer (on interaction(chatButton); prefetch on hover(chatButton)) { <app-chat /> }

    <!-- further down: shortly before it becomes visible -->
    <div #mapSpace class="map-space"></div>
    @defer (on viewport({ trigger: mapSpace, rootMargin: '300px' })) { <app-map /> }

    <!-- only for some users -->
    @defer (when isAdmin()) { <app-admin-bar /> }

    <!-- probably needed: in the idle time -->
    @defer (on idle) { <app-reviews /> } @placeholder { <div class="reviews-space"></div> }
  \`,
  styles: \`.map-space { min-block-size: 1px; } .reviews-space { min-block-size: 20rem; }\`,
})
export class Page {
  readonly isAdmin = input(false);
  protected readonly unused = signal(0);
}`,
      output: `Start:                        neither chat nor map nor admin bar is loaded
Browser idle:                 reviews
300 px before the map:        map
Pointer over "Open chat":     code of the chat, the click displays it
isAdmin becomes true:         admin bar`,
      steps: [
        '`rootMargin` starts loading before the area is reached, so that it is finished on arrival.',
        '`@defer (when isAdmin())` only saves loading. It is no protection: anyone can fetch the file, and permissions are checked on the server.',
        'Since on touch devices there is no hovering, `interaction` remains the actual trigger there.',
        'Several blocks with `on idle` start at about the same time. Order them by importance.',
      ],
    },
  ],
  lineByLine: [
    { code: 'on viewport', note: 'When visible.' },
    { code: 'on interaction(name)', note: 'Click or keystroke on the named element.' },
    { code: 'when expression', note: 'As soon as the expression is true, once.' },
    { code: 'prefetch on idle', note: 'Only fetches the code.' },
  ],
  realWorld: [
    'Chat windows load on a click.',
    'Maps load shortly before they come into view.',
    'Hints for new users appear after a few seconds.',
  ],
  mistakes: [
    { mistake: '`on viewport` without a placeholder and without a name.', fix: 'Build error, as nothing can be observed.' },
    { mistake: 'Placeholder with several root elements.', fix: 'Exactly one is permitted.' },
    { mistake: '`on immediate` for everything.', fix: 'It loads right after the start. Little is gained.' },
    { mistake: 'Using `when` as a toggle.', fix: 'The block does not return to the placeholder. Put an `@if` inside.' },
  ],
  bestPractices: [
    '`viewport` for content further down, `interaction` for rarely used.',
    'Always consider `prefetch`.',
    'Set the focus properly after an interaction.',
    'Test triggers on touch devices and by keyboard.',
    'Do not confuse loading conditions with permissions.',
  ],
  interview: [
    { level: 'beginner', question: 'Which trigger applies if you only write @defer { ... }?', answer: '`on idle`. The content is loaded as soon as the browser has no urgent work any more, technically with `requestIdleCallback`.' },
    { level: 'beginner', question: 'What does on viewport do?', answer: 'It loads the content when the placeholder or a named element comes into the visible area. Angular uses an `IntersectionObserver` for this. It is suitable for content further down the page.' },
    { level: 'intermediate', question: 'What is the difference between on and when?', answer: '`on` reacts to an event such as visible, click or time. `when` checks a logical expression and fires as soon as it becomes true. Both fire only once. Several are connected with "or".' },
    { level: 'intermediate', question: 'What does prefetch do?', answer: 'It loads the code of the block in advance without displaying it. It has its own trigger: `@defer (on interaction; prefetch on idle)` fetches the code in the idle time, so that the content appears without waiting on the click.' },
    { level: 'advanced', question: 'How would you observe a trigger in a list with 200 rows, each of which has a deferred detail?', answer: 'Each row with `on viewport` creates an observation and later its own block. The code is nevertheless loaded only once, since all use the same component, so only the creation is saved. It is more sensible to question the construction: show the detail only for the selected row with `@if`, inside one `@defer`, or use virtual scrolling. If each row must have its own, `content-visibility: auto` in CSS is cheaper for the rendering. Measure the number of nodes and the duration of creation before deciding.' },
    { level: 'scenario', question: 'Testers report that the chat cannot be opened by keyboard, because it is loaded with on hover. What do you change?', answer: '`hover` reacts to the pointer and to receiving the focus, so loading would happen, but the content appears without an action, and on touch devices it is unclear. Opening should be a deliberate action: a real button with `on interaction`, which works with a click, Enter and the space bar, and `prefetch on hover` in addition. After opening, set the focus into the chat window and return it on closing. Announce loading with `role="status"`. Test with the keyboard, a screen reader and on a telephone.' },
    { level: 'production', question: 'In the field, the analysis shows that the code of the map is loaded on every visit although only 10 % scroll there. What could be the cause?', answer: 'The trigger fires immediately: the placeholder has no height, so that it is in the visible area at the start, or all elements before it are loaded later and it slips into view for a short time. A `rootMargin` that is too large has the same effect. Other causes: `prefetch on idle` fetches the code deliberately, or a static import exists elsewhere. Look at the trigger in the network tab with a recording of the layout. Reserve the heights of all areas, adjust the margin, and consider whether the prefetch is worthwhile with 10 % use. Afterwards compare the transferred bytes per visit.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Six triggers', task: 'Build a page with a block for each trigger and log when each one is created.', expected: 'You can explain the order.' },
    { level: 'intermediate', title: 'Fast opening', task: 'Load a dialog on a click with the code already fetched.', expected: 'In the network tab, the request is before the click.' },
    { level: 'advanced', title: 'Focus', task: 'Set the focus correctly after replacing a placeholder by an editor.', expected: 'The operation works entirely by keyboard.' },
  ],
  quiz: [
    { question: 'What is the default trigger?', options: ['on viewport', 'on idle', 'on immediate', 'when true'], answer: 1, explanation: 'In the idle time of the browser.' },
    { question: 'How are several triggers connected?', options: ['With "and"', 'With "or"', 'Only the last one applies', 'Not permitted'], answer: 1, explanation: 'The first one that fires wins.' },
    { question: 'What does prefetch on hover do?', options: ['It displays the content', 'It deletes the placeholder', 'It only fetches the code', 'It checks permissions'], answer: 2, explanation: 'Displaying has its own trigger.' },
  ],
  diagrams: [],
};
