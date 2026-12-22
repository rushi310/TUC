import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'css',
  topicId: 'float',
  title: 'Float',
  level: 'beginner',
  minutes: 25,
  summary: 'Letting text flow around an image, containing and clearing floats, and reading old float layouts so you can replace them.',

  definition: [
    '`float` moves an element to the left or right side of its container, and the text that follows flows around it, as in a newspaper.',
    '`clear` tells an element not to sit beside earlier floats but to start below them.',
  ],
  why: [
    'Wrapping text around an image is still best done with float. Flexbox and Grid cannot do it.',
    'For about fifteen years, floats were also used for whole page layouts, because nothing better existed. You will find them in older projects, so you need to understand them.',
  ],
  internals: [
    'A floated element is taken out of normal flow and moved up and sideways until it touches the edge of the container or another float. Its display becomes block-like, so width and height work even on a `<span>`.',
    'Blocks that follow behave as if the float were not there, and their background runs behind it. Only their lines of text become shorter to make room.',
    'A container does not count floats in its height. If it contains only floats, its height is zero. This is the famous collapse.',
    'A container with a new block formatting context does include its floats. `display: flow-root` creates one without side effects. A block formatting context beside a float does not go under it either, but takes the remaining width.',
    'Floats have no effect on flex and grid items.',
  ],
  syntax: [
    {
      title: 'Float, clear and shape',
      level: 'beginner',
      language: 'css',
      code: `.photo { float: left; margin: 0 16px 8px 0; }
.note  { float: inline-end; width: 200px; }   /* right in English, left in Arabic */

.footer { clear: both; }          /* start below all floats */
.article { display: flow-root; }  /* contain floats */

.avatar {
  float: left;
  width: 120px; height: 120px;
  border-radius: 50%;
  shape-outside: circle();        /* text follows the circle */
}

/* Old technique you will meet in existing code */
.clearfix::after { content: ""; display: table; clear: both; }`,
    },
  ],
  examples: [
    {
      title: 'Text around an image',
      level: 'beginner',
      language: 'html',
      filename: 'article.html',
      code: `<style>
  body { margin: 0; }
  article { width: 400px; }
  .photo { float: left; width: 100px; height: 60px; margin-right: 16px; background: #c7d7fe; }
  p { margin: 0; }
</style>

<article>
  <div class="photo"></div>
  <p>Pune is a city in Maharashtra. It is known for its universities, its software companies and
     its long history, and many students move there every year to study engineering and computing.</p>
</article>

<script>
  const p = document.querySelector('p');
  const range = document.createRange();
  range.selectNodeContents(p);
  const lines = [...range.getClientRects()];
  console.log('paragraph box starts at', p.getBoundingClientRect().left);
  console.log('first line starts at', lines[0].left);
  console.log('last line starts at', lines.at(-1).left);
</script>`,
      output: `paragraph box starts at 0
first line starts at 116
last line starts at 0`,
      steps: [
        'The photo moves to the left edge of the article.',
        'The box of the paragraph still starts at 0 and lies behind the photo.',
        'Only its lines are shortened. The first begins after 100px of photo and 16px of margin.',
        'Below the photo, the lines use the full width again.',
      ],
    },
    {
      title: 'The collapsed container',
      level: 'intermediate',
      language: 'html',
      filename: 'collapse.html',
      code: `<style>
  .col { float: left; width: 100px; height: 80px; }
  .clearfix::after { content: ""; display: table; clear: both; }
  .root { display: flow-root; }
</style>

<div id="plain"><div class="col"></div><div class="col"></div></div>
<p style="clear: both"></p>
<div id="old" class="clearfix"><div class="col"></div><div class="col"></div></div>
<div id="new" class="root"><div class="col"></div><div class="col"></div></div>

<script>
  for (const id of ['plain', 'old', 'new']) {
    console.log(id, document.getElementById(id).offsetHeight);
  }
</script>`,
      output: `plain 0
old 80
new 80`,
      steps: [
        'The first container holds only floats, so its height is 0. A background or border would seem to be missing.',
        'The clearfix adds an invisible element that starts below the floats and stretches the container.',
        '`flow-root` gives the same result with one declaration.',
        'You can replace clearfix classes with `flow-root` without changing anything else.',
      ],
    },
    {
      title: 'Replacing a float layout with Grid',
      level: 'advanced',
      language: 'html',
      filename: 'migrate.html',
      code: `<style>
  body { margin: 0; }
  .old { display: flow-root; width: 800px; }
  .old .side { float: left; width: 200px; }
  .old .main { margin-left: 220px; }

  .new { display: grid; grid-template-columns: 200px 1fr; gap: 20px; width: 800px; }
</style>

<div class="old">
  <div class="side">Menu</div>
  <div class="main">Content<br>on<br>several<br>lines</div>
</div>
<div class="new">
  <div class="side">Menu</div>
  <div class="main">Content<br>on<br>several<br>lines</div>
</div>

<script>
  for (const name of ['old', 'new']) {
    const side = document.querySelector('.' + name + ' .side').getBoundingClientRect();
    const main = document.querySelector('.' + name + ' .main').getBoundingClientRect();
    console.log(name, '| main', main.left, main.width, '| equal height', side.height === main.height);
  }
</script>`,
      output: `old | main 220 580 | equal height false
new | main 220 580 | equal height true`,
      steps: [
        'Both versions place the main area at 220px with a width of 580px.',
        'In the old one, the width of the sidebar appears twice: as `width: 200px` and inside `margin-left: 220px`. Change one and the layout breaks.',
        'With Grid, the gap and the column are written once, on the container.',
        'Grid items stretch to the same height, so the sidebar\'s background reaches the bottom.',
        'Float columns often needed tricks such as background images to imitate this.',
      ],
    },
  ],
  lineByLine: [
    { code: 'float: left;', note: 'The element must come before the text in the HTML.' },
    { code: 'margin: 0 16px 8px 0;', note: 'The distance to the text belongs on the float, as margin.' },
    { code: 'clear: both;', note: 'Works on block elements and refers to earlier floats in the same formatting context.' },
    { code: 'shape-outside: circle();', note: 'Text follows the shape. It works only on floats with a size.' },
  ],
  realWorld: [
    'Magazine-style articles float images and quotations, and switch the float off on small screens, where the text column would be too narrow.',
    'Bootstrap 3 and earlier used float grids. Version 4 changed to Flexbox.',
    'Outlook on Windows ignores much of modern CSS, so emails still use tables or aligned images rather than floats.',
  ],
  mistakes: [
    { mistake: 'Using floats for new page layouts.', fix: 'Use Grid or Flexbox.' },
    { mistake: 'Forgetting to contain floats.', fix: 'Add `display: flow-root` to the container.' },
    { mistake: 'Placing the float after the text in the HTML.', fix: 'Move it before. It can only influence the lines next to it and below.' },
    { mistake: 'Setting `float` on a flex item.', fix: 'It is ignored there. Use auto margins.' },
    { mistake: 'Keeping the float on phones.', fix: 'Set `float: none` below a certain width, or narrow lines of one or two words appear.' },
  ],
  bestPractices: [
    'Use floats only to wrap text.',
    'Give the floated element a width and a margin.',
    'Prefer `inline-start` and `inline-end` for pages in several languages.',
    'Replace clearfix code with `flow-root`.',
    'Replace old layouts one area at a time.',
  ],
  interview: [
    { level: 'beginner', question: 'What does the float property do?', answer: 'It moves an element to the left or right of its container and lets text flow around it. It was designed for images in articles. It was later used for complete layouts, a job now done by Flexbox and Grid.' },
    { level: 'beginner', question: 'What does clear: both do?', answer: 'It makes an element start below all earlier left and right floats instead of beside them. It is typically used for a footer after floated columns, or inside the clearfix technique.' },
    { level: 'intermediate', question: 'Why does a parent collapse when its children are floated?', answer: 'Floats are out of normal flow, and a normal block calculates its height from content in flow. With only floats inside, that height is zero. If the parent starts a new block formatting context, for example with `display: flow-root`, its floats are included.' },
    { level: 'intermediate', question: 'What is the clearfix, and what replaces it?', answer: 'It is a pseudo-element with `content: ""`, `display: table` and `clear: both`, placed at the end of a container so that the container wraps its floats. Today `display: flow-root` does it in one line. The old trick `overflow: hidden` also works but cuts off shadows and menus.' },
    { level: 'advanced', question: 'How does a float affect the boxes that follow it?', answer: 'The block boxes that follow ignore the float and take the full width, so their background extends behind it. Only their line boxes are shortened. An element with its own block formatting context is different: its box must not overlap the float, so it becomes narrower or moves below. The old two-column technique with `overflow: hidden` on the second column was based on that.' },
    { level: 'scenario', question: 'In an old project, the third of three floated columns drops to the next line. Why?', answer: 'The total width is more than the container. Often the columns are 33.33% wide with padding or borders and `box-sizing: content-box`. Vertical margins are not the reason, but horizontal ones count. Set `box-sizing: border-box` as a quick fix. A second cause is unequal heights: a tall column can catch the next row. Grid solves both, so replace it if you may.' },
    { level: 'production', question: 'How would you migrate a large float-based layout to Grid?', answer: 'Take screenshots of important pages at several widths first. Begin with the outer page frame, then move inwards area by area. Set `display: grid` on the container; floats and clears on its children stop having an effect, but their widths and margins still count and must be removed. Check that the DOM order is sensible for keyboard users, since floats often hid a strange order. Delete unused classes after each step.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Illustrated article', task: 'Write an article with one image on the left and a quotation on the right, both with text around them.', expected: 'On a phone, both appear above the text at full width.' },
    { level: 'intermediate', title: 'Three repairs', task: 'Build a collapsed container and repair it with clearfix, `overflow` and `flow-root`.', expected: 'You can show one case in which the `overflow` version causes damage.' },
    { level: 'advanced', title: 'Modernise', task: 'Convert a three-column float layout with header and footer to Grid.', expected: 'Screenshots match, and the new version has fewer lines of CSS.' },
  ],
  quiz: [
    { question: 'What is float still the right tool for?', options: ['Page columns', 'Navigation bars', 'Text flowing around an image', 'Vertical centring'], answer: 2, explanation: 'Flexbox and Grid cannot wrap text around an element.' },
    { question: 'What height has a normal block that contains only floats?', options: ['The height of the tallest float', 'The sum of all heights', 'Zero', '100%'], answer: 2, explanation: 'Floats are out of flow and do not count unless the block contains its floats.' },
    { question: 'What does float: left do on a flex item?', options: ['Moves it left', 'Nothing', 'Removes it from the container', 'Wraps text around it'], answer: 1, explanation: 'Float is ignored for the children of flex and grid containers.' },
  ],
  diagrams: [],
};
