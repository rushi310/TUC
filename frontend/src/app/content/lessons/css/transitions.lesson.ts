import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'css',
  topicId: 'transitions',
  title: 'Transitions',
  level: 'intermediate',
  minutes: 30,
  summary: 'Smooth changes between two states: which properties, how long, with which speed curve, and how elements can fade in from display: none.',

  definition: [
    'A transition makes a property change gradually instead of at once. You say which property, how long it takes, with which speed curve and after what delay.',
    'It needs a trigger: something must change the value, such as `:hover`, a new class or an attribute.',
  ],
  why: [
    'A sudden jump is hard to follow. A short movement shows where something came from or that a button has reacted.',
    'The browser does the work, so no JavaScript has to run for each frame.',
  ],
  internals: [
    'When a computed value changes, the browser compares the style before and after. If the property is listed in `transition-property` and can be interpolated, it calculates the steps in between.',
    'The transition settings of the new state count. Different settings on the normal rule and on `:hover` give different speeds for going back and for going in.',
    'Values must be of the same kind. Numbers, lengths, colours and transforms work. `height: auto` does not by default; newer browsers offer `interpolate-size: allow-keywords` for it.',
    'Discrete properties such as `display` switch in one step. With `transition-behavior: allow-discrete`, `display` stays visible until the end when hiding. `@starting-style` gives the values from which a newly shown element begins.',
    '`transform` and `opacity` can be handled by the compositor without new layout or paint. Changing `width` or `top` forces a new layout in each frame.',
    'If the trigger is reversed halfway, the browser continues from the current value and shortens the way back.',
  ],
  syntax: [
    {
      title: 'Transition properties',
      level: 'beginner',
      language: 'css',
      code: `.btn {
  transition: background-color 150ms ease, transform 150ms ease;
}
/* property  duration  timing-function  delay */
.menu { transition: opacity 200ms ease-out 50ms; }

.x { transition-timing-function: cubic-bezier(0.2, 0, 0, 1); }
.y { transition-timing-function: steps(4, end); }

/* Appear and disappear together with display */
.toast {
  display: none;
  opacity: 0;
  transition: opacity 200ms, display 200ms allow-discrete;
}
.toast.open { display: block; opacity: 1; }
@starting-style { .toast.open { opacity: 0; } }

@media (prefers-reduced-motion: reduce) {
  .menu, .toast { transition-duration: 1ms; }
}`,
    },
  ],
  examples: [
    {
      title: 'A button that reacts',
      level: 'beginner',
      language: 'html',
      filename: 'button.html',
      code: `<style>
  .btn { background: rgb(53, 56, 205); color: white; border: 0; padding: 12px 20px; transition: background-color 200ms linear; }
  .btn.active { background: rgb(17, 102, 50); }
</style>

<button type="button" class="btn">Save</button>

<script>
  const button = document.querySelector('button');
  const colour = () => getComputedStyle(button).backgroundColor;

  button.addEventListener('transitionend', (e) => console.log('finished:', e.propertyName, colour()));

  console.log('before:', colour());
  button.classList.add('active');
  console.log('directly after:', colour());
</script>`,
      output: `before: rgb(53, 56, 205)
directly after: rgb(53, 56, 205)
finished: background-color rgb(17, 102, 50)`,
      steps: [
        'The normal rule names the property, the duration and the curve.',
        'Adding the class changes the target value.',
        'Directly afterwards the colour is still the old one, because the change has only started.',
        'After 200ms, `transitionend` is sent, and the new colour is reached.',
        'Do not rely on this event alone. It is not sent if the element is removed or nothing changes.',
      ],
    },
    {
      title: 'Timing curves in numbers',
      level: 'intermediate',
      language: 'javascript',
      filename: 'easing.mjs',
      code: `// cubic-bezier(x1, y1, x2, y2): x is time, y is progress
function cubicBezier(x1, y1, x2, y2) {
  const curve = (a, b, t) => 3 * (1 - t) ** 2 * t * a + 3 * (1 - t) * t ** 2 * b + t ** 3;
  return (time) => {
    let low = 0, high = 1;
    for (let i = 0; i < 40; i++) {           // find t for the given time by halving
      const t = (low + high) / 2;
      curve(x1, x2, t) < time ? (low = t) : (high = t);
    }
    return curve(y1, y2, low);
  };
}

const easings = {
  linear: cubicBezier(0, 0, 1, 1),
  ease: cubicBezier(0.25, 0.1, 0.25, 1),
  'ease-in': cubicBezier(0.42, 0, 1, 1),
  'ease-out': cubicBezier(0, 0, 0.58, 1),
};

for (const [name, easing] of Object.entries(easings)) {
  const progress = [0.25, 0.5, 0.75].map((t) => Math.round(easing(t) * 100) + '%');
  console.log(name.padEnd(9), progress.join('  '));
}`,
      output: `linear    25%  50%  75%
ease      41%  80%  96%
ease-in   9%  32%  62%
ease-out  38%  68%  91%`,
      runnable: true,
      steps: [
        'Each column shows the progress after 25, 50 and 75 percent of the time.',
        '`linear` moves at a constant speed, which looks mechanical for movement.',
        '`ease`, the default, is already at 80 percent after half of the time.',
        '`ease-out` starts fast and slows down. It suits things that appear, because they react immediately.',
        '`ease-in` starts slowly and suits things that leave the screen.',
      ],
    },
    {
      title: 'Fading in from display: none',
      level: 'advanced',
      language: 'html',
      filename: 'starting-style.html',
      code: `<style>
  .toast {
    display: none;
    opacity: 0;
    transition: opacity 200ms linear, display 200ms allow-discrete;
  }
  .toast.open { display: block; opacity: 1; }
  @starting-style {
    .toast.open { opacity: 0; }
  }
</style>

<p class="toast" role="status">Saved</p>

<script>
  const toast = document.querySelector('.toast');
  const state = () => getComputedStyle(toast).display + ', opacity ' + getComputedStyle(toast).opacity;
  const finished = () => Promise.all(toast.getAnimations().map((a) => a.finished));

  async function demo() {
    console.log('closed:  ', state());
    toast.classList.add('open');
    console.log('opening: ', state());
    await finished();
    console.log('open:    ', state());
    toast.classList.remove('open');
    console.log('closing: ', state());
    await finished();
    console.log('closed:  ', state());
  }
  demo();
</script>`,
      output: `closed:   none, opacity 0
opening:  block, opacity 0
open:     block, opacity 1
closing:  block, opacity 1
closed:   none, opacity 0`,
      steps: [
        'An element with `display: none` has no earlier style to start from. `@starting-style` supplies it: opacity 0.',
        'While opening, `display` becomes `block` immediately and the opacity rises.',
        'While closing, `allow-discrete` keeps `display: block` until the end, so the fade can be seen.',
        '`getAnimations()` also returns running transitions, and `finished` is a promise for their end.',
        'In browsers without these features the message appears and disappears at once, which is acceptable.',
      ],
    },
  ],
  lineByLine: [
    { code: 'transition: opacity 200ms ease-out 50ms;', note: 'The first time is the duration, the second the delay.' },
    { code: 'transition-behavior: allow-discrete', note: 'Permits properties without steps in between, such as `display`.' },
    { code: 'element.getAnimations()', note: 'All running CSS transitions and animations of an element.' },
    { code: 'cubic-bezier(0.2, 0, 0, 1)', note: 'A curve with a quick start and a soft end.' },
  ],
  realWorld: [
    'Interface transitions are usually 100 to 300ms long. Longer ones feel slow when you see them every day.',
    'Accordions animate their height with `grid-template-rows: 0fr` to `1fr`, which works without knowing the height.',
    'The View Transitions API animates between two states of a page or between two pages, and uses the same ideas.',
  ],
  mistakes: [
    { mistake: 'Writing `transition: all`.', fix: 'Name the properties. `all` also animates things you did not think of and costs performance.' },
    { mistake: 'Putting the transition only on `:hover`.', fix: 'The way back is then sudden. Put it on the normal rule.' },
    { mistake: 'Animating `width`, `height`, `top` or `left`.', fix: 'Use `transform` where you can.' },
    { mistake: 'Adding an element and its class in the same step.', fix: 'There is no starting value. Use `@starting-style`.' },
    { mistake: 'Ignoring users who are sensitive to motion.', fix: 'Reduce or remove movement with `prefers-reduced-motion`.' },
  ],
  bestPractices: [
    'Keep durations in a few variables.',
    'Use `ease-out` for appearing and `ease-in` for leaving.',
    'Change colours quickly and move things a little more slowly.',
    'Never make users wait for an animation before they can act.',
    'Slow down animations in the DevTools Animations panel to check them.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a CSS transition?', answer: 'It is a gradual change of a property from one value to another over a given time. You define it with `transition: property duration timing-function delay`. It starts when the value changes, for example on hover or when a class is added.' },
    { level: 'beginner', question: 'Which part of "transition: color 0.3s ease 0.1s" is the delay?', answer: 'The second time, 0.1s. The first time value is always the duration, here 0.3 seconds. `ease` is the speed curve, and `color` is the property.' },
    { level: 'intermediate', question: 'What is the difference between a transition and an animation?', answer: 'A transition connects two states and needs a change to start. An animation is described with keyframes, can have many steps, starts on its own and can repeat. Use transitions for reactions to the user and animations for loading indicators or longer sequences.' },
    { level: 'intermediate', question: 'Why can you not simply transition height from 0 to auto?', answer: '`auto` is a keyword, not a number, so there are no values in between. Options are a grid whose row changes from `0fr` to `1fr`, measuring the height with JavaScript, or `interpolate-size: allow-keywords` in browsers that support it. An approximate `max-height` works, but the timing is wrong.' },
    { level: 'advanced', question: 'What happens when a transition is interrupted halfway?', answer: 'The browser takes the current in-between value as the new start and goes to the new target. If it is simply reversed, the specification shortens the duration in proportion to the progress, so going back from 30 percent does not take the full time. Keyframe animations do not do this; they jump unless you handle it.' },
    { level: 'scenario', question: 'A side menu slides in by changing "left" and stutters on phones. How do you improve it?', answer: 'Changing `left` forces layout and paint in every frame. Keep the menu at its final place and move it with `transform: translateX(-100%)`, then transition to `none`. Confirm in the Performance panel that layout and paint no longer appear in each frame. Also avoid large blurs on the moving element, and set `visibility: hidden` when the menu is closed, so its links leave the tab order.' },
    { level: 'production', question: 'How do you define motion consistently in a design system?', answer: 'Publish tokens for three or four durations and two or three curves, with a clear purpose, such as enter, exit and state change. Components use only those. Handle `prefers-reduced-motion` in one place by replacing movement with a short fade. Make screenshot tests stable by disabling motion. Check regularly that animations stay on `transform` and `opacity` and hold the frame rate on a cheaper phone.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Card hover', task: 'Let a card rise slightly on hover and focus, with a smooth way back.', expected: 'Only `transform` and `opacity` change, and the neighbours do not move.' },
    { level: 'intermediate', title: 'Accordion', task: 'Animate an accordion of unknown height with the grid technique.', expected: 'Closed content cannot be reached with the Tab key.' },
    { level: 'advanced', title: 'Dialog', task: 'Let a `<dialog>` and its backdrop fade in and out with CSS only.', expected: 'It works with `showModal()` and Escape, and it respects reduced motion.' },
  ],
  quiz: [
    { question: 'Where should the transition property normally be written?', options: ['On :hover only', 'On the normal rule of the element', 'On body', 'In @keyframes'], answer: 1, explanation: 'There it applies in both directions.' },
    { question: 'Which property can be animated without new layout and paint?', options: ['width', 'top', 'transform', 'margin'], answer: 2, explanation: 'transform and opacity can be handled by the compositor alone.' },
    { question: 'What is @starting-style for?', options: ['The first visit of a page', 'Start values for elements that have just been displayed', 'Default colours', 'Faster loading'], answer: 1, explanation: 'Such elements have no previous style, so the transition needs a starting point.' },
  ],
  diagrams: [],
};
