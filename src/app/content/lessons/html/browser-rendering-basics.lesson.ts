import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'html',
  topicId: 'browser-rendering-basics',
  title: 'Browser Rendering Basics',
  level: 'advanced',
  minutes: 40,
  summary: 'From bytes to pixels: DOM, CSSOM, render tree, layout, paint and compositing, and what blocks each step.',

  definition: [
    'Rendering is how the browser turns HTML, CSS and JavaScript into pixels. The steps are: build the DOM and the CSSOM, combine them into a render tree, calculate layout, paint, and composite the layers.',
    'The critical rendering path is the part of this work that must finish before the user sees the first content.',
  ],
  why: [
    'Users judge a page by how soon it shows something and how smoothly it reacts. Knowing the steps tells you which change will help: a late stylesheet, a blocking script and a slow animation are three different problems.',
    'It also explains everyday advice, such as putting `defer` on scripts and animating `transform` instead of `left`.',
  ],
  internals: [
    'Parsing: the HTML is read as it arrives and the DOM grows step by step. A preload scanner looks ahead and starts fetching scripts, styles and images it finds in the markup.',
    'CSS blocks rendering. The browser does not paint until the stylesheets found in the head are loaded, as it would otherwise show unstyled content. CSS also holds back scripts that come after it, because they might read styles.',
    'A classic script without `defer` or `async` blocks the parser: the browser stops building the DOM, downloads the script, runs it and then goes on. With `defer`, it downloads in parallel and runs after parsing, in document order. With `async`, it runs as soon as it arrives, in any order. Module scripts are deferred by default.',
    'The render tree contains only what will be displayed. Elements with `display: none` are left out. Elements with `visibility: hidden` are included, because they still take up space.',
    'Layout calculates the size and position of each box. Paint records the drawing instructions. Compositing puts the layers together, often on the GPU. Changing `width` can require all three steps, changing `color` needs paint and compositing, and changing `transform` or `opacity` on its own layer may need only compositing.',
    'At 60 frames per second there are about 16.7 milliseconds per frame for scripts and rendering together. JavaScript and layout share the main thread, so a long task delays both clicks and painting.',
  ],
  syntax: [
    {
      title: 'Resource loading choices',
      level: 'beginner',
      language: 'html',
      code: `<!-- Blocks rendering until loaded -->
<link rel="stylesheet" href="/app.css" />

<!-- Does not block rendering, because the media query does not match -->
<link rel="stylesheet" href="/print.css" media="print" />

<!-- Blocks the parser -->
<script src="/legacy.js"></script>

<!-- Parallel download, runs after parsing, keeps order -->
<script src="/app.js" defer></script>

<!-- Parallel download, runs as soon as ready, no order -->
<script src="/analytics.js" async></script>

<!-- Deferred by default -->
<script type="module" src="/main.js"></script>`,
    },
  ],
  examples: [
    {
      title: 'When scripts run',
      level: 'beginner',
      language: 'html',
      filename: 'order.html',
      code: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Order</title>
    <script>
      document.addEventListener('DOMContentLoaded', () => console.log('4 DOMContentLoaded'));
      window.addEventListener('load', () => console.log('5 load'));
      console.log('1 head script, h1 exists:', document.querySelector('h1') !== null);
    </script>
    <script type="module">
      console.log('3 module, h1 exists:', document.querySelector('h1') !== null);
    </script>
  </head>
  <body>
    <h1>Hello</h1>
    <script>
      console.log('2 body script, h1 exists:', document.querySelector('h1') !== null);
    </script>
  </body>
</html>`,
      output: `1 head script, h1 exists: false
2 body script, h1 exists: true
3 module, h1 exists: true
4 DOMContentLoaded
5 load`,
      steps: [
        'The head script runs at once. The parser has not reached the `<h1>` yet.',
        'The module appears earlier than the body script but is deferred, so it waits.',
        'The body script runs when the parser reaches it, after the heading was created.',
        'Parsing ends, the module runs, and then `DOMContentLoaded` fires.',
        '`load` fires last, when images and other resources have finished too.',
      ],
    },
    {
      title: 'What each CSS property costs',
      level: 'intermediate',
      language: 'javascript',
      filename: 'cost.mjs',
      code: `// Simplified: the earliest step each change makes the browser repeat.
const steps = ['layout', 'paint', 'composite'];
const startsAt = {
  width: 'layout', top: 'layout', 'font-size': 'layout',
  color: 'paint', 'background-color': 'paint', 'box-shadow': 'paint',
  transform: 'composite', opacity: 'composite',
};

for (const property of ['width', 'color', 'transform']) {
  const needed = steps.slice(steps.indexOf(startsAt[property]));
  console.log(property.padEnd(10), '→', needed.join(' → '));
}

const frame = 1000 / 60;
const script = 9, layout = 6, paint = 4;
const total = script + layout + paint;
console.log('budget ' + frame.toFixed(1) + ' ms, used ' + total + ' ms:', total > frame ? 'frame dropped' : 'ok');
console.log('without layout and paint:', script, 'ms ok');`,
      output: `width      → layout → paint → composite
color      → paint → composite
transform  → composite
budget 16.7 ms, used 19 ms: frame dropped
without layout and paint: 9 ms ok`,
      runnable: true,
      steps: [
        'A change restarts the pipeline at one step, and every later step follows.',
        '`width` moves other boxes, so layout must run again.',
        '`color` does not change the geometry, so layout is skipped.',
        '`transform` moves a finished layer. When the element has its own layer, the main thread is hardly involved.',
        'The timings are example numbers. Measure real ones in the Performance panel.',
      ],
    },
    {
      title: 'Splitting a long task',
      level: 'advanced',
      language: 'html',
      filename: 'long-task.html',
      code: `<button type="button" id="run">Process 200 items</button>
<progress id="bar" max="200" value="0" aria-label="Progress"></progress>

<script>
  const bar = document.getElementById('bar');

  // Let the browser handle clicks and paint before continuing.
  const pause = () =>
    globalThis.scheduler?.yield ? scheduler.yield() : new Promise((resolve) => setTimeout(resolve));

  function work() {
    const end = performance.now() + 2; // pretend each item takes 2 ms
    while (performance.now() < end);
  }

  document.getElementById('run').addEventListener('click', async () => {
    let pauses = 0;
    let sliceStart = performance.now();
    for (let i = 1; i <= 200; i++) {
      work();
      if (performance.now() - sliceStart > 40) {
        bar.value = i;
        await pause();
        pauses++;
        sliceStart = performance.now();
      }
    }
    bar.value = 200;
    console.log('finished, paused more than 5 times:', pauses > 5);
  });
</script>`,
      output: `The progress bar moves while working, and the page still reacts to clicks
finished, paused more than 5 times: true`,
      steps: [
        'Without pauses, this would be one 400 ms task: no painting and no clicks until the end.',
        'The loop stops after about 40 ms, because tasks above 50 ms count as long tasks.',
        '`await pause()` ends the current task, so the browser can handle input and paint the bar.',
        '`scheduler.yield()` continues ahead of other queued work. `setTimeout` is the fallback where it is missing.',
        'A resolved promise alone would not help: microtasks run before the browser gets a chance to paint.',
        'For heavy calculations, a Web Worker is better, since it uses another thread.',
      ],
    },
  ],
  lineByLine: [
    { code: '<script src="/app.js" defer>', note: 'The best default for classic scripts.' },
    { code: '<script src="/analytics.js" async>', note: 'For independent scripts whose order does not matter.' },
    { code: 'media="print"', note: 'Still downloaded, at low priority, but it does not block rendering.' },
    { code: 'await pause()', note: 'Gives control back to the browser between pieces of work.' },
  ],
  realWorld: [
    'Angular\'s build inlines the critical CSS in the HTML and loads the rest without blocking, so prerendered pages can paint after a single request.',
    'In the Performance panel, purple shows style and layout, green shows paint and yellow shows scripting. A slow page usually has one dominant colour.',
    '`content-visibility: auto` tells the browser to skip layout and paint for sections that are off screen, which helps long documents.',
  ],
  mistakes: [
    { mistake: 'Adding `async` to scripts that depend on each other.', fix: 'Use `defer`, which keeps the order.' },
    { mistake: 'Loading CSS with `@import` inside another stylesheet.', fix: 'Use `<link>` elements or a bundler. An import is discovered only after the first file has arrived.' },
    { mistake: 'Animating `top`, `left`, `width` or `height`.', fix: 'Animate `transform` and `opacity`.' },
    { mistake: 'Putting `will-change` on many elements.', fix: 'Each layer uses memory. Add it only to an element that is about to animate, if measurement shows a benefit.' },
    { mistake: 'Optimising without measuring.', fix: 'Record a trace on a slow device profile first, and then fix the largest cost.' },
  ],
  bestPractices: [
    'Keep critical CSS small and load the rest later.',
    'Make important images and fonts discoverable in the HTML.',
    'Keep each main-thread task under 50 milliseconds.',
    'Group DOM reads and writes.',
    'Test with CPU and network throttling, because your laptop is faster than most phones.',
  ],
  interview: [
    { level: 'beginner', question: 'What are the main steps of browser rendering?', answer: 'The browser parses HTML into the DOM and CSS into the CSSOM, and combines them into a render tree of visible content. It then calculates layout (size and position), paints the content and composites the layers on screen. Later changes repeat some of these steps.' },
    { level: 'beginner', question: 'What is the difference between async and defer?', answer: 'Both download the script without stopping the parser. `defer` waits until the document is parsed and keeps the order of scripts. `async` runs a script as soon as it arrives, so the order is unpredictable and it can interrupt parsing. Use defer for application code and async for independent scripts such as analytics.' },
    { level: 'intermediate', question: 'Why is CSS render-blocking?', answer: 'Painting before the styles are known would show unstyled content and then rearrange it. The browser therefore waits for the stylesheets in the head whose media query matches. It keeps parsing the HTML in the meantime. Keep critical CSS small, and mark conditional stylesheets with `media`.' },
    { level: 'intermediate', question: 'What is the difference between reflow and repaint?', answer: 'Reflow, or layout, recalculates the geometry of elements, for example after changing a width or adding text, and can affect much of the page. Repaint redraws pixels without changing geometry, for example after changing a colour. Reflow is followed by repaint, so it costs more.' },
    { level: 'advanced', question: 'Why are transform and opacity cheaper to animate?', answer: 'When the element has its own compositor layer, changing these properties does not affect layout or require painting again. The compositor moves or blends the finished layer, usually on the GPU and off the main thread, so the animation stays smooth even while JavaScript is busy. Layers use memory, so promoting everything is counterproductive.' },
    { level: 'scenario', question: 'First Contentful Paint is 4 seconds although the server answers in 200 ms. Where do you look?', answer: 'Open the network waterfall and look for what delays the first paint: stylesheets and parser-blocking scripts in the head, chains such as CSS importing CSS, and slow third-party hosts. Check whether the HTML has content or waits for JavaScript. Then defer scripts, inline critical CSS, remove chains, preload the main font with `font-display: swap`, and prerender the content. Measure again with the same throttling.' },
    { level: 'production', question: 'How would you stop performance from getting worse over time?', answer: 'Collect Core Web Vitals from real users, split by page type and device, and alert on the 75th percentile. Set budgets in the build for JavaScript and CSS size, so a pull request that exceeds them fails. Run Lighthouse in CI on key pages with fixed throttling and compare medians, as single runs vary. Review third-party tags regularly, and connect each regression to a release.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Script order', task: 'Create a page with normal, async, defer and module scripts that log their names. Reload ten times.', expected: 'You can say which positions are fixed and which vary.' },
    { level: 'intermediate', title: 'Two animations', task: 'Animate 100 boxes with `left` and then with `transform`. Record both with 4x CPU slowdown.', expected: 'Screenshots of both recordings with the layout time noted.' },
    { level: 'advanced', title: 'Improve first paint', task: 'Take a slow page and reduce its First Contentful Paint by at least 30 percent.', expected: 'Before and after waterfalls, and a list of changes ordered by effect.' },
  ],
  quiz: [
    { question: 'Which script attribute keeps execution order and waits for parsing?', options: ['async', 'defer', 'preload', 'lazy'], answer: 1, explanation: 'Deferred scripts run in document order once the document has been parsed.' },
    { question: 'Which elements are missing from the render tree?', options: ['visibility: hidden', 'opacity: 0', 'display: none', 'position: absolute'], answer: 2, explanation: 'display: none generates no box. Hidden or transparent elements still take part in layout.' },
    { question: 'Changing background-color normally triggers…', options: ['Layout, paint and composite', 'Paint and composite', 'Composite only', 'Nothing'], answer: 1, explanation: 'The geometry stays the same, so layout is skipped, but the pixels must be drawn again.' },
  ],
  diagrams: ['html-dom-tree'],
};
