import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'changedetectorref',
  title: 'ChangeDetectorRef',
  level: 'advanced',
  minutes: 15,
  summary: 'Influencing change detection by hand: markForCheck, detectChanges, detach and reattach, and the few cases where this is still needed.',

  definition: [
    '`ChangeDetectorRef` is the access to the view of a component. You get it with `inject(ChangeDetectorRef)`.',
  ],
  why: [
    'With signals, it is hardly necessary. You will find it in older code and in special cases with a very high update rate.',
  ],
  internals: [
    '`markForCheck()` marks the component and its ancestors. The check comes later, in the next run.',
    '`detectChanges()` checks this view and its children immediately and synchronously.',
    '`detach()` takes the view out of the automatic checks. `reattach()` puts it back.',
    '`checkNoChanges()` is intended for tests and development.',
    'In a directive or a pipe, the reference belongs to the component in whose template it is used.',
    '`detectChanges()` on a destroyed view causes an error. Check timers and subscriptions.',
  ],
  syntax: [
    {
      title: 'Methods',
      level: 'beginner',
      language: 'typescript',
      code: `import { ChangeDetectorRef, Component, inject } from '@angular/core';

@Component({ selector: 'app-demo', template: \`\` })
export class Demo {
  private readonly changes = inject(ChangeDetectorRef);
  later(): void { this.changes.markForCheck(); }       // in the next run, combined with others
  now(): void { this.changes.detectChanges(); }        // immediately, only this view and its children
  pause(): void { this.changes.detach(); }
  resume(): void { this.changes.reattach(); this.changes.markForCheck(); }
}`,
    },
  ],
  examples: [
    {
      title: 'markForCheck for code without signals',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ChangeDetectorRef, Component, inject } from '@angular/core';

@Component({
  selector: 'app-root',
  template: \`<button type="button" (click)="load(false)">Without</button> <button type="button" (click)="load(true)">With</button> <p>{{ text }}</p>\`,
})
export class App {
  private readonly changes = inject(ChangeDetectorRef);
  protected text = 'empty';
  protected load(mark: boolean): void {
    setTimeout(() => { this.text = mark ? 'loaded with mark' : 'loaded without'; if (mark) this.changes.markForCheck(); }, 100);
  }
}`,
      output: `[Without] [With]
empty
→ click "Without"
(no change)
→ wait 100 ms
(no change)
→ click "With"
loaded without
→ wait 100 ms
loaded with mark`,
      runnable: true,
      steps: [
        'Without the marking, the new text appears only with the next click.',
        'If `text` were a signal, neither the reference nor the call would be necessary.',
      ],
    },
    {
      title: 'detectChanges: needing the DOM immediately',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ChangeDetectorRef, Component, ElementRef, Injector, afterNextRender, inject, signal, viewChild } from '@angular/core';

@Component({
  selector: 'app-root',
  template: \`<button type="button" (click)="edit()">Edit</button> <button type="button" (click)="editModern()">Edit modern</button>
    @if (open()) { <label for="n">Name</label> <input id="n" #field> }\`,
})
export class App {
  private readonly changes = inject(ChangeDetectorRef);
  private readonly injector = inject(Injector);
  protected readonly open = signal(false);
  private readonly field = viewChild<ElementRef<HTMLInputElement>>('field');

  protected edit(): void {
    this.open.set(true);
    console.log('before', !!this.field());
    this.changes.detectChanges();                          // the input now exists
    console.log('after', !!this.field());
    this.field()?.nativeElement.focus();
    this.open.set(false);
  }

  protected editModern(): void {
    this.open.set(true);
    afterNextRender(() => { this.field()?.nativeElement.focus(); console.log('focused', document.activeElement?.id); }, { injector: this.injector });
  }
}`,
      output: `[Edit] [Edit modern]
→ click "Edit"
console: before false
console: after true
→ click "Edit modern"
console: focused n
[Edit] [Edit modern] Name []`,
      runnable: true,
      steps: [
        'After setting the signal, the DOM is still old. `detectChanges()` updates it immediately.',
        '`afterNextRender` waits for the regular run. It is clearer and does not cause an additional check.',
        'Several `detectChanges()` in a loop are expensive, since each one is a full check of the view.',
      ],
    },
    {
      title: 'detach: slowing down a flood of values',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ChangeDetectorRef, Component, DestroyRef, Directive, DoCheck, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { auditTime, interval, map, take } from 'rxjs';

const counts: Record<string, number> = {};
@Directive({ selector: '[probe]' })
export class Probe implements DoCheck { readonly probe = input.required<string>(); ngDoCheck(): void { counts[this.probe()] = (counts[this.probe()] ?? 0) + 1; } }

const values$ = interval(5).pipe(take(100), map((n) => n + 1));          // 200 values per second

@Component({ selector: 'app-detached', imports: [Probe], template: \`<i probe="detached"></i><p>detached {{ value }}</p>\` })
export class Detached {
  private readonly changes = inject(ChangeDetectorRef);
  protected value = 0;
  constructor() {
    this.changes.detach();                                                // no automatic check any more
    const values = values$.subscribe((v) => (this.value = v));
    const timer = setInterval(() => this.changes.detectChanges(), 200);   // own rhythm
    inject(DestroyRef).onDestroy(() => { clearInterval(timer); values.unsubscribe(); });
  }
}

@Component({ selector: 'app-sampled', imports: [Probe], template: \`<i probe="sampled"></i><p>sampled {{ value() }}</p>\` })
export class Sampled { protected readonly value = toSignal(values$.pipe(auditTime(200)), { initialValue: 0 }); }

@Component({ selector: 'app-root', imports: [Detached, Sampled], template: \`<button type="button" (click)="show.set(true)">Start</button> @if (show()) { <app-detached /> <app-sampled /> } <button type="button" (click)="report()">Report</button>\` })
export class App {
  protected readonly show = signal(false);
  protected report(): void { console.log('few checks:', Object.values(counts).every((n) => n < 8)); }
}`,
      output: `[Start] [Report]
→ click "Start"
[Start]
sampled 0
[Report]
→ wait 1000 ms
detached 100
sampled 100
→ click "Report"
console: few checks: true`,
      runnable: true,
      steps: [
        '100 values lead to only a few checks in both cases.',
        'With `detach()`, the component itself is responsible for every update, and forgetting one means outdated data.',
        'The second variant limits the stream before it reaches the signal. It is shorter and needs no access to the view.',
        'When the source ends, `auditTime` still delivers the value it holds back, so the sampled value also reaches 100. The detached component shows nothing until its first own check at 200 ms.',
      ],
    },
  ],
  lineByLine: [
    { code: 'markForCheck()', note: 'Check me in the next run.' },
    { code: 'detectChanges()', note: 'Check me now.' },
    { code: 'detach() / reattach()', note: 'Take the view out and put it back.' },
    { code: 'inject(ChangeDetectorRef)', note: 'Access to the own view.' },
  ],
  realWorld: [
    'Older components with `OnPush` and subscriptions.',
    'Wrappers for libraries that report changes outside Angular.',
    'Displays with hundreds of values per second.',
  ],
  mistakes: [
    { mistake: 'Using `detectChanges()` against NG0100.', fix: 'The cause remains. Correct the data flow.' },
    { mistake: '`detectChanges()` after the component has been destroyed.', fix: 'Error. End the timer and subscription.' },
    { mistake: 'Forgetting `reattach()`.', fix: 'The component never updates again.' },
    { mistake: 'Calling `markForCheck()` and immediately reading the DOM.', fix: 'The check comes later. Use `afterNextRender`.' },
  ],
  bestPractices: [
    'Prefer signals, so that you do not need it.',
    'Prefer `markForCheck()` to `detectChanges()`.',
    'Limit the rate of data before it reaches the component.',
    'Comment on every use with the reason.',
    'Remove it when converting to signals.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the ChangeDetectorRef?', answer: 'An object with which you influence the check of the own component view. With `markForCheck()` you mark it for the next run, with `detectChanges()` you check it immediately, and with `detach()` you exclude it from the automatic checks.' },
    { level: 'beginner', question: 'What is the difference between markForCheck and detectChanges?', answer: '`markForCheck()` only marks the component and its ancestors, and the check takes place in the next run together with others. `detectChanges()` checks synchronously this view and its children, regardless of the ancestors. The first is the gentle default, the second a special case.' },
    { level: 'intermediate', question: 'Why is ChangeDetectorRef rarely needed with signals?', answer: 'A signal knows its readers and marks them itself when it changes. The main reason for `markForCheck()`, asynchronous changes to plain fields, no longer applies. Only wrappers of external libraries and special cases remain.' },
    { level: 'intermediate', question: 'What does detach() do, and what must be observed?', answer: 'The view is no longer checked automatically, even if it has been marked. You update it with `detectChanges()` or put it back with `reattach()`. Child components are also affected. If you forget the update, the display is permanently outdated.' },
    { level: 'advanced', question: 'What happens internally with detectChanges() in a component whose ancestors are marked?', answer: 'Only the view itself and its children are refreshed, starting at this point. The ancestors remain marked and are checked in the regular run, in which this component may be checked again if it is marked again. Hooks such as `ngDoCheck` of the component itself are not called, since they belong to the check of the parent view. In development mode, the check for changes follows as well. So the double work is the price for the immediacy.' },
    { level: 'scenario', question: 'In a code review you find twelve detectChanges() calls in one component. What do you do?', answer: 'Ask for the reason for each. Typical ones are: fields that are changed asynchronously, which become signals, suppressed NG0100 errors, which point to a wrong data flow, and access to the DOM directly after a change, for which `afterNextRender` is suitable. Convert the state to signals and remove the calls one by one, secured by tests for the updates. If one remains, it gets a comment. Measure the number of checks before and after, to show the benefit.' },
    { level: 'production', question: 'The monitoring reports "ViewDestroyedError: Attempt to use a destroyed view" thousands of times. How do you analyse it?', answer: 'A callback calls `detectChanges()` after the component has been removed: a timer, a subscription without an end or a promise. The stack shows the component. End the source with `takeUntilDestroyed()` or `DestroyRef.onDestroy`, which is also the cure for the memory leak behind it. For promises, which cannot be ended, set a signal instead, as setting it after destruction does no harm. Do not simply catch the error or check `destroyed` everywhere. Then search for the same pattern in other components and add a test that destroys the component while a request is running.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Removing it', task: 'Take an older component with `markForCheck()` in three places and convert it to signals.', expected: 'The reference is no longer injected, and the behaviour remains.' },
    { level: 'intermediate', title: 'Focus', task: 'Set the focus on a field that only appears with a click, once with `detectChanges()` and once with `afterNextRender()`.', expected: 'You justify which one you would use.' },
    { level: 'advanced', title: 'High rate', task: 'Display a stream with 500 values per second without jerking.', expected: 'At most ten checks per second, and the last value is displayed at the end.' },
  ],
  quiz: [
    { question: 'What does markForCheck() do?', options: ['It checks immediately', 'It marks for the next run', 'It switches checking off', 'It destroys the view'], answer: 1, explanation: 'The check follows later.' },
    { question: 'What is preferable to frequent detectChanges() calls?', options: ['detach()', 'NgZone.run()', 'Signals', 'setTimeout'], answer: 2, explanation: 'They mark their readers themselves.' },
    { question: 'What happens to a detached view when it is marked?', options: ['It is checked immediately', 'It is not checked automatically', 'It is destroyed', 'An error occurs'], answer: 1, explanation: 'Only `detectChanges()` or `reattach()` helps.' },
  ],
  diagrams: [],
};
