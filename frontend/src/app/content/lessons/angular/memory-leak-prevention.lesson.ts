import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'memory-leak-prevention',
  title: 'Preventing Memory Leaks',
  level: 'intermediate',
  minutes: 20,
  summary: 'Recognising, finding and avoiding leaks in Angular: subscriptions, listeners, timers and caches, measured with the browser tools.',

  definition: [
    'A memory leak occurs when something that is no longer needed is still referenced. The garbage collection then cannot remove it.',
  ],
  why: [
    'Single page applications run for hours without reloading. Small leaks add up until the page becomes slow or crashes.',
    'Often the bigger problem is that forgotten callbacks keep working: double requests and messages.',
  ],
  internals: [
    'Typical sources: subscriptions to long-lived streams, `addEventListener` on `window`, `setInterval`, observers such as `IntersectionObserver`, libraries such as charts and maps, and unlimited caches.',
    'A subscription to something that belongs to the component itself is harmless, as both disappear together. It is dangerous if the source lives longer: root services, the router, `window`.',
    'Angular removes listeners from the template and `host` itself, as well as `effect`, `toSignal`, the async pipe and resources.',
    'For everything else there is `DestroyRef.onDestroy`.',
    'To find them: repeat an action, trigger the garbage collection, and compare heap snapshots in the DevTools. "Detached" elements and growing numbers of component instances are suspicious.',
    'Memory that rises and then falls again is normal.',
  ],
  syntax: [
    {
      title: 'What cleans itself up',
      level: 'beginner',
      language: 'typescript',
      code: `import { Component, DestroyRef, ElementRef, afterNextRender, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { fromEvent } from 'rxjs';

@Component({ selector: 'app-size', template: \`{{ width() }}\`, host: { '(window:resize)': 'update()' } })     // automatically
export class Size {
  protected readonly width = signal(0);
  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);
    fromEvent(document, 'visibilitychange').pipe(takeUntilDestroyed()).subscribe();       // with an operator
    afterNextRender(() => {
      const observer = new ResizeObserver(() => this.update());
      observer.observe(element);
      destroyRef.onDestroy(() => observer.disconnect());                                  // by hand
    });
  }
  protected update(): void { this.width.set(window.innerWidth); }
}`,
    },
  ],
  examples: [
    {
      title: 'A leak and its repair',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, Service, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject } from 'rxjs';

@Service()
export class News {
  readonly messages = new Subject<string>();              // lives as long as the application
}

@Component({ selector: 'app-leaky', template: \`<p>leaky</p>\` })
export class Leaky { constructor() { inject(News).messages.subscribe((m) => console.log('leaky hears', m)); } }

@Component({ selector: 'app-clean', template: \`<p>clean</p>\` })
export class Clean { constructor() { inject(News).messages.pipe(takeUntilDestroyed()).subscribe((m) => console.log('clean hears', m)); } }

@Component({
  selector: 'app-root',
  imports: [Leaky, Clean],
  template: \`<button type="button" (click)="open.set(!open())">Toggle</button> <button type="button" (click)="news.messages.next('hello')">Send</button> @if (open()) { <app-leaky /> <app-clean /> }\`,
})
export class App { protected readonly news = inject(News); protected readonly open = signal(false); }`,
      output: `[Toggle] [Send]
→ click "Toggle"
leaky
clean
→ click "Toggle"
(no change)
→ click "Toggle"
leaky
clean
→ click "Send"
console: leaky hears hello
console: leaky hears hello
console: clean hears hello`,
      runnable: true,
      steps: [
        'After opening twice, the leaky component hears the message twice, although only one is visible.',
        'The service holds the callback, and the callback holds the component. So nothing is released.',
        '`takeUntilDestroyed()` is the whole repair.',
      ],
    },
    {
      title: 'Other sources than RxJS',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, DestroyRef, Service, inject, signal } from '@angular/core';

/** Stands for a chart library with its own memory. */
export class Chart {
  static living = 0;
  constructor() { Chart.living++; }
  destroy(): void { Chart.living--; }
}

@Service()
export class Registry { readonly callbacks = new Set<() => void>(); }

@Component({ selector: 'app-report', template: \`<p>report</p>\` })
export class Report {
  constructor() {
    const destroyRef = inject(DestroyRef);
    const registry = inject(Registry);

    const chart = new Chart();
    destroyRef.onDestroy(() => chart.destroy());

    const callback = () => undefined;
    registry.callbacks.add(callback);
    destroyRef.onDestroy(() => registry.callbacks.delete(callback));

    const timer = setInterval(() => console.log('tick'), 100);
    destroyRef.onDestroy(() => clearInterval(timer));
  }
}

@Component({
  selector: 'app-root',
  imports: [Report],
  template: \`<button type="button" (click)="open.set(!open())">Toggle</button> <button type="button" (click)="check()">Check</button> @if (open()) { <app-report /> }\`,
})
export class App {
  private readonly registry = inject(Registry);
  protected readonly open = signal(false);
  protected check(): void { console.log('charts', Chart.living, 'callbacks', this.registry.callbacks.size); }
}`,
      output: `[Toggle] [Check]
→ click "Toggle"
report
→ wait 100 ms
console: tick
→ click "Check"
console: charts 1 callbacks 1
console: tick
→ click "Toggle"
(no change)
→ click "Check"
console: charts 0 callbacks 0
→ wait 300 ms
(no change)`,
      runnable: true,
      steps: [
        'Each resource is released directly next to where it was created. So nothing is forgotten.',
        'After closing, there are no charts, no callbacks and no ticks.',
        'The same applies to `IntersectionObserver`, `WebSocket`, `BroadcastChannel` and `URL.createObjectURL`.',
      ],
    },
    {
      title: 'A test against leaks, and caches',
      level: 'advanced',
      language: 'typescript',
      filename: 'leak-test.ts',
      code: `import { Subject, Subscription } from 'rxjs';

/** Opens and closes several times. Afterwards as many subscribers must be registered as before. */
export function assertNoLeak(name: string, source: { observed: boolean }, open: () => { close(): void }): void {
  const before = source.observed;
  for (let i = 0; i < 20; i++) open().close();
  console.log(name, source.observed === before ? 'ok' : 'LEAK');
}

const bus = new Subject<string>();
assertNoLeak('good page', bus, () => { const s: Subscription = bus.subscribe(); return { close: () => s.unsubscribe() }; });
assertNoLeak('bad page', bus, () => { bus.subscribe(); return { close: () => undefined }; });

/** A cache with an upper limit: removes the entry not used for the longest time (LRU). */
export class LruCache<K, V> {
  private readonly entries = new Map<K, V>();
  constructor(private readonly limit: number) {}
  get(key: K): V | undefined {
    const value = this.entries.get(key);
    if (value !== undefined) { this.entries.delete(key); this.entries.set(key, value); }      // move to the end
    return value;
  }
  set(key: K, value: V): void {
    this.entries.delete(key);
    this.entries.set(key, value);
    if (this.entries.size > this.limit) this.entries.delete(this.entries.keys().next().value as K);
  }
  get keys(): string { return [...this.entries.keys()].join(' '); }
}

const cache = new LruCache<string, number>(3);
cache.set('a', 1); cache.set('b', 2); cache.set('c', 3);
cache.get('a');                                     // a is used again
cache.set('d', 4);
console.log('cache contains', cache.keys);

// WeakMap: the entry disappears with its key
const notes = new WeakMap<object, string>();
let element: object | null = { id: 1 };
notes.set(element, 'extra data');
console.log('has an entry', notes.has(element));
element = null;                                     // can now be collected, including the entry
console.log('reference removed', element === null);`,
      output: `good page ok
bad page LEAK
cache contains c a d
has an entry true
reference removed true`,
      runnable: true,
      steps: [
        'The test opens and closes repeatedly and compares the state before and after. This makes leaks reproducible.',
        'A cache without a limit is also a leak. "b" was not used for the longest time and was removed.',
        'A `WeakMap` does not hold its keys. It is suitable for additional data about elements.',
      ],
    },
  ],
  lineByLine: [
    { code: 'inject(DestroyRef).onDestroy(fn)', note: 'Cleans up when destroying.' },
    { code: 'takeUntilDestroyed()', note: 'Ends a stream with the component.' },
    { code: 'subject.observed', note: 'States whether somebody is subscribed.' },
    { code: 'WeakMap', note: 'Does not hold its keys in memory.' },
  ],
  realWorld: [
    'Screens in production halls run for weeks without a restart.',
    'Mail programs and dashboards stay open all day.',
    'Mobile devices close pages with too much memory.',
  ],
  mistakes: [
    { mistake: 'Chart or map libraries without `destroy()`.', fix: 'Large objects remain. Release them in `onDestroy`.' },
    { mistake: '`addEventListener` with an arrow function and `removeEventListener` with a different one.', fix: 'Nothing is removed. Keep the reference, or use an `AbortSignal`.' },
    { mistake: 'Judging by the memory curve without garbage collection.', fix: 'First trigger the collection, then compare.' },
    { mistake: 'Caches without a limit.', fix: 'State a size and an expiry.' },
  ],
  bestPractices: [
    'Register the cleaning up directly where something is created.',
    'Prefer the means that clean up on their own.',
    'Repeat important workflows in a test twenty times.',
    'Use lint rules for subscriptions without an end.',
    'Monitor the memory of long-running pages.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a memory leak in a web application?', answer: 'Memory that is no longer needed but cannot be released because there is still a reference to it. Example: a component that is no longer displayed, but whose callback is registered in a service.' },
    { level: 'beginner', question: 'Which things does Angular clean up by itself?', answer: 'Event bindings in the template and in `host`, effects, subscriptions through the async pipe and `toSignal`, and resources. Subscriptions by hand, timers, native listeners, observers and external libraries must be cleaned up by you.' },
    { level: 'intermediate', question: 'When is a subscription without unsubscribing harmless?', answer: 'If the source ends on its own, such as an HTTP request, or if it lives only as long as the component, such as the `valueChanges` of its own form. It is dangerous for sources that live longer, such as root services or router events. Since this distinction is easily wrong, many teams always end subscriptions.' },
    { level: 'intermediate', question: 'How do you find a memory leak with the DevTools?', answer: 'Open the page, take a heap snapshot, repeat the suspicious action, such as opening and closing, about ten times, trigger the garbage collection and take a second one. In the comparison view, look for classes whose number has grown by ten. "Retainers" shows who holds them. Use a build with readable names, and work without extensions in a private window.' },
    { level: 'advanced', question: 'Why does a closure keep a whole component alive, and how do you avoid this in services?', answer: 'An arrow function that uses `this` holds the component with its template, its inputs and its children. If a long-lived service stores it, all of this stays in memory. Services should return a function for logging off, or Observables that can be ended, or take a `DestroyRef`. A `WeakRef` is possible but makes the behaviour unpredictable. Better still, the service offers a signal, which consumers read without registering themselves permanently.' },
    { level: 'scenario', question: 'A control room display crashes after three days. How do you proceed?', answer: 'Reproduce it faster: increase the rate of the data, and run the display automatically overnight while recording the memory. Compare heap snapshots after one, two and three hours. Typical causes: an ever-growing list of measured values, a chart that keeps all points, logs in the console, and connections re-established without closing the old ones. Limit the history, for example to the last hour, and test again for days. As a safety net, reload the page at a quiet time every night, but this does not replace the repair. Report the memory and crashes to the monitoring.' },
    { level: 'production', question: 'How do you prevent leaks from coming back in a team with many developers?', answer: 'In several layers: lint rules that report subscriptions without `takeUntilDestroyed`, guidelines that prefer `toSignal` and resources, and wrappers for libraries such as charts that clean up themselves. An automatic end-to-end test runs through important pages twenty times, triggers the garbage collection through the DevTools protocol, and fails if memory or the number of DOM nodes rises above a limit. In production, `performance.measureUserAgentSpecificMemory()` is available in some browsers under certain conditions, plus statistics on long sessions. For each leak found, a test is added, and the cause is explained to the team.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Creating and fixing a leak', task: 'Build the first example, find the leak with a heap snapshot and fix it.', expected: 'The number of instances no longer grows.' },
    { level: 'intermediate', title: 'Wrapper for a library', task: 'Write a directive that wraps a chart library and releases it correctly.', expected: 'A counter shows 0 living charts after closing.' },
    { level: 'advanced', title: 'Memory test', task: 'Write an automatic test that opens and closes a page twenty times and compares the number of DOM nodes.', expected: 'The test fails as soon as you install a leak.' },
  ],
  quiz: [
    { question: 'What does Angular not clean up itself?', options: ['(click) in the template', 'effect()', 'setInterval in the constructor', 'toSignal()'], answer: 2, explanation: 'Use `DestroyRef.onDestroy`.' },
    { question: 'Which subscription is the most dangerous without an end?', options: ['of(1)', 'A Subject in a root service', 'An HTTP request', 'The component\'s own form'], answer: 1, explanation: 'The source lives longer than the component.' },
    { question: 'What do you do before comparing heap snapshots?', options: ['Close the browser', 'Trigger the garbage collection', 'Clear the cookies', 'Minimise the window'], answer: 1, explanation: 'Otherwise objects that can be released are counted too.' },
  ],
  diagrams: [],
};
