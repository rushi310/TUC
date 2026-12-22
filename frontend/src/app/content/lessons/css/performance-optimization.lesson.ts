import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'css',
  topicId: 'performance-optimization',
  title: 'CSS Performance Optimization',
  level: 'advanced',
  minutes: 40,
  summary: 'Where CSS really costs time: blocking the first paint, forced layouts and expensive paints, and what content-visibility and will-change can do.',

  definition: [
    'CSS affects performance twice: while loading, because the browser waits for stylesheets before it paints, and while running, because changes can cause style, layout and paint work.',
    'Optimising means measuring which of these costs time on your page and reducing exactly that.',
  ],
  why: [
    'A large blocking stylesheet delays everything the user sees. On a slow phone, a few hundred kilobytes can mean seconds.',
    'Once the page is visible, long layouts make scrolling and typing jerky. The INP metric measures this delay.',
  ],
  internals: [
    'Stylesheets in the head block rendering. Scripts that follow also wait, because they might read styles.',
    'After a change the browser runs through up to four steps: style, layout, paint, composite. Changing `width` needs all of them, `color` skips layout, and `transform` and `opacity` may need only the last one.',
    'The speed of selectors is rarely the problem. A modern browser matches thousands of elements in a few milliseconds. The number of elements affected by a change matters more.',
    'Browsers collect changes and calculate layout once per frame. Reading `offsetHeight` after a change forces an immediate layout. Alternating between reading and writing in a loop does this each time, which is called layout thrashing.',
    '`content-visibility: auto` skips layout and paint for sections outside the viewport. `contain-intrinsic-size` gives an estimated size, so the scrollbar does not jump.',
    '`will-change` prepares a layer in advance. Each layer needs graphics memory, so using it everywhere slows the page down.',
  ],
  syntax: [
    {
      title: 'Tools for better performance',
      level: 'beginner',
      language: 'css',
      code: `/* Skip work for long pages */
.article-section {
  content-visibility: auto;
  contain-intrinsic-size: auto 600px;   /* estimate, then the remembered size */
}

/* Keep effects of changes inside */
.widget { contain: content; }

/* Cheap movement */
.drawer { transform: translateX(-100%); transition: transform 200ms; }
.drawer.open { transform: none; }

/* Only shortly before it is needed */
.card:hover .image { will-change: transform; }`,
    },
  ],
  examples: [
    {
      title: 'Loading CSS without unnecessary waiting',
      level: 'beginner',
      language: 'html',
      filename: 'index.html',
      code: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Academy</title>

    <!-- Small and important: directly in the page -->
    <style>
      body { margin: 0; font: 1rem/1.5 system-ui, sans-serif; }
      .hero { min-height: 60svh; background: #1d2939; color: white; }
    </style>

    <!-- The main file, cached for a long time thanks to the hash -->
    <link rel="stylesheet" href="/css/main.4f2a9c.css" />

    <!-- Does not block on screens -->
    <link rel="stylesheet" href="/css/print.81be07.css" media="print" />
  </head>
  <body>
    <header class="hero"><h1>Learn to code</h1></header>
  </body>
</html>`,
      output: `main.css blocks the first paint until it is loaded
print.css is loaded with low priority and does not block`,
      steps: [
        'Every stylesheet whose `media` matches delays the first paint.',
        'The print file does not match on a screen, so the browser does not wait for it.',
        'The inline part only pays off if the main file is also loaded without blocking. Tools such as Angular\'s build create both automatically.',
        'The hash in the file name changes with the content, so the file can be cached for a year.',
        'Use the Coverage panel in DevTools to see how much of a file the page really uses.',
      ],
    },
    {
      title: 'Counting forced layouts',
      level: 'intermediate',
      language: 'javascript',
      filename: 'thrashing.mjs',
      code: `// A small model of the browser: reading a size after a change forces a layout
class FakeBrowser {
  layouts = 0;
  dirty = false;
  widths = Array(100).fill(200);

  read(i) {
    if (this.dirty) { this.layouts++; this.dirty = false; }
    return this.widths[i];
  }
  write(i, width) {
    this.widths[i] = width;
    this.dirty = true;
  }
  endOfFrame() {
    if (this.dirty) { this.layouts++; this.dirty = false; }
    return this.layouts;
  }
}

const mixed = new FakeBrowser();
for (let i = 0; i < 100; i++) mixed.write(i, mixed.read(i) / 2);
console.log('read and write alternately:', mixed.endOfFrame(), 'layouts');

const batched = new FakeBrowser();
const widths = Array.from({ length: 100 }, (_, i) => batched.read(i));
widths.forEach((width, i) => batched.write(i, width / 2));
console.log('read all, then write all:  ', batched.endOfFrame(), 'layout');`,
      output: `read and write alternately: 100 layouts
read all, then write all:   1 layout`,
      runnable: true,
      steps: [
        'After each write, the sizes are out of date.',
        'The next read needs the right value at once, so the browser must calculate the layout immediately.',
        'In the first loop this happens 100 times in one frame.',
        'In the second, all reads come first. All changes are then handled together at the end of the frame.',
        'Reading `offsetWidth`, `getBoundingClientRect()`, `scrollTop` or `getComputedStyle(…).width` has this effect. The Performance panel marks it as "Forced reflow".',
      ],
    },
    {
      title: 'Skipping work with content-visibility',
      level: 'advanced',
      language: 'html',
      filename: 'content-visibility.html',
      code: `<!doctype html>
<style>
  body { margin: 0; }
  section { height: auto; }
  .auto section { content-visibility: auto; contain-intrinsic-size: auto 500px; }
  p { margin: 0; height: 100px; }
</style>

<div class="auto" id="list"></div>

<script>
  const list = document.getElementById('list');
  for (let i = 1; i <= 50; i++) {
    const section = document.createElement('section');
    section.innerHTML = '<p>Part ' + i + '</p>';
    list.append(section);
  }

  const heights = () => [...list.children].map((s) => s.offsetHeight);
  // The browser decides after a frame which sections are near the viewport
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const h = heights();
    console.log('first section (visible):', h[0]);
    console.log('last section (skipped):', h.at(-1));
    console.log('text can be found:', list.lastElementChild.textContent);
  }));
</script>`,
      output: `first section (visible): 100
last section (skipped): 500
text can be found: Part 50`,
      steps: [
        'Sections near the viewport are displayed normally and have their real height of 100px.',
        'Those far away are skipped. They get the estimated height of 500px without any work inside.',
        'The content is still in the DOM, so search in the page and screen readers can find it.',
        '`auto` in `contain-intrinsic-size` makes the browser remember the real size once it has been displayed.',
        'A poor estimate makes the scrollbar jump. Choose a typical height.',
        'It is worthwhile for long pages with many complex sections, not for short ones.',
      ],
    },
  ],
  lineByLine: [
    { code: 'media="print"', note: 'On screens the file is loaded later and does not block.' },
    { code: 'content-visibility: auto;', note: 'Skips rendering until the section comes near the viewport.' },
    { code: 'contain: content;', note: 'Tells the browser that changes inside do not affect the outside.' },
    { code: 'will-change: transform;', note: 'A promise to the browser. Remove it when the effect is over.' },
  ],
  realWorld: [
    'Angular inlines critical CSS during the production build and loads the rest without blocking.',
    'Documentation and news sites use `content-visibility` for long articles and comment lists.',
    'A common finding in audits: 80 percent of the CSS is unused on the first page, often a framework included as a whole.',
  ],
  mistakes: [
    { mistake: 'Rewriting selectors to save microseconds.', fix: 'Measure first. Usually file size, layout and paint matter more.' },
    { mistake: 'Writing `* { will-change: transform }`.', fix: 'It uses a lot of memory. Apply it to single elements for a short time.' },
    { mistake: 'Reading sizes in a loop that also changes styles.', fix: 'Read first, then write, or use a `ResizeObserver`.' },
    { mistake: 'Inlining the whole stylesheet into each page.', fix: 'It cannot be cached separately. Inline only what the first view needs.' },
    { mistake: 'Judging speed on a fast developer laptop.', fix: 'Use CPU slowdown and real phones.' },
  ],
  bestPractices: [
    'Split CSS by route and remove unused parts.',
    'Compress with Brotli and cache files with a hash.',
    'Animate only `transform` and `opacity`.',
    'Reserve space for images, ads and late content.',
    'Set a size budget for CSS and check it in CI.',
  ],
  interview: [
    { level: 'beginner', question: 'Why is CSS called render-blocking?', answer: 'The browser does not paint until the stylesheets in the head have been loaded and processed. Otherwise users would see an unstyled page for a moment. Large or slow CSS files therefore delay the first visible content.' },
    { level: 'beginner', question: 'How can you reduce the size of CSS?', answer: 'Remove unused rules, split styles by page, minify in the build and compress with Brotli or gzip on the server. Reusable components and tokens avoid repeated code. The Coverage panel in DevTools shows what is not used.' },
    { level: 'intermediate', question: 'Why can reading offsetHeight inside a loop make a page slow?', answer: 'If the loop also changes styles, each read needs a current layout, so the browser must calculate it again and again within one frame. This is called layout thrashing. Group all reads before all writes, or use `requestAnimationFrame` and observers.' },
    { level: 'intermediate', question: 'Are complex CSS selectors slow?', answer: 'Rarely in a noticeable way. Browsers use indexes and filters and reject most rules immediately. Exceptions are huge DOM trees with frequent changes, or broad `:has()` conditions. DevTools can show selector statistics for a recording. Simple selectors are mainly a matter of maintenance.' },
    { level: 'advanced', question: 'What does content-visibility: auto do, and what are its risks?', answer: 'It applies containment and skips style, layout and paint for content outside the viewport, until it comes near. This can shorten the first rendering of long pages considerably. Without a good `contain-intrinsic-size` the scroll height changes while scrolling. Content that should extend beyond the section, such as menus, is clipped by paint containment. Reading sizes inside forces the work anyway.' },
    { level: 'scenario', question: 'Scrolling on a page with many cards stutters on phones. How do you proceed?', answer: 'Record scrolling in the Performance panel with CPU slowdown, and look at which step is long. Long paint points to large shadows, `backdrop-filter` or fixed backgrounds; the paint flashing option shows the areas. Long layout or scripts point to scroll handlers that read sizes. Reduce the effect, use `IntersectionObserver` instead of scroll events, and try `content-visibility` or virtual scrolling for long lists. Then measure again.' },
    { level: 'production', question: 'How do you stop CSS from growing and slowing a product over the years?', answer: 'Set budgets for initial and per-route CSS, so that the build fails when they are exceeded. Keep styles with their components, so they are deleted together. Report unused CSS and duplicated values regularly. Follow LCP, CLS and INP from real users by page type, and connect jumps with releases. Replace libraries that are only partly used, and give one team responsibility for the shared layers.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Coverage', task: 'Measure the unused CSS on the first page of three websites.', expected: 'For each: total size, unused share and the likely source.' },
    { level: 'intermediate', title: 'Remove thrashing', task: 'Write a page that sets 500 boxes to equal height, first with alternating access and then in two phases.', expected: 'Recordings from the Performance panel with the time for both.' },
    { level: 'advanced', title: 'Long page', task: 'Optimise a page of 300 complex sections with `content-visibility`.', expected: 'Rendering time before and after, and a scrollbar that does not jump noticeably.' },
  ],
  quiz: [
    { question: 'Which change can skip both layout and paint?', options: ['color', 'width', 'transform', 'font-size'], answer: 2, explanation: 'transform can be handled by the compositor alone.' },
    { question: 'Which code pattern causes layout thrashing?', options: ['Reading all sizes, then writing', 'Reading and writing alternately in a loop', 'Using classes', 'Using CSS variables'], answer: 1, explanation: 'Each read after a write forces a new layout.' },
    { question: 'What is contain-intrinsic-size for?', options: ['Maximum image size', 'An estimated size for skipped content', 'The size of the viewport', 'Font scaling'], answer: 1, explanation: 'Without it, skipped sections would have no height, and the scrollbar would jump.' },
  ],
  diagrams: [],
};
