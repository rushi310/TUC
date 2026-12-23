import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'legacy-application-maintenance',
  title: 'Legacy Application Maintenance',
  level: 'advanced',
  minutes: 20,
  summary: 'Working with older Angular code: reading modules, mixing old and new, changing safely, and controlling risks when updating.',

  definition: [
    'Legacy means: the application is in use and important, but was created with older techniques, and often knowledge, tests or documentation are missing.',
  ],
  why: [
    'In most jobs, you change existing code much more often than you start a new project.',
  ],
  internals: [
    'Reading NgModules: `declarations` (what belongs here), `imports` (what it needs), `exports` (what others may use), `providers` (services), `bootstrap` (start).',
    'A component in a module may use everything declared there or exported by imported modules. With standalone components, this is in `imports` of the component itself.',
    'Mixed: a module can import a standalone component. A standalone component can import a module.',
    'Providers in lazily loaded modules create their own instance. If a shared module with `providers` is imported in several places, this leads to duplicate services. `forRoot()` was the pattern against this.',
    'Before changing: characterisation tests that record the current behaviour, whether right or wrong.',
    'Strangler pattern: new parts grow beside the old ones and replace them step by step.',
    'Dead code: check with tools such as `knip` and with usage statistics whether something is still used.',
  ],
  syntax: [
    {
      title: 'Reading a module',
      level: 'beginner',
      language: 'typescript',
      code: `import { CommonModule } from '@angular/common';
import { Component, NgModule, Pipe, PipeTransform } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';

@Pipe({ name: 'euro', standalone: false })
export class EuroPipe implements PipeTransform { transform(value: number): string { return value.toFixed(2) + ' €'; } }

@Component({ selector: 'app-invoice', standalone: false, template: \`<p *ngIf="total > 0">{{ total | euro }}</p>\` })
export class InvoiceComponent { total = 40; }

@NgModule({
  declarations: [InvoiceComponent, EuroPipe],       // belongs to this module
  imports: [CommonModule, ReactiveFormsModule],     // brings *ngIf and forms for all declarations
  exports: [InvoiceComponent],                      // EuroPipe remains internal
})
export class InvoiceModule {}`,
    },
  ],
  examples: [
    {
      title: 'Old and new together',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { CommonModule } from '@angular/common';
import { Component, NgModule, input } from '@angular/core';

/** New: standalone with signals. */
@Component({ selector: 'app-badge', template: \`<span>[{{ text() }}]</span>\` })
export class Badge { readonly text = input.required<string>(); }

/** Old: belongs to a module but uses the new component. */
@Component({ selector: 'app-customer', standalone: false, template: \`<p *ngIf="name">{{ name }} <app-badge text="old module" /></p>\` })
export class CustomerComponent { name = 'Asha'; }

@NgModule({ declarations: [CustomerComponent], imports: [CommonModule, Badge], exports: [CustomerComponent] })
export class CustomerModule {}

/** New: imports the old module as a whole. */
@Component({ selector: 'app-root', imports: [CustomerModule, Badge], template: \`<app-customer /> <p><app-badge text="new page" /></p>\` })
export class App {}`,
      output: `Asha [old module]
[new page]`,
      runnable: true,
      steps: [
        'A standalone component is listed under `imports` in the module and not under `declarations`.',
        'A page written anew can continue to use old modules.',
        'Therefore you can convert from the bottom up, component by component, and the application works at all times.',
      ],
    },
    {
      title: 'Recording behaviour before changing it',
      level: 'intermediate',
      language: 'typescript',
      filename: 'shipping.ts',
      code: `/** Old, grown over years. Nobody is sure why every line exists. */
export function shippingOld(w: number, c: string, t: number, m?: boolean): number {
  let r = 0;
  if (c == 'IN') { if (w < 1) r = 5; else r = 5 + Math.ceil(w - 1) * 2; }
  else { r = 20; if (w > 10) r = r + 15; }
  if (t > 100 && c == 'IN') r = 0;
  if (m) r = r * 0.5;
  return r;
}

interface Parcel { readonly weight: number; readonly country: string; readonly total: number; readonly member?: boolean; }

export function shipping({ weight, country, total, member = false }: Parcel): number {
  const domestic = country === 'IN';
  if (domestic && total > 100) return 0;
  const base = domestic ? 5 + Math.max(0, Math.ceil(weight - 1)) * 2 : 20 + (weight > 10 ? 15 : 0);
  return member ? base / 2 : base;
}

// Compare both for many inputs, with limits included
const differences: string[] = [];
let checked = 0;
for (const weight of [0, 0.5, 0.99, 1, 1.01, 2, 9.99, 10, 10.01, 50])
  for (const country of ['IN', 'DE', 'in', ''])
    for (const total of [0, 99.99, 100, 100.01])
      for (const member of [undefined, false, true]) {
        checked++;
        const a = shippingOld(weight, country, total, member);
        const b = shipping({ weight, country, total, member });
        if (a !== b) differences.push(\`\${weight} \${country} \${total} \${member}: \${a} -> \${b}\`);
      }
console.log('checked', checked, 'differences', differences.length);
console.log(shipping({ weight: 2.5, country: 'IN', total: 50, member: true }));`,
      output: `checked 480 differences 0
4.5`,
      runnable: true,
      steps: [
        'The comparison proves that the rewritten function behaves the same for 480 combinations.',
        '"in" in lower case is treated as foreign. This is perhaps an error, but it must be clarified with the business and changed separately.',
        'Such comparisons can also run in production: calculate both, use the old result, and report differences.',
        'Only when the behaviour has been secured is the code changed.',
      ],
    },
    {
      title: 'Replacing a service behind a contract',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, Injectable, InjectionToken, Service, inject, signal } from '@angular/core';

/** What the pages really need. Derived from the uses and not from the old class. */
export interface CustomerSource { find(id: number): Promise<{ id: number; name: string } | null>; }
export const CUSTOMERS = new InjectionToken<CustomerSource>('CUSTOMERS');

/** Old: 2000 lines, callbacks, its own field names. */
@Injectable({ providedIn: 'root' })
export class LegacyDataService {
  getCust(id: string, cb: (err: string | null, d?: { KDNR: string; NAME1: string }) => void): void {
    setTimeout(() => (id === '7' ? cb(null, { KDNR: '7', NAME1: 'ASHA  ' }) : cb('NOT_FOUND')), 50);
  }
}

/** Adapter: the only place that still knows the old service. */
@Service()
export class LegacyCustomers implements CustomerSource {
  private readonly old = inject(LegacyDataService);
  find(id: number): Promise<{ id: number; name: string } | null> {
    return new Promise((resolve, reject) => this.old.getCust(String(id), (error, data) => {
      if (error === 'NOT_FOUND') resolve(null);
      else if (error || !data) reject(new Error(error ?? 'no data'));
      else resolve({ id: Number(data.KDNR), name: data.NAME1.trim() });
    }));
  }
}

@Component({
  selector: 'app-root',
  providers: [{ provide: CUSTOMERS, useExisting: LegacyCustomers }],       // later: useExisting: NewCustomers
  template: \`<button type="button" (click)="load(7)">Customer 7</button> <button type="button" (click)="load(8)">Customer 8</button> <p>{{ text() }}</p>\`,
})
export class App {
  private readonly customers = inject(CUSTOMERS);
  protected readonly text = signal('-');
  protected async load(id: number): Promise<void> { this.text.set((await this.customers.find(id))?.name ?? 'unknown customer'); }
}`,
      output: `[Customer 7] [Customer 8]
-
→ click "Customer 7"
ASHA
→ wait 50 ms
(no change)
→ click "Customer 8"
unknown customer
→ wait 50 ms
(no change)`,
      runnable: true,
      steps: [
        'The pages depend on a small contract with good names. The old service is hidden.',
        'The new implementation is developed in parallel and activated in one line, also step by step with a switch.',
        'The adapter translates callbacks, field names and error texts in one place.',
        'If no one uses the old service any more, it is deleted together with the adapter.',
      ],
    },
  ],
  lineByLine: [
    { code: 'standalone: false', note: 'Component belongs to a module.' },
    { code: 'imports: [CustomerModule]', note: 'Standalone component uses an old module.' },
    { code: 'useExisting: LegacyCustomers', note: 'Exchange of the implementation in one place.' },
    { code: 'characterisation test', note: 'Records the current behaviour before the change.' },
  ],
  realWorld: [
    'Insurance and bank applications with a life of ten years and more.',
    'Takeover of projects from other companies.',
    'Gradual replacement of AngularJS or old Angular modules.',
  ],
  mistakes: [
    { mistake: 'Rewriting everything from scratch.', fix: 'Takes longer than planned, and known rules are lost. Replace step by step.' },
    { mistake: 'Improving along the way while correcting an error.', fix: 'Nobody knows what had which effect. Two commits, or two pull requests.' },
    { mistake: 'Deleting code that "cannot be needed".', fix: 'Check the use first, for example with a log entry over some weeks.' },
    { mistake: 'A shared module with providers in lazy areas.', fix: 'Several instances. Provide services in root.' },
  ],
  bestPractices: [
    'Leave the code a little better than you found it.',
    'Before every change, have a test that secures the current behaviour.',
    'Small steps, frequent releases.',
    'Encapsulate old parts behind a contract.',
    'Record findings where others look for them.',
  ],
  interview: [
    { level: 'beginner', question: 'What do declarations, imports, exports and providers of an NgModule mean?', answer: '`declarations` lists the components, directives and pipes that belong to the module. `imports` brings in other modules or standalone components whose exports are used. `exports` states what is available to other modules. `providers` registers services.' },
    { level: 'beginner', question: 'Can standalone components and NgModules be used together?', answer: 'Yes, in both directions. A module lists a standalone component in `imports`, and a standalone component can import a module. This makes it possible to convert an application gradually while it remains functional at all times.' },
    { level: 'intermediate', question: 'What is a characterisation test?', answer: 'A test that records what the existing code does now, even if it might be wrong. Before rebuilding, it creates a safety net: if it fails afterwards, the behaviour has changed. Errors discovered are corrected separately and deliberately.' },
    { level: 'intermediate', question: 'What is the strangler pattern?', answer: 'A system is replaced step by step: new functions arise beside the old system, and parts are redirected until nothing of the old one is left. In Angular, this can be done by route: new pages are standalone with signals, while the old ones remain. Every step is released, so the benefit arises early, and the risk is small.' },
    { level: 'advanced', question: 'Why do complete rewrites often fail, and when are they nevertheless right?', answer: 'The old application contains many rules that are not documented and are noticed only when they are missing. During the rewrite, the old one must be developed further, so the goal moves. For a long time, there is no benefit, and at the end, there is a risky changeover. They can be right if the technology can no longer be operated, the application is small, or the business process changes fundamentally anyway. Then divide it into sections that go live on their own, take over data in parallel, and compare the results. In most cases, gradual replacement is better because it can be stopped at any time and has nevertheless brought benefit.' },
    { level: 'scenario', question: 'You are to correct an error in a component with 3000 lines without tests. How do you proceed?', answer: 'First reproduce the error and find the place, with the debugger and the history of the file, which often explains why a line exists. Write a test that shows the error, if necessary through the DOM of the whole component or with a browser test. If the logic is tangled, pull out only the affected calculation into a function and secure it with comparisons. Make the smallest possible correction, and test the neighbouring cases. Extract it in a commit of its own, without further improvements. Note what you have learned about the component, and suggest larger improvements separately. Watch the area after the release.' },
    { level: 'production', question: 'A service exists several times in an older application: after signing in, some pages show the user, others do not. Explain the cause and the correction.', answer: 'Probably a shared module lists the service in `providers` and is imported in several lazily loaded modules. Each lazy module has its own injector, so a separate instance arises with its own state. Check it with a log in the constructor or the injector tree in Angular DevTools. Correction: provide the service in root and remove it from all `providers`. Before that, look for places that rely on a separate instance, perhaps unintentionally. Search for further services in the same module, secure it with a test that loads two lazy routes and compares the instance, and prohibit `providers` in shared modules.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Module map', task: 'Draw a map of the modules of an older project with their dependencies and services.', expected: 'You find at least one superfluous or circular dependency.' },
    { level: 'intermediate', title: 'Securing and rebuilding', task: 'Take an untested function, record its behaviour with at least 100 combinations, and rewrite it.', expected: 'There is no difference, or each one is justified.' },
    { level: 'advanced', title: 'Replacement', task: 'Encapsulate an old service behind a contract and write a second implementation.', expected: 'The change takes place in one line, and the pages remain unchanged.' },
  ],
  quiz: [
    { question: 'Where does a standalone component belong in an NgModule?', options: ['In declarations', 'In imports', 'In providers', 'In bootstrap'], answer: 1, explanation: 'Only non-standalone ones are declared.' },
    { question: 'What comes first when rebuilding code without tests?', options: ['Deleting', 'Better names', 'Securing the current behaviour with tests', 'An update'], answer: 2, explanation: 'Otherwise you do not notice if something changes.' },
    { question: 'What can providers in a shared module lead to?', options: ['Faster loading', 'Several instances of a service', 'A syntax error', 'Less memory'], answer: 1, explanation: 'Each lazily loaded module has its own injector.' },
  ],
  diagrams: [],
};
