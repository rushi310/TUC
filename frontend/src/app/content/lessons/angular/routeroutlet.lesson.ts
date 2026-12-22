import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'routeroutlet',
  title: 'RouterOutlet',
  level: 'intermediate',
  minutes: 20,
  summary: 'The place where the router shows components: nested outlets, named outlets, data for the routed component, and the events of the outlet.',

  definition: [
    '`<router-outlet />` is a placeholder. The router creates the component of the active route directly after this element.',
    'There may be several outlets: nested ones for child routes, and named ones that show a second route at the same time.',
  ],
  why: [
    'The frame of the page stays, and only the part that depends on the address changes.',
    'Named outlets allow areas such as a chat or a help panel that stay open while the main page changes, and that are part of the URL.',
  ],
  internals: [
    'The outlet itself stays empty. The component is its next sibling in the DOM. Styles for the outlet therefore have no effect on the page.',
    'Each level of `children` needs an outlet in the component of the parent route. If it is missing, the child is not displayed.',
    'A named outlet is written in brackets in the URL: `/inbox(help:faq)`.',
    'When leaving a route, the component is destroyed. `RouteReuseStrategy` can change this.',
    'Events: `(activate)` sends the new component, `(deactivate)` the old one.',
    '`[routerOutletData]` passes a value to the component, which reads it as a signal with `inject(ROUTER_OUTLET_DATA)`.',
  ],
  syntax: [
    {
      title: 'Forms of the outlet',
      level: 'beginner',
      language: 'html',
      code: `<!-- primary outlet -->
<router-outlet />

<!-- second outlet with a name -->
<router-outlet name="help" />
<a [routerLink]="[{ outlets: { help: ['faq'] } }]">Open help</a>
<a [routerLink]="[{ outlets: { help: null } }]">Close help</a>

<!-- events and data -->
<router-outlet (activate)="opened($event)" [routerOutletData]="{ compact: true }" />`,
    },
  ],
  examples: [
    {
      title: 'A nested outlet',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component } from '@angular/core';
import { RouterLink, RouterOutlet, provideRouter, withHashLocation } from '@angular/router';

@Component({ selector: 'app-profile', template: \`<p>Your profile</p>\` })
export class Profile {}

@Component({ selector: 'app-security', template: \`<p>Change password</p>\` })
export class Security {}

@Component({
  selector: 'app-settings',
  imports: [RouterLink, RouterOutlet],
  template: \`
    <h1>Settings</h1>
    <nav><a routerLink="profile">Profile</a> | <a routerLink="security">Security</a></nav>
    <router-outlet />
  \`,
})
export class Settings {}

@Component({ selector: 'app-root', imports: [RouterOutlet], template: \`<header>Academy</header> <router-outlet />\` })
export class App {}

export const appConfig: ApplicationConfig = {
  providers: [provideRouter([
    { path: '', redirectTo: 'settings/profile', pathMatch: 'full' },
    { path: 'settings', component: Settings, children: [{ path: 'profile', component: Profile }, { path: 'security', component: Security }] },
  ], withHashLocation())],
};`,
      output: `Academy
Settings
Profile | Security
Your profile
→ click "Security"
Change password`,
      runnable: true,
      steps: [
        'The outlet of `App` shows `Settings`. The outlet of `Settings` shows the child route.',
        'When changing from profile to security, `Settings` stays. Only the inner part is exchanged.',
        'Without the outlet in `Settings`, the address would change, but nothing would appear.',
      ],
    },
    {
      title: 'A named outlet for a help panel',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, inject } from '@angular/core';
import { Router, RouterLink, RouterOutlet, provideRouter, withHashLocation } from '@angular/router';

@Component({ selector: 'app-inbox', template: \`<h1>Inbox</h1>\` })
export class Inbox {}

@Component({ selector: 'app-calendar', template: \`<h1>Calendar</h1>\` })
export class Calendar {}

@Component({ selector: 'app-faq', template: \`<p>Frequent questions</p>\` })
export class Faq {}

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet],
  template: \`
    <nav>
      <a routerLink="/inbox">Mail</a> | <a [routerLink]="[{ outlets: { primary: ['calendar'] } }]">Dates</a> |
      <a [routerLink]="[{ outlets: { help: ['faq'] } }]">Open help</a> | <a [routerLink]="[{ outlets: { help: null } }]">Close help</a>
    </nav>
    <main><router-outlet /></main>
    <aside aria-label="Help"><router-outlet name="help" /></aside>
    <button type="button" (click)="showUrl()">Show URL</button>
  \`,
})
export class App {
  private readonly router = inject(Router);
  protected showUrl(): void { console.log(this.router.url); }
}

export const appConfig: ApplicationConfig = {
  providers: [provideRouter([
    { path: '', redirectTo: 'inbox', pathMatch: 'full' },
    { path: 'inbox', component: Inbox },
    { path: 'calendar', component: Calendar },
    { path: 'faq', component: Faq, outlet: 'help' },
  ], withHashLocation())],
};`,
      output: `Mail | Dates | Open help | Close help
Inbox
[Show URL]
→ click "Open help"
Frequent questions
→ click "Show URL"
console: /inbox(help:faq)
→ click "Dates"
Calendar
→ click "Show URL"
console: /calendar(help:faq)
→ click "Close help"
(no change)
→ click "Show URL"
console: /calendar`,
      runnable: true,
      steps: [
        'The route `faq` states `outlet: "help"`, so it is displayed only in the outlet with this name.',
        'The URL contains both states. A copied link opens the calendar together with the help.',
        'The link "Dates" changes only the primary outlet. The help stays open.',
        '`null` removes the outlet from the address and closes the panel.',
      ],
    },
    {
      title: 'Outlet data and events',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, Signal, computed, inject, signal } from '@angular/core';
import { ROUTER_OUTLET_DATA, RouterLink, RouterOutlet, provideRouter, withHashLocation } from '@angular/router';

interface LayoutData { readonly compact: boolean; }

@Component({ selector: 'app-orders', template: \`<p>Orders, {{ view() }}</p>\` })
export class Orders {
  readonly heading = 'Orders';
  private readonly data = inject(ROUTER_OUTLET_DATA) as Signal<LayoutData | undefined>;
  protected readonly view = computed(() => (this.data()?.compact ? 'compact' : 'detailed'));
}

@Component({ selector: 'app-invoices', template: \`<p>Invoices</p>\` })
export class Invoices { readonly heading = 'Invoices'; }

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet],
  template: \`
    <nav><a routerLink="/orders">To orders</a> | <a routerLink="/invoices">To invoices</a></nav>
    <button type="button" (click)="compact.set(!compact())">Toggle view</button>
    <router-outlet [routerOutletData]="{ compact: compact() }" (activate)="opened($event)" (deactivate)="closed($event)" />
  \`,
})
export class App {
  protected readonly compact = signal(false);
  protected opened(page: unknown): void { if (hasHeading(page)) console.log('opened', page.heading); }
  protected closed(page: unknown): void { if (hasHeading(page)) console.log('closed', page.heading); }
}

function hasHeading(value: unknown): value is { heading: string } {
  return typeof value === 'object' && value !== null && 'heading' in value;
}

export const appConfig: ApplicationConfig = {
  providers: [provideRouter([
    { path: '', children: [], pathMatch: 'full' },
    { path: 'orders', component: Orders },
    { path: 'invoices', component: Invoices },
  ], withHashLocation())],
};`,
      output: `To orders | To invoices
[Toggle view]
→ click "To orders"
console: opened Orders
Orders, detailed
→ click "Toggle view"
Orders, compact
→ click "To invoices"
console: closed Orders
console: opened Invoices
Invoices`,
      runnable: true,
      steps: [
        'The parent passes a value to whatever page is active, although it does not know its type.',
        '`ROUTER_OUTLET_DATA` is a signal. The view is therefore updated when the value changes.',
        '`(activate)` and `(deactivate)` deliver the component instance. The type is unknown, so it is checked.',
        'Use these events sparingly. A common service is usually clearer for communication.',
      ],
    },
  ],
  lineByLine: [
    { code: '<router-outlet />', note: 'The primary place of the current level.' },
    { code: '<router-outlet name="help" />', note: 'Shows only routes with `outlet: "help"`.' },
    { code: '{ outlets: { help: null } }', note: 'Removes the named outlet from the URL.' },
    { code: '[routerOutletData]', note: 'Passes a value to the active page.' },
  ],
  realWorld: [
    'Email programs show a list and the selected message in a nested outlet.',
    'Support systems keep a chat open in a named outlet while agents change pages.',
    'A layout component with an outlet gives the public and the internal area different frames.',
  ],
  mistakes: [
    { mistake: 'Styling `router-outlet` to arrange the page.', fix: 'The page is a sibling of the outlet. Style a surrounding element.' },
    { mistake: 'The child route is not displayed.', fix: 'The component of the parent route needs its own `<router-outlet />` and the import.' },
    { mistake: 'Projecting content between the tags of the outlet.', fix: 'It does not become part of the page. Put it next to the outlet.' },
    { mistake: 'Two outlets without names in one component.', fix: 'Only one primary outlet per level is possible. Give the second a name.' },
  ],
  bestPractices: [
    'Wrap the primary outlet in `<main>`.',
    'Use nested outlets for layouts and tabs that deserve their own address.',
    'Use named outlets only if the second area must be part of the URL. Otherwise a dialog or a signal is simpler.',
    'Set the focus after changing pages.',
    'Type outlet data in one interface.',
  ],
  interview: [
    { level: 'beginner', question: 'Where in the DOM is the routed component created?', answer: 'As a sibling directly after the `<router-outlet>` element. The outlet itself remains in the DOM and stays empty. Therefore layout styles must be applied to a surrounding element or to the host of the component.' },
    { level: 'beginner', question: 'When do you need more than one RouterOutlet?', answer: 'For child routes, each level needs an outlet in the component of the parent. Named outlets are used if two independent areas are controlled by the URL at the same time, for example a main page and a side panel.' },
    { level: 'intermediate', question: 'How is the state of a named outlet represented in the URL?', answer: 'In brackets after the primary path, with the name and the path of the outlet, such as `/inbox(help:faq)`. Reloading and sharing therefore restore both areas. The link is built with `{ outlets: { help: ["faq"] } }`, and `null` removes it.' },
    { level: 'intermediate', question: 'What happens to a component when its route is left?', answer: 'The outlet destroys it, and `ngOnDestroy` and `DestroyRef` callbacks run. When returning, a new instance is created, so local state is lost. State that should survive belongs in a service or in the URL. A custom `RouteReuseStrategy` can keep the component, but makes memory and updates more difficult.' },
    { level: 'advanced', question: 'What are the options for passing data from a layout to the routed page, and how do you choose?', answer: 'The URL is best for everything that should survive a reload. A service provided at the layout route suits shared state with changes in both directions. `routerOutletData` is suited for simple presentation values from the direct parent, such as "compact". Route `data` is for fixed values of the configuration. The events `(activate)` with access to the instance couple the layout to the pages and should remain an exception.' },
    { level: 'scenario', question: 'A list on the left and details on the right: clicking an entry should change the details, but not the scroll position of the list. How do you do it?', answer: 'Make the list the component of the parent route and the details a child route with `:id`. The list contains a `<router-outlet />` at the right. When changing the entry, the list component stays, so its scroll position, filters and loaded data remain. Only the input of the details changes. An empty child route shows "Please select an entry". On small screens, CSS shows either the list or the details.' },
    { level: 'production', question: 'A team wants to show every dialog in a named outlet. What do you recommend?', answer: 'I would decide per dialog. An address makes sense for content that users want to share or reach with the back button, such as a product preview. For confirmations it is harmful: the URL becomes long, the back button opens old dialogs again, and combinations of outlets are hard to test. Named outlets in lazy features and with relative links also have pitfalls. Often a child route below the list is sufficient, whose component opens a dialog and navigates back on closing. Confirmations are opened by a service without a route.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Settings with tabs', task: 'Build a settings page with three tabs as child routes.', expected: 'Each tab has its own address, and reloading keeps it.' },
    { level: 'intermediate', title: 'Side panel', task: 'Add a help panel in a named outlet that stays open while changing pages.', expected: 'The URL contains the help, and the panel can be closed.' },
    { level: 'advanced', title: 'List and details', task: 'Build a list with details next to it, in which the list keeps its scroll position.', expected: 'The list component is created only once. Prove it with a log in the constructor.' },
  ],
  quiz: [
    { question: 'Where is the routed component located?', options: ['Inside router-outlet', 'Directly after router-outlet', 'At the end of body', 'In the index.html'], answer: 1, explanation: 'The outlet is only a marker and stays empty.' },
    { question: 'What is missing if the URL of a child route changes but nothing appears?', options: ['pathMatch', 'A title', 'An outlet in the parent component', 'A guard'], answer: 2, explanation: 'Every level of children needs its own outlet.' },
    { question: 'What does /inbox(help:faq) mean?', options: ['The outlet "help" shows the route faq', 'A query parameter', 'A matrix parameter', 'An invalid URL'], answer: 0, explanation: 'Named outlets are written in brackets after the primary path.' },
  ],
  diagrams: [],
};
