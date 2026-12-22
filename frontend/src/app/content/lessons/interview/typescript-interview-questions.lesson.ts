import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'interview',
  topicId: 'typescript-interview-questions',
  title: 'TypeScript Interview Questions',
  level: 'intermediate',
  minutes: 90,
  summary: 'TypeScript interview question bank from beginner to production level: types versus interfaces, unknown versus any, narrowing and type guards, discriminated unions with exhaustiveness checks, generics with constraints, utility, mapped and conditional types, and configuring strict mode, with runnable answers.',

  definition: [
    'This bank covers TypeScript questions asked in Angular and Node.js interviews: how the type system works, how to model data safely, how generics and advanced types are used, and where compile-time types stop and runtime validation must begin.',
  ],
  why: [
    'Angular is written in TypeScript and most modern Node.js back ends use it; interviewers check whether you use types to prevent bugs or just add annotations, and generics and narrowing questions reveal that quickly.',
  ],
  internals: [
    'Fundamentals: structural typing (shape matters, not names), type inference, union and intersection types, literal types, optional and readonly properties, type versus interface (interfaces can be merged and extended; types can express unions and mapped types).',
    'Safety: strict mode enables strictNullChecks and noImplicitAny; unknown forces narrowing with typeof, instanceof, in or custom type predicates; never marks impossible states and powers exhaustiveness checks.',
    'Advanced: generics with extends constraints and keyof, indexed access types, mapped types like Partial and Readonly, conditional types with infer, template literal types, and satisfies for checking a value without widening it.',
  ],
  syntax: [
    {
      title: 'Narrowing tools',
      level: 'beginner',
      language: 'text',
      code: `typeof x === 'string'           primitives
x instanceof Date               classes
'subjects' in person            property checks
person.kind === 'trainer'       discriminated unions
function isTrainer(p): p is Trainer { ... }    custom type predicate
const check: never = value;     exhaustiveness: compile error if a case is missing`,
    },
  ],
  examples: [
    {
      title: 'unknown, unions and type guards',
      level: 'beginner',
      language: 'typescript',
      filename: 'narrowing.ts',
      code: `// TypeScript 6 (strict), runs on Node 24: unknown vs any, unions and type guards
function parseAge(input: unknown): number | string {
  // input.toFixed() would not compile: unknown must be narrowed before use
  if (typeof input === 'number') return Number.isInteger(input) && input >= 0 ? input : 'age must be a whole number';
  if (typeof input === 'string' && input.trim() !== '') return parseAge(Number(input));
  return 'age is required';
}

interface Student { kind: 'student'; name: string; batch: string }
interface Trainer { kind: 'trainer'; name: string; subjects: string[] }
type Person = Student | Trainer;

function isTrainer(p: Person): p is Trainer {
  return p.kind === 'trainer';
}
function describe(p: Person): string {
  if (isTrainer(p)) return \`\${p.name} teaches \${p.subjects.join(' and ')}\`; // p is Trainer here
  return \`\${p.name} is in batch \${p.batch}\`; // and Student here
}

const people: Person[] = [
  { kind: 'student', name: 'Asha', batch: 'FS-12' },
  { kind: 'trainer', name: 'Rahul', subjects: ['Angular', 'Node.js'] },
];
console.log([21, '30', 4.5, '', null].map(parseAge).join(' | '));
people.forEach((p) => console.log(describe(p)));

const fromApi: any = { name: 'Rohan' };
const shout = (s: string) => s.toUpperCase();
// any switches checking off: this compiles and fails only at runtime
try {
  shout(fromApi.nmae);
} catch (e) {
  console.log('any hid a typo:', (e as Error).constructor.name);
}`,
      output: `21 | 30 | age must be a whole number | age is required | age is required
Asha is in batch FS-12
Rahul teaches Angular and Node.js
any hid a typo: TypeError`,
      runnable: true,
      steps: [
        'Run with Node 24 directly (node narrowing.ts strips the types), or compile with tsc --strict and run the JavaScript.',
        'unknown makes the compiler insist on a check before the value is used, whereas any silently allows the misspelt nmae property, which fails only at runtime.',
        'The isTrainer predicate tells the compiler which member of the union p is in each branch.',
      ],
    },
    {
      title: 'Discriminated union with an exhaustiveness check',
      level: 'intermediate',
      language: 'typescript',
      filename: 'exhaustive.ts',
      code: `// TypeScript 6 (strict), runs on Node 24: discriminated unions with an exhaustiveness check
type PaymentEvent =
  | { type: 'created'; orderId: string; amountPaise: number }
  | { type: 'captured'; orderId: string; gatewayId: string }
  | { type: 'failed'; orderId: string; reason: string }
  | { type: 'refunded'; orderId: string; amountPaise: number };

function assertNever(value: never): never {
  throw new Error(\`Unhandled event: \${JSON.stringify(value)}\`);
}

function toStatus(event: PaymentEvent): string {
  switch (event.type) {
    case 'created':
      return \`\${event.orderId}: awaiting payment of Rs \${(event.amountPaise / 100).toFixed(2)}\`;
    case 'captured':
      return \`\${event.orderId}: paid (\${event.gatewayId})\`;
    case 'failed':
      return \`\${event.orderId}: failed - \${event.reason}\`;
    case 'refunded':
      return \`\${event.orderId}: refunded Rs \${(event.amountPaise / 100).toFixed(2)}\`;
    default:
      // adding a new member to PaymentEvent makes this line a compile error until it is handled
      return assertNever(event);
  }
}

const events: PaymentEvent[] = [
  { type: 'created', orderId: 'ORD-1', amountPaise: 349900 },
  { type: 'captured', orderId: 'ORD-1', gatewayId: 'pay_123' },
  { type: 'failed', orderId: 'ORD-2', reason: 'card declined' },
  { type: 'refunded', orderId: 'ORD-1', amountPaise: 50000 },
];
events.forEach((e) => console.log(toStatus(e)));

// Data from outside (JSON) is not checked at compile time, so the guard still matters at runtime
const untrusted = JSON.parse('{"type":"disputed","orderId":"ORD-3"}') as PaymentEvent;
try {
  toStatus(untrusted);
} catch (e) {
  console.log((e as Error).message);
}`,
      output: `ORD-1: awaiting payment of Rs 3499.00
ORD-1: paid (pay_123)
ORD-2: failed - card declined
ORD-1: refunded Rs 500.00
Unhandled event: {"type":"disputed","orderId":"ORD-3"}`,
      runnable: true,
      steps: [
        'Run with node exhaustive.ts on Node 24, or compile with tsc --strict first.',
        'The type field discriminates the union, so each case can access only the properties of that event type.',
        'assertNever turns a missing case into a compile error; the last call shows that data cast from JSON can still be wrong at runtime, which is why the default branch throws instead of returning silently.',
      ],
    },
    {
      title: 'Generics, keyof and mapped types',
      level: 'advanced',
      language: 'typescript',
      filename: 'generics.ts',
      code: `// TypeScript 6 (strict), runs on Node 24: generics, keyof, mapped and conditional types
function pluck<T, K extends keyof T>(items: readonly T[], key: K): T[K][] {
  return items.map((item) => item[key]);
}

type DeepReadonly<T> = T extends (infer U)[]
  ? readonly DeepReadonly<U>[]
  : T extends object
    ? { readonly [P in keyof T]: DeepReadonly<T[P]> }
    : T;

type Nullable<T> = { [P in keyof T]: T[P] | null };
type ApiResult<T> = { ok: true; data: T } | { ok: false; error: string };

interface Course { id: string; title: string; fee: number; modules: { name: string }[] }

const courses: Course[] = [
  { id: 'fs', title: 'Full Stack', fee: 45000, modules: [{ name: 'Angular' }] },
  { id: 'java', title: 'Java Full Stack', fee: 50000, modules: [{ name: 'Spring Boot' }] },
];
const titles = pluck(courses, 'title'); // string[]
const fees = pluck(courses, 'fee'); // number[]
// pluck(courses, 'price') does not compile: "price" is not a key of Course
console.log(titles.join(', '), '| total fee', fees.reduce((a, b) => a + b, 0));

const frozen: DeepReadonly<Course> = courses[0];
// frozen.modules[0].name = 'x' is a compile error: readonly all the way down (no runtime cost)
console.log('readonly view:', frozen.modules[0].name);

function first<T>(items: readonly T[]): ApiResult<T> {
  return items.length ? { ok: true, data: items[0] } : { ok: false, error: 'empty list' };
}
const result = first(courses);
console.log(result.ok ? \`first: \${result.data.id}\` : result.error);
const none = first<Course>([]);
console.log(none.ok ? none.data.id : \`error: \${none.error}\`);

const draft: Nullable<Pick<Course, 'title' | 'fee'>> = { title: 'Data Science', fee: null };
console.log('draft fee set:', draft.fee !== null);`,
      output: `Full Stack, Java Full Stack | total fee 95000
readonly view: Angular
first: fs
error: empty list
draft fee set: false`,
      runnable: true,
      steps: [
        'Run with node generics.ts on Node 24, or compile with tsc --strict first.',
        'K extends keyof T restricts pluck to real property names, and T[K][] makes the result type follow the key: string[] for title, number[] for fee.',
        'DeepReadonly is a recursive conditional and mapped type that exists only at compile time; ApiResult is a union that forces callers to check ok before reading data.',
      ],
    },
  ],
  lineByLine: [
    { code: 'let value: unknown = JSON.parse(text);', note: 'forces narrowing before the parsed value is used' },
    { code: 'const routes = { home: \'/\' } satisfies Record<string, string>;', note: 'checks the shape while keeping the literal types' },
    { code: 'type Status = \'draft\' | \'published\';', note: 'a union of string literals instead of a loose string' },
  ],
  realWorld: [
    'At TUC, TypeScript comes before Angular in the full-stack path; these questions match the TypeScript screening that Angular interviews almost always include.',
  ],
  mistakes: [
    { mistake: 'Using any for API responses to silence errors', fix: 'Type responses as unknown or a declared interface, and validate them at the boundary.' },
    { mistake: 'Using the non-null assertion operator ! to hide possible undefined values', fix: 'Handle the undefined case explicitly or restructure so the value is guaranteed.' },
    { mistake: 'Assuming interfaces validate JSON at runtime', fix: 'Validate incoming data with a schema library or manual checks, since types are erased after compilation.' },
  ],
  bestPractices: [
    'Prefer unknown to any for data from outside.',
    'Model states with discriminated unions and check exhaustiveness.',
    'Validate external data at runtime, because types disappear after compilation.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between type and interface?', answer: 'Both describe object shapes; interfaces support declaration merging and extends, while type aliases can also name unions, intersections, tuples and mapped or conditional types.' },
    { level: 'beginner', question: 'What is the difference between any and unknown?', answer: 'any turns off type checking for the value, while unknown accepts any value but requires narrowing before you can use it, which keeps code safe.' },
    { level: 'intermediate', question: 'What does strict mode enable?', answer: 'A group of checks including strictNullChecks, noImplicitAny, strictFunctionTypes and strictPropertyInitialization, which catch null errors and untyped code at compile time.' },
    { level: 'intermediate', question: 'What are generics and why use them?', answer: 'Type parameters that let a function or class work with many types while keeping the relationship between inputs and outputs, for example a typed repository or HTTP response.' },
    { level: 'advanced', question: 'What is a discriminated union?', answer: 'A union of object types sharing a literal property such as type or kind; checking that property narrows to one member and enables exhaustive switch statements.' },
    { level: 'scenario', question: 'A production bug came from a backend field renamed from fullName to name, yet the build passed. How do you prevent it?', answer: 'Generate client types from the OpenAPI contract or share types, validate responses at runtime at the boundary, and add contract tests between front end and back end.' },
    { level: 'production', question: 'Your team\'s code base has hundreds of any types. How do you improve type safety gradually?', answer: 'Enable strict options step by step, ban new any with a lint rule, replace any at API boundaries with unknown plus validation first, and fix files module by module.' },
    { level: 'advanced', question: 'What do Partial, Pick, Omit and Record do?', answer: 'Partial makes all properties optional, Pick keeps chosen keys, Omit removes chosen keys and Record builds an object type from a key type and value type.' },
    { level: 'advanced', question: 'What does the infer keyword do in a conditional type?', answer: 'It declares a type variable to capture part of a matched type, such as the element type of an array or a function\'s return type, which ReturnType uses.' },
    { level: 'production', question: 'How do types differ between compile time and runtime in a Node.js API?', answer: 'Types are erased when compiled, so request bodies are just JSON at runtime; validate them with a schema such as zod or class-validator before trusting the declared types.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Model the domain', task: 'Model an order lifecycle with a discriminated union and write functions that handle each state with an exhaustiveness check.', expected: 'Adding a new state produces compile errors exactly where handling is missing.' },
    { level: 'intermediate', title: 'Typed API client', task: 'Write a generic typed fetch helper that returns a success or error union and validates the JSON with a runtime check.', expected: 'Calling code cannot read data without checking for success, and bad JSON returns an error result.' },
    { level: 'advanced', title: 'Strict migration', task: 'Turn on strict in a small project, fix every error without using any or the non-null assertion, and record the bugs found.', expected: 'A list of real issues strict mode uncovered and how each was fixed.' },
  ],
  quiz: [
    { question: 'Which type requires a check before you can call methods on the value?', options: ['any', 'unknown', 'object', 'never'], answer: 1, explanation: 'unknown accepts any value but blocks usage until you narrow it, unlike any which allows everything.' },
    { question: 'In function get<T, K extends keyof T>(obj: T, key: K), what is the return type T[K]?', options: ['Always string', 'The type of the property named by key', 'The type of obj', 'unknown'], answer: 1, explanation: 'T[K] is an indexed access type, so the return type follows the specific key that was passed.' },
    { question: 'What happens to TypeScript interfaces at runtime?', options: ['They validate JSON automatically', 'They become JavaScript classes', 'They are erased and do not exist', 'They throw on wrong data'], answer: 2, explanation: 'Types are removed during compilation, so runtime data must be validated separately.' },
  ],
  diagrams: ['angular-di'],
};
