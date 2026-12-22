import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'css',
  topicId: 'mobile-first-development',
  title: 'Mobile-first Development',
  level: 'intermediate',
  minutes: 30,
  summary: 'Starting with the small screen and adding for larger ones: min-width queries, touch targets, the viewport tag, and testing on real devices.',

  definition: [
    'Mobile-first means that the base CSS describes the small screen. Media queries with `min-width` then add what larger screens need.',
    'It is also a way of planning. You begin with what matters most to the user, because a phone has no room for anything else.',
  ],
  why: [
    'A small layout is simple: one column in normal flow. Adding columns is easier than taking a complex desktop layout apart.',
    'Phones often have slower processors and connections. If they are considered last, they get the heaviest version of the page.',
  ],
  internals: [
    'With `min-width`, each step builds on the one before. With `max-width`, you first define the desktop rules and then undo them, which needs more code and more overrides.',
    'The browser downloads the whole stylesheet in both cases. Mobile-first does not by itself make the page faster. The gain comes from simpler rules and from loading less content and JavaScript.',
    'Without the viewport meta tag, phones draw the page about 980px wide and shrink it. `width=device-width` sets the real width.',
    '`user-scalable=no` and `maximum-scale=1` prevent zooming and exclude people with weak sight. Some browsers ignore them for that reason.',
    'A fingertip covers about 45 CSS pixels. WCAG 2.2 AA requires targets of at least 24 × 24px or enough space around them. Apple recommends 44pt and Google 48dp.',
    'Phones have their own features: notches (`env(safe-area-inset-*)`, which needs `viewport-fit=cover`), a changing address bar and an on-screen keyboard that covers part of the page.',
  ],
  syntax: [
    {
      title: 'The mobile-first pattern',
      level: 'beginner',
      language: 'css',
      code: `/* Base: small screens, no media query */
.layout { display: grid; gap: 1rem; padding: 1rem; }
.nav a { display: block; padding: 0.75rem 1rem; }

/* Add a second column when there is room */
@media (width >= 48rem) {
  .layout { grid-template-columns: 14rem 1fr; padding: 2rem; }
}

@media (width >= 80rem) {
  .layout { grid-template-columns: 14rem 1fr 16rem; }
}

/* Larger targets for fingers */
@media (pointer: coarse) {
  .toolbar button { min-width: 44px; min-height: 44px; }
}

.bottom-bar { padding-bottom: max(0.75rem, env(safe-area-inset-bottom)); }`,
    },
  ],
  examples: [
    {
      title: 'Mobile-first compared with desktop-first',
      level: 'beginner',
      language: 'html',
      filename: 'compare.html',
      code: `<style>
  /* Desktop first: define, then undo */
  .d { display: grid; grid-template-columns: 200px 1fr; gap: 32px; padding: 40px; }
  @media (width < 768px) {
    .d { display: block; padding: 16px; }
  }

  /* Mobile first: define, then add */
  .m { padding: 16px; }
  @media (width >= 768px) {
    .m { display: grid; grid-template-columns: 200px 1fr; gap: 32px; padding: 40px; }
  }
</style>

<div class="d"><p>A</p><p>B</p></div>
<div class="m"><p>A</p><p>B</p></div>

<script>
  const style = (s) => getComputedStyle(document.querySelector(s));
  const same = ['display', 'paddingTop'].every((p) => style('.d')[p] === style('.m')[p]);
  console.log('same result at this width:', same);
</script>`,
      output: `same result at this width: true`,
      steps: [
        'Both versions look the same at every width.',
        'The first must reset `display` for phones. In a real project there are many such resets, and it is easy to forget one.',
        'In the second, the phone version is just normal flow with some padding.',
        'New features are added in the larger steps only, so small screens cannot break so easily.',
      ],
    },
    {
      title: 'Checking touch targets',
      level: 'intermediate',
      language: 'html',
      filename: 'targets.html',
      code: `<style>
  nav a { display: inline-block; font: 14px/20px sans-serif; }
  .good a { padding: 12px 16px; }
  .icon { width: 20px; height: 20px; padding: 0; border: 0; }
</style>

<nav class="bad"><a href="#1">Home</a> <a href="#2">FAQ</a></nav>
<nav class="good"><a href="#1">Home</a> <a href="#2">FAQ</a></nav>
<button class="icon" type="button" aria-label="Close">×</button>

<script>
  function smallTargets(minimum) {
    return [...document.querySelectorAll('a, button, input, select')]
      .filter((el) => {
        const { width, height } = el.getBoundingClientRect();
        return width < minimum || height < minimum;
      })
      .map((el) => el.getAttribute('aria-label') ?? el.textContent);
  }
  console.log('below 24px (WCAG AA):', smallTargets(24).join(', '));
  console.log('below 44px (comfortable):', smallTargets(44).length);
</script>`,
      output: `below 24px (WCAG AA): Home, FAQ, Close
below 44px (comfortable): 3`,
      steps: [
        'Links without padding are only 20px high.',
        'With 12px of padding above and below they reach 44px.',
        'The small icon button is too small for both limits.',
        'This simple check ignores the exceptions in WCAG, such as links inside a sentence or enough free space around a target.',
        'Run it in the console of your own site in phone view.',
      ],
    },
    {
      title: 'A navigation that grows with the screen',
      level: 'advanced',
      language: 'html',
      filename: 'nav.html',
      code: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <title>Academy</title>
    <style>
      body { margin: 0; }
      .menu-button { min-width: 44px; min-height: 44px; }
      .menu { display: none; margin: 0; padding: 0; list-style: none; }
      [aria-expanded="true"] + .menu { display: block; }
      .menu a { display: block; padding: 12px 16px; }

      @media (width >= 48rem) {
        .menu-button { display: none; }
        .menu, [aria-expanded="true"] + .menu { display: flex; gap: 8px; }
      }
    </style>
  </head>
  <body>
    <nav aria-label="Main">
      <button class="menu-button" type="button" aria-expanded="false" aria-controls="menu">Menu</button>
      <ul class="menu" id="menu">
        <li><a href="#courses">Courses</a></li>
        <li><a href="#help">Help</a></li>
      </ul>
    </nav>

    <script>
      const button = document.querySelector('.menu-button');
      button.addEventListener('click', () => {
        button.setAttribute('aria-expanded', button.getAttribute('aria-expanded') !== 'true');
      });
      document.querySelector('nav').addEventListener('keydown', (e) => {
        if (e.key !== 'Escape') return;
        button.setAttribute('aria-expanded', 'false');
        button.focus();
      });
    </script>
  </body>
</html>`,
      output: `Phone: a Menu button that opens and closes the list
From 768px: the links side by side, without the button`,
      steps: [
        'The base styles are for the phone: a button and a closed list.',
        '`aria-expanded` is the only state. CSS reads it, so design and accessibility cannot differ.',
        '`display: none` also keeps closed links out of the tab order.',
        'Escape closes the menu and returns the focus to the button.',
        'On wide screens the button disappears and the list is always visible, whatever the state was.',
        'With only three or four links, show them on phones too. Hidden navigation is used less.',
      ],
    },
  ],
  lineByLine: [
    { code: '<meta name="viewport" content="width=device-width, initial-scale=1" />', note: 'Needed on every responsive page.' },
    { code: '@media (pointer: coarse)', note: 'The main input is imprecise, such as a finger.' },
    { code: 'env(safe-area-inset-bottom)', note: 'Space for the home indicator. It is 0 on other devices.' },
    { code: '[aria-expanded="true"] + .menu', note: 'The list right after the open button.' },
  ],
  realWorld: [
    'Google indexes the mobile version of websites, so content missing on phones may be missing in search.',
    'Important actions are often placed at the bottom of the screen, where the thumb can reach them.',
    'Internal tools used only on large monitors may be designed for desktop first. They should still work with zoom.',
  ],
  mistakes: [
    { mistake: 'Forbidding zoom in the viewport tag.', fix: 'Remove `user-scalable=no` and `maximum-scale`.' },
    { mistake: 'Testing only with a narrow desktop window.', fix: 'It has a mouse, a fast processor and no on-screen keyboard. Test real phones.' },
    { mistake: 'Offering functions only on hover.', fix: 'Touch has no hover. Show them always or on tap.' },
    { mistake: 'Inputs with font size below 16px.', fix: 'Safari on iPhones zooms into them. Use at least 16px.' },
    { mistake: 'Covering the page with a large banner.', fix: 'On a small screen it hides everything. Keep it small and easy to close.' },
  ],
  bestPractices: [
    'Write the order of the HTML for a single column.',
    'Use targets of 44px or more for main actions.',
    'Use suitable input types, so the right keyboard appears.',
    'Set limits for JavaScript and images, and test on a cheap phone with slow network.',
    'Support portrait and landscape.',
  ],
  interview: [
    { level: 'beginner', question: 'What does mobile-first mean in CSS?', answer: 'The styles without a media query are for small screens. Larger layouts are added with `min-width` queries. The simplest version is the base, and each step only adds to it.' },
    { level: 'beginner', question: 'Why is the viewport meta tag needed?', answer: 'Without it, mobile browsers pretend to be about 980px wide and shrink the page, so text is tiny and media queries for small widths do not match. `width=device-width, initial-scale=1` tells them to use the real width.' },
    { level: 'intermediate', question: 'What are the advantages of min-width over max-width queries?', answer: 'Rules are added instead of undone, so there are fewer overrides and less code. The base works everywhere, even if a query is not supported. Thinking starts with the essential content. `max-width` is still useful for something that concerns only small screens, such as turning a table into cards.' },
    { level: 'intermediate', question: 'How large should touch targets be?', answer: 'WCAG 2.2 level AA requires at least 24 × 24 CSS pixels, with exceptions such as links in text or sufficient spacing. Around 44 to 48px is comfortable and recommended by Apple and Google. Padding enlarges the area without making the icon bigger.' },
    { level: 'advanced', question: 'Which problems does the on-screen keyboard cause, and how do you handle them?', answer: 'It covers the lower part of the page. Fixed bars may lie over the focused field or jump. Browsers differ in whether the layout viewport shrinks; `interactive-widget=resizes-content` controls that where it is supported. The `visualViewport` API gives the visible area. Avoid fixed elements near forms, keep the submit button in normal flow, and use `scroll-margin` or `scroll-padding` for focused fields.' },
    { level: 'scenario', question: 'Your site is fast on your laptop, but users on phones complain that it is slow. How do you investigate?', answer: 'Look at field data by device type first, especially LCP and INP. Then reproduce it on a real mid-range phone, or with CPU and network throttling. Typical causes are too much JavaScript, large images without `srcset`, many third-party scripts and web fonts. Fix the largest item, set a size budget in CI, and compare field data after the release.' },
    { level: 'production', question: 'How do you plan device testing for a public website?', answer: 'Take the list from your own analytics: the most used browsers, screen sizes and one weak device. Automate layout, overflow and accessibility checks at several widths for each change. Test by hand on at least one real iPhone and one cheaper Android phone before important releases: touch, keyboard, rotation, zoom and slow network. Use a device service for rare models, and record which combinations you support.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Turn it round', task: 'Rewrite a desktop-first stylesheet with `min-width` queries.', expected: 'The result looks the same and has fewer resets.' },
    { level: 'intermediate', title: 'Thumb test', task: 'Check a mobile site with the target function and by using it with one hand.', expected: 'A list of the five worst targets with a suggested fix for each.' },
    { level: 'advanced', title: 'Budget', task: 'Build a page that is usable within three seconds on a simulated slow phone.', expected: 'Measurements before and after, and a limit that is checked automatically.' },
  ],
  quiz: [
    { question: 'Which query belongs to the mobile-first approach?', options: ['@media (max-width: 768px)', '@media (min-width: 768px)', '@media print', '@media (width < 768px)'], answer: 1, explanation: 'The base is for small screens, and min-width adds rules for larger ones.' },
    { question: 'What is the minimum target size in WCAG 2.2 level AA?', options: ['16 × 16px', '24 × 24px', '44 × 44px', '48 × 48px'], answer: 1, explanation: '44px belongs to level AAA, and 48 is a platform recommendation.' },
    { question: 'Why should user-scalable=no be avoided?', options: ['It slows the page', 'It stops people from zooming', 'It breaks media queries', 'It is bad for images'], answer: 1, explanation: 'People with weak sight rely on zooming, so it is a barrier.' },
  ],
  diagrams: [],
};
