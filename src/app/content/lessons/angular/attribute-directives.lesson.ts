import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'attribute-directives',
  title: 'Attribute Directives',
  level: 'beginner',
  minutes: 20,
  summary: 'Changing the look and behaviour of existing elements: class and style bindings instead of ngClass and ngStyle, and the useful built-in directives.',

  definition: [
    'An attribute directive is written like an attribute on an element and changes its appearance or behaviour, without adding or removing it.',
    'For classes and styles you need none today: `[class]` and `[style]` are built into the template language.',
  ],
  why: [
    'In existing code you will often see `ngClass` and `ngStyle`, and should know how to replace them.',
    'Built-in directives such as `NgOptimizedImage` and `RouterLink` solve tasks that are easily done wrongly by hand.',
  ],
  internals: [
    '`[class.name]` switches one class. `[class]` accepts a text, a list or an object with conditions.',
    '`[style.width.px]` sets one style with a unit. `[style]` accepts a text or an object.',
    '`NgClass` and `NgStyle` do the same as directives. They have to be imported, cost additional time, and understand a few special cases, such as several classes in one key.',
    '`NgOptimizedImage` takes `ngSrc` instead of `src`, demands width and height, loads images lazily and important ones first.',
    'Directives can read and change the same element as bindings. Template bindings have priority over `host` bindings of a directive.',
    'Classes set through bindings and fixed classes are combined.',
  ],
  syntax: [
    {
      title: 'Bindings and their old counterparts',
      level: 'beginner',
      language: 'typescript',
      code: `import { NgClass, NgOptimizedImage, NgStyle } from '@angular/common';
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-demo',
  imports: [NgClass, NgStyle, NgOptimizedImage],
  template: \`
    <!-- today -->
    <p [class.active]="active()" [style.font-size.px]="size()">Text</p>
    <p [class]="{ active: active(), big: size() > 20 }">Text</p>
    <p [style]="{ color: 'teal', 'font-size.px': size() }">Text</p>

    <!-- before -->
    <p [ngClass]="{ active: active(), big: size() > 20 }">Text</p>
    <p [ngStyle]="{ color: 'teal', 'font-size.px': size() }">Text</p>

    <!-- a built-in directive for images -->
    <img ngSrc="/course.jpg" width="400" height="300" alt="Course" priority />
  \`,
})
export class Demo {
  protected readonly active = signal(true);
  protected readonly size = signal(16);
}`,
    },
  ],
  examples: [
    {
      title: 'Classes that follow the state',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, computed, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  styles: \`.low { color: red; } .ok { color: green; }\`,
  template: \`
    <p id="stock" class="badge" [class.low]="low()" [class.ok]="!low()">Stock: {{ stock() }}</p>
    <button type="button" (click)="sell()">Sell</button>
  \`,
})
export class App {
  protected readonly stock = signal(5);
  protected readonly low = computed(() => this.stock() < 5);

  protected sell(): void {
    const badge = document.getElementById('stock')!;
    console.log('before:', badge.className);
    this.stock.update((n) => n - 1);
    setTimeout(() => console.log('after:', badge.className));
  }
}`,
      output: `Stock: 5
[Sell]
→ click "Sell"
console: before: badge ok
console: after: badge low
Stock: 4`,
      runnable: true,
      steps: [
        'Each `[class.…]` switches exactly one class.',
        'The fixed class `badge` is always kept.',
        'The condition is in a `computed` with a name, so the template reads easily.',
        'Colour alone is not enough as information. Here the number also says it.',
      ],
    },
    {
      title: 'Replacing ngClass and ngStyle',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { NgClass, NgStyle } from '@angular/common';
import { Component, computed, signal } from '@angular/core';

type Tone = 'info' | 'error';

@Component({
  selector: 'app-root',
  imports: [NgClass, NgStyle],
  template: \`
    <p class="old" [ngClass]="['alert', 'alert-' + tone()]" [ngStyle]="{ 'border-width.px': width() }">old</p>
    <p class="new" [class]="['alert', 'alert-' + tone()]" [style.border-width.px]="width()">new</p>
    <p class="table" [class]="classes()" [style.--accent]="tone() === 'error' ? 'red' : 'blue'">with a table</p>
    <button type="button" (click)="tone.set('error')">Error</button>
    <button type="button" (click)="inspect()">Inspect</button>
  \`,
})
export class App {
  private static readonly TONES: Record<Tone, string> = { info: 'bg-blue text-dark', error: 'bg-red text-light' };

  protected readonly tone = signal<Tone>('info');
  protected readonly width = signal(2);
  protected readonly classes = computed(() => App.TONES[this.tone()]);

  protected inspect(): void {
    for (const p of document.querySelectorAll('p')) {
      console.log([...p.classList].sort().join(' '), '|', p.style.borderWidth || p.style.getPropertyValue('--accent'));
    }
  }
}`,
      output: `old
new
with a table
[Error] [Inspect]
→ click "Inspect"
console: alert alert-info old | 2px
console: alert alert-info new | 2px
console: bg-blue table text-dark | blue
→ click "Error"
(no change)
→ click "Inspect"
console: alert alert-error old | 2px
console: alert alert-error new | 2px
console: bg-red table text-light | red`,
      runnable: true,
      steps: [
        'Old and new notation give the same result.',
        '`[class]` and `[style…]` need no import.',
        'If there are several variants, a table from variant to classes is clearer than conditions in the template.',
        'Complete class names in the table are also found by tools such as Tailwind, in contrast to composed ones.',
        'A CSS variable passes a value on, and the stylesheet decides how it is used.',
      ],
    },
    {
      title: 'Built-in directives that do more than styling',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { NgOptimizedImage, IMAGE_LOADER, ImageLoaderConfig } from '@angular/common';
import { ApplicationConfig, Component } from '@angular/core';
import { RouterLink, RouterLinkActive, provideRouter, withHashLocation } from '@angular/router';

@Component({ selector: 'app-page', template: '' })
export class Page {}

@Component({
  selector: 'app-root',
  imports: [NgOptimizedImage, RouterLink, RouterLinkActive],
  template: \`
    <nav aria-label="Main">
      <a routerLink="/courses" routerLinkActive="active" ariaCurrentWhenActive="page">Courses</a>
      <a routerLink="/profile" routerLinkActive="active" ariaCurrentWhenActive="page">Profile</a>
    </nav>
    <img ngSrc="hero.jpg" width="800" height="400" alt="Students" priority />
    <img ngSrc="teacher.jpg" width="80" height="80" alt="Teacher" />
    <button type="button" (click)="inspect()">Inspect</button>
  \`,
})
export class App {
  protected inspect(): void {
    for (const a of document.querySelectorAll('a')) console.log(a.textContent, a.getAttribute('href'), a.className, a.getAttribute('aria-current'));
    for (const img of document.querySelectorAll('img')) {
      console.log(img.alt, img.getAttribute('loading'), img.getAttribute('fetchpriority'), img.getAttribute('src'));
    }
  }
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter([{ path: 'courses', component: Page }, { path: 'profile', component: Page }], withHashLocation()),
    { provide: IMAGE_LOADER, useValue: ({ src, width }: ImageLoaderConfig) => '/images/' + src + (width ? '?w=' + width : '') },
  ],
};`,
      output: `CoursesProfile
(image: Students)(image: Teacher) [Inspect]
→ click "Courses"
(no change)
→ click "Inspect"
console: Courses #/courses active page
console: Profile #/profile  null
console: Students eager high /images/hero.jpg
console: Teacher lazy auto /images/teacher.jpg`,
      runnable: true,
      steps: [
        '`RouterLink` sets the address and prevents the page from being reloaded.',
        '`RouterLinkActive` adds a class and `aria-current`, when the address fits.',
        '`NgOptimizedImage` loads the image with `priority` immediately and with high priority, and the other one only when it comes near the visible area.',
        'The loader composes the addresses. So a service for images can supply the suitable size.',
        'Missing width or height is reported as an error, since the page would otherwise jump when loading.',
      ],
    },
  ],
  lineByLine: [
    { code: '[class]="{ active: active() }"', note: 'An object with conditions, without `ngClass`.' },
    { code: '[style.font-size.px]="size()"', note: 'A number with the unit px.' },
    { code: 'ngSrc="hero.jpg"', note: 'Instead of `src`, so that Angular controls the loading.' },
    { code: 'routerLinkActive="active"', note: 'The class for the active link.' },
  ],
  realWorld: [
    'The official guidelines recommend `class` and `style` bindings instead of `ngClass` and `ngStyle`.',
    'A schematic, `ng generate @angular/core:ngclass-to-class-migration`, converts `ngClass` automatically. There is one for `ngStyle` too.',
    'Google measured clearly better values for the largest content (LCP) in pages that introduced `NgOptimizedImage`.',
  ],
  mistakes: [
    { mistake: '`[class.alert error]` for two classes.', fix: 'Use two bindings or `[class]` with an object or text.' },
    { mistake: 'Units forgotten: `[style.width]="100"`.', fix: 'Write `[style.width.px]="100"`.' },
    { mistake: '`ngSrc` together with `src`.', fix: 'Use only `ngSrc`.' },
    { mistake: '`priority` at all images.', fix: 'Only at the largest image in the visible area.' },
    { mistake: 'Using `ngModel` as a style directive or without `FormsModule`.', fix: 'It belongs to forms and must be imported.' },
  ],
  bestPractices: [
    'One class per condition, with a clear name.',
    'Tables for variants.',
    'Set measured values as CSS variables and appearance in the stylesheet.',
    'Use `NgOptimizedImage` for static images.',
    'Remove `CommonModule` when it is no longer used.',
  ],
  interview: [
    { level: 'beginner', question: 'What is an attribute directive? Give an example.', answer: 'A directive that is written like an attribute and changes an existing element, such as `routerLink`, which turns a link into a navigation within the application. Others are `ngSrc` for images or your own, such as `appTooltip`. It adds no elements and removes none.' },
    { level: 'beginner', question: 'How do you set an inline style with a unit in Angular?', answer: 'With `[style.width.px]="size()"` or `[style.width.%]="progress()"`. Angular appends the unit to the number. For several styles, `[style]="{ color: c(), \'font-weight\': 600 }"` is possible. For anything with variants, classes are better, because the appearance then stays in the stylesheet.' },
    { level: 'intermediate', question: 'Why are ngClass and ngStyle no longer recommended?', answer: '`[class]` and `[style]` can do the same without an import. They are compiled directly into instructions, whereas the directives compare their values themselves at each check. Types are checked better, and the order of priority between several bindings is clearly defined. For existing code there are automatic migrations. A difference: `ngClass` accepts several classes in one key, which must then be divided.' },
    { level: 'intermediate', question: 'What does NgOptimizedImage do for you?', answer: 'It loads images lazily by default, gives the most important one priority with `priority`, and demands width and height or `fill`, so that nothing jumps. With a loader, it creates a `srcset` for suitable sizes. In development mode, it warns about distorted or much too large images. You use `ngSrc` instead of `src`. It is not suitable for inline base64 images.' },
    { level: 'advanced', question: 'How does Angular resolve conflicts between [class.x], [class] and host class bindings?', answer: 'By a fixed order: first template bindings, with single ones before those for the whole, then bindings of directives, then those of the component in `host`, and finally fixed values. For each class or style, the first source that gives a value other than `undefined` decides. `null` or `false` removes it. Different classes do not compete but are combined. This makes the result independent of the order in the HTML.' },
    { level: 'scenario', question: 'Tailwind classes composed as "bg-" + color() have no effect in production. Why, and what do you do?', answer: 'Tailwind searches the source code for complete class names and creates CSS only for those found. The composed name `bg-red` appears nowhere, so the rule is missing. Create a table that assigns complete class names to each variant, such as `{ error: "bg-red text-white" }`, and bind `[class]` to the chosen value. A list of exceptions in the configuration is possible but easily becomes outdated. For really arbitrary colours, use a CSS variable.' },
    { level: 'production', question: 'How do you find and improve the image that determines the LCP of an Angular page?', answer: 'In the Performance panel or in Lighthouse, see which element is the LCP, separately for phone and desktop. Use `ngSrc` with `priority` for it, so that it is loaded early, with a preload in the HTML for server rendering. Supply suitable sizes through a loader and `sizes`, and modern formats such as AVIF. It must not be hidden in `@defer` or appear only after a request. Others stay lazy. Then check with real user data, as your computer is faster than most phones.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Password strength', task: 'Colour a bar according to the length of the password through classes.', expected: 'A text also says the strength.' },
    { level: 'intermediate', title: 'Convert', task: 'Replace all `ngClass` and `ngStyle` in an old component.', expected: 'A test of the class names passes before and after.' },
    { level: 'advanced', title: 'Image gallery', task: 'Build a gallery with `NgOptimizedImage` and a loader for three sizes.', expected: 'The Network panel shows suitable sizes, and only one image has high priority.' },
  ],
  quiz: [
    { question: 'Which binding replaces [ngClass]="{ a: x }"?', options: ['[class]="{ a: x }"', '(class)="a"', 'class="{ a: x }"', '[ngStyle]'], answer: 0, explanation: 'It does the same and needs no import.' },
    { question: 'How do you set 50 percent width?', options: ['[style.width]="50"', '[style.width.%]="50"', '[width%]="50"', 'style.width="50"'], answer: 1, explanation: 'The unit is written behind the name.' },
    { question: 'Which image should get "priority"?', options: ['All', 'The largest in the visible area', 'The last', 'Icons'], answer: 1, explanation: 'If everything has priority, nothing has.' },
  ],
  diagrams: [],
};
