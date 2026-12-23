import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'javascript',
  topicId: 'call-stack',
  title: 'Call Stack',
  level: 'advanced',
  minutes: 25,
  summary: 'How JavaScript keeps track of function calls, what causes a stack overflow, and how to read a stack trace to find an error.',

  definition: [
    'The call stack is the list of functions that are running at the moment. A call puts an entry, called a frame, on top. When the function ends, its frame is removed.',
    'It works like a pile of plates: the last one placed on top is the first one taken away.',
  ],
  why: [
    'The engine must know where to continue when a function ends.',
    'When an error occurs, the stack trace shows the way that led to it. Being able to read it saves a lot of time.',
  ],
  internals: [
    'There is one stack per thread, so JavaScript runs one function at a time. As long as the stack is not empty, no event, timer or promise callback can run.',
    'The stack has a limited size, about 1 MB in Node.js by default. How many calls fit depends on the size of the frames, often around ten thousand.',
    'Recursion without an end fills the stack, and the engine throws `RangeError: Maximum call stack size exceeded`.',
    'The specification demands tail-call optimisation, but only Safari has it. Do not rely on it.',
    'The `stack` property of an error is created with the error object, not when it is thrown. Its format is not standardised but is similar in all engines.',
    'Callbacks of timers start with an empty stack. V8 stores additional information for `await`, so that traces of async functions also show the callers ("async stack traces").',
  ],
  syntax: [
    {
      title: 'A stack at its highest point',
      level: 'beginner',
      language: 'javascript',
      code: `function third()  { console.trace('here'); }   // prints the current stack
function second() { third(); }
function first()  { second(); }
first();

// Stack inside third():
//   third        ← top, running
//   second
//   first
//   (main program)

const error = new Error('Something went wrong');
error.stack;                                  // text with the calls
Error.stackTraceLimit = 20;                   // V8: show more than 10 lines`,
    },
  ],
  examples: [
    {
      title: 'The order of calls',
      level: 'beginner',
      language: 'javascript',
      filename: 'order.js',
      code: `const stack = [];

function track(name, work) {
  stack.push(name);
  console.log('push', stack.join(' > '));
  work?.();
  stack.pop();
  console.log('pop ', stack.join(' > ') || '(empty)');
}

track('order', () => {
  track('checkStock');
  track('pay', () => track('sendMail'));
});`,
      output: `push order
push order > checkStock
pop  order
push order > pay
push order > pay > sendMail
pop  order > pay
pop  order
pop  (empty)`,
      runnable: true,
      steps: [
        'The array imitates the stack.',
        '`order` stays at the bottom until all its work is done.',
        '`checkStock` is finished before `pay` starts.',
        'At the deepest point, three functions are active, but only the top one is running.',
      ],
    },
    {
      title: 'Stack overflow and two ways out',
      level: 'intermediate',
      language: 'javascript',
      filename: 'overflow.js',
      code: `function sumTo(n) {
  if (n === 0) return 0;
  return n + sumTo(n - 1);
}
console.log(sumTo(100));

try {
  sumTo(1_000_000);
} catch (error) {
  console.log(error.name + ':', error.message);
}

// 1. A loop needs only one frame
function sumLoop(n) {
  let total = 0;
  for (let i = 1; i <= n; i++) total += i;
  return total;
}
console.log(sumLoop(1_000_000));

// 2. Your own stack in an array, for trees of any depth
function countNodes(root) {
  const open = [root];
  let count = 0;
  while (open.length) {
    const node = open.pop();
    count++;
    open.push(...(node.children ?? []));
  }
  return count;
}
let deep = {};
for (let i = 1; i < 200_000; i++) deep = { children: [deep] };
console.log(countNodes(deep));`,
      output: `5050
RangeError: Maximum call stack size exceeded
500000500000
200000`,
      runnable: true,
      steps: [
        'Each call waits for the result of the next one, so all frames stay on the stack.',
        'A hundred are no problem, but a million are.',
        'The loop uses a single frame, however large `n` is.',
        'For trees, an array serves as the stack. It lies in the heap, which is much larger.',
        'Normal trees, such as a menu or the DOM, are shallow. Recursion is fine there and easier to read.',
      ],
    },
    {
      title: 'Reading a stack trace',
      level: 'advanced',
      language: 'javascript',
      filename: 'trace.mjs',
      code: `const functions = (error) =>
  error.stack
    .split('\\n')
    .map((line) => line.match(/at (async )?([\\w.]+) \\(/))
    .filter(Boolean)
    .map(([, isAsync, name]) => (isAsync ?? '') + name);

async function readUser(id) {
  await null;
  if (!id) throw new TypeError('id is missing');
}
async function loadProfile(id) {
  const user = await readUser(id);
  return user;
}
async function showPage() {
  await loadProfile();
}

try {
  await showPage();
} catch (error) {
  console.log(error.name + ':', error.message);
  console.log(functions(error));
}

function parse(text) {
  try {
    return JSON.parse(text);
  } catch (cause) {
    throw new Error('settings cannot be read', { cause });
  }
}
try {
  parse('{');
} catch (error) {
  console.log(error.message, '| cause:', error.cause.name);
  console.log(functions(error)[0]);
}

setTimeout(function later() {
  console.log(functions(new Error('x')).includes('showPage'));
});`,
      output: `TypeError: id is missing
[ 'readUser', 'async loadProfile', 'async showPage' ]
settings cannot be read | cause: SyntaxError
parse
false`,
      runnable: true,
      steps: [
        'The first line of a trace names the type and message. The next line is the place where the error was created.',
        'Below are the callers. Read downwards until you find the first line from your own code.',
        'Lines with "async" show callers that were waiting with `await`.',
        '`loadProfile` appears only because it uses `await`. With `return readUser(id)` it would be missing.',
        'With `cause`, the original error is kept when you throw a new one.',
        'A timer callback starts with an empty stack, so the place where it was set is not visible.',
      ],
    },
  ],
  lineByLine: [
    { code: "console.trace('here')", note: 'Prints the stack without an error.' },
    { code: 'if (n === 0) return 0;', note: 'The end condition of the recursion.' },
    { code: "throw new Error('…', { cause })", note: 'Connects the new error with the original one.' },
    { code: 'at async loadProfile (file:12:16)', note: 'Function, file, line and column.' },
  ],
  realWorld: [
    'Error services such as Sentry group errors by their stack trace and use source maps to show the original lines.',
    'Profilers show the stack over time as a "flame chart". Wide bars are the expensive functions.',
    'An effect in Angular that changes the signal it reads, or a setter that calls itself, can lead to endless calls.',
  ],
  mistakes: [
    { mistake: 'Recursion without a safe end.', fix: 'Write the end condition first, and make sure each call comes closer to it.' },
    { mistake: 'A setter that sets its own property: `set name(v) { this.name = v; }`.', fix: 'Use another field, such as `#name`.' },
    { mistake: 'Throwing strings: `throw "error"`.', fix: 'They have no stack. Use `new Error()`.' },
    { mistake: 'Reading only the message and not the trace.', fix: 'Look for the first line from your own code.' },
    { mistake: 'Throwing a new error without the old one.', fix: 'Pass `cause`.' },
  ],
  bestPractices: [
    'Give functions names, so that traces can be read.',
    'Use loops or your own stack for unlimited depth.',
    'Use `return await` inside `try` blocks, so that errors are caught and shown.',
    'Upload source maps to your error service and keep them private.',
    'Never show stack traces to users, because they reveal internals.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the call stack?', answer: 'It is a structure in which the engine keeps the active function calls. Each call is placed on top and removed when it ends. JavaScript has one per thread, so only one function runs at a time.' },
    { level: 'beginner', question: 'What causes "Maximum call stack size exceeded"?', answer: 'Too many calls that have not finished, nearly always recursion without a working end condition, or two functions that call each other endlessly. Very large argument lists through spread can cause it too.' },
    { level: 'intermediate', question: 'How do you read a JavaScript stack trace from the call stack?', answer: 'The first line gives the type and message. Then follow the calls, the most recent one first, with function, file, line and column. Skip lines from libraries, and look at the first line from your own code. Then follow the callers below to see where the wrong value came from.' },
    { level: 'intermediate', question: 'Why can a setTimeout callback not be caught by a try/catch around setTimeout?', answer: '`setTimeout` only registers the function and returns. When the callback runs later, the surrounding function has ended and its frame, including the `try`, is gone. The stack begins anew. Put the `try` inside the callback, or use a promise with `await`.' },
    { level: 'advanced', question: 'How can recursive functions be made safe for very deep data?', answer: 'Rewrite them as a loop with an array as the stack, which uses the heap. A trampoline, which returns functions instead of calling them, is another way, but harder to read. Raising `--stack-size` in Node can crash the process. For data from outside, set a maximum depth, so that nobody can bring the server down with deeply nested input.' },
    { level: 'scenario', question: 'Production errors show only "at t (main.js:1:48213)". What do you do?', answer: 'The code is minified. Create source maps in the build, upload them to the error service together with the release, and do not deliver them publicly. The service then shows the original files and lines. For a single case, the map can also be loaded in DevTools or read with the `source-map` tool. Make sure that map and release belong together.' },
    { level: 'production', question: 'An API receives nested JSON, and a recursive validation crashes the process. How do you secure it?', answer: 'Limit the body size at the proxy and in Express. Check the nesting depth, with a loop or a validator with a limit, and answer 400 if it is too deep. The RangeError can be caught in that request, so make sure that errors are handled and do not end the process. Add a test with 100,000 levels, and look at other recursive functions, such as deep merge and clone.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Draw the stack', task: 'Draw the stack for a program with four functions at each step.', expected: 'It agrees with the debugger when stepping through.' },
    { level: 'intermediate', title: 'How deep?', task: 'Measure how many calls fit on your stack, with small and with large functions.', expected: 'Two numbers and an explanation of the difference.' },
    { level: 'advanced', title: 'Flatten without recursion', task: 'Write a function that flattens nested arrays of any depth without recursion.', expected: 'The order is kept, and 100,000 levels work.' },
  ],
  quiz: [
    { question: 'Which principle does the call stack follow?', options: ['First in, first out', 'Last in, first out', 'Random', 'By priority'], answer: 1, explanation: 'The function called last ends first.' },
    { question: 'When can a timer callback run?', options: ['At once after the time', 'When the call stack is empty', 'Parallel to other code', 'Before promises'], answer: 1, explanation: 'Running code is never interrupted.' },
    { question: 'Where in a stack trace is the place at which the error was created?', options: ['At the top', 'At the bottom', 'In the middle', 'It is not included'], answer: 0, explanation: 'The most recent call comes first.' },
  ],
  diagrams: ['js-event-loop', 'js-execution-context'],
};
