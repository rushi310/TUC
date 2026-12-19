import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'css',
  topicId: 'positioning',
  title: 'Positioning',
  level: 'beginner',
  minutes: 35,
  summary: 'The five position values, how to find the containing block, why sticky sometimes fails, and when not to use positioning at all.',

  definition: [
    'The `position` property decides how an element is placed. `static` is the default and follows normal flow. `relative`, `absolute`, `fixed` and `sticky` let you move it with `top`, `right`, `bottom` and `left`, or the shorthand `inset`.',
    'The containing block is the rectangle those distances are measured from. Finding it is the key to understanding positioning.',
  ],
  why: [
    'Some things must lie over others or stay in view: a badge on an icon, a close button in a corner, a header that remains visible while scrolling.',
    'It is not a tool for general page layout. Flexbox and Grid react to their content, and positioned elements do not.',
  ],
  internals: [
    '`relative`: the element keeps its place in the flow and is only drawn with an offset. Others do not move.',
    '`absolute`: the element leaves the flow and takes no space. Its containing block is the padding box of the nearest ancestor with a position other than `static`. Without one, it is the area of the first screen.',
    '`fixed`: like absolute, but relative to the viewport. An ancestor with `transform`, `filter` or `perspective` becomes the containing block instead, which is a common surprise.',
    '`sticky`: the element behaves normally until it would cross the given edge of its nearest scroll container. Then it stays there until its parent ends. It needs an offset such as `top: 0`.',
    'An absolute element without a width shrinks to fit its content. With opposite sides set, such as `inset: 0`, it stretches between them.',
  ],
  syntax: [
    {
      title: 'Position values',
      level: 'beginner',
      language: 'css',
      code: `.card { position: relative; }          /* reference for children */

.badge { position: absolute; top: 8px; right: 8px; }
.overlay { position: absolute; inset: 0; }        /* all four sides */
.help { position: fixed; bottom: 16px; right: 16px; }
.header { position: sticky; top: 0; }`,
    },
  ],
  examples: [
    {
      title: 'A badge on a card',
      level: 'beginner',
      language: 'html',
      filename: 'badge.html',
      code: `<style>
  .card { position: relative; width: 300px; height: 150px; background: #eef2ff; }
  .badge { position: absolute; top: 10px; right: 10px; background: #b42318; color: white; }
</style>

<div class="card">
  <span class="badge">New</span>
  <h2 style="margin: 0">HTML Course</h2>
</div>

<script>
  const card = document.querySelector('.card').getBoundingClientRect();
  const badge = document.querySelector('.badge').getBoundingClientRect();
  const heading = document.querySelector('h2').getBoundingClientRect();
  console.log('from top:', badge.top - card.top, '| from right:', card.right - badge.right);
  console.log('heading starts at the top:', heading.top === card.top);
</script>`,
      output: `from top: 10 | from right: 10
heading starts at the top: true`,
      steps: [
        '`position: relative` on the card makes it the reference. The card itself does not move.',
        'The badge is placed 10px from the card\'s top and right edges.',
        'The badge takes no space in the flow, so the heading starts at the top as if the badge did not exist.',
        'If you remove `relative` from the card, the badge moves to the corner of the page.',
      ],
    },
    {
      title: 'A sticky header and what breaks it',
      level: 'intermediate',
      language: 'html',
      filename: 'sticky.html',
      code: `<style>
  body { margin: 0; }
  .head { position: sticky; top: 0; height: 40px; background: #3538cd; }
  .long { height: 3000px; }
  .clip { overflow: hidden; }
</style>

<section>
  <div class="head" id="works"></div>
  <div class="long"></div>
</section>
<section class="clip">
  <div class="head" id="broken"></div>
  <div class="long"></div>
</section>

<script>
  const topOf = (id) => document.getElementById(id).getBoundingClientRect().top;
  scrollTo(0, 500);
  console.log('works:', topOf('works'));
  scrollTo(0, 3540);
  console.log('broken:', topOf('broken'));
</script>`,
      output: `works: 0
broken: -500`,
      steps: [
        'After scrolling 500px, the first header is still at the top of the viewport.',
        'The second section starts at 3040px. Scrolled to 3540px, its header should stick as well.',
        'It does not, because `overflow: hidden` makes the section the scroll container for its header, and that section itself never scrolls.',
        'Use `overflow: clip` on the section instead. It cuts off content without creating a scroll container.',
        'Other reasons for failure: no `top` value, or a parent that is only as tall as the header.',
      ],
    },
    {
      title: 'Why fixed is sometimes not fixed',
      level: 'advanced',
      language: 'html',
      filename: 'fixed.html',
      code: `<style>
  body { margin: 0; }
  .panel { margin-top: 200px; height: 2000px; }
  .moved { transform: translateX(0); }
  .fab { position: fixed; top: 10px; left: 0; width: 20px; height: 20px; }
</style>

<div class="panel"><div class="fab" id="a"></div></div>
<div class="panel moved"><div class="fab" id="b"></div></div>

<script>
  const topOf = (id) => document.getElementById(id).getBoundingClientRect().top;
  console.log('before scroll:', topOf('a'), topOf('b'));
  scrollTo(0, 300);
  console.log('after scroll:', topOf('a'), topOf('b'));
</script>`,
      output: `before scroll: 10 2410
after scroll: 10 2110`,
      steps: [
        'A is fixed relative to the viewport and stays at 10px.',
        'B has an ancestor with a `transform`. Even one that moves nothing makes that ancestor the containing block.',
        'B therefore sits 10px below the top of its panel and scrolls away with it.',
        'This happens with modals inside animated containers. Render them at the end of `<body>`, or use `<dialog>` with `showModal()`, which is in the top layer.',
      ],
    },
  ],
  lineByLine: [
    { code: 'position: relative;', note: 'Often used without offsets, only as a reference for absolute children.' },
    { code: 'inset: 0;', note: 'Short for top, right, bottom and left: 0.' },
    { code: 'position: sticky; top: 0;', note: 'Without `top` (or another side) it never sticks.' },
    { code: 'overflow: clip;', note: 'Cuts off content without breaking sticky children.' },
  ],
  realWorld: [
    'Table headers, section titles in long lists and the side navigation of this platform use `position: sticky`.',
    'Menus and tooltips must not be cut off at the edge of the screen. Libraries such as Floating UI calculate this, and CSS anchor positioning is the native solution in newer browsers.',
    'A fixed header can cover headings reached by a fragment link. `scroll-padding-top` on `html` prevents it.',
  ],
  mistakes: [
    { mistake: 'Building a page layout with absolute positions.', fix: 'Use Grid or Flexbox. Absolute elements do not react to content and overlap when text grows.' },
    { mistake: 'Forgetting `position: relative` on the parent.', fix: 'The child then uses a more distant ancestor. Set it on the intended container.' },
    { mistake: 'Setting `top` on a static element.', fix: 'Offsets work only with other position values.' },
    { mistake: 'A sticky element that does nothing.', fix: 'Check for `overflow` on every ancestor and for a missing `top`.' },
    { mistake: 'Covering content on phones with fixed bars.', fix: 'Reserve space with padding and consider `env(safe-area-inset-bottom)`.' },
  ],
  bestPractices: [
    'Use normal flow, Flexbox and Grid first.',
    'Keep an absolute element and its reference in the same component.',
    'Prefer `sticky` to `fixed` for headers, because it keeps its space.',
    'Use `<dialog>` and popovers for overlays.',
    'Make sure the focused element is never hidden behind a sticky bar.',
  ],
  interview: [
    { level: 'beginner', question: 'Explain the values of the position property.', answer: '`static` is normal flow. `relative` moves the element visually but keeps its space. `absolute` removes it from the flow and places it relative to the nearest positioned ancestor. `fixed` is relative to the viewport. `sticky` acts normally until a scroll limit is reached and then stays in place inside its parent.' },
    { level: 'beginner', question: 'What is an absolutely positioned element positioned relative to?', answer: 'To the nearest ancestor whose `position` is not `static`, using its padding box. That is why parents often get `position: relative`. If there is none, the initial containing block is used, which is the area of the first screen.' },
    { level: 'intermediate', question: 'What is the difference between fixed and sticky?', answer: 'A fixed element leaves the flow, takes no space and always stays in the same place in the viewport. A sticky element keeps its space, starts in its normal position and sticks only while its parent is in view. Sticky is usually better for headers, as nothing has to be moved out of its way.' },
    { level: 'intermediate', question: 'Why might position: sticky not work?', answer: 'Common reasons are a missing `top`, `bottom`, `left` or `right`, an ancestor with `overflow: hidden`, `auto` or `scroll` that becomes the scroll container, or a parent with no extra height to move in. In a flex or grid container, the item may be stretched to full height; `align-self: start` fixes that.' },
    { level: 'advanced', question: 'When is a fixed element not relative to the viewport?', answer: 'When an ancestor has a `transform`, `perspective`, `filter` or `backdrop-filter`, `contain: paint` or a `will-change` that names one of them. That ancestor becomes the containing block, so the element scrolls with it. Move the element elsewhere in the DOM or use the top layer through `<dialog>` or the Popover API.' },
    { level: 'scenario', question: 'A dropdown in a table row is cut off at the bottom of the table. How do you fix it?', answer: 'The table wrapper probably has `overflow: auto` for sideways scrolling, and that clips absolute children too. A higher `z-index` cannot help. Take the menu out of that container: use the Popover API, which puts it in the top layer, with anchor positioning or a positioning library. Close it on scroll or update its position, and open it upwards when there is no space below.' },
    { level: 'production', question: 'What do you consider when adding a fixed bottom bar to a mobile site?', answer: 'Add equal padding at the end of the page, so the bar never covers the last content. Respect the safe area on phones with rounded screens. Check the on-screen keyboard, because fixed elements may jump or hide the focused field. Set `scroll-padding-bottom`, so focused elements stay visible, as WCAG 2.4.11 requires. Keep it small at high zoom, and consider `sticky` at the end of the content instead.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Notification badge', task: 'Place a round badge with a number on the corner of a bell icon.', expected: 'It stays in place when the icon changes size and is announced with useful text.' },
    { level: 'intermediate', title: 'Sticky sections', task: 'Build a contact list with letter headings that stick while their section is visible.', expected: 'Each heading is pushed out by the next one, without JavaScript.' },
    { level: 'advanced', title: 'Find the containing block', task: 'Write a function that returns the containing block of any absolute or fixed element.', expected: 'It handles positioned ancestors and transforms, checked against `offsetParent`.' },
  ],
  quiz: [
    { question: 'Which value keeps the element\'s original space?', options: ['absolute', 'fixed', 'relative', 'None of these'], answer: 2, explanation: 'Relative positioning moves only the drawing. Absolute and fixed elements leave the flow.' },
    { question: 'A parent has overflow: hidden. What happens to a sticky child during page scroll?', options: ['It sticks as usual', 'It does not stick to the viewport', 'It becomes fixed', 'It disappears'], answer: 1, explanation: 'The parent becomes its scroll container, and that parent does not scroll.' },
    { question: 'What is inset: 0 the same as?', options: ['margin: 0', 'padding: 0', 'top, right, bottom and left: 0', 'width: 0'], answer: 2, explanation: 'inset is the shorthand for the four offset properties.' },
  ],
  diagrams: [],
};
