import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'html',
  topicId: 'html-apis',
  title: 'HTML APIs',
  level: 'advanced',
  minutes: 40,
  summary: 'Browser APIs that work with your page: storage, history, location, clipboard, visibility observers and drag and drop, with permissions and fallbacks.',

  definition: [
    'HTML APIs, better called Web APIs, are JavaScript interfaces provided by the browser. They give a page access to features such as saved data, the address bar, the user\'s position and the clipboard.',
    'They are not part of the JavaScript language. That is why `localStorage` exists in a browser, while in Node.js it may be missing or work differently.',
  ],
  why: [
    'These features once required plugins or a native app. Now a web page can remember settings, support the Back button in an app-like interface and load content as the user scrolls.',
    'They also involve risk. Location and clipboard contents are private, so browsers add permissions, and your code must work when the user refuses.',
  ],
  internals: [
    '`localStorage` and `sessionStorage` hold strings, separately for each origin. The first stays until it is cleared, and the second lasts as long as the tab. Both are synchronous and limited to around 5 MB. For more data, or data needed in a worker, use IndexedDB.',
    'The History API changes the address without loading a page. `pushState` adds an entry, and `popstate` fires when the user goes back or forward. It does not fire when you call `pushState`. Routers are built on this, or on the newer Navigation API.',
    '`IntersectionObserver` reports when an element enters or leaves an area. The browser does the calculation efficiently, so there is no need to measure positions on every scroll event.',
    'Powerful features need a secure context, meaning HTTPS or `localhost`. Geolocation asks for permission. Writing to the clipboard requires a recent user action, and reading it is more restricted.',
    'Drag and drop is based on mouse events with a `DataTransfer` object. It does not work with most touch input and has no keyboard support, so it always needs an alternative.',
  ],
  syntax: [
    {
      title: 'The APIs at a glance',
      level: 'beginner',
      language: 'javascript',
      code: `// Web Storage: strings only
localStorage.setItem('theme', 'dark');
const theme = localStorage.getItem('theme') ?? 'light';

// History
history.pushState({ page: 2 }, '', '?page=2');
addEventListener('popstate', (event) => console.log(event.state));

// Geolocation: asks for permission
navigator.geolocation.getCurrentPosition(
  (position) => console.log(position.coords.latitude, position.coords.longitude),
  (error) => console.log(error.message),
  { timeout: 8000, maximumAge: 60_000 },
);

// Clipboard: needs HTTPS and a user action
copyButton.addEventListener('click', () => navigator.clipboard.writeText('npm start'));

// Intersection Observer
const observer = new IntersectionObserver((entries) => {
  for (const entry of entries) if (entry.isIntersecting) console.log('visible', entry.target.id);
});
observer.observe(document.querySelector('#pricing'));`,
    },
  ],
  examples: [
    {
      title: 'Settings that survive bad data',
      level: 'beginner',
      language: 'javascript',
      filename: 'settings.mjs',
      code: `const DEFAULTS = { theme: 'light', fontSize: 16 };

function loadSettings(storage) {
  try {
    const saved = JSON.parse(storage.getItem('settings') ?? '{}');
    return { ...DEFAULTS, ...saved };
  } catch {
    return { ...DEFAULTS }; // damaged JSON or storage blocked
  }
}

function saveSettings(storage, settings) {
  try {
    storage.setItem('settings', JSON.stringify(settings));
    return true;
  } catch {
    return false; // storage full or not allowed
  }
}

// In the browser, pass localStorage. A Map-based stand-in makes it testable.
const map = new Map();
const storage = { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, String(v)) };

console.log(loadSettings(storage));
saveSettings(storage, { theme: 'dark' });
console.log(loadSettings(storage));
storage.setItem('settings', '{broken');
console.log(loadSettings(storage));`,
      output: `{ theme: 'light', fontSize: 16 }
{ theme: 'dark', fontSize: 16 }
{ theme: 'light', fontSize: 16 }`,
      runnable: true,
      steps: [
        'Nothing is saved yet, so `getItem` returns `null` and the defaults apply.',
        'Only the theme was saved. Merging with the defaults supplies the font size.',
        'Damaged JSON makes `JSON.parse` throw. The `catch` returns the defaults instead of breaking the page.',
        '`setItem` can also throw, for example when storage is full, so saving is protected as well.',
        'Passing the storage in as a parameter lets the code run without a browser.',
      ],
    },
    {
      title: 'Filters that work with the Back button',
      level: 'intermediate',
      language: 'html',
      filename: 'filters.html',
      code: `<nav aria-label="Level">
  <a href="?level=beginner" data-level="beginner">Beginner</a>
  <a href="?level=advanced" data-level="advanced">Advanced</a>
</nav>
<p id="view" role="status"></p>

<script>
  function render() {
    const level = new URLSearchParams(location.search).get('level') ?? 'all';
    document.getElementById('view').textContent = 'Showing: ' + level;
  }

  document.querySelector('nav').addEventListener('click', (event) => {
    const link = event.target.closest('a[data-level]');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    history.pushState(null, '', link.href);
    render(); // pushState does not fire popstate
  });

  addEventListener('popstate', render); // Back and Forward
  render(); // first load, including shared links
</script>`,
      output: `Open the page:     Showing: all
Click Beginner:    Showing: beginner   (address ends in ?level=beginner)
Click Advanced:    Showing: advanced
Press Back:        Showing: beginner`,
      steps: [
        'The address is the only source of the state, and `render` always reads it.',
        'The links have real addresses, so opening in a new tab and using the page without JavaScript still work.',
        'Clicks with Ctrl, Cmd or Shift are left to the browser.',
        '`pushState` changes the address without a request, so `render` is called by hand.',
        'Back fires `popstate`, and the same function updates the view.',
      ],
    },
    {
      title: 'Loading more items on scroll, with a button as fallback',
      level: 'advanced',
      language: 'html',
      filename: 'load-more.html',
      code: `<ul id="feed"></ul>
<p id="status" role="status"></p>
<button type="button" id="more">Load more</button>

<script>
  const feed = document.getElementById('feed');
  const status = document.getElementById('status');
  const more = document.getElementById('more');
  const TOTAL = 60;
  let loading = false;

  // Stands in for a request to /api/items?offset=…
  const fetchPage = (offset) =>
    new Promise((resolve) =>
      setTimeout(() => resolve(Array.from({ length: 20 }, (_, i) => 'Item ' + (offset + i + 1))), 50),
    );

  async function load() {
    if (loading || more.hidden) return;
    loading = true;
    try {
      for (const text of await fetchPage(feed.children.length)) {
        const li = document.createElement('li');
        li.style.minHeight = '3rem';
        li.textContent = text;
        feed.append(li);
      }
      status.textContent = feed.children.length + ' of ' + TOTAL + ' items loaded';
      if (feed.children.length >= TOTAL) {
        more.hidden = true;
        observer.disconnect();
      }
    } finally {
      loading = false;
    }
  }

  const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && load(), {
    rootMargin: '200px', // begin before the button is visible
  });
  observer.observe(more);
  more.addEventListener('click', load);
</script>`,
      output: `First view:             20 of 60 items loaded
After scrolling twice:  60 of 60 items loaded, and the button disappears`,
      steps: [
        'The observer watches the button. When it comes within 200 pixels of the viewport, the next page is loaded.',
        'The `loading` flag prevents two requests from running at the same time.',
        '`finally` resets the flag even after an error, so the user can press the button to try again.',
        'The button stays for keyboard users and for cases where the observer does not fire again.',
        'At the end the observer is disconnected, so nothing more is loaded.',
      ],
    },
  ],
  lineByLine: [
    { code: "localStorage.getItem('theme') ?? 'light'", note: 'A missing key returns `null`, so give a default.' },
    { code: "history.pushState(null, '', link.href)", note: 'The second argument is unused. The address must have the same origin.' },
    { code: "rootMargin: '200px'", note: 'Extends the observed area, so loading starts early.' },
    { code: 'navigator.clipboard.writeText(…)', note: 'Returns a promise. Show "Copied" only after it resolves.' },
  ],
  realWorld: [
    'This platform stores progress in `localStorage` and the theme too, reading the theme before the first paint to avoid a flash of the wrong colours.',
    'Angular\'s router uses the History API. Server rendering has no `window` or `localStorage`, so browser code belongs in `afterNextRender` or behind a platform check.',
    'Analytics tools use `IntersectionObserver` to record which sections were seen, and `navigator.sendBeacon` to send data as the page closes.',
  ],
  mistakes: [
    { mistake: 'Storing access tokens in `localStorage`.', fix: 'Any injected script can read them. Use HttpOnly cookies for sessions.' },
    { mistake: 'Saving an object directly with `setItem`.', fix: 'It becomes "[object Object]". Use `JSON.stringify`.' },
    { mistake: 'Asking for location when the page opens.', fix: 'Ask after the user presses a button such as "Find nearby", so the reason is clear.' },
    { mistake: 'Offering drag and drop as the only way to reorder.', fix: 'Add "Move up" and "Move down" buttons. WCAG 2.5.7 requires an alternative to dragging.' },
    { mistake: 'Using a `scroll` listener to detect visibility.', fix: 'Use `IntersectionObserver`.' },
  ],
  bestPractices: [
    'Check that a feature exists before using it.',
    'Design the refused-permission case first.',
    'Add a version to stored data, so you can migrate the format later.',
    'Keep shareable state, such as filters and page numbers, in the URL.',
    'Disconnect observers and remove listeners when a view is destroyed.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between localStorage, sessionStorage and cookies?', answer: '`localStorage` keeps strings until they are deleted, `sessionStorage` keeps them for one tab, and both hold about 5 MB that is never sent automatically. Cookies are limited to about 4 KB and are sent to the server with matching requests. Cookies can be HttpOnly, which hides them from scripts and suits login sessions.' },
    { level: 'beginner', question: 'What is the Geolocation API and what does it need?', answer: 'It gives the position of the device through `navigator.geolocation`. It works only in a secure context and after the user agrees. Always handle the error callback, since the user may refuse, the position may be unavailable or the request may time out.' },
    { level: 'intermediate', question: 'What is the difference between pushState and replaceState?', answer: '`pushState` adds a history entry, so Back returns to the previous state. `replaceState` changes the current entry. Use push for steps the user would want to undo, such as opening an item or changing a page, and replace for small corrections such as each letter typed in a search box.' },
    { level: 'intermediate', question: 'Why is IntersectionObserver better than a scroll listener?', answer: 'A scroll listener runs very often on the main thread and normally reads element positions, which can force layout. `IntersectionObserver` lets the browser do the calculation and calls you only when visibility crosses a threshold. That makes lazy loading and infinite lists simpler and smoother.' },
    { level: 'advanced', question: 'How can tabs of the same site communicate?', answer: 'The `storage` event fires in other tabs when `localStorage` changes, but not in the tab that made the change. `BroadcastChannel` sends structured messages between tabs of the same origin and is clearer. A SharedWorker can hold shared state or one connection, and the Web Locks API prevents two tabs from doing the same job, such as refreshing a token.' },
    { level: 'scenario', question: 'Some users report that the site crashes at startup with a SecurityError. What could cause it?', answer: 'Accessing `localStorage` can itself throw when storage is blocked by browser settings, by policy, or in a sandboxed or third-party iframe. Code that runs at startup without protection then stops the whole app. Wrap storage in a service that catches errors and falls back to memory, so the site works without saving. Add a test that makes storage throw, and report the error to monitoring.' },
    { level: 'production', question: 'How would you save a long form so that users never lose their work?', answer: 'Save a draft locally after a short pause in typing, with a version, a timestamp and the user id, and use IndexedDB if it is large. Send it to the server in the background and show the real status: saving, saved or offline. On return, compare versions and offer to restore instead of overwriting silently. Do not store sensitive fields, delete the draft after submission and on logout, and save when the page becomes hidden, because `unload` is unreliable on phones.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Remember the theme', task: 'Add a theme switch that is saved and restored after a reload.', expected: 'The page does not flash the wrong theme, and works when storage is blocked.' },
    { level: 'intermediate', title: 'Shareable search', task: 'Build a list with a text filter and page number, both kept in the URL.', expected: 'Reload, Back and a copied link all restore the same view.' },
    { level: 'advanced', title: 'Reorder a list', task: 'Implement drag and drop for a list together with keyboard-friendly move buttons.', expected: 'Both methods give the same order, and the new position is announced.' },
  ],
  quiz: [
    { question: 'What does localStorage.setItem("n", 5) store?', options: ['The number 5', 'The string "5"', 'An object', 'Nothing'], answer: 1, explanation: 'Web Storage converts every value to a string.' },
    { question: 'When does popstate fire?', options: ['When pushState is called', 'When the user presses Back', 'On every click', 'When the page is closed'], answer: 1, explanation: 'It fires when moving between history entries, not when an entry is added by script.' },
    { question: 'Which feature requires a secure context?', options: ['document.querySelector', 'localStorage', 'Geolocation', 'The History API'], answer: 2, explanation: 'Geolocation works only over HTTPS or on localhost, and needs the user\'s permission.' },
  ],
  diagrams: [],
};
