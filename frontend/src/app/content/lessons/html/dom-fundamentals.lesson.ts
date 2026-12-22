import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'html',
  topicId: 'dom-fundamentals',
  title: 'DOM Fundamentals',
  level: 'intermediate',
  minutes: 35,
  summary: 'The tree of objects the browser builds from your HTML: node types, relationships, finding elements, and changing the page safely.',

  definition: [
    'The DOM (Document Object Model) is the browser\'s live representation of a page: a tree of objects, where each element, text and comment is a node. JavaScript reads and changes the page through it.',
    'The DOM is not your HTML file. The file is the starting text. The DOM is what exists now, after the parser repaired mistakes and scripts made changes.',
  ],
  why: [
    'CSS selectors, events, frameworks, browser tests and screen readers all work with this tree. If you can picture it, many bugs explain themselves.',
    'Angular and React update the DOM for you, but you still meet it when measuring an element, moving focus, or using a library that knows nothing about the framework.',
  ],
  internals: [
    'Every node inherits from `Node`. The types you meet most are Document (9), Element (1), Text (3) and Comment (8). Spaces and line breaks between tags become text nodes too, which is why `firstChild` often returns whitespace.',
    'Each node stores its relationships: parent, children and siblings. There are two sets of properties. `childNodes`, `firstChild` and `nextSibling` include every node. `children`, `firstElementChild` and `nextElementSibling` include elements only.',
    '`querySelectorAll` returns a static list, a snapshot. `getElementsByClassName` and `children` return live collections that change as the page changes. Removing items while looping over a live collection skips some of them.',
    'A node can be in only one place. Appending an existing node moves it. To have two, use `cloneNode(true)`, which copies markup but not listeners added with `addEventListener`.',
    'Changing the DOM marks layout as out of date, and the browser normally recalculates it once, before the next paint. Reading a value such as `offsetHeight` right after a change forces it to calculate immediately.',
  ],
  syntax: [
    {
      title: 'Finding, reading and changing nodes',
      level: 'beginner',
      language: 'javascript',
      code: `// Find
const card = document.querySelector('.card');          // first match or null
const items = document.querySelectorAll('.card li');   // static NodeList

// Read and change
card.textContent;                     // text only, safe to write
card.classList.add('active');
card.setAttribute('data-state', 'open');

// Create and insert
const note = document.createElement('p');
note.textContent = 'Saved';
card.append(note);                    // last child
card.before(note);                    // moves it: a node has one parent

// Remove
note.remove();

// Travel
card.parentElement;
card.children;
card.closest('section');              // nearest ancestor that matches`,
    },
  ],
  examples: [
    {
      title: 'Nodes and whitespace',
      level: 'beginner',
      language: 'html',
      filename: 'nodes.html',
      code: `<ul id="list">
  <li>HTML</li>
  <!-- more soon -->
  <li>CSS</li>
</ul>

<script>
  const list = document.getElementById('list');
  console.log('childNodes:', list.childNodes.length);
  console.log('children:', list.children.length);
  console.log('firstChild:', list.firstChild.nodeName);
  console.log('firstElementChild:', list.firstElementChild.textContent);
  console.log('next:', list.firstElementChild.nextElementSibling.textContent);
</script>`,
      output: `childNodes: 7
children: 2
firstChild: #text
firstElementChild: HTML
next: CSS`,
      steps: [
        'The list contains two elements, one comment and four pieces of whitespace: seven nodes.',
        '`children` counts elements only, so it returns 2.',
        '`firstChild` is the line break and spaces before the first `<li>`.',
        'For normal work, use the versions with "Element" in the name.',
      ],
    },
    {
      title: 'Live and static collections',
      level: 'intermediate',
      language: 'html',
      filename: 'collections.html',
      code: `<div id="box">
  <p class="old">1</p>
  <p class="old">2</p>
  <p class="old">3</p>
</div>

<script>
  const live = document.getElementsByClassName('old');
  const fixed = document.querySelectorAll('.old');

  for (let i = 0; i < live.length; i++) live[i].classList.remove('old');

  console.log('live:', live.length, 'static:', fixed.length);
  console.log('left:', live[0].textContent);

  // Safe: the static list does not change during the loop
  fixed.forEach((p) => p.classList.remove('old'));
  console.log('after forEach:', live.length);
</script>`,
      output: `live: 1 static: 3
left: 2
after forEach: 0`,
      steps: [
        'At i = 0, removing the class takes paragraph 1 out of the live collection. Paragraph 2 moves to index 0.',
        'At i = 1, the loop changes paragraph 3, which is now at index 1. Paragraph 2 was skipped.',
        'The loop ends, because `live.length` is now 1.',
        'The static list still holds all three elements, so `forEach` reaches each one.',
      ],
    },
    {
      title: 'Adding many rows efficiently',
      level: 'advanced',
      language: 'html',
      filename: 'batch.html',
      code: `<ul id="users"></ul>

<script>
  const users = Array.from({ length: 1000 }, (_, i) => ({ id: i + 1, name: 'User ' + (i + 1) }));
  const list = document.getElementById('users');
  let records = 0;

  new MutationObserver((changes) => {
    records += changes.length;
    console.log('mutation records:', records, 'items:', list.children.length);
  }).observe(list, { childList: true });

  const fragment = document.createDocumentFragment();
  for (const user of users) {
    const li = document.createElement('li');
    li.dataset.id = user.id;
    li.textContent = user.name;
    fragment.append(li);
  }
  list.append(fragment); // one insertion for 1000 items

  console.log('fragment is now empty:', fragment.childNodes.length === 0);
</script>`,
      output: `fragment is now empty: true
mutation records: 1 items: 1000`,
      steps: [
        'A `DocumentFragment` is a small container outside the page, so filling it changes nothing on screen.',
        'Appending it moves all its children into the list and leaves the fragment empty.',
        'The observer reports a single change record for 1,000 items. Appending each item directly would create 1,000 records.',
        'The observer callback is a microtask, so its line is printed after the script has finished.',
        'The browser paints once in both cases. The real cost to avoid is reading layout between the insertions.',
      ],
    },
  ],
  lineByLine: [
    { code: "document.querySelector('.card')", note: 'Returns `null` when nothing matches, so check it before use.' },
    { code: 'note.textContent = userInput;', note: 'Always treated as text. `innerHTML` would parse it and can run injected code.' },
    { code: "card.closest('section')", note: 'Starts with the element itself and then goes up the tree.' },
    { code: 'fragment.append(li)', note: 'Builds the content outside the page.' },
  ],
  realWorld: [
    'Angular creates and updates DOM nodes from compiled templates. Use `viewChild` and `afterNextRender` when you need the real element, and never change nodes Angular controls.',
    'Testing tools such as Playwright find elements in the DOM by role and text, much like a user would.',
    'Browser extensions and analytics scripts use `MutationObserver` to react to content that appears later.',
  ],
  mistakes: [
    { mistake: 'Running a script before the elements exist.', fix: 'Load it with `defer` or `type="module"`. Otherwise `querySelector` returns `null`.' },
    { mistake: 'Writing user data with `innerHTML`.', fix: 'Use `textContent`, or sanitise HTML with a library such as DOMPurify.' },
    { mistake: 'Using `innerHTML +=` to add one item.', fix: 'Use `append` or `insertAdjacentHTML`. The shorthand rebuilds all children and loses their listeners and input values.' },
    { mistake: 'Changing a live collection in an index loop.', fix: 'Copy it first with `[...collection]`.' },
    { mistake: 'Alternating between writing styles and reading sizes.', fix: 'Read everything first, then write, to avoid repeated layout work.' },
  ],
  bestPractices: [
    'Keep state in JavaScript and treat the DOM as its display.',
    'Keep a reference to an element instead of searching for it repeatedly.',
    'Use event delegation for long or changing lists.',
    'Toggle classes rather than setting many inline styles.',
    'Remove listeners and observers when they are no longer needed; `AbortController` can remove several at once.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the DOM?', answer: 'It is the browser\'s object representation of a page, organised as a tree of nodes. JavaScript uses it to find, change, add and remove content and to react to events. It is created from HTML but is a live structure, so it can differ from the original file.' },
    { level: 'beginner', question: 'What is the difference between textContent and innerHTML?', answer: '`textContent` reads or writes plain text. `innerHTML` reads or writes markup, which the browser parses into elements. Use `textContent` for anything a user supplied, because `innerHTML` can create elements that run scripts, which is cross-site scripting.' },
    { level: 'intermediate', question: 'What is the difference between a NodeList and an HTMLCollection?', answer: 'An HTMLCollection contains only elements and is live, as returned by `children` and `getElementsByClassName`. A NodeList can contain any node type. The one from `querySelectorAll` is static, but `childNodes` gives a live one. NodeList has `forEach`, and HTMLCollection does not, so convert it with `Array.from`.' },
    { level: 'intermediate', question: 'What happens when you append an element that is already in the document?', answer: 'It is moved, since a node can have only one parent. Listeners and state stay with it. To show the same content twice, clone it with `cloneNode(true)`. Note that the clone also copies the id and does not get listeners added by `addEventListener`.' },
    { level: 'advanced', question: 'What is layout thrashing?', answer: 'It is forcing the browser to calculate layout many times in one task. After a DOM or style change, layout is out of date, and reading `offsetWidth` or `getBoundingClientRect()` makes the browser calculate at once. In a loop that writes and reads alternately, this happens on every pass. Group all reads before all writes, or write inside `requestAnimationFrame`.' },
    { level: 'scenario', question: 'A single-page app gets slower the longer it is open. How could the DOM be involved?', answer: 'Detached nodes may still be referenced by listeners, timers, closures or caches, so they cannot be garbage collected. Open and close the suspect view several times, take heap snapshots and search for "Detached". Follow the retainers to the code that holds them, which is often a listener on `window` or an observer that was never disconnected. Clean it up when the component is destroyed and repeat the measurement.' },
    { level: 'production', question: 'How do you prevent DOM-based cross-site scripting in a large front end?', answer: 'Avoid dangerous sinks such as `innerHTML`, `document.write` and `eval`, and enforce this with lint rules. Rely on the framework\'s escaping, and review every use of its bypass functions. When rich text is required, sanitise it with a maintained library using a strict allowlist. Add a Content Security Policy without `unsafe-inline`, and enable Trusted Types where supported, so that assigning a plain string to a sink fails.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Draw the tree', task: 'Draw the DOM tree of a ten-line HTML document, including text nodes, and check it with a recursive script.', expected: 'The drawing matches the printed node names and depth.' },
    { level: 'intermediate', title: 'Task list', task: 'Build a list where items can be added, moved up or down and removed, using DOM methods only.', expected: 'Moving uses the existing element, and text such as `<b>` is shown literally.' },
    { level: 'advanced', title: 'Measure thrashing', task: 'Resize 2,000 boxes with reads and writes mixed and then separated. Record both in the Performance panel.', expected: 'The recordings show repeated forced layouts in the first version only.' },
  ],
  quiz: [
    { question: 'Why does firstChild often return a text node?', options: ['It is a browser bug', 'Whitespace between tags becomes a text node', 'Elements are not nodes', 'Scripts add it'], answer: 1, explanation: 'Line breaks and spaces are part of the document. firstElementChild skips them.' },
    { question: 'Which call returns a static list?', options: ['getElementsByTagName', 'element.children', 'querySelectorAll', 'getElementsByClassName'], answer: 2, explanation: 'querySelectorAll takes a snapshot. The others are live collections.' },
    { question: 'What is the safest way to show text typed by a user?', options: ['innerHTML', 'outerHTML', 'insertAdjacentHTML', 'textContent'], answer: 3, explanation: 'textContent never parses its value as markup, so nothing can be injected.' },
  ],
  diagrams: ['html-dom-tree'],
};
