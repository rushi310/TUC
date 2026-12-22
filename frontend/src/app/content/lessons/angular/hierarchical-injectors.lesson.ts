import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'hierarchical-injectors',
  title: 'Hierarchical Injectors',
  level: 'intermediate',
  minutes: 30,
  summary: 'Where Angular searches for a dependency: element injectors, environment injectors, providers and viewProviders, and steering the search with optional, self, skipSelf and host.',

  definition: [
    'Angular has not one injector but a hierarchy. A request begins at the element of the component and goes upwards until somebody can answer it.',
    'There are two kinds: element injectors along the page, and environment injectors for the application and its routes.',
  ],
  why: [
    'So the same service can exist once globally or separately for each dialog, depending on where it is provided.',
    'Many puzzling errors, such as two shopping carts, can be explained by it.',
  ],
  internals: [
    'Order: own element, parent elements up to `App`, then the environment injector of the route, then `root`, then `platform`. At the end comes the error NG0201.',
    'An element has an injector only if a component or directive with `providers` is on it. Directives and components themselves can also be requested there.',
    '`providers` of a component are visible for itself, its template and its projected content. `viewProviders` only for itself and its template, not for projected content.',
    'Options of `inject`: `optional` returns `null` instead of an error. `self` searches only at the own element. `skipSelf` begins at the parent. `host` searches up to the host component of the template.',
    'Each route with `providers` receives its own environment injector, created when it is first activated.',
    'An instance lives as long as its injector. With a component, it ends when the component is destroyed.',
    'What was created higher up cannot see what is provided further down: a root service cannot inject a service that is provided only in a component.',
  ],
  syntax: [
    {
      title: 'Places and options',
      level: 'beginner',
      language: 'typescript',
      code: `import { Component, Injectable, inject } from '@angular/core';
import { Routes } from '@angular/router';

@Injectable() export class State {}
@Injectable() export class Internal {}
@Injectable() export class ReportState {}

@Component({
  selector: 'app-panel',
  providers: [State],                 // also for projected content
  viewProviders: [Internal],          // only for the own template
  template: '<ng-content />',
})
export class Panel {
  private readonly own = inject(State, { self: true });
  private readonly outer = inject(State, { skipSelf: true, optional: true });   // the one of a surrounding panel
}

@Component({ selector: 'app-reports', template: '' }) export class Reports {}
export const routes: Routes = [
  { path: 'reports', component: Reports, providers: [ReportState] },             // own environment injector
];`,
    },
  ],
  examples: [
    {
      title: 'Global or own instance',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, Service, inject, input, signal } from '@angular/core';

@Service()
export class Counter { readonly value = signal(0); }

@Component({
  selector: 'app-shared',
  template: \`<button type="button" (click)="c.value.set(c.value() + 1)">{{ name() }} shared {{ c.value() }}</button>\`,
})
export class Shared { readonly name = input.required<string>(); protected readonly c = inject(Counter); }

@Component({
  selector: 'app-own',
  providers: [Counter],
  template: \`<button type="button" (click)="c.value.set(c.value() + 1)">{{ name() }} own {{ c.value() }}</button>\`,
})
export class Own { readonly name = input.required<string>(); protected readonly c = inject(Counter); }

@Component({
  selector: 'app-root',
  imports: [Shared, Own],
  template: \`<app-shared name="A" /> <app-shared name="B" /> <app-own name="C" /> <app-own name="D" />\`,
})
export class App {}`,
      output: `[A shared 0] [B shared 0] [C own 0] [D own 0]
→ click "A shared 0"
[A shared 1] [B shared 1] [C own 0] [D own 0]
→ click "C own 0"
[A shared 1] [B shared 1] [C own 1] [D own 0]`,
      runnable: true,
      steps: [
        'A and B find no provider at their element, so the request reaches `root`. Both have the same counter.',
        'C and D provide `Counter` themselves, so each has its own.',
        'The class is the same in all cases. Only the place of providing decides.',
      ],
    },
    {
      title: 'Steering the search',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, InjectionToken, inject } from '@angular/core';

const LEVEL = new InjectionToken<number>('LEVEL', { factory: () => 0 });

@Component({
  selector: 'app-section',
  providers: [{ provide: LEVEL, useFactory: () => inject(LEVEL, { skipSelf: true }) + 1 }],
  template: \`<p>level {{ level }}</p> <ng-content />\`,
})
export class Section { protected readonly level = inject(LEVEL); }

@Component({ selector: 'app-probe', template: \`<p>{{ text }}</p>\` })
export class Probe {
  protected readonly text = [
    'found ' + inject(LEVEL),
    'self ' + inject(LEVEL, { self: true, optional: true }),
    'host ' + inject(LEVEL, { host: true, optional: true }),
    'parent section: ' + (inject(Section, { optional: true }) ? 'yes' : 'no'),
  ].join(', ');
}

@Component({
  selector: 'app-root',
  imports: [Section, Probe],
  template: \`
    <app-probe />
    <app-section>
      <app-section><app-probe /></app-section>
    </app-section>
  \`,
})
export class App {}`,
      output: `found 0, self null, host null, parent section: no
level 1
level 2
found 2, self null, host 2, parent section: yes`,
      runnable: true,
      steps: [
        'Each section asks its parent for the level and adds 1. Without `skipSelf`, the factory would ask itself and fail with a circular dependency.',
        'Outside, the search reaches `root`, where the factory of the token returns 0.',
        '`self` finds nothing, as the element of `Probe` itself provides nothing.',
        '`host` searches only up to the component in whose template `Probe` stands. The sections lie within it, so they are found.',
        'A component can also be requested directly, here `Section`.',
      ],
    },
    {
      title: 'providers, viewProviders, and the direction of visibility',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, Injectable, Injector, Service, inject, signal } from '@angular/core';

@Injectable() export class PanelState { readonly name = 'panel state'; ngOnDestroy(): void { console.log('panel state destroyed'); } }
@Injectable() export class Secret { readonly name = 'secret'; }

@Component({ selector: 'app-child', template: \`<p>{{ text }}</p>\` })
export class Child {
  protected readonly text =
    (inject(PanelState, { optional: true })?.name ?? 'no state') + ' / ' + (inject(Secret, { optional: true })?.name ?? 'no secret');
}

@Component({
  selector: 'app-panel',
  imports: [Child],
  providers: [PanelState],
  viewProviders: [Secret],
  template: \`<app-child /> <ng-content />\`,
})
export class Panel {}

// A root service cannot see what is provided further down
@Service()
export class GlobalService {
  readonly state = inject(PanelState, { optional: true });
}

@Component({
  selector: 'app-root',
  imports: [Panel, Child],
  template: \`
    @if (open()) { <app-panel><app-child /></app-panel> }
    <button type="button" (click)="check()">Check</button>
    <button type="button" (click)="open.set(false)">Close</button>
  \`,
})
export class App {
  private readonly injector = inject(Injector);
  protected readonly open = signal(true);
  protected check(): void { console.log('root sees panel state:', this.injector.get(GlobalService).state !== null); }
}`,
      output: `panel state / secret
panel state / no secret
[Check] [Close]
→ click "Check"
console: root sees panel state: false
→ click "Close"
console: panel state destroyed`,
      runnable: true,
      steps: [
        'The first child is in the template of the panel and sees both.',
        'The second is projected: it belongs to the parent and receives `PanelState` but not `Secret`.',
        'So a component can keep inner services away from foreign content.',
        'The root service finds nothing, even if a panel is open. The search goes only upwards.',
        'When closing, the instance is destroyed with the panel, and `ngOnDestroy` runs.',
      ],
    },
  ],
  lineByLine: [
    { code: 'inject(LEVEL, { skipSelf: true })', note: 'Begins at the parent element.' },
    { code: 'providers: [Counter]', note: 'A separate instance for each component of this kind.' },
    { code: 'viewProviders: [Secret]', note: 'Invisible for projected content.' },
    { code: '{ host: true, optional: true }', note: 'Not beyond the component whose template is meant.' },
  ],
  realWorld: [
    'Form directives search their group with `host` and `skipSelf`.',
    'Trees, menus and nested comments ask the surrounding instance.',
    'State per dialog, per tab or per map widget.',
  ],
  mistakes: [
    { mistake: 'Providing a service in a component and expecting shared state.', fix: 'Remove it from `providers`, so that `root` supplies it.' },
    { mistake: 'A root service injects something from a component or route.', fix: 'This is the wrong direction. Pass the value as a parameter, or provide the service further down too.' },
    { mistake: 'A list with 1,000 rows, each with its own service.', fix: 'Provide it at the list if a common one is enough.' },
    { mistake: 'A dialog opened in code does not find the services of its opener.', fix: 'Pass the injector when opening.' },
    { mistake: 'Scattering `@Optional` and `host` as a guess.', fix: 'Look at the injector tree in the DevTools.' },
  ],
  bestPractices: [
    '`root` by default, and lower only for a reason: own state or limited lifetime.',
    'For state of a feature, prefer the route to a component.',
    'Use `self` and `host` for directives that belong together.',
    'Document in the service where it is to be provided.',
    'Destroy what lives in a service with `ngOnDestroy` or `DestroyRef`.',
  ],
  interview: [
    { level: 'beginner', question: 'What happens when a component injects a service?', answer: 'Angular first looks whether the component itself provides it, then the parent elements up to the root component, then the injector of the route, and finally `root`. The first match is used. If no instance exists there yet, it is created. If nobody provides it, the error NG0201 "No provider" appears.' },
    { level: 'beginner', question: 'What is the effect of adding a service to the providers of a component?', answer: 'Every instance of this component receives its own instance of the service. The component, its children and projected content share it. When the component is removed, the service is destroyed. This is sensible for state per dialog or per widget. If you do it by mistake with a global service, it leads to separate states.' },
    { level: 'intermediate', question: 'Explain optional, self, skipSelf and host.', answer: '`optional` returns `null` if nothing is found. `self` searches only at the own element, for example for another directive there. `skipSelf` skips it and begins at the parent, which is necessary if you yourself provide the same token. `host` limits the search to the component whose template contains the element. They are passed as an option to `inject` and may be combined, such as `{ skipSelf: true, optional: true }`.' },
    { level: 'intermediate', question: 'What is the difference between providers and viewProviders?', answer: 'Both apply to the component and its template. `providers` are additionally visible for content that is projected into it with `<ng-content>`. `viewProviders` are not. So libraries protect inner services from foreign content, and projected components do not accidentally receive a different instance. In applications, `providers` is nearly always sufficient.' },
    { level: 'advanced', question: 'How do element injectors and environment injectors interact for lazy-loaded routes?', answer: 'First, the search goes up through all element injectors, as given by the page: from the component through `<router-outlet>` to `App`. Only then does it continue in the environment hierarchy, beginning with the injector of the activated route, its parent routes, and `root`. So a provider in a component always wins over one at the route. The injector of a route arises at first activation and by default remains after leaving, so state is kept. Dynamically created components need the suitable injectors passed to them.' },
    { level: 'scenario', question: 'A dialog opened via a service cannot find a service that its opening page provides at component level. Why, and how do you fix it?', answer: 'The dialog is not created in the tree of the page but at the application, so its search does not pass through the page. It reaches only `root`. Pass the injector when opening: the CDK dialog has the option `injector` or `viewContainerRef`, and with the own function `createComponent` the `elementInjector`. Alternatively pass the required data directly, which is looser and easier to test. Or provide the service at the route, whose environment injector is then given. Check the solution by opening the dialog twice, and make sure that the state is right.' },
    { level: 'production', question: 'How do you find and fix memory and state problems caused by service scopes?', answer: 'Typical patterns: a service at the component that should be global, so data is lost when navigating; or a global service that holds data of closed pages forever. In the DevTools, look at the injector tree and where the instance comes from. With a heap snapshot, count the instances of the class: if it grows with every opening, a subscription or a timer holds it. Set the scope according to the lifetime of the data: page → route or component, application → root. Implement cleanup, and test that after destruction nothing more runs. Write the decision in a comment at the class.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Two lists', task: 'Place two lists with their own filter state on one page, with one service class.', expected: 'The filters do not influence each other.' },
    { level: 'intermediate', title: 'Nested comments', task: 'Build comments that know their depth through `skipSelf` and are no longer indented from depth 5 on.', expected: 'The depth is not passed as an input.' },
    { level: 'advanced', title: 'Draw the tree', task: 'Draw the injectors of a page with route, dialog and projected content, and mark for five requests where they are answered.', expected: 'You check it with the DevTools.' },
  ],
  quiz: [
    { question: 'In which direction does Angular search?', options: ['Downwards to the children', 'Upwards to the parents and root', 'Sideways', 'Randomly'], answer: 1, explanation: 'The own element is first.' },
    { question: 'Who does not see viewProviders?', options: ['The component', 'Children in its template', 'Projected content', 'Nobody'], answer: 2, explanation: 'It belongs to the template of the parent.' },
    { question: 'Which option is needed if you provide the same token that you are asking for?', options: ['self', 'skipSelf', 'optional', 'host'], answer: 1, explanation: 'Otherwise you would ask yourself, in a circle.' },
  ],
  diagrams: ['angular-di'],
};
