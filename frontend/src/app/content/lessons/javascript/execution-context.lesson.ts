import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'javascript',
  topicId: 'execution-context',
  title: 'Execution Context',
  level: 'advanced',
  minutes: 30,
  summary: 'What the engine prepares before it runs your code: the variables, the outer scope and this, for the program and for every function call.',

  definition: [
    'An execution context is the working environment in which a piece of code runs. It contains the variables, the link to the outer scope, and the value of `this`.',
    'There is one for the program or module, and a new one for each function call.',
  ],
  why: [
    'Hoisting, closures, `this` and recursion seem to be separate topics. With the idea of the execution context, they follow from one model.',
    'It also explains why each call has its own variables, even if the same function is running several times.',
  ],
  internals: [
    'Each context has two phases. In the creation phase the engine registers all declarations: functions completely, `var` with `undefined`, and `let`, `const` and `class` without a value. In the execution phase the code runs line by line.',
    'The variables are kept in environment records. The "variable environment" holds `var` and functions, and the "lexical environment" holds `let` and `const`. Each block creates a new lexical environment, but no new context.',
    'The link to the outer environment is the one stored in the function when it was created. This is why scope depends on where code is written.',
    '`this` is set for each call, except in arrow functions, which have none and look outwards.',
    'Contexts are placed on the call stack. The top one is running. When a function ends, its context is removed. Its environment stays in memory if a closure still needs it.',
    'An `async` function or a generator can be paused. Its context is taken off the stack, kept, and later put back.',
  ],
  syntax: [
    {
      title: 'One call, seen by the engine',
      level: 'beginner',
      language: 'javascript',
      code: `const app = 'Academy';

function enrol(name) {
  var status = 'new';
  const fee = 499;
  function label() { return name + ' ' + fee; }
  return label();
}
enrol('Asha');

// Creation phase of enrol('Asha'):
//   name   → 'Asha'          (argument)
//   label  → the function
//   status → undefined       (var)
//   fee    → no value yet    (temporal dead zone)
//   outer  → module scope with app and enrol
//   this   → undefined in strict mode
// Execution phase: status = 'new', fee = 499, call label()`,
    },
  ],
  examples: [
    {
      title: 'Both phases made visible',
      level: 'beginner',
      language: 'javascript',
      filename: 'phases.js',
      code: `function show(value) {
  console.log('start:', value, typeof helper, status);
  var status = 'ready';
  function helper() {}
  console.log('end:', status);
}
show(1);

// Each call has its own context
function countdown(n) {
  const label = 'call ' + n;
  if (n > 1) countdown(n - 1);
  console.log(label);
}
countdown(3);`,
      output: `start: 1 function undefined
end: ready
call 1
call 2
call 3`,
      runnable: true,
      steps: [
        'At the start, the argument and the function are ready, and `status` is `undefined`.',
        'The assignment happens only when its line is reached.',
        '`countdown` is active three times at once. Each call has its own `n` and `label`.',
        'The innermost call ends first, so the output runs from 1 to 3.',
      ],
    },
    {
      title: 'Outer link and this are independent',
      level: 'intermediate',
      language: 'javascript',
      filename: 'links.js',
      code: `'use strict';
const place = 'module';

function where() {
  return place + ' / ' + (this?.name ?? 'no this');
}

function caller() {
  const place = 'caller';
  return where();
}

const object = { name: 'object', where };

console.log(where());
console.log(caller());
console.log(object.where());

const arrowHost = {
  name: 'host',
  run() {
    const arrow = () => this.name;
    return arrow.call({ name: 'other' });
  },
};
console.log(arrowHost.run());`,
      output: `module / no this
module / no this
module / object
host`,
      runnable: true,
      steps: [
        '`where` always sees the `place` of the module, because it was written there.',
        'The variable `place` in `caller` plays no role, although `where` is called from there.',
        '`this`, on the other hand, depends on the call: only the method call gives an object.',
        'The arrow function has no `this` in its context. It uses that of `run`, and `call` changes nothing.',
        'Variables: where it was written. `this`: how it was called.',
      ],
    },
    {
      title: 'Contexts that pause',
      level: 'advanced',
      language: 'javascript',
      filename: 'paused.mjs',
      code: `const log = [];

async function load(name, steps) {
  let done = 0;                        // belongs to this call alone
  while (done < steps) {
    log.push(\`\${name} step \${++done}\`);
    await null;                        // context leaves the stack and is kept
  }
  return name + ' finished';
}

const a = load('A', 2);
const b = load('B', 2);
log.push('main continues');
console.log(await Promise.all([a, b]));
console.log(log.join(' | '));

function* numbers() {
  const started = 'state is kept';
  yield 1;
  yield started;
}
const iterator = numbers();
console.log(iterator.next().value, iterator.next().value, iterator.next().done);

// The environment survives because closures use it
function makeCounter() {
  let count = 0;
  return { up: () => ++count, read: () => count };
}
const first = makeCounter(), second = makeCounter();
first.up(); first.up(); second.up();
console.log(first.read(), second.read());`,
      output: `[ 'A finished', 'B finished' ]
A step 1 | B step 1 | main continues | A step 2 | B step 2
1 state is kept true
2 1`,
      runnable: true,
      steps: [
        'Each call of `load` has its own context with its own `done`.',
        'At `await`, the context is taken off the stack, and the main program continues.',
        'Later it is put back and goes on with the same variables.',
        'Generators work in the same way, but the caller decides when they continue.',
        'With the counters, the context has long ended, but its environment lives on, once per call.',
      ],
    },
  ],
  lineByLine: [
    { code: 'typeof helper', note: 'Already "function" at the start, because functions are registered completely.' },
    { code: 'this?.name', note: '`this` is `undefined` in a plain call in strict mode.' },
    { code: 'await null;', note: 'Pauses the function, even if the value is ready.' },
    { code: 'yield 1;', note: 'Pauses a generator and gives a value out.' },
  ],
  realWorld: [
    'The debugger shows the contexts as the call stack, and for the chosen one its Local, Block, Closure and Global variables.',
    'Zone.js and `AsyncLocalStorage` extend the idea: they keep additional information across asynchronous steps.',
    '`eval` can create declarations in the current context, which prevents optimisation. This is one more reason to avoid it.',
  ],
  mistakes: [
    { mistake: 'Confusing scope and context.', fix: 'Scope is where names are visible. The context is the whole environment of one running call.' },
    { mistake: 'Believing that a block creates an execution context.', fix: 'It only creates a new lexical environment in the current one.' },
    { mistake: 'Expecting a function to see variables of its caller.', fix: 'The outer link leads to the place where it was written.' },
    { mistake: 'Believing that all variables disappear at the end of a function.', fix: 'Closures keep the environment alive.' },
    { mistake: 'Learning the terms by heart only.', fix: 'Follow a small program step by step in the debugger.' },
  ],
  bestPractices: [
    'Keep functions short, so that few variables are active at once.',
    'Declare variables at the place of use.',
    'Avoid `eval` and `with`.',
    'Use strict mode or modules.',
    'Explain surprising behaviour with the two phases.',
  ],
  interview: [
    { level: 'beginner', question: 'What is an execution context?', answer: 'It is the environment in which code runs. It contains the local variables and parameters, the link to the outer scope and the value of `this`. A global or module context is created at the start, and one more for each function call.' },
    { level: 'beginner', question: 'What happens when a function is called?', answer: 'The engine creates a new execution context, sets the parameters, registers the declarations, determines `this`, and puts the context on the call stack. Then the body runs. With `return` or at the end, the context is removed, and the caller continues.' },
    { level: 'intermediate', question: 'What are the creation and execution phases?', answer: 'In the creation phase all declarations are registered: functions with their body, `var` with `undefined`, and `let` and `const` without a value. In the execution phase the statements run one after another, and assignments take place. Hoisting and the temporal dead zone are results of this division.' },
    { level: 'intermediate', question: 'What is the difference between scope and execution context?', answer: 'Scope is a property of the source text: it says where a name is visible and is fixed when writing. An execution context is created while running, for each call, and contains the actual values and `this`. One function has one scope but can have many contexts at the same time, for example in recursion.' },
    { level: 'advanced', question: 'What is the difference between the lexical and the variable environment?', answer: 'Both belong to a context and store names. `var` declarations go into the variable environment of the function. `let`, `const` and classes go into the lexical environment, which is renewed for each block and each round of a `for` loop. At the start of a function both usually are the same. This explains why `var` ignores blocks.' },
    { level: 'scenario', question: 'In the debugger a variable shows "value unavailable" or "optimized away" at a breakpoint. What does this mean?', answer: 'The engine keeps only those variables in an environment that the code or a closure still needs. A variable that is not used in the current function is not available there. Refer to it in the function while debugging, or place the breakpoint where it is used. In minified code, names may also be changed or removed, so source maps are necessary.' },
    { level: 'production', question: 'How do you carry a request id through all asynchronous calls on a Node.js server?', answer: 'Local variables are lost in other functions, and module variables are shared by all requests. Pass the id as an argument or use `AsyncLocalStorage`: start each request in `storage.run({ id }, next)`, and read it in the logger with `getStore()`. Node keeps the value across `await`, timers and most callbacks. Take the id from an incoming header only after checking it, and test with parallel requests that ids never mix.' },
  ],
  assignments: [
    { level: 'beginner', title: 'On paper', task: 'Write down both phases for a function with one parameter, `var`, `const` and an inner function.', expected: 'Compared with the Scope panel in the debugger.' },
    { level: 'intermediate', title: 'Follow recursion', task: 'Draw all contexts for `factorial(4)` at the deepest point.', expected: 'Each has its own `n`, and the order of the results is shown.' },
    { level: 'advanced', title: 'Request context', task: 'Build a small Node.js server whose logs carry a request id through three async functions.', expected: 'With 50 parallel requests, each line has the right id.' },
  ],
  quiz: [
    { question: 'When is a new execution context created?', options: ['For each block', 'For each function call', 'For each variable', 'For each line'], answer: 1, explanation: 'Blocks only get a new lexical environment.' },
    { question: 'What value does a var have after the creation phase?', options: ['null', 'undefined', 'Its final value', 'It does not exist'], answer: 1, explanation: 'The assignment follows in the execution phase.' },
    { question: 'What determines the outer environment of a function?', options: ['The caller', 'The place where it is written', 'this', 'The call stack'], answer: 1, explanation: 'The link is stored when the function is created.' },
  ],
  diagrams: ['js-event-loop', 'js-execution-context'],
};
