import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'css',
  topicId: 'bem-methodology',
  title: 'BEM Methodology',
  level: 'advanced',
  minutes: 25,
  summary: 'Naming classes by block, element and modifier so that CSS stays flat and predictable, and deciding when component frameworks make it unnecessary.',

  definition: [
    'BEM stands for Block, Element, Modifier. It is a naming rule for CSS classes: `block__element--modifier`.',
    'A block is an independent component (`card`). An element is a part that has no meaning without its block (`card__title`). A modifier is a variant or state (`card--featured`).',
  ],
  why: [
    'In global CSS, a class such as `.title` may be used by five teams for five things. With `card__title` it is clear where it belongs and what may depend on it.',
    'Every selector is a single class. They all weigh the same, so there are no specificity battles.',
  ],
  internals: [
    'BEM is an agreement between people. The browser sees ordinary class names, so nothing is enforced without a tool.',
    'The names form a flat list. `card__header__title` is wrong, even if the title is inside the header. Elements belong to the block, not to each other, so the HTML can be rearranged without renaming.',
    'A modifier never stands alone. The HTML contains both classes, `card card--featured`, because the modifier sets only the differences.',
    'A modifier rule must come after the base rule, since both have the same specificity.',
    'An element can also be a block of its own. In `class="card__action button"`, the button brings its design, and `card__action` decides its position in the card. This is called a mix.',
  ],
  syntax: [
    {
      title: 'The naming pattern',
      level: 'beginner',
      language: 'css',
      code: `.card { }                     /* block */
.card__title { }              /* element */
.card__image { }
.card--featured { }           /* modifier of the block */
.card__title--small { }       /* modifier of an element */

/* A modifier of the block that affects an element */
.card--featured .card__title { }

/* Hyphens join words inside one name */
.search-form__submit-button--disabled { }`,
    },
  ],
  examples: [
    {
      title: 'A card in BEM',
      level: 'beginner',
      language: 'html',
      filename: 'card.html',
      code: `<style>
  .card { padding: 16px; border: 1px solid rgb(208, 213, 221); }
  .card__title { margin: 0; font-size: 20px; }
  .card__price { color: rgb(71, 84, 103); }
  .card--featured { border-color: rgb(53, 56, 205); }
</style>

<article class="card">
  <h2 class="card__title">HTML</h2>
  <p class="card__price">₹499</p>
</article>
<article class="card card--featured">
  <h2 class="card__title">CSS</h2>
  <p class="card__price">₹999</p>
</article>

<script>
  for (const card of document.querySelectorAll('.card')) {
    const s = getComputedStyle(card);
    console.log(card.querySelector('.card__title').textContent, s.paddingTop, s.borderTopColor);
  }
</script>`,
      output: `HTML 16px rgb(208, 213, 221)
CSS 16px rgb(53, 56, 205)`,
      steps: [
        'The block class sets the basic look of every card.',
        'Parts have names with two underscores.',
        'The second card has both classes. The modifier changes only the border colour, and the padding comes from the block.',
        'Anyone who reads the HTML sees which rules belong together.',
      ],
    },
    {
      title: 'From nested selectors to BEM',
      level: 'intermediate',
      language: 'html',
      filename: 'refactor.html',
      code: `<style>
  /* Before: depends on tags and structure */
  .menu ul li a { color: gray; }
  .active { color: green; }

  /* After: one class each */
  .nav__link { color: gray; }
  .nav__link--active { color: green; }
</style>

<nav class="menu"><ul><li><a href="#1" class="active">Old</a></li></ul></nav>
<nav class="nav"><ul><li><a href="#2" class="nav__link nav__link--active" aria-current="page">New</a></li></ul></nav>

<script>
  for (const a of document.querySelectorAll('a')) console.log(a.textContent, getComputedStyle(a).color);
</script>`,
      output: `Old rgb(128, 128, 128)
New rgb(0, 128, 0)`,
      steps: [
        'The old selector weighs (0,1,3) and beats `.active` with (0,1,0). The active link stays gray.',
        'The usual reaction is `!important` or an even longer selector.',
        'In the BEM version both rules weigh (0,1,0), so the later modifier wins.',
        'It also keeps working if the list is replaced by other elements.',
        '`aria-current="page"` informs screen readers. You could also style that attribute and save the modifier.',
      ],
    },
    {
      title: 'Checking names with a script',
      level: 'advanced',
      language: 'javascript',
      filename: 'bem-lint.mjs',
      code: `const WORD = '[a-z][a-z0-9]*(?:-[a-z0-9]+)*';
const BEM = new RegExp(\`^(\${WORD})(?:__(\${WORD}))?(?:--(\${WORD}))?$\`);

function check(classAttribute) {
  const classes = classAttribute.split(/\\s+/);
  const problems = [];
  for (const name of classes) {
    const match = name.match(BEM);
    if (!match) {
      problems.push(\`\${name}: \${/__.*__/.test(name) ? 'elements are not nested' : 'not a BEM name'}\`);
      continue;
    }
    const base = name.split('--')[0];
    if (match[3] && !classes.includes(base)) problems.push(\`\${name}: "\${base}" is missing\`);
  }
  return problems.length ? problems.join('; ') : 'ok';
}

for (const value of [
  'card card--featured',
  'card__title card__title--small',
  'card--featured',
  'card__header__title',
  'cardTitle',
  'card__action button button--primary',
]) console.log(value, '→', check(value));`,
      output: `card card--featured → ok
card__title card__title--small → ok
card--featured → card--featured: "card" is missing
card__header__title → card__header__title: elements are not nested
cardTitle → cardTitle: not a BEM name
card__action button button--primary → ok`,
      runnable: true,
      steps: [
        'The pattern describes block, optional element and optional modifier, in lower case with single hyphens.',
        'The third value has a modifier without its block.',
        'The fourth nests elements. `card__title` would be right.',
        'The last line shows a mix: an element of the card that is also a button block.',
        'In a real project, use Stylelint with `selector-class-pattern`, which checks the CSS files.',
      ],
    },
  ],
  lineByLine: [
    { code: 'card__title', note: 'Two underscores: a part of the block.' },
    { code: 'card--featured', note: 'Two hyphens: a variant. Always used together with `card`.' },
    { code: 'class="card__action button"', note: 'A mix. The card positions the button, and the button block styles it.' },
    { code: '.card--featured .card__title', note: 'Two classes are acceptable when a variant of the block changes its parts.' },
  ],
  realWorld: [
    'BEM was created at Yandex and is widespread in content management systems, shops and other projects with global CSS.',
    'In Sass you write `&__title` inside `.card` to get `.card__title`. The output stays flat.',
    'In Angular, Vue and CSS Modules, styles belong to a component, so short names such as `.title` are safe. Many teams keep only the idea of modifiers.',
  ],
  mistakes: [
    { mistake: 'Copying the HTML structure into names, as in `menu__list__item__link`.', fix: 'Keep one level: `menu__link`.' },
    { mistake: 'Using a modifier without the base class.', fix: 'Write both classes.' },
    { mistake: 'Giving the block an outer margin.', fix: 'The surroundings decide the position. Use a mix or `gap`.' },
    { mistake: 'Turning everything into an element of a huge block.', fix: 'If a part is used elsewhere, make it a block.' },
    { mistake: 'Adding BEM names on top of component styles without a reason.', fix: 'If the framework already limits the scope, simple names are enough.' },
  ],
  bestPractices: [
    'Name by purpose, not by look: `button--primary`, not `button--blue`.',
    'Use one class per selector.',
    'Put each block in its own file with the same name.',
    'Use ARIA attributes for states that already have one.',
    'Enforce the pattern with a linter.',
  ],
  interview: [
    { level: 'beginner', question: 'What does BEM stand for, and what does a name look like?', answer: 'Block, Element, Modifier. An example is `card__title--small`: `card` is the block, `title` a part of it and `small` a variant. Two underscores introduce the element, and two hyphens the modifier.' },
    { level: 'beginner', question: 'Why does an element with a modifier need two classes?', answer: 'The base class contains the common styles, and the modifier only the differences. With `card--featured` alone, padding and layout would be missing. Both together avoid repeated code.' },
    { level: 'intermediate', question: 'How does BEM help with specificity?', answer: 'Nearly all selectors consist of one class, so they have equal weight. Order alone decides, and overriding is easy. Styles do not depend on tags or nesting, so changing the HTML does not change which rules match.' },
    { level: 'intermediate', question: 'How do you name an element that is inside another element?', answer: 'Still only with the block: `card__title`, not `card__header__title`. BEM describes belonging to the block, not the DOM tree. If the inner part becomes complex or is reused, it becomes a block of its own.' },
    { level: 'advanced', question: 'Is BEM still useful with Angular components or CSS Modules?', answer: 'Its main purpose, avoiding collisions in global CSS, is already served by those tools. Short local names are then enough. The way of thinking remains valuable: independent blocks, explicit variants and flat selectors. Full BEM names still make sense for global styles, content from a CMS and libraries used without a framework.' },
    { level: 'scenario', question: 'A button needs different spacing inside a card. Where do you put the style?', answer: 'Not in the button, since it should not know the card, and not as `.card .button`, which ties both together and raises specificity. Use a mix: `class="card__action button"`, and set the margin on `.card__action`. Or let the card arrange its children with `gap`. The button stays the same everywhere.' },
    { level: 'production', question: 'How do you introduce BEM into an existing project without rewriting everything?', answer: 'Agree on rules and examples first. Apply them to new and changed components only, and put old CSS into an earlier cascade layer so single classes can override it. Add a lint rule for new files. When you change a template, replace its old classes and delete the unused CSS, with visual tests as protection. Track how much old CSS remains, so that the migration is finished one day.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Name the parts', task: 'Give BEM names to all parts of a product card with image, badge, title, price and button.', expected: 'No name has more than one element level.' },
    { level: 'intermediate', title: 'Refactor a menu', task: 'Rewrite a menu that uses nested tag selectors.', expected: 'Every selector has a specificity of (0,1,0).' },
    { level: 'advanced', title: 'Compare approaches', task: 'Build the same component with BEM, with Angular component styles and with utility classes.', expected: 'A short comparison of names, file size and ease of change.' },
  ],
  quiz: [
    { question: 'Which name is correct BEM for a title inside the header of a card?', options: ['card__header__title', 'card__title', 'card-header-title--', 'cardTitle'], answer: 1, explanation: 'Elements always belong directly to the block.' },
    { question: 'Which HTML uses a modifier properly?', options: ['class="card--large"', 'class="card card--large"', 'class="card large"', 'class="--large"'], answer: 1, explanation: 'The block class is always present next to its modifier.' },
    { question: 'What is a "mix" in BEM?', options: ['A Sass mixin', 'One DOM node that is an element of one block and a block itself', 'Two modifiers', 'Inline styles with classes'], answer: 1, explanation: 'For example class="card__action button".' },
  ],
  diagrams: [],
};
