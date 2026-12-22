import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'standalone-architecture',
  title: 'Standalone Architecture',
  level: 'advanced',
  minutes: 20,
  summary: 'Structuring larger applications without NgModules: folders by feature, boundaries between topics, public interfaces and shared components.',

  definition: [
    'In a standalone architecture, components, directives and pipes import directly what they need. The structure arises from folders, routes and rules, not from modules.',
  ],
  why: [
    'NgModules bundled components and at the same time concealed which dependencies existed. Without them, every dependency is visible in the file.',
  ],
  internals: [
    'The common division is by topic: `orders`, `customers`, `checkout`. Each contains its pages, services and types.',
    'Within a topic there are layers: `feature` (pages with logic), `ui` (display only), `data` (access to the server and state), `util` (functions).',
    'Dependencies run in one direction: feature to ui and data, never back, and not directly between topics.',
    'Every topic has a public interface, for example its routes and a few exports in `index.ts`. The rest is internal.',
    'Providers for a topic are in its route. Its services are then created on first visit.',
    'Rules are checked automatically, for example with ESLint (`no-restricted-imports` or an import boundary plugin) or with Nx.',
    '`shared` should contain only things without business meaning.',
  ],
  syntax: [
    {
      title: 'Folder structure',
      level: 'beginner',
      language: 'bash',
      code: `src/app/
  app.ts  app.config.ts  app.routes.ts
  core/                    # once per application: auth, http interceptors, layout
  shared/
    ui/                    # button, dialog, table: without business meaning
    util/                  # dates, texts
  features/
    orders/
      orders.routes.ts     # public entry point
      index.ts             # further public exports, few
      feature/             # pages: order-list.ts, order-detail.ts
      ui/                  # order-card.ts: only inputs and outputs
      data/                # order-api.ts, order-store.ts, order.model.ts
    customers/
      ...`,
    },
  ],
  examples: [
    {
      title: 'A topic with its routes',
      level: 'beginner',
      language: 'typescript',
      filename: 'features/orders/orders.routes.ts',
      code: `// --- features/orders/data/order-store.ts
import { Service, signal } from '@angular/core';

export interface Order { readonly id: number; readonly total: number; }

@Service({ autoProvided: false })                          // belongs to the topic, not to the whole application
export class OrderStore { readonly orders = signal<readonly Order[]>([{ id: 1, total: 40 }]); }

// --- features/orders/ui/order-card.ts
import { Component, input, output } from '@angular/core';
import { Order } from '../data/order-store';

@Component({ selector: 'app-order-card', template: \`<button type="button" (click)="selected.emit(order().id)">Order {{ order().id }}: {{ order().total }} €</button>\` })
export class OrderCard { readonly order = input.required<Order>(); readonly selected = output<number>(); }

// --- features/orders/feature/order-list.ts
import { Component, inject } from '@angular/core';
import { OrderStore } from '../data/order-store';
import { OrderCard } from '../ui/order-card';

@Component({ selector: 'app-order-list', imports: [OrderCard], template: \`<h1>Orders</h1> @for (o of store.orders(); track o.id) { <app-order-card [order]="o" /> }\` })
export class OrderList { protected readonly store = inject(OrderStore); }

// --- features/orders/orders.routes.ts
import { Routes } from '@angular/router';
import { OrderStore } from './data/order-store';

export const routes: Routes = [
  { path: '', providers: [OrderStore], children: [{ path: '', loadComponent: () => import('./feature/order-list').then((m) => m.OrderList) }] },
];`,
      output: `/orders shows:
Orders
Order 1: 40 €`,
      steps: [
        'The application knows only `orders.routes.ts`. Everything else can be changed without affecting others.',
        '`OrderCard` has no service. It can be displayed, tested and reused with simple data.',
        'The store belongs to the route and is not created before the first visit.',
      ],
    },
    {
      title: 'Communication between topics',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, InjectionToken, Service, computed, inject, signal } from '@angular/core';

// --- contract, in shared: what checkout needs to know about a cart
export interface CartSummary { readonly count: () => number; readonly total: () => number; }
export const CART_SUMMARY = new InjectionToken<CartSummary>('CART_SUMMARY');

// --- topic cart: fulfils the contract
@Service()
export class CartStore implements CartSummary {
  private readonly items = signal<readonly number[]>([]);
  readonly count = computed(() => this.items().length);
  readonly total = computed(() => this.items().reduce((a, b) => a + b, 0));
  add(price: number): void { this.items.update((all) => [...all, price]); }
}

// --- topic checkout: knows only the contract, not the cart
@Component({ selector: 'app-checkout', template: \`<p>{{ cart.count() }} items, {{ cart.total() }} €</p>\` })
export class Checkout { protected readonly cart = inject(CART_SUMMARY); }

// --- the application connects both
@Component({
  selector: 'app-root',
  imports: [Checkout],
  providers: [{ provide: CART_SUMMARY, useExisting: CartStore }],
  template: \`<button type="button" (click)="store.add(15)">Add</button> <app-checkout />\`,
})
export class App { protected readonly store = inject(CartStore); }`,
      output: `[Add]
0 items, 0 €
→ click "Add"
1 items, 15 €
→ click "Add"
2 items, 30 €`,
      runnable: true,
      steps: [
        '"checkout" does not import anything from "cart". The token describes what is needed.',
        'The application as the outermost layer knows both and connects them.',
        'For tests of "checkout", a small object is sufficient.',
        'If two topics constantly need each other, they perhaps belong together. Then a common topic is better than a contract.',
      ],
    },
    {
      title: 'Enforcing boundaries',
      level: 'advanced',
      language: 'javascript',
      filename: 'eslint.config.js',
      code: `// Flat config. The rules are part of the pipeline, so that the structure does not only exist in the documentation
const topics = ['orders', 'customers', 'checkout'];

export default [
  // 1) No topic reaches into another one. Only its public interface is permitted
  ...topics.map((topic) => ({
    files: [\`src/app/features/\${topic}/**/*.ts\`],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: topics.filter((other) => other !== topic).map((other) => ({
          group: [\`**/features/\${other}/**\`, \`!**/features/\${other}/index\`, \`**/\${other}/data/**\`, \`**/\${other}/feature/**\`, \`**/\${other}/ui/**\`],
          message: \`Use the public interface of \${other} or a contract in shared.\`,
        })),
      }],
    },
  })),
  // 2) Display components know neither services nor pages
  {
    files: ['src/app/features/*/ui/**/*.ts', 'src/app/shared/ui/**/*.ts'],
    rules: { 'no-restricted-imports': ['error', { patterns: [{ group: ['**/feature/**', '@angular/common/http'], message: 'UI components receive data through inputs.' }] }] },
  },
  // 3) shared does not depend on topics
  {
    files: ['src/app/shared/**/*.ts'],
    rules: { 'no-restricted-imports': ['error', { patterns: [{ group: ['**/features/**'], message: 'shared must not know any topic.' }] }] },
  },
];`,
      output: `src/app/features/checkout/feature/summary.ts
  2:1  error  '../../orders/data/order-store' import is restricted from being used by a pattern.
              Use the public interface of orders or a contract in shared  no-restricted-imports`,
      steps: [
        'Rules that are only written down are broken under time pressure. The pipeline prevents this.',
        'Each message says what to do instead.',
        'Larger projects use Nx with tags or special plugins that recognise layers in general.',
        'Introduce the rules first as a warning and correct the existing violations, then switch them to errors.',
      ],
    },
  ],
  lineByLine: [
    { code: 'imports: [OrderCard]', note: 'Visible dependency in the component.' },
    { code: 'providers in the route', note: 'Services for one topic.' },
    { code: 'index.ts of a topic', note: 'Its public interface, as small as possible.' },
    { code: 'InjectionToken with an interface', note: 'Contract between topics.' },
  ],
  realWorld: [
    'Teams are each responsible for one topic and release independently.',
    'A topic can later be turned into a library or a micro frontend.',
    'Design systems provide the components in `shared/ui`.',
  ],
  mistakes: [
    { mistake: 'Sorting by type: `components/`, `services/`, `pipes/`.', fix: 'One change concerns many folders. Sort by topic.' },
    { mistake: '`shared` as a dumping ground.', fix: 'Everything depends on it. Only things without business meaning.' },
    { mistake: 'Large barrel files for everything.', fix: 'Cycles and poor splitting. Export little.' },
    { mistake: 'Rules only in the wiki.', fix: 'Check them automatically.' },
  ],
  bestPractices: [
    'One folder per topic, with layers inside.',
    'Dependencies in one direction only.',
    'Load every topic lazily through its routes.',
    'Copy a few lines rather than couple two topics.',
    'Check the structure with the next change and not with a big rebuild.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a standalone component?', answer: 'A component that states its dependencies itself in `imports` and needs no NgModule. Since Angular 19, this is the default without a special statement. It can be used directly, loaded lazily and tested.' },
    { level: 'beginner', question: 'Why do you structure by topics instead of by types such as components and services?', answer: 'What changes together is located together. For a change to orders, you work in one folder instead of five. New colleagues find their way around faster, teams get in each other\'s way less, and a topic can be loaded lazily or removed as a whole.' },
    { level: 'intermediate', question: 'What belongs in shared and what does not?', answer: 'General components such as a button or dialog, directives, pipes and functions without a business meaning. What knows orders or customers does not belong there but in its topic. If two topics use the same business function, it gets its own topic or a contract.' },
    { level: 'intermediate', question: 'What is the difference between a feature and a UI component?', answer: 'A feature component is a page or a larger part: it injects services, loads data and decides. A UI component only receives data through inputs and reports events through outputs. It is easier to test and reuse. The rule is not absolute, but it helps to keep logic in few places.' },
    { level: 'advanced', question: 'How do topics communicate without depending on each other?', answer: 'Several ways, from loose to tight: through the URL with parameters, through a common state in a higher layer, through a contract, that is an interface with an injection token that the application fills, or through the public interface of the other topic, in one direction only. Events over a bus are the loosest form but hard to follow. The question of whether the division is right comes first: if a topic constantly needs data from another, the boundary is in the wrong place.' },
    { level: 'scenario', question: 'You take over an application with 400 components in one folder "components" and a "shared" module with 250 exports. How do you bring structure into it?', answer: 'Not a complete rebuild. First determine the topics together with the business, and draw the dependencies with a tool. Define the target structure and the rules. New code goes into it immediately. Existing code is moved whenever it is worked on, topic by topic, beginning with one that is well separated, as an example. `shared` is emptied: what is used by only one topic moves there. The lint rules begin with the new folders. Every step is a small pull request without a change in behaviour. Make the progress visible with the number of violations.' },
    { level: 'production', question: 'Two teams block each other because every release of one breaks the other\'s pages. Both work in the same repository. What do you examine and change?', answer: 'Look at which files both change and which imports run between the topics. Typically a common store, types shared directly, and components with options for both. Create clear interfaces: each topic exports few things, contracts are versioned and tested, and internal files are protected by lint rules. Shared components get an owner, or are divided. CODEOWNERS ensures that changes to an interface are seen by those affected. Feature flags separate the release from the activation. Only if independent deployments are really necessary do I consider micro frontends, since they bring considerable costs.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Designing a structure', task: 'Design folders, layers and public interfaces for a shop with five topics.', expected: 'Each component has an unambiguous place, and there are no cycles.' },
    { level: 'intermediate', title: 'Contract', task: 'Separate two topics that import each other with a token.', expected: 'Neither of them imports the other any more, and the tests need no real service.' },
    { level: 'advanced', title: 'Rules', task: 'Set up lint rules for three boundaries and violate each once.', expected: 'Every violation is reported with a helpful message.' },
  ],
  quiz: [
    { question: 'What is the folder structure oriented towards?', options: ['File types', 'The alphabet', 'Topics of the business', 'The team members'], answer: 2, explanation: 'What changes together is located together.' },
    { question: 'What may shared/ui know?', options: ['Orders', 'HttpClient', 'The router of a topic', 'Only inputs, outputs and general helpers'], answer: 3, explanation: 'It has no business meaning.' },
    { question: 'How do you enforce boundaries reliably?', options: ['With a wiki page', 'With automatic rules in the pipeline', 'With longer file names', 'With comments'], answer: 1, explanation: 'Otherwise they disappear under time pressure.' },
  ],
  diagrams: ['angular-architecture'],
};
