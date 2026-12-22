import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'css',
  topicId: 'combinators',
  title: 'Combinators',
  level: 'beginner',
  minutes: 30,
  summary: 'Selecting elements by their relationship: descendant, child, next sibling, later siblings, and looking the other way with :has().',

  definition: [
    'A combinator stands between two selectors and describes how the elements are related in the DOM tree.',
    'There are four common ones: a space (descendant), `>` (child), `+` (next sibling) and `~` (any later sibling). The `:has()` pseudo-class adds the reverse direction: it selects an element by what it contains or what follows it.',
  ],
  why: [
    'Often an element\'s style depends on where it is. Links in the navigation look different from links in text, and the first paragraph after a heading may need less space above it.',
    'Combinators express this without adding a class to every element, which is useful for content written in an editor.',
  ],
  internals: [
    'The space matches at any depth, and `>` only one level down. Both look at parents, not at the visual position.',
    '`+` and `~` need elements with the same parent and look only forwards. Text and comments between the elements are ignored.',
    'Combinators add no specificity. `.nav a` and `.nav > a` weigh the same.',
    '`:has()` takes the specificity of its strongest argument. Its arguments are relative: `.card:has(> img)` means a card with an image as a direct child. The browser must watch more of the page for changes, so keep the subject narrow rather than writing `body:has(…)` with broad contents.',
  ],
  syntax: [
    {
      title: 'The combinators',
      level: 'beginner',
      language: 'css',
      code: `.article a { }            /* any link inside .article */
.menu > li { }            /* only direct children */
h2 + p { }                /* the paragraph right after an h2 */
h2 ~ p { }                /* all later paragraphs with the same parent */

.card:has(img) { }        /* a card that contains an image */
.card:has(> img) { }      /* …as a direct child */
h2:has(+ p) { }           /* an h2 followed directly by a p */
form:has(:invalid) { }    /* a form with an invalid field */`,
    },
  ],
  examples: [
    {
      title: 'Descendant and child',
      level: 'beginner',
      language: 'html',
      filename: 'menu.html',
      code: `<style>
  .menu li { color: rgb(0, 0, 255); }
  .menu > li { font-weight: 700; }
</style>

<ul class="menu">
  <li id="courses">Courses
    <ul>
      <li id="html" style="font-weight: 400">HTML</li>
    </ul>
  </li>
  <li id="contact">Contact</li>
</ul>

<script>
  console.log('inside .menu:', document.querySelectorAll('.menu li').length);
  console.log('direct children:', document.querySelectorAll('.menu > li').length);
</script>`,
      output: `inside .menu: 3
direct children: 2`,
      steps: [
        '`.menu li` matches all three items, including the nested one.',
        '`.menu > li` matches only Courses and Contact, whose parent is `.menu`.',
        'The nested HTML item would still appear bold, because `font-weight` is inherited from its parent. The inline style stops that.',
        'So `>` limits which elements match, but not what their children inherit.',
      ],
    },
    {
      title: 'Spacing with sibling combinators',
      level: 'intermediate',
      language: 'html',
      filename: 'article.html',
      code: `<style>
  .flow > * { margin: 0; }
  .flow > * + * { margin-top: 16px; }
  .flow > h2 + p { margin-top: 4px; }
  .flow > h2 ~ p { color: rgb(71, 84, 103); }
</style>

<div class="flow">
  <p>Intro</p>
  <h2>Setup</h2>
  <p>Install Node.js.</p>
  <p>Open a terminal.</p>
</div>

<script>
  for (const el of document.querySelectorAll('.flow > *')) {
    const { marginTop, color } = getComputedStyle(el);
    console.log(el.textContent, '|', marginTop, '|', color);
  }
</script>`,
      output: `Intro | 0px | rgb(0, 0, 0)
Setup | 16px | rgb(0, 0, 0)
Install Node.js. | 4px | rgb(71, 84, 103)
Open a terminal. | 16px | rgb(71, 84, 103)`,
      steps: [
        '`* + *` matches every child that has another child before it, so the first one gets no space above.',
        '`h2 + p` matches only the paragraph directly after the heading.',
        'That rule is also more specific, because it names two element types.',
        '`h2 ~ p` matches both paragraphs after the heading, but not the intro, as siblings are only followed forwards.',
      ],
    },
    {
      title: 'Reacting to content with :has()',
      level: 'advanced',
      language: 'html',
      filename: 'has.html',
      code: `<style>
  .card { display: grid; gap: 8px; width: 300px; }
  .card:has(> img) { grid-template-columns: 80px 1fr; }
  .field:has(input:user-invalid) label { color: rgb(180, 35, 24); }
  form:not(:has(:checked)) .total { display: none; }
</style>

<article class="card" id="a"><img src="data:," alt="" width="80" height="80" /><h3>With image</h3></article>
<article class="card" id="b"><h3>Text only</h3></article>

<form>
  <label><input type="checkbox" id="pick" /> Add HTML course</label>
  <p class="total">Total: ₹999</p>
</form>

<script>
  const columns = (id) => getComputedStyle(document.getElementById(id)).gridTemplateColumns;
  console.log('a:', columns('a'), '| b:', columns('b'));

  const total = document.querySelector('.total');
  const visible = () => getComputedStyle(total).display !== 'none';
  console.log('before:', visible());
  document.getElementById('pick').checked = true;
  console.log('after:', visible());
</script>`,
      output: `a: 80px 212px | b: 300px
before: false
after: true`,
      steps: [
        'The card with an image gets two columns. The text-only card keeps one, without an extra class.',
        'The first card is 300px wide: 80px, a gap of 8px and 212px for the text.',
        '`.field:has(input:user-invalid) label` can colour a label that comes before its input, which `+` and `~` cannot do.',
        'The total is hidden while no box in the form is checked.',
        'Before `:has()`, each of these needed JavaScript.',
      ],
    },
  ],
  lineByLine: [
    { code: '.menu > li', note: 'Spaces around `>` are optional. They do not add a descendant combinator.' },
    { code: '.flow > * + *', note: 'A well-known spacing pattern, sometimes called the "lobotomized owl".' },
    { code: 'h2 ~ p', note: 'Matches the `p`, not the `h2`. The last part is always the subject.' },
    { code: '.card:has(> img)', note: 'Matches the card, which is the subject before `:has()`.' },
  ],
  realWorld: [
    'Content from a CMS has no classes, so a wrapper with rules such as `.prose h2 + p` styles it.',
    'Custom checkboxes hide the native input visually and draw the new one with `input:checked + .box`.',
    '`html:has(dialog[open]) { overflow: hidden; }` stops the page from scrolling behind a modal.',
  ],
  mistakes: [
    { mistake: 'Using a descendant selector where a child selector is needed.', fix: 'Nested lists and components are affected as well. Use `>` to limit the reach.' },
    { mistake: 'Expecting `+` or `~` to select a previous element.', fix: 'They look forwards only. Use `:has()`, as in `label:has(+ input:focus)`.' },
    { mistake: 'Expecting `>` to stop inheritance.', fix: 'Colour and font pass to children anyway. Set the value on the nested element.' },
    { mistake: 'Breaking `+` by adding an element in between.', fix: 'Check these rules when the HTML changes, or use a class.' },
    { mistake: 'Chaining many levels.', fix: 'Keep to one combinator where possible.' },
  ],
  bestPractices: [
    'Use `>` for structure inside a component.',
    'For spacing between children, prefer `gap` in flex and grid layouts.',
    'Use a class on the element itself if the relationship is not the point.',
    'Start `:has()` from a specific element.',
    'Give a fallback with `@supports selector(:has(a))` if older browsers matter.',
  ],
  interview: [
    { level: 'beginner', question: 'Name the CSS combinators and what they do.', answer: 'A space selects descendants at any depth, `>` selects direct children, `+` selects the next sibling, and `~` selects all later siblings. They describe the relationship between two elements, and the element on the right is the one that is styled.' },
    { level: 'beginner', question: 'What is the difference between "div p" and "div > p"?', answer: '`div p` matches every paragraph inside a div, however deep. `div > p` matches only paragraphs whose parent is the div. Their specificity is the same, as combinators add nothing.' },
    { level: 'intermediate', question: 'How can CSS add space between items but not before the first one?', answer: 'In a flex or grid container use `gap`. In normal flow use `.list > * + * { margin-top: 16px; }`, which matches every child that has a sibling before it. `:not(:first-child)` does the same. `gap` is clearer because it belongs to the container and cannot collapse.' },
    { level: 'intermediate', question: 'What can :has() do that was impossible before?', answer: 'It selects an element based on its descendants or following siblings, so it works as a parent and previous-sibling selector. Examples are a card that contains an image, a form with an invalid field, or a label before a focused input. It has been supported in all major browsers since the end of 2023.' },
    { level: 'advanced', question: 'What is the performance impact of :has() and how do you limit it?', answer: 'With ordinary selectors a change affects an element, its descendants and later siblings. With `:has()` a change deep in the page can affect ancestors, so the browser must check more. Engines optimise this well, but broad rules such as `body:has(.x)` on a page that changes often can cost time. Start from a narrow subject, prefer `>` or `+` inside, and measure style recalculation in the Performance panel.' },
    { level: 'scenario', question: 'After a colleague wraps inputs in a <div>, your custom checkbox stops working. Why?', answer: 'The design probably uses `input:checked + .box`, and the wrapper means the two are no longer siblings. Move both into the same parent, or use `.wrapper:has(input:checked) .box`. A single checkbox component with its own test keeps the structure in one place. If old browsers are not needed, styling the input itself with `appearance: none` removes the dependency on a sibling.' },
    { level: 'production', question: 'How do you style rich text from a CMS without breaking components embedded in it?', answer: 'Limit the rules to a wrapper and to direct children, such as `.prose > p`, or use `@scope (.prose) to (.widget)`, which excludes the inside of embedded components. Keep specificity low with `:where()` so the components\' own classes win. Test with a page that contains every element editors can insert, including nested lists and tables inside widgets.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Two-level menu', task: 'Style a nested menu so that top-level items are bold and nested ones are normal, without classes on the items.', expected: 'Adding another level does not change the first two.' },
    { level: 'intermediate', title: 'Article rhythm', task: 'Style an article with suitable spacing after headings, lists and images using sibling combinators.', expected: 'No element has extra space at the top or bottom of the article.' },
    { level: 'advanced', title: 'Form states with :has()', task: 'Highlight the whole field group while it is focused or invalid, using CSS only.', expected: 'The label, border and hint all change, and no JavaScript is used.' },
  ],
  quiz: [
    { question: 'Which selector matches only the paragraph directly after an h2?', options: ['h2 p', 'h2 > p', 'h2 + p', 'h2 ~ p'], answer: 2, explanation: '+ selects the next sibling. ~ would select all later paragraph siblings.' },
    { question: 'Which element does "ul:has(li.active)" style?', options: ['li.active', 'The ul', 'Every li', 'The parent of the ul'], answer: 1, explanation: 'The subject is the part before :has(). The argument is only a condition.' },
    { question: 'How much specificity does the > combinator add?', options: ['None', 'Same as a type', 'Same as a class', 'Same as an id'], answer: 0, explanation: 'Combinators describe relationships and do not count towards specificity.' },
  ],
  diagrams: ['html-dom-tree'],
};
