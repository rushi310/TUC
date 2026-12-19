import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'html',
  topicId: 'html5-features',
  title: 'HTML5 Features',
  level: 'intermediate',
  minutes: 35,
  summary: 'The modern built-in features that replaced plugins and custom scripts: details, dialog, popover, canvas, SVG and data attributes.',

  definition: [
    '"HTML5" is the popular name for the large update that gave HTML semantic elements, native media, drawing, new form controls and built-in interactive elements. The standard is now the HTML Living Standard and has no version number.',
    'In everyday use, HTML5 features means elements such as `<main>`, `<video>`, `<canvas>`, `<details>` and `<dialog>`, together with custom `data-*` attributes.',
  ],
  why: [
    'Before these features, developers needed plugins for video, image tricks for drawing, and hundreds of lines of script for a dialog that trapped focus properly.',
    'Built-in elements are smaller and better tested, and they handle keyboards and assistive technology. Each one you use is code you do not have to maintain.',
  ],
  internals: [
    '`<details>` stores its state in the `open` attribute. The browser hides everything except `<summary>` until it is open, and find-in-page can open it when it contains a match.',
    '`dialog.showModal()` places the dialog in the top layer, above every other element whatever its `z-index`. The rest of the page becomes inert, so it cannot be clicked or focused. Escape closes the dialog, and focus returns to the element that had it before.',
    '`<canvas>` is a bitmap. You draw with commands and the browser keeps only the pixels, so it has no knowledge of the shapes. SVG is the opposite: each shape is a DOM node that can be styled, clicked and described.',
    'The `popover` attribute also uses the top layer but leaves the page usable. With the default `auto` value, it closes on Escape or on a click outside, a behaviour known as light dismiss.',
  ],
  syntax: [
    {
      title: 'Built-in interactive elements',
      level: 'beginner',
      language: 'html',
      code: `<details>
  <summary>Is there a certificate?</summary>
  <p>Yes, after the final project.</p>
</details>

<button type="button" popovertarget="tip">What is LTS?</button>
<p id="tip" popover>Long-term support: a release that gets fixes for years.</p>

<svg viewBox="0 0 100 100" width="80" height="80" role="img" aria-label="Green circle">
  <circle cx="50" cy="50" r="40" fill="#116632" />
</svg>

<progress value="60" max="100">60%</progress>
<meter value="0.8" min="0" max="1">80%</meter>`,
    },
  ],
  examples: [
    {
      title: 'An FAQ that opens one answer at a time',
      level: 'beginner',
      language: 'html',
      filename: 'faq.html',
      code: `<h2>Questions</h2>
<details name="faq" open>
  <summary>How long is the course?</summary>
  <p>Six months, two hours a day.</p>
</details>
<details name="faq">
  <summary>Do I need a laptop?</summary>
  <p>Yes, with at least 8 GB of memory.</p>
</details>`,
      output: `At first:                     the first answer is open
After opening the second one: the first closes by itself`,
      steps: [
        'A `<summary>` acts as a button and works with Enter and Space.',
        'The `open` attribute sets the first state. The browser adds and removes it as the user clicks.',
        'Giving both the same `name` makes them exclusive: opening one closes the other.',
        'No JavaScript is involved.',
      ],
    },
    {
      title: 'A confirmation dialog',
      level: 'intermediate',
      language: 'html',
      filename: 'confirm.html',
      code: `<button type="button" id="delete">Delete course</button>
<p id="result" role="status"></p>

<dialog id="confirm" aria-labelledby="confirm-title">
  <form method="dialog">
    <h2 id="confirm-title">Delete this course?</h2>
    <p>This cannot be undone.</p>
    <button value="cancel" autofocus>Cancel</button>
    <button value="delete">Delete</button>
  </form>
</dialog>

<style>
  dialog::backdrop { background: rgb(0 0 0 / 0.6); }
</style>

<script>
  const dialog = document.getElementById('confirm');
  document.getElementById('delete').addEventListener('click', () => {
    dialog.returnValue = '';
    dialog.showModal();
  });
  dialog.addEventListener('close', () => {
    document.getElementById('result').textContent =
      dialog.returnValue === 'delete' ? 'Course deleted' : 'Nothing was deleted';
  });
</script>`,
      output: `Delete pressed           → Course deleted
Cancel or Escape pressed → Nothing was deleted`,
      steps: [
        '`showModal()` opens the dialog and makes the rest of the page inert.',
        '`autofocus` puts focus on Cancel, the safe choice.',
        'A form with `method="dialog"` closes the dialog without a request and stores the button\'s `value` in `returnValue`.',
        'Escape closes the dialog without changing `returnValue`, so it is cleared before each opening.',
        'The browser returns focus to the Delete button afterwards.',
      ],
    },
    {
      title: 'The same chart in canvas and SVG',
      level: 'advanced',
      language: 'html',
      filename: 'chart.html',
      code: `<canvas id="canvas" width="300" height="120" role="img" aria-label="Scores: Asha 90, Ravi 60"></canvas>
<svg id="svg" viewBox="0 0 300 120" width="300" height="120" role="img" aria-label="Scores: Asha 90, Ravi 60"></svg>
<p id="info"></p>

<script>
  const data = [['Asha', 90], ['Ravi', 60]];

  // Canvas: draw pixels. Scale for sharp output on high-density screens.
  const canvas = document.getElementById('canvas');
  const ratio = window.devicePixelRatio || 1;
  canvas.width = 300 * ratio;
  canvas.height = 120 * ratio;
  canvas.style.width = '300px';
  canvas.style.height = '120px';
  const ctx = canvas.getContext('2d');
  ctx.scale(ratio, ratio);
  ctx.fillStyle = '#3538cd';
  data.forEach(([, score], i) => ctx.fillRect(20 + i * 80, 110 - score, 50, score));

  // SVG: create one element per bar.
  const svg = document.getElementById('svg');
  data.forEach(([name, score], i) => {
    const bar = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    const box = { x: 20 + i * 80, y: 110 - score, width: 50, height: score, fill: '#116632' };
    for (const [key, value] of Object.entries(box)) bar.setAttribute(key, value);
    bar.addEventListener('click', () => (document.getElementById('info').textContent = name + ': ' + score));
    svg.append(bar);
  });

  console.log('canvas children:', canvas.children.length, '| svg children:', svg.children.length);
</script>`,
      output: `canvas children: 0 | svg children: 2
Clicking the first green bar shows "Asha: 90"`,
      steps: [
        'The canvas has no child elements, because only pixels remain after drawing.',
        'To react to a click on a canvas bar, you would calculate which bar lies under the pointer.',
        'Every SVG bar is an element and can have its own listener and CSS.',
        'SVG elements need `createElementNS`. With `createElement` they would be unknown HTML elements and stay invisible.',
        'Both need `role="img"` and a label. In a real page, add a data table as well.',
      ],
    },
  ],
  lineByLine: [
    { code: '<details name="faq">', note: 'The shared name makes an exclusive accordion.' },
    { code: 'dialog.showModal()', note: 'Modal. `show()` opens it without blocking the page or using the top layer.' },
    { code: '<form method="dialog">', note: 'Closes the dialog and records which button was used.' },
    { code: 'popovertarget="tip"', note: 'Connects a button to an element with the `popover` attribute, with no script.' },
  ],
  realWorld: [
    'The search palette in this platform is a native `<dialog>`, which provides the focus handling and Escape behaviour.',
    'Chart libraries choose between the two: Chart.js draws on canvas, and D3 is most often used with SVG.',
    'Games, maps with many points and image editors use canvas, or WebGL, since thousands of DOM nodes would be slow.',
  ],
  mistakes: [
    { mistake: 'Opening a modal by adding the `open` attribute.', fix: 'Call `showModal()`. The attribute shows it without the backdrop, focus handling or inert page.' },
    { mistake: 'Setting canvas size only in CSS.', fix: 'Set the `width` and `height` attributes too. Otherwise a 300 × 150 bitmap is stretched and looks blurred.' },
    { mistake: 'Adding `tabindex` to `<dialog>`.', fix: 'Put focus on a control inside it, with `autofocus`.' },
    { mistake: 'Using `<progress>` for a measurement such as disk space.', fix: '`<progress>` is for a task that is completing. Use `<meter>` for a value in a range.' },
    { mistake: 'Drawing text information only on a canvas.', fix: 'Offer the same information as text or a table.' },
  ],
  bestPractices: [
    'Look for a native element before installing a component.',
    'Use SVG for icons and small charts, and canvas for thousands of moving objects.',
    'Check support on MDN Baseline and test for the feature when in doubt.',
    'Use a dialog only when the user must decide something now.',
    'Keep `data-*` values small. Store application state in JavaScript.',
  ],
  interview: [
    { level: 'beginner', question: 'What are the main features added with HTML5?', answer: 'Semantic elements such as `<header>`, `<nav>`, `<main>` and `<article>`, native `<audio>` and `<video>`, `<canvas>` and inline SVG, new input types with validation, `data-*` attributes, and interactive elements such as `<details>` and `<dialog>`. Related browser APIs include web storage, geolocation and web workers.' },
    { level: 'beginner', question: 'What is the details element used for?', answer: 'It creates a section that opens and closes, without JavaScript. `<summary>` is the visible, clickable label, and the rest is hidden until it is opened. It suits FAQs and optional information. It should not hide something every reader needs.' },
    { level: 'intermediate', question: 'What does showModal() do that show() does not?', answer: '`showModal()` puts the dialog in the top layer with a backdrop, makes the rest of the page inert, closes on Escape and restores focus. `show()` displays an ordinary non-modal dialog in normal stacking order, and the page stays interactive.' },
    { level: 'intermediate', question: 'When do you choose canvas and when SVG?', answer: 'Choose SVG when there are few shapes, when they must stay sharp at any size, or when they need events, CSS or accessible names. Choose canvas when there are thousands of objects, constant redrawing or pixel work such as image filters. SVG slows down with many nodes, and canvas leaves hit-testing and accessibility to you.' },
    { level: 'advanced', question: 'What is the top layer, and which problem does it solve?', answer: 'It is a layer the browser draws above the whole document, used by modal dialogs, popovers and full-screen elements. Elements in it are not limited by the `z-index`, `overflow: hidden` or `transform` of their ancestors. Before it existed, libraries moved dialogs to the end of `<body>` and competed with ever higher z-index values.' },
    { level: 'scenario', question: 'You replace a library modal with <dialog>, and the page behind it still scrolls. What do you do?', answer: 'That is expected, because an inert page can still be scrolled with the wheel or touch. Add a rule such as `html:has(dialog[open]) { overflow: hidden; }` and `scrollbar-gutter: stable` to avoid a sideways jump when the scrollbar vanishes. Set `overscroll-behavior: contain` on the scrollable part of the dialog. Test on iOS, where scroll locking has special cases.' },
    { level: 'production', question: 'How do you decide whether a new HTML feature is ready for production?', answer: 'Check its Baseline status and compare it with your own analytics of browser versions, not only global figures. Prefer features that degrade well: an unsupported `<details name>` simply allows several open items. For others, use feature detection and load a polyfill only when needed. Write down the lowest supported browser, test it in CI, and remove polyfills when they are no longer required.' },
  ],
  assignments: [
    { level: 'beginner', title: 'FAQ page', task: 'Build an FAQ with five questions, using `<details>` with a shared name and custom styling for the marker.', expected: 'It works with keyboard only and needs no script.' },
    { level: 'intermediate', title: 'Edit dialog', task: 'Create a dialog containing a form to rename an item, with validation and a cancel button.', expected: 'Cancel changes nothing, saving updates the item, and focus returns to the opener.' },
    { level: 'advanced', title: 'Performance comparison', task: 'Draw 100, 1,000 and 10,000 moving circles in both canvas and SVG and measure frames per second.', expected: 'A table of results and a conclusion about when to switch.' },
  ],
  quiz: [
    { question: 'Which call opens a dialog that blocks the rest of the page?', options: ['dialog.show()', 'dialog.open = true', 'dialog.showModal()', 'dialog.popover()'], answer: 2, explanation: 'Only showModal uses the top layer, the backdrop and makes the page inert.' },
    { question: 'What does a canvas remember after you draw a rectangle?', options: ['The rectangle object', 'Only the pixels', 'An SVG element', 'The draw command'], answer: 1, explanation: 'Canvas is a bitmap, so to change a shape you redraw it.' },
    { question: 'Which element fits "72 GB of 100 GB used"?', options: ['<progress>', '<meter>', '<output>', '<details>'], answer: 1, explanation: 'It is a measurement within a known range. progress describes how far a task has come.' },
  ],
  diagrams: [],
};
