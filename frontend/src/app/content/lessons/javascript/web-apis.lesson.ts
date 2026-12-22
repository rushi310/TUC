import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'javascript',
  topicId: 'web-apis',
  title: 'Web APIs',
  level: 'intermediate',
  minutes: 35,
  summary: 'What the browser offers beyond the language: observers, workers, clipboard, URLs, channels and permissions, and how to use them safely.',

  definition: [
    'Web APIs are the functions and objects that the browser provides to JavaScript: the DOM, `fetch`, timers, storage, camera, location and many more.',
    'They do not belong to the language itself. In Node.js, some are missing, such as the DOM, while others such as `fetch` and `URL` exist.',
  ],
  why: [
    'Many tasks for which a library used to be necessary are built in today.',
    'Built-in functions are faster, need no download and are maintained by the browser makers.',
  ],
  internals: [
    'Powerful functions such as camera, location or clipboard reading need HTTPS and the permission of the user. The browser asks at the first use.',
    'Some need a real user action, such as a click, immediately before. This is called user activation.',
    'Observers report changes instead of being asked again and again: `IntersectionObserver` for visibility, `ResizeObserver` for size, `MutationObserver` for DOM changes.',
    'A web worker runs a script on its own thread without access to the DOM. Data is copied in messages or transferred.',
    'Whether a function exists is checked with feature detection: `if ("share" in navigator)`. Reading the browser name is unreliable.',
    'The `Permissions-Policy` header can switch off powerful functions for a page and its iframes.',
  ],
  syntax: [
    {
      title: 'A selection',
      level: 'beginner',
      language: 'javascript',
      code: `const url = new URL('/search?q=css', location.origin);
url.searchParams.append('page', '2');

async function copy(text) {
  await navigator.clipboard.writeText(text);            // HTTPS and a click are needed
}
async function share() {
  if ('share' in navigator) await navigator.share({ title: document.title, url: location.href });
}
navigator.geolocation?.getCurrentPosition((p) => p.coords.latitude, (e) => e.message);

const seen = new IntersectionObserver((entries) => entries.filter((e) => e.isIntersecting));
seen.observe(document.body);

history.pushState({ page: 2 }, '', '?page=2');          // change the address without loading
addEventListener('popstate', (e) => e.state);           // back and forward

document.addEventListener('visibilitychange', () => document.hidden);
crypto.randomUUID();                                    // a unique id
const channel = new BroadcastChannel('cart');           // messages between tabs
channel.close();`,
    },
  ],
  examples: [
    {
      title: 'Addresses, ids and formatting',
      level: 'beginner',
      language: 'javascript',
      filename: 'url.js',
      code: `const url = new URL('https://shop.example/search?q=css&page=1#top');
console.log(url.hostname, url.pathname, url.hash);

url.searchParams.set('page', 2);
url.searchParams.append('tag', 'grid & flex');
console.log(url.href);
console.log(Object.fromEntries(url.searchParams));

console.log(new URL('../css/', 'https://shop.example/courses/java/').href);
console.log(URL.canParse('not an address'), URL.canParse('https://a.example'));

const id = crypto.randomUUID();
console.log(id.length, id === crypto.randomUUID());

const bytes = new TextEncoder().encode('नमस्ते');
console.log('नमस्ते'.length, bytes.length, new TextDecoder().decode(bytes));`,
      output: `shop.example /search #top
https://shop.example/search?q=css&page=2&tag=grid+%26+flex#top
{ q: 'css', page: '2', tag: 'grid & flex' }
https://shop.example/courses/css/
false true
36 false
6 18 नमस्ते`,
      runnable: true,
      steps: [
        '`URL` takes an address apart and encodes special characters correctly.',
        'With a second argument, relative addresses are resolved.',
        '`crypto.randomUUID()` creates ids that practically never repeat. In browsers it needs HTTPS.',
        'In UTF-8, each of these characters needs three bytes. This matters for size limits.',
        'These functions work in browsers and in Node.js.',
      ],
    },
    {
      title: 'Observing instead of asking',
      level: 'intermediate',
      language: 'html',
      filename: 'observers.html',
      code: `<div id="box" style="inline-size: 200px">Content</div>
<div style="block-size: 2000px" aria-hidden="true"></div>
<p id="end">End of the list</p>

<script>
  const box = document.getElementById('box');
  const end = document.getElementById('end');
  const nextFrame = () => new Promise((resolve) => setTimeout(() => requestAnimationFrame(() => setTimeout(resolve, 50)), 50));

  const resize = new ResizeObserver(([entry]) => console.log('width', entry.contentRect.width));
  resize.observe(box);

  const visible = new IntersectionObserver(([entry]) => console.log('end visible:', entry.isIntersecting));
  visible.observe(end);

  const changes = new MutationObserver((records) =>
    console.log('changes:', records.map((r) => r.type).join(', ')));
  changes.observe(box, { childList: true, attributes: true });

  (async () => {
    await nextFrame();
    console.log('--');
    box.style.inlineSize = '300px';
    box.append('!');
    await nextFrame();
    console.log('--');
    visible.disconnect();
    resize.disconnect();
    changes.disconnect();
    box.append('no longer observed');
    await nextFrame();
    console.log('end');
  })();
</script>`,
      output: `width 200
end visible: false
--
changes: attributes, childList
width 300
--
end`,
      steps: [
        '`ResizeObserver` and `IntersectionObserver` report once at the start, and then at each change.',
        'The end of the list is 2000 pixels further down, so it is not visible. If it became visible, more entries could be loaded.',
        '`MutationObserver` collects changes and reports them together as a microtask, so before the width.',
        '`disconnect()` ends observation. Do this when the component is removed.',
        'Compared with `scroll` events with `getBoundingClientRect`, observers cause much less work.',
      ],
    },
    {
      title: 'Calculating in a worker',
      level: 'advanced',
      language: 'html',
      filename: 'worker.html',
      code: `<p role="status" id="info">Ready</p>

<script>
  // The worker code in the same file, only for this example. Normally: new Worker('worker.js')
  const code = \`
    onmessage = ({ data: { id, numbers } }) => {
      let sum = 0;
      for (const n of numbers) sum += n;
      postMessage({ id, sum, hasDom: typeof document !== 'undefined' });
    };\`;
  const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));

  class SumWorker {
    #worker = new Worker(url);
    #open = new Map();
    #next = 0;
    constructor() {
      this.#worker.onmessage = ({ data }) => {
        this.#open.get(data.id).resolve(data);
        this.#open.delete(data.id);
      };
      this.#worker.onerror = (e) => { for (const p of this.#open.values()) p.reject(new Error(e.message)); };
    }
    sum(numbers) {
      const id = this.#next++;
      return new Promise((resolve, reject) => {
        this.#open.set(id, { resolve, reject });
        this.#worker.postMessage({ id, numbers }, [numbers.buffer]);   // transfer, do not copy
      });
    }
    close() { this.#worker.terminate(); }
  }

  (async () => {
    const worker = new SumWorker();
    const numbers = new Float64Array(1_000_000).fill(2);
    const promise = worker.sum(numbers);
    console.log('the page stays free, numbers left here:', numbers.length);
    const { sum, hasDom } = await promise;
    console.log('sum', sum, '| DOM in worker:', hasDom);
    const [a, b] = await Promise.all([worker.sum(Float64Array.of(1, 2)), worker.sum(Float64Array.of(3))]);
    console.log(a.sum, b.sum);
    worker.close();
    URL.revokeObjectURL(url);
  })();
</script>`,
      output: `the page stays free, numbers left here: 0
sum 2000000 | DOM in worker: false
3 3`,
      steps: [
        'The worker calculates on its own thread. Scrolling and clicks remain smooth.',
        'The second argument of `postMessage` transfers the memory instead of copying it. Afterwards it is empty on the main page.',
        'An id connects each answer with its question, so that several calculations can run at the same time.',
        'A worker cannot reach the DOM. It sends results, and the page displays them.',
        'In projects, a library such as Comlink takes over this exchange of messages.',
      ],
    },
  ],
  lineByLine: [
    { code: "'share' in navigator", note: 'Feature detection before use.' },
    { code: 'observer.disconnect()', note: 'Ends observation and releases elements.' },
    { code: 'postMessage(data, [buffer])', note: 'The list contains what should be transferred rather than copied.' },
    { code: 'history.pushState(state, "", url)', note: 'The basis of navigation in single-page apps.' },
  ],
  realWorld: [
    'Routers in Angular and React are based on the History API.',
    'Service workers make pages usable offline and allow push messages.',
    'The site MDN documents every web API with examples and browser support.',
  ],
  mistakes: [
    { mistake: 'Asking for location or notifications right when the page loads.', fix: 'Ask only after a click, when the benefit is obvious. A refusal is often permanent.' },
    { mistake: 'Recognising browsers by `navigator.userAgent`.', fix: 'Check for the feature.' },
    { mistake: 'Not handling refusal.', fix: 'Offer another way, such as entering the city by hand.' },
    { mistake: 'Using workers for tiny tasks.', fix: 'Starting one and copying data also costs time. Measure first.' },
    { mistake: 'Accessing `window` during server rendering.', fix: 'Run it only in the browser, in Angular with `afterNextRender`.' },
  ],
  bestPractices: [
    'Look for a built-in function before installing a package.',
    'Check support and offer a fallback.',
    'End observers, channels and workers when they are no longer needed.',
    'Request as few permissions as possible.',
    'Wrap APIs in a service, so that they can be replaced in tests.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between JavaScript and Web APIs?', answer: 'JavaScript is the language with its syntax, types and built-in objects such as `Array` and `Promise`. Web APIs are provided by the browser: the DOM, `fetch`, `setTimeout`, `localStorage` and others. That is why `document` does not exist in Node.js.' },
    { level: 'beginner', question: 'How do you check whether a browser supports a feature?', answer: 'With feature detection: `if ("geolocation" in navigator)` or `if (window.IntersectionObserver)`. If it is missing, offer an alternative. Do not conclude it from the browser name, since this text is unreliable and changes.' },
    { level: 'intermediate', question: 'What is IntersectionObserver used for?', answer: 'It reports when an element enters or leaves the visible area or a container. It is used for loading images later, for endless lists, for statistics on visibility and for effects while scrolling. It works asynchronously and is much cheaper than calculating positions at each `scroll` event.' },
    { level: 'intermediate', question: 'What can a web worker do, and what can it not do?', answer: 'It runs JavaScript on its own thread and can use `fetch`, timers, IndexedDB and `crypto`. It has no access to the DOM, `window` or `localStorage`. It communicates by messages, with data copied by structured clone or transferred. It is suitable for long calculations, such as processing images or large JSON.' },
    { level: 'advanced', question: 'What is the difference between a web worker and a service worker?', answer: 'A web worker belongs to one page and calculates for it. A service worker is a go-between for all pages of its scope and the network. It can answer requests from a cache, receive push messages and is started and stopped by the browser as needed. It must not keep state in variables, needs HTTPS and has its own life cycle with installing, waiting and activating.' },
    { level: 'scenario', question: 'Copying to the clipboard works in Chrome on your computer, but not for customers. What do you check?', answer: '`navigator.clipboard` exists only over HTTPS or on localhost. Writing must follow directly on a user action. If there is an `await` on a long request in between, Safari in particular refuses it; there you pass a promise to `ClipboardItem`. In iframes, `allow="clipboard-write"` is needed. Catch the error, and offer a selected text field as an alternative, with a message about success or failure.' },
    { level: 'production', question: 'How do you introduce a service worker without locking users into an old version?', answer: 'Use a proven library, such as Angular\'s service worker or Workbox. Never cache `index.html` and the worker file for long. Version the caches and delete old ones on activation. Inform users about a new version with a button to reload, instead of exchanging files while they are working. Prepare a "kill switch": a worker that unregisters itself and clears the caches. Test updates from an old to a new version, and do not cache personal data.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Copy button', task: 'Build a button that copies a code example and confirms it.', expected: 'The confirmation is announced, and an error leads to a message.' },
    { level: 'intermediate', title: 'Endless list', task: 'Load more entries with `IntersectionObserver` as soon as the end comes near.', expected: 'No double loading, and a "Load more" button also exists for keyboard users.' },
    { level: 'advanced', title: 'Search in a worker', task: 'Search 200,000 entries in a worker while the user types.', expected: 'No long task above 50 ms on the main thread, and only the latest result is displayed.' },
  ],
  quiz: [
    { question: 'Which of these is not part of the JavaScript language?', options: ['Map', 'Promise', 'document', 'JSON'], answer: 2, explanation: 'document is provided by the browser.' },
    { question: 'What can a web worker not access?', options: ['fetch', 'Timers', 'The DOM', 'Its own variables'], answer: 2, explanation: 'Only the main thread can change the page.' },
    { question: 'Which observer reports visibility?', options: ['ResizeObserver', 'MutationObserver', 'IntersectionObserver', 'PerformanceObserver'], answer: 2, explanation: 'It compares an element with the visible area.' },
  ],
  diagrams: [],
};
