import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'cdk',
  title: 'CDK',
  level: 'advanced',
  minutes: 20,
  summary: 'Behaviour without a look: overlays, focus management, drag and drop, and virtual scrolling from the Component Dev Kit.',

  definition: [
    'The CDK (Component Dev Kit) is a collection of building blocks for components: positioning, focus, keyboard operation, dragging, virtual lists and more.',
    'It prescribes no design. Angular Material is built on it.',
  ],
  why: [
    'Menus that stay in the visible area, focus traps and fast long lists are hard to write yourself correctly, especially for keyboard and screen reader.',
  ],
  internals: [
    'Parts are imported individually: `@angular/cdk/overlay`, `/a11y`, `/drag-drop`, `/scrolling`, `/dialog`, `/menu`, `/layout`, `/clipboard`.',
    'Overlay needs a little CSS: `@use \'@angular/cdk\'; @include cdk.overlay();` or the prebuilt file.',
    'A11y contains `cdkTrapFocus`, `FocusMonitor`, `LiveAnnouncer` and `ListKeyManager`.',
    'Virtual scrolling only creates the visible rows. It needs a fixed height of the container and usually a fixed row height.',
    '`@angular/aria` complements it with finished patterns such as tabs, combobox and tree without a look.',
    'Many things can now be done by the browser: `<dialog>`, the Popover API and CSS anchor positioning. Check this first.',
    'The examples need the package `@angular/cdk`, which this platform itself does not use.',
  ],
  syntax: [
    {
      title: 'Building blocks',
      level: 'beginner',
      language: 'typescript',
      code: `import { A11yModule, LiveAnnouncer } from '@angular/cdk/a11y';
import { CdkDrag, CdkDropList } from '@angular/cdk/drag-drop';
import { CdkConnectedOverlay, CdkOverlayOrigin } from '@angular/cdk/overlay';
import { CdkFixedSizeVirtualScroll, CdkVirtualForOf, CdkVirtualScrollViewport } from '@angular/cdk/scrolling';

export const overlay = [CdkOverlayOrigin, CdkConnectedOverlay];
export const dragging = [CdkDropList, CdkDrag];
export const longLists = [CdkVirtualScrollViewport, CdkFixedSizeVirtualScroll, CdkVirtualForOf];
export const focus = [A11yModule, LiveAnnouncer];`,
    },
  ],
  examples: [
    {
      title: 'A menu that opens beside a button',
      level: 'beginner',
      language: 'typescript',
      filename: 'info-menu.ts',
      code: `import { Component, signal } from '@angular/core';
import { CdkTrapFocus } from '@angular/cdk/a11y';
import { CdkConnectedOverlay, CdkOverlayOrigin } from '@angular/cdk/overlay';

@Component({
  selector: 'app-info-menu',
  imports: [CdkOverlayOrigin, CdkConnectedOverlay, CdkTrapFocus],
  template: \`
    <button type="button" cdkOverlayOrigin #origin="cdkOverlayOrigin" aria-haspopup="dialog" [attr.aria-expanded]="open()" (click)="open.set(!open())">Info</button>
    <ng-template
      cdkConnectedOverlay
      [cdkConnectedOverlayOrigin]="origin"
      [cdkConnectedOverlayOpen]="open()"
      (overlayOutsideClick)="open.set(false)"
      (detach)="open.set(false)"
    >
      <div class="panel" role="dialog" aria-label="Info" cdkTrapFocus cdkTrapFocusAutoCapture>
        <p>Delivery in three days.</p>
        <button type="button" (click)="open.set(false)">Close</button>
      </div>
    </ng-template>
  \`,
  styles: \`.panel { background: Canvas; color: CanvasText; border: 1px solid; padding: 1rem; }\`,
})
export class InfoMenu { protected readonly open = signal(false); }`,
      output: `Click "Info":      the panel opens below the button, the focus is on "Close"
At the lower edge: the panel opens above the button instead
Escape, "Close" or a click beside it: closed, the focus returns`,
      steps: [
        'The overlay lies outside the component at the end of the `body`. `overflow: hidden` of a parent does not cut it off.',
        'The position adapts to the available space.',
        '`cdkTrapFocusAutoCapture` puts the focus into the panel and returns it when closing.',
        'For a simple hint, the Popover API of the browser is sufficient.',
      ],
    },
    {
      title: 'Sorting by dragging',
      level: 'intermediate',
      language: 'typescript',
      filename: 'task-board.ts',
      code: `import { Component, inject, signal } from '@angular/core';
import { LiveAnnouncer } from '@angular/cdk/a11y';
import { CdkDrag, CdkDragDrop, CdkDragHandle, CdkDropList, moveItemInArray } from '@angular/cdk/drag-drop';

@Component({
  selector: 'app-task-board',
  imports: [CdkDropList, CdkDrag, CdkDragHandle],
  template: \`
    <ul cdkDropList (cdkDropListDropped)="drop($event)">
      @for (task of tasks(); track task; let i = $index, first = $first, last = $last) {
        <li cdkDrag>
          <span cdkDragHandle aria-hidden="true">::</span> {{ task }}
          <button type="button" [disabled]="first" (click)="move(i, i - 1)" [attr.aria-label]="task + ' up'">Up</button>
          <button type="button" [disabled]="last" (click)="move(i, i + 1)" [attr.aria-label]="task + ' down'">Down</button>
        </li>
      }
    </ul>
  \`,
})
export class TaskBoard {
  private readonly announcer = inject(LiveAnnouncer);
  protected readonly tasks = signal<readonly string[]>(['Plan', 'Build', 'Test']);

  protected drop(event: CdkDragDrop<unknown>): void { this.move(event.previousIndex, event.currentIndex); }

  protected move(from: number, to: number): void {
    const copy = [...this.tasks()];                          // moveItemInArray changes the array: use a copy
    moveItemInArray(copy, from, to);
    this.tasks.set(copy);
    void this.announcer.announce(\`\${copy[to]} is now at position \${to + 1} of \${copy.length}\`);
  }
}`,
      output: `Drag "Test" to the top:            Test, Plan, Build
Button "Test down":                Plan, Test, Build
Screen reader:                     "Test is now at position 2 of 3"`,
      steps: [
        'The library takes over moving, the preview and the animation. You only change the data.',
        'Dragging cannot be operated by keyboard. WCAG 2.5.7 therefore requires another way, here the two buttons.',
        '`LiveAnnouncer` reports the result, which is otherwise only visible.',
      ],
    },
    {
      title: 'Ten thousand rows',
      level: 'advanced',
      language: 'typescript',
      filename: 'log-view.ts',
      code: `import { Component, signal, viewChild } from '@angular/core';
import { CdkFixedSizeVirtualScroll, CdkVirtualForOf, CdkVirtualScrollViewport } from '@angular/cdk/scrolling';

interface LogLine { readonly id: number; readonly text: string; }

@Component({
  selector: 'app-log-view',
  imports: [CdkVirtualScrollViewport, CdkFixedSizeVirtualScroll, CdkVirtualForOf],
  template: \`
    <button type="button" (click)="toEnd()">To the end</button>
    <cdk-virtual-scroll-viewport itemSize="24" minBufferPx="240" maxBufferPx="480" tabindex="0" role="region" aria-label="Log" class="log">
      <div *cdkVirtualFor="let line of lines(); trackBy: byId; templateCacheSize: 40" class="line">{{ line.id }} {{ line.text }}</div>
    </cdk-virtual-scroll-viewport>
  \`,
  styles: \`.log { block-size: 480px; } .line { block-size: 24px; overflow: hidden; white-space: nowrap; }\`,
})
export class LogView {
  protected readonly lines = signal<readonly LogLine[]>(Array.from({ length: 10_000 }, (_, i) => ({ id: i + 1, text: 'entry' })));
  private readonly viewport = viewChild.required(CdkVirtualScrollViewport);
  protected readonly byId = (_: number, line: LogLine): number => line.id;
  protected toEnd(): void { this.viewport().scrollToIndex(this.lines().length - 1); }
}`,
      output: `10,000 entries, about 40 rows in the DOM
"To the end": the rows around 10,000 are displayed, still about 40 in the DOM`,
      steps: [
        '`itemSize` must correspond exactly to the height in CSS, otherwise the scrollbar jumps.',
        'The structure directive `*cdkVirtualFor` reuses rows. Therefore they must not hold their own state.',
        'The browser search (Ctrl+F), printing and screen readers see only the rows present. Offer your own search and an export.',
        'For a few hundred rows, `content-visibility: auto` in CSS or pages are usually sufficient.',
      ],
    },
  ],
  lineByLine: [
    { code: 'cdkConnectedOverlay', note: 'Positions content beside an element.' },
    { code: 'cdkTrapFocus', note: 'Keeps the focus within an area.' },
    { code: 'cdkDropList, cdkDrag', note: 'Sort by dragging.' },
    { code: 'cdk-virtual-scroll-viewport', note: 'Only creates visible rows.' },
  ],
  realWorld: [
    'Design systems of companies with their own look.',
    'Kanban boards, log displays and large tables.',
    'Own dropdown menus and autocompletion.',
  ],
  mistakes: [
    { mistake: 'Dragging without an alternative.', fix: 'Not operable for many people. Offer buttons.' },
    { mistake: 'Wrong `itemSize`.', fix: 'The list jumps when scrolling. Measure the real height.' },
    { mistake: 'Forgetting the CSS of the overlay.', fix: 'The content appears at the end of the page. Include the styles.' },
    { mistake: 'Virtual scrolling for 50 rows.', fix: 'Brings only disadvantages. Measure first.' },
  ],
  bestPractices: [
    'Check first whether the browser can already do it.',
    'Wrap the parts in your own components.',
    'Test with keyboard and screen reader.',
    'Import only the required parts.',
    'Update it together with Angular.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the Angular CDK?', answer: 'A collection of building blocks for behaviour of components without a prescribed look, for example overlays, focus traps, drag and drop and virtual scrolling. With it, you build your own components without having to solve the difficult parts yourself.' },
    { level: 'beginner', question: 'What is virtual scrolling?', answer: 'Only the rows in the visible area are created, plus a few before and after. When scrolling, they are reused with new content. A list with 10,000 entries thus remains fast because the DOM contains only a few dozen.' },
    { level: 'intermediate', question: 'Why is an overlay placed at the end of the body?', answer: 'So that it is not cut off by `overflow: hidden` or covered by the stacking order of parent elements. The disadvantage is that styles and the tab order no longer correspond to the place of the button. The focus management must therefore take care of it.' },
    { level: 'intermediate', question: 'What does cdkTrapFocus do, and when is it wrong?', answer: 'It keeps the tab key within an area, for example in a modal dialog, so that the covered page is not reached. It is wrong for non-modal elements such as menus or hints, since users would be trapped there. There must always be a way out with Escape.' },
    { level: 'advanced', question: 'Which disadvantages does virtual scrolling have, and what are the alternatives?', answer: 'The browser search, printing and "select all" do not find the missing rows, screen readers do not know the total number without `aria-rowcount` and `aria-rowindex`, the focus is lost when a focused row is removed, and variable heights are difficult. Alternatives: pages or "load more", filtering on the server, because nobody reads 10,000 rows, or `content-visibility: auto`, in which all nodes exist but are not laid out. I decide by the measured duration of creation and by the way users work.' },
    { level: 'scenario', question: 'A customer demands a board with drag and drop that also works by keyboard and screen reader. How do you build it?', answer: 'The CDK takes over dragging with the pointer. In addition, each card gets a menu "Move to" with column and position, or buttons, which fulfils WCAG 2.5.7 for everybody who cannot drag. The result is announced with `LiveAnnouncer`. The columns are lists with headings. The focus stays on the moved card, for which it must be set again after re-rendering. Changes are displayed immediately and reversed on an error from the server. Test with keyboard, NVDA or VoiceOver, touch and voice control, ideally with people concerned.' },
    { level: 'production', question: 'Your list with virtual scrolling shows entries in the wrong state: expanded rows "jump" to other entries. Explain and correct it.', answer: 'The rows are reused: the same component instance is given other data when scrolling. State that is stored in the row, such as "expanded", stays in the instance and thus appears with another entry. Keep the state outside, for example as a set of ids in a signal, and derive in the row whether it is open. Use `trackBy` with the id. If it must be local, `linkedSignal` resets it when the input changes. If heights change when expanding, the strategy for fixed heights is wrong. Add a test that expands, scrolls away and back.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Menu', task: 'Build a menu with an overlay and close it with Escape and a click beside it.', expected: 'The focus returns to the button.' },
    { level: 'intermediate', title: 'Sorting', task: 'Build a sortable list with dragging, buttons and announcements.', expected: 'It can be operated completely by keyboard.' },
    { level: 'advanced', title: 'Large list', task: 'Display 50,000 rows with a search of your own, and compare creation time and memory with and without virtual scrolling.', expected: 'You state from which number it is worthwhile for you.' },
  ],
  quiz: [
    { question: 'What does the CDK not provide?', options: ['Overlays', 'A finished design', 'Focus traps', 'Drag and drop'], answer: 1, explanation: 'It contains only behaviour.' },
    { question: 'What does WCAG require for drag and drop?', options: ['An animation', 'A larger handle only', 'A way without dragging', 'A sound'], answer: 2, explanation: 'For example, buttons for moving.' },
    { question: 'What must match the CSS height with fixed virtual scrolling?', options: ['tabindex', 'templateCacheSize', 'maxBufferPx', 'itemSize'], answer: 3, explanation: 'Otherwise the calculated position is wrong.' },
  ],
  diagrams: [],
};
