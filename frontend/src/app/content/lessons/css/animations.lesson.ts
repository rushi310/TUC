import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'css',
  topicId: 'animations',
  title: 'Animations',
  level: 'intermediate',
  minutes: 35,
  summary: 'Keyframes, duration, repetition and fill modes, controlling animations from JavaScript, and respecting people who prefer less motion.',

  definition: [
    'A CSS animation changes properties along a timeline. `@keyframes` describes the steps, and the `animation` property connects them with an element.',
    'Unlike a transition, it needs no change of state. It starts as soon as the element has it, can have many steps and can repeat.',
  ],
  why: [
    'Animations show that something is loading, draw attention to a new message or explain a process step by step.',
    'They are also easy to overdo. Movement can distract, use battery power and make some people feel ill.',
  ],
  internals: [
    'Between two keyframes, the browser interpolates each property on its own. The timing function applies to each section between keyframes, not to the whole animation.',
    'Before the start and after the end, an animation normally has no effect. `animation-fill-mode: backwards` applies the first keyframe during the delay, `forwards` keeps the last one, and `both` does both.',
    'Values from a running animation beat all normal declarations, including inline styles. `!important` beats them.',
    'A new animation starts when the animation name changes or the element appears. Adding the same class again does nothing while it is still there.',
    'Animations that change only `transform` and `opacity` can run on the compositor, even if the main thread is busy.',
    'CSS animations are also visible in JavaScript through the Web Animations API: `element.getAnimations()` returns objects with `pause()`, `play()`, `currentTime` and `finished`.',
  ],
  syntax: [
    {
      title: 'Keyframes and the shorthand',
      level: 'beginner',
      language: 'css',
      code: `@keyframes slide-in {
  from { opacity: 0; transform: translateY(16px); }
  to   { opacity: 1; transform: none; }
}

@keyframes pulse {
  0%, 100% { transform: scale(1); }
  50%      { transform: scale(1.05); }
}

.card { animation: slide-in 300ms ease-out both; }
.dot  { animation: pulse 2s ease-in-out infinite; }

/* name duration timing delay iterations direction fill play-state */
.x { animation: pulse 1s linear 200ms 3 alternate forwards running; }

@media (prefers-reduced-motion: reduce) {
  .card, .dot { animation: none; }
}`,
    },
  ],
  examples: [
    {
      title: 'A loading indicator',
      level: 'beginner',
      language: 'html',
      filename: 'spinner.html',
      code: `<style>
  .spinner {
    width: 32px;
    height: 32px;
    border: 4px solid #c7d7fe;
    border-top-color: #3538cd;
    border-radius: 50%;
    animation: spin 800ms linear infinite;
  }
  @keyframes spin { to { transform: rotate(360deg); } }
  @media (prefers-reduced-motion: reduce) { .spinner { animation-duration: 4s; } }
</style>

<div role="status">
  <div class="spinner" aria-hidden="true"></div>
  <span>Loading courses…</span>
</div>

<script>
  const [spin] = document.querySelector('.spinner').getAnimations();
  console.log(spin.animationName, '|', spin.playState, '|', spin.effect.getTiming().iterations);
</script>`,
      output: `spin | running | Infinity`,
      steps: [
        'The ring has one darker side, so you can see it turn.',
        'Only `to` is given. The browser uses the normal style as the start.',
        '`linear` and `infinite` give an even, endless rotation.',
        'The text in the status area tells everyone what is happening. The ring itself is decoration.',
        'With reduced motion, it turns slowly. Replacing it with text alone would also be fine.',
      ],
    },
    {
      title: 'Delay and fill mode',
      level: 'intermediate',
      language: 'html',
      filename: 'fill.html',
      code: `<style>
  @keyframes fade { from { opacity: 0; } to { opacity: 0.5; } }
  p { opacity: 1; animation: fade 100ms linear 100ms; }
  #forwards { animation-fill-mode: forwards; }
  #backwards { animation-fill-mode: backwards; }
  #both { animation-fill-mode: both; }
</style>

<p id="none">none</p>
<p id="forwards">forwards</p>
<p id="backwards">backwards</p>
<p id="both">both</p>

<script>
  const items = [...document.querySelectorAll('p')];
  const opacities = () => items.map((p) => p.id + ' ' + getComputedStyle(p).opacity).join(' | ');

  const animations = items.flatMap((p) => p.getAnimations());
  animations.forEach((a) => { a.pause(); a.currentTime = 50; });
  console.log('during the delay:', opacities());
  animations.forEach((a) => a.finish());
  console.log('after the end:   ', opacities());
</script>`,
      output: `during the delay: none 1 | forwards 1 | backwards 0 | both 0
after the end:    none 1 | forwards 0.5 | backwards 1 | both 0.5`,
      steps: [
        'The script stops each animation at 50ms, in the middle of the delay, so the result does not depend on chance.',
        'Without `backwards`, the normal opacity 1 is visible during the delay, and then the element suddenly disappears to fade in.',
        'After the end, `none` and `backwards` return to the normal value, while `forwards` and `both` keep 0.5.',
        'For a fade-in with a delay, `both` is usually right.',
      ],
    },
    {
      title: 'A staggered list that can be paused',
      level: 'advanced',
      language: 'html',
      filename: 'stagger.html',
      code: `<style>
  @keyframes rise { from { opacity: 0; transform: translateY(12px); } }
  li { animation: rise 200ms ease-out both; animation-delay: calc(var(--i) * 60ms); }
  ul.paused li { animation-play-state: paused; }
  @media (prefers-reduced-motion: reduce) { li { animation: none; } }
</style>

<ul>
  <li style="--i: 0">HTML</li>
  <li style="--i: 1">CSS</li>
  <li style="--i: 2">JavaScript</li>
</ul>

<script>
  const list = document.querySelector('ul');
  const animations = [...list.children].flatMap((li) => li.getAnimations());

  console.log('delays:', animations.map((a) => a.effect.getTiming().delay).join(', '));
  list.classList.add('paused');
  console.log('paused:', animations.map((a) => a.playState).join(', '));
  list.classList.remove('paused');
  Promise.all(animations.map((a) => a.finished)).then(() => {
    console.log('done, opacity of the last item:', getComputedStyle(list.lastElementChild).opacity);
  });
</script>`,
      output: `delays: 0, 60, 120
paused: paused, paused, paused
done, opacity of the last item: 1`,
      steps: [
        'Every item has its index in a custom property, and the delay is calculated from it.',
        'Only `from` is given. The normal style is the end, so nothing needs to be kept with `forwards`.',
        '`animation-play-state: paused` stops all items at their current point.',
        '`finished` is a promise, which is more reliable than counting `animationend` events.',
        'Limit the total time. With 50 items, each should not wait another 60ms.',
      ],
    },
  ],
  lineByLine: [
    { code: '@keyframes spin { to { … } }', note: 'A missing `from` or `to` is replaced by the normal style.' },
    { code: 'animation: rise 200ms ease-out both;', note: 'Name, duration, curve and fill mode.' },
    { code: 'a.currentTime = 50;', note: 'Jumps to a point in time, including the delay.' },
    { code: 'animation-play-state: paused;', note: 'Stops without losing the progress.' },
  ],
  realWorld: [
    'Skeleton screens show a light band moving over grey blocks while data loads.',
    'WCAG 2.2.2 requires that movement which starts by itself, lasts longer than five seconds and appears beside other content can be paused or hidden.',
    'Nothing may flash more than three times per second, because that can trigger seizures (WCAG 2.3.1).',
    'Scroll-driven animations (`animation-timeline: scroll()`) link progress to the scroll position. Check browser support before relying on them.',
  ],
  mistakes: [
    { mistake: 'Ignoring `prefers-reduced-motion`.', fix: 'Remove large movement. Keep short fades if they help understanding.' },
    { mistake: 'A flash before a delayed fade-in.', fix: 'Use the fill mode `backwards` or `both`.' },
    { mistake: 'Using `forwards` and then failing to change the element.', fix: 'The animation still holds the values. Make the end state the normal style and leave out `forwards`.' },
    { mistake: 'Animating `width`, `left` or `box-shadow` endlessly.', fix: 'Use `transform` and `opacity`.' },
    { mistake: 'Adding a class again to restart an animation.', fix: 'Call `cancel()` and `play()` on the animation, or start one with `element.animate()`.' },
  ],
  bestPractices: [
    'Every animation needs a purpose.',
    'Keep entrances under 400ms.',
    'Let the normal style be the final state, so content is visible without the animation.',
    'Stop endless animations when they are no longer needed or visible.',
    'Test with CPU slowdown.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the purpose of @keyframes?', answer: 'It defines the steps of an animation, using `from` and `to` or percentages, and which properties have which values there. An element uses it through `animation-name` or the `animation` shorthand, together with a duration.' },
    { level: 'beginner', question: 'How do you make an animation repeat forever?', answer: 'Set `animation-iteration-count: infinite`, or add `infinite` to the shorthand. With `animation-direction: alternate` it runs forwards and backwards in turn. Endless movement should be small and should stop for users who prefer reduced motion.' },
    { level: 'intermediate', question: 'What does animation-fill-mode do?', answer: 'It decides whether the keyframe values apply outside the running time. `backwards` applies the first frame during the delay, `forwards` keeps the last after the end, `both` combines them, and `none`, the default, does neither.' },
    { level: 'intermediate', question: 'How do you respect users who prefer less motion?', answer: 'Use the media query `prefers-reduced-motion: reduce`, and remove or replace movement there, for example with a short fade. In JavaScript check it with `matchMedia`. Essential information must not be available only through the animation. Pause controls are also needed for longer automatic movement.' },
    { level: 'advanced', question: 'When would you use the Web Animations API instead of CSS?', answer: 'When values are known only at run time, such as the position of a click, or when you need precise control: pausing, jumping, reversing, or waiting for the end through a promise. `element.animate()` uses the same engine as CSS, so it can also run on the compositor. For fixed, declarative effects CSS is simpler.' },
    { level: 'scenario', question: 'A loading spinner freezes while a large table is being calculated. Why, and what can you do?', answer: 'The calculation blocks the main thread. If the spinner animates something like `left` or `stroke-dashoffset`, each frame needs the main thread, so it stops. Use a `transform` rotation, which can run on the compositor. The better fix is to split up the work or move it to a Web Worker, because the page cannot react to clicks either.' },
    { level: 'production', question: 'How do you keep animations from causing problems in a large application?', answer: 'Offer a small set of named animations with tokens for time and curve, and handle reduced motion centrally. Forbid animating layout properties by linting. Switch animations off in visual tests, so screenshots are stable. Watch frame rate and INP on mid-range phones. Pause endless effects outside the viewport, and make sure content is never hidden if an animation or script fails.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Three dots', task: 'Create a typing indicator with three dots that move one after another.', expected: 'It uses one set of keyframes with three delays and has a text alternative.' },
    { level: 'intermediate', title: 'Skeleton', task: 'Build a loading placeholder for a card with a moving light band.', expected: 'Without motion, a still version is shown, and nothing shifts when the content arrives.' },
    { level: 'advanced', title: 'Timeline control', task: 'Build buttons for play, pause, reverse and a slider for the position of an animation.', expected: 'All of it works through the Web Animations API and with the keyboard.' },
  ],
  quiz: [
    { question: 'Which fill mode applies the first keyframe during the delay and keeps the last one at the end?', options: ['none', 'forwards', 'backwards', 'both'], answer: 3, explanation: 'both combines backwards and forwards.' },
    { question: 'What happens if @keyframes contains only "to"?', options: ['It is invalid', 'The start is the normal style of the element', 'It starts from zero', 'It runs backwards'], answer: 1, explanation: 'Missing start or end keyframes are taken from the element\'s own computed style.' },
    { question: 'Which declaration can override a running animation?', options: ['An inline style', 'An id selector', 'A normal rule written later', 'An !important declaration'], answer: 3, explanation: 'Animations beat every normal declaration, but important ones are stronger.' },
  ],
  diagrams: [],
};
