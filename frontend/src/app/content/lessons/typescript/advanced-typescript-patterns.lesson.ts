import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'typescript',
  topicId: 'advanced-typescript-patterns',
  title: 'Advanced TypeScript Patterns',
  level: 'advanced',
  minutes: 35,
  summary: 'Four patterns from practice: branded types, builders that know what is missing, complete case handling, and typed event emitters.',

  definition: [
    'Type patterns are proven combinations of generics, unions and literal types, with which the compiler enforces rules of your subject.',
    'The guiding idea: what must not happen should not compile.',
  ],
  why: [
    'A rule in the type applies everywhere and is checked at every build. A rule in a comment is forgotten.',
    'The same few patterns solve many problems: mixed-up ids, forgotten steps, unhandled cases, misspelled events.',
  ],
  internals: [
    'Branded type: a property that exists only in the type makes a `string` different from all others.',
    'Builder with type state: each step returns a new type that records what has already been set. The last method is available only if nothing is missing.',
    'Complete case handling: after all cases, `never` remains. `satisfies never`, `assertNever` or a `Record` over the union reports gaps.',
    'Typed events: one interface as a table from name to data. `on` and `emit` use `K extends keyof Events`.',
    'Parse, don\'t validate: a check returns a more exact type, so that nobody has to check again later.',
    'All these patterns cost nothing at run time, but they do cost readability. Use them where an error would be expensive.',
  ],
  syntax: [
    {
      title: 'The four patterns in short form',
      level: 'beginner',
      language: 'typescript',
      code: `// 1. Branded type
declare const brand: unique symbol;
type Brand<T, B extends string> = T & { readonly [brand]: B };
type UserId = Brand<string, 'UserId'>;

// 2. Builder: the type parameter collects what has been set
interface Builder<Set extends string> {
  url(value: string): Builder<Set | 'url'>;
  send: 'url' extends Set ? () => void : never;
}

// 3. Complete case handling
type Status = 'open' | 'paid';
const label = (status: Status): string => {
  switch (status) {
    case 'open': return 'Open';
    case 'paid': return 'Paid';
    default: return status satisfies never;
  }
};

// 4. Typed events
interface Events { login: UserId; logout: undefined; }
type On = <K extends keyof Events>(event: K, handler: (data: Events[K]) => void) => void;`,
    },
  ],
  examples: [
    {
      title: 'Branded types and checked input',
      level: 'beginner',
      language: 'typescript',
      filename: 'branded.ts',
      code: `declare const brand: unique symbol;
type Brand<T, B extends string> = T & { readonly [brand]: B };

type Email = Brand<string, 'Email'>;
type Paise = Brand<number, 'Paise'>;

function parseEmail(input: string): Email | undefined {
  const text = input.trim().toLowerCase();
  return /^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/.test(text) ? (text as Email) : undefined;
}
const rupees = (amount: number): Paise => Math.round(amount * 100) as Paise;
const addPaise = (a: Paise, b: Paise): Paise => (a + b) as Paise;
const show = (amount: Paise) => '₹' + (amount / 100).toFixed(2);

// No check is necessary here: an Email is always valid
const sendReceipt = (to: Email, total: Paise) => 'to ' + to + ': ' + show(total);

const email = parseEmail('  Asha@Example.com ');
if (email) console.log(sendReceipt(email, addPaise(rupees(0.1), rupees(0.2))));
console.log(parseEmail('nonsense'));

// @ts-expect-error  Type 'string' is not assignable to type 'Email'
void (() => sendReceipt('asha@example.com', rupees(1)));
// @ts-expect-error  Type 'number' is not assignable to type 'Paise'
void ((to: Email) => sendReceipt(to, 499));`,
      output: `to asha@example.com: ₹0.30
undefined`,
      runnable: true,
      steps: [
        'An `Email` can be created only by `parseEmail`. So everything that demands one can rely on it.',
        'Amounts are whole numbers in paise. This avoids 0.1 + 0.2 = 0.30000000000000004.',
        'An ordinary number is refused, because it would be unclear whether rupees or paise are meant.',
        'At run time both are normal values, without an additional object.',
      ],
    },
    {
      title: 'A builder that knows what is missing',
      level: 'intermediate',
      language: 'typescript',
      filename: 'builder.ts',
      code: `interface Mail { to: string; subject: string; body?: string; }
type Required2 = 'to' | 'subject';

class MailBuilder<Missing extends Required2 = Required2> {
  private constructor(private readonly draft: Partial<Mail>) {}
  static create(): MailBuilder { return new MailBuilder({}); }

  to(value: string): MailBuilder<Exclude<Missing, 'to'>> {
    return new MailBuilder({ ...this.draft, to: value });
  }
  subject(value: string): MailBuilder<Exclude<Missing, 'subject'>> {
    return new MailBuilder({ ...this.draft, subject: value });
  }
  body(value: string): MailBuilder<Missing> {
    return new MailBuilder({ ...this.draft, body: value });
  }
  // Can be called only if nothing is missing any more
  build(this: MailBuilder<never>): Mail {
    return this.draft as Mail;
  }
  declare private readonly missing: Missing;         // makes the parameter visible to the compiler
}

const base = MailBuilder.create().subject('Welcome');
const mail = base.to('asha@example.com').body('Hello').build();
console.log(mail);

// @ts-expect-error  The 'this' context is not assignable: 'to' is missing
void (() => base.build());

// Usually simpler: an object with required fields
const createMail = (mail: Mail): Mail => mail;
// @ts-expect-error  Property 'to' is missing
void (() => createMail({ subject: 'Welcome' }));
console.log(createMail({ to: 'ravi@example.com', subject: 'Hi' }).to);`,
      output: `{ subject: 'Welcome', to: 'asha@example.com', body: 'Hello' }
ravi@example.com`,
      runnable: true,
      steps: [
        'The type parameter `Missing` contains the fields still missing. Each call removes one of them.',
        '`build(this: MailBuilder<never>)` demands that nothing is missing.',
        'The declared field `missing` is never created. It is needed so that different `Missing` values are distinguished, because TypeScript compares structures.',
        'Each step returns a new object. So `base` can be used as a template several times.',
        'Honest comparison: for simple data, an object with required fields does the same. A builder pays off if the order matters or the types depend on each other, such as in query builders.',
      ],
    },
    {
      title: 'Typed events and complete state transitions',
      level: 'advanced',
      language: 'typescript',
      filename: 'patterns.ts',
      code: `// Typed event emitter
type Handler<T> = (data: T) => void;
class Emitter<Events extends object> {
  readonly #handlers: { [K in keyof Events]?: Set<Handler<Events[K]>> } = {};

  on<K extends keyof Events>(event: K, handler: Handler<Events[K]>): () => void {
    const set = (this.#handlers[event] ??= new Set());
    set.add(handler);
    return () => set.delete(handler);
  }
  emit<K extends keyof Events>(event: K, ...[data]: undefined extends Events[K] ? [data?: Events[K]] : [data: Events[K]]): void {
    for (const handler of [...(this.#handlers[event] ?? [])]) handler(data as Events[K]);
  }
}

// States and the events permitted in them
const MACHINE = {
  cart: { pay: 'paid', cancel: 'cancelled' },
  paid: { ship: 'shipped', cancel: 'cancelled' },
  shipped: {},
  cancelled: {},
} as const satisfies Record<string, Record<string, string>>;
type State = keyof typeof MACHINE;
type ActionOf<S extends State> = keyof (typeof MACHINE)[S];

interface Order<S extends State = State> { readonly id: number; readonly state: S; }
interface ShopEvents { changed: { id: number; to: string }; closed: undefined; }
const events = new Emitter<ShopEvents>();

function go<S extends State, A extends ActionOf<S>>(order: Order<S>, action: A): Order<(typeof MACHINE)[S][A] & State> {
  const state = MACHINE[order.state][action] as (typeof MACHINE)[S][A] & State;
  events.emit('changed', { id: order.id, to: state });
  return { ...order, state };
}

const stop = events.on('changed', ({ id, to }) => console.log('order', id, '→', to));
const cart: Order<'cart'> = { id: 1, state: 'cart' };
const paid = go(cart, 'pay');
const shipped = go(paid, 'ship');
stop();
go(cart, 'cancel');                                  // nobody listens any more
events.emit('closed');
console.log(shipped.state satisfies 'shipped');

// @ts-expect-error  A shipped order cannot be cancelled
void (() => go(shipped, 'cancel'));
// @ts-expect-error  '"change"' is not an event
void (() => events.on('change', () => {}));

// Every state needs a text
const TEXT: Record<State, string> = { cart: 'In the cart', paid: 'Paid', shipped: 'On its way', cancelled: 'Cancelled' };
console.log(TEXT[shipped.state]);`,
      output: `order 1 → paid
order 1 → shipped
shipped
On its way`,
      runnable: true,
      steps: [
        'The table `ShopEvents` is the source for names and data of all events.',
        '`on` returns a function for unsubscribing, so nothing must be remembered.',
        'In `MACHINE` stands for each state which actions lead where. The types are derived from it.',
        'The compiler follows the state: after `ship`, "cancel" is no longer offered.',
        'For orders from the database, the state is known only at run time. There you need an additional check of whether the action exists in the table.',
      ],
    },
  ],
  lineByLine: [
    { code: 'T & { readonly [brand]: B }', note: 'A mark that only the compiler sees.' },
    { code: 'build(this: MailBuilder<never>)', note: 'Can be called only in the finished state.' },
    { code: 'status satisfies never', note: 'An error as soon as a case is not handled.' },
    { code: 'K extends keyof Events', note: 'Connects event name and data.' },
  ],
  realWorld: [
    'Query builders such as Kysely and Drizzle use collected type state for tables and columns.',
    'State libraries such as XState derive events and states from a table in a similar way.',
    'Payment SDKs and banks use whole amounts in the smallest unit, often as a separate type.',
  ],
  mistakes: [
    { mistake: 'Using patterns because they are elegant.', fix: 'Name the error that is prevented. If there is none, leave it out.' },
    { mistake: 'Creating brands with `as` in many places.', fix: 'Allow only one checking function.' },
    { mistake: 'Relying on types for data from outside.', fix: 'Check at run time.' },
    { mistake: 'Event emitters without unsubscribing.', fix: 'Return a function and call it when cleaning up.' },
    { mistake: 'Type parameters that appear nowhere in the structure.', fix: 'TypeScript then treats all versions as equal. Use a declared field.' },
  ],
  bestPractices: [
    'Begin with the simplest form: object, union, function.',
    'Keep complicated types in libraries and simple ones in the application.',
    'Write type tests with `@ts-expect-error`.',
    'Document with an example of use.',
    'Pay attention to the error messages your users will see.',
  ],
  interview: [
    { level: 'beginner', question: 'What does "make illegal states unrepresentable" mean in TypeScript?', answer: 'Types are designed so that invalid combinations cannot be written at all. Instead of `loading`, `error` and `data` as independent fields, one uses a union with exactly the possible states. Then no checks for impossible cases are necessary, and the compiler finds wrong code.' },
    { level: 'beginner', question: 'How do you make a typed event emitter?', answer: 'An interface assigns data to each event name, for example `interface Events { login: User; logout: undefined }`. The methods are generic: `on<K extends keyof Events>(event: K, handler: (data: Events[K]) => void)`. So names are suggested, typing mistakes are reported, and the handler knows its data.' },
    { level: 'intermediate', question: 'What does "parse, don\'t validate" mean?', answer: 'A check should not only answer yes or no but return a more exact type, for example `Email` instead of `string`. The knowledge gained is kept in the type, and later functions can demand it. With a mere `boolean`, the knowledge is lost, and the check is repeated everywhere or forgotten.' },
    { level: 'intermediate', question: 'How does a type-state builder prevent incomplete objects?', answer: 'A type parameter records which fields are set or missing. Each method returns the builder with a changed parameter. The final method has a `this` type or a condition that is fulfilled only if nothing is missing. So `build()` is already refused while writing. For simple objects, required properties are enough.' },
    { level: 'advanced', question: 'Why can an unused type parameter defeat a phantom-type pattern?', answer: 'TypeScript compares structures. If `Order<S>` uses the parameter in no member, `Order<"paid">` and `Order<"cart">` are identical and can be assigned to each other. The parameter must appear in the structure, as a real field or a declared one such as `declare private readonly state: S`. It must also stand in the right position, so that the variance is correct. A test with `@ts-expect-error` shows whether the distinction works.' },
    { level: 'scenario', question: 'In a shop, rupees and paise have been mixed up twice. How do you prevent this with types, and what else do you do?', answer: 'Introduce a branded type `Paise`, created by `rupees()` or `fromApi()`, with functions for adding, percentages and display. Convert the payment interface first, so that the compiler shows all places with plain numbers. In addition, name fields clearly, such as `amountInPaise`, and check at the border of the API that amounts are whole numbers. In the database, store whole numbers. Tests compare the total with the amount at the payment provider. A linter rule forbids `as Paise` outside the module.' },
    { level: 'production', question: 'When do advanced type patterns become a liability in a team?', answer: 'If only one person can change them, messages fill pages, or the editor becomes slow. Also if they pretend a safety that does not exist at run time. Signs are many `as any` around them and questions in reviews. Countermeasures: use them only at central places with a high risk of errors, keep a simple surface, document them and secure them with type tests. Prefer mature libraries to self-built type machines. Regularly ask whether a union or a runtime check would do.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Ids', task: 'Introduce branded types for three kinds of ids in a small project.', expected: 'A mix-up is reported, and there is exactly one creation function for each.' },
    { level: 'intermediate', title: 'State of a form', task: 'Describe a multi-step form so that `submit` is possible only in the last step.', expected: 'A wrong order is refused by the compiler.' },
    { level: 'advanced', title: 'Emitter with once', task: 'Extend the emitter by `once`, asynchronous waiting and error handling per handler.', expected: 'An error in one handler does not prevent the others, and everything is typed.' },
  ],
  quiz: [
    { question: 'What does a branded type cost at run time?', options: ['An additional object', 'Nothing', 'A symbol per value', 'A class'], answer: 1, explanation: 'The mark exists only in the type.' },
    { question: 'What does "x satisfies never" in the default branch check?', options: ['That x is empty', 'That all cases were handled', 'That x is a text', 'That the branch is fast'], answer: 1, explanation: 'Only if no member is left does x have the type never.' },
    { question: 'Which type best describes the events of an emitter?', options: ['string[]', 'An interface from name to data', 'any', 'A class per event'], answer: 1, explanation: 'With keyof and indexed access, name and data are connected.' },
  ],
  diagrams: [],
};
