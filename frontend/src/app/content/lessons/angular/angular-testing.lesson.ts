import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'angular-testing',
  title: 'Angular Testing',
  level: 'advanced',
  minutes: 25,
  summary: 'What to test in an Angular application and how: the testing pyramid, Vitest as the default runner, TestBed, and tests without a browser.',

  definition: [
    'Automated tests execute your code and compare the result with the expectation. They show immediately whether a change has broken something.',
    'Since Angular 21, new projects use Vitest. `TestBed` creates an environment for tests with injectors and components.',
  ],
  why: [
    'Without tests, every change is a risk, and the same things must be tried out by hand again and again.',
  ],
  internals: [
    'The testing pyramid: many quick unit tests, fewer tests of components and services together, few end-to-end tests in a real browser.',
    '`ng test` runs all `*.spec.ts` files. By default, they run in Node with a simulated DOM (jsdom or happy-dom), and optionally in a real browser.',
    'The functions `describe`, `it`, `expect` and `vi` are available globally. `vi` provides simulated functions and clocks.',
    'A test has three parts: prepare, act, check.',
    '`TestBed.inject(Service)` delivers a service. `TestBed.createComponent(X)` creates a component.',
    '`TestBed` is reset after each test, so tests do not influence each other.',
    'Test behaviour that users or callers notice, not private details.',
    'jsdom has no layout: sizes and positions are always 0. For this, a real browser is needed.',
  ],
  syntax: [
    {
      title: 'A test file',
      level: 'beginner',
      language: 'typescript',
      code: `// price.spec.ts
import { describe, expect, it } from 'vitest';

const withTax = (net: number, rate = 0.19): number => Math.round(net * (1 + rate) * 100) / 100;

describe('withTax', () => {
  it('adds the standard rate', () => {
    expect(withTax(100)).toBe(119);
  });
  it('accepts a different rate', () => {
    expect(withTax(100, 0.07)).toBe(107);
  });
});`,
    },
  ],
  examples: [
    {
      title: 'First tests for a function',
      level: 'beginner',
      language: 'typescript',
      filename: 'discount.spec.ts',
      code: `import { describe, expect, it } from 'vitest';

export function discount(total: number, isMember: boolean): number {
  if (total < 0) throw new RangeError('total must not be negative');
  return isMember && total >= 50 ? total * 0.1 : 0;
}

describe('discount', () => {
  it.each([
    [100, true, 10],
    [50, true, 5],            // exactly at the limit
    [49.99, true, 0],         // just below it
    [100, false, 0],
  ])('for %d and member %s is %d', (total, isMember, expected) => {
    expect(discount(total, isMember)).toBeCloseTo(expected);
  });

  it('rejects negative amounts', () => {
    expect(() => discount(-1, true)).toThrow(RangeError);
  });
});`,
      output: `✓ discount > for 100 and member true is 10
✓ discount > for 50 and member true is 5
✓ discount > for 49.99 and member true is 0
✓ discount > for 100 and member false is 0
✓ discount > rejects negative amounts`,
      steps: [
        'Functions without Angular are the easiest to test. Therefore place rules outside of components.',
        '`it.each` runs the same test with several values. Limits are especially important.',
        '`toBeCloseTo` avoids errors due to floating point numbers.',
      ],
    },
    {
      title: 'A component from the user\'s point of view',
      level: 'intermediate',
      language: 'typescript',
      filename: 'counter.spec.ts',
      code: `import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

@Component({
  selector: 'app-counter',
  template: \`<p role="status">{{ count() }}</p> <button type="button" (click)="add()">Add</button>\`,
})
export class Counter {
  protected readonly count = signal(0);
  protected add(): void { this.count.update((n) => n + 1); }
}

describe('Counter', () => {
  let element: HTMLElement;
  let stable: () => Promise<unknown>;

  beforeEach(async () => {
    const fixture = TestBed.createComponent(Counter);
    element = fixture.nativeElement as HTMLElement;
    stable = () => fixture.whenStable();
    await stable();
  });

  it('starts at 0', () => {
    expect(element.querySelector('[role=status]')?.textContent).toBe('0');
  });

  it('counts clicks', async () => {
    element.querySelector('button')?.click();
    await stable();                                        // Angular updates by itself, wait for it
    expect(element.querySelector('[role=status]')?.textContent).toBe('1');
  });
});`,
      output: `✓ Counter > starts at 0
✓ Counter > counts clicks`,
      steps: [
        'The test operates the component like a user: click and read. It does not know the signal `count`.',
        'If `count` is renamed or moved into a store, the test remains valid.',
        '`await fixture.whenStable()` waits for the update, as in the real application. `detectChanges()` would force it and could conceal missing notifications.',
      ],
    },
    {
      title: 'Choosing the right level',
      level: 'advanced',
      language: 'typescript',
      filename: 'checkout.spec.ts',
      code: `import { InjectionToken, Service, computed, inject, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

export interface PaymentGateway { pay(amount: number): Promise<{ id: string }>; }
export const PAYMENT = new InjectionToken<PaymentGateway>('PAYMENT');

@Service()
export class Checkout {
  private readonly gateway = inject(PAYMENT);
  private readonly amounts = signal<readonly number[]>([]);
  readonly total = computed(() => this.amounts().reduce((a, b) => a + b, 0));
  readonly state = signal<'open' | 'paying' | 'paid' | 'failed'>('open');

  add(amount: number): void { this.amounts.update((all) => [...all, amount]); }
  async pay(): Promise<void> {
    if (this.state() === 'paying' || this.total() === 0) return;
    this.state.set('paying');
    try { await this.gateway.pay(this.total()); this.state.set('paid'); } catch { this.state.set('failed'); }
  }
}

describe('Checkout', () => {
  const gateway = { pay: vi.fn<PaymentGateway['pay']>() };
  let checkout: Checkout;

  beforeEach(() => {
    gateway.pay.mockReset().mockResolvedValue({ id: 'p1' });
    TestBed.configureTestingModule({ providers: [{ provide: PAYMENT, useValue: gateway }] });
    checkout = TestBed.inject(Checkout);
  });

  it('pays the total once, even when called twice', async () => {
    checkout.add(40);
    checkout.add(2);
    await Promise.all([checkout.pay(), checkout.pay()]);
    expect(gateway.pay).toHaveBeenCalledExactlyOnceWith(42);
    expect(checkout.state()).toBe('paid');
  });

  it('can be repeated after a failure', async () => {
    gateway.pay.mockRejectedValueOnce(new Error('declined'));
    checkout.add(40);
    await checkout.pay();
    expect(checkout.state()).toBe('failed');
    await checkout.pay();
    expect(checkout.state()).toBe('paid');
  });

  it('does nothing for an empty cart', async () => {
    await checkout.pay();
    expect(gateway.pay).not.toHaveBeenCalled();
  });
});`,
      output: `✓ Checkout > pays the total once, even when called twice
✓ Checkout > can be repeated after a failure
✓ Checkout > does nothing for an empty cart`,
      steps: [
        'Only the outer boundary is replaced, the payment provider. Everything of your own runs for real.',
        'The tests describe rules of the business: pay once, repeat, empty cart.',
        'A component test of the page checks in addition that the button calls `pay()`. One end-to-end test goes through the whole purchase.',
        'The same rule need not be checked at all three levels.',
      ],
    },
  ],
  lineByLine: [
    { code: 'describe, it', note: 'Group and individual test.' },
    { code: 'expect(x).toBe(y)', note: 'Comparison. Fails with an understandable message.' },
    { code: 'TestBed.createComponent(X)', note: 'Creates the component in a test environment.' },
    { code: 'vi.fn()', note: 'Simulated function that records its calls.' },
  ],
  realWorld: [
    'Pipelines run the tests for every pull request.',
    'Before every correction, a test that reproduces the error.',
    'Tests as a safety net when updating Angular.',
  ],
  mistakes: [
    { mistake: 'Testing private methods and signals.', fix: 'Tests break with every rebuild. Check visible behaviour.' },
    { mistake: 'Replacing everything by simulations.', fix: 'The test then only checks the simulations. Replace only outer boundaries.' },
    { mistake: 'Striving for 100 % coverage.', fix: 'It measures executed lines, not checked behaviour. Use it to find gaps.' },
    { mistake: 'Tests that depend on each other.', fix: 'Each must run alone and in any order.' },
  ],
  bestPractices: [
    'Test rules as simple functions.',
    'Write the name of the test as a statement about behaviour.',
    'See every test fail once.',
    'Keep tests fast, so that they are executed constantly.',
    'Correct unstable tests immediately or remove them.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a unit test?', answer: 'An automatic test that checks a small part, such as a function or a class, on its own. It is fast and, if it fails, points precisely to the cause.' },
    { level: 'beginner', question: 'What is TestBed?', answer: 'The test environment of Angular. With it, you configure providers, get services with `TestBed.inject()` and create components with `TestBed.createComponent()`, whose DOM you can operate and check. It is reset after each test.' },
    { level: 'intermediate', question: 'What does the testing pyramid say?', answer: 'Many fast and cheap unit tests at the bottom, fewer tests with several parts in the middle, and few slow end-to-end tests at the top. The further up, the closer to reality, but also the slower and more prone to faults. Some teams put more weight on the middle level with components, since they bring much confidence for little effort.' },
    { level: 'intermediate', question: 'Why should a component be tested through its DOM and not through its fields?', answer: 'Users see and operate the DOM. If a test reads `component.count`, it passes even if the template displays the number wrongly, and it breaks if the field is renamed. Through the DOM, it checks class and template together and remains valid when rebuilding.' },
    { level: 'advanced', question: 'What does high code coverage say, and what does it not say?', answer: 'It shows which lines and branches were executed during the tests. Uncovered lines are certainly untested. Covered ones are not necessarily checked, as a test without `expect` also covers lines. Better indications are mutation tests, for example with Stryker, which change the code and look at whether a test fails. I use coverage to find forgotten areas, set no rigid target for everything, and demand more for risky rules such as prices and permissions than for simple displays.' },
    { level: 'scenario', question: 'A project has no tests, and you are to introduce them. Where do you start?', answer: 'Not with everything. First the pipeline and one example per type, so that everyone knows what it looks like. Then one end-to-end test for each of the three most important processes, since they give protection immediately without changing the code. For every error, a test is added that reproduces it. New and changed code is tested. Rules with risk are moved out of components into functions and covered. Old stable code stays as it is. Make the success visible, such as the number of errors found before the release, and do not set a target for coverage in the first months.' },
    { level: 'production', question: 'The test run takes 25 minutes, and about every tenth run fails for no reason. How do you proceed?', answer: 'Unstable tests destroy trust, so first record which ones fail sporadically, isolate them, and correct the causes: fixed waiting times, dependence on the order or date, shared state, real network requests. Then the duration: measure the slowest. Often, end-to-end tests check things that a component test could do in milliseconds. Move them down. Run in parallel, divide among several machines, and for pull requests only the affected ones, with everything on the main branch. Set goals, such as under ten minutes and under 1 % unstable, and keep an eye on them. Automatic repetition is only a temporary aid and must be recorded.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Testing a rule', task: 'Test a function for shipping costs with all limits.', expected: 'Each branch is covered, and a deliberately built-in error is noticed.' },
    { level: 'intermediate', title: 'Testing a component', task: 'Test a component with an input and a button only through the DOM.', expected: 'The test survives a rebuild of the class.' },
    { level: 'advanced', title: 'Test concept', task: 'Write a one-page concept for a shop: what is tested at which level?', expected: 'The most important risks are assigned to a level.' },
  ],
  quiz: [
    { question: 'Which runner do new Angular projects use?', options: ['Karma', 'Protractor', 'Vitest', 'Mocha'], answer: 2, explanation: 'Since Angular 21, new projects are generated with Vitest as the unit test runner instead of Karma.' },
    { question: 'What should a component test check?', options: ['Private fields', 'Visible behaviour', 'The number of lines', 'The names of the methods'], answer: 1, explanation: 'This is what users notice.' },
    { question: 'What does 100 % coverage prove?', options: ['That there are no errors', 'That the tests are good', 'That every line was executed', 'That users are satisfied'], answer: 2, explanation: 'Not that the results were checked.' },
  ],
  diagrams: [],
};
