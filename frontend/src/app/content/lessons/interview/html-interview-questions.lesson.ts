import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'interview',
  topicId: 'html-interview-questions',
  title: 'HTML Interview Questions',
  level: 'intermediate',
  minutes: 90,
  summary: 'HTML interview question bank from beginner to production level: semantics, document structure, forms and validation, accessibility, the DOM and events, loading performance, SEO metadata and security attributes, with answers in plain English and runnable checks.',

  definition: [
    'This bank collects the HTML questions asked in fresher and experienced front-end interviews in India: what elements mean, how browsers build the DOM, how forms and accessibility work, and how HTML choices affect performance, SEO and security.',
  ],
  why: [
    'Interviewers use HTML questions to see whether you understand the platform under Angular or React; candidates who can explain semantics, accessibility and loading behaviour stand out because most only memorise tag lists.',
  ],
  internals: [
    'How to answer: give the definition in one sentence, then the reason it matters (accessibility, SEO, performance or security), then a short example from a project; stop there unless the interviewer asks for more.',
    'Topics by level: beginner covers structure, semantic elements, forms, attributes and the DOCTYPE; intermediate covers the DOM, events, data attributes, script loading and meta tags; advanced and production cover accessibility trees, critical rendering, Content Security Policy and real debugging cases.',
    'Scenario questions describe a symptom (a form that screen readers cannot use, a page that loads slowly, a link that leaks referrer data) and expect you to name the cause, the fix and how you would verify it.',
  ],
  syntax: [
    {
      title: 'Answer framework',
      level: 'beginner',
      language: 'text',
      code: `1. Define it in one sentence:      "<button> is an interactive control that submits or triggers actions."
2. Say why it matters:              "It is focusable, keyboard-operable and announced as a button for free."
3. Contrast with the wrong choice:  "A <div onclick> needs tabindex, role and key handlers to match it."
4. Give a real example:             "In my enquiry form I replaced clickable divs with buttons and axe errors dropped to zero."`,
    },
  ],
  examples: [
    {
      title: 'Accessible form markup',
      level: 'beginner',
      language: 'html',
      filename: 'enquiry-form.html',
      code: `<form action="/api/v1/enquiries" method="post" novalidate>
  <h2 id="enquiry-title">Course enquiry</h2>
  <p id="required-note">Fields marked * are required.</p>

  <label for="name">Full name *</label>
  <input id="name" name="name" autocomplete="name" required aria-describedby="required-note">

  <label for="email">Email *</label>
  <input id="email" name="email" type="email" autocomplete="email" required aria-describedby="email-error">
  <p id="email-error" class="error" role="alert" hidden>Enter an email like name@example.com</p>

  <fieldset>
    <legend>Preferred batch</legend>
    <label><input type="radio" name="batch" value="morning" checked> Morning</label>
    <label><input type="radio" name="batch" value="evening"> Evening</label>
  </fieldset>

  <button type="submit">Send enquiry</button>
</form>`,
      output: `What a screen reader announces (illustrative, wording varies by reader):
"Course enquiry, heading level 2"
"Full name star, required, edit text, Fields marked star are required."
"Email star, required, edit text"
"Preferred batch, group. Morning, radio button, checked, 1 of 2"
"Send enquiry, button"`,
      steps: [
        'Open the form in a browser and inspect it with the Accessibility panel in developer tools to see each control\'s computed name and role.',
        'Every input has a label connected by for and id, the radio group has a fieldset and legend, and autocomplete values let browsers fill details correctly.',
        'novalidate lets the application show its own messages; the error paragraph uses role="alert" so it is announced when shown, and aria-describedby links it to the field.',
      ],
    },
    {
      title: 'Event bubbling and delegation',
      level: 'intermediate',
      language: 'javascript',
      filename: 'events.js',
      code: `// Node 24 + jsdom (npm install jsdom): capture, target and bubble order, then event delegation
const { JSDOM } = require('jsdom');
const dom = new JSDOM(\`<ul id="list"><li><button data-id="7">Delete</button></li></ul>\`);
const { document } = dom.window;
const list = document.getElementById('list');
const button = document.querySelector('button');
const log = [];

document.body.addEventListener('click', () => log.push('body capture'), { capture: true });
list.addEventListener('click', () => log.push('ul capture'), { capture: true });
button.addEventListener('click', () => log.push('button target'));
list.addEventListener('click', () => log.push('ul bubble'));
document.body.addEventListener('click', () => log.push('body bubble'));
button.click();
console.log(log.join(' -> '));

// Delegation: one listener on the list handles buttons added later
const deleted = [];
list.addEventListener('click', (event) => {
  const target = event.target.closest('button[data-id]');
  if (target && list.contains(target)) deleted.push(target.dataset.id);
});
list.insertAdjacentHTML('beforeend', '<li><button data-id="9">Delete</button></li>');
document.querySelector('[data-id="9"]').click();
console.log('delegated delete:', deleted.join(','));

// stopPropagation stops the bubble phase above the element
log.length = 0;
button.addEventListener('click', (e) => e.stopPropagation(), { once: true });
button.click();
console.log(log.join(' -> '));`,
      output: `body capture -> ul capture -> button target -> ul bubble -> body bubble
delegated delete: 9
body capture -> ul capture -> button target`,
      runnable: true,
      steps: [
        'Run from a folder with jsdom installed: npm install jsdom, then node events.js (Node 24). In a browser the same code works on a real page.',
        'A click travels down through capture listeners, reaches the target, then bubbles up, which is why one listener on the list can handle buttons added later.',
        'closest() finds the button even when the click lands on an icon inside it; stopPropagation() in the last run stops the bubble phase, so ul bubble and body bubble do not run.',
      ],
    },
    {
      title: 'Spotting accessibility issues in markup',
      level: 'advanced',
      language: 'javascript',
      filename: 'audit.js',
      code: `// Node 24 + jsdom: a tiny accessibility audit of the kind interviewers ask you to reason about
const { JSDOM } = require('jsdom');
const html = \`
<main>
  <h1>Enquiry form</h1>
  <h3>Contact details</h3>
  <img src="logo.png">
  <img src="divider.png" alt="">
  <label for="name">Full name</label><input id="name">
  <input id="phone" placeholder="Phone">
  <div onclick="submit()">Send</div>
  <button><svg aria-hidden="true"></svg></button>
</main>\`;
const { document } = new JSDOM(html).window;
const issues = [];

document.querySelectorAll('img').forEach((img) => {
  if (!img.hasAttribute('alt')) issues.push(\`img \${img.getAttribute('src')}: missing alt (use alt="" only if decorative)\`);
});
let last = 0;
document.querySelectorAll('h1,h2,h3,h4,h5,h6').forEach((h) => {
  const level = Number(h.tagName[1]);
  if (last && level > last + 1) issues.push(\`heading "\${h.textContent}": jumps from h\${last} to h\${level}\`);
  last = level;
});
document.querySelectorAll('input').forEach((input) => {
  const labelled = (input.id && document.querySelector(\`label[for="\${input.id}"]\`)) || input.closest('label') || input.getAttribute('aria-label');
  if (!labelled) issues.push(\`input #\${input.id}: no label (placeholder is not a label)\`);
});
document.querySelectorAll('[onclick]:not(button):not(a)').forEach((el) => {
  issues.push(\`\${el.tagName.toLowerCase()} "\${el.textContent}": clickable but not focusable, use <button>\`);
});
document.querySelectorAll('button').forEach((b) => {
  if (!b.textContent.trim() && !b.getAttribute('aria-label')) issues.push('button: no accessible name');
});
issues.forEach((issue, i) => console.log(\`\${i + 1}. \${issue}\`));
console.log(\`\${issues.length} issues\`);`,
      output: `1. img logo.png: missing alt (use alt="" only if decorative)
2. heading "Contact details": jumps from h1 to h3
3. input #phone: no label (placeholder is not a label)
4. div "Send": clickable but not focusable, use <button>
5. button: no accessible name
5 issues`,
      runnable: true,
      steps: [
        'Run from a folder with jsdom installed: node audit.js (Node 24).',
        'These five checks are the issues interviewers most often show in a snippet: missing alt text, skipped heading levels, placeholder used as a label, clickable divs and icon-only buttons with no name.',
        'Real projects use axe-core or Lighthouse, which check many more rules; this script only shows the reasoning behind each rule.',
      ],
    },
  ],
  lineByLine: [
    { code: '<!DOCTYPE html>', note: 'puts the browser in standards mode instead of quirks mode' },
    { code: '<script src="app.js" defer></script>', note: 'downloads in parallel and runs after parsing, in document order' },
    { code: '<a href="https://partner.example" target="_blank" rel="noopener noreferrer">', note: 'opens a new tab without giving it window.opener or the referrer' },
  ],
  realWorld: [
    'At TUC, HTML is the first module of the full-stack path; these questions match the HTML week interview list and the front-end screening round that most service and product companies run.',
  ],
  mistakes: [
    { mistake: 'Using div and span for everything, including buttons and headings', fix: 'Use semantic elements such as button, nav, main, header and h1 to h6 so the page has meaning and keyboard support.' },
    { mistake: 'Using placeholder text instead of a label', fix: 'Add a visible label connected with for and id; placeholders disappear while typing and are not reliable names.' },
    { mistake: 'Adding alt text such as "image" or the file name to every image', fix: 'Describe the information the image conveys, and use alt="" for purely decorative images.' },
  ],
  bestPractices: [
    'Answer with definition, reason and example.',
    'Mention accessibility and performance impact wherever they apply.',
    'Verify claims with a tool such as the browser accessibility panel or Lighthouse.',
  ],
  interview: [
    { level: 'beginner', question: 'In an interview, how would you explain semantic HTML and its benefits?', answer: 'Using elements for their meaning, such as header, nav, main, article and button, so browsers, search engines and assistive technology understand the page structure without extra code.' },
    { level: 'beginner', question: 'In an interview, how would you compare block and inline elements?', answer: 'Block elements start on a new line and take the full available width, like div and p; inline elements flow within text and take only their content width, like span and a.' },
    { level: 'intermediate', question: 'How do defer and async differ on a script tag?', answer: 'Both download without blocking parsing; async runs as soon as it arrives in any order, while defer waits until parsing finishes and runs scripts in document order.' },
    { level: 'intermediate', question: 'What are data attributes and when would you use them?', answer: 'Custom attributes named data-* that store extra information on an element, read through element.dataset, useful for hooks like data-id in event delegation rather than for styling or secrets.' },
    { level: 'advanced', question: 'How does the browser turn HTML into pixels?', answer: 'It parses HTML into the DOM and CSS into the CSSOM, combines them into a render tree, calculates layout, paints, and composites layers; blocking CSS and scripts delay the first render.' },
    { level: 'scenario', question: 'A screen reader user says they cannot submit your form. How do you debug it?', answer: 'Check with the keyboard and a screen reader, inspect the accessibility tree for labels and roles, look for clickable divs, missing labels or focus traps, fix with native controls and retest with axe.' },
    { level: 'production', question: 'The marketing page has a poor Largest Contentful Paint score. What HTML changes help?', answer: 'Serve a correctly sized hero image with width, height and fetchpriority="high", preload critical fonts, defer non-critical scripts, and avoid lazy loading the image that is above the fold.' },
    { level: 'advanced', question: 'In an interview, why would you add rel="noopener" to target="_blank" links?', answer: 'A page opened with target="_blank" can otherwise use window.opener to redirect the original tab to a phishing page; noopener removes that reference, and modern browsers apply it by default.' },
    { level: 'scenario', question: 'Search results show the wrong title and description for your Angular site. What do you check?', answer: 'Whether the pages are server-rendered or prerendered with unique title and meta description tags, the canonical link, and the robots rules, then confirm with the search console URL inspection.' },
    { level: 'production', question: 'How does Content Security Policy relate to inline HTML?', answer: 'A strict CSP blocks inline scripts and event handler attributes unless allowed by nonce or hash, so markup should avoid onclick attributes and load scripts from approved sources to reduce XSS impact.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Semantic rewrite', task: 'Take a page built only from divs and rewrite it with header, nav, main, section, article, footer and correct heading levels.', expected: 'A heading outline that reads logically and an axe report with no landmark or heading errors.' },
    { level: 'intermediate', title: 'Accessible form', task: 'Build a registration form with labels, fieldsets, error messages linked by aria-describedby and keyboard-only operation.', expected: 'A screen reader walkthrough recording or notes showing every field announced with its name and error.' },
    { level: 'advanced', title: 'Interview drill', task: 'Answer the ten questions aloud in under one minute each using the definition, reason and example framework, recording yourself.', expected: 'A recording where each answer includes a concrete example from your own project.' },
  ],
  quiz: [
    { question: 'Which script attribute guarantees execution in document order after parsing?', options: ['async', 'defer', 'type="text/plain"', 'nomodule'], answer: 1, explanation: 'defer scripts run after the document is parsed, in the order they appear; async scripts run whenever each one finishes downloading.' },
    { question: 'What is the correct alt text for a purely decorative divider image?', options: ['alt="divider image"', 'No alt attribute', 'alt=""', 'alt="decorative"'], answer: 2, explanation: 'An empty alt tells assistive technology to skip the image; leaving alt out makes readers announce the file name.' },
    { question: 'Why is a div with an onclick handler a poor replacement for a button?', options: ['Divs cannot have click events', 'It is not focusable or keyboard-operable and has no button role by default', 'It is slower to render', 'Browsers block it'], answer: 1, explanation: 'Native buttons provide focus, Enter and Space activation and the correct role without extra code.' },
  ],
  diagrams: ['html-dom-tree'],
};
