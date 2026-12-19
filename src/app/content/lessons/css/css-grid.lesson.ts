import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'css',
  topicId: 'css-grid',
  title: 'CSS Grid',
  level: 'intermediate',
  minutes: 50,
  summary: 'Two-dimensional layout: columns and rows, the fr unit, named areas, automatic placement, responsive grids without media queries, and subgrid.',

  definition: [
    'CSS Grid divides a container into columns and rows and places its children in the cells. It controls both directions at the same time.',
    'A track is a column or a row. The lines between tracks are numbered from 1. An area is a rectangle of one or more cells.',
  ],
  why: [
    'A page frame with header, sidebar, content and footer, or a set of cards with equal columns, needs alignment in two directions.',
    'You describe the layout once on the container. The items need no widths or clearing, and you can rearrange everything in a media query.',
  ],
  internals: [
    'Sizes are worked out in order: fixed lengths first, then content-based tracks such as `auto`, and finally the remaining space is divided among the `fr` tracks.',
    '`1fr` means `minmax(auto, 1fr)`, so a track never becomes smaller than its content\'s minimum. A long word or a wide image can therefore push a column outwards. `minmax(0, 1fr)` gives truly equal columns.',
    'Items without a position are placed automatically, row by row. Rows that you did not define are implicit, and their size comes from `grid-auto-rows`.',
    '`repeat(auto-fill, …)` creates as many columns as fit, including empty ones. `auto-fit` does the same and then collapses the empty columns to zero, so existing items can stretch.',
    'Line numbers can be negative: -1 is the last line of the defined grid. Implicit tracks are not counted.',
    '`subgrid` lets a nested grid use the tracks of its parent, so that the contents of different cards line up.',
  ],
  syntax: [
    {
      title: 'Grid properties',
      level: 'beginner',
      language: 'css',
      code: `.page {
  display: grid;
  grid-template-columns: 240px minmax(0, 1fr);
  grid-template-rows: auto 1fr auto;
  grid-template-areas:
    "header header"
    "side   main"
    "footer footer";
  gap: 16px 24px;                    /* rows, columns */
}
.header { grid-area: header; }

.wide { grid-column: 1 / -1; }       /* from the first to the last line */
.big { grid-column: span 2; grid-row: span 2; }

.cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 220px), 1fr)); }
.center { display: grid; place-items: center; }
.dense { grid-auto-flow: dense; grid-auto-rows: 100px; }`,
    },
  ],
  examples: [
    {
      title: 'A page frame with named areas',
      level: 'beginner',
      language: 'html',
      filename: 'page.html',
      code: `<style>
  body { margin: 0; }
  .page {
    display: grid;
    width: 800px;
    height: 400px;
    grid-template-columns: 200px 1fr;
    grid-template-rows: 60px 1fr 40px;
    grid-template-areas:
      "header header"
      "side main"
      "footer footer";
  }
  header { grid-area: header; }
  nav { grid-area: side; }
  main { grid-area: main; }
  footer { grid-area: footer; }
</style>

<div class="page">
  <header></header>
  <nav></nav>
  <main></main>
  <footer></footer>
</div>

<script>
  for (const area of document.querySelector('.page').children) {
    const { left, top, width, height } = area.getBoundingClientRect();
    console.log(area.tagName.toLowerCase().padEnd(6), \`at \${left},\${top} size \${width}×\${height}\`);
  }
</script>`,
      output: `header at 0,0 size 800×60
nav    at 0,60 size 200×300
main   at 200,60 size 600×300
footer at 0,360 size 800×40`,
      steps: [
        'The template looks like a small drawing of the page.',
        'Each element says which area it belongs to.',
        '`1fr` takes what is left: 800 − 200 = 600px wide, and 400 − 60 − 40 = 300px high.',
        'On a phone you change only `grid-template-columns` and `grid-template-areas`.',
      ],
    },
    {
      title: 'Responsive cards: auto-fill and auto-fit',
      level: 'intermediate',
      language: 'html',
      filename: 'cards.html',
      code: `<style>
  .grid { display: grid; width: 920px; gap: 20px; margin-bottom: 20px; }
  .fill { grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); }
  .fit { grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); }
  .grid div { height: 40px; }
</style>

<div class="grid fill"><div></div><div></div></div>
<div class="grid fit"><div></div><div></div></div>

<script>
  for (const grid of document.querySelectorAll('.grid')) {
    console.log(grid.className, '| columns:', getComputedStyle(grid).gridTemplateColumns,
      '| card:', grid.firstElementChild.offsetWidth);
  }
  const [grid] = document.querySelectorAll('.grid');
  grid.style.width = '500px';
  console.log('at 500px:', getComputedStyle(grid).gridTemplateColumns);
</script>`,
      output: `grid fill | columns: 215px 215px 215px 215px | card: 215
grid fit | columns: 450px 450px 0px 0px | card: 450
at 500px: 240px 240px`,
      steps: [
        'Four columns of 200px and three gaps need 860px, and a fifth would need 1080px. So four fit into 920px.',
        'The free 60px is shared, which gives 215px each.',
        'With `auto-fill`, the two empty columns remain, and the cards keep their size.',
        'With `auto-fit`, the empty columns collapse, and the two cards fill the row.',
        'At 500px there is room for two columns. No media query is needed.',
      ],
    },
    {
      title: 'Aligning card contents with subgrid',
      level: 'advanced',
      language: 'html',
      filename: 'subgrid.html',
      code: `<style>
  .cards { display: grid; width: 600px; grid-template-columns: 1fr 1fr; gap: 0 20px; }
  .card { display: grid; grid-row: span 3; grid-template-rows: subgrid; }
  .card > * { margin: 0; font: 16px/20px sans-serif; }
  .plain .card { grid-template-rows: auto auto auto; align-content: start; }
</style>

<div class="cards plain">
  <article class="card"><h2>Short</h2><p>Text</p><a href="#1">Open</a></article>
  <article class="card"><h2>First line<br>second line</h2><p>Text</p><a href="#2">Open</a></article>
</div>
<div class="cards">
  <article class="card"><h2>Short</h2><p>Text</p><a href="#1">Open</a></article>
  <article class="card"><h2>First line<br>second line</h2><p>Text</p><a href="#2">Open</a></article>
</div>

<script>
  for (const grid of document.querySelectorAll('.cards')) {
    const start = grid.getBoundingClientRect().top;
    const tops = [...grid.querySelectorAll('p')].map((p) => p.getBoundingClientRect().top - start);
    console.log(grid.classList.contains('plain') ? 'own rows:' : 'subgrid: ', 'texts start at', tops.join(' and '));
  }
</script>`,
      output: `own rows: texts start at 20 and 40
subgrid:  texts start at 40 and 40`,
      steps: [
        'In the first grid each card has rows of its own. The longer heading pushes only its own text down.',
        'In the second, each card spans three rows of the outer grid and uses them through `subgrid`.',
        'The heading row is as high as the tallest heading of all cards in that row.',
        'So the texts and links line up although the headings differ in length.',
        'All major browsers have supported subgrid since September 2023.',
      ],
    },
  ],
  lineByLine: [
    { code: 'grid-template-columns: 240px minmax(0, 1fr);', note: 'A fixed sidebar and a content area that can shrink below its content.' },
    { code: 'minmax(min(100%, 220px), 1fr)', note: 'Prevents overflow in containers narrower than 220px.' },
    { code: 'grid-column: 1 / -1;', note: 'Across the full width, whatever the number of columns.' },
    { code: 'grid-template-rows: subgrid;', note: 'Uses the rows of the parent grid.' },
  ],
  realWorld: [
    'The page frame and the card lists of this learning platform are grids.',
    'Dashboards use `span` to give important charts more cells.',
    'Articles use a grid with named lines, so text has a comfortable width while images can extend to the edges.',
  ],
  mistakes: [
    { mistake: 'Using `1fr 1fr` and being surprised by unequal columns.', fix: 'Use `minmax(0, 1fr)`, or add `min-width: 0` to the items.' },
    { mistake: 'Building percentages that ignore the gap.', fix: 'Three columns of 33.33% plus gaps overflow. Use `fr`.' },
    { mistake: 'A name in the template that is not a rectangle.', fix: 'Each area must form one rectangle, or the whole template is invalid.' },
    { mistake: 'Changing the visual order against the HTML.', fix: 'Keyboard order follows the HTML. Use `dense` and explicit positions with care.' },
    { mistake: 'Using Grid for a simple row of buttons.', fix: 'Flexbox with `gap` is simpler.' },
  ],
  bestPractices: [
    'Name the areas of page layouts.',
    'Use `auto-fill` with `minmax` for card lists.',
    'Use `gap` for spacing.',
    'Set `grid-auto-rows` when you do not know the number of rows.',
    'Use the grid overlay in DevTools, which shows line numbers and names.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between Grid and Flexbox?', answer: 'Grid lays out in two dimensions, rows and columns together, and the container defines the structure. Flexbox lays out in one dimension, and the size of the items plays a larger role. Use Grid for page frames and card grids, and Flexbox for toolbars and rows of items.' },
    { level: 'beginner', question: 'What does the fr unit mean?', answer: 'It is a fraction of the free space in the grid after fixed and content-based tracks and gaps have been subtracted. `1fr 2fr` divides the rest in the ratio 1 to 2. A track does not shrink below the minimum size of its content, however.' },
    { level: 'intermediate', question: 'What is the difference between auto-fill and auto-fit?', answer: 'Both create as many columns as fit. `auto-fill` keeps empty columns, so a few items stay at normal size. `auto-fit` collapses empty columns to zero, so the items stretch over the row. The difference is visible only when there are fewer items than columns.' },
    { level: 'intermediate', question: 'What is the implicit grid?', answer: 'It consists of the rows or columns that the browser adds when items do not fit into the grid you defined. Their size comes from `grid-auto-rows` and `grid-auto-columns`, with the default `auto`. Negative line numbers refer only to the explicit grid, so `grid-row: 1 / -1` does not cover implicit rows.' },
    { level: 'advanced', question: 'Why can a 1fr column become wider than its share, and how do you prevent it?', answer: '`1fr` stands for `minmax(auto, 1fr)`. The automatic minimum is the content\'s minimum width, for example a long word, a code block or an image. The track grows to that size and the others get less. Use `minmax(0, 1fr)`, or set `min-width: 0` or `overflow: auto` on the item, so the content scrolls or wraps inside.' },
    { level: 'scenario', question: 'Cards in a row have titles of different length, and design wants all buttons at the same height. What do you do?', answer: 'Grid already makes the cards equally tall. If only the buttons must align at the bottom, make each card a flex column and give the button `margin-top: auto`. If titles and texts must line up too, let each card span several rows and use `grid-template-rows: subgrid`. Do not use fixed heights, because they break with longer translations.' },
    { level: 'production', question: 'How do you make a large dashboard grid both responsive and accessible?', answer: 'Put the widgets in the HTML in a sensible reading order. Use `auto-fill` with `minmax` or container queries for the number of columns, and reduce `span` on small screens. Avoid `dense`, because it can mix up the visual and the tab order. If users can rearrange widgets, change the DOM order and offer a keyboard alternative to dragging. Reserve sizes for widgets that load later to prevent shifts.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Page frame', task: 'Build header, sidebar, main area and footer with named areas, and one column on phones.', expected: 'Only the container\'s template changes between the two layouts.' },
    { level: 'intermediate', title: 'Photo gallery', task: 'Create a gallery in which some photos take two columns and two rows.', expected: 'It has no horizontal scrollbar at 320px, and the keyboard order matches what you see.' },
    { level: 'advanced', title: 'Pricing table', task: 'Build three price cards whose headings, prices, features and buttons line up by using subgrid.', expected: 'Changing the length of any text keeps all rows aligned.' },
  ],
  quiz: [
    { question: 'A 700px grid has columns "100px 1fr 2fr" without gaps. How wide is the last column?', options: ['200px', '300px', '400px', '466px'], answer: 2, explanation: '600px remain. Two of three parts are 400px.' },
    { question: 'Which keyword stretches two cards across a row that has space for four?', options: ['auto-fill', 'auto-fit', 'dense', 'subgrid'], answer: 1, explanation: 'auto-fit collapses the empty columns, so the fr tracks of the two cards grow.' },
    { question: 'What does grid-column: 1 / -1 do?', options: ['Hides the item', 'Spans all explicit columns', 'Places it before the first column', 'Is invalid'], answer: 1, explanation: 'Line -1 is the last line of the explicit grid.' },
  ],
  diagrams: [],
};
