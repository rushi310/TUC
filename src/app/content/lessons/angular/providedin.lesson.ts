import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'providedin',
  title: 'providedIn',
  level: 'intermediate',
  minutes: 20,
  summary: 'The option providedIn and its values, why services provided this way can be removed from the bundle, and when a route is the better place.',

  definition: [
    '`providedIn` in `@Injectable` states in which injector a service registers itself. The usual value is `"root"`.',
    'The service then needs no entry in a `providers` array. `@Service()` does the same automatically.',
  ],
  why: [
    'Formerly every service had to be entered in a module. Forgotten entries led to errors, and unused services remained in the bundle.',
    'With `providedIn`, the service names its place itself, and the build can remove what nobody uses.',
  ],
  internals: [
    'In the old form, the module refers to the service. So it is always part of the bundle. With `providedIn`, only those who inject the service refer to it. If nobody does, it is dropped (tree shaking).',
    '`"root"`: one instance for the application. `"platform"`: one for several Angular applications on the same page.',
    '`"any"` created one instance per lazily loaded injector. It is deprecated.',
    'If a service is used only in a lazily loaded area, its code lies in that chunk, even with `"root"`.',
    'A provider in a component or route has priority over `providedIn`.',
    '`@Injectable()` without `providedIn` must be provided somewhere. This is intended for services that belong to a component or route.',
    '`useFactory` directly in `@Injectable` determines how the instance arises.',
  ],
  syntax: [
    {
      title: 'The values',
      level: 'beginner',
      language: 'typescript',
      code: `import { Injectable, Service } from '@angular/core';
import { Routes } from '@angular/router';

@Service() export class A {}                                  // root, recommended for new services
@Injectable({ providedIn: 'root' }) export class B {}         // the same, older form
@Injectable({ providedIn: 'platform' }) export class C {}     // shared by several applications on the page
@Injectable({ providedIn: 'root', useFactory: () => new D('fixed') })
export class D { constructor(readonly value: string) {} }

@Injectable() export class CheckoutState {}                   // must be provided

export const routes: Routes = [
  {
    path: 'checkout',
    providers: [CheckoutState],                               // one instance for this route and its children
    children: [],
  },
];`,
    },
  ],
  examples: [
    {
      title: 'A service that is never used',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, Injectable, Service, inject, Injector } from '@angular/core';

@Service()
export class Used { constructor() { console.log('Used created'); } readonly text = 'ready'; }

@Service()
export class NeverUsed { constructor() { console.log('NeverUsed created'); } }

@Injectable()                                      // no place stated
export class Homeless {}

@Component({ selector: 'app-root', template: \`<p>{{ text }}</p> <button type="button" (click)="again()">Again</button>\` })
export class App {
  private readonly injector = inject(Injector);
  protected readonly text = inject(Used).text;
  protected again(): void {
    console.log('same instance:', this.injector.get(Used) === this.injector.get(Used));
    console.log('Homeless:', this.injector.get(Homeless, null));
  }
}`,
      output: `console: Used created
ready
[Again]
→ click "Again"
console: same instance: true
console: Homeless: null`,
      runnable: true,
      steps: [
        'Only `Used` is created, at the moment of the request.',
        '`NeverUsed` is neither created nor contained in the production bundle.',
        'Further requests return the same instance.',
        '`Homeless` is not provided anywhere, so the injector returns the replacement value `null`.',
      ],
    },
    {
      title: 'root or route?',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, Injectable, Service, inject, signal } from '@angular/core';
import { RouterLink, RouterOutlet, provideRouter, withHashLocation } from '@angular/router';

@Service() export class Cart { readonly items = signal(0); }             // needed everywhere

@Injectable() export class CheckoutState {                               // only within the checkout
  readonly step = signal(1);
  constructor() { console.log('CheckoutState created'); }
}

@Component({ selector: 'app-shop', template: \`<button type="button" (click)="cart.items.set(cart.items() + 1)">Add ({{ cart.items() }})</button>\` })
export class Shop { protected readonly cart = inject(Cart); }

@Component({ selector: 'app-address', template: \`<button type="button" (click)="s.step.set(s.step() + 1)">Address, step {{ s.step() }}</button>\` })
export class Address { protected readonly s = inject(CheckoutState); }

@Component({ selector: 'app-payment', template: \`<p>Payment, step {{ s.step() }}, {{ cart.items() }} items</p>\` })
export class Payment { protected readonly s = inject(CheckoutState); protected readonly cart = inject(Cart); }

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink],
  template: \`<a routerLink="/">Shop</a> <a routerLink="/checkout/address">Address</a> <a routerLink="/checkout/payment">Payment</a> <router-outlet />\`,
})
export class App {}

export const appConfig: ApplicationConfig = {
  providers: [provideRouter([
    { path: '', component: Shop, pathMatch: 'full' },
    { path: 'checkout', providers: [CheckoutState], children: [{ path: 'address', component: Address }, { path: 'payment', component: Payment }] },
  ], withHashLocation())],
};`,
      output: `ShopAddressPayment [Add (0)]
→ click "Add (0)"
ShopAddressPayment [Add (1)]
→ click "Address"
console: CheckoutState created
ShopAddressPayment [Address, step 1]
→ click "Address, step 1"
ShopAddressPayment [Address, step 2]
→ click "Payment"
ShopAddressPayment
Payment, step 2, 1 items
→ click "Shop"
ShopAddressPayment [Add (1)]
→ click "Address"
ShopAddressPayment [Address, step 2]`,
      runnable: true,
      steps: [
        'The cart is in `root` and is available everywhere.',
        '`CheckoutState` is created only when the checkout is opened. Both steps share it.',
        'After leaving and returning, the step is still there: the injector of the route is kept by default. If it should begin anew, reset it or provide it in a layout component.',
        'Outside the checkout, `inject(CheckoutState)` fails. This is desired, since it has no business there.',
      ],
    },
    {
      title: 'Tree shaking: why the direction of the reference counts',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, InjectionToken, Injectable, inject } from '@angular/core';

// A) Entered in the configuration: the configuration refers to the class. It always remains in the bundle
@Injectable()
export class HeavyReportA { run(): string { return 'report A'; } }

// B) Provides itself: only users refer to it. Without users it is removed
@Injectable({ providedIn: 'root' })
export class HeavyReportB { run(): string { return 'report B'; } }

// C) The same for values
export const REPORT_OPTIONS = new InjectionToken<{ pages: number }>('REPORT_OPTIONS', { factory: () => ({ pages: 10 }) });

// D) Chosen at run time: the code that creates it decides
interface Exporter { save(): string; }
export const EXPORTER = new InjectionToken<() => Promise<Exporter>>('EXPORTER', {
  // In a project: () => () => import('./pdf-exporter').then((m) => new m.PdfExporter())
  factory: () => async () => ({ save: () => 'saved ' + PAGES + ' pages' }),
});
const PAGES = 10;

@Component({ selector: 'app-root', template: \`<button type="button" (click)="export()">Export</button>\` })
export class App {
  private readonly b = inject(HeavyReportB);
  private readonly options = inject(REPORT_OPTIONS);
  private readonly loadExporter = inject(EXPORTER);

  protected async export(): Promise<void> {
    console.log(this.b.run(), this.options.pages);
    const exporter = await this.loadExporter();            // the heavy code is loaded only now
    console.log(exporter.save());
  }
}

export const appConfig: ApplicationConfig = { providers: [HeavyReportA] };   // nobody uses A, but it is delivered`,
      output: `[Export]
→ click "Export"
console: report B 10
console: saved 10 pages`,
      runnable: true,
      steps: [
        'A build tool may remove only what nobody refers to. An entry in `providers` is a reference.',
        'B and C name their place themselves, so the arrow points from the user to the service.',
        'Large libraries should not be reachable from a root service with a normal `import`. Load them with `import()` when they are needed.',
        'Check the result with `ng build --stats-json` and an analysis of the bundle.',
      ],
    },
  ],
  lineByLine: [
    { code: "@Injectable({ providedIn: 'root' })", note: 'Corresponds to `@Service()`.' },
    { code: "providedIn: 'platform'", note: 'Rare: shared by several applications on one page.' },
    { code: 'providers: [CheckoutState]', note: 'At the route: exists only in this area.' },
    { code: '@Injectable()', note: 'Without a place. Somebody must provide it.' },
  ],
  realWorld: [
    'Nearly all services in existing projects use `providedIn: "root"`.',
    '`"platform"` is used for micro frontends, so that several applications share one message service.',
    'State of multi-step processes is provided at the route.',
  ],
  mistakes: [
    { mistake: '`providedIn: "root"` and additionally in `providers` of a component.', fix: 'Decide. Otherwise there are two instances.' },
    { mistake: 'Root services that import huge libraries.', fix: 'Load the library with `import()` in the method.' },
    { mistake: 'State of a page in `root`.', fix: 'It survives leaving the page. Provide it at the route or component.' },
    { mistake: '`providedIn: "any"`.', fix: 'Deprecated. Use routes with `providers`.' },
    { mistake: 'Believing that "root" means "in the main bundle".', fix: 'The code lies where it is used. Only the instance is global.' },
  ],
  bestPractices: [
    'New services with `@Service()`.',
    'Choose the place by lifetime and not by folder.',
    'Give services for a route or component no `providedIn`, so that wrong use is noticed.',
    'Check large dependencies in the bundle.',
    'Note in a comment where a service without a place belongs.',
  ],
  interview: [
    { level: 'beginner', question: 'What does providedIn: "root" do?', answer: 'The service registers itself in the root injector. It can be injected everywhere, there is one instance, and it is created on first use. No entry in a `providers` array is needed. `@Service()` in Angular 22 has the same effect with a shorter notation.' },
    { level: 'beginner', question: 'What happens if you use @Injectable() without providedIn and provide it nowhere?', answer: 'As soon as somebody requests it, Angular reports NG0201, "No provider". Such a service must be listed in `providers` of a component, a route or the application. This is intended if it is to exist only there. If it was meant globally, `providedIn: "root"` is missing.' },
    { level: 'intermediate', question: 'Why are providedIn services tree-shakable and those in a providers array not?', answer: 'A build tool removes code to which nobody refers. An entry in `providers` is a reference, so the class remains even if nobody injects it. With `providedIn`, the instruction for creating is at the class itself, and only those who inject it refer to it. If nobody does, it disappears. The same applies to an `InjectionToken` with a `factory`.' },
    { level: 'intermediate', question: 'Is a root service always part of the initial bundle?', answer: 'No. The code is placed where it is imported. If only a lazily loaded page uses the service, it is in the chunk of this page. If two lazy pages use it, it lies in a common chunk. Only if something from the start uses it is it in the initial bundle. "Root" concerns the instance and its lifetime, not the place of the code.' },
    { level: 'advanced', question: 'When would you use providedIn: "platform", and what are the risks?', answer: 'If several Angular applications run on one page and should share something, for example micro frontends with a common login or message service. The platform injector is above all root injectors. Risks: it works only if the applications share the same Angular and the same class, so the same bundle of the library. Otherwise there are several platforms. State lives until the page is reloaded, even if the applications are destroyed. And such a shared service couples teams that should be independent. Often, browser events or a small neutral library are better.' },
    { level: 'scenario', question: 'A multi-step form shows the data of the previous order when it is opened again. The state service uses providedIn: "root". What do you change?', answer: 'The instance lives as long as the application, so old data remains. Remove `providedIn` and provide the service in the layout component of the form, so it is destroyed when leaving. At the route it would be separated from the rest, but its injector is kept by default, so the state would also survive. Alternatively keep it and call `reset()` deliberately after completing and when starting. If the draft should survive reloading, store it on the server or in the browser, with a question "continue?". A test opens the form twice.' },
    { level: 'production', question: 'How do you find out why a large library ends up in the initial bundle, and what does it have to do with services?', answer: 'Build with `--stats-json` and examine the result with a bundle analysis such as esbuild\'s analyser. It shows through which import chain the library is contained. Often a root service imports it at the top, and the service is used by the header or an initialiser. Then move the import into the method with `import()`, or divide the service: a small part for the start and a large one for the feature. Also check files that re-export everything. Set a budget in `angular.json`, so that the build fails if it happens again.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Convert', task: 'Convert three services from a `providers` array to `@Service()`.', expected: 'The application works, and the array is shorter.' },
    { level: 'intermediate', title: 'Choose the place', task: 'Decide for eight services between root, route and component.', expected: 'Each decision names the lifetime of the data.' },
    { level: 'advanced', title: 'Reduce the bundle', task: 'Find a large library in the initial bundle and move it into a chunk that is loaded later.', expected: 'Sizes before and after, and a budget in the configuration.' },
  ],
  quiz: [
    { question: 'Which decorator corresponds to @Injectable({ providedIn: "root" })?', options: ['@Component()', '@Service()', '@Directive()', '@Root()'], answer: 1, explanation: 'It has been available since Angular 22.' },
    { question: 'Where is the code of a root service that only a lazy page uses?', options: ['In the main bundle', 'In the chunk of that page', 'On the server', 'It is removed'], answer: 1, explanation: 'Only the instance is global.' },
    { question: 'What is no longer recommended?', options: ["providedIn: 'root'", "providedIn: 'any'", 'providers at the route', '@Service()'], answer: 1, explanation: 'It is deprecated. Use providers at routes.' },
  ],
  diagrams: ['angular-di'],
};
