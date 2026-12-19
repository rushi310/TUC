import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'html',
  topicId: 'elements-and-attributes',
  title: 'Elements and Attributes',
  level: 'beginner',
  minutes: 30,
  summary: 'How tags, elements and attributes fit together, which elements never close, how nesting works, and why boolean attributes surprise people.',

  definition: [
    'An element is one building block of a page. Most are written as an opening tag, content and a closing tag: `<p>Hello</p>`. The tags are only the markers; the element is the whole thing.',
    'An attribute is extra information in the opening tag, usually written `name="value"`. In `<a href="/about">`, `href` is the attribute that says where the link goes.',
    'Void elements such as `<img>`, `<input>`, `<br>` and `<meta>` cannot have content, so they have no closing tag.',
  ],
  why: [
    'Elements give content a type, and attributes configure it. An `<input>` alone is a text box; `type="email"`, `required` and `autocomplete="email"` turn it into a useful field without any JavaScript.',
    'Nesting creates the tree that CSS selectors, JavaScript and assistive technology rely on. If the nesting is invalid, the browser silently builds a different tree from the one you wrote.',
  ],
  internals: [
    'The tokenizer turns characters into start tags, end tags and text. The tree builder keeps a stack of open elements. A start tag pushes an element onto the stack and an end tag pops it off. Nesting on the page comes directly from that stack.',
    'Each element has a content model, the rules for what it may contain. A `<p>` may contain only phrasing content such as text, links and images. When the parser meets a `<div>` inside an open `<p>`, it closes the paragraph first. Your later `</p>` then creates an extra empty paragraph.',
    'In HTML, tag and attribute names are not case-sensitive. The trailing slash in `<br />` is allowed on void elements and ignored. On any other element it is ignored too, so `<div />` does not close the div. JSX and XML treat that slash differently.',
    'An attribute is text in the markup. The matching DOM property can have another type and can change later. For an input, the `value` attribute is the starting value, while the `value` property is what the user has typed.',
  ],
  syntax: [
    {
      title: 'Element and attribute forms',
      level: 'beginner',
      language: 'html',
      code: `<!-- opening tag, content, closing tag -->
<p class="intro" id="welcome">Hello</p>

<!-- void element: no content, no closing tag -->
<img src="logo.svg" alt="TUC Academy" />

<!-- boolean attributes: presence means true -->
<input type="checkbox" name="terms" checked required />

<!-- custom data for scripts -->
<li data-course-id="42" data-level="beginner">HTML</li>`,
    },
  ],
  examples: [
    {
      title: 'Nested elements with global attributes',
      level: 'beginner',
      language: 'html',
      filename: 'course-card.html',
      code: `<article class="card featured" id="course-html">
  <h2>HTML Basics</h2>
  <p>Learn <strong>structure</strong> and <em>meaning</em>.</p>
  <p lang="mr" dir="ltr">मराठीत उपलब्ध</p>
  <a href="/courses/html" title="Open the HTML course">Start learning</a>
</article>`,
      output: `HTML Basics
Learn structure and meaning.     (structure is bold, meaning is italic)
मराठीत उपलब्ध
Start learning                   (link)`,
      steps: [
        'The article has two classes, separated by a space: `card` and `featured`. The order does not matter.',
        '`id="course-html"` must be unique on the page. It also makes `#course-html` a valid link target.',
        'Inner elements close before outer ones, so `<strong>` closes inside the paragraph that contains it.',
        '`class`, `id`, `lang`, `dir` and `title` are global attributes and work on every element.',
      ],
    },
    {
      title: 'Boolean attributes: presence, not value',
      level: 'intermediate',
      language: 'html',
      filename: 'boolean.html',
      code: `<form>
  <label>A <input name="a" disabled /></label>
  <label>B <input name="b" disabled="disabled" /></label>
  <label>C <input name="c" disabled="false" /></label>
  <label>D <input name="d" /></label>
</form>

<script>
  for (const input of document.querySelectorAll('input')) {
    console.log(input.name, input.disabled, input.getAttribute('disabled'));
  }
  // Correct way to enable C from script:
  document.querySelector('[name=c]').disabled = false;
</script>`,
      output: `a true
b true disabled
c true false
d false null`,
      steps: [
        'A, B and C are all disabled. The browser only checks whether the attribute exists.',
        '`disabled="false"` is a common bug: the text "false" is still a present attribute.',
        'D has no attribute, so the property is `false` and `getAttribute` returns `null`.',
        'For A the attribute value is an empty string, so the console prints nothing after `true`.',
        'Setting the property to `false` removes the attribute, which is the right way to enable the field.',
      ],
    },
    {
      title: 'Event delegation with data attributes',
      level: 'advanced',
      language: 'html',
      filename: 'task-list.html',
      code: `<ul id="tasks">
  <li data-task-id="1">Read the lesson <button type="button" data-action="done">Done</button></li>
  <li data-task-id="2">Take the quiz <button type="button" data-action="done">Done</button></li>
</ul>

<script>
  document.getElementById('tasks').addEventListener('click', (event) => {
    const button = event.target.closest('button[data-action]');
    if (!button) return;

    const item = button.closest('li');
    const id = Number(item.dataset.taskId); // data-task-id → dataset.taskId
    item.toggleAttribute('data-completed', true);
    console.log(button.dataset.action, id, item.hasAttribute('data-completed'));
  });
</script>`,
      output: `After clicking the second button:
done 2 true`,
      steps: [
        'One listener on the list handles clicks for every button, including items added later.',
        '`closest` walks up the tree from the clicked node, so it works even if the click lands on an icon inside the button.',
        '`data-task-id` becomes `dataset.taskId`: the prefix is dropped and the hyphens become camelCase.',
        'Dataset values are always strings, so the id is converted with `Number`.',
        '`toggleAttribute(name, true)` adds an attribute with an empty value, which is the natural form for a flag.',
      ],
    },
  ],
  lineByLine: [
    { code: 'class="card featured"', note: 'A space-separated list. Many elements can share a class.' },
    { code: 'id="course-html"', note: 'One element per page. Used for links, labels and scripts.' },
    { code: '<input … disabled="false" />', note: 'Still disabled. Remove the attribute to enable the field.' },
    { code: 'item.dataset.taskId', note: 'Reads `data-task-id` from the DOM.' },
  ],
  realWorld: [
    'Angular separates attributes from properties in its syntax. `[disabled]="isSaving()"` sets the property, so `false` really enables the control. `[attr.aria-label]="label()"` sets an attribute, because ARIA values must be present in the markup.',
    'Test suites often use `data-testid` so tests do not break when someone renames a CSS class.',
    'Analytics scripts commonly read `data-*` attributes to decide what to record for a click.',
  ],
  mistakes: [
    { mistake: 'Using the same `id` twice.', fix: 'Use a class for repeated elements. Duplicate ids break labels, anchor links and `getElementById`.' },
    { mistake: 'Writing `disabled="false"` or `checked="false"`.', fix: 'Remove the attribute, or set the DOM property to `false`.' },
    { mistake: 'Writing `<div />` or `<script src="a.js" />` and expecting it to close.', fix: 'Only void elements have no closing tag. Write `<script src="a.js"></script>`.' },
    { mistake: 'Crossing tags: `<b><i>text</b></i>`.', fix: 'Close in reverse order: `<b><i>text</i></b>`.' },
    { mistake: 'Inventing attributes such as `<div courseId="4">`.', fix: 'Use `data-course-id="4"`. Invented names may clash with future standards.' },
  ],
  bestPractices: [
    'Quote every attribute value with double quotes.',
    'Style with classes and keep ids for linking and labelling.',
    'Use `data-*` for small values that scripts need. Never put secrets there, because anyone can read them.',
    'Use lowercase names and let a formatter handle indentation.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between a tag and an element?', answer: 'A tag is the marker, such as `<p>` or `</p>`. An element is the complete unit: the opening tag, its content and the closing tag. In the DOM you work with elements; tags exist only in the source text.' },
    { level: 'beginner', question: 'What is a void element? Give examples.', answer: 'A void element cannot contain anything, so it has no closing tag. Examples are `img`, `input`, `br`, `hr`, `meta` and `link`. `<br>` and `<br />` mean the same in HTML, because the slash is ignored.' },
    { level: 'intermediate', question: 'When would you use id and when class?', answer: 'An id identifies one element per page and is right for anchor links, `label for` and ARIA references. A class groups any number of elements and is right for styling. In CSS an id also has much higher specificity, so styling with ids makes rules hard to override.' },
    { level: 'intermediate', question: 'Why is an input with disabled="false" still disabled?', answer: '`disabled` is a boolean attribute, so only its presence matters. Any value, even the text "false", means true. To enable the control, remove the attribute or set `element.disabled = false`. Frameworks such as Angular avoid this by binding to the property.' },
    { level: 'advanced', question: 'What is the difference between an attribute and a DOM property?', answer: 'Attributes are strings in the markup, and properties are typed values on the DOM object. Some stay in sync, such as `id`. Others differ: the `value` attribute of an input is its default while the property is its current value, and `href` as a property returns the full resolved URL. `getAttribute` reads the original text.' },
    { level: 'scenario', question: 'Your template has a <div> inside a <p>, and the CSS selector "p > div" never matches. Why?', answer: 'A paragraph may contain only phrasing content. When the parser reaches the `<div>`, it closes the open paragraph, so the div becomes its sibling and the final `</p>` creates an empty paragraph. The Elements panel shows this real tree. Use a `<div>` as the outer element, or a `<span>` inside the paragraph.' },
    { level: 'production', question: 'How can badly handled attributes create a security problem?', answer: 'If user input is placed in an unquoted or unescaped attribute, an attacker can end it and add another, such as `onfocus=` with `autofocus`, which runs script. URL attributes are risky even when escaped, because `javascript:` is a valid scheme. Always quote values, rely on the framework for context-aware escaping, allow only `https:` and other expected schemes in links, and add a Content Security Policy as a second layer.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Find the errors', task: 'Write a small page that deliberately contains crossed tags, a duplicate id and an unclosed paragraph. Run it through the W3C validator.', expected: 'You can explain each message and the corrected page validates cleanly.' },
    { level: 'intermediate', title: 'Attribute or property?', task: 'For an input with `value="start"`, type something else and log both `getAttribute("value")` and `.value`.', expected: 'The attribute still says "start", and you can explain why.' },
    { level: 'advanced', title: 'Delegated list', task: 'Extend the task list with edit and delete actions using one listener and `data-action`.', expected: 'Items added later work without attaching new listeners.' },
  ],
  quiz: [
    { question: 'Which of these is a void element?', options: ['<p>', '<input>', '<script>', '<div>'], answer: 1, explanation: 'An input cannot contain content. A script needs a closing tag even when it only has a src.' },
    { question: 'How do you read data-user-id in JavaScript?', options: ['el.dataset.userId', 'el.data.user_id', 'el.userId', 'el.dataset["user-id"]'], answer: 0, explanation: 'The data- prefix is removed and hyphenated names become camelCase.' },
    { question: 'What does the browser do with a <div> placed inside an open <p>?', options: ['Shows an error', 'Nests it normally', 'Closes the paragraph before the div', 'Ignores the div'], answer: 2, explanation: 'A paragraph cannot contain block containers such as div, so the parser ends it first.' },
  ],
  diagrams: ['html-dom-tree'],
};
