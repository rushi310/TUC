import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'javascript',
  topicId: 'local-storage',
  title: 'Local Storage',
  level: 'intermediate',
  minutes: 25,
  summary: 'Keeping small amounts of text in the browser beyond a restart, with safe reading, versions, limits and the security rules.',

  definition: [
    '`localStorage` stores pairs of key and value in the browser. They remain after closing the browser and have no expiry date.',
    'Keys and values are always strings. Each origin (protocol, host and port) has its own storage.',
  ],
  why: [
    'Settings such as theme or language should still be there at the next visit, without an account.',
    'It is the simplest storage in the browser: two functions are enough.',
  ],
  internals: [
    'Other values are converted to strings. An object becomes "[object Object]". So use `JSON.stringify` and `JSON.parse`.',
    'A missing key gives `null`.',
    'All operations are synchronous and block the main thread. For large or frequent data, IndexedDB is better.',
    'About 5 MB per origin are available. If it is full, `setItem` throws a `QuotaExceededError`. Access can also throw if the user blocks storage.',
    'A `storage` event is sent to other tabs of the same origin when something changes, but not to the tab that made the change.',
    'The user can delete everything at any time. Private windows delete it on closing, and Safari deletes script-written data after seven days of browser use without interaction with the site.',
  ],
  syntax: [
    {
      title: 'All functions',
      level: 'beginner',
      language: 'javascript',
      code: `localStorage.setItem('theme', 'dark');
localStorage.getItem('theme');          // 'dark', or null if missing
localStorage.removeItem('theme');
localStorage.clear();                   // everything of this origin
localStorage.length;
localStorage.key(0);                    // name of the first key

localStorage.setItem('cart', JSON.stringify([{ id: 1, quantity: 2 }]));
const cart = JSON.parse(localStorage.getItem('cart') ?? '[]');

window.addEventListener('storage', (event) => {
  console.log(event.key, event.oldValue, event.newValue);   // changed in another tab
});`,
    },
  ],
  examples: [
    {
      title: 'Remembering a theme',
      level: 'beginner',
      language: 'html',
      filename: 'theme.html',
      code: `<button type="button" id="toggle">Change theme</button>

<script>
  const root = document.documentElement;
  root.dataset.theme = localStorage.getItem('theme') ?? 'light';

  document.getElementById('toggle').addEventListener('click', () => {
    const next = root.dataset.theme === 'light' ? 'dark' : 'light';
    root.dataset.theme = next;
    localStorage.setItem('theme', next);
  });
</script>`,
      output: `After a click and a reload, the page has the attribute data-theme="dark" again.`,
      steps: [
        'When loading, the stored value is read. On the first visit it is `null`, and `??` gives "light".',
        'A click changes the attribute on `<html>`, to which the CSS refers, and stores the new value.',
        'Put such a script into the `<head>` in real pages, so that the page does not flash in the wrong colour.',
      ],
    },
    {
      title: 'Only strings',
      level: 'intermediate',
      language: 'javascript',
      filename: 'strings.js',
      code: `// A stand-in with the same rules, so that the example also runs in Node.js
const storage = {
  data: new Map(),
  setItem(key, value) { this.data.set(String(key), String(value)); },
  getItem(key) { return this.data.get(String(key)) ?? null; },
};

storage.setItem('count', 5);
console.log(storage.getItem('count') + 1, Number(storage.getItem('count')) + 1);

storage.setItem('active', false);
console.log(storage.getItem('active') ? 'looks true' : 'false');

storage.setItem('user', { name: 'Asha' });
console.log(storage.getItem('user'));

storage.setItem('user', JSON.stringify({ name: 'Asha', since: new Date(0) }));
const user = JSON.parse(storage.getItem('user'));
console.log(user.name, typeof user.since);

console.log(storage.getItem('missing'), JSON.parse(storage.getItem('missing')));`,
      output: `51 6
looks true
[object Object]
Asha string
null null`,
      runnable: true,
      steps: [
        'The number 5 becomes "5", and `+ 1` joins texts. Convert it first.',
        '"false" is a text with content, so it counts as true.',
        'An object without JSON is lost for good.',
        'With JSON the object returns, but the date remains a string.',
        '`JSON.parse(null)` gives `null`, so a missing key causes no error here.',
      ],
    },
    {
      title: 'A robust store with a version',
      level: 'advanced',
      language: 'html',
      filename: 'store.html',
      code: `<script>
  function createStore(key, { version, defaults, migrate }) {
    return {
      read() {
        try {
          const raw = localStorage.getItem(key);
          if (raw === null) return structuredClone(defaults);
          const saved = JSON.parse(raw);
          const data = saved.version === version ? saved.data : migrate(saved);
          return { ...structuredClone(defaults), ...data };
        } catch {
          return structuredClone(defaults);          // damaged data or storage blocked
        }
      },
      write(data) {
        try {
          localStorage.setItem(key, JSON.stringify({ version, data }));
          return true;
        } catch (error) {
          console.log('not saved:', error.name);
          return false;
        }
      },
    };
  }

  const settings = createStore('demo-settings', {
    version: 2,
    defaults: { theme: 'light', fontSize: 16 },
    migrate: (old) => ({ theme: old.dark ? 'dark' : 'light' }),   // format of version 1
  });

  // In a file or blocked page, storage may be missing. Then the defaults are used
  const show = (label) => console.log(label, JSON.stringify(settings.read()));

  show('first visit:');
  localStorage.setItem('demo-settings', '{"dark":true}');
  show('old format:');
  localStorage.setItem('demo-settings', '{broken');
  show('damaged:');
  settings.write({ theme: 'dark', fontSize: 20 });
  show('saved:');
  settings.write({ theme: 'x'.repeat(6_000_000) });
  show('still there:');
  localStorage.removeItem('demo-settings');
</script>`,
      output: `first visit: {"theme":"light","fontSize":16}
old format: {"theme":"dark","fontSize":16}
damaged: {"theme":"light","fontSize":16}
saved: {"theme":"dark","fontSize":20}
not saved: QuotaExceededError
still there: {"theme":"dark","fontSize":20}`,
      steps: [
        'The stored value contains a version number. Users may return after months with an old format.',
        '`migrate` translates the old format. Missing fields are filled from the defaults.',
        'Damaged text must not prevent the app from starting.',
        'If the storage is full, the old value stays, and the caller learns that nothing was saved.',
        'Open this example through a web server, because some environments block storage.',
      ],
    },
  ],
  lineByLine: [
    { code: "localStorage.getItem('theme') ?? 'light'", note: 'Default for the first visit.' },
    { code: 'JSON.stringify({ version, data })', note: 'A version makes later changes possible.' },
    { code: 'catch { return defaults }', note: 'Storage is never guaranteed.' },
    { code: "window.addEventListener('storage', …)", note: 'Keeps several tabs in step.' },
  ],
  realWorld: [
    'This learning platform stores your progress, bookmarks and notes in `localStorage`.',
    'Typical content: theme, language, closed hints, drafts of a text.',
    'On a server there is no `localStorage`. With server rendering, for example in Angular, access it only in the browser.',
  ],
  mistakes: [
    { mistake: 'Storing login tokens or passwords.', fix: 'Every script on the page can read them. Use an HttpOnly cookie.' },
    { mistake: 'Storing objects without JSON.', fix: 'Use `JSON.stringify`.' },
    { mistake: 'Reading without `try`.', fix: 'Damaged data or blocked storage would stop the app.' },
    { mistake: 'Trusting the values.', fix: 'Users can change them. Check them, and calculate prices and rights on the server.' },
    { mistake: 'Writing with each key press.', fix: 'Use debouncing.' },
  ],
  bestPractices: [
    'Access it only through one module.',
    'Give keys a prefix, such as `shop.cart`.',
    'Store a version number.',
    'Keep data small, and use IndexedDB for more.',
    'Ask for consent where the law requires it.',
  ],
  interview: [
    { level: 'beginner', question: 'What is localStorage?', answer: 'It is a simple storage in the browser for pairs of strings. The data belongs to one origin, stays after closing the browser and is not sent to the server. You use `setItem`, `getItem` and `removeItem`. About 5 MB are available.' },
    { level: 'beginner', question: 'How do you store an object in localStorage?', answer: 'Convert it to text with `JSON.stringify` and store it. When reading, use `JSON.parse`. Dates come back as strings, and `undefined` and functions are lost. Handle the case that nothing has been stored yet.' },
    { level: 'intermediate', question: 'Why should you not keep authentication tokens in localStorage?', answer: 'Any JavaScript on the page can read it. With one cross-site scripting hole or a harmful package, an attacker can copy the token and use it elsewhere. A cookie with `HttpOnly`, `Secure` and `SameSite` cannot be read by scripts. Short-lived access tokens can be kept in memory.' },
    { level: 'intermediate', question: 'How can two tabs of a page be kept in sync?', answer: 'When `localStorage` changes, the browser sends a `storage` event to all other tabs of the same origin, with key, old and new value. The tab itself does not receive it. `BroadcastChannel` is better for messages that should not be stored, for example logging out in all tabs.' },
    { level: 'advanced', question: 'When is IndexedDB preferable to localStorage?', answer: 'For larger amounts, structured data, files and searching by index. IndexedDB is asynchronous, so it does not block, supports transactions and is available in workers. Its interface is cumbersome, so libraries such as `idb` or Dexie are used. `localStorage` is enough for a few small settings.' },
    { level: 'scenario', question: 'After an update, the app shows a white page for returning users, but not for new ones. What do you suspect?', answer: 'Stored data in an old format. The new code expects a field that is missing, and fails at the start. Add checks and defaults when reading, a version number and a conversion, and fall back to the defaults in case of errors. Test each release with stored data of the previous ones. As first aid, users can delete the site data.' },
    { level: 'production', question: 'Users want their local data after logging in on all devices. How do you move it to a server safely?', answer: 'After login, send the local data with an id, so that a repeated transfer does no harm. The server checks it and merges it by clear rules, such as keeping a completed lesson completed, and keeping both versions of differing notes. Delete the local copy only after the server has confirmed, and keep a backup for some time. Consider shared computers: ask whose data it is, and remove it on logging out. Test interruption in the middle.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Remember a name', task: 'Greet returning visitors by the name they entered.', expected: 'The name is inserted with `textContent` and can be deleted.' },
    { level: 'intermediate', title: 'Draft', task: 'Save a comment while typing and restore it after a reload.', expected: 'It is written at most once per second and deleted after sending.' },
    { level: 'advanced', title: 'Expiry', task: 'Extend the store with an expiry date and synchronisation between tabs.', expected: 'Two tabs show the same state, and old data is not returned.' },
  ],
  quiz: [
    { question: 'What does getItem return for a missing key?', options: ['undefined', 'null', '""', 'An error'], answer: 1, explanation: 'So ?? can be used for a default.' },
    { question: 'Who receives the storage event?', options: ['Only the same tab', 'Other tabs of the same origin', 'The server', 'All websites'], answer: 1, explanation: 'The tab that made the change does not receive it.' },
    { question: 'What is getItem("n") after setItem("n", 5)?', options: ['5', '"5"', 'null', '[object Number]'], answer: 1, explanation: 'All values are stored as strings.' },
  ],
  diagrams: [],
};
