import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'angular-architecture',
  title: 'Angular Architecture',
  level: 'beginner',
  minutes: 25,
  summary: 'The building blocks of an Angular application: components, services, injection, router and compiler, and how they work together.',

  definition: [
    'An Angular application is a tree of components. Each has a class with state and a template that displays it.',
    'Services contain what does not belong to a single view, such as data and rules. Dependency injection brings them to where they are needed.',
  ],
  why: [
    'A clear division makes it easier to find, test and change code.',
    'If you know who is responsible for what, you know where something new belongs.',
  ],
  internals: [
    'Start: `main.ts` calls `bootstrapApplication`. Angular creates the root injector, then the first component and, from its template, all others.',
    'The compiler translates each template into two parts: instructions for creating, which run once, and instructions for updating, which run after changes.',
    'If a signal changes, Angular marks the components that have read it and plans an update. Several changes in a row lead to only one.',
    'Injectors form two trees: one for the application and lazily loaded routes, and one along the elements of the page.',
    'The router translates the address into components and places them in a `<router-outlet>`.',
    'The same components can be rendered on the server. In the browser, Angular takes over the finished HTML, which is called hydration.',
  ],
  syntax: [
    {
      title: 'The building blocks',
      level: 'beginner',
      language: 'typescript',
      code: `import { Component, Directive, Pipe, PipeTransform, Service, inject, input, signal } from '@angular/core';

@Service()                                        // shared logic and data
export class CartStore {
  readonly items = signal<string[]>([]);
}

@Pipe({ name: 'shout' })                          // converts values for display
export class ShoutPipe implements PipeTransform {
  transform(text: string): string { return text.toUpperCase(); }
}

@Directive({ selector: '[appHighlight]', host: { '[style.background]': 'color()' } })
export class Highlight {                          // adds behaviour to existing elements
  readonly color = input('yellow');
}

@Component({                                      // a part of the interface
  selector: 'app-cart',
  imports: [ShoutPipe, Highlight],                // what the template uses
  template: \`<p appHighlight color="gold">{{ 'cart' | shout }}: {{ store.items().length }}</p>\`,
})
export class Cart {
  protected readonly store = inject(CartStore);
}`,
    },
  ],
  examples: [
    {
      title: 'Two components share a service',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, Service, computed, inject, signal } from '@angular/core';

@Service()
export class CartStore {
  private readonly items = signal<readonly string[]>([]);
  readonly count = computed(() => this.items().length);
  add(item: string): void { this.items.update((list) => [...list, item]); }
}

@Component({ selector: 'app-header', template: \`<p>Cart: {{ store.count() }}</p>\` })
export class Header {
  protected readonly store = inject(CartStore);
}

@Component({
  selector: 'app-shop',
  template: \`<button type="button" (click)="store.add('Pen')">Add pen</button>\`,
})
export class Shop {
  protected readonly store = inject(CartStore);
}

@Component({ selector: 'app-root', imports: [Header, Shop], template: \`<app-header /> <app-shop />\` })
export class App {}`,
      output: `Cart: 0
[Add pen]
→ click "Add pen"
Cart: 1`,
      runnable: true,
      steps: [
        '`App` contains two components that do not know each other.',
        'Both request `CartStore` with `inject`. They receive the same instance.',
        'The shop changes the service, and the header displays the new number.',
        'The list is private. Others can change it only with `add`.',
      ],
    },
    {
      title: 'Layers: view, state and data access',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, Service, computed, inject, input, output, signal } from '@angular/core';

interface Course { id: number; title: string; done: boolean; }

// 1. Data access: the only place that knows where the data comes from
export abstract class CourseApi { abstract load(): Promise<Course[]>; }
@Service()
export class FakeCourseApi extends CourseApi {
  async load() { return [{ id: 1, title: 'HTML', done: true }, { id: 2, title: 'CSS', done: false }]; }
}

// 2. State and rules
@Service()
export class CourseStore {
  private readonly api = inject(CourseApi);
  private readonly state = signal<readonly Course[]>([]);
  readonly courses = this.state.asReadonly();
  readonly progress = computed(() => {
    const all = this.state();
    return all.length ? Math.round((all.filter((c) => c.done).length / all.length) * 100) : 0;
  });
  async load(): Promise<void> { this.state.set(await this.api.load()); }
  toggle(id: number): void {
    this.state.update((list) => list.map((c) => (c.id === id ? { ...c, done: !c.done } : c)));
  }
}

// 3. Pure display: inputs in, events out
@Component({
  selector: 'app-course-row',
  template: \`<p>{{ course().title }} {{ course().done ? '✓' : '–' }}</p>
    <button type="button" (click)="toggled.emit(course().id)">Toggle {{ course().title }}</button>\`,
})
export class CourseRow {
  readonly course = input.required<Course>();
  readonly toggled = output<number>();
}

// 4. Page: connects state and display
@Component({
  selector: 'app-root',
  imports: [CourseRow],
  template: \`
    <p>{{ store.progress() }} % done</p>
    @for (course of store.courses(); track course.id) {
      <app-course-row [course]="course" (toggled)="store.toggle($event)" />
    }
  \`,
})
export class App {
  protected readonly store = inject(CourseStore);
  constructor() { void this.store.load(); }
}

export const appConfig: ApplicationConfig = {
  providers: [{ provide: CourseApi, useExisting: FakeCourseApi }],
};`,
      output: `50 % done
HTML ✓
[Toggle HTML]
CSS –
[Toggle CSS]
→ click "Toggle CSS"
100 % done
CSS ✓`,
      runnable: true,
      steps: [
        'The row only displays and reports clicks. It can be reused everywhere.',
        'The store contains the rules. It could be tested without a page.',
        'The store knows only the abstract `CourseApi`. Which class is behind it is decided in the configuration.',
        'Later you exchange `FakeCourseApi` for a class with `HttpClient`, and nothing else changes.',
        'The percentage is derived and can never contradict the list.',
      ],
    },
    {
      title: 'What happens at the start, and when is something updated?',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, Service, afterNextRender, computed, effect, inject, provideAppInitializer, signal } from '@angular/core';

@Service()
export class Settings {
  readonly language = signal('');
  async load(): Promise<void> {
    await Promise.resolve();
    this.language.set('en');
    console.log('settings loaded');
  }
}

@Component({ selector: 'app-child', template: \`<p>child: {{ label() }}</p>\` })
export class Child {
  private readonly settings = inject(Settings);
  protected readonly label = computed(() => {
    console.log('computed runs');
    return this.settings.language().toUpperCase();
  });
  constructor() { console.log('child created'); }
}

@Component({
  selector: 'app-root',
  imports: [Child],
  template: \`<app-child /> <button type="button" (click)="change()">Change</button>\`,
})
export class App {
  private readonly settings = inject(Settings);
  constructor() {
    console.log('app created with', this.settings.language());
    effect(() => console.log('effect:', this.settings.language()));
    afterNextRender(() => console.log('first rendering finished'));
  }
  protected change(): void {
    this.settings.language.set('de');
    this.settings.language.set('fr');
    console.log('both values set');
  }
}

export const appConfig: ApplicationConfig = {
  providers: [provideAppInitializer(() => inject(Settings).load())],
};`,
      output: `console: settings loaded
console: app created with en
console: child created
console: effect: en
console: computed runs
console: first rendering finished
child: EN
[Change]
→ click "Change"
console: both values set
console: effect: fr
console: computed runs
child: FR`,
      runnable: true,
      steps: [
        'The initializer runs first. Angular waits for its promise before it creates components.',
        'Then the tree is created from the outside in: `App`, then `Child`.',
        'The effect runs before the templates are filled. The `computed` runs only when the template needs it.',
        'After the click, two values are set in a row, but everything is updated only once, with the last value.',
        'Updates are collected and run shortly afterwards, not in the middle of your method.',
      ],
    },
  ],
  lineByLine: [
    { code: '@Service()', note: 'A class that Angular creates once for the whole application.' },
    { code: 'imports: [CourseRow]', note: 'Only what is listed here is known in the template.' },
    { code: '{ provide: CourseApi, useExisting: FakeCourseApi }', note: 'Whoever requests `CourseApi` receives this service.' },
    { code: 'provideAppInitializer(…)', note: 'Runs before the first component is created.' },
  ],
  realWorld: [
    'A typical division is: `core` for services of the whole application, one folder per feature, and `shared` for reusable display components.',
    'In this platform, `CurriculumService` supplies the content, `ProgressService` the progress, and the pages connect both.',
    'Large companies divide an application into libraries with fixed rules about who may use whom.',
  ],
  mistakes: [
    { mistake: 'HTTP calls and rules in every component.', fix: 'Move them into services.' },
    { mistake: 'Display components that fetch their data themselves.', fix: 'Pass data in as inputs, so they remain reusable.' },
    { mistake: 'Changing state from everywhere.', fix: 'Keep the signal private and offer methods.' },
    { mistake: 'A service for everything.', fix: 'One responsibility per service.' },
    { mistake: 'Building layers that only pass calls on.', fix: 'Add a layer when it has its own task.' },
  ],
  bestPractices: [
    'Divide by subject, not by type of file.',
    'Data flows down through inputs, and events flow up through outputs.',
    'Keep pages thin and rules in services.',
    'Hide the origin of data behind one class.',
    'Load features only when they are visited.',
  ],
  interview: [
    { level: 'beginner', question: 'What are the main building blocks of an Angular application?', answer: 'Components with templates form the interface. Services contain shared logic and data and are supplied by dependency injection. Directives add behaviour to elements, and pipes convert values for display. The router assigns components to addresses. The compiler turns templates into efficient JavaScript.' },
    { level: 'beginner', question: 'What is the difference between a component and a service?', answer: 'A component is responsible for part of the page: it has a template and reacts to input. It exists as long as it is displayed. A service has no view. It contains data access, shared state or rules and usually exists once for the whole application. Several components can use it.' },
    { level: 'intermediate', question: 'What happens when an Angular application starts?', answer: 'The browser loads `index.html` and the scripts. `bootstrapApplication` creates the root injector from the configuration and runs the initializers. Then the root component is created in its element, followed by the components in its template. The router evaluates the address and loads the right page. With server rendering, the existing HTML is taken over instead of being created anew.' },
    { level: 'intermediate', question: 'What does the Angular compiler do with a template?', answer: 'It checks the types of all bindings and translates the HTML into a function with two parts: one creates the elements once, and the other updates only the bindings that can change. So no HTML needs to be parsed in the browser, and errors are found when building. Parts of Angular that are not used are left out of the bundle.' },
    { level: 'advanced', question: 'How does Angular know which components to update without Zone.js?', answer: 'Templates are reactive consumers of signals. If a signal changes, all templates that have read it are marked as outdated, and an update is planned. Events from templates, the `async` pipe, `markForCheck` and new inputs also mark. Then Angular goes through the marked parts of the tree and skips the rest. Changes to normal fields, for example in a `setTimeout`, are not noticed. That is why state belongs in signals.' },
    { level: 'scenario', question: 'A component has 900 lines: HTTP calls, filters, a table and a dialog. How do you divide it?', answer: 'First write tests for the important behaviour. Move HTTP calls into an API service and state with filters into a store with signals and `computed`. Cut the table and dialog out as display components with inputs and outputs. The page remains and connects them. Proceed in small steps that each work. Do not cut by number of lines but by reasons for change. At the end, the store should be testable without a page.' },
    { level: 'production', question: 'How do you structure an Angular application on which five teams work?', answer: 'Divide it into subject areas with one owner each, such as orders or customers, as libraries or folders with a public surface. Linter rules prevent direct access to the inside of others. Shared display components and base services are separate and change slowly. Each area is loaded lazily. Interfaces between areas are small and typed. One version of Angular for all avoids problems. Separate deployment through micro front ends is worthwhile only if teams really must deliver independently, as it brings much additional effort.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Draw it', task: 'Draw the component tree of a shop page, and mark which components need services.', expected: 'Display components are distinguished from pages.' },
    { level: 'intermediate', title: 'Exchange the source', task: 'Write a second `CourseApi` for the example that stores in `localStorage`.', expected: 'Only the configuration changes.' },
    { level: 'advanced', title: 'Set borders', task: 'Design folders and permitted dependencies for an application with four features.', expected: 'A linter rule reports a forbidden import.' },
  ],
  quiz: [
    { question: 'Where do HTTP calls belong?', options: ['In templates', 'In services', 'In pipes', 'In main.ts'], answer: 1, explanation: 'So they can be reused and tested without a view.' },
    { question: 'In which direction do inputs pass data?', options: ['From child to parent', 'From parent to child', 'Between siblings', 'To the server'], answer: 1, explanation: 'In the other direction, outputs report events.' },
    { question: 'What does Angular do if a signal is set three times in one method?', options: ['Renders three times', 'Renders once with the last value', 'Reports an error', 'Ignores it'], answer: 1, explanation: 'Updates are collected and carried out afterwards.' },
  ],
  diagrams: ['angular-di', 'angular-signals', 'angular-architecture'],
};
