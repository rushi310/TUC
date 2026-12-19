import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'javascript',
  topicId: 'event-capturing',
  title: 'Event Capturing',
  level: 'intermediate',
  minutes: 20,
  summary: 'The first phase of every event, from the window down to the target, how to listen in it, and the few cases where it is the right tool.',

  definition: [
    'Capturing is the first part of an event\'s journey. The event starts at the window and goes down through all ancestors to the target. After that, bubbling begins.',
    'You listen in this phase by passing `{ capture: true }` to `addEventListener`.',
  ],
  why: [
    'A listener in the capture phase sees an event before the element itself does. It can observe or stop it there.',
    'It also sees events that do not bubble, such as `focus`, `scroll` or a failed image.',
  ],
  internals: [
    'In the early browsers, Netscape sent events downwards and Internet Explorer upwards. The standard combined both.',
    'At the target itself, capture listeners run before the others, even if they were added later. Older browsers used only the order of adding.',
    '`stopPropagation()` in the capture phase means that the event never reaches the target.',
    'A listener with `capture: true` and the same function without it count as two different listeners. `removeEventListener` must give the same value.',
    'The third argument `true` is a short form of `{ capture: true }`.',
    'Non-bubbling events still go through the capture phase of all ancestors.',
  ],
  syntax: [
    {
      title: 'Listening in the capture phase',
      level: 'beginner',
      language: 'javascript',
      code: `const form = document.querySelector('form');
const handler = (event) => console.log(event.eventPhase);   // 1 = capturing

form.addEventListener('click', handler, { capture: true });
form.addEventListener('click', handler, true);              // the same, so it is not added twice

form.removeEventListener('click', handler, { capture: true });   // capture must match

form.addEventListener('focus', handler, { capture: true });      // focus does not bubble`,
    },
  ],
  examples: [
    {
      title: 'Down and up again',
      level: 'beginner',
      language: 'html',
      filename: 'phases.html',
      code: `<div id="outer"><div id="inner"><button type="button" id="target">Go</button></div></div>

<script>
  const PHASES = ['', 'capture', 'target', 'bubble'];
  for (const id of ['outer', 'inner', 'target']) {
    const element = document.getElementById(id);
    const log = (event) => console.log(id, '-', PHASES[event.eventPhase]);
    element.addEventListener('click', log);
    element.addEventListener('click', (e) => log(e), { capture: true });
  }
  document.getElementById('target').click();
</script>`,
      output: `outer - capture
inner - capture
target - target
target - target
inner - bubble
outer - bubble`,
      steps: [
        'Each element has two listeners, one per phase.',
        'First come the capture listeners from the outside to the inside.',
        'At the target, the browser reports phase 2 for both.',
        'Then the normal listeners run from the inside to the outside.',
      ],
    },
    {
      title: 'Seeing events that do not bubble',
      level: 'intermediate',
      language: 'html',
      filename: 'non-bubbling.html',
      code: `<form>
  <input id="name" aria-label="Name" />
</form>

<script>
  const form = document.querySelector('form');
  const input = document.getElementById('name');

  form.addEventListener('focus', () => console.log('bubble listener'));
  form.addEventListener('focus', (e) => console.log('capture listener:', e.target.id), { capture: true });
  form.addEventListener('focusin', (e) => console.log('focusin:', e.target.id));
  input.focus();

  // Failed images anywhere on the page
  document.addEventListener('error', (event) => {
    if (event.target instanceof HTMLImageElement) {
      console.log('image failed:', event.target.alt);
    }
  }, { capture: true });

  const image = document.createElement('img');
  image.alt = 'Campus';
  image.src = 'data:image/png;base64,broken';
  document.body.append(image);
</script>`,
      output: `capture listener: name
focusin: name
image failed: Campus`,
      steps: [
        '`focus` does not bubble, so the normal listener on the form never runs.',
        'In the capture phase, the form receives the event on its way down.',
        '`focusin` is a similar event that bubbles.',
        '`error` events of images do not bubble either. One capture listener on the document notices all of them, including images added later.',
        'Such a listener can show a replacement picture or report the failure.',
      ],
    },
    {
      title: 'Blocking input while saving',
      level: 'advanced',
      language: 'html',
      filename: 'guard.html',
      code: `<section id="editor">
  <button type="button" id="save">Save</button>
  <button type="button" id="delete">Delete</button>
</section>
<p role="status" id="status"></p>

<script>
  const editor = document.getElementById('editor');
  const status2 = document.getElementById('status');
  let saving = false;

  // Runs before the listeners of the buttons
  editor.addEventListener('click', (event) => {
    if (!saving) return;
    event.stopPropagation();
    event.preventDefault();
    console.log('ignored:', event.target.id);
  }, { capture: true });

  document.getElementById('delete').addEventListener('click', () => console.log('deleted'));
  document.getElementById('save').addEventListener('click', async () => {
    saving = true;
    status2.textContent = 'Saving…';
    await Promise.resolve();
    saving = false;
    status2.textContent = 'Saved';
    console.log('saved');
    document.getElementById('delete').click();
  });

  document.getElementById('save').click();
  document.getElementById('delete').click();
</script>`,
      output: `ignored: delete
saved
deleted`,
      steps: [
        'The capture listener on the section sees every click before the buttons do.',
        'While saving, it stops the event. The listener of "Delete" does not run.',
        'After saving, clicks pass through again.',
        'The components inside need not know anything about this rule.',
        'For most cases, the attributes `disabled` or `inert` are clearer, because the state is then visible and is also announced.',
      ],
    },
  ],
  lineByLine: [
    { code: '{ capture: true }', note: 'The listener runs on the way down.' },
    { code: 'event.eventPhase', note: '1 capturing, 2 at the target, 3 bubbling.' },
    { code: "document.addEventListener('error', …, { capture: true })", note: 'Notices failed images, scripts and stylesheets.' },
    { code: 'event.stopPropagation()', note: 'In the capture phase it keeps the event away from the target.' },
  ],
  realWorld: [
    'Focus traps, keyboard shortcuts and statistics often listen in the capture phase, so that other code cannot interfere.',
    'Monitoring tools use it to find failed resources.',
    'In React there are special names for it, such as `onClickCapture`. In Angular templates you use `addEventListener` directly if you need it.',
  ],
  mistakes: [
    { mistake: 'Using capture everywhere.', fix: 'Normal listeners are right in nearly all cases.' },
    { mistake: 'Removing a listener without giving `capture`.', fix: 'It stays active. Pass the same value, or use a signal.' },
    { mistake: 'Stopping events at the document in the capture phase.', fix: 'Nothing on the page works any more. Check the condition carefully.' },
    { mistake: 'Using capture to change the order of listeners by force.', fix: 'Restructure the code so that the order does not matter.' },
    { mistake: 'Believing that every event bubbles, so capture is never needed.', fix: 'Remember `focus`, `scroll` and `error`.' },
  ],
  bestPractices: [
    'Write `{ capture: true }` instead of only `true`.',
    'Use `focusin` for focus if it is enough.',
    'Keep capture listeners short, because they affect every event below.',
    'Explain in a comment why capture is needed.',
    'Prefer `inert` or `disabled` for blocking.',
  ],
  interview: [
    { level: 'beginner', question: 'What are the phases of a DOM event?', answer: 'Capturing, from the window down to the target. Then the target phase, at the element itself. Then bubbling, from the target back up to the window. Normal listeners run at the target and during bubbling, and capture listeners during the way down.' },
    { level: 'beginner', question: 'How do you register a listener for the capture phase?', answer: 'Pass `{ capture: true }` or simply `true` as the third argument of `addEventListener`. To remove it, give the same value to `removeEventListener`.' },
    { level: 'intermediate', question: 'When is capturing useful in practice?', answer: 'For events that do not bubble, such as `focus`, `scroll` and `error`, if you want to handle them on an ancestor. Also if you must act before the target does, as in a focus trap, or if other code stops bubbling and you still need to see the event, for example for statistics.' },
    { level: 'intermediate', question: 'What happens if stopPropagation is called in a capture listener?', answer: 'The event ends there. It does not reach the target or any listener further in, and it does not bubble. The default action of the browser still happens unless `preventDefault()` is called as well.' },
    { level: 'advanced', question: 'In which order do capture and bubble listeners run on the target itself?', answer: 'In current browsers, capture listeners run first, also at the target, and then the others. Within each group, the order of adding counts. Before about 2021, at the target only the order of adding mattered, independent of the capture setting. Code that depended on it could change its behaviour.' },
    { level: 'scenario', question: 'A keyboard shortcut does not work while a third-party editor has the focus. What can you try?', answer: 'The editor probably handles `keydown` and calls `stopPropagation()`. Register your listener on `window` with `{ capture: true }`, so that it runs earlier. If it handles the key, call `preventDefault()` and `stopPropagation()`, so that the editor does not react too. Limit it to your own combination, leave normal typing alone, and check whether the editor has an official interface for shortcuts. If it is in an iframe from another origin, this is not possible.' },
    { level: 'production', question: 'How would you report resources that fail to load for real users?', answer: 'Register a capture listener for `error` on `window` as early as possible in the page, and check whether `target` is an image, script or link element. Collect the address without personal parameters, the page and the release, limit the number of reports, and send them with `sendBeacon`. Failed scripts can also be noticed through the Reporting API. Compare the rate per release and region, because some failures come from ad blockers or lost connections.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Phase display', task: 'Colour nested boxes in the order in which they are reached, down and up.', expected: 'A delay makes both directions visible.' },
    { level: 'intermediate', title: 'Focus log', task: 'Print every focus change on a page with one listener, once with `focus` and once with `focusin`.', expected: 'Both lists are the same, and you can explain the difference in registration.' },
    { level: 'advanced', title: 'Replacement images', task: 'Replace all failed images on a page by a placeholder with one listener.', expected: 'No endless loop if the placeholder fails too, and later images are included.' },
  ],
  quiz: [
    { question: 'In which direction does the capture phase go?', options: ['From the target to the window', 'From the window to the target', 'Between siblings', 'In both directions'], answer: 1, explanation: 'Bubbling goes the opposite way afterwards.' },
    { question: 'Which phase lets a form notice "focus" events of its fields?', options: ['Bubbling', 'Capturing', 'None', 'Only the target phase'], answer: 1, explanation: 'focus does not bubble, but it passes through the ancestors on the way down.' },
    { question: 'What does addEventListener("click", f, true) mean?', options: ['The listener runs once', 'It is passive', 'It runs in the capture phase', 'It cannot be removed'], answer: 2, explanation: 'A boolean third argument is the capture setting.' },
  ],
  diagrams: ['html-dom-tree'],
};
