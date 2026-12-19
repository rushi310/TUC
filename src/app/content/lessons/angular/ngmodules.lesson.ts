import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'ngmodules',
  title: 'NgModules',
  level: 'beginner',
  minutes: 20,
  summary: 'The older way of grouping Angular code, how to read it in existing applications, and how to combine it with standalone components.',

  definition: [
    'An NgModule is a class with `@NgModule` that groups components, directives, pipes and providers. Until version 14, every component had to belong to exactly one.',
    'New code does not need them. You will, however, meet them in many existing applications and libraries.',
  ],
  why: [
    'Whoever maintains an older application must understand why a component is known in one template and not in another.',
    'Many libraries still offer modules, such as `ReactiveFormsModule`.',
  ],
  internals: [
    '`declarations`: the components, directives and pipes that belong to this module. Each may be declared only once.',
    '`imports`: other modules whose exports are needed in the templates here. Standalone components may also be listed.',
    '`exports`: what others receive when they import this module.',
    '`providers`: services. From modules loaded at the start they go to the root injector and thus apply everywhere.',
    '`bootstrap`: the root component, only in the first module.',
    'A lazily loaded module gets its own injector. Services in its `providers` are created separately for it.',
    'Do not confuse it with JavaScript modules, which are simply files with `import` and `export`.',
  ],
  syntax: [
    {
      title: 'The parts of a module',
      level: 'beginner',
      language: 'typescript',
      code: `import { Component, NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { ReactiveFormsModule } from '@angular/forms';

@Component({ selector: 'app-root', standalone: false, template: \`<app-cart></app-cart>\` })
export class AppComponent {}
@Component({ selector: 'app-cart', standalone: false, template: \`<p>Cart</p>\` })
export class CartComponent {}

@NgModule({
  declarations: [AppComponent, CartComponent],      // belong to this module
  imports: [BrowserModule, ReactiveFormsModule],    // what their templates need
  exports: [],                                      // what others may use
  providers: [],                                    // services
  bootstrap: [AppComponent],                        // only in the root module
})
export class AppModule {}

// main.ts: platformBrowser().bootstrapModule(AppModule)`,
    },
  ],
  examples: [
    {
      title: 'declarations, exports and imports',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, NgModule, input } from '@angular/core';

@Component({ selector: 'app-star', standalone: false, template: '★' })
export class Star {}

@Component({
  selector: 'app-rating',
  standalone: false,
  template: \`@for (i of [].constructor(value()); track $index) {<app-star></app-star>}\`,
})
export class Rating { readonly value = input.required<number>(); }

@NgModule({
  declarations: [Star, Rating],
  exports: [Rating],              // Star remains internal
})
export class RatingModule {}

@Component({
  selector: 'app-root',
  imports: [RatingModule],        // a standalone component may import modules
  template: \`<p>CSS <app-rating [value]="3"></app-rating></p>\`,
})
export class App {}`,
      output: 'CSS ★★★',
      runnable: true,
      steps: [
        '`standalone: false` marks a component of the old kind. Without it, the declaration in a module would be an error.',
        'Both components belong to `RatingModule`, so `Rating` can use `Star`.',
        'Only `Rating` is exported. `<app-star>` would be unknown in `App`.',
        '`App` is standalone and imports the module. Both worlds fit together.',
      ],
    },
    {
      title: 'A typical older application',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.module.ts',
      code: `import { CommonModule } from '@angular/common';
import { Component, Injectable, ModuleWithProviders, NgModule, InjectionToken, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BrowserModule } from '@angular/platform-browser';
import { RouterModule, Routes } from '@angular/router';

export const API_URL = new InjectionToken<string>('API_URL');

@Injectable()
export class ApiService { readonly url = inject(API_URL); }

// Core module: imported once, only providers
@NgModule({ providers: [ApiService] })
export class CoreModule {
  static forRoot(url: string): ModuleWithProviders<CoreModule> {
    return { ngModule: CoreModule, providers: [{ provide: API_URL, useValue: url }] };
  }
  constructor() {
    if (inject(CoreModule, { optional: true, skipSelf: true })) {
      throw new Error('Import CoreModule only in AppModule');
    }
  }
}

// Shared module: passes on what almost all need, without providers
@NgModule({ exports: [CommonModule, FormsModule] })
export class SharedModule {}

// Feature module with its own routes
@Component({
  selector: 'app-orders',
  standalone: false,
  template: \`<p *ngIf="api.url as url">Orders from {{ url }}</p>\`,
})
export class OrdersComponent { readonly api = inject(ApiService); }

@NgModule({
  declarations: [OrdersComponent],
  imports: [SharedModule, RouterModule.forChild([{ path: '', component: OrdersComponent }])],
})
export class OrdersModule {}

@Component({ selector: 'app-root', standalone: false, template: \`<router-outlet></router-outlet>\` })
export class AppComponent {}

const routes: Routes = [
  { path: 'orders', loadChildren: async () => OrdersModule },   // usually import('./orders.module')
];
@NgModule({
  declarations: [AppComponent],
  imports: [BrowserModule, CoreModule.forRoot('/api'), RouterModule.forRoot(routes)],
  bootstrap: [AppComponent],
})
export class AppModule {}`,
      output: `/orders shows "Orders from /api".
If OrdersModule also imported CoreModule, the application would stop with "Import CoreModule only in AppModule".`,
      steps: [
        '`AppModule` contains the root component and imports everything needed at the start.',
        '`forRoot` is a convention for modules with services: once with providers for the root, and in features with `forChild` without them.',
        'The check in the constructor of `CoreModule` prevents a second import, which would lead to second instances.',
        '`SharedModule` exports other modules. Importing it makes `*ngIf` and `ngModel` known.',
        '`OrdersModule` is loaded lazily as a whole.',
        'Today: `CoreModule` becomes `@Service()` and `app.config.ts`, `SharedModule` disappears, and the feature modules become route files.',
      ],
    },
    {
      title: 'Using module providers in a standalone application',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, EnvironmentProviders, Injectable, InjectionToken, NgModule, importProvidersFrom, inject, makeEnvironmentProviders } from '@angular/core';

// An old library that offers only a module
const TRACKING_ID = new InjectionToken<string>('TRACKING_ID');
@Injectable()
export class Tracker {
  private readonly id = inject(TRACKING_ID);
  send(event: string): string { return this.id + ': ' + event; }
}
@NgModule({ providers: [Tracker] })
export class TrackingModule {
  static forRoot(id: string) {
    return { ngModule: TrackingModule, providers: [{ provide: TRACKING_ID, useValue: id }] };
  }
}

// Own wrapper in the modern style, so that the module appears in only one place
export function provideTracking(id: string): EnvironmentProviders {
  return makeEnvironmentProviders([importProvidersFrom(TrackingModule.forRoot(id))]);
}

@Component({
  selector: 'app-root',
  template: \`<button type="button" (click)="track()">Buy</button> <p>{{ last }}</p>\`,
})
export class App {
  private readonly tracker = inject(Tracker);
  protected last = 'nothing sent';
  protected track(): void { this.last = this.tracker.send('buy'); }
}

export const appConfig: ApplicationConfig = { providers: [provideTracking('shop-1')] };`,
      output: `[Buy]
nothing sent
→ click "Buy"
shop-1: buy`,
      runnable: true,
      steps: [
        'A component can put a module in `imports`, but this does not create services for the whole application.',
        '`importProvidersFrom` takes the providers out of a module. It is permitted only in the configuration of the application or a route.',
        '`provideTracking` hides the old style. If the library is modernised later, you change only this function.',
        '`last` is a normal field. It is displayed because the click comes from the template and thus marks the component. Signals are the safer way.',
      ],
    },
  ],
  lineByLine: [
    { code: 'declarations: [Star, Rating]', note: 'Only for components with `standalone: false`.' },
    { code: 'exports: [Rating]', note: 'Visible to those who import the module.' },
    { code: 'RouterModule.forRoot(routes)', note: 'Today: `provideRouter(routes)`.' },
    { code: 'importProvidersFrom(Module)', note: 'A bridge for libraries without `provide…` functions.' },
  ],
  realWorld: [
    'Applications from the time before 2023 almost always consist of modules.',
    '`ReactiveFormsModule` and `FormsModule` are still modules. You simply enter them in `imports` of a component.',
    'In job interviews, modules are still asked about, because many companies maintain such applications.',
  ],
  mistakes: [
    { mistake: 'Declaring a component in two modules.', fix: 'Declare it in one, export it and import this module.' },
    { mistake: 'Providers in a shared module.', fix: 'Every lazily loaded module then receives its own instance. Use `providedIn: "root"` or `@Service()`.' },
    { mistake: 'Declaring a standalone component in `declarations`.', fix: 'It belongs in `imports`.' },
    { mistake: 'Importing `BrowserModule` in a feature module.', fix: 'It belongs only in the root module. Features use `CommonModule`.' },
    { mistake: 'Creating new modules in new projects.', fix: 'Use standalone components and route files.' },
  ],
  bestPractices: [
    'Write new components as standalone, also in old applications.',
    'Dissolve modules step by step, beginning with the leaves.',
    'Keep services out of modules.',
    'Put the module-only libraries behind a `provide…` function.',
    'Do not mix migration and new features in one commit.',
  ],
  interview: [
    { level: 'beginner', question: 'What is an NgModule?', answer: 'A class with the decorator `@NgModule` that groups components, directives, pipes and services. It determines which of them know each other and what others may use. It was compulsory before standalone components. Today it occurs mainly in existing applications and some libraries.' },
    { level: 'beginner', question: 'What is the difference between declarations, imports and exports in an NgModule?', answer: '`declarations` contains the components, directives and pipes that belong to the module. `imports` contains modules or standalone parts whose elements its templates need. `exports` makes parts available to other modules that import it. What is not exported remains internal.' },
    { level: 'intermediate', question: 'What is the purpose of forRoot and forChild?', answer: 'They are a convention for modules with services. `forRoot` returns the module together with providers and is called once in the root module. `forChild` returns only the directives, and additional settings such as routes, for feature modules. So the service is created only once. With standalone, functions such as `provideRouter` replace them.' },
    { level: 'intermediate', question: 'Why can a service exist twice in a module-based application?', answer: 'Modules loaded at the start put their providers together in the root injector. A lazily loaded module, however, has its own injector. If it imports a shared module with a provider, it creates a second instance, and the state of both differs. The remedy is to provide services with `providedIn: "root"` and to keep shared modules free of providers.' },
    { level: 'advanced', question: 'How do NgModules affect tree shaking compared with standalone components?', answer: 'Modules make it harder to recognise what a component really needs. Older compilers kept everything declared in a module. With Ivy, only what is used in templates is linked, but lazily loaded modules still bring all routes and their parts together, and providers in modules are always included because they are referenced. Standalone components refer directly to what they use, and `providedIn` turns the reference around: the service is included only if someone requests it.' },
    { level: 'scenario', question: 'You add a pipe to a module-based application, and the template reports "No pipe found". What do you check?', answer: 'Whether the pipe is declared in the same module as the component using it. If it is in another, it must be exported there, and that module must be in the `imports` of the component\'s module. Imports are not passed on to other modules automatically. If the pipe is standalone, it belongs in `imports` and not in `declarations`. Then check the `name` of the pipe. A good opportunity is to make the component itself standalone, so that the search ends.' },
    { level: 'production', question: 'Is it worth converting a stable module-based application to standalone?', answer: 'It depends on how much is still being developed. Modules continue to work, so there is no hurry. With active development it pays off: less code, clearer dependencies, easier lazy loading, and new examples and libraries assume it. The migration is largely automatic and can be done in parts. If the application is only maintained or will be replaced, updating to a supported version is more important. Decide for new parts in any case: standalone.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Read a module', task: 'Find out in an existing application which components a module makes available to others.', expected: 'You can justify why a certain component is not visible elsewhere.' },
    { level: 'intermediate', title: 'Dissolve a module', task: 'Convert the `RatingModule` of the example to standalone components.', expected: '`Star` is still not necessary in the imports of `App`.' },
    { level: 'advanced', title: 'Two instances', task: 'Reproduce the problem of a doubled service with a lazily loaded module, and fix it.', expected: 'You show both states with a counter.' },
  ],
  quiz: [
    { question: 'In how many modules may a component be declared?', options: ['None', 'Exactly one', 'Two', 'Any number'], answer: 1, explanation: 'Others receive it through the exports of this module.' },
    { question: 'What replaces RouterModule.forRoot(routes) in standalone applications?', options: ['RouterModule', 'provideRouter(routes)', 'importRouter()', 'Nothing'], answer: 1, explanation: 'The function is in the providers of the application configuration.' },
    { question: 'May a standalone component import an NgModule?', options: ['Yes', 'No', 'Only the root component', 'Only with forwardRef'], answer: 0, explanation: 'This is how FormsModule and ReactiveFormsModule are used.' },
  ],
  diagrams: [],
};
