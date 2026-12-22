import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'css',
  topicId: 'cascade',
  title: 'The Cascade',
  level: 'beginner',
  minutes: 35,
  summary: 'The full decision process behind every style: origin and importance, inline styles, layers, specificity and order, and how to use layers well.',

  definition: [
    'The cascade is the algorithm that chooses one value when several declarations set the same property on the same element.',
    'It asks a fixed series of questions. The first question with a clear answer decides, and the later ones are not considered.',
  ],
  why: [
    'Styles come from many places: the browser, the user, a library, your design system and one page. The cascade makes sure the result is always predictable.',
    'Knowing the order of the questions lets you fix a conflict at the right step instead of adding `!important`.',
  ],
  internals: [
    'Step 1, origin and importance. Normal author styles beat user styles, which beat browser styles. For `!important` this is reversed: important browser styles win over important user styles, which win over important author styles. That protects people who need their own settings, such as large text. Running transitions are above everything, and animations are above normal styles.',
    'Step 2, context. For shadow DOM, the outer page wins over the component\'s `:host` rules for normal declarations.',
    'Step 3, the `style` attribute. Inline declarations win over rules with selectors of the same importance.',
    'Step 4, cascade layers. For normal declarations, later layers win, and styles outside any layer win over all layers. For `!important` this is reversed.',
    'Step 5, specificity. Step 6, scoping proximity, used only with `@scope`: the nearer scope root wins. Step 7, order: the last declaration wins.',
    'If there is no declaration at all, inheritance or the initial value is used. That is the stage after the cascade, called defaulting.',
  ],
  syntax: [
    {
      title: 'Cascade layers',
      level: 'beginner',
      language: 'css',
      code: `/* Fix the order first. Later layers win. */
@layer reset, vendor, components, utilities;

@layer reset {
  * { margin: 0; }
}

@layer components {
  .btn { padding: 8px 16px; }
}

@layer utilities {
  .p-0 { padding: 0; }
}

/* Unlayered styles beat every layer */
.btn { border-radius: 8px; }`,
    },
  ],
  examples: [
    {
      title: 'Order and combination',
      level: 'beginner',
      language: 'html',
      filename: 'order.html',
      code: `<style>
  .tag { color: white; background: gray; border-radius: 4px; }
  .sale { background: crimson; }
  .new { background: green; }
</style>

<span class="tag new sale">Offer</span>

<script>
  const { color, backgroundColor, borderTopLeftRadius } = getComputedStyle(document.querySelector('span'));
  console.log(color, '|', backgroundColor, '|', borderTopLeftRadius);
</script>`,
      output: `rgb(255, 255, 255) | rgb(0, 128, 0) | 4px`,
      steps: [
        'All three classes match, with the same origin and specificity.',
        'The last question, order, decides the background. `.new` is last in the CSS, so it is green.',
        'In the HTML, `sale` is the last class, but that order has no effect.',
        'Colour and radius are set only by `.tag` and have no competition. The cascade works per property.',
      ],
    },
    {
      title: 'Layers decide before specificity',
      level: 'intermediate',
      language: 'html',
      filename: 'layers.html',
      code: `<style>
  @layer vendor, app;

  @layer app {
    .title { color: green; }
    .title { text-transform: uppercase; }
  }
  @layer vendor {
    #page h1.title { color: gray; text-transform: none !important; }
  }
  h1 { font-size: 20px; }
  @layer app {
    #page .title { font-size: 60px; }
  }
</style>

<div id="page"><h1 class="title">Hello</h1></div>

<script>
  const { color, textTransform, fontSize } = getComputedStyle(document.querySelector('h1'));
  console.log(color, textTransform, fontSize);
</script>`,
      output: `rgb(0, 128, 0) none 20px`,
      steps: [
        'The first line fixes the order, so `app` is later than `vendor` even though it is written first.',
        'Colour: the weak `.title` in `app` beats the strong vendor selector. The layer question comes earlier.',
        'Text transform: the vendor declaration is important, and important beats normal.',
        'Font size: `h1` is outside any layer, so it beats the id selector in `app`.',
        'The last result surprises most people. Put all styles in layers, or know that unlayered ones win.',
      ],
    },
    {
      title: 'The cascade as code',
      level: 'advanced',
      language: 'javascript',
      filename: 'cascade.mjs',
      code: `const ORIGIN = { browser: 0, user: 1, author: 2 };
const LAYERS = ['reset', 'components', 'utilities'];
const layerRank = (d) => (d.layer ? LAYERS.indexOf(d.layer) : LAYERS.length); // unlayered is last

// Returns > 0 when a wins. Each step is used only if the earlier ones are equal.
function compare(a, b) {
  const flip = a.important ? -1 : 1;
  return (
    Number(a.important ?? false) - Number(b.important ?? false) ||
    flip * (ORIGIN[a.origin] - ORIGIN[b.origin]) ||
    Number(a.inline ?? false) - Number(b.inline ?? false) ||
    flip * (layerRank(a) - layerRank(b)) ||
    (a.spec ?? 0) - (b.spec ?? 0) ||
    a.order - b.order
  );
}

function winner(declarations) {
  return declarations
    .map((d, order) => ({ origin: 'author', ...d, order }))
    .reduce((best, d) => (compare(d, best) > 0 ? d : best)).value;
}

console.log(winner([{ value: 'black', origin: 'browser' }, { value: 'blue', spec: 1 }]));
console.log(winner([{ value: 'green', layer: 'utilities', spec: 10 }, { value: 'gray', layer: 'reset', spec: 100 }]));
console.log(winner([{ value: 'red', inline: true }, { value: 'teal', spec: 100 }]));
console.log(winner([{ value: 'small', important: true }, { value: 'large', origin: 'user', important: true }]));
console.log(winner([{ value: 'a', layer: 'reset', important: true }, { value: 'b', layer: 'utilities', important: true }]));`,
      output: `blue
green
red
large
a`,
      runnable: true,
      steps: [
        'Each `||` moves on to the next question only when the previous comparison gives 0.',
        'Line 1: author styles beat the browser\'s.',
        'Line 2: the later layer wins despite lower specificity.',
        'Line 3: the inline style beats a strong selector.',
        'Line 4: with `!important`, the user\'s setting beats the author\'s.',
        'Line 5: with `!important`, the earlier layer wins. `flip` reverses both the origin and the layer comparison.',
        'The model leaves out shadow DOM, scopes, animations and transitions.',
      ],
    },
  ],
  lineByLine: [
    { code: '@layer reset, vendor, components, utilities;', note: 'Write this first. Otherwise the order comes from where each layer first appears.' },
    { code: 'h1 { font-size: 20px; }', note: 'Outside all layers, so stronger than any layered rule.' },
    { code: 'const flip = a.important ? -1 : 1;', note: 'Important declarations reverse origins and layers.' },
    { code: '@import url("lib.css") layer(vendor);', note: 'Places a complete external file in a layer.' },
  ],
  realWorld: [
    'Tailwind CSS puts its output into layers such as `base`, `components` and `utilities`, so utilities can override components.',
    'Browser dark-mode extensions and reading tools use important user styles, which your important styles cannot beat.',
    'When a library is moved into a layer, its `!important` rules become harder to override, because earlier layers win for important declarations.',
  ],
  mistakes: [
    { mistake: 'Adding `!important` as a first attempt.', fix: 'Find in DevTools at which step your rule loses, and change that step.' },
    { mistake: 'Putting only your own styles into layers.', fix: 'Unlayered library CSS will then win. Layer the library first.' },
    { mistake: 'Declaring no layer order.', fix: 'Add one `@layer a, b, c;` line at the very top.' },
    { mistake: 'Relying on bundler order between files.', fix: 'Make the result independent of order through layers or separate properties.' },
    { mistake: 'Expecting an animation to obey a normal rule.', fix: 'Animated values beat normal declarations while the animation applies, including with `forwards`.' },
  ],
  bestPractices: [
    'Use four or five layers at most, such as reset, vendor, base, components, utilities.',
    'Keep specificity low within every layer.',
    'Keep `!important` for utilities and for accessibility.',
    'Never block user styles or settings.',
    'Explain each exception in a comment.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the cascade in CSS?', answer: 'It is the process that selects one value when several declarations apply to the same property. It compares origin and importance, inline styles, cascade layers, specificity and finally order. The first difference found decides the winner.' },
    { level: 'beginner', question: 'If two classes set the same property, does their order in the HTML matter?', answer: 'No. With equal specificity, the rule that appears later in the stylesheet wins. `class="a b"` and `class="b a"` give the same result.' },
    { level: 'intermediate', question: 'What are cascade layers for?', answer: 'They group styles into named levels with a fixed order, declared with `@layer`. A later layer wins over an earlier one regardless of specificity. So you can override a library with a simple class. Unlayered styles win over all layers, which is important when you introduce layers step by step.' },
    { level: 'intermediate', question: 'Why does !important reverse the order of origins?', answer: 'It lets users have the last word. Someone may need large text or high contrast, and their important user style must beat an important declaration by the author. The same reversal applies to layers: an early layer can protect what it considers essential.' },
    { level: 'advanced', question: 'Put these in order: normal inline style, important rule in a layer, running animation, unlayered id rule.', answer: 'From weakest to strongest: the unlayered id rule, the normal inline style, the running animation, the important layered rule. Animations override all normal declarations, inline ones included, but important declarations override animations. Only running transitions are stronger than important declarations.' },
    { level: 'scenario', question: 'After an upgrade of your bundler, buttons on some pages have the wrong padding. What happened?', answer: 'The new version probably emits the CSS files in another order, or splits them differently, so two rules with equal specificity now come in the opposite order. Compare the build output or the rule order in DevTools on a good and a bad page. Then remove the dependence on order, for example by putting shared components and page overrides into declared layers. Add a visual test for buttons.' },
    { level: 'production', question: 'How would you introduce cascade layers into a large application?', answer: 'Check browser support against your users first. Declare the final order at the start, and import third-party CSS into a `vendor` layer. Move your own reset and base styles next, then components, one group at a time. Remember that code not yet moved beats all layers. Review every `!important`, because its priority reverses. Use screenshots to compare pages, and finish by adding a lint rule that forbids unlayered styles.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Predict the winner', task: 'Write five conflicts with two rules each, predict the result and check it.', expected: 'For each one you name the step that decided.' },
    { level: 'intermediate', title: 'Tame a library', task: 'Load a CSS framework into a layer and override its button with one class.', expected: 'No `!important` and no extra selectors are used.' },
    { level: 'advanced', title: 'Extend the model', task: 'Add animations and transitions to the cascade code, with tests.', expected: 'Tests show that important beats animations and that transitions beat important.' },
  ],
  quiz: [
    { question: 'Which is compared first?', options: ['Order', 'Specificity', 'Origin and importance', 'Layers'], answer: 2, explanation: 'Origin and importance come first. Order is the last question.' },
    { question: 'A normal rule outside any layer conflicts with one in the last layer. Which wins?', options: ['The layered rule', 'The unlayered rule', 'The more specific one', 'The later one'], answer: 1, explanation: 'For normal declarations, unlayered styles act like a final layer after all others.' },
    { question: 'Both layers contain an !important declaration. Which layer wins?', options: ['The earlier layer', 'The later layer', 'The more specific rule', 'Neither'], answer: 0, explanation: 'Importance reverses the layer order.' },
  ],
  diagrams: [],
};
