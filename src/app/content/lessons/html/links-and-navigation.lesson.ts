import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'html',
  topicId: 'links-and-navigation',
  title: 'Links and Navigation',
  level: 'beginner',
  minutes: 30,
  summary: 'How the anchor element resolves URLs, how to link within a page, open new tabs safely, and build a navigation menu everyone can use.',

  definition: [
    'A link is an `<a>` element with an `href` attribute. Activating it takes the user to another page, another place on the same page, a file, or another app such as email.',
    '`<nav>` is a landmark element that wraps a major group of navigation links, such as the main menu.',
  ],
  why: [
    'Links are what make the web a web. People use them to move around, search engines follow them to discover pages, and browsers give them features for free: open in a new tab, copy address, bookmark, and a preview of the destination.',
    'A `<div>` with a click handler offers none of those features and cannot be reached with the Tab key.',
  ],
  internals: [
    'The browser turns `href` into an absolute URL by resolving it against the base URL, which is normally the address of the current page. `about` is relative to the current folder, `/about` starts at the site root, and `//cdn.example.com` keeps the current protocol.',
    'A `<base href>` element in the head changes that base for every relative URL on the page, including fragment links. Angular apps contain `<base href="/">`, so a plain `href="#top"` goes to `/#top`, not to the current route.',
    'A fragment such as `#pricing` is never sent to the server. The browser finds the element with that `id`, scrolls to it and moves the starting point for keyboard navigation there.',
    'A page opened with `target="_blank"` used to receive a reference to the opening page through `window.opener` and could redirect it. Current browsers treat `target="_blank"` as if `rel="noopener"` were present; writing it explicitly protects older ones.',
  ],
  syntax: [
    {
      title: 'Kinds of link',
      level: 'beginner',
      language: 'html',
      code: `<a href="https://developer.mozilla.org/">Absolute URL</a>
<a href="/courses/html">From the site root</a>
<a href="../css/index.html">Relative to this page</a>
<a href="#faq">Section on this page</a>
<a href="mailto:help@example.com?subject=Login%20problem">Email support</a>
<a href="tel:+912012345678">Call us</a>
<a href="/files/syllabus.pdf" download="html-syllabus.pdf">Download syllabus (PDF, 240 KB)</a>
<a href="https://example.com/" target="_blank" rel="noopener">Partner site (opens in a new tab)</a>`,
    },
  ],
  examples: [
    {
      title: 'A page menu with a skip link and fragments',
      level: 'beginner',
      language: 'html',
      filename: 'course.html',
      code: `<a class="skip-link" href="#main">Skip to main content</a>

<nav aria-label="On this page">
  <ul>
    <li><a href="#syllabus">Syllabus</a></li>
    <li><a href="#fees">Fees</a></li>
  </ul>
</nav>

<main id="main" tabindex="-1">
  <h1>HTML Course</h1>
  <h2 id="syllabus">Syllabus</h2>
  <p>Six modules.</p>
  <h2 id="fees">Fees</h2>
  <p>Free.</p>
</main>`,
      output: `Click "Fees"  → the page scrolls to the Fees heading and the address ends in #fees
Press Back    → the page returns to the previous position`,
      steps: [
        'Each link\'s fragment matches the `id` of a heading.',
        'No request is sent to the server, because only the fragment changed.',
        'The change is added to the history, so Back works and the address can be shared.',
        'The skip link lets keyboard users jump past the menu. `tabindex="-1"` allows `<main>` to receive focus.',
      ],
    },
    {
      title: 'How relative URLs are resolved',
      level: 'intermediate',
      language: 'javascript',
      filename: 'resolve.mjs',
      code: `const page = 'https://academy.example.com/courses/html/intro.html?ref=mail';

for (const href of ['lists.html', './lists.html', '../css/', '/login', '?page=2', '#faq', '//cdn.example.com/a.js']) {
  console.log(href.padEnd(24), new URL(href, page).href);
}`,
      output: `lists.html               https://academy.example.com/courses/html/lists.html
./lists.html             https://academy.example.com/courses/html/lists.html
../css/                  https://academy.example.com/courses/css/
/login                   https://academy.example.com/login
?page=2                  https://academy.example.com/courses/html/intro.html?page=2
#faq                     https://academy.example.com/courses/html/intro.html?ref=mail#faq
//cdn.example.com/a.js   https://cdn.example.com/a.js`,
      runnable: true,
      steps: [
        'The `URL` class uses the same algorithm as the browser does for `href`.',
        '`lists.html` replaces the last part of the path, because a relative URL starts from the current folder.',
        '`..` moves up one folder, and a leading `/` goes to the root of the same site.',
        '`?page=2` keeps the path and replaces the query. `#faq` keeps both and adds the fragment.',
      ],
    },
    {
      title: 'A site menu that works on small screens',
      level: 'advanced',
      language: 'html',
      filename: 'menu.html',
      code: `<header>
  <a href="/">TUC Academy</a>
  <button type="button" id="menu-button" aria-expanded="false" aria-controls="menu">Menu</button>
  <nav aria-label="Primary">
    <ul id="menu" hidden>
      <li><a href="/courses" aria-current="page">Courses</a></li>
      <li><a href="/paths">Learning paths</a></li>
      <li><a href="/contact">Contact</a></li>
    </ul>
  </nav>
</header>

<style>
  nav a[aria-current="page"] { font-weight: 700; text-decoration: underline; }
  @media (min-width: 48rem) {
    #menu-button { display: none; }
    #menu[hidden] { display: flex; gap: 1rem; list-style: none; }
  }
</style>

<script>
  const button = document.getElementById('menu-button');
  const menu = document.getElementById('menu');

  function setOpen(open) {
    button.setAttribute('aria-expanded', String(open));
    menu.hidden = !open;
  }
  button.addEventListener('click', () => setOpen(menu.hidden));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !menu.hidden) {
      setOpen(false);
      button.focus();
    }
  });
</script>`,
      output: `Narrow screen: "Menu" button; pressing it shows three links, Escape hides them
Wide screen:   the links are always visible in a row`,
      steps: [
        'The control that opens the menu is a `<button>`, because it performs an action. The items are links, because they navigate.',
        '`aria-expanded` tells screen reader users whether the menu is open.',
        '`hidden` removes the closed menu from the Tab order as well as from view.',
        'On wide screens the CSS rule overrides `hidden`, so the links show without JavaScript.',
        '`aria-current="page"` marks the current page for assistive technology, and CSS uses the same attribute for styling.',
      ],
    },
  ],
  lineByLine: [
    { code: '<a href="#main">Skip to main content</a>', note: 'Should be the first focusable element on the page.' },
    { code: 'target="_blank" rel="noopener"', note: 'The new page cannot control this one. Use `noreferrer` as well if the address should not be shared.' },
    { code: 'download="html-syllabus.pdf"', note: 'Suggests a file name. It is ignored for files on other origins.' },
    { code: 'aria-current="page"', note: 'Set it on exactly one link in the menu.' },
  ],
  realWorld: [
    'Single-page apps still render real `<a href>` elements. Angular\'s `routerLink` sets the `href` and handles ordinary clicks itself, so opening in a new tab keeps working.',
    'Search engines discover pages through `<a href>`. Pages that can only be reached through click handlers may never be indexed.',
    'Link checkers run in CI for documentation sites, because links to other sites break over time without any change of yours.',
  ],
  mistakes: [
    { mistake: 'Link text such as "click here" or "read more".', fix: 'Describe the destination: "Read the Flexbox guide". Screen reader users often browse a list of links without the surrounding text.' },
    { mistake: 'Using `<a href="#">` or `<a onclick>` for an action.', fix: 'Use `<button type="button">` for actions and links for navigation.' },
    { mistake: 'Opening every link in a new tab.', fix: 'Stay in the same tab by default. If a new tab is needed, say so in the text.' },
    { mistake: 'Wrapping every group of links in `<nav>`.', fix: 'Reserve it for major navigation and label each one when there are several.' },
    { mistake: 'Removing the focus outline from links.', fix: 'Style `:focus-visible` instead, so keyboard users can see where they are.' },
  ],
  bestPractices: [
    'Make the link text make sense on its own.',
    'Use root-relative URLs within a site, so a page can be moved between folders.',
    'Keep links underlined inside paragraphs. Colour alone is not enough to identify them.',
    'State the file type and size for downloads.',
    'Validate any user-supplied link and allow only `https:`, `http:` and `mailto:`.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between an absolute and a relative URL?', answer: 'An absolute URL contains the protocol and domain, such as `https://example.com/about`. A relative URL leaves them out and is resolved against the current page. `about` is relative to the current folder, and `/about` starts at the root of the same site.' },
    { level: 'beginner', question: 'When should you use a link and when a button?', answer: 'Use a link when the user goes somewhere, meaning the URL changes. Use a button when something happens on the page, such as saving, opening a menu or deleting. Users expect different keys and menus for each, and screen readers announce them differently.' },
    { level: 'intermediate', question: 'What does rel="noopener" protect against?', answer: 'Without it, a page opened with `target="_blank"` could use `window.opener` to send the original tab to a phishing copy, an attack known as reverse tabnabbing. `noopener` makes `window.opener` null. Modern browsers apply it by default for `target="_blank"`, but not for pages opened by `window.open` without that option.' },
    { level: 'intermediate', question: 'What happens when a user follows a link to #section?', answer: 'The browser finds the element whose id is "section", scrolls it into view and updates the address and history without contacting the server. The next Tab press continues from that point. CSS can style the element with `:target`, and `scroll-margin-top` keeps a fixed header from covering it.' },
    { level: 'advanced', question: 'Why can href="#top" load the wrong page in a single-page application?', answer: 'Fragment links resolve against the document base URL. SPAs often set `<base href="/">`, so on `/courses/html` the link `#top` resolves to `/#top` and leaves the current page. Use the router\'s fragment support, such as `[routerLink]="[]" fragment="top"` in Angular, or include the full path in the href.' },
    { level: 'scenario', question: 'Analytics shows users middle-clicking product cards and nothing opening. What is wrong?', answer: 'The cards are probably `<div>` elements with a click handler that calls the router. Middle-click, Ctrl+click and "open in new tab" work only on real links. Wrap the product title in `<a href>` and stretch the link over the card with CSS. Keep secondary buttons outside the link, because interactive elements must not be nested.' },
    { level: 'production', question: 'How do you change a site\'s URL structure without losing traffic?', answer: 'Map every old address to its new one and return permanent redirects (301 or 308) straight to the final URL, with no chains. Update internal links, canonical tags and the sitemap so they point to the new addresses. Keep the redirects for a year or more, because external links and bookmarks stay. Monitor 404 logs after release and add any missed patterns.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Table of contents', task: 'Add a linked table of contents with five sections to a long page.', expected: 'Every link jumps to the correct heading, and Back returns to the list.' },
    { level: 'intermediate', title: 'Predict the URL', task: 'Write ten relative links, predict how each resolves from `/a/b/c.html`, and check with `new URL()`.', expected: 'A table with prediction, result and a reason for each mismatch.' },
    { level: 'advanced', title: 'Accessible mobile menu', task: 'Add closing on outside click to the menu example and test it with keyboard only.', expected: 'The menu opens, closes with Escape and outside click, and focus never gets lost.' },
  ],
  quiz: [
    { question: 'On https://site.com/blog/post.html, where does href="/about" point?', options: ['https://site.com/blog/about', 'https://site.com/about', 'https://about', 'https://site.com/blog/post.html/about'], answer: 1, explanation: 'A leading slash starts from the root of the current site.' },
    { question: 'Which is the best link text?', options: ['Click here', 'https://site.com/g?id=4', 'Read the Flexbox guide', 'More'], answer: 2, explanation: 'It describes the destination even when read alone in a list of links.' },
    { question: 'Is the part after # in a URL sent to the server?', options: ['Yes, always', 'Only with GET', 'Only over HTTPS', 'No'], answer: 3, explanation: 'Fragments are handled entirely by the browser and are not part of the HTTP request.' },
  ],
  diagrams: [],
};
