import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'interview',
  topicId: 'css-interview-questions',
  title: 'CSS Interview Questions',
  level: 'intermediate',
  minutes: 90,
  summary: 'CSS interview question bank from beginner to production level: the cascade and specificity, the box model, positioning, flexbox and grid, responsive design, stacking contexts, performance of animations, and maintainable CSS architecture, with a runnable specificity calculator.',

  definition: [
    'This bank covers the CSS questions asked in front-end and full-stack interviews: how the cascade decides which rule wins, how layout works, how to build responsive and accessible interfaces, and how to keep styles maintainable in large Angular applications.',
  ],
  why: [
    'CSS questions reveal whether you can debug layouts instead of guessing; interviewers often show a broken layout or a z-index problem and watch how you reason, so understanding the model beats memorising properties.',
  ],
  internals: [
    'The cascade: origin and importance first, then cascade layers, then specificity, then source order; inline styles beat selectors, and !important reverses the normal order between origins.',
    'Layout models: normal flow, flexbox for one-dimensional alignment, grid for two-dimensional layouts, and positioning (relative, absolute, fixed, sticky) for taking elements out of or adjusting their place in flow.',
    'Production topics: stacking contexts and z-index, containing blocks, CSS custom properties for theming, container queries, prefers-reduced-motion and prefers-color-scheme, animating only transform and opacity, and view encapsulation in Angular.',
  ],
  syntax: [
    {
      title: 'Specificity score',
      level: 'beginner',
      language: 'text',
      code: `(ids, classes + attributes + pseudo-classes, elements + pseudo-elements)
#nav .item a:hover   -> (1, 2, 1)
.card p              -> (0, 1, 1)
:where(#x) p         -> (0, 0, 1)   :where() always contributes zero
:is(#x, .y) p        -> (1, 0, 1)   :is() takes its most specific argument
Compare left to right; the first larger part wins; equal scores fall back to source order.`,
    },
  ],
  examples: [
    {
      title: 'Centering and a responsive card grid',
      level: 'beginner',
      language: 'css',
      filename: 'layout.css',
      code: `/* Centre one element both ways with flexbox */
.hero {
  display: flex;
  justify-content: center; /* main axis */
  align-items: center;     /* cross axis */
  min-block-size: 60vh;
}

/* Or with grid in one declaration */
.dialog-backdrop {
  display: grid;
  place-items: center;
}

/* Responsive cards with no media queries: as many 16rem columns as fit */
.course-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(16rem, 100%), 1fr));
  gap: 1.5rem;
}

/* border-box keeps padding inside the declared width */
*, *::before, *::after { box-sizing: border-box; }

@media (prefers-reduced-motion: reduce) {
  * { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; }
}`,
      output: `Result (illustrative):
.hero content sits in the middle of a box at least 60% of the viewport tall.
.course-grid shows 1 column on a 360px phone, 2-3 on a tablet and 4+ on a desktop.
Users who enable reduced motion in their OS see no animations.`,
      steps: [
        'Paste into a page with matching elements and resize the browser to see the grid reflow.',
        'min(16rem, 100%) stops a column from overflowing on screens narrower than 16rem.',
        'The reduced-motion query respects an operating-system setting that people with vestibular disorders rely on.',
      ],
    },
    {
      title: 'Specificity calculator',
      level: 'intermediate',
      language: 'javascript',
      filename: 'specificity.js',
      code: `// Node 24, no dependencies: CSS specificity as (ids, classes/attributes/pseudo-classes, elements/pseudo-elements)
function specificity(selector) {
  let s = selector.replace(/:where\\([^)]*\\)/g, ''); // :where() always adds zero
  let extra = [0, 0, 0];
  s = s.replace(/:(is|not|has)\\(([^)]*)\\)/g, (_, _fn, inner) => {
    // these take the specificity of their most specific argument
    const best = inner.split(',').map((x) => specificity(x.trim())).sort(compare).at(-1);
    extra = extra.map((v, i) => v + best[i]);
    return '';
  });
  const pseudoElements = (s.match(/::[\\w-]+/g) || []).length;
  s = s.replace(/::[\\w-]+/g, ' ');
  const ids = (s.match(/#[\\w-]+/g) || []).length;
  const classes = (s.match(/\\.[\\w-]+|\\[[^\\]]+\\]|:[\\w-]+/g) || []).length;
  const elements = (s.replace(/#[\\w-]+|\\.[\\w-]+|\\[[^\\]]+\\]|:[\\w-]+/g, ' ').match(/(^|[\\s>+~])[a-z][\\w-]*/gi) || []).length + pseudoElements;
  return [ids + extra[0], classes + extra[1], elements + extra[2]];
}
function compare(a, b) {
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] - b[i];
  return 0;
}
const selectors = ['p', '.card p', 'ul li.active', '#menu a:hover', 'a[href^="https"]', 'p::first-line', ':is(#hero, .banner) h2', ':where(#hero) h2', 'nav > ul li + li'];
for (const sel of selectors) console.log(sel.padEnd(24), '(' + specificity(sel).join(',') + ')');
const winner = ['.card p', 'ul li.active', 'main .card p.lead'].map((s) => [s, specificity(s)]).sort((a, b) => compare(a[1], b[1])).at(-1);
console.log('wins among .card p / ul li.active / main .card p.lead:', winner[0], '(' + winner[1].join(',') + ')');`,
      output: `p                        (0,0,1)
.card p                  (0,1,1)
ul li.active             (0,1,2)
#menu a:hover            (1,1,1)
a[href^="https"]         (0,1,1)
p::first-line            (0,0,2)
:is(#hero, .banner) h2   (1,0,1)
:where(#hero) h2         (0,0,1)
nav > ul li + li         (0,0,4)
wins among .card p / ul li.active / main .card p.lead: main .card p.lead (0,2,2)`,
      runnable: true,
      steps: [
        'Save as specificity.js and run node specificity.js (Node 18 or later; written for Node 24).',
        'Each selector gets an (ids, classes, elements) score; pseudo-elements like ::first-line count as elements, and :where() adds nothing.',
        'The calculator covers the cases in the list, not every selector grammar; browser developer tools show the real specificity when you hover a selector.',
      ],
    },
    {
      title: 'Why z-index 9999 does not work',
      level: 'advanced',
      language: 'css',
      filename: 'stacking.css',
      code: `/* HTML: <header class="site-header">...</header>
         <main class="page"><div class="dropdown">Menu</div></main> */
.site-header {
  position: sticky;
  top: 0;
  z-index: 10;
}

.page {
  transform: translateZ(0); /* creates a new stacking context (so do opacity < 1, filter, isolation) */
}

.dropdown {
  position: absolute;
  z-index: 9999; /* only competes with siblings inside .page's stacking context */
}

/* Fix 1: remove the transform from .page if it is not needed */
/* Fix 2: give .page itself a z-index above the header */
.page.fixed { position: relative; z-index: 11; transform: none; }
/* Fix 3: render the dropdown in an overlay container at the end of body (Angular CDK Overlay does this) */`,
      output: `Result (illustrative):
Before: the dropdown is drawn under the sticky header despite z-index 9999,
because the whole .page context (z-index auto, level 0) sits below the header (z-index 10).
After any fix: the dropdown appears above the header.`,
      steps: [
        'Reproduce it in a page with a sticky header and a dropdown inside a transformed container.',
        'z-index values are compared only between elements in the same stacking context; a child can never escape its parent\'s level.',
        'In the browser\'s 3D view or Layers panel you can see which elements create stacking contexts.',
      ],
    },
  ],
  lineByLine: [
    { code: 'box-sizing: border-box;', note: 'makes width include padding and border' },
    { code: 'grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr));', note: 'responsive columns without media queries' },
    { code: '@layer reset, components, utilities;', note: 'declares cascade layers so later layers win regardless of specificity' },
  ],
  realWorld: [
    'At TUC, CSS follows HTML in the full-stack path; responsive landing pages and the dark and light themes of this platform are examples you can discuss in interviews.',
  ],
  mistakes: [
    { mistake: 'Increasing z-index to 9999 when an element hides behind another', fix: 'Find the stacking contexts involved and fix the context, not the number.' },
    { mistake: 'Fighting specificity with !important everywhere', fix: 'Lower selector specificity, use cascade layers or component-scoped styles, and keep !important for utilities.' },
    { mistake: 'Animating width, height or top, which forces layout on every frame', fix: 'Animate transform and opacity, which the compositor can handle without layout.' },
  ],
  bestPractices: [
    'Explain specificity as a three-part score, not a single number.',
    'Choose flexbox for one direction and grid for rows and columns together.',
    'Respect user preferences such as reduced motion and colour scheme.',
  ],
  interview: [
    { level: 'beginner', question: 'In an interview, how would you explain the CSS box model and box-sizing?', answer: 'Every element is a box made of content, padding, border and margin; with box-sizing content-box the width covers only content, while border-box includes padding and border.' },
    { level: 'beginner', question: 'What is the difference between relative, absolute, fixed and sticky positioning?', answer: 'Relative offsets from its normal place, absolute positions against the nearest positioned ancestor, fixed against the viewport, and sticky acts relative until a scroll threshold then sticks.' },
    { level: 'intermediate', question: 'When do you use flexbox and when grid?', answer: 'Flexbox lays items out along one axis and suits toolbars and centring; grid controls rows and columns together and suits page layouts and card grids.' },
    { level: 'intermediate', question: 'How does CSS decide which rule applies when several match?', answer: 'By the cascade: origin and !important, then cascade layers, then specificity, then source order, with inline styles beating normal selectors.' },
    { level: 'advanced', question: 'What creates a stacking context?', answer: 'The root, positioned elements with a z-index, and properties like opacity below 1, transform, filter, isolation: isolate and position fixed or sticky; children are layered only within it.' },
    { level: 'scenario', question: 'A dropdown appears behind a sticky header even with z-index 9999. How do you fix it?', answer: 'Identify the ancestor that created a stacking context below the header, then remove that property, raise the ancestor\'s z-index, or render the dropdown in an overlay at the body level.' },
    { level: 'production', question: 'How do you make animations smooth on low-end phones?', answer: 'Animate only transform and opacity, avoid layout-triggering properties, use will-change sparingly, keep animations short, and honour prefers-reduced-motion.' },
    { level: 'advanced', question: 'What are CSS custom properties and how do they differ from Sass variables?', answer: 'Custom properties are runtime values that cascade and can change with media queries or JavaScript, which suits theming; Sass variables are replaced at build time.' },
    { level: 'scenario', question: 'Styles from one Angular component are leaking into another. What could cause it?', answer: 'Use of ::ng-deep, ViewEncapsulation.None or global styles in styles.scss with broad selectors; scope selectors to the component host or move shared styles into a deliberate layer.' },
    { level: 'production', question: 'How would you implement dark and light themes for a large application?', answer: 'Define semantic colour tokens as custom properties on the root, switch them with a data attribute or prefers-color-scheme, check contrast for both themes and avoid hard-coded colours in components.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Layout drill', task: 'Build the same three-column layout once with flexbox and once with grid, then make it collapse to one column on phones.', expected: 'Two implementations and a short note on which you would choose and why.' },
    { level: 'intermediate', title: 'Stacking context lab', task: 'Create a page where a modal hides behind a header, then fix it three different ways.', expected: 'Screenshots before and after with the stacking context explained in one sentence each.' },
    { level: 'advanced', title: 'Theme tokens', task: 'Implement light and dark themes with custom properties and verify contrast ratios of text and controls.', expected: 'Every text and control colour meets WCAG AA in both themes, measured with a contrast checker.' },
  ],
  quiz: [
    { question: 'Which selector has higher specificity: #nav a or .menu .item a?', options: ['.menu .item a', '#nav a', 'They are equal', 'Whichever comes last'], answer: 1, explanation: '#nav a scores (1,0,1) and .menu .item a scores (0,2,1); the id part is compared first, so #nav a wins.' },
    { question: 'What does :where(.card) p contribute for the :where() part?', options: ['One class', 'One id', 'Nothing', 'One element'], answer: 2, explanation: ':where() always has zero specificity, which makes it useful for easily overridable base styles.' },
    { question: 'Which properties are cheapest to animate?', options: ['width and height', 'top and left', 'transform and opacity', 'margin and padding'], answer: 2, explanation: 'transform and opacity can be handled by the compositor without recalculating layout or repainting.' },
  ],
  diagrams: ['css-box-model'],
};
