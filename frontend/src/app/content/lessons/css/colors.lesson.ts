import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'css',
  topicId: 'colors',
  title: 'Colors',
  level: 'beginner',
  minutes: 30,
  summary: 'Hex, rgb, hsl and oklch, transparency, mixing colours in CSS, and calculating the contrast that readers need.',

  definition: [
    'A CSS colour can be written in several ways: as a name (`tomato`), in hex (`#ff6347`), or with functions such as `rgb()`, `hsl()` and `oklch()`.',
    'An alpha value sets the opacity of a colour, from 0 (invisible) to 1 (solid).',
  ],
  why: [
    'Colour guides attention and gives a product its identity. It is also a common source of problems, because about one in twelve men has some form of colour blindness.',
    'Choosing the right format makes work easier. In `oklch()` you can create a lighter or darker version by changing one number.',
  ],
  internals: [
    'Screens mix red, green and blue light. `rgb(255 99 71)` gives the amount of each from 0 to 255, and hex is the same three numbers in base 16.',
    '`hsl()` describes hue (an angle), saturation and lightness. It is easy to read, but its lightness is only arithmetic: yellow and blue with the same value look very different in brightness.',
    '`oklch()` uses lightness, chroma (strength of colour) and hue, based on how people see. Equal lightness looks equal. It can also describe colours outside the older sRGB range. If a screen cannot show one, the browser uses the nearest it can.',
    'Contrast is calculated from the relative luminance of two colours, from 1:1 to 21:1. WCAG AA requires 4.5:1 for normal text, and 3:1 for large text, for icons and for the borders of controls.',
    'The keyword `currentColor` is the value of `color` on the same element. Borders and shadows use it by default.',
  ],
  syntax: [
    {
      title: 'Writing colours',
      level: 'beginner',
      language: 'css',
      code: `.a { color: tomato; }
.b { color: #ff6347; }
.c { color: #ff634780; }                     /* the last two digits are alpha */
.d { color: rgb(255 99 71); }
.e { color: rgb(255 99 71 / 50%); }
.f { color: hsl(9 100% 64%); }
.g { color: oklch(0.7 0.19 33); }            /* lightness, chroma, hue */

.h { background: color-mix(in oklch, #3538cd 80%, white); }
.i { background: oklch(from #3538cd calc(l - 0.1) c h); }   /* a darker version */
.j { border: 1px solid currentColor; }

:root { color-scheme: light dark; }
.k { color: light-dark(#101828, #f2f4f7); }  /* one value per scheme */`,
    },
  ],
  examples: [
    {
      title: 'One colour, four notations',
      level: 'beginner',
      language: 'html',
      filename: 'formats.html',
      code: `<style>
  #a { color: tomato; }
  #b { color: #ff6347; }
  #c { color: rgb(255 99 71); }
  #d { color: rgb(255 99 71 / 0.5); }
  #e { color: green; border: 2px solid; }
</style>

<p id="a">name</p>
<p id="b">hex</p>
<p id="c">rgb</p>
<p id="d">alpha</p>
<p id="e">currentColor</p>

<script>
  for (const p of document.querySelectorAll('p')) {
    console.log(p.textContent.padEnd(12), getComputedStyle(p).color);
  }
  console.log('border', getComputedStyle(document.getElementById('e')).borderTopColor);
</script>`,
      output: `name         rgb(255, 99, 71)
hex          rgb(255, 99, 71)
rgb          rgb(255, 99, 71)
alpha        rgba(255, 99, 71, 0.5)
currentColor rgb(0, 128, 0)
border rgb(0, 128, 0)`,
      steps: [
        'The first three are the same colour in different spelling.',
        'Hex `ff` is 255, `63` is 99 and `47` is 71.',
        'The fourth is half transparent, so the background shines through.',
        'The last border names no colour, so it uses the text colour.',
      ],
    },
    {
      title: 'Calculating contrast',
      level: 'intermediate',
      language: 'javascript',
      filename: 'contrast.mjs',
      code: `function luminance(hex) {
  const [r, g, b] = hex.match(/[0-9a-f]{2}/gi).map((part) => {
    const c = parseInt(part, 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

const pairs = [['#000000', '#ffffff'], ['#767676', '#ffffff'], ['#999999', '#ffffff'], ['#3538cd', '#ffffff'], ['#ffff00', '#ffffff']];
for (const [text, background] of pairs) {
  const ratio = contrast(text, background);
  // Round down, so that 4.499 never counts as 4.5
  const shown = (Math.floor(ratio * 100) / 100).toFixed(2);
  console.log(text, 'on', background, shown + ':1', ratio >= 4.5 ? 'AA text' : ratio >= 3 ? 'large text only' : 'fails');
}`,
      output: `#000000 on #ffffff 21.00:1 AA text
#767676 on #ffffff 4.54:1 AA text
#999999 on #ffffff 2.84:1 fails
#3538cd on #ffffff 8.08:1 AA text
#ffff00 on #ffffff 1.07:1 fails`,
      runnable: true,
      steps: [
        'Each channel is changed from its stored value to the real amount of light.',
        'Green counts most and blue least, because that is how our eyes work.',
        'The ratio compares the lighter colour with the darker one. The 0.05 stands for light reflected by the screen.',
        '`#767676` is about the lightest grey allowed for normal text on white.',
        'The popular `#999999` fails, although many designs use it.',
      ],
    },
    {
      title: 'Button states from one base colour',
      level: 'advanced',
      language: 'html',
      filename: 'mix.html',
      code: `<style>
  .btn {
    --base: rgb(0 0 200);
    background: var(--base);
    color: white;
    border: 0;
  }
  .btn.hover { background: color-mix(in srgb, var(--base), black 20%); }
  .btn.soft { background: color-mix(in srgb, var(--base) 10%, white); color: var(--base); }
</style>

<button type="button" class="btn">Normal</button>
<button type="button" class="btn hover">Hover</button>
<button type="button" class="btn soft">Soft</button>

<script>
  // Draw each colour on a canvas to read it as plain red, green and blue
  const context = new OffscreenCanvas(1, 1).getContext('2d', { willReadFrequently: true });
  for (const button of document.querySelectorAll('button')) {
    context.fillStyle = getComputedStyle(button).backgroundColor;
    context.fillRect(0, 0, 1, 1);
    console.log(button.textContent, [...context.getImageData(0, 0, 1, 1).data.slice(0, 3)].join(' '));
  }
</script>`,
      output: `Normal 0 0 200
Hover 0 0 160
Soft 230 230 249`,
      steps: [
        'One variable holds the brand colour.',
        'The hover state mixes in 20 percent black: 200 × 0.8 = 160.',
        'The soft version is 10 percent base and 90 percent white: 0.1 × 0 + 0.9 × 255 ≈ 230, and for blue 0.1 × 200 + 0.9 × 255, which the canvas stores as 249.',
        'Changing `--base` updates all three. Check the contrast again after each change.',
        '`color-mix()` in `oklch` often gives more natural steps than in `srgb`.',
      ],
    },
  ],
  lineByLine: [
    { code: 'rgb(255 99 71 / 50%)', note: 'The modern form uses spaces and a slash. The older `rgba(255, 99, 71, 0.5)` still works.' },
    { code: 'oklch(0.7 0.19 33)', note: 'Lightness 0 to 1, chroma from 0 (grey) to about 0.4, and hue in degrees.' },
    { code: '0.2126 * r + 0.7152 * g + 0.0722 * b', note: 'The weights of the three channels in the WCAG formula.' },
    { code: 'color-scheme: light dark;', note: 'Form fields and scrollbars also follow the chosen scheme.' },
  ],
  realWorld: [
    'Design systems name colours by role, such as `--color-danger`, and map those names to different values in each theme.',
    'Companies choose palettes in OKLCH, so step 500 has the same visual strength in every hue. Tailwind CSS version 4 defines its colours this way.',
    'The colour picker in DevTools shows the contrast ratio and a line where AA begins.',
  ],
  mistakes: [
    { mistake: 'Light grey text on white.', fix: 'Aim for 4.5:1 at least. `#767676` is the limit on white.' },
    { mistake: 'Showing an error only with red.', fix: 'Add an icon and text. Colour must never be the only signal.' },
    { mistake: 'Using `opacity` to make a background transparent.', fix: 'It fades the text too. Use a colour with alpha.' },
    { mistake: 'Copying raw hex values into many files.', fix: 'Use variables named by purpose.' },
    { mistake: 'Inverting all colours for dark mode.', fix: 'Choose dark values separately, with softer contrasts and less saturated accents.' },
  ],
  bestPractices: [
    'Use semantic names such as surface, text, accent and danger.',
    'Test contrast automatically for every theme.',
    'Create tints and shades with `oklch()` or `color-mix()`.',
    'Set `color-scheme`.',
    'Look at your design with a simulation of colour blindness in DevTools.',
  ],
  interview: [
    { level: 'beginner', question: 'In which ways can you write a colour in CSS?', answer: 'As a name such as `tomato`, as hex such as `#ff6347`, or with functions: `rgb()`, `hsl()`, `oklch()` and others. Each can include transparency, with a slash and a value in functions or with two more digits in hex.' },
    { level: 'beginner', question: 'What is the difference between opacity and an alpha colour?', answer: '`opacity` applies to the whole element, including its text and children. An alpha value applies only to that one colour, for example the background, so the text stays solid. `opacity` below 1 also creates a stacking context.' },
    { level: 'intermediate', question: 'What contrast does WCAG AA require?', answer: 'Normal text needs 4.5:1 against its background. Large text, from 24px or from about 18.7px in bold, needs 3:1. Icons, input borders and focus indicators that are needed to understand or use the page also need 3:1. Logos, decoration and disabled controls are exempt.' },
    { level: 'intermediate', question: 'What is currentColor used for?', answer: 'It stands for the element\'s own text colour. SVG icons with `fill="currentColor"` take the colour of the surrounding text, including hover and theme changes. Borders, outlines and shadows use it when you give no colour.' },
    { level: 'advanced', question: 'Why prefer oklch() to hsl() for a colour palette?', answer: 'HSL lightness does not match what we see: `hsl(60 100% 50%)`, yellow, looks far brighter than blue with the same lightness. OKLCH is perceptually even, so changing the hue keeps the apparent brightness and makes contrast more predictable. It can also express the wide-gamut colours of modern screens. Its values are less familiar, and not every combination can be displayed.' },
    { level: 'scenario', question: 'Marketing wants white text on a light orange button. The contrast is 2.3:1. What do you suggest?', answer: 'Show the number and explain whom it affects, such as people with low vision and anyone outdoors. Then offer choices that keep the brand: dark text on the same orange, a darker orange for buttons, or the orange only for large decorative areas. Put them side by side with their ratios. Larger text lowers the limit to 3:1, which still would not be reached here.' },
    { level: 'production', question: 'How do you build dark mode so that it stays correct over time?', answer: 'Use two levels of tokens: raw palette values, and semantic roles that components use. Each theme maps the roles to other values. Follow `prefers-color-scheme`, allow the user to choose, and apply the stored choice before the first paint to avoid a flash. Set `color-scheme`. Run contrast checks with axe in both themes in CI, and forbid raw colours in components by linting.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Repair the contrast', task: 'Find five text colours on a website with less than 4.5:1 and change them as little as possible.', expected: 'A table with the old and new colour and both ratios.' },
    { level: 'intermediate', title: 'Palette from one colour', task: 'Create nine steps from one brand colour with `oklch()`.', expected: 'You can state which steps are safe for text on white and on the darkest step.' },
    { level: 'advanced', title: 'Palette checker', task: 'Extend the contrast script to check every allowed text and background pair of a theme.', expected: 'It ends with an error code and names the failing pairs.' },
  ],
  quiz: [
    { question: 'Which minimum contrast does normal text need for WCAG AA?', options: ['3:1', '4.5:1', '7:1', '21:1'], answer: 1, explanation: '3:1 is for large text and interface parts, and 7:1 is the AAA level.' },
    { question: 'What is #ff000080?', options: ['Dark red', 'Red with about 50% opacity', 'An invalid colour', 'Pink without transparency'], answer: 1, explanation: 'The last pair is alpha. Hex 80 is 128, which is about half of 255.' },
    { question: 'Which colour format keeps apparent brightness even when only the hue changes?', options: ['hex', 'rgb()', 'hsl()', 'oklch()'], answer: 3, explanation: 'OKLCH is designed to match human perception.' },
  ],
  diagrams: [],
};
