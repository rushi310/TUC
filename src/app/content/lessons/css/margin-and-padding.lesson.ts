import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'css',
  topicId: 'margin-and-padding',
  title: 'Margin and Padding',
  level: 'beginner',
  minutes: 30,
  summary: 'Space inside and outside a box: shorthand values, centring with auto, collapsing margins, and logical properties for every writing direction.',

  definition: [
    'Padding is the space between an element\'s content and its border. It belongs to the element, shows its background and reacts to clicks.',
    'Margin is the space outside the border. It is always transparent and keeps other elements away.',
  ],
  why: [
    'Most of what makes a page look tidy is consistent space. Knowing which of the two you need avoids strange gaps and click areas that are too small.',
    'A button needs padding, so that the area around the text is clickable. The distance between two buttons is margin, or `gap` on their container.',
  ],
  internals: [
    'The shorthand reads clockwise from the top. One value sets all sides; two set vertical and horizontal; three set top, horizontal and bottom; four set top, right, bottom and left.',
    'Vertical margins between blocks in normal flow collapse: the larger one is used instead of the sum. If one is negative, it is added to the largest positive one. A parent\'s top margin also collapses with that of its first child if no padding, border or inline content separates them.',
    'Margins never collapse horizontally, in flex or grid containers, or across an element that starts a new block formatting context, such as one with `display: flow-root`.',
    '`margin-inline: auto` shares the free horizontal space of a block that has a width, which centres it. In a flex container, auto margins take up free space in any direction.',
    'Percentages in both properties refer to the width of the containing block, for top and bottom too. Margin can be negative, padding cannot.',
  ],
  syntax: [
    {
      title: 'Shorthand and logical properties',
      level: 'beginner',
      language: 'css',
      code: `.a { padding: 16px; }                 /* all sides */
.b { padding: 8px 16px; }             /* vertical, horizontal */
.c { margin: 0 auto 24px; }           /* top, horizontal, bottom */
.d { margin: 1px 2px 3px 4px; }       /* top, right, bottom, left */

.e { margin-inline: auto; }           /* start and end of a line */
.f { padding-block: 12px 24px; }      /* before and after in block direction */
.g { margin-inline-start: 8px; }      /* left in English, right in Arabic */`,
    },
  ],
  examples: [
    {
      title: 'A centred page with a comfortable button',
      level: 'beginner',
      language: 'html',
      filename: 'space.html',
      code: `<style>
  body { margin: 0; }
  main { width: 400px; margin: 0 auto; padding: 20px; box-sizing: border-box; }
  .btn { padding: 12px 24px; border: 0; background: #3538cd; color: white; }
</style>

<main>
  <button type="button" class="btn">Enrol</button>
</main>

<script>
  const main = document.querySelector('main').getBoundingClientRect();
  const button = document.querySelector('button').getBoundingClientRect();
  console.log('centred:', main.left === innerWidth - main.right);
  console.log('button starts', button.left - main.left, 'px inside main');
</script>`,
      output: `centred: true
button starts 20 px inside main`,
      steps: [
        'Browsers give `body` a margin of 8px, which is removed first.',
        '`main` has a width, so the auto margins share the remaining space equally.',
        'Its padding moves the button 20px inwards.',
        'The padding of the button is part of the button, so clicking there works.',
      ],
    },
    {
      title: 'Collapsing margins',
      level: 'intermediate',
      language: 'html',
      filename: 'collapse.html',
      code: `<style>
  body, div, p { margin: 0; }
  .a { margin-bottom: 30px; height: 10px; }
  .b { margin-top: 20px; height: 10px; }
  .parent { background: #eef2ff; }
  .child { margin-top: 40px; height: 10px; }
  .fixed { display: flow-root; }
</style>

<div class="a"></div>
<div class="b"></div>
<div class="parent"><div class="child"></div></div>
<div class="parent fixed"><div class="child"></div></div>

<script>
  const box = (s, i = 0) => document.querySelectorAll(s)[i].getBoundingClientRect();
  console.log('gap a–b:', box('.b').top - box('.a').bottom);
  console.log('parent height:', box('.parent').height);
  console.log('with flow-root:', box('.parent', 1).height);
</script>`,
      output: `gap a–b: 30
parent height: 10
with flow-root: 50`,
      steps: [
        'Between A and B the margins are 30 and 20. They collapse, and the larger one, 30, is used.',
        'The child\'s top margin passes through its parent and ends up outside it. The parent is only 10px high.',
        '`display: flow-root` starts a new formatting context, so the margin stays inside and the height is 50px.',
        'Padding or a border on the parent, or making it a flex or grid container, would also stop it.',
      ],
    },
    {
      title: 'One component for both writing directions',
      level: 'advanced',
      language: 'html',
      filename: 'logical.html',
      code: `<style>
  .item { display: flex; width: 300px; padding-inline-start: 24px; }
  .item .price { margin-inline-start: auto; }
</style>

<div class="item" id="en"><span>Tea</span><span class="price">₹20</span></div>
<div class="item" id="ar" dir="rtl"><span>شاي</span><span class="price">₹20</span></div>

<script>
  for (const id of ['en', 'ar']) {
    const item = document.getElementById(id);
    const { paddingLeft, paddingRight } = getComputedStyle(item);
    const side = item.querySelector('.price').offsetLeft > item.firstElementChild.offsetLeft ? 'right' : 'left';
    console.log(id, '| left', paddingLeft, '| right', paddingRight, '| price on the', side);
  }
</script>`,
      output: `en | left 24px | right 0px | price on the right
ar | left 0px | right 24px | price on the left`,
      steps: [
        '`padding-inline-start` is the side where a line of text starts: left in English, right in Arabic.',
        '`margin-inline-start: auto` takes all the free space in the flex container and pushes the price to the far end.',
        'With `dir="rtl"` the layout is mirrored without any extra CSS.',
        'With `padding-left` you would need a second set of rules for Arabic, Urdu and Hebrew.',
      ],
    },
  ],
  lineByLine: [
    { code: 'margin: 0 auto;', note: 'Centres a block with a limited width. It does not centre text; use `text-align`.' },
    { code: 'padding: 12px 24px;', note: 'Vertical first, then horizontal.' },
    { code: 'display: flow-root;', note: 'Keeps child margins inside, with no side effects.' },
    { code: 'margin-inline-start: auto;', note: 'In a flex container, pushes the item to the end.' },
  ],
  realWorld: [
    'Design systems use a spacing scale, often multiples of 4 or 8 pixels, stored as variables such as `--space-3`.',
    'Reusable components usually have no outer margin. The page that uses them decides the distance, normally with `gap`.',
    'Apps sold in Arabic- or Hebrew-speaking markets use logical properties, so that one stylesheet serves both directions.',
  ],
  mistakes: [
    { mistake: 'Adding up vertical margins.', fix: 'Neighbouring block margins collapse to the larger one. Use `gap` in flex or grid if you want exact distances.' },
    { mistake: 'Using margin to make a button larger.', fix: 'Use padding. Margin is not clickable.' },
    { mistake: 'Trying to centre with `margin: auto` without a width.', fix: 'A block fills the line by default. Set `width` or `max-width`.' },
    { mistake: 'Expecting `margin: auto` to centre vertically in normal flow.', fix: 'Vertical auto is 0 there. Use flex or grid.' },
    { mistake: 'Random values such as 13px and 19px.', fix: 'Take values from a scale.' },
  ],
  bestPractices: [
    'Padding for space inside, `gap` or margin for space between.',
    'Set vertical margins in one direction only, for example only at the bottom.',
    'Use logical properties in new code.',
    'Keep outer margins out of reusable components.',
    'Turn on the box overlay in DevTools when the spacing looks wrong.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between margin and padding?', answer: 'Padding is inside the border: it shows the background and is part of the clickable area. Margin is outside the border, is transparent and separates the element from others. Margins can be negative and can collapse. Padding can do neither.' },
    { level: 'beginner', question: 'What does margin: 10px 20px 30px mean?', answer: 'Top is 10px, left and right are 20px, and bottom is 30px. With four values the order is top, right, bottom, left. With two, the first is vertical and the second horizontal.' },
    { level: 'intermediate', question: 'When do two vertical margins combine, and when do they not?', answer: 'Vertical margins of neighbouring blocks in normal flow combine into one, equal to the larger. It also happens between a parent and its first or last child if nothing separates them. It does not happen horizontally, in flex or grid containers, or across a new block formatting context.' },
    { level: 'intermediate', question: 'How can you stop a child\'s margin from leaking out of its parent?', answer: 'Give the parent `display: flow-root`, which has no other effect. Padding, a border, or making the parent a flex or grid container also work. `overflow: hidden` is an old solution that may cut off content such as shadows or menus.' },
    { level: 'advanced', question: 'Why do auto margins behave differently in flexbox?', answer: 'In normal flow, horizontal auto margins share free space only for blocks with a limited width, and vertical ones become 0. In flexbox, auto margins take up positive free space on both axes before `justify-content` and `align-self` are applied. One `margin-inline-start: auto` can therefore push an item to the end, and `margin: auto` centres an item completely.' },
    { level: 'scenario', question: 'There is an unexplained white gap above your header. How do you find it?', answer: 'Select `body`, `header` and the first child in DevTools and look at the margin areas. Two causes are likely: the default 8px margin of `body`, or the top margin of a heading that collapses through the header. Remove the first in a reset. Fix the second with `display: flow-root` on the header or by removing the heading\'s margin.' },
    { level: 'production', question: 'How would you make spacing consistent across a large product?', answer: 'Agree on a small scale and publish it as tokens. Give components no outer margin and provide layout components such as a stack with a `gap` property. Lint for raw pixel values in margin, padding and gap. Change existing screens as they are edited, with visual comparison tests, and let designers use the same tokens in their tool so both sides speak the same language.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Button row', task: 'Create three buttons with equal padding and 12px between them, without extra space at either end.', expected: 'The solution still works after adding a fourth button.' },
    { level: 'intermediate', title: 'Collapse laboratory', task: 'Build five cases of margins that do or do not collapse. Predict and measure each distance.', expected: 'A table with prediction, measurement and reason.' },
    { level: 'advanced', title: 'Convert to logical', task: 'Replace all left and right spacing in a page with logical properties and test it with `dir="rtl"`.', expected: 'The mirrored page looks right without extra rules.' },
  ],
  quiz: [
    { question: 'Two blocks have margin-bottom: 30px and margin-top: 20px. What is the gap?', options: ['50px', '30px', '20px', '10px'], answer: 1, explanation: 'Vertical margins in normal flow collapse to the larger value.' },
    { question: 'What does padding: 10% on top refer to?', options: ['The height of the element', 'The height of the parent', 'The width of the containing block', 'The viewport'], answer: 2, explanation: 'All padding and margin percentages are based on the width of the containing block.' },
    { question: 'Which side is margin-inline-start in a right-to-left page?', options: ['Left', 'Right', 'Top', 'Bottom'], answer: 1, explanation: 'Lines start at the right there, so the start side is the right.' },
  ],
  diagrams: ['css-box-model'],
};
