import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'dynamic-components',
  title: 'Dynamic Components',
  level: 'intermediate',
  minutes: 30,
  summary: 'Deciding only at run time which component is created: NgComponentOutlet in templates, ViewContainerRef and createComponent in code, with typed inputs and outputs.',

  definition: [
    'A component is created dynamically if its class is not in the template but is determined at run time.',
    'In a template you use `NgComponentOutlet`. In code you use `ViewContainerRef.createComponent` or the function `createComponent`.',
  ],
  why: [
    'A dashboard displays widgets that the user has chosen. A dialog is opened from a service. A plugin brings its own component.',
    'If only two or three known components are involved, `@switch` is simpler and fully checked.',
  ],
  internals: [
    'The result of `createComponent` is a `ComponentRef` with `instance`, `setInput`, `location`, `hostView` and `destroy`.',
    '`setInput("name", value)` sets inputs so that Angular notices the change. Do not assign `instance.name`.',
    'With `inputBinding`, `outputBinding` and `twoWayBinding`, you connect signals and functions directly when creating.',
    'A component created through a `ViewContainerRef` is destroyed together with it. With the free function `createComponent`, you have to do this yourself and attach its view with `ApplicationRef.attachView`.',
    'The injector decides which services the component receives. With `Injector.create`, you give it data, as dialogs do.',
    'The class can be loaded with `import()`, so its code is in a chunk of its own.',
  ],
  syntax: [
    {
      title: 'In the template and in code',
      level: 'beginner',
      language: 'typescript',
      code: `import { NgComponentOutlet } from '@angular/common';
import { Component, ComponentRef, Type, ViewContainerRef, input, inputBinding, output, outputBinding, signal, viewChild } from '@angular/core';

@Component({ selector: 'app-hello', template: 'Hello {{ name() }}' })
export class Hello {
  readonly name = input.required<string>();
  readonly closed = output<void>();
}

@Component({
  selector: 'app-demo',
  imports: [NgComponentOutlet],
  template: \`
    <!-- declarative -->
    <ng-container [ngComponentOutlet]="type()" [ngComponentOutletInputs]="{ name: name() }" />

    <!-- a place for code -->
    <ng-container #slot />
  \`,
})
export class Demo {
  protected readonly type = signal<Type<unknown>>(Hello);
  protected readonly name = signal('Asha');
  private readonly slot = viewChild.required('slot', { read: ViewContainerRef });

  protected open(): void {
    const ref: ComponentRef<Hello> = this.slot().createComponent(Hello, {
      bindings: [
        inputBinding('name', this.name),                    // stays connected to the signal
        outputBinding('closed', () => ref.destroy()),
      ],
    });
  }
}`,
    },
  ],
  examples: [
    {
      title: 'A dashboard with selectable widgets',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { NgComponentOutlet } from '@angular/common';
import { Component, Type, input, signal } from '@angular/core';

@Component({ selector: 'app-clock', template: \`<p>Clock ({{ zone() }})</p>\` })
export class Clock { readonly zone = input('UTC'); }

@Component({ selector: 'app-weather', template: \`<p>Weather in {{ city() }}</p>\` })
export class Weather { readonly city = input.required<string>(); }

interface Widget { readonly id: number; readonly type: Type<unknown>; readonly inputs: Record<string, unknown>; }

@Component({
  selector: 'app-root',
  imports: [NgComponentOutlet],
  template: \`
    @for (w of widgets(); track w.id) {
      <ng-container [ngComponentOutlet]="w.type" [ngComponentOutletInputs]="w.inputs" />
    }
    <button type="button" (click)="addWeather()">Add weather</button>
  \`,
})
export class App {
  protected readonly widgets = signal<readonly Widget[]>([{ id: 1, type: Clock, inputs: { zone: 'Asia/Kolkata' } }]);
  protected addWeather(): void {
    this.widgets.update((w) => [...w, { id: w.length + 1, type: Weather, inputs: { city: 'Pune' } }]);
  }
}`,
      output: `Clock (Asia/Kolkata)
[Add weather]
→ click "Add weather"
Weather in Pune`,
      runnable: true,
      steps: [
        'A component class is a normal value that can be stored in a list.',
        '`NgComponentOutlet` creates the component and passes the inputs on.',
        'New widgets appear as soon as the list changes.',
        'Disadvantage: the inputs are `unknown`. The compiler does not notice if `city` is missing.',
      ],
    },
    {
      title: 'Creating in code, with connected signals',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, ComponentRef, ViewContainerRef, input, inputBinding, model, output, outputBinding, signal, twoWayBinding, viewChild } from '@angular/core';

@Component({
  selector: 'app-editor',
  template: \`
    <p>{{ title() }}: {{ text() }}</p>
    <button type="button" (click)="text.set(text() + '!')">Emphasise</button>
    <button type="button" (click)="closed.emit('by user')">Close</button>
  \`,
})
export class Editor {
  readonly title = input.required<string>();
  readonly text = model('');
  readonly closed = output<string>();
  ngOnDestroy(): void { console.log('editor destroyed'); }
}

@Component({
  selector: 'app-root',
  template: \`
    <button type="button" (click)="open()">Open</button>
    <button type="button" (click)="title.set('New title')">Rename</button>
    <p>text in App: {{ text() }}</p>
    <ng-container #slot />
  \`,
})
export class App {
  private readonly slot = viewChild.required('slot', { read: ViewContainerRef });
  protected readonly title = signal('Draft');
  protected readonly text = signal('Hello');
  private editor?: ComponentRef<Editor>;

  protected open(): void {
    this.editor?.destroy();
    const ref = this.slot().createComponent(Editor, {
      bindings: [
        inputBinding('title', this.title),
        twoWayBinding('text', this.text),
        outputBinding<string>('closed', (reason) => { console.log('closed', reason); ref.destroy(); }),
      ],
    });
    this.editor = ref;
  }
}`,
      output: `[Open] [Rename]
text in App: Hello
→ click "Open"
Draft: Hello
[Emphasise] [Close]
→ click "Emphasise"
text in App: Hello!
Draft: Hello!
→ click "Rename"
New title: Hello!
→ click "Close"
console: closed by user
console: editor destroyed`,
      runnable: true,
      steps: [
        '`#slot` with `read: ViewContainerRef` is the place. New elements appear directly behind it.',
        '`inputBinding` takes a signal. If it changes, the component updates itself.',
        '`twoWayBinding` corresponds to `[(text)]`.',
        '`outputBinding` needs no unsubscribing, because it ends with the component.',
        'Formerly one had to call `setInput` after each change and subscribe to outputs by hand.',
      ],
    },
    {
      title: 'A dialog service with lazy loading and a result',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationRef, Component, EnvironmentInjector, InjectionToken, Injector, Service, Type, createComponent, inject, signal } from '@angular/core';

export const DIALOG_DATA = new InjectionToken<unknown>('DIALOG_DATA');
export class DialogRef<R> {
  private resolve!: (result: R | undefined) => void;
  readonly result = new Promise<R | undefined>((r) => (this.resolve = r));
  close(result?: R): void { this.resolve(result); }
}

@Service()
export class DialogService {
  private readonly app = inject(ApplicationRef);
  private readonly environmentInjector = inject(EnvironmentInjector);

  async open<R>(load: () => Promise<Type<unknown>>, data: unknown): Promise<R | undefined> {
    const type = await load();                                        // the code comes only now
    const before = document.activeElement as HTMLElement | null;
    const ref = new DialogRef<R>();
    const elementInjector = Injector.create({
      providers: [{ provide: DialogRef, useValue: ref }, { provide: DIALOG_DATA, useValue: data }],
      parent: this.environmentInjector,
    });
    const component = createComponent(type, { environmentInjector: this.environmentInjector, elementInjector });
    this.app.attachView(component.hostView);                          // takes part in updating
    document.querySelector('app-root')!.append(component.location.nativeElement);

    const result = await ref.result;
    component.destroy();                                              // also detaches the view
    before?.focus();
    return result;
  }
}

@Component({
  selector: 'app-confirm',
  host: { role: 'alertdialog', 'aria-modal': 'true', '[attr.aria-label]': 'data.question' },
  template: \`
    <p>{{ data.question }}</p>
    <button type="button" (click)="ref.close(true)">Yes</button> <button type="button" (click)="ref.close()">No</button>
  \`,
})
export class Confirm {
  protected readonly data = inject(DIALOG_DATA) as { question: string };
  protected readonly ref = inject<DialogRef<boolean>>(DialogRef);
}

@Component({
  selector: 'app-root',
  template: \`<button type="button" (click)="remove()">Delete</button> <p>{{ status() }}</p>\`,
})
export class App {
  private readonly dialogs = inject(DialogService);
  protected readonly status = signal('3 files');

  protected async remove(): Promise<void> {
    // In a project: () => import('./confirm').then((m) => m.Confirm)
    const yes = await this.dialogs.open<boolean>(async () => Confirm, { question: 'Delete all?' });
    this.status.set(yes ? 'deleted' : 'kept');
  }
}`,
      output: `[Delete]
3 files
→ click "Delete"
Delete all?
[Yes] [No]
→ click "No"
kept
→ click "Delete"
Delete all?
[Yes] [No]
→ click "Yes"
deleted`,
      runnable: true,
      steps: [
        'The service creates the component without a place in any template.',
        'Data and reference come through an own injector. This is how Angular Material does it too (`MAT_DIALOG_DATA`).',
        '`attachView` is necessary so that Angular updates the component. `destroy` removes it.',
        'The caller waits with `await` for the result, as in a normal function.',
        'The example shows the principle. Keeping the focus inside, Escape and the background are missing. In projects use the `Dialog` of the CDK or a native `<dialog>`.',
      ],
    },
  ],
  lineByLine: [
    { code: '[ngComponentOutlet]="w.type"', note: 'The class of the component as a value.' },
    { code: "viewChild.required('slot', { read: ViewContainerRef })", note: 'The place at which to insert.' },
    { code: "inputBinding('title', this.title)", note: 'A signal as an input, permanently connected.' },
    { code: 'this.app.attachView(component.hostView)', note: 'Only necessary with the free function `createComponent`.' },
  ],
  realWorld: [
    'Dialogs, snack bars and overlays of component libraries.',
    'Dashboards, form generators and pages from a content management system, where the server supplies the kind of each block.',
    'The router also creates pages dynamically, behind `<router-outlet>`.',
  ],
  mistakes: [
    { mistake: 'Assigning `ref.instance.name = …`.', fix: 'With signal inputs, this destroys the input. Use `setInput` or `inputBinding`.' },
    { mistake: 'Never destroying created components.', fix: 'Call `destroy()`, or use a `ViewContainerRef` that does it.' },
    { mistake: 'Using names from the server directly as a class.', fix: 'Use a table of permitted components, with a replacement for unknown ones.' },
    { mistake: '`ComponentFactoryResolver` from old tutorials.', fix: 'It is obsolete. Pass the class directly.' },
    { mistake: 'Dynamic creation although the choice is fixed.', fix: 'Use `@switch` or `@defer`. Types are then checked.' },
  ],
  bestPractices: [
    'Prefer `NgComponentOutlet` to code.',
    'Describe widgets as a union, so that type and inputs fit together.',
    'Load rarely needed components with `import()`.',
    'For overlays, use the CDK.',
    'Think of the focus when opening and closing.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a dynamic component, and when do you need one?', answer: 'A component whose class is determined only at run time and is not written in the template. You need this for dashboards with selectable widgets, for dialogs that a service opens, or for content whose kind the server determines. If only a few known possibilities exist, `@switch` is simpler and is checked by the compiler.' },
    { level: 'beginner', question: 'What does NgComponentOutlet do?', answer: 'It creates the component whose class you pass at this place in the template: `<ng-container [ngComponentOutlet]="type()" />`. With `ngComponentOutletInputs` you set its inputs. If the class changes, the old component is destroyed and the new one created. An own injector can also be passed.' },
    { level: 'intermediate', question: 'How do you set inputs and listen to outputs of a component created with createComponent?', answer: 'Best when creating with `bindings`: `inputBinding("title", signal)`, `outputBinding("closed", handler)` and `twoWayBinding("text", signal)`. They remain connected and end with the component. Alternatively, call `ref.setInput("title", value)` after each change and subscribe to outputs on `ref.instance`. Direct assignment to the instance bypasses Angular.' },
    { level: 'intermediate', question: 'What is a ViewContainerRef?', answer: 'A place in a view at which further views can be inserted, removed and moved: components with `createComponent` and templates with `createEmbeddedView`. You receive it with `viewChild` and `{ read: ViewContainerRef }`, or in a directive with `inject`. New content appears as a sibling behind the element of the place, not in it. If the surrounding view is destroyed, its content is destroyed as well.' },
    { level: 'advanced', question: 'What is the difference between ViewContainerRef.createComponent and the standalone createComponent function?', answer: 'The method inserts the component into the tree of Angular: place in the DOM, change detection, parent injector and destruction follow automatically. The free function only creates it. You must pass the `environmentInjector`, optionally a `hostElement`, insert the element yourself, connect the view with `ApplicationRef.attachView` and destroy it later. This is suitable for overlays directly in `body`, for Angular components in a foreign page or for tests. Both accept `bindings` and `directives`, which apply host directives at run time.' },
    { level: 'scenario', question: 'The server sends a page as JSON blocks: hero, text, gallery. How do you render it safely and type-safely?', answer: 'Describe the blocks as a discriminated union and check the JSON at the boundary with a schema. A table assigns to each `kind` a function that loads the component, so the server can never choose an arbitrary class. Unknown kinds show nothing and are reported, so that old clients survive new blocks. With few kinds, use `@switch` with `@case` and `@defer`, which checks all inputs. HTML from blocks goes only through `[innerHTML]` with sanitising. With server rendering, the blocks must be loaded before rendering.' },
    { level: 'production', question: 'What has to be considered when building your own overlay or modal system, and would you do it?', answer: 'Mostly not, because the CDK solves it: position at the edge, scrolling, layers, focus trap, return of the focus, Escape, announcement by screen readers, and cleaning up when navigating. If you do it yourself, use `<dialog>` or the popover attribute, with which the browser takes over layers and focus. Also think of several dialogs at the same time, unsaved data, loading errors of the lazy code and tests with axe. Wrap the library in a small service, so that the application depends only on your interface.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Switch widgets', task: 'Display one of three components according to a selection field with `NgComponentOutlet`.', expected: 'Then build the same with `@switch`, and name the advantages of both.' },
    { level: 'intermediate', title: 'Toasts', task: 'Build a service that displays messages that disappear after 3 seconds.', expected: 'Destroyed components do not remain, and screen readers announce the text.' },
    { level: 'advanced', title: 'Pages from JSON', task: 'Render blocks from JSON with a typed table and lazy loading.', expected: 'An unknown block does not break the page.' },
  ],
  quiz: [
    { question: 'How do you change an input of a ComponentRef later?', options: ['ref.instance.x = 1', "ref.setInput('x', 1)", 'ref.x = 1', 'ref.emit(1)'], answer: 1, explanation: 'Or connect a signal with inputBinding.' },
    { question: 'Where does content of a ViewContainerRef appear?', options: ['Within the element', 'As a sibling behind the place', 'At the end of body', 'Before the app'], answer: 1, explanation: 'This is why ng-container is usually used as a place.' },
    { question: 'Two known components alternate. What is simplest?', options: ['createComponent', '@if or @switch', 'ComponentFactoryResolver', 'innerHTML'], answer: 1, explanation: 'And the compiler checks their inputs.' },
  ],
  diagrams: [],
};
