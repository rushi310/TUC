import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'css',
  topicId: 'pseudo-classes',
  title: 'Pseudo-classes',
  level: 'beginner',
  minutes: 30,
  summary: 'Styling by state and position: hover, focus-visible, nth-child, :not() and the form states, without adding classes by hand.',

  definition: [
    'A pseudo-class starts with one colon and selects elements by a condition that is not written in the HTML: the pointer is over a link, a field is invalid, or an item is the third in its list.',
    'It behaves like a class that the browser adds and removes for you.',
  ],
  why: [
    'Interfaces must show their state. A button should react when pressed, and a keyboard user must see where the focus is.',
    'Without pseudo-classes, JavaScript would have to watch every event and update classes.',
  ],
  internals: [
    'Each pseudo-class has the specificity of a class. Exceptions are `:is()`, `:not()` and `:has()`, which take the weight of their argument, and `:where()`, which has none.',
    '`:focus` matches whenever an element has focus. `:focus-visible` matches only if the browser thinks a focus ring is helpful: after keyboard navigation, and always for text fields.',
    '`:nth-child(an + b)` counts all siblings, starting from 1, and then checks whether the element also matches the rest of the selector. `p:nth-child(2)` means "a paragraph that is the second child", not "the second paragraph". `:nth-child(2 of .x)` counts only elements that match `.x`.',
    'Link states have equal weight, so their order matters: `:link`, `:visited`, `:hover`, `:active`.',
    'For privacy, `:visited` can change only a few colours, and scripts always see the unvisited style.',
  ],
  syntax: [
    {
      title: 'Common pseudo-classes',
      level: 'beginner',
      language: 'css',
      code: `a:hover { }                      /* pointer over the element */
a:active { }                     /* while pressed */
button:focus-visible { }         /* keyboard focus */
.field:focus-within { }          /* something inside has focus */

li:first-child { }
li:last-child { }
li:nth-child(odd) { }            /* 1, 3, 5 … */
li:nth-child(3n + 1) { }         /* 1, 4, 7 … */
li:nth-child(-n + 3) { }         /* the first three */
p:nth-of-type(2) { }             /* second p among its siblings */

li:not(:last-child) { }
input:disabled { }
input:checked { }
input:user-invalid { }           /* invalid after the user has tried */
p:empty { }`,
    },
  ],
  examples: [
    {
      title: 'Zebra rows and separators',
      level: 'beginner',
      language: 'html',
      filename: 'zebra.html',
      code: `<style>
  ul { list-style: none; padding: 0; }
  li:nth-child(even) { background: rgb(238, 242, 255); }
  li:not(:last-child) { border-bottom: 1px solid rgb(208, 213, 221); }
</style>

<ul>
  <li>HTML</li>
  <li>CSS</li>
  <li>JavaScript</li>
</ul>

<script>
  for (const li of document.querySelectorAll('li')) {
    const s = getComputedStyle(li);
    console.log(li.textContent, '| shaded:', s.backgroundColor === 'rgb(238, 242, 255)', '| line:', s.borderBottomWidth);
  }
</script>`,
      output: `HTML | shaded: false | line: 1px
CSS | shaded: true | line: 1px
JavaScript | shaded: false | line: 0px`,
      steps: [
        '`even` matches positions 2, 4, 6 and so on.',
        '`:not(:last-child)` draws a line under every item except the last.',
        'If items are added or removed, the pattern adapts by itself.',
      ],
    },
    {
      title: 'nth-child compared with nth-of-type',
      level: 'intermediate',
      language: 'html',
      filename: 'nth.html',
      code: `<article>
  <h2>Title</h2>
  <p>One</p>
  <p class="tip">Two</p>
  <p class="tip">Three</p>
</article>

<script>
  const text = (selector) =>
    [...document.querySelectorAll(selector)].map((el) => el.textContent).join(', ') || 'nothing';

  console.log('p:nth-child(2)        ', text('p:nth-child(2)'));
  console.log('p:nth-of-type(2)      ', text('p:nth-of-type(2)'));
  console.log('p:first-child         ', text('p:first-child'));
  console.log('p:first-of-type       ', text('p:first-of-type'));
  console.log(':nth-child(1 of .tip) ', text(':nth-child(1 of .tip)'));
</script>`,
      output: `p:nth-child(2)         One
p:nth-of-type(2)       Two
p:first-child          nothing
p:first-of-type        One
:nth-child(1 of .tip)  Two`,
      steps: [
        'The second child of the article is "One", because the heading is the first child.',
        '`nth-of-type` counts only paragraphs, so the second is "Two".',
        'The first child is a heading, so `p:first-child` finds nothing.',
        '`of .tip` filters first and counts afterwards. It finds the first tip.',
      ],
    },
    {
      title: 'Form states without JavaScript',
      level: 'advanced',
      language: 'html',
      filename: 'form-states.html',
      code: `<style>
  .field { border-left: 4px solid transparent; padding-left: 8px; }
  .field:focus-within { border-color: rgb(53, 56, 205); }
  input:user-invalid { border-color: rgb(180, 35, 24); }
  input:invalid { background: rgb(255, 250, 235); }
  button:disabled { opacity: 0.5; }
</style>

<form>
  <div class="field">
    <label for="email">Email</label>
    <input id="email" type="email" required />
  </div>
  <button type="submit" disabled>Send</button>
</form>

<script>
  const input = document.getElementById('email');
  const field = document.querySelector('.field');
  const report = (step) =>
    console.log(step, '| invalid', input.matches(':invalid'), '| user-invalid', input.matches(':user-invalid'),
      '| focus-within', field.matches(':focus-within'));

  report('on load');
  input.focus();
  report('focused');
  input.value = 'asha@example.com';
  report('filled ');
</script>`,
      output: `on load | invalid true | user-invalid false | focus-within false
focused | invalid true | user-invalid false | focus-within true
filled  | invalid false | user-invalid false | focus-within true`,
      steps: [
        'An empty required field is `:invalid` from the start, so red styling on `:invalid` would accuse the user before they type.',
        '`:user-invalid` waits until the user has edited and left the field or tried to submit.',
        '`:focus-within` matches the wrapper while something inside it has focus.',
        '`matches()` tests an element against any selector.',
        'Colour alone is not enough. Add an error text too.',
      ],
    },
  ],
  lineByLine: [
    { code: 'li:nth-child(3n + 1)', note: 'n runs 0, 1, 2 …, which gives 1, 4, 7.' },
    { code: 'li:nth-child(-n + 3)', note: 'Gives 3, 2, 1: the first three.' },
    { code: 'button:focus-visible', note: 'Shows a ring for keyboard users, and normally not after a mouse click.' },
    { code: '.field:focus-within', note: 'A parent reacts to focus inside it.' },
  ],
  realWorld: [
    'Design systems describe each control in all its states: default, hover, focus, active and disabled.',
    'On touch screens, hover can stay active after a tap. Wrapping hover styles in `@media (hover: hover)` avoids this.',
    'Data tables use `tr:nth-child(even)` so that long rows are easier to follow.',
  ],
  mistakes: [
    { mistake: 'Removing the outline with `:focus { outline: none; }`.', fix: 'Style `:focus-visible` with a clear outline. Keyboard users depend on it.' },
    { mistake: 'Reading `p:nth-child(2)` as "the second paragraph".', fix: 'Use `:nth-of-type(2)` or `:nth-child(2 of p)`.' },
    { mistake: 'Showing errors with `:invalid` on page load.', fix: 'Use `:user-invalid`.' },
    { mistake: 'Hiding important controls until hover.', fix: 'Touch and keyboard users cannot hover. Show them on focus as well, or always.' },
    { mistake: 'Writing `:hover` before `:visited`.', fix: 'Keep the order link, visited, hover, active.' },
  ],
  bestPractices: [
    'Style hover and focus-visible together, but make focus clearer.',
    'Give every interactive element a visible focus style with a contrast of 3:1.',
    'Use structural pseudo-classes for decoration, not for meaning.',
    'Prefer native states such as `:checked` and `:disabled` to extra classes.',
    'Use "Force element state" in DevTools to inspect hover and focus.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a pseudo-class? Give some examples.', answer: 'It is a keyword with one colon that selects elements by state or position. Examples are `:hover`, `:focus-visible`, `:checked`, `:disabled`, `:first-child` and `:nth-child(2)`. It has the specificity of a normal class.' },
    { level: 'beginner', question: 'What does li:nth-child(odd) select?', answer: 'Every list item in an odd position among its siblings: first, third, fifth and so on. It equals `:nth-child(2n + 1)`. Counting starts at 1.' },
    { level: 'intermediate', question: 'What is the difference between :focus and :focus-visible?', answer: '`:focus` matches on every focus, including a mouse click. `:focus-visible` matches when the browser decides a visible indicator is useful, mainly for keyboard use and for text inputs. It lets you show a strong ring to keyboard users without it appearing on every click.' },
    { level: 'intermediate', question: 'How does :nth-child differ from :nth-of-type?', answer: '`:nth-child` counts all siblings and then checks the type. `:nth-of-type` counts only siblings with the same element name. With a heading followed by two paragraphs, `p:nth-child(2)` is the first paragraph, while `p:nth-of-type(2)` is the second. `:nth-child(2 of .x)` counts by any selector.' },
    { level: 'advanced', question: 'Why are the styles allowed for :visited restricted?', answer: 'A site could otherwise discover which pages you have visited, by placing links and reading their style or size. Browsers therefore allow only colour changes and make `getComputedStyle` report the unvisited values. Newer browser versions also limit visited state to links clicked from the same site.' },
    { level: 'scenario', question: 'On phones, a button keeps its hover colour after being tapped. How do you fix it?', answer: 'Touch browsers imitate hover on tap, and it remains until another tap. Put hover styles inside `@media (hover: hover) and (pointer: fine)`, so they apply only to devices with a real pointer. Use `:active` for feedback while pressing, and keep `:focus-visible` outside the media query.' },
    { level: 'production', question: 'How do you make sure every component has proper focus styles?', answer: 'Define one focus style with tokens in the base layer, such as an outline of 2px with an offset, and apply it to `:focus-visible` globally. Forbid `outline: none` with a lint rule. Show each state in the component library and compare screenshots automatically. Test a keyboard journey through key pages, and check forced-colours mode, where outlines remain but shadows vanish.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Button states', task: 'Style a button for hover, focus-visible, active and disabled.', expected: 'All four states look different, and the focus ring appears with the Tab key.' },
    { level: 'intermediate', title: 'nth patterns', task: 'In a grid of 12 boxes select: every third, the first four, the last two, and all except the first.', expected: 'Four selectors without any classes.' },
    { level: 'advanced', title: 'CSS-only form feedback', task: 'Build a form whose fields show hints on focus and errors only after use.', expected: 'No errors appear on load, and messages are connected for screen readers.' },
  ],
  quiz: [
    { question: 'Which items does li:nth-child(3n) select in a list of 7?', options: ['1, 4, 7', '3, 6', '3 only', '1, 2, 3'], answer: 1, explanation: '3n gives 3, 6, 9 and so on. Position 0 does not exist.' },
    { question: 'When does an empty required field match :user-invalid?', options: ['On page load', 'After the user interacted with it or tried to submit', 'Never', 'Only after a reload'], answer: 1, explanation: ':invalid matches at once, while :user-invalid waits for interaction.' },
    { question: 'Which pseudo-class styles a wrapper when an input inside has focus?', options: [':focus', ':focus-visible', ':focus-within', ':target'], answer: 2, explanation: ':focus-within matches an element if it or any descendant has focus.' },
  ],
  diagrams: [],
};
