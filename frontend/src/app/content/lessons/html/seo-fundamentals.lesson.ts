import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'html',
  topicId: 'seo-fundamentals',
  title: 'SEO Fundamentals',
  level: 'intermediate',
  minutes: 35,
  summary: 'How search engines find, understand and rank pages, and the parts a developer controls: crawlable links, rendering, structured data and speed.',

  definition: [
    'Search engine optimisation (SEO) is the work of helping search engines find, understand and show your pages to people who are looking for that content.',
    'Technical SEO is the developer\'s share: pages that can be reached, read and loaded quickly, with clear structure and one address per piece of content.',
  ],
  why: [
    'Search is how many people discover a site. A useful page that cannot be crawled might as well not exist.',
    'Most technical SEO is simply good engineering. Real links, meaningful headings, fast pages and text in the HTML also help people and assistive technology.',
  ],
  internals: [
    'A search engine works in stages. Crawling: a bot requests known URLs and collects the links it finds. Indexing: the engine analyses the content, groups duplicates and stores the result. Ranking: for each search it orders the indexed pages by many signals. A page can fail at any stage.',
    'Google also renders pages with a recent version of Chromium, but rendering happens after the first crawl and may be delayed. Several other bots run little or no JavaScript. Content that is in the HTML response is the most reliable.',
    'Structured data describes the page in a fixed vocabulary from schema.org, normally as JSON-LD in a script element. It makes pages eligible for richer results but does not guarantee them.',
    'Core Web Vitals measure real visits: Largest Contentful Paint for loading (good is 2.5 seconds or less), Interaction to Next Paint for responsiveness (200 milliseconds or less) and Cumulative Layout Shift for stability (0.1 or less), each at the 75th percentile. They are one signal, and relevance matters more.',
  ],
  syntax: [
    {
      title: 'A well-described article page',
      level: 'beginner',
      language: 'html',
      code: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>CSS Grid in 20 Minutes · TUC Academy</title>
    <meta name="description" content="Learn rows, columns and areas by building a photo gallery." />
    <link rel="canonical" href="https://academy.example.com/guides/css-grid" />
    <script type="application/ld+json">
      {
        "@context": "https://schema.org",
        "@type": "Article",
        "headline": "CSS Grid in 20 Minutes",
        "author": { "@type": "Person", "name": "Asha Patil" },
        "datePublished": "2026-11-02"
      }
    </script>
  </head>
  <body>
    <main>
      <h1>CSS Grid in 20 Minutes</h1>
      <p>Grid places items in rows and columns.</p>
      <a href="/guides/flexbox">Next: Flexbox basics</a>
    </main>
  </body>
</html>`,
    },
  ],
  examples: [
    {
      title: 'Links that crawlers can follow',
      level: 'beginner',
      language: 'html',
      filename: 'links.html',
      code: `<!-- Can be followed -->
<a href="/courses/html">HTML course</a>

<!-- Cannot be followed: no address in the markup -->
<span onclick="location.href='/courses/css'">CSS course</span>
<a onclick="openCourse('js')">JavaScript course</a>

<!-- Found, but the crawler is asked not to pass on a recommendation -->
<a href="https://sponsor.example.com/" rel="sponsored">Our sponsor</a>`,
      output: `Discovered from this page: /courses/html and https://sponsor.example.com/
Not discovered:            the CSS and JavaScript courses`,
      steps: [
        'Crawlers collect addresses from the `href` of `<a>` elements.',
        'They do not click, so a page reached only through a click handler stays unknown unless it is listed elsewhere.',
        'The link text "HTML course" also describes the target page.',
        '`rel="sponsored"` labels paid links, and `rel="ugc"` is meant for links in user comments.',
      ],
    },
    {
      title: 'Building a sitemap',
      level: 'intermediate',
      language: 'javascript',
      filename: 'sitemap.mjs',
      code: `const pages = [
  { path: '/', updated: '2026-12-01' },
  { path: '/courses/html', updated: '2026-11-20' },
  { path: '/search?q=css&sort=new', updated: '2026-12-01', index: false },
  { path: '/courses/r&d-basics', updated: '2026-10-05' },
];

const xml = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

const sitemap = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...pages
    .filter((page) => page.index !== false)
    .map((page) => {
      const url = xml(new URL(page.path, 'https://academy.example.com').href);
      return '  <url><loc>' + url + '</loc><lastmod>' + page.updated + '</lastmod></url>';
    }),
  '</urlset>',
].join('\\n');

console.log(sitemap);`,
      output: `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>https://academy.example.com/</loc><lastmod>2026-12-01</lastmod></url>
  <url><loc>https://academy.example.com/courses/html</loc><lastmod>2026-11-20</lastmod></url>
  <url><loc>https://academy.example.com/courses/r&amp;d-basics</loc><lastmod>2026-10-05</lastmod></url>
</urlset>`,
      runnable: true,
      steps: [
        'Only pages that should appear in search belong in the sitemap, so the search page is removed.',
        'Addresses must be absolute, and `&` must be escaped because the file is XML.',
        '`lastmod` should be the real date of the last meaningful change. If it changes on every build, search engines learn to ignore it.',
        'A sitemap helps discovery but does not replace links between pages. One file may list up to 50,000 URLs.',
      ],
    },
    {
      title: 'Checking what a crawler receives',
      level: 'advanced',
      language: 'javascript',
      filename: 'crawl-check.mjs',
      code: `import { createServer } from 'node:http';

const article = '<title>SQL Joins</title><h1>SQL Joins</h1><p>An INNER JOIN keeps matching rows.</p>';
const server = createServer((req, res) => {
  const pages = {
    '/prerendered': [200, article],
    '/client-only': [200, '<title>App</title><app-root></app-root><script src="/main.js"></script>'],
    '/old': [302, ''],
    '/missing': [200, '<title>App</title><h1>Sorry, this page was not found</h1>'],
  };
  const [status, body] = pages[req.url];
  res.writeHead(status, { 'Content-Type': 'text/html', ...(status === 302 && { Location: '/prerendered' }) });
  res.end(body);
});

async function audit(url) {
  const response = await fetch(url, { redirect: 'manual' });
  const html = await response.text();
  const text = html.replace(/<(script|title)[\\s\\S]*?<\\/\\1>/g, '').replace(/<[^>]+>/g, ' ').trim();
  const problems = [];
  if (response.status === 302) problems.push('temporary redirect, use 301 or 308 if permanent');
  if (response.status === 200 && text.length < 20) problems.push('no readable text without JavaScript');
  if (response.status === 200 && /not found/i.test(text)) problems.push('soft 404, return status 404');
  return response.status + ' ' + (problems.join('; ') || 'ok');
}

server.listen(0, async () => {
  const base = 'http://localhost:' + server.address().port;
  for (const path of ['/prerendered', '/client-only', '/old', '/missing']) {
    console.log(path.padEnd(13), await audit(base + path));
  }
  server.close();
});`,
      output: `/prerendered  200 ok
/client-only  200 no readable text without JavaScript
/old          302 temporary redirect, use 301 or 308 if permanent
/missing      200 soft 404, return status 404`,
      runnable: true,
      steps: [
        'The script reads pages as a simple crawler would, without running JavaScript.',
        'The client-only page has no readable text, so bots that cannot render will index an empty page.',
        '`redirect: "manual"` lets the script see the redirect status instead of following it.',
        'A "not found" page with status 200 is a soft 404. The engine may waste time crawling such pages or index them.',
      ],
    },
  ],
  lineByLine: [
    { code: '<script type="application/ld+json">', note: 'Data only; it never runs as code. It must match what users see on the page.' },
    { code: '"datePublished": "2026-11-02"', note: 'Use ISO 8601 dates.' },
    { code: '<link rel="canonical" …>', note: 'Names the preferred address when the same content has several.' },
    { code: '<a href="/guides/flexbox">', note: 'Internal links help engines discover pages and understand how they relate.' },
  ],
  realWorld: [
    'This platform prerenders every public route, so lessons are complete HTML before any script runs.',
    'Online shops with filters can create millions of URL combinations. They let crawlers reach a few useful ones and block or canonicalise the rest.',
    'Search Console reports which pages are indexed, the reason others are not, and how real users experience the Core Web Vitals.',
  ],
  mistakes: [
    { mistake: 'Returning status 200 for pages that do not exist.', fix: 'Return 404, or 410 if the page is gone for good.' },
    { mistake: 'Blocking CSS and JavaScript files in `robots.txt`.', fix: 'Allow them. The engine needs them to render the page.' },
    { mistake: 'Adding structured data for content users cannot see.', fix: 'Describe only visible content. Anything else breaks the guidelines and can lead to penalties.' },
    { mistake: 'Repeating keywords unnaturally.', fix: 'Write for readers. Keyword stuffing hurts more than it helps.' },
    { mistake: 'Launching a redesign without redirects.', fix: 'Redirect every changed address permanently to its closest replacement.' },
  ],
  bestPractices: [
    'Keep important text and links in the server response.',
    'Use short, readable, stable URLs.',
    'Give each page one purpose and one canonical address.',
    'Link related pages with descriptive text.',
    'Measure with field data from real users, not only with a Lighthouse score.',
  ],
  interview: [
    { level: 'beginner', question: 'What is SEO and what can a developer influence?', answer: 'SEO helps search engines find, understand and show pages. Developers control the technical part: crawlable links, correct status codes, content in the HTML, titles and headings, structured data, mobile layout and speed. The quality and relevance of the content still matter most.' },
    { level: 'beginner', question: 'What is the difference between crawling and indexing?', answer: 'Crawling is downloading a page and collecting its links. Indexing is analysing that page and storing it so it can appear in results. A page can be crawled but not indexed, for example because it is a duplicate, has a `noindex` tag or offers too little content.' },
    { level: 'intermediate', question: 'What is structured data?', answer: 'It is machine-readable information about a page, using the schema.org vocabulary and usually written as JSON-LD. It can describe an article, product, course or event. It makes the page eligible for richer results such as ratings or prices. It must match the visible content and does not guarantee a special result.' },
    { level: 'intermediate', question: 'What are the Core Web Vitals?', answer: 'Largest Contentful Paint measures loading, with 2.5 seconds or less considered good. Interaction to Next Paint measures responsiveness, with 200 ms or less. Cumulative Layout Shift measures visual stability, with 0.1 or less. Google assesses them at the 75th percentile of real visits. INP replaced First Input Delay in March 2024.' },
    { level: 'advanced', question: 'How does client-side rendering affect SEO?', answer: 'The first response contains little content, so engines must run JavaScript to see it. Google can, but rendering may be delayed and fails if scripts are blocked or throw errors. Many other crawlers and link preview bots do not render at all. Server rendering or prerendering fixes this. Also give each view a real URL, use `<a href>` links and return correct status codes.' },
    { level: 'scenario', question: 'Organic traffic dropped 40 percent a week after a release. How do you investigate?', answer: 'Check the release for technical causes first: a `noindex` tag, changes to `robots.txt`, wrong canonicals, missing redirects, changed status codes or content that now needs JavaScript. Compare old and new HTML for the pages that lost most. In Search Console, see whether impressions or clicks fell and whether pages left the index. Also consider seasonality, tracking errors and ranking updates on the same date.' },
    { level: 'production', question: 'How would you plan SEO for a site with a million product pages?', answer: 'Make sure crawlers spend their time on valuable pages: control filter combinations, avoid duplicate addresses and return 404 or 410 for removed products. Split sitemaps by type with accurate `lastmod` values. Cache server-rendered HTML at the CDN so responses are fast. Generate metadata and structured data from the product data, with tests. Study server logs to see what bots really request, and monitor index coverage by template.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Read a result page', task: 'Search for a topic you know. For the top three results, compare title, description and headings.', expected: 'Notes on what each result promises and whether the page delivers it.' },
    { level: 'intermediate', title: 'Add structured data', task: 'Write JSON-LD for a course page and validate it with the Rich Results Test or the schema.org validator.', expected: 'No errors, and every property is visible on the page.' },
    { level: 'advanced', title: 'Mini crawler', task: 'Extend the crawl check to start at one page and follow internal links, up to 50 pages.', expected: 'A report of broken links, redirects, soft 404s and pages without a unique title.' },
  ],
  quiz: [
    { question: 'Which element does a crawler use to discover new pages?', options: ['<button onclick>', '<a href>', '<div data-url>', '<span role="link">'], answer: 1, explanation: 'Crawlers read addresses from the href of anchors and do not trigger click handlers.' },
    { question: 'A deleted product page shows "Not found" but returns 200. What is this called?', options: ['Canonical error', 'Soft 404', 'Redirect loop', 'Orphan page'], answer: 1, explanation: 'The text says not found while the status says success. Return 404 or 410.' },
    { question: 'Which metric replaced First Input Delay?', options: ['Time to First Byte', 'Speed Index', 'Interaction to Next Paint', 'Total Blocking Time'], answer: 2, explanation: 'INP considers all interactions during a visit instead of only the delay of the first one.' },
  ],
  diagrams: [],
};
