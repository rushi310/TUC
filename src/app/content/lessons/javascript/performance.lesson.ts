import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'javascript',
  topicId: 'performance',
  title: 'JavaScript Performance',
  level: 'advanced',
  minutes: 35,
  summary: 'Measuring first, then loading less code, avoiding long tasks, choosing better algorithms and data structures, and checking the result.',

  definition: [
    'JavaScript performance is about how quickly code is loaded, how fast it runs, and whether the page reacts to the user in the meantime.',
    'A task of more than 50 ms on the main thread is called a long task, because users begin to feel the delay.',
  ],
  why: [
    'JavaScript is the most expensive part of many pages: it must be downloaded, parsed, compiled and executed. On a cheap phone, this takes many times longer than on your computer.',
    'Slow pages lose visitors, and search engines consider the measured values.',
  ],
  internals: [
    'Engines begin by interpreting code and translate frequently used functions into machine code. They assume that types stay the same. If this turns out wrong, they go back, which is called deoptimisation.',
    'The growth of the work matters more than small tricks. A search in a nested loop over 10,000 items means 100 million steps, and a `Map` makes 10,000 of them.',
    'The main thread also draws the page. While JavaScript runs, no click is handled. INP (Interaction to Next Paint) measures this reaction time. Good is at most 200 ms.',
    'Long work can be divided. With `await scheduler.yield()` or a timer, you let the browser do other things in between. Promises alone do not help, because microtasks run before drawing.',
    'Reading the layout after changing it forces the browser to calculate immediately. In loops, this is extremely expensive.',
    'Measurements in small tests often mislead, because the engine removes unused code or optimises it in a special way.',
  ],
  syntax: [
    {
      title: 'Measuring and dividing',
      level: 'beginner',
      language: 'javascript',
      code: `const start = performance.now();
// work
console.log(performance.now() - start, 'ms');

performance.mark('a');
performance.mark('b');
performance.measure('render', 'a', 'b');          // visible in the Performance panel

// Find long tasks of real users
new PerformanceObserver((list) => {
  for (const entry of list.getEntries()) console.log('long task', entry.duration);
}).observe({ type: 'longtask', buffered: true });

// Give the browser a chance between two steps
const pause = () => globalThis.scheduler?.yield?.() ?? new Promise((r) => setTimeout(r));

// Load code only when it is needed
button.addEventListener('click', async () => {
  const { openChart } = await import('./chart.js');
  openChart();
});`,
    },
  ],
  examples: [
    {
      title: 'The right data structure',
      level: 'beginner',
      language: 'javascript',
      filename: 'lookup.js',
      code: `const users = Array.from({ length: 2000 }, (_, id) => ({ id, name: 'User ' + id }));
const orders = Array.from({ length: 2000 }, (_, i) => ({ id: i, userId: 1999 - i }));

let steps = 0;
const slow = orders.map((order) => {
  const user = users.find((u) => { steps++; return u.id === order.userId; });
  return user.name;
});
console.log('with find:', steps.toLocaleString('en-US'), 'steps');

steps = 0;
const byId = new Map(users.map((u) => { steps++; return [u.id, u]; }));
const fast = orders.map((order) => { steps++; return byId.get(order.userId).name; });
console.log('with a Map:', steps.toLocaleString('en-US'), 'steps');

console.log('same result:', slow.every((name, i) => name === fast[i]));`,
      output: `with find: 2,001,000 steps
with a Map: 4,000 steps
same result: true`,
      runnable: true,
      steps: [
        'For each order, `find` goes through the users until it finds the right one.',
        'The `Map` is built once, and afterwards each look-up is one step.',
        'With ten times as much data, the first version needs a hundred times the steps, and the second only ten times.',
        'Counting steps gives the same result on every computer, whereas times vary.',
      ],
    },
    {
      title: 'Not blocking the page',
      level: 'intermediate',
      language: 'html',
      filename: 'chunks.html',
      code: `<progress id="bar" max="1" value="0" aria-label="Progress"></progress>

<script>
  const work = (ms) => { const end = performance.now() + ms; while (performance.now() < end); };
  const items = Array.from({ length: 40 }, (_, i) => i);
  const pause = () => new Promise((resolve) => setTimeout(resolve));

  async function longestDelay(run) {
    let longest = 0, last = performance.now(), active = true;
    const channel = new MessageChannel();
    channel.port1.onmessage = () => {
      longest = Math.max(longest, performance.now() - last);
      last = performance.now();
      if (active) channel.port2.postMessage(0);
    };
    channel.port2.postMessage(0);
    await new Promise((resolve) => setTimeout(resolve, 20));
    await run();
    await new Promise((resolve) => setTimeout(resolve, 20));
    active = false;
    return longest;
  }

  async function inPortions(list, fn, budget = 25) {
    let start = performance.now();
    for (const [i, item] of list.entries()) {
      fn(item);
      if (performance.now() - start > budget) {
        document.getElementById('bar').value = (i + 1) / list.length;
        await pause();
        start = performance.now();
      }
    }
  }

  (async () => {
    const all = await longestDelay(() => items.forEach(() => work(5)));
    const portions = await longestDelay(() => inPortions(items, () => work(5)));
    console.log('all at once blocks longer than 150 ms:', all > 150);
    console.log('in portions is clearly shorter:', portions < all / 2);
  })();
</script>`,
      output: `all at once blocks longer than 150 ms: true
in portions is clearly shorter: true`,
      steps: [
        '40 steps of 5 ms together block the page for 200 ms. During this time, no click works.',
        '`inPortions` looks at the clock and takes a break after 25 ms each time.',
        '`scheduler.yield()` is a newer alternative to the timer. The browser can handle clicks in the break, but your work continues before other waiting tasks. The helper here measures with such tasks, so it uses a timer.',
        'The total time becomes slightly longer, but the page stays usable.',
        'Calculations of several seconds belong in a web worker.',
      ],
    },
    {
      title: 'Finding the cause with a measurement',
      level: 'advanced',
      language: 'javascript',
      filename: 'measure.js',
      code: `// Measure carefully: warm up, repeat, take the median, use the result
function median(fn, runs = 15) {
  let sink = 0;
  for (let i = 0; i < 3; i++) sink += fn();
  const times = Array.from({ length: runs }, () => {
    const start = performance.now();
    sink += fn();
    return performance.now() - start;
  }).sort((a, b) => a - b);
  if (Number.isNaN(sink)) throw new Error('unexpected');
  return times[runs >> 1];
}

const rows = Array.from({ length: 3000 }, (_, i) => ['key' + i, i]);
const spread = () => Object.keys(rows.reduce((acc, [k, v]) => ({ ...acc, [k]: v }), {})).length;
const direct = () => Object.keys(Object.fromEntries(rows)).length;

const slow = median(spread, 5), fast = median(direct, 5);
console.log('direct is more than 20 times faster:', slow / fast > 20);

// Remember expensive results, with a limit
function memoize(fn, limit = 100) {
  const cache = new Map();
  return (key) => {
    if (cache.has(key)) return cache.get(key);
    const value = fn(key);
    cache.set(key, value);
    if (cache.size > limit) cache.delete(cache.keys().next().value);
    return value;
  };
}
let calls = 0;
const price = memoize((id) => { calls++; return id * 1.2; });
[10, 20, 10, 10, 20].forEach(price);
console.log('calculated', calls, 'times for 5 calls');

// Amdahl's law: how much does an improvement bring overall?
const overall = (share, factor) => 1 / (1 - share + share / factor);
console.log(overall(0.05, 100).toFixed(2), overall(0.8, 2).toFixed(2));`,
      output: `direct is more than 20 times faster: true
calculated 2 times for 5 calls
1.05 1.67`,
      runnable: true,
      steps: [
        'The first runs are not counted, because the engine still has to optimise. The median is not disturbed by single outliers.',
        'Copying the object with each step causes work that grows with the square.',
        'Memoizing is worthwhile for expensive functions that always give the same result for the same input.',
        'The last line shows why measuring comes first: making 5% of the time a hundred times faster gives 5% overall. Making 80% twice as fast gives 67%.',
      ],
    },
  ],
  lineByLine: [
    { code: 'new Map(users.map((u) => [u.id, u]))', note: 'An index for quick look-ups.' },
    { code: 'await pause();', note: 'Gives the browser the opportunity to draw and handle clicks.' },
    { code: "await import('./chart.js')", note: 'Moves code out of the first download.' },
    { code: "performance.measure('render', …)", note: 'Makes your own sections visible in the Performance panel.' },
  ],
  realWorld: [
    'Use Lighthouse for a first overview, the Performance panel for causes, and data from real users for the truth.',
    'Tools such as `source-map-explorer` show which packages are large. Often a date or icon library is the cause.',
    'In Angular, `@defer`, lazy routes, `track` in `@for` and `computed()` are the most effective measures.',
  ],
  mistakes: [
    { mistake: 'Optimising by feeling.', fix: 'Measure, change one thing, measure again.' },
    { mistake: 'Testing only on a fast computer.', fix: 'Throttle CPU and network in DevTools, or use a real mid-range phone.' },
    { mistake: 'Discussing `for` against `forEach`.', fix: 'The difference hardly ever matters. Look at algorithms, the DOM and the network.' },
    { mistake: 'Loading a library for one function.', fix: 'Import only the part, or write three lines yourself.' },
    { mistake: 'Caching everything.', fix: 'Caches cost memory and can be out of date. Use them where measurements justify it.' },
  ],
  bestPractices: [
    'Send less JavaScript. This helps most of all.',
    'Set a size budget for the build, and let CI check it.',
    'Keep tasks under 50 ms.',
    'Draw only what is visible.',
    'Write clear code first, and optimise the few places that matter.',
  ],
  interview: [
    { level: 'beginner', question: 'How do you measure how long a piece of JavaScript takes?', answer: 'For a quick look, `performance.now()` before and after, or `console.time()`. For the whole page, the Performance panel of the browser shows where the time goes. A single measurement varies, so repeat it and compare medians.' },
    { level: 'beginner', question: 'Why does a long calculation freeze the page?', answer: 'JavaScript, clicks and drawing share one main thread. While your code runs, nothing else can. Divide the work into small portions with breaks, or move it to a web worker.' },
    { level: 'intermediate', question: 'How do you reduce the JavaScript a page loads?', answer: 'Load routes and rare features on demand with `import()`, remove unused packages and code with tree shaking, choose smaller libraries, and do not translate for outdated browsers. Compress with Brotli and cache files with a hash in the name. A size budget in CI keeps it small.' },
    { level: 'intermediate', question: 'Why is a Map faster than Array.find for many look-ups?', answer: '`find` goes through the items one by one, so the work grows with the length. A `Map` finds a key in about constant time. For n look-ups among n items this means n instead of n² steps. For a handful of items the difference is meaningless.' },
    { level: 'advanced', question: 'What is INP, and how do you improve it?', answer: 'Interaction to Next Paint measures the time from a click or key press to the next picture, including waiting, handling and drawing. Good is at most 200 ms for 75% of visits. Improve it with shorter tasks, breaks through `scheduler.yield()`, less work in the handler, immediate visual feedback before the expensive part, smaller DOM changes and fewer third-party scripts.' },
    { level: 'scenario', question: 'A page with a table of 5,000 rows takes three seconds to filter. How do you proceed?', answer: 'Record it in the Performance panel. If scripting dominates, look for nested searches or repeated formatting, and prepare an index or precalculated search text. If layout and drawing dominate, show only visible rows with virtual scrolling or pages, and give rows stable keys so that elements are kept. Debounce the input. Measure after each step with the CPU slowed down.' },
    { level: 'production', question: 'How do you keep a large application fast over years?', answer: 'Collect LCP, INP and CLS from real users, by page and release, and define target values. Set budgets for bundle size in CI and automated Lighthouse runs against regressions. Review new dependencies and third-party scripts, including their removal date. Give someone responsibility, look at the numbers in each release, and treat a deterioration like a bug. Test with devices that your customers actually use.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Find duplicates', task: 'Write a search for duplicates with nested loops and with a `Set`, and count the steps.', expected: 'A table for 100, 1,000 and 10,000 items.' },
    { level: 'intermediate', title: 'Analyse a bundle', task: 'Examine the build of a project and remove or postpone the largest unnecessary part.', expected: 'Size before and after, with evidence that everything still works.' },
    { level: 'advanced', title: 'Long task', task: 'Find a task over 100 ms on a page and bring it below 50 ms.', expected: 'Two recordings, made with a CPU slowed down four times.' },
  ],
  quiz: [
    { question: 'From which duration is a task called a long task?', options: ['10 ms', '50 ms', '500 ms', '1 s'], answer: 1, explanation: 'Above this, reactions to input are noticeably delayed.' },
    { question: 'Which measure usually helps the start of a page most?', options: ['for instead of forEach', 'Less JavaScript', 'Shorter variable names', 'var instead of let'], answer: 1, explanation: 'Download, parsing and execution all become shorter.' },
    { question: 'Why does Promise.resolve().then() not give the browser time to draw?', options: ['Microtasks run before drawing', 'Promises are slow', 'It runs in a worker', 'It does give time'], answer: 0, explanation: 'All microtasks are processed before the browser continues with other work.' },
  ],
  diagrams: ['js-event-loop'],
};
