import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'javascript',
  topicId: 'async-await',
  title: 'Async/Await',
  level: 'intermediate',
  minutes: 35,
  summary: 'Writing asynchronous code that reads from top to bottom, handling errors with try, running tasks in parallel, and avoiding races.',

  definition: [
    'A function with `async` always returns a promise. Inside it, `await` pauses the function until a promise has settled, and then gives its value.',
    'The program as a whole does not wait. Only this function pauses, and everything else goes on.',
  ],
  why: [
    'The code looks like normal code: one step after another, with `if`, loops and `try`/`catch`.',
    'Long promise chains in which values from earlier steps are needed become much simpler.',
  ],
  internals: [
    'The function runs normally up to the first `await`. Then it is taken off the call stack and continues later as a microtask.',
    '`await` on a rejected promise throws its error at this point. So `try`/`catch` works.',
    '`return value` fulfils the promise, and `throw error` rejects it.',
    'Several `await` lines in a row run one after another. To run tasks at the same time, start them first and then wait for them together.',
    'Between two `await` points other code can run and change shared data. So values may be out of date after an `await`.',
    'At the top level of a module, `await` is allowed. It delays all modules that import this one.',
  ],
  syntax: [
    {
      title: 'Basic patterns',
      level: 'beginner',
      language: 'javascript',
      code: `const wait = (ms, value) => new Promise((resolve) => setTimeout(resolve, ms, value));

async function load() {
  try {
    const user = await wait(10, { id: 1 });
    const orders = await wait(10, ['a', 'b']);     // after the user
    return orders.length;
  } catch (error) {
    console.error(error);
    return 0;
  } finally {
    // always, e.g. hide the loading sign
  }
}

async function parallel() {
  const [a, b] = await Promise.all([wait(10, 1), wait(10, 2)]);   // at the same time
  return a + b;
}

const arrow = async (id) => { await wait(id); };
load().then(console.log);                          // an async call returns a promise`,
    },
  ],
  examples: [
    {
      title: 'What pauses and what continues',
      level: 'beginner',
      language: 'javascript',
      filename: 'pause.js',
      code: `const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function makeTea() {
  console.log('2: water on');
  await wait(20);
  console.log('4: water boils');
  return 'tea';
}

async function main() {
  console.log('1: start');
  const promise = makeTea();
  console.log('3: getting cups');
  const drink = await promise;
  console.log('5:', drink);
}
main();

async function number() { return 5; }
console.log('3b:', number());`,
      output: `1: start
2: water on
3: getting cups
3b: Promise { 5 }
4: water boils
5: tea`,
      runnable: true,
      steps: [
        '`makeTea()` runs at once up to its `await`.',
        'Then `main` goes on and gets the cups while the water is heating.',
        '`await promise` pauses `main`. The program continues after `main()`.',
        'An `async` function never returns the plain value, but a promise for it.',
        'After 20 milliseconds both functions continue one after the other.',
      ],
    },
    {
      title: 'Sequential or parallel',
      level: 'intermediate',
      language: 'javascript',
      filename: 'parallel.mjs',
      code: `const request = (name, ms, fail) => new Promise((resolve, reject) =>
  setTimeout(() => (fail ? reject(new Error(name + ' failed')) : resolve(name)), ms));
const measure = async (label, fn) => {
  const start = performance.now();
  const result = await fn();
  console.log(label, result, 'about', Math.round((performance.now() - start) / 100) * 100, 'ms');
};

await measure('one after another:', async () => {
  const a = await request('user', 100);
  const b = await request('orders', 100);
  return [a, b];
});
await measure('together:', async () => Promise.all([request('user', 100), request('orders', 100)]));

await measure('loop with await:', async () => {
  const results = [];
  for (const id of [1, 2, 3]) results.push(await request('item' + id, 100));
  return results.length;
});
await measure('map with all:', async () =>
  (await Promise.all([1, 2, 3].map((id) => request('item' + id, 100)))).length);

async function page() {
  try {
    const user = await request('user', 5);
    const orders = await request('orders', 5, true);
    return user + orders;
  } catch (error) {
    return 'shown without orders: ' + error.message;
  }
}
console.log(await page());`,
      output: `one after another: [ 'user', 'orders' ] about 200 ms
together: [ 'user', 'orders' ] about 100 ms
loop with await: 3 about 300 ms
map with all: 3 about 100 ms
shown without orders: orders failed`,
      runnable: true,
      steps: [
        'Two requests that do not depend on each other take 200 ms one after another and 100 ms together.',
        'In a loop with `await`, each round waits for the previous one. This is right if the order matters or the server must be spared.',
        '`map` starts all at once, and `Promise.all` waits for them.',
        'One `try` covers several steps, whichever of them fails.',
      ],
    },
    {
      title: 'Races, cancelling and a limit',
      level: 'advanced',
      language: 'javascript',
      filename: 'races.mjs',
      code: `const wait = (ms, value) => new Promise((resolve) => setTimeout(resolve, ms, value));

// 1. Old answer overtakes new one
let shown = '';
const searchServer = (text) => wait(text === 'c' ? 30 : 5, 'results for ' + text);
async function search(text) { shown = await searchServer(text); }
await Promise.all([search('c'), search('css')]);
console.log('wrong:', shown);

let latest = 0;
async function safeSearch(text) {
  const ticket = ++latest;
  const result = await searchServer(text);
  if (ticket === latest) shown = result;         // ignore outdated answers
}
await Promise.all([safeSearch('c'), safeSearch('css')]);
console.log('right:', shown);

// 2. Reading, waiting, writing: an update is lost
let balance = 100;
async function withdraw(amount) {
  const current = balance;
  await wait(1);
  balance = current - amount;
}
await Promise.all([withdraw(30), withdraw(50)]);
console.log('balance:', balance, '(expected 20)');

// 3. At most n tasks at the same time
async function mapLimit(items, limit, fn) {
  const results = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      results[i] = await fn(items[i]);
    }
  };
  await Promise.all(Array.from({ length: limit }, worker));
  return results;
}
let active = 0, peak = 0;
const doubled = await mapLimit([1, 2, 3, 4, 5, 6], 2, async (n) => {
  peak = Math.max(peak, ++active);
  await wait(2);
  active--;
  return n * 2;
});
console.log(doubled.join(), 'peak', peak);

// 4. return or return await
const fails = async () => { throw new Error('x'); };
const a = async () => { try { return fails(); } catch { return 'caught'; } };
const b = async () => { try { return await fails(); } catch { return 'caught'; } };
console.log(await a().catch(() => 'not caught'), '|', await b());`,
      output: `wrong: results for c
right: results for css
balance: 50 (expected 20)
2,4,6,8,10,12 peak 2
not caught | caught`,
      runnable: true,
      steps: [
        'The user typed "css", but the slower answer for "c" arrives last and overwrites the right one.',
        'A number per request shows which answer is current. With `fetch`, an `AbortController` can also cancel the old one.',
        'Both withdrawals read 100 before one of them writes. Between reading and writing there must be no `await`. In databases use an atomic update.',
        '`mapLimit` starts two workers, which take the next item again and again.',
        '`return fails()` leaves the `try` before the error arrives. With `return await`, it is caught.',
      ],
    },
  ],
  lineByLine: [
    { code: 'async function load()', note: 'Always returns a promise.' },
    { code: 'const user = await getUser();', note: 'Pauses this function only.' },
    { code: 'await Promise.all(list.map(load))', note: 'Starts all and waits for all results.' },
    { code: 'return await fails();', note: 'Necessary inside `try`, so that the error is caught here.' },
  ],
  realWorld: [
    'Express 5 handlers can be `async`. Errors reach the error handler without additional code.',
    'Angular resolvers, guards and `resource()` loaders accept async functions.',
    'Scripts for tasks such as data migration are easy to read with top-level `await`.',
  ],
  mistakes: [
    { mistake: 'Forgetting `await`.', fix: 'You then work with a promise. `if (isAllowed())` is always true. The rule `no-floating-promises` helps.' },
    { mistake: 'Waiting one after another for independent tasks.', fix: 'Use `Promise.all`.' },
    { mistake: '`await` inside `forEach`.', fix: 'Use `for...of` or `Promise.all` with `map`.' },
    { mistake: 'An empty `catch {}`.', fix: 'Handle the error, report it or pass it on.' },
    { mistake: 'Starting two promises and awaiting them in separate lines.', fix: 'If the second fails first, it is briefly unhandled. Use `Promise.all`.' },
  ],
  bestPractices: [
    'Handle errors where you can do something about them, and let others pass.',
    'Keep `try` blocks small.',
    'Limit parallel requests.',
    'Think about the user clicking twice or leaving the page.',
    'Do not mix `await` and `then` in one function.',
  ],
  interview: [
    { level: 'beginner', question: 'What do async and await do?', answer: '`async` makes a function return a promise. `await` pauses it until a promise has settled and gives its value or throws its error. So asynchronous code can be written like normal code. It is based on promises and does not replace them.' },
    { level: 'beginner', question: 'Does await block the whole program?', answer: 'No. Only the function in which it stands pauses. The main thread is free for events, timers and other functions. A long calculation, on the other hand, does block, even inside an async function.' },
    { level: 'intermediate', question: 'How do you run several async operations in parallel?', answer: 'Start them without `await` in between and wait for them together: `const [a, b] = await Promise.all([loadA(), loadB()])`. Two `await` lines one after another would be sequential. For partial success use `Promise.allSettled`.' },
    { level: 'intermediate', question: 'How do you handle errors with async/await?', answer: 'With `try`/`catch` around the `await`, since a rejected promise throws there. `finally` tidies up. If there is no `catch`, the promise of the async function is rejected, and the caller must handle it. At the outermost point there must be a handler.' },
    { level: 'advanced', question: 'How can race conditions occur in single-threaded JavaScript?', answer: 'At each `await` other code can run. If a function reads a value, waits, and then writes it back, another one may have changed it in between. Answers can also arrive in a different order from the requests. Remedies are cancelling old requests, checking for the latest number, a queue, or atomic operations in the database.' },
    { level: 'scenario', question: 'A list page with 50 entries loads details for each entry and takes 10 seconds. How do you speed it up?', answer: 'Probably a loop with `await` makes 50 requests one after another. As a first step, run them in parallel with a limit of perhaps six. The better solution is one request that returns all the details, such as `?ids=…` or an extended list endpoint, since this also saves the server 50 queries. Load what is not visible only on scrolling, and measure before and after.' },
    { level: 'production', question: 'Which rules do you set for async code on a server that handles payments?', answer: 'Each outgoing call has a time limit and can be cancelled. Retries are made only for operations with an idempotency key, with growing random pauses and an upper limit. Changes to balances are atomic or in a transaction, never read, wait, write. No promise is left without a handler, which the linter checks. Errors are logged with a request id. When shutting down, running payments are finished, and unclear ones are checked by a later comparison with the provider.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Rewrite a chain', task: 'Rewrite a promise chain with four steps using `async`/`await`.', expected: 'Same output, with one `try`/`catch`.' },
    { level: 'intermediate', title: 'Live search', task: 'Build a search that never shows outdated results.', expected: 'A test in which the first answer is the slowest passes.' },
    { level: 'advanced', title: 'Queue', task: 'Write a class `Queue` whose `add(task)` runs tasks strictly one after another and returns their results.', expected: 'A failed task does not stop the following ones.' },
  ],
  quiz: [
    { question: 'What does an async function return if it contains "return 5"?', options: ['5', 'A promise that gives 5', 'undefined', 'A callback'], answer: 1, explanation: 'The value is always wrapped in a promise.' },
    { question: 'How long do two independent 100 ms requests take with Promise.all?', options: ['About 100 ms', 'About 200 ms', '0 ms', '50 ms'], answer: 0, explanation: 'Both run at the same time.' },
    { question: 'What happens at await with a rejected promise?', options: ['It returns undefined', 'It throws the error', 'It waits forever', 'It is ignored'], answer: 1, explanation: 'So the error can be handled with try/catch.' },
  ],
  diagrams: ['js-event-loop', 'promise-flow'],
};
