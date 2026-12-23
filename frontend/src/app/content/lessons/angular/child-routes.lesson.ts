import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'child-routes',
  title: 'Child Routes',
  level: 'intermediate',
  minutes: 25,
  summary: 'Nested routes with children: layouts that stay, routes without their own path, and shared protection.',

  definition: [
    'Child routes are routes in the `children` array of another route. Their path is added to that of the parent.',
    'The component of the parent is the frame. It contains a `<router-outlet />` in which the child appears.',
  ],
  why: [
    'Pages of an area often share a heading, a menu and data. With child routes, these parts are written once and stay when changing pages.',
    'Guards, providers and data of the parent apply to the entire area.',
  ],
  internals: [
    'For `/projects/3/tasks`, the router creates a chain of active routes: root, project, tasks. Each level with a component needs an outlet.',
    'A parent without `component` only groups. Its children appear in the next higher outlet.',
    'A parent with an empty path and a component is a layout route: it adds a frame, but no segment to the address.',
    'A child with an empty path is the default page of the area.',
    'If the parent matches but no child does, the whole route does not match, and the router continues searching.',
    'Guards of the parent run before those of the children. When moving between siblings, `canActivate` of the parent does not run again, but `canActivateChild` does.',
  ],
  syntax: [
    {
      title: 'Parent, default page and layout route',
      level: 'beginner',
      language: 'typescript',
      code: `import { Component } from '@angular/core';
import { RouterOutlet, Routes } from '@angular/router';

@Component({ selector: 'app-layout', imports: [RouterOutlet], template: \`<router-outlet />\` })
export class Layout {}
@Component({ selector: 'app-page', template: \`<h1>Page</h1>\` })
export class Page {}

export const routes: Routes = [
  {
    path: 'settings',
    component: Layout,
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'profile' },  // default page
      { path: 'profile', component: Page },                    // /settings/profile
    ],
  },
  { path: '', component: Layout, children: [{ path: 'login', component: Page }] },   // /login with a frame
];`,
    },
  ],
  examples: [
    {
      title: 'A project with subpages',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, input } from '@angular/core';
import { RouterLink, RouterOutlet, provideRouter, withComponentInputBinding, withHashLocation } from '@angular/router';

@Component({
  selector: 'app-project',
  imports: [RouterLink, RouterOutlet],
  template: \`
    <h1>Project {{ projectId() }}</h1>
    <nav><a routerLink="tasks">Tasks</a> | <a routerLink="team">Team</a></nav>
    <router-outlet />
  \`,
})
export class Project {
  readonly projectId = input.required<string>();
  constructor() { console.log('Project created'); }
}

@Component({ selector: 'app-overview', template: \`<p>Overview</p>\` })
export class Overview {}

@Component({ selector: 'app-tasks', template: \`<p>Tasks of project {{ projectId() }}</p>\` })
export class Tasks { readonly projectId = input.required<string>(); }

@Component({ selector: 'app-team', template: \`<p>Three members</p>\` })
export class Team {}

@Component({ selector: 'app-root', imports: [RouterOutlet], template: \`<router-outlet />\` })
export class App {}

export const appConfig: ApplicationConfig = {
  providers: [provideRouter([
    { path: '', redirectTo: 'projects/3', pathMatch: 'full' },
    {
      path: 'projects/:projectId',
      component: Project,
      children: [
        { path: '', component: Overview, pathMatch: 'full' },
        { path: 'tasks', component: Tasks },
        { path: 'team', component: Team },
      ],
    },
  ], withHashLocation(), withComponentInputBinding())],
};`,
      output: `console: Project created
Project 3
Tasks | Team
Overview
→ click "Tasks"
Tasks of project 3
→ click "Team"
Three members`,
      runnable: true,
      steps: [
        '`/projects/3` shows the project with the child of the empty path, the overview.',
        'When changing between the subpages, `Project` stays. The log shows only one creation.',
        '`Tasks` receives `projectId` although the parameter belongs to the parent. In Angular 22, parameters are inherited by default.',
      ],
    },
    {
      title: 'Two layouts without additional segments',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component } from '@angular/core';
import { RouterLink, RouterOutlet, provideRouter, withHashLocation } from '@angular/router';

@Component({ selector: 'app-public-layout', imports: [RouterOutlet], template: \`<header>Welcome</header><router-outlet />\` })
export class PublicLayout {}

@Component({
  selector: 'app-internal-layout',
  imports: [RouterOutlet, RouterLink],
  template: \`<header>Signed in</header><nav><a routerLink="/orders">Orders</a> | <a routerLink="/invoices">Invoices</a></nav><router-outlet />\`,
})
export class InternalLayout {}

@Component({ selector: 'app-login', imports: [RouterLink], template: \`<h1>Login</h1><a routerLink="/orders">Continue</a>\` })
export class Login {}
@Component({ selector: 'app-orders', template: \`<h1>Your orders</h1>\` })
export class Orders {}
@Component({ selector: 'app-invoices', template: \`<h1>Your invoices</h1>\` })
export class Invoices {}

@Component({ selector: 'app-root', imports: [RouterOutlet], template: \`<router-outlet />\` })
export class App {}

export const appConfig: ApplicationConfig = {
  providers: [provideRouter([
    { path: '', pathMatch: 'full', redirectTo: 'login' },
    { path: '', component: PublicLayout, children: [{ path: 'login', component: Login }] },
    { path: '', component: InternalLayout, children: [{ path: 'orders', component: Orders }, { path: 'invoices', component: Invoices }] },
  ], withHashLocation())],
};`,
      output: `Welcome
Login
Continue
→ click "Continue"
Signed in
Orders | Invoices
Your orders
→ click "Invoices"
Your invoices`,
      runnable: true,
      steps: [
        'Both layouts have an empty path. The addresses stay short: `/login` and `/orders`.',
        'The router tries the first layout. If no child matches, it continues with the second one.',
        'A frame applies to a whole group. A new internal page needs only one entry.',
        'Without layouts, every page would have to contain the header, or `App` would be full of conditions.',
      ],
    },
    {
      title: 'Shared protection and shared state of an area',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, Injectable, inject, signal } from '@angular/core';
import { RouterLink, RouterOutlet, Routes, provideRouter, withHashLocation } from '@angular/router';

@Injectable()
export class WizardState {
  readonly name = signal('');
  constructor() { console.log('state created'); }
}

@Component({
  selector: 'app-step-one',
  imports: [RouterLink],
  template: \`<label>Name <input #box [value]="state.name()" (input)="state.name.set(box.value)" /></label> <a routerLink="../confirm">Next</a>\`,
})
export class StepOne { protected readonly state = inject(WizardState); }

@Component({ selector: 'app-confirm', imports: [RouterLink], template: \`<p>Order for {{ state.name() }}</p> <a routerLink="../details">Back</a>\` })
export class Confirm { protected readonly state = inject(WizardState); }

@Component({
  selector: 'app-wizard',
  imports: [RouterOutlet],
  providers: [WizardState],                      // lives as long as this layout
  template: \`<h1>Order</h1><router-outlet />\`,
})
export class Wizard {}

export const wizardRoutes: Routes = [{
  path: '',
  component: Wizard,
  canActivate: [() => { console.log('area check'); return true; }],
  canActivateChild: [(child) => { console.log('page check:', child.url.join('/') || '(empty)'); return true; }],
  children: [
    { path: '', redirectTo: 'details', pathMatch: 'full' },
    { path: 'details', component: StepOne },
    { path: 'confirm', component: Confirm },
  ],
}];

@Component({ selector: 'app-root', imports: [RouterOutlet, RouterLink], template: \`<nav><a routerLink="/">Start</a> | <a routerLink="/order">New order</a></nav><router-outlet />\` })
export class App {}

export const appConfig: ApplicationConfig = {
  providers: [provideRouter([
    { path: '', children: [], pathMatch: 'full' },
    { path: 'order', children: wizardRoutes },
  ], withHashLocation())],
};`,
      output: `Start | New order
→ click "New order"
console: area check
console: page check: details
console: state created
Order
Name [] Next
→ type "Asha" into "Name"
Name [Asha] Next
→ click "Next"
console: page check: confirm
Order for Asha
Back
→ click "Start"
(no change)
→ click "New order"
console: area check
console: page check: details
console: state created
Order
Name [] Next`,
      runnable: true,
      steps: [
        '`canActivate` of the area runs once on entry. `canActivateChild` runs for every page in it.',
        'The state is provided in the layout component. Both steps share it, and it ends when leaving the area.',
        'On the second order, a new state is created, so no old data appears.',
        'If the state were provided at the route, it would survive leaving by default.',
      ],
    },
  ],
  lineByLine: [
    { code: 'children: [...]', note: 'The routes inside the area.' },
    { code: '{ path: \'\', component: Layout, children }', note: 'A frame without its own segment.' },
    { code: '{ path: \'\', redirectTo: \'details\', pathMatch: \'full\' }', note: 'The default page of the area.' },
    { code: 'canActivateChild', note: 'Runs for every change between the child pages.' },
  ],
  realWorld: [
    'Administration areas have a layout with a side menu and dozens of child pages.',
    'Multi-step processes such as a checkout are child routes with a common state.',
    'Detail pages with tabs use one child route per tab.',
  ],
  mistakes: [
    { mistake: 'The parent has a component but no outlet.', fix: 'The children are never displayed. Add `<router-outlet />`.' },
    { mistake: 'Repeating the parent path: `path: "settings/profile"` in children of `settings`.', fix: 'The path is relative: `"profile"`.' },
    { mistake: '`path: "/profile"` in children.', fix: 'No leading slash. Paths of children never start at the root.' },
    { mistake: 'A visit to the area shows only the frame.', fix: 'Add a child with an empty path.' },
  ],
  bestPractices: [
    'Put shared protection on the parent, so that no new page is forgotten.',
    'Use layout routes instead of conditions in `App`.',
    'Nest by appearance, not only by address.',
    'Load data needed by all children once in the parent.',
    'Keep the nesting shallow. Three levels are usually enough.',
  ],
  interview: [
    { level: 'beginner', question: 'What do child routes do?', answer: 'They nest pages inside another page. The path of the child is added to that of the parent, and the child is displayed in the outlet of the parent component. Common parts such as a menu stay when changing between the children.' },
    { level: 'beginner', question: 'How do you define the start page of an area with child routes?', answer: 'Either with a child whose path is empty and that has a component, or with a redirect from the empty path to a child such as `overview`, with `pathMatch: "full"`. The redirect gives a clear address and marks the right menu entry.' },
    { level: 'intermediate', question: 'What is a componentless route, and what is it used for?', answer: 'A route with `children` but without `component`. It groups routes under a common path and can carry common guards, resolvers, data and providers. Its children appear in the next higher outlet, so no additional wrapper component is needed.' },
    { level: 'intermediate', question: 'How do you give different areas different layouts without changing the URL?', answer: 'With several parent routes whose path is empty and which have a layout component, for example `PublicLayout` and `InternalLayout`. The router tries them in order. If none of the children of the first matches, it tries the next. The address contains only the paths of the children.' },
    { level: 'advanced', question: 'What is the difference between canActivate on the parent and canActivateChild?', answer: '`canActivate` of the parent runs when the parent is activated, so on entering the area and when its parameters change, depending on `runGuardsAndResolvers`. Changing from one child to the other does not run it again. `canActivateChild` runs whenever a child is activated, also for deeper levels. It is suitable if every page change must be checked, for instance whether the session is still valid. For protection of the area as a whole, `canActivate` or `canMatch` at the parent is enough.' },
    { level: 'scenario', question: 'When switching between two tabs of a customer page, the customer data is loaded again each time. How do you change this?', answer: 'Presumably every tab loads the customer itself. Make the customer the parent route with `customers/:id`, load the data there once, for example in a service that is provided in the layout component and contains a `resource`, and make the tabs child routes. The tabs read from the service. The parent stays when changing tabs, so there is no new request. It loads again only with a new id. Data needed by only one tab is still loaded in that tab.' },
    { level: 'production', question: 'In an application with 300 routes, some internal pages were accessible without login. How do you restructure the configuration?', answer: 'Presumably every page had its own guard, and some were forgotten. Build two groups: a public one and an internal one whose parent carries the check. New pages are protected automatically if they are placed in the internal group. A test goes through the whole configuration and fails if a route outside the public list has no protection in its chain. Independently of this, the server must check every request, since guards only control the display. Check which data was visible on the affected pages.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Project area', task: 'Build a project page with overview, tasks and files as child routes.', expected: 'The heading stays, and the default page is the overview.' },
    { level: 'intermediate', title: 'Two layouts', task: 'Give login and registration a different frame from the rest, without additional segments.', expected: 'The addresses are `/login` and `/register`.' },
    { level: 'advanced', title: 'Checking the configuration', task: 'Write a function that lists all full paths of a nested `Routes` array together with their guards.', expected: 'Unprotected paths are visible at a glance.' },
  ],
  quiz: [
    { question: 'What does the component of a parent route need?', options: ['A service', 'A router-outlet', 'pathMatch', 'A constructor'], answer: 1, explanation: 'The children are displayed in its outlet.' },
    { question: 'What is the address of the child { path: "tasks" } in { path: "projects/:id" }?', options: ['/tasks', '/projects/tasks', 'For example /projects/3/tasks', '/id/tasks'], answer: 2, explanation: 'The path of the child is appended to that of the parent.' },
    { question: 'What does a parent with an empty path and a component do?', options: ['It adds a layout without a segment', 'It is invalid', 'It blocks the other routes', 'It redirects to the start'], answer: 0, explanation: 'It is called a layout route.' },
  ],
  diagrams: [],
};
