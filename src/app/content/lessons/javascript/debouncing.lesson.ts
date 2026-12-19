import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'javascript',
  topicId: 'debouncing',
  title: 'Debouncing',
  level: 'advanced',
  minutes: 25,
  summary: 'Waiting until a series of events has come to rest before acting, for searches, saving and resizing, with cancel and leading options.',

  definition: [
    'Debouncing means running a function only when no new call has come for a certain time. Each new call starts the waiting time again.',
    'Compare it with a lift door: it closes only when nobody has come through for a few seconds.',
  ],
  why: [
    'Someone who types "javascript" triggers ten events. Ten server requests would be nine too many.',
    'Only the last state matters. The intermediate ones can be skipped.',
  ],
  internals: [
    'The wrapper function remembers a timer in its closure. Each call clears it with `clearTimeout` and sets a new one.',
    'When the time is over, the original function runs with the arguments of the last call.',
    'Variants: "trailing" runs at the end (the usual case), and "leading" runs at the first call and then ignores others until there is peace.',
    'With constant events, a simple debounce would never run. A maximum wait (`maxWait`) solves this.',
    'The delay is felt by the user. For a search, 200 to 300 ms are common. For automatic saving, one to two seconds.',
    'Debouncing reduces the number of calls, but does not guarantee the order of answers. Old answers must still be discarded.',
  ],
  syntax: [
    {
      title: 'The basic form',
      level: 'beginner',
      language: 'javascript',
      code: `function debounce(fn, delay) {
  let timer;
  return function (...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), delay);
  };
}

const search = debounce((text) => console.log('search', text), 300);
// input.addEventListener('input', () => search(input.value));

// RxJS (for example in Angular):
// valueChanges.pipe(debounceTime(300), distinctUntilChanged(), switchMap(load))`,
    },
  ],
  examples: [
    {
      title: 'One request instead of five',
      level: 'beginner',
      language: 'javascript',
      filename: 'search.js',
      code: `function debounce(fn, delay) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

let events = 0;
const search = debounce((text) => console.log('request for', text), 60);

async function type(word) {
  for (let i = 1; i <= word.length; i++) {
    events++;
    search(word.slice(0, i));
    await wait(5);
  }
}

(async () => {
  await type('grid');
  await wait(150);
  await type('flex');
  await wait(150);
  console.log('events:', events);
})();`,
      output: `request for grid
request for flex
events: 8`,
      runnable: true,
      steps: [
        'Each letter calls `search` and starts the time again.',
        'After the last letter, 60 ms pass without a call, and the request is sent.',
        'Eight events lead to two requests.',
        'The function receives the arguments of the last call, so the complete word.',
      ],
    },
    {
      title: 'With cancel, flush and maximum wait',
      level: 'intermediate',
      language: 'javascript',
      filename: 'full.js',
      code: `function debounce(fn, delay, { maxWait = Infinity } = {}) {
  let timer, firstCall, lastArgs;
  const run = () => {
    clearTimeout(timer);
    const args = lastArgs;
    timer = firstCall = lastArgs = undefined;
    fn(...args);
  };
  const debounced = (...args) => {
    lastArgs = args;
    firstCall ??= Date.now();
    clearTimeout(timer);
    const rest = maxWait - (Date.now() - firstCall);
    timer = setTimeout(run, Math.max(0, Math.min(delay, rest)));
  };
  debounced.cancel = () => { clearTimeout(timer); timer = firstCall = lastArgs = undefined; };
  debounced.flush = () => { if (timer !== undefined) run(); };
  return debounced;
}

const { mock } = require('node:test');
mock.timers.enable({ apis: ['setTimeout', 'Date'] });
const log = [];
const save = debounce((text) => log.push(text), 1000, { maxWait: 3000 });

save('draft 1');
mock.timers.tick(999);
console.log('after 999 ms:', log.length);
mock.timers.tick(1);
console.log('after 1000 ms:', log.join());

for (let i = 1; i <= 8; i++) { save('typing ' + i); mock.timers.tick(500); }
console.log('never at rest:', log.at(-1));
save.cancel();

save('thrown away');
save.cancel();
mock.timers.tick(5000);
save('page is closing');
save.flush();
console.log(log.at(-1), log.length);`,
      output: `after 999 ms: 0
after 1000 ms: draft 1
never at rest: typing 6
page is closing 3`,
      runnable: true,
      steps: [
        'The test uses an artificial clock from `node:test`, so it does not have to wait and always gives the same result.',
        'Someone who types without a break would never save. `maxWait` forces it after three seconds.',
        '`cancel` discards a waiting call, for example when the component is removed.',
        '`flush` runs it immediately, for example before leaving the page, so that nothing is lost.',
      ],
    },
    {
      title: 'A search field with everything that belongs to it',
      level: 'advanced',
      language: 'html',
      filename: 'search.html',
      code: `<label>Search <input id="q" type="search" autocomplete="off" /></label>
<p role="status" id="state"></p>

<script>
  const input = document.getElementById('q');
  const state = document.getElementById('state');
  let requests = 0;

  // Stands for fetch('/api/search?q=' + text, { signal })
  const loadResults = (text, signal) => new Promise((resolve, reject) => {
    requests++;
    const timer = setTimeout(() => resolve([text + ' 1', text + ' 2']), text.length < 4 ? 120 : 10);
    signal.addEventListener('abort', () => { clearTimeout(timer); reject(signal.reason); });
  });

  let timer, controller, lastText = '';
  function onInput({ now = false } = {}) {
    clearTimeout(timer);
    timer = setTimeout(async () => {
      const text = input.value.trim();
      if (text === lastText) return;
      lastText = text;
      controller?.abort();
      if (text.length < 2) { state.textContent = ''; return; }
      controller = new AbortController();
      const { signal } = controller;
      try {
        const results = await loadResults(text, signal);
        state.textContent = results.length + ' results for ' + text;
        console.log(state.textContent);
      } catch (error) {
        if (error.name !== 'AbortError') state.textContent = 'Search failed';
        else console.log('cancelled');
      }
    }, now ? 0 : 50);
  }
  input.addEventListener('input', () => onInput());
  input.addEventListener('keydown', (e) => e.key === 'Enter' && onInput({ now: true }));

  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const type = (text) => { input.value = text; input.dispatchEvent(new Event('input')); };
  (async () => {
    for (const t of ['c', 'cs', 'css']) { type(t); await wait(5); }
    await wait(90);                      // "css" is being loaded, slowly
    type('css grid');
    await wait(150);
    type('css grid ');                   // only a space more
    await wait(100);
    console.log('requests:', requests);
  })();
</script>`,
      output: `cancelled
2 results for css grid
requests: 2`,
      steps: [
        'The timer reduces the number of requests.',
        'Before each new request, the previous one is cancelled. So an old answer cannot replace a newer one.',
        'If the text has not changed, nothing is sent.',
        'Enter searches without delay, for people who do not want to wait.',
        'The number of results is in a status area and is read out by screen readers. The delay helps there as well: not every letter is announced.',
      ],
    },
  ],
  lineByLine: [
    { code: 'clearTimeout(timer);', note: 'Cancels the previous plan.' },
    { code: 'fn.apply(this, args)', note: 'Passes on `this` and all arguments.' },
    { code: 'debounced.flush()', note: 'Run what is waiting now.' },
    { code: 'controller?.abort()', note: 'Cancel the old request before the new one starts.' },
  ],
  realWorld: [
    'Search fields, automatic saving, checking whether a user name is free, recalculating after resizing.',
    'lodash offers `debounce` with `leading`, `trailing` and `maxWait`.',
    'In Angular, `debounceTime` from RxJS is common, and signal forms have a `debounce` rule.',
  ],
  mistakes: [
    { mistake: 'Creating the debounced function anew in each event.', fix: 'Each has its own timer. Create it once outside.' },
    { mistake: 'Debouncing a button such as "Buy".', fix: 'The user expects an immediate reaction. Disable the button instead.' },
    { mistake: 'Forgetting old answers.', fix: 'Cancel requests or check which one is the latest.' },
    { mistake: 'Not cancelling when the component is removed.', fix: 'Call `cancel()`.' },
    { mistake: 'Delays over 500 ms for visible reactions.', fix: 'The page feels slow. Try shorter ones.' },
  ],
  bestPractices: [
    'Debounce expensive work, not the display of typed text.',
    'Show immediately that something is happening.',
    'Combine it with cancelling requests.',
    'Test with artificial timers.',
    'Use a proven library for complicated options.',
  ],
  interview: [
    { level: 'beginner', question: 'What is debouncing?', answer: 'A function runs only when a certain time has passed since the last call. Each new call restarts the time. It is used for search fields, for example, so that a request is sent only after the typing has stopped.' },
    { level: 'beginner', question: 'Name three use cases for debouncing.', answer: 'A search while typing, automatic saving of a draft after a pause, and recalculating a layout after the window has been resized. In all cases only the final state is interesting, and intermediate ones can be skipped.' },
    { level: 'intermediate', question: 'Write a debounce function and explain how it works.', answer: 'The outer function keeps a variable `timer` and returns a function. This clears the timer and sets a new one, which calls the original function with the latest arguments after the delay. The variable survives between calls because of the closure. `this` is passed on with `apply`.' },
    { level: 'intermediate', question: 'What is the difference between leading and trailing debounce?', answer: 'Trailing runs at the end of a series, with the last arguments. Leading runs immediately at the first call and ignores the following ones until there has been peace for the set time. Leading gives immediate reaction, for example against double clicks. Both can be combined.' },
    { level: 'advanced', question: 'Why is debouncing a search not enough to always show the right results?', answer: 'It reduces the number of requests, but two can still be under way. If the older one answers later, it overwrites the newer result. Cancel the old one with an `AbortController`, compare a running number, or use `switchMap` in RxJS. Trim the text, and skip unchanged input.' },
    { level: 'scenario', question: 'Automatic saving with a 2-second debounce sometimes loses the last sentence. Why, and what do you do?', answer: 'The user leaves the page before the time is up. Call `flush()` on `visibilitychange` or `pagehide`, and send with `fetch` and `keepalive: true` or `sendBeacon`. Also keep the draft in local storage immediately, show "not yet saved", and warn when leaving with `beforeunload` while something is waiting. With constant typing, `maxWait` ensures regular saving.' },
    { level: 'production', question: 'How do you choose the delay for a search that is used a million times per day?', answer: 'Start with about 250 ms, since typical pauses between keys are 100 to 200 ms. Measure requests per search, the time until the result and how often requests are cancelled, and compare two or three values in an experiment. Reduce load additionally: at least two characters, caching frequent terms at a CDN, and limits on the server. Client-side debouncing is never protection against misuse, since requests can be sent directly.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Window size', task: 'Show the window size only after resizing has ended.', expected: 'One output per movement, not hundreds.' },
    { level: 'intermediate', title: 'Leading', task: 'Extend the simple `debounce` with the option `leading`.', expected: 'Tests with artificial timers for both variants.' },
    { level: 'advanced', title: 'Automatic saving', task: 'Build automatic saving with `maxWait`, `flush` when leaving and a visible state.', expected: 'No text is lost, even without a connection.' },
  ],
  quiz: [
    { question: 'What does each new call of a debounced function do?', options: ['Runs at once', 'Restarts the waiting time', 'Is put into a queue', 'Throws an error'], answer: 1, explanation: 'Only when there is peace does the function run.' },
    { question: 'With a delay of 300 ms and a key every 100 ms, how often does it run while typing?', options: ['Every 300 ms', 'With each key', 'Not until typing stops', 'Twice'], answer: 2, explanation: 'Each key restarts the 300 ms, as long as there is no maxWait.' },
    { question: 'Which variable makes debouncing possible?', options: ['A timer in the closure', 'A global counter', 'this', 'A promise'], answer: 0, explanation: 'It must survive between calls so that the old timer can be cleared.' },
  ],
  diagrams: ['js-event-loop'],
};
