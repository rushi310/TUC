import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'parent-child-communication',
  title: 'Parent-Child Communication',
  level: 'intermediate',
  minutes: 25,
  summary: 'All ways for components to talk to each other, from inputs and outputs to shared services, and a rule for choosing among them.',

  definition: [
    'Components form a tree. They communicate from parent to child, from child to parent, or between components that are not directly related.',
    'For each direction there is a suitable means: inputs, outputs, template references, queries, projection or a shared service.',
  ],
  why: [
    'If the wrong means is chosen, data exists twice and gets out of step.',
    'A clear direction makes it possible to find out who has changed a value.',
  ],
  internals: [
    'Down: inputs. The parent owns the state, and the child displays it.',
    'Up: outputs. The child reports, and the parent decides.',
    'Both: `model()` with `[(value)]` for components like form fields.',
    'The parent can call methods of a child, with `#ref` in the template or `viewChild()` in the class. This suits actions such as "start" or "focus", but not data.',
    'A service in `providers` of the parent is available to all descendants. Each instance of the parent has its own. Siblings communicate through it as well.',
    'A child can request its parent with `inject(Parent)`. This is useful for components that belong together, such as tabs.',
  ],
  syntax: [
    {
      title: 'The ways at a glance',
      level: 'beginner',
      language: 'typescript',
      code: `import { Component, input, model, output, signal, viewChild } from '@angular/core';

@Component({ selector: 'app-player', template: \`{{ title() }} {{ volume() }}\` })
export class Player {
  readonly title = input.required<string>();   // parent → child
  readonly finished = output<void>();          // child → parent
  readonly volume = model(50);                 // both directions
  play(): void {}                              // called by the parent
}

@Component({
  selector: 'app-demo',
  imports: [Player],
  template: \`
    <app-player #p [title]="song()" [(volume)]="volume" (finished)="next()" />
    <button type="button" (click)="p.play()">Play</button>      <!-- through the reference -->
    <button type="button" (click)="playFromClass()">Play</button>
  \`,
})
export class Demo {
  protected readonly song = signal('Raga');
  protected readonly volume = signal(30);
  private readonly player = viewChild.required(Player);          // in the class
  protected next(): void { this.song.set('Tala'); }
  protected playFromClass(): void { this.player().play(); }
}`,
    },
  ],
  examples: [
    {
      title: 'Down and up',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, computed, input, output, signal } from '@angular/core';

interface Item { readonly id: number; readonly name: string; readonly quantity: number; }

@Component({
  selector: 'app-cart-item',
  template: \`
    {{ item().quantity }} × {{ item().name }}
    <button type="button" [attr.aria-label]="'One more ' + item().name" (click)="more.emit()">+</button>
    <button type="button" [attr.aria-label]="'Remove ' + item().name" (click)="removed.emit()">×</button>
  \`,
})
export class CartItem {
  readonly item = input.required<Item>();
  readonly more = output<void>();
  readonly removed = output<void>();
}

@Component({
  selector: 'app-root',
  imports: [CartItem],
  template: \`
    @for (item of items(); track item.id) {
      <p><app-cart-item [item]="item" (more)="increase(item.id)" (removed)="remove(item.id)" /></p>
    }
    <p>{{ total() }} pieces</p>
  \`,
})
export class App {
  protected readonly items = signal<readonly Item[]>([
    { id: 1, name: 'Pen', quantity: 2 },
    { id: 2, name: 'Book', quantity: 1 },
  ]);
  protected readonly total = computed(() => this.items().reduce((sum, i) => sum + i.quantity, 0));

  protected increase(id: number): void {
    this.items.update((list) => list.map((i) => (i.id === id ? { ...i, quantity: i.quantity + 1 } : i)));
  }
  protected remove(id: number): void { this.items.update((list) => list.filter((i) => i.id !== id)); }
}`,
      output: `2 × Pen [+] [×]
1 × Book [+] [×]
3 pieces
→ click "One more Pen"
3 × Pen [+] [×]
4 pieces
→ click "Remove Book"
3 pieces`,
      runnable: true,
      steps: [
        'Only the parent changes the list. The children do not know that there is one.',
        'The child reports "one more", and the parent knows from the loop which entry is meant.',
        'The total is right at once, since there is only one source.',
      ],
    },
    {
      title: 'A service for siblings',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, Injectable, computed, inject, input, signal } from '@angular/core';

@Injectable()                                         // not global: provided by the page
export class FilterState {
  private readonly selectedTags = signal<ReadonlySet<string>>(new Set());
  readonly tags = computed(() => [...this.selectedTags()]);
  toggle(tag: string): void {
    this.selectedTags.update((s) => {
      const next = new Set(s);
      if (!next.delete(tag)) next.add(tag);
      return next;
    });
  }
}

@Component({
  selector: 'app-tag-bar',
  template: \`@for (t of ['css', 'java']; track t) { <button type="button" (click)="state.toggle(t)">{{ list() }} {{ t }}</button> }\`,
})
export class TagBar {
  readonly list = input.required<string>();
  protected readonly state = inject(FilterState);
}

@Component({ selector: 'app-summary', template: \`<p>{{ state.tags().join(' + ') || 'no filter' }}</p>\` })
export class Summary { protected readonly state = inject(FilterState); }

@Component({
  selector: 'app-search-page',
  imports: [TagBar, Summary],
  providers: [FilterState],                           // an instance for each page
  template: \`<app-tag-bar [list]="list()" /> <app-summary />\`,
})
export class SearchPage { readonly list = input.required<string>(); }

@Component({
  selector: 'app-root',
  imports: [SearchPage],
  template: \`<app-search-page list="Courses" /> <app-search-page list="Books" />\`,
})
export class App {}`,
      output: `[Courses css] [Courses java]
no filter
[Books css] [Books java]
no filter
→ click "Courses css"
css
→ click "Courses java"
css + java
→ click "Books java"
java
→ click "Courses css"
java`,
      runnable: true,
      steps: [
        'Tag bar and summary are siblings. They share the state through the service and do not know each other.',
        'Through `providers` in the page, each page has its own state. The books are not affected by the courses.',
        'The signal in the service is private. Changes are possible only through `toggle`.',
        'With two levels and little data, inputs and outputs would be just as good and easier to follow.',
      ],
    },
    {
      title: 'Components that belong together',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, InjectionToken, computed, inject, input, signal } from '@angular/core';

// The children know only this contract and not the concrete component
interface TabHost { readonly active: () => string; activate(id: string): void; }
const TAB_HOST = new InjectionToken<TabHost>('TAB_HOST');

@Component({
  selector: 'app-tabs',
  providers: [{ provide: TAB_HOST, useExisting: Tabs }],
  template: '<ng-content />',
})
export class Tabs implements TabHost {
  readonly start = input.required<string>();
  private readonly chosen = signal<string | undefined>(undefined);
  readonly active = computed(() => this.chosen() ?? this.start());
  activate(id: string): void { this.chosen.set(id); }
}

@Component({
  selector: 'button[appTab]',
  host: { type: 'button', role: 'tab', '[attr.aria-selected]': 'selected()', '(click)': 'host.activate(appTab())' },
  template: '<ng-content />{{ selected() ? " *" : "" }}',
})
export class Tab {
  readonly appTab = input.required<string>();
  protected readonly host = inject(TAB_HOST);
  protected readonly selected = computed(() => this.host.active() === this.appTab());
}

@Component({ selector: 'app-tab-panel', host: { role: 'tabpanel' }, template: '@if (visible()) { <ng-content /> }' })
export class TabPanel {
  readonly tab = input.required<string>();
  private readonly host = inject(TAB_HOST);
  protected readonly visible = computed(() => this.host.active() === this.tab());
}

@Component({
  selector: 'app-root',
  imports: [Tabs, Tab, TabPanel],
  template: \`
    <app-tabs start="text">
      <div role="tablist" aria-label="Lesson"><button appTab="text">Text</button> <button appTab="quiz">Quiz</button></div>
      <app-tab-panel tab="text"><p>Read here</p></app-tab-panel>
      <app-tab-panel tab="quiz"><p>Questions here</p></app-tab-panel>
    </app-tabs>
  \`,
})
export class App {}`,
      output: `[Text *] [Quiz]
Read here
→ click "Quiz"
[Text] [Quiz *]
Questions here`,
      runnable: true,
      steps: [
        'Whoever uses the tabs writes no event handlers. The parts find each other through injection.',
        'The token describes what children may do. `useExisting` supplies the already existing component.',
        'If a tab is used outside, an error appears immediately: "No provider for TAB_HOST".',
        'For real use, keyboard operation with arrow keys and the connection through `aria-controls` are still missing. Angular Aria offers finished directives for tabs.',
      ],
    },
  ],
  lineByLine: [
    { code: '(more)="increase(item.id)"', note: 'The parent knows which child reports.' },
    { code: 'providers: [FilterState]', note: 'A separate instance for this part of the tree.' },
    { code: 'useExisting: Tabs', note: 'The token refers to the component itself.' },
    { code: 'viewChild.required(Player)', note: 'Access to the child in the class.' },
  ],
  realWorld: [
    'Forms: the form group provides itself, and the fields in it find it by injection.',
    'Filter bars, tables and page navigation often share a service of the page. In addition, the state belongs in the URL.',
    'Accordions, tabs and menus are built as groups of components.',
  ],
  mistakes: [
    { mistake: 'Siblings talk to each other through `viewChild` and method calls.', fix: 'Put the state in the common parent or a service.' },
    { mistake: 'The child holds a copy of the input and changes it.', fix: 'Report, or use `model()`.' },
    { mistake: 'A global service for the state of one page.', fix: 'Provide it in the page. Otherwise old data remains when the page is opened again.' },
    { mistake: 'A global "event bus" with texts as names.', fix: 'Nobody can see who reacts. Use typed outputs or services.' },
    { mistake: 'Chains of effects that keep two states equal.', fix: 'One state and `computed`.' },
  ],
  bestPractices: [
    'Begin with inputs and outputs.',
    'Use a service only when more than two levels or siblings are involved.',
    'Call methods only for actions, never to pass data.',
    'Provide services as low as possible in the tree.',
    'State that should survive reloading belongs in the URL.',
  ],
  interview: [
    { level: 'beginner', question: 'How does a parent component pass data to a child, and how does the child respond?', answer: 'The parent passes data with inputs: `<app-card [user]="user()" />`. The child reports with outputs: `(removed)="remove($event)"`. The state stays with the parent, who decides about changes. The new value then comes down again as an input. This is called one-way data flow.' },
    { level: 'beginner', question: 'How can two sibling components share data?', answer: 'Either through the common parent: one reports with an output, the parent stores it, and the other gets it as an input. Or through a service with a signal that both inject. The first is easier to follow with few components. The second is better if they are far apart.' },
    { level: 'intermediate', question: 'When would you call a child method from the parent instead of using an input?', answer: 'For actions without lasting state: play a video, set the focus, scroll to a place, reset a form. You do this with a template reference `#p` or `viewChild`. For anything that describes a state, such as open or closed, an input or `model` is better, as the display can then be derived from the state. A method called twice or too early otherwise leads to surprises.' },
    { level: 'intermediate', question: 'What is the effect of providing a service in a component instead of in root?', answer: 'Each instance of the component receives its own instance of the service, which is destroyed together with it. All descendants share it, also projected ones. So two equal pages or dialogs do not influence each other, and state begins anew each time. With `root`, there is one for the whole application that lives as long as it does.' },
    { level: 'advanced', question: 'How do compound components such as tabs communicate, and why use an InjectionToken for it?', answer: 'The children request their parent with `inject`, which searches upwards through the elements. Projected content also finds the component in which it stands. A token instead of the class avoids circular imports, describes only what is needed, and permits other parents to fulfil the contract. The parent provides itself with `useExisting`. State is offered as signals, so children update themselves. With `optional` a child can be used alone, and with `host` or `self` you limit the search.' },
    { level: 'scenario', question: 'Two components show different numbers of unread messages. How do you find and fix this?', answer: 'Probably the number is stored twice: the badge loads it itself, and the list counts its own data. Look for who writes it. Then define one source, for example a service with the messages as a signal, and derive the number in both with `computed`. When reading a message, only the service is changed. If the server supplies the number separately, decide which applies and renew both together. A test marks a message as read and checks both displays.' },
    { level: 'production', question: 'Which rules for component communication would you set for a team?', answer: 'Inputs and outputs by default, and no more than two levels of passing on. Services with state are provided at the page or the feature and only globally for real global things such as the logged-in user. State is private, readable through signals, and changed by methods with names of the subject area. No event bus and no synchronisation through effects. Filters and pages belong in the URL. Components of the design system inject no services of the application. The rules are short and contain examples, and lint rules check imports between features.' },
  ],
  assignments: [
    { level: 'beginner', title: 'To-do list', task: 'Build a list in which each entry is a component that reports "done" and "delete".', expected: 'Only the parent changes the list.' },
    { level: 'intermediate', title: 'Choose the way', task: 'Name the suitable means for five situations: theme, video start, form field, selected row, logged-in user.', expected: 'Each choice is justified in one sentence.' },
    { level: 'advanced', title: 'Accordion', task: 'Build an accordion from group and entries, with the option that only one is open.', expected: 'Entries also work alone without a group.' },
  ],
  quiz: [
    { question: 'In which direction do outputs send?', options: ['Parent to child', 'Child to parent', 'To siblings directly', 'To the server'], answer: 1, explanation: 'Inputs go down, and outputs go up.' },
    { question: 'What is viewChild with a method call suited for?', options: ['Passing data', 'Actions such as setting the focus', 'Global state', 'Styling'], answer: 1, explanation: 'Data belongs in inputs.' },
    { question: 'Where do you provide the state of a single page?', options: ['root', 'In the page component or its route', 'In every child', 'In main.ts'], answer: 1, explanation: 'Then it is created and destroyed together with the page.' },
  ],
  diagrams: ['angular-di'],
};
