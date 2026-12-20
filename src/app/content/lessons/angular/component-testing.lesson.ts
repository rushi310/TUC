import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'component-testing',
  title: 'Component Testing',
  level: 'advanced',
  minutes: 25,
  summary: 'Testing components with ComponentFixture: setting inputs, waiting for updates, finding elements like users, outputs, children and harnesses.',

  definition: [
    'A component test creates a component with its template, operates it through the DOM and checks what is visible.',
    '`ComponentFixture` is the test\'s access to the component: instance, element, update and waiting.',
  ],
  why: [
    'Most errors in interfaces arise in the interaction of class and template. A test of the class alone does not see them.',
  ],
  internals: [
    'Inputs are set with `fixture.componentRef.setInput(\'name\', value)` or with `bindings: [inputBinding(\'name\', signal)]` when creating.',
    '`await fixture.whenStable()` waits until Angular has updated the display and no registered task is open.',
    'Find elements as users do: by role and name or by label. Testing Library (`getByRole`) is made for this. Otherwise use `querySelector` with attributes such as `[role=alert]`.',
    'Outputs are checked with `outputBinding(\'name\', fn)` or `componentInstance.name.subscribe(fn)`.',
    'Children can be real (preferred) or replaced with `TestBed.overrideComponent`.',
    'A harness hides the structure of a component behind methods such as `getText()`. Angular Material provides them.',
    'Inputs of the type text need an event: set `value`, then `dispatchEvent(new Event(\'input\'))`.',
  ],
  syntax: [
    {
      title: 'Creating with bindings',
      level: 'beginner',
      language: 'typescript',
      code: `import { Component, input, inputBinding, output, outputBinding, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

@Component({ selector: 'app-tag', template: \`<button type="button" (click)="removed.emit(name())">{{ name() }}</button>\` })
export class Tag { readonly name = input.required<string>(); readonly removed = output<string>(); }

it('reports the removed tag', async () => {
  const name = signal('angular');
  const removed = vi.fn();
  const fixture = TestBed.createComponent(Tag, { bindings: [inputBinding('name', name), outputBinding('removed', removed)] });
  await fixture.whenStable();
  fixture.nativeElement.querySelector('button').click();
  expect(removed).toHaveBeenCalledWith('angular');
});`,
    },
  ],
  examples: [
    {
      title: 'Inputs and display',
      level: 'beginner',
      language: 'typescript',
      filename: 'price.spec.ts',
      code: `import { Component, computed, input } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

@Component({
  selector: 'app-price',
  template: \`<p>{{ text() }}</p> @if (amount() === 0) { <p role="note">Free today</p> }\`,
})
export class Price {
  readonly amount = input.required<number>();
  protected readonly text = computed(() => this.amount().toFixed(2) + ' €');
}

describe('Price', () => {
  async function create(amount: number) {
    const fixture = TestBed.createComponent(Price);
    fixture.componentRef.setInput('amount', amount);
    await fixture.whenStable();
    return { fixture, element: fixture.nativeElement as HTMLElement };
  }

  it('shows two decimal places', async () => {
    const { element } = await create(4.5);
    expect(element.textContent).toContain('4.50 €');
    expect(element.querySelector('[role=note]')).toBeNull();
  });

  it('follows a changed input', async () => {
    const { fixture, element } = await create(4.5);
    fixture.componentRef.setInput('amount', 0);
    await fixture.whenStable();
    expect(element.querySelector('[role=note]')?.textContent).toBe('Free today');
  });
});`,
      output: `✓ Price > shows two decimal places
✓ Price > follows a changed input`,
      steps: [
        'The helper function `create` avoids repetition. Each test reads like a short story.',
        '`setInput` behaves like the binding in a parent, including the marking for `OnPush`.',
        'Required inputs must be set before the first update.',
      ],
    },
    {
      title: 'A form with errors',
      level: 'intermediate',
      language: 'typescript',
      filename: 'login.spec.ts',
      code: `import { Component, InjectionToken, inject, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { beforeEach, describe, expect, it, vi } from 'vitest';

export const SIGN_IN = new InjectionToken<(email: string) => Promise<void>>('SIGN_IN');

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule],
  template: \`
    <form [formGroup]="form" (ngSubmit)="submit()">
      <label for="email">Email</label>
      <input id="email" type="email" formControlName="email">
      <button type="submit">Sign in</button>
      @if (error(); as text) { <p role="alert">{{ text }}</p> }
    </form>
  \`,
})
export class Login {
  private readonly signIn = inject(SIGN_IN);
  protected readonly error = signal('');
  protected readonly form = inject(NonNullableFormBuilder).group({ email: ['', [Validators.required, Validators.email]] });
  protected async submit(): Promise<void> {
    if (this.form.invalid) { this.error.set('Please enter a valid email address.'); return; }
    this.error.set('');
    try { await this.signIn(this.form.controls.email.value); } catch { this.error.set('Signing in failed.'); }
  }
}

describe('Login', () => {
  const signIn = vi.fn<(email: string) => Promise<void>>();
  let page: { type(text: string): void; submit(): Promise<void>; alert(): string | null };

  beforeEach(async () => {
    signIn.mockReset().mockResolvedValue();
    TestBed.configureTestingModule({ providers: [{ provide: SIGN_IN, useValue: signIn }] });
    const fixture = TestBed.createComponent(Login);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    page = {
      type(text) {
        const field = root.querySelector<HTMLInputElement>('#email')!;
        field.value = text;
        field.dispatchEvent(new Event('input'));
      },
      async submit() { root.querySelector<HTMLButtonElement>('button[type=submit]')!.click(); await fixture.whenStable(); },
      alert: () => root.querySelector('[role=alert]')?.textContent ?? null,
    };
  });

  it('rejects an invalid address without asking the server', async () => {
    page.type('asha');
    await page.submit();
    expect(page.alert()).toBe('Please enter a valid email address.');
    expect(signIn).not.toHaveBeenCalled();
  });

  it('signs in', async () => {
    page.type('asha@example.com');
    await page.submit();
    expect(signIn).toHaveBeenCalledWith('asha@example.com');
    expect(page.alert()).toBeNull();
  });

  it('reports a failure', async () => {
    signIn.mockRejectedValue(new Error('500'));
    page.type('asha@example.com');
    await page.submit();
    expect(page.alert()).toBe('Signing in failed.');
  });
});`,
      output: `✓ Login > rejects an invalid address without asking the server
✓ Login > signs in
✓ Login > reports a failure`,
      steps: [
        'The object `page` describes the operation. If the HTML changes, only this place must be adapted.',
        'The tests check what matters: the call, the message, and that nothing is sent with a wrong address.',
        '`role="alert"` is a good way to find the element, and it also ensures accessibility.',
      ],
    },
    {
      title: 'Children, deferred blocks and a harness of your own',
      level: 'advanced',
      language: 'typescript',
      filename: 'product-list.spec.ts',
      code: `import { Component, input, output, signal } from '@angular/core';
import { DeferBlockState, TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

@Component({ selector: 'app-map', template: \`<canvas></canvas>\` })
export class StoreMap { constructor() { throw new Error('needs a real browser'); } }

@Component({ selector: 'app-product', template: \`<h2>{{ name() }}</h2> <button type="button" (click)="bought.emit()">Buy {{ name() }}</button>\` })
export class Product { readonly name = input.required<string>(); readonly bought = output<void>(); }

@Component({
  selector: 'app-product-list',
  imports: [Product, StoreMap],
  template: \`
    @for (p of products; track p) { <app-product [name]="p" (bought)="cart.set([...cart(), p])" /> }
    <p role="status">{{ cart().length }} in the cart</p>
    <app-map />
    @defer (on viewport) { <p>Reviews</p> } @placeholder { <p>Reviews follow</p> }
  \`,
})
export class ProductList { protected readonly products = ['Lamp', 'Desk']; protected readonly cart = signal<readonly string[]>([]); }

/** Replacement with the same selector. */
@Component({ selector: 'app-map', template: \`map\` })
export class FakeMap {}

/** Harness: the only place that knows the structure of the product. */
export class ProductHarness {
  constructor(private readonly host: HTMLElement) {}
  static all(root: HTMLElement): ProductHarness[] { return [...root.querySelectorAll<HTMLElement>('app-product')].map((e) => new ProductHarness(e)); }
  get name(): string { return this.host.querySelector('h2')!.textContent!; }
  buy(): void { this.host.querySelector('button')!.click(); }
}

describe('ProductList', () => {
  it('puts products into the cart', async () => {
    TestBed.overrideComponent(ProductList, { remove: { imports: [StoreMap] }, add: { imports: [FakeMap] } });
    const fixture = TestBed.createComponent(ProductList);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;

    const products = ProductHarness.all(root);
    expect(products.map((p) => p.name)).toEqual(['Lamp', 'Desk']);
    products[1].buy();
    products[1].buy();
    await fixture.whenStable();
    expect(root.querySelector('[role=status]')?.textContent).toBe('2 in the cart');

    const [reviews] = await fixture.getDeferBlocks();
    expect(root.textContent).toContain('Reviews follow');
    await reviews.render(DeferBlockState.Complete);
    expect(root.textContent).not.toContain('follow');
  });
});`,
      output: `✓ ProductList > puts products into the cart`,
      steps: [
        'The product remains real, so the interaction through input and output is tested. Only the map, which needs a real browser, is replaced.',
        'The harness hides the structure. If the product gets a different template, only the harness changes.',
        'The CDK provides a basis for harnesses (`ComponentHarness`) that works in unit and end-to-end tests.',
        '`getDeferBlocks()` sets the state of a `@defer` block without real scrolling.',
      ],
    },
  ],
  lineByLine: [
    { code: 'componentRef.setInput(\'amount\', 0)', note: 'Sets an input like a binding.' },
    { code: 'await fixture.whenStable()', note: 'Waits for the update and open tasks.' },
    { code: 'overrideComponent(..., { remove, add })', note: 'Replaces a dependency of the component.' },
    { code: 'getDeferBlocks()', note: 'Access to deferred blocks.' },
  ],
  realWorld: [
    'Component libraries test every state.',
    'Forms with complicated rules.',
    'Regression tests for reported errors.',
  ],
  mistakes: [
    { mistake: 'Forgetting the `input` event.', fix: 'The form does not notice the new value.' },
    { mistake: 'Checking immediately after the click.', fix: 'The display is updated only afterwards. Wait with `whenStable()`.' },
    { mistake: 'Finding elements by CSS classes.', fix: 'They change with the design. Use roles and labels.' },
    { mistake: 'Replacing all children.', fix: 'The interaction remains untested. Replace only what is heavy or external.' },
  ],
  bestPractices: [
    'Test from the user\'s point of view.',
    'Write one function for creating and one object for operating.',
    'Keep real children wherever possible.',
    'Also test errors, empty lists and loading.',
    'Add an axe check for important components.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a ComponentFixture?', answer: 'The object that `TestBed.createComponent()` returns. It gives access to the component instance, the DOM element (`nativeElement`), setting inputs, and waiting for updates with `whenStable()`.' },
    { level: 'beginner', question: 'How do you set a signal input in a test?', answer: 'With `fixture.componentRef.setInput("name", value)`. A direct assignment is not possible, since the input signal is read-only. After that, wait with `await fixture.whenStable()`, so that the template is updated. Alternatively, pass `inputBinding` when creating.' },
    { level: 'intermediate', question: 'Why does the test still see the old text after a click?', answer: 'Angular updates the DOM not during the click but in the next run. The test must wait for it, with `await fixture.whenStable()`. `fixture.detectChanges()` forces it immediately, but may hide that the component does not report a change in reality.' },
    { level: 'intermediate', question: 'When do you replace a child component in the test?', answer: 'If it is slow, needs a real browser or brings in many dependencies of its own, such as a map or a chart. Otherwise, the real one is better, as the interaction is checked as well. It is replaced with `TestBed.overrideComponent` and a simple component with the same selector.' },
    { level: 'advanced', question: 'What are the advantages of component harnesses, and when is writing one worthwhile?', answer: 'A harness offers methods such as `getValue()` or `open()` and hides selectors, waiting and structure. If the component changes, only the harness is adapted, not a hundred tests. The same harness can work in unit tests and in end-to-end tests, as the environment is abstracted. It is worthwhile for shared components that are used in many tests, such as a date picker or table, and should be delivered together with the component. For a page that appears in one test file, a small helper object is sufficient. Harnesses should represent what a user can do, not internal states.' },
    { level: 'scenario', question: 'A test fails with "NG0950: Input is required but no value is available yet". What is missing?', answer: 'A required input has not been set before it is read. With `TestBed.createComponent`, the class is created first, then `setInput` must follow before the first update, that is before `whenStable()` or `detectChanges()`. If the input is already read in the constructor or in a field outside `computed`, this fails even in the real application: move the access into `computed`, an effect or `ngOnInit`. Passing it with `bindings` when creating is the cleanest way. A common creating function in the test file with sensible defaults prevents forgetting.' },
    { level: 'production', question: 'After the switch to zoneless, 200 component tests fail with outdated displays. How do you proceed?', answer: 'First understand the pattern. Some tests set plain fields of the instance and call nothing, which no longer triggers an update: they must set inputs with `setInput` or operate the DOM. Others forget `await fixture.whenStable()`. A third group points to real errors: the component changes a plain field asynchronously, which would also not be displayed in production. These must not be covered up with `detectChanges()`, but corrected with signals. Work by group, with a common helper function, and convert `fakeAsync` to the simulated clock of Vitest. Count the real errors found, since they show the value of the work.' },
  ],
  assignments: [
    { level: 'beginner', title: 'All states', task: 'Test a list component for loading, error, empty and three entries.', expected: 'Every state is found by text or role.' },
    { level: 'intermediate', title: 'Form', task: 'Test a form with two fields, three error cases and a successful submission.', expected: 'No test accesses the instance.' },
    { level: 'advanced', title: 'Harness', task: 'Write a harness for your own component and use it in two test files.', expected: 'After changing the template, only the harness has to be adapted.' },
  ],
  quiz: [
    { question: 'How do you set an input in a test?', options: ['component.name = "x"', 'fixture.componentRef.setInput("name", "x")', 'input.set("x")', 'With localStorage'], answer: 1, explanation: 'It behaves like a binding in the parent.' },
    { question: 'What do you do after a click before checking?', options: ['Nothing', 'Wait 1000 ms', 'await fixture.whenStable()', 'Recreate the component'], answer: 2, explanation: 'Angular updates afterwards.' },
    { question: 'How do you best find an alert message in a test?', options: ['By the class .red', 'By its position', 'By its role alert', 'By the field in the class'], answer: 2, explanation: 'This does not depend on the design and also checks accessibility.' },
  ],
  diagrams: [],
};
