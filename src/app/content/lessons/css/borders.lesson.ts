import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'css',
  topicId: 'borders',
  title: 'Borders',
  level: 'beginner',
  minutes: 20,
  summary: 'Border width, style and colour, rounded corners, and when an outline is the better choice, especially for focus.',

  definition: [
    'A border is a line around the padding of an element. It has a width, a style and a colour.',
    'An outline looks similar but is drawn outside the border and takes no space. `border-radius` rounds the corners of the background and border.',
  ],
  why: [
    'Borders show where a field, card or table cell begins and ends. Input fields especially need a visible edge.',
    'Outlines are the browser\'s way of showing keyboard focus, and nothing on the page moves when they appear.',
  ],
  internals: [
    'The initial `border-style` is `none`, and then the width counts as 0. That is why `border: 2px red` shows nothing.',
    'With `box-sizing: content-box`, a border makes the element larger. With `border-box`, it is taken from the inside. An outline changes the size in neither case.',
    'A corner is a quarter of an ellipse. `border-radius: 50%` uses half of the width and half of the height, which gives a circle for a square. If radii are too large for a side, all of them are reduced by the same factor. That is why `999px` makes a pill shape.',
    'The inner radius is the outer radius minus the border width. For nested boxes, the inner radius should be the outer one minus the padding.',
    'Rounded corners do not cut off children. For that you need `overflow: hidden` or `clip`.',
    'Modern browsers draw outlines along rounded corners.',
  ],
  syntax: [
    {
      title: 'Border, radius and outline',
      level: 'beginner',
      language: 'css',
      code: `.a { border: 1px solid #d0d5dd; }                /* width style colour */
.b { border-bottom: 2px dashed currentColor; }
.c { border-inline-start: 4px solid #3538cd; }   /* left in English */

.d { border-radius: 8px; }
.e { border-radius: 8px 8px 0 0; }               /* top-left, top-right, bottom-right, bottom-left */
.pill { border-radius: 999px; }
.circle { width: 64px; aspect-ratio: 1; border-radius: 50%; }

:focus-visible { outline: 2px solid #3538cd; outline-offset: 2px; }
table { border-collapse: collapse; }             /* neighbouring cells share a line */`,
    },
  ],
  examples: [
    {
      title: 'Why a border may be missing',
      level: 'beginner',
      language: 'html',
      filename: 'border.html',
      code: `<style>
  #a { border: 3px red; }
  #b { border: 3px solid red; }
  #c { border: solid; color: green; }
</style>

<p id="a">No style</p>
<p id="b">Complete</p>
<p id="c">Only a style</p>

<script>
  for (const p of document.querySelectorAll('p')) {
    const s = getComputedStyle(p);
    console.log(p.id, s.borderTopWidth, s.borderTopStyle, s.borderTopColor);
  }
</script>`,
      output: `a 0px none rgb(255, 0, 0)
b 3px solid rgb(255, 0, 0)
c 3px solid rgb(0, 128, 0)`,
      steps: [
        'The first border has no style, so it stays `none`, and the width is 0.',
        'The colour was accepted, as the output shows, but a border without a style is never drawn.',
        'The second names all three parts.',
        'The third has only a style. The width becomes `medium`, which is 3px, and the colour follows the text.',
      ],
    },
    {
      title: 'Border or outline on focus',
      level: 'intermediate',
      language: 'html',
      filename: 'outline.html',
      code: `<style>
  button { display: block; width: auto; height: 40px; margin: 0; padding: 0 16px; border: 0; box-sizing: content-box; }
  .with-border { border: 4px solid blue; }
  .with-outline { outline: 4px solid blue; outline-offset: 2px; }
</style>

<button type="button" id="one">First</button>
<button type="button" id="two">Second</button>

<script>
  const [one, two] = document.querySelectorAll('button');
  const before = two.getBoundingClientRect().top;
  const moved = () => two.getBoundingClientRect().top - before;

  one.className = 'with-border';
  console.log('border: next button moves', moved(), 'px');
  one.className = 'with-outline';
  console.log('outline: next button moves', moved(), 'px');
</script>`,
      output: `border: next button moves 8 px
outline: next button moves 0 px`,
      steps: [
        'A border of 4px at the top and bottom makes the first button 8px taller, and everything below moves.',
        'The outline is drawn over the surroundings and takes no space.',
        'If you want a border to change colour on hover, give the element a transparent border from the start.',
        '`outline-offset` leaves a gap, which makes the ring easier to see.',
      ],
    },
    {
      title: 'Matching corners in nested boxes',
      level: 'advanced',
      language: 'html',
      filename: 'nested-radius.html',
      code: `<style>
  .card {
    --radius: 20px;
    --space: 8px;
    width: 300px;
    padding: var(--space);
    border-radius: var(--radius);
    background: #c7d7fe;
  }
  .card .picture {
    height: 100px;
    border-radius: calc(var(--radius) - var(--space));
    background: #3538cd;
  }
  .pill { width: 200px; height: 40px; border-radius: 999px; background: #116632; }
</style>

<div class="card"><div class="picture"></div></div>
<div class="pill"></div>

<script>
  console.log('inner radius:', getComputedStyle(document.querySelector('.picture')).borderTopLeftRadius);

  // The browser reduces radii that do not fit: factor = side / sum of both radii
  const { width, height } = document.querySelector('.pill').getBoundingClientRect();
  const factor = Math.min(1, width / (2 * 999), height / (2 * 999));
  console.log('pill radius used:', 999 * factor);
</script>`,
      output: `inner radius: 12px
pill radius used: 20`,
      steps: [
        'With the same radius inside and outside, the space at the corners looks uneven.',
        'Subtracting the padding makes both curves run in parallel: 20 − 8 = 12px.',
        'The pill asks for 999px, but the height is only 40px. The radius is reduced to 20px, exactly half the height.',
        '`50%` would give an ellipse here, because it uses half of the width and half of the height.',
      ],
    },
  ],
  lineByLine: [
    { code: 'border: 1px solid #d0d5dd;', note: 'The order of the parts does not matter, but the style must be present.' },
    { code: 'border-radius: 999px;', note: 'A pill at any height.' },
    { code: 'outline-offset: 2px;', note: 'The gap between the border and the outline. It can be negative.' },
    { code: 'border-collapse: collapse;', note: 'For tables: neighbouring cells share one border.' },
  ],
  realWorld: [
    'Alerts and quotations often have a coloured border on the start side.',
    'Tabs use a transparent bottom border and change only its colour for the active tab, so nothing moves.',
    'In forced-colours mode, shadows disappear but borders stay. A transparent border becomes visible there and marks the edge of a button.',
  ],
  mistakes: [
    { mistake: 'Forgetting the border style.', fix: 'Write `solid`, `dashed` or another style.' },
    { mistake: 'Adding a border on hover that moves the layout.', fix: 'Use a transparent border from the start, or an outline.' },
    { mistake: 'Removing outlines for looks.', fix: 'Replace them with a visible `:focus-visible` style.' },
    { mistake: 'Expecting `border-radius` to cut the image inside.', fix: 'Add `overflow: hidden` to the parent, or round the image as well.' },
    { mistake: 'Very pale input borders.', fix: 'The edge of a field needs a contrast of 3:1 if nothing else shows it.' },
  ],
  bestPractices: [
    'Keep radii in two or three tokens.',
    'Use outlines for focus and borders for structure.',
    'Calculate inner radii.',
    'Use logical sides for right-to-left languages.',
    'Check components in forced-colours mode.',
  ],
  interview: [
    { level: 'beginner', question: 'Which parts does the border shorthand have?', answer: 'Width, style and colour, as in `1px solid red`. The style is necessary, because its default is `none`. Without a width, `medium` (3px) is used, and without a colour, the text colour.' },
    { level: 'beginner', question: 'How do you make a circle and a pill shape?', answer: 'A circle is a square with `border-radius: 50%`. A pill is a rectangle with a very large radius such as `999px`, which the browser reduces to half the height. `50%` on a rectangle gives an ellipse.' },
    { level: 'intermediate', question: 'What is the difference between border and outline?', answer: 'A border is part of the box: it takes space and can differ on each side. An outline is drawn outside, takes no space, is the same on all sides and can have an offset. It is used for focus because the layout does not move.' },
    { level: 'intermediate', question: 'Why does an image stick out of a card with rounded corners?', answer: '`border-radius` rounds the background and border of the card, but does not clip its children. Add `overflow: hidden` or `overflow: clip` to the card, or give the image the same upper corners. Clipping on the card can also cut off focus rings of elements inside.' },
    { level: 'advanced', question: 'What happens if the radii of a box are larger than the box?', answer: 'The browser calculates, for each side, the side length divided by the sum of its two radii. If the smallest result is below 1, all radii are multiplied by it. The corners then just touch each other and keep their proportions. The pill technique is based on this.' },
    { level: 'scenario', question: 'The focus ring of buttons in a toolbar is cut off at the edges. Why, and what do you do?', answer: 'A parent has `overflow: hidden` or `auto`, and outlines outside the visible area are clipped. Give the container a little padding, move the ring inwards with a negative `outline-offset`, or use `overflow: clip` with `overflow-clip-margin`. If the overflow is only there for rounded corners, round the children instead.' },
    { level: 'production', question: 'How do you design a focus indicator that works on every background?', answer: 'Use two colours, for example an outline in a dark colour and a light ring next to it made with `box-shadow`. One of them always has enough contrast. Make it at least 2px thick with an offset, and define it once for all components. Keep the outline, not only the shadow, because shadows vanish in forced-colours mode. Test on light, dark and coloured areas, and make sure sticky bars never cover the focused element.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Alert boxes', task: 'Create info, warning and error boxes with a coloured line on the start side.', expected: 'They are also correct with `dir="rtl"`, and the type is given in text.' },
    { level: 'intermediate', title: 'Stable tabs', task: 'Build tabs with an active underline and a clear focus ring.', expected: 'Nothing moves when you switch or focus.' },
    { level: 'advanced', title: 'Two-colour focus ring', task: 'Create a ring that is visible on white, black and blue areas.', expected: 'At least 3:1 contrast on each, and visible in forced-colours mode.' },
  ],
  quiz: [
    { question: 'What does "border: 2px blue" show?', options: ['A solid blue line', 'A dashed line', 'Nothing', 'A black line'], answer: 2, explanation: 'The style is missing and defaults to none.' },
    { question: 'Which one takes no space in the layout?', options: ['border', 'padding', 'outline', 'margin'], answer: 2, explanation: 'Outlines are painted over the surroundings.' },
    { question: 'An outer box has radius 16px and padding 4px. Which inner radius matches?', options: ['16px', '12px', '20px', '4px'], answer: 1, explanation: 'Inner radius = outer radius − distance, so 16 − 4 = 12px.' },
  ],
  diagrams: ['css-box-model'],
};
