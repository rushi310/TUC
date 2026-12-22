import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'projects',
  topicId: 'javascript-calculator',
  title: 'JavaScript Calculator',
  level: 'beginner',
  minutes: 180,
  summary: 'Build a keyboard-accessible calculator in plain JavaScript: requirements, separating calculator logic from the DOM, state design without eval, handling decimals, chained operations, division by zero and floating-point rounding, unit tests for the logic, and deployment as a static page.',

  definition: [
    'A JavaScript calculator is a small interactive application in which buttons and keyboard keys update a display and perform arithmetic; as a project it exercises state management, event handling, accessibility and testing of pure logic.',
  ],
  why: [
    'It is small enough to finish in a few days yet shows interviewers how you structure state, avoid eval, handle edge cases and test your code, which are the same skills larger applications need.',
  ],
  internals: [
    'Requirements: digits, decimal point, the four operations, equals, clear; chained operations evaluated left to right; at most one decimal point per number; division by zero shows Error; full keyboard support; results rounded to hide floating-point noise.',
    'Architecture: a pure calculator module (state and a press function) with no DOM access, and a thin UI layer that renders buttons, listens to clicks and keydown events and writes the display; this separation makes the logic testable in Node.',
    'Folder structure: index.html, css/calculator.css, js/calculator.js (logic), js/ui.js (DOM wiring), test/calculator.test.js, README.md.',
    'Accessibility: use real button elements, an output element with aria-live polite for the display, visible focus styles and keyboard shortcuts for digits, operators, Enter and Escape.',
    'Testing and deployment: unit-test key sequences with node:test, test keyboard use manually, then deploy the static files to GitHub Pages or Netlify.',
  ],
  syntax: [
    {
      title: 'Module layout',
      level: 'beginner',
      language: 'text',
      code: `calculator/
  index.html              <output aria-live="polite"> display and a grid of <button> elements
  css/calculator.css      grid layout, focus-visible styles
  js/calculator.js        createCalculator(): pure state and press(key)
  js/ui.js                click and keydown listeners, renders press() result
  test/calculator.test.js node:test cases for key sequences`,
    },
  ],
  examples: [
    {
      title: 'Calculator logic without eval',
      level: 'beginner',
      language: 'javascript',
      filename: 'calculator.js',
      code: `// Node.js 24 (CommonJS): the pure logic behind the calculator UI
function createCalculator() {
  let display = '0';
  let stored = null;
  let operator = null;
  let startNew = true;
  const ops = { '+': (a, b) => a + b, '-': (a, b) => a - b, '*': (a, b) => a * b, '/': (a, b) => a / b };
  const format = (n) => (Number.isFinite(n) ? String(Math.round(n * 1e10) / 1e10) : 'Error');

  function press(key) {
    if (/^[0-9]$/.test(key)) {
      display = startNew || display === '0' ? key : display + key;
      startNew = false;
    } else if (key === '.') {
      if (startNew) {
        display = '0.';
        startNew = false;
      } else if (!display.includes('.')) {
        display += '.';
      }
    } else if (key in ops) {
      if (operator && !startNew) display = format(ops[operator](stored, Number(display)));
      stored = Number(display);
      operator = key;
      startNew = true;
    } else if (key === '=' && operator) {
      display = format(ops[operator](stored, Number(display)));
      stored = null;
      operator = null;
      startNew = true;
    } else if (key === 'C') {
      display = '0';
      stored = null;
      operator = null;
      startNew = true;
    }
    return display;
  }
  return { press };
}

function run(keys) {
  const calc = createCalculator();
  let shown = '';
  for (const key of keys) shown = calc.press(key);
  console.log(\`\${keys.join(' ')} => \${shown}\`);
}

run(['1', '2', '+', '7', '=']);
run(['0', '.', '1', '+', '0', '.', '2', '=']);
run(['2', '+', '3', '*', '4', '=']);
run(['8', '/', '0', '=']);
run(['5', '.', '.', '5', 'C']);
module.exports = { createCalculator };`,
      output: `1 2 + 7 = => 19
0 . 1 + 0 . 2 = => 0.3
2 + 3 * 4 = => 20
8 / 0 = => Error
5 . . 5 C => 0`,
      runnable: true,
      steps: [
        'Run with node calculator.js.',
        'The state is four variables: what is shown, the stored left operand, the pending operator, and whether the next digit starts a new number. Every key goes through one press function, so the UI only has to forward keys.',
        '0.1 + 0.2 is 0.30000000000000004 in floating point; rounding to 10 decimal places displays 0.3. Chained operations are evaluated left to right like a basic calculator, so 2 + 3 * 4 gives 20; a scientific calculator would need operator precedence.',
        'Dividing by zero gives Infinity, which format turns into Error, and a second decimal point is ignored.',
      ],
    },
    {
      title: 'Unit tests with node:test',
      level: 'intermediate',
      language: 'javascript',
      filename: 'calculator.test.js',
      code: `// Node.js 24: node --test calculator.test.js (calculator.js from the previous example in the same folder)
const test = require('node:test');
const assert = require('node:assert/strict');
const { createCalculator } = require('./calculator');

const pressAll = (keys) => {
  const calc = createCalculator();
  let shown = '';
  for (const key of keys) shown = calc.press(key);
  return shown;
};

test('adds two numbers', () => assert.equal(pressAll([...'12+7=']), '19'));
test('hides floating-point noise', () => assert.equal(pressAll([...'0.1+0.2=']), '0.3'));
test('ignores a second decimal point', () => assert.equal(pressAll([...'1..5']), '1.5'));
test('shows Error on division by zero', () => assert.equal(pressAll([...'8/0=']), 'Error'));
test('clear resets the display', () => assert.equal(pressAll([...'99C']), '0'));`,
      output: `✔ adds two numbers
✔ hides floating-point noise
✔ ignores a second decimal point
✔ shows Error on division by zero
✔ clear resets the display
ℹ tests 5
ℹ pass 5
ℹ fail 0`,
      steps: [
        'Illustrative excerpt of the node --test output; the real report also prints suites, durations and skipped and todo counts. Running the tests also prints the five demo lines from calculator.js, because requiring the module runs its top-level code; in a real project keep demos out of the module.',
        'Spreading a string such as [...\'12+7=\'] turns it into an array of single-character keys, which keeps each test readable.',
        'The tests target the pure module, so they run in milliseconds without a browser; the UI layer is checked manually or with an end-to-end test.',
      ],
    },
    {
      title: 'Wiring the UI and keyboard',
      level: 'advanced',
      language: 'javascript',
      filename: 'ui.js',
      code: `// Browser module: connects buttons and the keyboard to the pure calculator
import { createCalculator } from './calculator.mjs';

const calc = createCalculator();
const display = document.querySelector('output');
const keyMap = { Enter: '=', '=': '=', Escape: 'C', Backspace: 'C', x: '*', X: '*' };

function handle(key) {
  display.value = calc.press(key);
}

document.querySelector('.keys').addEventListener('click', (event) => {
  const button = event.target.closest('button[data-key]');
  if (button) handle(button.dataset.key);
});

document.addEventListener('keydown', (event) => {
  const key = keyMap[event.key] ?? event.key;
  if (/^[0-9.+\\-*/=C]$/.test(key)) {
    event.preventDefault();
    handle(key);
  }
});`,
      output: `Behaviour (illustrative): clicking 7, ×, 6 and = or typing 7*6 then Enter shows 42 in the output element,
and the aria-live region announces the new value to screen-reader users.`,
      steps: [
        'Illustrative; in the browser the logic file is an ES module (calculator.mjs) exporting createCalculator, the same function tested in Node.',
        'One delegated click listener on the keypad container handles every button through data-key attributes, instead of one listener per button.',
        'The keydown handler maps Enter, Escape and x to calculator keys and calls preventDefault only for keys it handles, so Tab and browser shortcuts keep working.',
      ],
    },
  ],
  lineByLine: [
    { code: 'const format = (n) => (Number.isFinite(n) ? ... : \'Error\')', note: 'Infinity and NaN become Error.' },
    { code: 'if (operator && !startNew)', note: 'Chained operators compute the pending result first.' },
    { code: 'event.target.closest(\'button[data-key]\')', note: 'Event delegation finds the clicked button.' },
  ],
  realWorld: [
    'TUC uses the calculator as the first JavaScript machine test: learners who separate logic from the DOM and include tests for decimals and division by zero score highest.',
  ],
  mistakes: [
    { mistake: 'Using eval on the display string.', fix: 'Implement the operations explicitly.' },
    { mistake: 'Mixing DOM code into the arithmetic.', fix: 'Keep a pure module and a thin UI.' },
    { mistake: 'Comparing floating-point results exactly.', fix: 'Round for display.' },
  ],
  bestPractices: [
    'Never use eval for arithmetic.',
    'Keep logic separate from the DOM.',
    'Test edge cases, not only happy paths.',
  ],
  interview: [
    { level: 'beginner', question: 'Why should a calculator not use eval?', answer: 'eval executes arbitrary JavaScript, so any injected text becomes code; it also hides your logic, is blocked by strict content security policies and makes edge cases like division by zero hard to control.' },
    { level: 'beginner', question: 'How do you structure the calculator\'s state?', answer: 'Keep the displayed text, the stored left operand, the pending operator and a flag saying whether the next digit starts a new number, and update them in one press function.' },
    { level: 'intermediate', question: 'Why does 0.1 + 0.2 not equal 0.3 in JavaScript?', answer: 'Numbers are IEEE 754 binary floating point, which cannot represent most decimal fractions exactly, so small representation errors appear; round for display or use integers for money.' },
    { level: 'intermediate', question: 'How do you make the calculator keyboard accessible?', answer: 'Use real buttons, map keydown events for digits, operators, Enter and Escape, keep visible focus styles and announce results with an output element in an aria-live region.' },
    { level: 'advanced', question: 'How do you test the calculator logic?', answer: 'Keep arithmetic in a pure module and unit-test key sequences, including decimals, chained operations, clear and division by zero, with a runner such as node:test or Vitest.' },
    { level: 'scenario', question: 'A tester reports that pressing + twice changes the result. How do you investigate?', answer: 'Write a failing test reproducing the sequence, trace how the operator branch handles a second operator when no new digit was entered, fix it to replace the pending operator, then keep the test as a regression guard.' },
    { level: 'production', question: 'What would you change to support operator precedence?', answer: 'Collect tokens into an expression and evaluate them with a parser such as shunting-yard to convert to postfix, rather than computing each operation as soon as the next operator arrives.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Build', task: 'Build the calculator UI using the pure logic module.', expected: 'Works with mouse and keyboard.' },
    { level: 'intermediate', title: 'Tests', task: 'Write at least eight unit tests including edge cases.', expected: 'All tests pass.' },
    { level: 'advanced', title: 'Extend', task: 'Add a backspace key and percentage key with tests.', expected: 'Behaviour documented in the README.' },
  ],
  quiz: [
    { question: 'Which approach is safe for evaluating input?', options: ['eval(display)', 'Explicit operation functions', 'new Function(display)'], answer: 1, explanation: 'Never execute user text.' },
    { question: 'What does 8 / 0 produce in JavaScript?', options: ['An exception', 'Infinity', '0'], answer: 1, explanation: 'Floating-point division by zero yields Infinity; show it as Error.' },
    { question: 'Why keep the logic in a pure module?', options: ['It loads faster', 'It can be tested without a browser', 'It avoids CSS'], answer: 1, explanation: 'Pure logic runs in Node tests while the UI stays thin.' },
  ],
  diagrams: [],
};
