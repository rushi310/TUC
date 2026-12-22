import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'css',
  topicId: 'responsive-design',
  title: 'Responsive Design',
  level: 'intermediate',
  minutes: 40,
  summary: 'Pages that fit every screen: fluid layouts, suitable images, container queries, and layouts that adapt by themselves.',

  definition: [
    'Responsive design means that one page with one set of HTML adapts to the space, the device and the user\'s settings.',
    'Its classic building blocks are flexible layouts, flexible images and media queries. Today container queries and "intrinsic" layouts, which respond to their content, are part of it too.',
  ],
  why: [
    'More than half of web traffic comes from phones. Separate mobile sites double the work and cause problems with links and search.',
    'Screen sizes are not limited to three kinds. Windows can be split, text can be enlarged, and components appear in narrow and wide places.',
  ],
  internals: [
    'HTML is responsive by nature. Without CSS, text wraps at any width. Problems begin when we add fixed widths.',
    'An `<img>` with `max-width: 100%` and `height: auto` never becomes wider than its container. The `width` and `height` attributes give the browser the proportions, so it can reserve the space before loading.',
    'For container queries, the parent must be a query container: `container-type: inline-size`. Its width may then no longer depend on its children, which prevents endless loops.',
    'A container cannot style itself with its own query. Only its descendants can react.',
    'Intrinsic layout lets the browser decide. `repeat(auto-fill, minmax(…))`, `flex-wrap`, `min()` and `clamp()` describe rules, and the number of columns follows from them.',
    'At 400 percent zoom a 1280px window behaves like one of 320px. Responsive design is therefore also an accessibility requirement (WCAG 1.4.10 Reflow).',
  ],
  syntax: [
    {
      title: 'Tools for responsive pages',
      level: 'beginner',
      language: 'css',
      code: `img, video, svg { max-width: 100%; height: auto; }

.wrapper { width: min(100% - 2rem, 70rem); margin-inline: auto; }
.cards { display: grid; gap: 1rem; grid-template-columns: repeat(auto-fill, minmax(min(100%, 16rem), 1fr)); }
h1 { font-size: clamp(1.75rem, 1.2rem + 2.5vw, 3rem); }

.slot { container: card / inline-size; }       /* name / type */
@container card (width > 30rem) {
  .card { display: flex; }
}`,
    },
  ],
  examples: [
    {
      title: 'A wrapper and flexible images',
      level: 'beginner',
      language: 'html',
      filename: 'fluid.html',
      code: `<!doctype html>
<style>
  body { margin: 0; }
  .wrapper { width: min(100% - 32px, 1000px); margin-inline: auto; }
  img { max-width: 100%; height: auto; display: block; }
  .phone { width: 360px; }
  .desktop { width: 1400px; }
</style>

<div class="phone"><div class="wrapper"><img alt="" width="1200" height="600" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1200 600'/%3E" /></div></div>
<div class="desktop"><div class="wrapper"><img alt="" width="1200" height="600" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1200 600'/%3E" /></div></div>

<script>
  for (const place of ['phone', 'desktop']) {
    const wrapper = document.querySelector('.' + place + ' .wrapper');
    const img = wrapper.querySelector('img');
    console.log(place, '| wrapper', wrapper.offsetWidth, '| image', img.offsetWidth, '×', img.offsetHeight);
  }
</script>`,
      output: `phone | wrapper 328 | image 328 × 164
desktop | wrapper 1000 | image 1000 × 500`,
      steps: [
        'The two outer boxes stand in for a phone and a desktop window.',
        '`min(100% - 32px, 1000px)` leaves 16px on each side on small screens and stops at 1000px on large ones.',
        'The image is limited by its container, and `height: auto` keeps the proportions 2 to 1.',
        'No media query is involved.',
      ],
    },
    {
      title: 'Serving the right image',
      level: 'intermediate',
      language: 'html',
      filename: 'images.html',
      code: `<!-- Same picture in several sizes: the browser chooses -->
<img
  src="/img/lab-800.webp"
  srcset="/img/lab-400.webp 400w, /img/lab-800.webp 800w, /img/lab-1600.webp 1600w"
  sizes="(width >= 64rem) 33vw, (width >= 40rem) 50vw, 100vw"
  width="800" height="450" loading="lazy" decoding="async"
  alt="Students working in the computer lab"
/>

<!-- Different crops: you choose -->
<picture>
  <source media="(width < 40rem)" srcset="/img/campus-portrait.webp" width="600" height="800" />
  <img src="/img/campus-wide.webp" width="1600" height="600" alt="The campus in the evening" />
</picture>`,
      output: `Phone, 390px wide, 3x screen: needs 1170 pixels → lab-1600.webp
Laptop, 1280px wide, 1x screen: needs 422 pixels → lab-800.webp
Phone for the second picture: the portrait version`,
      steps: [
        '`srcset` with `w` tells the browser the real width of each file.',
        '`sizes` says how wide the image will be shown. The browser needs this before the CSS is loaded.',
        'Phone: 390 × 3 = 1170 pixels are needed, so the 1600 file is the smallest that is sufficient.',
        'Laptop: a third of 1280 is about 422 pixels, so the 800 file is enough.',
        'Browsers may choose differently, for example if a larger file is already in the cache.',
        '`<picture>` with `media` is for a different picture, such as a portrait crop.',
      ],
    },
    {
      title: 'A card that reacts to its place',
      level: 'advanced',
      language: 'html',
      filename: 'container-query.html',
      code: `<style>
  .slot { container-type: inline-size; }
  .side { width: 260px; }
  .main { width: 640px; }

  .card { display: grid; gap: 12px; }
  .card .photo { height: 80px; background: #c7d7fe; }
  .card .more { display: none; }

  @container (width > 400px) {
    .card { grid-template-columns: 160px 1fr; }
    .card .more { display: block; }
  }
</style>

<div class="slot side"><article class="card"><div class="photo"></div><div>CSS Course <p class="more">39 lessons with exercises</p></div></article></div>
<div class="slot main"><article class="card"><div class="photo"></div><div>CSS Course <p class="more">39 lessons with exercises</p></div></article></div>

<script>
  const report = (slot) => {
    const card = slot.querySelector('.card');
    const columns = getComputedStyle(card).gridTemplateColumns.split(' ').length;
    const details = getComputedStyle(card.querySelector('.more')).display !== 'none';
    console.log(slot.className, '| columns', columns, '| details', details);
  };
  document.querySelectorAll('.slot').forEach(report);

  const side = document.querySelector('.side');
  side.style.width = '500px';
  report(side);
</script>`,
      output: `slot side | columns 1 | details false
slot main | columns 2 | details true
slot side | columns 2 | details true`,
      steps: [
        'Both cards have the same HTML and CSS.',
        'In the sidebar there is room for one column only, and the details are hidden.',
        'In the main area the query is true, and the card shows two columns.',
        'When the sidebar grows to 500px, its card changes too, although the window stays the same.',
        'A media query could not do this, because it knows only the window.',
      ],
    },
  ],
  lineByLine: [
    { code: 'width: min(100% - 2rem, 70rem);', note: 'Outer spacing and maximum width in one line. Calculations are allowed inside `min()`.' },
    { code: 'sizes="(width >= 64rem) 33vw, 100vw"', note: 'The first true condition counts. The last entry has no condition.' },
    { code: 'container: card / inline-size;', note: 'Name and type. With a name, you can address a certain container.' },
    { code: 'loading="lazy"', note: 'Not for images that are visible at the start.' },
  ],
  realWorld: [
    'News sites show the same article card in lists, sidebars and as a large lead story, which is ideal for container queries.',
    'Image services create all sizes and formats from a single upload. In Angular, `NgOptimizedImage` writes `srcset` for you.',
    'Wide data tables get their own scroll area, or show each row as a small card on phones.',
  ],
  mistakes: [
    { mistake: 'Fixed widths in pixels.', fix: 'Use `max-width`, `fr`, percentages or `min()`.' },
    { mistake: 'Hiding content on phones.', fix: 'If it matters, phone users need it as well. If it does not, remove it everywhere.' },
    { mistake: 'Forgetting `sizes`.', fix: 'The browser assumes `100vw` and downloads images that are too large.' },
    { mistake: 'Testing only at 375 and 1440px.', fix: 'Drag the window slowly from 320px to wide and look for breaks in between.' },
    { mistake: 'Setting `container-type` on the card and querying it for the card itself.', fix: 'An element cannot respond to its own query. Put it on a wrapper.' },
  ],
  bestPractices: [
    'Let the content decide where the layout changes.',
    'Give images `width`, `height` and a suitable `srcset`.',
    'Use container queries for components and media queries for the page.',
    'Test with zoom, large text and long translations.',
    'Try real phones, including a cheap one.',
  ],
  interview: [
    { level: 'beginner', question: 'What is responsive web design?', answer: 'It is an approach in which one page adapts to different screen sizes, devices and settings. It uses flexible grids, flexible images, media queries and container queries. Users get the same content in a suitable arrangement, and there is only one version to maintain.' },
    { level: 'beginner', question: 'How do you make an image responsive?', answer: 'Set `max-width: 100%` and `height: auto` in CSS, so it never exceeds its container, and keep the `width` and `height` attributes to reserve space. Use `srcset` and `sizes` so that phones do not download huge files.' },
    { level: 'intermediate', question: 'What is the difference between srcset with sizes and the picture element?', answer: '`srcset` and `sizes` offer the same picture in several resolutions, and the browser chooses the best one. `<picture>` with `media` offers different pictures, such as another crop, and you decide. `<picture>` with `type` is used for formats such as AVIF with a fallback.' },
    { level: 'intermediate', question: 'What is a container query?', answer: 'It is a condition on the size of an ancestor element instead of the viewport. You mark the ancestor with `container-type: inline-size` and write `@container (width > 400px)`. Components then adapt to the place where they are used. Size queries have worked in all major browsers since February 2023.' },
    { level: 'advanced', question: 'What is intrinsic design, and how does it reduce breakpoints?', answer: 'You describe limits instead of fixed states: at least 16rem, at most equal shares, wrap when needed. With `minmax()`, `auto-fill`, `clamp()` and flex wrapping, the browser finds the result for each width. The layout also handles unusual sizes and longer content. Breakpoints remain for real changes of structure, such as moving the navigation.' },
    { level: 'scenario', question: 'A wide table with ten columns must be usable on a phone. Which options do you have?', answer: 'Keep the table and let only its wrapper scroll sideways, with a sticky first column and a focusable, labelled region. That preserves comparison between rows. If people look up single records, show each row as a card with labels. You can also let users choose columns or show the most important ones with a link to details. Choose according to the task and test it with users.' },
    { level: 'production', question: 'How do you make sure that a large site stays responsive over time?', answer: 'Build layouts from tested components that respond to their container. In CI, open key pages at 320, 768 and 1440px, check for sideways overflow and compare screenshots. Include long words, other languages and 200 percent text. Follow layout shift and image sizes in field data by device type, and set budgets. Add "works at 320px" to the definition of done.' },
  ],
  assignments: [
    { level: 'beginner', title: 'No fixed widths', task: 'Take a page built for 1200px and make it usable from 320px upwards.', expected: 'No sideways scrolling at any width.' },
    { level: 'intermediate', title: 'Image audit', task: 'For five images on a site, compare the downloaded and the needed size on a phone, and write better `srcset` and `sizes`.', expected: 'A table with the kilobytes saved.' },
    { level: 'advanced', title: 'Component in three places', task: 'Build a product card for a sidebar, a grid and a full-width area using container queries only.', expected: 'No media query is used in the component.' },
  ],
  quiz: [
    { question: 'Which unit of the page does a container query respond to?', options: ['The viewport', 'The screen', 'A marked ancestor element', 'The element itself'], answer: 2, explanation: 'It responds to the nearest suitable ancestor with a container-type.' },
    { question: 'What does the browser assume if "sizes" is missing with w descriptors?', options: ['50vw', '100vw', 'The CSS width', 'The smallest file'], answer: 1, explanation: 'It assumes the image fills the viewport and may download too much.' },
    { question: 'At which width must content reflow without two-directional scrolling under WCAG 1.4.10?', options: ['320px', '480px', '768px', '1024px'], answer: 0, explanation: 'It equals a 1280px window at 400 percent zoom.' },
  ],
  diagrams: [],
};
