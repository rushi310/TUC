import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'css',
  topicId: 'flexbox',
  title: 'Flexbox',
  level: 'intermediate',
  minutes: 45,
  summary: 'Arranging items in a row or column: the two axes, alignment, gap, and exactly how flex-grow, flex-shrink and flex-basis share space.',

  definition: [
    'Flexbox is a layout method for one direction at a time. You set `display: flex` on a container, and its direct children become flex items that can be aligned, spaced and resized.',
    'The main axis is the direction in which items are placed. The cross axis is at a right angle to it. `flex-direction` decides which is which.',
  ],
  why: [
    'Placing things side by side, centring vertically and pushing one item to the far end used to need tricks. With Flexbox each takes one line.',
    'Items can share the available space in proportion, so a layout adapts to content and screen without fixed widths.',
  ],
  internals: [
    'Each item starts with its base size: `flex-basis`, or its `width` or content if the basis is `auto`. The browser adds these sizes and the gaps and compares the sum with the container.',
    'If space is left, it is divided according to `flex-grow`. An item with 2 receives twice as much of the extra space as an item with 1, which does not mean it becomes twice as large.',
    'If space is missing, items shrink according to `flex-shrink × base size`. Larger items therefore give up more.',
    'No item shrinks below its minimum size. By default that is its content (`min-width: auto`), which is why long words or images can overflow. `min-width: 0` removes this limit.',
    '`flex: 1` means `1 1 0%`: base size zero, so all space is shared equally. `flex: auto` means `1 1 auto`: content first, then the rest is shared. The initial value is `0 1 auto`: shrink but do not grow.',
    '`justify-content` works along the main axis and `align-items` along the cross axis. `align-content` distributes whole lines when items wrap.',
  ],
  syntax: [
    {
      title: 'Container and item properties',
      level: 'beginner',
      language: 'css',
      code: `.container {
  display: flex;
  flex-direction: row;               /* row-reverse, column, column-reverse */
  flex-wrap: wrap;                   /* default: nowrap */
  justify-content: space-between;    /* main axis */
  align-items: center;               /* cross axis; default: stretch */
  gap: 16px;                         /* between items only */
}

.item {
  flex: 1 1 200px;                   /* grow, shrink, basis */
  align-self: flex-end;              /* one item differs */
  min-width: 0;                      /* may become smaller than its content */
}
.push { margin-inline-start: auto; } /* moves to the far end */`,
    },
  ],
  examples: [
    {
      title: 'A navigation bar',
      level: 'beginner',
      language: 'html',
      filename: 'navbar.html',
      code: `<style>
  body { margin: 0; }
  .bar { display: flex; align-items: center; gap: 16px; width: 600px; height: 60px; }
  .logo { width: 100px; height: 40px; background: #3538cd; }
  .link { width: 50px; height: 20px; background: #c7d7fe; }
  .login { width: 80px; height: 32px; margin-inline-start: auto; background: #116632; }
</style>

<header class="bar">
  <div class="logo"></div>
  <div class="link"></div>
  <div class="link"></div>
  <div class="login"></div>
</header>

<script>
  for (const item of document.querySelector('.bar').children) {
    const box = item.getBoundingClientRect();
    console.log(item.className.padEnd(6), 'left', box.left, '| top', box.top);
  }
</script>`,
      output: `logo   left 0 | top 10
link   left 116 | top 20
link   left 182 | top 20
login  left 520 | top 14`,
      steps: [
        'The four children stand in a row, as `row` is the default direction.',
        'The gap adds 16px between them: 100 + 16 = 116.',
        '`align-items: center` centres each vertically: (60 − 40) / 2 = 10 for the logo, (60 − 20) / 2 = 20 for the links.',
        'The auto margin takes all free space, so the login button ends exactly at 600px.',
      ],
    },
    {
      title: 'Calculating grow and shrink',
      level: 'intermediate',
      language: 'javascript',
      filename: 'flex-math.mjs',
      code: `// Simplified: no minimum sizes and no maximum sizes
function flexSizes(container, items, gap = 0) {
  const used = items.reduce((sum, i) => sum + i.basis, 0) + gap * (items.length - 1);
  const free = container - used;

  if (free >= 0) {
    const total = items.reduce((sum, i) => sum + i.grow, 0);
    // If all grow factors add up to less than 1, only that share of the space is used
    return items.map((i) => i.basis + (free * i.grow) / Math.max(total, 1));
  }
  const total = items.reduce((sum, i) => sum + i.shrink * i.basis, 0);
  return items.map((i) => i.basis + (free * i.shrink * i.basis) / total);
}

const item = (grow, shrink, basis) => ({ grow, shrink, basis });

console.log('grow 1 and 2:  ', flexSizes(600, [item(1, 1, 100), item(2, 1, 200)]));
console.log('flex: 1 twice: ', flexSizes(600, [item(1, 1, 0), item(1, 1, 0)]));
console.log('shrink equally:', flexSizes(300, [item(0, 1, 100), item(0, 1, 300)]));
console.log('one is rigid:  ', flexSizes(300, [item(0, 0, 100), item(0, 1, 300)]));`,
      output: `grow 1 and 2:   [ 200, 400 ]
flex: 1 twice:  [ 300, 300 ]
shrink equally: [ 75, 225 ]
one is rigid:   [ 100, 200 ]`,
      runnable: true,
      steps: [
        'Line 1: the items need 300 of 600. The free 300 is divided 1 to 2, so they receive 100 and 200 in addition to their base size.',
        'Line 2: with a base of 0, all the space is free and is shared equally.',
        'Line 3: 100 is missing. The weights are 1 × 100 and 1 × 300, so the larger item gives up 75 and the smaller 25.',
        'Line 4: `flex-shrink: 0` protects the first item, and the other one carries everything.',
        'The real algorithm also respects `min-width` and `max-width` and repeats the calculation if a limit is reached.',
      ],
    },
    {
      title: 'Wrapping cards and a sticky footer',
      level: 'advanced',
      language: 'html',
      filename: 'patterns.html',
      code: `<!doctype html>
<style>
  body { margin: 0; display: flex; flex-direction: column; min-height: 100vh; }
  main { flex: 1; }
  footer { height: 40px; }
  .cards { display: flex; flex-wrap: wrap; gap: 20px; width: 700px; }
  .card { flex: 1 1 200px; height: 50px; }
</style>

<main>
  <div class="cards">
    <div class="card"></div><div class="card"></div><div class="card"></div>
    <div class="card"></div><div class="card"></div>
  </div>
</main>
<footer></footer>

<script>
  const rows = Map.groupBy(document.querySelectorAll('.card'), (card) => card.offsetTop);
  for (const [y, cards] of rows) console.log('row at', y, '→ widths', cards.map((c) => c.offsetWidth).join(', '));

  const footer = document.querySelector('footer').getBoundingClientRect();
  console.log('footer at the bottom:', footer.bottom === innerHeight);
</script>`,
      output: `row at 0 → widths 220, 220, 220
row at 70 → widths 340, 340
footer at the bottom: true`,
      steps: [
        'Three cards of 200px with two gaps need 640px, and a fourth would need 860px. So three fit into 700px.',
        'The free 60px is shared, and each card in the first row is 220px wide.',
        'Every line is calculated alone. The last two cards share 700 − 20 = 680px and become wider.',
        'If all columns should be equally wide, use Grid with `auto-fit` or `auto-fill`.',
        'The page itself is a column. `main` takes all free height and pushes the footer to the bottom, even with little content.',
      ],
    },
  ],
  lineByLine: [
    { code: 'flex: 1;', note: 'Short for `1 1 0%`: equal shares, whatever the content.' },
    { code: 'margin-inline-start: auto;', note: 'Takes the free space before the item.' },
    { code: 'flex-wrap: wrap;', note: 'Without it, all items stay on one line and shrink.' },
    { code: 'min-width: 0;', note: 'Allows an item with long text to become narrower.' },
  ],
  realWorld: [
    'Toolbars, navigation bars, button groups, form rows and chat messages are typical Flexbox jobs.',
    'Page frames and card grids with equal columns are easier with CSS Grid. Both are often combined: Grid for the page and Flexbox inside its parts.',
    'DevTools marks flex containers with a badge. Clicking it shows the lines and free space.',
  ],
  mistakes: [
    { mistake: 'Setting flex properties on grandchildren.', fix: 'Only direct children are flex items.' },
    { mistake: 'Mixing up `justify-content` and `align-items`.', fix: 'Justify follows the main axis and align the cross axis. With `column` they change places visually.' },
    { mistake: 'Vertical centring with no effect.', fix: 'The container needs more height than its content, for example `min-height`.' },
    { mistake: 'Text that overflows an item.', fix: 'Add `min-width: 0` to the item.' },
    { mistake: 'Changing the order with `order` or `row-reverse`.', fix: 'Tab order and screen readers follow the HTML. Change the HTML instead.' },
  ],
  bestPractices: [
    'Use `gap` instead of margins on items.',
    'Write the `flex` shorthand instead of three separate properties.',
    'Add `flex: none` to icons and buttons that must not shrink.',
    'Allow wrapping for anything that can grow.',
    'Use Grid when rows and columns must line up.',
  ],
  interview: [
    { level: 'beginner', question: 'What is Flexbox used for?', answer: 'For arranging items along one direction, a row or a column. It aligns them, distributes free space and lets them grow or shrink. Typical uses are navigation bars, toolbars and centring. For layouts with rows and columns at once, use CSS Grid.' },
    { level: 'beginner', question: 'How do you centre an element horizontally and vertically with Flexbox?', answer: 'On the parent, set `display: flex`, `justify-content: center` and `align-items: center`, and give the parent a height. `justify-content` centres along the main axis and `align-items` along the cross axis. Alternatively, set `margin: auto` on the item.' },
    { level: 'intermediate', question: 'What does flex: 1 mean exactly?', answer: 'It is short for `flex-grow: 1; flex-shrink: 1; flex-basis: 0%`. Because the base size is zero, the whole space is divided by the grow factors, and items with the same factor become equally wide, unless their content needs more. `flex: auto` keeps the content size as the base, so items differ.' },
    { level: 'intermediate', question: 'What is the difference between align-items and align-content?', answer: '`align-items` places items within their line on the cross axis. `align-content` places the lines themselves in the container, so it matters with wrapping and extra space on the cross axis. `align-self` overrides `align-items` for one item.' },
    { level: 'advanced', question: 'How does the browser decide how much each item shrinks?', answer: 'It multiplies each `flex-shrink` by the base size and divides the missing space in that proportion, so large items lose more. If an item reaches its minimum, normally its content size, it is frozen there and the rest is divided again among the others. `min-width: 0` or `overflow: hidden` lowers that minimum.' },
    { level: 'scenario', question: 'In a list row, a long email address pushes the delete button out of view. How do you solve it?', answer: 'The text item cannot shrink below its content, as `min-width` is `auto`. Give it `flex: 1` and `min-width: 0`, and let the text wrap with `overflow-wrap: anywhere` or shorten it with an ellipsis. Give the button `flex: none`, so it keeps its size. If there are nested flex containers, each level on the way needs `min-width: 0`.' },
    { level: 'production', question: 'How do you decide between Flexbox and Grid in a design system?', answer: 'Ask who decides the size. If content decides and items flow in one direction, such as tags or toolbars, use Flexbox. If the container decides and items must line up in rows and columns, use Grid. Offer this as a few layout components, such as Stack, Cluster and Grid, so teams do not repeat the CSS. Both are supported everywhere, so compatibility is no longer a reason.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Header', task: 'Build a header with a logo on the left, three links in the middle and a button on the right.', expected: 'It stays vertically centred when the logo becomes taller.' },
    { level: 'intermediate', title: 'Chat message', task: 'Create a row with avatar, text and time. The text may be long and the time never wraps.', expected: 'It works at 280px with a very long word.' },
    { level: 'advanced', title: 'Complete the algorithm', task: 'Add `min` and `max` sizes to the calculation, including the repeated distribution.', expected: 'Your results match real browser measurements for five cases.' },
  ],
  quiz: [
    { question: 'Two items have bases of 100px and flex-grow 1 and 3. The container is 600px wide. How wide is the second?', options: ['300px', '400px', '450px', '475px'], answer: 1, explanation: '400px are free. The second gets three quarters, 300px, plus its base of 100px.' },
    { question: 'With flex-direction: column, which axis does justify-content control?', options: ['Horizontal', 'Vertical', 'Both', 'None'], answer: 1, explanation: 'It always follows the main axis, which is vertical in a column.' },
    { question: 'Why does a flex item with long text not shrink?', options: ['flex-shrink is 0 by default', 'min-width is auto by default', 'gap prevents it', 'It is inline'], answer: 1, explanation: 'The automatic minimum equals the content size. Setting min-width: 0 removes it.' },
  ],
  diagrams: [],
};
