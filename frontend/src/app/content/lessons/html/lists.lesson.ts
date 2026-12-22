import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'html',
  topicId: 'lists',
  title: 'Lists',
  level: 'beginner',
  minutes: 20,
  summary: 'Ordered, unordered and description lists: when each one fits, how to nest them correctly, and how to restyle them without losing meaning.',

  definition: [
    'HTML has three kinds of list. `<ul>` is an unordered list, where changing the order does not change the meaning. `<ol>` is an ordered list, where the order matters. `<dl>` is a description list, which pairs names with values.',
    'Items in `<ul>` and `<ol>` are `<li>` elements. A `<dl>` uses `<dt>` for the name and `<dd>` for its description.',
  ],
  why: [
    'A list tells the reader that items belong together. Screen readers announce "list, 5 items" and let the user skip past it. Lines separated by `<br>` give none of that information.',
    'Many interface parts are lists: navigation menus, search results, steps, tags, comments and breadcrumbs. Using the list elements gives them a structure that is easy to style and loop over.',
  ],
  internals: [
    'An `<li>` has `display: list-item`, which creates a marker box beside the content. CSS draws the bullet or number, so it is not part of the text and is not copied as content in the DOM.',
    'Numbers in an `<ol>` come from a counter. `start` sets the first number, `reversed` counts down, and `value` on an item sets its number, with later items continuing from there.',
    'Only `<li>` (plus script-supporting elements such as `<template>`) may be a direct child of `<ul>` or `<ol>`. A nested list therefore belongs inside an `<li>`, not beside it.',
    'Safari with VoiceOver stops announcing a list when `list-style: none` is set, unless it is inside `<nav>`. Adding `role="list"` restores it where the list meaning matters.',
  ],
  syntax: [
    {
      title: 'The three list types',
      level: 'beginner',
      language: 'html',
      code: `<ul>
  <li>HTML</li>
  <li>CSS</li>
</ul>

<ol start="3" type="a">
  <li>Third step</li>
  <li>Fourth step</li>
</ol>

<dl>
  <dt>Duration</dt>
  <dd>6 weeks</dd>
  <dt>Languages</dt>
  <dd>English</dd>
  <dd>Marathi</dd>
</dl>`,
    },
  ],
  examples: [
    {
      title: 'Choosing the list by meaning',
      level: 'beginner',
      language: 'html',
      filename: 'install-node.html',
      code: `<h2>What you need</h2>
<ul>
  <li>A laptop</li>
  <li>An internet connection</li>
</ul>

<h2>Install Node.js</h2>
<ol>
  <li>Download the LTS installer.</li>
  <li>Run it and accept the defaults.</li>
  <li>Open a new terminal and run <code>node --version</code>.</li>
</ol>`,
      output: `What you need
 • A laptop
 • An internet connection
Install Node.js
 1. Download the LTS installer.
 2. Run it and accept the defaults.
 3. Open a new terminal and run node --version.`,
      steps: [
        'The things you need can be listed in any order, so they are a `<ul>`.',
        'The steps must happen in sequence, so they are an `<ol>`.',
        'If you insert a step, the browser renumbers the rest. Numbers typed by hand would need editing.',
      ],
    },
    {
      title: 'A nested list for a course outline',
      level: 'intermediate',
      language: 'html',
      filename: 'outline.html',
      code: `<ol>
  <li>
    Frontend
    <ol>
      <li>HTML</li>
      <li>
        CSS
        <ul>
          <li>Flexbox</li>
          <li>Grid</li>
        </ul>
      </li>
    </ol>
  </li>
  <li>Backend</li>
</ol>

<style>
  ol { counter-reset: item; list-style: none; }
  ol > li { counter-increment: item; }
  ol > li::before { content: counters(item, '.') ' '; font-weight: 600; }
</style>`,
      output: `1 Frontend
   1.1 HTML
   1.2 CSS
        • Flexbox
        • Grid
2 Backend`,
      steps: [
        'Each nested list sits inside the `<li>` it belongs to, before that item closes.',
        'Every `<ol>` resets its own counter, and `counters(item, ".")` joins the values of all levels with a dot.',
        'The inner `<ul>` is not matched by `ol > li`, so it keeps its bullets.',
        'The numbers now come from CSS. Screen readers read generated content, but copied text may not include it.',
      ],
    },
    {
      title: 'Building a list safely from data',
      level: 'advanced',
      language: 'html',
      filename: 'results.html',
      code: `<h2 id="results-title">Results</h2>
<p id="status" role="status"></p>
<ul id="results" aria-labelledby="results-title"></ul>
<template id="row">
  <li><a href=""></a> <span class="meta"></span></li>
</template>

<script>
  const courses = [
    { id: 1, title: 'HTML <basics>', minutes: 90 },
    { id: 2, title: 'CSS layout', minutes: 150 },
  ];

  const row = document.getElementById('row');
  const items = courses.map((course) => {
    const li = row.content.cloneNode(true);
    const link = li.querySelector('a');
    link.href = '/courses/' + encodeURIComponent(course.id);
    link.textContent = course.title;
    li.querySelector('.meta').textContent = course.minutes + ' min';
    return li;
  });

  document.getElementById('results').replaceChildren(...items);
  document.getElementById('status').textContent = items.length + ' courses found';
</script>`,
      output: `Results
2 courses found
 • HTML <basics> 90 min
 • CSS layout 150 min`,
      steps: [
        'The `<template>` content is parsed but not shown. Each item clones it.',
        '`textContent` treats the title as text, so `<basics>` appears literally and cannot become an element or run script.',
        '`replaceChildren` swaps all items in one operation, instead of updating the page for each item.',
        'Changing the text of the `role="status"` element lets a screen reader announce the result count.',
      ],
    },
  ],
  lineByLine: [
    { code: '<ol start="3" type="a">', note: 'Starts at the third marker and uses letters, so the first item is "c".' },
    { code: '<dd>English</dd><dd>Marathi</dd>', note: 'One name can have several descriptions, and several names can share one.' },
    { code: "counters(item, '.')", note: 'Joins nested counter values. The singular `counter()` gives only the current level.' },
    { code: 'link.textContent = course.title;', note: 'Safe for untrusted text. `innerHTML` would parse it as markup.' },
  ],
  realWorld: [
    'Navigation menus are usually a `<ul>` inside `<nav>`, so users hear how many links there are. The sidebar in this platform is built this way.',
    'Product specifications, order summaries and profile details fit `<dl>` well: "Weight: 1.2 kg", "Status: Shipped".',
    'In Angular, lists come from `@for (course of courses(); track course.id)`. Tracking by id lets Angular move existing `<li>` elements when the order changes instead of recreating them.',
  ],
  mistakes: [
    { mistake: 'Placing a nested list directly inside `<ul>` or `<ol>`.', fix: 'Put it inside the `<li>` that it expands.' },
    { mistake: 'Typing "1.", "2." or "-" by hand.', fix: 'Use `<ol>` or `<ul>` and let the browser add the markers.' },
    { mistake: 'Using a list only to indent text.', fix: 'Use CSS `margin` or `padding`.' },
    { mistake: 'Using `<ol>` for items with no real order.', fix: 'Numbers suggest a ranking or sequence. Use `<ul>` instead.' },
    { mistake: 'Adding rows with `innerHTML` and user data.', fix: 'Use `textContent` or framework templates to prevent script injection.' },
  ],
  bestPractices: [
    'Ask one question: would the meaning change if I reordered the items? If yes, use `<ol>`.',
    'Keep the items parallel, for example all starting with a verb.',
    'Avoid more than three levels of nesting.',
    'Change markers with CSS (`list-style-type`, `::marker`) rather than images or typed symbols.',
    'Add `role="list"` if you remove the markers and the list meaning still matters.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between ul, ol and dl?', answer: '`<ul>` is for items in no particular order, `<ol>` is for items where the sequence matters, and `<dl>` is for name and value pairs using `<dt>` and `<dd>`. For example: ingredients, cooking steps and nutrition facts.' },
    { level: 'beginner', question: 'How do you nest one list inside another?', answer: 'Put the inner `<ul>` or `<ol>` inside an `<li>` of the outer list, after that item\'s text and before `</li>`. Placing it directly inside the outer list is invalid, because only `<li>` elements may be its children.' },
    { level: 'intermediate', question: 'How do start, reversed and value change an ordered list?', answer: '`start` sets the first number, `reversed` counts down, and `value` on an `<li>` sets that item\'s number, with later items continuing from it. They change the meaning of the numbers, so they are HTML attributes. The marker style, such as roman numerals, can be set in CSS.' },
    { level: 'intermediate', question: 'When is a description list better than a table?', answer: 'A `<dl>` suits one set of name and value pairs, such as the details of a single order. A table suits many records that share the same columns, where people compare across rows. If you would have only one data row, a description list is normally the better choice.' },
    { level: 'advanced', question: 'Why might a screen reader stop announcing a styled list as a list?', answer: 'Safari removes list semantics when `list-style: none` is applied, on the assumption that the list is used only for layout. Lists inside `<nav>` are not affected. Adding `role="list"` restores the announcement. This is a rare case where a seemingly redundant role is justified.' },
    { level: 'scenario', question: 'A chat page with 20,000 messages in a <ul> scrolls badly. What would you do?', answer: 'Reduce how many elements exist at once. Virtual scrolling renders only the visible items and a small buffer; `content-visibility: auto` on items is a simpler option that skips off-screen rendering. Loading older messages in pages also limits data. Virtualisation hides items from find-in-page and from assistive technology counts, so set `aria-setsize` and `aria-posinset`, or prefer paging if those matter.' },
    { level: 'production', question: 'How would you make a frequently updated results list usable with a screen reader?', answer: 'Do not put `aria-live` on the list itself, or every change may read many items aloud. Keep a separate `role="status"` element with a short message such as "12 results" and update it after a short debounce. Keep keyboard focus where it was, give the list a label, and preserve element identity by tracking ids so the focused item is not destroyed during updates.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Three lists', task: 'Write a page with a shopping list, instructions to reach your home and the specifications of your phone.', expected: 'The page uses `<ul>`, `<ol>` and `<dl>`, each for the right content.' },
    { level: 'intermediate', title: 'Legal numbering', task: 'Create a nested contract outline numbered 1, 1.1, 1.1.1 using CSS counters.', expected: 'Inserting a clause renumbers everything after it without changing the HTML numbers.' },
    { level: 'advanced', title: 'Filterable list', task: 'Extend the results example with a search box that filters the courses and announces the count.', expected: 'Filtering keeps focus in the box, and the status message updates.' },
  ],
  quiz: [
    { question: 'Which element may be a direct child of <ul>?', options: ['<ol>', '<div>', '<li>', '<p>'], answer: 2, explanation: 'List containers hold li elements. Anything else, including a nested list, goes inside an li.' },
    { question: 'Which list suits "Author: Asha, Pages: 320, Year: 2026"?', options: ['<ul>', '<ol>', '<dl>', '<table> with one row per author'], answer: 2, explanation: 'These are name and value pairs for one item, which is what a description list represents.' },
    { question: 'In <ol>, the second item has value="10". What number does the third item get?', options: ['3', '10', '11', 'None'], answer: 2, explanation: 'Numbering continues from the explicit value, so the next item is 11.' },
  ],
  diagrams: [],
};
