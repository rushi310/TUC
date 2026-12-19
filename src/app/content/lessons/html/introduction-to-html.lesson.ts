import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'html',
  topicId: 'introduction-to-html',
  title: 'Introduction to HTML',
  level: 'beginner',
  minutes: 25,
  summary: 'What HTML is, how it works with CSS and JavaScript, and what a browser does between you pressing Enter and the page appearing.',

  definition: [
    'HTML (HyperText Markup Language) is the language that describes the content and structure of a web page. You mark up text with elements such as `<h1>`, `<p>` and `<a>`, and the browser turns that markup into a page.',
    'HTML is a markup language, not a programming language: it has no variables, conditions or loops. It says what each piece of content is. The rules are maintained as a single continuously updated document, the HTML Living Standard.',
  ],
  why: [
    'Plain text has no structure. A browser could not tell which line is a heading, which words are a link or where a form field belongs. HTML adds that information in a form every browser, search engine and screen reader understands.',
    'Every web framework ends here. Angular templates, Thymeleaf pages and server responses all finish as HTML in the browser, so knowing HTML makes every one of those tools easier to debug.',
  ],
  internals: [
    'When you open a URL, the browser finds the server address with DNS, opens a secure connection and sends an HTTP GET request. The server replies with a status code, headers and a body. The header `Content-Type: text/html` tells the browser to treat the body as HTML.',
    'The HTML parser reads the body as a stream and builds the DOM, a tree of objects that represents the page. It does not wait for the whole file. When it finds a stylesheet, script or image, it requests that file as well.',
    'CSS is parsed into its own structure and combined with the DOM to work out the size, position and colour of everything on screen. JavaScript can then read and change the DOM, and the browser updates the display.',
    'The three languages have separate jobs: HTML is structure and meaning, CSS is presentation, JavaScript is behaviour. A page with only HTML still works; a page with only CSS or JavaScript has nothing to show.',
  ],
  syntax: [
    {
      title: 'The smallest useful page',
      level: 'beginner',
      language: 'html',
      filename: 'index.html',
      code: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>My first page</title>
  </head>
  <body>
    <h1>Hello, web</h1>
    <p>This is a paragraph.</p>
  </body>
</html>`,
    },
  ],
  examples: [
    {
      title: 'A page you can open without a server',
      level: 'beginner',
      language: 'html',
      filename: 'index.html',
      code: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Asha Patil</title>
  </head>
  <body>
    <h1>Asha Patil</h1>
    <p>I am learning full-stack development.</p>
    <p>See my <a href="https://github.com/">code on GitHub</a>.</p>
  </body>
</html>`,
      output: `Asha Patil                      (large, bold heading)
I am learning full-stack development.
See my code on GitHub.          ("code on GitHub" is a link)`,
      steps: [
        'Save the file as `index.html` and double-click it. The browser opens it with a `file://` address.',
        'The text inside `<title>` appears on the browser tab, not on the page.',
        'The heading looks large because browsers ship a default stylesheet. You have not written any CSS yet.',
        'Change the paragraph, save and refresh. The browser reads the file again from the start.',
      ],
    },
    {
      title: 'HTML, CSS and JavaScript working together',
      level: 'intermediate',
      language: 'html',
      filename: 'counter.html',
      code: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Counter</title>
    <style>
      .count { font-size: 2rem; color: #3538cd; }
    </style>
  </head>
  <body>
    <h1>Lessons finished</h1>
    <p class="count" id="count">0</p>
    <button type="button" id="add">Add one</button>

    <script>
      const count = document.getElementById('count');
      document.getElementById('add').addEventListener('click', () => {
        count.textContent = Number(count.textContent) + 1;
      });
    </script>
  </body>
</html>`,
      output: `Before clicking: 0
After 3 clicks:  3`,
      steps: [
        'HTML creates the heading, the number and the button.',
        'The CSS rule matches `class="count"` and makes the number large and blue.',
        'The script runs when the parser reaches it. The elements above it already exist, so `getElementById` finds them.',
        'Each click changes the text node in the DOM. The HTML file on disk never changes.',
      ],
    },
    {
      title: 'Serving HTML from Node.js and seeing the headers',
      level: 'advanced',
      language: 'javascript',
      filename: 'serve.mjs',
      code: `import { createServer } from 'node:http';

const page = '<!doctype html><html lang="en"><title>Hi</title><h1>Served by Node</h1></html>';

const server = createServer((req, res) => {
  const type = req.url === '/plain' ? 'text/plain' : 'text/html';
  res.writeHead(200, { 'Content-Type': type + '; charset=utf-8' });
  res.end(page);
});

server.listen(0, async () => {
  const base = 'http://localhost:' + server.address().port;
  for (const path of ['/', '/plain']) {
    const response = await fetch(base + path);
    console.log(path, response.status, response.headers.get('content-type'));
  }
  server.close();
});`,
      output: `/ 200 text/html; charset=utf-8
/plain 200 text/plain; charset=utf-8`,
      runnable: true,
      steps: [
        'Both paths return exactly the same characters in the body.',
        'For `/`, a browser sees `text/html` and renders a heading.',
        'For `/plain`, it sees `text/plain` and shows the raw tags as text. The header decides, not the content.',
        'Port `0` asks the operating system for any free port, so the example never clashes with another server.',
      ],
    },
  ],
  lineByLine: [
    { code: '<!doctype html>', note: 'Asks the browser for standards mode. Without it, browsers imitate layout bugs from the 1990s.' },
    { code: '<html lang="en">', note: 'The root element. `lang` tells screen readers and translators which language the page is in.' },
    { code: '<title>…</title>', note: 'Shown on the tab, in bookmarks and usually as the headline in search results.' },
    { code: '<a href="https://github.com/">', note: 'An anchor creates a link. This is the "hypertext" in HyperText Markup Language.' },
  ],
  realWorld: [
    'An Angular production build contains an `index.html`. With client-side rendering it is nearly empty and JavaScript fills it in. With server rendering or prerendering it already contains the content, which is why those pages appear sooner.',
    'HTML email is also HTML, but mail clients support only a limited and inconsistent subset, so teams test emails separately from websites.',
    'When a page "does nothing", the first production check is the Network panel: did the HTML arrive, with which status code and which content type?',
  ],
  mistakes: [
    { mistake: 'Calling HTML a programming language.', fix: 'It is a markup language. It describes content and has no logic of its own.' },
    { mistake: 'Reading "View source" and expecting to see changes made by JavaScript.', fix: 'View source shows the original response. The Elements panel in DevTools shows the live DOM.' },
    { mistake: 'Using HTML elements only for how they look, such as `<h3>` for medium text.', fix: 'Choose elements by meaning and set the look in CSS.' },
    { mistake: 'Testing modern features from a `file://` address.', fix: 'Modules, fetch and cookies behave differently there. Run a small local server instead.' },
  ],
  bestPractices: [
    'Write content and structure first, then style it, then add behaviour.',
    'Use an editor with HTML support, such as VS Code, and let it format the file.',
    'Keep DevTools open while learning: Elements for the DOM, Network for requests, Console for errors.',
    'Make sure the important content is readable before any JavaScript runs.',
  ],
  interview: [
    { level: 'beginner', question: 'What is HTML, and is it a programming language?', answer: 'HTML is the markup language that defines the structure and meaning of web content. It is not a programming language, because it has no logic such as variables, conditions or loops. It describes content, and the browser decides how to build and display it.' },
    { level: 'beginner', question: 'What are the separate roles of HTML, CSS and JavaScript?', answer: 'HTML provides structure and meaning, CSS controls presentation such as layout and colour, and JavaScript adds behaviour such as reacting to clicks and loading data. Keeping them separate means you can redesign a page without rewriting its content.' },
    { level: 'intermediate', question: 'What happens between entering a URL and seeing the page?', answer: 'The browser resolves the domain with DNS, opens a TCP and TLS connection (or QUIC for HTTP/3) and sends a GET request. The server returns HTML. The browser parses it into the DOM while requesting the stylesheets, scripts and images it discovers. It combines DOM and CSS, calculates layout and paints pixels. JavaScript may then change the DOM and cause further updates.' },
    { level: 'intermediate', question: 'What is the difference between View Source and the Elements panel?', answer: 'View Source shows the HTML text the server sent. The Elements panel shows the current DOM, after the parser fixed any invalid markup and after JavaScript changed it. If content exists in Elements but not in the source, a script created it.' },
    { level: 'advanced', question: 'Why does the Content-Type header matter when serving HTML?', answer: 'The browser decides how to handle a response from its `Content-Type`, not from the file extension. `text/html` is rendered and `text/plain` is shown as text. It is also a security control: user-uploaded files served as `text/html` can run scripts on your origin, so serve uploads with their real type and `X-Content-Type-Options: nosniff`, ideally from a separate domain.' },
    { level: 'scenario', question: 'A user reports a blank white page, but the server returned status 200. How do you investigate?', answer: 'Look at the response body first. If it is an almost empty shell, the page depends on JavaScript, so check the Console for an error and the Network panel for script files that failed, often because old file names were removed in a new deployment. If the body has content, check whether CSS hides it. A common fix is to keep previous build files available during a rollout and not to cache `index.html` for long.' },
    { level: 'production', question: 'When would you send complete HTML from the server instead of an empty shell filled in by JavaScript?', answer: 'Send complete HTML for public content where first load and search visibility matter, such as articles, product pages and documentation. The text appears before JavaScript loads, and crawlers and link previews can read it. An app shell is acceptable for private tools behind a login. Frameworks such as Angular allow a choice per route: prerender stable pages, server-render changing public ones and client-render private ones.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Your first page', task: 'Create a page about yourself with a title, one `<h1>`, two paragraphs and one link. Open it from disk.', expected: 'The tab shows your title and the link opens the right site.' },
    { level: 'intermediate', title: 'Source versus DOM', task: 'Add a script to your page that appends a paragraph. Compare View Source with the Elements panel.', expected: 'You can point to the new paragraph in Elements and explain why View Source does not show it.' },
    { level: 'advanced', title: 'Read a real request', task: 'Load a news site with the Network panel open. Record the status, content type and size of the HTML document, and how many other files it triggered.', expected: 'A short table of the numbers, plus one sentence on whether the article text is in the original HTML.' },
  ],
  quiz: [
    { question: 'Which part of a page is HTML responsible for?', options: ['Colours and spacing', 'Structure and meaning', 'Reacting to clicks', 'Storing data'], answer: 1, explanation: 'CSS handles presentation and JavaScript handles behaviour; HTML describes the content.' },
    { question: 'A server sends valid HTML with Content-Type text/plain. What does the browser show?', options: ['The rendered page', 'A download prompt', 'The raw tags as text', 'An error page'], answer: 2, explanation: 'The content type decides how the body is handled, so the markup is displayed as plain text.' },
    { question: 'Where does the text inside <title> appear?', options: ['At the top of the page', 'On the browser tab', 'In the page footer', 'Nowhere'], answer: 1, explanation: 'The title labels the document for tabs, bookmarks and search results and is not part of the body.' },
  ],
  diagrams: ['html-dom-tree'],
};
