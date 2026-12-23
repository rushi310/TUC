import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'karma',
  title: 'Karma',
  level: 'advanced',
  minutes: 10,
  summary: 'The former test runner of Angular: how it works, why it is no longer developed, and migrating to Vitest.',

  definition: [
    'Karma is a program that starts a browser, loads the tests into it and reports the results to the console.',
    'It has been deprecated since 2023 and receives only corrections of serious errors. New Angular projects have used Vitest since version 21.',
  ],
  why: [
    'In existing projects, you will encounter `karma.conf.js` and must understand it, for example when the pipeline does not find a browser.',
  ],
  internals: [
    'Karma executes the tests, Jasmine defines how they are written. Both are often confused.',
    'Process: Angular builds all tests into a bundle, Karma starts a web server and the browser, the browser executes the tests and sends the result back.',
    '`ChromeHeadless` runs without a window and is usual in pipelines. In containers, `--no-sandbox` is often needed.',
    'Disadvantages: slow start, all tests in one bundle, and no isolation between files.',
    'Angular continues to support Karma with the builder option `runner: karma` for the transition.',
    'Vitest runs in Node with a simulated DOM or, with a provider such as Playwright, in a real browser.',
  ],
  syntax: [
    {
      title: 'Settings',
      level: 'intermediate',
      language: 'javascript',
      code: `// karma.conf.js (existing projects)
module.exports = (config) => config.set({
  frameworks: ['jasmine'],
  plugins: [require('karma-jasmine'), require('karma-chrome-launcher'), require('karma-coverage')],
  browsers: ['ChromeHeadlessCI'],
  customLaunchers: { ChromeHeadlessCI: { base: 'ChromeHeadless', flags: ['--no-sandbox'] } },
  reporters: ['progress'],
  coverageReporter: { reporters: [{ type: 'lcov' }], check: { global: { statements: 70 } } },
  restartOnFileChange: true,
});`,
    },
  ],
  examples: [
    {
      title: 'Running in the pipeline',
      level: 'beginner',
      language: 'bash',
      filename: 'terminal',
      code: `npx ng test --watch=false --browsers=ChromeHeadless`,
      output: `Chrome Headless (Linux): Executed 412 of 412 SUCCESS (9.8 secs / 8.9 secs)
TOTAL: 412 SUCCESS`,
      steps: [
        '`--watch=false` ends after one run. Without it, the pipeline would wait forever.',
        'If the message "No binary for ChromeHeadless browser" appears, Chrome is missing. The variable `CHROME_BIN` states its path.',
      ],
    },
    {
      title: 'Switching the runner',
      level: 'intermediate',
      language: 'json',
      filename: 'angular.json (test)',
      code: `{
  "test": {
    "builder": "@angular/build:unit-test",
    "options": {
      "runner": "vitest",
      "tsConfig": "tsconfig.spec.json",
      "buildTarget": "::development",
      "coverage": true
    }
  }
}`,
      output: `✓ src/app/cart/cart.spec.ts (12 tests) 41ms
✓ src/app/orders/order-list.spec.ts (8 tests) 120ms

 Test Files  2 passed (2)
      Tests  20 passed (20)`,
      steps: [
        'The builder takes over the build and starts the chosen runner.',
        '`tsconfig.spec.json` needs `"types": ["vitest/globals"]` instead of `["jasmine"]`.',
        'For tests that need a real browser, `"browsers": ["chromium"]` and a provider such as `@vitest/browser-playwright` are added.',
        'Remove `karma.conf.js`, the Karma packages and `jasmine-core` only when all tests have been converted.',
      ],
    },
    {
      title: 'Tests that depend on the real browser',
      level: 'advanced',
      language: 'typescript',
      filename: 'measure.spec.ts',
      code: `import { afterEach, describe, expect, it, vi } from 'vitest';

/** Own code: decides by the width of an element. */
export function columnsFor(element: Pick<Element, 'getBoundingClientRect'>): number {
  return Math.max(1, Math.floor(element.getBoundingClientRect().width / 200));
}

export function watchVisible(element: Element, onVisible: () => void): () => void {
  const observer = new IntersectionObserver((entries) => { if (entries.some((e) => e.isIntersecting)) onVisible(); });
  observer.observe(element);
  return () => observer.disconnect();
}

describe('without layout (jsdom)', () => {
  afterEach(() => { vi.unstubAllGlobals(); });

  it('calculates columns from a given width', () => {
    const element = { getBoundingClientRect: () => ({ width: 650 }) as DOMRect };       // jsdom would always deliver 0
    expect(columnsFor(element)).toBe(3);
  });

  it('reports visibility', () => {
    let report: IntersectionObserverCallback = () => undefined;
    const disconnect = vi.fn();
    vi.stubGlobal('IntersectionObserver', class {
      constructor(callback: IntersectionObserverCallback) { report = callback; }
      observe = vi.fn();
      disconnect = disconnect;
    });
    const seen = vi.fn();
    const stop = watchVisible(document.createElement('div'), seen);
    report([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver);
    expect(seen).toHaveBeenCalledOnce();
    stop();
    expect(disconnect).toHaveBeenCalledOnce();
  });
});`,
      output: `✓ without layout (jsdom) > calculates columns from a given width
✓ without layout (jsdom) > reports visibility`,
      steps: [
        'With Karma, such tests ran in a real Chrome. In jsdom there are no sizes and no `IntersectionObserver`.',
        'First option: pass the measurement in, as with `columnsFor`. Second: provide a replacement.',
        'For real layout and drawing, use the browser mode of Vitest or an end-to-end test.',
      ],
    },
  ],
  lineByLine: [
    { code: '--watch=false', note: 'One run, then end.' },
    { code: 'ChromeHeadless', note: 'Chrome without a window.' },
    { code: '"runner": "vitest"', note: 'Selects the runner in the builder.' },
    { code: 'vi.stubGlobal', note: 'Replaces a missing browser function.' },
  ],
  realWorld: [
    'Projects from the time before Angular 21.',
    'Pipelines with a Chrome installed in the image.',
    'Migration projects.',
  ],
  mistakes: [
    { mistake: 'Confusing Karma and Jasmine.', fix: 'Karma executes, Jasmine describes.' },
    { mistake: '`--no-sandbox` on your own computer.', fix: 'Only in containers.' },
    { mistake: 'Using Karma for new projects.', fix: 'Deprecated. Use Vitest.' },
    { mistake: 'Removing Karma before all tests run.', fix: 'Convert first, then compare the number.' },
  ],
  bestPractices: [
    'Plan the migration as long as Angular still supports it.',
    'Separate tests with and without the need for a browser.',
    'Fix the version of Chrome in the pipeline.',
    'Compare the number of tests before and after.',
    'Remove packages that are no longer needed.',
  ],
  interview: [
    { level: 'beginner', question: 'What is Karma?', answer: 'A test runner that executes JavaScript tests in real browsers. It starts a server and a browser, loads the tests and collects the results. For a long time, it was the standard in Angular but is now deprecated.' },
    { level: 'beginner', question: 'What is the difference between Karma and Jasmine?', answer: 'Jasmine is the library with which tests are written, with `describe`, `it` and `expect`. Karma is the program that executes these tests in a browser. In Vitest, both are one tool.' },
    { level: 'intermediate', question: 'Why does Angular no longer use Karma by default?', answer: 'The project is no longer developed further. Starting a browser and building everything in one bundle is slow, files are not isolated from each other, and modern tools such as Vitest run in parallel, only execute affected tests while developing and also offer a browser mode.' },
    { level: 'intermediate', question: 'What must be observed when moving from a real browser to jsdom?', answer: 'jsdom has no layout: `offsetWidth` and `getBoundingClientRect` deliver 0. Functions such as `IntersectionObserver`, `ResizeObserver`, `matchMedia`, canvas and real navigation are missing or incomplete. CSS is hardly taken into account. Such tests need replacements, a different construction or the browser mode.' },
    { level: 'advanced', question: 'How do you decide which tests run in jsdom and which in a real browser?', answer: 'By what could go wrong. Logic, state, forms and text are checked in jsdom, which is fast and stable. Focus behaviour in detail, scrolling, layout, drag and drop, canvas and differences between browsers need a real one. I would have most in jsdom, a small group of component tests in the browser mode, and the processes in Playwright. If a test needs many replacements for browser functions, it is in the wrong place: it then checks the replacements. The division is recorded by folder or file name, so that both can be executed separately.' },
    { level: 'scenario', question: 'After an update of the image in the pipeline, all Karma tests fail with "Chrome not found" or "Disconnected". How do you solve it?', answer: 'First look at the log. If the browser is missing, install Chrome in the image or use one that contains it, and set `CHROME_BIN`. In containers, a custom launcher with `--no-sandbox` is needed. "Disconnected" points to too little memory or a very long run: increase `browserNoActivityTimeout`, enlarge `/dev/shm` or use `--disable-dev-shm-usage`. Pin the version of the image, so that it does not change unexpectedly. Take this as an occasion to schedule the migration to Vitest, which does not need a browser for most tests.' },
    { level: 'production', question: 'Management asks why you should invest two weeks in migrating the tests from Karma when they all pass. What do you argue?', answer: 'Karma is deprecated: at some point, an Angular update will no longer support it, and then the migration becomes necessary under time pressure and blocks security updates. The benefit can be shown with numbers: run one module with both and compare the duration in the pipeline and while developing. The effort is limited, since a schematic takes over a large part. The risk is low if both run in parallel and the number of tests is compared. I suggest a trial of two days, a plan per module, and conversion alongside the next Angular update rather than a separate large project.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Understanding the settings', task: 'Explain every line of a `karma.conf.js` from an existing project.', expected: 'You can say what would replace it in Vitest.' },
    { level: 'intermediate', title: 'Switching a module', task: 'Convert the tests of one module to Vitest and compare the duration.', expected: 'The number of tests is the same.' },
    { level: 'advanced', title: 'Dividing tests', task: 'Sort the tests of a project by whether they need a real browser.', expected: 'Each group has its own command.' },
  ],
  quiz: [
    { question: 'What does Karma do?', options: ['It defines expect', 'It executes tests in a browser', 'It translates TypeScript', 'It measures loading time'], answer: 1, explanation: 'Writing the tests is the task of Jasmine.' },
    { question: 'What does getBoundingClientRect() deliver in jsdom?', options: ['The real size', 'undefined', 'Only zeros', 'An error'], answer: 2, explanation: 'jsdom does not compute any layout, so size and position APIs such as `getBoundingClientRect()` return zeros.' },
    { question: 'What is the state of Karma?', options: ['New standard', 'Deprecated', 'Part of Vitest', 'Only for Node'], answer: 1, explanation: 'New Angular projects use Vitest.' },
  ],
  diagrams: [],
};
