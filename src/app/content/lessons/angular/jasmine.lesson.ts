import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'jasmine',
  title: 'Jasmine',
  level: 'advanced',
  minutes: 15,
  summary: 'The test library of older Angular projects: describe, it, expect, spies and asynchronous tests, with the differences from Vitest.',

  definition: [
    'Jasmine is a library for writing tests. It provides the structure (`describe`, `it`), comparisons (`expect`) and simulated functions (spies).',
    'Up to Angular 20, it was the default together with Karma. Many existing projects still use it.',
  ],
  why: [
    'Whoever maintains older Angular applications reads and writes Jasmine tests. The concepts are almost the same as in Vitest and Jest.',
  ],
  internals: [
    '`beforeEach` and `afterEach` run before and after each test.',
    '`spyOn(object, \'method\')` replaces a method. By default, the original is not called: the result is `undefined`. In Vitest and Jest, the original is called.',
    '`and.returnValue(x)`, `and.callThrough()`, `and.callFake(fn)`, `and.resolveTo(x)` and `and.throwError(...)` determine the behaviour.',
    '`jasmine.createSpyObj(\'Api\', [\'load\', \'save\'])` creates an object with spies.',
    'Tests run in a random order by default. This uncovers dependencies.',
    '`fdescribe` and `fit` run only these tests, `xdescribe` and `xit` skip them.',
    '`fakeAsync` and `tick` of Angular control time, but need Zone.js. `jasmine.clock()` works without it.',
  ],
  syntax: [
    {
      title: 'Structure',
      level: 'beginner',
      language: 'javascript',
      code: `describe('Calculator', () => {
  let calculator;

  beforeEach(() => { calculator = { add: (a, b) => a + b }; });

  it('adds two numbers', () => {
    expect(calculator.add(1, 2)).toBe(3);
  });

  it('compares objects by content', () => {
    expect({ a: [1, 2] }).toEqual({ a: [1, 2] });
    expect([1, 2, 3]).toContain(2);
    expect({ id: 1, name: 'Asha' }).toEqual(jasmine.objectContaining({ id: 1 }));
  });
});`,
    },
  ],
  examples: [
    {
      title: 'Comparisons',
      level: 'beginner',
      language: 'javascript',
      filename: 'cart.spec.js',
      code: `class Cart {
  items = [];
  add(name, price) {
    if (price < 0) throw new Error('price must not be negative');
    this.items.push({ name, price });
  }
  get total() { return this.items.reduce((sum, i) => sum + i.price, 0); }
}

describe('Cart', () => {
  let cart;
  beforeEach(() => { cart = new Cart(); });

  it('is empty at first', () => {
    expect(cart.items).toEqual([]);
    expect(cart.total).toBe(0);
  });

  it('adds up the prices', () => {
    cart.add('lamp', 0.1);
    cart.add('bulb', 0.2);
    expect(cart.total).toBeCloseTo(0.3);
  });

  it('rejects negative prices', () => {
    expect(() => cart.add('x', -1)).toThrowError('price must not be negative');
  });
});`,
      output: `Cart
  ✓ is empty at first
  ✓ adds up the prices
  ✓ rejects negative prices

Executed 3 of 3 SUCCESS`,
      steps: [
        '`toBe` compares with `===`, `toEqual` the content of objects and lists.',
        'With `toThrowError`, a function must be passed. `expect(cart.add(...))` would throw the error before the comparison.',
        'Every test receives a new cart.',
      ],
    },
    {
      title: 'Spies',
      level: 'intermediate',
      language: 'javascript',
      filename: 'newsletter.spec.js',
      code: `class Newsletter {
  constructor(api, log) { this.api = api; this.log = log; }
  async subscribe(email) {
    if (!email.includes('@')) return 'invalid';
    try { await this.api.save(email); return 'ok'; }
    catch (error) { this.log.error(error.message); return 'failed'; }
  }
}

describe('Newsletter', () => {
  let api; let log; let newsletter;
  beforeEach(() => {
    api = jasmine.createSpyObj('Api', ['save']);
    log = jasmine.createSpyObj('Log', ['error']);
    newsletter = new Newsletter(api, log);
  });

  it('saves valid addresses', async () => {
    api.save.and.resolveTo();
    expect(await newsletter.subscribe('asha@example.com')).toBe('ok');
    expect(api.save).toHaveBeenCalledOnceWith('asha@example.com');
  });

  it('logs errors', async () => {
    api.save.and.rejectWith(new Error('offline'));
    expect(await newsletter.subscribe('asha@example.com')).toBe('failed');
    expect(log.error.calls.mostRecent().args).toEqual(['offline']);
  });

  it('does not ask the server for invalid addresses', async () => {
    expect(await newsletter.subscribe('asha')).toBe('invalid');
    expect(api.save).not.toHaveBeenCalled();
  });
});`,
      output: `Newsletter
  ✓ saves valid addresses
  ✓ logs errors
  ✓ does not ask the server for invalid addresses`,
      steps: [
        '`createSpyObj` creates a replacement with the stated methods.',
        '`and.resolveTo` and `and.rejectWith` deliver promises.',
        '`calls` records every call with its arguments.',
      ],
    },
    {
      title: 'Translating to Vitest',
      level: 'advanced',
      language: 'typescript',
      filename: 'search.spec.ts',
      code: `import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

export class DelayedSearch {
  private timer?: ReturnType<typeof setTimeout>;
  constructor(private readonly api: { find(term: string): string[] }, private readonly show: (hits: string[]) => void) {}
  type(term: string): void {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.show(this.api.find(term)), 300);
  }
}

describe('DelayedSearch', () => {
  beforeEach(() => { vi.useFakeTimers(); });                         // jasmine.clock().install()
  afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });    // jasmine.clock().uninstall(); spies end by themselves

  it('searches once after a pause', () => {
    const api = { find: (term: string) => ['hit for ' + term] };
    const find = vi.spyOn(api, 'find');                              // spyOn(api, 'find').and.callThrough()
    const show = vi.fn();                                            // jasmine.createSpy('show')
    const search = new DelayedSearch(api, show);

    search.type('a');
    vi.advanceTimersByTime(299);                                     // jasmine.clock().tick(299)
    search.type('an');
    vi.advanceTimersByTime(299);
    expect(find).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(find).toHaveBeenCalledExactlyOnceWith('an');              // toHaveBeenCalledOnceWith
    expect(show.mock.lastCall).toEqual([['hit for an']]);            // show.calls.mostRecent().args
  });

  it('can replace the result', () => {
    const api = { find: (term: string) => [term] };
    vi.spyOn(api, 'find').mockReturnValue(['fixed']);                // .and.returnValue(['fixed'])
    expect(api.find('x')).toEqual(['fixed']);
  });
});`,
      output: `✓ DelayedSearch > searches once after a pause
✓ DelayedSearch > can replace the result`,
      steps: [
        'The comments show the Jasmine notation for each line.',
        'The most important difference: `vi.spyOn` calls the original, `spyOn` of Jasmine does not. Translated mechanically, a test may suddenly send real requests.',
        'In Vitest, restoring must be requested or configured with `restoreMocks: true`.',
        'Angular offers a schematic that converts many of these patterns automatically.',
      ],
    },
  ],
  lineByLine: [
    { code: 'spyOn(object, \'method\')', note: 'Replaces the method, without calling the original.' },
    { code: 'and.returnValue(x)', note: 'Determines the result.' },
    { code: 'toHaveBeenCalledOnceWith(...)', note: 'Exactly one call with these arguments.' },
    { code: 'jasmine.clock().tick(300)', note: 'Advances the simulated clock.' },
  ],
  realWorld: [
    'Angular applications created before version 21.',
    'Libraries with a long history.',
    'Migrations to Vitest, for which you must understand both.',
  ],
  mistakes: [
    { mistake: 'Leaving `fit` or `fdescribe` in the code.', fix: 'All others are skipped. Forbid it with a lint rule.' },
    { mistake: 'Forgetting `await` or `done` in an asynchronous test.', fix: 'It ends before the check and always passes.' },
    { mistake: '`toBe` for objects.', fix: 'Compares the reference. Use `toEqual`.' },
    { mistake: 'Spying on a method of the class that is being tested.', fix: 'This checks its internals. Replace only dependencies.' },
  ],
  bestPractices: [
    'One statement per test.',
    'Create objects anew in `beforeEach`.',
    'Only simulate outer dependencies.',
    'Do not switch off the random order.',
    'Start new projects with Vitest.',
  ],
  interview: [
    { level: 'beginner', question: 'What are describe, it and expect?', answer: '`describe` groups tests by topic, `it` is an individual test whose text states the expected behaviour, and `expect` compares a result with the expectation. If a comparison fails, the test fails.' },
    { level: 'beginner', question: 'What is a spy?', answer: 'A simulated function that records how often and with which arguments it was called. It can replace the original and deliver a fixed result. This makes it possible to test without a real server or other dependencies.' },
    { level: 'intermediate', question: 'What is the difference between toBe and toEqual?', answer: '`toBe` compares with `===`, so for objects whether they are the same one. `toEqual` compares the content recursively. For numbers and texts, use `toBe`, for objects and arrays `toEqual`.' },
    { level: 'intermediate', question: 'What does spyOn do with the original method in Jasmine compared to Vitest?', answer: 'Jasmine replaces it, and without further statements the result is `undefined`. With `and.callThrough()`, the original is called. In Vitest and Jest it is the other way round: the original is called unless `mockReturnValue` or `mockImplementation` is stated. This is the most frequent trap when migrating.' },
    { level: 'advanced', question: 'Why is the random order of tests useful, and how do you find the cause if a test fails only sometimes?', answer: 'It uncovers tests that depend on the state of others, for example through a global variable or an object changed in place. Jasmine outputs the starting value (seed) of the order. With the same value, the run can be repeated exactly. Then halve the set of tests until the pair remains that influences each other. The cause is usually missing cleanup or a shared object outside `beforeEach`. Fixing the order would only hide the error.' },
    { level: 'scenario', question: 'A test of an Observable always passes, even if you deliberately enter a wrong expectation. Why?', answer: 'The comparison is in the `subscribe` callback, which is called only after the end of the test or never. Jasmine does not wait for it and reports success, perhaps with the hint "has no expectations". Convert the Observable with `firstValueFrom` and wait with `await`, or use `done`. With delayed sources, use a simulated clock. Also check that the stream delivers at all. A general rule: see each new test fail once. Search for further comparisons inside `subscribe`.' },
    { level: 'production', question: 'You have 3,000 Jasmine tests and want to switch to Vitest. How do you plan it?', answer: 'First update Angular and check the current state: remove unstable and superfluous tests. Run the official schematic in a trial branch and look at what it converts and what remains: `fakeAsync`, spies without `callThrough`, own matchers, and tests that need a real browser. Proceed per project or folder, with both runners in parallel for a limited time. Deliberately review every place in which a spy used to suppress the original. Compare the number of executed tests and the coverage before and after, so that nothing is silently lost. Measure the running time, remove Karma at the end, and adapt the guidelines.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Testing a class', task: 'Write Jasmine tests for a shopping list with adding, removing and a limit.', expected: 'Each test fails if you remove the corresponding line of code.' },
    { level: 'intermediate', title: 'Replacing a dependency', task: 'Test a class that sends e-mails without sending any.', expected: 'The spy proves the recipient and text.' },
    { level: 'advanced', title: 'Translating', task: 'Convert the tests of a class from Jasmine to Vitest.', expected: 'All pass, and you name each place that behaves differently.' },
  ],
  quiz: [
    { question: 'What does spyOn(api, "load") return in Jasmine without further statements?', options: ['The original result', 'undefined', 'An error', 'A promise'], answer: 1, explanation: 'The original is not called.' },
    { question: 'What does fit do?', options: ['It adapts the test', 'It skips the test', 'Only this test is executed', 'It repeats the test'], answer: 2, explanation: 'It must not stay in the code.' },
    { question: 'How do you compare two arrays by content?', options: ['toBe', 'toContain', 'toEqual', 'toBeTruthy'], answer: 2, explanation: '`toBe` would compare the reference.' },
  ],
  diagrams: [],
};
