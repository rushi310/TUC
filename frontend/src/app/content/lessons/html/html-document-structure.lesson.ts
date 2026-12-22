import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'html',
  topicId: 'html-document-structure',
  title: 'HTML Document Structure',
  level: 'beginner',
  minutes: 25,
  summary: 'The fixed skeleton of every HTML page: doctype, html, head and body, and why lang, charset and viewport belong in every document.',

  definition: [
    'Every HTML document has the same skeleton: a doctype, one `<html>` root element, a `<head>` with information about the page, and a `<body>` with the content people see.',
    'The head holds metadata: title, character encoding, viewport settings, stylesheets and scripts. Apart from the title on the tab, nothing in it is displayed directly.',
  ],
  why: [
    'A browser needs some facts before it can show text correctly. Which characters do these bytes represent? How wide should the page be on a phone? Which language is it in? The skeleton gives those answers first.',
    'Getting the skeleton wrong causes odd problems: `â‚¹` instead of `₹`, desktop-sized pages shrunk on phones, or a screen reader reading Hindi with English pronunciation.',
  ],
  internals: [
    'The doctype is not an element. It selects the rendering mode. With `<!doctype html>` the browser uses standards mode. Without it the browser uses quirks mode, which copies old behaviour, for example including padding in element widths in some cases.',
    'The parser must know the encoding before it can turn bytes into characters. It checks the HTTP `Content-Type` header, then looks for `<meta charset>` in the first 1024 bytes. That is why the charset line goes at the top of the head.',
    'Phones lay out pages without viewport settings on a virtual canvas about 980 pixels wide and then zoom out. `width=device-width` makes the layout width equal to the screen width, so media queries work as expected.',
    'The parser repairs incomplete documents. If you leave out `<head>` or `<body>`, it creates them. This is why broken pages often look fine, and why a validator finds problems your eyes do not.',
  ],
  syntax: [
    {
      title: 'The standard skeleton',
      level: 'beginner',
      language: 'html',
      filename: 'index.html',
      code: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Page title · Site name</title>
    <link rel="stylesheet" href="/styles.css" />
    <script src="/app.js" defer></script>
  </head>
  <body>
    <!-- visible content -->
  </body>
</html>`,
    },
  ],
  examples: [
    {
      title: 'A correct page in two languages',
      level: 'beginner',
      language: 'html',
      filename: 'greeting.html',
      code: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Welcome · TUC Academy</title>
  </head>
  <body>
    <h1>Welcome</h1>
    <p>Course fee: ₹4,999</p>
    <p lang="hi">आपका स्वागत है</p>
  </body>
</html>`,
      output: `Welcome
Course fee: ₹4,999
आपका स्वागत है`,
      steps: [
        'The parser reads `charset="utf-8"` within the first 1024 bytes and decodes the rest of the file with it.',
        'UTF-8 covers every script, so the rupee sign and Devanagari text display correctly.',
        'The page is in English, but `lang="hi"` on one paragraph lets a screen reader switch to a Hindi voice for it.',
      ],
    },
    {
      title: 'What the wrong encoding does to text',
      level: 'intermediate',
      language: 'javascript',
      filename: 'encoding.mjs',
      code: `const bytes = new TextEncoder().encode('Fee: ₹500'); // UTF-8 bytes, as saved on disk

console.log('bytes :', bytes.length);
console.log('utf-8 :', new TextDecoder('utf-8').decode(bytes));
console.log('cp1252:', new TextDecoder('windows-1252').decode(bytes));`,
      output: `bytes : 11
utf-8 : Fee: ₹500
cp1252: Fee: â‚¹500`,
      runnable: true,
      steps: [
        'The text has 9 characters but 11 bytes, because `₹` takes three bytes in UTF-8.',
        'Decoding with the right encoding gives the original text back.',
        'Decoding the same bytes as Windows-1252 turns those three bytes into three wrong characters. This is exactly what users see when the charset is missing or wrong.',
      ],
    },
    {
      title: 'A production head for a fast, installable page',
      level: 'advanced',
      language: 'html',
      filename: 'index.html',
      code: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Spring Boot Course · TUC Academy</title>
    <meta name="description" content="Learn Spring Boot by building a student management API." />
    <link rel="canonical" href="https://academy.example.com/courses/spring-boot" />

    <link rel="preload" href="/fonts/inter.woff2" as="font" type="font/woff2" crossorigin />
    <link rel="stylesheet" href="/assets/app.3f9c1a.css" />
    <script type="module" src="/assets/app.8d21e0.js"></script>

    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <link rel="manifest" href="/site.webmanifest" />
  </head>
  <body>
    <h1>Spring Boot Course</h1>
  </body>
</html>`,
      output: `Tab title: Spring Boot Course · TUC Academy
Network order: HTML → CSS, font and script in parallel → icon and manifest later`,
      steps: [
        'Charset and viewport come first because they affect how everything after them is read.',
        'The font is preloaded so it arrives early. `crossorigin` is required even on the same site, because fonts are fetched in CORS mode.',
        'The file names contain a content hash, so they can be cached for a year. A new build produces new names.',
        'A module script is deferred automatically: it downloads in parallel and runs after the document is parsed.',
      ],
    },
  ],
  lineByLine: [
    { code: '<meta charset="utf-8" />', note: 'Put it first in the head. The browser only searches the first 1024 bytes for it.' },
    { code: '<meta name="viewport" content="width=device-width, initial-scale=1" />', note: 'Uses the real screen width on phones. Do not add `user-scalable=no`; people need to zoom.' },
    { code: '<html lang="en">', note: 'Sets the default language. Any element inside can override it with its own `lang`.' },
    { code: '<script src="/app.js" defer>', note: 'Downloads alongside parsing and runs when the document is complete.' },
  ],
  realWorld: [
    'In an Angular project you write this skeleton once, in `src/index.html`. The build adds the stylesheet and script tags, and the `Title` and `Meta` services update the head as the user navigates.',
    'Spring Boot with Thymeleaf usually keeps the head in a shared fragment, so charset and viewport cannot be forgotten on one page.',
    'Text that was double-encoded in a database migration shows the same broken characters. Then the HTML is correct and the stored data needs repair.',
  ],
  mistakes: [
    { mistake: 'Leaving out the doctype.', fix: 'Start the file with `<!doctype html>`. Check with `document.compatMode`, which returns `CSS1Compat` in standards mode.' },
    { mistake: 'Putting a long script or comment before the charset.', fix: 'Make `<meta charset="utf-8">` the first element in the head.' },
    { mistake: 'Disabling zoom with `maximum-scale=1` or `user-scalable=no`.', fix: 'Remove it. It blocks people with low vision and fails WCAG 1.4.4.' },
    { mistake: 'Copying `lang="en"` onto pages in another language.', fix: 'Set the actual language, for example `lang="mr"` for Marathi.' },
    { mistake: 'Putting visible elements such as `<div>` inside `<head>`.', fix: 'The parser closes the head there, and any metadata after it lands in the body.' },
  ],
  bestPractices: [
    'Order the head: charset, viewport, title, metadata, styles, scripts.',
    'Give every page a unique title with the specific part first.',
    'Save every file as UTF-8 and send `charset=utf-8` in the HTTP header too.',
    'Run new templates through the W3C validator once; fix the template rather than each page.',
  ],
  interview: [
    { level: 'beginner', question: 'What does <!doctype html> do?', answer: 'It tells the browser to render the page in standards mode. It is an instruction to the parser, not an HTML element. Without it, the browser uses quirks mode and imitates layout behaviour of very old browsers, which makes CSS behave unexpectedly.' },
    { level: 'beginner', question: 'What is the difference between head and body?', answer: 'The head contains information about the document: title, encoding, description, stylesheets and scripts. The body contains the content users see and interact with. A document has exactly one of each.' },
    { level: 'intermediate', question: 'Why must the charset declaration be near the top of the document?', answer: 'The browser receives bytes and must choose an encoding to read them as text. If the HTTP header does not name one, it scans only the first 1024 bytes for `<meta charset>`. Placed later, it may be missed or force a restart of parsing, and non-ASCII characters can appear garbled.' },
    { level: 'intermediate', question: 'What does the viewport meta tag change on a phone?', answer: 'Without it, mobile browsers lay out the page about 980 CSS pixels wide and shrink it, so text is tiny and mobile media queries do not match. `width=device-width` makes the layout viewport equal to the device width, and `initial-scale=1` sets the starting zoom.' },
    { level: 'advanced', question: 'What is quirks mode and how would you detect it?', answer: 'Quirks mode is a compatibility mode triggered by a missing or very old doctype. The browser reproduces historical behaviour such as different percentage-height and table font rules. Check `document.compatMode`: `BackCompat` means quirks mode and `CSS1Compat` means standards mode. Output before the doctype is not always harmless either, so a template that omits or damages it is the usual cause.' },
    { level: 'scenario', question: 'Customer names with accents show as "JosÃ©" on one page only. How do you find the cause?', answer: 'That pattern is UTF-8 read as a single-byte encoding. Compare the raw bytes in the Network response: if `é` is two bytes (C3 A9), the data is fine and that page is missing its charset declaration or its HTTP header names the wrong one. If it is four bytes, the text was encoded twice, so look at the database connection encoding or an import job, and repair the stored rows.' },
    { level: 'production', question: 'How do you stop a shared page head from slowing down or breaking every page?', answer: 'Treat it as a reviewed, shared template. Keep charset, viewport and title first, load only critical CSS there, and defer or module-load scripts so they do not block parsing. Limit third-party tags, since each adds connections and can fail. Verify in CI that generated pages contain exactly one title, charset, canonical link and language, because one mistake here affects the whole site.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Write the skeleton from memory', task: 'Type a complete HTML skeleton without copying, then check it in the W3C validator.', expected: 'The validator reports no errors or warnings.' },
    { level: 'intermediate', title: 'Break and fix the encoding', task: 'Create a page with ₹ and é, change the charset to `windows-1252`, reload and record the result. Then restore UTF-8.', expected: 'Screenshots of both versions with a two-sentence explanation of the byte decoding.' },
    { level: 'advanced', title: 'Audit three heads', task: 'Inspect the head of three public sites. Note the order of tags, render-blocking resources and missing metadata.', expected: 'A comparison table and one concrete improvement for each site.' },
  ],
  quiz: [
    { question: 'How far into the document does the browser look for <meta charset>?', options: ['Only the first line', 'The first 1024 bytes', 'The entire head', 'The entire document'], answer: 1, explanation: 'The encoding pre-scan covers the first 1024 bytes, so the tag belongs at the top of the head.' },
    { question: 'What does document.compatMode === "BackCompat" mean?', options: ['The page is cached', 'The browser is out of date', 'The page is in quirks mode', 'JavaScript is disabled'], answer: 2, explanation: 'BackCompat is quirks mode, usually caused by a missing doctype.' },
    { question: 'Which viewport setting harms accessibility?', options: ['width=device-width', 'initial-scale=1', 'user-scalable=no', 'None of them'], answer: 2, explanation: 'It asks the browser to block zooming, which people with low vision rely on.' },
  ],
  diagrams: ['html-dom-tree'],
};
