import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'css',
  topicId: 'transforms',
  title: 'Transforms',
  level: 'intermediate',
  minutes: 30,
  summary: 'Moving, rotating, scaling and skewing elements, why the order matters, the origin point, 3D, and what makes transforms cheap to animate.',

  definition: [
    'A transform changes how an element is drawn: moved (`translate`), turned (`rotate`), resized (`scale`) or slanted (`skew`). The layout around it does not change.',
    'The transform origin is the fixed point of the operation, by default the centre of the element.',
  ],
  why: [
    'You can turn an arrow, enlarge a picture on hover or slide in a menu without moving anything else on the page.',
    'Because the layout stays the same, the browser can animate transforms smoothly, even on modest phones.',
  ],
  internals: [
    'The browser calculates layout first and applies the transform while drawing. Other elements see the original place and size. `offsetWidth` gives the original size, and `getBoundingClientRect()` the visible one.',
    'Several functions are combined into one matrix. Each function works in the coordinate system created by the ones before it, so `rotate(90deg) translateX(100px)` moves the element down.',
    'Percentages in `translate` refer to the element itself. `translate(-50%, -50%)` therefore works for any size.',
    'The single properties `translate`, `rotate` and `scale` are applied in that fixed order, before `transform`. They can be changed separately.',
    'A transform creates a stacking context and becomes the containing block for fixed and absolute descendants.',
    'When a transform is animated, the element usually gets its own layer, and the graphics card moves the finished picture. For 3D, `perspective` on the parent sets the distance of the viewer.',
    'Inline elements such as a plain `<span>` cannot be transformed. Use `inline-block`.',
  ],
  syntax: [
    {
      title: 'Transform functions',
      level: 'beginner',
      language: 'css',
      code: `.a { transform: translate(20px, -10px); }
.b { transform: rotate(45deg); }
.c { transform: scale(1.1); }
.d { transform: skewX(-10deg); }
.e { transform: translateX(100px) rotate(45deg); }   /* the order matters */

.f { translate: 0 -4px; rotate: 10deg; scale: 1.05; } /* separate properties */
.g { transform-origin: top left; }

.scene { perspective: 800px; }
.card { transform-style: preserve-3d; transform: rotateY(180deg); }
.card > * { backface-visibility: hidden; }`,
    },
  ],
  examples: [
    {
      title: 'Moving without touching the layout',
      level: 'beginner',
      language: 'html',
      filename: 'translate.html',
      code: `<style>
  body { margin: 0; }
  div { width: 100px; height: 50px; }
  .moved { transform: translateY(20px) scale(2); }
</style>

<div class="moved" id="a"></div>
<div id="b"></div>

<script>
  const a = document.getElementById('a');
  const seen = a.getBoundingClientRect();
  console.log('layout size:', a.offsetWidth, '×', a.offsetHeight);
  console.log('visible size:', seen.width, '×', seen.height);
  console.log('visible top:', seen.top);
  console.log('next element:', document.getElementById('b').getBoundingClientRect().top);
</script>`,
      output: `layout size: 100 × 50
visible size: 200 × 100
visible top: -5
next element: 50`,
      steps: [
        'The box is drawn twice as large, but the layout still counts 100 × 50.',
        'Scaling works from the centre: 25px extra at the top and at the bottom. With the shift of 20px, the visible top is 20 − 25 = −5.',
        'The next element stays at 50px, as if nothing had happened, and may be covered.',
        'If neighbours should move, change the layout instead.',
      ],
    },
    {
      title: 'Why the order matters',
      level: 'intermediate',
      language: 'javascript',
      filename: 'order.mjs',
      code: `// A 2D matrix [a, b, c, d, e, f], as in CSS matrix()
const translate = (x, y) => [1, 0, 0, 1, x, y];
const rotate = (deg) => {
  const r = (deg * Math.PI) / 180;
  return [Math.cos(r), Math.sin(r), -Math.sin(r), Math.cos(r), 0, 0];
};
const scale = (s) => [s, 0, 0, s, 0, 0];

const multiply = ([a, b, c, d, e, f], [g, h, i, j, k, l]) => [
  a * g + c * h, b * g + d * h,
  a * i + c * j, b * i + d * j,
  a * k + c * l + e, b * k + d * l + f,
];
const combine = (...list) => list.reduce(multiply);
const centre = (m) => [m[4], m[5]].map((n) => Math.round(n) + 0).join(', ');

console.log('translate, rotate →', centre(combine(translate(100, 0), rotate(90))));
console.log('rotate, translate →', centre(combine(rotate(90), translate(100, 0))));
console.log('scale, translate  →', centre(combine(scale(2), translate(100, 0))));
console.log('translate, scale  →', centre(combine(translate(100, 0), scale(2))));`,
      output: `translate, rotate → 100, 0
rotate, translate → 0, 100
scale, translate  → 200, 0
translate, scale  → 100, 0`,
      runnable: true,
      steps: [
        'The output shows where the centre of the element ends up.',
        'Moving first and turning afterwards leaves it 100px to the right, turned in place.',
        'Turning first also turns the axes, so "100px to the right" then points down.',
        'Scaling first also enlarges the following movement to 200px.',
        'A useful habit: write `translate` first, then `rotate`, then `scale`. The separate properties use exactly that order.',
      ],
    },
    {
      title: 'A card that turns over',
      level: 'advanced',
      language: 'html',
      filename: 'flip.html',
      code: `<style>
  .scene { perspective: 800px; width: 240px; height: 140px; }
  .card { position: relative; height: 100%; transform-style: preserve-3d; transition: transform 300ms; }
  .card.flipped { transform: rotateY(180deg); }
  .side { position: absolute; inset: 0; backface-visibility: hidden; }
  .front { background: #c7d7fe; }
  .back { background: #d1fadf; transform: rotateY(180deg); }
  @media (prefers-reduced-motion: reduce) { .card { transition: none; } }
</style>

<div class="scene">
  <div class="card">
    <div class="side front">What is CSS?</div>
    <div class="side back" inert>A language for design</div>
  </div>
</div>
<button type="button" aria-pressed="false">Show answer</button>

<script>
  const card = document.querySelector('.card');
  const button = document.querySelector('button');
  const [front, back] = document.querySelectorAll('.side');

  button.addEventListener('click', () => {
    const flipped = card.classList.toggle('flipped');
    button.setAttribute('aria-pressed', flipped);
    front.inert = flipped;
    back.inert = !flipped;
    console.log(flipped ? 'answer' : 'question', '| readable:', front.inert ? back.textContent : front.textContent);
  });
  button.click();
  button.click();
</script>`,
      output: `answer | readable: A language for design
question | readable: What is CSS?`,
      steps: [
        '`perspective` on the parent gives depth. Smaller values look more dramatic.',
        '`preserve-3d` keeps both sides in the same 3D space.',
        'The back is already turned by 180 degrees, so it faces forwards once the card turns.',
        '`backface-visibility: hidden` hides whichever side faces away.',
        'That is only visual. `inert` also removes the hidden side from the tab order and from screen readers.',
        'With reduced motion, the sides change without turning.',
      ],
    },
  ],
  lineByLine: [
    { code: 'transform: translate(-50%, -50%);', note: 'Percentages refer to the element itself. Combined with `top: 50%; left: 50%` it centres an absolute element.' },
    { code: 'transform-origin: top left;', note: 'The point that stays in place while turning or scaling.' },
    { code: 'transform: none;', note: 'Different from `translate(0)`: it creates no stacking context.' },
    { code: 'getBoundingClientRect()', note: 'Includes transforms; for a turned element it is the enclosing rectangle.' },
  ],
  realWorld: [
    'Drag and drop, carousels and bottom sheets move elements with `translate` while the finger moves.',
    'The FLIP technique animates layout changes: measure the first and last position, move the element back with a transform, and then transition to `none`.',
    'Map applications scale and move large layers with transforms and load sharper tiles afterwards.',
  ],
  mistakes: [
    { mistake: 'Overwriting a transform on hover, as in `transform: scale(1.1)` on an element centred with `translate`.', fix: 'The second value replaces the first. Use the separate properties `scale` and `translate`.' },
    { mistake: 'Transforming an inline `<span>`.', fix: 'Set `display: inline-block`.' },
    { mistake: 'Expecting neighbours to make room.', fix: 'Transforms do not change layout.' },
    { mistake: 'Scaling text or bitmaps strongly.', fix: 'They can look blurred. Change the real size in the end state.' },
    { mistake: 'Placing a fixed dialog inside a transformed element.', fix: 'It is then fixed to that element. Move it to the top layer or to the body.' },
  ],
  bestPractices: [
    'Use transforms for movement, and layout properties for real changes of size and position.',
    'Prefer the separate properties when several states are combined.',
    'Use `will-change` only for a short time and only when measurement shows a benefit.',
    'Keep hover movement small: a few pixels or 2 to 5 percent.',
    'Offer a version without movement.',
  ],
  interview: [
    { level: 'beginner', question: 'Which transform functions do you know?', answer: '`translate()` moves, `rotate()` turns, `scale()` changes the size and `skew()` slants an element. They can be combined in one `transform` property. There are 3D versions such as `rotateY()` and `translateZ()`.' },
    { level: 'beginner', question: 'What is the difference between moving an element with translate and with top or left?', answer: '`translate` moves only the drawing, works for any position value and is cheap to animate. `top` and `left` need a position other than `static` and cause a new layout. Percentages also differ: in `translate` they refer to the element, in `top` and `left` to the containing block.' },
    { level: 'intermediate', question: 'Why does the order of transform functions matter?', answer: 'Each function changes the coordinate system for those that follow. After `rotate(90deg)`, the x axis points down, so `translateX(100px)` moves the element down. Matrix multiplication is not commutative, which is the mathematical reason.' },
    { level: 'intermediate', question: 'Why are transforms and opacity cheap to animate?', answer: 'They do not affect layout, and the content does not have to be painted again. The browser can draw the element once as a layer and let the compositor, often on the graphics card, move or fade it. That can continue even while JavaScript is busy on the main thread.' },
    { level: 'advanced', question: 'Which side effects does a transform have on other elements?', answer: 'Any value other than `none` creates a stacking context, so `z-index` inside is isolated. The element becomes the containing block for `position: fixed` and `absolute` descendants. Visible overflow still counts for scrolling, so a shifted element can create a scrollbar. Too many layers also use graphics memory.' },
    { level: 'scenario', question: 'A centred modal jumps to the lower right when its opening animation starts. Why?', answer: 'It is centred with `transform: translate(-50%, -50%)`, and the animation sets its own `transform`, such as `scale(0.9)`. That replaces the translation during the animation. Use the separate `scale` property in the animation, or centre in another way, for example with `inset: 0; margin: auto` or the native `<dialog>`.' },
    { level: 'production', question: 'How do you animate the reordering of a list without poor performance?', answer: 'Use FLIP: read all positions first, change the DOM, read the new positions, and then set a transform on each item that moves it back visually. Start a transition to `none`. Reading everything before writing avoids forced layouts. Limit it to visible items, and skip it with reduced motion. The View Transitions API does the same with a name per item where it is supported. Move focus sensibly and announce the new order.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Arrow', task: 'Turn the arrow of a `<details>` element when it is open.', expected: 'It turns around its centre and nothing else moves.' },
    { level: 'intermediate', title: 'Clock', task: 'Draw an analogue clock with three hands using `transform-origin`.', expected: 'All hands turn around the centre, and the time is available as text.' },
    { level: 'advanced', title: 'FLIP', task: 'Animate the sorting of 20 list items with the FLIP technique.', expected: 'No layout work appears in the frames during the animation.' },
  ],
  quiz: [
    { question: 'An element has "rotate(90deg) translateX(50px)". In which direction does it move?', options: ['Right', 'Down', 'Left', 'Up'], answer: 1, explanation: 'The rotation turns the x axis, which then points down.' },
    { question: 'What does 50% refer to in translateX(50%)?', options: ['The viewport', 'The parent', 'The element\'s own width', 'The font size'], answer: 2, explanation: 'Percentages in translate are based on the element\'s own box.' },
    { question: 'Which value does offsetWidth report for a 100px box with scale(2)?', options: ['50', '100', '200', '0'], answer: 1, explanation: 'offsetWidth is the layout size. The visible size comes from getBoundingClientRect().' },
  ],
  diagrams: [],
};
