import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'css',
  topicId: 'selectors',
  title: 'Selectors',
  level: 'beginner',
  minutes: 30,
  summary: 'Choosing elements by type, class, id and attribute, grouping selectors, and shortening them with :is() and :where().',

  definition: [
    'A selector is a pattern that says which elements a rule applies to. `p` matches every paragraph, `.error` every element with that class, and `#menu` the element with that id.',
    'Simple selectors can be joined without spaces to demand several things at once. `input.large[required]` matches an input that has the class `large` and the `required` attribute.',
  ],
  why: [
    'Selectors connect your design to your content. Good ones are short and survive changes in the HTML. Poor ones break when someone wraps an element in another `<div>`.',
    'The same syntax is used by `querySelector` in JavaScript and by testing tools, so it is worth learning well.',
  ],
  internals: [
    'Browsers read a selector from right to left. For `.menu a`, they first take each link and then look upwards for `.menu`. This rejects most elements quickly.',
    'Class names and ids are case-sensitive. Element names in HTML are not.',
    'Every selector has a weight, called specificity. Ids weigh more than classes, attributes and pseudo-classes, which weigh more than element names. `:where()` always weighs zero, while `:is()` takes the weight of its strongest argument.',
    'In a comma-separated list, one invalid selector cancels the complete rule. `:is()` and `:where()` are forgiving and simply skip arguments they do not understand.',
  ],
  syntax: [
    {
      title: 'Basic selectors',
      level: 'beginner',
      language: 'css',
      code: `p { }                        /* type */
.card { }                    /* class */
#main { }                    /* id */
* { }                        /* everything */
h1, h2, h3 { }               /* grouping */
p.intro { }                  /* both conditions */
.btn.primary { }             /* both classes */

[disabled] { }               /* attribute exists */
[type="email"] { }           /* exact value */
[class~="active"] { }        /* one word in a space-separated list */
[href^="https:"] { }         /* starts with */
[href$=".pdf"] { }           /* ends with */
[href*="example"] { }        /* contains */
[lang|="en"] { }             /* "en" or begins with "en-" */
[type="a" s] { }             /* compare with exact case */

:is(h1, h2, h3) a { }        /* shorter lists */
:where(ul, ol) { }           /* same, with zero weight */`,
    },
  ],
  examples: [
    {
      title: 'Type, class and id',
      level: 'beginner',
      language: 'html',
      filename: 'basic.html',
      code: `<style>
  p { color: gray; }
  .important { color: crimson; font-weight: 700; }
  #footer-note { font-size: 12px; }
</style>

<p>Ordinary paragraph</p>
<p class="important">Pay before Friday</p>
<span class="important">Last day</span>
<p id="footer-note">Prices include tax</p>`,
      output: `Ordinary paragraph   gray
Pay before Friday    crimson, bold
Last day             crimson, bold
Prices include tax   gray, 12px`,
      steps: [
        '`p` sets gray on every paragraph.',
        '`.important` works on any element type, so it also matches the `<span>`.',
        'For the second paragraph both rules match. The class is more specific, so crimson wins.',
        'The last paragraph gets its colour from `p` and its size from the id rule.',
      ],
    },
    {
      title: 'Attribute selectors for links and forms',
      level: 'intermediate',
      language: 'html',
      filename: 'attributes.html',
      code: `<style>
  a[href$=".pdf" i]::after { content: " (PDF)"; }
  a[href^="http"]:not([href*="academy.example.com"])::after { content: " ↗"; }
  input[required] { border-left: 4px solid #3538cd; }
  [data-status="late"] { color: #b42318; }
</style>

<a href="/files/syllabus.PDF">Syllabus</a>
<a href="https://academy.example.com/help">Help</a>
<a href="https://developer.mozilla.org/">MDN</a>
<input aria-label="Name" required />
<p data-status="late">Fee overdue</p>

<script>
  for (const a of document.querySelectorAll('a')) {
    console.log(a.textContent, '|', getComputedStyle(a, '::after').content);
  }
</script>`,
      output: `Syllabus | " (PDF)"
Help | none
MDN | " ↗"`,
      steps: [
        '`$=` compares the end of the value, and the `i` makes it ignore case, so `.PDF` matches.',
        'The second rule wants links starting with "http" that do not contain the site\'s own address. Only MDN qualifies.',
        'No class had to be added to the HTML.',
        'Matching is done on the text of the attribute, not on the resolved address. A relative link never starts with "http".',
      ],
    },
    {
      title: ':is() and :where() compared',
      level: 'advanced',
      language: 'html',
      filename: 'is-where.html',
      code: `<style>
  /* library styles: easy to override */
  :where(.prose) :where(h2, h3) { color: gray; }
  /* same match, but takes the weight of #x */
  :is(.box, #x) em { color: green; }

  h2 { color: blue; }        /* one type selector */
  .box em { color: red; }    /* class + type, written later */
</style>

<div class="prose"><h2>Title</h2></div>
<div class="box"><em>Text</em></div>

<script>
  console.log('h2', getComputedStyle(document.querySelector('h2')).color);
  console.log('em', getComputedStyle(document.querySelector('em')).color);
</script>`,
      output: `h2 rgb(0, 0, 255)
em rgb(0, 128, 0)`,
      steps: [
        'Both parts of the first selector are inside `:where()`, so it weighs nothing. A plain `h2` overrides it.',
        'Inside `:is()`, the strongest argument counts, even if it is not the one that matched. `#x` gives this selector the weight of an id.',
        'So `.box em` loses although it is written later.',
        'Use `:where()` for defaults that others should override, and avoid ids inside `:is()`.',
      ],
    },
  ],
  lineByLine: [
    { code: 'p.intro', note: 'No space: a paragraph that has the class. With a space it would be an `.intro` element inside a paragraph.' },
    { code: '[class~="active"]', note: 'Matches a whole word, the same as `.active`. `*=` would also match "inactive".' },
    { code: 'a[href$=".pdf" i]', note: 'The `i` ignores case.' },
    { code: ':where(ul, ol)', note: 'Zero specificity, which is ideal for resets.' },
  ],
  realWorld: [
    'CSS resets and frameworks wrap their defaults in `:where()`, so a single class in your project can override them.',
    'Styling by ARIA state, such as `[aria-expanded="true"]`, keeps the design and the accessibility information in step.',
    'End-to-end tests should find elements by role and text, or by a `data-testid` attribute, rather than by styling classes that may change.',
  ],
  mistakes: [
    { mistake: 'Confusing `.a .b` with `.a.b`.', fix: 'The space means "inside". Without it, one element needs both classes.' },
    { mistake: 'Styling with ids.', fix: 'Use classes. Ids are hard to override and cannot be reused.' },
    { mistake: 'Copying long paths such as `div.main > div:nth-child(3) > ul li a`.', fix: 'Add a class to the target. Long paths break with every change of the HTML.' },
    { mistake: 'Using `[class*="col"]` too freely.', fix: 'It also matches "color" and "protocol". Use a precise class.' },
    { mistake: 'Starting a class name with a digit.', fix: '`.2col` is invalid. Use a letter first, as in `.col-2`.' },
  ],
  bestPractices: [
    'Give most rules a single class selector.',
    'Name classes by purpose, such as `.alert-error`, and not by look, such as `.red`.',
    'Use attribute selectors for states that already exist in the HTML.',
    'Group selectors that share the same declarations.',
    'Keep defaults weak with `:where()`.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between a class and an id selector?', answer: '`.name` matches every element with that class, and an element can have many classes. `#name` matches the one element with that id. An id has much higher specificity, which makes it difficult to override, so classes are preferred for styling.' },
    { level: 'beginner', question: 'What is the difference between ".a.b" and ".a .b"?', answer: '`.a.b` matches an element that has both classes. `.a .b` matches an element with class `b` that is inside an element with class `a`, at any depth. The space is the descendant combinator.' },
    { level: 'intermediate', question: 'Which attribute selectors do you know?', answer: '`[a]` tests presence, `[a="x"]` the exact value, `[a~="x"]` one word in a list, `[a^="x"]` the beginning, `[a$="x"]` the end, `[a*="x"]` any part and `[a|="x"]` a language-style prefix. Adding `i` before the bracket ignores case. They weigh the same as a class.' },
    { level: 'intermediate', question: 'What is the difference between :is() and :where()?', answer: 'Both match any selector in their list and ignore invalid ones. They differ in specificity. `:where()` always counts as zero, and `:is()` counts as its most specific argument, even when another argument matched. Use `:where()` for resets and library defaults, and `:is()` to shorten your own rules.' },
    { level: 'advanced', question: 'Why do browsers match selectors from right to left?', answer: 'The browser starts with an element and asks which rules match it. Checking the rightmost part first rejects most rules at once. Going left to right would mean exploring many descendants that may never match. The speed of individual selectors rarely matters today. Invalidation of large areas and layout cost much more.' },
    { level: 'scenario', question: 'You must style a third-party component without changing its HTML, and its class names change with every build. What can you do?', answer: 'Look for stable hooks: semantic elements, `role` and other ARIA attributes, `data-*` attributes, or `::part()` if it uses shadow DOM. Scope the rules to your own wrapper class. If only part of the class name is stable, `[class*="Button_"]` works but is fragile, so add a visual test for it. In the long run, ask the vendor for CSS variables or a theme option.' },
    { level: 'production', question: 'Which selector rules would you enforce in a team, and how?', answer: 'Allow at most one or two classes per selector, no ids, and no element names outside base styles. Allow state through ARIA or data attributes. Enforce it with Stylelint, for example with `selector-max-id` and `selector-max-specificity`, in the editor and in CI. Start with warnings for old files and errors for new ones, and write down the exceptions, such as styling content from a CMS.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Selector hunt', task: 'Write selectors for: all links in the menu, required inputs, PDF links and elements with two given classes. Test them with `querySelectorAll` in the console.', expected: 'Each one returns exactly the intended elements.' },
    { level: 'intermediate', title: 'Simplify', task: 'Take ten long selectors from a project and replace them with single classes.', expected: 'The page is unchanged, and no selector has more than two parts.' },
    { level: 'advanced', title: 'Overridable base styles', task: 'Write base styles for headings, lists and links using only `:where()`.', expected: 'Any single class can override every property.' },
  ],
  quiz: [
    { question: 'Which selector matches <a href="notes.pdf">?', options: ['[href^=".pdf"]', '[href$=".pdf"]', '[href=".pdf"]', '[href~=".pdf"]'], answer: 1, explanation: '$= compares the end of the attribute value.' },
    { question: 'What is the specificity of :where(#main, .card)?', options: ['Same as an id', 'Same as a class', 'Zero', 'Same as a type'], answer: 2, explanation: ':where() and its arguments always contribute nothing.' },
    { question: 'What does "h1, p:unknown" { color: red } do without :is()?', options: ['Styles only h1', 'Styles both', 'Nothing: the whole rule is dropped', 'Styles only p'], answer: 2, explanation: 'One invalid selector in an ordinary list makes the entire rule invalid.' },
  ],
  diagrams: [],
};
