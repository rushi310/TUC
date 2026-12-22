import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'javascript',
  topicId: 'event-bubbling',
  title: 'Event Bubbling',
  level: 'intermediate',
  minutes: 25,
  summary: 'How an event travels from the clicked element up to the document, what stopPropagation does, and why you seldom need it.',

  definition: [
    'Bubbling means that an event starts at the element where it happened and then moves upwards through all ancestors. Listeners on each level are called in turn.',
    '`event.target` is the element where it started. `event.currentTarget` is the element whose listener is running now.',
  ],
  why: [
    'A click on an icon inside a button should count as a click on the button. Bubbling makes that happen.',
    'It also lets one listener on a container handle events from all its children.',
  ],
  internals: [
    'Each event goes through three phases: capturing from the window down to the target, the target itself, and bubbling back up. Normal listeners run in the last two.',
    'The path is fixed before the first listener runs. If a listener removes the element from the page, the event still follows the old path.',
    'Most events bubble. Exceptions are `focus`, `blur`, `mouseenter`, `mouseleave`, `load` and `error`. For focus there are the bubbling versions `focusin` and `focusout`.',
    '`stopPropagation()` ends the journey after the current element. Its other listeners still run. `stopImmediatePropagation()` stops those too.',
    '`stopPropagation()` and `preventDefault()` are independent. One ends the journey, the other the browser\'s default action.',
    'Bubbling goes through the DOM tree, not the visual position. For events from shadow DOM, `target` is changed to the host element for outside listeners.',
  ],
  syntax: [
    {
      title: 'Phases and control',
      level: 'beginner',
      language: 'javascript',
      code: `document.body.addEventListener('click', (event) => {
  event.target;              // where it happened
  event.currentTarget;       // body
  event.eventPhase;          // 1 capturing, 2 at target, 3 bubbling
  event.bubbles;             // does this event bubble?
  event.composedPath();      // all stations of the journey

  event.stopPropagation();           // do not go further up
  event.stopImmediatePropagation();  // nor to other listeners here
});

new CustomEvent('saved', { bubbles: true });   // own events bubble only on request`,
    },
  ],
  examples: [
    {
      title: 'Watching the journey',
      level: 'beginner',
      language: 'html',
      filename: 'bubble.html',
      code: `<div id="card">
  <button type="button" id="buy"><span id="icon">★</span> Buy</button>
</div>

<script>
  for (const id of ['card', 'buy', 'icon']) {
    document.getElementById(id).addEventListener('click', (event) => {
      console.log('listener on', event.currentTarget.id, '| target', event.target.id);
    });
  }
  document.addEventListener('click', () => console.log('document'));

  document.getElementById('icon').click();
</script>`,
      output: `listener on icon | target icon
listener on buy | target icon
listener on card | target icon
document`,
      steps: [
        'The click happens on the icon, so this listener runs first.',
        'Then come the button, the card and finally the document.',
        '`target` stays the same during the whole journey, and `currentTarget` changes.',
        'The order in which the listeners were added plays no role here, only the position in the tree.',
      ],
    },
    {
      title: 'A card with a link and a button',
      level: 'intermediate',
      language: 'html',
      filename: 'card.html',
      code: `<article id="card">
  <h2>CSS Course</h2>
  <button type="button" id="like">Like</button>
</article>

<script>
  const card = document.getElementById('card');
  const like = document.getElementById('like');
  const log = [];

  document.addEventListener('click', () => log.push('analytics'));
  like.addEventListener('click', () => log.push('liked'));

  // The card opens unless a control inside it was used
  card.addEventListener('click', (event) => {
    if (event.target.closest('button, a')) return;
    log.push('opened');
  });

  like.click();
  console.log(log.splice(0).join(', '));
  card.querySelector('h2').click();
  console.log(log.splice(0).join(', '));

  // The version with stopPropagation
  like.addEventListener('click', (event) => event.stopPropagation());
  like.click();
  console.log(log.join(', '));
</script>`,
      output: `liked, analytics
opened, analytics
liked`,
      steps: [
        'The card checks with `closest` whether the click came from a control. If so, it does nothing.',
        'The event continues to the document, so the statistics are complete.',
        'A click on the heading opens the card.',
        'With `stopPropagation`, the card would also stay closed, but the document no longer learns about the click.',
        'Menus that close on a click outside also rely on events reaching the document. They break silently.',
      ],
    },
    {
      title: 'Closing on a click outside',
      level: 'advanced',
      language: 'html',
      filename: 'outside.html',
      code: `<button type="button" id="toggle" aria-expanded="false" aria-controls="menu">Menu</button>
<div id="menu" hidden>
  <button type="button" id="remove">Remove me</button>
</div>
<p id="text">Other content</p>

<script>
  const toggle = document.getElementById('toggle');
  const menu = document.getElementById('menu');
  const setOpen = (open) => {
    menu.hidden = !open;
    toggle.setAttribute('aria-expanded', open);
  };

  toggle.addEventListener('click', () => setOpen(menu.hidden));
  document.addEventListener('click', (event) => {
    const path = event.composedPath();
    if (!path.includes(menu) && !path.includes(toggle)) setOpen(false);
  });

  const remove = document.getElementById('remove');
  remove.addEventListener('click', () => remove.remove());

  toggle.click();
  console.log('opened:', !menu.hidden);
  remove.click();
  console.log('after removing an item:', !menu.hidden, '| contains() says', menu.contains(remove));
  document.getElementById('text').click();
  console.log('after a click outside:', !menu.hidden);
</script>`,
      output: `opened: true
after removing an item: true | contains() says false
after a click outside: false`,
      steps: [
        'The document listener closes the menu if the click was neither in the menu nor on the button.',
        'The button inside removes itself when clicked. Afterwards it is no longer part of the menu.',
        '`menu.contains(event.target)` would say "outside" and close the menu by mistake.',
        '`composedPath()` gives the path as it was at the start of the event, so the decision is right.',
        'Today, the attribute `popover` offers closing by outside click and Escape without any script.',
      ],
    },
  ],
  lineByLine: [
    { code: "event.target.closest('button, a')", note: 'Finds the control even if an icon inside it was clicked.' },
    { code: 'event.composedPath()', note: 'The list of all stations, fixed at the start.' },
    { code: 'event.stopPropagation()', note: 'Use it only with a good reason.' },
    { code: '{ bubbles: true }', note: 'Needed for your own events if parents should receive them.' },
  ],
  realWorld: [
    'In Angular, DOM events bubble through component elements, but events from `output()` do not. They reach only the direct parent.',
    'Forms use it: a listener for `input` on the form receives changes from all fields.',
    'Error monitoring tools record the last clicks with one listener on the document.',
  ],
  mistakes: [
    { mistake: 'Adding `stopPropagation()` as a quick solution.', fix: 'Check `event.target` in the outer listener.' },
    { mistake: 'Confusing `target` with `currentTarget`.', fix: 'Use `currentTarget` for the element with your listener.' },
    { mistake: 'Waiting for `focus` to bubble.', fix: 'Use `focusin`.' },
    { mistake: 'Returning `false` from a listener.', fix: 'With `addEventListener` this has no effect. Call the methods.' },
    { mistake: 'Reading `currentTarget` after an `await`.', fix: 'It is `null` by then. Store it in a variable first.' },
  ],
  bestPractices: [
    'Let events bubble unless there is a compelling reason.',
    'Use `closest` to find the relevant element.',
    'Give your own events clear names and a `detail`.',
    'Avoid interactive elements inside other interactive elements.',
    'Explain each `stopPropagation` in a comment.',
  ],
  interview: [
    { level: 'beginner', question: 'What is event bubbling?', answer: 'After an event has been handled at the element where it happened, it moves up to the parent, the grandparent and so on to the document and window. Listeners on all these levels are called. So a click on an icon also triggers a listener on its button.' },
    { level: 'beginner', question: 'What is the difference between event.target and event.currentTarget?', answer: '`target` is the innermost element where the event happened and stays the same. `currentTarget` is the element whose listener is being executed. If you click on an icon in a button with a listener, `target` is the icon and `currentTarget` the button.' },
    { level: 'intermediate', question: 'What is the difference between stopPropagation and preventDefault?', answer: '`stopPropagation()` stops the event from travelling on to other elements. `preventDefault()` stops the action of the browser, such as following a link. Neither includes the other. If you call only `stopPropagation()` on a link, it still opens.' },
    { level: 'intermediate', question: 'Which events do not bubble?', answer: '`focus`, `blur`, `mouseenter`, `mouseleave`, `load`, `unload` and `error` on elements, among others. `focusin`, `focusout`, `mouseover` and `mouseout` are related events that do bubble. Your own events bubble only with `bubbles: true`. In the capture phase, parents also see events that do not bubble.' },
    { level: 'advanced', question: 'Why can stopPropagation be harmful in a large application?', answer: 'It hides the event from everything further out: menus that close on outside clicks, statistics, keyboard shortcuts and drag and drop. The cause is hard to find, because the affected code is somewhere else. It is better if the outer listener decides by `target`, or if the inner one marks the event with `preventDefault()` and the outer one checks `defaultPrevented`.' },
    { level: 'scenario', question: 'Deleting a row in a table also opens its detail page. How do you fix that?', answer: 'The click on the delete button bubbles to the row, which has its own listener. In the row listener, return if `event.target.closest("button, a, input")` matches. A clearer solution is not to make the row itself clickable, but to put a real link in the first cell. That also helps keyboard and screen reader users.' },
    { level: 'production', question: 'How would you build a click statistic that works for all components, including third-party ones?', answer: 'Use one listener on the document in the capture phase, so `stopPropagation` in components cannot prevent it. Find the relevant element through `composedPath()` and a `data-track` attribute, not through texts or classes. Do not record any content that users entered, respect their consent, and send data in batches with `navigator.sendBeacon`. Keep the listener short, because it runs at every click, and catch errors inside it.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Trace', task: 'Nest four boxes and print the path of each click.', expected: 'You predict the order for each box before you click.' },
    { level: 'intermediate', title: 'Clickable card', task: 'Build a card that opens on click but contains two buttons that do not open it.', expected: 'No `stopPropagation`, and it can be used with the keyboard.' },
    { level: 'advanced', title: 'Nested menus', task: 'Build two nested menus in which an outside click closes only the inner one.', expected: 'It works for elements that disappear during the click.' },
  ],
  quiz: [
    { question: 'In which order do listeners run when a button inside a div is clicked?', options: ['div, button', 'button, div', 'At the same time', 'Only the button'], answer: 1, explanation: 'Normal listeners run from the inside to the outside.' },
    { question: 'Which method lets a listener stop other listeners on the same element?', options: ['preventDefault', 'stopPropagation', 'stopImmediatePropagation', 'return false'], answer: 2, explanation: 'stopPropagation still lets the other listeners of that element run.' },
    { question: 'Which event bubbles?', options: ['focus', 'mouseenter', 'focusin', 'blur'], answer: 2, explanation: 'focusin is the bubbling partner of focus.' },
  ],
  diagrams: ['html-dom-tree'],
};
