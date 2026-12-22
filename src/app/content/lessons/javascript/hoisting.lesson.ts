import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'javascript',
  topicId: 'hoisting',
  title: 'Hoisting',
  level: 'intermediate',
  minutes: 25,
  summary: 'Why some names can be used before their line: how the engine prepares declarations, and the differences between function, var, let, const and class.',

  definition: [
    'Hoisting means that declarations are known from the start of their scope, before the code runs line by line.',
    'How usable a name is at that point depends on its kind. Functions work fully, `var` gives `undefined`, and `let`, `const` and `class` throw an error.',
  ],
  why: [
    'Hoisting explains results that otherwise look mysterious, such as `undefined` instead of an error.',
    'Function hoisting is also useful: you can put the main steps at the top of a file and the helper functions below.',
  ],
  internals: [
    'Nothing is really moved. Before running a scope, the engine goes through it and registers all declarations in the environment.',
    'A function declaration is registered together with its body. A `var` is registered with the value `undefined`. `let`, `const` and `class` are registered without a value and are locked until their line is reached.',
    'Only the declaration is prepared, never the assignment. `var x = 5` is therefore `undefined` until its line.',
    'If a function and a `var` have the same name, the name starts as the function. A `var` without a value does not change that.',
    'Function declarations inside blocks follow complicated rules in sloppy mode. In strict mode they belong to the block.',
    '`import` statements are also hoisted: the imported modules run before the first line of the file.',
  ],
  syntax: [
    {
      title: 'Before the declaration',
      level: 'beginner',
      language: 'javascript',
      code: `sayHi();                    // works
function sayHi() { }

console.log(a);             // undefined
var a = 1;

// console.log(b);          // ReferenceError: cannot access before initialization
let b = 2;

// new User();              // ReferenceError
class User { }

// greet();                 // ReferenceError, because of const
const greet = () => { };`,
    },
  ],
  examples: [
    {
      title: 'Functions and var',
      level: 'beginner',
      language: 'javascript',
      filename: 'basic.js',
      code: `console.log(add(2, 3));
console.log(total);

function add(a, b) {
  return a + b;
}
var total = 10;
console.log(total);

try {
  subtract(5, 3);
} catch (error) {
  console.log(error.message);
}
var subtract = function (a, b) {
  return a - b;
};
console.log(subtract(5, 3));`,
      output: `5
undefined
10
subtract is not a function
2`,
      runnable: true,
      steps: [
        'The function declaration is complete before the first line runs.',
        '`total` is known but has no value yet.',
        '`subtract` is a `var`, so it is `undefined` at first. Calling `undefined` gives "is not a function".',
        'After the assignment it works.',
      ],
    },
    {
      title: 'The temporal dead zone',
      level: 'intermediate',
      language: 'javascript',
      filename: 'tdz.js',
      code: `const attempts = {
  let: () => { value; let value = 1; },
  const: () => { limit; const limit = 1; },
  class: () => { new Course(); class Course {} },
  unknown: () => { nothing; },
};

for (const [kind, attempt] of Object.entries(attempts)) {
  try {
    attempt();
  } catch (error) {
    console.log(kind.padEnd(8), error.name + ':', error.message);
  }
}

// The time counts, not the position in the text
function later() {
  return price;
}
const price = 499;
console.log(later());`,
      output: `let      ReferenceError: Cannot access 'value' before initialization
const    ReferenceError: Cannot access 'limit' before initialization
class    ReferenceError: Cannot access 'Course' before initialization
unknown  ReferenceError: nothing is not defined
499`,
      runnable: true,
      steps: [
        'For the first three, the engine knows the name but refuses access.',
        'The fourth message is different, because this name was never declared.',
        'These two messages help you in practice: "before initialization" means wrong order, and "not defined" means a missing declaration or a typing mistake.',
        'In `later`, `price` stands in the text before its declaration, but it is used only after it. That is fine.',
      ],
    },
    {
      title: 'Same names and inner scopes',
      level: 'advanced',
      language: 'javascript',
      filename: 'puzzle.js',
      code: `console.log(typeof thing);
var thing = 'text';
function thing() {}
console.log(typeof thing);

const course = 'CSS';
function show() {
  try {
    console.log(course);
  } catch (error) {
    console.log(error.message);
  }
  const course = 'HTML';
  return course;
}
console.log(show());

var level = 'outer';
(function () {
  console.log(level);
  var level = 'inner';
  console.log(level);
})();`,
      output: `function
string
Cannot access 'course' before initialization
HTML
undefined
inner`,
      runnable: true,
      steps: [
        'Both `var thing` and `function thing` are registered. The function provides the first value.',
        'When the assignment runs, the name becomes a string.',
        'In `show`, the inner `course` hides the outer one for the entire function, even before its line. So the outer "CSS" is not found.',
        'The same happens with `var`, but without an error: the inner `level` is `undefined`.',
        'This proves that declarations are registered before the code runs.',
      ],
    },
  ],
  lineByLine: [
    { code: 'function sayHi() { }', note: 'Can be used in its entire scope.' },
    { code: 'var total = 10;', note: 'The declaration is prepared, and the value comes only here.' },
    { code: "Cannot access 'value' before initialization", note: 'The message for the temporal dead zone.' },
    { code: 'nothing is not defined', note: 'No declaration with this name exists.' },
  ],
  realWorld: [
    'Many teams write the main function at the top and the helpers below. This works with declarations, but not with `const` arrows that are called immediately.',
    'Circular imports produce "Cannot access before initialization" when a module uses another one that is not finished.',
    'Interviewers like questions on this topic, because they show whether you understand the two phases of execution.',
  ],
  mistakes: [
    { mistake: 'Saying that code is moved to the top.', fix: 'It is only a picture. The names are registered before the scope runs.' },
    { mistake: 'Believing that `let` and `const` are not hoisted.', fix: 'They are known but locked. Otherwise the outer variable would be used.' },
    { mistake: 'Calling a function in a `const` before its line.', fix: 'Move the call, or use a declaration.' },
    { mistake: 'Declaring a function inside an `if` in old code.', fix: 'Assign it to a variable instead.' },
    { mistake: 'Relying on `var` being `undefined`.', fix: 'Use `let` and give it a value on purpose.' },
  ],
  bestPractices: [
    'Declare variables before you use them.',
    'Use hoisting only for functions, to improve the reading order.',
    'Do not use `var`.',
    'Avoid circular imports.',
    'Enable the ESLint rule `no-use-before-define` with an exception for functions.',
  ],
  interview: [
    { level: 'beginner', question: 'What is hoisting?', answer: 'Declarations are registered before the code of a scope runs, so the names are known from the beginning. Function declarations can be called at once, `var` variables are `undefined`, and `let`, `const` and classes throw an error until their line.' },
    { level: 'beginner', question: 'Why can you call a function before it is written in the file?', answer: 'A function declaration is stored with its body before the first line runs. This does not apply to function expressions or arrow functions in variables, because only the variable is prepared there, not its value.' },
    { level: 'intermediate', question: 'Are let and const hoisted?', answer: 'Yes, but without a value. Their names exist from the start of the block and cannot be used until their line has run. You can prove it: if an outer variable has the same name, access before the line throws an error instead of using the outer one.' },
    { level: 'intermediate', question: 'What is the difference between "is not defined" and "Cannot access before initialization"?', answer: 'The first means that no such name exists in any scope, often because of a typing mistake or a missing import. The second means that the name is declared in this scope, but its line has not run yet. Then the order must be changed, or a circular import must be removed.' },
    { level: 'advanced', question: 'What happens if a var and a function declaration share a name?', answer: 'Both register the same name. The function declaration sets its value before execution, and a `var` without an assignment leaves it. So `typeof` gives "function" at the top. When the line `var x = …` runs, the value is replaced. With `let` or `const` the double declaration would be a syntax error.' },
    { level: 'scenario', question: 'After a refactoring, the app crashes with "Cannot access \'UserService\' before initialization". What do you check?', answer: 'Probably two modules import each other, and one uses the class while it is loading, for example in `extends`, a decorator or a constant. Look at the first file in the stack trace, and find the circle with a tool such as `madge --circular`. Move the shared part into a third module, or use it later inside a function. Barrel files named `index.ts` are a frequent cause.' },
    { level: 'production', question: 'Which rules would you set so that hoisting never causes bugs in a project?', answer: 'Use ESLint with `no-var`, `no-use-before-define` (functions allowed), `block-scoped-var` and a check for circular imports. Use ES modules and TypeScript, which reports use before assignment in many cases. Keep modules free of side effects while loading, so that the order of imports has no meaning. Run these checks in CI, because such errors sometimes appear only in the bundled version.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Predict', task: 'Write eight snippets that use names before their declaration, and predict the result.', expected: 'A table with prediction, result and reason.' },
    { level: 'intermediate', title: 'Prove it', task: 'Show with one example that `let` is hoisted.', expected: 'An outer variable with the same name is involved.' },
    { level: 'advanced', title: 'Circular import', task: 'Create two modules that import each other and cause the error, then solve it.', expected: 'Two different solutions, with an explanation of the loading order.' },
  ],
  quiz: [
    { question: 'What does "console.log(x); var x = 5;" print?', options: ['5', 'undefined', 'ReferenceError', 'null'], answer: 1, explanation: 'The declaration is prepared, but the assignment happens later.' },
    { question: 'Which can be used before its line without problems?', options: ['const f = () => {}', 'let x', 'function f() {}', 'class A {}'], answer: 2, explanation: 'Only function declarations are complete from the start.' },
    { question: 'What does "Cannot access \'x\' before initialization" tell you?', options: ['x is not declared', 'x is declared later in this scope', 'x is null', 'x is a constant'], answer: 1, explanation: 'The name exists but is still in its temporal dead zone.' },
  ],
  diagrams: ['js-execution-context'],
};
