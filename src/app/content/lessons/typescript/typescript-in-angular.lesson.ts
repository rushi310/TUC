import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'typescript',
  topicId: 'typescript-in-angular',
  title: 'TypeScript in Angular',
  level: 'advanced',
  minutes: 35,
  summary: 'Typed signals, inputs, forms, HTTP calls and routes in Angular 22, and how the compiler also checks your templates.',

  definition: [
    'Angular is written in TypeScript and uses its types throughout: in classes, in dependency injection and even in the HTML of the templates.',
    'The Angular compiler translates templates into TypeScript code for checking. So a wrong property in the HTML is also a compile error.',
  ],
  why: [
    'Most errors between component and template, such as a misspelled input or a forgotten `null`, are found while writing.',
    'If you know where Angular infers types and where it only believes you, you need fewer assertions.',
  ],
  internals: [
    '`signal(0)` is a `WritableSignal<number>`. With an empty initial value, state the type: `signal<Course | null>(null)`.',
    '`input<string>()` may be `undefined`, `input.required<string>()` not. With `transform`, the type for writing and the one for reading differ.',
    '`inject(Token)` returns the type of the class or of the `InjectionToken<T>`.',
    '`HttpClient.get<T>()` and `httpResource<T>()` do not check the response. The type parameter is only a claim. `httpResource` has the option `parse` for a real check.',
    'Typed forms infer their value from the initial values. Because controls can be disabled, `form.value` is partial. `getRawValue()` gives everything.',
    'In templates, `@if` and `@switch` narrow types. Each call of a signal is a function call, so `@if (user(); as user)` is the safe way.',
  ],
  syntax: [
    {
      title: 'Where types come from',
      level: 'beginner',
      language: 'typescript',
      code: `import { Component, InjectionToken, computed, inject, input, model, output, signal } from '@angular/core';

interface Course { id: number; title: string; price: number; }

const API_URL = new InjectionToken<string>('API_URL', { factory: () => '/api/v1' });

@Component({
  selector: 'app-course-card',
  template: \`<h2>{{ course().title }}</h2> <button (click)="selected.emit(course().id)">Select</button>\`,
})
export class CourseCard {
  readonly course = input.required<Course>();           // InputSignal<Course>
  readonly label = input<string>();                     // InputSignal<string | undefined>
  readonly size = input('medium' as 'small' | 'medium');
  readonly quantity = model(1);                         // ModelSignal<number>
  readonly selected = output<number>();                 // OutputEmitterRef<number>

  private readonly apiUrl = inject(API_URL);            // string
  protected readonly opened = signal(false);            // WritableSignal<boolean>
  protected readonly total = computed(() => this.course().price * this.quantity());   // Signal<number>
  protected readonly link = computed(() => this.apiUrl + '/courses/' + this.course().id);
}`,
    },
  ],
  examples: [
    {
      title: 'Typed signals and a safe template',
      level: 'beginner',
      language: 'typescript',
      filename: 'course-list.ts',
      code: `import { Component, computed, signal } from '@angular/core';

type Level = 'beginner' | 'advanced';
interface Course { id: number; title: string; level: Level; teacher: string | null; }

@Component({
  selector: 'app-course-list',
  template: \`
    <p aria-live="polite">{{ visible().length }} courses</p>
    <ul>
      @for (course of visible(); track course.id) {
        <li>{{ course.title }} – {{ course.teacher ?? 'no teacher yet' }}</li>
      }
    </ul>
    @if (selected(); as course) {
      <h2>{{ course.title }}</h2>
    }
  \`,
})
export class CourseList {
  protected readonly courses = signal<readonly Course[]>([
    { id: 1, title: 'HTML', level: 'beginner', teacher: 'Asha' },
    { id: 2, title: 'Signals', level: 'advanced', teacher: null },
  ]);
  protected readonly level = signal<Level | 'all'>('all');
  protected readonly selectedId = signal<number | null>(null);

  protected readonly visible = computed(() =>
    this.courses().filter((c) => this.level() === 'all' || c.level === this.level()));
  protected readonly selected = computed(() => this.courses().find((c) => c.id === this.selectedId()));

  protected show(level: Level | 'all'): void {
    this.level.set(level);
    // @ts-expect-error  Argument of type '"expert"' is not assignable
    void (() => this.level.set('expert'));
  }
}`,
      output: `2 courses
• HTML – Asha
• Signals – no teacher yet

After show('advanced'): "1 courses" and only "Signals – no teacher yet".`,
      steps: [
        '`signal<readonly Course[]>` states the type, because an empty or literal start value would be too vague. `readonly` prevents changes to the list in place.',
        'The union `Level | "all"` allows only meaningful filters.',
        '`selected` has the type `Course | undefined`, since `find` may find nothing.',
        '`@if (selected(); as course)` creates a variable without `undefined`. In the block no question mark is necessary.',
        'If you write `{{ course.titel }}` in the template, the build fails with the line of the HTML.',
      ],
    },
    {
      title: 'Typed forms and checked responses',
      level: 'intermediate',
      language: 'typescript',
      filename: 'profile.ts',
      code: `import { HttpClient, httpResource } from '@angular/common/http';
import { Component, Service, inject } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable, map } from 'rxjs';

interface Profile { name: string; age: number; }

function parseProfile(value: unknown): Profile {
  if (typeof value === 'object' && value !== null &&
      'name' in value && typeof value.name === 'string' &&
      'age' in value && typeof value.age === 'number') {
    return { name: value.name, age: value.age };
  }
  throw new TypeError('The server sent an unexpected profile');
}

@Service()
export class ProfileApi {
  private readonly http = inject(HttpClient);
  readonly profile = httpResource(() => '/api/v1/profile', { parse: parseProfile });

  save(profile: Profile): Observable<Profile> {
    return this.http.put<unknown>('/api/v1/profile', profile).pipe(map(parseProfile));
  }
}

@Component({
  selector: 'app-profile-form',
  imports: [ReactiveFormsModule],
  template: \`
    <form [formGroup]="form" (ngSubmit)="save()">
      <label for="name">Name</label> <input id="name" formControlName="name" />
      <label for="age">Age</label> <input id="age" type="number" formControlName="age" />
      <button type="submit">Save</button>
    </form>
  \`,
})
export class ProfileForm {
  private readonly api = inject(ProfileApi);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly form = this.fb.group({
    name: ['', Validators.required],
    age: [18, Validators.min(0)],
  });

  protected save(): void {
    if (this.form.invalid) return;
    // @ts-expect-error  'name' may be undefined, because controls can be disabled
    const partial: Profile = this.form.value;
    void partial;
    const profile: Profile = this.form.getRawValue();     // complete
    this.api.save(profile).subscribe();
  }
}`,
      output: `The form is typed as { name: string; age: number }.
PUT /api/v1/profile is sent with the complete profile.
If the server answers with { "name": 5 }, the call ends with "The server sent an unexpected profile".`,
      steps: [
        '`parse` in `httpResource` turns an unchecked response into a `Profile`. The type of the resource is inferred from it.',
        'In `save`, the response is requested as `unknown` and then checked. `put<Profile>` would only be a claim.',
        '`NonNullableFormBuilder` creates controls that return to their initial value on reset and not to `null`.',
        '`form.value` lacks disabled controls, so its properties are optional. `getRawValue()` is complete.',
        'For new forms, Angular 22 recommends Signal Forms. There, the type comes directly from the signal with the model.',
      ],
    },
    {
      title: 'Generic services and typed routes',
      level: 'advanced',
      language: 'typescript',
      filename: 'store.ts',
      code: `import { HttpClient } from '@angular/common/http';
import { Component, Service, Signal, computed, inject, input, numberAttribute, signal } from '@angular/core';
import { ActivatedRouteSnapshot, ResolveFn, Routes } from '@angular/router';
import { firstValueFrom } from 'rxjs';

interface Entity { readonly id: number; }

// A generic base: every store works the same
abstract class EntityStore<T extends Entity> {
  readonly #items = signal<ReadonlyMap<number, T>>(new Map());
  readonly items: Signal<readonly T[]> = computed(() => [...this.#items().values()]);

  byId(id: Signal<number>): Signal<T | undefined> {
    return computed(() => this.#items().get(id()));
  }
  protected upsert(...items: readonly T[]): void {
    this.#items.update((old) => new Map([...old, ...items.map((item) => [item.id, item] as const)]));
  }
  patch(id: number, change: Partial<Omit<T, 'id'>>): void {
    const item = this.#items().get(id);
    if (item) this.upsert({ ...item, ...change });
  }
}

interface Course extends Entity { title: string; price: number; }

@Service()
export class CourseStore extends EntityStore<Course> {
  private readonly http = inject(HttpClient);
  async load(): Promise<void> {
    this.upsert(...await firstValueFrom(this.http.get<Course[]>('/api/v1/courses')));
  }
}

// The component receives route data as typed inputs
@Component({
  selector: 'app-course-page',
  template: \`
    @if (course(); as course) { <h1>{{ course.title }}</h1> <p>{{ heading() }}</p> }
    @else { <p>Course not found</p> }
  \`,
})
export class CoursePage {
  private readonly store = inject(CourseStore);
  readonly id = input.required({ transform: numberAttribute });     // text in the URL → number
  readonly heading = input.required<string>();                      // from the resolver
  protected readonly course = this.store.byId(this.id);
}

const headingResolver: ResolveFn<string> = (route: ActivatedRouteSnapshot) =>
  'Course number ' + route.paramMap.get('id');

// satisfies checks the routes and keeps the exact paths
export const routes = [
  { path: 'courses/:id', component: CoursePage, resolve: { heading: headingResolver } },
] satisfies Routes;

function example(store: CourseStore): void {
  store.patch(1, { price: 399 });
  // @ts-expect-error  'id' cannot be changed
  store.patch(1, { id: 2 });
}
void example;`,
      output: `/courses/7 → the component receives id = 7 as a number and heading = "Course number 7".
If course 7 is in the store, its title appears, otherwise "Course not found".`,
      steps: [
        '`T extends Entity` guarantees an id. Everything else is free.',
        'The writable signal is private. Outside there are only read-only signals.',
        '`Partial<Omit<T, "id">>` allows changing single fields but not the id.',
        'With `withComponentInputBinding()` in the router configuration, parameters and resolved data arrive as inputs. They come as text, so `numberAttribute` converts them.',
        'Note: the router does not check whether names and types of the inputs fit the route. This connection remains a claim. An invalid number becomes `NaN`, and the page shows "Course not found".',
      ],
    },
  ],
  lineByLine: [
    { code: 'input.required<Course>()', note: 'Must be passed. The template compiler checks it.' },
    { code: '@if (selected(); as course)', note: 'Reads the signal once and narrows the type.' },
    { code: 'httpResource(() => url, { parse })', note: 'The result has the type that `parse` returns.' },
    { code: 'input.required({ transform: numberAttribute })', note: 'Accepts text and delivers a number.' },
  ],
  realWorld: [
    'This learning platform is an Angular application. Its lessons are typed objects, so a missing section would be a compile error.',
    'Teams often generate services and models from the OpenAPI description of their back end.',
    'In templates, `$any(value)` switches off checking. It should be as rare as `any` in the code.',
  ],
  mistakes: [
    { mistake: 'Believing that `get<Course[]>()` checks the response.', fix: 'Check with `parse` or a schema.' },
    { mistake: '`signal([])` without a type.', fix: 'Write `signal<Course[]>([])`.' },
    { mistake: '`user()!.name` in templates.', fix: 'Use `@if (user(); as user)` or `user()?.name`.' },
    { mistake: 'Casting `form.value as Profile`.', fix: 'Use `getRawValue()` or Signal Forms.' },
    { mistake: 'Treating route parameters as numbers.', fix: 'They are texts. Convert them with `numberAttribute`.' },
  ],
  bestPractices: [
    'Let types be inferred, and state them only with empty initial values and public interfaces.',
    'Keep writable signals private and publish them with `asReadonly()` or `computed`.',
    'Check data at the border: HTTP, router and storage.',
    'Use unions instead of several booleans for states.',
    'Never switch off strict template checking.',
  ],
  interview: [
    { level: 'beginner', question: 'How do you type a signal whose value is loaded later?', answer: 'State the type with the empty value: `signal<Course | null>(null)` or `signal<Course[]>([])`. Otherwise TypeScript would infer only `null` or an unusable list type. In the template you then use `@if (course(); as course)`, so that the value is certain inside.' },
    { level: 'beginner', question: 'What is the type difference between input() and input.required() in Angular?', answer: '`input<string>()` without an initial value delivers `string | undefined`, because the parent may omit it. `input.required<string>()` delivers `string`, and the compiler reports a template that does not set it. With an initial value, such as `input(5)`, the type is inferred from it.' },
    { level: 'intermediate', question: 'Does HttpClient.get<User>() guarantee that you receive a User?', answer: 'No. The type parameter is a claim, and no check takes place at run time. If the API changes, the error appears somewhere later in the program. Request `unknown` and check with a guard or schema in one place, or use the `parse` option of `httpResource`. Generated types help, but only describe what the server should send.' },
    { level: 'intermediate', question: 'Why is the value of a typed reactive form partial?', answer: '`form.value` contains only activated controls. As any control can be disabled at run time, TypeScript marks all properties as optional. `getRawValue()` also contains the disabled ones and is complete. `null` in the type comes from `reset()`. It disappears with `nonNullable: true` or the `NonNullableFormBuilder`.' },
    { level: 'advanced', question: 'How does Angular type-check templates?', answer: 'The Angular compiler creates a hidden TypeScript function for each template, in which bindings become assignments, `@if` becomes `if`, and `@for` becomes a loop. TypeScript checks this code, and messages are mapped back to the place in the HTML. So narrowing works in blocks. With strict settings, inputs, events of outputs, template variables and generic components are checked. `$any()` is the way out. Limits are strings such as `formControlName` and the data of the router.' },
    { level: 'scenario', question: 'After upgrading a library, the build reports 200 template errors about "possibly undefined". What do you do?', answer: 'Not cover them with `!` or `$any`. Group the messages: usually a few types have become stricter, such as a property that can now be missing. Find out from the changelog whether this is right. Correct it at the source, for example with a `computed` that supplies a default value, so many places disappear at once. In the template, `@if (…; as x)` helps. Proceed component by component, and look at what the page shows in the empty case. Real errors will be among them.' },
    { level: 'production', question: 'How would you keep API models in sync between an Express back end and an Angular front end?', answer: 'One source: an OpenAPI description or shared schemas, such as Zod in a common package. From it come the types for both sides, the checks in the back end and, if desired, `parse` in the front end. Types alone in a shared package are not enough, because old clients and a new server are in use at the same time. So make only compatible changes within a version, such as optional additional fields. CI generates the types and fails if they are not up to date. Contract tests check real responses.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Type signals', task: 'Type the signals of a component with a list, filter and selection.', expected: 'No `any`, no `!`, and an invalid filter is refused.' },
    { level: 'intermediate', title: 'Check the API', task: 'Equip an existing service with `parse` and test a wrong response.', expected: 'The page shows a clear message instead of "undefined".' },
    { level: 'advanced', title: 'Generic table', task: 'Write a table component for any rows, with typed columns.', expected: 'A column name that does not exist is reported in the parent.' },
  ],
  quiz: [
    { question: 'Which type does "selected = signal<Course | null>(null)" deliver when reading?', options: ['Course', 'null', 'Course | null', 'Signal<Course>'], answer: 2, explanation: 'So both cases must be handled.' },
    { question: 'Which method returns all values of a reactive form, including disabled ones?', options: ['value', 'getRawValue()', 'patchValue()', 'controls'], answer: 1, explanation: 'value leaves out disabled controls.' },
    { question: 'Which type does a route parameter have in the URL?', options: ['number', 'string', 'any', 'It depends on the component'], answer: 1, explanation: 'The URL is a text. A transform can convert it.' },
  ],
  diagrams: ['angular-signals'],
};
