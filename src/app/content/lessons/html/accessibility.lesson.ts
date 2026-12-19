import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'html',
  topicId: 'accessibility',
  title: 'Accessibility',
  level: 'intermediate',
  minutes: 40,
  summary: 'Building pages that work for people using a keyboard, screen reader, zoom or high contrast, and testing them in a practical way.',

  definition: [
    'Accessibility means that people with disabilities can perceive, understand, navigate and use your page. It covers sight, hearing, movement and cognition, and also temporary situations such as a broken arm or bright sunlight.',
    'The Web Content Accessibility Guidelines (WCAG) are the shared standard. They have three levels, A, AA and AAA, and AA is the usual target in laws and contracts.',
  ],
  why: [
    'The World Health Organization estimates that about 16 percent of people live with a significant disability. An inaccessible form can stop someone from applying for a job or paying a bill.',
    'Many countries have legal requirements, including the European Accessibility Act, the ADA in the United States and the Rights of Persons with Disabilities Act in India.',
    'Accessible pages are generally better for everyone: clearer labels, better contrast, captions, and forms that work with the keyboard.',
  ],
  internals: [
    'WCAG is organised by four principles, known as POUR. Perceivable: information is available to more than one sense. Operable: it works without a mouse. Understandable: text and behaviour are clear. Robust: browsers and assistive technology can interpret it.',
    'The browser derives an accessibility tree from the DOM. Each node has a role, a name and states. A screen reader speaks this tree, not the pixels, so a page can look perfect and still say only "button, button, button".',
    'Keyboard focus follows DOM order. Links, buttons and form controls can receive focus without extra work. `tabindex="0"` adds an element to the order, `tabindex="-1"` allows focus by script only, and positive values break the natural order.',
    'Contrast compares the relative luminance of text and background. AA requires 4.5:1 for normal text and 3:1 for large text, for icons that carry meaning and for control borders.',
  ],
  syntax: [
    {
      title: 'Accessible building blocks',
      level: 'beginner',
      language: 'html',
      code: `<a class="skip-link" href="#main">Skip to main content</a>

<!-- icon button: give it a name, hide the drawing -->
<button type="button" aria-label="Close">
  <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24">
    <path d="M5 5l14 14M19 5L5 19" stroke="currentColor" />
  </svg>
</button>

<!-- text for screen readers only -->
<a href="/cart">Cart <span class="visually-hidden">(3 items)</span></a>

<main id="main" tabindex="-1">…</main>`,
    },
  ],
  examples: [
    {
      title: 'Fixing an inaccessible card',
      level: 'beginner',
      language: 'html',
      filename: 'card.html',
      code: `<!-- Before -->
<div class="card" onclick="openCourse(7)">
  <img src="/img/java.png" width="64" height="64">
  <div style="color: #aaa; background: #fff">Java</div>
</div>

<!-- After -->
<article class="card">
  <img src="/img/java.png" alt="" width="64" height="64">
  <h3><a href="/courses/7">Java for beginners</a></h3>
</article>`,
      output: `Before, screen reader: "java.png, image. Java"    Tab key: skips the card
After, screen reader:  "heading level 3, link, Java for beginners"    Tab key: reaches the link`,
      steps: [
        'The clickable `<div>` cannot be focused, so keyboard users cannot open the course.',
        'The missing `alt` causes some screen readers to read the file name. The picture adds nothing to the title, so `alt=""` is right.',
        '`#aaa` on white has a contrast of only about 2.3:1. AA needs 4.5:1.',
        'The new version uses a real link in a heading, which fixes focus, role and name together.',
      ],
    },
    {
      title: 'Calculating colour contrast',
      level: 'intermediate',
      language: 'javascript',
      filename: 'contrast.mjs',
      code: `function luminance(hex) {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

for (const [text, background] of [['#aaaaaa', '#ffffff'], ['#777777', '#ffffff'], ['#767676', '#ffffff'], ['#000000', '#ffffff']]) {
  const ratio = contrast(text, background);
  const rounded = Math.floor(ratio * 100) / 100; // never round up to a pass
  console.log(text, rounded, ratio >= 4.5 ? 'AA pass' : ratio >= 3 ? 'large text only' : 'fail');
}`,
      output: `#aaaaaa 2.32 fail
#777777 4.47 large text only
#767676 4.54 AA pass
#000000 21 AA pass`,
      runnable: true,
      steps: [
        'Each colour channel is converted from its stored value to linear light.',
        'Green has the largest weight, because the eye is most sensitive to it.',
        'The lighter colour goes on top, so the ratio lies between 1 and 21.',
        '`#777777` misses 4.5 by a hair. Rounding it up to 4.5 would hide a failure.',
      ],
    },
    {
      title: 'Managing focus after removing an item',
      level: 'advanced',
      language: 'html',
      filename: 'focus.html',
      code: `<h2 id="cart-title" tabindex="-1">Cart</h2>
<ul id="cart">
  <li>HTML course <button type="button" aria-label="Remove HTML course">Remove</button></li>
  <li>CSS course <button type="button" aria-label="Remove CSS course">Remove</button></li>
</ul>
<p id="status" role="status" class="visually-hidden"></p>

<style>
  :focus-visible { outline: 3px solid #3538cd; outline-offset: 2px; }
  .visually-hidden {
    position: absolute; width: 1px; height: 1px; overflow: hidden;
    clip-path: inset(50%); white-space: nowrap;
  }
</style>

<script>
  const list = document.getElementById('cart');

  list.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    const item = button.closest('li');
    const name = item.firstChild.textContent.trim();
    const next = item.nextElementSibling ?? item.previousElementSibling;

    item.remove();
    (next?.querySelector('button') ?? document.getElementById('cart-title')).focus();
    document.getElementById('status').textContent = name + ' removed';
  });
</script>`,
      output: `Remove "HTML course" → focus moves to the CSS course button; announced: "HTML course removed"
Remove "CSS course"  → focus moves to the Cart heading; announced: "CSS course removed"`,
      steps: [
        'Removing the focused element would reset focus to the page body, and the user would lose their place.',
        'The next item is found before the removal, while its position is still known.',
        'When the list is empty, focus goes to the heading. `tabindex="-1"` makes that possible.',
        'The status element announces the change without moving focus.',
        'Each button name contains the visible word "Remove", so voice control users can say what they see.',
        '`:focus-visible` draws an outline for keyboard users.',
      ],
    },
  ],
  lineByLine: [
    { code: 'aria-label="Close"', note: 'The name of a button that shows only an icon.' },
    { code: 'aria-hidden="true"', note: 'Hides decoration from assistive technology. Never use it on something that can receive focus.' },
    { code: 'class="visually-hidden"', note: 'Hidden on screen but still read aloud. `display: none` would hide it from everyone.' },
    { code: 'tabindex="-1"', note: 'Can be focused by script or by a fragment link, but not with Tab.' },
  ],
  realWorld: [
    'Routes in a single-page app change without a page load, so nothing is announced. The app must move focus to the new heading or main area, as this platform does.',
    'Automated tools such as axe find a useful share of problems, such as missing names and low contrast. They cannot tell whether alt text is correct or whether the focus order makes sense.',
    'The Angular CDK offers tested building blocks, including focus traps, live announcements and listbox behaviour.',
  ],
  mistakes: [
    { mistake: 'Removing focus outlines with `outline: none`.', fix: 'Design a visible `:focus-visible` style.' },
    { mistake: 'Showing status by colour alone, such as red and green dots.', fix: 'Add text or a different shape.' },
    { mistake: 'Using positive `tabindex` values to fix the order.', fix: 'Change the DOM order to match the visual order.' },
    { mistake: 'Writing an `aria-label` that differs from the visible text.', fix: 'Include the visible words, so voice commands work (WCAG 2.5.3).' },
    { mistake: 'Adding an "accessibility overlay" script to fix a site.', fix: 'Correct the HTML. Overlays do not repair the underlying code and can interfere with screen readers.' },
  ],
  bestPractices: [
    'Use native elements first. They include focus, keys and roles.',
    'Try every feature with the keyboard only before you finish it.',
    'Make targets at least 24 by 24 CSS pixels, and preferably 44.',
    'Respect `prefers-reduced-motion`.',
    'Run axe in automated tests, and test main flows with NVDA or VoiceOver.',
    'Check that the page works at 400 percent zoom.',
  ],
  interview: [
    { level: 'beginner', question: 'What is web accessibility?', answer: 'It is the practice of making websites usable by people with disabilities, including people who are blind, deaf, have limited movement or have cognitive differences. It means supporting the keyboard, screen readers, zoom and good contrast. It also helps people in difficult situations and is a legal requirement in many places.' },
    { level: 'beginner', question: 'What does POUR stand for?', answer: 'Perceivable, Operable, Understandable and Robust. These are the four WCAG principles. For example, alt text makes images perceivable, keyboard support makes controls operable, clear error messages make forms understandable, and valid semantic HTML makes the page robust.' },
    { level: 'intermediate', question: 'How can you hide something visually but keep it for screen readers?', answer: 'Use a utility class that shrinks the element to one pixel and clips it, often called `visually-hidden` or `sr-only`. `display: none`, `visibility: hidden` and the `hidden` attribute remove it for everyone. `aria-hidden="true"` does the reverse: visible on screen but hidden from assistive technology.' },
    { level: 'intermediate', question: 'What do the different tabindex values mean?', answer: '`0` puts the element into the normal tab order, which only custom interactive elements need. `-1` makes it focusable by script but not with Tab, which suits headings and panels you move focus to. Positive values place elements ahead of everything else and create a confusing order, so avoid them.' },
    { level: 'advanced', question: 'How do you handle focus and announcements in a single-page application?', answer: 'After navigation, update the document title and move focus to the main heading or main element, since the browser announces nothing by itself. For updates within a page, keep focus in place and use a live region with a short message. When a dialog closes or an item is removed, move focus to a logical place such as the opener or the next item.' },
    { level: 'scenario', question: 'axe reports zero violations, but a blind user cannot complete your checkout. How is that possible?', answer: 'axe checks rules that a machine can decide, and these cover only part of WCAG. It will not notice that errors are never announced, that focus is lost after a step, that a label is present but misleading, or that a custom picker ignores the arrow keys. Go through the flow with a keyboard and a screen reader, ask the user where they got stuck, fix that, and cover it with an end-to-end test that uses the keyboard.' },
    { level: 'production', question: 'How would you bring accessibility into a team that has ignored it?', answer: 'Start with an audit of the most important flows and rank problems by how badly they block users. Fix shared components first, as each fix reaches many screens. Add axe checks to CI so the number of violations can only go down, and include keyboard use in the definition of done. Train designers on contrast and focus states, name an owner, test regularly with disabled users, and publish an accessibility statement with a contact.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Unplug the mouse', task: 'Use a website you visit daily for ten minutes with the keyboard only.', expected: 'A list of at least three problems, with the element and expected behaviour.' },
    { level: 'intermediate', title: 'Repair a form', task: 'Run axe on one of your forms, fix every finding and then test it with a screen reader.', expected: 'No violations, plus notes on one problem axe did not find.' },
    { level: 'advanced', title: 'Accessible tabs', task: 'Build a tabs component following the ARIA Authoring Practices, with arrow keys, Home and End.', expected: 'It works by keyboard and is announced as tabs with the selected state.' },
  ],
  quiz: [
    { question: 'What contrast ratio does WCAG AA require for normal text?', options: ['3:1', '4.5:1', '7:1', '21:1'], answer: 1, explanation: 'AA needs 4.5:1 for normal text and 3:1 for large text. 7:1 is the AAA requirement.' },
    { question: 'How do you keep text available to screen readers but not visible?', options: ['display: none', 'the hidden attribute', 'aria-hidden="true"', 'a visually-hidden class'], answer: 3, explanation: 'The clipped element stays in the accessibility tree. The other options remove it from that tree.' },
    { question: 'What does a passing automated accessibility test prove?', options: ['The page meets WCAG', 'No machine-detectable problems were found', 'Screen readers work', 'The page is legal'], answer: 1, explanation: 'Automation covers only part of the criteria, so manual testing is still needed.' },
  ],
  diagrams: ['html-dom-tree'],
};
