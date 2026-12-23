import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'javascript',
  topicId: 'variables',
  title: 'Variables: var, let, const',
  level: 'beginner',
  minutes: 30,
  summary: 'Storing values with const and let, why var causes surprises, and what the temporal dead zone protects you from.',

  definition: [
    'A variable is a name for a value. You declare it once and can then use the name.',
    '`const` creates a name that cannot be assigned again. `let` creates one that can. `var` is the old form with different rules.',
  ],
  why: [
    'Names make code readable: `totalPrice` says more than `1497`.',
    '`let` and `const` were added in 2015 because `var` led to many mistakes: it ignores blocks and can be declared twice without a warning.',
  ],
  internals: [
    '`let` and `const` belong to the block, the nearest pair of braces. `var` belongs to the whole function and ignores blocks such as `if` and `for`.',
    'When a block starts, the engine already knows all its declarations. A `var` begins with `undefined`. A `let` or `const` exists but cannot be used until its line has run. The time before that is called the temporal dead zone (TDZ), and access throws a `ReferenceError`.',
    '`const` protects the name, not the value. An object in a `const` can still be changed. `Object.freeze()` also protects the top level of the object.',
    'In a `for` loop, `let` creates a new variable for every round. With `var`, all rounds share one, which is a classic source of bugs in callbacks.',
    'At the top level of a classic script, `var` creates a property of `window`. `let` and `const` do not. In a module, all of them are private to the file.',
  ],
  syntax: [
    {
      title: 'Declaring variables',
      level: 'beginner',
      language: 'javascript',
      code: `const taxRate = 0.18;        // must have a value, cannot be assigned again
let count = 0;               // can change
count = count + 1;

let address;                 // without a value: undefined
const { name, age } = { name: 'Asha', age: 21 };   // several at once

// Names: letters, digits, $ and _; not starting with a digit
const firstName = 'Ravi';    // camelCase is the convention
const MAX_RETRIES = 3;       // capitals for fixed settings`,
    },
  ],
  examples: [
    {
      title: 'const and let',
      level: 'beginner',
      language: 'javascript',
      filename: 'cart.js',
      code: `const price = 250;
let quantity = 1;

quantity = 3;
console.log('Total:', price * quantity);

try {
  price = 300;
} catch (error) {
  console.log(error.message);
}

const cart = ['pen'];
cart.push('book');
console.log(cart);`,
      output: `Total: 750
Assignment to constant variable.
[ 'pen', 'book' ]`,
      runnable: true,
      steps: [
        '`quantity` may change, so it uses `let`.',
        'A new value for `price` is refused with a `TypeError`.',
        'The array in `cart` can still be changed. Only `cart = …` would be an error.',
        'Start with `const`, and change to `let` only if you need to assign again.',
      ],
    },
    {
      title: 'Block scope and function scope',
      level: 'intermediate',
      language: 'javascript',
      filename: 'scope.js',
      code: `function test() {
  if (true) {
    var a = 'var';
    let b = 'let';
  }
  console.log('a:', a);
  console.log('b:', typeof b);
}
test();

function early() {
  console.log('x:', x);
  var x = 1;
  try {
    console.log(y);
  } catch (error) {
    console.log(error.name, '-', error.message);
  }
  let y = 2;
}
early();`,
      output: `a: var
b: undefined
x: undefined
ReferenceError - Cannot access 'y' before initialization`,
      runnable: true,
      steps: [
        '`var a` belongs to the function, so it is visible after the `if` block.',
        '`let b` ends with the block. Outside, no variable with that name exists.',
        '`x` is declared at the start of the function but has no value yet. Reading it gives `undefined`, which hides the mistake.',
        '`y` is in the temporal dead zone. The error shows the mistake clearly.',
      ],
    },
    {
      title: 'The loop trap with var',
      level: 'advanced',
      language: 'javascript',
      filename: 'loop.js',
      code: `const withVar = [];
for (var i = 0; i < 3; i++) {
  withVar.push(() => i);
}

const withLet = [];
for (let j = 0; j < 3; j++) {
  withLet.push(() => j);
}

console.log('var:', withVar.map((f) => f()));
console.log('let:', withLet.map((f) => f()));
console.log('i after the loop:', i);

const settings = Object.freeze({ theme: 'dark', sizes: [1, 2] });
settings.theme = 'light';
settings.sizes.push(3);
console.log(settings);`,
      output: `var: [ 3, 3, 3 ]
let: [ 0, 1, 2 ]
i after the loop: 3
{ theme: 'dark', sizes: [ 1, 2, 3 ] }`,
      runnable: true,
      steps: [
        'With `var`, there is only one `i`. The functions are called after the loop, when `i` is 3.',
        'With `let`, each round has its own `j`, and each function remembers its own.',
        '`i` is still visible after the loop, which is rarely wanted.',
        '`Object.freeze` ignores the change of `theme`. In strict mode, it would throw an error.',
        'It protects only the first level: the inner array can still be changed.',
      ],
    },
  ],
  lineByLine: [
    { code: 'const price = 250;', note: 'A `const` needs a value in the same statement.' },
    { code: 'let address;', note: 'The value is `undefined` until you assign one.' },
    { code: 'for (let j = 0; …)', note: 'A new `j` for each round.' },
    { code: 'typeof b', note: 'Gives "undefined" for an unknown name, but still throws in the temporal dead zone.' },
  ],
  realWorld: [
    'Most modern code consists of more than 90 percent `const`. A `let` tells the reader that the value will change.',
    'ESLint rules such as `prefer-const` and `no-var` are part of nearly every project setup.',
    'You will meet `var` in older projects and in some compiled output, so you must be able to read it.',
  ],
  mistakes: [
    { mistake: 'Believing that `const` makes an object unchangeable.', fix: 'It only protects the name. Use `Object.freeze` or copies.' },
    { mistake: 'Forgetting the declaration, as in `count = 1`.', fix: 'Without strict mode this creates a global variable. Use modules and ESLint.' },
    { mistake: 'Using `var` out of habit.', fix: 'Use `const` and `let`.' },
    { mistake: 'Declaring all variables at the top of a function.', fix: 'Declare them where they are first needed.' },
    { mistake: 'Short names such as `x1` or `data2`.', fix: 'Say what the value means.' },
  ],
  bestPractices: [
    '`const` first, `let` when needed, `var` never.',
    'Keep the scope as small as possible.',
    'One declaration per line.',
    'Do not use the same variable for different purposes.',
    'Begin yes-or-no names with is, has or can: `isActive`.',
  ],
  interview: [
    { level: 'beginner', question: 'How do var, let and const differ in scope, hoisting and reassignment?', answer: '`var` belongs to the function, can be declared twice and starts as `undefined`. `let` and `const` belong to the block, cannot be declared twice in it and cannot be used before their line. `let` can be assigned again and `const` cannot.' },
    { level: 'beginner', question: 'Can you change an object that is declared with const?', answer: 'Yes. `const` only prevents assigning a new value to the name. Properties can still be added, changed or deleted. To prevent that, use `Object.freeze()`, which protects only the first level, or work with copies.' },
    { level: 'intermediate', question: 'What is the temporal dead zone?', answer: 'It is the time from the start of a block until the line where a `let` or `const` is declared. The name is already reserved, but using it throws a `ReferenceError`. It prevents you from working with a variable that has no value yet, which `var` would allow.' },
    { level: 'intermediate', question: 'What does a loop with var and setTimeout print, and why?', answer: '`for (var i = 0; i < 3; i++) setTimeout(() => console.log(i))` prints 3 three times. All callbacks share one variable and run after the loop has ended. With `let`, each round has its own variable, and the output is 0, 1, 2.' },
    { level: 'advanced', question: 'Why does typeof sometimes throw a ReferenceError?', answer: '`typeof` is safe for names that were never declared and returns "undefined". But if a `let` or `const` with that name exists further down in the same block, the name is in the temporal dead zone, and even `typeof` throws. The same is true for classes.' },
    { level: 'scenario', question: 'Two old scripts on a page overwrite each other\'s variable "config". How do you solve this?', answer: 'Classic scripts share one global scope, and `var config` in both means the same property of `window`. Convert them to ES modules, where each file has its own scope, and export only what others need. If that is not yet possible, put each script in a function or a block with `const`. A bundler also isolates the files.' },
    { level: 'production', question: 'How would you remove var from a large old code base safely?', answer: 'Use ESLint with `no-var` and `prefer-const` and its automatic fix, directory by directory. Review places where the fix is refused: variables used outside their block, used before declaration or declared twice. Those often hide real mistakes. Check loops with callbacks, because their behaviour changes. Run the tests for each step and keep the rule active in CI.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Choose the keyword', task: 'Write a small shopping list program and decide for each variable between `const` and `let`.', expected: 'No `let` is used for a value that never changes.' },
    { level: 'intermediate', title: 'Predict the output', task: 'Write five snippets on scope and dead zone, predict the result and run them.', expected: 'You can explain every difference from your prediction.' },
    { level: 'advanced', title: 'Deep freeze', task: 'Write `deepFreeze(object)` that also protects nested objects and arrays.', expected: 'It also works for an object that refers to itself.' },
  ],
  quiz: [
    { question: 'What does "const list = [1]; list.push(2)" do?', options: ['Throws an error', 'Changes the array to [1, 2]', 'Creates a new array', 'Nothing'], answer: 1, explanation: 'The name still refers to the same array, whose content may change.' },
    { question: 'Where is a variable declared with let visible?', options: ['In the whole file', 'In the whole function', 'In its block', 'Everywhere'], answer: 2, explanation: 'let and const are block-scoped.' },
    { question: 'What happens if you read a let variable before its declaration?', options: ['undefined', 'null', 'ReferenceError', '0'], answer: 2, explanation: 'It is in the temporal dead zone.' },
  ],
  diagrams: [],
};
