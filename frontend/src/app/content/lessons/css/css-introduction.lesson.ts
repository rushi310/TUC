import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'css',
  topicId: 'css-introduction',
  title: 'CSS Introduction',
  level: 'beginner',
  minutes: 25,
  summary: 'What CSS does, how a rule is built, how the browser decides which rules apply, and how to inspect styles in DevTools.',

  definition: [
    'CSS (Cascading Style Sheets) is the language that describes how HTML looks: colours, fonts, spacing, layout and motion.',
    'A stylesheet is a list of rules. Each rule has a selector that chooses elements and declarations that set properties to values.',
  ],
  why: [
    'HTML says what content is. Keeping the appearance in CSS means you can redesign a whole site by editing one file, and show the same page differently on a phone, a monitor or paper.',
    'Before CSS, every heading carried its own `<font>` tag. Changing one colour meant editing every page.',
  ],
  internals: [
    'The browser parses CSS into a structure called the CSSOM. For every element it finds the rules whose selectors match, and for each property it picks one winner. That decision process is the cascade.',
    'Every element ends up with a value for every property. If no rule sets it, the value is inherited from the parent or is the property\'s initial value.',
    'CSS ignores what it does not understand. An unknown property or invalid value drops only that declaration, and the rest of the rule still applies. This lets new features be added safely, and also makes typing errors silent.',
    'Your styles are never the only ones. The browser has its own stylesheet, which is why headings are bold and links are blue before you write anything.',
  ],
  syntax: [
    {
      title: 'The parts of a rule',
      level: 'beginner',
      language: 'css',
      code: `/* selector  */
.card h2 {
  color: #3538cd;        /* property: value; */
  font-size: 1.25rem;
  margin: 0 0 8px;       /* shorthand: several values at once */
}

/* at-rule: applies only under a condition */
@media (min-width: 48rem) {
  .card h2 { font-size: 1.5rem; }
}`,
    },
  ],
  examples: [
    {
      title: 'Styling a simple card',
      level: 'beginner',
      language: 'html',
      filename: 'card.html',
      code: `<style>
  body { font-family: system-ui, sans-serif; }
  .card {
    max-width: 320px;
    padding: 16px;
    border: 1px solid #d0d5dd;
    border-radius: 12px;
  }
  .card h2 { margin: 0 0 8px; color: #3538cd; }
</style>

<article class="card">
  <h2>HTML Basics</h2>
  <p>Six lessons for beginners.</p>
</article>
<h2>Outside the card</h2>`,
      output: `A bordered box with rounded corners and a blue heading
The second heading keeps the default dark colour`,
      steps: [
        'The `body` rule sets a font. Text inside inherits it.',
        '`.card` matches the article through its class and gives it a size, padding and border.',
        '`.card h2` matches only headings inside an element with the class `card`.',
        'The heading outside does not match, so it keeps the browser\'s default colour.',
      ],
    },
    {
      title: 'What happens to invalid CSS',
      level: 'intermediate',
      language: 'html',
      filename: 'invalid.html',
      code: `<style id="css">
  p {
    color: green;
    color: grren;          /* unknown value: ignored */
    colour: blue;          /* unknown property: ignored */
    font-weight: 700;
  }
  p:unknown-thing, p { text-transform: uppercase; } /* invalid selector: whole rule ignored */
</style>
<p>Hello</p>

<script>
  const style = getComputedStyle(document.querySelector('p'));
  console.log(style.color, style.fontWeight, style.textTransform);
  console.log('rules kept:', document.getElementById('css').sheet.cssRules.length);
</script>`,
      output: `rgb(0, 128, 0) 700 none
rules kept: 1`,
      steps: [
        'The second `color` has an unknown value, so it is dropped and the earlier green remains.',
        '`colour` is not a property, so it is ignored.',
        '`font-weight` comes after the errors and still works. One bad declaration does not break the rule.',
        'A selector list is different: one invalid selector makes the browser drop the whole rule, so the text is not upper case.',
        '`getComputedStyle` returns the final values. Colours are reported in `rgb()` form.',
      ],
    },
    {
      title: 'A theme built from variables',
      level: 'advanced',
      language: 'html',
      filename: 'theme.html',
      code: `<style>
  :root { --surface: #ffffff; --text: #101828; --accent: #3538cd; }
  [data-theme="dark"] { --surface: #0b0d12; --text: #f2f4f7; --accent: #a4bcfd; }

  body { background: var(--surface); color: var(--text); }
  a { color: var(--accent); }
</style>

<p>Read the <a href="#guide">guide</a>.</p>
<button type="button" id="theme">Switch theme</button>

<script>
  const root = document.documentElement;
  const show = () => console.log(root.dataset.theme ?? 'light', getComputedStyle(document.body).backgroundColor);
  show();
  document.getElementById('theme').addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    show();
  });
</script>`,
      output: `light rgb(255, 255, 255)
After the click: dark rgb(11, 13, 18)`,
      steps: [
        'Custom properties starting with `--` hold the design values in one place.',
        'The rules for `body` and `a` use the variables and never mention a theme.',
        'Setting `data-theme="dark"` on the root changes the variables, and every rule that uses them updates.',
        'JavaScript changes one attribute. It does not touch individual elements.',
      ],
    },
  ],
  lineByLine: [
    { code: '.card h2 { … }', note: 'The space means "an h2 anywhere inside .card".' },
    { code: 'margin: 0 0 8px;', note: 'Top 0, left and right 0, bottom 8px.' },
    { code: '/* comment */', note: 'The only comment form in CSS. `//` is not a comment and breaks the next declaration.' },
    { code: 'getComputedStyle(element)', note: 'The final value of every property after the cascade.' },
  ],
  realWorld: [
    'Companies keep colours, spacing and fonts as design tokens, which become CSS variables shared by every product.',
    'In Angular, each component can have its own stylesheet. The framework adds an attribute to its selectors, so the styles do not affect other components.',
    'In DevTools, the Styles panel lists the matching rules with overridden ones crossed out. The Computed panel shows the final value and where it came from.',
  ],
  mistakes: [
    { mistake: 'Forgetting a semicolon.', fix: 'The next declaration becomes part of the broken value, so both are lost. A formatter prevents this.' },
    { mistake: 'Using `//` for comments.', fix: 'Use `/* … */`. `//` works only in preprocessors such as Sass.' },
    { mistake: 'Guessing why a style does not apply.', fix: 'Select the element in DevTools. A crossed-out rule was overridden, and a missing rule did not match.' },
    { mistake: 'Leaving out units, as in `width: 200`.', fix: 'Write `200px`. Only zero and properties that accept plain numbers, such as `line-height`, need no unit.' },
    { mistake: 'Editing styles in DevTools and then reloading.', fix: 'Those changes are temporary. Copy them to your stylesheet.' },
  ],
  bestPractices: [
    'Style with classes and keep selectors short.',
    'Define colours and spacing once as variables.',
    'Build the small-screen layout first.',
    'Group related declarations and use a formatter.',
    'Check text contrast whenever you choose colours.',
  ],
  interview: [
    { level: 'beginner', question: 'What is CSS and why is it separate from HTML?', answer: 'CSS describes how HTML is displayed. Keeping it separate means one stylesheet can style many pages, the content stays readable, files can be cached, and the same HTML can have different designs for phones, print or dark mode.' },
    { level: 'beginner', question: 'What are the parts of a CSS rule?', answer: 'A rule has a selector, which chooses elements, and a declaration block in braces. Each declaration is a property and a value separated by a colon and ended by a semicolon. In `p { color: red; }`, `p` is the selector, `color` the property and `red` the value.' },
    { level: 'intermediate', question: 'What does the browser do with CSS it does not understand?', answer: 'It skips it and continues. An invalid declaration is dropped while the others in the rule still apply. An invalid selector normally drops the entire rule, even in a comma-separated list, except inside `:is()` and `:where()`, which are forgiving. This allows fallbacks: write the older value first and the newer one after it.' },
    { level: 'intermediate', question: 'What does "cascading" mean in CSS?', answer: 'Several rules can set the same property on one element. The cascade is the algorithm that chooses the winner, considering origin and importance, cascade layers, specificity and finally order of appearance. If no rule sets the property, inheritance or the initial value supplies it.' },
    { level: 'advanced', question: 'What is the difference between specified, computed and used values?', answer: 'The specified value is the winner of the cascade, such as `2em`. The computed value is resolved as far as possible without layout, such as `32px`, and is what children inherit. The used value comes after layout, for example when a percentage width becomes pixels. `getComputedStyle` returns the used value for some properties, such as `width`, despite its name.' },
    { level: 'scenario', question: 'Your new CSS works locally but not on the live site. What do you check?', answer: 'In the Network panel, check that the stylesheet was requested, returned 200 and has the type `text/css`. Open the response to see whether it contains your change; if not, a browser or CDN cache is serving the old file, which hashed file names prevent. If it is there, inspect the element: the build may order files differently, so another rule of equal specificity now comes later.' },
    { level: 'production', question: 'How do you keep CSS maintainable when many teams work on one product?', answer: 'Agree on shared design tokens and a component library, so teams combine existing parts instead of writing new styles. Limit scope with component styles or a naming convention, and use cascade layers to fix the order of reset, components and utilities. Lint for raw colours and high specificity, add visual regression tests for shared components, and delete unused CSS regularly.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Profile card', task: 'Style a card with a photo, name, short text and link, using only classes.', expected: 'A second card with the same classes looks the same without new CSS.' },
    { level: 'intermediate', title: 'DevTools detective', task: 'On any site, choose a button and find which rule sets its background, padding and font.', expected: 'For each property: the selector, the file and one rule it overrides.' },
    { level: 'advanced', title: 'Two themes', task: 'Create light and dark themes with variables, following the system setting by default.', expected: 'Text contrast is at least 4.5:1 in both themes.' },
  ],
  quiz: [
    { question: 'A rule has an invalid value in its second declaration. What happens?', options: ['The whole stylesheet is ignored', 'The whole rule is ignored', 'Only that declaration is ignored', 'The browser shows an error'], answer: 2, explanation: 'Invalid declarations are dropped one by one, and the rest of the rule applies.' },
    { question: 'Which of these is a valid CSS comment?', options: ['// note', '/* note */', '<!-- note -->', '# note'], answer: 1, explanation: 'Standard CSS supports only the /* */ form.' },
    { question: 'In DevTools, what does a crossed-out declaration usually mean?', options: ['It has a typing error only', 'It was overridden or is invalid', 'It is loading', 'It applies to children'], answer: 1, explanation: 'Another declaration won the cascade. Invalid declarations also carry a warning icon.' },
  ],
  diagrams: [],
};
