import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'candeactivate',
  title: 'CanDeactivate',
  level: 'intermediate',
  minutes: 20,
  summary: 'Asking before a page is left: guards for unsaved changes, components that take part in the decision, and the limits of the method.',

  definition: [
    '`canDeactivate` is a guard that runs when a route is to be left. It receives the instance of the component that is currently displayed.',
    'If it returns `false`, the user stays on the page.',
  ],
  why: [
    'A wrong click should not delete a long text. The guard asks whether the changes may be lost.',
    'The rule is at the route and not in every link or button.',
  ],
  internals: [
    'The guard receives the component, the current route, the current state and the next state with the desired URL.',
    'It runs before all `canActivate` guards of the target.',
    'The component can be `null` if an error prevented it from being created. A careful guard considers this.',
    'With the back button, the browser has already changed the address when the guard runs. If the navigation is cancelled, the router restores it. `canceledNavigationResolution: "computed"` keeps the history correct.',
    'The guard works only for navigations of the router. When closing the tab or reloading, only the browser event `beforeunload` helps.',
    'The text of the browser dialog for `beforeunload` cannot be changed.',
  ],
  syntax: [
    {
      title: 'A guard with an interface',
      level: 'beginner',
      language: 'typescript',
      code: `import { CanDeactivateFn } from '@angular/router';

export interface HasUnsavedChanges { hasUnsavedChanges(): boolean; }

export const confirmLeave: CanDeactivateFn<HasUnsavedChanges | null> = (component) =>
  !component?.hasUnsavedChanges() || confirm('Discard changes?');

// { path: 'edit', component: Editor, canDeactivate: [confirmLeave] }`,
    },
  ],
  examples: [
    {
      title: 'Staying on the page',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, signal } from '@angular/core';
import { CanDeactivateFn, RouterLink, RouterOutlet, provideRouter, withHashLocation } from '@angular/router';

@Component({
  selector: 'app-editor',
  template: \`<label>Text <input #box [value]="text()" (input)="text.set(box.value)" /></label> <button type="button" (click)="save()">Save</button>\`,
})
export class Editor {
  protected readonly text = signal('');
  private readonly saved = signal('');
  hasUnsavedChanges(): boolean { return this.text() !== this.saved(); }
  protected save(): void { this.saved.set(this.text()); console.log('saved'); }
}

export const keepChanges: CanDeactivateFn<Editor> = (editor) => {
  const changed = editor.hasUnsavedChanges();
  if (changed) console.log('Please save first');
  return !changed;
};

@Component({ selector: 'app-home', template: \`<h1>Home</h1>\` })
export class Home {}

@Component({ selector: 'app-root', imports: [RouterLink, RouterOutlet], template: \`<nav><a routerLink="/home">To home</a></nav> <router-outlet />\` })
export class App {}

export const appConfig: ApplicationConfig = {
  providers: [provideRouter([
    { path: '', component: Editor, pathMatch: 'full', canDeactivate: [keepChanges] },
    { path: 'home', component: Home },
  ], withHashLocation())],
};`,
      output: `To home
Text [] [Save]
→ type "Hello" into "Text"
Text [Hello] [Save]
→ click "To home"
console: Please save first
→ click "Save"
console: saved
→ click "To home"
Home`,
      runnable: true,
      steps: [
        'The guard receives the component and asks it for its state.',
        'With unsaved changes it returns `false`, and the editor stays with its content.',
        'After saving, text and saved value are equal, so leaving is allowed.',
        'Here the user gets only a message. Usually a question with a choice is better.',
      ],
    },
    {
      title: 'A dialog with a decision',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, Service, inject, signal } from '@angular/core';
import { CanDeactivateFn, RouterLink, RouterOutlet, provideRouter, withHashLocation } from '@angular/router';

@Service()
export class LeaveDialog {
  private answer?: (leave: boolean) => void;
  readonly open = signal(false);

  ask(): Promise<boolean> {
    this.answer?.(false);                              // an older question counts as "stay"
    this.open.set(true);
    return new Promise((resolve) => (this.answer = resolve));
  }
  close(leave: boolean): void {
    this.open.set(false);
    this.answer?.(leave);
    this.answer = undefined;
  }
}

export interface HasUnsavedChanges { hasUnsavedChanges(): boolean; }

export const confirmLeave: CanDeactivateFn<HasUnsavedChanges | null> = (component) =>
  component?.hasUnsavedChanges() ? inject(LeaveDialog).ask() : true;

@Component({ selector: 'app-note', template: \`<label>Note <input #box (input)="dirty.set(box.value !== '')" /></label>\` })
export class Note implements HasUnsavedChanges {
  protected readonly dirty = signal(false);
  hasUnsavedChanges(): boolean { return this.dirty(); }
}

@Component({ selector: 'app-home', template: \`<h1>Home</h1>\` })
export class Home {}

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet],
  template: \`
    <nav><a routerLink="/home">To home</a></nav>
    <router-outlet />
    @if (dialog.open()) {
      <section role="alertdialog" aria-labelledby="question">
        <p id="question">Discard changes?</p>
        <button type="button" (click)="dialog.close(false)">Keep editing</button>
        <button type="button" (click)="dialog.close(true)">Discard</button>
      </section>
    }
  \`,
})
export class App { protected readonly dialog = inject(LeaveDialog); }

export const appConfig: ApplicationConfig = {
  providers: [provideRouter([
    { path: '', component: Note, pathMatch: 'full', canDeactivate: [confirmLeave] },
    { path: 'home', component: Home },
  ], withHashLocation())],
};`,
      output: `To home
Note []
→ type "Buy milk" into "Note"
Note [Buy milk]
→ click "To home"
Discard changes?
[Keep editing] [Discard]
→ click "Keep editing"
(no change)
→ click "To home"
Discard changes?
[Keep editing] [Discard]
→ click "Discard"
Home`,
      runnable: true,
      steps: [
        'The guard returns a promise. The router waits until the user has decided.',
        'The dialog is a service, so the guard does not need to know its appearance.',
        'The interface `HasUnsavedChanges` makes the guard usable for all editors.',
        'A production dialog uses the `<dialog>` element with `showModal()`, so that the focus stays inside and Escape works.',
      ],
    },
    {
      title: 'Considering the target and the browser',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, Directive, input, signal } from '@angular/core';
import { CanDeactivateFn, RouterLink, RouterOutlet, provideRouter, withHashLocation, withRouterConfig } from '@angular/router';

interface Draft { hasUnsavedChanges(): boolean; }

export const guardDraft: CanDeactivateFn<Draft | null> = (component, route, state, next) => {
  if (next.url.startsWith('/session-expired')) return true;        // never hold on to the user here
  if (!component?.hasUnsavedChanges()) return true;
  console.log('blocked:', state.url, '->', next.url);
  return false;
};

/** Asks when closing the tab or reloading. The router does not notice these. */
@Directive({ selector: '[appWarnOnUnload]', host: { '(window:beforeunload)': 'warn($event)' } })
export class WarnOnUnload {
  readonly appWarnOnUnload = input.required<boolean>();
  protected warn(event: BeforeUnloadEvent): void {
    if (this.appWarnOnUnload()) event.preventDefault();            // the browser shows its own text
  }
}

@Component({
  selector: 'app-form',
  imports: [WarnOnUnload],
  template: \`<form [appWarnOnUnload]="dirty()"><button type="button" (click)="dirty.set(true)">Change something</button></form>\`,
})
export class FormPage implements Draft {
  protected readonly dirty = signal(false);
  hasUnsavedChanges(): boolean { return this.dirty(); }
}

@Component({ selector: 'app-expired', template: \`<h1>Your session has expired</h1>\` })
export class Expired {}

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet],
  template: \`
    <nav><a routerLink="/other">Other page</a> | <a routerLink="/session-expired">Simulate expiry</a></nav>
    <button type="button" (click)="closeTab()">Try closing</button>
    <router-outlet />
  \`,
})
export class App {
  protected closeTab(): void {
    const event = new Event('beforeunload', { cancelable: true });
    dispatchEvent(event);
    console.log('browser asks:', event.defaultPrevented);
  }
}

export const appConfig: ApplicationConfig = {
  providers: [provideRouter([
    { path: '', component: FormPage, pathMatch: 'full', canDeactivate: [guardDraft] },
    { path: 'other', component: Expired },
    { path: 'session-expired', component: Expired },
  ], withHashLocation(), withRouterConfig({ canceledNavigationResolution: 'computed' }))],
};`,
      output: `Other page | Simulate expiry
[Try closing]
[Change something]
→ click "Try closing"
console: browser asks: false
→ click "Change something"
(no change)
→ click "Try closing"
console: browser asks: true
→ click "Other page"
console: blocked: / -> /other
→ click "Simulate expiry"
Your session has expired`,
      runnable: true,
      steps: [
        'The fourth argument contains the target. Some targets must always be reachable.',
        'The directive registers `beforeunload`. Only with real changes does it ask, otherwise it is annoying.',
        '`canceledNavigationResolution: "computed"` restores the history correctly after a refused "back".',
        'The best protection is to save drafts automatically. Then the question is often unnecessary.',
      ],
    },
  ],
  lineByLine: [
    { code: 'CanDeactivateFn<HasUnsavedChanges | null>', note: 'Type of the component that the guard expects.' },
    { code: 'canDeactivate: [confirmLeave]', note: 'Runs when leaving the route.' },
    { code: 'next.url', note: 'The address the user wants to go to.' },
    { code: 'event.preventDefault()', note: 'Triggers the question of the browser when closing the tab.' },
  ],
  realWorld: [
    'Editors for articles and tickets warn about unsaved text.',
    'Forms with many steps ask before the process is cancelled.',
    'Many modern editors save drafts continuously and need no question.',
  ],
  mistakes: [
    { mistake: 'Using the guard and forgetting reload and closing.', fix: 'Additionally handle `beforeunload`.' },
    { mistake: 'Asking on every page change, even without changes.', fix: 'Compare the current with the saved state.' },
    { mistake: 'Blocking the redirect after the session has expired.', fix: 'Let such targets pass, and save the draft.' },
    { mistake: 'A guard that contains the concrete component class.', fix: 'Use a small interface, so that it fits all editors.' },
  ],
  bestPractices: [
    'Save drafts automatically if the content is valuable.',
    'Formulate clear buttons: "Discard" and "Keep editing", not "Yes" and "No".',
    'Define one interface for all editors.',
    'Mark as saved only after the confirmation of the server.',
    'Test links, the back button, reload and expiry.',
  ],
  interview: [
    { level: 'beginner', question: 'What is canDeactivate used for?', answer: 'To decide whether the current page may be left. The typical case is a form with unsaved changes: the guard asks, and with "stay", the navigation is cancelled.' },
    { level: 'beginner', question: 'Which first argument does a CanDeactivateFn receive that other guards do not?', answer: 'The instance of the component that is being left. The guard can ask it for its state, for example `component.hasUnsavedChanges()`. In addition, it receives the current route, the current state and the next state with the target address.' },
    { level: 'intermediate', question: 'Why does canDeactivate not help when the user closes the tab?', answer: 'Closing and reloading are not navigations of the router, so no guard runs. The browser offers `beforeunload` for this. With `preventDefault()`, it shows its own question whose text cannot be changed. On phones the event is unreliable, so saving drafts is safer.' },
    { level: 'intermediate', question: 'How do you write one guard for many different forms?', answer: 'Define a small interface such as `HasUnsavedChanges` with one method and type the guard with `CanDeactivateFn<HasUnsavedChanges | null>`. Every form component implements it. The guard knows no concrete class, and TypeScript checks in the component whether the method exists.' },
    { level: 'advanced', question: 'What problem arises with the back button and cancelled navigations, and how is it solved?', answer: 'With "back", the browser changes the address before the router can ask. If the navigation is refused, the router must restore the address. With the default `"replace"`, it replaces the current entry, which can destroy the order of the history, so that further clicks on "back" skip pages. With `withRouterConfig({ canceledNavigationResolution: "computed" })`, the router calculates how many steps it has to go forward again and keeps the history intact.' },
    { level: 'scenario', question: 'Users complain that the question appears although they have saved. How do you proceed?', answer: 'Find out what "unsaved" means in the code. Often `form.dirty` stays `true` after saving because `markAsPristine()` or `reset(value)` is missing, or the component navigates before the state is updated. Compare the value with the last state confirmed by the server instead of with an event. Set the state in the success handler and then navigate. Also consider normalisation: if the server trims spaces, the values differ. A test saves and then leaves the page without a question.' },
    { level: 'production', question: 'Your session expires while somebody is writing a long text. What should happen?', answer: 'The text must not be lost. The HTTP interceptor recognises 401 and first tries to renew the session without interrupting. If that fails, save the draft locally, bound to the user and without sensitive data if the device is shared, or keep the page open and ask for the password in a dialog. If the application must redirect to the login, the guard lets this target pass. After the login, `returnUrl` leads back, and the application offers to restore the draft. Autosaving to the server during writing reduces the problem the most.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Note with a question', task: 'Protect a note form so that leaving with changes asks, and without changes does not.', expected: 'Entering a text and deleting it again leads to no question.' },
    { level: 'intermediate', title: 'One guard for three forms', task: 'Introduce an interface and use one guard for three different forms.', expected: 'None of the form classes is mentioned in the guard.' },
    { level: 'advanced', title: 'Draft instead of a question', task: 'Save drafts automatically and offer to restore them on the next visit.', expected: 'After closing the tab, the text can be restored, and after saving, the draft is removed.' },
  ],
  quiz: [
    { question: 'What does the guard receive as its first argument?', options: ['The component that is being left', 'The target component', 'The router', 'The form'], answer: 0, explanation: 'So it can ask for unsaved changes.' },
    { question: 'Which event covers closing the tab?', options: ['NavigationStart', 'popstate', 'beforeunload', 'ngOnDestroy'], answer: 2, explanation: 'The router does not notice closing or reloading.' },
    { question: 'What happens when the guard returns false?', options: ['The application restarts', 'The user stays on the page', 'The form is saved', 'The target opens in a new tab'], answer: 1, explanation: 'The navigation is cancelled, and the component is kept.' },
  ],
  diagrams: [],
};
