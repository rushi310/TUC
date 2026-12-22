import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'custom-pipes',
  title: 'Custom Pipes',
  level: 'beginner',
  minutes: 20,
  summary: 'Writing your own pipes with transform(), using their memory of the last result, typing them well, and testing them without a page.',

  definition: [
    'Your own pipe is a class with `@Pipe({ name: "duration" })` and a method `transform`. In the template it is then called `{{ minutes | duration }}`.',
    '`transform` receives the value and the parameters and returns the result.',
  ],
  why: [
    'Every project has its own formats: durations, file sizes, shortened texts, names of states.',
    'As a pipe, such a rule exists once, can be read easily in the template and tested like a normal function.',
  ],
  internals: [
    'Angular creates one instance of a pure pipe for each place in the template. It remembers the last input and the last result.',
    'A pure pipe is called only if the value or a parameter has changed (`Object.is`).',
    'It is not a cache for all values: if the value alternates between A and B, it is calculated each time.',
    'Pipes can use `inject()`, for example for `LOCALE_ID` or a service with translations.',
    'A pure pipe that reads a signal inside `transform` is not automatically called again when the signal changes. Pass changing values as parameters.',
    'The name is written in camelCase and without a hyphen. The class ends by convention with `Pipe`.',
  ],
  syntax: [
    {
      title: 'A pipe with a parameter',
      level: 'beginner',
      language: 'typescript',
      code: `import { Component, Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'shorten' })                             // pure by default
export class ShortenPipe implements PipeTransform {
  transform(text: string, max = 20, end = '…'): string {
    return text.length <= max ? text : text.slice(0, max).trimEnd() + end;
  }
}

@Component({
  selector: 'app-demo',
  imports: [ShortenPipe],
  template: \`
    {{ title | shorten }}
    {{ title | shorten: 10 }}
    {{ title | shorten: 10 : ' (more)' }}
  \`,
})
export class Demo { protected readonly title = 'Modern layout with CSS Grid'; }`,
    },
  ],
  examples: [
    {
      title: 'Displaying a duration',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, Pipe, PipeTransform, signal } from '@angular/core';

@Pipe({ name: 'duration' })
export class DurationPipe implements PipeTransform {
  transform(minutes: number): string {
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    return [hours ? hours + ' h' : '', rest ? rest + ' min' : ''].filter(Boolean).join(' ') || '0 min';
  }
}

@Component({
  selector: 'app-root',
  imports: [DurationPipe],
  template: \`
    <p>Course: {{ minutes() | duration }}</p>
    <p>Break: {{ 45 | duration }}, wait: {{ 0 | duration }}</p>
    <button type="button" (click)="minutes.set(120)">Two hours</button>
  \`,
})
export class App { protected readonly minutes = signal(95); }`,
      output: `Course: 1 h 35 min
Break: 45 min, wait: 0 min
[Two hours]
→ click "Two hours"
Course: 2 h`,
      runnable: true,
      steps: [
        '`implements PipeTransform` ensures that `transform` exists.',
        'The value before `|` is the first parameter.',
        'Edge cases such as 0 and full hours are handled.',
        'If the signal changes, the pipe is called again.',
      ],
    },
    {
      title: 'Typed input, missing values and services',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, LOCALE_ID, Pipe, PipeTransform, inject, signal } from '@angular/core';

const UNITS = ['byte', 'kilobyte', 'megabyte', 'gigabyte'] as const;

@Pipe({ name: 'fileSize' })
export class FileSizePipe implements PipeTransform {
  private readonly locale = inject(LOCALE_ID);

  // Overloads: if null cannot come in, null does not come out
  transform(bytes: number): string;
  transform(bytes: number | null | undefined): string | null;
  transform(bytes: number | null | undefined): string | null {
    if (bytes == null) return null;
    const power = bytes < 1 ? 0 : Math.min(Math.floor(Math.log10(bytes) / 3), UNITS.length - 1);
    return new Intl.NumberFormat(this.locale, {
      style: 'unit', unit: UNITS[power], unitDisplay: 'short', maximumFractionDigits: 1,
    }).format(bytes / 1000 ** power);
  }
}

type Status = 'open' | 'paid' | 'failed';
const LABELS: Record<Status, string> = { open: 'Waiting', paid: 'Paid ✓', failed: 'Failed, please try again' };

@Pipe({ name: 'statusLabel' })
export class StatusLabelPipe implements PipeTransform {
  transform(status: Status): string { return LABELS[status]; }
}

@Component({
  selector: 'app-root',
  imports: [FileSizePipe, StatusLabelPipe],
  template: \`
    @for (size of [0, 999, 1500, 2500000]; track size) { <p>{{ size | fileSize }}</p> }
    <p>{{ (unknown() | fileSize) ?? 'size unknown' }}</p>
    <p>{{ status() | statusLabel }}</p>
    <button type="button" (click)="status.set('paid')">Pay</button>
  \`,
})
export class App {
  protected readonly unknown = signal<number | undefined>(undefined);
  protected readonly status = signal<Status>('open');
}`,
      output: `0 byte
999 byte
1.5 kB
2.5 MB
size unknown
Waiting
[Pay]
→ click "Pay"
Paid ✓`,
      runnable: true,
      steps: [
        'The language comes from Angular, so the pipe fits the rest of the application.',
        'With overloads, the compiler knows that the result is `null` only if the input may be missing.',
        '`StatusLabelPipe` accepts only the three states. A wrong text in the template is a compile error.',
        '`Record<Status, string>` demands a text for each state.',
        'Error handling: a pipe must never throw because of missing data, or the whole page breaks.',
      ],
    },
    {
      title: 'Memory, traps with signals, and tests',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, Pipe, PipeTransform, Service, inject, signal } from '@angular/core';

@Service()
export class Currency { readonly rate = signal(1); }

// Trap: the pure pipe does not notice that the rate has changed
@Pipe({ name: 'convertHidden' })
export class ConvertHiddenPipe implements PipeTransform {
  private readonly currency = inject(Currency);
  transform(amount: number): number { return amount * this.currency.rate(); }
}
// Right: everything that influences the result is a parameter
@Pipe({ name: 'convert' })
export class ConvertPipe implements PipeTransform {
  transform(amount: number, rate: number): number {
    console.log('convert', amount, rate);
    return amount * rate;
  }
}

@Component({
  selector: 'app-root',
  imports: [ConvertHiddenPipe, ConvertPipe],
  template: \`
    <p>hidden: {{ 100 | convertHidden }}</p>
    <p>parameter: {{ 100 | convert: currency.rate() }}</p>
    <p>{{ note() }}</p>
    <button type="button" (click)="note.set('changed')">Other change</button>
    <button type="button" (click)="currency.rate.set(2)">New rate</button>
    <button type="button" (click)="test()">Run tests</button>
  \`,
})
export class App {
  protected readonly currency = inject(Currency);
  protected readonly note = signal('unchanged');

  // A pipe without dependencies is tested like a function
  protected test(): void {
    const pipe = new ConvertPipe();
    for (const [amount, rate, expected] of [[100, 2, 200], [0, 5, 0]] as const) {
      console.log(pipe.transform(amount, rate) === expected ? 'ok' : 'wrong');
    }
  }
}`,
      output: `console: convert 100 1
hidden: 100
parameter: 100
unchanged
[Other change] [New rate] [Run tests]
→ click "Other change"
changed
→ click "New rate"
console: convert 100 2
parameter: 200
→ click "Run tests"
console: convert 100 2
console: ok
console: convert 0 5
console: ok`,
      runnable: true,
      steps: [
        'After "Other change", the template is checked, but `convert` does not run, since value and rate are the same.',
        'After "New rate", only the version with the parameter is right. The other still shows 100.',
        'So the rule is: a pure pipe depends only on its arguments.',
        'A pipe without `inject` needs no TestBed: create it and call `transform`. With `inject`, use `TestBed.runInInjectionContext`.',
      ],
    },
  ],
  lineByLine: [
    { code: "@Pipe({ name: 'duration' })", note: 'The name used in the template.' },
    { code: 'transform(minutes: number): string', note: 'Value in, text out.' },
    { code: "new DurationPipe().transform(95)", note: 'So it can be tested directly.' },
    { code: '100 | convert: currency.rate()', note: 'The changing value is passed as a parameter.' },
  ],
  realWorld: [
    'Typical own pipes: duration, file size, "3 minutes ago", masked account numbers, names of states.',
    'Translation libraries offer a pipe such as `{{ "cart.title" | translate }}`. It is impure, because the language may change.',
    'Relative times must be updated regularly. A component with a timer and signal is better suited than a pipe.',
  ],
  mistakes: [
    { mistake: 'Making a pipe impure because it "does not update".', fix: 'Pass the changing value as a parameter, or create new arrays.' },
    { mistake: 'HTTP requests in `transform`.', fix: 'Load data in a service or `resource`.' },
    { mistake: 'Returning HTML as text.', fix: 'It is displayed as text. Use a component.' },
    { mistake: 'No handling of `null`.', fix: 'Return `null`, as the built-in pipes do.' },
    { mistake: 'Writing the rule both in the pipe and in the code.', fix: 'Put it in a function that both use.' },
  ],
  bestPractices: [
    'Keep pipes pure, small and without side effects.',
    'Type input and output exactly.',
    'Use `Intl` instead of your own number and date formats.',
    'Test edge cases: 0, negative, empty, missing.',
    'For calculations that the class also needs, use `computed` instead.',
  ],
  interview: [
    { level: 'beginner', question: 'How do you create a custom pipe?', answer: 'A class with `@Pipe({ name: "duration" })` that implements `PipeTransform` and has a method `transform(value, …parameters)`. It returns the converted value. Enter it in `imports` of the component and use it with `{{ minutes | duration }}`. `ng generate pipe duration` creates the files.' },
    { level: 'beginner', question: 'How do you use a pipe inside a TypeScript class?', answer: 'Best put the rule in a normal function and call it in both the pipe and the class. If you need the pipe itself, such as `DatePipe`, you can create it with `inject`, after entering it in `providers`, or use functions such as `formatDate`. A pipe without dependencies can simply be created with `new`.' },
    { level: 'intermediate', question: 'Does a pure pipe cache all previous results?', answer: 'No. Each place in the template remembers only the last input and the last result. If the input stays the same, the stored result is used. If it changes to an earlier value, it is calculated again. For a list with many rows, each row has its own memory. If you need more, build a `Map` into the pipe or a service, and think of its size.' },
    { level: 'intermediate', question: 'Pipe, computed or method: which do you choose for a converted value in a template?', answer: 'A pipe for general formatting that is used in several templates, such as a duration. `computed` for a value that is derived from the state of this component and is perhaps also needed in the class. A method only for cheap things that depend on arguments of an event or a loop, since it runs at every check. In loops, a pure pipe has an advantage because it remembers the result per row.' },
    { level: 'advanced', question: 'What happens when a pure pipe reads a signal inside transform?', answer: 'The read takes place while the template is being evaluated, so the template becomes dependent on the signal and is checked again after a change. But the pipe itself compares only its arguments, finds nothing new and returns the stored result. The display stays old, although an update took place. So pass the value as a parameter. Impure would work but costs a call at each check.' },
    { level: 'scenario', question: 'A "time ago" pipe shows "1 minute ago" even after half an hour. How do you solve it?', answer: 'The date does not change, so the pure pipe does not run again. Impure would not help either, if nothing triggers a check. Create a signal with the current time that is renewed every minute in a service, and pass it as a parameter: `{{ date | timeAgo: clock.now() }}`. So one timer serves all places, and it can be stopped when the page is not visible. Add the exact date as a `title` or `<time datetime>`. With server rendering, pay attention to equal times to avoid differences in hydration.' },
    { level: 'production', question: 'How do you test pipes, and which cases do you consider?', answer: 'Simple ones directly: create an instance, call `transform`, and compare in a table of inputs and expected results. With dependencies, use the TestBed with fixed values, for example for language and time. Cases: normal, zero, negative, very large, empty, `null`, rounding limits and several languages. Fix the time zone in the test environment, or tests fail elsewhere. One test in a component is enough to check that the pipe is correctly entered. Do not test built-in pipes of Angular.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Initials', task: 'Write a pipe that makes "AR" from "Asha Rao".', expected: 'Single names, several spaces and empty texts work.' },
    { level: 'intermediate', title: 'Mask', task: 'Write a pipe that shows only the last four digits of a card number.', expected: 'The number of visible digits is a parameter. You explain why this is no protection of the data.' },
    { level: 'advanced', title: 'Relative time', task: 'Build "5 minutes ago" with `Intl.RelativeTimeFormat` and a central clock.', expected: 'All places update with one timer.' },
  ],
  quiz: [
    { question: 'Which method must a pipe have?', options: ['convert', 'transform', 'pipe', 'format'], answer: 1, explanation: 'The interface PipeTransform demands it.' },
    { question: 'How do you test a pipe without dependencies?', options: ['Only in the browser', 'new MyPipe().transform(value)', 'Not at all', 'Only with TestBed'], answer: 1, explanation: 'It is a simple class with a function.' },
    { question: 'What should a pure pipe depend on?', options: ['Global variables', 'Only on its arguments', 'The current time', 'Signals in services'], answer: 1, explanation: 'Otherwise it does not notice changes.' },
  ],
  diagrams: [],
};
