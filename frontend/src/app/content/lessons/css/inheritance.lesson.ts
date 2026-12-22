import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'css',
  topicId: 'inheritance',
  title: 'Inheritance',
  level: 'beginner',
  minutes: 25,
  summary: 'Why text styles pass from parent to child while borders do not, and how inherit, initial, unset and revert give you control.',

  definition: [
    'Inheritance means that an element takes the value of a property from its parent when no rule sets that property on the element itself.',
    'Only some properties inherit. Most of them concern text: `color`, `font-family`, `line-height`, `text-align`. Properties for boxes, such as `border`, `padding`, `width` and `background`, do not.',
  ],
  why: [
    'You can set a font once on `body`, and the whole page uses it. Without inheritance, every element would need its own rule.',
    'It would be strange if everything inherited. A border on a card would then appear around every paragraph and word inside it.',
  ],
  internals: [
    'For each property on each element, the browser first looks for a winning declaration. If there is none, an inherited property takes the parent\'s computed value, and any other property takes its initial value from the specification.',
    'The computed value is passed on, not the text you wrote. With `font-size: 1.5em` on a parent, the child inherits the result in pixels. With `line-height: 1.5`, the number itself is inherited, so each child multiplies it by its own font size. With `line-height: 1.5em`, the fixed pixel result is inherited.',
    'Form controls are a special case. Browser stylesheets set `font` and `color` on `button`, `input`, `select` and `textarea` directly, so those elements do not take on the page font by themselves.',
    'Custom properties inherit by default, which makes theming by area possible. `@property` with `inherits: false` switches that off.',
    'Inheritance follows the DOM tree. An element moved elsewhere visually with `position: fixed` still inherits from its DOM parent.',
  ],
  syntax: [
    {
      title: 'The keywords for every property',
      level: 'beginner',
      language: 'css',
      code: `.a { border: inherit; }        /* take the parent's value */
.b { color: initial; }         /* the specification's default */
.c { display: unset; }         /* inherit if it normally inherits, else initial */
.d { display: revert; }        /* back to the browser stylesheet */
.e { color: revert-layer; }    /* back to the previous cascade layer */

.f { all: unset; }             /* every property at once, except direction, unicode-bidi and variables */

button, input, select, textarea { font: inherit; color: inherit; }`,
    },
  ],
  examples: [
    {
      title: 'What passes down and what does not',
      level: 'beginner',
      language: 'html',
      filename: 'inherit.html',
      code: `<style>
  .card { color: rgb(53, 56, 205); border: 2px solid black; padding: 10px; font-weight: 700; }
</style>

<div class="card">
  <p>Text <a href="#x">link</a></p>
</div>

<script>
  const p = getComputedStyle(document.querySelector('p'));
  console.log('p color', p.color, '| weight', p.fontWeight);
  console.log('p border', p.borderTopWidth, '| padding', p.paddingTop);
  console.log('a inherits?', getComputedStyle(document.querySelector('a')).color === p.color);
</script>`,
      output: `p color rgb(53, 56, 205) | weight 700
p border 0px | padding 0px
a inherits? false`,
      steps: [
        'The paragraph has no colour rule, so it inherits blue and bold from the card.',
        'Border and padding do not inherit. The paragraph gets the initial value, 0.',
        'The link is not blue-violet like the text. The browser stylesheet sets a link colour directly, and a direct rule beats inheritance.',
        'To make links follow the text, write `a { color: inherit; }`.',
      ],
    },
    {
      title: 'The line-height trap',
      level: 'intermediate',
      language: 'html',
      filename: 'line-height.html',
      code: `<style>
  .number { font-size: 16px; line-height: 1.5; }
  .em     { font-size: 16px; line-height: 1.5em; }
  h2      { font-size: 40px; }
</style>

<div class="number"><h2>Number</h2></div>
<div class="em"><h2>Em</h2></div>

<script>
  for (const h of document.querySelectorAll('h2')) {
    console.log(h.textContent, getComputedStyle(h).lineHeight);
  }
</script>`,
      output: `Number 60px
Em 24px`,
      steps: [
        'In the first box the number 1.5 is inherited, and the heading calculates 40 × 1.5 = 60px.',
        'In the second, `1.5em` is calculated on the parent: 16 × 1.5 = 24px. That fixed value is inherited.',
        'A 40px heading with 24px lines overlaps itself when it wraps.',
        'So write `line-height` without a unit.',
      ],
    },
    {
      title: 'initial, unset and revert on real elements',
      level: 'advanced',
      language: 'html',
      filename: 'keywords.html',
      code: `<style>
  section { color: rgb(0, 128, 0); }
  .initial { display: initial; color: initial; }
  .unset   { display: unset;   color: unset; }
  .revert  { display: revert;  color: revert; }
</style>

<section>
  <div class="initial">A</div>
  <div class="unset">B</div>
  <div class="revert">C</div>
</section>

<script>
  for (const div of document.querySelectorAll('div')) {
    const { display, color } = getComputedStyle(div);
    console.log(div.className.padEnd(8), display.padEnd(7), color);
  }
</script>`,
      output: `initial  inline  rgb(0, 0, 0)
unset    inline  rgb(0, 128, 0)
revert   block   rgb(0, 128, 0)`,
      steps: [
        'The initial value of `display` is `inline`. A `<div>` is a block only because the browser stylesheet says so.',
        '`initial` therefore makes the div inline and the text black, ignoring the parent.',
        '`unset` treats each property by its nature: `display` does not inherit, so it becomes `inline`, and `color` inherits green.',
        '`revert` removes your styles and keeps the browser\'s: `display` is `block` again, and `color` is inherited.',
        'For undoing your own rules, `revert` is usually the one you want.',
      ],
    },
  ],
  lineByLine: [
    { code: 'button, input, select, textarea { font: inherit; }', note: 'Makes form controls use the page font. Nearly every reset includes it.' },
    { code: 'line-height: 1.5;', note: 'Each element calculates its own height from this number.' },
    { code: 'display: revert;', note: 'Returns to the browser default for that element.' },
    { code: 'all: unset;', note: 'Also removes the focus outline, so add a new one.' },
  ],
  realWorld: [
    'Component themes work through inherited custom properties: setting `--accent` on a section recolours everything inside it.',
    'Inherited properties and custom properties pass into shadow DOM, while ordinary selectors do not. Web components are themed this way.',
    '`currentColor` uses the element\'s own `color`, which is often inherited, so SVG icons with `stroke="currentColor"` match the text around them.',
  ],
  mistakes: [
    { mistake: 'Expecting a button to use the page font.', fix: 'Add `font: inherit` to form controls.' },
    { mistake: 'Writing `* { color: … }` or `* { font-family: … }`.', fix: 'This matches every element directly and stops inheritance. Set it on `body`.' },
    { mistake: 'Using `initial` to undo a style.', fix: '`display: initial` gives `inline`, not the normal display. Use `revert`.' },
    { mistake: 'Believing that `background` is inherited.', fix: 'It is not. The child is transparent, so the parent shows through.' },
    { mistake: 'Nesting `em` font sizes.', fix: '`1.2em` inside `1.2em` gives 1.44. Use `rem`.' },
  ],
  bestPractices: [
    'Set text styles high in the tree, on `body` or a section.',
    'Use `inherit` for links in headings and for controls.',
    'Write unitless line heights.',
    'Avoid the universal selector for inherited properties.',
    'In DevTools, look for the "Inherited from" section in the Styles panel.',
  ],
  interview: [
    { level: 'beginner', question: 'What is inheritance in CSS?', answer: 'It is the passing of property values from a parent to its children when the child has no value of its own. It mainly applies to text properties such as `color`, `font` and `line-height`. Layout properties such as `margin`, `border` and `width` do not inherit.' },
    { level: 'beginner', question: 'Why does a button not use the font set on body?', answer: 'The browser\'s own stylesheet sets a font on form controls, and a rule on the element beats an inherited value. Add `button, input, select, textarea { font: inherit; }` to make them follow the page.' },
    { level: 'intermediate', question: 'Explain inherit, initial, unset and revert.', answer: '`inherit` takes the parent\'s value for any property. `initial` uses the default in the specification, such as `display: inline`. `unset` acts like `inherit` for inherited properties and like `initial` for the others. `revert` goes back to the browser stylesheet, so a `<div>` is a block again.' },
    { level: 'intermediate', question: 'Why should line-height have no unit?', answer: 'A number is inherited as a factor, and each element multiplies it by its own font size. With `em` or `%`, the parent\'s calculated pixel value is inherited, so large headings get lines that are too tight and small text gets lines that are too loose.' },
    { level: 'advanced', question: 'Which value is inherited: specified, computed or used?', answer: 'The computed value. Relative lengths are already resolved, so a child of `font-size: 2em` inherits pixels, not `2em`. Percentages that depend on layout stay percentages at this stage: with `width: inherit`, a child of a parent at 50% also gets 50%, of a different containing block. That explains many surprises with inherited widths.' },
    { level: 'scenario', question: 'Text inside a card is unexpectedly grey, and no rule on the text sets a colour. How do you find the reason?', answer: 'Select the text element in DevTools and search the Computed panel for `color`. Open the entry to see where it comes from, or look in the Styles panel under "Inherited from …". The colour comes from the nearest ancestor with a value. If it is set on an ancestor for another reason, move that rule to the elements that need it, instead of resetting the colour further down.' },
    { level: 'production', question: 'How would you build theming that works across component boundaries?', answer: 'Define semantic custom properties such as `--color-text` and `--color-surface` on the root. Components use only those and never raw colours. Because they inherit, any container can set a different theme, including for web components inside shadow DOM. Give fallbacks with `var(--x, value)`, register properties with `@property` if they need a type or must not inherit, and test contrast for every theme automatically.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Predict and check', task: 'For ten properties, guess whether they inherit, then test with a parent and a child.', expected: 'A table with guess and result, and a rule of thumb in your own words.' },
    { level: 'intermediate', title: 'Base styles', task: 'Write typography for a page using at most three rules, relying on inheritance.', expected: 'Text, links, buttons and inputs all use the right font and colour.' },
    { level: 'advanced', title: 'Theme an area', task: 'Create a dark section inside a light page by changing only custom properties on its wrapper.', expected: 'Components inside adapt without any new selectors.' },
  ],
  quiz: [
    { question: 'Which property is inherited by default?', options: ['border', 'padding', 'color', 'width'], answer: 2, explanation: 'Colour is a text property and inherits. The others describe the box.' },
    { question: 'What does display: initial do to a <div>?', options: ['Keeps it a block', 'Makes it inline', 'Hides it', 'Copies the parent'], answer: 1, explanation: 'The initial value of display is inline. revert would restore the block default.' },
    { question: 'A parent has font-size 10px and line-height 2em. What line height does a child with font-size 30px get?', options: ['20px', '60px', '30px', '2em of 30px'], answer: 0, explanation: 'The em value is calculated on the parent as 20px, and that result is inherited.' },
  ],
  diagrams: ['html-dom-tree'],
};
