import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'css',
  topicId: 'specificity',
  title: 'Specificity',
  level: 'beginner',
  minutes: 30,
  summary: 'How the browser weighs selectors when rules conflict, how to calculate it, and how to keep it low so that styles stay easy to override.',

  definition: [
    'Specificity is the weight of a selector. When two rules set the same property on the same element, and both come from the same origin and layer, the rule with the more specific selector wins.',
    'It is written as three numbers, (A, B, C). A counts ids, B counts classes, attributes and pseudo-classes, and C counts element names and pseudo-elements.',
  ],
  why: [
    'When "my CSS does not work", the cause is often a more specific rule somewhere else.',
    'Specificity also tends to grow. Someone adds an id to win, the next person adds `!important`, and soon nothing can be changed safely. Understanding the numbers lets you avoid that race.',
  ],
  internals: [
    'The numbers are compared from left to right, like version numbers. (1,0,0) beats (0,12,0), because A is compared first. They are not added into a single total, so no number of classes can equal an id.',
    'The universal selector and combinators count as zero. `:not()`, `:is()` and `:has()` count as their most specific argument, but not for themselves. `:where()` counts as zero.',
    'If the numbers are equal, the rule that comes later wins. The order of the classes in the HTML attribute has no influence.',
    'Specificity is only one step of the cascade. Importance, inline styles and cascade layers are considered before it, so a weak selector in a later layer beats a strong one in an earlier layer.',
    'An inherited value has no specificity at all. Any rule that matches the element directly wins, even `*`.',
  ],
  syntax: [
    {
      title: 'Calculating the weight',
      level: 'beginner',
      language: 'css',
      code: `li { }                           /* (0,0,1) */
ul li { }                        /* (0,0,2) */
.item { }                        /* (0,1,0) */
li.item::before { }              /* (0,1,2) */
a:hover { }                      /* (0,1,1) */
input[type="email"] { }          /* (0,1,1) */
#menu .item a { }                /* (1,1,1) */
* { }                            /* (0,0,0) */
:where(#menu .item) a { }        /* (0,0,1) */
:is(#menu, .nav) a { }           /* (1,0,1) */
li:not(.done) { }                /* (0,1,1) */`,
    },
  ],
  examples: [
    {
      title: 'Three rules for one button',
      level: 'beginner',
      language: 'html',
      filename: 'button.html',
      code: `<style>
  .btn { background: blue; padding: 8px; }
  button { background: gray; padding: 20px; color: white; }
</style>

<button type="button" class="btn">Save</button>

<script>
  const { backgroundColor, padding, color } = getComputedStyle(document.querySelector('button'));
  console.log(backgroundColor, padding, color);
</script>`,
      output: `rgb(0, 0, 255) 8px rgb(255, 255, 255)`,
      steps: [
        '`.btn` weighs (0,1,0) and `button` weighs (0,0,1).',
        'The class wins for background and padding, although `button` comes later. Order matters only for equal weights.',
        '`color` is set only by `button`, so there is no conflict and white applies.',
        'Each property is decided separately.',
      ],
    },
    {
      title: 'A specificity calculator',
      level: 'intermediate',
      language: 'javascript',
      filename: 'specificity.mjs',
      code: `// Handles common selectors; it does not support :is(), :not() or :has().
function specificity(selector) {
  let rest = selector.replace(/:where\\([^)]*\\)/g, '');
  const count = (pattern) => {
    const found = rest.match(pattern) ?? [];
    rest = rest.replace(pattern, ' ');
    return found.length;
  };
  const attributes = count(/\\[[^\\]]*\\]/g);
  const ids = count(/#[\\w-]+/g);
  const pseudoElements = count(/::[\\w-]+/g);
  const classes = count(/\\.[\\w-]+/g) + count(/:[\\w-]+/g) + attributes;
  const types = count(/[a-z][\\w-]*/gi) + pseudoElements;
  return [ids, classes, types];
}

const compare = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];

const selectors = ['.a.b.c.d.e.f.g.h.i.j.k', '#menu', 'ul li a:hover', ':where(#menu) a', 'input[type="email"]::placeholder'];
selectors
  .map((s) => ({ s, w: specificity(s) }))
  .sort((x, y) => compare(y.w, x.w))
  .forEach(({ s, w }) => console.log('(' + w.join(',') + ')', s));`,
      output: `(1,0,0) #menu
(0,11,0) .a.b.c.d.e.f.g.h.i.j.k
(0,1,3) ul li a:hover
(0,1,2) input[type="email"]::placeholder
(0,0,1) :where(#menu) a`,
      runnable: true,
      steps: [
        'Attributes are counted and removed first, because their values may contain dots or other characters.',
        'Pseudo-elements with `::` are counted before pseudo-classes with one colon.',
        '`compare` looks at the next number only if the previous ones are equal.',
        'One id beats eleven classes. This proves that the numbers do not carry over like decimal digits.',
        '`:where(#menu)` is removed, so that selector has the weight of a single element.',
      ],
    },
    {
      title: 'Lowering specificity with layers and :where()',
      level: 'advanced',
      language: 'html',
      filename: 'layers.html',
      code: `<style>
  @layer legacy, components;

  @layer legacy {
    #sidebar .widget a.link { color: gray; }      /* (1,2,1) */
  }
  @layer components {
    .link { color: green; }                       /* (0,1,0) */
  }

  :where(#sidebar .widget) p { color: gray; }     /* (0,0,1) */
  .note { color: green; }                         /* (0,1,0) */
</style>

<div id="sidebar">
  <div class="widget">
    <a class="link" href="#x">Link</a>
    <p class="note">Note</p>
  </div>
</div>

<script>
  for (const s of ['a', 'p']) console.log(s, getComputedStyle(document.querySelector(s)).color);
</script>`,
      output: `a rgb(0, 128, 0)
p rgb(0, 128, 0)`,
      steps: [
        'The first line fixes the order of the layers: `components` comes after `legacy`.',
        'The cascade compares layers before specificity, so a single class beats the heavy legacy selector.',
        'This lets you put old CSS in a layer and override it without editing it.',
        'For the paragraph, `:where()` removes the weight of the context, so `.note` wins.',
        'Styles outside any layer beat all layered styles, so move code into layers step by step with care.',
      ],
    },
  ],
  lineByLine: [
    { code: '#menu .item a', note: 'One id, one class, one element: (1,1,1).' },
    { code: 'li:not(.done)', note: 'The argument `.done` counts; `:not` itself does not.' },
    { code: 'compare(y.w, x.w)', note: 'Sorts the strongest selector first.' },
    { code: '@layer legacy, components;', note: 'Declares the order. Later layers win for normal declarations.' },
  ],
  realWorld: [
    'DevTools shows the specificity when you hover over a selector in the Styles panel.',
    'Angular adds an attribute such as `[_ngcontent-abc]` to component selectors, which raises B by one. A global class with the same name may therefore lose to a component style.',
    'Utility frameworks rely on single classes of equal weight, so the order in the generated file decides. Tailwind places utilities in a late layer for this reason.',
  ],
  mistakes: [
    { mistake: 'Adding up the numbers: "eleven classes beat an id".', fix: 'Compare from left to right. Any id beats any number of classes.' },
    { mistake: 'Using `!important` to win.', fix: 'Find the stronger rule and lower its weight, or use layers.' },
    { mistake: 'Thinking the class order in the HTML matters.', fix: 'Only the order of the rules in the CSS counts.' },
    { mistake: 'Nesting deeply in Sass.', fix: 'Every level adds weight. Stay at one or two levels.' },
    { mistake: 'Trying to change inherited colour by strengthening the parent rule.', fix: 'A rule on the element itself always beats inheritance. Style the element.' },
  ],
  bestPractices: [
    'Aim for (0,1,0) in almost every rule.',
    'Do not use ids for styling. If you must, `[id="menu"]` has the weight of a class.',
    'Keep resets in `:where()` or an early layer.',
    'Reserve `!important` for utilities that must always apply, such as `.visually-hidden`.',
    'Set a maximum specificity in Stylelint.',
  ],
  interview: [
    { level: 'beginner', question: 'What is specificity in CSS?', answer: 'It is the weight that decides which of several matching rules wins. It is counted in three groups: ids, then classes, attributes and pseudo-classes, then elements and pseudo-elements. Higher groups are compared first. When all are equal, the later rule wins.' },
    { level: 'beginner', question: 'Which wins: ".btn" or "button", if button is written later?', answer: '`.btn` wins, because a class (0,1,0) is more specific than an element (0,0,1). Position in the file matters only when the specificity is equal.' },
    { level: 'intermediate', question: 'Can many classes ever beat one id?', answer: 'No. The groups are compared separately from left to right and never carry over, so (1,0,0) beats (0,100,0). To override an id without using another, put the rules in cascade layers, or change the original to `[id="name"]` or `:where(#name)`.' },
    { level: 'intermediate', question: 'How do :not(), :is(), :has() and :where() affect specificity?', answer: '`:not()`, `:is()` and `:has()` add the weight of their most specific argument and nothing for themselves. `:where()` always adds zero. So `li:not(#first)` has the weight (1,0,1), which often surprises people.' },
    { level: 'advanced', question: 'How do cascade layers interact with specificity?', answer: 'Layers are compared before specificity. For normal declarations, a later layer wins even with a weaker selector, and unlayered styles win over all layers. For `!important` declarations the order is reversed, so earlier layers win. Specificity decides only between rules in the same layer.' },
    { level: 'scenario', question: 'A rule with three classes overrides your new component style. What are your options?', answer: 'Find out why the old rule is so strong. If you own it, reduce it to one class. If not, put the old stylesheet into an earlier cascade layer with `@import url(old.css) layer(legacy)`. As a temporary step you can repeat your class, as in `.card.card`, which raises the weight without depending on the HTML. Avoid `!important`, since the next person will need it too.' },
    { level: 'production', question: 'How would you reduce specificity problems in a ten-year-old stylesheet?', answer: 'Measure first with a tool that shows the specificity of every selector, and find the peaks. Put the existing CSS into a `legacy` layer, so new code can win with single classes. Add lint limits for new files. Then replace components one at a time, deleting their old rules, with visual regression tests to catch changes. Check `!important` rules carefully, because layers reverse their order.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Calculate by hand', task: 'Write the specificity of 15 selectors from a real site and check them in DevTools.', expected: 'At least 13 are right, and you can explain the others.' },
    { level: 'intermediate', title: 'Remove !important', task: 'Take a stylesheet with several `!important` declarations and remove them without changing the result.', expected: 'None remain, except in utility classes where you can justify it.' },
    { level: 'advanced', title: 'Extend the calculator', task: 'Add support for `:is()`, `:not()` and `:has()` with several arguments.', expected: 'Tests include `li:not(#a, .b)` with the result (1,0,1).' },
  ],
  quiz: [
    { question: 'What is the specificity of "nav a.active:hover"?', options: ['(0,1,3)', '(0,2,2)', '(1,1,1)', '(0,3,1)'], answer: 1, explanation: 'One class and one pseudo-class give B = 2. nav and a give C = 2.' },
    { question: 'Two selectors have equal specificity in the same layer. Which wins?', options: ['The first', 'The last in the CSS', 'The longest', 'The one listed last in the class attribute'], answer: 1, explanation: 'Order of appearance in the styles is the final tie-breaker.' },
    { question: 'An element inherits red from its parent, and "* { color: blue }" also matches it. What colour is it?', options: ['Red', 'Blue', 'Black', 'Purple'], answer: 1, explanation: 'A direct match always beats inheritance, even with zero specificity.' },
  ],
  diagrams: [],
};
