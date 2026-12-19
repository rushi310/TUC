import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'css',
  topicId: 'browser-compatibility',
  title: 'Browser Compatibility',
  level: 'advanced',
  minutes: 30,
  summary: 'Deciding which features you can use: support data, progressive enhancement, @supports, prefixes, and what Browserslist does in your build.',

  definition: [
    'Browser compatibility means that a page is usable in all the browsers your users have, even if it does not look identical everywhere.',
    'Progressive enhancement is the method for this. You start with a version that works everywhere and add improvements for browsers that support them.',
  ],
  why: [
    'New CSS arrives every month, but not everyone updates. Company computers, older phones and televisions may be years behind.',
    'Waiting until everything supports a feature means never using it. Using it without a thought can leave some users with a broken page.',
  ],
  internals: [
    'There are three main engines: Blink (Chrome, Edge, Opera, Samsung Internet), WebKit (Safari) and Gecko (Firefox). On iPhones, nearly all browsers use WebKit, whatever their name.',
    '"Baseline" summarises support. A feature is "newly available" once the latest versions of Chrome, Edge, Firefox and Safari support it, and "widely available" 30 months later.',
    'CSS has a built-in safety net: unknown declarations are skipped. A later, newer declaration therefore overrides an older one only where it is understood.',
    'This does not work with `var()`. Such a value is checked only when it is used, so the earlier fallback is already lost.',
    '`@supports` tests whether the browser understands a property with a value, or a selector. It does not test whether the feature works without faults.',
    'Autoprefixer adds prefixes such as `-webkit-` according to your Browserslist. It does not teach browsers new features. For that you need a fallback or, for some syntax, a transformation during the build.',
  ],
  syntax: [
    {
      title: 'Fallbacks and feature queries',
      level: 'beginner',
      language: 'css',
      code: `/* Order as a fallback: the last one understood wins */
.hero { height: 100vh; height: 100dvh; }
.title { color: #3538cd; color: oklch(0.47 0.22 274); }

/* A larger difference: ask first */
.cards { display: flex; flex-wrap: wrap; }
@supports (display: grid) {
  .cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr)); }
}

@supports selector(:has(a)) { .card:has(img) { padding: 0; } }
@supports not (backdrop-filter: blur(4px)) { .glass { background: #ffffff; } }
@supports (container-type: inline-size) and (width: 1cqi) { .slot { container-type: inline-size; } }

/* Prefix first, standard last */
.glass { -webkit-backdrop-filter: blur(4px); backdrop-filter: blur(4px); }`,
    },
  ],
  examples: [
    {
      title: 'The built-in safety net',
      level: 'beginner',
      language: 'html',
      filename: 'fallback.html',
      code: `<style>
  :root { --new: future-color(1 2 3); }
  .a { color: rgb(0, 128, 0); color: future-color(1 2 3); }
  .b { color: rgb(0, 128, 0); color: var(--new); }
</style>

<p class="a">A</p>
<p class="b">B</p>

<script>
  for (const p of document.querySelectorAll('p')) console.log(p.textContent, getComputedStyle(p).color);
</script>`,
      output: `A rgb(0, 128, 0)
B rgb(0, 0, 0)`,
      steps: [
        '`future-color()` does not exist and stands for a feature that your browser does not know.',
        'In A, the browser skips the unknown value while reading, so green remains.',
        'In B, it cannot judge the content of the variable yet. It accepts the declaration and drops green.',
        'When the value is finally used, it is invalid, and the colour is inherited: black.',
        'With variables, set the new value inside `@supports` instead.',
      ],
    },
    {
      title: 'Testing features with @supports',
      level: 'intermediate',
      language: 'html',
      filename: 'supports.html',
      code: `<style>
  .box { --layout: simple; }
  @supports (display: grid) { .box { --layout: grid; } }
  @supports (display: hologram) { .box { --layout: hologram; } }
  @supports not (display: hologram) { .box { --extra: without hologram; } }
</style>

<div class="box"></div>

<script>
  const s = getComputedStyle(document.querySelector('.box'));
  console.log('layout:', s.getPropertyValue('--layout'));
  console.log('extra:', s.getPropertyValue('--extra'));

  const tests = {
    grid: CSS.supports('display', 'grid'),
    hologram: CSS.supports('display: hologram'),
    ':has()': CSS.supports('selector(:has(a))'),
    'unknown selector': CSS.supports('selector(:shiny)'),
  };
  for (const [feature, supported] of Object.entries(tests)) console.log(feature, '→', supported);
</script>`,
      output: `layout: grid
extra: without hologram
grid → true
hologram → false
:has() → true
unknown selector → false`,
      steps: [
        'The basic rule applies everywhere, and each `@supports` block adds something.',
        'The browser skips the block with the invented value.',
        '`not` selects browsers without a feature.',
        '`CSS.supports()` answers the same questions in JavaScript.',
        'Test the feature, not the name of the browser. The user-agent text is unreliable.',
      ],
    },
    {
      title: 'A support decision in code',
      level: 'advanced',
      language: 'javascript',
      filename: 'support.mjs',
      code: `// Invented figures: your own analytics and the versions from a support table
const users = [
  { browser: 'chrome', version: 140, share: 61 },
  { browser: 'safari', version: 18, share: 22 },
  { browser: 'safari', version: 15, share: 3 },
  { browser: 'firefox', version: 145, share: 5 },
  { browser: 'samsung', version: 19, share: 4 },
  { browser: 'other', version: 0, share: 5 },
];
const features = {
  'grid layout': { chrome: 57, safari: 10.1, firefox: 52, samsung: 6.2 },
  'container queries': { chrome: 106, safari: 16, firefox: 110, samsung: 20 },
};

function coverage(since) {
  return users
    .filter(({ browser, version }) => since[browser] && version >= since[browser])
    .reduce((sum, { share }) => sum + share, 0);
}

function advice(percent) {
  if (percent >= 95) return 'use it';
  return 'use it as an enhancement, with a fallback that works';
}

for (const [name, since] of Object.entries(features)) {
  const percent = coverage(since);
  console.log(\`\${name}: \${percent}% → \${advice(percent)}\`);
}`,
      output: `grid layout: 95% → use it
container queries: 88% → use it as an enhancement, with a fallback that works`,
      runnable: true,
      steps: [
        'The shares come from your own visitors, not from world statistics. They can differ a lot.',
        'Unknown browsers count as "not supported", to be careful.',
        'For the second feature, old Safari and Samsung versions are missing.',
        'The question is not only how many users lack it, but what they see. A missing shadow is harmless, and a missing menu is not.',
        'The real version numbers are on caniuse.com and MDN.',
      ],
    },
  ],
  lineByLine: [
    { code: 'height: 100vh; height: 100dvh;', note: 'Browsers that do not know `dvh` keep the first line.' },
    { code: '@supports (display: grid)', note: 'A property with a value, in brackets. The value matters.' },
    { code: '@supports selector(:has(a))', note: 'Tests a selector.' },
    { code: "CSS.supports('display', 'grid')", note: 'Returns true or false.' },
  ],
  realWorld: [
    'A `.browserslistrc` file or the `browserslist` field in `package.json` tells Autoprefixer, Babel and the Angular build which browsers count.',
    'Angular 22 has its own default list based on Baseline. If yours contains older browsers, the build warns you.',
    'In long-lived company environments, the list is often fixed by contract. Ask early.',
  ],
  mistakes: [
    { mistake: 'Testing only in Chrome.', fix: 'Also check Firefox and Safari. Playwright can run all three engines.' },
    { mistake: 'Detecting browsers by the user-agent text.', fix: 'Use `@supports` or test the function itself.' },
    { mistake: 'Writing the standard property before the prefixed one.', fix: 'Put the standard last, so that it wins.' },
    { mistake: 'Believing that Autoprefixer makes every feature work.', fix: 'It only adds prefixes. Plan a fallback.' },
    { mistake: 'Promising that a page looks the same everywhere.', fix: 'Agree that it must be usable everywhere and may look better in newer browsers.' },
  ],
  bestPractices: [
    'Define supported browsers with the help of your analytics.',
    'Build the basic version first and improve it.',
    'Check Baseline status before using something new.',
    'Generate prefixes in the build, not by hand.',
    'Remove fallbacks once nobody needs them.',
  ],
  interview: [
    { level: 'beginner', question: 'What is progressive enhancement?', answer: 'You first build a version with basic features that works in every browser. Then you add improvements for browsers that can handle them, for example with `@supports`. Everyone can complete the task, and modern browsers give a better experience.' },
    { level: 'beginner', question: 'What are vendor prefixes?', answer: 'They are additions such as `-webkit-` or `-moz-`, with which browsers once offered experimental features. Today new features are tested behind browser settings instead. A few prefixed properties are still needed, and a tool such as Autoprefixer adds them according to the browser list.' },
    { level: 'intermediate', question: 'How does @supports work?', answer: 'It is a condition that checks whether the browser accepts a declaration or selector, such as `@supports (display: grid)`. The rules inside apply only then. `not`, `and` and `or` combine tests. It says that the syntax is understood, not that the feature is free of errors.' },
    { level: 'intermediate', question: 'What does Baseline mean?', answer: 'It is a label on MDN and other sites for how well a feature is supported in Chrome, Edge, Firefox and Safari. "Newly available" means that all current versions support it. "Widely available" follows 30 months later. It is a quick guide, but your own users may still have older versions.' },
    { level: 'advanced', question: 'Why does a fallback by declaration order fail with custom properties?', answer: 'Normally the parser throws away values it does not know, so the earlier declaration remains. A declaration with `var()` is always accepted, as its content is known only later. If it then proves invalid, the property takes its inherited or initial value, and the earlier declaration is no longer available. Set the variable inside `@supports` instead.' },
    { level: 'scenario', question: 'A customer reports that a layout is broken on an iPad, but it works in Chrome with device emulation. What do you do?', answer: 'Emulation changes size and touch, but still uses Chrome\'s engine. Find out the iPadOS version and reproduce it in Safari, with a real device or a device service. Use Safari\'s inspector to find declarations that are crossed out or missing. Check the feature on caniuse for that version, add a fallback, and include WebKit in the automated tests so it does not return.' },
    { level: 'production', question: 'How do you decide when to drop support for an old browser?', answer: 'Use your own data: the share of users and of sales or completed tasks, and the trend. Compare it with the costs: extra code, test time and security risks of outdated browsers. Decide together with the business side, announce it in advance, and keep the basic functions usable without special care. Then update Browserslist, which can shrink the bundles, and watch errors and conversion after the release.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Feature research', task: 'Find the support status of five CSS features on MDN and caniuse.', expected: 'For each: the Baseline status and your decision for a public website.' },
    { level: 'intermediate', title: 'Two levels', task: 'Build a card list that works without grid and container queries and improves with them.', expected: 'You can show both versions by removing the `@supports` blocks.' },
    { level: 'advanced', title: 'Three engines', task: 'Run one Playwright test of a page in Chromium, Firefox and WebKit, and compare screenshots.', expected: 'A list of differences, each marked as acceptable or not.' },
  ],
  quiz: [
    { question: 'What does a browser do with "color: red; color: newcolor(1)" if it does not know newcolor()?', options: ['Uses red', 'Uses black', 'Ignores both', 'Shows an error'], answer: 0, explanation: 'The unknown declaration is dropped while parsing, so the earlier one remains.' },
    { question: 'Which engine does Chrome on an iPhone normally use?', options: ['Blink', 'Gecko', 'WebKit', 'V8'], answer: 2, explanation: 'On iOS, browsers have traditionally had to use the system\'s WebKit. Other engines are possible only in some regions.' },
    { question: 'What does Autoprefixer do?', options: ['Adds missing features', 'Adds vendor prefixes for the listed browsers', 'Removes old CSS', 'Tests browsers'], answer: 1, explanation: 'It reads Browserslist and adds or removes prefixes only.' },
  ],
  diagrams: [],
};
