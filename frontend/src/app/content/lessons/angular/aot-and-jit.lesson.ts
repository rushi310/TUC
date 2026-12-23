import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'aot-and-jit',
  title: 'AOT and JIT',
  level: 'advanced',
  minutes: 15,
  summary: 'Translating templates before delivery or in the browser: advantages of AOT, checking templates for type errors, and what the result looks like.',

  definition: [
    'AOT (ahead of time): the Angular compiler translates templates to JavaScript during the build. This has been the default since version 9.',
    'JIT (just in time): the translation takes place in the browser when the application starts.',
  ],
  why: [
    'With AOT, errors in templates appear during the build and not with the user. The application starts faster, and the compiler itself does not have to be delivered.',
  ],
  internals: [
    'Every template becomes a function with two parts: create (once) and update (with each check).',
    'The instructions, such as `ɵɵtext` or `ɵɵproperty`, belong to the rendering engine called Ivy. Unused instructions are removed when building.',
    '`strictTemplates` checks types in templates as strictly as in TypeScript. It is active in new projects.',
    'AOT requires that the metadata can be determined at build time: a template may not be composed at run time.',
    'JIT is still found in some test setups and for templates that arise only at run time. `@angular/compiler` is then loaded in the browser, which needs `unsafe-eval` in the content security policy.',
    'Libraries are published in a half-translated form ("partial") and completed in the build of the application.',
  ],
  syntax: [
    {
      title: 'From the template to the code',
      level: 'intermediate',
      language: 'javascript',
      code: `// template: <h1>Hello {{ name() }}</h1> @if (open()) { <button (click)="close()">Close</button> }
// Result of AOT, shortened. rf says whether creating (1) or updating (2) is being done
import * as i0 from '@angular/core';

function Hello_Conditional_2_Template(rf, ctx) {
  if (rf & 1) {
    const r = i0.ɵɵgetCurrentView();
    i0.ɵɵelementStart(0, 'button', 0);
    i0.ɵɵlistener('click', function () { i0.ɵɵrestoreView(r); return i0.ɵɵresetView(i0.ɵɵnextContext().close()); });
    i0.ɵɵtext(1, 'Close');
    i0.ɵɵelementEnd();
  }
}

export function Hello_Template(rf, ctx) {
  if (rf & 1) {
    i0.ɵɵelementStart(0, 'h1');
    i0.ɵɵtext(1);
    i0.ɵɵelementEnd();
    i0.ɵɵconditionalCreate(2, Hello_Conditional_2_Template, 2, 0, 'button');
  }
  if (rf & 2) {
    i0.ɵɵadvance();
    i0.ɵɵtextInterpolate1('Hello ', ctx.name());
    i0.ɵɵadvance();
    i0.ɵɵconditional(ctx.open() ? 2 : -1);
  }
}`,
    },
  ],
  examples: [
    {
      title: 'Errors found during the build',
      level: 'beginner',
      language: 'html',
      filename: 'app.html',
      code: `<!-- App has the fields: name = 'Asha' and text = '12'. app-price has the input value: number, which is required -->
<p>{{ nmae }}</p>
<app-price [value]="text" />
<app-price />
<app-unknown />`,
      output: `TS2339: Property 'nmae' does not exist on type 'App'.
TS2322: Type 'string' is not assignable to type 'number'.
NG8008: Required input 'value' from component Price must be specified.
NG8001: 'app-unknown' is not a known element`,
      steps: [
        'The compiler checks the template like ordinary code, because it creates a hidden TypeScript function from it.',
        'The typing error, the wrong type, the missing input and the unknown element each get their own message.',
        'With JIT, only some of these would appear at run time, and "nmae" would simply display nothing.',
      ],
    },
    {
      title: 'Types in the template',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, computed, signal } from '@angular/core';

type Result = { kind: 'error'; message: string } | { kind: 'ok'; items: readonly string[] };

@Component({
  selector: 'app-root',
  template: \`
    @let r = result();
    @if (r.kind === 'ok') {
      <p>{{ r.items.length }} items: {{ r.items.join(', ') }}</p>
    } @else {
      <p>{{ r.message.toUpperCase() }}</p>
    }
    <button type="button" (click)="failed.set(!failed())">Toggle</button>
  \`,
})
export class App {
  protected readonly failed = signal(false);
  protected readonly result = computed<Result>(() => (this.failed() ? { kind: 'error', message: 'no connection' } : { kind: 'ok', items: ['a', 'b'] }));
}`,
      output: `2 items: a, b
[Toggle]
→ click "Toggle"
NO CONNECTION`,
      runnable: true,
      steps: [
        'In the first block, the compiler knows that `items` exists, in the second that `message` does.',
        '`r.items` in the `@else` block would be a build error.',
        '`@let` stores the value, so that TypeScript can narrow the type. With `result().kind` and `result().items` as separate calls, this would not work.',
        'Avoid `$any(...)`, since it switches off the checking.',
      ],
    },
    {
      title: 'What AOT demands and prevents',
      level: 'advanced',
      language: 'typescript',
      filename: 'registry.ts',
      code: `import { Component, Type, inputBinding, signal, ViewContainerRef, inject } from '@angular/core';
import { NgComponentOutlet } from '@angular/common';

// Does not work with AOT: the template would only be known at run time
//   const html = await (await fetch('/api/template')).text();
//   @Component({ template: html }) class FromServer {}

@Component({ selector: 'app-text-block', template: \`<p>text</p>\` })
export class TextBlock {}

@Component({ selector: 'app-chart-block', template: \`<p>chart</p>\` })
export class ChartBlock {}

/** Instead: the server names a known block, and all blocks are translated in advance. */
const blocks: Readonly<Record<string, Type<unknown>>> = { text: TextBlock, chart: ChartBlock };

@Component({
  selector: 'app-page',
  imports: [NgComponentOutlet],
  template: \`@for (name of names(); track $index) { @if (blockFor(name); as block) { <ng-container *ngComponentOutlet="block" /> } @else { <p>unknown block</p> } }\`,
})
export class Page {
  protected readonly names = signal(['text', 'chart', 'script']);
  protected blockFor(name: string): Type<unknown> | null { return Object.hasOwn(blocks, name) ? blocks[name] : null; }
}

/** Programmatically, with a checked name. */
export class Factory {
  private readonly container = inject(ViewContainerRef);
  add(name: string, title: string): void {
    const type = Object.hasOwn(blocks, name) ? blocks[name] : undefined;
    if (type) this.container.createComponent(type, { bindings: [inputBinding('title', () => title)] });
  }
}`,
      output: `Displayed by app-page:
text
chart
unknown block`,
      steps: [
        'A template from the server would need the compiler in the browser and `unsafe-eval`, and it would be a way to inject code.',
        'Instead, the data contains only names. A fixed table decides which component belongs to them.',
        '`Object.hasOwn` prevents names such as `constructor` from being found.',
        'All blocks are translated, checked and optimised during the build.',
      ],
    },
  ],
  lineByLine: [
    { code: 'strictTemplates: true', note: 'Checks template types like TypeScript.' },
    { code: 'ɵɵproperty, ɵɵtext', note: 'Instructions of the rendering engine. Never call them yourself.' },
    { code: 'rf & 1 / rf & 2', note: 'Create and update part of a template function.' },
    { code: '@let r = result()', note: 'Stores a value so that types are narrowed.' },
  ],
  realWorld: [
    '`ng build` and `ng serve` both use AOT.',
    'A strict content security policy without `unsafe-eval` is only possible with AOT.',
    'Libraries are translated "partially", so that they fit several Angular versions.',
  ],
  mistakes: [
    { mistake: 'Switching off `strictTemplates` because of many messages.', fix: 'Errors move to production. Correct them step by step.' },
    { mistake: 'Using `$any()` to silence errors.', fix: 'Correct the type.' },
    { mistake: 'Generating templates at run time.', fix: 'Use a table of components.' },
    { mistake: 'Importing `@angular/compiler` in the application.', fix: 'It increases the bundle considerably. Only needed for JIT.' },
  ],
  bestPractices: [
    'Keep `strict` and `strictTemplates` active.',
    'Treat warnings of the extended diagnostics as errors.',
    'Run `ng build` in the pipeline, as tests do not check all templates.',
    'Never rely on the generated instructions.',
    'Avoid `unsafe-eval` in the content security policy.',
  ],
  interview: [
    { level: 'beginner', question: 'What do AOT and JIT stand for?', answer: 'Ahead of time: templates are translated during the build, so the browser receives finished JavaScript. Just in time: the translation takes place in the browser when starting. Angular has used AOT by default since version 9.' },
    { level: 'beginner', question: 'What are the advantages of AOT?', answer: 'Errors in templates are found during the build, the application starts faster, the bundle is smaller since the compiler is missing, unused parts can be removed, and a strict content security policy is possible because no code is generated at run time.' },
    { level: 'intermediate', question: 'What does strictTemplates check?', answer: 'The types in templates: whether properties exist, whether the types of inputs match, whether required inputs are set, the type of `$event`, and the result of pipes. Within `@if` blocks, union types are narrowed as in TypeScript.' },
    { level: 'intermediate', question: 'What is Ivy?', answer: 'The compiler and rendering engine of Angular since version 9. It translates each component on its own into a template function with instructions for creating and updating. This enables removing unused instructions, shorter build times and loading components individually.' },
    { level: 'advanced', question: 'Why can a template function be compared favourably with a virtual DOM?', answer: 'The compiler knows the static structure at build time. During an update, only the instructions for dynamic places run, each comparing one value with the last and changing a known DOM node. No new tree is created and compared in memory, so less garbage arises. With signals, even the function runs only if a value read in it has changed. The disadvantage is that each template generates code, so the bundle grows with the number of templates, which is mitigated by lazy loading.' },
    { level: 'scenario', question: 'A customer wants to maintain parts of pages in a CMS, including Angular components. A colleague suggests delivering templates and compiling them in the browser. What do you say?', answer: 'I advise against it: the compiler would be in the bundle, `unsafe-eval` would be needed, types and errors would not be checked, and whoever can write in the CMS could execute code in the browser of every user. Instead, the CMS delivers structured data: a list of blocks with a type and properties. The application has a table of allowed components and checks the properties at run time. Rich text is displayed as sanitised HTML. For real extensions by third parties, Web Components or an iframe with a sandbox are suitable.' },
    { level: 'production', question: 'After updating, the build reports 340 template errors that never appeared before. How do you proceed without blocking the project?', answer: 'Presumably strict checking has become active or stricter. Do not simply switch it off. Group the errors by code and cause: often a few shared components with imprecise input types are responsible for most. Correct these first. Wrong `null` handling points to real errors, which are worth checking individually. As a transition, individual options can be relaxed, such as `strictNullInputTypes`, with a ticket and a date, while new errors are prevented in the pipeline by a limit on the number. Report how many real errors were found, to justify the effort.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Reading the messages', task: 'Build five typical errors into a template and assign the messages of the build.', expected: 'You name the cause and correction for each code.' },
    { level: 'intermediate', title: 'Narrowing types', task: 'Display a result with four states without `$any()`.', expected: 'The build reports an error if a state is forgotten.' },
    { level: 'advanced', title: 'Block system', task: 'Build a page whose structure comes from data, with a fixed table of components.', expected: 'Unknown names lead to a hint and not to an error.' },
  ],
  quiz: [
    { question: 'When are templates translated with AOT?', options: ['On the first click', 'During the build', 'When starting in the browser', 'On the server for each request'], answer: 1, explanation: 'With ahead-of-time compilation, templates are compiled to JavaScript during the build, not in the browser.' },
    { question: 'What would JIT in the browser require?', options: ['A faster server', 'Zone.js', 'The compiler in the bundle and unsafe-eval', 'Server-side rendering'], answer: 2, explanation: 'Both are avoided with AOT.' },
    { question: 'What does NG8001 mean?', options: ['A type error', 'An unknown element in the template', 'A missing provider', 'A network error'], answer: 1, explanation: 'Usually the import in `imports` is missing.' },
  ],
  diagrams: [],
};
