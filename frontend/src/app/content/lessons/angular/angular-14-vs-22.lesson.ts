import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'angular-14-vs-22',
  title: 'Angular 14 vs Angular 22',
  level: 'advanced',
  minutes: 25,
  summary: 'What has changed between Angular 14 and 22: modules, control flow, inputs, dependency injection, change detection, forms, tools, with code side by side.',

  definition: [
    'Angular 14 was released in June 2022, Angular 22 in 2026. A new main version appears about every six months.',
    'In between, the way of writing Angular has changed fundamentally, while old code largely continues to work.',
  ],
  why: [
    'Many companies use older versions. Job interviews and migration projects require knowledge of both.',
  ],
  internals: [
    '14: standalone components as a preview, typed forms, `inject()` in constructors and factories.',
    '15: standalone stable, functional guards, `NgOptimizedImage`. 16: signals as a preview, `takeUntilDestroyed`, required inputs.',
    '17: `@if`, `@for`, `@switch` and `@defer`, esbuild as the default, signals stable. 18: server routes as a preview, zoneless as an experiment.',
    '19: standalone as the default, `input()`, `output()` and queries stable, `linkedSignal` and `resource` as previews.',
    '20: `effect`, `toSignal` and others stable, zoneless stable in 20.2, file names without a suffix.',
    '21: zoneless and Vitest as the default, Signal Forms as an experiment, `HttpClient` provided automatically.',
    '22: `OnPush` as the default, `@Service()`, Signal Forms and `httpResource` stable.',
    'Each version is supported for 18 months: six actively, twelve with security corrections. Angular 14 has not received any since November 2023.',
  ],
  syntax: [
    {
      title: 'The same component',
      level: 'intermediate',
      language: 'typescript',
      code: `import { Component, EventEmitter, Input, OnChanges, Output, computed, input, output } from '@angular/core';

// Angular 14
@Component({ selector: 'app-stars-old', template: \`<button type="button" (click)="rated.emit(value)">{{ text }}</button>\` })
export class StarsOldComponent implements OnChanges {
  @Input() value = 0;
  @Output() rated = new EventEmitter<number>();
  text = '';
  ngOnChanges(): void { this.text = '*'.repeat(this.value); }
}

// Angular 22
@Component({ selector: 'app-stars', template: \`<button type="button" (click)="rated.emit(value())">{{ text() }}</button>\` })
export class Stars {
  readonly value = input(0);
  readonly rated = output<number>();
  protected readonly text = computed(() => '*'.repeat(this.value()));
}`,
    },
  ],
  examples: [
    {
      title: 'Template: directives and blocks',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, signal } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';

interface User { readonly id: number; readonly name: string; }

@Component({
  selector: 'app-old-list',
  imports: [NgIf, NgFor],
  template: \`
    <ng-container *ngIf="users.length > 0; else empty">
      <p *ngFor="let user of users; trackBy: byId; let i = index">{{ i + 1 }}. {{ user.name }}</p>
    </ng-container>
    <ng-template #empty><p>old: nobody</p></ng-template>
  \`,
})
export class OldList { users: User[] = [{ id: 1, name: 'Asha' }]; byId(_: number, user: User): number { return user.id; } }

@Component({
  selector: 'app-new-list',
  template: \`@for (user of users(); track user.id) { <p>{{ $index + 1 }}. {{ user.name }}</p> } @empty { <p>new: nobody</p> }\`,
})
export class NewList { protected readonly users = signal<readonly User[]>([{ id: 1, name: 'Asha' }]); }

@Component({ selector: 'app-root', imports: [OldList, NewList], template: \`<app-old-list /><app-new-list />\` })
export class App {}`,
      output: `1. Asha
1. Asha`,
      runnable: true,
      steps: [
        'The blocks need no import, no `ng-container` and no `ng-template`.',
        '`track` is mandatory, so a frequent cause of slow lists is avoided.',
        '`@empty` replaces the separate case for the empty list.',
        '`*ngIf` and `*ngFor` still work in version 22 but are deprecated.',
      ],
    },
    {
      title: 'Application: modules and functions',
      level: 'intermediate',
      language: 'typescript',
      filename: 'main.ts',
      code: `// Angular 14
//   @NgModule({
//     declarations: [AppComponent, UserListComponent],
//     imports: [BrowserModule, HttpClientModule, RouterModule.forRoot(routes)],
//     providers: [{ provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true }],
//     bootstrap: [AppComponent],
//   })
//   export class AppModule {}
//   platformBrowserDynamic().bootstrapModule(AppModule);
//
//   @Injectable({ providedIn: 'root' })
//   export class AuthGuard implements CanActivate {
//     constructor(private auth: AuthService, private router: Router) {}
//     canActivate() { return this.auth.isLoggedIn || this.router.parseUrl('/login'); }
//   }

// Angular 22
import { HttpInterceptorFn, provideHttpClient, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, Component, Service, inject, signal } from '@angular/core';
import { CanActivateFn, Router, RouterOutlet, Routes, provideRouter } from '@angular/router';

@Service()
export class Auth { readonly token = signal<string | null>(null); }

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = inject(Auth).token();
  return next(token ? req.clone({ setHeaders: { Authorization: \`Bearer \${token}\` } }) : req);
};

export const signedIn: CanActivateFn = () => inject(Auth).token() !== null || inject(Router).parseUrl('/login');

@Component({ selector: 'app-root', imports: [RouterOutlet], template: \`<router-outlet />\` })
export class App {}

export const routes: Routes = [{ path: 'account', canActivate: [signedIn], children: [] }];

export const appConfig: ApplicationConfig = { providers: [provideRouter(routes), provideHttpClient(withInterceptors([authInterceptor]))] };
// main.ts: bootstrapApplication(App, appConfig)`,
      output: `Angular 14: AppModule, AppRoutingModule, AuthGuard class, AuthInterceptor class, constructor injection
Angular 22: one configuration object, two functions, inject()`,
      steps: [
        'Modules are no longer needed. Each component states its imports itself.',
        'Guards and interceptors are functions. They need less code and are easier to combine.',
        'Parts that are not used, such as router functions, do not end up in the bundle.',
      ],
    },
    {
      title: 'State and change detection',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, Injectable, Service, computed, inject, signal } from '@angular/core';
import { BehaviorSubject, combineLatest, map } from 'rxjs';

// Angular 14: BehaviorSubject, Observables and the async pipe
@Injectable({ providedIn: 'root' })
export class OldCart {
  private readonly items$ = new BehaviorSubject<readonly number[]>([]);
  private readonly discount$ = new BehaviorSubject(0);
  readonly total$ = combineLatest([this.items$, this.discount$]).pipe(map(([items, d]) => items.reduce((a, b) => a + b, 0) - d));
  add(price: number): void { this.items$.next([...this.items$.value, price]); }
}

@Component({ selector: 'app-old-total', imports: [AsyncPipe], changeDetection: ChangeDetectionStrategy.OnPush, template: \`<p>old {{ cart.total$ | async }}</p>\` })
export class OldTotalComponent { constructor(public readonly cart: OldCart) {} }

// Angular 22: signals. OnPush and zoneless are the default
@Service()
export class Cart {
  private readonly items = signal<readonly number[]>([]);
  private readonly discount = signal(0);
  readonly total = computed(() => this.items().reduce((a, b) => a + b, 0) - this.discount());
  add(price: number): void { this.items.update((all) => [...all, price]); }
}

@Component({ selector: 'app-total', template: \`<p>new {{ cart.total() }}</p>\` })
export class Total { protected readonly cart = inject(Cart); }

@Component({ selector: 'app-root', imports: [OldTotalComponent, Total], template: \`<button type="button" (click)="add()">Add</button> <app-old-total /> <app-total />\` })
export class App {
  private readonly oldCart = inject(OldCart);
  private readonly cart = inject(Cart);
  protected add(): void { this.oldCart.add(20); this.cart.add(20); }
}`,
      output: `[Add]
old 0
new 0
→ click "Add"
old 20
new 20`,
      runnable: true,
      steps: [
        'Both variants work in Angular 22, side by side. This is why step by step migration is possible.',
        'The new variant has no subscription, no operators and no pipe.',
        'RxJS remains the right choice for processes over time, such as typing and live data.',
      ],
    },
  ],
  lineByLine: [
    { code: '@NgModule -> imports in the component', note: 'Dependencies are in the component.' },
    { code: '*ngIf, *ngFor -> @if, @for', note: 'Part of the language, no import.' },
    { code: '@Input() -> input()', note: 'Signal that can be used with `computed`.' },
    { code: 'constructor(private x: X) -> inject(X)', note: 'Also in functions.' },
  ],
  realWorld: [
    'Migration projects in banks, insurers and public authorities.',
    'Job interviews ask about these differences.',
    'Documentation and answers on the web are often outdated. Pay attention to the version.',
  ],
  mistakes: [
    { mistake: 'Believing that old code no longer works.', fix: 'Most of it does, some is deprecated. Check it with `ng update`.' },
    { mistake: 'Mixing the notations at random.', fix: 'Agree on a target and convert per file.' },
    { mistake: 'Taking over old answers from the web.', fix: 'Check the date and the version.' },
    { mistake: 'Jumping from 14 to 22 in one step.', fix: '`ng update` goes version by version.' },
  ],
  bestPractices: [
    'Learn the new notation, and be able to read the old one.',
    'Update at least once a year.',
    'Use the schematics.',
    'Read the change log of every version.',
    'Do not use a version without security support.',
  ],
  interview: [
    { level: 'beginner', question: 'Name five important changes between Angular 14 and Angular 22.', answer: 'Standalone components instead of modules, the blocks `@if` and `@for` instead of `*ngIf` and `*ngFor`, signals with `input()` and `output()` instead of the decorators, `inject()` instead of constructor injection, and no Zone.js with `OnPush` as the default. In addition, `@defer`, functional guards and Vitest.' },
    { level: 'beginner', question: 'Do applications with NgModules still work in Angular 22?', answer: 'Yes. NgModules are still supported and can be mixed with standalone components. Components in a module then need `standalone: false`, which `ng update` adds. For new code, standalone components are recommended.' },
    { level: 'intermediate', question: 'Why were the new control flow blocks introduced?', answer: 'They are part of the template language, so no import is needed. Types are narrowed better, `@else` and `@empty` are simple, `track` is mandatory, and they are faster and smaller. `*ngIf ... else` required a separate `ng-template`, which was difficult to read.' },
    { level: 'intermediate', question: 'What is the advantage of input() over @Input()?', answer: 'The input is a signal: derived values are created with `computed`, without `ngOnChanges`. It is read-only within the component, can be required in a type-safe manner, and changes to it mark exactly the affected views. Conversions are stated as a function.' },
    { level: 'advanced', question: 'How has the model of change detection changed, and what are the consequences for old code?', answer: 'Formerly, Zone.js observed every asynchronous process, and Angular then checked the whole tree or, with `OnPush`, marked parts. Today, changes are reported by signals, events and `markForCheck()`, and Angular checks only marked views. Old code that changes plain fields in `setTimeout`, promises or subscriptions would no longer be displayed. When updating, existing applications keep their behaviour: the schematic adds `provideZoneChangeDetection()` and `ChangeDetectionStrategy.Eager`. The switch is therefore a decision of its own and is made after converting to signals.' },
    { level: 'scenario', question: 'In an interview you are asked: "Our application uses Angular 14. What would convince us to update?"', answer: 'Security first: version 14 has received no corrections since November 2023, so known gaps remain open, and other packages can no longer be updated. Then costs: the longer you wait, the larger the jump, and it becomes harder to find people who like to work with it. Benefits: much faster builds with esbuild, smaller bundles, `@defer` and hydration for better loading times, and simpler code. The effort can be planned, since the update goes version by version with automatic conversion. I would first do a trial update of two days and give an estimate based on it, instead of promising a number.' },
    { level: 'production', question: 'You are responsible for an application with Angular 14, 350 components and a supplier library that no longer exists. How do you plan the way to version 22?', answer: 'First take stock: dependencies and their supported versions, test coverage, custom builder settings. The abandoned library is the greatest risk: replace it, take over the source code or encapsulate it, before starting. Secure the most important processes with end-to-end tests. Then update main version by main version, each as a separate release that goes into production, only with the automatic changes. In doing so, change the builder to esbuild and Node to the required version. Only after version 22 convert the notation step by step: standalone, control flow, inputs, then signals and zoneless. In parallel, product work continues, with a fixed share of time for the migration. Communicate progress and risks regularly.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Translating', task: 'Convert a component in the style of Angular 14 to 22, including the template and the service.', expected: 'The behaviour is the same, and the tests pass.' },
    { level: 'intermediate', title: 'Timeline', task: 'Create a table with one important new feature for each version from 14 to 22.', expected: 'Each statement is supported by the official change log.' },
    { level: 'advanced', title: 'Assessment', task: 'Assess a public Angular project of an older version: what has to be changed for version 22?', expected: 'You give an order with risks.' },
  ],
  quiz: [
    { question: 'Since which version are the blocks @if and @for available?', options: ['14', '15', '17', '22'], answer: 2, explanation: 'As a preview in 17, stable in 18.' },
    { question: 'What is the default strategy in Angular 22?', options: ['Default', 'OnPush', 'Manual', 'Zone'], answer: 1, explanation: 'Angular 22 made OnPush the default change detection strategy, so components no longer need to set it explicitly.' },
    { question: 'How do you update from 14 to 22?', options: ['In one step', 'One main version after the other with ng update', 'By a new project only', 'Not at all possible'], answer: 1, explanation: 'Each step brings its own automatic conversions.' },
  ],
  diagrams: [],
};
