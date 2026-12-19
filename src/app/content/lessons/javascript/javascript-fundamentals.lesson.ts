import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'javascript',
  topicId: 'javascript-fundamentals',
  title: 'JavaScript Fundamentals',
  level: 'beginner',
  minutes: 30,
  summary: 'What JavaScript is, where it runs, how to run your first program in the browser and in Node.js, and what strict mode changes.',

  definition: [
    'JavaScript is a programming language that gives web pages behaviour: it reacts to clicks, checks forms and loads data. With Node.js it also runs on servers.',
    'A program is a list of statements. A statement does something, such as `let x = 5;`. An expression produces a value, such as `2 + 3`.',
  ],
  why: [
    'It is the only programming language that all browsers run directly. Other languages must be translated to it or to WebAssembly.',
    'The same language works in the browser, on servers, in mobile apps and in build tools, so one skill is useful in many places.',
  ],
  internals: [
    'The language is defined in the ECMAScript specification, and a new edition appears every June. Engines implement it: V8 in Chrome, Edge and Node.js, SpiderMonkey in Firefox, and JavaScriptCore in Safari.',
    'An engine first parses the code and reports syntax errors before anything runs. It then creates bytecode and runs it. Parts that run often are compiled to fast machine code.',
    'The engine provides only the language. The surroundings add the rest: `document` and `alert` come from the browser, and `process` and file access from Node.js. `console` and `fetch` exist in both.',
    'Strict mode, switched on with `"use strict"`, turns silent mistakes into errors. ES modules and classes are always strict.',
    'Semicolons are inserted automatically in many places. The rule has traps: `return` followed by a line break returns `undefined`.',
  ],
  syntax: [
    {
      title: 'First statements',
      level: 'beginner',
      language: 'javascript',
      code: `// A comment for one line
/* A comment
   for several lines */

let course = 'JavaScript';        // a statement that stores a value
const lessons = 40 + 14;          // 40 + 14 is an expression

console.log(course, lessons);     // prints to the console

if (lessons > 50) {               // a block groups statements
  console.log('A long course');
}`,
    },
  ],
  examples: [
    {
      title: 'Your first program in Node.js',
      level: 'beginner',
      language: 'javascript',
      filename: 'hello.js',
      code: `const name = 'Asha';
const price = 499;
const count = 3;

console.log('Hello, ' + name + '!');
console.log('Total:', price * count);`,
      output: `Hello, Asha!
Total: 1497`,
      runnable: true,
      steps: [
        'Save the file and run `node hello.js` in a terminal.',
        'The engine runs the statements from top to bottom.',
        '`+` joins text when one side is a string.',
        '`price * count` is an expression. Its result is passed to `console.log`.',
      ],
    },
    {
      title: 'JavaScript in a web page',
      level: 'intermediate',
      language: 'html',
      filename: 'index.html',
      code: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>First script</title>
    <script>
      console.log('in the head, button exists:', document.querySelector('button') !== null);
    </script>
    <script type="module">
      const button = document.querySelector('button');
      console.log('in the module, button exists:', button !== null);
      button.addEventListener('click', () => {
        button.textContent = 'Clicked';
        console.log('clicked');
      });
      button.click();
    </script>
  </head>
  <body>
    <button type="button">Click me</button>
  </body>
</html>`,
      output: `in the head, button exists: false
in the module, button exists: true
clicked`,
      steps: [
        'The browser reads the page from top to bottom. The first script runs before the button has been read.',
        'A script with `type="module"` waits until the HTML is completely parsed. So it finds the button.',
        'For an external classic script, `<script src="app.js" defer>` has the same effect.',
        '`document` is provided by the browser. In Node.js this code would fail with "document is not defined".',
        'Open the console with F12 to see the messages.',
      ],
    },
    {
      title: 'What strict mode and automatic semicolons do',
      level: 'advanced',
      language: 'javascript',
      filename: 'strict.js',
      code: `function sloppy() {
  total = 10;                       // no declaration: creates a global variable
  return typeof globalThis.total;
}

function strict() {
  'use strict';
  try {
    amount = 10;
  } catch (error) {
    return error.name + ': ' + error.message;
  }
}

function broken() {
  return                            // a semicolon is inserted here
  { ok: true }
}

console.log(sloppy());
console.log(strict());
console.log(broken());
console.log(typeof document, typeof process);`,
      output: `number
ReferenceError: amount is not defined
undefined
undefined object`,
      runnable: true,
      steps: [
        'Without strict mode, a forgotten declaration silently creates a global variable.',
        'In strict mode, the same mistake is an error, and you find it at once.',
        'After `return`, the line break ends the statement. The object below is never reached.',
        'The last line shows the environment: Node.js has `process` but no `document`.',
        'Use ES modules and you get strict mode without writing anything.',
      ],
    },
  ],
  lineByLine: [
    { code: "console.log('Total:', price * count);", note: 'Prints several values with spaces between them.' },
    { code: '<script type="module">', note: 'Runs after parsing, is strict, and has its own scope.' },
    { code: "'use strict';", note: 'Must be the first statement in a file or function.' },
    { code: 'typeof document', note: 'Safe even if the variable does not exist. It returns "undefined".' },
  ],
  realWorld: [
    'In a MEAN application, Angular code runs in the browser and Express code in Node.js, both in JavaScript compiled from TypeScript.',
    'With server-side rendering, the same code runs in both places, so it must not use `document` or `window` without care.',
    'Build tools such as esbuild combine many files into a few and remove unused code before the browser receives them.',
  ],
  mistakes: [
    { mistake: 'Confusing Java with JavaScript.', fix: 'They are different languages. The similar name was a marketing decision in 1995.' },
    { mistake: 'A script that looks for elements before they exist.', fix: 'Use `type="module"` or `defer`.' },
    { mistake: 'Using browser objects in Node.js.', fix: 'Check which environment the code runs in.' },
    { mistake: 'Writing the returned object on a new line after `return`.', fix: 'Open the brace on the same line.' },
    { mistake: 'Ignoring red messages in the console.', fix: 'Read the first one. It names the file and line.' },
  ],
  bestPractices: [
    'Use ES modules in new projects.',
    'Let a formatter such as Prettier handle semicolons and spacing.',
    'Use ESLint to find mistakes early.',
    'Keep one purpose per file and function.',
    'Learn to use the debugger with breakpoints, not only `console.log`.',
  ],
  interview: [
    { level: 'beginner', question: 'What is JavaScript, and where does it run?', answer: 'It is a high-level, dynamically typed language. It runs in every browser, where it makes pages interactive, and outside the browser in environments such as Node.js, Deno and Bun, for example on servers. Each environment has an engine, such as V8, that executes the code.' },
    { level: 'beginner', question: 'What is the difference between a statement and an expression?', answer: 'An expression produces a value, such as `2 + 3` or `getUser()`. A statement performs an action, such as `if`, `for` or a declaration. An expression can be used as a statement, but a statement such as `if` cannot be used where a value is expected.' },
    { level: 'intermediate', question: 'What does strict mode change?', answer: 'It turns some silent mistakes into errors: assigning to undeclared variables, writing to read-only properties or using duplicate parameter names. `this` is `undefined` in plain function calls instead of the global object. ES modules and class bodies are always strict.' },
    { level: 'intermediate', question: 'What is the difference between ECMAScript and JavaScript?', answer: 'ECMAScript is the standard that describes syntax and built-in objects. JavaScript is the language that follows it. Browser features such as the DOM and `fetch`, and Node.js features such as `fs`, are not part of ECMAScript. They are provided by the environment.' },
    { level: 'advanced', question: 'Is JavaScript interpreted or compiled?', answer: 'Both are involved. Modern engines parse the source into bytecode and run it with an interpreter. They watch which functions run often and with which types, and compile those to optimised machine code while the program runs. If an assumption about types proves wrong, the engine returns to the slower version. This is called just-in-time compilation.' },
    { level: 'scenario', question: 'A script works in the browser, but fails on the server with "window is not defined". What happened?', answer: 'The code runs in Node.js, for example during server-side rendering, where browser objects do not exist. Move the code to a place that runs only in the browser, such as an event handler or `afterNextRender` in Angular, or check `typeof window !== "undefined"`. If a library touches `window` when it is loaded, import it dynamically in the browser only.' },
    { level: 'production', question: 'Which steps does JavaScript code go through before it reaches users?', answer: 'TypeScript is checked and turned into JavaScript. Linters and tests run in CI. A bundler combines modules, removes unused code, splits it by route, minifies it and gives files a content hash for caching. Source maps are created for error reports and are often kept private. The server sends the files compressed, and monitoring records errors with the release version.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Price calculator', task: 'Store a price and a quantity, calculate the total with 18 percent tax and print a sentence.', expected: 'Changing only the first two lines gives a correct new result.' },
    { level: 'intermediate', title: 'Two environments', task: 'Write one script that prints whether it runs in a browser or in Node.js.', expected: 'It works in both without an error.' },
    { level: 'advanced', title: 'Strict mode list', task: 'Find and demonstrate five differences between sloppy and strict mode.', expected: 'A runnable file that prints both results for each.' },
  ],
  quiz: [
    { question: 'Which of these is provided by the browser and not by the language?', options: ['Array', 'document', 'Math', 'Promise'], answer: 1, explanation: 'The DOM belongs to the browser. The others are part of ECMAScript.' },
    { question: 'Which is an expression?', options: ['if (x) {}', 'let a;', '3 * 4', 'for (;;) {}'], answer: 2, explanation: '3 * 4 produces a value. The others are statements.' },
    { question: 'When is an ES module in strict mode?', options: ['Only with "use strict"', 'Always', 'Never', 'Only in Node.js'], answer: 1, explanation: 'Modules are strict by definition.' },
  ],
  diagrams: [],
};
