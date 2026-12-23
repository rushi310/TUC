import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'interview',
  topicId: 'angular-interview-questions',
  title: 'Angular 22 Interview Questions',
  level: 'advanced',
  minutes: 120,
  summary: 'Angular 22 interview question bank from beginner to production level: standalone components, signals and computed state, input, output and model, change detection with OnPush and zoneless, dependency injection, routing with lazy loading and guards, forms, HTTP interceptors, SSR and performance.',

  definition: [
    'This bank collects Angular questions asked for Angular developer and full-stack roles, updated for Angular 22: standalone components, signal-based state, the new control flow, zoneless change detection, functional guards and interceptors, signal forms and server-side rendering.',
  ],
  why: [
    'Angular interviews quickly reveal whether a candidate has kept up: answering with NgModules, decorators and Zone.js-only explanations signals outdated knowledge, while explaining signals, OnPush defaults and functional APIs shows current experience.',
  ],
  internals: [
    'Components and templates: standalone components import what they use; input(), output() and model() replace decorators; templates use @if, @for with track and @switch; the host object replaces HostBinding and HostListener.',
    'Reactivity and change detection: signal(), computed(), effect() and linkedSignal() hold and derive state; OnPush is the default in Angular 22 and applications can run zoneless, so views refresh when signals they read change or events and inputs arrive.',
    'Architecture: services with inject() and providedIn root (or the @Service decorator), hierarchical injectors, lazy-loaded routes with loadComponent and loadChildren, functional guards and resolvers, HTTP interceptors as functions, and SSR with hydration for faster first paint and SEO.',
  ],
  syntax: [
    {
      title: 'Modern component checklist',
      level: 'intermediate',
      language: 'typescript',
      code: `import { Component, computed, input, model, output } from '@angular/core';

@Component({
  selector: 'app-course-card',
  host: { class: 'card', '[class.selected]': 'selected()' },
  template: \`
    <h3>{{ course().title }}</h3>
    <p>{{ feeLabel() }}</p>
    <label><input type="checkbox" [checked]="selected()" (change)="selected.set(!selected())"> Compare</label>
    <button type="button" (click)="enrol.emit(course().id)">Enrol</button>
  \`,
})
export class CourseCard {
  readonly course = input.required<{ id: string; title: string; fee: number }>();
  readonly selected = model(false);           // two-way: [(selected)]="..."
  readonly enrol = output<string>();
  protected readonly feeLabel = computed(() => \`Rs \${this.course().fee.toLocaleString('en-IN')}\`);
}`,
    },
  ],
  examples: [
    {
      title: 'Course list component with signals and new control flow',
      level: 'beginner',
      language: 'typescript',
      filename: 'course-list.ts',
      code: `// Angular 22 (illustrative): standalone component, signals, @for with track, @if/@else, accessible filter
import { Component, computed, signal } from '@angular/core';

interface Course { id: string; title: string; level: 'beginner' | 'advanced' }

@Component({
  selector: 'app-course-list',
  template: \`
    <label for="level">Level</label>
    <select id="level" (change)="level.set($any($event.target).value)">
      <option value="all">All</option>
      <option value="beginner">Beginner</option>
      <option value="advanced">Advanced</option>
    </select>
    <p role="status">{{ visible().length }} of {{ courses().length }} courses</p>
    @if (visible().length) {
      <ul>
        @for (course of visible(); track course.id) {
          <li>{{ course.title }}</li>
        }
      </ul>
    } @else {
      <p>No courses at this level yet.</p>
    }
  \`,
})
export class CourseList {
  protected readonly courses = signal<Course[]>([
    { id: 'html', title: 'HTML and CSS', level: 'beginner' },
    { id: 'ng', title: 'Angular 22', level: 'advanced' },
    { id: 'node', title: 'Node.js and Express', level: 'advanced' },
  ]);
  protected readonly level = signal<'all' | Course['level']>('all');
  protected readonly visible = computed(() =>
    this.level() === 'all' ? this.courses() : this.courses().filter((c) => c.level === this.level()),
  );
}`,
      output: `Rendered result (illustrative):
Initially: "3 of 3 courses" and all three titles.
After choosing Advanced: "2 of 3 courses", Angular 22 and Node.js and Express; only the list and status update.`,
      steps: [
        'Illustrative; add the component to an Angular 22 application created with ng new.',
        'visible is computed from courses and level, so it recalculates only when one of them changes, and with OnPush and zoneless change detection only views that read those signals refresh.',
        'track course.id lets Angular reuse DOM nodes for the same course instead of recreating the list, and role="status" announces the result count.',
      ],
    },
    {
      title: 'Functional interceptor with token refresh',
      level: 'intermediate',
      language: 'typescript',
      filename: 'auth.interceptor.ts',
      code: `// Angular 22 (illustrative): attach the in-memory access token, refresh once on 401, then retry
import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from './auth.service'; // holds the access token in a signal, refresh() uses an HttpOnly cookie

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const isAuthCall = req.url.includes('/api/v1/auth/');
  const withToken = (token: string | null) =>
    token && !isAuthCall ? req.clone({ setHeaders: { Authorization: \`Bearer \${token}\` } }) : req;

  return next(withToken(auth.accessToken())).pipe(
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse) || error.status !== 401 || isAuthCall) return throwError(() => error);
      return auth.refresh().pipe( // shares one in-flight refresh between parallel requests
        switchMap((token) => next(withToken(token))),
        catchError((refreshError: unknown) => {
          auth.expireSession(); // clears state and routes to /login?reason=expired
          return throwError(() => refreshError);
        }),
      );
    }),
  );
};

// app.config.ts: provideHttpClient(withFetch(), withInterceptors([authInterceptor]))`,
      output: `Behaviour (illustrative):
GET /api/v1/progress with a valid token -> 200, no refresh.
Token expired -> 401 -> POST /api/v1/auth/refresh (cookie) -> new token -> GET retried once -> 200.
Refresh rejected -> session expired, user sent to the login page with a message.`,
      steps: [
        'Illustrative; requires an AuthService whose refresh() returns an Observable of the new token and shares a single in-flight request.',
        'The access token lives only in memory and the refresh token in an HttpOnly cookie, so neither is readable from localStorage by injected scripts.',
        'Auth endpoints are excluded to avoid refresh loops, and a failed refresh ends the session instead of retrying forever.',
      ],
    },
    {
      title: 'How computed signals track dependencies',
      level: 'advanced',
      language: 'javascript',
      filename: 'mini-signals.js',
      code: `// Node 24, no dependencies: a tiny model of how signals track dependencies (not Angular's real code)
let activeComputation = null;

function signal(initial) {
  let value = initial;
  const subscribers = new Set();
  const read = () => {
    if (activeComputation) subscribers.add(activeComputation); // remember who read me
    return value;
  };
  read.set = (next) => {
    if (Object.is(next, value)) return; // equal values notify nobody
    value = next;
    [...subscribers].forEach((s) => s.markDirty());
  };
  read.update = (fn) => read.set(fn(value));
  return read;
}

function computed(fn, name) {
  let cached;
  let dirty = true;
  const subscribers = new Set();
  const node = {
    markDirty() {
      if (dirty) return;
      dirty = true;
      [...subscribers].forEach((s) => s.markDirty());
    },
  };
  const read = () => {
    if (activeComputation) subscribers.add(activeComputation);
    if (dirty) {
      const previous = activeComputation;
      activeComputation = node;
      try {
        cached = fn();
        console.log(\`  (recomputed \${name})\`);
      } finally {
        activeComputation = previous;
      }
      dirty = false;
    }
    return cached;
  };
  return read;
}

const price = signal(45000);
const discountPercent = signal(10);
const qty = signal(1);
const discounted = computed(() => price() - (price() * discountPercent()) / 100, 'discounted');
const total = computed(() => discounted() * qty(), 'total');

console.log('total:', total());
console.log('total again (cached):', total());
qty.set(2);
console.log('after qty=2:', total());
qty.set(2);
console.log('same value set, still cached:', total());
discountPercent.set(20);
console.log('after discount=20:', total());`,
      output: `  (recomputed discounted)
  (recomputed total)
total: 40500
total again (cached): 40500
  (recomputed total)
after qty=2: 81000
same value set, still cached: 81000
  (recomputed discounted)
  (recomputed total)
after discount=20: 72000`,
      runnable: true,
      steps: [
        'Save as mini-signals.js and run node mini-signals.js (Node 18 or later). This is a teaching model, not Angular\'s implementation, which adds versioning, glitch-free scheduling and effects.',
        'Reading a signal inside a computed registers the computed as a dependent; setting the signal marks dependents dirty, and they recompute lazily on the next read.',
        'Setting qty to the same value notifies nobody, and the recompute messages print before each total line because console.log evaluates its arguments first.',
      ],
    },
  ],
  lineByLine: [
    { code: 'readonly items = input.required<Item[]>();', note: 'a required signal input' },
    { code: 'private readonly http = inject(HttpClient);', note: 'dependency injection without a constructor' },
    { code: '{ path: \'admin\', loadComponent: () => import(\'./admin/admin-page\').then((m) => m.AdminPage), canActivate: [authGuard] }', note: 'a lazy-loaded, guarded route' },
  ],
  realWorld: [
    'At TUC, Angular is the main front-end framework in the full-stack path; this platform itself uses standalone components, signals, zoneless change detection and prerendering, so it is a working example to discuss.',
  ],
  mistakes: [
    { mistake: 'Explaining change detection only in terms of Zone.js and NgModules', fix: 'Describe Angular 22 defaults: OnPush, signals, zoneless change detection and standalone components.' },
    { mistake: 'Subscribing manually in components and never unsubscribing', fix: 'Use the async pipe, toSignal or takeUntilDestroyed so subscriptions end with the component.' },
    { mistake: 'Using effect() to copy one signal into another', fix: 'Use computed() or linkedSignal() for derived state and keep effect() for side effects such as logging or storage.' },
  ],
  bestPractices: [
    'Explain features in their Angular 22 form: signals, standalone, functional APIs.',
    'Connect each answer to performance or maintainability.',
    'Mention how you would test the feature.',
  ],
  interview: [
    { level: 'beginner', question: 'In an interview, how would you explain a standalone component?', answer: 'A component that declares its own dependencies in its imports array without an NgModule; it is the default in modern Angular and makes lazy loading and tree shaking simpler.' },
    { level: 'beginner', question: 'What are signals in Angular?', answer: 'Reactive values read by calling them; computed signals derive values lazily and effects run side effects, and Angular uses them to know exactly which views need updating.' },
    { level: 'intermediate', question: 'What is the difference between input(), output() and model()?', answer: 'input() receives data from the parent as a signal, output() emits events to the parent, and model() is a writable input that supports two-way binding with the banana-in-a-box syntax.' },
    { level: 'intermediate', question: 'How does dependency injection work in Angular?', answer: 'Angular creates and provides instances from hierarchical injectors; inject() or constructor parameters request them, and providedIn root creates one shared instance for the application.' },
    { level: 'advanced', question: 'How does OnPush change detection decide when to refresh a component?', answer: 'It checks the view when an input reference changes, an event fires in the template, an async pipe emits, or a signal read in the template changes, rather than on every application event.' },
    { level: 'scenario', question: 'An Angular page becomes slow when a list of 5,000 rows updates. How do you fix it?', answer: 'Track items by a stable id in @for, keep OnPush and signals so only affected views update, paginate or virtual scroll with the CDK, and avoid heavy functions called from templates.' },
    { level: 'production', question: 'How do you protect routes and handle session expiry in Angular?', answer: 'Use a functional canActivate guard that checks auth state and redirects to login with a return URL, plus an interceptor that refreshes tokens on 401 and expires the session when refresh fails.' },
    { level: 'advanced', question: 'What does zoneless change detection change for developers?', answer: 'Angular no longer relies on Zone.js patching async APIs, so updates come from signals, template events and markForCheck; code that mutated state in timers without signals will not refresh views.' },
    { level: 'scenario', question: 'After enabling SSR, the browser console shows hydration mismatch errors. What do you check?', answer: 'Code that renders differently on server and client, such as dates, random values, window or localStorage access during render, and invalid HTML nesting; guard browser-only code with afterNextRender.' },
    { level: 'production', question: 'How do you reduce the initial bundle size of a large Angular application?', answer: 'Lazy-load feature routes, use @defer for heavy below-the-fold components, remove unused libraries, check the bundle with source-map-explorer and set budgets in angular.json to catch regressions.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Signals refactor', task: 'Convert a component that uses BehaviorSubject and manual subscriptions to signals, computed and toSignal.', expected: 'Same behaviour with no manual subscriptions and passing component tests.' },
    { level: 'intermediate', title: 'Auth flow', task: 'Implement login, a functional guard, an interceptor with single-flight refresh and a session-expired message.', expected: 'Parallel requests after token expiry trigger exactly one refresh call, verified in tests.' },
    { level: 'advanced', title: 'Performance audit', task: 'Profile a slow list page with Angular DevTools, apply track, OnPush, @defer and virtual scrolling, and measure before and after.', expected: 'A short report with timings showing the improvement.' },
  ],
  quiz: [
    { question: 'In Angular 22, which API creates a two-way bindable property?', options: ['@Input with @Output', 'model()', 'signal()', 'effect()'], answer: 1, explanation: 'model() creates a writable input that supports [(prop)] binding without pairing a separate input and output.' },
    { question: 'Which should derive a filtered list from a signal of items?', options: ['effect() that sets another signal', 'computed()', 'A setInterval', 'ngDoCheck'], answer: 1, explanation: 'computed() derives values lazily and caches them until dependencies change; effect() is for side effects.' },
    { question: 'What does track course.id in @for achieve?', options: ['It sorts the list', 'It filters duplicates', 'It lets Angular reuse DOM nodes for items with the same id', 'It is required for signals'], answer: 2, explanation: 'Tracking by a stable identity avoids recreating DOM for unchanged items when the array changes.' },
  ],
  diagrams: ['angular-signals', 'angular-di'],
};
