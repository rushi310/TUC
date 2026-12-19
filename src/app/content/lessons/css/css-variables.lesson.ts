import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'css',
  topicId: 'css-variables',
  title: 'CSS Variables',
  level: 'advanced',
  minutes: 35,
  summary: 'Custom properties: scope, inheritance and fallbacks, theming, communication with JavaScript, and typed variables with @property.',

  definition: [
    'A custom property, often called a CSS variable, is a property whose name starts with two hyphens, such as `--accent`. You read it with `var(--accent)`.',
    'Unlike a Sass variable, it exists in the browser. It is inherited, can have different values in different places, and can be changed while the page is running.',
  ],
  why: [
    'A colour used in 80 places can be changed in one. Themes, spacing scales and component settings all build on this.',
    'Media queries become short, because they change a value and not whole rules. JavaScript can pass a number to CSS without writing complete styles.',
  ],
  internals: [
    'Custom properties take part in the cascade and are inherited. The value that counts is the one on the element that uses `var()`, coming from itself or its nearest ancestor.',
    'A variable that refers to another is resolved where it is declared. With `--shadow: 0 0 4px var(--accent)` on `:root`, changing `--accent` further down does not change `--shadow`. Declare it again on that element.',
    'The browser checks the result of `var()` only when it calculates the final value. If it does not fit, the declaration is "invalid at computed-value time": the property becomes inherited or initial. Earlier declarations are not used, because they have already lost in the cascade.',
    'The fallback in `var(--x, red)` applies only if `--x` is not set. It does not help if the value is unsuitable.',
    'Without registration, a variable is just a piece of text. It cannot be animated, as the browser does not know its type. `@property` gives it a type, an initial value and a setting for inheritance.',
    'Names are case-sensitive: `--Color` and `--color` are different.',
  ],
  syntax: [
    {
      title: 'Declaring and using',
      level: 'beginner',
      language: 'css',
      code: `:root {
  --accent: #3538cd;
  --space: 8px;
}

.btn {
  background: var(--accent);
  padding: var(--space) calc(var(--space) * 2);
  color: var(--btn-text, white);            /* fallback if not set */
  margin: var(--a, var(--b, 0));            /* nested fallback */
}

.danger { --accent: #b42318; }              /* a new value for this area */

@property --progress {
  syntax: "<percentage>";
  inherits: false;
  initial-value: 0%;
}`,
    },
  ],
  examples: [
    {
      title: 'Scope and inheritance',
      level: 'beginner',
      language: 'html',
      filename: 'scope.html',
      code: `<style>
  :root { --accent: rgb(53, 56, 205); }
  .warning { --accent: rgb(180, 35, 24); }
  button { background: var(--accent); }
  .ghost { background: var(--missing, rgb(255, 255, 255)); }
</style>

<button type="button">Normal</button>
<section class="warning">
  <button type="button">Inside warning</button>
  <button type="button" class="ghost">Fallback</button>
</section>

<script>
  for (const b of document.querySelectorAll('button')) {
    console.log(b.textContent, '|', getComputedStyle(b).backgroundColor);
  }
</script>`,
      output: `Normal | rgb(53, 56, 205)
Inside warning | rgb(180, 35, 24)
Fallback | rgb(255, 255, 255)`,
      steps: [
        'The variable on `:root` is inherited by the whole page.',
        '`.warning` sets a new value, which applies to everything inside.',
        'There is only one rule for buttons. It gives different results depending on the place.',
        '`--missing` is not set anywhere, so the fallback is used.',
      ],
    },
    {
      title: 'Two surprises: invalid values and early resolution',
      level: 'intermediate',
      language: 'html',
      filename: 'surprises.html',
      code: `<style>
  :root {
    --size: 20px;
    --accent: rgb(0, 0, 255);
    --line: 2px solid var(--accent);
  }
  .a { color: green; color: var(--size); }        /* a length is not a colour */
  .b { --accent: rgb(255, 0, 0); border: var(--line); }
  .c { --accent: rgb(255, 0, 0); --line: 2px solid var(--accent); border: var(--line); }
</style>

<p class="a">A</p>
<p class="b">B</p>
<p class="c">C</p>

<script>
  const s = (selector) => getComputedStyle(document.querySelector(selector));
  console.log('a colour:', s('.a').color);
  console.log('b border:', s('.b').borderTopColor);
  console.log('c border:', s('.c').borderTopColor);
</script>`,
      output: `a colour: rgb(0, 0, 0)
b border: rgb(0, 0, 255)
c border: rgb(255, 0, 0)`,
      steps: [
        'For A you might expect green. But the second declaration wins the cascade first, and only then does the browser find that 20px is not a colour.',
        'Green is already gone, so the colour is inherited: black.',
        'For B, `--line` was resolved on `:root`, where the accent was blue. The finished value is inherited.',
        'In C, `--line` is declared again, so it uses the local accent.',
        'So define derived variables where they are used, or on a shared selector such as `:root, [data-theme]`.',
      ],
    },
    {
      title: 'An animated variable with @property',
      level: 'advanced',
      language: 'html',
      filename: 'property.html',
      code: `<style>
  @property --value {
    syntax: "<number>";
    inherits: false;
    initial-value: 0;
  }
  .ring {
    width: 80px;
    aspect-ratio: 1;
    border-radius: 50%;
    background: conic-gradient(#116632 calc(var(--value) * 1%), #e4e7ec 0);
    transition: --value 200ms linear;
  }
</style>

<div class="ring" role="img" aria-label="75% complete"></div>

<script>
  const ring = document.querySelector('.ring');
  const value = () => getComputedStyle(ring).getPropertyValue('--value');

  console.log('initial:', value());
  ring.style.setProperty('--value', 75);
  console.log('directly after:', value());

  const [transition] = ring.getAnimations();
  transition.pause();
  transition.currentTime = 100;
  console.log('halfway:', value());
  transition.finish();
  console.log('end:', value());

  ring.style.setProperty('--value', 'hello');
  ring.getAnimations().forEach((a) => a.finish());
  console.log('wrong type:', value());
</script>`,
      output: `initial: 0
directly after: 0
halfway: 37.5
end: 75
wrong type: 0`,
      steps: [
        '`@property` says that `--value` is a number. Now the browser can calculate steps in between.',
        'The transition works on the variable, and the gradient follows. A gradient itself cannot be animated in this way.',
        'The script stops the transition at 100 of 200ms: 37.5, exactly half.',
        'A value of the wrong type is replaced by the initial value 0.',
        '`@property` has worked in all major browsers since July 2024. Without it, the ring jumps to the new value.',
      ],
    },
  ],
  lineByLine: [
    { code: 'var(--btn-text, white)', note: 'Everything after the first comma is the fallback.' },
    { code: "style.setProperty('--value', 75)", note: 'Sets a variable from JavaScript. `style["--value"] = …` does not work.' },
    { code: "getPropertyValue('--value')", note: 'Reads a variable from computed styles, always as a string.' },
    { code: 'inherits: false;', note: 'Children do not receive the value, which also makes changes cheaper.' },
  ],
  realWorld: [
    'Design tokens are delivered as custom properties, so websites in any framework can use them.',
    'Angular Material offers its settings as CSS variables, which you change for a whole page or one area.',
    'Component authors document variables such as `--card-padding` as a public interface.',
  ],
  mistakes: [
    { mistake: 'Writing `calc(var(--n)px)`.', fix: 'You cannot attach a unit like this. Use `calc(var(--n) * 1px)`.' },
    { mistake: 'Using variables in media query conditions or in selectors.', fix: 'They work only in property values.' },
    { mistake: 'Relying on an earlier declaration as a fallback.', fix: 'Give a fallback in `var()`, and make sure the type is right.' },
    { mistake: 'Naming a variable `--blue` and later changing it to green.', fix: 'Use the purpose as the name, such as `--color-accent`.' },
    { mistake: 'Changing a variable on `:root` in every frame.', fix: 'The browser must recalculate styles for the whole page. Set it on the element that needs it.' },
  ],
  bestPractices: [
    'Separate raw palette values from semantic names.',
    'Declare global tokens on `:root` and component settings on the component.',
    'Provide fallbacks for optional settings.',
    'Register variables that are animated or need a type.',
    'Keep the list small and documented.',
  ],
  interview: [
    { level: 'beginner', question: 'How do you define and use a CSS variable?', answer: 'Declare it with two hyphens, for example `:root { --accent: #3538cd; }`, and read it with `color: var(--accent)`. A second argument gives a fallback. Variables on `:root` are available everywhere, because they are inherited.' },
    { level: 'beginner', question: 'What is the difference between a CSS variable and a Sass variable?', answer: 'A Sass variable is replaced when the CSS is built and does not exist in the browser. A CSS variable lives in the browser, is inherited, can differ by element, can react to media queries, and can be changed by JavaScript. Sass variables can be used in selectors and media conditions, and CSS variables cannot.' },
    { level: 'intermediate', question: 'When is the fallback in var() used?', answer: 'Only if the variable is not set or has the special value `initial`. If it is set to something unsuitable, such as a length for a colour, the fallback is ignored, and the property becomes invalid at computed-value time and takes its inherited or initial value.' },
    { level: 'intermediate', question: 'How do you build a theme switch with variables?', answer: 'Define semantic variables on `:root` and other values for `[data-theme="dark"]`. Components use only the variables. A button sets the attribute on `<html>` and stores the choice. Without a stored choice, follow `prefers-color-scheme`. Also set `color-scheme`, so that browser controls adapt.' },
    { level: 'advanced', question: 'What does @property add to custom properties?', answer: 'It registers a name with a syntax, an initial value and whether it inherits. The browser can then check values and interpolate them, so the variable can be used in transitions and animations. Wrong values fall back to the initial value. `inherits: false` limits recalculation, because descendants are not affected.' },
    { level: 'scenario', question: 'You set --accent on a card, but its gradient, defined through --gradient on :root, keeps the old colour. Why?', answer: 'The `var()` inside `--gradient` is resolved on `:root`, where the old accent applies, and the result is inherited. Changing `--accent` further down comes too late. Declare `--gradient` on the card too, for example with the shared selector `:root, .card`, or write the gradient directly in the component that uses it.' },
    { level: 'production', question: 'How do you manage hundreds of design tokens in CSS variables?', answer: 'Keep one source, such as JSON from the design tool, and generate CSS, documentation and types from it with a tool such as Style Dictionary. Use three levels: palette, semantic roles and component settings, and let components use only the last two. Check in CI that every used variable exists and that no raw values appear. Version the tokens, mark old ones as deprecated before removing them, and test contrast for each theme.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Extract tokens', task: 'Replace all colours and spacing in a small page with variables.', expected: 'No raw colour appears outside `:root`.' },
    { level: 'intermediate', title: 'Configurable button', task: 'Create a button whose colour, size and radius can be set through documented variables with defaults.', expected: 'It works without any variable set, and three variants need only variables.' },
    { level: 'advanced', title: 'Animated gradient', task: 'Animate the angle of a gradient with `@property`.', expected: 'It stops with reduced motion and looks fine without support for `@property`.' },
  ],
  quiz: [
    { question: 'What is the result of "color: red; color: var(--x)" if --x is 10px?', options: ['Red', 'The inherited colour', '10px', 'A syntax error'], answer: 1, explanation: 'The second declaration wins the cascade and then proves invalid, so the inherited value is used.' },
    { question: 'How do you turn --n: 5 into a length?', options: ['var(--n)px', 'calc(var(--n) * 1px)', 'var(--n, px)', '"var(--n)px"'], answer: 1, explanation: 'Multiplying by 1px gives a real length.' },
    { question: 'Where can custom properties be used?', options: ['In selectors', 'In media conditions', 'In property values', 'In class names'], answer: 2, explanation: 'var() is only replaced inside the values of properties.' },
  ],
  diagrams: [],
};
