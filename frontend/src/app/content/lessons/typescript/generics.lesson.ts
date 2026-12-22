import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'typescript',
  topicId: 'generics',
  title: 'Generics',
  level: 'intermediate',
  minutes: 40,
  summary:
    'Type parameters let one function, interface or class work with many types while keeping full type safety — the backbone of typed collections, API clients, signals and RxJS.',

  definition: [
    'Generics are type parameters: placeholders for types that are filled in when a function, class or interface is used. `function first<T>(items: T[]): T | undefined` works for any element type and returns that same type.',
    'You can think of a generic as a function at the type level: `T` is the parameter, and calling `first(["a", "b"])` passes `string` as the argument, so the return type is `string | undefined`.',
  ],
  why: [
    'Without generics you have two bad options. You can write a separate function for every type (`firstString`, `firstUser`…), which duplicates code; or you can use `any`, which compiles but throws away all type information — `first(users).nmae` would compile and crash at runtime.',
    'Generics give you reuse and safety together. Angular is full of them: `signal<number>(0)`, `input.required<User>()`, `HttpClient.get<Product[]>(url)`, `Observable<T>`, `InjectionToken<AppConfig>`. Understanding generics is required to read and write typed Angular code.',
  ],
  internals: [
    'Generics exist only at compile time. TypeScript checks your code with the type arguments and then erases them: the emitted JavaScript of `first<T>` is just `function first(items) { … }`. You therefore cannot do `new T()` or `typeof T` at runtime.',
    'Type arguments are usually inferred from the values you pass. For `first([1, 2])` the compiler infers `T = number`. You can pass them explicitly (`first<number>([])`) when there is nothing to infer from, such as an empty array or a value returned from an API.',
    'Constraints (`T extends { id: string }`) restrict which types are allowed and, in exchange, let you use the constrained members inside the function. `keyof T` produces the union of T’s property names, and `T[K]` (indexed access) looks up the type of property K — together they enable type-safe property access.',
    'Generic types are checked structurally like everything else in TypeScript: `Box<string>` is compatible with any object of the same shape. Variance is computed automatically from how T is used (output positions are covariant, input positions contravariant).',
  ],
  syntax: [
    {
      title: 'Generic functions, interfaces, classes and constraints',
      level: 'beginner',
      language: 'typescript',
      code: `// Generic function
function identity<T>(value: T): T {
  return value;
}

// Generic interface with a default type parameter
interface ApiResponse<TData, TError = string> {
  data?: TData;
  error?: TError;
}

// Generic class
class Stack<T> {
  #items: T[] = [];
  push(item: T): void { this.#items.push(item); }
  pop(): T | undefined { return this.#items.pop(); }
}

// Constraint + keyof
function getProp<T, K extends keyof T>(obj: T, key: K): T[K] {
  return obj[key];
}`,
    },
  ],
  examples: [
    {
      title: 'Typed stack and inference',
      level: 'beginner',
      language: 'typescript',
      filename: 'stack.ts',
      code: `class Stack<T> {
  #items: T[] = [];

  push(item: T): void {
    this.#items.push(item);
  }

  pop(): T | undefined {
    return this.#items.pop();
  }

  get size(): number {
    return this.#items.length;
  }
}

const undo = new Stack<string>();
undo.push('typed "Hello"');
undo.push('deleted word');
// undo.push(42); // ✗ Argument of type 'number' is not assignable to parameter of type 'string'

const last = undo.pop(); // type: string | undefined
console.log(last?.toUpperCase(), undo.size);`,
      runnable: true,
      output: 'DELETED WORD 1',
      steps: [
        '`new Stack<string>()` fixes `T = string` for this instance, so `push` only accepts strings.',
        'The commented line would fail to compile — the bug is caught before running.',
        '`pop()` returns `string | undefined`, so the compiler forces the optional chaining `?.` before calling `toUpperCase()`.',
      ],
    },
    {
      title: 'Type-safe property access with keyof',
      level: 'intermediate',
      language: 'typescript',
      filename: 'pluck.ts',
      code: `interface Employee {
  id: number;
  name: string;
  department: 'IT' | 'HR' | 'Sales';
  salary: number;
}

function pluck<T, K extends keyof T>(items: readonly T[], key: K): T[K][] {
  return items.map((item) => item[key]);
}

function groupBy<T, K extends keyof T>(items: readonly T[], key: K): Map<T[K], T[]> {
  const groups = new Map<T[K], T[]>();
  for (const item of items) {
    const bucket = groups.get(item[key]) ?? [];
    bucket.push(item);
    groups.set(item[key], bucket);
  }
  return groups;
}

const staff: Employee[] = [
  { id: 1, name: 'Asha', department: 'IT', salary: 90000 },
  { id: 2, name: 'Ravi', department: 'HR', salary: 60000 },
  { id: 3, name: 'Meera', department: 'IT', salary: 85000 },
];

const names = pluck(staff, 'name');          // string[]
const byDept = groupBy(staff, 'department');  // Map<'IT' | 'HR' | 'Sales', Employee[]>
// pluck(staff, 'email');                     // ✗ '"email"' is not assignable to keyof Employee

console.log(names.join(', '));
console.log(byDept.get('IT')?.map((e) => e.name));`,
      runnable: true,
      output: `Asha, Ravi, Meera
[ 'Asha', 'Meera' ]`,
      steps: [
        '`K extends keyof T` limits `key` to real property names of `Employee`.',
        '`T[K][]` computes the result type from the chosen key: `name` gives `string[]`.',
        '`groupBy` uses the property type as the Map key, so the keys are the literal union of departments.',
        'Typos in property names become compile errors instead of silent `undefined` values.',
      ],
    },
    {
      title: 'A generic, typed API service in Angular 22',
      level: 'advanced',
      language: 'typescript',
      filename: 'crud-api.service.ts',
      code: `import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';

export interface Page<T> {
  items: T[];
  page: number;
  size: number;
  total: number;
}

export interface Entity {
  id: number;
}

/** Reusable CRUD client: one implementation, fully typed for every resource. */
export abstract class CrudApi<T extends Entity, TCreate = Omit<T, 'id'>> {
  protected readonly http = inject(HttpClient);
  protected abstract readonly baseUrl: string;

  list(page = 0, size = 20): Observable<Page<T>> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<Page<T>>(this.baseUrl, { params });
  }

  get(id: T['id']): Observable<T> {
    return this.http.get<T>(\`\${this.baseUrl}/\${id}\`);
  }

  create(body: TCreate): Observable<T> {
    return this.http.post<T>(this.baseUrl, body);
  }

  update(id: T['id'], changes: Partial<TCreate>): Observable<T> {
    return this.http.patch<T>(\`\${this.baseUrl}/\${id}\`, changes);
  }
}

export interface Student extends Entity {
  name: string;
  email: string;
  batchId: number;
}

@Service()
export class StudentApi extends CrudApi<Student> {
  protected readonly baseUrl = '/api/v1/students';
}

// Usage in a component:
// inject(StudentApi).create({ name: 'Asha', email: 'asha@example.com', batchId: 3 })
//   → Observable<Student>; passing { name: 1 } is a compile error.`,
      steps: [
        '`CrudApi<T extends Entity, TCreate = Omit<T, "id">>` requires every resource to have an `id` and derives the create payload by removing it.',
        '`T["id"]` is an indexed-access type, so if an entity used string ids the methods would require strings.',
        '`Partial<TCreate>` types PATCH bodies: any subset of writable fields is allowed.',
        '`StudentApi` supplies only its URL; every method is inherited with `Student` substituted for `T`.',
      ],
    },
  ],
  lineByLine: [
    { code: 'function getProp<T, K extends keyof T>(obj: T, key: K): T[K]', note: 'Two type parameters: `T` inferred from `obj`, `K` constrained to the keys of `T`; the return type depends on which key you pass.' },
    { code: 'interface ApiResponse<TData, TError = string>', note: 'A default type parameter: `ApiResponse<User>` means `TError` is `string` unless specified.' },
    { code: "class CrudApi<T extends Entity, TCreate = Omit<T, 'id'>>", note: 'A constraint (`extends Entity`) plus a default computed from `T` with the `Omit` utility type.' },
    { code: 'this.http.get<Page<T>>(this.baseUrl, { params })', note: 'Generics flow through: HttpClient returns `Observable<Page<T>>`. Note this is a compile-time promise — validate untrusted responses if needed.' },
  ],
  realWorld: [
    'Angular’s own APIs are generic: `signal<T>`, `computed<T>`, `input<T>`, `model<T>`, `InjectionToken<T>`, `HttpClient.get<T>`, `FormControl<T>` (typed forms) and `resource<T, R>`.',
    'Backend teams share DTO interfaces such as `Page<T>` and `ApiError` between Spring Boot (Java generics like `Page<Student>`) and the Angular client, often generated from OpenAPI.',
    'State stores and utility libraries (`groupBy`, `debounce<T>`, typed event emitters) use generics so a single implementation serves every feature.',
  ],
  mistakes: [
    { mistake: 'Using `any` instead of a type parameter.', fix: 'Use `<T>` (or `unknown` with narrowing) so types flow through instead of disappearing.' },
    { mistake: 'Adding a type parameter that is used only once, e.g. `function log<T>(x: T): void`.', fix: 'If T does not relate two things (input to output, or two inputs), a plain parameter type such as `unknown` is clearer.' },
    { mistake: 'Trying to use `T` at runtime (`new T()`, `instanceof T`).', fix: 'Types are erased. Pass a constructor or factory as a value: `create<T>(ctor: new () => T)`.' },
    { mistake: 'Believing `http.get<User>()` validates the response.', fix: 'It only tells the compiler what to expect. Validate untrusted data at runtime (e.g. with zod) where correctness matters.' },
  ],
  bestPractices: [
    'Let inference work; pass type arguments explicitly only when nothing can be inferred.',
    'Name parameters meaningfully when there are several (`TData`, `TError`, `TKey`).',
    'Constrain type parameters as much as the implementation needs, and no more.',
    'Prefer `readonly T[]` for inputs you do not mutate.',
    'Combine generics with utility types (`Partial`, `Pick`, `Omit`, `Record`) instead of redefining shapes.',
  ],
  interview: [
    { level: 'beginner', question: 'What are generics in TypeScript?', answer: 'Generics are type parameters that let you write code which works with many types while preserving type information. For example `function first<T>(items: T[]): T | undefined` returns a `string` when given a `string[]` and a `User` when given a `User[]`. They give reusability without falling back to `any`.' },
    { level: 'beginner', question: 'Why not just use `any`?', answer: '`any` turns off type checking, so mistakes like misspelled properties or wrong argument types are not caught, and the result type is lost for all following code. A generic keeps the relationship between input and output types, so the compiler still checks everything.' },
    { level: 'intermediate', question: 'What does `K extends keyof T` mean?', answer: '`keyof T` is the union of property names of `T`. `K extends keyof T` constrains `K` to be one of those names (or a subset). Combined with `T[K]`, it lets a function like `getProp(obj, key)` accept only valid keys and return the exact type of that property.' },
    { level: 'intermediate', question: 'Do generics exist at runtime?', answer: 'No. TypeScript erases all types, including generic parameters, when compiling to JavaScript. So you cannot check `T` with `instanceof` or create `new T()`. If runtime behaviour depends on a type, pass a value such as a constructor function, a key or a validator.' },
    { level: 'advanced', question: 'How would you type a function that returns a promise of the same shape as its input but with every property optional?', answer: 'Use a generic with a mapped/utility type: `function patch<T extends object>(input: T): Promise<Partial<T>>`. `Partial<T>` is defined as `{ [K in keyof T]?: T[K] }`, a mapped type that adds `?` to each property.' },
    { level: 'scenario', question: 'Your team has five nearly identical Angular services for CRUD on different resources. How would you refactor?', answer: 'Extract a generic base class or factory, e.g. `CrudApi<T extends Entity, TCreate = Omit<T, "id">>`, that implements list, get, create, update and delete using `HttpClient` with `T`. Each resource service extends it and only provides its URL and any extra endpoints. This removes duplication while keeping each service fully typed.' },
    { level: 'production', question: 'How can generics make a shared API client safer, and what can they not guarantee?', answer: 'A signature such as `get<T>(url: string): Promise<T>` gives callers typed results, but `T` is only an assertion: types are erased, so nothing checks that the server really returned that shape. A safer design passes a runtime schema or parser, for example `get<T>(url: string, parse: (value: unknown) => T)`, and lets TypeScript infer `T` from it. The response is then validated at the boundary, a contract change fails loudly at the call, and the static type cannot drift from the runtime check.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Generic utilities', task: 'Implement and type `last<T>(items)`, `unique<T>(items)` and `chunk<T>(items, size)`.', expected: 'Hovering results in the editor shows precise types (e.g. `number[][]` for `chunk([1,2,3], 2)`), with no `any`.' },
    { level: 'intermediate', title: 'Typed cache', task: 'Create `class Cache<K, V>` with `get`, `set`, `has` and a TTL in milliseconds per entry.', expected: 'Wrong key or value types are compile errors; expired entries return `undefined`.' },
    { level: 'advanced', title: 'Generic CRUD client', task: 'Build the `CrudApi<T>` base from the example and two concrete services (Student, Batch) for an Express or Spring Boot API.', expected: 'Both services compile with zero duplicated method bodies and pass unit tests using `HttpTestingController`.' },
  ],
  quiz: [
    { question: 'What does `first<T>(items: T[]): T | undefined` return for `first([true, false])`?', options: ['any', 'boolean | undefined', 'T', 'unknown'], answer: 1, explanation: 'T is inferred as boolean from the argument.' },
    { question: 'Which allows only real property names of T?', options: ['K extends T', 'K extends keyof T', 'K in T', 'typeof T'], answer: 1, explanation: '`keyof T` is the union of property names.' },
    { question: 'Why can’t you write `new T()` inside a generic function?', options: ['It is a syntax error in JavaScript', 'Type parameters are erased at runtime', 'T must be a class', 'Only interfaces can be generic'], answer: 1, explanation: 'Generics are compile-time only; pass a constructor value instead.' },
  ],
  diagrams: [],
};
