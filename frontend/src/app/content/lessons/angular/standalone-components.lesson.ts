import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'standalone-components',
  title: 'Standalone Components',
  level: 'beginner',
  minutes: 20,
  summary: 'Components that state themselves what their template uses, how an application starts with them, and why they replaced modules.',

  definition: [
    'A standalone component lists in `imports` which other components, directives and pipes its template uses. It does not need an NgModule.',
    'Since Angular 19 this is the default. You no longer write `standalone: true`.',
  ],
  why: [
    'You see at the component itself what it depends on. Before, you had to search through modules.',
    'The compiler can leave out what nobody imports, and routes can load single components lazily.',
  ],
  internals: [
    'Only what is in `imports` is known in the template. An unknown element such as `<app-card>` is a compile error.',
    'The list applies only to this component and is not passed on to children or parents.',
    'Importing a component only makes it known to the template. No instance is created until the template uses it.',
    'The compiler warns about entries that the template does not use.',
    'Providers do not belong to `imports`. For the application they are in `app.config.ts`, and for routes in the route.',
    'Two components may import each other. Then one of them needs `forwardRef(() => Other)`.',
  ],
  syntax: [
    {
      title: 'imports in a component',
      level: 'beginner',
      language: 'typescript',
      code: `import { CurrencyPipe } from '@angular/common';
import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-price',
  imports: [CurrencyPipe],                    // a pipe
  template: \`{{ amount() | currency: 'INR' }}\`,
})
export class Price { readonly amount = input.required<number>(); }

@Component({
  selector: 'app-product-card',
  imports: [Price, RouterLink],               // a component and a directive
  template: \`
    <a routerLink="/products/7">Pen</a>
    <app-price [amount]="10" />
  \`,
})
export class ProductCard {}`,
    },
  ],
  examples: [
    {
      title: 'Using one component in another',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { UpperCasePipe } from '@angular/common';
import { Component, input } from '@angular/core';

@Component({
  selector: 'app-badge',
  imports: [UpperCasePipe],
  template: \`<span>[{{ text() | uppercase }}]</span>\`,
})
export class Badge {
  readonly text = input.required<string>();
}

@Component({
  selector: 'app-root',
  imports: [Badge],
  template: \`
    <p>CSS course <app-badge text="new" /></p>
    <p>Java course <app-badge text="popular" /></p>
  \`,
})
export class App {}`,
      output: `CSS course [NEW]
Java course [POPULAR]`,
      runnable: true,
      steps: [
        '`App` uses `<app-badge>`, so `Badge` is in its `imports`.',
        '`Badge` uses the pipe `uppercase`, so it imports `UpperCasePipe`.',
        '`App` does not need to know anything about the pipe. Each component cares only for its own template.',
        'If `Badge` were missing in the imports, the build would report that `app-badge` is not a known element.',
      ],
    },
    {
      title: 'Grouping imports, and lazy routes',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, input } from '@angular/core';
import { RouterLink, RouterOutlet, provideRouter } from '@angular/router';

@Component({ selector: 'app-card-title', template: \`<h2><ng-content /></h2>\` })
export class CardTitle {}
@Component({ selector: 'app-card-text', template: \`<p><ng-content /></p>\` })
export class CardText {}
@Component({ selector: 'app-card', template: \`<section><ng-content /></section>\` })
export class Card {}

// Parts that are always used together: a simple constant, no module necessary
export const CARD = [Card, CardTitle, CardText] as const;

@Component({
  selector: 'app-course-page',
  imports: [CARD],
  template: \`
    <app-card>
      <app-card-title>Course {{ id() }}</app-card-title>
      <app-card-text>Starts on Monday</app-card-text>
    </app-card>
  \`,
})
export class CoursePage { readonly id = input<string>(); }

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet],
  template: \`<nav><a routerLink="/course">Open course</a></nav> <router-outlet />\`,
})
export class App {}

export const appConfig: ApplicationConfig = {
  providers: [provideRouter([
    // In a real project: loadComponent: () => import('./course-page').then((m) => m.CoursePage)
    { path: 'course', loadComponent: async () => CoursePage },
  ])],
};`,
      output: `Open course
→ click "Open course"
Course
Starts on Monday`,
      runnable: true,
      steps: [
        '`imports` also accepts lists. So a library can offer related parts as a constant.',
        'With `loadComponent`, a route loads a single component. No module is needed for it.',
        'With `import("./course-page")`, the bundler creates a separate file that is fetched only at the first visit.',
        'The component brings its own dependencies, so everything necessary is in this file.',
      ],
    },
    {
      title: 'Starting an application and providing services',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, InjectionToken, forwardRef, inject, input } from '@angular/core';

const GREETING = new InjectionToken<string>('GREETING', { factory: () => 'Hello' });

interface Node { name: string; children?: Node[]; }

// A component that uses itself needs no import of itself
@Component({
  selector: 'app-tree',
  template: \`
    <li>{{ node().name }}
      @if (node().children; as children) {
        <ul>@for (child of children; track child.name) { <app-tree [node]="child" /> }</ul>
      }
    </li>
  \`,
})
export class Tree { readonly node = input.required<Node>(); }

@Component({
  selector: 'app-root',
  imports: [Tree, forwardRef(() => Footer)],       // Footer is declared further down
  providers: [{ provide: GREETING, useValue: 'Welcome' }],
  template: \`<h1>{{ greeting }}</h1> <ul><app-tree [node]="menu" /></ul> <app-footer />\`,
})
export class App {
  protected readonly greeting = inject(GREETING);
  protected readonly menu: Node = { name: 'Courses', children: [{ name: 'CSS' }, { name: 'Java', children: [{ name: 'Spring' }] }] };
}

@Component({ selector: 'app-footer', template: \`<footer>{{ text }}</footer>\` })
export class Footer { protected readonly text = inject(GREETING) + ' from the footer'; }

// Services for the whole application do not belong in imports, but here
export const appConfig: ApplicationConfig = { providers: [{ provide: GREETING, useValue: 'Hi' }] };`,
      output: `Welcome
Courses
CSS
Java
Spring
Welcome from the footer`,
      runnable: true,
      steps: [
        'A component always knows itself. So trees can be built recursively.',
        '`Footer` is declared after `App`. `forwardRef` postpones the access until the class exists. Better is one file per component, so this is not needed.',
        'The providers of `App` apply to it and all its children. That is why the footer displays "Welcome" and not "Hi".',
        'The value "Hi" of the configuration would apply everywhere else.',
      ],
    },
  ],
  lineByLine: [
    { code: 'imports: [Badge]', note: 'Makes `<app-badge>` known in this template.' },
    { code: 'loadComponent: () => import(…)', note: 'Loads a page with everything it needs.' },
    { code: 'as const', note: 'Keeps the exact list, so the compiler can evaluate it.' },
    { code: 'forwardRef(() => Footer)', note: 'For classes that are declared only later.' },
  ],
  realWorld: [
    'New Angular projects no longer contain an NgModule.',
    'Angular Material offers single components as well as modules. Both can be put in `imports`.',
    'Old projects are converted with `ng generate @angular/core:standalone` in three steps.',
  ],
  mistakes: [
    { mistake: '"\'app-card\' is not a known element".', fix: 'Add the component to `imports`.' },
    { mistake: 'Importing `CommonModule` out of habit.', fix: 'Import only the pipes and directives that are used. `@if` and `@for` need no import.' },
    { mistake: 'Entering a service in `imports`.', fix: 'Services are requested with `inject` and provided with `@Service()` or `providers`.' },
    { mistake: 'Writing `standalone: true`.', fix: 'This is the default. Leave it out.' },
    { mistake: 'One large constant with all shared components.', fix: 'Import singly, so that dependencies remain visible.' },
  ],
  bestPractices: [
    'One component per file.',
    'Keep `imports` short. A long list indicates that the component does too much.',
    'Group only parts that make no sense on their own.',
    'Load pages lazily.',
    'Leave it to the editor to add and remove imports.',
  ],
  interview: [
    { level: 'beginner', question: 'What makes a component standalone, and what does it list in `imports`?', answer: 'A component that states its dependencies itself in `imports` and does not need to be declared in an NgModule. Since Angular 19 this is the default. It can be used directly in other components, in routes and as the root component.' },
    { level: 'beginner', question: 'Why do you get "is not a known element", and how do you fix it?', answer: 'The template uses an element that is neither HTML nor in the `imports` of the component. Add the class of the component there. Also check the spelling of the selector. For real custom elements, that is web components, you add `CUSTOM_ELEMENTS_SCHEMA` in `schemas`.' },
    { level: 'intermediate', question: 'Do imports of a parent component apply to its children?', answer: 'No. Each component has its own list, and only its own template counts. So a component can be used everywhere without knowing what surrounds it. Providers behave differently: services provided at a component are available to all its children.' },
    { level: 'intermediate', question: 'How do standalone components improve lazy loading?', answer: 'A route can load a single component with `loadComponent`. The bundler creates a file that contains only this and what it imports. Formerly a whole module with everything declared in it was loaded. `@defer` uses the same principle inside a template: the block\'s dependencies are fetched only when needed.' },
    { level: 'advanced', question: 'How can a standalone component use code that is only available as an NgModule?', answer: 'Put the module in `imports`. Its exported components, directives and pipes are then known in the template. If the module contains providers that are to apply to the whole application, use `importProvidersFrom(Module)` in the configuration or in a route. The other way round, a module can have standalone components in its `imports`. So both can be mixed during a migration.' },
    { level: 'scenario', question: 'After converting to standalone, the initial bundle has grown by 300 kB. What could be the reason?', answer: 'Probably a module was replaced by a constant with all shared components, or a page is imported directly instead of loaded lazily. Look at the output of the build and at which chunk contains what. Search for static imports of page components, for example in the routes or in a barrel file. Replace them with `loadComponent`. Import single components instead of the collection. Then set a budget so that it does not happen again.' },
    { level: 'production', question: 'How do you migrate an application with 60 NgModules to standalone?', answer: 'First update to a current version and make sure that tests exist. Then use the official migration in three steps: convert declarations, remove superfluous modules, and switch the start to `bootstrapApplication`. Run it folder by folder, with review and tests after each step. Modules with providers need attention, since their services should keep their scope: move them to `app.config.ts` or to the route. Shared modules are dissolved last. Since both styles work together, the application can be released at any time.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Three components', task: 'Build a page from header, list and footer as separate components.', expected: 'Each has only the imports it needs.' },
    { level: 'intermediate', title: 'Load lazily', task: 'Convert two pages to `loadComponent`, and observe the Network panel.', expected: 'The file appears only at the first visit.' },
    { level: 'advanced', title: 'File browser', task: 'Build a recursive folder tree that can be opened and closed.', expected: 'It can be operated with the keyboard and works for any depth.' },
  ],
  quiz: [
    { question: 'Where does a component state which other components its template uses?', options: ['providers', 'imports', 'exports', 'declarations'], answer: 1, explanation: 'declarations and exports belong to NgModules.' },
    { question: 'Since which version is standalone the default?', options: ['14', '17', '19', '22'], answer: 2, explanation: 'Version 14 introduced it, and 19 made it the default.' },
    { question: 'Which import do @if and @for need?', options: ['CommonModule', 'NgIf and NgFor', 'None', 'ControlFlow'], answer: 2, explanation: 'They are part of the template syntax.' },
  ],
  diagrams: [],
};
