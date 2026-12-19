import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'javascript',
  topicId: 'throttling',
  title: 'Throttling',
  level: 'advanced',
  minutes: 25,
  summary: 'Running a function at most once per time span during constant events, with requestAnimationFrame for display, and rate limits for APIs.',

  definition: [
    'Throttling means running a function at most once in a certain time, however often it is called.',
    'Compare it with a tap that lets through one drop per second, no matter how much water is waiting.',
  ],
  why: [
    'While scrolling or moving the mouse, up to a hundred events per second arrive. Nobody sees that many updates.',
    'In contrast to debouncing, something happens regularly during the movement, not only at the end.',
  ],
  internals: [
    'The wrapper remembers when the function last ran. If enough time has passed, it runs, and otherwise the call is skipped or postponed.',
    'With a "trailing" call, the last skipped call is made up for. Without it, the final state would be missing, for example the last scroll position.',
    'For visual changes, `requestAnimationFrame` is the best limit: exactly once per picture, matched to the screen, with a pause in hidden tabs.',
    'The browser itself already sends `scroll` and `mousemove` at most about once per frame.',
    'For limits with short bursts, as with APIs, the token bucket is common: tokens are refilled regularly, and each call uses one.',
    'Servers report too many requests with status 429 and often with the header `Retry-After`.',
  ],
  syntax: [
    {
      title: 'The basic form',
      level: 'beginner',
      language: 'javascript',
      code: `function throttle(fn, interval) {
  let last = -Infinity;
  return function (...args) {
    const now = performance.now();
    if (now - last < interval) return;
    last = now;
    fn.apply(this, args);
  };
}
addEventListener('scroll', throttle(() => console.log(scrollY), 200), { passive: true });

// Once per frame, for visual changes
function perFrame(fn) {
  let waiting = false, latest;
  return (...args) => {
    latest = args;
    if (waiting) return;
    waiting = true;
    requestAnimationFrame(() => { waiting = false; fn(...latest); });
  };
}`,
    },
  ],
  examples: [
    {
      title: 'Throttle and debounce compared',
      level: 'beginner',
      language: 'javascript',
      filename: 'compare.js',
      code: `const { mock } = require('node:test');
mock.timers.enable({ apis: ['setTimeout', 'Date'] });

function throttle(fn, interval) {
  let last = -Infinity;
  return (...args) => {
    if (Date.now() - last < interval) return;
    last = Date.now();
    fn(...args);
  };
}
function debounce(fn, delay) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

const throttled = [], debounced = [];
const t = throttle((ms) => throttled.push(ms), 100);
const d = debounce((ms) => debounced.push(ms), 100);

for (let ms = 0; ms <= 350; ms += 10) {     // an event every 10 ms
  t(ms);
  d(ms);
  mock.timers.tick(10);
}
mock.timers.tick(500);
console.log('throttle:', throttled);
console.log('debounce:', debounced);`,
      output: `throttle: [ 0, 100, 200, 300 ]
debounce: [ 350 ]`,
      runnable: true,
      steps: [
        'The artificial clock makes the result the same each time.',
        'Throttling runs at once and then every 100 ms.',
        'Debouncing runs once, after the end, with the last value.',
        'The simple throttle misses the end at 350. The next example solves this.',
      ],
    },
    {
      title: 'Throttling without losing the end',
      level: 'intermediate',
      language: 'javascript',
      filename: 'trailing.js',
      code: `const { mock } = require('node:test');
mock.timers.enable({ apis: ['setTimeout', 'Date'] });

function throttle(fn, interval) {
  let last = -Infinity, timer, lastArgs;
  const run = () => {
    last = Date.now();
    timer = undefined;
    const args = lastArgs;
    lastArgs = undefined;
    fn(...args);
  };
  const throttled = (...args) => {
    lastArgs = args;
    if (timer !== undefined) return;                    // a call is already planned
    const rest = interval - (Date.now() - last);
    if (rest <= 0) run();
    else timer = setTimeout(run, rest);
  };
  throttled.cancel = () => { clearTimeout(timer); timer = lastArgs = undefined; };
  return throttled;
}

// Moves the clock forward millisecond by millisecond
const advance = (ms) => { while (ms-- > 0) mock.timers.tick(1); };

const saved = [];
const savePosition = throttle((position) => saved.push(position + '@' + Date.now()), 100);

for (const position of [0, 120, 250, 400, 480, 500]) {
  savePosition(position);
  advance(30);
}
advance(1000);
console.log(saved);

savePosition(900);
savePosition(950);
savePosition.cancel();
advance(1000);
console.log(saved.at(-1));`,
      output: `[ '0@0', '400@100', '500@200' ]
900@1180`,
      runnable: true,
      steps: [
        'The first call runs at once.',
        'Further calls only change the stored arguments. A timer is planned for the end of the interval.',
        'At 100 ms it runs with the latest value, 400, and at 200 with 500. The end is not lost.',
        '`cancel` discards the planned call, so 950 is not saved.',
      ],
    },
    {
      title: 'Respecting the limit of an API',
      level: 'advanced',
      language: 'javascript',
      filename: 'token-bucket.mjs',
      code: `class TokenBucket {
  #tokens; #updated;
  constructor({ capacity, perSecond, now = Date.now }) {
    Object.assign(this, { capacity, perSecond, now });
    this.#tokens = capacity;
    this.#updated = now();
  }
  #refill() {
    const time = this.now();
    this.#tokens = Math.min(this.capacity, this.#tokens + ((time - this.#updated) / 1000) * this.perSecond);
    this.#updated = time;
  }
  /** Returns 0 if the call is allowed, otherwise the waiting time in ms. */
  take() {
    this.#refill();
    if (this.#tokens >= 1) { this.#tokens--; return 0; }
    return Math.ceil(((1 - this.#tokens) / this.perSecond) * 1000);
  }
}

let clock = 0;
const bucket = new TokenBucket({ capacity: 3, perSecond: 2, now: () => clock });
console.log('burst:', [1, 2, 3, 4].map(() => bucket.take()));
clock = 500;
console.log('after 500 ms:', bucket.take(), bucket.take());
clock = 60_000;
console.log('after a minute:', [1, 2, 3, 4].map(() => bucket.take()));

// One client queues its calls and waits
async function limited(tasks, bucket, sleep) {
  const results = [];
  for (const task of tasks) {
    for (let wait; (wait = bucket.take()) > 0; ) await sleep(wait);
    results.push(await task());
  }
  return results;
}
const start = (clock = 100_000);
const tasks = Array.from({ length: 7 }, (_, i) => async () => i + '@' + (clock - start));
console.log((await limited(tasks, bucket, async (ms) => { clock += ms; })).join(' '));`,
      output: `burst: [ 0, 0, 0, 500 ]
after 500 ms: 0 500
after a minute: [ 0, 0, 0, 500 ]
0@0 1@0 2@0 3@500 4@1000 5@1500 6@2000`,
      runnable: true,
      steps: [
        'The bucket holds three tokens, and two per second are added.',
        'Three calls pass at once. For the fourth, the class gives the waiting time.',
        'After a long break the bucket is full, but not more than full.',
        '`limited` waits as long as necessary. Thus a client stays within the limit of a foreign API.',
        'Clock and waiting function are passed in, so that the test does not need real time.',
        'On a server, such a limit per user or IP address protects your own API. With several instances, the counter must be in a shared store such as Redis.',
      ],
    },
  ],
  lineByLine: [
    { code: 'if (now - last < interval) return;', note: 'Skips calls that come too early.' },
    { code: 'setTimeout(run, rest)', note: 'Plans the final call for the end of the interval.' },
    { code: 'requestAnimationFrame(…)', note: 'The natural limit for display.' },
    { code: 'bucket.take()', note: 'Says whether a call is allowed now, or how long to wait.' },
  ],
  realWorld: [
    'Typical cases: a reading progress bar, dragging, positions in a game, sending the cursor position to other users.',
    'Progress of a video is reported to the server every few seconds.',
    'Express apps use `express-rate-limit`, and nginx has `limit_req`.',
  ],
  mistakes: [
    { mistake: 'Throttling a search field.', fix: 'Intermediate states are requested. Use debouncing.' },
    { mistake: 'Losing the last value.', fix: 'Use a variant with a trailing call.' },
    { mistake: 'Throttling display work with `setTimeout(…, 16)`.', fix: 'Use `requestAnimationFrame`.' },
    { mistake: 'Throttling in the browser as protection for the server.', fix: 'Limits must be enforced on the server.' },
    { mistake: 'Using scroll events for visibility.', fix: 'Use `IntersectionObserver`, or CSS scroll-driven animations.' },
  ],
  bestPractices: [
    'Ask: do I need intermediate states? Yes: throttle. No: debounce.',
    'Choose the interval according to what the user notices: about 100 to 200 ms for numbers.',
    'Make the work itself cheap first.',
    'Respect `Retry-After` from foreign APIs.',
    'Clean up timers when a component ends.',
  ],
  interview: [
    { level: 'beginner', question: 'What is throttling?', answer: 'A function runs at most once per time span, even if it is called much more often. During constant scrolling, for example, it runs every 200 ms. The calls in between are skipped, or the last one is made up for.' },
    { level: 'beginner', question: 'What is the difference between throttling and debouncing?', answer: 'Throttling runs regularly during a series of events. Debouncing runs only after the series has ended. Throttling suits scrolling, dragging and progress. Debouncing suits searching, saving and validating.' },
    { level: 'intermediate', question: 'When do you use requestAnimationFrame instead of a throttle function?', answer: 'When something visible changes, such as positions while dragging. It runs exactly once before each drawing, adapts to 60 or 120 Hz and pauses in hidden tabs. A time-based throttle can fall between two frames and cause stuttering. For saving or sending, a time span is more suitable.' },
    { level: 'intermediate', question: 'Why does a throttle function need a trailing call?', answer: 'Without it, calls within the interval are lost, also the very last one. Then, for example, the final scroll position or slider value is not saved. The trailing variant plans a run at the end of the interval with the latest arguments.' },
    { level: 'advanced', question: 'Explain the token bucket algorithm.', answer: 'A bucket holds a maximum number of tokens and is refilled at a fixed rate. Each request takes one, and without a token it is refused or delayed. So short bursts up to the capacity are possible, but the average stays limited. You do not need a timer: the amount is calculated from the time that has passed. Alternatives are fixed and sliding windows.' },
    { level: 'scenario', question: 'A dashboard receives 200 price updates per second by WebSocket, and the page hangs. What do you do?', answer: 'Store incoming messages in a Map per share, so that only the latest price is kept. Draw the collected state once per frame with `requestAnimationFrame`, or even only four times per second, since nobody reads faster. Update only visible rows. Ask the server to send combined messages. For screen readers, do not announce every change.' },
    { level: 'production', question: 'How do you protect a public API from too many requests?', answer: 'Enforce limits on the server or gateway: per API key or user, and per IP address before login. Use a token bucket or sliding window in Redis, with stricter limits for expensive paths such as login. Answer with 429, `Retry-After` and the remaining quota in headers, and document the limits. Behind a proxy, determine the real address correctly. Observe how often limits take effect, and decide what should happen if Redis fails. Against large attacks, a CDN or WAF is needed as well.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Reading progress', task: 'Show how far a page has been scrolled in a bar, throttled per frame.', expected: 'At the very end it shows 100%.' },
    { level: 'intermediate', title: 'Choose rightly', task: 'Decide for eight cases between debounce, throttle, once per frame and neither.', expected: 'Each with a reason and a suitable time.' },
    { level: 'advanced', title: 'Sliding window', task: 'Write a limiter that allows at most 5 calls in any 10 seconds.', expected: 'Tests with an artificial clock, including the border cases.' },
  ],
  quiz: [
    { question: 'Events arrive every 10 ms for one second. About how often does a throttle of 200 ms run?', options: ['Once', 'About 5 times', '100 times', '20 times'], answer: 1, explanation: 'Once per 200 ms, so about five to six times in a second.' },
    { question: 'Which fits a search field best?', options: ['Throttle', 'Debounce', 'requestAnimationFrame', 'None'], answer: 1, explanation: 'Only the finished input is interesting.' },
    { question: 'Which HTTP status reports too many requests?', options: ['400', '403', '429', '503'], answer: 2, explanation: '429 Too Many Requests, often together with Retry-After.' },
  ],
  diagrams: ['js-event-loop'],
};
