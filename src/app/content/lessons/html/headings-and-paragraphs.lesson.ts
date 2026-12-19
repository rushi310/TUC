import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'html',
  topicId: 'headings-and-paragraphs',
  title: 'Headings and Paragraphs',
  level: 'beginner',
  minutes: 25,
  summary: 'Building a readable outline with h1–h6, writing proper paragraphs, and choosing between strong, em, mark, code and quotation elements.',

  definition: [
    'Headings `<h1>` to `<h6>` name the sections of a page and show how they relate. `<h1>` is the main subject, `<h2>` a section, `<h3>` a part of that section, and so on.',
    'A paragraph, `<p>`, is a block of related sentences. Inside it, inline elements give meaning to words: `<strong>` for importance, `<em>` for stress, `<code>` for code and `<mark>` for relevance.',
  ],
  why: [
    'People scan before they read. Sighted readers look for large text, and screen-reader users open a list of headings and jump. Both need headings that describe the content.',
    'Search engines use headings as a clue to what a page covers. A clear outline also helps you as the author: if you cannot name a section, it probably has no clear purpose.',
  ],
  internals: [
    'Each heading element has the ARIA role `heading` and a level from its number. Assistive technology builds its outline from those levels only; font size plays no part.',
    'HTML once described an "outline algorithm" in which nested `<section>` elements would lower the level of an `<h1>` automatically. Browsers never implemented it for assistive technology and it was removed from the standard. Choose the correct level yourself.',
    'The browser collapses whitespace. Line breaks and repeated spaces in the source become one space. A new paragraph needs `<p>`, not an empty line. `<pre>` is the exception and keeps whitespace.',
    'The space between paragraphs is a CSS margin from the default stylesheet. Margins of neighbouring paragraphs collapse, so the gap is the larger of the two rather than the sum.',
  ],
  syntax: [
    {
      title: 'Headings and inline text elements',
      level: 'beginner',
      language: 'html',
      code: `<h1>Learning Git</h1>
<h2>Saving your work</h2>
<p>Run <code>git commit</code> to save a snapshot.</p>
<p><strong>Warning:</strong> commits are <em>local</em> until you push.</p>

<p>As Knuth wrote, <q>premature optimization is the root of all evil</q>.</p>

<blockquote cite="https://example.com/review">
  <p>The clearest course I have taken.</p>
</blockquote>`,
    },
  ],
  examples: [
    {
      title: 'A recipe with a logical outline',
      level: 'beginner',
      language: 'html',
      filename: 'recipe.html',
      code: `<h1>Masala Chai</h1>
<p>Spiced tea for two, ready in <strong>ten minutes</strong>.</p>

<h2>Ingredients</h2>
<p>Two cups of water, one cup of milk, tea leaves and ginger.</p>

<h2>Method</h2>
<h3>Boil the spices</h3>
<p>Simmer the ginger for three minutes. Do <em>not</em> add milk yet.</p>
<h3>Add tea and milk</h3>
<p>Boil once more, then strain.</p>`,
      output: `Outline:
1 Masala Chai
  2 Ingredients
  2 Method
    3 Boil the spices
    3 Add tea and milk`,
      steps: [
        'There is one `<h1>`, the subject of the page.',
        'Ingredients and Method are equal sections, so both are `<h2>`.',
        'The two steps belong to Method, so they are `<h3>`.',
        'After a level 3 heading you may go straight back to level 2. Only skipping downwards is a problem.',
      ],
    },
    {
      title: 'strong and em compared with b and i',
      level: 'intermediate',
      language: 'html',
      filename: 'inline.html',
      code: `<p><strong>Do not</strong> share your password.</p>
<p>I <em>never</em> said she took it. I said he did.</p>
<p>Press <kbd>Ctrl</kbd> + <kbd>S</kbd> to save.</p>
<p>The file name is <code>app.config.ts</code>.</p>
<p>Species: <i lang="la">Panthera tigris</i></p>
<p>Results for "loop": The event <mark>loop</mark> runs tasks.</p>
<p>H<sub>2</sub>O and E = mc<sup>2</sup></p>
<p><del>₹999</del> <ins>₹499</ins></p>`,
      output: `Do not share your password.            (bold: important)
I never said she took it. …            (italic: stressed word)
Press Ctrl + S to save.                (keyboard keys)
Results for "loop": The event loop …   (highlighted match)
H₂O and E = mc²`,
      steps: [
        '`<strong>` says the text is important or urgent. Bold is only its default look.',
        '`<em>` changes which word is stressed and so can change the meaning of the sentence.',
        '`<i>` marks text in a different voice, such as a scientific name, without stressing it.',
        '`<del>` and `<ins>` describe a change. Many screen readers do not announce them, so do not depend on them alone for prices.',
      ],
    },
    {
      title: 'Checking an outline with a script',
      level: 'advanced',
      language: 'javascript',
      filename: 'outline.mjs',
      code: `// In a browser: [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].map(...)
const headings = [
  { level: 1, text: 'Spring Boot' },
  { level: 2, text: 'Setup' },
  { level: 4, text: 'Maven' },
  { level: 2, text: 'First API' },
  { level: 1, text: 'Contact' },
];

function checkOutline(list) {
  const problems = [];
  const mains = list.filter((h) => h.level === 1).length;
  if (mains !== 1) problems.push('expected one h1, found ' + mains);
  list.forEach((h, i) => {
    const previous = i === 0 ? 0 : list[i - 1].level;
    if (h.level > previous + 1) problems.push('"' + h.text + '" jumps from h' + previous + ' to h' + h.level);
  });
  return problems;
}

for (const h of headings) console.log('  '.repeat(h.level - 1) + h.text);
console.log(checkOutline(headings).join('\\n'));`,
      output: `Spring Boot
  Setup
      Maven
  First API
Contact
expected one h1, found 2
"Maven" jumps from h2 to h4`,
      runnable: true,
      steps: [
        'Indenting by level makes the gap before "Maven" easy to see.',
        'The check compares each heading with the one before it. Going deeper by more than one level is reported.',
        'Moving back up any number of levels is fine, so "First API" passes.',
        'The "one h1" rule is a widely used convention, not a requirement of the HTML standard.',
      ],
    },
  ],
  lineByLine: [
    { code: '<h2>Ingredients</h2>', note: 'The level comes from the structure. Change the size in CSS.' },
    { code: '<strong>Warning:</strong>', note: 'Marks importance. Use `<b>` only for bold with no added meaning, such as a product name.' },
    { code: '<blockquote cite="…">', note: 'For a quotation in its own block. `cite` is not displayed, so also show the source as text.' },
    { code: '<q>…</q>', note: 'For a short quotation in a sentence. The browser adds the quotation marks.' },
  ],
  realWorld: [
    'Documentation sites generate their "On this page" menu from `<h2>` and `<h3>` elements, giving each an `id` to link to. Wrong levels produce a wrong menu.',
    'Component libraries often let the caller choose the heading level, because a card may sit under an `<h1>` on one page and an `<h3>` on another. The diagram player in this platform does this.',
    'Content editors allow authors to choose headings but usually start at `<h2>`, since the page template already provides the `<h1>`.',
  ],
  mistakes: [
    { mistake: 'Picking a heading by its size.', fix: 'Pick the level by structure and use a CSS class for the size.' },
    { mistake: 'Using bold paragraphs as headings.', fix: 'Use a heading element. Bold text does not appear in a screen reader\'s heading list.' },
    { mistake: 'Adding space with `<br><br>` or empty paragraphs.', fix: 'Use separate `<p>` elements and CSS margins. `<br>` is for lines that belong together, such as an address.' },
    { mistake: 'Putting a list or a div inside `<p>`.', fix: 'Close the paragraph first. The parser will do it anyway.' },
    { mistake: 'Empty headings left by a template.', fix: 'Render the heading only when there is text for it.' },
  ],
  bestPractices: [
    'Use one `<h1>` that matches what the page is about.',
    'Write headings that make sense when read on their own.',
    'Do not skip levels on the way down.',
    'Keep paragraphs short, with one idea each.',
    'Use `<strong>` sparingly. If everything is important, nothing stands out.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the correct way to use h1 to h6?', answer: 'Use them to show structure. `<h1>` is the main topic, `<h2>` the sections below it, `<h3>` their subsections. Do not skip levels when going deeper, and do not choose a level for its font size, because CSS controls appearance.' },
    { level: 'beginner', question: 'What is the difference between strong and b?', answer: '`<strong>` means the text is important, serious or urgent. `<b>` only draws attention without adding importance, such as a keyword in a summary. Both look bold by default. `<em>` and `<i>` differ in a similar way: stress versus a different voice or term.' },
    { level: 'intermediate', question: 'Can a page have more than one h1?', answer: 'The HTML standard allows it, and browsers will not complain. One `<h1>` per page is still the recommended convention, because it gives a clear main subject and a predictable outline. The old idea that each `<section>` could restart at `<h1>` was never supported by assistive technology.' },
    { level: 'intermediate', question: 'Why do extra spaces and line breaks in HTML source not appear on the page?', answer: 'With the default `white-space: normal`, the browser collapses any run of spaces, tabs and newlines into one space. To keep them, use `<pre>` or set `white-space: pre-wrap` in CSS. For separate lines that belong together, use `<br>`.' },
    { level: 'advanced', question: 'How should a reusable component choose its heading level?', answer: 'It cannot know its context, so the level should be an input with a sensible default, and the component renders the matching element. If the tag must stay fixed, `role="heading"` with `aria-level` can express the level, though real elements are preferable. Keep the visual size separate so the level can change without a redesign.' },
    { level: 'scenario', question: 'Marketing wants the banner text to be huge and the article title smaller. Which one is the h1?', answer: 'The article title, because it says what the page is about. The banner is promotion repeated on many pages, so it should be a paragraph or a lower-level heading styled large with CSS. Meaning decides the element and design decides the size, so both teams get what they need.' },
    { level: 'production', question: 'How would you keep heading structure correct when non-developers publish content?', answer: 'Let the template output the `<h1>` from the title field and restrict the editor to levels 2 to 4. Validate on save: reject empty headings and skipped levels with a clear message. Remove pasted inline styles so authors do not fake headings with bold text. Add a scheduled axe or crawler check of published pages to catch content that arrived by import.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Outline an article', task: 'Take a long article without headings and add a suitable outline with at least three levels.', expected: 'The outline alone tells a reader what the article covers.' },
    { level: 'intermediate', title: 'Choose the right inline element', task: 'Mark up a short tutorial with key names, commands, a warning, a quotation and a search highlight.', expected: 'Each case uses a fitting element, and you can justify each choice.' },
    { level: 'advanced', title: 'Outline bookmarklet', task: 'Turn the outline checker into a script that runs in the console on any page.', expected: 'It prints the indented outline and lists skipped levels and empty headings.' },
  ],
  quiz: [
    { question: 'Which heading should follow an <h2> for a subsection?', options: ['<h1>', '<h3>', '<h4>', 'Any level that looks right'], answer: 1, explanation: 'Going deeper should move one level at a time, so a subsection of h2 is h3.' },
    { question: 'Which element marks text as important?', options: ['<b>', '<i>', '<strong>', '<mark>'], answer: 2, explanation: 'strong carries importance. b is only visual attention and mark shows relevance, such as a search match.' },
    { question: 'You press Enter twice between two sentences in a <p>. What appears?', options: ['Two paragraphs', 'One blank line', 'A single space', 'Nothing between them'], answer: 2, explanation: 'Whitespace collapses to one space. Separate paragraphs need separate p elements.' },
  ],
  diagrams: [],
};
