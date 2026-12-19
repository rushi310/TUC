import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'css',
  topicId: 'inline-internal-and-external-css',
  title: 'Inline, Internal and External CSS',
  level: 'beginner',
  minutes: 25,
  summary: 'Three ways to attach CSS to a page, how they compare in priority, caching and security, and when each is the right choice.',

  definition: [
    'Inline CSS is written in an element\'s `style` attribute. Internal CSS sits in a `<style>` element in the page. External CSS is a separate `.css` file connected with `<link rel="stylesheet">`.',
    'All three use the same properties. They differ in reach: one element, one page or a whole site.',
  ],
  why: [
    'An external file is downloaded once and cached, so the next page is faster, and one edit updates every page.',
    'The other two have their uses. Inline styles suit values calculated by JavaScript, such as a progress bar width. A small `<style>` block can show the top of a page without waiting for another file.',
  ],
  internals: [
    'The `style` attribute has no selector. Its declarations apply directly to the element and beat normal declarations from any stylesheet, whatever their specificity. Only `!important`, transitions and running animations can override them.',
    'Internal and external styles have equal standing. "Internal beats external" is a myth. When specificity is equal, the one that appears later in the document wins.',
    'A stylesheet in the head blocks rendering until it is loaded. A `media` attribute that does not match, such as `print` on a screen, removes the block and lowers the download priority.',
    'A strict Content Security Policy blocks `<style>` elements and `style` attributes in the HTML unless they are allowed. Changing `element.style.width` from a permitted script still works, because that is the CSSOM and not markup.',
  ],
  syntax: [
    {
      title: 'The three methods',
      level: 'beginner',
      language: 'html',
      code: `<!-- External: the default choice -->
<link rel="stylesheet" href="/css/site.css" />

<!-- Internal: one page -->
<style>
  .banner { background: #eef2ff; }
</style>

<!-- Inline: one element -->
<p style="color: #b42318">Payment failed</p>`,
    },
  ],
  examples: [
    {
      title: 'All three on one page',
      level: 'beginner',
      language: 'html',
      filename: 'three-ways.html',
      code: `<!-- The data: address stands in for an external file -->
<link rel="stylesheet" href="data:text/css,p{color:green;font-size:20px}" />
<style>
  p { color: blue; }
</style>

<p id="one">First</p>
<p id="two" style="color: red">Second</p>

<script>
  addEventListener('load', () => {
    for (const p of document.querySelectorAll('p')) {
      const { color, fontSize } = getComputedStyle(p);
      console.log(p.id, color, fontSize);
    }
  });
</script>`,
      output: `one rgb(0, 0, 255) 20px
two rgb(255, 0, 0) 20px`,
      steps: [
        'The external style sets the colour green and the size 20px.',
        'The internal rule has the same specificity and comes later, so blue wins.',
        'The size is set only by the external style, so it still applies. Rules combine property by property.',
        'The inline style on the second paragraph beats both.',
      ],
    },
    {
      title: 'Order decides, not the method',
      level: 'intermediate',
      language: 'html',
      filename: 'order.html',
      code: `<style>
  .note { color: blue; }
</style>
<link rel="stylesheet" href="data:text/css,.note{color:green}" />

<p class="note" id="a">A</p>
<p class="note" id="b" style="color: red">B</p>
<p class="note strong" id="c" style="color: red">C</p>

<style>
  .strong { color: purple !important; }
</style>

<script>
  addEventListener('load', () => {
    for (const id of ['a', 'b', 'c']) console.log(id, getComputedStyle(document.getElementById(id)).color);
  });
</script>`,
      output: `a rgb(0, 128, 0)
b rgb(255, 0, 0)
c rgb(128, 0, 128)`,
      steps: [
        'For A, the external rule comes after the internal one and wins with green.',
        'For B, the inline style beats both stylesheets.',
        'For C, `!important` in a stylesheet beats a normal inline declaration.',
        'This is why moving a `<link>` tag can change the look of a page.',
      ],
    },
    {
      title: 'Passing a calculated value to CSS',
      level: 'advanced',
      language: 'html',
      filename: 'progress.html',
      code: `<style>
  .bar { width: 200px; height: 12px; border: 1px solid #667085; border-radius: 6px; overflow: hidden; }
  .bar::before {
    content: "";
    display: block;
    height: 100%;
    width: calc(var(--value, 0) * 1%);
    background: #116632;
  }
</style>

<div class="bar" id="bar" role="progressbar" aria-label="Course progress"
     aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"></div>

<script>
  const bar = document.getElementById('bar');

  function setProgress(value) {
    const safe = Math.min(100, Math.max(0, value));
    bar.style.setProperty('--value', safe);
    bar.setAttribute('aria-valuenow', safe);
  }

  setProgress(40);
  console.log(getComputedStyle(bar, '::before').width);
  setProgress(250);
  console.log(getComputedStyle(bar, '::before').width, bar.getAttribute('style'));
</script>`,
      output: `80px
200px --value: 100;`,
      steps: [
        'The stylesheet owns the design. The script supplies only a number.',
        'A custom property set inline is inherited by the pseudo-element, which cannot have a `style` attribute of its own.',
        '`box-sizing` has its default value here, so the content area is 200px wide and 40 percent of it is 80px.',
        'Values are limited to 0 to 100 before use, so 250 becomes 100.',
        'This keeps inline styles small and lets you change the look without touching JavaScript.',
      ],
    },
  ],
  lineByLine: [
    { code: '<link rel="stylesheet" href="/css/site.css" />', note: 'Belongs in the head. Without `rel="stylesheet"` the file is not applied.' },
    { code: 'style="color: red"', note: 'Accepts declarations only: no selectors, no `:hover`, no media queries.' },
    { code: "bar.style.setProperty('--value', safe)", note: 'Sets a custom property. `style.color = …` works for normal properties.' },
    { code: 'var(--value, 0)', note: 'The second part is used when the variable is not set.' },
  ],
  realWorld: [
    'Build tools place critical CSS in a `<style>` element and load the full file later, which gives a quicker first paint.',
    'HTML emails still rely on inline styles, because some mail clients remove `<style>` blocks. Tools convert normal CSS into inline styles before sending.',
    'Angular component styles are added as `<style>` elements at run time, while the global `styles.scss` becomes an external file.',
  ],
  mistakes: [
    { mistake: 'Using inline styles for normal design.', fix: 'Use a class. Inline styles cannot be reused, have no hover or media queries, and are hard to override.' },
    { mistake: 'Assuming internal CSS always beats external CSS.', fix: 'Compare specificity and order. The method makes no difference.' },
    { mistake: 'Fighting inline styles with `!important`.', fix: 'Remove the inline style at its source, often a script or widget.' },
    { mistake: 'Loading many small CSS files.', fix: 'Bundle them, or split by route, so the first view does not wait for a long list.' },
    { mistake: 'Chaining files with `@import`.', fix: 'Use `<link>` or a bundler. Imports are discovered late and load one after another.' },
  ],
  bestPractices: [
    'Use external CSS by default, with a content hash in the file name for caching.',
    'Keep the link order stable: reset, components, utilities.',
    'Use inline styles only for values that are known at run time.',
    'Keep inlined critical CSS small, because it is downloaded again with every page.',
    'Load print styles with `media="print"`.',
  ],
  interview: [
    { level: 'beginner', question: 'What are the three ways to add CSS to a page?', answer: 'Inline with the `style` attribute, internal with a `<style>` element, and external with a linked `.css` file. External is the usual choice, because one file serves many pages and is cached. Internal suits a single page or critical CSS, and inline suits values set by scripts.' },
    { level: 'beginner', question: 'Why is external CSS usually preferred?', answer: 'It separates design from content, lets many pages share the same rules, and is cached by the browser, so later pages load faster. It is also easier to maintain, lint and review than styles spread through HTML.' },
    { level: 'intermediate', question: 'Does internal CSS have priority over external CSS?', answer: 'No. Both are author styles with equal standing. The winner is decided by importance, layers, specificity and then order. If the `<link>` comes after the `<style>` and specificity is equal, the external file wins. Only inline styles have built-in priority.' },
    { level: 'intermediate', question: 'What can inline styles not do?', answer: 'They cannot use selectors, so there are no pseudo-classes such as `:hover`, no pseudo-elements, no media or container queries and no keyframes. They cannot be shared between elements. They can set custom properties, which is a good way to pass values into rules that do have those abilities.' },
    { level: 'advanced', question: 'What is critical CSS, and what are the trade-offs?', answer: 'It is the CSS needed for the first visible part of a page, placed directly in the HTML so that painting does not wait for another request. The rest loads without blocking. The costs are that inlined CSS is not cached separately and adds to each page, that extracting it needs tooling, and that layout can shift if something important is left out.' },
    { level: 'scenario', question: 'A third-party chat widget sets style="z-index: 99999" and covers your dialog. How do you fix it?', answer: 'Inline styles beat your normal rules, so you could override this one with a targeted `!important` and a comment. A better fix is to open the dialog with `showModal()`, which puts it in the top layer above any z-index. Also check whether the vendor offers a setting, and whether the widget\'s container can be isolated with `isolation: isolate`.' },
    { level: 'production', question: 'How do you move a site with thousands of inline styles to a strict CSP?', answer: 'Collect violations with a report-only policy and group them by template. Replace repeated patterns with classes, starting with shared components. For dynamic values, set custom properties from a permitted script. Until that is done, allow attributes separately with `style-src-attr \'unsafe-inline\'` while keeping `style-src-elem` strict. Add a lint rule so no new ones appear, and enforce the final policy when reports stop.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Convert the page', task: 'Take a page with at least five inline styles and move them all to an external file.', expected: 'The page looks the same and contains no `style` attribute.' },
    { level: 'intermediate', title: 'Order experiment', task: 'Use one internal and one external rule with the same selector. Swap their order and record the result.', expected: 'You can explain the result without opening DevTools.' },
    { level: 'advanced', title: 'Critical CSS', task: 'Inline the critical CSS of a page, defer the rest and measure First Contentful Paint with throttling.', expected: 'A before-and-after measurement and no visible layout shift.' },
  ],
  quiz: [
    { question: 'A <style> and a later <link> set the same property with equal specificity. Which wins?', options: ['The style element', 'The linked file', 'The shorter rule', 'Neither'], answer: 1, explanation: 'Both have equal standing, so the one that comes later in the document wins.' },
    { question: 'Which can override a normal inline style?', options: ['An id selector', 'A later stylesheet', 'A rule with !important', 'Nothing'], answer: 2, explanation: 'Important declarations in a stylesheet beat normal inline declarations.' },
    { question: 'Which of these is possible in a style attribute?', options: ['A :hover rule', 'A media query', 'A custom property', 'A ::before rule'], answer: 2, explanation: 'Custom properties are ordinary declarations. The other three need a selector or an at-rule.' },
  ],
  diagrams: [],
};
