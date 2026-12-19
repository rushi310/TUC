import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'css',
  topicId: 'shadows',
  title: 'Shadows',
  level: 'beginner',
  minutes: 20,
  summary: 'box-shadow, text-shadow and drop-shadow(), building natural depth from several layers, and animating shadows cheaply.',

  definition: [
    '`box-shadow` draws a shadow of the element\'s box. Its values are horizontal offset, vertical offset, blur, spread and colour, and optionally `inset` for a shadow inside.',
    '`text-shadow` does the same for letters, without spread. The filter `drop-shadow()` follows the visible shape of an element, including transparent parts of an image.',
  ],
  why: [
    'Shadows suggest height. A menu with a shadow seems to float above the page, and people understand that it can be closed.',
    'Used consistently, they create order. Used everywhere, they make a page look dirty.',
  ],
  internals: [
    'A shadow takes no space and does not react to clicks. It lies behind the element, directly above the background of its surroundings, and follows `border-radius`.',
    'The blur value is spread half outwards and half inwards from the edge. A blur of 20px fades from 10px inside to 10px outside.',
    'Spread makes the shadow larger or smaller than the box. A negative value hides it at the sides, so it appears only below.',
    'Several shadows are separated by commas, and the first is on top.',
    'Changing a shadow forces the browser to repaint the area in every frame. Large blurs are costly. Changing the `opacity` of a separate layer is much cheaper, because the graphics card can do it.',
    'Real shadows consist of a small, dark contact shadow and a large, soft one. Two or three layers therefore look more natural than one.',
  ],
  syntax: [
    {
      title: 'Shadow forms',
      level: 'beginner',
      language: 'css',
      code: `/* x  y  blur  spread  colour */
.a { box-shadow: 0 4px 12px 0 rgb(0 0 0 / 0.15); }
.b { box-shadow: inset 0 1px 3px rgb(0 0 0 / 0.2); }      /* inside */
.ring { box-shadow: 0 0 0 3px #a4bcfd; }                  /* only spread: a ring */

/* Two layers: close and far */
.raised {
  box-shadow: 0 1px 2px rgb(0 0 0 / 0.1), 0 8px 24px -4px rgb(0 0 0 / 0.12);
}

.title { text-shadow: 0 1px 2px rgb(0 0 0 / 0.6); }       /* x y blur colour */
.logo { filter: drop-shadow(0 2px 4px rgb(0 0 0 / 0.3)); } /* follows transparency */`,
    },
  ],
  examples: [
    {
      title: 'A shadow takes no space',
      level: 'beginner',
      language: 'html',
      filename: 'shadow.html',
      code: `<style>
  .card { width: 200px; height: 60px; box-shadow: 0 10px 30px 5px rgb(0 0 0 / 0.3); }
  .next { height: 20px; }
</style>

<div class="card"></div>
<div class="next"></div>

<script>
  const card = document.querySelector('.card');
  const next = document.querySelector('.next');
  console.log('size:', card.offsetWidth, '×', card.offsetHeight);
  console.log('gap below:', next.getBoundingClientRect().top - card.getBoundingClientRect().bottom);
  console.log('computed:', getComputedStyle(card).boxShadow);
</script>`,
      output: `size: 200 × 60
gap below: 0
computed: rgba(0, 0, 0, 0.3) 0px 10px 30px 5px`,
      steps: [
        'The shadow is 10px lower, has a blur of 30px and is 5px larger on each side.',
        'The size of the card does not change, and the next element starts directly below it.',
        'You therefore need margin or gap, so that the shadow has room.',
        'A shadow colour with alpha works on every background.',
      ],
    },
    {
      title: 'Elevation levels as tokens',
      level: 'intermediate',
      language: 'html',
      filename: 'elevation.html',
      code: `<style>
  :root {
    --shadow-color: 220 40% 20%;
    --shadow-1: 0 1px 2px hsl(var(--shadow-color) / 0.2);
    --shadow-2: 0 1px 2px hsl(var(--shadow-color) / 0.15), 0 4px 12px hsl(var(--shadow-color) / 0.12);
    --shadow-3: 0 2px 4px hsl(var(--shadow-color) / 0.12), 0 16px 40px hsl(var(--shadow-color) / 0.18);
  }
  .card { box-shadow: var(--shadow-1); }
  .menu { box-shadow: var(--shadow-2); }
  .dialog { box-shadow: var(--shadow-3); }

  @media (prefers-color-scheme: dark) {
    :root { --surface-raised: #1d2230; }
    .menu, .dialog { background: var(--surface-raised); border: 1px solid #344054; }
  }
</style>

<div class="card">Card</div>
<div class="menu">Menu</div>
<div class="dialog">Dialog</div>

<script>
  for (const name of ['card', 'menu', 'dialog']) {
    const shadow = getComputedStyle(document.querySelector('.' + name)).boxShadow;
    console.log(name, '→', shadow.split(/,(?![^(]*\\))/).length, 'layer(s)');
  }
</script>`,
      output: `card → 1 layer(s)
menu → 2 layer(s)
dialog → 2 layer(s)`,
      steps: [
        'Three levels are enough for most products: resting, floating and on top of everything.',
        'A slightly blue shadow colour looks more natural than pure black.',
        'Higher levels are larger and softer, as with a real object further from the table.',
        'On dark backgrounds shadows are hardly visible. Raised areas become lighter and get a thin border instead.',
        'The script splits the value at commas outside brackets, to count the layers.',
      ],
    },
    {
      title: 'A smooth hover shadow',
      level: 'advanced',
      language: 'html',
      filename: 'hover-shadow.html',
      code: `<style>
  .card { position: relative; width: 200px; height: 100px; border-radius: 12px; background: white; isolation: isolate; }
  .card::after {
    content: "";
    position: absolute;
    inset: 0;
    z-index: -1;
    border-radius: inherit;
    box-shadow: 0 16px 40px rgb(0 0 0 / 0.3);
    opacity: 0;
    transition: opacity 200ms ease;
  }
  .card:hover::after, .card:focus-within::after { opacity: 1; }
  @media (prefers-reduced-motion: reduce) { .card::after { transition: none; } }
</style>

<div class="card"><button type="button">Open</button></div>

<script>
  const card = document.querySelector('.card');
  const layer = () => getComputedStyle(card, '::after');
  console.log('at rest:', layer().opacity, '| radius:', layer().borderTopLeftRadius);
  card.querySelector('button').focus();
  console.log('is changing:', layer().transitionProperty);
  setTimeout(() => console.log('after 300 ms:', layer().opacity), 300);
</script>`,
      output: `at rest: 0 | radius: 12px
is changing: opacity
after 300 ms: 1`,
      steps: [
        'The large shadow is already drawn on a pseudo-element, but it is invisible.',
        'On hover, only `opacity` changes, which the graphics card handles without painting the shadow again.',
        '`isolation: isolate` keeps the layer with `z-index: -1` behind the card but above the page.',
        '`border-radius: inherit` makes the shadow follow the corners.',
        '`:focus-within` gives keyboard users the same effect.',
      ],
    },
  ],
  lineByLine: [
    { code: '0 4px 12px 0 rgb(0 0 0 / 0.15)', note: 'x, y, blur, spread and colour. Two lengths are the minimum.' },
    { code: '0 8px 24px -4px', note: 'The negative spread keeps the shadow below the box.' },
    { code: 'filter: drop-shadow(…)', note: 'Has no spread and follows the transparent outline of PNG and SVG images.' },
    { code: 'z-index: -1;', note: 'Places the layer behind the content of the same stacking context.' },
  ],
  realWorld: [
    'Design systems number their levels. Material Design, for example, gives each component a fixed elevation.',
    'Sticky headers get a small shadow once the page is scrolled, to separate them from the content.',
    'A list with many animated blur shadows can stutter on cheaper phones. The Performance panel shows this as long paint times.',
  ],
  mistakes: [
    { mistake: 'Hard black shadows such as `5px 5px 5px black`.', fix: 'Use low opacity, more blur and only a vertical offset.' },
    { mistake: 'Light coming from different directions.', fix: 'Use the same direction everywhere, normally from above.' },
    { mistake: 'Using only a shadow to show focus or an edge.', fix: 'It disappears in forced-colours mode. Add an outline or a border.' },
    { mistake: 'Animating `box-shadow` on many elements.', fix: 'Change the opacity of a separate layer.' },
    { mistake: 'Clipped shadows.', fix: 'A parent has `overflow: hidden`. Give it padding or remove the overflow.' },
  ],
  bestPractices: [
    'Define three to five levels as variables.',
    'Combine a close and a far shadow.',
    'Match the level to the meaning, not to taste.',
    'Use lighter surfaces in dark mode.',
    'Use `drop-shadow()` only for irregular shapes, since it is more expensive.',
  ],
  interview: [
    { level: 'beginner', question: 'What do the values of box-shadow mean?', answer: 'In order: horizontal offset, vertical offset, blur radius, spread radius and colour. The last two lengths are optional. `inset` moves the shadow inside the box. Several shadows can be given with commas.' },
    { level: 'beginner', question: 'Does box-shadow change the size of an element?', answer: 'No. It is only painted and takes no part in the layout. Neighbours do not move, and the shadow may overlap them. It also does not react to clicks.' },
    { level: 'intermediate', question: 'What is the difference between box-shadow and filter: drop-shadow()?', answer: '`box-shadow` follows the rectangular box and its rounded corners. `drop-shadow()` follows the visible pixels, so the shadow of a transparent PNG has the shape of the picture. `drop-shadow()` has no spread or inset and costs more to render.' },
    { level: 'intermediate', question: 'How can a shadow be used as a ring or border?', answer: 'Set both offsets and the blur to 0 and use only spread: `box-shadow: 0 0 0 3px blue`. It takes no space and follows the corners. Several rings are possible. For focus, also keep an `outline`, because shadows are removed in forced-colours mode.' },
    { level: 'advanced', question: 'Why is animating box-shadow expensive, and what is the alternative?', answer: 'Every frame needs a new paint of the blurred area, and its cost grows with blur and size. Put the final shadow on a pseudo-element and animate only its `opacity`, which the compositor does without painting. For lifting effects combine it with `transform`.' },
    { level: 'scenario', question: 'In dark mode, your cards and dialogs look flat. What do you change?', answer: 'Dark shadows on a dark background are hardly visible. Show height with the surface colour: the higher the element, the lighter it is. Add a thin, slightly lighter border. A stronger shadow can remain for dialogs, together with a backdrop. Control all of this through tokens, so components do not need a special rule for dark mode.' },
    { level: 'production', question: 'A product has 60 different shadows in its CSS. How do you tidy this up?', answer: 'Extract all values with a script and group similar ones. Agree with design on a few levels and what each is for. Publish tokens and replace the old values, starting with shared components, and check with visual tests. Then add a lint rule that allows only tokens in `box-shadow`. Document the one or two justified exceptions, such as focus rings.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Three cards', task: 'Design three levels of height and show them side by side.', expected: 'The difference is visible at first glance, and light always comes from above.' },
    { level: 'intermediate', title: 'Scroll header', task: 'Add a shadow to a sticky header only after the page has been scrolled.', expected: 'No shadow at the top, and no scroll listener that runs on every event.' },
    { level: 'advanced', title: 'Measure it', task: 'Animate 100 cards once with `box-shadow` and once with the opacity technique, with CPU slowdown.', expected: 'Frame rates and paint times for both versions.' },
  ],
  quiz: [
    { question: 'What does "box-shadow: 0 0 0 4px red" draw?', options: ['A blurred shadow', 'A solid ring 4px wide', 'Nothing', 'An inner shadow'], answer: 1, explanation: 'Only the spread is set, so a sharp copy extends 4px beyond the box on all sides.' },
    { question: 'Which shadow follows the shape of a transparent PNG?', options: ['box-shadow', 'text-shadow', 'filter: drop-shadow()', 'outline'], answer: 2, explanation: 'The filter works on visible pixels instead of the box.' },
    { question: 'Which property should you animate for a cheap shadow effect?', options: ['box-shadow blur', 'opacity of a layer that has the shadow', 'margin', 'border-width'], answer: 1, explanation: 'Opacity is handled by the compositor without repainting the shadow.' },
  ],
  diagrams: ['css-box-model'],
};
