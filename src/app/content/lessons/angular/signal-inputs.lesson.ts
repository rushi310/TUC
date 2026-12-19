import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'signal-inputs',
  title: 'Signal Inputs',
  level: 'intermediate',
  minutes: 20,
  summary: 'What becomes possible because inputs are signals: deriving, loading, resetting and connecting, without ngOnChanges.',

  definition: [
    'A signal input is an input declared with `input()`. Inside the component, it is a read-only signal with the current value from the parent.',
    'So everything that works with signals works with inputs as well: `computed`, `linkedSignal`, `resource` and `effect`.',
  ],
  why: [
    'Formerly one needed `ngOnChanges` or setters to react to inputs, and forgot a case easily.',
    'Today you describe how a value depends on the input, and Angular does the rest.',
  ],
  internals: [
    'Angular sets the value before the template of the component is checked. The component can only read it.',
    'A required input throws the error NG0950 if it is read before it is set. If you read it directly in the constructor or in a field, the compiler already reports this (NG8118).',
    '`computed` and `linkedSignal` in a field are safe, because they are calculated only when read.',
    'If the parent passes a signal value with `[id]="id()"`, only this component is checked when the value changes.',
    'You can also pass a signal itself: `[source]="count"`. Then the input is a signal in a signal. This is rarely sensible.',
    'In tests and with dynamic components, you set inputs with `setInput("name", value)`.',
  ],
  syntax: [
    {
      title: 'From input to the right tool',
      level: 'beginner',
      language: 'typescript',
      code: `import { httpResource } from '@angular/common/http';
import { Component, computed, effect, input, linkedSignal } from '@angular/core';

@Component({ selector: 'app-user-card', template: '{{ title() }}' })
export class UserCard {
  readonly userId = input.required<number>();
  readonly quantity = input(1);

  protected readonly title = computed(() => 'User ' + this.userId());            // derived value
  protected readonly draft = linkedSignal(() => this.quantity());                 // own, resettable state
  protected readonly user = httpResource(() => '/api/users/' + this.userId());    // data for the input

  constructor() {
    effect(() => console.log('now showing', this.userId()));                      // consequence outside
  }
}`,
    },
  ],
  examples: [
    {
      title: 'Deriving from inputs',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, computed, input, signal } from '@angular/core';

@Component({
  selector: 'app-price',
  template: \`<p [class.sale]="onSale()">{{ text() }}</p>\`,
})
export class Price {
  readonly amount = input.required<number>();
  readonly discount = input(0);

  protected readonly onSale = computed(() => this.discount() > 0);
  protected readonly final = computed(() => Math.round(this.amount() * (1 - this.discount() / 100)));
  protected readonly text = computed(() => (this.onSale() ? this.final() + ' instead of ' + this.amount() : String(this.amount())));
}

@Component({
  selector: 'app-root',
  imports: [Price],
  template: \`
    <app-price [amount]="500" />
    <app-price [amount]="500" [discount]="discount()" />
    <button type="button" (click)="discount.set(20)">Start sale</button>
  \`,
})
export class App { protected readonly discount = signal(0); }`,
      output: `500
500
[Start sale]
→ click "Start sale"
400 instead of 500`,
      runnable: true,
      steps: [
        'The inputs are read with brackets, as every signal.',
        'Three derived values depend on two inputs. No method must be called at a change.',
        'Only the second price is recalculated, because the first has no bound signal.',
      ],
    },
    {
      title: 'Loading data for an input',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, input, resource, signal } from '@angular/core';

const USERS: Record<number, string> = { 1: 'Asha', 2: 'Ravi' };

function loadUser(id: number, signal: AbortSignal): Promise<{ name: string }> {
  return new Promise((resolve, reject) => {
    console.log('request', id);
    const timer = setTimeout(() => (USERS[id] ? resolve({ name: USERS[id] }) : reject(new Error('User ' + id + ' not found'))), 400);
    signal.addEventListener('abort', () => { clearTimeout(timer); console.log('cancelled', id); });
  });
}

@Component({
  selector: 'app-profile',
  template: \`
    @if (user.isLoading()) { <p>Loading {{ userId() }}…</p> }
    @else if (user.error(); as e) { <p role="alert">{{ e.message }}</p> }
    @else if (user.hasValue()) { <p>{{ user.value().name }}</p> }
  \`,
})
export class Profile {
  readonly userId = input.required<number>();
  protected readonly user = resource({
    params: () => this.userId(),
    loader: ({ params, abortSignal }) => loadUser(params, abortSignal),
  });
}

@Component({
  selector: 'app-root',
  imports: [Profile],
  template: \`
    <app-profile [userId]="id()" />
    <button type="button" (click)="id.set(id() + 1)">Next</button>
  \`,
})
export class App { protected readonly id = signal(1); }`,
      output: `console: request 1
Loading 1…
[Next]
→ click "Next"
console: cancelled 1
console: request 2
Loading 2…
→ wait 500 ms
Ravi
→ click "Next"
console: request 3
Loading 3…
→ wait 500 ms
User 3 not found`,
      runnable: true,
      steps: [
        'In `params`, the input is read. If it changes, the resource loads again by itself.',
        'The first request is cancelled when the id changes early. So an old answer can never overwrite a newer one.',
        'Loading, error and value are separate states in the template.',
        'Formerly this needed `ngOnChanges`, a subscription, three fields and cleanup.',
      ],
    },
    {
      title: 'Local state, reading too early, and tests',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, ViewContainerRef, effect, inject, input, linkedSignal, signal } from '@angular/core';

interface Address { readonly id: number; readonly city: string; }

@Component({
  selector: 'app-address-form',
  template: \`
    <label for="city">City</label> <input id="city" #box [value]="city()" (input)="city.set(box.value)" />
    <p>{{ changed() ? 'changed' : 'unchanged' }}</p>
  \`,
})
export class AddressForm {
  readonly address = input.required<Address>();
  readonly hint = input('');

  // Starts anew only for another address, not for each new object with the same id
  protected readonly city = linkedSignal<Address, string>({
    source: this.address,
    computation: (address, previous) => (previous && previous.source.id === address.id ? previous.value : address.city),
  });
  protected readonly changed = (): boolean => this.address().city !== this.city();

  constructor() {
    // this.address() directly here would be a compile error. Through a function, it is noticed only at run time
    try { this.changed(); } catch (e) { console.log('too early:', (e as Error).message.slice(0, 6)); }
    effect(() => console.log('address', this.address().id, this.hint()));
  }
}

@Component({
  selector: 'app-root',
  imports: [AddressForm],
  template: \`
    <app-address-form [address]="address()" />
    <button type="button" (click)="reload()">Reload</button>
    <button type="button" (click)="address.set({ id: 2, city: 'Delhi' })">Other address</button>
    <button type="button" (click)="likeInATest()">As in a test</button>
  \`,
})
export class App {
  private readonly container = inject(ViewContainerRef);
  protected readonly address = signal<Address>({ id: 1, city: 'Pune' });
  protected reload(): void { this.address.update((a) => ({ ...a })); }

  protected likeInATest(): void {
    const ref = this.container.createComponent(AddressForm);
    ref.setInput('address', { id: 9, city: 'Goa' });
    ref.setInput('hint', 'from setInput');
    ref.changeDetectorRef.detectChanges();
    console.log('text:', ref.location.nativeElement.querySelector('input').value);
    ref.destroy();
  }
}`,
      output: `console: too early: NG0950
console: address 1 
City [Pune]
unchanged
[Reload] [Other address] [As in a test]
→ type "Mumbai" into "City"
City [Mumbai]
changed
→ click "Reload"
console: address 1 
→ click "Other address"
console: address 2 
City [Delhi]
unchanged
→ click "As in a test"
console: too early: NG0950
console: address 9 from setInput
console: text: Goa`,
      runnable: true,
      steps: [
        'In the constructor, a required input is not yet available: NG0950. The compiler finds the direct case but not the detour through a function.',
        'After reloading, the parent passes a new object with the same id. The typed text is kept because the calculation compares the id.',
        'Only another address resets the field.',
        '`setInput` sets inputs from outside, in tests through `fixture.componentRef.setInput`.',
        'Do not assign: `component.address = …` would replace the signal.',
      ],
    },
  ],
  lineByLine: [
    { code: 'params: () => this.userId()', note: 'The resource follows the input.' },
    { code: 'linkedSignal(() => this.quantity())', note: 'Own state that starts anew with the input.' },
    { code: 'previous.source.id === address.id', note: 'Keeps the entry for the same record.' },
    { code: "ref.setInput('address', …)", note: 'The way to set inputs in tests.' },
  ],
  realWorld: [
    'Detail pages receive the id from the router as an input (`withComponentInputBinding`) and load with `httpResource`.',
    'Edit forms create a draft from the input.',
    'With `ng generate @angular/core:signal-input-migration`, existing components can be converted.',
  ],
  mistakes: [
    { mistake: 'Reading the input once: `private readonly id = this.userId()`.', fix: 'This throws or becomes outdated. Use `computed`.' },
    { mistake: 'An effect that copies the input into a signal.', fix: 'Use `linkedSignal`.' },
    { mistake: 'Passing the signal instead of the value: `[id]="id"`.', fix: 'Write `[id]="id()"`. The compiler reports the wrong type.' },
    { mistake: 'Passing on the input to a function that runs later, without reading anew.', fix: 'Pass the signal `this.userId` and read it there.' },
    { mistake: 'In the template `user().name` with an optional input.', fix: 'Use `user()?.name`, or make the input required.' },
  ],
  bestPractices: [
    'Think "what depends on the input?" and not "what must I do when it changes?".',
    'Prefer passing ids instead of large objects if the component loads itself.',
    'Use `computed` first, then `linkedSignal` and `resource`, and finally `effect`.',
    'Pass signals as `Signal<T>` to helper functions.',
    'Cover changing inputs in tests too.',
  ],
  interview: [
    { level: 'beginner', question: 'How do you read a signal input in the class and in the template?', answer: 'With brackets, like every signal: `this.userId()` in the class and `{{ userId() }}` in the template. The component can only read it. The parent changes it through the binding `[userId]="id()"`. In the constructor, a required input is not yet readable.' },
    { level: 'beginner', question: 'How do you calculate a value that depends on an input?', answer: 'With `computed`: `readonly total = computed(() => this.price() * this.quantity())`. If an input changes, the value is right automatically. `ngOnChanges` is not needed. Since it is calculated only when read, it can be declared as a field, even if the inputs are not yet set at that time.' },
    { level: 'intermediate', question: 'How do you load data whenever an input changes?', answer: 'With `resource` or `httpResource`, whose `params` or URL function reads the input. If it changes, the old request is cancelled and a new one started. The states loading, error and value are available as signals. Alternatively for RxJS: `toObservable(this.id).pipe(switchMap(…))`. An effect with `subscribe` would need cancellation and cleanup by hand.' },
    { level: 'intermediate', question: 'What is error NG0950, and how do you avoid it?', answer: 'It says that a required input was read before it had a value. This happens in the constructor, through a function called there, or through a field that is calculated immediately. The compiler reports the direct cases with NG8118. Read it later: in `computed`, `linkedSignal`, `effect`, in the template or from `ngOnInit` on. In tests, the cause is usually a missing `setInput` before the first `detectChanges`.' },
    { level: 'advanced', question: 'How do signal inputs improve change detection compared with decorator inputs?', answer: 'With a field, Angular marks the whole component as changed as soon as the parent sets a new value, and the template is checked. With a signal, the template additionally is a consumer that knows which signals it reads. Derived values with an equal result stop the propagation. `ngOnChanges` and setters are omitted. With deep trees, one can pass a signal through a service, and only the component that reads it is checked. The gain is greatest together with OnPush and zoneless, which are the default in current versions.' },
    { level: 'scenario', question: 'A chart component receives data every second and recreates the chart each time, which flickers. How do you restructure it?', answer: 'Separate creation and update. Create the chart once in `afterNextRender`. An `afterRenderEffect` reads the data input and calls only the update function of the library. Settings that really require a new chart, such as the type, are a separate input with its own effect and cleanup. If the parent passes a new array with the same content each time, use a `computed` with `equal` before it. Reduce the frequency if a person cannot perceive it. End everything in `onDestroy`.' },
    { level: 'production', question: 'How do you test a component with signal inputs thoroughly?', answer: 'Set inputs with `fixture.componentRef.setInput`, then `await fixture.whenStable()`, and check the page and not the fields. Cases: initial values, change, rapid change during loading, missing optional inputs. For resources, replace the server with `HttpTestingController` and check that old requests are cancelled. Use a small host component if slots or two-way bindings are involved. Alternatively `inputBinding` in `createComponent` connects a signal with the input. Pure `computed` logic can be extracted as a function and tested without Angular.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Rating', task: 'Build a component with the inputs `points` and `max` that displays stars and a percentage.', expected: 'Everything is derived, and no hook is used.' },
    { level: 'intermediate', title: 'Details', task: 'Build a details view that loads by an input id and handles rapid changes.', expected: 'Cancelled requests are visible in the Network panel.' },
    { level: 'advanced', title: 'Draft', task: 'Build an edit form with "reset" whose draft is kept when the same record is reloaded.', expected: 'Tests cover reload, change of record and reset.' },
  ],
  quiz: [
    { question: 'Which tool replaces ngOnChanges for a derived value?', options: ['effect', 'computed', 'ngDoCheck', 'setTimeout'], answer: 1, explanation: 'It is always up to date and needs no hook.' },
    { question: 'Where may you not read a required input?', options: ['In the template', 'In computed', 'In the constructor', 'In an effect'], answer: 2, explanation: 'It throws NG0950, as the value is not set yet.' },
    { question: 'How do you set a signal input in a test?', options: ['component.id = 1', 'component.id.set(1)', "componentRef.setInput('id', 1)", 'Not at all'], answer: 2, explanation: 'Inputs are read-only from outside and inside.' },
  ],
  diagrams: ['angular-signals'],
};
