import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'typescript',
  topicId: 'union-types',
  title: 'Union Types',
  level: 'intermediate',
  minutes: 30,
  summary: 'Values that can be one of several types, discriminated unions for states, and letting the compiler check that every case is handled.',

  definition: [
    'A union type says that a value has one of several types: `string | number`. The sign `|` is read as "or".',
    'A discriminated union consists of object types with a common field, such as `kind`, whose value tells them apart.',
  ],
  why: [
    'Many things have variants: a payment by card or by UPI, a request that is loading, finished or failed.',
    'With a union, impossible combinations cannot be written at all, such as "loading" and "error" at the same time.',
  ],
  internals: [
    'Without a check, you may use only what all members have in common. For `string | number` this is, for example, `toString()`.',
    'After a check, TypeScript removes members that are no longer possible. This is called narrowing.',
    'The distinguishing field must have a literal type: a text, number, boolean, `null` or `undefined`. `kind: string` does not work.',
    'If all members are excluded, `never` remains. You can use this to check completeness.',
    'Simple facts: `never` disappears from a union, `unknown` and `any` swallow everything else, and double members are combined.',
    'For functions in a union, the parameter must fit all of them, so it becomes an intersection.',
  ],
  syntax: [
    {
      title: 'Union and discriminated union',
      level: 'beginner',
      language: 'typescript',
      code: `type Id = string | number;
function format(id: Id): string {
  return typeof id === 'number' ? id.toFixed(0) : id.toUpperCase();
}

type Payment =
  | { kind: 'card'; number: string }
  | { kind: 'upi'; address: string }
  | { kind: 'cash' };

function describe(payment: Payment): string {
  switch (payment.kind) {
    case 'card': return 'Card ' + payment.number.slice(-4);
    case 'upi': return 'UPI ' + payment.address;
    case 'cash': return 'Cash';
    default: return payment satisfies never;      // error if a case is missing
  }
}`,
    },
  ],
  examples: [
    {
      title: 'One parameter, two types',
      level: 'beginner',
      language: 'typescript',
      filename: 'price.ts',
      code: `function toPrice(value: string | number): number {
  // @ts-expect-error  Property 'replace' does not exist on type 'number'
  const unsafe = () => value.replace('₹', '');

  if (typeof value === 'number') return value;
  return Number(value.replace('₹', '').trim());
}
console.log(toPrice(499), toPrice('₹ 250'));

function names(input: string | string[]): string[] {
  return Array.isArray(input) ? input : [input];
}
console.log(names('Asha'), names(['Ravi', 'Meera']));`,
      output: `499 250
[ 'Asha' ] [ 'Ravi', 'Meera' ]`,
      runnable: true,
      steps: [
        'Before the check, `replace` is forbidden, because a number does not have it.',
        'After `if (typeof value === "number") return`, only `string` remains.',
        'For arrays, `Array.isArray` is the right check, because `typeof` gives "object".',
      ],
    },
    {
      title: 'States of a request',
      level: 'intermediate',
      language: 'typescript',
      filename: 'request.ts',
      code: `// Bad: 16 combinations, most of them meaningless
interface LooseState { loading: boolean; data?: string[]; error?: string; }
const strange: LooseState = { loading: true, data: ['a'], error: 'failed' };
console.log(Object.keys(strange).length, 'fields, which of them counts?');

// Good: exactly four states
type RequestState<T> =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; data: T }
  | { status: 'error'; message: string };

function view(state: RequestState<string[]>): string {
  switch (state.status) {
    case 'idle': return 'Press Load';
    case 'loading': return 'Loading…';
    case 'success': return state.data.length === 0 ? 'No courses' : state.data.join(', ');
    case 'error': return 'Error: ' + state.message;
  }
}
const states: RequestState<string[]>[] = [
  { status: 'idle' },
  { status: 'loading' },
  { status: 'success', data: ['HTML', 'CSS'] },
  { status: 'error', message: 'offline' },
];
for (const state of states) console.log(view(state));

// @ts-expect-error  Property 'message' is missing
const incomplete: RequestState<string[]> = { status: 'error' };
void incomplete;`,
      output: `3 fields, which of them counts?
Press Load
Loading…
HTML, CSS
Error: offline`,
      runnable: true,
      steps: [
        'With single fields, contradictory states are possible, and every reader must guess.',
        'In the union, `data` exists only with "success" and `message` only with "error".',
        'In each `case`, TypeScript knows exactly which fields exist.',
        'All cases end with `return`. If a state is added, the compiler reports that the function does not always return a string.',
      ],
    },
    {
      title: 'Completeness, filtering and tables',
      level: 'advanced',
      language: 'typescript',
      filename: 'events.ts',
      code: `type CartEvent =
  | { type: 'added'; product: string; quantity: number }
  | { type: 'removed'; product: string }
  | { type: 'cleared' };

type Cart = Readonly<Record<string, number>>;

function assertNever(value: never): never {
  throw new Error('Unknown event: ' + JSON.stringify(value));
}

function reduce(cart: Cart, event: CartEvent): Cart {
  switch (event.type) {
    case 'added':
      return { ...cart, [event.product]: (cart[event.product] ?? 0) + event.quantity };
    case 'removed': {
      const { [event.product]: _, ...rest } = cart;
      return rest;
    }
    case 'cleared':
      return {};
    default:
      return assertNever(event);
  }
}
const events: CartEvent[] = [
  { type: 'added', product: 'pen', quantity: 2 },
  { type: 'added', product: 'book', quantity: 1 },
  { type: 'added', product: 'pen', quantity: 1 },
  { type: 'removed', product: 'book' },
];
console.log(events.reduce(reduce, {}));

// One member of the union, chosen by its field
type EventOf<T extends CartEvent['type']> = Extract<CartEvent, { type: T }>;
const isType = <T extends CartEvent['type']>(type: T) =>
  (event: CartEvent): event is EventOf<T> => event.type === type;
const added = events.filter(isType('added'));
console.log(added.reduce((n, e) => n + e.quantity, 0));

// A table instead of a switch: every type must be present
const LABELS: { [T in CartEvent['type']]: (event: EventOf<T>) => string } = {
  added: (e) => '+' + e.quantity + ' ' + e.product,
  removed: (e) => '- ' + e.product,
  cleared: () => 'empty',
};
const label = <T extends CartEvent['type']>(event: EventOf<T> & { type: T }) => LABELS[event.type](event);
console.log(label({ type: 'added', product: 'pen', quantity: 2 }), '|', label({ type: 'cleared' }));

try {
  reduce({}, JSON.parse('{"type":"renamed"}') as CartEvent);
} catch (error) {
  console.log((error as Error).message);
}`,
      output: `{ pen: 3 }
4
+2 pen | empty
Unknown event: {"type":"renamed"}`,
      runnable: true,
      steps: [
        'Each event carries exactly the data it needs.',
        '`assertNever` checks twice: the compiler finds forgotten cases, and at run time unknown data is reported.',
        '`Extract` picks the suitable member from the union. So `added` has the field `quantity`.',
        'The table forces an entry for each type. The correct argument for each is known.',
        'A `switch` is easier to read. Use a table if the functions are to be exchangeable.',
      ],
    },
  ],
  lineByLine: [
    { code: "| { kind: 'upi'; address: string }", note: 'One variant with its own data.' },
    { code: 'switch (payment.kind)', note: 'The distinguishing field decides.' },
    { code: 'payment satisfies never', note: 'A compact check that no case is left.' },
    { code: "Extract<CartEvent, { type: 'added' }>", note: 'The member with this type.' },
  ],
  realWorld: [
    'Redux actions, WebSocket messages, web worker messages and payment types are typical discriminated unions.',
    'In Angular templates, `@switch (state().status)` narrows the type as well.',
    'GraphQL returns `__typename`, which serves as a distinguishing field.',
  ],
  mistakes: [
    { mistake: 'Many optional fields instead of variants.', fix: 'Make a union with a distinguishing field.' },
    { mistake: 'A `default` that silently returns something.', fix: 'Check for `never`, so that new cases are noticed.' },
    { mistake: 'A distinguishing field of type `string`.', fix: 'Use literals, and `as const` if necessary.' },
    { mistake: 'Confusing `string[] | number[]` with `(string | number)[]`.', fix: 'The first is a list of one kind, the second a mixed list.' },
    { mistake: 'Destructuring the field in advance and losing the connection.', fix: 'This works with `const { kind, … } = event` only for constants. Safest is `switch (event.kind)`.' },
  ],
  bestPractices: [
    'Make impossible states impossible to write.',
    'Use the same field name everywhere, such as `type` or `kind`.',
    'Give variants with a lot of data their own names.',
    'Check completeness with `never`.',
    'Keep unions small. Twenty members or more call for another structure.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a union type?', answer: 'A type that allows one of several types, such as `string | number`. Before you use something that only one of them has, you must check which it is, for example with `typeof`. Afterwards TypeScript knows the exact type.' },
    { level: 'beginner', question: 'Which properties may you use on a union without checking?', answer: 'Only those that all members have. For `Dog | Cat`, `name` is possible if both have it, but `bark()` is not. After a check such as `"bark" in animal`, the special method is permitted.' },
    { level: 'intermediate', question: 'What is a discriminated union, and how does TypeScript narrow it?', answer: 'A union of object types that have a common field with different literal values, such as `status: "loading"` and `status: "error"`. A comparison of this field narrows to the right member, with access to its data. It is ideal for states, events and results.' },
    { level: 'intermediate', question: 'How do you make sure that a switch handles all members of a union?', answer: 'In the `default` branch, pass the value to a function with the parameter type `never`, or write `value satisfies never`. If all cases are handled, the value has the type `never`. If one is missing, the compiler reports it. Alternatively, let each branch return, with an explicit result type. The linter rule `switch-exhaustiveness-check` does the same.' },
    { level: 'advanced', question: 'Why does calling a function from a union of functions require an intersection of the parameters?', answer: 'With `((a: string) => void) | ((a: number) => void)` it is unknown which of them is present. So the argument must suit both: `string & number`, which is `never`. With objects, `{ a: 1 } & { b: 2 }` may be possible. For this reason, tables of handlers for a union need a generic over the key, so that the connection of key, handler and argument is preserved.' },
    { level: 'scenario', question: 'A component has the inputs isLoading, isError, isEmpty and data, and sometimes shows the error and the data together. What do you change?', answer: 'Four independent values allow 16 combinations, but only four make sense. Replace them by one state as a discriminated union with `status`. The component uses a `switch`, so only one view is possible. Change the code that sets the state so that it always creates a complete new one. The compiler now shows all places. Test each state.' },
    { level: 'production', question: 'Messages from a WebSocket are to be handled as a discriminated union. What do you pay attention to?', answer: 'The type is only a claim, so check each message at the entrance with a schema, for example `z.discriminatedUnion("type", …)`. Unknown types must not bring the client to a stop, because the server may already send new ones: log and ignore them. Within the app the union is closed, so that the compiler checks completeness. Give messages a version, share the definition between client and server, and test that old clients cope with new messages.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Length', task: 'Write a function that accepts a text, a list or a number and returns a sensible size.', expected: 'The result is right for all three, without `any` or `as`.' },
    { level: 'intermediate', title: 'Shapes', task: 'Calculate the area of circle, rectangle and triangle with a discriminated union.', expected: 'If a fourth shape is added, the compiler reports each incomplete place.' },
    { level: 'advanced', title: 'Order process', task: 'Describe an order with five states and its own data for each, and functions for the permitted transitions.', expected: '`ship()` accepts only a paid order, checked by the compiler.' },
  ],
  quiz: [
    { question: 'What may you call on a value of type string | number without a check?', options: ['toUpperCase()', 'toFixed()', 'toString()', 'length'], answer: 2, explanation: 'Both types have this method.' },
    { question: 'Which field can distinguish members of a union?', options: ['kind: string', 'kind: "a"', 'kind: any', 'kind: object'], answer: 1, explanation: 'It needs a literal type.' },
    { question: 'Which type remains when all members have been handled?', options: ['any', 'unknown', 'never', 'void'], answer: 2, explanation: 'So an unhandled member can be noticed by the compiler.' },
  ],
  diagrams: [],
};
