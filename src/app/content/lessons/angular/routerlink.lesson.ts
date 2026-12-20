import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'routerlink',
  title: 'RouterLink',
  level: 'intermediate',
  minutes: 20,
  summary: 'Links inside the application: fixed and dynamic targets, relative paths, marking the active link, and accessibility.',

  definition: [
    '`RouterLink` is a directive for links to routes. On an `<a>` element it also sets the real `href`.',
    '`RouterLinkActive` adds CSS classes to the link as long as its route is active.',
  ],
  why: [
    'With a normal `href`, the browser would load the whole application again. `routerLink` navigates inside the running application.',
    'Because `href` is set, users can still open the link in a new tab, copy it or see the target.',
  ],
  internals: [
    'The directive builds a URL from the given parts. An array is a list of segments: `["/users", id, "edit"]`. Special characters in values are encoded.',
    'The directive handles only a normal left click. With Ctrl, Shift or the middle button, the browser opens the link as usual.',
    'A path with `/` at the beginning is absolute. Without it, the path is relative to the route in whose template the link is.',
    '`..` goes up one level of the route configuration. This is not always one segment of the URL.',
    '`RouterLinkActive` compares the link with the current URL. By default, the beginning is enough. `{ exact: true }` requires equality.',
    '`ariaCurrentWhenActive="page"` sets `aria-current`, so that screen readers announce the current page.',
    '`[routerLink]="null"` disables the link: the `href` is removed.',
  ],
  syntax: [
    {
      title: 'Forms of the link',
      level: 'beginner',
      language: 'html',
      code: `<a routerLink="/courses">Courses</a>
<a [routerLink]="['/courses', course.id, 'edit']">Edit</a>
<a routerLink="details">Relative to the current route</a>
<a routerLink="../">One level up</a>

<a routerLink="/search" [queryParams]="{ q: 'css' }" fragment="results">Search</a>

<a routerLink="/courses" routerLinkActive="active" ariaCurrentWhenActive="page">Courses</a>
<a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">Home</a>`,
    },
  ],
  examples: [
    {
      title: 'Fixed and dynamic links',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, input } from '@angular/core';
import { RouterLink, RouterOutlet, provideRouter, withComponentInputBinding, withHashLocation } from '@angular/router';

@Component({ selector: 'app-course', template: \`<h1>{{ id() }}</h1>\` })
export class Course { readonly id = input.required<string>(); }

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet],
  template: \`
    <ul>
      @for (course of courses; track course.id) {
        <li><a [routerLink]="['/courses', course.id]">{{ course.name }}</a></li>
      }
    </ul>
    <router-outlet />
  \`,
})
export class App {
  protected readonly courses = [{ id: 'css', name: 'Styles' }, { id: 'c#', name: 'C sharp' }];
}

export const appConfig: ApplicationConfig = {
  providers: [provideRouter([{ path: 'courses/:id', component: Course }, { path: '', children: [] }], withHashLocation(), withComponentInputBinding())],
};`,
      output: `Styles
C sharp
→ click "Styles"
css
→ click "C sharp"
c#`,
      runnable: true,
      steps: [
        'The array contains the segments. Angular joins them with slashes.',
        'The value `c#` contains a special character. The directive encodes it as `c%23`, and the component receives `c#` again.',
        'With a text such as `"/courses/" + id`, the `#` would begin a fragment and the target would be wrong.',
        'The component is reused for the second course. Only the input changes.',
      ],
    },
    {
      title: 'Marking the active link',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, ElementRef, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet, provideRouter, withHashLocation } from '@angular/router';

@Component({ selector: 'app-page', template: \`\` })
export class Page {}

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  template: \`
    <nav aria-label="Main">
      <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }" ariaCurrentWhenActive="page">Home</a> |
      <a routerLink="/courses" routerLinkActive="active" ariaCurrentWhenActive="page">Courses</a> |
      <a routerLink="/courses/7" routerLinkActive="active" ariaCurrentWhenActive="page">Course seven</a>
    </nav>
    <button type="button" (click)="show()">Show active links</button>
    <router-outlet />
  \`,
})
export class App {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected show(): void {
    const active = [...this.host.querySelectorAll('a.active')];
    console.log(active.map((a) => a.textContent + ' (' + a.getAttribute('aria-current') + ')').join(', '));
  }
}

export const appConfig: ApplicationConfig = {
  providers: [provideRouter([
    { path: '', component: Page, pathMatch: 'full' },
    { path: 'courses', component: Page },
    { path: 'courses/:id', component: Page },
  ], withHashLocation())],
};`,
      output: `Home | Courses | Course seven
[Show active links]
→ click "Show active links"
console: Home (page)
→ click "Course seven"
(no change)
→ click "Show active links"
console: Courses (page), Course seven (page)`,
      runnable: true,
      steps: [
        'For `/`, `exact: true` is necessary. Otherwise "Home" would be marked on every page.',
        'On `/courses/7`, "Courses" is also active, since its address is the beginning of the current one. For a menu with areas this is usually wanted.',
        '`ariaCurrentWhenActive` sets `aria-current="page"`. The marking must not consist only of a colour.',
        'If only one link may be the current page, use `exact: true` or `aria-current="true"` for the area.',
      ],
    },
    {
      title: 'Relative links in a feature',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, inject, input } from '@angular/core';
import { ActivatedRoute, Router, RouterLink, RouterOutlet, provideRouter, withComponentInputBinding, withHashLocation } from '@angular/router';

@Component({
  selector: 'app-list',
  imports: [RouterLink],
  template: \`<h1>List</h1> <a routerLink="5">Open five</a>\`,
})
export class List {}

@Component({
  selector: 'app-details',
  imports: [RouterLink],
  template: \`
    <h1>Item {{ id() }}</h1>
    <a routerLink="..">Back to list</a> | <a [routerLink]="['../', +id() + 1]">Next</a>
    <button type="button" (click)="finish()">Finish</button>
  \`,
})
export class Details {
  readonly id = input.required<string>();
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  protected finish(): void {
    // In code, relativeTo must be stated. Without it, the path starts at the root
    void this.router.navigate(['../'], { relativeTo: this.route }).then(() => console.log('now at', this.router.url));
  }
}

@Component({ selector: 'app-root', imports: [RouterLink, RouterOutlet], template: \`<nav><a routerLink="/books">Books</a> | <a routerLink="/films">Films</a></nav> <router-outlet />\` })
export class App {}

const feature = [{ path: '', component: List }, { path: ':id', component: Details }];

export const appConfig: ApplicationConfig = {
  providers: [provideRouter([
    { path: '', children: [], pathMatch: 'full' },
    { path: 'books', children: feature },
    { path: 'films', children: feature },
  ], withHashLocation(), withComponentInputBinding())],
};`,
      output: `Books | Films
→ click "Films"
List
Open five
→ click "Open five"
Item 5
Back to list | Next [Finish]
→ click "Next"
Item 6
→ click "Finish"
console: now at /films
List
Open five`,
      runnable: true,
      steps: [
        'The feature is used twice: under `books` and under `films`. Its links work in both places because they are relative.',
        '`5` is appended to the address of the feature. `..` leads back to the list.',
        '`router.navigate()` is relative to the root by default. `relativeTo` states the starting point.',
        'An absolute link such as `/books/6` would send users of the films to the wrong area.',
      ],
    },
  ],
  lineByLine: [
    { code: '[routerLink]="[\'/courses\', course.id]"', note: 'Segments as an array. Values are encoded automatically.' },
    { code: 'routerLinkActive="active"', note: 'Adds the class while the target is active.' },
    { code: '[routerLinkActiveOptions]="{ exact: true }"', note: 'Only for exactly this address.' },
    { code: 'ariaCurrentWhenActive="page"', note: 'Announces the current page to screen readers.' },
    { code: '{ relativeTo: this.route }', note: 'Starting point for relative paths in code.' },
  ],
  realWorld: [
    'Every navigation bar uses `routerLink` with `routerLinkActive` and `aria-current`.',
    'Breadcrumbs consist of `routerLink` arrays that are created from the active routes.',
    'Reusable features use relative links so that they can be mounted under another path.',
  ],
  mistakes: [
    { mistake: '`routerLink` on a `<div>` or `<button>` for a page change.', fix: 'Use `<a>`. Then keyboard, new tab and screen readers work.' },
    { mistake: '`routerLink="/courses/{{ id }}"` with values from users.', fix: 'Use the array form, which encodes special characters.' },
    { mistake: '"Home" is always marked as active.', fix: 'Set `{ exact: true }` for `/`.' },
    { mistake: '`RouterLink` is missing in `imports`.', fix: 'The attribute has no effect or the compiler reports an unknown property. Import the directive.' },
    { mistake: 'Programmatic navigation in a click handler instead of a link.', fix: 'Use a link if the click only changes the page.' },
  ],
  bestPractices: [
    'Use `<a>` with `routerLink` for navigation and `<button>` for actions.',
    'Use arrays as soon as a value is inserted.',
    'Set `ariaCurrentWhenActive` in all menus.',
    'Use relative links within a feature and absolute links between features.',
    'Give links a meaningful text, not "here".',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between routerLink and href?', answer: '`href` makes the browser load a new page, so the application starts again and loses its state. `routerLink` intercepts the click and lets the router exchange only the component. It also sets `href` on `<a>` elements, so opening in a new tab and copying still work.' },
    { level: 'beginner', question: 'How do you mark the active link in a menu?', answer: 'With `routerLinkActive="active"`. The class is set while the route of the link is active. For the start page, `[routerLinkActiveOptions]="{ exact: true }"` is added, since `/` is the beginning of all addresses. `ariaCurrentWhenActive="page"` gives the same information to screen readers.' },
    { level: 'intermediate', question: 'Why is the array form of routerLink better than joining strings?', answer: 'Angular encodes every value of the array as one segment. A name with a slash, a question mark or `#` therefore stays one value. With joined strings, such a value changes the structure of the URL. The array is also easier to read and can contain matrix parameters.' },
    { level: 'intermediate', question: 'How are relative links resolved?', answer: 'A path without a leading slash starts at the route in whose template the link is located, or at `relativeTo`. `..` goes to the parent route. Decisive is the route configuration: a route with the path `a/b` is one level, so `..` removes both segments. In `router.navigate()` the starting point is the root if `relativeTo` is missing.' },
    { level: 'advanced', question: 'When do you use isActive() instead of RouterLinkActive?', answer: 'The function `isActive(url, router, options)` returns a signal. It is useful when the state is needed outside a link, for example to open a group of a menu, to show an icon or to combine it in a `computed`. `RouterLinkActive` is the simpler choice if only classes and `aria-current` are to be set. Both accept options for exact or partial comparison of path, query parameters and fragment.' },
    { level: 'scenario', question: 'A card as a whole should be clickable, but also contain a button "Add to favourites". How do you build this?', answer: 'Do not put a button inside a link, since nested interactive elements are invalid and confuse screen readers. Put the link on the title and enlarge its clickable area with CSS: the card gets `position: relative`, and the link a pseudo-element that covers the card. The button gets a higher `z-index` and stays separately clickable. So there is one link with a meaningful name, the keyboard works, and opening in a new tab is possible.' },
    { level: 'production', question: 'In production, some users land on wrong pages after clicking links with product names. How do you find and prevent this?', answer: 'Probably the links are joined from strings, and names with `/`, `#`, `?` or `%` change the URL. Search for template texts such as `routerLink="/products/{{ name }}"` and check the affected names in the logs. Convert the links to arrays and, better, use a stable id with an optional readable part in the address. Add a test with difficult names, and a lint rule that forbids interpolation in `routerLink`.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Navigation bar', task: 'Build a menu with four pages that marks the current page visually and for screen readers.', expected: 'Exactly the right link has `aria-current="page"`, and "Home" is not always marked.' },
    { level: 'intermediate', title: 'Breadcrumb', task: 'Show the path from the start page to the current page as links.', expected: 'All levels except the last are links and work after a reload.' },
    { level: 'advanced', title: 'Feature in two places', task: 'Mount the same feature with list, details and editing under two paths.', expected: 'All links stay in the respective area, without knowing its name.' },
  ],
  quiz: [
    { question: 'How is the start page link marked only on the start page?', options: ['With a class in the component', 'With pathMatch', 'With { exact: true }', 'This is the default'], answer: 2, explanation: 'By default, the beginning of the address is enough, and `/` is the beginning of every address.' },
    { question: 'Which element is right for navigating to another page?', options: ['button', 'a', 'div with a click handler', 'span'], answer: 1, explanation: 'Only a link offers the target, a new tab and the correct role.' },
    { question: 'What does router.navigate(["../"]) without relativeTo refer to?', options: ['The current component', 'The last link', 'The root', 'The parent component'], answer: 2, explanation: 'In code, the starting point must be stated with `relativeTo`.' },
  ],
  diagrams: [],
};
