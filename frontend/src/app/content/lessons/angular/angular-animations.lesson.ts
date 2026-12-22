import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'angular-animations',
  title: 'Angular Animations',
  level: 'advanced',
  minutes: 15,
  summary: 'Moving elements when appearing and disappearing: animate.enter and animate.leave with CSS, functions for libraries, reduced motion and the old package.',

  definition: [
    'Since Angular 20.2, `animate.enter` and `animate.leave` set CSS classes when an element is inserted or removed. With `animate.leave`, Angular waits until the animation is finished before removing it.',
    'The older package `@angular/animations` with `trigger`, `state` and `transition` is deprecated.',
  ],
  why: [
    'Movement explains what is happening: where an element comes from and where it disappears to. Too much of it distracts and can make people unwell.',
  ],
  internals: [
    'CSS can animate appearing with `@starting-style` itself. Disappearing needs help, because Angular would remove the element immediately.',
    'Both can be used with a text (`animate.enter="fade-in"`), as a binding (`[animate.enter]="cssClass()"`) or as an event with a function.',
    'In the function, `event.animationComplete()` must be called with `animate.leave`, otherwise the element stays until a time limit (4 seconds, `MAX_ANIMATION_TIMEOUT`).',
    'The classes are removed after the end of the animation.',
    'It also works in the `host` object of a component.',
    'Animate `transform` and `opacity`. Width, height and position cause recalculation of the layout.',
    '`prefers-reduced-motion` must be respected. `ANIMATIONS_DISABLED` switches them off, for example in tests.',
    'For changing pages, there is `withViewTransitions()` of the router.',
  ],
  syntax: [
    {
      title: 'Notation',
      level: 'beginner',
      language: 'html',
      code: `@if (open()) {
  <div class="panel" animate.enter="slide-in" animate.leave="slide-out">Content</div>
}

@if (open()) {
  <div [animate.enter]="enterClass()" (animate.leave)="fadeOut($event)">Content</div>
}`,
    },
  ],
  examples: [
    {
      title: 'Appearing and disappearing',
      level: 'beginner',
      language: 'typescript',
      filename: 'notice.ts',
      code: `import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-notice',
  template: \`
    <button type="button" [attr.aria-expanded]="open()" (click)="open.set(!open())">Details</button>
    @if (open()) { <p class="box" animate.enter="appear" animate.leave="disappear">Delivery in three days</p> }
  \`,
  styles: \`
    .appear { animation: fade 200ms ease-out; }
    .disappear { animation: fade 150ms ease-in reverse; }
    @keyframes fade { from { opacity: 0; transform: translateY(-0.5rem); } }
    @media (prefers-reduced-motion: reduce) { .appear, .disappear { animation: none; } }
  \`,
})
export class Notice { protected readonly open = signal(false); }`,
      output: `Click "Details":  the box gets the class "appear", fades in over 200 ms, then the class is removed
Click "Details":  the box gets the class "disappear", fades out over 150 ms, only then is it removed
With reduced motion: the box appears and disappears immediately`,
      steps: [
        'The same keyframes are used for both directions, once in reverse.',
        'Disappearing may be faster, since the user has already decided.',
        'Without an animation under `prefers-reduced-motion`, Angular recognises this and removes the element immediately.',
      ],
    },
    {
      title: 'List entries',
      level: 'intermediate',
      language: 'typescript',
      filename: 'todo-list.ts',
      code: `import { Component, signal } from '@angular/core';

interface Todo { readonly id: number; readonly text: string; }

@Component({
  selector: 'app-todo-list',
  template: \`
    <button type="button" (click)="add()">Add</button>
    <ul>
      @for (todo of todos(); track todo.id) {
        <li animate.enter="enter" animate.leave="leave" [style.--i]="$index">
          {{ todo.text }} <button type="button" (click)="remove(todo.id)" [attr.aria-label]="'Delete ' + todo.text">x</button>
        </li>
      }
    </ul>
  \`,
  styles: \`
    li { transition: opacity 200ms, transform 200ms; }
    .enter { opacity: 1; transform: none; transition-delay: calc(var(--i) * 30ms); }
    @starting-style { .enter { opacity: 0; transform: translateX(-1rem); } }
    .leave { opacity: 0; transform: translateX(1rem); }
    @media (prefers-reduced-motion: reduce) { li { transition: none; } }
  \`,
})
export class TodoList {
  private next = 3;
  protected readonly todos = signal<readonly Todo[]>([{ id: 1, text: 'Shop' }, { id: 2, text: 'Cook' }]);
  protected add(): void { const id = this.next++; this.todos.update((all) => [...all, { id, text: 'Task ' + id }]); }
  protected remove(id: number): void { this.todos.update((all) => all.filter((t) => t.id !== id)); }
}`,
      output: `At the start:   "Shop" and "Cook" slide in with an offset of 30 ms
Delete "Shop":  only this entry slides out, "Cook" remains`,
      steps: [
        '`track todo.id` is decisive. With `track $index`, Angular would remove the last entry instead of the deleted one, and the wrong one would be animated.',
        'With transitions, `@starting-style` states the initial value, because there is no previous one for a new element.',
        'A CSS variable creates the offset. With many entries, limit it, so that nobody has to wait.',
        'While an entry slides out, it still exists in the DOM. The delete button should not be clickable twice.',
      ],
    },
    {
      title: 'Functions, waiting and host',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { AnimationCallbackEvent, Component, signal } from '@angular/core';

/** Imitates an animation library that calls back when it is finished. */
const animate = (element: Element, name: string, ms: number, done: () => void): void => {
  console.log('start', name, element.textContent?.trim());
  setTimeout(() => { console.log('end', name); done(); }, ms);
};

@Component({
  selector: 'app-root',
  template: \`
    <button type="button" (click)="open.set(!open())">Toggle</button>
    @if (open()) { <p (animate.enter)="enter($event)" (animate.leave)="leave($event)">panel</p> }
  \`,
})
export class App {
  protected readonly open = signal(false);
  protected enter(event: AnimationCallbackEvent): void { animate(event.target, 'enter', 100, () => event.animationComplete()); }
  protected leave(event: AnimationCallbackEvent): void { animate(event.target, 'leave', 300, () => event.animationComplete()); }
}`,
      output: `[Toggle]
→ click "Toggle"
console: start enter panel
panel
→ wait 100 ms
console: end enter
→ click "Toggle"
console: start leave panel
→ wait 300 ms
console: end leave`,
      runnable: true,
      steps: [
        'With a function, you can use the Web Animations API (`element.animate(...)`) or a library such as GSAP.',
        '`animationComplete()` tells Angular that the element may be removed. If it is forgotten, it disappears only after four seconds.',
        'During the leaving animation, the element is still in the DOM. Tests must consider this or switch off animations.',
        'The function should check `matchMedia(\'(prefers-reduced-motion: reduce)\')` and in that case finish immediately.',
      ],
    },
  ],
  lineByLine: [
    { code: 'animate.enter="class"', note: 'Class when inserting, removed after the end.' },
    { code: 'animate.leave="class"', note: 'Class when removing. Angular waits for the end.' },
    { code: '(animate.leave)="fn($event)"', note: 'Own function, which reports the end with `animationComplete()`.' },
    { code: '@starting-style', note: 'Initial values for new elements in CSS.' },
  ],
  realWorld: [
    'Messages that slide in and disappear.',
    'Opening and closing areas, dialogs and menus.',
    'Page changes with View Transitions.',
  ],
  mistakes: [
    { mistake: 'Animating `height`, `top` or `width`.', fix: 'It jerks. Use `transform`, or `grid-template-rows` for unfolding.' },
    { mistake: 'Forgetting `animationComplete()`.', fix: 'The element stays visible for seconds.' },
    { mistake: 'Ignoring reduced motion.', fix: 'Can cause dizziness and nausea. Always add the media query.' },
    { mistake: 'Starting new projects with `@angular/animations`.', fix: 'Deprecated. Use CSS.' },
  ],
  bestPractices: [
    'Use movement to explain and not to decorate.',
    '100 to 300 ms are usually sufficient.',
    'CSS first, functions only for complex sequences.',
    'Never make operation dependent on the end of an animation.',
    'Convert old triggers step by step.',
  ],
  interview: [
    { level: 'beginner', question: 'How do you animate the appearance and disappearance of an element in Angular today?', answer: 'With `animate.enter` and `animate.leave` on the element. Angular sets the stated CSS classes when inserting and removing and waits with the removal until the animation has finished.' },
    { level: 'beginner', question: 'Why is animate.leave necessary, when CSS can animate?', answer: 'When the condition of `@if` becomes false, Angular would remove the element from the DOM immediately, and CSS would have nothing left to animate. `animate.leave` delays the removal until the animation or transition has ended.' },
    { level: 'intermediate', question: 'What has changed compared with @angular/animations?', answer: 'The old package described animations in TypeScript with triggers, states and transitions, was loaded in addition and calculated partly in JavaScript. It is deprecated. Today, normal CSS is used, which is faster, makes the bundle smaller and can be adopted from examples on the web. For complex sequences, any library can be connected through functions.' },
    { level: 'intermediate', question: 'Why should you animate transform and opacity?', answer: 'The browser can change both on the graphics card, without recalculating the layout and repainting. Width, height, margins and position force a recalculation for each frame and jerk on weak devices.' },
    { level: 'advanced', question: 'How do you migrate an application with 60 triggers from @angular/animations?', answer: 'Both ways may exist beside each other, but not in the same component. First take stock: which triggers are only for fading and sliding? These become CSS classes with `animate.enter` and `animate.leave`. States become classes or attributes with transitions, staggering becomes a CSS variable, and page changes become View Transitions. For the few complex sequences, use the Web Animations API with functions. Convert component by component, with visual tests and reduced motion. At the end, remove `provideAnimations` and the package, which makes the bundle noticeably smaller. Take the opportunity to delete superfluous animations.' },
    { level: 'scenario', question: 'An end-to-end test often fails because a deleted entry is still found. The list uses animate.leave. How do you solve it?', answer: 'The entry stays in the DOM until the end of the animation. Do not insert fixed waiting times. The best solution is for the test to wait for the condition, for example `await expect(row).toHaveCount(0)`, which repeats until it applies. Additionally, switch off animations in tests, with `reducedMotion: "reduce"` in Playwright, if the application respects it, or with the token `ANIMATIONS_DISABLED` in unit tests. At the same time, check the real problem behind it: can a user click on "Delete" a second time during the animation? This should be prevented.' },
    { level: 'production', question: 'Customers with a vestibular disorder complain about the new page transitions. How do you react?', answer: 'Take it seriously, since this is a health issue and concerns WCAG. Immediately ensure that all large movements are switched off under `prefers-reduced-motion: reduce`, including parallax, zooming and automatic sliders. Replace them by fading or by immediate changes. Offer a setting in the application as well, because not everyone knows the system setting. Check all movements that start by themselves and last longer than five seconds: they need a pause button. Add an automatic test with reduced motion, and include the topic in the design guidelines. Inform the customers about the correction.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Message', task: 'Build a message that slides in, disappears after five seconds and can be closed.', expected: 'With reduced motion, it appears without movement, and screen readers announce it.' },
    { level: 'intermediate', title: 'List', task: 'Animate adding, deleting and reordering in a list.', expected: 'The right entry is animated each time.' },
    { level: 'advanced', title: 'Conversion', task: 'Convert a component with `trigger` and two states to CSS.', expected: 'The behaviour is the same, and the package is no longer needed there.' },
  ],
  quiz: [
    { question: 'What does animate.leave do?', options: ['It sets a class when inserting', 'It delays the removal until the animation has ended', 'It hides the element with display: none', 'It reloads the page'], answer: 1, explanation: 'Otherwise there would be nothing left to animate.' },
    { question: 'What must a function for animate.leave call?', options: ['preventDefault()', 'detectChanges()', 'event.animationComplete()', 'remove()'], answer: 2, explanation: 'Otherwise the element stays until the time limit.' },
    { question: 'Which property can be animated smoothly?', options: ['height', 'top', 'width', 'transform'], answer: 3, explanation: 'It requires no new calculation of the layout.' },
  ],
  diagrams: [],
};
