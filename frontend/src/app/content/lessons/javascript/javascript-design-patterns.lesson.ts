import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'javascript',
  topicId: 'javascript-design-patterns',
  title: 'JavaScript Design Patterns',
  level: 'advanced',
  minutes: 40,
  summary: 'Proven solutions for recurring problems: module, singleton, factory, strategy, observer, decorator and proxy, in the short form JavaScript allows.',

  definition: [
    'A design pattern is a proven idea for a problem that occurs again and again. It is not finished code but a description of a structure with a name.',
    'The best known collection comes from the book "Design Patterns" by four authors (1994), often called the Gang of Four.',
  ],
  why: [
    'With names such as "observer" or "factory", a team can discuss structure in one word.',
    'The solutions have been tested for decades, including their disadvantages.',
  ],
  internals: [
    'Many patterns were written for languages without functions as values. In JavaScript they are often very short: a strategy is a function, and a module is a file.',
    'Creational patterns (factory, builder, singleton) deal with how objects are made. Structural ones (adapter, decorator, proxy, facade) with how they are put together. Behavioural ones (observer, strategy, command) with how they work together.',
    'An ES module runs only once. So an exported object is automatically a singleton within the program.',
    '`Proxy` is a built-in object that intercepts reading, writing and calling. Vue uses it to notice changes.',
    'Patterns have a price: more indirection. A pattern without a problem makes the code worse.',
    'Dependency injection is closely related: an object receives its helpers from outside instead of creating them, which makes it easy to test.',
  ],
  syntax: [
    {
      title: 'The patterns in short form',
      level: 'beginner',
      language: 'javascript',
      code: `// Module and singleton: one file, one instance
// export const settings = { theme: 'dark' };

// Factory: a function decides what is created
const createLogger = (env) => (env === 'production' ? { log() {} } : console);

// Strategy: exchangeable behaviour
const shipping = { standard: (kg) => 50 + kg * 10, express: (kg) => 150 + kg * 20 };

// Observer: inform interested parties
const listeners = new Set();
const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
const notify = (data) => listeners.forEach((fn) => fn(data));

// Decorator: add something without changing the original
const withTiming = (fn) => (...args) => { const t = Date.now(); const r = fn(...args); console.log(Date.now() - t); return r; };

// Adapter: translate one interface into another
const fromOldApi = (old) => ({ id: old.ID, name: old.usr_name });

// Facade: a simple entrance to something complicated
const shop = { buy: (id) => { /* stock, payment, mail */ } };`,
    },
  ],
  examples: [
    {
      title: 'Strategy and factory',
      level: 'beginner',
      language: 'javascript',
      filename: 'strategy.js',
      code: `// Before: every new discount means changing this function
function priceWithIf(price, type) {
  if (type === 'student') return price * 0.5;
  else if (type === 'festival') return price - 200;
  else return price;
}

// After: each strategy is a function in a table
const discounts = {
  none: (price) => price,
  student: (price) => price * 0.5,
  festival: (price) => Math.max(0, price - 200),
};

function createPriceCalculator(type) {
  if (!Object.hasOwn(discounts, type)) throw new RangeError('unknown discount: ' + type);
  return discounts[type];
}

for (const type of Object.keys(discounts)) {
  console.log(type, createPriceCalculator(type)(999));
}
console.log('same as before:', priceWithIf(999, 'student') === createPriceCalculator('student')(999));

discounts.teacher = (price) => price * 0.7;
console.log(createPriceCalculator('teacher')(1000));
try { createPriceCalculator('constructor'); } catch (error) { console.log(error.message); }`,
      output: `none 999
student 499.5
festival 799
same as before: true
700
unknown discount: constructor`,
      runnable: true,
      steps: [
        'Each discount is a small function that can be tested alone.',
        'The factory chooses the right one. Callers do not need to know how.',
        'A new discount is a new entry, and existing code remains unchanged.',
        '`Object.hasOwn` prevents inherited names such as "constructor" from being accepted.',
      ],
    },
    {
      title: 'Observer: a small store',
      level: 'intermediate',
      language: 'javascript',
      filename: 'store.js',
      code: `function createStore(initial) {
  let state = Object.freeze({ ...initial });
  const listeners = new Set();

  return {
    get state() { return state; },
    update(change) {
      const next = Object.freeze({ ...state, ...change(state) });
      const changed = Object.keys(next).some((key) => !Object.is(next[key], state[key]));
      if (!changed) return;
      state = next;
      for (const listener of [...listeners]) listener(state);
    },
    select(selector, listener) {
      let previous = selector(state);
      const check = (state) => {
        const value = selector(state);
        if (Object.is(value, previous)) return;
        previous = value;
        listener(value);
      };
      listeners.add(check);
      return () => listeners.delete(check);
    },
  };
}

const store = createStore({ count: 0, theme: 'light' });
const stop = store.select((s) => s.count, (count) => console.log('count is', count));
store.select((s) => s.theme, (theme) => console.log('theme is', theme));

store.update((s) => ({ count: s.count + 1 }));
store.update(() => ({ theme: 'dark' }));
store.update(() => ({ theme: 'dark' }));
stop();
store.update((s) => ({ count: s.count + 1 }));
console.log(store.state);`,
      output: `count is 1
theme is dark
{ count: 2, theme: 'dark' }`,
      runnable: true,
      steps: [
        'The store does not know who is interested. It only informs those who have registered.',
        'With `select`, a listener hears only about the part that concerns it.',
        'The second change to "dark" changes nothing, so nobody is informed.',
        '`select` returns a function for unsubscribing. Forgetting it causes memory leaks.',
        '`[...listeners]` makes a copy, so that unsubscribing during a notification is safe.',
        'Signals in Angular and stores such as Redux are based on this idea.',
      ],
    },
    {
      title: 'Decorator, proxy and dependency injection',
      level: 'advanced',
      language: 'javascript',
      filename: 'wrappers.mjs',
      code: `// Decorators for functions: each adds one ability
const withRetry = (fn, times) => async (...args) => {
  for (let i = 1; ; i++) {
    try { return await fn(...args); } catch (error) { if (i >= times) throw error; }
  }
};
const withCache = (fn, cache = new Map()) => (key) => {
  if (!cache.has(key)) {
    cache.set(key, fn(key).catch((error) => { cache.delete(key); throw error; }));
  }
  return cache.get(key);
};

let calls = 0;
const unreliable = async (id) => {
  calls++;
  if (calls === 1) throw new Error('busy');
  return { id, title: 'Course ' + id };
};
const getCourse = withCache(withRetry(unreliable, 3));
const [a, b] = await Promise.all([getCourse(7), getCourse(7)]);
console.log(a.title, '| same object:', a === b, '| calls:', calls);

// Proxy: intercept access to an object
const strict = (target) => new Proxy(target, {
  get(object, key, receiver) {
    if (typeof key === 'string' && !(key in object)) throw new TypeError('unknown setting: ' + key);
    return Reflect.get(object, key, receiver);
  },
  set(object, key) { throw new TypeError('settings are read-only: ' + String(key)); },
});
const settings = strict({ pageSize: 20 });
console.log(settings.pageSize);
for (const attempt of [() => settings.pagesize, () => { settings.pageSize = 50; }]) {
  try { attempt(); } catch (error) { console.log(error.message); }
}

// Dependency injection: helpers come from outside
const createOrderService = ({ repository, mailer, clock = Date }) => ({
  async place(order) {
    const saved = await repository.save({ ...order, at: clock.now() });
    await mailer.send(order.email, 'Order ' + saved.id);
    return saved;
  },
});
const sent = [];
const service = createOrderService({
  repository: { save: async (order) => ({ id: 1, ...order }) },
  mailer: { send: async (to, text) => sent.push(to + ': ' + text) },
  clock: { now: () => 0 },
});
console.log(await service.place({ email: 'a@example.com' }), sent);`,
      output: `Course 7 | same object: true | calls: 2
20
unknown setting: pagesize
settings are read-only: pageSize
{ id: 1, email: 'a@example.com', at: 0 } [ 'a@example.com: Order 1' ]`,
      runnable: true,
      steps: [
        'Each decorator has one task, and they can be put together as needed. The order matters.',
        'The cache stores the promise, so two simultaneous requests lead to only one call. Errors are removed again.',
        'The proxy reports typing errors that would otherwise silently give `undefined`. It costs a little time with each access.',
        'The order service does not create its helpers. In the test, simple replacements are passed, without any mocking library.',
      ],
    },
  ],
  lineByLine: [
    { code: 'discounts[type]', note: 'The strategy pattern as a table of functions.' },
    { code: 'return () => listeners.delete(check)', note: 'Subscribing returns the function for unsubscribing.' },
    { code: 'withCache(withRetry(fn, 3))', note: 'From the inside outwards: first retry, then store.' },
    { code: 'Reflect.get(object, key, receiver)', note: 'The normal behaviour, for use inside a proxy.' },
  ],
  realWorld: [
    'Express middleware is a chain of responsibility. Angular has dependency injection, RxJS is the observer pattern, and interceptors are decorators.',
    'DOM events are also an observer: `addEventListener` registers, and the browser notifies.',
    'An adapter around a foreign library lets you exchange it later in one place.',
  ],
  mistakes: [
    { mistake: 'Looking for a problem for a pattern.', fix: 'Start with the simplest code, and introduce the pattern when the pain is there.' },
    { mistake: 'Singletons with changeable state everywhere.', fix: 'They are hidden global variables. Pass dependencies on.' },
    { mistake: 'Copying class structures from Java.', fix: 'Often a function or an object is enough.' },
    { mistake: 'Forgetting to unsubscribe from observers.', fix: 'Always return and use a function for it.' },
    { mistake: 'Using `Proxy` for normal tasks.', fix: 'It makes debugging harder. Use simple functions.' },
  ],
  bestPractices: [
    'Choose the simplest structure that solves today\'s problem.',
    'Name patterns in the code so that others recognise them: `createStore`, `withRetry`.',
    'Prefer composition to inheritance.',
    'Separate creation and use of objects.',
    'Know the patterns of your framework before you build your own.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a design pattern, and how do patterns look in JavaScript?', answer: 'A proven, named solution for a frequent problem in software design. It describes the structure and the roles, not finished code. Examples are factory, observer and strategy. The names make it easier to talk about a design.' },
    { level: 'beginner', question: 'What is the singleton pattern, and how do you implement it in JavaScript?', answer: 'There is exactly one instance of an object for the whole program, such as a configuration. In JavaScript, exporting an object from a module is enough, since modules run only once. The disadvantage is shared state that makes tests difficult. Use it sparingly.' },
    { level: 'intermediate', question: 'Explain the observer pattern with an example.', answer: 'An object, the subject, keeps a list of interested functions and calls them when something changes. It does not know what they do. Examples are DOM events, RxJS Observables and stores for state. It is important to be able to unsubscribe, otherwise there are memory leaks.' },
    { level: 'intermediate', question: 'When do you use the strategy pattern?', answer: 'When there are several interchangeable ways for one task, such as types of payment, sorting or discounts, and an `if` chain is growing. Each way becomes a function with the same signature in a table. New ones are added without changing existing code, and each can be tested separately.' },
    { level: 'advanced', question: 'What is the difference between decorator, adapter, facade and proxy?', answer: 'All of them wrap something. A decorator keeps the interface and adds behaviour. An adapter changes the interface so that two parts fit together. A facade offers a simple interface to a complicated system. A proxy keeps the interface and controls access, for example by loading later, checking rights or logging.' },
    { level: 'scenario', question: 'Notifications are sent by mail, SMS and push, and the function has grown to 400 lines. How do you restructure it?', answer: 'Define one interface, such as `send(recipient, message)`, and write an adapter for each provider. A table connects channel names with adapters, and a factory creates them from the configuration. Retrying, logging and limits become decorators that apply to all channels. First write tests for the existing behaviour, then move one channel at a time. A new channel is then one new file.' },
    { level: 'production', question: 'A colleague wants to introduce five patterns for a feature with 200 lines. How do you react?', answer: 'Ask which concrete problem each pattern solves and what will probably change. Every additional layer costs reading time, so begin with simple code and good tests, which make later restructuring cheap. If a second or third variant really appears, introduce the appropriate pattern. Record the decision briefly. If there are good reasons, such as an external provider that will soon be changed, an adapter is justified immediately.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Replace the if chain', task: 'Convert an `if` chain with five types of payment into the strategy pattern.', expected: 'A sixth type needs only one new entry.' },
    { level: 'intermediate', title: 'Undo', task: 'Build "undo" and "redo" for a drawing app with the command pattern.', expected: 'After a new action, the list for redo is empty.' },
    { level: 'advanced', title: 'Plug-in system', task: 'Write a program core that loads plug-ins and informs them of events.', expected: 'A faulty plug-in does not stop the core or the others.' },
  ],
  quiz: [
    { question: 'Which pattern do DOM events follow?', options: ['Singleton', 'Observer', 'Builder', 'Adapter'], answer: 1, explanation: 'Listeners register, and the element notifies them.' },
    { question: 'What does a decorator do?', options: ['Changes the interface', 'Adds behaviour with the same interface', 'Creates objects', 'Deletes methods'], answer: 1, explanation: 'So the wrapped function can be used in the same place as the original.' },
    { question: 'What is the simplest singleton in modern JavaScript?', options: ['A class with getInstance()', 'An object exported from a module', 'A global variable', 'A WeakMap'], answer: 1, explanation: 'A module is executed only once, and everyone receives the same object.' },
  ],
  diagrams: ['express-middleware'],
};
