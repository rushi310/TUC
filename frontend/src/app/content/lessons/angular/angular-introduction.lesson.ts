import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'angular-introduction',
  title: 'Angular Introduction',
  level: 'beginner',
  minutes: 20,
  summary: 'What Angular is, what it brings along compared with a library, how its versions work, and what is typical of Angular 22.',

  definition: [
    'Angular is a framework for web applications, written in TypeScript and maintained by Google and the community.',
    'You build the interface from components. Angular keeps the page up to date when your data changes.',
  ],
  why: [
    'Without a framework, you change the page by hand with `document.querySelector` and similar. In large applications, data and display soon no longer agree.',
    'Angular brings the parts that almost every application needs: routing, forms, HTTP, dependency injection, testing and a build tool. They fit together and are updated together.',
  ],
  internals: [
    'You describe the interface in templates. The Angular compiler turns them into JavaScript instructions before the program is delivered.',
    'State is kept in signals. If a signal changes that a template has read, Angular updates this component.',
    'A library such as React is called by your code for a certain task. A framework determines the structure and calls your code. This is named inversion of control.',
    'A new main version appears about every six months. Each is supported for 18 months: 6 months with new features and 12 months with corrections.',
    'In Angular 22, components are standalone, work without Zone.js and use `OnPush` by default. Signal Forms are stable, and Vitest is the default for tests.',
    'AngularJS (version 1) was another framework and has not been maintained since 2022. "Angular" always means version 2 and later.',
  ],
  syntax: [
    {
      title: 'The smallest application',
      level: 'beginner',
      language: 'typescript',
      code: `import { Component, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';

@Component({
  selector: 'app-root',                                  // the HTML element <app-root>
  template: \`<h1>Hello {{ name() }}</h1>\`,               // the view
})
export class App {
  protected readonly name = signal('Angular');           // the state
}

bootstrapApplication(App).catch((error) => console.error(error));`,
    },
  ],
  examples: [
    {
      title: 'A first component',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  template: \`
    <h1>{{ title }}</h1>
    <p>You have clicked {{ clicks() }} times.</p>
    <button type="button" (click)="add()">Click me</button>
  \`,
})
export class App {
  protected readonly title = 'My first app';
  protected readonly clicks = signal(0);

  protected add(): void {
    this.clicks.update((n) => n + 1);
  }
}`,
      output: `My first app
You have clicked 0 times.
[Click me]
→ click "Click me"
You have clicked 1 times.
→ click "Click me"
You have clicked 2 times.`,
      runnable: true,
      steps: [
        'The decorator `@Component` connects the class with a template and an element name.',
        '`{{ clicks() }}` reads the signal and displays its value.',
        '`(click)="add()"` calls the method when the button is pressed.',
        '`update` sets a new value. Angular notices this and changes only the text of the paragraph.',
        'Nowhere do you tell the browser which element it should change. You only change the state.',
      ],
    },
    {
      title: 'The same task with and without a framework',
      level: 'intermediate',
      language: 'typescript',
      filename: 'todo.ts',
      code: `// Without a framework, each change must also be carried over to the page:
//   list.push(text);
//   const li = document.createElement('li');
//   li.textContent = text;
//   ul.append(li);
//   counter.textContent = String(list.length);       // and do not forget this
//   empty.hidden = list.length > 0;                  // and this

import { Component, computed, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  template: \`
    <label>New task <input #box /></label>
    <button type="button" (click)="add(box.value); box.value = ''">Add</button>
    <p>{{ count() }} tasks</p>
    <ul>
      @for (task of tasks(); track $index) {
        <li>{{ task }}</li>
      } @empty {
        <li>Nothing to do</li>
      }
    </ul>
  \`,
})
export class App {
  protected readonly tasks = signal<string[]>([]);
  protected readonly count = computed(() => this.tasks().length);

  protected add(text: string): void {
    const task = text.trim();
    if (task) this.tasks.update((list) => [...list, task]);
  }
}`,
      output: `New task [] [Add]
0 tasks
Nothing to do
→ type "Learn Angular" into "New task"
New task [Learn Angular] [Add]
→ click "Add"
New task [] [Add]
1 tasks
Learn Angular
→ click "Add"
(no change)`,
      runnable: true,
      steps: [
        'In the comment you see how many places you would have to update by hand.',
        'In the Angular version there is only one change: the new list in the signal.',
        '`count` is calculated from the list. It cannot be forgotten.',
        '`@for` displays the list and `@empty` the text for an empty one.',
        'An empty input is ignored, as the last action shows.',
      ],
    },
    {
      title: 'What a framework brings along: routing, HTTP and injection',
      level: 'advanced',
      language: 'typescript',
      filename: 'main.ts',
      code: `import { Component, Service, computed, inject } from '@angular/core';
import { httpResource, provideHttpClient } from '@angular/common/http';
import { bootstrapApplication } from '@angular/platform-browser';
import { RouterLink, RouterOutlet, provideRouter } from '@angular/router';

interface Course { id: number; title: string; }

@Service()                                                   // one shared instance
export class CourseApi {
  readonly courses = httpResource<Course[]>(() => '/api/v1/courses');
}

@Component({
  selector: 'app-course-page',
  template: \`
    <h1>Courses</h1>
    @if (api.courses.isLoading()) {
      <p>Loading…</p>
    } @else if (api.courses.error()) {
      <p role="alert">The courses could not be loaded.</p>
    } @else {
      <p>{{ total() }} courses</p>
    }
  \`,
})
export class CoursePage {
  protected readonly api = inject(CourseApi);
  protected readonly total = computed(() => this.api.courses.hasValue() ? this.api.courses.value().length : 0);
}

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet],
  template: \`<nav aria-label="Main"><a routerLink="/courses">Courses</a></nav> <router-outlet />\`,
})
export class Shell {}

bootstrapApplication(Shell, {
  providers: [
    provideHttpClient(),
    provideRouter([{ path: 'courses', title: 'Courses', component: CoursePage }]),
  ],
}).catch((error) => console.error(error));`,
      output: `/            shows only the navigation
/courses     shows "Loading…", then for example "12 courses"
Server down  shows "The courses could not be loaded."`,
      steps: [
        'The router shows the component that belongs to the address, without loading the page anew.',
        '`httpResource` requests the data and reports loading, error and value as signals.',
        '`inject(CourseApi)` supplies the service. The component does not create it itself.',
        'All parts come from Angular packages of the same version. With a pure view library, you would select and connect them yourself.',
      ],
    },
  ],
  lineByLine: [
    { code: "selector: 'app-root'", note: 'Where this element stands in the HTML, Angular inserts the component.' },
    { code: '{{ clicks() }}', note: 'Displays the value of a signal. The brackets read it.' },
    { code: '(click)="add()"', note: 'Reacts to an event.' },
    { code: 'bootstrapApplication(App)', note: 'Starts the application with the first component.' },
  ],
  realWorld: [
    'Angular is widespread in large applications: administration, banking, insurance and internal tools, where many people work on the same code for years.',
    'Google uses it in more than a thousand of its own applications and tests new versions there first.',
    'This learning platform is built with Angular 22.',
  ],
  mistakes: [
    { mistake: 'Looking for help for AngularJS.', fix: 'Tutorials with `$scope` or `ng-controller` concern the old framework. Use angular.dev.' },
    { mistake: 'Following old Angular tutorials with `NgModule`, `*ngIf` and `@Input()`.', fix: 'They still work, but new code uses standalone components, `@if` and `input()`.' },
    { mistake: 'Changing the page with `document.querySelector`.', fix: 'Change the state and let the template do the rest.' },
    { mistake: 'Skipping several main versions for years.', fix: 'Update every six to twelve months, one version at a time.' },
  ],
  bestPractices: [
    'Learn TypeScript and the basics of the browser first.',
    'Follow the official documentation and its style guide.',
    'Use the built-in parts before you add packages.',
    'Keep your version within the support period.',
  ],
  interview: [
    { level: 'beginner', question: 'What is Angular, and what is it used for?', answer: 'A framework in TypeScript for web applications. The interface consists of components with templates, and Angular updates the page when the state changes. It brings routing, forms, HTTP, dependency injection, testing and a command line tool, and is used above all for larger applications.' },
    { level: 'beginner', question: 'What is the difference between AngularJS and Angular?', answer: 'AngularJS is version 1 from 2010, written in JavaScript with controllers and `$scope`. Angular, from version 2 in 2016, is a complete rewrite in TypeScript with components. They are not compatible. AngularJS has not been maintained since 2022, so it should be replaced.' },
    { level: 'intermediate', question: 'What is the difference between a framework such as Angular and a library such as React?', answer: 'A library solves one task, and your code calls it. A framework determines the structure and calls your code. React concentrates on the view, and you choose router, data access and forms yourself. Angular supplies these in one version. This gives uniform projects and simpler updates, at the price of more concepts at the beginning and less freedom.' },
    { level: 'intermediate', question: 'How does the Angular release cycle work?', answer: 'About every six months a main version appears, with smaller versions in between. Each main version is supported for 18 months. Features are first marked as deprecated before they are removed. `ng update` changes dependencies and, through migrations, also the code. So you should update one main version at a time.' },
    { level: 'advanced', question: 'Which fundamental changes distinguish Angular 22 from versions such as 14?', answer: 'Components are standalone instead of belonging to NgModules. State is kept in signals, and inputs, outputs and queries are functions. Templates use `@if`, `@for` and `@defer`. Applications run without Zone.js, since signals report changes, and `OnPush` is the default. Signal Forms complement reactive forms. The build uses esbuild and Vite, and tests run with Vitest. Server rendering with hydration is built in.' },
    { level: 'scenario', question: 'Your company wants to rebuild an internal order application. When would you recommend Angular, and when not?', answer: 'In favour are many forms and tables, a long service life, several developers and the wish for uniform rules. Knowledge of Java or C# in the team helps, since classes, types and injection are familiar. Against it are a small website with mostly static content, where a static generator is enough, or a team with much experience in another framework. Build a small, real part as a test, and compare the effort, bundle size and how well the team copes.' },
    { level: 'production', question: 'How do you keep a large Angular application up to date?', answer: 'Plan updates firmly, for example every six months, and not only when support ends. Read the update guide, then run `ng update` for one main version, on its own branch. Remove deprecated functions in between, which the compiler and linter report. Check beforehand whether important libraries support the new version. Few dependencies make it easier. Automatic tests and a trial stage give confidence. Run optional migrations, such as to signal inputs, separately from the update.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Change it', task: 'Extend the first example by a button that sets the counter to zero.', expected: 'The button is disabled when the counter is 0.' },
    { level: 'intermediate', title: 'Remove tasks', task: 'Add a button to each task of the second example that deletes it.', expected: 'The number of tasks changes by itself.' },
    { level: 'advanced', title: 'Compare', task: 'Write the task list once without a framework, and compare both versions.', expected: 'A table with number of lines, places to change and possible errors.' },
  ],
  quiz: [
    { question: 'In which language is Angular written?', options: ['JavaScript', 'TypeScript', 'Java', 'Dart'], answer: 1, explanation: 'Your code is usually TypeScript as well.' },
    { question: 'What is typical of a framework?', options: ['It only displays data', 'It determines the structure and calls your code', 'It has no dependencies', 'It works only on the server'], answer: 1, explanation: 'With a library, your code makes the calls.' },
    { question: 'For how long is a main version of Angular supported?', options: ['6 months', '12 months', '18 months', '5 years'], answer: 2, explanation: 'Six months actively, then twelve months with important corrections.' },
  ],
  diagrams: ['angular-architecture'],
};
