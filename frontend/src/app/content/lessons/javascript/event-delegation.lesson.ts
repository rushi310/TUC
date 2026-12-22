import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'javascript',
  topicId: 'event-delegation',
  title: 'Event Delegation',
  level: 'intermediate',
  minutes: 25,
  summary: 'One listener on a container instead of hundreds on its children, finding the right element with closest, and handling items added later.',

  definition: [
    'Event delegation means that you attach one listener to a common ancestor and find out in it which child was meant.',
    'It works because most events bubble upwards.',
  ],
  why: [
    'A list with 1000 rows and three buttons each would need 3000 listeners. With delegation, one is enough.',
    'Rows that are added later work at once, without registering anything.',
  ],
  internals: [
    'The listener receives the event with `target`, the innermost element that was hit. This may be an icon or text inside the button.',
    '`target.closest(selector)` goes upwards from there until something matches. It includes the element itself and returns `null` if nothing is found.',
    '`closest` may find an element outside your container if containers are nested. `container.contains(match)` excludes this.',
    'Data for the action usually comes from `data-` attributes, which are read through `dataset` as strings.',
    'For events that do not bubble, use `focusin`, or listen in the capture phase.',
    'If a child calls `stopPropagation()`, the container does not see the event. Clicks on disabled buttons are not sent either.',
  ],
  syntax: [
    {
      title: 'The pattern',
      level: 'beginner',
      language: 'javascript',
      code: `const list = document.querySelector('#courses');

list.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button || !list.contains(button)) return;       // clicked somewhere else

  const { action } = button.dataset;
  const { id } = button.closest('li').dataset;

  if (action === 'delete') remove(id);
  if (action === 'edit') edit(id);
});

function remove(id) { }
function edit(id) { }`,
    },
  ],
  examples: [
    {
      title: 'One listener for a list',
      level: 'beginner',
      language: 'html',
      filename: 'list.html',
      code: `<ul id="courses">
  <li data-id="1">HTML <button type="button">Choose</button></li>
  <li data-id="2">CSS <button type="button">Choose</button></li>
</ul>

<script>
  const list = document.getElementById('courses');
  list.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) {
      console.log('no button');
      return;
    }
    console.log('chosen:', button.closest('li').dataset.id);
  });

  list.querySelectorAll('button')[1].click();
  list.firstElementChild.click();

  // Added later, works without its own listener
  const li = document.createElement('li');
  li.dataset.id = 3;
  li.innerHTML = 'Java <button type="button"><b>Choose</b></button>';
  list.append(li);
  li.querySelector('b').click();
</script>`,
      output: `chosen: 2
no button
chosen: 3`,
      steps: [
        'The only listener is on the list.',
        '`closest("button")` finds the button that was clicked or gives `null`.',
        'A click on the rest of the row is ignored.',
        'In the new row, the click hits the `<b>` inside the button. `closest` still finds the button.',
        'A check such as `event.target.tagName === "BUTTON"` would fail here.',
      ],
    },
    {
      title: 'Actions through data attributes',
      level: 'intermediate',
      language: 'html',
      filename: 'actions.html',
      code: `<table id="orders">
  <tbody>
    <tr data-id="11"><td>Pen</td><td>
      <button type="button" data-action="increase" aria-label="More pens">+</button>
      <output>1</output>
      <button type="button" data-action="remove" aria-label="Remove pen">×</button>
    </td></tr>
    <tr data-id="12"><td>Book</td><td>
      <button type="button" data-action="increase" aria-label="More books">+</button>
      <output>1</output>
      <button type="button" data-action="remove" aria-label="Remove book">×</button>
    </td></tr>
  </tbody>
</table>

<script>
  const table = document.getElementById('orders');
  const actions = {
    increase(row) {
      const output = row.querySelector('output');
      output.value = Number(output.value) + 1;
    },
    remove(row) {
      const next = row.nextElementSibling ?? row.previousElementSibling;
      row.remove();
      next?.querySelector('button').focus();
    },
  };

  table.addEventListener('click', (event) => {
    const button = event.target.closest('[data-action]');
    if (!button) return;
    const { action } = button.dataset;
    if (!Object.hasOwn(actions, action)) throw new Error('Unknown action: ' + action);
    actions[action](button.closest('tr'));
  });

  const press = (id, action) => table.querySelector(\`[data-id="\${id}"] [data-action="\${action}"]\`).click();
  press(12, 'increase');
  press(12, 'increase');
  press(11, 'remove');
  for (const row of table.querySelectorAll('tr')) {
    console.log(row.dataset.id, row.querySelector('output').value);
  }
  console.log('focus:', document.activeElement.getAttribute('aria-label'));
</script>`,
      output: `12 3
focus: More books`,
      steps: [
        'Each button says in `data-action` what it does.',
        'The object `actions` connects the name with a function. A new action needs no new listener.',
        '`Object.hasOwn` makes sure that only known actions are called.',
        'After removing a row, the focus moves to the neighbouring row. Otherwise keyboard users would begin again at the top.',
      ],
    },
    {
      title: 'A reusable helper',
      level: 'advanced',
      language: 'html',
      filename: 'delegate.html',
      code: `<div id="outer" class="item">
  <div id="box">
    <p class="item" id="one"><span>One</span></p>
    <p id="two">Two</p>
    <p class="item" id="three" data-disabled>Three</p>
  </div>
</div>

<script>
  function delegate(container, type, selector, handler, options = {}) {
    const controller = new AbortController();
    container.addEventListener(type, (event) => {
      const start = event.target instanceof Element ? event.target : event.target.parentElement;
      const match = start?.closest(selector);
      if (match && container.contains(match)) handler.call(match, event, match);
    }, { ...options, signal: controller.signal });
    return () => controller.abort();
  }

  const box = document.getElementById('box');
  const stop = delegate(box, 'click', '.item:not([data-disabled])', (event, item) => {
    console.log('item', item.id, '| target', event.target.tagName);
  });

  document.querySelector('span').click();
  document.getElementById('two').click();
  document.getElementById('three').click();
  stop();
  document.querySelector('span').click();
  console.log('end');
</script>`,
      output: `item one | target SPAN
end`,
      steps: [
        'The helper takes a container, an event, a selector and a function.',
        'The click on "Two" is interesting: `closest` goes further up and finds the outer `.item`, outside the container. `contains` excludes it.',
        '"Three" does not fit the selector. The outer item is found again and excluded.',
        'The returned function removes the listener.',
        'Libraries offer such helpers as well. The principle is always the same.',
      ],
    },
  ],
  lineByLine: [
    { code: "event.target.closest('[data-action]')", note: 'From the element that was hit, upwards to the first match.' },
    { code: 'if (!button) return;', note: 'The click was next to the buttons.' },
    { code: 'container.contains(match)', note: 'Protects against matches outside the container.' },
    { code: 'handler.call(match, event, match)', note: 'Passes the element that was found to the function.' },
  ],
  realWorld: [
    'React uses delegation internally: it registers its listeners at the root of the app.',
    'Angular registers a listener per element. For very long lists, delegation in your own code can be worthwhile, but measure first.',
    'Server-rendered pages with small scripts use it, because content that is loaded later works immediately.',
  ],
  mistakes: [
    { mistake: 'Checking `event.target` directly.', fix: 'The target may be an icon. Use `closest`.' },
    { mistake: 'Forgetting the check for `null`.', fix: 'Clicks next to the items also arrive.' },
    { mistake: 'Delegating everything to `document`.', fix: 'Choose the nearest container that always exists.' },
    { mistake: 'Delegating `mousemove` or `mouseover` without care.', fix: 'They are sent very often. Use throttling or CSS.' },
    { mistake: 'Clickable `<div>` elements, because the listener is on the container anyway.', fix: 'Still use real buttons and links.' },
  ],
  bestPractices: [
    'Use delegation for lists, tables and content that is loaded later.',
    'Use attributes such as `data-action` instead of classes used for design.',
    'Convert ids from `dataset` to the right type.',
    'Use individual listeners if there are only a few elements.',
    'Do not trust `data-` values on the server. Users can change them.',
  ],
  interview: [
    { level: 'beginner', question: 'What is event delegation?', answer: 'Instead of a listener on every child, one listener is attached to the parent. Events bubble up to it, and `event.target` shows where they came from. It saves listeners and also works for children that are added later.' },
    { level: 'beginner', question: 'Why does event delegation work?', answer: 'Because most events, such as `click` and `input`, bubble from the element where they happened up through all ancestors. A listener on the container therefore receives the events of all its descendants.' },
    { level: 'intermediate', question: 'Why should you use closest() instead of checking event.target?', answer: '`event.target` is the innermost element, perhaps an icon inside the button. `closest(selector)` starts there and looks upwards for the button. It returns `null` if the click was somewhere else, which you must check. For nested containers also check with `contains`.' },
    { level: 'intermediate', question: 'What are the limits of event delegation?', answer: 'Events that do not bubble need `focusin` or capturing. If a child calls `stopPropagation`, the container learns nothing. Very frequent events cause a search for each one. And `preventDefault` for touch events needs a listener that is not passive, which would affect the whole container.' },
    { level: 'advanced', question: 'Does delegation always improve performance?', answer: 'It saves memory and time when creating very many elements. Single listeners are cheap today, though, so for a few dozen elements there is no noticeable gain. With delegation each event costs a `closest` search, which is very little for clicks. The more important advantages are simpler code for dynamic content and less cleaning up.' },
    { level: 'scenario', question: 'Buttons in rows that are loaded by "Show more" do not react, but the first ones do. How do you repair it?', answer: 'At page load, `querySelectorAll` attached listeners only to the existing buttons. Attach one listener to the list and use `event.target.closest("button")`. Adding listeners after each loading would also work, but leads easily to double registration. Check that the new rows have the same `data-` attributes, and test with the keyboard as well.' },
    { level: 'production', question: 'Delete buttons carry data-id, and the server deletes by that id. What must you consider for security?', answer: 'Anyone can change the attribute or send the request directly, so the server must check in every request whether the logged-in user may delete this record, and answer with 404 or 403 otherwise. Use DELETE or POST with CSRF protection, never GET. Ask for confirmation or offer an undo, and log who deleted what. The id in the HTML is only a convenience and no protection.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Colour palette', task: 'Create 30 colour buttons and show the chosen colour, with one listener.', expected: 'A click between the buttons does nothing.' },
    { level: 'intermediate', title: 'Task board', task: 'Build a list with the actions done, edit and delete through `data-action`.', expected: 'New tasks work at once, and the focus is handled after deleting.' },
    { level: 'advanced', title: 'Compare', task: 'Measure creating 10,000 rows with single listeners and with delegation.', expected: 'A table with time and memory, and a reasoned recommendation.' },
  ],
  quiz: [
    { question: 'Where is the listener attached in event delegation?', options: ['To every child', 'To a common ancestor', 'To window only', 'To the first child'], answer: 1, explanation: 'The ancestor receives the events of all its descendants by bubbling.' },
    { question: 'What does closest() return if nothing matches?', options: ['undefined', 'null', 'document', 'The element itself'], answer: 1, explanation: 'So the result must be checked before use.' },
    { question: 'Which event cannot be delegated with a normal bubbling listener?', options: ['click', 'input', 'focus', 'keydown'], answer: 2, explanation: 'focus does not bubble. Use focusin or the capture phase.' },
  ],
  diagrams: ['html-dom-tree'],
};
