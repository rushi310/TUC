import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'javascript',
  topicId: 'events',
  title: 'Events',
  level: 'intermediate',
  minutes: 35,
  summary: 'Reacting to clicks, keys and forms with addEventListener, using the event object, stopping default actions and cleaning up.',

  definition: [
    'An event is a message that something has happened: a click, a key press, a finished download. A listener is a function that the browser calls when it happens.',
    'The listener receives an event object with details, such as the element, the key or the position of the mouse.',
  ],
  why: [
    'Programs with a user interface spend most of their time waiting. Events let them react at the right moment without asking again and again.',
    'You can attach many listeners to one element, so independent parts of a page do not get in each other\'s way.',
  ],
  internals: [
    'Events are handled one after another on the main thread. A slow listener delays all others and the drawing of the page.',
    'Many events have a default action: a link opens, a form is sent, a key writes a character. `preventDefault()` stops it, if the event is cancelable.',
    '`removeEventListener` needs the same function and the same `capture` setting as when adding. An `AbortController` signal can remove many listeners at once.',
    'Passive listeners promise not to call `preventDefault()`. The browser can then scroll without waiting. For `wheel` and touch events on the window or body, browsers assume passive by default.',
    'A real click has `event.isTrusted === true`. Clicks made by scripts have `false`. Some functions, such as opening a window or copying, need a real user action.',
    '`click` is also sent for keyboard use of buttons and links, so it is the right event for actions.',
  ],
  syntax: [
    {
      title: 'Adding and removing',
      level: 'beginner',
      language: 'javascript',
      code: `const button = document.querySelector('button');

function onClick(event) {
  event.type;            // 'click'
  event.target;          // the element that was clicked
  event.currentTarget;   // the element with the listener
  event.preventDefault();
}
button.addEventListener('click', onClick);
button.removeEventListener('click', onClick);

button.addEventListener('click', onClick, { once: true });       // only one time
window.addEventListener('scroll', onClick, { passive: true });   // never blocks scrolling

const controller = new AbortController();
button.addEventListener('click', onClick, { signal: controller.signal });
controller.abort();      // removes all listeners with this signal

// Your own event
button.dispatchEvent(new CustomEvent('course:added', { detail: { id: 7 }, bubbles: true }));`,
    },
  ],
  examples: [
    {
      title: 'Button, input and key',
      level: 'beginner',
      language: 'html',
      filename: 'basic.html',
      code: `<button type="button">Count</button>
<input aria-label="Name" />

<script>
  let count = 0;
  const button = document.querySelector('button');
  button.addEventListener('click', (event) => {
    count++;
    console.log(event.type, count, event.target.tagName);
  });

  const input = document.querySelector('input');
  input.addEventListener('input', () => console.log('value:', input.value));
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') console.log('Enter was pressed');
  });

  // Simulate the user
  button.click();
  button.click();
  input.value = 'Asha';
  input.dispatchEvent(new Event('input'));
  input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
</script>`,
      output: `click 1 BUTTON
click 2 BUTTON
value: Asha
Enter was pressed`,
      steps: [
        '`addEventListener` connects an event name with a function.',
        'The function gets the event object as its argument.',
        '`input` is sent at each change of the text, and `change` only when the field is left.',
        '`event.key` gives the name of the key, independent of its position.',
        'The last lines act for the user. Setting `value` by script does not send an event by itself.',
      ],
    },
    {
      title: 'Handling a form',
      level: 'intermediate',
      language: 'html',
      filename: 'form.html',
      code: `<form id="login">
  <label>Email <input name="email" type="email" required /></label>
  <label><input name="remember" type="checkbox" value="yes" checked /> Remember me</label>
  <button>Log in</button>
</form>
<p role="status" id="message"></p>

<script>
  const form = document.getElementById('login');
  const message = document.getElementById('message');

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    message.textContent = 'Welcome, ' + data.email;
    console.log(event.type, JSON.stringify(data));
  });

  console.log('empty:', form.checkValidity());
  form.requestSubmit();                       // refused, because the field is empty
  form.elements.email.value = 'asha@example.com';
  form.requestSubmit();
  console.log(message.textContent);
</script>`,
      output: `empty: false
submit {"email":"asha@example.com","remember":"yes"}
Welcome, asha@example.com`,
      steps: [
        'Listen to `submit` on the form, not to `click` on the button. Then Enter also works.',
        '`preventDefault()` stops the browser from sending the form and loading a new page.',
        '`FormData` collects all fields with a `name`. A checkbox that is not ticked is missing.',
        '`requestSubmit()` behaves like the button and checks the fields first. The first attempt sends no event.',
        '`form.submit()` would skip both the check and the listener.',
      ],
    },
    {
      title: 'Cleaning up, and your own events',
      level: 'advanced',
      language: 'html',
      filename: 'cleanup.html',
      code: `<div id="app"></div>

<script>
  class Dropdown {
    #controller = new AbortController();

    constructor(host) {
      this.host = host;
      const { signal } = this.#controller;
      document.addEventListener('keydown', (e) => this.#onKey(e), { signal });
      window.addEventListener('resize', () => this.close('resize'), { signal, passive: true });
    }
    #onKey(event) {
      if (event.key === 'Escape') this.close('escape');
    }
    close(reason) {
      const event = new CustomEvent('dropdown:close', { detail: { reason }, bubbles: true, cancelable: true });
      const allowed = this.host.dispatchEvent(event);
      console.log(reason, allowed ? 'closed' : 'kept open');
    }
    destroy() {
      this.#controller.abort();
    }
  }

  const app = document.getElementById('app');
  const dropdown = new Dropdown(app);
  app.addEventListener('dropdown:close', (e) => {
    if (e.detail.reason === 'resize') e.preventDefault();
  });

  const escape = () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
  escape();
  window.dispatchEvent(new Event('resize'));
  dropdown.destroy();
  escape();
  console.log('no reaction after destroy');
</script>`,
      output: `escape closed
resize kept open
no reaction after destroy`,
      steps: [
        'Both listeners are on global objects, so they would live on after the component is gone.',
        'They share one signal. `abort()` removes both in one step.',
        'A `CustomEvent` carries its data in `detail`.',
        '`dispatchEvent` runs the listeners immediately and returns `false` if one of them called `preventDefault()`.',
        'Thus other code can object to the closing without the dropdown knowing about it.',
        'In Angular, host listeners and template listeners are removed automatically, but those you add yourself are not.',
      ],
    },
  ],
  lineByLine: [
    { code: "addEventListener('submit', …)", note: 'On the form. Covers the button and the Enter key.' },
    { code: 'event.preventDefault()', note: 'Stops the default action, not the distribution to other listeners.' },
    { code: '{ once: true }', note: 'The listener removes itself after the first call.' },
    { code: 'controller.abort()', note: 'Removes all listeners that were added with its signal.' },
  ],
  realWorld: [
    'In Angular, `(click)="save()"` registers a listener, and `output()` defines your own component events.',
    'Node.js has a similar idea in `EventEmitter`, with `on`, `off` and `emit`. `EventTarget` exists there too.',
    'Analytics tools listen for clicks on the document and record which elements are used.',
  ],
  mistakes: [
    { mistake: 'Calling the function while registering: `addEventListener("click", save())`.', fix: 'Pass `save` without brackets.' },
    { mistake: 'Adding a listener again for each opening of a dialog.', fix: 'Add it once, or remove it when closing.' },
    { mistake: 'Using `onclick = …` in several places.', fix: 'Only the last one counts. Use `addEventListener`.' },
    { mistake: 'Using `click` on a `<div>`.', fix: 'Use a `<button>`, which also works with the keyboard.' },
    { mistake: 'Using `keypress` or `keyCode`.', fix: 'Both are outdated. Use `keydown` with `event.key`.' },
  ],
  bestPractices: [
    'Keep listeners short and move the logic into functions.',
    'Remove global listeners when a component ends.',
    'Use `passive: true` for scrolling if you do not prevent it.',
    'Use debouncing or throttling for frequent events.',
    'Never block basic functions such as copying, zooming or the context menu.',
  ],
  interview: [
    { level: 'beginner', question: 'How do you react to a click in JavaScript?', answer: 'Call `element.addEventListener("click", handler)`. The browser runs the handler for each click and passes an event object. Several listeners can be added to one element, and they run in the order in which they were added.' },
    { level: 'beginner', question: 'What does preventDefault() do?', answer: 'It stops the browser\'s default action for the event, such as following a link or sending a form. Other listeners still run. It has an effect only for cancelable events, and not in passive listeners.' },
    { level: 'intermediate', question: 'What is the difference between the input and change events?', answer: '`input` is sent at every change of the value, with each character. `change` is sent when the change is confirmed: for text fields on leaving them, and for checkboxes and selects at once. Neither is sent when a script sets `value`.' },
    { level: 'intermediate', question: 'In which ways can you remove an event listener?', answer: 'With `removeEventListener`, using the same function and the same `capture` value, with `{ once: true }`, or with an `AbortController` whose signal is passed while adding. If an element is removed from the page and nothing refers to it any more, its listeners disappear with it.' },
    { level: 'advanced', question: 'What is a passive event listener?', answer: 'It promises not to call `preventDefault()`. For touch and wheel events the browser would otherwise have to wait for the listener before scrolling, which makes scrolling jerky. With `{ passive: true }` it scrolls at once. Calls to `preventDefault()` are then ignored with a warning. If you really want to stop scrolling, set `passive: false` or use the CSS property `touch-action`.' },
    { level: 'scenario', question: 'A form is sent twice when users click quickly. How do you prevent this?', answer: 'On the client, disable the button or ignore further submits while a request is running, and show the state. Enable it again after an error. This is only for comfort, as network repeats and other clients still exist. On the server, use an idempotency key or a unique database rule, so the second request has no effect. Check too whether the listener was registered twice.' },
    { level: 'production', question: 'Single-page app users report that actions run several times after they navigate around. How do you find the cause?', answer: 'The listeners are probably added on each visit to a page and never removed, often on `window` or `document`. In Chrome, `getEventListeners(window)` shows the number, and heap snapshots show old components that are still held. Remove listeners when the component is destroyed, using `DestroyRef` in Angular or an `AbortController`. Add a test that opens and leaves the page several times and then counts the calls.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Character counter', task: 'Show how many of 200 characters are left in a text area while typing.', expected: 'It also works with paste, and the limit is announced.' },
    { level: 'intermediate', title: 'Keyboard shortcuts', task: 'Open a search with Ctrl+K and close it with Escape.', expected: 'No reaction to shortcuts while another field is being used, and the focus returns.' },
    { level: 'advanced', title: 'Event bus', task: 'Write a small `EventEmitter` with `on`, `once`, `off` and `emit`.', expected: 'Removing a listener during `emit` does not cause others to be skipped.' },
  ],
  quiz: [
    { question: 'Which event should you use to handle sending a form?', options: ['click on the button', 'submit on the form', 'change on the fields', 'keydown on Enter'], answer: 1, explanation: 'submit covers every way of sending, including the Enter key.' },
    { question: 'Why does removeEventListener("click", () => f()) have no effect?', options: ['Arrow functions cannot be listeners', 'It is a new function object', 'click cannot be removed', 'f is missing'], answer: 1, explanation: 'You must pass the same function that was added.' },
    { question: 'What does { once: true } do?', options: ['Adds the listener to one element', 'Removes it after the first call', 'Makes it faster', 'Stops bubbling'], answer: 1, explanation: 'The browser removes the listener automatically.' },
  ],
  diagrams: ['js-event-loop'],
};
