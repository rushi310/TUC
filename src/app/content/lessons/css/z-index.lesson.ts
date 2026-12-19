import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'css',
  topicId: 'z-index',
  title: 'Z-index',
  level: 'beginner',
  minutes: 30,
  summary: 'Which element is drawn on top, what a stacking context is, and why z-index: 9999 sometimes changes nothing.',

  definition: [
    '`z-index` sets the order in which overlapping elements are drawn. A higher number is closer to the viewer.',
    'A stacking context is a group of elements that is drawn as one unit. Numbers are compared only inside the same context.',
  ],
  why: [
    'Menus, tooltips, sticky headers and dialogs overlap other content, and the right one must be on top.',
    'Raising the number at random seems to work until it does not. If an element\'s whole group lies below another group, no number will lift it out.',
  ],
  internals: [
    '`z-index` works on positioned elements (any `position` except `static`) and on the children of flex and grid containers. Elsewhere it is ignored.',
    'Within a context, the drawing order is roughly: the background of the context itself, children with a negative `z-index`, normal blocks, floats, inline content, positioned elements with `auto` or 0, and finally positive values in rising order. Equal values follow the DOM order, so the later one is on top.',
    'A new stacking context is created by, among others: a positioned element with a `z-index` other than `auto`, `position: fixed` or `sticky`, `opacity` below 1, `transform`, `filter`, `mix-blend-mode`, `isolation: isolate`, and `will-change` naming such a property.',
    'Think of folders. A page inside folder 1 can be on top in that folder, but it is still under folder 2.',
    'The top layer, used by `showModal()`, popovers and full-screen mode, lies above every stacking context.',
  ],
  syntax: [
    {
      title: 'Using z-index on purpose',
      level: 'beginner',
      language: 'css',
      code: `:root {
  --z-header: 10;
  --z-menu: 20;
  --z-toast: 30;
}

.header { position: sticky; top: 0; z-index: var(--z-header); }
.menu   { position: absolute; z-index: var(--z-menu); }

/* Keep a component's internal numbers private */
.card { isolation: isolate; }`,
    },
  ],
  examples: [
    {
      title: 'Overlapping boxes',
      level: 'beginner',
      language: 'html',
      filename: 'overlap.html',
      code: `<style>
  body { margin: 0; }
  div { position: absolute; left: 0; top: 0; width: 100px; height: 100px; }
  #red { background: red; }
  #green { background: green; }
  #blue { background: blue; }
</style>

<div id="red"></div>
<div id="green"></div>
<div id="blue"></div>

<script>
  const topmost = () => document.elementFromPoint(50, 50).id;
  console.log('no z-index:', topmost());
  document.getElementById('red').style.zIndex = 1;
  console.log('red has 1:', topmost());
  document.getElementById('green').style.zIndex = 1;
  console.log('green has 1 too:', topmost());
</script>`,
      output: `no z-index: blue
red has 1: red
green has 1 too: green`,
      steps: [
        'All three lie in the same place. Without numbers, the last one in the HTML is on top.',
        'A red box with 1 rises above the others, which count as 0.',
        'Red and green then have the same number, so the later one in the HTML wins.',
        '`elementFromPoint` returns the element that would receive a click there.',
      ],
    },
    {
      title: 'Why 9999 does not help',
      level: 'intermediate',
      language: 'html',
      filename: 'trapped.html',
      code: `<style>
  body { margin: 0; }
  .header { position: relative; z-index: 1; height: 50px; background: #c7d7fe; }
  .menu { position: absolute; top: 0; left: 0; width: 100px; height: 100px; z-index: 9999; background: gold; }
  .main { position: relative; z-index: 2; height: 200px; background: #d1fadf; }
</style>

<header class="header"><div class="menu"></div></header>
<main class="main"></main>

<script>
  const at = (y) => document.elementFromPoint(50, y).className;
  console.log('inside the header:', at(25));
  console.log('below the header:', at(75));
  document.querySelector('.header').style.zIndex = 3;
  console.log('after raising the header:', at(75));
</script>`,
      output: `inside the header: menu
below the header: main
after raising the header: menu`,
      steps: [
        'The header has `position` and a `z-index`, so it forms a stacking context with the level 1.',
        'The menu\'s 9999 counts only inside the header.',
        'The main area has level 2 and covers the whole header group, including the part of the menu that hangs out.',
        'Raising the header to 3 lifts the complete group. Removing the `z-index` from `.main` would work as well.',
      ],
    },
    {
      title: 'Finding hidden stacking contexts',
      level: 'advanced',
      language: 'html',
      filename: 'find-contexts.html',
      code: `<style>
  .fade { opacity: 0.99; }
  .move { transform: translateY(0); }
  .iso { isolation: isolate; }
  .flex { display: flex; }
</style>

<div class="fade"><div class="move"><div class="flex"><div class="iso" style="z-index: 1">
  <span id="target">Tooltip</span>
</div></div></div></div>

<script>
  // Covers the usual causes; the specification lists a few more.
  function reason(el) {
    const s = getComputedStyle(el);
    const parent = el.parentElement && getComputedStyle(el.parentElement).display;
    if (el === document.documentElement) return 'root';
    if (/fixed|sticky/.test(s.position)) return 'position: ' + s.position;
    if (s.zIndex !== 'auto' && (s.position !== 'static' || /flex|grid/.test(parent))) return 'z-index: ' + s.zIndex;
    if (Number(s.opacity) < 1) return 'opacity: ' + s.opacity;
    if (s.transform !== 'none') return 'transform';
    if (s.filter !== 'none') return 'filter';
    if (s.isolation === 'isolate') return 'isolation';
    return null;
  }

  for (let el = document.getElementById('target'); el; el = el.parentElement) {
    const found = reason(el);
    if (found) console.log((el.className || el.tagName.toLowerCase()) + ' → ' + found);
  }
</script>`,
      output: `iso → z-index: 1
move → transform
fade → opacity: 0.99
html → root`,
      steps: [
        'The function starts at the tooltip and walks up to the root.',
        '`.iso` is a child of a flex container, so its `z-index` works without `position`.',
        'A `transform` that moves nothing and an `opacity` of 0.99 still create contexts.',
        'The outermost context that overlaps the rival element is the one whose level must change.',
        'You can paste this function into the console to examine a real page.',
      ],
    },
  ],
  lineByLine: [
    { code: 'position: relative; z-index: 1;', note: 'Creates a stacking context. With `z-index: auto` it would not.' },
    { code: 'isolation: isolate;', note: 'Creates a context with no other effect.' },
    { code: 'document.elementFromPoint(x, y)', note: 'Returns the topmost element at that point of the viewport.' },
    { code: '--z-header: 10;', note: 'Named levels make the order readable in one place.' },
  ],
  realWorld: [
    'Design systems define levels such as dropdown, sticky, modal and toast as tokens, instead of numbers spread through files.',
    'A typical bug: a card gets a hover animation with `transform`, and suddenly its menu appears behind the next card.',
    'Some browser DevTools show stacking contexts. Edge has a 3D view, and extensions exist for others.',
  ],
  mistakes: [
    { mistake: 'Raising the number again and again.', fix: 'Find the stacking context that traps the element and change its level.' },
    { mistake: 'Using `z-index` on a static element.', fix: 'Add `position: relative`, unless it is a flex or grid item.' },
    { mistake: 'Adding `opacity` or `transform` without thinking of overlays inside.', fix: 'Apply the effect to a child that does not contain the menu.' },
    { mistake: 'Placing dialogs deep in the page.', fix: 'Use `showModal()` or the Popover API, which need no z-index.' },
    { mistake: 'Using `z-index: -1` and losing the element behind the page.', fix: 'Give the parent `isolation: isolate`, so the element stays above the parent\'s background.' },
  ],
  bestPractices: [
    'Define a short list of named levels.',
    'Use `isolation: isolate` on components with internal layers.',
    'Use small numbers within a component: 1, 2, 3.',
    'Try DOM order before adding a number.',
    'Prefer the top layer for modals and popovers.',
  ],
  interview: [
    { level: 'beginner', question: 'What does z-index do?', answer: 'It controls the drawing order of overlapping elements. A higher value is drawn on top. It works only on positioned elements and on flex or grid items, and values are compared only within the same stacking context.' },
    { level: 'beginner', question: 'Why does z-index have no effect on my element?', answer: 'The element is probably `position: static`, where `z-index` is ignored. Add `position: relative`. If it is already positioned, it is likely inside a stacking context that is itself below the other element, so its number is compared only with its siblings.' },
    { level: 'intermediate', question: 'What is a stacking context?', answer: 'It is a group of elements drawn together as one layer in its parent context. Children are ordered inside it and can never mix with elements outside. The root element forms the first one, and properties such as `z-index` with a position, `opacity` below 1 or `transform` create more.' },
    { level: 'intermediate', question: 'Which properties create a stacking context besides z-index?', answer: '`position: fixed` and `sticky`, `opacity` below 1, `transform`, `filter`, `backdrop-filter`, `perspective`, `clip-path`, `mask`, `mix-blend-mode` and `isolation: isolate`. `will-change` with one of these does too, as do `contain: paint` and container queries with a size container in some versions of the specification.' },
    { level: 'advanced', question: 'What is isolation: isolate useful for?', answer: 'It creates a stacking context without moving, fading or numbering the element. A component can then use z-index 1, 2 and 3 internally, or a decorative pseudo-element with -1, without affecting the rest of the page. It also limits `mix-blend-mode` to the content of that component.' },
    { level: 'scenario', question: 'A tooltip appears behind the next card only while hovering. What is the reason?', answer: 'The hover style probably adds a `transform` or `filter`. That creates a stacking context for the card during the hover, and the tooltip is trapped in it. The next card comes later in the HTML, so it is drawn on top. Raise the hovered card with `position: relative; z-index: 1`, move the effect to an inner element, or show the tooltip as a popover in the top layer.' },
    { level: 'production', question: 'How do you avoid z-index conflicts in an application built by several teams?', answer: 'Publish a small set of layer tokens and forbid raw numbers with a lint rule. Isolate each component, so internal values stay private. Render global overlays through one shared service or through native dialogs and popovers, which use the top layer and follow opening order. Document how the levels relate, and test a page that shows a sticky header, menu, modal and toast at the same time.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Card stack', task: 'Overlap four cards and bring the hovered or focused one to the front.', expected: 'It works with mouse and keyboard and uses no value above 2.' },
    { level: 'intermediate', title: 'Free the menu', task: 'Reproduce the trapped menu and solve it in three different ways.', expected: 'For each solution, one advantage and one disadvantage.' },
    { level: 'advanced', title: 'Analyse a site', task: 'Run the context finder on a large site and describe one layering decision.', expected: 'A short list of contexts with their causes, and one that is not needed.' },
  ],
  quiz: [
    { question: 'Two positioned siblings both have z-index: 5. Which is on top?', options: ['The first in the HTML', 'The last in the HTML', 'The larger one', 'It is random'], answer: 1, explanation: 'Equal levels are drawn in DOM order, so the later one covers the earlier one.' },
    { question: 'Which of these creates a stacking context?', options: ['color: red', 'opacity: 0.9', 'margin: 10px', 'display: block'], answer: 1, explanation: 'Any opacity below 1 makes the element a group that is drawn as a whole.' },
    { question: 'A child has z-index 9999 in a parent context with level 1. A neighbour of the parent has level 2. Which is on top?', options: ['The child', 'The neighbour', 'They are equal', 'It depends on size'], answer: 1, explanation: 'The whole parent group, including the child, lies below level 2.' },
  ],
  diagrams: [],
};
