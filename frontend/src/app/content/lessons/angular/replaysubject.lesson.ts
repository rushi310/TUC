import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'replaysubject',
  title: 'ReplaySubject',
  level: 'intermediate',
  minutes: 15,
  summary: 'A Subject that repeats earlier values for new subscribers: the number of values, a time window, and typical uses.',

  definition: [
    'A `ReplaySubject` stores the last values and delivers them to each new subscriber first.',
    '`new ReplaySubject(3)` stores three, `new ReplaySubject(1)` only the last one.',
  ],
  why: [
    'Sometimes a receiver subscribes too late and nevertheless needs what happened before, such as the last messages of a chat.',
  ],
  internals: [
    'In contrast to the `BehaviorSubject`, there is no start value. Before the first `next()`, subscribers receive nothing.',
    'Without an argument, it stores everything. This can fill the memory.',
    'The second argument is a time window in milliseconds: older values are no longer delivered.',
    'After `complete()` or `error()`, new subscribers still receive the stored values and then the end. This also differs from the `BehaviorSubject`.',
    'The stored values are delivered synchronously when subscribing.',
    '`shareReplay` uses a `ReplaySubject` internally.',
  ],
  syntax: [
    {
      title: 'Options',
      level: 'beginner',
      language: 'typescript',
      code: `import { ReplaySubject } from 'rxjs';

const last = new ReplaySubject<string>(1);              // only the last value
const history = new ReplaySubject<string>(20);          // the last 20
const recent = new ReplaySubject<string>(100, 5000);    // at most 100, not older than 5 seconds
last.next('a');
history.next('a');
recent.next('a');`,
    },
  ],
  examples: [
    {
      title: 'Catching up on earlier values',
      level: 'beginner',
      language: 'typescript',
      filename: 'replay.ts',
      code: `import { BehaviorSubject, ReplaySubject } from 'rxjs';

const chat = new ReplaySubject<string>(2);
chat.next('Hello');
chat.next('How are you?');
chat.next('Fine');
chat.subscribe((m) => console.log('late guest:', m));
chat.next('Bye');

const empty = new ReplaySubject<number>(1);
empty.subscribe((n) => console.log('replay', n));                     // nothing yet
new BehaviorSubject(0).subscribe((n) => console.log('behavior', n));  // start value
empty.next(5);`,
      output: `late guest: How are you?
late guest: Fine
late guest: Bye
behavior 0
replay 5`,
      runnable: true,
      steps: [
        'The guest receives the last two messages and then all new ones.',
        '"Hello" no longer fits into the memory of two values.',
        'The `ReplaySubject(1)` waits until there is a real value. The `BehaviorSubject` always has one.',
      ],
    },
    {
      title: 'Waiting until a value exists',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, Service, inject, signal } from '@angular/core';
import { ReplaySubject, firstValueFrom } from 'rxjs';

interface User { readonly name: string; }

@Service()
export class Session {
  private readonly user = new ReplaySubject<User | null>(1);       // "unknown" sends nothing
  readonly user$ = this.user.asObservable();
  constructor() { setTimeout(() => this.user.next({ name: 'Asha' }), 200); }   // answer of the server
  signOut(): void { this.user.next(null); }
}

@Component({
  selector: 'app-root',
  template: \`<button type="button" (click)="check()">Check</button> <button type="button" (click)="session.signOut()">Sign out</button> <p>{{ text() }}</p>\`,
})
export class App {
  protected readonly session = inject(Session);
  protected readonly text = signal('-');
  protected async check(): Promise<void> {
    this.text.set('waiting');
    const user = await firstValueFrom(this.session.user$);         // waits for the first, later takes the last
    this.text.set(user ? 'welcome ' + user.name : 'please sign in');
  }
}`,
      output: `[Check] [Sign out]
-
→ click "Check"
waiting
→ wait 200 ms
welcome Asha
→ click "Sign out"
(no change)
→ click "Check"
please sign in`,
      runnable: true,
      steps: [
        'As long as the session is unknown, nothing is delivered. So nobody takes "not yet loaded" for "not signed in".',
        'Afterwards, each question immediately receives the last value.',
        'If the request fails, a value must also be sent, otherwise `check()` waits forever.',
      ],
    },
    {
      title: 'Time window, end and memory',
      level: 'advanced',
      language: 'typescript',
      filename: 'window.ts',
      code: `import { BehaviorSubject, ReplaySubject } from 'rxjs';

// Only values of the last 25 ms
const sensor = new ReplaySubject<string>(Infinity, 25);
['0 ms', '10 ms', '20 ms', '30 ms'].forEach((v, i) => setTimeout(() => sensor.next(v), i * 10));
setTimeout(() => {
  const seen: string[] = [];
  sensor.subscribe((v) => seen.push(v));
  console.log('at 40 ms:', seen.join(', '));
}, 40);

// Behaviour after the end
const replay = new ReplaySubject<number>(2);
const behavior = new BehaviorSubject(0);
for (const s of [replay, behavior]) { s.next(1); s.next(2); s.next(3); s.complete(); }
replay.subscribe({ next: (n) => console.log('replay', n), complete: () => console.log('replay end') });
behavior.subscribe({ next: (n) => console.log('behavior', n), complete: () => console.log('behavior end') });

// Without a limit, everything is kept
const unlimited = new ReplaySubject<number>();
for (let i = 0; i < 100_000; i++) unlimited.next(i);
let count = 0;
unlimited.subscribe(() => count++);
console.log('stored values:', count);`,
      output: `replay 2
replay 3
replay end
behavior end
stored values: 100000
at 40 ms: 20 ms, 30 ms`,
      runnable: true,
      steps: [
        'The time window removes values that are too old. At 40 ms, those up to 15 ms have expired.',
        'After the end, the `ReplaySubject` still delivers its memory. The `BehaviorSubject` reports only the end.',
        'Without a limit, 100,000 values stay in memory, and each new subscriber receives all of them at once.',
        'Therefore always state a size.',
      ],
    },
  ],
  lineByLine: [
    { code: 'new ReplaySubject<string>(2)', note: 'Remembers the last two values.' },
    { code: 'new ReplaySubject(100, 5000)', note: 'At most 100 values, not older than 5 seconds.' },
    { code: 'firstValueFrom(user$)', note: 'Waits for the first value, or immediately takes the stored one.' },
  ],
  realWorld: [
    'Chats show the last messages to new participants.',
    'Log windows show entries that were created before opening.',
    'Values that are loaded once, such as the session, with `ReplaySubject(1)`.',
  ],
  mistakes: [
    { mistake: '`new ReplaySubject()` without a size.', fix: 'The memory grows. Set a limit.' },
    { mistake: 'Using it as a state store with `getValue()`.', fix: 'This method does not exist. Use `BehaviorSubject` or a signal.' },
    { mistake: 'Expecting a value although none has been sent.', fix: 'The subscriber waits. Plan a time limit or an error path.' },
    { mistake: 'Repeating events such as "button clicked".', fix: 'Late subscribers would carry out old actions. Use `Subject`.' },
  ],
  bestPractices: [
    'Always limit the size, and the time if appropriate.',
    'Use `ReplaySubject(1)` if there is no sensible start value.',
    'Also send in the event of an error.',
    'Do not store personal data longer than necessary.',
    'Prefer a signal with an explicit "unknown" in new code.',
  ],
  interview: [
    { level: 'beginner', question: 'What distinguishes a ReplaySubject from a Subject?', answer: 'It stores a certain number of the last values and delivers them to each new subscriber before the new values. A `Subject` has no memory, so late subscribers miss everything that came before.' },
    { level: 'beginner', question: 'When do you take ReplaySubject(1) instead of BehaviorSubject?', answer: 'If there is no sensible start value and subscribers should wait until a real one exists, for example for the loaded session. The `BehaviorSubject` would immediately deliver `null`, which can be misunderstood. On the other hand, the `ReplaySubject` has no `value` for reading.' },
    { level: 'intermediate', question: 'What do the two parameters of the constructor mean?', answer: 'The first limits the number of the stored values, the second their age in milliseconds. `new ReplaySubject(50, 10000)` repeats at most 50 values from the last ten seconds. Without arguments, everything is kept.' },
    { level: 'intermediate', question: 'How do ReplaySubject and BehaviorSubject behave after complete()?', answer: 'A new subscriber of the `ReplaySubject` receives the stored values and then `complete`. With the `BehaviorSubject`, it receives only `complete`. This is important when a source ends after loading: with `BehaviorSubject`, late subscribers get no data.' },
    { level: 'advanced', question: 'Which risks does an unlimited ReplaySubject have in a long-running application?', answer: 'All sent values and everything they refer to stay in memory until the Subject itself disappears, and in a root service that is never. A late subscriber receives thousands of values synchronously, which blocks the interface. Old values may refer to data that has been deleted or belongs to another user after a change of login. Therefore limit the size and time, store small objects, and create a new Subject on logout.' },
    { level: 'scenario', question: 'A dialog should show the last five warnings, even those created before it was opened. After closing and opening, they are all displayed again as "new". How do you solve it?', answer: '`ReplaySubject(5)` delivers the stored ones to each new subscriber, which is right for showing them but not for "new". Reading is a state and not part of the stream. Better is a store with a signal: a list with id, time, text and a mark "read". The dialog reads the list and marks entries when displaying them. The number of unread ones is derived with `computed`. The memory is limited by shortening the list. For the pure stream of new warnings, for example for a sound, a simple `Subject` remains.' },
    { level: 'production', question: 'After a logout and a login with another user, the new user briefly sees messages of the previous one. What is the cause?', answer: 'A root service lives on when the user changes, and its `ReplaySubject` still contains the old messages, which the newly created component receives immediately. This is a data protection problem. On logout, all memories with user data must be emptied: create a new Subject, or better keep the state in a service that is bound to the session. Many applications completely reload the page after a logout, which reliably removes everything. Check other caches, `shareReplay`, and the storage of the browser. A test changes the user and looks for foreign data.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Chat history', task: 'Build a chat that shows new participants the last ten messages.', expected: 'With an eleventh message, the oldest is missing.' },
    { level: 'intermediate', title: 'Session', task: 'Write a session service with `ReplaySubject(1)`, with success, "not signed in" and an error.', expected: 'A guard waits and always receives an answer.' },
    { level: 'advanced', title: 'Comparison table', task: 'Write a program that compares Subject, BehaviorSubject, ReplaySubject and AsyncSubject before and after the end.', expected: 'The output proves every cell of your table.' },
  ],
  quiz: [
    { question: 'How many values does new ReplaySubject(3) deliver to a late subscriber after five sent values?', options: ['0', '1', '3', '5'], answer: 2, explanation: 'A ReplaySubject(3) buffers only the last three values and replays exactly those to a late subscriber.' },
    { question: 'What does a ReplaySubject not have?', options: ['next()', 'A start value', 'complete()', 'subscribe()'], answer: 1, explanation: 'Before the first `next()`, subscribers receive nothing.' },
    { question: 'What does new ReplaySubject() without arguments store?', options: ['Nothing', 'One value', '100 values', 'All values'], answer: 3, explanation: 'This can fill the memory, so set a limit.' },
  ],
  diagrams: [],
};
