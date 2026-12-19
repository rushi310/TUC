import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'javascript',
  topicId: 'optional-chaining',
  title: 'Optional Chaining',
  level: 'beginner',
  minutes: 20,
  summary: 'Reading nested data that may be missing with ?., for properties, indexes and calls, without hiding real mistakes.',

  definition: [
    'Optional chaining, written `?.`, reads a property only if the value before it exists. If it is `null` or `undefined`, the whole expression gives `undefined` instead of an error.',
    'There are three forms: `a?.b` for properties, `a?.[key]` for calculated keys and indexes, and `a?.()` for calls.',
  ],
  why: [
    'Data from an API or database often has gaps: no address, no orders, an empty profile.',
    'Before, you wrote `user && user.address && user.address.city`. Now `user?.address?.city` is enough.',
  ],
  internals: [
    'Only `null` and `undefined` stop the chain. 0, "" and false are normal values, and the chain continues.',
    'When the chain stops, everything to its right is skipped, including function calls and their arguments. This is short-circuiting.',
    '`?.` protects only the value directly before it. In `a?.b.c`, a missing `a` is safe. But if `a` exists and `b` is missing, `.c` fails.',
    '`a?.()` checks only whether `a` is null or undefined. If it is something else that is not a function, a TypeError is thrown.',
    'It does not help with undeclared variables: `unknown?.x` throws a ReferenceError.',
    'It cannot stand on the left of an assignment. `delete a?.b` is allowed.',
  ],
  syntax: [
    {
      title: 'The three forms',
      level: 'beginner',
      language: 'javascript',
      code: `const user = { name: 'Asha', orders: [{ total: 500 }], greet: () => 'Hi' };

user?.name;                        // 'Asha'
user.address?.city;                // undefined, no error
user.orders?.[0]?.total;           // 500
user.orders?.at(-1)?.total;        // 500
user.greet?.();                    // 'Hi'
user.leave?.();                    // undefined, nothing is called

user.address?.city ?? 'unknown';   // with a default value

const key = 'name';
user?.[key];                       // calculated key`,
    },
  ],
  examples: [
    {
      title: 'Data with gaps',
      level: 'beginner',
      language: 'javascript',
      filename: 'gaps.js',
      code: `const users = [
  { name: 'Asha', address: { city: 'Pune' } },
  { name: 'Ravi' },
  null,
];

for (const user of users) {
  console.log(user?.name, '|', user?.address?.city);
}

try {
  console.log(users[1].address.city);
} catch (error) {
  console.log(error.message);
}`,
      output: `Asha | Pune
Ravi | undefined
undefined | undefined
Cannot read properties of undefined (reading 'city')`,
      runnable: true,
      steps: [
        'Asha has everything, so the chain works like normal dots.',
        'Ravi has no address. The chain stops there and gives `undefined`.',
        'The third user is `null`. Even that causes no error.',
        'Without `?.` the same access throws a TypeError, which would stop the program.',
      ],
    },
    {
      title: 'Calls, indexes and default values',
      level: 'intermediate',
      language: 'javascript',
      filename: 'calls.js',
      code: `function save(data, options) {
  options?.onStart?.();
  const result = { ...data, saved: true };
  options?.onDone?.(result);
  return result;
}
save({ id: 1 });
save({ id: 2 }, { onDone: (r) => console.log('done', r) });

const response = { items: [], count: 0, title: '' };
console.log(response.items?.[0]?.name ?? 'no items');
console.log(response.count ?? 'none', response.count || 'none');
console.log(response.title?.length);

let calls = 0;
const expensive = () => ++calls;
const missing = null;
missing?.run(expensive());
console.log('expensive was called', calls, 'times');`,
      output: `done { id: 2, saved: true }
no items
0 none
0
expensive was called 0 times`,
      runnable: true,
      steps: [
        'Both callbacks are optional. The first call works without any options.',
        'An empty list has no first item, so the chain ends with `undefined`, and `??` gives the text.',
        'The number 0 is kept by `??` but replaced by `||`.',
        'An empty string is not null, so `?.length` continues and gives 0.',
        'If the chain stops, even the arguments are not evaluated.',
      ],
    },
    {
      title: 'Where it does not protect',
      level: 'advanced',
      language: 'javascript',
      filename: 'limits.js',
      code: `const attempt = (label, fn) => {
  try {
    console.log(label, '→', fn());
  } catch (error) {
    console.log(label, '→', error.name + ':', error.message);
  }
};

const a = { b: undefined, text: 'not a function' };
attempt('a?.b.c', () => a?.b.c);
attempt('a?.b?.c', () => a?.b?.c);
attempt('a.text?.()', () => a.text?.());
attempt('unknown?.x', () => unknown?.x);
attempt('(null?.b).c', () => (null?.b).c);
attempt('null?.b.c.d', () => null?.b.c.d);

// Too much of it hides mistakes
const order = { customer: { email: 'a@example.com' } };
const sendTo = order?.customer?.emial;       // typing mistake, no error
console.log('sending to', sendTo);

function sendInvoice(order) {
  const email = order.customer.email;        // must exist: an error is right here
  if (!email) throw new Error('Order without email');
  return 'sent to ' + email;
}
console.log(sendInvoice(order));`,
      output: `a?.b.c → TypeError: Cannot read properties of undefined (reading 'c')
a?.b?.c → undefined
a.text?.() → TypeError: a.text is not a function
unknown?.x → ReferenceError: unknown is not defined
(null?.b).c → TypeError: Cannot read properties of undefined (reading 'c')
null?.b.c.d → undefined
sending to undefined
sent to a@example.com`,
      runnable: true,
      steps: [
        'In the first line, `a` exists, so nothing is skipped. `b` is `undefined`, and `.c` fails.',
        '`?.()` only checks for null and undefined, not whether it is a function.',
        'An undeclared name is always an error.',
        'Brackets end the chain. What comes after them is no longer protected.',
        'Without brackets, the rest of the chain is skipped completely.',
        'The typing mistake `emial` remains unnoticed. For data that must exist, use normal dots, so that mistakes appear immediately. TypeScript would also report it.',
      ],
    },
  ],
  lineByLine: [
    { code: 'user?.address?.city', note: 'Each `?.` protects the value directly before it.' },
    { code: 'items?.[0]', note: 'For indexes there is a dot before the bracket.' },
    { code: 'options?.onDone?.(result)', note: 'Calls the function only if it exists.' },
    { code: '?? "unknown"', note: 'A default if the chain gives null or undefined.' },
  ],
  realWorld: [
    'Angular templates support `?.` too. Since Angular 22 it gives `undefined`, as in JavaScript. Earlier versions gave `null`, which can matter after an upgrade.',
    'Optional callbacks in component options are called with `?.()`.',
    'Error trackers often list "Cannot read properties of undefined" as the most frequent error on websites.',
  ],
  mistakes: [
    { mistake: 'Putting `?.` everywhere.', fix: 'Use it only where a value may really be missing.' },
    { mistake: 'Assuming that one `?.` protects the whole chain.', fix: 'Each part that may be missing needs its own.' },
    { mistake: 'Writing `user?.name = "Asha"`.', fix: 'Assignment is not allowed. Use `if (user) user.name = …`.' },
    { mistake: 'Calculating with the result.', fix: '`undefined * 2` is NaN. Give a default with `??`.' },
    { mistake: 'Writing `list?[0]`.', fix: 'The dot is missing. It must be `list?.[0]`.' },
  ],
  bestPractices: [
    'Decide for each field whether it is required or optional, and write that in the types.',
    'Combine it with `??` for a meaningful default.',
    'Validate data once at the edge, and then use normal dots.',
    'Let required data fail loudly.',
    'Use TypeScript in strict mode, which shows where `?.` is needed and where it is not.',
  ],
  interview: [
    { level: 'beginner', question: 'What does the ?. operator do?', answer: 'It reads a property, index or calls a function only if the value before it is not `null` or `undefined`. Otherwise the expression gives `undefined` and no error. `user?.address?.city` replaces a long chain with `&&`.' },
    { level: 'beginner', question: 'What does user?.name return if user is null?', answer: 'It returns `undefined`, not `null`. The rest of the expression is not evaluated. A default can be added with `user?.name ?? "guest"`.' },
    { level: 'intermediate', question: 'What is the difference between a?.b and a && a.b?', answer: '`a && a.b` stops at every falsy value and returns it, such as 0 or "". `a?.b` stops only at null and undefined and returns `undefined`. So `""?.length` is 0, while `"" && "".length` is "". `?.` also evaluates `a` only once.' },
    { level: 'intermediate', question: 'Can optional chaining be used for function calls?', answer: 'Yes: `options.onDone?.(result)` calls the function only if it exists. If `onDone` is something else, such as a string, a TypeError is still thrown. To protect the object as well, write `options?.onDone?.(result)`.' },
    { level: 'advanced', question: 'What does short-circuiting mean in an optional chain?', answer: 'If the value before `?.` is null or undefined, the entire rest of the chain is skipped, including further normal dots, calls and their arguments. So `null?.b.c.d()` gives `undefined` without an error. Round brackets limit the chain: `(null?.b).c` throws an error, because `.c` is applied to `undefined`.' },
    { level: 'scenario', question: 'Invoices are sent to "undefined" although the code never crashes. What could be wrong?', answer: 'A chain such as `order?.customer?.email` hides missing or misspelled data, and the result is inserted into a text. Required data should not be read with `?.`. Check it early and throw a clear error or stop the sending. Find out why it is missing: a changed API field, an old record, a typing mistake. Types, validation and a database rule prevent it from happening again.' },
    { level: 'production', question: 'How do you deal with optional fields consistently across a project?', answer: 'Model them in TypeScript with strict null checks, and describe in the API contract which fields may be missing or null. Validate responses at the edge and fill in defaults there, so that inner code works with complete data. Use the ESLint rule `no-unnecessary-condition`, which finds superfluous `?.`. Record how often optional data is missing, because a sudden increase points to a fault.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Profile', task: 'Print name, city and first order for five users with different gaps.', expected: 'No error occurs, and a suitable text appears for each gap.' },
    { level: 'intermediate', title: 'Rewrite', task: 'Replace ten old conditions with `&&` by `?.` and `??`, and mark where the meaning changes.', expected: 'At least one case with 0 or an empty string is explained.' },
    { level: 'advanced', title: 'get function', task: 'Write `get(obj, "a.b[0].c", fallback)` without a library.', expected: 'It treats null like `?.` does and never reads inherited keys.' },
  ],
  quiz: [
    { question: 'Which values stop an optional chain?', options: ['All falsy values', 'null and undefined', 'Only undefined', '0 and ""'], answer: 1, explanation: '0, "" and false are normal values for ?.' },
    { question: 'How do you read the first item of a list that may be missing?', options: ['list?[0]', 'list?.[0]', 'list.?[0]', 'list[?0]'], answer: 1, explanation: 'The operator is always written ?. and then followed by the bracket.' },
    { question: 'What does ""?.length give?', options: ['undefined', '0', 'null', 'An error'], answer: 1, explanation: 'An empty string is neither null nor undefined, so its length is read.' },
  ],
  diagrams: [],
};
