import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'jest',
  title: 'Jest',
  level: 'advanced',
  minutes: 15,
  summary: 'Jest with Angular: setting up, mocks, snapshots with their advantages and risks, and the comparison with Vitest.',

  definition: [
    'Jest is a test runner with its own comparisons and simulated functions. It runs in Node and simulates the DOM with jsdom.',
    'For Angular, the package `jest-preset-angular` is used. The experimental builder of Angular for Jest has been removed in favour of Vitest.',
  ],
  why: [
    'Many companies use Jest in all their projects, including React and Node, and therefore also in Angular and Nx workspaces.',
  ],
  internals: [
    'The interface is almost the same as in Vitest: `jest.fn()` corresponds to `vi.fn()`, `jest.spyOn` to `vi.spyOn`.',
    'Each test file runs in its own environment, so files are isolated. Files run in parallel.',
    'Jest comes from the time of CommonJS. ES modules, as Angular publishes them, must be converted (`transformIgnorePatterns`).',
    '`jest.mock(\'./module\')` replaces an entire module and is moved to the beginning of the file.',
    'A snapshot stores the output at the first run. Later runs compare with it. `jest -u` accepts the new state.',
    'For new Angular projects, Vitest is the default, as it understands ES modules and TypeScript natively.',
  ],
  syntax: [
    {
      title: 'Setting up',
      level: 'intermediate',
      language: 'javascript',
      code: `// jest.config.js
module.exports = {
  preset: 'jest-preset-angular',
  setupFilesAfterEnv: ['<rootDir>/setup-jest.ts'],
  testMatch: ['**/*.spec.ts'],
  transformIgnorePatterns: ['node_modules/(?!.*\\\\.mjs$|lodash-es)'],     // convert ES modules too
  coverageThreshold: { global: { branches: 70 } },
};

// setup-jest.ts
//   import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
//   setupZonelessTestEnv();`,
    },
  ],
  examples: [
    {
      title: 'Functions and mocks',
      level: 'beginner',
      language: 'javascript',
      filename: 'greeting.spec.js',
      code: `function greet(user, clock = () => new Date().getHours()) {
  const hour = clock();
  return (hour < 12 ? 'Good morning' : 'Good day') + ', ' + user.name;
}

describe('greet', () => {
  it('greets in the morning', () => {
    const clock = jest.fn().mockReturnValue(8);
    expect(greet({ name: 'Asha' }, clock)).toBe('Good morning, Asha');
    expect(clock).toHaveBeenCalledTimes(1);
  });

  it('greets in the afternoon', () => {
    expect(greet({ name: 'Ben' }, () => 15)).toBe('Good day, Ben');
  });
});`,
      output: `PASS  ./greeting.spec.js
  greet
    ✓ greets in the morning
    ✓ greets in the afternoon

Tests: 2 passed, 2 total`,
      steps: [
        'The clock is passed in. The test therefore works at any time of day.',
        '`jest.fn()` records the calls, `mockReturnValue` determines the result.',
      ],
    },
    {
      title: 'Snapshots',
      level: 'intermediate',
      language: 'javascript',
      filename: 'invoice.spec.js',
      code: `const formatInvoice = ({ number, items }) => [
  \`Invoice \${number}\`,
  ...items.map((i) => \`\${i.name.padEnd(10)}\${i.price.toFixed(2).padStart(8)}\`),
  \`\${'Total'.padEnd(10)}\${items.reduce((s, i) => s + i.price, 0).toFixed(2).padStart(8)}\`,
].join('\\n');

it('formats an invoice', () => {
  const text = formatInvoice({ number: 7, items: [{ name: 'Lamp', price: 40 }, { name: 'Bulb', price: 4.5 }] });
  expect(text).toMatchInlineSnapshot(\`
"Invoice 7
Lamp         40.00
Bulb          4.50
Total        44.50"
\`);
});

it('contains the important values', () => {
  const text = formatInvoice({ number: 8, items: [{ name: 'Desk', price: 100 }] });
  expect(text).toContain('Invoice 8');
  expect(text).toMatch(/Total\\s+100\\.00/);
});`,
      output: `PASS  ./invoice.spec.js
  ✓ formats an invoice
  ✓ contains the important values`,
      steps: [
        'The inline snapshot is in the test itself. The reviewer sees what is expected.',
        'For texts with a fixed format, this is practical. For whole HTML pages it is not: every small change makes the test fail, and the new state is accepted without looking.',
        'The second test states what matters and survives changes to the layout.',
      ],
    },
    {
      title: 'Replacing modules, and the same in Vitest',
      level: 'advanced',
      language: 'typescript',
      filename: 'report.spec.ts',
      code: `import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** Better than replacing modules: state dependencies, here as a parameter. */
export interface Mailer { send(to: string, text: string): Promise<void>; }
export async function sendReport(mailer: Mailer, recipients: readonly string[], now: () => Date = () => new Date()): Promise<{ sent: number; failed: string[] }> {
  const text = 'Report of ' + now().toISOString().slice(0, 10);
  const results = await Promise.allSettled(recipients.map((to) => mailer.send(to, text)));
  return { sent: results.filter((r) => r.status === 'fulfilled').length, failed: recipients.filter((_, i) => results[i].status === 'rejected') };
}

describe('sendReport', () => {
  beforeEach(() => { vi.useFakeTimers({ now: new Date('2026-03-01T08:00:00Z') }); });        // jest.useFakeTimers({ now })
  afterEach(() => { vi.useRealTimers(); });

  it('continues if one mail fails', async () => {
    const send = vi.fn<Mailer['send']>(async (to) => { if (to.startsWith('bad')) throw new Error('rejected'); });   // jest.fn(...)
    const result = await sendReport({ send }, ['a@example.com', 'bad@example.com', 'c@example.com']);
    expect(result).toEqual({ sent: 2, failed: ['bad@example.com'] });
    expect(send).toHaveBeenNthCalledWith(1, 'a@example.com', 'Report of 2026-03-01');
  });
});

// With modules, for comparison:
//   jest.mock('./mailer', () => ({ send: jest.fn() }));          Jest
//   vi.mock('./mailer', () => ({ send: vi.fn() }));              Vitest
//   vi.mock('./mailer', async (original) => ({ ...(await original()), send: vi.fn() }));     only a part`,
      output: `✓ sendReport > continues if one mail fails`,
      steps: [
        'With a parameter or Angular\'s injection, you do not need to replace modules. The test does not depend on file paths.',
        'The simulated time makes the date predictable.',
        'Most Jest tests can be converted by replacing `jest` with `vi`. What differs are the settings and details such as `jest.requireActual`.',
        'The official builder of Angular does not support `vi.mock` for relative files. Use providers instead.',
      ],
    },
  ],
  lineByLine: [
    { code: 'jest.fn()', note: 'Simulated function.' },
    { code: 'toMatchInlineSnapshot()', note: 'Compares with the output stored in the test.' },
    { code: 'jest.mock(path, factory)', note: 'Replaces a module.' },
    { code: 'transformIgnorePatterns', note: 'Determines which packages are converted.' },
  ],
  realWorld: [
    'Nx workspaces with several frameworks.',
    'Companies with one common test setup.',
    'Snapshots for generated texts, for example e-mails or configuration files.',
  ],
  mistakes: [
    { mistake: 'Accepting large snapshots with `-u` without reading them.', fix: 'The test then proves nothing. Use small, specific expectations.' },
    { mistake: 'Snapshots with dates or random ids.', fix: 'They always fail. Fix the values.' },
    { mistake: 'Replacing every module.', fix: 'Tests depend on the structure. Use injection.' },
    { mistake: '"Cannot use import statement outside a module".', fix: 'Add the package to `transformIgnorePatterns`.' },
  ],
  bestPractices: [
    'Use inline snapshots and only for stable texts.',
    'Inject dependencies instead of replacing modules.',
    'Reset mocks after each test.',
    'Use Vitest for new Angular projects.',
    'Keep the same test style in all projects.',
  ],
  interview: [
    { level: 'beginner', question: 'What is Jest?', answer: 'A test runner for JavaScript with its own comparison functions, simulated functions and coverage measurement. It runs in Node and simulates the browser with jsdom. In Angular, it is set up with `jest-preset-angular`.' },
    { level: 'beginner', question: 'What is a snapshot test?', answer: 'The output is stored at the first run, and later runs compare with it. If something changes, the test fails, and you decide whether this is an error or whether the new state should be accepted.' },
    { level: 'intermediate', question: 'What are the disadvantages of snapshots?', answer: 'They do not say what is important. Large ones fail with every change, and the new state is often accepted without checking. They then only document what the code does and not whether it is right. Small inline snapshots for fixed formats are useful, while for components, specific expectations are better.' },
    { level: 'intermediate', question: 'How do Jest and Vitest differ?', answer: 'The interface is largely the same. Vitest is based on Vite, understands ES modules and TypeScript directly, is usually faster when developing and is the default in Angular. Jest is older, very widespread and needs conversion of ES modules. Both run files in parallel and isolated.' },
    { level: 'advanced', question: 'Why is replacing modules with jest.mock often worse than dependency injection in Angular?', answer: 'It ties the test to file paths and to the internal structure: if a function is moved, the test breaks, although the behaviour is the same. The replacement is valid for the entire file, and the call is moved to the top, which causes surprises with variables. Types are not checked, so the replacement may have a different interface. With Angular, the dependency is stated openly, replaced with a provider, individually for each test and checked by TypeScript. `mock` remains useful for functions of third parties that are imported directly, best encapsulated in a service of your own.' },
    { level: 'scenario', question: 'In a repository with 900 snapshots, every pull request changes dozens of them, and nobody reads them. What do you do?', answer: 'They give a false sense of security. First forbid new ones for whole components, for example with a lint rule, and set a size limit. Then sort: delete what is covered by other tests or shows only structure. For important components, write expectations for what users see: texts, roles, states. For the appearance, use visual tests with images on a few pages, which are reviewed deliberately. Small ones for stable formats may remain, inline. Convert when touching a file rather than all at once. Check with a few deliberately built-in errors whether the remaining tests notice them.' },
    { level: 'production', question: 'After updating a library, all Jest tests fail with "SyntaxError: Cannot use import statement outside a module". How do you proceed?', answer: 'The new version only publishes ES modules, and Jest does not convert `node_modules` by default. Short term: add the package and its dependencies to the exception in `transformIgnorePatterns`. Clear the cache (`--clearCache`) if the setting seems to have no effect. The message names the file, which shows which package is affected. In the long term, this will become more frequent, as more and more packages drop CommonJS, which is an argument for Vitest, where this problem does not exist. Pin versions and update in small steps, so that such changes are noticed individually.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Testing with a clock', task: 'Test a function that depends on the date, without passing the clock as a parameter.', expected: 'The test passes on every day.' },
    { level: 'intermediate', title: 'Replacing a snapshot', task: 'Replace a large component snapshot by three specific expectations.', expected: 'A changed class name does not make it fail, a missing price does.' },
    { level: 'advanced', title: 'Conversion', task: 'Convert a test file from Jest to Vitest.', expected: 'You list everything that needed more than renaming.' },
  ],
  quiz: [
    { question: 'What does jest -u do?', options: ['It updates Jest', 'It accepts the new snapshots', 'It deletes tests', 'It starts the browser'], answer: 1, explanation: 'Check the changes before that.' },
    { question: 'For what are snapshots suitable?', options: ['Entire pages', 'Small texts with a fixed format', 'Random values', 'Times'], answer: 1, explanation: 'Otherwise they change constantly.' },
    { question: 'What corresponds to jest.fn() in Vitest?', options: ['test.fn()', 'spy()', 'vi.fn()', 'mock()'], answer: 2, explanation: 'Most of the interface has the same names.' },
  ],
  diagrams: [],
};
