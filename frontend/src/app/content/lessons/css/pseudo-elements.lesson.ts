import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'css',
  topicId: 'pseudo-elements',
  title: 'Pseudo-elements',
  level: 'beginner',
  minutes: 30,
  summary: 'Styling parts of an element and adding decoration with ::before, ::after, ::marker, ::placeholder and ::selection.',

  definition: [
    'A pseudo-element starts with two colons and styles a part of an element that has no tag of its own, such as its first line, its list marker or the text the user has selected.',
    '`::before` and `::after` go further. They create an extra box inside the element, before or after its content.',
  ],
  why: [
    'Decoration such as a quotation mark, a small triangle or an underline does not belong in the HTML. Pseudo-elements keep the markup clean.',
    'Browser-drawn parts, such as bullets and placeholder text, can be styled only this way.',
  ],
  internals: [
    '`::before` and `::after` exist only if `content` is set. An empty string is enough. Without `content`, no box is created.',
    'They are children of the element, inline by default, and inherit from it. They are not in the DOM, so scripts cannot select them or attach events, and a click counts as a click on the element.',
    'Replaced elements such as `<img>`, `<input>` and `<br>` have no content area of their own, so they do not support `::before` and `::after` reliably.',
    'Screen readers often read generated text. Give an alternative after a slash: `content: "★" / ""` marks it as decoration.',
    '`::marker`, `::selection`, `::placeholder` and `::first-line` accept only a limited set of properties, mainly colours and fonts.',
    'A pseudo-element has the specificity of an element name. Each selector may contain one, at the end, optionally followed by a state such as `::before:hover` in a few cases.',
  ],
  syntax: [
    {
      title: 'Common pseudo-elements',
      level: 'beginner',
      language: 'css',
      code: `.quote::before { content: "“"; }
.ext::after { content: " ↗" / " (external site)"; }   /* text / alternative */
.price::before { content: attr(data-currency); }

li::marker { color: #3538cd; font-weight: 700; }
input::placeholder { color: #667085; }
::selection { background: #c7d7fe; color: #101828; }
p::first-letter { font-size: 2em; }
p::first-line { font-variant: small-caps; }
dialog::backdrop { background: rgb(0 0 0 / 0.5); }
input[type="file"]::file-selector-button { padding: 8px; }`,
    },
  ],
  examples: [
    {
      title: 'Required marks and list markers',
      level: 'beginner',
      language: 'html',
      filename: 'decor.html',
      code: `<style>
  .required::after { content: " *" / ""; color: rgb(180, 35, 24); }
  li::marker { content: "✓ "; color: rgb(17, 102, 50); }
</style>

<label class="required" for="n">Name</label>
<input id="n" required />

<ul>
  <li>Free certificate</li>
  <li>Lifetime access</li>
</ul>

<script>
  const label = document.querySelector('label');
  console.log('DOM text:', JSON.stringify(label.textContent));
  console.log('star colour:', getComputedStyle(label, '::after').color);
  console.log('marker colour:', getComputedStyle(document.querySelector('li'), '::marker').color);
</script>`,
      output: `DOM text: "Name"
star colour: rgb(180, 35, 24)
marker colour: rgb(17, 102, 50)`,
      steps: [
        'The star is drawn after the label text, but it is not part of the DOM.',
        'The empty text after the slash tells screen readers to skip the star. `required` on the input already gives that information.',
        '`::marker` replaces the bullet with a tick, and the list remains a real list.',
        '`getComputedStyle` takes the pseudo-element as its second argument.',
      ],
    },
    {
      title: 'A larger click area for a small button',
      level: 'intermediate',
      language: 'html',
      filename: 'hit-area.html',
      code: `<style>
  body { margin: 100px; }
  .icon { position: relative; width: 20px; height: 20px; padding: 0; border: 0; display: block; }
  .icon::after { content: ""; position: absolute; inset: -12px; }
</style>

<button type="button" class="icon" aria-label="Close">×</button>

<script>
  const button = document.querySelector('button');
  const box = button.getBoundingClientRect();
  const hit = (dx) => document.elementFromPoint(box.left - dx, box.top + 10) === button;

  console.log('visible width:', box.width);
  console.log('10px outside:', hit(10));
  console.log('14px outside:', hit(14));
</script>`,
      output: `visible width: 20
10px outside: true
14px outside: false`,
      steps: [
        'The button looks only 20px wide.',
        'The invisible `::after` box extends 12px on every side, which makes 44px in total.',
        'A click on the pseudo-element counts as a click on the button.',
        '44px is a comfortable size for fingers. WCAG 2.2 AA asks for at least 24px.',
        'Make sure the areas of neighbouring buttons do not overlap.',
      ],
    },
    {
      title: 'Automatic numbering with counters',
      level: 'advanced',
      language: 'html',
      filename: 'counters.html',
      code: `<style>
  .doc { counter-reset: chapter; }
  h2 { counter-increment: chapter; counter-reset: section; }
  h2::before { content: "Chapter " counter(chapter) ": "; }
  h3 { counter-increment: section; }
  h3::before { content: counter(chapter) "." counter(section) " "; }
</style>

<div class="doc">
  <h2>Basics</h2>
  <h3>Tags</h3>
  <h3>Attributes</h3>
  <h2>Forms</h2>
  <h3>Inputs</h3>
</div>

<script>
  const headings = [...document.querySelectorAll('h2, h3')];
  console.log('headings in the DOM:', headings.map((h) => h.textContent).join(' | '));
  console.log('content of h3::before:', getComputedStyle(headings[1], '::before').content);
</script>`,
      output: `headings in the DOM: Basics | Tags | Attributes | Forms | Inputs
content of h3::before: counter(chapter) "." counter(section) " "

On the page:
Chapter 1: Basics
1.1 Tags
1.2 Attributes
Chapter 2: Forms
2.1 Inputs`,
      steps: [
        '`counter-reset` creates a counter with the value 0, and `counter-increment` adds 1.',
        'Each `h2` starts a new chapter and sets the section counter back to 0.',
        '`content` can join text and counters.',
        'The numbers are created while drawing. Scripts cannot read them, and page search and copying usually ignore them.',
        'If numbers carry meaning, as in a contract, put them in the HTML.',
      ],
    },
  ],
  lineByLine: [
    { code: 'content: "";', note: 'Needed even for a purely visual box.' },
    { code: 'content: " *" / "";', note: 'The part after the slash is what assistive technology receives.' },
    { code: 'content: attr(data-currency);', note: 'Shows the value of an attribute of the element.' },
    { code: 'inset: -12px;', note: 'Negative values extend the box beyond its parent.' },
  ],
  realWorld: [
    'Card components make the whole card clickable by stretching the `::after` of the main link over the card, while the link text stays short and meaningful.',
    'Tooltips use `::before` for their small arrow.',
    'Required stars, breadcrumb separators and custom checkbox ticks are all typical uses.',
  ],
  mistakes: [
    { mistake: 'Forgetting `content`.', fix: 'Without it, `::before` and `::after` do not exist.' },
    { mistake: 'Putting important text into `content`.', fix: 'It cannot be searched, copied or translated reliably. Use HTML.' },
    { mistake: 'Adding `::before` to an `<img>` or `<input>`.', fix: 'Use a wrapper element.' },
    { mistake: 'Setting a width that has no effect.', fix: 'The box is inline. Add `display: block` or `inline-block`.' },
    { mistake: 'Very light placeholder text.', fix: 'It needs a contrast of 4.5:1, and it never replaces a label.' },
  ],
  bestPractices: [
    'Use pseudo-elements for decoration only.',
    'Write two colons for pseudo-elements and one for pseudo-classes.',
    'Give icon characters an empty alternative.',
    'Set `position: relative` on the parent of an absolute pseudo-element.',
    'Check the contrast of `::selection` in every theme.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between a pseudo-class and a pseudo-element?', answer: 'A pseudo-class, with one colon, selects a complete element in a certain state, such as `a:hover`. A pseudo-element, with two colons, styles a part of an element or creates a box in it, such as `p::first-line` or `.x::before`.' },
    { level: 'beginner', question: 'Why is the content property needed for ::before?', answer: 'Its initial value for these pseudo-elements means "create nothing". Setting `content`, even to an empty string, makes the browser create the box. It can contain text, an attribute value, a counter or an image.' },
    { level: 'intermediate', question: 'Can JavaScript add a click listener to ::after?', answer: 'No, it is not a DOM node. A click on it is reported for the element it belongs to. You can read its style with `getComputedStyle(el, "::after")` and change it through a class or a custom property. If a part must react separately, use a real element.' },
    { level: 'intermediate', question: 'Is generated content accessible?', answer: 'Most screen readers read text from `content`, so a decorative star or arrow may be spoken. You can add an alternative after a slash, as in `content: "→" / ""`. Information that everyone needs should be in the HTML, since generated text cannot be relied on for search, copying or translation.' },
    { level: 'advanced', question: 'What are CSS counters, and when would you use them?', answer: 'They are numbers that CSS keeps while walking through the document, managed with `counter-reset`, `counter-increment` and `counter()`. `counters()` joins nested levels, such as 1.2.3. They are useful for numbered headings and figures in documents. They should not be used when the number is referred to or must be read by scripts.' },
    { level: 'scenario', question: 'You add a full-size ::before overlay to a card, and the links inside stop working. Why?', answer: 'The overlay is absolutely positioned, so it is drawn above the normal content and receives the clicks. Add `pointer-events: none` to it, or place it below the content: give the card `isolation: isolate` and the overlay `z-index: -1`. You can also position the content and give it a higher level.' },
    { level: 'production', question: 'How would you build a fully clickable card in an accessible way?', answer: 'Do not wrap the whole card in a link, because its entire text would become the link name. Put a normal link in the heading, give the card `position: relative`, and stretch the link\'s `::after` with `inset: 0`. Raise other controls in the card above it with `position: relative` and `z-index: 1`. Show focus on the card with `:focus-within` or `:has(:focus-visible)`. Note that users cannot easily select the text below the stretched area.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Breadcrumbs', task: 'Add separators between breadcrumb links with `::before`, but not before the first.', expected: 'The separators are not in the HTML and are not read aloud.' },
    { level: 'intermediate', title: 'Tooltip arrow', task: 'Create a tooltip box with a triangle made by a rotated pseudo-element.', expected: 'The arrow has the same background and border as the box.' },
    { level: 'advanced', title: 'Clickable card', task: 'Build the stretched-link card with a second button inside.', expected: 'Both targets work by mouse and keyboard, and the link name is only the title.' },
  ],
  quiz: [
    { question: 'What happens to .a::before if content is not set?', options: ['An empty box appears', 'No box is created', 'The element disappears', 'An error is shown'], answer: 1, explanation: 'The box exists only when content has a value other than the default.' },
    { question: 'Which selector styles list bullets directly?', options: ['li::before', 'li::marker', 'li:first-child', 'ul::bullet'], answer: 1, explanation: '::marker is the box of the bullet or number.' },
    { question: 'Who receives a click on a ::after box?', options: ['The pseudo-element', 'The document', 'The element it belongs to', 'Nobody'], answer: 2, explanation: 'Pseudo-elements are not DOM nodes, so the event target is their element.' },
  ],
  diagrams: [],
};
