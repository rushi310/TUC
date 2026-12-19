import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'css',
  topicId: 'typography',
  title: 'Typography',
  level: 'beginner',
  minutes: 30,
  summary: 'Choosing fonts, sizes, line height and line length for easy reading, and loading web fonts without invisible or jumping text.',

  definition: [
    'Typography is the arrangement of text. In CSS it covers the font family, size, weight, line height, spacing and how lines wrap.',
    'A font stack is a list of fonts. The browser uses the first one that is available, and for each character that a font lacks, it tries the next.',
  ],
  why: [
    'Most of the web is text. Comfortable size, spacing and line length decide whether people read it or leave.',
    'Fonts are also files that must be downloaded. Loaded carelessly, they delay the text or make the page jump.',
  ],
  internals: [
    'A web font is requested only when the browser finds text on the page that uses it. That is fairly late, after the HTML and CSS.',
    '`font-display` controls the waiting. `block` hides text for up to about 3 seconds, `swap` shows a fallback at once and changes later, `fallback` waits about 100ms and then allows a short time for the change, and `optional` may keep the fallback for this visit.',
    'When the font changes, the text can take up more or less room, and the layout moves. `size-adjust` and `ascent-override` in an `@font-face` rule for the fallback font can make both almost equal.',
    'A variable font contains a whole range of weights or widths in a single file. `font-weight: 350` is then possible.',
    'If a weight is missing, the browser imitates bold by thickening and italic by slanting. This looks poor.',
  ],
  syntax: [
    {
      title: 'Text properties and web fonts',
      level: 'beginner',
      language: 'css',
      code: `body {
  font-family: "Inter", system-ui, -apple-system, "Segoe UI", sans-serif;
  font-size: 1rem;
  line-height: 1.5;
}

h1 { font-size: 2rem; font-weight: 700; line-height: 1.2; text-wrap: balance; }
p { max-width: 65ch; text-wrap: pretty; }
.caps { text-transform: uppercase; letter-spacing: 0.05em; }
.numbers { font-variant-numeric: tabular-nums; }      /* digits of equal width */

@font-face {
  font-family: "Inter";
  src: url("/fonts/inter-variable.woff2") format("woff2");
  font-weight: 100 900;          /* a variable font covers the range */
  font-display: swap;
}`,
    },
  ],
  examples: [
    {
      title: 'Readable article text',
      level: 'beginner',
      language: 'html',
      filename: 'article.html',
      code: `<style>
  article { font: 18px/1.6 Georgia, serif; max-width: 60ch; }
  h1 { font-size: 2em; line-height: 1.2; margin: 0 0 0.5em; }
</style>

<article>
  <h1>Why lines should be short</h1>
  <p>Long lines make it hard for the eye to find the start of the next one.</p>
</article>

<script>
  const s = (selector) => getComputedStyle(document.querySelector(selector));
  console.log('text', s('p').fontSize, '/', s('p').lineHeight);
  console.log('heading', s('h1').fontSize, '/', s('h1').lineHeight, '/ margin', s('h1').marginBottom);
</script>`,
      output: `text 18px / 28.8px
heading 36px / 43.2px / margin 18px`,
      steps: [
        'The `font` shorthand sets size, line height and family together: `size/line-height family`.',
        'The line height is 18 × 1.6 = 28.8px.',
        'Large headings need less line height, so 1.2 is used.',
        'The margin in `em` follows the heading\'s size: 0.5 × 36 = 18px.',
        '`60ch` limits the line to about 60 characters.',
      ],
    },
    {
      title: 'Aligned digits in a table',
      level: 'intermediate',
      language: 'html',
      filename: 'numbers.html',
      code: `<style>
  span { font: 20px system-ui, sans-serif; }
  .mono { font-family: monospace; }
  td { text-align: end; font-variant-numeric: tabular-nums; }
</style>

<p><span class="mono" id="a">1111</span> <span class="mono" id="b">8888</span></p>
<table>
  <tr><td>₹1,111.00</td></tr>
  <tr><td>₹48,888.50</td></tr>
</table>

<script>
  const width = (id) => document.getElementById(id).getBoundingClientRect().width;
  console.log('monospace digits equal:', width('a') === width('b'));
  console.log('table cells use:', getComputedStyle(document.querySelector('td')).fontVariantNumeric);
</script>`,
      output: `monospace digits equal: true
table cells use: tabular-nums`,
      steps: [
        'In many fonts the digit 1 is narrower than 8, so columns of prices do not line up.',
        'A monospace font solves it but changes the whole look.',
        '`tabular-nums` asks the normal font for digits of equal width, if it contains them.',
        'With `text-align: end`, units, tens and hundreds stand below each other.',
        'It also keeps timers and counters from shaking as their digits change.',
      ],
    },
    {
      title: 'Loading a web font without layout shift',
      level: 'advanced',
      language: 'html',
      filename: 'fonts.html',
      code: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Font loading</title>
    <!-- The font is found early. crossorigin is needed even for the same site. -->
    <link rel="preload" href="/fonts/brand.woff2" as="font" type="font/woff2" crossorigin />
    <style>
      @font-face {
        font-family: "Brand";
        src: url("/fonts/brand.woff2") format("woff2");
        font-weight: 100 900;
        font-display: swap;
        unicode-range: U+0000-00FF, U+20B9;   /* Latin and the rupee sign */
      }
      /* The fallback is scaled so that it takes up the same space */
      @font-face {
        font-family: "Brand Fallback";
        src: local("Arial");
        size-adjust: 105%;
        ascent-override: 92%;
      }
      body { font-family: "Brand", "Brand Fallback", sans-serif; }
    </style>
  </head>
  <body>
    <h1>Courses from ₹499</h1>
  </body>
</html>`,
      output: `The heading appears at once in the adjusted Arial
When brand.woff2 arrives, the letters change but the lines stay in place`,
      steps: [
        '`preload` starts the download before the browser has read the CSS. Use it only for one or two fonts needed at the top.',
        '`font-display: swap` shows the text immediately.',
        '`unicode-range` means the file is loaded only if the page contains one of those characters.',
        'The second rule defines a scaled version of a local font. The percentages here are examples. Calculate yours from the metrics of both fonts with a tool such as Fontaine or Capsize.',
        'Frameworks such as Next.js and some build plugins create this fallback automatically.',
      ],
    },
  ],
  lineByLine: [
    { code: 'font: 18px/1.6 Georgia, serif;', note: 'The shorthand resets all font properties you leave out, such as weight.' },
    { code: 'system-ui', note: 'The font of the operating system. No download is needed.' },
    { code: 'text-wrap: balance;', note: 'Makes the lines of a heading about equally long.' },
    { code: 'font-weight: 100 900;', note: 'In `@font-face`, two numbers describe the range of a variable font.' },
  ],
  realWorld: [
    'GitHub and many other sites use system fonts: no waiting, and text looks native on every device.',
    'Serving fonts from your own domain avoids an extra connection and the privacy questions of third-party font services.',
    'Indian-language sites need fonts with the right characters, such as Noto Sans Devanagari, and a little more line height for marks above and below.',
  ],
  mistakes: [
    { mistake: 'Text smaller than 16px for reading.', fix: 'Use at least `1rem` for body text. On iPhones, inputs below 16px also cause zooming.' },
    { mistake: 'Lines across the whole screen.', fix: 'Limit text to 45 to 75 characters.' },
    { mistake: 'Loading six font files.', fix: 'Use one variable font, or two weights.' },
    { mistake: 'Justified text in narrow columns.', fix: 'It creates large gaps. Use `text-align: start`.' },
    { mistake: 'Writing capitals in the HTML for style.', fix: 'Use `text-transform`, so the original text stays normal.' },
  ],
  bestPractices: [
    'Always end a font stack with a generic family.',
    'Line height of about 1.5 for text and 1.2 for headings.',
    'Use WOFF2 and include only the characters you need.',
    'Use a scale of few sizes.',
    'Make sure the page still works when users change the text spacing (WCAG 1.4.12).',
  ],
  interview: [
    { level: 'beginner', question: 'What is a font stack?', answer: 'It is a list of font families in `font-family`. The browser takes the first available one and uses later ones for missing characters. It should end with a generic family such as `sans-serif`, so there is always a suitable fallback.' },
    { level: 'beginner', question: 'Which settings make text easy to read?', answer: 'A size of at least 16px, a line height of about 1.5, lines of 45 to 75 characters, and enough contrast. Headings should differ clearly from the text, and paragraphs need space between them. Left-aligned text is easier to read than justified text.' },
    { level: 'intermediate', question: 'What does font-display: swap do, and what is its disadvantage?', answer: 'It shows the text at once in a fallback font and swaps to the web font when that has loaded. Users can read immediately, but the text may change size and move the layout. A fallback adjusted with `size-adjust` reduces this, and `optional` avoids it by not swapping late.' },
    { level: 'intermediate', question: 'What is a variable font?', answer: 'A single font file with continuous axes, such as weight or width. One file replaces several, every weight in between is available, and weight can be animated. It is larger than one static weight, so it pays off when you use about three or more styles.' },
    { level: 'advanced', question: 'Why do preloaded fonts need the crossorigin attribute, even on the same origin?', answer: 'Fonts are always fetched in anonymous CORS mode. A preload without `crossorigin` uses a different mode, so the browser cannot reuse the response and downloads the file twice. DevTools then warns that the preloaded resource was not used.' },
    { level: 'scenario', question: 'After adding a brand font, the layout shift score of your site becomes worse. What do you do?', answer: 'Record a page load and confirm that text blocks move when the font arrives. Preload the main font and serve it from your own domain so it comes sooner. Define a fallback with `size-adjust` and the override descriptors to match its metrics. If shifts remain, use `font-display: optional`. Check that fixed-height containers are not involved, and confirm the result with field data.' },
    { level: 'production', question: 'How do you support many languages without loading huge fonts?', answer: 'Split fonts by script and describe each file with `unicode-range`, so the browser loads only what the page needs. Use system fonts for scripts with large character sets, such as Chinese, whose fonts take several megabytes. Set `lang`, because it affects the choice of characters and line breaking. Allow different line heights per language, avoid fixed heights, and check screenshots with the longest translations.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Improve an article', task: 'Take an unstyled article and set font, size, line height, width and spacing.', expected: 'Lines contain 45 to 75 characters on a desktop, and nothing is below 16px.' },
    { level: 'intermediate', title: 'Type scale', task: 'Define five sizes as variables and use only those on a page.', expected: 'No other font size appears in the CSS.' },
    { level: 'advanced', title: 'Font loading test', task: 'Compare `swap`, `optional` and an adjusted fallback on a slow connection.', expected: 'A table with first text paint and layout shift for each.' },
  ],
  quiz: [
    { question: 'Which font-display value shows fallback text immediately and always swaps later?', options: ['block', 'swap', 'optional', 'none'], answer: 1, explanation: 'block hides text for a short time, and optional may never swap during the visit.' },
    { question: 'What does font-variant-numeric: tabular-nums do?', options: ['Creates a table', 'Makes all digits equally wide', 'Rounds numbers', 'Adds commas'], answer: 1, explanation: 'It selects digits of equal width if the font offers them.' },
    { question: 'Which line length suits reading best?', options: ['20–30 characters', '45–75 characters', '100–130 characters', 'The full window'], answer: 1, explanation: 'Shorter lines break too often, and longer ones make it hard to find the next line.' },
  ],
  diagrams: [],
};
