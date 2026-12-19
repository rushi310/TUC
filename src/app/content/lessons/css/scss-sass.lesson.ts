import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'css',
  topicId: 'scss-sass',
  title: 'SCSS/SASS',
  level: 'advanced',
  minutes: 45,
  summary: 'What Sass adds to CSS: modules, mixins, functions, maps and loops, with the compiled result for each, and when plain CSS is enough.',

  definition: [
    'Sass is a language that is compiled into CSS. It adds variables, functions, mixins, loops and a module system.',
    'It has two notations. SCSS (`.scss`) looks like CSS with braces, and every valid CSS file is also valid SCSS. The older indented syntax (`.sass`) has no braces or semicolons.',
  ],
  why: [
    'Large stylesheets repeat patterns: the same media query, the same button variant for five colours, the same spacing scale. Sass generates them from a few lines.',
    'Angular, Bootstrap and many company projects use SCSS, so you will meet it at work.',
  ],
  internals: [
    'The compiler runs at build time. The browser receives only CSS and knows nothing of Sass variables or mixins.',
    'Every `@include` copies the content of the mixin to that place. A large mixin used 50 times means 50 copies in the CSS.',
    '`@use` loads a file once and puts its members into a namespace: `tokens.$accent`. Files whose names start with an underscore are partials and are not compiled on their own.',
    '`@import` is deprecated and will be removed in Dart Sass 3.0. It made everything global and could load the same code several times.',
    '`&` stands for the parent selector. In Sass, `&__title` joins text to form `.card__title`. Native CSS nesting cannot do that.',
    'Sass evaluates `$variables`, `@if` and its own functions. Media queries and `var()` are passed on unchanged, because only the browser knows their values.',
  ],
  syntax: [
    {
      title: 'The main features',
      level: 'beginner',
      language: 'scss',
      code: `@use 'sass:math';
@use 'sass:map';

$accent: #3538cd;                          // a variable
$sizes: (sm: 8px, md: 16px, lg: 24px);     // a map

@mixin from($width) {                      // a mixin with content
  @media (width >= $width) { @content; }
}

@function rem($px) {                       // a function returns a value
  @return math.div($px, 16px) * 1rem;
}

.card {
  padding: map.get($sizes, md);
  font-size: rem(18px);
  &:hover { border-color: $accent; }
  &__title { margin: 0; }
  @include from(48rem) { padding: map.get($sizes, lg); }
}`,
    },
  ],
  examples: [
    {
      title: 'Variables and nesting',
      level: 'beginner',
      language: 'scss',
      filename: 'card.scss',
      code: `$accent: #3538cd;
$space: 8px;

.card {
  padding: $space * 2;

  &__title {
    color: $accent;
  }
  &:hover {
    border-color: $accent;
  }
  a {
    text-decoration: none;
  }
}`,
      output: `.card {
  padding: 16px;
}
.card__title {
  color: #3538cd;
}
.card:hover {
  border-color: #3538cd;
}
.card a {
  text-decoration: none;
}`,
      runnable: true,
      steps: [
        'The output shows what the browser receives.',
        '`$space * 2` is calculated at build time.',
        '`&__title` becomes a class of its own and adds no specificity.',
        '`&:hover` refers to the card itself. Without `&`, it would be `.card :hover`, any hovered element inside.',
        '`a` inside the braces becomes the descendant selector `.card a`.',
      ],
    },
    {
      title: 'Modules and a mixin with arguments',
      level: 'intermediate',
      language: 'scss',
      filename: 'button.scss',
      code: `// --- _tokens.scss
$accent: #3538cd !default;
$radius: 8px !default;

// --- _mixins.scss
@use 'tokens';

@mixin button($background: tokens.$accent, $text: white) {
  padding: 8px 16px;
  border-radius: tokens.$radius;
  background: $background;
  color: $text;

  @media (hover: hover) {
    &:hover { background: color-mix(in srgb, $background, black 15%); }
  }
}

// --- button.scss
@use 'mixins' as m;

.button { @include m.button; }
.button--light { @include m.button(#eef2ff, $text: #101828); }`,
      output: `.button {
  padding: 8px 16px;
  border-radius: 8px;
  background: #3538cd;
  color: white;
}
@media (hover: hover) {
  .button:hover {
    background: color-mix(in srgb, #3538cd, black 15%);
  }
}

.button--light {
  padding: 8px 16px;
  border-radius: 8px;
  background: #eef2ff;
  color: #101828;
}
@media (hover: hover) {
  .button--light:hover {
    background: color-mix(in srgb, #eef2ff, black 15%);
  }
}`,
      runnable: true,
      steps: [
        'The comment lines show where each file begins.',
        'Each file loads what it needs with `@use`. Nothing is global.',
        'Members are addressed through the namespace: `tokens.$accent`, or `m.button` with a name chosen by you.',
        'Arguments can have default values and can be passed by name.',
        '`!default` lets a project replace a value with `@use "tokens" with ($accent: green)`.',
        '`padding` and `border-radius` appear twice in the CSS. A base class plus variables for the colours would be smaller.',
      ],
    },
    {
      title: 'Generating classes from a map',
      level: 'advanced',
      language: 'scss',
      filename: 'utilities.scss',
      code: `@use 'sass:map';
@use 'sass:math';

$spaces: (0: 0, 1: 4px, 2: 8px);
$themes: (
  light: (surface: #ffffff, text: #101828),
  dark: (surface: #0b0d12, text: #f2f4f7),
);

@each $key, $value in $spaces {
  .p-#{$key} { padding: $value; }
}

@each $name, $theme in $themes {
  [data-theme='#{$name}'] {
    @each $role, $color in $theme {
      --#{$role}: #{$color};
    }
  }
}

@function column($count, $total: 12) {
  @if $count > $total {
    @error 'column(#{$count}) is larger than #{$total}';
  }
  @return math.percentage(math.div($count, $total));
}

.half { width: column(6); }
.missing { content: '#{map.has-key($spaces, 9)}'; }`,
      output: `.p-0 {
  padding: 0;
}

.p-1 {
  padding: 4px;
}

.p-2 {
  padding: 8px;
}

[data-theme=light] {
  --surface: #ffffff;
  --text: #101828;
}

[data-theme=dark] {
  --surface: #0b0d12;
  --text: #f2f4f7;
}

.half {
  width: 50%;
}

.missing {
  content: "false";
}`,
      runnable: true,
      steps: [
        '`@each` goes through a map and gets key and value.',
        '`#{…}` inserts a value into a selector, a property name or a custom property. In custom properties it is always required, because Sass passes their content on unchanged.',
        'Sass creates the theme variables, and the browser switches between them. The two kinds of variables work well together.',
        '`@error` stops the build with a clear message.',
        '`math.div` replaces the slash for division, since `/` also has a meaning in CSS.',
        'Be careful with loops: ten sizes, seven sides and five breakpoints already give 350 classes.',
      ],
    },
  ],
  lineByLine: [
    { code: "@use 'mixins' as m;", note: 'Must stand before all other rules, except `@forward` and variables for its configuration.' },
    { code: "@forward 'tokens';", note: 'Passes on the members of another file. Useful for an `_index.scss` that bundles a folder.' },
    { code: '@include from(48rem) { … }', note: 'The block is inserted where the mixin has `@content`.' },
    { code: '--#{$role}: #{$color};', note: 'Without `#{}` the text `$color` would appear in the CSS.' },
  ],
  realWorld: [
    'Angular projects can use SCSS for global and component styles. `stylePreprocessorOptions.includePaths` in `angular.json` allows short paths.',
    'Bootstrap is configured through Sass variables and maps before compilation.',
    'New projects often need less Sass, because browsers now offer variables, nesting, `color-mix()` and layers.',
  ],
  mistakes: [
    { mistake: 'Nesting five levels deep.', fix: 'Selectors become long and specific. Use two levels at most.' },
    { mistake: 'Using `@import`.', fix: 'Use `@use` and `@forward`. The tool `sass-migrator` converts projects.' },
    { mistake: 'Expecting `$variables` to change at run time.', fix: 'Use custom properties for themes.' },
    { mistake: 'Output in shared files.', fix: 'A partial with real CSS rules that is used by many component files is copied into each one. Keep tokens and mixins free of output.' },
    { mistake: 'Using `@extend` across files.', fix: 'It creates selector lists that are hard to predict. Use a mixin or a class.' },
  ],
  bestPractices: [
    'Keep tokens, functions and mixins in their own modules.',
    'Read the compiled CSS now and then, and watch its size.',
    'Use Sass for generating at build time and custom properties for everything that changes.',
    'Validate arguments with `@error`.',
    'Prefer a native CSS feature if it does the same.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between Sass and SCSS?', answer: 'Sass is the name of the language and its compiler. SCSS is the newer notation with braces and semicolons, in which every CSS file is valid. The older notation, with the ending `.sass`, uses indentation. Both have the same features, and most projects use SCSS.' },
    { level: 'beginner', question: 'What is a mixin?', answer: 'It is a reusable block of declarations, defined with `@mixin` and inserted with `@include`. It can have parameters with default values and can receive a block through `@content`. Media query helpers are a typical example.' },
    { level: 'intermediate', question: 'What is the difference between a mixin, a function and @extend?', answer: 'A mixin inserts CSS rules, and a function returns a single value to use in a declaration. `@extend` adds the current selector to the rule of another one, so no declarations are copied, but the resulting selector lists are hard to follow. Most teams use mixins and functions and avoid `@extend`.' },
    { level: 'intermediate', question: 'Why was @import replaced by @use?', answer: '`@import` put all variables and mixins into one global space, so names could collide, and the origin of a name was unclear. Files could also be included several times. `@use` loads each module once, uses a namespace and allows private members that start with `-` or `_`. `@import` is deprecated since Dart Sass 1.80.' },
    { level: 'advanced', question: 'Which Sass features has native CSS replaced, and which not?', answer: 'CSS now has custom properties, nesting, `calc()`, `color-mix()` and layers for ordering. It has no loops, maps or build-time functions that are equally supported everywhere, no file modules, and no joining of names as in `&__title`. Sass remains useful for generating code and for shared tokens and mixins. For many small projects plain CSS is enough.' },
    { level: 'scenario', question: 'After you add a shared SCSS file to all Angular components, the bundle grows strongly. Why?', answer: 'Each component stylesheet is compiled separately. If the shared file contains real CSS rules, they are copied into every component. Keep only variables, functions and mixins in it, because these produce no output until used, and move the rules into the global stylesheet. Compare the sizes in the build output, and set a budget for component styles in `angular.json`.' },
    { level: 'production', question: 'How do you migrate a large code base from @import to the module system?', answer: 'Update Dart Sass and read its deprecation warnings. Run `sass-migrator module --migrate-deps` on a branch, starting with the files that others depend on. Third-party libraries may still use `@import`, so check their versions. Compare the compiled CSS before and after, which should be the same except for order in a few places. Then turn warnings into errors in CI, so that no new `@import` is added.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Read the output', task: 'Write a nested menu in SCSS, predict the CSS and compile it.', expected: 'Your prediction matches, and no selector has more than two parts.' },
    { level: 'intermediate', title: 'Breakpoint mixin', task: 'Write a mixin `from(md)` that takes names from a map and reports unknown names.', expected: '`from(abc)` stops the build and lists the valid names.' },
    { level: 'advanced', title: 'Token generator', task: 'Create custom properties for two themes and a class list for spacing from maps.', expected: 'Adding one entry to a map adds all related CSS, and the total stays under 10 KB.' },
  ],
  quiz: [
    { question: 'What does "&__title" inside ".card" compile to?', options: ['.card .title', '.card__title', '.card > .title', '.card:title'], answer: 1, explanation: '& is replaced by the parent selector, and the text is attached to it.' },
    { question: 'When does a Sass variable get its value?', options: ['In the browser', 'At build time', 'On user interaction', 'When the page is cached'], answer: 1, explanation: 'After compilation there are no Sass variables left.' },
    { question: 'Which rule loads a module once and with a namespace?', options: ['@import', '@use', '@extend', '@include'], answer: 1, explanation: '@use is part of the module system that replaces @import.' },
  ],
  diagrams: [],
};
