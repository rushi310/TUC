import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'css',
  topicId: 'units',
  title: 'Units',
  level: 'beginner',
  minutes: 30,
  summary: 'px, em, rem, percentages, viewport and container units, and fluid sizes with min(), max() and clamp().',

  definition: [
    'A unit says how a length is measured. `px` is absolute. `em`, `rem`, `%`, `vw` and others are relative: the result depends on a font size, a parent or the screen.',
    'The functions `min()`, `max()` and `clamp()` combine several lengths and let the browser choose.',
  ],
  why: [
    'Relative units let a design follow the user. Someone who sets a larger default font gets larger text with `rem`, but not with `px`.',
    'They also save media queries. One line with `clamp()` can replace several breakpoints.',
  ],
  internals: [
    'A CSS pixel is not a pixel of the hardware. On many phones one CSS pixel covers 2 × 2 or 3 × 3 device pixels.',
    '`rem` is the font size of the root element, normally 16px, or what the user has chosen. `em` is the font size of the element itself. Only when used in `font-size` does it refer to the parent.',
    'A percentage refers to something different for each property: width to the width of the containing block, height to its height (if that is defined), and `line-height` to the font size.',
    '`1vw` is 1 percent of the viewport width. On phones the address bar appears and disappears, so there are three heights: `svh` (small), `lvh` (large) and `dvh` (dynamic). `vh` behaves like the large one.',
    '`cqi` is 1 percent of the inline size of the nearest query container. `ch` is the width of the character 0, and `ex` is the height of a small x.',
    'In `calc()`, plus and minus need spaces around them.',
  ],
  syntax: [
    {
      title: 'Units and functions',
      level: 'beginner',
      language: 'css',
      code: `html { font-size: 100%; }          /* respect the user's setting */
h1 { font-size: 2rem; }            /* 32px with the default setting */
.btn { padding: 0.5em 1em; }       /* grows with the button's own text */
.text { max-width: 65ch; }         /* about 65 characters per line */
.hero { min-height: 100svh; }      /* fits on a phone with the address bar visible */
.col { width: 50%; }

.box { width: min(100%, 600px); }              /* never wider than 600px */
.side { width: max(200px, 25%); }              /* never narrower than 200px */
h2 { font-size: clamp(1.5rem, 1rem + 2vw, 2.5rem); }   /* minimum, ideal, maximum */
.main { width: calc(100% - 240px); }`,
    },
  ],
  examples: [
    {
      title: 'em and rem',
      level: 'beginner',
      language: 'html',
      filename: 'em-rem.html',
      code: `<style>
  html { font-size: 16px; }
  .outer { font-size: 20px; }
  .em { font-size: 1.5em; padding: 1em; }
  .rem { font-size: 1.5rem; padding: 1rem; }
</style>

<div class="outer">
  <p class="em">em</p>
  <p class="rem">rem</p>
</div>

<script>
  for (const p of document.querySelectorAll('p')) {
    const s = getComputedStyle(p);
    console.log(p.textContent, '| font', s.fontSize, '| padding', s.paddingTop);
  }
</script>`,
      output: `em | font 30px | padding 30px
rem | font 24px | padding 16px`,
      steps: [
        'For `font-size`, `em` uses the parent: 1.5 × 20 = 30px.',
        'For other properties, `em` uses the element\'s own font size, which is now 30px. So the padding is 30px.',
        '`rem` always uses the root: 1.5 × 16 = 24px, and a padding of 16px.',
        'Use `rem` for font sizes, and `em` for space that should grow with the text of a component.',
      ],
    },
    {
      title: 'A fluid heading with clamp()',
      level: 'intermediate',
      language: 'javascript',
      filename: 'clamp.mjs',
      code: `// The same calculation as clamp(1.5rem, 1rem + 2vw, 2.5rem)
const REM = 16;
const clamp = (min, ideal, max) => Math.max(min, Math.min(ideal, max));
const size = (viewport) => clamp(1.5 * REM, 1 * REM + 0.02 * viewport, 2.5 * REM);

for (const width of [320, 600, 900, 1200, 1600]) {
  console.log(width + 'px wide →', size(width) + 'px');
}

// Find the formula for a straight line between two points
function fluid(minSize, maxSize, minWidth, maxWidth) {
  const slope = (maxSize - minSize) / (maxWidth - minWidth);
  const start = minSize - slope * minWidth;
  const r = (n) => Number(n.toFixed(4));
  return \`clamp(\${r(minSize / REM)}rem, \${r(start / REM)}rem + \${r(slope * 100)}vw, \${r(maxSize / REM)}rem)\`;
}
console.log(fluid(20, 36, 320, 1120));`,
      output: `320px wide → 24px
600px wide → 28px
900px wide → 34px
1200px wide → 40px
1600px wide → 40px
clamp(1.25rem, 0.85rem + 2vw, 2.25rem)`,
      runnable: true,
      steps: [
        'The middle value grows with the screen. The other two are its limits.',
        'At 320px the ideal would be 22.4px, so the minimum of 24px is used.',
        'From 1200px on, the maximum of 40px applies.',
        '`fluid` calculates the middle value for any two sizes and widths.',
        'Keep a `rem` part in the middle value. With `vw` only, the text would not grow when the user zooms.',
      ],
    },
    {
      title: 'Container units and percentages',
      level: 'advanced',
      language: 'html',
      filename: 'container.html',
      code: `<!doctype html>
<style>
  .slot { container-type: inline-size; }
  .wide { width: 600px; }
  .narrow { width: 200px; }
  .card h3 { font-size: clamp(16px, 8cqi, 32px); }
  .ratio { width: 50%; padding-top: 25%; }
  .tall { height: 50%; }
</style>

<div class="slot wide"><div class="card"><h3>Title</h3></div></div>
<div class="slot narrow"><div class="card"><h3>Title</h3></div></div>
<div class="wide"><div class="ratio"></div><div class="tall">Text</div></div>

<script>
  for (const h of document.querySelectorAll('h3')) console.log('heading', getComputedStyle(h).fontSize);
  const ratio = document.querySelector('.ratio');
  console.log('ratio box', ratio.offsetWidth, '×', ratio.offsetHeight);
  console.log('height: 50% used?', document.querySelector('.tall').offsetHeight > 100);
</script>`,
      output: `heading 32px
heading 16px
ratio box 300 × 150
height: 50% used? false`,
      steps: [
        '`8cqi` is 8 percent of the container: 48px in the wide slot, limited to 32px.',
        'In the narrow slot it is exactly 16px. The same component adapts to its place, not to the screen.',
        '`padding-top: 25%` refers to the width of the parent, 600px, so the box is 150px high. Today `aspect-ratio: 2 / 1` says this more clearly.',
        'The parent of `.tall` has no defined height, so 50 percent of it is unknown, and the height stays automatic. Without the doctype, the page would run in quirks mode, where old rules resolve such a height against the window.',
      ],
    },
  ],
  lineByLine: [
    { code: 'max-width: 65ch;', note: 'Keeps lines at a comfortable reading length.' },
    { code: 'clamp(1.5rem, 1rem + 2vw, 2.5rem)', note: 'Minimum, preferred value, maximum.' },
    { code: 'min(100%, 600px)', note: '`min()` sets an upper limit, since the smaller value wins.' },
    { code: 'calc(100% - 240px)', note: 'The spaces around the minus sign are required.' },
  ],
  realWorld: [
    'Design systems give type and spacing scales in `rem`, so everything follows the browser setting.',
    'Full-screen sections on phones use `svh` or `dvh`, because `100vh` hides the bottom behind the address bar.',
    'Component libraries use container units, so the same card works in a sidebar and in the main area.',
  ],
  mistakes: [
    { mistake: 'Setting font sizes in `px`.', fix: 'Use `rem`, so that the user\'s font setting has an effect.' },
    { mistake: 'Writing `html { font-size: 62.5% }` to make 1rem = 10px without thinking of the rest.', fix: 'Everything that relies on 16px becomes too small, including third-party parts. Leave the root at 100%.' },
    { mistake: 'Nesting `em` font sizes.', fix: 'They multiply. Use `rem`.' },
    { mistake: 'Using only `vw` for text.', fix: 'Combine it with `rem` inside `clamp()`.' },
    { mistake: '`calc(100%-20px)` without spaces.', fix: 'This is invalid. Write `calc(100% - 20px)`.' },
  ],
  bestPractices: [
    '`rem` for text and spacing, `em` for padding inside components, `px` for thin borders.',
    'Use `ch` for text width.',
    'Prefer `max-width` and `min-height` to fixed sizes.',
    'Choose `svh` when content must be visible at once.',
    'Test with a browser font size of 24px and a zoom of 200 percent.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between em and rem?', answer: '`rem` is always relative to the font size of the root element. `em` is relative to the font size of the current element, or of its parent when used in `font-size`. Nested `em` font sizes multiply, so `rem` is more predictable for text.' },
    { level: 'beginner', question: 'What is the difference between absolute and relative units?', answer: 'Absolute units such as `px` have a fixed size in CSS terms. Relative units such as `rem`, `%` and `vw` depend on something else: a font size, a parent or the viewport. Relative units adapt to screens and to user settings.' },
    { level: 'intermediate', question: 'What do clamp(), min() and max() do?', answer: '`min()` picks the smallest of its values, so it sets an upper limit. `max()` picks the largest and sets a lower limit. `clamp(min, preferred, max)` combines both. They accept mixed units and calculations, and often remove the need for media queries.' },
    { level: 'intermediate', question: 'Why does height: 100% often have no effect?', answer: 'A percentage height needs a containing block with a definite height. If the parent\'s height comes from its content, the percentage is treated as `auto`. Define the height on the parents, or use flex or grid stretching, or `min-height: 100svh` for a full-screen section.' },
    { level: 'advanced', question: 'What are svh, lvh and dvh, and which would you choose?', answer: 'They are viewport heights for browsers whose bars come and go. `svh` assumes all bars are visible, `lvh` assumes they are hidden, and `dvh` follows the current state. Use `svh` for a first screen that must fit completely. `dvh` suits app-like layouts but changes during scrolling, which can make content move.' },
    { level: 'scenario', question: 'Users who enlarge their browser\'s font size report that your site does not change. What is wrong?', answer: 'Font sizes are probably set in `px`, or the root has a fixed pixel size, which makes every `rem` fixed too. Remove the pixel size from `html`, convert text to `rem`, and replace fixed heights with `min-height` so larger text fits. Consider breakpoints in `em`, so the layout changes with the font size. Test with a setting of 24px.' },
    { level: 'production', question: 'How would you introduce a fluid type scale in a product?', answer: 'Decide sizes for a small and a large screen together with design, calculate the `clamp()` values with a script, and publish them as tokens such as `--step-2`. Keep a `rem` part in every formula, and check that text reaches 200 percent at zoom, as WCAG 1.4.4 requires. Keep body text almost constant and let only headings grow. For components in narrow places, base it on container units. Compare screenshots at several widths.' },
  ],
  assignments: [
    { level: 'beginner', title: 'From px to rem', task: 'Convert all font sizes and spacing of a page to `rem`.', expected: 'At 16px nothing changes, and at 24px everything grows in proportion.' },
    { level: 'intermediate', title: 'Fluid heading', task: 'Create a heading of 28px at 360px width and 48px at 1280px width, with one line of CSS.', expected: 'Measured values match at both widths.' },
    { level: 'advanced', title: 'Component in two places', task: 'Build a card whose heading and spacing follow its container.', expected: 'It looks right in a 250px sidebar and an 800px main area without media queries.' },
  ],
  quiz: [
    { question: 'A parent has font-size 20px. The child has font-size 2em and margin 1em. How large is the margin?', options: ['16px', '20px', '40px', '32px'], answer: 2, explanation: 'The child\'s font size is 40px, and em in other properties refers to the element itself.' },
    { question: 'Which expression limits a box to at most 600px?', options: ['max(100%, 600px)', 'min(100%, 600px)', 'calc(100% + 600px)', '600vw'], answer: 1, explanation: 'min() always picks the smaller value, so it never exceeds 600px.' },
    { question: 'Which unit is 1% of the width of a query container?', options: ['vw', 'ch', 'cqw', 'rem'], answer: 2, explanation: 'cqw is container query width. cqi is the same in horizontal writing.' },
  ],
  diagrams: [],
};
