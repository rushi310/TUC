import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'injection-tokens',
  title: 'Injection Tokens',
  level: 'intermediate',
  minutes: 20,
  summary: 'Injecting things that are not classes: configuration, functions, browser objects and interfaces, with a typed InjectionToken.',

  definition: [
    'An `InjectionToken<T>` is a key for dependency injection. It stands for a value of type `T`.',
    'You need it for everything that is not a class: texts, objects, functions and interfaces.',
  ],
  why: [
    'Interfaces and types disappear when compiling. `inject(AppConfig)` with an interface is thus impossible.',
    'A token with a text as the key would collide with others and have no type. An `InjectionToken` is unique.',
  ],
  internals: [
    'Two tokens are never equal, even with the same description. The object is the key, and the text serves only for error messages.',
    'With `{ factory: () => … }`, the token provides itself in `root`. No entry in the configuration is needed, and unused ones are removed when building.',
    'In the factory, `inject()` may be used to access other tokens.',
    'A provider for the same token overwrites the factory.',
    'Without a factory and without a provider, a request fails with NG0201.',
    '`typeof` helps with the type: `InjectionToken<typeof config>`.',
    'Angular itself offers tokens: `DOCUMENT`, `LOCALE_ID`, `PLATFORM_ID`, `APP_ID`.',
  ],
  syntax: [
    {
      title: 'Creating, providing, requesting',
      level: 'beginner',
      language: 'typescript',
      code: `import { ApplicationConfig, DOCUMENT, InjectionToken, Service, inject } from '@angular/core';

export interface AppConfig { readonly apiUrl: string; readonly pageSize: number; }

// Must be provided
export const APP_CONFIG = new InjectionToken<AppConfig>('APP_CONFIG');

// Provides itself
export const WINDOW = new InjectionToken<Window | null>('WINDOW', {
  factory: () => inject(DOCUMENT).defaultView,
});

export const appConfig: ApplicationConfig = {
  providers: [{ provide: APP_CONFIG, useValue: { apiUrl: '/api/v1', pageSize: 20 } satisfies AppConfig }],
};

@Service()
export class OrderApi {
  private readonly config = inject(APP_CONFIG);       // type: AppConfig
  readonly url = this.config.apiUrl + '/orders?limit=' + this.config.pageSize;
}`,
    },
  ],
  examples: [
    {
      title: 'Configuration for the application',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, InjectionToken, inject } from '@angular/core';

interface AppConfig { readonly title: string; readonly support: string; readonly features: { readonly chat: boolean }; }
export const APP_CONFIG = new InjectionToken<AppConfig>('APP_CONFIG');

@Component({
  selector: 'app-root',
  template: \`
    <h1>{{ config.title }}</h1>
    <p>Help: {{ config.support }}</p>
    @if (config.features.chat) { <button type="button">Open chat</button> }
  \`,
})
export class App { protected readonly config = inject(APP_CONFIG); }

export const appConfig: ApplicationConfig = {
  providers: [{
    provide: APP_CONFIG,
    useValue: { title: 'Academy', support: 'help@example.com', features: { chat: true } } satisfies AppConfig,
  }],
};`,
      output: `Academy
Help: help@example.com
[Open chat]`,
      runnable: true,
      steps: [
        'The interface describes the form, and the token is its representative at run time.',
        '`satisfies` checks the object. `useValue` alone would accept anything.',
        'For a test or another customer, only the value is exchanged.',
        'Everything in it reaches the browser. Secrets never belong here.',
      ],
    },
    {
      title: 'Wrapping browser functions and functions in general',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, DOCUMENT, InjectionToken, Service, inject, signal } from '@angular/core';

// Browser objects behind tokens: replaceable and safe on the server
export const STORAGE = new InjectionToken<Pick<Storage, 'getItem' | 'setItem'>>('STORAGE', {
  factory: () => {
    const memory = new Map<string, string>();
    const fallback = { getItem: (k: string) => memory.get(k) ?? null, setItem: (k: string, v: string) => void memory.set(k, v) };
    try { return inject(DOCUMENT).defaultView?.localStorage ?? fallback; } catch { return fallback; }   // may be blocked
  },
});

// A function as a dependency
export const CREATE_ID = new InjectionToken<() => string>('CREATE_ID', { factory: () => () => crypto.randomUUID() });
export const NOW = new InjectionToken<() => Date>('NOW', { factory: () => () => new Date() });

@Service()
export class Notes {
  private readonly storage = inject(STORAGE);
  private readonly createId = inject(CREATE_ID);
  private readonly now = inject(NOW);
  readonly last = signal(this.storage.getItem('last') ?? 'none');
  add(text: string): void {
    const note = this.createId() + ' ' + this.now().getFullYear() + ' ' + text;
    this.storage.setItem('last', note);
    this.last.set(note);
  }
}

@Component({ selector: 'app-root', template: \`<p>{{ notes.last() }}</p> <button type="button" (click)="notes.add('buy milk')">Add</button>\` })
export class App { protected readonly notes = inject(Notes); }

// As in a test: random and time are fixed
let n = 0;
export const appConfig: ApplicationConfig = {
  providers: [
    { provide: CREATE_ID, useValue: () => 'note-' + ++n },
    { provide: NOW, useValue: () => new Date(2026, 0, 1) },
  ],
};`,
      output: `none
[Add]
→ click "Add"
note-1 2026 buy milk`,
      runnable: true,
      steps: [
        'The service accesses neither `localStorage` nor the clock nor chance directly. So it can be tested exactly.',
        '`STORAGE` provides itself and takes a replacement in memory if the browser refuses access or is missing.',
        'In the configuration, two tokens are fixed, and the third keeps its default.',
        'Do not wrap everything: only what is different in tests or on the server.',
      ],
    },
    {
      title: 'A token as a contract between components',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, InjectionToken, Signal, computed, forwardRef, inject, input, signal } from '@angular/core';

// The contract: what a surrounding group offers
export interface FieldGroup { readonly name: string; readonly disabled: Signal<boolean>; }
export const FIELD_GROUP = new InjectionToken<FieldGroup>('FIELD_GROUP');

@Component({
  selector: 'app-fieldset',
  providers: [{ provide: FIELD_GROUP, useExisting: forwardRef(() => Fieldset) }],
  template: '<ng-content />',
})
export class Fieldset implements FieldGroup {
  readonly name = 'fieldset';
  readonly disabled = input(false);
}

@Component({
  selector: 'app-wizard-step',
  providers: [{ provide: FIELD_GROUP, useFactory: () => ({ name: 'step', disabled: signal(true) }) satisfies FieldGroup }],
  template: '<ng-content />',
})
export class WizardStep {}

@Component({
  selector: 'app-field',
  template: \`<p>{{ label() }}: {{ disabled() ? 'locked' : 'free' }} ({{ group?.name ?? 'no group' }})</p>\`,
})
export class Field {
  readonly label = input.required<string>();
  readonly locked = input(false);
  protected readonly group = inject(FIELD_GROUP, { optional: true });
  protected readonly disabled = computed(() => this.locked() || (this.group?.disabled() ?? false));
}

@Component({
  selector: 'app-root',
  imports: [Fieldset, WizardStep, Field],
  template: \`
    <app-field label="alone" />
    <app-fieldset [disabled]="saving()"><app-field label="in fieldset" /></app-fieldset>
    <app-wizard-step><app-field label="in step" /></app-wizard-step>
    <button type="button" (click)="saving.set(true)">Save</button>
  \`,
})
export class App { protected readonly saving = signal(false); }`,
      output: `alone: free (no group)
in fieldset: free (fieldset)
in step: locked (step)
[Save]
→ click "Save"
in fieldset: locked (fieldset)`,
      runnable: true,
      steps: [
        'The field knows neither `Fieldset` nor `WizardStep`, but only the contract.',
        'Each surrounding component can fulfil it. `useExisting` refers to the component itself.',
        '`forwardRef` is necessary because the decorator is evaluated before the class exists.',
        'With `optional`, the field also works alone.',
        'State is passed as a signal, so all fields react immediately.',
      ],
    },
  ],
  lineByLine: [
    { code: "new InjectionToken<AppConfig>('APP_CONFIG')", note: 'The text appears only in error messages.' },
    { code: '{ factory: () => inject(DOCUMENT).defaultView }', note: 'Default value, created on first use.' },
    { code: 'satisfies AppConfig', note: 'Checks the value, as `useValue` is not typed.' },
    { code: 'forwardRef(() => Fieldset)', note: 'Reference to a class that is declared later.' },
  ],
  realWorld: [
    'Component libraries use tokens for defaults, such as `MAT_FORM_FIELD_DEFAULT_OPTIONS`.',
    'Dialog data comes through tokens such as `DIALOG_DATA`.',
    'Feature flags and addresses of APIs, loaded at start.',
  ],
  mistakes: [
    { mistake: '`inject(AppConfig)` with an interface.', fix: 'Create a token. An interface does not exist at run time.' },
    { mistake: 'Creating a token within a function or component.', fix: 'Each time a new key arises. Create it once at the top level and export it.' },
    { mistake: 'Declaring the same token in two files.', fix: 'They are two different keys. Import it from one place.' },
    { mistake: 'Secret keys in a configuration token.', fix: 'Everything in the browser is public. Keep secrets on the server.' },
    { mistake: 'A token for each small value.', fix: 'Combine related settings in one object.' },
  ],
  bestPractices: [
    'Names in capitals with underscores.',
    'A factory with a sensible default, if one exists.',
    'Types with `readonly`.',
    'Small, purposeful contracts instead of whole classes.',
    'Put the token next to its interface.',
  ],
  interview: [
    { level: 'beginner', question: 'What is an InjectionToken, and when do you need one?', answer: 'A unique, typed key for dependency injection: `new InjectionToken<AppConfig>("APP_CONFIG")`. You need it if what is injected is not a class, for example a configuration object, a text, a function or an interface. You provide a value with `{ provide: APP_CONFIG, useValue: … }` and request it with `inject(APP_CONFIG)`.' },
    { level: 'beginner', question: 'What does the text in new InjectionToken("API_URL") do?', answer: 'It is only a description that appears in error messages, such as "No provider for InjectionToken API_URL". The key is the object itself. Two tokens with the same text are therefore different. That is why a token is created once, exported and imported everywhere from there.' },
    { level: 'intermediate', question: 'What is the benefit of a token with a factory?', answer: 'It provides itself in `root`, so no entry in the configuration is necessary, and it has a default value. In the factory, you can request other tokens with `inject`. It is calculated only on first use and removed when building if nobody needs it. Nevertheless, a provider can overwrite it, for example in tests.' },
    { level: 'intermediate', question: 'Why wrap localStorage, Date or window in tokens?', answer: 'Because they behave differently outside a normal browser: on the server they are missing, in private windows access may be refused, and in tests, time and chance should be fixed. Behind a token, you can exchange them centrally, without patching global objects. It is worthwhile where it is really needed, not for each browser function. For the document, Angular already offers `DOCUMENT`.' },
    { level: 'advanced', question: 'Abstract class or InjectionToken as a contract: how do you decide?', answer: 'An abstract class is type and key in one: `inject(PaymentGateway)` reads well, and it can contain common code. It remains in the bundle, though, and invites inheritance. An `InjectionToken` with an interface exists only as a type plus a small key, permits functions and plain objects, can have a default through a factory and can be `multi`. For replaceable services in an application, abstract classes are convenient. For configuration, functions, contracts between components and libraries, tokens are better.' },
    { level: 'scenario', question: 'The API address differs per customer, and the same build must be used everywhere. How do you provide it?', answer: 'Load a `config.json` before the start: in `main.ts` with `fetch`, then `bootstrapApplication(App, { providers: [{ provide: APP_CONFIG, useValue: config }, …] })`. Alternatively write it into the HTML on the server. Check the content with a schema, and show a clear message if it is missing. It must not be cached for long. The file contains only public values. Services request `APP_CONFIG` and know nothing of its origin. In tests, you provide a fixed value. With server rendering, the server reads it from environment variables.' },
    { level: 'production', question: 'Which problems can arise with tokens in monorepos and libraries?', answer: 'If a library is contained twice in the bundle, because of different versions or wrong imports, its tokens exist twice. One half provides, the other requests, and the result is "No provider for …" although it appears to be provided. Solution: libraries declare Angular and common packages as `peerDependencies`, deep imports are forbidden, and the bundle is checked for duplicates. Renaming or narrowing the type of a token is a breaking change. Offer `provideX()` functions instead of bare tokens, so that the structure inside can be altered.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Page size', task: 'Create a token for the page size with default 20, and overwrite it for one page.', expected: 'Two tables show different numbers of rows.' },
    { level: 'intermediate', title: 'Testable clock', task: 'Put the current time behind a token, and test a greeting for morning and evening.', expected: 'The tests do not depend on the time of day.' },
    { level: 'advanced', title: 'Feature flags', task: 'Build flags with a typed interface, default, loading at the start and overwriting in tests.', expected: 'An unknown flag is a compile error.' },
  ],
  quiz: [
    { question: 'Are two tokens with the same description equal?', options: ['Yes', 'No', 'Only in the same file', 'Only with factory'], answer: 1, explanation: 'The object itself is the key.' },
    { question: 'Why can you not inject an interface?', options: ['Angular forbids it', 'It does not exist at run time', 'It is too large', 'It has no name'], answer: 1, explanation: 'A token represents it.' },
    { question: 'What does a token with a factory need in appConfig?', options: ['A provider', 'Nothing', 'multi: true', 'An import'], answer: 1, explanation: 'It provides itself in root, and can be overwritten.' },
  ],
  diagrams: ['angular-di'],
};
