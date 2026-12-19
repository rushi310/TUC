import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'control-flow',
  title: 'Structural Directives and Control Flow',
  level: 'beginner',
  minutes: 30,
  summary: 'Conditions, loops and choices in templates with @if, @for and @switch, why track is important, and how the older *ngIf and *ngFor look.',

  definition: [
    'Control flow decides which parts of a template are displayed and how often. Angular has the blocks `@if`, `@for` and `@switch` for this.',
    'Before version 17, structural directives such as `*ngIf` and `*ngFor` were used. They still work but are deprecated.',
  ],
  why: [
    'Almost every page shows lists, loading states and parts that depend on conditions.',
    'The blocks need no import, are faster, and narrow types as in TypeScript.',
  ],
  internals: [
    '`@if` removes the content completely from the page if the condition is false. Components in it are destroyed. With `[hidden]`, they would remain.',
    '`@for` requires `track`. The expression says how Angular recognises an entry again. If the order changes, elements are moved and not created anew.',
    'In `@for`, the variables `$index`, `$count`, `$first`, `$last`, `$even` and `$odd` are available. With `let i = $index` you give them another name.',
    '`@empty` is displayed if the list is empty.',
    '`@switch` compares with `===`. Cases do not fall through, and several `@case` may share one block. With `@default never;` the compiler checks that all cases are handled. Store the value of a signal with `@let` before, so that it can be narrowed.',
    'With `as`, you store the result of the condition: `@if (user(); as user)`.',
  ],
  syntax: [
    {
      title: 'All blocks',
      level: 'beginner',
      language: 'typescript',
      code: `import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-demo',
  template: \`
    @if (count() > 10) {
      <p>many</p>
    } @else if (count() > 0) {
      <p>some</p>
    } @else {
      <p>none</p>
    }

    @if (user(); as user) { <p>{{ user.name }}</p> }

    @for (course of courses(); track course.id; let i = $index, last = $last) {
      <p>{{ i + 1 }}. {{ course.title }}{{ last ? '.' : ',' }}</p>
    } @empty {
      <p>No courses</p>
    }

    @let s = status();
    @switch (s) {
      @case ('open') { <p>Open</p> }
      @case ('paid') { <p>Paid</p> }
      @default never;
    }
  \`,
})
export class Demo {
  protected readonly count = signal(3);
  protected readonly user = signal<{ name: string } | null>(null);
  protected readonly courses = signal([{ id: 1, title: 'CSS' }]);
  protected readonly status = signal<'open' | 'paid'>('open');
}`,
    },
  ],
  examples: [
    {
      title: 'A list with conditions',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, signal } from '@angular/core';

interface Task { id: number; text: string; done: boolean; }

@Component({
  selector: 'app-root',
  template: \`
    <ol>
      @for (task of tasks(); track task.id) {
        <li>
          {{ task.text }} @if (task.done) { ✓ }
          <button type="button" [attr.aria-label]="'Remove ' + task.text" (click)="remove(task.id)">×</button>
        </li>
      } @empty {
        <li>All done!</li>
      }
    </ol>
    @if (tasks().length > 1) { <p>{{ tasks().length }} tasks</p> }
  \`,
})
export class App {
  protected readonly tasks = signal<readonly Task[]>([
    { id: 1, text: 'Read', done: true },
    { id: 2, text: 'Write', done: false },
  ]);
  protected remove(id: number): void {
    this.tasks.update((list) => list.filter((t) => t.id !== id));
  }
}`,
      output: `Read ✓ [×]
Write [×]
2 tasks
→ click "Remove Read"
(no change)
→ click "Remove Write"
All done!`,
      runnable: true,
      steps: [
        '`@for` creates a list item for each task.',
        '`track task.id` names the unique key of an entry.',
        'After removing the first, only the second remains, and the line with the number disappears. Nothing new is added, so the transcript shows "(no change)".',
        'When the list is empty, `@empty` appears.',
      ],
    },
    {
      title: 'Why track matters',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, signal } from '@angular/core';

interface Guest { id: number; name: string; }

@Component({
  selector: 'app-root',
  template: \`
    <p>By id</p>
    @for (guest of guests(); track guest.id) {
      <p class="id"><input [attr.aria-label]="'Note for ' + guest.name" /> {{ guest.name }}</p>
    }
    <p>By index</p>
    @for (guest of guests(); track $index) {
      <p class="index"><input [attr.aria-label]="'Remark for ' + guest.name" /> {{ guest.name }}</p>
    }
    <button type="button" (click)="reverse()">Reverse</button>
  \`,
})
export class App {
  protected readonly guests = signal<readonly Guest[]>([{ id: 1, name: 'Asha' }, { id: 2, name: 'Ravi' }]);

  protected reverse(): void {
    const first = document.querySelector('p.id');
    this.guests.update((list) => list.toReversed());
    setTimeout(() => console.log('same element, new position:', first === document.querySelectorAll('p.id')[1]));
  }
}`,
      output: `By id
[] Asha
[] Ravi
By index
[] Asha
[] Ravi
[Reverse]
→ type "vegetarian" into "Note for Asha"
[vegetarian] Asha
→ type "vegetarian" into "Remark for Asha"
[vegetarian] Asha
→ click "Reverse"
console: same element, new position: true
[vegetarian] Ravi
[] Asha`,
      runnable: true,
      steps: [
        'The text in the fields is not part of the state but is in the elements themselves.',
        'With `track guest.id`, the element moves together with the guest. The note still stands next to Asha.',
        'With `track $index`, the elements stay in place, and only the names are exchanged. Now "vegetarian" stands next to Ravi: an error.',
        'The same happens with the focus, animations and the internal state of components.',
        '`$index` is suitable only for lists that never change their order and have no state.',
      ],
    },
    {
      title: 'States, complete cases, and the old notation',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { NgFor, NgIf, NgSwitch, NgSwitchCase } from '@angular/common';
import { Component, signal } from '@angular/core';

type View =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; items: readonly string[] };

@Component({
  selector: 'app-root',
  imports: [NgIf, NgFor, NgSwitch, NgSwitchCase],
  template: \`
    @let v = view();
    @switch (v.kind) {
      @case ('loading') { <p>Loading…</p> }
      @case ('error') { <p role="alert">{{ v.message }}</p> }
      @case ('ready') {
        @for (item of v.items; track item; let odd = $odd) { <p [class.odd]="odd">{{ item }}</p> }
      }
      @default never(v);
    }

    <!-- Old notation, as found in existing projects -->
    <ng-container [ngSwitch]="v.kind">
      <p *ngSwitchCase="'loading'">old: loading</p>
    </ng-container>
    <ng-container *ngIf="items.length; else none">
      <p *ngFor="let item of items; trackBy: byValue; let i = index">old: {{ i }} {{ item }}</p>
    </ng-container>
    <ng-template #none><p>old: none</p></ng-template>

    <button type="button" (click)="fail()">Fail</button>
    <button type="button" (click)="finish()">Finish</button>
  \`,
})
export class App {
  protected readonly view = signal<View>({ kind: 'loading' });
  protected items: readonly string[] = [];
  protected readonly byValue = (_index: number, item: string) => item;

  protected fail(): void { this.view.set({ kind: 'error', message: 'Offline' }); }
  protected finish(): void {
    this.items = ['CSS', 'Java'];
    this.view.set({ kind: 'ready', items: this.items });
  }
}`,
      output: `Loading…
old: loading
old: none
[Fail] [Finish]
→ click "Fail"
Offline
→ click "Finish"
CSS
Java
old: 0 CSS
old: 1 Java`,
      runnable: true,
      steps: [
        '`@switch` narrows the union: `v.message` exists only in the case "error".',
        '`@default never(v);` reports an error when building, if a new kind is not handled. For objects you name the variable whose type must then be used up, and for simple values `@default never;` is enough.',
        'In the old notation, the "else" part needs an `<ng-template>` with a name.',
        '`trackBy` was voluntary and was often forgotten, whereas `track` is compulsory.',
        '`ng generate @angular/core:control-flow` converts old templates automatically.',
      ],
    },
  ],
  lineByLine: [
    { code: '@for (task of tasks(); track task.id)', note: 'A loop with a unique key.' },
    { code: 'let i = $index', note: 'The position, beginning with 0.' },
    { code: '@if (user(); as user)', note: 'Checks and stores the value in one step.' },
    { code: '@default never;', note: 'Checks completeness when compiling.' },
  ],
  realWorld: [
    'Almost every page with data consists of the states loading, error, empty and filled. All four should be designed.',
    'For lists with thousands of entries, virtual scrolling from the CDK complements `@for`.',
    'With `@defer`, there is a further block that loads its content later.',
  ],
  mistakes: [
    { mistake: '`track $index` for lists that are sorted or filtered.', fix: 'Use a unique id.' },
    { mistake: '`track item` with objects that are created anew at every loading.', fix: 'Angular then builds everything anew. Use `track item.id`.' },
    { mistake: 'Double keys.', fix: 'Angular warns in the console. The key must be unique.' },
    { mistake: 'Using `@if` to hide parts whose input should be kept.', fix: 'The state is lost. Keep it outside, or hide with `[hidden]`.' },
    { mistake: 'An `@` as text in the template.', fix: 'Write `&#64;`, for example in email addresses.' },
  ],
  bestPractices: [
    'Use the blocks instead of the old directives.',
    'Always track by a stable id.',
    'Handle loading, error and empty visibly.',
    'Describe states as a union and display them with `@switch`.',
    'Calculate filtered and sorted lists in `computed`, not in the template.',
  ],
  interview: [
    { level: 'beginner', question: 'How do you display a list in Angular?', answer: 'With `@for (item of items(); track item.id) { … }`. `track` names a unique key and is compulsory. Within the block, variables such as `$index` and `$last` are available. With `@empty`, you add what appears for an empty list.' },
    { level: 'beginner', question: 'What is the difference between @if and [hidden]?', answer: '`@if` removes the elements from the page and destroys components in them. Their state is lost, and they cost nothing. `[hidden]` only hides them: they remain, keep their state and are still updated. For rarely needed or expensive parts use `@if`, and for quick switching with state kept, `[hidden]`.' },
    { level: 'intermediate', question: 'Why does @for require a track expression?', answer: 'So that Angular recognises entries again if the list changes. With a unique key, elements are moved, and only new ones are created. Without it, or with a bad one, elements would be rebuilt or wrongly reused: typed text, focus or component state would then belong to the wrong entry. `$index` is suitable only for fixed lists.' },
    { level: 'intermediate', question: 'What are the advantages of the built-in control flow over *ngIf and *ngFor?', answer: 'No import is necessary, and the notation with `@else`, `@empty` and `@switch` is easier to read. The compiler narrows types in the blocks. It creates specialised code, so no directive needs to be loaded, and the algorithm for lists is faster. `track` is compulsory, which avoids a frequent performance error. Existing templates can be converted automatically.' },
    { level: 'advanced', question: 'What happens inside @for when an item moves, and how does it compare with changing identity?', answer: 'Angular compares the keys of the old and the new list, first from both ends and then with the help of a table. With an equal key, the existing view is moved in the DOM, and its context, such as `$index`, is updated. With an unknown key, a new view is created, and missing ones are destroyed. If objects are tracked by reference and the server supplies new ones each time, every key is unknown, and everything is rebuilt, including requests and effects of the child components.' },
    { level: 'scenario', question: 'A table flickers and loses the focus every time new data arrives from the server. What is your diagnosis?', answer: 'Probably it is tracked by the object itself or everything lies in an `@if (!loading())`. In the first case, each response brings new objects, so all rows are rebuilt. Track by the id. In the second, the table disappears while loading. Keep the old data displayed and show an unobtrusive hint. Check with the element panel which nodes flash. Then test with the focus in a field while new data is loaded.' },
    { level: 'production', question: 'How would you migrate 300 templates from *ngIf and *ngFor to the new control flow?', answer: 'With the schematic `ng generate @angular/core:control-flow`, folder by folder, each in its own commit. It converts most automatically, but check the `track` expressions: where there was no `trackBy`, it inserts the item itself, which may be worse than an id. Templates with several structural directives or unusual `ng-template` uses need manual work. Run tests and visual comparisons, then remove `CommonModule` imports no longer needed. A linter rule prevents the old notation from being used again.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Table', task: 'Display a list of students with number, name and mark, and mark the best.', expected: 'An empty list shows a text.' },
    { level: 'intermediate', title: 'Four states', task: 'Build a page with the states loading, error, empty and filled.', expected: 'The state is one union, and a missing case is reported when building.' },
    { level: 'advanced', title: 'Sort and keep', task: 'Build a sortable list with an input field in every row, and show the difference between id and index.', expected: 'You explain the result with a drawing.' },
  ],
  quiz: [
    { question: 'Which key is best for track?', options: ['$index', 'A unique id', 'Math.random()', 'The length of the list'], answer: 1, explanation: 'It stays the same when sorting, filtering and reloading.' },
    { question: 'When is @empty displayed?', options: ['While loading', 'If the list contains nothing', 'On errors', 'Always at the end'], answer: 1, explanation: 'It belongs directly after the @for block.' },
    { question: 'What happens to a component inside @if when the condition becomes false?', options: ['It is hidden', 'It is destroyed', 'It is paused', 'Nothing'], answer: 1, explanation: 'If it becomes true again, a new instance is created.' },
  ],
  diagrams: [],
};
