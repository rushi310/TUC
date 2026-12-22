import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'route-configuration',
  title: 'Route Configuration',
  level: 'intermediate',
  minutes: 25,
  summary: 'The routes array: how paths are matched, why the order counts, redirects, the page for unknown addresses, and titles.',

  definition: [
    'The route configuration is an array of type `Routes`. Each entry connects a path with a component, a redirect or further routes.',
    'A path has no leading slash. Parts with a colon, such as `:id`, are parameters. `**` matches everything.',
  ],
  why: [
    'One readable list shows which pages the application has and how they are protected and loaded.',
    'The router can evaluate this list before a component exists. This allows redirects, lazy loading and server rendering.',
  ],
  internals: [
    'The router divides the URL into segments and compares them with the entries from top to bottom. The first match wins, so specific paths come before general ones.',
    '`pathMatch: "prefix"` is the default: the path must match the beginning of the remaining URL. `"full"` requires that the whole remaining URL matches.',
    'An empty path is the beginning of every URL. A redirect with an empty path therefore needs `pathMatch: "full"`.',
    'After one absolute redirect, the router does not follow a further absolute redirect. Point redirects directly to the final target.',
    '`redirectTo` may be a function. It receives the parameters and can use `inject()`.',
    '`title` sets `document.title` after the navigation. A `TitleStrategy` can add the name of the application.',
    'If nothing matches, the navigation fails with NG04002 "Cannot match any routes". A `**` route at the end prevents this.',
  ],
  syntax: [
    {
      title: 'Building blocks of a configuration',
      level: 'beginner',
      language: 'typescript',
      code: `import { Component, Type } from '@angular/core';
import { Routes } from '@angular/router';

@Component({ selector: 'app-page', template: \`<h1>Page</h1>\` })
export class Page {}

export const routes: Routes = [
  { path: '', component: Page, pathMatch: 'full', title: 'Home' },
  { path: 'courses/new', component: Page },                    // specific path first
  { path: 'courses/:id', component: Page },                    // then the parameter
  { path: 'kurse', redirectTo: 'courses/new' },
  { path: 'admin', loadComponent: (): Promise<Type<unknown>> => Promise.resolve(Page) },
  { path: '**', component: Page, title: 'Not found' },         // always at the end
];`,
    },
  ],
  examples: [
    {
      title: 'The order decides',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, input } from '@angular/core';
import { RouterLink, RouterOutlet, provideRouter, withComponentInputBinding, withHashLocation } from '@angular/router';

@Component({ selector: 'app-new-course', template: \`<h1>Create a course</h1>\` })
export class NewCourse {}

@Component({ selector: 'app-course', template: \`<h1>Course {{ id() }}</h1>\` })
export class Course { readonly id = input.required<string>(); }

@Component({ selector: 'app-not-found', template: \`<h1>Page not found</h1>\` })
export class NotFound {}

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet],
  template: \`
    <nav><a routerLink="/courses/new">New</a> | <a routerLink="/courses/7">Seven</a> | <a routerLink="/cuorses">Typing error</a></nav>
    <router-outlet />
  \`,
})
export class App {}

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter([
      { path: 'courses/new', component: NewCourse },
      { path: 'courses/:id', component: Course },
      { path: '**', component: NotFound },
    ], withHashLocation(), withComponentInputBinding()),
  ],
};`,
      output: `New | Seven | Typing error
Page not found
→ click "New"
Create a course
→ click "Seven"
Course 7
→ click "Typing error"
Page not found`,
      runnable: true,
      steps: [
        'The start address is empty. No entry has an empty path, so `**` matches.',
        '`courses/new` is listed before `courses/:id`. In the opposite order, the page would be "Course new".',
        'An address with a typing error does not match any path, and the last entry shows a helpful page.',
      ],
    },
    {
      title: 'Redirects',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, inject, input } from '@angular/core';
import { Router, RouterLink, RouterOutlet, provideRouter, withComponentInputBinding, withHashLocation } from '@angular/router';

@Component({ selector: 'app-dashboard', template: \`<h1>Dashboard</h1>\` })
export class Dashboard {}

@Component({ selector: 'app-product', template: \`<h1>Product {{ id() }}</h1>\` })
export class Product { readonly id = input.required<string>(); }

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet],
  template: \`<nav><a routerLink="/item/42">Old link</a> | <a routerLink="/search" [queryParams]="{ product: 8 }">Very old link</a></nav> <router-outlet />\`,
})
export class App {}

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter([
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', component: Dashboard },
      { path: 'products/:id', component: Product },
      { path: 'item/:id', redirectTo: 'products/:id' },           // the parameter is carried over
      {
        path: 'search',
        redirectTo: ({ queryParams }) =>                          // decided at run time
          inject(Router).createUrlTree(['/products', queryParams['product']]),
      },
    ], withHashLocation(), withComponentInputBinding()),
  ],
};`,
      output: `Old link | Very old link
Dashboard
→ click "Old link"
Product 42
→ click "Very old link"
Product 8`,
      runnable: true,
      steps: [
        'The empty path leads to the dashboard. `pathMatch: "full"` limits this to the empty address.',
        '`:id` in `redirectTo` takes the value from the old address.',
        'The function receives the query parameters and creates a `UrlTree` for the new address.',
        'Old links from emails and search engines continue to work.',
      ],
    },
    {
      title: 'Titles with the name of the application',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { DOCUMENT, ApplicationConfig, Component, Service, inject } from '@angular/core';
import {
  ResolveFn, RouterLink, RouterOutlet, RouterStateSnapshot, TitleStrategy, provideRouter, withHashLocation,
} from '@angular/router';

@Service()
export class Courses {
  private readonly names: Readonly<Record<string, string>> = { '1': 'CSS', '2': 'Angular' };
  nameOf(id: string): string { return this.names[id] ?? 'Unknown course'; }
}

export const courseTitle: ResolveFn<string> = (route) => inject(Courses).nameOf(route.paramMap.get('id') ?? '');

@Service({ autoProvided: false })
export class AppTitleStrategy extends TitleStrategy {
  private readonly document = inject(DOCUMENT);
  override updateTitle(state: RouterStateSnapshot): void {
    const title = this.buildTitle(state);                          // title of the deepest active route
    this.document.title = title ? title + ' - Academy' : 'Academy';
    console.log('title:', this.document.title);
  }
}

@Component({ selector: 'app-page', template: \`<h1>Page</h1>\` })
export class Page {}

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet],
  template: \`<nav><a routerLink="/about">About</a> | <a routerLink="/courses/2">Course 2</a></nav> <router-outlet />\`,
})
export class App {}

export const appConfig: ApplicationConfig = {
  providers: [
    { provide: TitleStrategy, useClass: AppTitleStrategy },
    provideRouter([
      { path: '', component: Page, pathMatch: 'full' },
      { path: 'about', component: Page, title: 'About us' },
      { path: 'courses/:id', component: Page, title: courseTitle },
    ], withHashLocation()),
  ],
};`,
      output: `console: title: Academy
About | Course 2
Page
→ click "About"
console: title: About us - Academy
→ click "Course 2"
console: title: Angular - Academy`,
      runnable: true,
      steps: [
        'A route can have a fixed title or a function that calculates it.',
        '`courseTitle` reads the parameter and asks a service. It may also return a promise or an Observable.',
        'The strategy replaces the default behaviour for all routes and adds the name of the application in one place.',
        'A route without a title gets only the name.',
      ],
    },
  ],
  lineByLine: [
    { code: 'path: \'courses/:id\'', note: 'The second segment becomes the parameter `id`.' },
    { code: 'pathMatch: \'full\'', note: 'The whole remaining URL must match.' },
    { code: 'redirectTo: \'products/:id\'', note: 'Sends the old address to the new one and keeps the parameter.' },
    { code: 'path: \'**\'', note: 'Matches every address. It belongs at the end.' },
    { code: 'title: courseTitle', note: 'A title that is calculated for each navigation.' },
  ],
  realWorld: [
    'After renaming URLs, redirects keep old bookmarks and links in emails valid.',
    'Online shops set the product name as title, so that tabs and bookmarks are recognisable.',
    'Large teams keep one `*.routes.ts` file per feature and only list the areas in the main file.',
  ],
  mistakes: [
    { mistake: '`{ path: "/courses" }` with a leading slash.', fix: 'Paths are written without it: `path: "courses"`.' },
    { mistake: 'An empty path with a redirect and without `pathMatch: "full"`.', fix: 'The empty path matches every URL. Always state `"full"` here.' },
    { mistake: '`**` is in the middle of the array.', fix: 'All later routes are unreachable. Put it at the end.' },
    { mistake: 'The page for unknown addresses answers with status 200 when rendered on the server.', fix: 'State the status 404 in the server routes.' },
  ],
  bestPractices: [
    'Sort from specific to general.',
    'Give every route a title.',
    'Keep redirects for old addresses and note when they may be removed.',
    'Use short lower-case paths with hyphens.',
    'Test the order of critical routes.',
  ],
  interview: [
    { level: 'beginner', question: 'What does the path "**" mean?', answer: 'It matches every address that no earlier route has matched. It is used for a page "not found" or for a redirect. Because the first match wins, it has to be the last entry. Otherwise the later routes would never be reached.' },
    { level: 'beginner', question: 'How do you set the title of the page per route?', answer: 'With the property `title` of the route. It can be a text or a function that returns a text, a promise or an Observable, for example from the name of the loaded product. The router sets `document.title` after the navigation. For a common addition, such as the company name, you write your own `TitleStrategy`.' },
    { level: 'intermediate', question: 'What is the difference between pathMatch "prefix" and "full"?', answer: 'With `"prefix"`, the path must match only the beginning of the remaining URL, and the child routes continue with the rest. With `"full"`, the complete remainder must match. The difference is important for the empty path: it is the prefix of every URL, so a redirect from the empty path needs `"full"`.' },
    { level: 'intermediate', question: 'Why does /courses/new show the page of a single course?', answer: 'The entry `courses/:id` is listed before `courses/new`. The router takes the first match, and `:id` accepts every text, including "new". Put the specific route first. Alternatively a `canMatch` function or a custom `matcher` can accept only numbers.' },
    { level: 'advanced', question: 'How do you write a route that matches only numeric ids?', answer: 'One way is `canMatch`: the function receives the segments and returns, for example, whether the last one consists of digits. If it returns `false`, the router continues with the next route, so another route with the same form can match. The other way is a `matcher`, a function that receives the segments and returns the consumed segments and parameters or `null`. `canMatch` is easier to read and can use `inject()`. Validation in the component remains necessary, since a number need not exist.' },
    { level: 'scenario', question: 'The company changes all URLs from German to English. How do you proceed?', answer: 'First list the old addresses, also those from emails, search engines and partner sites. Add the new routes and one redirect for each old path, with the parameters carried over. Redirects in the router work only after the application has started. For search engines, the server should additionally answer with status 301. Update the internal links, the sitemap and the canonical addresses. Measure how often old addresses are still used before removing redirects.' },
    { level: 'production', question: 'How do you keep a configuration with two hundred routes maintainable?', answer: 'Divide it by feature. The main file lists only the areas with `loadChildren`, and each feature has its own routes file that the team owns. Paths that are used in several places come from small functions such as `courseUrl(id)`, so that a change happens once. Tests with `RouterTestingHarness` check the most important addresses, redirects and protections. A check can verify that every route has a title, and that areas which need a login are below a common protected parent.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Configuration for a library', task: 'Write routes for the list, a book, a new book and unknown addresses.', expected: '"New" does not open the page of a book, and typing errors show a helpful page.' },
    { level: 'intermediate', title: 'Moved addresses', task: 'Rename three paths and keep the old ones working, including parameters and query parameters.', expected: 'All old links lead to the right page.' },
    { level: 'advanced', title: 'Own title strategy', task: 'Show the title and the number of unread messages, such as "(3) Orders - Shop".', expected: 'The title changes on navigation and also when the number changes.' },
  ],
  quiz: [
    { question: 'Which route must come first?', options: ['courses/:id', 'courses/new', '**', 'The order does not matter'], answer: 1, explanation: 'The first match wins, and `:id` would also accept "new".' },
    { question: 'When is pathMatch "full" necessary?', options: ['For every parameter', 'For lazy routes', 'For a redirect from an empty path', 'For the page "not found"'], answer: 2, explanation: 'An empty path is the beginning of every URL.' },
    { question: 'What does redirectTo accept in addition to a text?', options: ['A function', 'A component', 'A signal', 'A template'], answer: 0, explanation: 'The function runs in an injection context and returns a text or a UrlTree, also asynchronously.' },
  ],
  diagrams: ['angular-routing'],
};
