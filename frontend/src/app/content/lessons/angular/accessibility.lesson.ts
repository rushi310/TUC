import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'accessibility',
  title: 'Angular Accessibility',
  level: 'advanced',
  minutes: 25,
  summary: 'Making Angular applications usable for everyone: focus when changing pages, announcements, own controls with ARIA, and automatic checks.',

  definition: [
    'Accessibility means that people with and without disabilities can use the application: by keyboard, screen reader, magnification or voice control.',
    'The benchmark is WCAG 2.2, usually level AA. In the EU, it is required by law for many offers.',
  ],
  why: [
    'Single page applications lack things that the browser does by itself for normal pages: announcing the new page, setting the focus and reporting changes.',
  ],
  internals: [
    'Start with the right HTML: `<button>`, `<a href>`, `<label>`, headings in order, and landmarks such as `<main>` and `<nav>`.',
    'When the route changes, set the page title (`title` in the route) and put the focus on the main heading or the content.',
    'Changes without a focus are announced with an area with `role="status"` (polite) or `role="alert"` (urgent). The area must exist before the text is inserted.',
    'Bind ARIA attributes in Angular with `[attr.aria-expanded]` or, since version 20.2, also with `[aria-expanded]`.',
    'Own controls follow the patterns of the ARIA Authoring Practices Guide, including the arrow keys.',
    'axe finds a part of the problems automatically, often estimated at 30 to 50 percent. The rest requires testing by hand.',
    'Contrast: at least 4.5 to 1 for text, 3 to 1 for large text and controls.',
  ],
  syntax: [
    {
      title: 'Basics in the template',
      level: 'beginner',
      language: 'html',
      code: `<a class="skip-link" href="#content">Skip to content</a>
<nav aria-label="Main"><a routerLink="/shop" routerLinkActive="active" ariaCurrentWhenActive="page">Shop</a></nav>
<main id="content" tabindex="-1"><router-outlet /></main>

<label for="email">Email</label>
<input id="email" type="email" [attr.aria-invalid]="invalid()" [attr.aria-describedby]="invalid() ? 'email-error' : null">
@if (invalid()) { <p id="email-error">Please enter a valid address, for example name&#64;example.com.</p> }

<button type="button" [attr.aria-expanded]="open()" aria-controls="details" (click)="toggle()">Details</button>`,
    },
  ],
  examples: [
    {
      title: 'A button must be a button',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  template: \`
    <!-- wrong: not reachable with the tab key, no role, Enter does nothing -->
    <div class="button" (click)="count.set(count() + 1)">Fake</div>
    <!-- right: focus, role, Enter and space bar without any extra code -->
    <button type="button" (click)="count.set(count() + 1)">Real</button>
    <p role="status">Clicked {{ count() }} times</p>
  \`,
})
export class App { protected readonly count = signal(0); }`,
      output: `Fake
[Real]
Clicked 0 times
→ click "Real"
Clicked 1 times`,
      runnable: true,
      steps: [
        'The `div` looks like a button, but only for people who use a mouse.',
        'Repairing it would need `role="button"`, `tabindex="0"` and two keyboard events. The right element brings all of this.',
        '`role="status"` lets screen readers read out the new number.',
      ],
    },
    {
      title: 'Focus and announcement when changing pages',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, ElementRef, Injector, Service, afterNextRender, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { NavigationEnd, Router, RouterLink, RouterOutlet, provideRouter, withHashLocation } from '@angular/router';
import { filter, skip } from 'rxjs';

@Service()
export class Announcer {
  readonly message = signal('');
  say(text: string): void { this.message.set(text); }
}

@Component({ selector: 'app-shop', template: \`<h1>Shop</h1>\` }) export class Shop {}
@Component({ selector: 'app-help', template: \`<h1>Help</h1>\` }) export class Help {}

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet],
  template: \`
    <nav><a routerLink="/shop">Shop</a> | <a routerLink="/help">Help</a></nav>
    <main #content tabindex="-1"><router-outlet /></main>
    <p role="status">{{ announcer.message() }}</p>
  \`,
})
export class App {
  protected readonly announcer = inject(Announcer);
  private readonly content = viewChild.required<ElementRef<HTMLElement>>('content');

  constructor() {
    const injector = inject(Injector);
    const title = inject(Title);
    inject(Router).events.pipe(
      filter((e) => e instanceof NavigationEnd),
      skip(1),                                                        // do not take the focus away when the page is first loaded
      takeUntilDestroyed(),
    ).subscribe(() => afterNextRender(() => {
      this.content().nativeElement.focus();
      this.announcer.say(title.getTitle() + ' loaded');
      console.log('focus on', document.activeElement?.tagName);
    }, { injector }));
  }
}

export const appConfig: ApplicationConfig = {
  providers: [provideRouter([{ path: '', component: Shop, title: 'Shop' }, { path: 'shop', component: Shop, title: 'Shop' }, { path: 'help', component: Help, title: 'Help' }], withHashLocation())],
};`,
      output: `Shop | Help
Shop
→ click "Help"
console: focus on MAIN
Help
Help loaded`,
      runnable: true,
      steps: [
        'Without this, the focus would stay on the link, and screen reader users would not notice that something has changed.',
        '`title` in the route is set by Angular itself. It also helps with browser tabs and the history.',
        '`tabindex="-1"` makes `main` focusable by code without adding it to the tab order.',
        '`skip(1)` leaves the first loading to the browser.',
      ],
    },
    {
      title: 'Tabs according to the ARIA pattern',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, ElementRef, input, model, viewChildren } from '@angular/core';

export interface Tab { readonly id: string; readonly label: string; readonly text: string; }

@Component({
  selector: 'app-tabs',
  template: \`
    <div role="tablist" [attr.aria-label]="label()" (keydown)="onKey($event)">
      @for (tab of tabs(); track tab.id) {
        <button
          #tabButton type="button" role="tab" [id]="'tab-' + tab.id" [attr.aria-selected]="tab.id === active()"
          [attr.aria-controls]="'panel-' + tab.id" [tabIndex]="tab.id === active() ? 0 : -1" (click)="active.set(tab.id)"
        >{{ tab.label }}</button>
      }
    </div>
    @for (tab of tabs(); track tab.id) {
      @if (tab.id === active()) { <div role="tabpanel" tabindex="0" [id]="'panel-' + tab.id" [attr.aria-labelledby]="'tab-' + tab.id">{{ tab.text }}</div> }
    }
  \`,
})
export class Tabs {
  readonly label = input.required<string>();
  readonly tabs = input.required<readonly Tab[]>();
  readonly active = model.required<string>();
  private readonly buttons = viewChildren<ElementRef<HTMLButtonElement>>('tabButton');

  protected onKey(event: KeyboardEvent): void {
    const all = this.tabs();
    const now = all.findIndex((t) => t.id === this.active());
    const next = { ArrowRight: (now + 1) % all.length, ArrowLeft: (now - 1 + all.length) % all.length, Home: 0, End: all.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();                                    // Home and End would scroll the page
    this.active.set(all[next].id);
    this.buttons()[next].nativeElement.focus();
    console.log('selected', all[next].label, '| reachable by Tab:', this.buttons().length, 'buttons, one with tabindex 0');
  }
}

@Component({ selector: 'app-root', imports: [Tabs], template: \`<app-tabs label="Product" [tabs]="tabs" [(active)]="active" />\` })
export class App {
  protected readonly tabs: readonly Tab[] = [{ id: 'a', label: 'Details', text: 'Oak, 2 kg' }, { id: 'b', label: 'Delivery', text: 'Three days' }, { id: 'c', label: 'Reviews', text: '4.5 of 5' }];
  protected active = 'a';
}`,
      output: `[Details] [Delivery] [Reviews]
Oak, 2 kg
→ click "Delivery"
Three days
→ press "ArrowRight" in "Delivery"
console: selected Reviews | reachable by Tab: 3 buttons, one with tabindex 0
4.5 of 5
→ press "ArrowRight" in "Reviews"
console: selected Details | reachable by Tab: 3 buttons, one with tabindex 0
Oak, 2 kg`,
      runnable: true,
      steps: [
        'The tab key leads only to the active tab. The arrow keys move between the tabs. This is called a roving tabindex.',
        'The roles tell the screen reader "tab, 2 of 3, selected".',
        'The panel is linked with its tab through `aria-controls` and `aria-labelledby`.',
        'Ready-made patterns are offered by `@angular/aria` and the CDK. Building it yourself is good for learning, but requires testing.',
      ],
    },
  ],
  lineByLine: [
    { code: 'role="status"', note: 'Announces changed text politely.' },
    { code: 'tabindex="-1"', note: 'Focusable by code, not with the tab key.' },
    { code: '[attr.aria-expanded]="open()"', note: 'Tells the state of a button that opens something.' },
    { code: 'title in the route', note: 'Sets the title of the page with each change.' },
  ],
  realWorld: [
    'Public authorities and shops in the EU must be accessible.',
    'Keyboard operation also helps experts who work quickly.',
    'This platform checks its pages with axe.',
  ],
  mistakes: [
    { mistake: 'Clickable `div` elements.', fix: 'Use `<button>` or `<a href>`.' },
    { mistake: '`outline: none` without a replacement.', fix: 'The focus is invisible. Use `:focus-visible` with a clear frame.' },
    { mistake: '`aria-label` everywhere.', fix: 'It overrides the visible text. First the right HTML, then ARIA if necessary.' },
    { mistake: 'Inserting `role="alert"` together with the text.', fix: 'Often not read out. The area must already exist.' },
  ],
  bestPractices: [
    'Operate every new function once only by keyboard.',
    'Check with axe in tests and additionally by hand with a screen reader.',
    'Never convey information by colour alone.',
    'Use `inert` for areas that are covered.',
    'Plan accessibility from the start, as it is expensive later.',
  ],
  interview: [
    { level: 'beginner', question: 'Why do you use a button element instead of a clickable div?', answer: 'A `<button>` is reachable with the tab key, reacts to Enter and the space bar, is announced as "button" by screen readers and can be disabled. With a `div`, you would have to rebuild all this yourself, and it is easily incomplete.' },
    { level: 'beginner', question: 'What must be considered when changing pages in a single page application?', answer: 'The browser does not load a new page, so screen readers announce nothing, and the focus stays where it was or is lost. Set the title of the page, and move the focus to the main content or the heading. In Angular, this is done with `title` in the route and the router events.' },
    { level: 'intermediate', question: 'What is an aria-live area?', answer: 'An area whose changes a screen reader reads out without having the focus. `role="status"` waits for a pause, `role="alert"` interrupts. It is suitable for messages such as "saved" or "3 results". The area should be in the page from the beginning.' },
    { level: 'intermediate', question: 'What does the rule "No ARIA is better than bad ARIA" mean?', answer: 'ARIA only changes what is announced and not the behaviour. A `role="button"` without keyboard operation promises something that does not work. Wrong attributes confuse more than missing ones. So first use the right HTML elements, and use ARIA only for patterns for which there is none, then completely with keyboard operation.' },
    { level: 'advanced', question: 'How do you organise accessibility tests in a project with limited time?', answer: 'In layers: the lint rules of `angular-eslint` for templates find missing labels and wrong elements while writing. axe in component and end-to-end tests checks every page type in both themes and prevents regression. For the most important processes, a manual test by keyboard and with one screen reader per release, with zoom to 200 % and reduced motion. Shared components are checked particularly thoroughly, since their errors multiply. Regularly, tests with people concerned. Violations are treated like other errors, with a priority according to the impact. A successful automatic check does not prove accessibility.' },
    { level: 'scenario', question: 'A screen reader user reports that nothing happens after submitting the form. Visually, messages appear at the fields. How do you solve it?', answer: 'The messages are not announced, and the focus remains on the button. After submitting, move the focus to the first invalid field, whose message is connected through `aria-describedby` and is therefore read out, with `aria-invalid="true"`. For long forms, show a summary at the top with links to the fields, with `role="alert"` or with the focus on it. The text must say what is wrong and how to correct it. Also report success, for example with `role="status"`. Test with NVDA and VoiceOver, and write a test that checks the focus after a faulty submission.' },
    { level: 'production', question: 'An audit results in 140 violations, and the law applies in three months. How do you proceed?', answer: 'Assign the violations to causes: usually, a few shared components and the colours of the theme are responsible for most. Order by impact: first what blocks processes, such as sign-in, search and purchase by keyboard, then missing names and contrasts, then details. Correct the components centrally and secure each with tests. Set up axe in the pipeline with a limit that only falls. In parallel, train the team and include the criteria in the definition of done and in the design. Publish an accessibility statement with known defects and a contact. Have the corrected processes retested by people concerned, and plan the rest with dates.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Only by keyboard', task: 'Operate your application without a mouse and record every obstacle.', expected: 'Each one is corrected or documented as a ticket.' },
    { level: 'intermediate', title: 'Dialog', task: 'Build a dialog with the `<dialog>` element, focus on opening and returning the focus.', expected: 'It passes axe and can be operated by keyboard.' },
    { level: 'advanced', title: 'Automatic checks', task: 'Add an axe check to the tests of three pages, for both themes.', expected: 'A deliberately built-in violation lets the test fail.' },
  ],
  quiz: [
    { question: 'What do you set focus to when the route changes?', options: ['To the browser\'s address bar', 'To the main content or heading', 'To the last button', 'Nowhere'], answer: 1, explanation: 'Then keyboard and screen reader users continue in the right place.' },
    { question: 'How many problems does axe find?', options: ['All of them', 'Only a part', 'None', 'Only contrast errors'], answer: 1, explanation: 'Manual tests remain necessary.' },
    { question: 'What is a roving tabindex?', options: ['Only one element of a group is reachable with Tab, the arrow keys move within it', 'Every element has tabindex 0', 'A random order', 'A focus trap'], answer: 0, explanation: 'This is the usual pattern for tabs, menus and toolbars.' },
  ],
  diagrams: [],
};
