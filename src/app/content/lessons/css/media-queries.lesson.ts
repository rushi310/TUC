import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'css',
  topicId: 'media-queries',
  title: 'Media Queries',
  level: 'intermediate',
  minutes: 30,
  summary: 'Applying CSS depending on width, input device, user preferences and printing, with modern range syntax and matchMedia in JavaScript.',

  definition: [
    'A media query is a condition about the device or the user\'s settings. The CSS inside applies only while the condition is true.',
    'A breakpoint is a width at which the layout changes.',
  ],
  why: [
    'One page is used on phones, laptops, televisions and paper. A layout with three columns does not fit on a phone.',
    'Media queries also know what the user wants: dark colours, less movement or stronger contrast.',
  ],
  internals: [
    'The browser watches the conditions and applies or removes rules as soon as one changes, for example when a phone is turned.',
    'A media query adds no specificity. Rules inside it follow the normal cascade, so they must come after the rules they override.',
    '`width` in a query means the viewport, including a classic scrollbar, in CSS pixels. Without the viewport meta tag, phones report about 980px.',
    '`em` and `rem` in media queries refer to the browser\'s default font size, not to the font size you set on `html`. With `em` breakpoints, the layout changes earlier for users with larger text.',
    '`var()` does not work inside a media query condition, because custom properties belong to elements. Sass variables do, as they are replaced at build time.',
    'A stylesheet with a `media` attribute that does not match is still downloaded, but with low priority and without blocking.',
  ],
  syntax: [
    {
      title: 'Conditions',
      level: 'beginner',
      language: 'css',
      code: `@media (min-width: 768px) { }             /* 768px and wider */
@media (width >= 768px) { }               /* the same in range syntax */
@media (48rem <= width < 64rem) { }       /* between two values */

@media (orientation: landscape) { }
@media (hover: hover) and (pointer: fine) { }   /* mouse or touchpad */

@media (prefers-color-scheme: dark) { }
@media (prefers-reduced-motion: reduce) { }
@media (prefers-contrast: more) { }
@media (forced-colors: active) { }

@media print { }
@media screen and (width < 600px), print { }    /* the comma means "or" */
@media not (width < 600px) { }`,
    },
  ],
  examples: [
    {
      title: 'One column, then three',
      level: 'beginner',
      language: 'html',
      filename: 'columns.html',
      code: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Courses</title>
    <style>
      .courses { display: grid; gap: 16px; }
      @media (width >= 48rem) {
        .courses { grid-template-columns: repeat(3, 1fr); }
      }
    </style>
  </head>
  <body>
    <div class="courses"><p>HTML</p><p>CSS</p><p>JavaScript</p></div>

    <script>
      const grid = document.querySelector('.courses');
      const columns = getComputedStyle(grid).gridTemplateColumns.split(' ').length;
      const wide = matchMedia('(width >= 48rem)').matches;
      console.log('layout fits the query:', columns === (wide ? 3 : 1));
    </script>
  </body>
</html>`,
      output: `layout fits the query: true`,
      steps: [
        'The normal rules describe the small screen: one column.',
        'From 48rem (768px with the default font size) there are three columns.',
        'The viewport meta tag makes phones report their real width.',
        '`matchMedia` asks the same question in JavaScript.',
        'Resize the window, and the columns change without a reload.',
      ],
    },
    {
      title: 'Following the user\'s preferences',
      level: 'intermediate',
      language: 'html',
      filename: 'preferences.html',
      code: `<style>
  :root { color-scheme: light dark; --surface: white; --text: #101828; }
  @media (prefers-color-scheme: dark) { :root { --surface: #0b0d12; --text: #f2f4f7; } }
  body { background: var(--surface); color: var(--text); }

  .panel { transition: transform 300ms; }
  @media (prefers-reduced-motion: reduce) { .panel { transition: none; } }

  @media (hover: hover) { .card:hover { background: color-mix(in srgb, var(--surface), gray 10%); } }
</style>

<p class="panel card">Adapts to your settings</p>

<script>
  const dark = matchMedia('(prefers-color-scheme: dark)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  function check() {
    const background = getComputedStyle(document.body).backgroundColor;
    const transition = getComputedStyle(document.querySelector('.panel')).transitionDuration;
    console.log('theme correct:', background === (dark.matches ? 'rgb(11, 13, 18)' : 'rgb(255, 255, 255)'));
    console.log('motion correct:', transition === (reduced.matches ? '0s' : '0.3s'));
  }
  check();
  dark.addEventListener('change', check);
</script>`,
      output: `theme correct: true
motion correct: true`,
      steps: [
        'The colours are variables, so dark mode changes only two values.',
        '`color-scheme` also adapts form fields and scrollbars.',
        'Movement is removed for people who asked for that in their system settings.',
        'The hover effect exists only on devices with a real pointer.',
        'The `change` event reports a switch of the system theme while the page is open.',
        'You can simulate all of these in the Rendering panel of DevTools.',
      ],
    },
    {
      title: 'Print styles for an invoice',
      level: 'advanced',
      language: 'html',
      filename: 'invoice.html',
      code: `<style>
  .invoice { max-width: 700px; margin: auto; padding: 24px; box-shadow: 0 2px 12px rgb(0 0 0 / 0.2); }

  @media print {
    nav, button, .ads { display: none; }
    .invoice { max-width: none; padding: 0; box-shadow: none; }
    body { color: black; background: white; font-size: 11pt; }
    tr, .total { break-inside: avoid; }
    h2 { break-after: avoid; }
    thead { display: table-header-group; }
    a[href^="http"]::after { content: " (" attr(href) ")"; }
  }
  @page { margin: 2cm; }
</style>

<nav><a href="/">Home</a></nav>
<article class="invoice">
  <h1>Invoice 2026-118</h1>
  <table>
    <thead><tr><th scope="col">Course</th><th scope="col">Price</th></tr></thead>
    <tbody><tr><td>CSS</td><td>₹999</td></tr></tbody>
  </table>
  <p class="total">Total: ₹999</p>
  <button type="button" onclick="print()">Print</button>
</article>

<script>
  const rules = [...document.styleSheets[0].cssRules].filter((r) => r instanceof CSSMediaRule);
  console.log('print rules:', rules[0].cssRules.length, '| active now:', matchMedia('print').matches);
</script>`,
      output: `print rules: 7 | active now: false`,
      steps: [
        'Navigation and buttons are useless on paper, so they are hidden.',
        'Dark backgrounds and shadows are removed. Browsers normally leave out backgrounds when printing.',
        '`break-inside: avoid` keeps a table row on one page, and the table header is repeated on each page.',
        'Links show their address, because you cannot click on paper.',
        '`@page` sets the margins of the sheet.',
        'You can check this in DevTools by emulating the print medium, or by saving as PDF.',
      ],
    },
  ],
  lineByLine: [
    { code: '@media (width >= 48rem)', note: 'Supported in all major browsers since 2023. `min-width: 48rem` means the same.' },
    { code: "matchMedia('…').matches", note: 'Returns whether the condition is true now.' },
    { code: '(hover: hover) and (pointer: fine)', note: 'The main input device can hover and point precisely.' },
    { code: '@media (a), (b)', note: 'A comma stands for "or", `and` for "both".' },
  ],
  realWorld: [
    'Websites for banks and shops need good print styles, because people print or save statements and invoices as PDFs.',
    'Design systems define three or four breakpoints as tokens and use them everywhere.',
    'For components, container queries often replace width queries. Media queries remain right for the page frame and for user preferences.',
  ],
  mistakes: [
    { mistake: 'Placing media queries before the normal rules.', fix: 'They add no specificity, so the later rule wins. Put them after.' },
    { mistake: 'Choosing breakpoints for certain phone models.', fix: 'Set them where your layout stops looking good.' },
    { mistake: 'Overlapping `max-width: 768px` and `min-width: 768px`.', fix: 'At exactly 768px both are true. Use `<` and `>=`.' },
    { mistake: 'Using `var()` inside the condition.', fix: 'Use fixed values, a preprocessor or container style queries.' },
    { mistake: 'Testing screen size to detect touch.', fix: 'Use `pointer` and `hover`. Large tablets are touch devices too.' },
  ],
  bestPractices: [
    'Write base styles for small screens and add with `width >=`.',
    'Use few breakpoints, in `em` or `rem`.',
    'Change variables in queries rather than repeating rules.',
    'Support dark mode, reduced motion and forced colours.',
    'Try `auto-fill`, `clamp()` and wrapping before adding a breakpoint.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a media query?', answer: 'It is a condition in CSS about the device or environment, such as the viewport width, the orientation or a user preference. The rules inside apply only while it is true. An example is `@media (width >= 768px)` for tablets and larger screens.' },
    { level: 'beginner', question: 'What does @media (min-width: 600px) mean?', answer: 'The rules apply when the viewport is 600px wide or wider. `max-width: 600px` would mean up to and including 600px. In range syntax these are `width >= 600px` and `width <= 600px`.' },
    { level: 'intermediate', question: 'Which user preferences can CSS detect?', answer: '`prefers-color-scheme` for light or dark, `prefers-reduced-motion`, `prefers-contrast` and `forced-colors` for high-contrast modes. `prefers-reduced-transparency` and `prefers-reduced-data` exist with less support. They should be treated as clear wishes of the user.' },
    { level: 'intermediate', question: 'Why use em or rem for breakpoints?', answer: 'They refer to the font size set in the browser. Someone with 24px as the default reaches a 48rem breakpoint at 1152px, so they keep the simpler layout with enough room for large text. With px, large text would be squeezed into narrow columns. In media queries both units ignore the font size set on `html`.' },
    { level: 'advanced', question: 'When are container queries a better choice than media queries?', answer: 'When a component is used in places of different width. A card in a sidebar is narrow even on a wide screen, and a media query cannot know that. `container-type: inline-size` on the parent and `@container (width > 400px)` let it react to its real space. Media queries remain necessary for the page frame, for preferences and for print.' },
    { level: 'scenario', question: 'Your rule inside a media query has no effect, although the condition is true. What do you check?', answer: 'First, whether a later rule with the same specificity overrides it, because media queries add no weight. In DevTools it then appears crossed out. Then check for a more specific selector, a typing error in the condition, a missing unit, or `var()` in the condition. On a phone, check for a missing viewport meta tag, as the width would be about 980px.' },
    { level: 'production', question: 'How do you test a site that reacts to many media features?', answer: 'Choose a small matrix: three widths, both colour schemes, reduced motion, forced colours and print. Playwright can emulate all of these, so run accessibility checks and screenshots for key pages in CI. Test real phones for hover, safe areas and address bars, which emulation does not show well. Keep features independent through variables, so you do not need every combination.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Three layouts', task: 'Build a page with one, two and four columns at different widths.', expected: 'You can give a reason for each breakpoint based on the content.' },
    { level: 'intermediate', title: 'Printable recipe', task: 'Write print styles for a recipe page with navigation, comments and a large photo.', expected: 'The PDF has one or two pages, with no cut-off ingredients and no navigation.' },
    { level: 'advanced', title: 'Preference panel', task: 'Show the current state of five media features live on a page.', expected: 'Values change without a reload when you use the emulation in DevTools.' },
  ],
  quiz: [
    { question: 'How much specificity does a media query add to the rules inside?', options: ['None', 'Like a class', 'Like an id', 'Like !important'], answer: 0, explanation: 'Rules inside compete as usual, so they must come later or be more specific.' },
    { question: 'What does the comma mean in "@media print, (width < 600px)"?', options: ['and', 'or', 'not', 'then'], answer: 1, explanation: 'The rules apply if at least one of the conditions is true.' },
    { question: 'Which query checks for a device with a real pointer that can hover?', options: ['(width > 1024px)', '(hover: hover)', '(orientation: landscape)', 'screen'], answer: 1, explanation: 'Screen size says nothing about the input device.' },
  ],
  diagrams: [],
};
