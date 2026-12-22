import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'javascript',
  topicId: 'scope',
  title: 'Scope',
  level: 'intermediate',
  minutes: 25,
  summary: 'Where a variable can be used: global, module, function and block scope, how names are looked up, and what shadowing means.',

  definition: [
    'Scope is the part of a program in which a name can be used. Outside it, the name does not exist.',
    'JavaScript has lexical scope: the place where code is written decides which variables it can see, not the place from which it is called.',
  ],
  why: [
    'Without scope, all names in a program would have to be different. With it, two functions can each have their own `i` or `result`.',
    'A small scope protects data. What cannot be reached cannot be changed by accident.',
  ],
  internals: [
    'There are four main levels: global scope, module scope (one per file), function scope and block scope.',
    'Each function call and each block with `let` or `const` creates an environment, a table of names and values with a link to the outer one.',
    'To find a name, the engine looks in the innermost environment and then follows the links outwards. This is the scope chain. If the name is not found in the global scope either, a `ReferenceError` is thrown.',
    'A name in an inner scope hides the same name further out. This is called shadowing.',
    'Functions keep the link to the environment in which they were created, even after the outer function has ended. That is the basis of closures.',
    'In classic scripts, `let` and `const` at the top are global but not properties of `window`. `var` and function declarations are.',
  ],
  syntax: [
    {
      title: 'The levels',
      level: 'beginner',
      language: 'javascript',
      code: `const app = 'Academy';            // module scope (or global in a classic script)

function enrol(course) {          // course: function scope
  const fee = 499;                // function scope

  if (fee > 100) {
    const discount = 50;          // block scope
    console.log(app, course, fee, discount);   // all visible here
  }
  // discount does not exist here
}

{                                 // a block on its own
  const temporary = 1;
}

for (const x of [1, 2]) { }       // x exists only in the loop`,
    },
  ],
  examples: [
    {
      title: 'Inside and outside',
      level: 'beginner',
      language: 'javascript',
      filename: 'levels.js',
      code: `const outer = 'outer';

function show() {
  const inner = 'inner';
  if (true) {
    const block = 'block';
    console.log(outer, inner, block);
  }
  console.log(typeof block);
}

show();
console.log(typeof inner);
try {
  console.log(inner);
} catch (error) {
  console.log(error.message);
}`,
      output: `outer inner block
undefined
undefined
inner is not defined`,
      runnable: true,
      steps: [
        'Inner code can see all names further out.',
        'It does not work the other way round: `block` is unknown after the `if`, and `inner` is unknown outside the function.',
        '`typeof` reports "undefined" for unknown names without an error.',
        'Simply reading an unknown name throws a `ReferenceError`.',
      ],
    },
    {
      title: 'Shadowing and lexical lookup',
      level: 'intermediate',
      language: 'javascript',
      filename: 'lexical.js',
      code: `const language = 'English';

function print() {
  console.log('print sees:', language);
}

function translate() {
  const language = 'Hindi';       // hides the outer name
  console.log('translate sees:', language);
  print();
}

translate();

let total = 0;
function add(amount) {
  let total = 0;                  // mistake: a new variable
  total += amount;
}
add(100);
console.log('total:', total);`,
      output: `translate sees: Hindi
print sees: English
total: 0`,
      runnable: true,
      steps: [
        'In `translate`, the inner `language` hides the outer one.',
        '`print` is called from `translate` but was written outside. It therefore sees the outer name.',
        'The place of the definition counts, not the place of the call.',
        'In `add`, the word `let` creates a new variable by mistake. The outer `total` stays 0. The ESLint rule `no-shadow` warns about this.',
      ],
    },
    {
      title: 'A model of the scope chain',
      level: 'advanced',
      language: 'javascript',
      filename: 'chain.js',
      code: `class Environment {
  constructor(outer = null) {
    this.names = new Map();
    this.outer = outer;
  }
  declare(name, value) {
    if (this.names.has(name)) throw new SyntaxError(\`\${name} has already been declared\`);
    this.names.set(name, value);
  }
  find(name, steps = 0) {
    if (this.names.has(name)) return { value: this.names.get(name), steps };
    if (!this.outer) throw new ReferenceError(\`\${name} is not defined\`);
    return this.outer.find(name, steps + 1);
  }
}

const globalScope = new Environment();
globalScope.declare('app', 'Academy');
const functionScope = new Environment(globalScope);
functionScope.declare('fee', 499);
const blockScope = new Environment(functionScope);
blockScope.declare('fee', 399);

console.log(blockScope.find('fee'));
console.log(functionScope.find('fee'));
console.log(blockScope.find('app'));
for (const attempt of [() => blockScope.find('user'), () => blockScope.declare('fee', 1)]) {
  try {
    attempt();
  } catch (error) {
    console.log(error.name + ':', error.message);
  }
}`,
      output: `{ value: 399, steps: 0 }
{ value: 499, steps: 0 }
{ value: 'Academy', steps: 2 }
ReferenceError: user is not defined
SyntaxError: fee has already been declared`,
      runnable: true,
      steps: [
        'Each environment has its own names and a link outwards.',
        '`fee` in the block hides `fee` in the function. Both exist side by side.',
        '`app` is found two steps further out.',
        'If the chain ends without success, the error is the one you know from JavaScript.',
        'The same name may not be declared twice in one scope.',
        'Real engines calculate these steps while parsing, so the lookup costs almost nothing.',
      ],
    },
  ],
  lineByLine: [
    { code: 'const block = …', note: 'Valid up to the closing brace of its block.' },
    { code: 'typeof inner', note: 'A safe test for whether a name exists.' },
    { code: 'return this.outer.find(name, steps + 1);', note: 'Follows the chain outwards.' },
    { code: '{ const temporary = 1; }', note: 'A block on its own limits a helper variable.' },
  ],
  realWorld: [
    'ES modules made global variables mostly unnecessary. Each file exports only what others may use.',
    'Configuration on `window`, for example for analytics scripts, is one of the few remaining uses of the global scope.',
    'The Scope panel of the debugger shows all levels with their values at a breakpoint.',
  ],
  mistakes: [
    { mistake: 'Accidental shadowing through an extra `let` or `const`.', fix: 'Use the outer variable, or choose another name.' },
    { mistake: 'Using a variable after its block has ended.', fix: 'Declare it before the block, or return the value.' },
    { mistake: 'Global variables for data exchange between files.', fix: 'Use exports and imports.' },
    { mistake: 'Assuming that a function sees the variables of its caller.', fix: 'Pass them as arguments.' },
    { mistake: 'Declaring everything at the top of the file.', fix: 'Declare where it is used.' },
  ],
  bestPractices: [
    'Give each variable the smallest possible scope.',
    'Avoid module variables that change. They behave like global state.',
    'Switch on `no-shadow` and `no-undef`, or use TypeScript.',
    'Pass data in as arguments and out as a return value.',
    'Use blocks in `case` branches.',
  ],
  interview: [
    { level: 'beginner', question: 'What types of scope exist in JavaScript?', answer: 'Global scope, module scope, function scope and block scope. `let`, `const` and classes follow blocks. `var` follows functions. Inner scopes can read the names of outer ones, but not the other way round.' },
    { level: 'beginner', question: 'What is variable shadowing?', answer: 'An inner scope declares a name that already exists further out. Inside, the inner variable is used, and the outer one is hidden but unchanged. It is allowed, but easily leads to mistakes if it was not intended.' },
    { level: 'intermediate', question: 'What does lexical scope mean?', answer: 'Which variables a function can use is decided by where it is written in the source, not by where it is called. You can therefore see it by reading the code. The opposite, dynamic scope, does not exist for variables in JavaScript, although `this` behaves in a similar way.' },
    { level: 'intermediate', question: 'What is the scope chain?', answer: 'It is the sequence of environments from the current one outwards to the global one. A name is searched along this chain, and the first match is used. If there is none, reading throws a `ReferenceError`. Each function stores the link to its outer environment when it is created.' },
    { level: 'advanced', question: 'What is the difference between module scope and global scope?', answer: 'Names at the top of an ES module are visible only in that file and must be exported. They are not properties of `globalThis`. The module is evaluated once, and all importers share it, so a module variable is effectively a singleton. In a classic script, top-level names are visible to all other scripts on the page.' },
    { level: 'scenario', question: 'On a Node.js server, users sometimes see data of other users. A module variable "currentUser" is used. Explain.', answer: 'The module is loaded once per process and shared by all requests. While one request waits for the database, another overwrites `currentUser`, and the first continues with the wrong value. Keep request data on `req`, pass it as an argument, or use `AsyncLocalStorage`. Treat it as a security incident, check the logs for affected users, and add a test with parallel requests.' },
    { level: 'production', question: 'How do you prevent global state from spreading in a large front-end application?', answer: 'Use modules only, with an ESLint rule against access to `window` outside one small file. Keep shared state in services or stores with clear methods for changes, and provide them through dependency injection, so that tests can replace them. Reset state on logout. For third-party scripts that need globals, write one adapter. In reviews, look for `let` at module level.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Mark the scopes', task: 'Mark for each variable in a 30-line program where it begins and ends to be valid.', expected: 'Checked with the Scope panel of the debugger.' },
    { level: 'intermediate', title: 'Find the shadow', task: 'Repair a function in which a total always stays 0, and explain the reason.', expected: 'The fix changes only one word.' },
    { level: 'advanced', title: 'Extend the model', task: 'Add assignment, `const` and the temporal dead zone to the scope model.', expected: 'Each rule throws the same type of error as JavaScript.' },
  ],
  quiz: [
    { question: 'Which variables can a function see?', options: ['Those of its caller', 'Those around the place where it is written', 'Only its own', 'All in the program'], answer: 1, explanation: 'This is lexical scope.' },
    { question: 'What happens when a name is found in no scope and is read?', options: ['undefined', 'null', 'ReferenceError', 'It is created'], answer: 2, explanation: 'Only typeof can be used safely with unknown names.' },
    { question: 'What does an inner "const x" do to an outer "x"?', options: ['Changes it', 'Deletes it', 'Hides it inside the inner scope', 'Causes an error'], answer: 2, explanation: 'This is shadowing. The outer variable is unchanged.' },
  ],
  diagrams: ['js-execution-context'],
};
