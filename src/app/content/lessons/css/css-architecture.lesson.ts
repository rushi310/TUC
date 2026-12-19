import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'css',
  topicId: 'css-architecture',
  title: 'CSS Architecture',
  level: 'advanced',
  minutes: 40,
  summary: 'Organising styles for large applications: design tokens, layers, component and utility classes, and how Angular keeps component styles apart.',

  definition: [
    'CSS architecture is the set of decisions about where styles live, how they are named, and which may override which.',
    'Design tokens are named design decisions, such as `--color-accent` or `--space-4`. They connect design and code.',
  ],
  why: [
    'CSS is global by default, and nothing warns you when a rule becomes unused. Without rules, a stylesheet only grows, because nobody dares to delete anything.',
    'A good structure means that you know where to make a change and can be sure that it affects nothing else.',
  ],
  internals: [
    'Three problems must be solved: scope (whom does a rule reach?), priority (who wins?) and reuse (where are shared values and patterns?).',
    'Tokens have levels. Primitive tokens name raw values (`--blue-600`). Semantic tokens name their use (`--color-accent`). Components refer to semantic tokens only, so a theme changes the mapping and not the components.',
    'Cascade layers fix the priority: `reset, base, components, utilities`. A utility class then beats a component class, whatever the specificity or file order.',
    'Component classes keep all styles of a thing under one name. Utility classes do one thing each and are combined in the HTML. The first approach keeps HTML short, and the second limits the growth of CSS.',
    'Angular\'s default, `ViewEncapsulation.Emulated`, adds an attribute such as `_ngcontent-xyz` to the elements of a component and to its selectors. Styles do not leak out. Inherited properties and global styles still come in. `None` makes the styles global, and `ShadowDom` uses a real shadow root.',
  ],
  syntax: [
    {
      title: 'A layered entry file',
      level: 'beginner',
      language: 'css',
      code: `@layer reset, base, components, utilities;

@layer reset {
  *, *::before, *::after { box-sizing: border-box; }
  body { margin: 0; }
}

@layer base {
  :root {
    --blue-600: #3538cd;                  /* primitive */
    --color-accent: var(--blue-600);      /* semantic */
    --space-4: 1rem;
  }
  body { font: 1rem/1.5 system-ui, sans-serif; }
}

@layer components {
  .card { padding: var(--space-4); border: 1px solid; }
}

@layer utilities {
  .visually-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
}`,
    },
  ],
  examples: [
    {
      title: 'Tokens in two levels',
      level: 'beginner',
      language: 'html',
      filename: 'tokens.html',
      code: `<style>
  :root {
    --blue-600: rgb(53, 56, 205);
    --blue-200: rgb(199, 215, 254);
    --color-accent: var(--blue-600);
  }
  [data-theme="dark"] { --color-accent: var(--blue-200); }
  .link { color: var(--color-accent); }
</style>

<p><a class="link" href="#a">Light area</a></p>
<p data-theme="dark"><a class="link" href="#b">Dark area</a></p>

<script>
  for (const a of document.querySelectorAll('a')) console.log(a.textContent, '|', getComputedStyle(a).color);
</script>`,
      output: `Light area | rgb(53, 56, 205)
Dark area | rgb(199, 215, 254)`,
      steps: [
        'The palette holds raw values that are never used directly by components.',
        'The semantic token says what the colour is for.',
        'The dark theme points the same token to another palette value.',
        'The component has one rule and knows nothing about themes.',
      ],
    },
    {
      title: 'Layers settle the order',
      level: 'intermediate',
      language: 'html',
      filename: 'layers.html',
      code: `<style>
  @layer components, utilities;

  @layer utilities {
    .p-0 { padding: 0; }
    .hidden { display: none; }
  }

  /* Loaded later, for example with a lazy route */
  @layer components {
    .panel .card.card--large { padding: 32px; }
    .card { display: block; }
  }
</style>

<div class="panel">
  <div class="card card--large">Normal</div>
  <div class="card card--large p-0">No padding</div>
  <div class="card hidden">Hidden</div>
</div>

<script>
  for (const card of document.querySelectorAll('.card')) {
    const s = getComputedStyle(card);
    console.log(card.textContent, '|', s.padding, '|', s.display);
  }
</script>`,
      output: `Normal | 32px | block
No padding | 0px | block
Hidden | 0px | none`,
      steps: [
        'The order of the layers is declared once at the top.',
        'The component selector has three classes and comes later. Without layers it would beat `.p-0`.',
        'Because `utilities` is the later layer, the single class wins.',
        'The same applies to `.hidden`, although `.card` sets `display: block` afterwards.',
        'So the result no longer depends on the order in which files are loaded.',
      ],
    },
    {
      title: 'A configurable Angular component',
      level: 'advanced',
      language: 'typescript',
      filename: 'alert.ts',
      code: `import { Component, input } from '@angular/core';

@Component({
  selector: 'app-alert',
  template: \`<ng-content />\`,
  host: {
    role: 'status',
    '[attr.data-tone]': 'tone()',
  },
  styles: \`
    :host {
      display: block;
      padding: var(--alert-padding, var(--space-4, 1rem));
      border-inline-start: 4px solid var(--alert-color, var(--color-accent));
    }
    :host([data-tone='danger']) { --alert-color: var(--color-danger); }
    :host-context([dir='rtl']) { text-align: start; }
  \`,
})
export class Alert {
  readonly tone = input<'info' | 'danger'>('info');
}

// Usage in another component's styles:
//   app-alert { --alert-padding: 0.5rem; }`,
      output: `<app-alert tone="danger" role="status" data-tone="danger">…</app-alert>
Red line on the start side; the padding can be changed from outside`,
      steps: [
        '`:host` is the element `<app-alert>` itself. Angular elements are inline by default, so `display: block` is set.',
        'The variant is an input and appears as a data attribute that the CSS can read.',
        'Two variables form the public interface: `--alert-padding` and `--alert-color`. They have fallbacks.',
        'Custom properties are inherited, so they pass through the encapsulation. Other classes of the page do not reach inside.',
        'With this, nobody needs `::ng-deep`, which is deprecated and breaks the boundary between components.',
      ],
    },
  ],
  lineByLine: [
    { code: '@layer reset, base, components, utilities;', note: 'Must be the first line of the first stylesheet.' },
    { code: '--color-accent: var(--blue-600);', note: 'A semantic token refers to a primitive one.' },
    { code: 'var(--alert-color, var(--color-accent))', note: 'A component setting that falls back to a global token.' },
    { code: ':host', note: 'The component\'s own element in Angular and in web components.' },
  ],
  realWorld: [
    'ITCSS orders styles from general to specific: settings, tools, generic, elements, objects, components, utilities. Layers are the native form of this idea.',
    'Tailwind CSS is an architecture based on utilities. The build keeps only the classes that appear in your files.',
    'Companies publish tokens and components as a versioned package, so that several products share one look.',
  ],
  mistakes: [
    { mistake: 'Overriding a component from outside with deep selectors.', fix: 'Offer an input or a custom property.' },
    { mistake: 'Naming tokens by their look, such as `--light-gray-text`.', fix: 'Name the role. Otherwise dark mode makes the name wrong.' },
    { mistake: 'Creating a shared class for two things that only look alike by chance.', fix: 'Repeat the few lines. They will develop differently.' },
    { mistake: 'Mixing several systems without a rule.', fix: 'Write down when to use utilities and when component styles.' },
    { mistake: 'Leaving styles outside the layers.', fix: 'They beat everything in layers. Check this when you add a library.' },
  ],
  bestPractices: [
    'Keep styles next to the component they belong to, and delete them together.',
    'Keep global CSS small: tokens, reset, typography and a few utilities.',
    'Use one class per selector.',
    'Automate rules with Stylelint.',
    'Document components with all variants and states.',
  ],
  interview: [
    { level: 'beginner', question: 'What are design tokens?', answer: 'They are named values for design decisions such as colours, spacing, font sizes and shadows. Code uses the name instead of the raw value, so a change is made in one place and design and development share a language. On the web they are usually custom properties.' },
    { level: 'beginner', question: 'What is the difference between component classes and utility classes?', answer: 'A component class such as `.card` contains all styles of one thing. A utility class such as `.p-4` sets one property and is combined with others in the HTML. Component classes give short HTML, and utilities avoid new CSS for each small difference.' },
    { level: 'intermediate', question: 'How does Angular keep component styles separate?', answer: 'With the default emulated encapsulation, Angular gives the elements of a component a generated attribute and adds that attribute to its selectors. The rules match only that component\'s template. Global styles and inherited properties still have an effect. `ShadowDom` gives real isolation, and `None` none at all.' },
    { level: 'intermediate', question: 'Why use two levels of tokens?', answer: 'Primitive tokens describe what exists, such as `--blue-600`. Semantic ones describe the purpose, such as `--color-link`. Components use the semantic ones. A new theme or brand then changes only the assignment, and it is clear which value to use where.' },
    { level: 'advanced', question: 'What are the trade-offs of utility-first CSS compared with component styles?', answer: 'Utilities stop the growth of CSS, remove the need for names and make changes local to the template. They rely on fixed scales, which supports consistency. The costs are long class lists, a vocabulary to learn and weaker separation in the HTML. Component styles are easier for complex states, pseudo-elements and animations. Both can be combined, for example components in general and utilities for layout.' },
    { level: 'scenario', question: 'In an Angular app, styles for a third-party table do not apply from your component. What are your options?', answer: 'Emulated encapsulation adds your component\'s attribute to the selectors, and the table\'s inner elements do not have it. First look for official settings: custom properties, theme files or class inputs. Otherwise put the rules into the global stylesheet, limited by a wrapper class. `::ng-deep` works but is deprecated. `ViewEncapsulation.None` on a small wrapper is possible if every selector begins with its own class.' },
    { level: 'production', question: 'How would you set up the CSS of a new product that several teams will work on?', answer: 'Begin with tokens in two levels and a small set of layers, declared in one entry file. Provide a library of accessible base components with variables or inputs for variants. Keep all other styles inside components. Enforce the use of tokens, low specificity and naming with Stylelint, and set size budgets in the build. Add a component catalogue with visual tests in both themes, and name people who decide about changes to shared parts.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Token list', task: 'Derive a token list for colour, space, radius and shadow from an existing page.', expected: 'At most 25 tokens, all named by purpose.' },
    { level: 'intermediate', title: 'Layered stylesheet', task: 'Divide the CSS of a small project into four layers.', expected: 'No `!important` is needed for utilities.' },
    { level: 'advanced', title: 'Component interface', task: 'Build an Angular button with three variants, two sizes and two public custom properties.', expected: 'It can be adapted from outside without `::ng-deep`, and the interface is documented.' },
  ],
  quiz: [
    { question: 'Which token should a button component use for its background?', options: ['--blue-600', '--color-accent', '#3538cd', '--button-hex'], answer: 1, explanation: 'Components use semantic tokens, so themes can change the value behind them.' },
    { question: 'What passes through Angular\'s emulated encapsulation from outside?', options: ['Nothing', 'Class selectors of another component', 'Inherited and custom properties', 'Only ids'], answer: 2, explanation: 'Inheritance follows the DOM, so custom properties are a good public interface.' },
    { question: 'What is the benefit of declaring all layers in one line at the start?', options: ['Smaller files', 'The order no longer depends on when files load', 'Faster selectors', 'It enables nesting'], answer: 1, explanation: 'The first mention fixes the order for the whole page.' },
  ],
  diagrams: [],
};
