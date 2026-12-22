import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'dependency-injection-best-practices',
  title: 'Dependency Injection Best Practices',
  level: 'intermediate',
  minutes: 25,
  summary: 'Depending on contracts and not on details, no service locators, no cycles, and tests that replace exactly what they need.',

  definition: [
    'Good dependency injection means: a class says what it needs, and somebody else decides what it receives.',
    'This lesson collects rules with which this remains so even in large applications.',
  ],
  why: [
    'A class that creates its dependencies itself or takes them from somewhere cannot be tested or changed alone.',
    'Too much abstraction also harms: an interface for every class only costs reading time.',
  ],
  internals: [
    'Contract: an abstract class or an `InjectionToken` with an interface. The implementation is chosen by a provider.',
    'Service locator: a class receives the `Injector` and takes whatever it wants from it later. Its dependencies are then invisible.',
    'Cycle: A needs B, and B needs A. Angular reports NG0200. Usually a third service is missing that contains the common part.',
    'Direction: the user interface knows the domain, the domain knows contracts, and the infrastructure fulfils them.',
    'In tests, you replace at the edge, such as HTTP, time or storage, and leave the rest real.',
    '`TestBed.overrideProvider` also replaces providers of components, and `TestBed.runInInjectionContext` tests functions with `inject()`.',
  ],
  syntax: [
    {
      title: 'Contract, implementation, use, test',
      level: 'beginner',
      language: 'typescript',
      code: `import { ApplicationConfig, Service, inject } from '@angular/core';

export interface Mail { readonly to: string; readonly text: string; }

export abstract class MailSender {                          // contract: type and token in one
  abstract send(mail: Mail): Promise<void>;
}

@Service()
export class HttpMailSender extends MailSender {            // a detail
  async send(mail: Mail): Promise<void> { await fetch('/api/mails', { method: 'POST', body: JSON.stringify(mail) }); }
}

@Service()
export class Invitations {                                  // knows only the contract
  private readonly mails = inject(MailSender);
  invite(address: string): Promise<void> { return this.mails.send({ to: address, text: 'Welcome' }); }
}

export const appConfig: ApplicationConfig = {
  providers: [{ provide: MailSender, useExisting: HttpMailSender }],
};
// In a test: { provide: MailSender, useValue: { send: async (m: Mail) => void sent.push(m) } }`,
    },
  ],
  examples: [
    {
      title: 'Created by yourself or injected?',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, Service, Injector, inject, signal } from '@angular/core';

@Service()
export class Dice { roll(): number { return Math.floor(Math.random() * 6) + 1; } }

// Bad: creates its dependency itself. Nobody can fix the chance in a test
export class GameWithNew {
  private readonly dice = new Dice();
  play(): string { return this.dice.roll() === 6 ? 'won' : 'lost'; }
}

// Good: says what it needs
@Service({ autoProvided: false })
export class Game {
  private readonly dice = inject(Dice);
  play(): string { return this.dice.roll() === 6 ? 'won' : 'lost'; }
}

@Component({ selector: 'app-root', template: \`<button type="button" (click)="test()">Test the game</button> {{ result() }}\` })
export class App {
  private readonly injector = inject(Injector);
  protected readonly result = signal('');

  protected test(): void {
    const outcomes = [6, 1].map((fixed) => {
      const injector = Injector.create({
        parent: this.injector,
        providers: [{ provide: Dice, useValue: { roll: () => fixed } }, { provide: Game, useClass: Game, deps: [] }],
      });
      return fixed + ' ' + injector.get(Game).play();
    });
    this.result.set(outcomes.join(', '));
  }
}`,
      output: `[Test the game]
→ click "Test the game"
[Test the game] 6 won, 1 lost`,
      runnable: true,
      steps: [
        '`GameWithNew` always uses the real dice. Testing it reliably is impossible.',
        '`Game` asks for `Dice` and receives what the injector supplies.',
        'For the test, a replacement with fixed numbers is enough, without any library.',
        'The same principle applies to server, clock, storage and payment.',
      ],
    },
    {
      title: 'Resolving a cycle',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, Injector, Service, computed, inject, signal } from '@angular/core';

// Bad: both need each other
@Service() export class BadOrders { readonly customers = inject(BadCustomers); }
@Service() export class BadCustomers { readonly orders = inject(BadOrders); }

// Good: the common data is in a third service, and both know only that one
interface Order { readonly customer: string; readonly total: number; }

@Service()
export class OrderData {
  private readonly list = signal<readonly Order[]>([{ customer: 'Asha', total: 100 }]);
  readonly all = this.list.asReadonly();
  add(order: Order): void { this.list.update((l) => [...l, order]); }
}
@Service()
export class Customers {
  private readonly data = inject(OrderData);
  readonly best = computed(() => {
    const sums = new Map<string, number>();
    for (const o of this.data.all()) sums.set(o.customer, (sums.get(o.customer) ?? 0) + o.total);
    return [...sums].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '–';
  });
}
@Service()
export class Orders {
  private readonly data = inject(OrderData);
  private readonly customers = inject(Customers);               // only in one direction
  place(customer: string, total: number): string {
    const before = this.customers.best();
    this.data.add({ customer, total });
    return before === this.customers.best() ? 'ordered' : customer + ' is now the best customer';
  }
}

@Component({
  selector: 'app-root',
  template: \`<p>Best: {{ customers.best() }}</p> <button type="button" (click)="order()">Ravi orders</button> <button type="button" (click)="bad()">Cycle</button>\`,
})
export class App {
  protected readonly customers = inject(Customers);
  private readonly orders = inject(Orders);
  private readonly injector = inject(Injector);
  protected order(): void { console.log(this.orders.place('Ravi', 250)); }
  protected bad(): void {
    try { this.injector.get(BadOrders); } catch (e) { console.log((e as Error).message.split(' Find more')[0]); }
  }
}`,
      output: `Best: Asha
[Ravi orders] [Cycle]
→ click "Ravi orders"
console: Ravi is now the best customer
Best: Ravi
→ click "Cycle"
console: NG0200: Circular dependency detected for \`_BadOrders\`. Source: Environment Injector. Path: _BadOrders -> _BadCustomers -> _BadOrders.`,
      runnable: true,
      steps: [
        'The bad version fails at the first request with NG0200, with the names of those involved.',
        'In the good version, all arrows point in one direction: `Orders` → `Customers` → `OrderData`.',
        'Requesting lazily with the `Injector` would only hide the cycle.',
        'A cycle is a hint that the responsibilities are cut wrongly.',
      ],
    },
    {
      title: 'Service locator, and explicit dependencies',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, InjectionToken, Injector, Service, Type, inject } from '@angular/core';

@Service() export class EmailChannel { send(text: string): string { return 'email: ' + text; } }
@Service() export class SmsChannel { send(text: string): string { return 'sms: ' + text.slice(0, 10); } }

// Bad: what this class needs can be seen only by reading the whole code
@Service()
export class NotifierLocator {
  private readonly injector = inject(Injector);
  notify(kind: string, text: string): string {
    const type = { email: EmailChannel, sms: SmsChannel }[kind] as Type<EmailChannel>;
    return this.injector.get(type).send(text);              // fails at run time with an unknown kind
  }
}

// Good: one explicit dependency, typed, replaceable
type Channel = { send(text: string): string };
type Kind = 'email' | 'sms';
export const CHANNELS = new InjectionToken<Record<Kind, Channel>>('CHANNELS', {
  factory: () => ({ email: inject(EmailChannel), sms: inject(SmsChannel) }),
});
@Service()
export class Notifier {
  private readonly channels = inject(CHANNELS);
  notify(kind: Kind, text: string): string { return this.channels[kind].send(text); }
}

// Legitimate use of the injector: the framework level that creates unknown things
@Service()
export class JobRunner {
  private readonly injector = inject(Injector);
  run(job: Type<{ execute(): string }>): string { return this.injector.get(job).execute(); }
}
@Service() export class CleanupJob { execute(): string { return 'cleaned up'; } }

@Component({ selector: 'app-root', template: \`<button type="button" (click)="run()">Run</button>\` })
export class App {
  private readonly locator = inject(NotifierLocator);
  private readonly notifier = inject(Notifier);
  private readonly jobs = inject(JobRunner);
  protected run(): void {
    console.log(this.notifier.notify('sms', 'Your order has been shipped'));
    try { this.locator.notify('fax', 'Hello'); } catch (e) { console.log('locator:', (e as Error).name); }
    console.log(this.jobs.run(CleanupJob));
    // this.notifier.notify('fax', 'Hello');   ← does not compile
  }
}`,
      output: `[Run]
→ click "Run"
console: sms: Your order
console: locator: TypeError
console: cleaned up`,
      runnable: true,
      steps: [
        'The locator hides its dependencies. In the test you learn of them only when something is missing.',
        'In the good version, the table is a visible dependency, and an unknown kind is a compile error.',
        'The `Injector` is justified where types are determined only at run time: router, dialogs, job execution. This is infrastructure and not subject logic.',
        'If one of the services is heavy, put a function that loads it into the table.',
      ],
    },
  ],
  lineByLine: [
    { code: 'abstract class MailSender', note: 'Contract that also exists at run time.' },
    { code: 'useExisting: HttpMailSender', note: 'The decision at one place.' },
    { code: 'inject(Injector)', note: 'A warning sign in subject logic.' },
    { code: 'Record<Kind, Channel>', note: 'The compiler demands an entry for each kind.' },
  ],
  realWorld: [
    'The "D" in SOLID: high-level modules depend on abstractions, not on details.',
    'Change of provider for payment, maps or analytics is a matter of one file if a contract exists.',
    'Tests of the domain run in milliseconds without browser and server.',
  ],
  mistakes: [
    { mistake: 'An interface and a token for every service with only one implementation.', fix: 'Abstract only at the edge: server, storage, time, foreign libraries.' },
    { mistake: 'A component with ten injected services.', fix: 'It does too much. Divide it, or put a facade in front.' },
    { mistake: 'Subject services that inject components or `ElementRef`.', fix: 'This is the wrong direction. Report through signals.' },
    { mistake: 'Tests that replace everything.', fix: 'They then test only the replacements. Replace at the edge.' },
    { mistake: 'Base classes only to inject common services.', fix: 'Use a function such as `injectUserContext()`.' },
  ],
  bestPractices: [
    'All dependencies as fields at the beginning of the class.',
    'Dependencies in one direction: page → store → contract.',
    'Choose implementations in `app.config.ts` or at the route.',
    'More than about five dependencies are a reason to think.',
    'Check the layers with lint rules for imports.',
  ],
  interview: [
    { level: 'beginner', question: 'Why should a class not create its dependencies with new?', answer: 'It would then be bound to the concrete class. In a test, you cannot replace it, each user has its own instance, and the dependencies of the dependency would also have to be created. With `inject()`, the class only says what it needs. Which implementation it receives and how many instances there are is determined by providers.' },
    { level: 'beginner', question: 'What does "depend on abstractions" mean in practice?', answer: 'A class uses a contract that describes only what is needed, such as `MailSender` with `send()`, instead of a certain library. The implementation is assigned by a provider. If the mail service changes, only the implementation and one line of the configuration are altered. In Angular, abstract classes or injection tokens are used, since interfaces do not exist at run time.' },
    { level: 'intermediate', question: 'What is the service locator anti-pattern in Angular?', answer: 'A class injects the `Injector` and later obtains any services with `injector.get(X)`. From outside, it is not visible what it needs. Missing providers are noticed only at run time, and tests are laborious. Instead, request each dependency directly with `inject` in a field. The injector is justified in infrastructure that creates unknown types, such as the router or a dialog service.' },
    { level: 'intermediate', question: 'How do you resolve a circular dependency between two services?', answer: 'Look for what both need, and put it in a third service, for example the common data. Or reverse a direction: instead of calling the other, one offers a signal, and the other reads it. Sometimes both belong together in one class. Obtaining it later with the injector suppresses the message NG0200, but the close connection remains. Cycles between files can be found with lint rules.' },
    { level: 'advanced', question: 'How much abstraction is appropriate? When is an interface per service harmful?', answer: 'An abstraction is worth it if there are several implementations, if the detail is foreign or unstable, or if it disturbs tests, such as network, time and chance. For an internal class with one implementation, it doubles the files, makes navigating harder and gives a false impression of flexibility. In tests, the class itself can be replaced by `useValue` anyway. So: contracts at the boundaries of the system, concrete classes inside. If a second implementation arises later, the contract is quickly extracted, as all use `inject`.' },
    { level: 'scenario', question: 'Unit tests of a checkout service need 14 mocks. What does that tell you, and what do you do?', answer: 'The service has too many tasks, or its tests are at the wrong level. List what each dependency is used for. Pure calculations, such as price and shipping, go into functions without dependencies. Groups such as payment or address get their own services. The checkout then coordinates only three or four. Replace in the tests only the edge, so the HTTP interface and the clock, and use the real internal services. So fewer replacements are necessary, and the tests survive refactoring. Proceed step by step, with the existing tests as a safety net.' },
    { level: 'production', question: 'How do you enforce architectural boundaries with DI in a large Angular codebase?', answer: 'Define layers: pages, features, domain, infrastructure. The domain contains contracts and rules without Angular HTTP. The infrastructure implements the contracts and is assigned only in the configuration. Features do not import each other but communicate through contracts or the router. Lint rules (`no-restricted-imports`, Nx module boundaries) check this in the CI. Services for a feature have no `providedIn` and are provided at its route, so foreign use fails. Document the decisions, and measure exceptions. The rules must help: if they are constantly bypassed, the division is wrong.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Remove new', task: 'Find three places where services are created with `new`, and convert them.', expected: 'Each then has a test with a replacement.' },
    { level: 'intermediate', title: 'Draw dependencies', task: 'Draw the services of a feature with arrows, and find cycles and wrong directions.', expected: 'A proposal with at most three changes.' },
    { level: 'advanced', title: 'Change the provider', task: 'Put an analytics library behind a contract, and write a second implementation for the console.', expected: 'The change is one line, and no feature imports the library.' },
  ],
  quiz: [
    { question: 'What indicates a service locator?', options: ['inject(Logger) in a field', 'injector.get(X) in subject methods', '@Service()', 'useExisting'], answer: 1, explanation: 'The dependencies are then not visible from outside.' },
    { question: 'What does NG0200 report?', options: ['A circular dependency', 'A missing provider', 'A missing context', 'A wrong type'], answer: 0, explanation: 'Usually a third service with the common part is missing.' },
    { question: 'Where are contracts most worthwhile?', options: ['For every class', 'At the edge: server, time, foreign libraries', 'In components', 'Nowhere'], answer: 1, explanation: 'There, implementations change, and tests are disturbed.' },
  ],
  diagrams: ['angular-di'],
};
