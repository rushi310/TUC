import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'javascript',
  topicId: 'dom-manipulation',
  title: 'DOM Manipulation',
  level: 'intermediate',
  minutes: 35,
  summary: 'Finding, creating, changing and removing elements, writing text safely, and making many changes without slowing the page.',

  definition: [
    'The DOM is the tree of objects that the browser builds from the HTML. DOM manipulation means changing this tree with JavaScript: the page changes at once.',
    'An element object has properties such as `textContent` and `classList`, and methods such as `append` and `remove`.',
  ],
  why: [
    'A page should react without loading again: a new message appears, an error text is shown, a menu opens.',
    'Frameworks do this work for you, but they use the same functions. Knowing them helps with debugging and small pages.',
  ],
  internals: [
    '`querySelector` returns the first match or `null`. `querySelectorAll` returns a static NodeList that does not change later. `getElementsByClassName` returns a live collection.',
    'An element exists in one place only. If you append an element that is already in the page, it is moved, not copied. `cloneNode(true)` makes a copy without its listeners.',
    '`textContent` writes plain text. `innerHTML` parses the text as HTML, destroys the existing children with their listeners, and is dangerous with outside data.',
    'A `DocumentFragment` collects nodes outside the page. When you append it, only its children are inserted.',
    'Changes to the DOM are visible to scripts immediately. Drawing happens later, normally once per frame, so several changes in one function are drawn together.',
    'Attributes are the text in the HTML, and properties are the current values of the object. `input.value` changes while typing, but `getAttribute("value")` does not.',
  ],
  syntax: [
    {
      title: 'The most important functions',
      level: 'beginner',
      language: 'javascript',
      code: `const list = document.querySelector('#courses');
const items = document.querySelectorAll('#courses li');

const li = document.createElement('li');
li.textContent = 'CSS';
li.classList.add('new');
li.dataset.id = '42';                    // data-id="42"
li.setAttribute('aria-current', 'true');

list.append(li);                         // at the end
list.prepend('Text');                    // at the start
li.before(document.createElement('hr')); // before an element
li.replaceWith('gone');
li.remove();
list.replaceChildren();                  // empty the list

li.closest('ul');                        // nearest matching ancestor
list.children;  li.parentElement;  li.nextElementSibling;`,
    },
  ],
  examples: [
    {
      title: 'Adding items to a list',
      level: 'beginner',
      language: 'html',
      filename: 'list.html',
      code: `<ul id="courses">
  <li>HTML</li>
</ul>

<script>
  const list = document.querySelector('#courses');

  function addCourse(title) {
    const li = document.createElement('li');
    li.textContent = title;
    list.append(li);
    return li;
  }

  const css = addCourse('CSS');
  addCourse('<b>Java</b>');
  css.classList.add('active');

  console.log(list.children.length);
  console.log(list.lastElementChild.innerHTML);
  console.log(css.className, css.previousElementSibling.textContent);

  css.remove();
  console.log([...list.children].map((li) => li.textContent).join(', '));
</script>`,
      output: `3
&lt;b&gt;Java&lt;/b&gt;
active HTML
HTML, <b>Java</b>`,
      steps: [
        '`createElement` makes an element that is not yet in the page.',
        '`append` puts it into the list, and it becomes visible.',
        '`textContent` treats the tags as plain text. `innerHTML` shows that the characters were escaped.',
        '`remove()` takes the element out. The variable `css` still refers to it, so it could be inserted again.',
      ],
    },
    {
      title: 'textContent, innerHTML and moving elements',
      level: 'intermediate',
      language: 'html',
      filename: 'safe.html',
      code: `<div id="box"><button type="button">Like</button></div>
<div id="other"></div>

<script>
  const box = document.getElementById('box');
  const other = document.getElementById('other');
  const button = box.querySelector('button');
  let clicks = 0;
  button.addEventListener('click', () => clicks++);

  box.innerHTML += '<p>New</p>';
  box.querySelector('button').click();
  console.log('after innerHTML +=:', clicks, 'clicks, same button:', box.querySelector('button') === button);

  box.replaceChildren(button);
  box.insertAdjacentHTML('beforeend', '<p>New</p>');
  box.querySelector('button').click();
  console.log('after insertAdjacentHTML:', clicks, 'click');

  other.append(button);
  console.log('moved:', box.querySelector('button'), other.children.length);

  const name = '<img src="x" alt="" onerror="console.log(\\'attack\\')">';
  box.textContent = name;
  console.log('images with textContent:', box.querySelectorAll('img').length);
</script>`,
      output: `after innerHTML +=: 0 clicks, same button: false
after insertAdjacentHTML: 1 click
moved: null 1
images with textContent: 0`,
      steps: [
        '`innerHTML +=` turns everything into text and parses it again. The old button with its listener is thrown away.',
        '`insertAdjacentHTML` adds something without touching what exists.',
        'Appending the button to another box moves it. It is never in two places.',
        'With `textContent`, the dangerous input stays harmless text. With `innerHTML`, its `onerror` code would run.',
        'Use `innerHTML` only for text that you wrote yourself.',
      ],
    },
    {
      title: 'Updating a long list efficiently',
      level: 'advanced',
      language: 'html',
      filename: 'update.html',
      code: `<template id="row">
  <li><span class="title"></span> <output></output></li>
</template>
<ul id="list"></ul>

<script>
  const list = document.getElementById('list');
  const template = document.getElementById('row');
  let created = 0;

  function render(courses) {
    const existing = new Map([...list.children].map((li) => [li.dataset.id, li]));
    const rows = courses.map(({ id, title, seats }) => {
      let li = existing.get(String(id));
      if (!li) {
        li = template.content.cloneNode(true).firstElementChild;
        li.dataset.id = id;
        created++;
      }
      const name = li.querySelector('.title');
      if (name.textContent !== title) name.textContent = title;
      li.querySelector('output').textContent = seats;
      return li;
    });
    list.replaceChildren(...rows);
  }

  const courses = Array.from({ length: 500 }, (_, i) => ({ id: i + 1, title: 'Course ' + (i + 1), seats: 10 }));
  render(courses);
  const first = list.firstElementChild;
  console.log('created:', created);

  courses[0].seats = 9;
  render([...courses.slice(0, 499), { id: 501, title: 'New', seats: 5 }]);
  console.log('created:', created, '| kept the element:', list.firstElementChild === first);
  console.log(first.textContent.trim().replace(/\\s+/g, ' '), '|', list.children.length);
</script>`,
      output: `created: 500
created: 501 | kept the element: true
Course 1 9 | 500`,
      steps: [
        'The `<template>` contains a row that is not displayed. `cloneNode(true)` copies it.',
        'Each row has an id. On the second call, existing rows are found and used again.',
        'Only one new element is created, and one disappears.',
        'All rows are inserted in one step with `replaceChildren`.',
        'Angular does the same with `track` in `@for`. It is the reason why `track` is important.',
        'Keeping elements also preserves focus, text selection and typed text, provided they are not moved.',
      ],
    },
  ],
  lineByLine: [
    { code: 'li.textContent = title;', note: 'Safe for any text.' },
    { code: 'list.replaceChildren(...rows)', note: 'Removes the old children and inserts the new ones.' },
    { code: 'template.content.cloneNode(true)', note: '`true` also copies everything inside.' },
    { code: 'li.dataset.id', note: 'Reads and writes `data-id`. The value is always a string.' },
  ],
  realWorld: [
    'Angular, React and Vue calculate what has changed and make only those DOM changes.',
    'Browser extensions and analytics scripts work directly with the DOM of foreign pages.',
    'In Angular you seldom touch the DOM yourself. If you must, use `viewChild` and `afterNextRender`, so that it also works with server rendering.',
  ],
  mistakes: [
    { mistake: 'Using the result of `querySelector` without checking.', fix: 'It may be `null`. Check it, or make sure that the element exists.' },
    { mistake: 'Using `innerHTML` with user input.', fix: 'Use `textContent` or clean the HTML with DOMPurify.' },
    { mistake: 'Writing `innerHTML +=` in a loop.', fix: 'Create elements and append them together.' },
    { mistake: 'Using array methods such as `map` on a NodeList.', fix: 'Convert it: `[...nodes]`. Only `forEach` is available directly.' },
    { mistake: 'Deleting the focused element.', fix: 'Set the focus to a sensible place, or keyboard users lose their position.' },
  ],
  bestPractices: [
    'Store elements that you need more than once in a variable.',
    'Change classes instead of single styles.',
    'Insert many elements in one step.',
    'Separate data from display: change the data, then draw.',
    'Announce important changes with a live region such as `role="status"`.',
  ],
  interview: [
    { level: 'beginner', question: 'How do you select elements in the DOM?', answer: 'With `document.querySelector(selector)` for the first match and `querySelectorAll` for all. Both accept any CSS selector. `getElementById` is an older, direct way for ids. If nothing is found, the result is `null` or an empty list.' },
    { level: 'beginner', question: 'How do you create an element and add it to the page?', answer: 'Call `document.createElement("li")`, set its text with `textContent` and its classes with `classList`, and insert it with `parent.append(element)`. Until it is inserted, it exists only in memory.' },
    { level: 'intermediate', question: 'What is the difference between textContent, innerText and innerHTML?', answer: '`textContent` reads and writes all text, including hidden text, without HTML. `innerText` considers what is visible, so it needs a layout and is slower. `innerHTML` reads and writes HTML, which can run foreign code if the content is not trustworthy.' },
    { level: 'intermediate', question: 'Why can removing elements in a loop skip some of them?', answer: '`children` and `getElementsByClassName` return live collections. When you remove item 0, the next one moves to index 0, and the loop continues with index 1, so it is skipped. Use `querySelectorAll`, whose result stays as it was, copy the collection first with spread, or loop from the end.' },
    { level: 'advanced', question: 'What is a DocumentFragment, and is it still useful for performance?', answer: 'It is a lightweight container outside the page. You fill it and append it once, and only its children are inserted. Browsers draw once per frame anyway, so the gain compared with several appends is often small. It avoids repeated forced layouts and is handy for templates. `append` and `replaceChildren` with several arguments do the same.' },
    { level: 'scenario', question: 'After new items are loaded, the click handlers of the old ones no longer work. What is the reason?', answer: 'Probably the list is extended with `innerHTML +=`. This creates all elements again, and listeners belong to the old objects. Use `append` or `insertAdjacentHTML`, or put one listener on the parent and use event delegation, which also covers new items.' },
    { level: 'production', question: 'How do you safely display formatted text that users have written?', answer: 'Store the source, for example Markdown, and convert it with a maintained library. Then clean the HTML with DOMPurify, using a short list of allowed tags and attributes, as close as possible to the place of display. Add a Content Security Policy without `unsafe-inline`, and Trusted Types where supported, which block unsafe `innerHTML` assignments. Add `rel="noopener nofollow"` to links. Keep the library up to date and test with known attack strings.' },
  ],
  assignments: [
    { level: 'beginner', title: 'To-do list', task: 'Build a list in which you can add and delete tasks.', expected: 'A task named `<b>x</b>` appears literally, and the focus stays in a sensible place after deleting.' },
    { level: 'intermediate', title: 'Filter', task: 'Filter a list while typing, without creating elements again.', expected: 'Hidden items use `hidden`, and the number of hits is announced.' },
    { level: 'advanced', title: 'Small renderer', task: 'Extend `render` so that it moves elements only if their position changes.', expected: 'An input inside a row keeps its focus when another row is added.' },
  ],
  quiz: [
    { question: 'What does querySelector return if nothing matches?', options: ['undefined', 'null', 'An empty list', 'An error'], answer: 1, explanation: 'Only querySelectorAll returns an empty list.' },
    { question: 'What happens when you append an element that is already in the page?', options: ['It is copied', 'It is moved', 'An error occurs', 'Nothing'], answer: 1, explanation: 'A node can have only one parent.' },
    { question: 'Which property is safe for user text?', options: ['innerHTML', 'outerHTML', 'textContent', 'insertAdjacentHTML'], answer: 2, explanation: 'The others parse the text as HTML.' },
  ],
  diagrams: ['html-dom-tree'],
};
