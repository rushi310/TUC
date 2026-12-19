import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'typescript',
  topicId: 'interfaces-vs-abstract-classes',
  title: 'Interfaces vs Abstract Classes',
  level: 'intermediate',
  minutes: 25,
  summary: 'A contract without code against a base with code: what each can do, what exists at run time, and a simple way to choose.',

  definition: [
    'An interface describes only what something can do. It contains no code and disappears when translating.',
    'An abstract class describes what something can do, and already supplies part of it. It remains as a class at run time.',
  ],
  why: [
    'Both serve to write code against a contract instead of a concrete class. The choice determines how closely the implementations are tied to each other.',
    'A wrong choice is noticeable later: with a base class, every implementation depends on its details.',
  ],
  internals: [
    'A class can implement any number of interfaces but extend only one class.',
    'Every object with the right shape fulfils an interface, also a literal. With an abstract class this is true too, as long as it has no private or protected members.',
    'An interface cannot have access modifiers. Everything in it is public.',
    'Interfaces cannot be used with `instanceof` or as a token for dependency injection. Abstract classes can.',
    'Later additions: a new method in an interface breaks all implementations. In an abstract class, it can have a default body.',
    'A class can also be used like an interface: `class B implements A` takes over only the types of A, not its code.',
  ],
  syntax: [
    {
      title: 'Both side by side',
      level: 'beginner',
      language: 'typescript',
      code: `interface Notifier {                                  // only the contract
  send(to: string, text: string): Promise<void>;
}

abstract class BaseNotifier {                         // contract and code
  constructor(protected readonly sender: string) {}
  async send(to: string, text: string): Promise<void> {
    await this.deliver(to, this.sender + ': ' + text.slice(0, 160));
  }
  protected abstract deliver(to: string, text: string): Promise<void>;
}

class Sms extends BaseNotifier implements Notifier {  // both at once
  protected async deliver(to: string, text: string) {}
}

const silent: Notifier = { send: async () => {} };    // a plain object is enough`,
    },
  ],
  examples: [
    {
      title: 'An interface with independent implementations',
      level: 'beginner',
      language: 'typescript',
      filename: 'interface.ts',
      code: `interface PriceRule {
  readonly name: string;
  apply(price: number): number;
}

class Percent implements PriceRule {
  constructor(private readonly percent: number) {}
  get name() { return this.percent + '% off'; }
  apply(price: number) { return price * (1 - this.percent / 100); }
}
const roundDown: PriceRule = { name: 'rounded', apply: Math.floor };

function finalPrice(price: number, rules: readonly PriceRule[]): number {
  for (const rule of rules) {
    price = rule.apply(price);
    console.log(rule.name, '→', price);
  }
  return price;
}
finalPrice(999, [new Percent(15), roundDown]);`,
      output: `15% off → 849.15
rounded → 849`,
      runnable: true,
      steps: [
        '`finalPrice` knows only the contract `PriceRule`.',
        'One rule is a class with its own data, the other a simple object.',
        'Both have nothing in common but the shape. An interface fits perfectly here.',
        'An abstract class would force both into a relationship without any advantage.',
      ],
    },
    {
      title: 'An abstract class with common code',
      level: 'intermediate',
      language: 'typescript',
      filename: 'abstract.ts',
      code: `abstract class CachedSource<T> {
  readonly #cache = new Map<string, T>();
  loads = 0;

  async get(key: string): Promise<T> {
    const cached = this.#cache.get(key);
    if (cached !== undefined) return cached;
    this.loads++;
    const value = await this.load(key);
    this.#cache.set(key, value);
    return value;
  }
  protected abstract load(key: string): Promise<T>;
}

class CourseSource extends CachedSource<{ title: string }> {
  protected async load(key: string) { return { title: 'Course ' + key }; }
}
const source = new CourseSource();
await source.get('css');
await source.get('css');
console.log((await source.get('java')).title, source.loads);

// The same without inheritance: the changing part is passed in
function cached<T>(load: (key: string) => Promise<T>) {
  const cache = new Map<string, Promise<T>>();
  return (key: string): Promise<T> => {
    let value = cache.get(key);
    if (!value) cache.set(key, (value = load(key)));
    return value;
  };
}
let loads = 0;
const getCourse = cached(async (key) => { loads++; return { title: 'Course ' + key }; });
await Promise.all([getCourse('css'), getCourse('css')]);
console.log((await getCourse('java')).title, loads);`,
      output: `Course java 2
Course java 2`,
      runnable: true,
      steps: [
        'All sources share the cache, including its state. This is real common code, so a base class makes sense.',
        'Only `load` differs and is abstract.',
        'The second version shows that a function often achieves the same with less binding.',
        'It also stores the promise, so that two simultaneous requests load only once.',
      ],
    },
    {
      title: 'Run time, combining both, and growing',
      level: 'advanced',
      language: 'typescript',
      filename: 'both.ts',
      code: `// The contract for users, the base class as an offer for authors
interface Plugin {
  readonly id: string;
  start(): string;
  stop?(): string;                      // added later, optional so that nothing breaks
}
abstract class BasePlugin implements Plugin {
  abstract readonly id: string;
  protected started = false;
  start() { this.started = true; return this.id + ' started'; }
  stop() { const was = this.started; this.started = false; return this.id + (was ? ' stopped' : ' was not running'); }
}
class Clock extends BasePlugin { readonly id = 'clock'; }
const tiny: Plugin = { id: 'tiny', start: () => 'tiny started' };

const plugins: Plugin[] = [new Clock(), tiny];
for (const plugin of plugins) console.log(plugin.start(), '|', plugin.stop?.() ?? 'nothing to stop');

// Only the class exists at run time
console.log(plugins.map((p) => p instanceof BasePlugin));

// Recognising an interface needs a check of the shape
const isPlugin = (value: unknown): value is Plugin =>
  typeof value === 'object' && value !== null &&
  'id' in value && typeof value.id === 'string' &&
  'start' in value && typeof value.start === 'function';
console.log(isPlugin(tiny), isPlugin({ id: 'x' }));

// An abstract class as a key: type and value in one
abstract class Storage2 { abstract read(key: string): string | undefined; }
class FakeStorage implements Storage2 { read(key: string) { return 'fake ' + key; } }
const providers = new Map<abstract new () => unknown, unknown>([[Storage2, new FakeStorage()]]);
const inject = <T>(token: abstract new () => T): T => providers.get(token) as T;
console.log(inject(Storage2).read('theme'));`,
      output: `clock started | clock stopped
tiny started | nothing to stop
[ true, false ]
true false
fake theme`,
      runnable: true,
      steps: [
        'A good combination: code depends on the interface, and those who want to can use the base class.',
        'The later added `stop` is optional, so `tiny` does not have to change.',
        '`instanceof` recognises only descendants of the class, although `tiny` is also a valid plugin.',
        'For an interface, you check the properties.',
        'The abstract class serves as a key and gives `inject` the right type. An interface cannot do this, because it does not exist at run time.',
      ],
    },
  ],
  lineByLine: [
    { code: 'class Sms extends BaseNotifier implements Notifier', note: 'One base class and any number of interfaces.' },
    { code: 'stop?(): string;', note: 'An optional addition does not break existing implementations.' },
    { code: 'implements Storage2', note: 'Takes over the types of a class without its code.' },
    { code: 'p instanceof BasePlugin', note: 'Possible with classes, not with interfaces.' },
  ],
  realWorld: [
    'Angular uses interfaces for life cycle hooks and abstract classes for tokens such as `ErrorHandler`-like services and `TitleStrategy`.',
    'Java has the same question, but since version 8 interfaces there can contain finished methods. In TypeScript they cannot.',
    'Libraries usually publish interfaces or types, and keep base classes internal.',
  ],
  mistakes: [
    { mistake: 'An abstract class without any code.', fix: 'Use an interface, unless it serves as a token.' },
    { mistake: 'An interface for each class with only one implementation.', fix: 'Create it when a second one or a test needs it.' },
    { mistake: 'Base classes as a collection of helper functions.', fix: 'Use modules with functions or injected services.' },
    { mistake: '`instanceof` with an interface.', fix: 'Check a distinguishing field or the shape.' },
    { mistake: 'Adding a required method to a published interface.', fix: 'Make it optional or release a new main version.' },
  ],
  bestPractices: [
    'Start with an interface.',
    'Use an abstract class if there is real common code with state.',
    'Let functions expect interfaces, even if a base class exists.',
    'Keep interfaces small.',
    'Consider composition before you build a base class.',
  ],
  interview: [
    { level: 'beginner', question: 'Name the main differences between an interface and an abstract class in TypeScript.', answer: 'An interface contains only signatures and disappears at run time. An abstract class can contain code, fields and a constructor, and remains as a class. A class can implement many interfaces but extend only one class. Access modifiers exist only in classes.' },
    { level: 'beginner', question: 'Can a class use both an interface and an abstract class?', answer: 'Yes: `class Sms extends BaseNotifier implements Notifier, Disposable`. The base class supplies code, and the interfaces ensure that the contracts are fulfilled. Code that uses `Sms` should ask for the interface.' },
    { level: 'intermediate', question: 'When is an abstract class the better choice in TypeScript?', answer: 'If several classes share real code with state, such as a cache or a fixed process with changing steps. Also if you need something that exists at run time, for `instanceof` or as a token for dependency injection. If it is only about the shape, an interface is enough, and it leaves implementations free.' },
    { level: 'intermediate', question: 'What does it mean when a class implements another class?', answer: 'TypeScript uses the type of the other class like an interface. The implementing class must have all public members but inherits no code and is no instance of it: `instanceof` gives false. It is used for test replacements and for abstract classes that serve only as a token. If the other class has private members, it is not possible.' },
    { level: 'advanced', question: 'How can you share code between classes without inheritance?', answer: 'By composition: the common part becomes its own object or function and is passed in or created as a field. By mixins: functions that take a class and return an extended one, if several abilities should be combined. By higher-order functions, such as `cached(load)`. Composition makes dependencies visible and can be exchanged in tests. Mixins are more difficult to type and to debug.' },
    { level: 'scenario', question: 'A team has created an interface IUserService for each service, with exactly one implementation. Is this sensible?', answer: 'In most cases not. The name doubles the number of files, and each change must be made twice. Because of structural typing, tests can also pass a suitable object for a class, or Angular can exchange the class with `useValue`. An interface is worthwhile when there are several implementations, when the border to another team or package should be stable, or to show only part of a service. Remove the superfluous ones step by step when you touch the files.' },
    { level: 'production', question: 'You design an extension point for third-party plugins. Interface or abstract class?', answer: 'Publish an interface as the contract, so that authors are free and no version of your class must be in their bundle. If two copies of a package are installed, `instanceof` fails, while a check of the shape or an API version field continues to work. Offer a base class or a function `definePlugin()` as help. Add new abilities only as optional members, and document when what is called. Wrap calls in error handling, so that a plugin cannot stop the core, and test with old plugins.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Decide', task: 'For six situations, choose between interface, abstract class and neither.', expected: 'One sentence of justification for each.' },
    { level: 'intermediate', title: 'Loosen', task: 'Extract an interface from an abstract class, so that the callers no longer depend on the class.', expected: 'A test uses a plain object as a replacement.' },
    { level: 'advanced', title: 'Plugin system', task: 'Design a contract for plugins with a version, and extend it later by an ability.', expected: 'An old plugin still works without changes.' },
  ],
  quiz: [
    { question: 'Which of them can contain finished code in TypeScript?', options: ['Interface', 'Abstract class', 'Both', 'Neither'], answer: 1, explanation: 'Interfaces contain only signatures.' },
    { question: 'How many interfaces can a class implement?', options: ['One', 'Two', 'Any number', 'None if it extends a class'], answer: 2, explanation: 'Only extends is limited to one class.' },
    { question: 'Which can be used as a token for dependency injection?', options: ['An interface', 'An abstract class', 'A type alias', 'A union'], answer: 1, explanation: 'The others do not exist at run time.' },
  ],
  diagrams: ['angular-di'],
};
