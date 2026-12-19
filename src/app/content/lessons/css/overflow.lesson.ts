import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'css',
  topicId: 'overflow',
  title: 'Overflow',
  level: 'beginner',
  minutes: 30,
  summary: 'What happens when content is larger than its box: showing, cutting, scrolling, shortening text with an ellipsis, and stopping pages from scrolling sideways.',

  definition: [
    'Overflow happens when content does not fit into its box. The `overflow` property says what to do: show it (`visible`, the default), cut it off (`hidden`, `clip`) or let the user scroll (`auto`, `scroll`).',
    'An element that can be scrolled, even only by script, is called a scroll container. `hidden`, `auto` and `scroll` all create one. `clip` does not.',
  ],
  why: [
    'Real content is rarely as short as in the design. Long names, large tables and translated text will not fit.',
    'Unplanned overflow is also the usual reason why a page moves sideways on a phone.',
  ],
  internals: [
    'A box overflows when its size is limited, by `height`, `max-height` or a narrow parent, and the content needs more. Without a limit, a block simply grows in height.',
    '`overflow-x` and `overflow-y` can differ, but `visible` cannot be combined with a scrolling value: it becomes `auto`. So `overflow-x: hidden` also makes the vertical direction scrollable. With `clip` this does not happen.',
    'Flex items have `min-width: auto` and do not shrink below their content. A long word can therefore push a flex item out of its container. `min-width: 0` allows it to shrink. Grid columns of `1fr` act the same, and `minmax(0, 1fr)` solves it.',
    '`text-overflow: ellipsis` needs three things: `overflow` other than `visible`, `white-space: nowrap`, and a limited width.',
    'A scroll container is also the reference for `position: sticky` and the area in which scroll snapping and `overscroll-behavior` work.',
  ],
  syntax: [
    {
      title: 'Overflow tools',
      level: 'beginner',
      language: 'css',
      code: `.log { max-height: 200px; overflow: auto; }       /* scrollbar only when needed */

.one-line {                                       /* Long title tha… */
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.three-lines {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  overflow: hidden;
}

.text { overflow-wrap: anywhere; }                /* break long words if necessary */
.panel { overscroll-behavior: contain; }          /* do not scroll the page behind */
.page { scrollbar-gutter: stable; }               /* keep space for the scrollbar */`,
    },
  ],
  examples: [
    {
      title: 'visible, hidden and auto',
      level: 'beginner',
      language: 'html',
      filename: 'overflow.html',
      code: `<style>
  .box { width: 200px; height: 50px; border: 1px solid; }
  .visible { overflow: visible; }
  .hidden { overflow: hidden; }
  .auto { overflow: auto; }
  .content { height: 120px; }
</style>

<div class="box visible"><div class="content">A</div></div>
<div class="box hidden"><div class="content">B</div></div>
<div class="box auto"><div class="content">C</div></div>

<script>
  for (const box of document.querySelectorAll('.box')) {
    box.scrollTop = 30;
    console.log(box.className, '| box', box.clientHeight, '| content', box.scrollHeight, '| scrolled', box.scrollTop);
  }
</script>`,
      output: `box visible | box 50 | content 120 | scrolled 0
box hidden | box 50 | content 120 | scrolled 30
box auto | box 50 | content 120 | scrolled 30`,
      steps: [
        'Each box is 50px high, and the content needs 120px.',
        'With `visible`, the content is drawn over whatever comes below. The box cannot be scrolled.',
        'With `hidden`, there is no scrollbar, but a script can still scroll it. Focusing an element inside can do so as well.',
        '`auto` lets the user scroll.',
        'An element overflows when `scrollHeight` is greater than `clientHeight`.',
      ],
    },
    {
      title: 'An ellipsis inside a flex row',
      level: 'intermediate',
      language: 'html',
      filename: 'ellipsis.html',
      code: `<style>
  .row { display: flex; width: 240px; gap: 8px; }
  .name { overflow-wrap: normal; white-space: nowrap; text-overflow: ellipsis; }
  .fixed .name { overflow: hidden; min-width: 0; }
  .size { flex: none; }
</style>

<div class="row"><span class="name">annual-financial-report-2026-final-version.pdf</span><span class="size">2 MB</span></div>
<div class="row fixed"><span class="name">annual-financial-report-2026-final-version.pdf</span><span class="size">2 MB</span></div>

<script>
  for (const row of document.querySelectorAll('.row')) {
    const size = row.querySelector('.size').getBoundingClientRect();
    console.log(row.className + ':', size.right > row.getBoundingClientRect().right + 1 ? 'size pushed out' : 'size visible');
  }
</script>`,
      output: `row: size pushed out
row fixed: size visible`,
      steps: [
        'In the first row, the name does not shrink below its content, so the file size is pushed out of the row.',
        'In the second, `overflow: hidden` and `min-width: 0` allow the name to shrink.',
        'The text is then too long for its box, and `text-overflow` draws the three dots.',
        'Show the full name somewhere else, for example on the detail page. A `title` attribute does not reach touch or keyboard users.',
      ],
    },
    {
      title: 'Finding what makes the page scroll sideways',
      level: 'advanced',
      language: 'html',
      filename: 'find-overflow.html',
      code: `<style>
  body { margin: 0; }
  .hero { width: calc(100vw + 40px); height: 20px; }
  .table { overflow-x: auto; }
  .wide { width: 3000px; height: 20px; }
</style>

<div class="hero"></div>
<div class="table"><div class="wide"></div></div>

<script>
  function findOverflow(root = document.body) {
    const limit = document.documentElement.clientWidth;
    const scrolls = (el) => el !== document.body && getComputedStyle(el).overflowX !== 'visible';
    const found = [];
    for (const el of root.querySelectorAll('*')) {
      if (el.getBoundingClientRect().right <= limit) continue;
      let parent = el.parentElement;
      while (parent && !scrolls(parent)) parent = parent.parentElement;
      if (!parent) found.push(el.className); // nothing contains it
    }
    return found;
  }

  const page = document.documentElement;
  console.log('page scrolls sideways:', page.scrollWidth > page.clientWidth);
  console.log('caused by:', findOverflow().join(', '));
</script>`,
      output: `page scrolls sideways: true
caused by: hero`,
      steps: [
        'The page overflows when `scrollWidth` of the root is larger than `clientWidth`.',
        'Every element that reaches past the right edge is a suspect.',
        'The wide table content is ignored, because its wrapper scrolls by itself.',
        'The hero remains. `100vw` includes the width of a classic scrollbar, so even a plain `width: 100vw` can overflow. `width: 100%` is safer.',
        'Run the function in the console on a phone-sized window.',
      ],
    },
  ],
  lineByLine: [
    { code: 'overflow: auto;', note: 'Shows scrollbars only when they are needed. `scroll` always reserves them.' },
    { code: 'min-width: 0;', note: 'The most common fix for overflowing flex items.' },
    { code: 'overflow-wrap: anywhere;', note: 'Breaks long addresses and words only when they would not fit.' },
    { code: 'overscroll-behavior: contain;', note: 'Stops the page from moving when the end of a list is reached.' },
  ],
  realWorld: [
    'Wide tables and code samples are put in their own scrollable area, so the page itself stays still. This platform does it for both.',
    'Chat windows scroll to the newest message by setting `scrollTop = scrollHeight`, but only if the user was already at the bottom.',
    'Carousels can be built from a scroll container with `scroll-snap-type`, without a library.',
  ],
  mistakes: [
    { mistake: 'Setting `overflow-x: hidden` on `body` to stop sideways scrolling.', fix: 'Find the element that is too wide. Hiding it can cut off content and break `position: sticky`.' },
    { mistake: 'Giving text containers a fixed height.', fix: 'Use `min-height`, so longer text and larger fonts fit.' },
    { mistake: 'Making a scrollable area that the keyboard cannot reach.', fix: 'Add `tabindex="0"`, a role and a label if it contains nothing focusable.' },
    { mistake: 'Using `overflow: hidden` to contain floats.', fix: 'Use `display: flow-root`.' },
    { mistake: 'Shortening important text.', fix: 'Let it wrap. Cut only text that can be read in full elsewhere.' },
  ],
  bestPractices: [
    'Test with very long words, long names and large font sizes.',
    'Let blocks grow unless there is a reason for a limit.',
    'Avoid scroll areas inside scroll areas.',
    'Use `clip` when you only want to cut off and never scroll.',
    'Check every page at a width of 320px.',
  ],
  interview: [
    { level: 'beginner', question: 'What are the values of the overflow property?', answer: '`visible` lets content spill out and is the default. `hidden` cuts it off, `scroll` always allows scrolling and reserves scrollbars, `auto` does so only when needed, and `clip` cuts off without allowing any scrolling, even by script.' },
    { level: 'beginner', question: 'How do you shorten text with three dots?', answer: 'Combine `white-space: nowrap`, `overflow: hidden` and `text-overflow: ellipsis` on an element with a limited width. For several lines use `-webkit-line-clamp` with its companion properties, which all major browsers support.' },
    { level: 'intermediate', question: 'Why does text-overflow: ellipsis not work in a flex item?', answer: 'Flex items have an automatic minimum width, so they do not become narrower than their content, and then nothing is cut off. Set `min-width: 0` on the flex item, or `overflow: hidden` on it. If the text is nested deeper, every flex item on the way needs it.' },
    { level: 'intermediate', question: 'What is the difference between overflow: hidden and overflow: clip?', answer: 'Both cut off content. `hidden` creates a scroll container, so scripts and focus can scroll it, and sticky children refer to it. `clip` creates none, so sticky keeps working, and it can apply to one axis while the other stays visible. `overflow-clip-margin` can move the cutting edge outwards.' },
    { level: 'advanced', question: 'What happens with overflow-x: hidden and overflow-y: visible?', answer: 'The specification does not allow that combination. If one axis is `hidden`, `auto` or `scroll`, then `visible` on the other is computed as `auto`. The element becomes scrollable vertically and may show a scrollbar or cut off menus. Use `overflow-x: clip`, which does leave the other axis visible.' },
    { level: 'scenario', question: 'On phones, your page can be moved sideways by a few pixels. How do you find the cause?', answer: 'In a narrow window compare `scrollWidth` and `clientWidth` of the root, then list elements whose right edge lies outside. Typical causes are `100vw`, fixed widths, long words, negative margins and flex items that cannot shrink. Adding `outline: 1px solid red` to everything also makes them visible. Fix that element, and add a test that checks for sideways overflow at 320px.' },
    { level: 'production', question: 'How do you make a scrollable region accessible?', answer: 'Keyboard users must be able to reach and scroll it. If it has no focusable content, give it `tabindex="0"`, a role such as `region` and a name. Keep the focus outline visible inside the clipped area and the scrollbars visible enough to notice. Avoid scrolling in both directions for text at 400 percent zoom, as WCAG 1.4.10 requires, with exceptions for tables and maps. Do not trap the wheel in small areas.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Comment box', task: 'Create a comment list with a maximum height of 300px that scrolls only when needed.', expected: 'With two comments there is no scrollbar, and with twenty there is.' },
    { level: 'intermediate', title: 'File list', task: 'Build rows with icon, long file name and size. The name is shortened and the size stays visible.', expected: 'It works at 280px width with a 100-character name.' },
    { level: 'advanced', title: 'Overflow test', task: 'Turn the overflow finder into an automated test for several pages at 320px.', expected: 'The test fails and names the element when one is too wide.' },
  ],
  quiz: [
    { question: 'Which condition is NOT needed for a one-line ellipsis?', options: ['white-space: nowrap', 'overflow other than visible', 'A limited width', 'position: relative'], answer: 3, explanation: 'Position plays no role. The other three are all required.' },
    { question: 'Which value cuts off content without creating a scroll container?', options: ['hidden', 'clip', 'auto', 'scroll'], answer: 1, explanation: 'clip forbids all scrolling, so sticky elements inside keep their outer reference.' },
    { question: 'A flex item with long text does not shrink. What usually helps?', options: ['min-width: 0', 'z-index: 1', 'float: left', 'display: block'], answer: 0, explanation: 'It removes the automatic minimum size that equals the content.' },
  ],
  diagrams: ['css-box-model'],
};
