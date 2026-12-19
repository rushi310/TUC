import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'html',
  topicId: 'meta-tags',
  title: 'Meta Tags',
  level: 'intermediate',
  minutes: 30,
  summary: 'The information in the head that controls search snippets, link previews, indexing and browser behaviour, and which old tags to ignore.',

  definition: [
    'A `<meta>` element holds information about the page for machines: browsers, search engines and social networks. It lives in the `<head>` and shows nothing on the page.',
    'Most use a `name` and `content` pair. Open Graph tags use `property`. Others replace an HTTP header with `http-equiv`, and one declares the character set.',
  ],
  why: [
    'When somebody shares your link in WhatsApp or LinkedIn, the preview comes from these tags. Without them, the preview may show a random image or no text at all.',
    'They also decide whether a page appears in search results, how it looks on a phone, and which of several similar addresses counts as the original.',
  ],
  internals: [
    'Link preview services download the HTML and read the tags. Most do not run JavaScript. If a single-page app adds tags only in the browser, the preview service never sees them, so they must be in the HTML from the server.',
    'Previews are cached, often for days. After changing a tag, use the network\'s own debugging tool to request a fresh copy.',
    'Search engines treat the description as a suggestion. They may show other text from the page if it fits the search better. The description is not a ranking factor, but a good one attracts clicks.',
    '`robots` with `noindex` works only if the crawler can read the page. If `robots.txt` blocks the URL, the crawler never sees the tag, and the address can still appear in results without a description.',
    'A canonical link is a `<link>` element, not a `<meta>`. It names the preferred address among duplicates. It is a strong hint, not a command.',
  ],
  syntax: [
    {
      title: 'Useful metadata',
      level: 'beginner',
      language: 'html',
      code: `<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Spring Boot Course · TUC Academy</title>
<meta name="description" content="Build and deploy a student management API in six weeks." />
<link rel="canonical" href="https://academy.example.com/courses/spring-boot" />

<meta property="og:type" content="website" />
<meta property="og:title" content="Spring Boot Course" />
<meta property="og:description" content="Build and deploy a student management API." />
<meta property="og:url" content="https://academy.example.com/courses/spring-boot" />
<meta property="og:image" content="https://academy.example.com/og/spring-boot.png" />
<meta name="twitter:card" content="summary_large_image" />

<meta name="theme-color" content="#0b0d12" media="(prefers-color-scheme: dark)" />
<meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)" />`,
    },
  ],
  examples: [
    {
      title: 'Title and description for a search result',
      level: 'beginner',
      language: 'html',
      filename: 'course.html',
      code: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Learn SQL Joins with Examples · TUC Academy</title>
    <meta name="description"
          content="See how INNER, LEFT and FULL joins work, with diagrams, runnable queries and 10 practice questions." />
  </head>
  <body>
    <h1>SQL Joins</h1>
  </body>
</html>`,
      output: `Possible search result:
Learn SQL Joins with Examples · TUC Academy
See how INNER, LEFT and FULL joins work, with diagrams, runnable queries and 10 practice questions.`,
      steps: [
        'The title starts with the specific subject and ends with the site name, because long titles are cut off at the end.',
        'The description says what the reader will get. Around 150 characters are normally visible.',
        'The title and the `<h1>` may differ. The title must make sense without the page around it.',
        'The search engine decides what to show, so this is the likely result and not a guarantee.',
      ],
    },
    {
      title: 'Generating safe tags on the server',
      level: 'intermediate',
      language: 'javascript',
      filename: 'meta.mjs',
      code: `const escapeHtml = (text) =>
  text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function shorten(text, max) {
  if (text.length <= max) return text;
  return text.slice(0, text.lastIndexOf(' ', max - 1)) + '…';
}

function metaTags({ title, summary, path, image }) {
  const url = new URL(path, 'https://academy.example.com').href;
  const description = escapeHtml(shorten(summary, 60));
  return [
    '<title>' + escapeHtml(title) + ' · TUC Academy</title>',
    '<meta name="description" content="' + description + '" />',
    '<link rel="canonical" href="' + escapeHtml(url) + '" />',
    '<meta property="og:image" content="' + escapeHtml(new URL(image, url).href) + '" />',
  ].join('\\n');
}

console.log(metaTags({
  title: 'Generics: <T> explained',
  summary: 'Why "any" hides bugs and how generics keep your functions flexible and safe.',
  path: '/courses/generics',
  image: '/og/generics.png',
}));`,
      output: `<title>Generics: &lt;T&gt; explained · TUC Academy</title>
<meta name="description" content="Why &quot;any&quot; hides bugs and how generics keep your functions…" />
<link rel="canonical" href="https://academy.example.com/courses/generics" />
<meta property="og:image" content="https://academy.example.com/og/generics.png" />`,
      runnable: true,
      steps: [
        'The summary is shortened at a word boundary, before escaping. Cutting afterwards could split `&quot;` in half.',
        'Escaping turns quotes into entities, so text from a database cannot end the attribute and add its own markup.',
        '`new URL` creates absolute addresses, which Open Graph images and canonical links should use.',
        'Angular does the same work through the `Title` and `Meta` services during server rendering.',
      ],
    },
    {
      title: 'Controlling indexing by page type',
      level: 'advanced',
      language: 'javascript',
      filename: 'robots.mjs',
      code: `// Decide on indexing in one place and send it as a header, which also works for PDFs.
function robotsFor({ host, path, query }) {
  if (host !== 'academy.example.com') return 'noindex, nofollow'; // staging, previews
  if (path.startsWith('/account')) return 'noindex';
  if (path === '/search') return 'noindex, follow'; // endless combinations, useful links
  if ('sort' in query) return 'noindex, follow';
  return 'index, follow, max-image-preview:large';
}

const requests = [
  { host: 'academy.example.com', path: '/courses/html', query: {} },
  { host: 'academy.example.com', path: '/courses', query: { sort: 'price' } },
  { host: 'academy.example.com', path: '/account/orders', query: {} },
  { host: 'staging.example.com', path: '/courses/html', query: {} },
];
for (const r of requests) console.log(r.host + r.path, '→ X-Robots-Tag:', robotsFor(r));`,
      output: `academy.example.com/courses/html → X-Robots-Tag: index, follow, max-image-preview:large
academy.example.com/courses → X-Robots-Tag: noindex, follow
academy.example.com/account/orders → X-Robots-Tag: noindex
staging.example.com/courses/html → X-Robots-Tag: noindex, nofollow`,
      runnable: true,
      steps: [
        'The `X-Robots-Tag` header accepts the same values as the `robots` meta tag.',
        'The host check comes first, so a staging copy can never compete with the real site.',
        'Pages for logged-in users are kept out of search, but `noindex` is not access control. Authentication still has to protect them.',
        'For sorted lists, a canonical link to the unsorted page is an alternative. Choose one approach, because combining them sends mixed signals.',
      ],
    },
  ],
  lineByLine: [
    { code: '<meta property="og:image" content="https://…" />', note: 'Must be an absolute URL. 1200 × 630 pixels works in most networks.' },
    { code: '<meta name="twitter:card" content="summary_large_image" />', note: 'Chooses the large layout on X. Title and image fall back to the Open Graph values.' },
    { code: '<link rel="canonical" href="…" />', note: 'On the preferred page it should point to itself.' },
    { code: '<meta name="robots" content="noindex" />', note: 'Keeps a page out of search results, provided crawlers may fetch it.' },
  ],
  realWorld: [
    'Content sites generate a preview image for each article, containing its title, as part of the build.',
    'A frequent incident is a staging `noindex` that reaches production. Traffic falls slowly over days, so an automated check on the live home page is worthwhile.',
    'Security settings such as `Content-Security-Policy` can be given with `http-equiv`, but HTTP headers are better. Some directives, including `frame-ancestors`, are ignored in a meta tag.',
  ],
  mistakes: [
    { mistake: 'Using the same title and description on every page.', fix: 'Generate them from each page\'s own content.' },
    { mistake: 'Using a relative address for `og:image`.', fix: 'Use a complete `https://` URL.' },
    { mistake: 'Blocking a page in `robots.txt` and adding `noindex`.', fix: 'Allow crawling, so the `noindex` can be read.' },
    { mistake: 'Spending time on `<meta name="keywords">`.', fix: 'Google has ignored it for many years. Leave it out.' },
    { mistake: 'Adding Open Graph tags only with client-side JavaScript.', fix: 'Render them on the server or at build time.' },
  ],
  bestPractices: [
    'Write the title first and treat it like a headline.',
    'Keep metadata next to the content it describes, not in a separate list.',
    'Check previews with the official debugging tools before a campaign.',
    'Add a test that checks title, description and canonical on important pages.',
    'Never put private information in metadata. Everyone can read it.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a meta tag?', answer: 'It is an element in the `<head>` that gives machines information about the page, such as the character set, viewport settings, description and social preview data. It is not displayed on the page. The title is a separate element.' },
    { level: 'beginner', question: 'What is the meta description used for?', answer: 'Search engines often show it under the title in results, so it works like a short advertisement for the page. It does not improve the ranking directly. The engine may display other text from the page when that suits the search better.' },
    { level: 'intermediate', question: 'What are Open Graph tags?', answer: 'They are `<meta property="og:…">` tags that describe how a link should look when shared, mainly title, description, image and URL. Facebook created the format, and WhatsApp, LinkedIn, Slack and others use it. X uses its own `twitter:card` tag and falls back to Open Graph for the rest.' },
    { level: 'intermediate', question: 'What is the difference between robots.txt and a noindex tag?', answer: '`robots.txt` tells crawlers which URLs not to fetch. `noindex` tells them not to show a page in results, and they must fetch the page to see it. A URL blocked by `robots.txt` can still be listed if other sites link to it. To remove a page from results, allow crawling and use `noindex`.' },
    { level: 'advanced', question: 'When do you use a canonical link instead of a redirect?', answer: 'Use a redirect when the old address should no longer be used, because it moves users and search engines. Use a canonical link when several addresses must keep working with nearly the same content, such as tracking parameters, print views or syndicated articles. A canonical is a hint that a search engine may ignore, while a redirect always applies.' },
    { level: 'scenario', question: 'Your Angular app shows the right title in the browser, but WhatsApp previews show only the site name. Why?', answer: 'The app sets its tags in the browser, and the preview service reads only the HTML from the server without running JavaScript. Confirm it by fetching the page with curl. Enable server rendering or prerendering for public routes, and set tags through `Title` and `Meta` so they are present in the response. Then refresh the cached preview with the network\'s tool.' },
    { level: 'production', question: 'How would you prevent metadata mistakes on a site with thousands of pages?', answer: 'Build tags in one function from typed content, with escaping, length limits and defaults. Test each template for exactly one title, description, canonical and valid image. Crawl the staging build in CI to find duplicates, missing tags and unexpected `noindex`. After release, monitor indexing in Search Console and alert if an important page returns a noindex header.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Describe three pages', task: 'Write titles and descriptions for the home, course and contact pages of a small institute.', expected: 'All are unique, specific and short enough to be shown in full.' },
    { level: 'intermediate', title: 'Design a preview', task: 'Add Open Graph tags and an image to a page you have published, and check it with a preview debugger.', expected: 'The preview shows the right title, text and uncropped image.' },
    { level: 'advanced', title: 'Metadata checker', task: 'Write a Node.js script that fetches a list of URLs and reports missing or duplicate titles, descriptions and canonicals.', expected: 'The script exits with an error code when it finds a problem, so it can run in CI.' },
  ],
  quiz: [
    { question: 'Why might a page blocked in robots.txt still appear in search results?', options: ['robots.txt is only for images', 'Crawlers know the URL from links but cannot read a noindex', 'It was cached by the browser', 'robots.txt expires'], answer: 1, explanation: 'Blocking a fetch does not remove the address. noindex does, but only if the page may be fetched.' },
    { question: 'Which tag sets the image in a shared link preview?', options: ['<meta name="image">', '<link rel="icon">', '<meta property="og:image">', '<meta name="thumbnail">'], answer: 2, explanation: 'og:image is the Open Graph property that most networks read.' },
    { question: 'Which of these has no effect on Google today?', options: ['title', 'meta keywords', 'canonical link', 'robots noindex'], answer: 1, explanation: 'The keywords tag was widely abused and has been ignored for many years.' },
  ],
  diagrams: [],
};
