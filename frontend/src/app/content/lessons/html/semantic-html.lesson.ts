import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'html',
  topicId: 'semantic-html',
  title: 'Semantic HTML',
  level: 'intermediate',
  minutes: 35,
  summary:
    'Choosing elements for what content means, not how it looks — so browsers, screen readers, search engines and other developers understand your page.',

  definition: [
    'Semantic HTML means using the element whose meaning matches the content: `<nav>` for navigation, `<main>` for the main content, `<article>` for a self-contained piece, `<button>` for an action, `<h1>`–`<h6>` for headings in order. A non-semantic element such as `<div>` or `<span>` says nothing about its content.',
    'Semantics live in the DOM and the accessibility tree, not in the visual design. A `<div>` can be styled to look like a button, but the browser still does not treat it as one.',
  ],
  why: [
    'Assistive technology depends on semantics. Screen readers expose landmarks (`<header>`, `<nav>`, `<main>`, `<footer>`) as navigation points and headings as an outline; users jump straight to "main content" or list all headings. A page built only from `<div>`s is one long undifferentiated block for these users.',
    'Native semantic elements come with behaviour for free: a `<button>` is focusable, activates with Enter and Space and is announced as "button"; a `<label for>` makes the label clickable and names the input. Recreating this with `<div>`s requires JavaScript, ARIA and keyboard handling — and is easy to get wrong.',
    'Search engines and browsers use semantics too: headings and `<article>` help crawlers understand structure, and reader modes rely on `<main>` and `<article>`. Developers benefit as well — `<nav>` is easier to read in a code review than `<div class="nav-wrapper">`.',
  ],
  internals: [
    'The browser parses HTML into the DOM tree. From the DOM it builds an accessibility tree, where each node has a role (button, link, heading, navigation…), an accessible name and states (expanded, checked, disabled). Operating systems expose this tree to screen readers through accessibility APIs.',
    'Each HTML element has an implicit ARIA role: `<nav>` → navigation, `<main>` → main, `<button>` → button, `<a href>` → link, `<h2>` → heading (level 2), `<ul>` → list. A `<header>` or `<footer>` that is a direct child of `<body>` maps to the banner and contentinfo landmarks; inside an `<article>` or `<section>` they do not.',
    'The accessible name is computed from content, `<label>`, `alt`, `aria-labelledby` or `aria-label`. This is why `<img alt="…">` and `<label for="email">` matter: they become what assistive technology announces.',
  ],
  syntax: [
    {
      title: 'A semantic page skeleton',
      level: 'beginner',
      language: 'html',
      filename: 'index.html',
      code: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Spring Boot Course · TUC Academy</title>
  </head>
  <body>
    <header>
      <a href="/">TUC Academy</a>
      <nav aria-label="Primary">
        <ul>
          <li><a href="/courses" aria-current="page">Courses</a></li>
          <li><a href="/about">About</a></li>
        </ul>
      </nav>
    </header>

    <main>
      <h1>Spring Boot Course</h1>
      <article>
        <h2>Module 1: Getting started</h2>
        <p>…</p>
      </article>
      <aside aria-labelledby="related">
        <h2 id="related">Related courses</h2>
      </aside>
    </main>

    <footer>
      <p>&copy; 2026 TUC Academy</p>
    </footer>
  </body>
</html>`,
    },
  ],
  examples: [
    {
      title: 'Div soup vs semantic markup',
      level: 'beginner',
      language: 'html',
      filename: 'before-after.html',
      code: `<!-- Before: nothing here tells assistive tech what anything is -->
<div class="top">
  <div class="logo">Shop</div>
  <div class="menu"><div onclick="go('/cart')">Cart</div></div>
</div>
<div class="content">
  <div class="title">Running shoes</div>
</div>

<!-- After: landmarks, a real link, a real heading -->
<header>
  <a href="/" class="logo">Shop</a>
  <nav aria-label="Primary">
    <a href="/cart">Cart</a>
  </nav>
</header>
<main>
  <h1>Running shoes</h1>
</main>`,
      steps: [
        'In the "before" version, a screen reader announces plain text; "Cart" is not focusable with Tab and cannot be activated with the keyboard.',
        'In the "after" version, the user can jump to the navigation or main landmark, "Cart" is announced as a link and works with Enter, and the page has a level-1 heading.',
      ],
    },
    {
      title: 'Accessible form with native validation',
      level: 'intermediate',
      language: 'html',
      filename: 'signup.html',
      code: `<form action="/api/signup" method="post" novalidate>
  <fieldset>
    <legend>Create your account</legend>

    <label for="email">Email</label>
    <input id="email" name="email" type="email" autocomplete="email"
           required aria-describedby="email-hint" />
    <p id="email-hint">We will send a confirmation link.</p>

    <label for="password">Password</label>
    <input id="password" name="password" type="password"
           autocomplete="new-password" minlength="8" required />
  </fieldset>

  <button type="submit">Sign up</button>
</form>`,
      steps: [
        '`<label for>` gives each input an accessible name and makes the label clickable.',
        '`type="email"` brings the right mobile keyboard and built-in format validation; `autocomplete` lets password managers help.',
        '`aria-describedby` makes the screen reader read the hint after the label.',
        '`<fieldset>` and `<legend>` group related controls and announce the group name.',
        'A real `<button type="submit">` submits on Enter without any JavaScript.',
      ],
    },
    {
      title: 'Article with a correct heading outline',
      level: 'advanced',
      language: 'html',
      filename: 'blog-post.html',
      code: `<main>
  <article>
    <header>
      <h1>Understanding the JVM</h1>
      <p>By <a href="/authors/asha">Asha</a> ·
        <time datetime="2026-12-01">1 December 2026</time></p>
    </header>

    <section aria-labelledby="memory">
      <h2 id="memory">Memory areas</h2>
      <h3>Heap</h3>
      <p>…</p>
      <h3>Stack</h3>
      <p>…</p>
    </section>

    <figure>
      <img src="/img/jvm.svg" alt="JVM: class loader, runtime data areas and execution engine"
           width="800" height="450" />
      <figcaption>Figure 1. JVM architecture</figcaption>
    </figure>

    <footer>
      <p>Tags: <a href="/tags/java">Java</a></p>
    </footer>
  </article>
</main>`,
      steps: [
        'Headings descend one level at a time (h1 → h2 → h3), so the outline is navigable.',
        '`<time datetime>` gives a machine-readable date for search engines.',
        'A `<section>` with an accessible name (`aria-labelledby`) becomes a region landmark.',
        '`width` and `height` on the image reserve space and prevent layout shift; `alt` describes the content.',
        'The `<header>`/`<footer>` inside `<article>` describe the article, not the whole page, so they are not banner/contentinfo landmarks.',
      ],
    },
  ],
  lineByLine: [
    { code: '<html lang="en">', note: 'Tells screen readers which pronunciation rules to use and search engines which language the page is in.' },
    { code: '<nav aria-label="Primary">', note: 'When a page has several `<nav>` elements, a label distinguishes them in the landmarks list.' },
    { code: '<a href="/courses" aria-current="page">', note: 'Announces the current page in navigation; you can also style it with `[aria-current="page"]`.' },
    { code: '<main>', note: 'Exactly one visible `<main>` per page; the target of "skip to content" links.' },
    { code: '<img … alt="JVM: class loader, …">', note: 'Describes what the image conveys. Decorative images use `alt=""` so they are skipped.' },
  ],
  realWorld: [
    'Angular applications render semantic HTML from component templates. Angular Material and CDK components use native elements (`<button mat-button>`) precisely so they inherit keyboard and screen-reader behaviour.',
    'Legal requirements: in many countries (EU Accessibility Act, ADA in the US, GIGW in India for government sites), public websites must meet WCAG. Semantic HTML is the cheapest way to meet many WCAG criteria such as 1.3.1 Info and Relationships and 4.1.2 Name, Role, Value.',
    'Automated audits (axe, Lighthouse) flag missing landmarks, skipped heading levels, missing labels and missing alt text — the first things teams fix when an accessibility audit fails.',
  ],
  mistakes: [
    { mistake: 'Using `<div onclick>` or `<span>` as buttons and links.', fix: 'Use `<button>` for actions and `<a href>` for navigation. They are focusable and keyboard-operable by default.' },
    { mistake: 'Choosing heading levels for their font size (jumping from h1 to h4).', fix: 'Pick headings by structure and style them with CSS.' },
    { mistake: 'Adding ARIA roles to elements that already have them, e.g. `<button role="button">` or `<nav role="navigation">`.', fix: 'Redundant ARIA adds noise. The first rule of ARIA: use native HTML first.' },
    { mistake: 'Placeholder text instead of a label.', fix: 'Always use a visible `<label>`; placeholders disappear when typing and have low contrast.' },
    { mistake: 'Multiple `<main>` elements or `<main>` nested in `<article>`.', fix: 'One `<main>` per page, as a direct descendant of `<body>` (or the app root).' },
  ],
  bestPractices: [
    'Start every page with landmarks: header, nav, main, footer.',
    'Use one `<h1>` describing the page and a logical heading hierarchy below it.',
    'Prefer native elements (`<button>`, `<a>`, `<details>`, `<dialog>`, form controls) over custom widgets.',
    'Give every form control a `<label>` and group related controls with `<fieldset>`/`<legend>`.',
    'Write meaningful `alt` text; use `alt=""` for decoration.',
    'Validate with axe DevTools and test once with a screen reader (NVDA, VoiceOver) and keyboard only.',
  ],
  interview: [
    { level: 'beginner', question: 'What is semantic HTML and why does it matter?', answer: 'Semantic HTML uses elements according to the meaning of the content, such as `<nav>`, `<main>`, `<article>`, `<button>` and proper headings. It matters because browsers build an accessibility tree from these elements, so screen-reader users can navigate by landmarks and headings; native elements bring keyboard support for free; search engines understand the structure better; and the code is easier for developers to read.' },
    { level: 'beginner', question: 'Difference between `<section>`, `<article>` and `<div>`?', answer: '`<article>` is self-contained content that makes sense on its own, like a blog post, product card or comment. `<section>` is a thematic grouping within a page, normally with a heading. `<div>` has no meaning and is used purely for styling or layout when no semantic element fits.' },
    { level: 'intermediate', question: 'Why is `<div onclick="…">` worse than `<button>`?', answer: 'A div is not focusable with Tab, does not activate with Enter or Space, and is not announced as a button. To fix it you would need `tabindex="0"`, `role="button"`, key handlers for Enter and Space and disabled-state handling — all of which `<button>` already provides correctly.' },
    { level: 'intermediate', question: 'What are landmarks?', answer: 'Landmarks are regions of a page that assistive technology can list and jump to: banner (`<header>` at page level), navigation (`<nav>`), main (`<main>`), complementary (`<aside>`), contentinfo (`<footer>` at page level), form and region (a labelled `<section>`). They let screen-reader users skip directly to what they need.' },
    { level: 'advanced', question: 'When should you use ARIA?', answer: 'Only when native HTML cannot express what you need — for example, a tabs widget (`role="tablist"`, `aria-selected`), live regions for dynamic updates (`aria-live`), or relationships (`aria-controls`, `aria-expanded` on a disclosure button). ARIA changes only what is announced; it does not add behaviour, so you must still implement keyboard interaction. Incorrect ARIA is worse than none.' },
    { level: 'scenario', question: 'An accessibility audit says your Angular app has "no main landmark" and "heading levels should increase by one". How do you fix it across many pages?', answer: 'Put `<main id="main">` once in the application shell around the `<router-outlet>`, add a skip link to it, and give each routed page exactly one `<h1>`. Then fix heading levels in components so they descend logically; style with classes instead of choosing levels for size. Add an automated axe check in CI so regressions are caught.' },
    { level: 'production', question: 'How do you keep semantic quality from regressing in a large codebase?', answer: 'Encode it in shared components and automated checks. Put landmarks, the skip link and the page heading slot in the app shell, and provide design-system components that render native `<button>`, `<a>` and labelled inputs. Lint templates for missing labels and click handlers on non-interactive elements, and run axe in end-to-end tests on every pull request. Automated tools cannot judge whether alt text or heading wording makes sense, so add a short keyboard and screen-reader pass for new flows.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Refactor div soup', task: 'Take a landing page built only from `<div>`s and refactor it to use header, nav, main, section, article and footer, with a correct heading outline.', expected: 'axe DevTools reports no landmark or heading issues, and the page outline (HeadingsMap extension) reads logically.' },
    { level: 'intermediate', title: 'Accessible registration form', task: 'Build a registration form with name, email, password, a country select and a terms checkbox using labels, fieldset/legend, autocomplete and native validation.', expected: 'Every control has a label, the form is fully usable with keyboard only, and errors are announced by a screen reader.' },
    { level: 'advanced', title: 'Screen-reader walkthrough', task: 'Using NVDA or VoiceOver, navigate your portfolio site by landmarks and headings only. Record every confusing announcement and fix it.', expected: 'A short report listing issues found and fixed, with before/after markup.' },
  ],
  quiz: [
    { question: 'Which element should wrap the primary content unique to a page?', options: ['<section>', '<main>', '<article>', '<div id="content">'], answer: 1, explanation: '`<main>` is the main landmark and should appear once per page.' },
    { question: 'What does a native <button> give you that a styled <div> does not?', options: ['Nothing', 'Only styling', 'Focusability, Enter/Space activation and a button role', 'Faster rendering'], answer: 2, explanation: 'Native buttons are keyboard-operable and announced correctly without extra code.' },
    { question: 'What is the correct alt text for a purely decorative image?', options: ['alt="image"', 'alt="decorative"', 'alt=""', 'Omit the alt attribute'], answer: 2, explanation: 'An empty alt tells assistive tech to skip the image; omitting alt makes some screen readers read the file name.' },
  ],
  diagrams: ['html-dom-tree'],
};
