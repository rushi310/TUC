import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'css',
  topicId: 'display-properties',
  title: 'Display Properties',
  level: 'beginner',
  minutes: 30,
  summary: 'How display decides the way a box behaves outside and lays out its children inside: block, inline, inline-block, none, flow-root and contents.',

  definition: [
    'The `display` property sets what kind of box an element creates. It controls two things: how the box takes part in its surroundings (block or inline), and how its children are arranged (normal flow, flex, grid).',
    'A block starts on a new line and fills the available width. An inline element flows with the text and is as wide as its content.',
  ],
  why: [
    'Many beginner problems come from `display`: a width that has no effect, a margin that does nothing, or a link whose clickable area is too small.',
    'It is also the switch that turns on Flexbox and Grid.',
  ],
  internals: [
    'Single keywords are short forms of two values. `block` means `block flow`, `flex` means `block flex`, and `inline-block` means `inline flow-root`. The first is the outer type and the second the inner.',
    'Inline boxes ignore `width`, `height` and vertical margins. Vertical padding and borders are drawn, but do not move the lines of text.',
    '`display: none` removes the element and everything in it from layout and from the accessibility tree. `visibility: hidden` keeps its space empty, and a child can become visible again. `opacity: 0` hides only visually: the element still takes clicks and focus.',
    '`flow-root` creates a block that contains its floats and child margins. `contents` makes the box itself disappear, while its children take part in the layout of the grandparent.',
    'Spaces and line breaks between inline-block elements in the HTML are text, so a gap of about a quarter of the font size appears between them.',
  ],
  syntax: [
    {
      title: 'Common values',
      level: 'beginner',
      language: 'css',
      code: `.a { display: block; }
.b { display: inline; }
.c { display: inline-block; }   /* in the text line, but accepts width and height */
.d { display: none; }
.e { display: flow-root; }      /* contains floats and margins */
.f { display: contents; }       /* only the children create boxes */
.g { display: flex; }
.h { display: inline-grid; }

.i { visibility: hidden; }      /* invisible, space remains */
.j { opacity: 0; }              /* invisible, still clickable */`,
    },
  ],
  examples: [
    {
      title: 'Block, inline and inline-block',
      level: 'beginner',
      language: 'html',
      filename: 'display.html',
      code: `<style>
  body { width: 500px; margin: 0; }
  .x { width: 120px; height: 50px; background: #c7d7fe; }
  .block { display: block; }
  .inline { display: inline; }
  .ib { display: inline-block; }
</style>

<span class="x block">Block</span>
<span class="x inline">Inline</span>
<span class="x ib">Inline-block</span>

<script>
  for (const el of document.querySelectorAll('.x')) {
    const applied = el.offsetWidth === 120 && el.offsetHeight === 50;
    console.log(el.textContent + ':', applied ? '120 × 50' : 'size ignored');
  }
</script>`,
      output: `Block: 120 × 50
Inline: size ignored
Inline-block: 120 × 50`,
      steps: [
        'All three are `<span>` elements. `display` changes the behaviour, not the meaning.',
        'The block accepts the size and stands on its own line.',
        'The inline element ignores width and height and is only as large as its text. `getComputedStyle` may still report 120px, so measure the box itself.',
        'The inline-block accepts the size and stays on the same line as the inline one.',
      ],
    },
    {
      title: 'Three ways to hide something',
      level: 'intermediate',
      language: 'html',
      filename: 'hide.html',
      code: `<style>
  button { display: block; height: 40px; margin: 0; }
  .none { display: none; }
  .hidden { visibility: hidden; }
  .clear { opacity: 0; }
</style>

<div><button type="button" class="none">1</button></div>
<div><button type="button" class="hidden">2</button></div>
<div><button type="button" class="clear">3</button></div>

<script>
  for (const button of document.querySelectorAll('button')) {
    button.focus();
    const focusable = document.activeElement === button;
    console.log(button.className.padEnd(7), 'space:', button.parentElement.offsetHeight, '| focusable:', focusable);
  }
</script>`,
      output: `none    space: 0 | focusable: false
hidden  space: 40 | focusable: false
clear   space: 40 | focusable: true`,
      steps: [
        '`display: none` takes no space and cannot receive focus.',
        '`visibility: hidden` leaves a gap of 40px. It cannot receive focus either.',
        '`opacity: 0` is the risky one. Keyboard users can land on a button nobody sees.',
        'If something fades out, set `visibility: hidden` at the end of the transition too.',
      ],
    },
    {
      title: 'Aligning wrapped items with display: contents',
      level: 'advanced',
      language: 'html',
      filename: 'contents.html',
      code: `<style>
  .form { display: grid; grid-template-columns: max-content 200px; gap: 8px; }
  .row { display: contents; }
</style>

<div class="form">
  <div class="row"><label for="n">Name</label><input id="n" /></div>
  <div class="row"><label for="e">Email address</label><input id="e" /></div>
</div>

<script>
  const left = (id) => document.getElementById(id).getBoundingClientRect().left;
  console.log('inputs aligned:', left('n') === left('e'));
  console.log('row boxes:', document.querySelector('.row').getClientRects().length);
</script>`,
      output: `inputs aligned: true
row boxes: 0`,
      steps: [
        'Without `contents`, the two rows would be the grid items, and their labels and inputs could not line up.',
        'With it, the rows create no box, so the labels and inputs become grid items themselves.',
        'The first column is as wide as the longest label, so both inputs start at the same position.',
        'Background, border and padding of the row no longer apply, as it has no box.',
        'Browsers have had errors where `contents` removed the role of tables, lists or buttons. Use it on neutral elements, or use `subgrid`.',
      ],
    },
  ],
  lineByLine: [
    { code: 'display: inline-block;', note: 'In the line like text, but with its own size and vertical margins.' },
    { code: 'display: none;', note: 'Also hidden from screen readers, as is the `hidden` attribute.' },
    { code: 'display: contents;', note: 'Removes the box but keeps the element in the DOM.' },
    { code: 'getClientRects().length', note: 'Is 0 for an element without a box.' },
  ],
  realWorld: [
    'Angular component elements are inline by default. Component styles often start with `:host { display: block; }`.',
    'Menus and tabs switch panels with the `hidden` attribute. A rule such as `.panel { display: flex }` overrides it, so many resets contain `[hidden] { display: none !important; }`.',
    'Navigation links become easier to tap with `display: block` and padding.',
  ],
  mistakes: [
    { mistake: 'Setting `width` on a `<span>` or `<a>`.', fix: 'Change it to `inline-block` or `block`, or place it in a flex container.' },
    { mistake: 'Hiding content from screen readers by accident.', fix: 'Use a `visually-hidden` class if the text should still be read.' },
    { mistake: 'Fighting the gap between inline-block elements.', fix: 'Use `display: flex` with `gap` on the parent.' },
    { mistake: 'Hiding with `opacity: 0` only.', fix: 'Add `visibility: hidden`, so the element leaves the tab order.' },
    { mistake: 'Believing `display: block` makes a `<span>` valid around a `<div>`.', fix: 'Display does not change the HTML nesting rules.' },
  ],
  bestPractices: [
    'Choose the element for its meaning, then set the display you need.',
    'Use Flexbox or Grid for layout and leave inline-block for small things in text.',
    'Use the `hidden` attribute for simple show and hide.',
    'Use `flow-root` instead of clearfix code.',
    'Check hidden controls with the Tab key.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between block and inline elements?', answer: 'A block starts on a new line, fills the available width and accepts width, height and all margins. An inline element flows with the text, is as wide as its content and ignores width, height and vertical margins. `<div>` and `<p>` are blocks by default, `<span>` and `<a>` are inline.' },
    { level: 'beginner', question: 'What is inline-block used for?', answer: 'It places a box in the line of text while letting you set its width, height and vertical spacing. It suits small things such as badges and buttons inside text. For rows of items, Flexbox is easier, because inline-block leaves gaps from spaces in the HTML.' },
    { level: 'intermediate', question: 'Compare display: none, visibility: hidden and opacity: 0.', answer: '`display: none` removes the element from layout, focus and screen readers. `visibility: hidden` keeps the space but removes focus and reading. `opacity: 0` changes only the look: the element keeps its space, can be clicked and focused, and is still read aloud.' },
    { level: 'intermediate', question: 'What does display: flow-root do?', answer: 'It creates a block with a new block formatting context. Floats inside are included in its height, and the margins of its children do not leak out. It replaces the clearfix and the `overflow: hidden` trick and has no side effects.' },
    { level: 'advanced', question: 'What is display: contents, and what should you watch out for?', answer: 'The element creates no box, and its children behave as if they were children of its parent. That helps when a wrapper stands between a grid and its items. The wrapper\'s background, border and padding are lost. Browsers have had bugs that removed semantics, such as table or button roles, so use it on neutral elements and test with a screen reader.' },
    { level: 'scenario', question: 'A panel with the hidden attribute is still visible. Why?', answer: 'The `hidden` attribute works through a browser rule equal to `display: none`. Any author rule such as `.panel { display: grid; }` overrides it, because author styles win. Add `[hidden] { display: none !important; }` to your reset, or write `.panel:not([hidden]) { display: grid; }`. Confirm it in the Styles panel, where the browser rule is crossed out.' },
    { level: 'production', question: 'How do you animate an element that appears and disappears with display: none?', answer: 'Modern CSS can do it: `transition-behavior: allow-discrete` delays the change of `display`, and `@starting-style` gives the values to start from when it appears. Transition `opacity` and `transform` alongside. Older browsers simply switch without animation, which is acceptable. Otherwise wait for `transitionend` in JavaScript before hiding, with a timer as a safeguard. Respect `prefers-reduced-motion` in both cases.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Menu links', task: 'Turn a list of links into a vertical menu where the whole row is clickable.', expected: 'Clicking next to the text opens the link.' },
    { level: 'intermediate', title: 'Hide and test', task: 'Hide three buttons in three ways and test space, Tab key and screen reader.', expected: 'A table of results with a recommendation for each case.' },
    { level: 'advanced', title: 'Aligned form', task: 'Build the aligned form with `display: contents` and again with `subgrid`.', expected: 'Both look the same, and you can name one advantage of each.' },
  ],
  quiz: [
    { question: 'Which property has no effect on an inline element?', options: ['color', 'height', 'padding-left', 'font-size'], answer: 1, explanation: 'Inline boxes ignore width and height.' },
    { question: 'Which hidden element can still receive keyboard focus?', options: ['display: none', 'visibility: hidden', 'opacity: 0', 'the hidden attribute'], answer: 2, explanation: 'Opacity changes only the appearance, so the element stays interactive.' },
    { question: 'What is display: flow-root the modern replacement for?', options: ['Flexbox', 'The clearfix hack', 'Media queries', 'z-index'], answer: 1, explanation: 'It contains floats without extra markup or side effects.' },
  ],
  diagrams: ['css-box-model'],
};
