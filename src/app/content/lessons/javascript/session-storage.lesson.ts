import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'javascript',
  topicId: 'session-storage',
  title: 'Session Storage',
  level: 'intermediate',
  minutes: 20,
  summary: 'Storage for a single browser tab: how long it lives, how it differs from localStorage and cookies, and what it is good for.',

  definition: [
    '`sessionStorage` has the same functions as `localStorage`, but belongs to one tab. It is deleted when the tab is closed.',
    'It survives reloading the page and moving to other pages of the same origin in this tab.',
  ],
  why: [
    'Some data concerns only the current task: the step in a form, filters, the scroll position.',
    'If a user opens the shop in two tabs, the tabs do not disturb each other.',
  ],
  internals: [
    'Each tab has its own storage per origin. Two tabs with the same page do not see each other\'s data.',
    'If a page opens a new tab with an opener relationship, or a tab is duplicated, the new one starts with a copy. Afterwards both are independent. Links with `target="_blank"` start empty today, because they imply `noopener`.',
    'If a tab is restored after closing or a crash, browsers usually bring the content back. So "deleted on closing" is no security promise.',
    'It is synchronous and holds only strings, with a limit of about 5 MB, like `localStorage`.',
    'The name is misleading: it has nothing to do with the login session on the server.',
    'An iframe of the same origin inside the tab shares it.',
  ],
  syntax: [
    {
      title: 'Using it',
      level: 'beginner',
      language: 'javascript',
      code: `sessionStorage.setItem('step', '2');
sessionStorage.getItem('step');             // '2', or null
sessionStorage.removeItem('step');
sessionStorage.clear();

const filter = { level: 'beginner', page: 3 };
sessionStorage.setItem('filter', JSON.stringify(filter));
const saved = JSON.parse(sessionStorage.getItem('filter') ?? 'null');

// Comparison
// localStorage    stays until deleted     all tabs of the origin
// sessionStorage  until the tab closes    only this tab
// cookie          until its expiry date   sent with each request to the server`,
    },
  ],
  examples: [
    {
      title: 'Counting page views in this tab',
      level: 'beginner',
      language: 'html',
      filename: 'views.html',
      code: `<p>Views in this tab: <output id="views"></output></p>

<script>
  const views = Number(sessionStorage.getItem('demo-views') ?? 0) + 1;
  sessionStorage.setItem('demo-views', views);
  document.getElementById('views').textContent = views;
</script>`,
      output: `The number grows with every reload.
In a second tab, it starts at 1 again.`,
      steps: [
        'The stored value is a string, so it is converted with `Number`.',
        'Without an earlier value, `?? 0` is used.',
        'A new tab has its own storage and begins at 1.',
      ],
    },
    {
      title: 'A form in several steps',
      level: 'intermediate',
      language: 'html',
      filename: 'wizard.html',
      code: `<form id="form">
  <label>Name <input name="name" /></label>
  <label>City <input name="city" /></label>
  <label>Password <input name="password" type="password" /></label>
  <button>Send</button>
</form>

<script>
  const KEY = 'demo-wizard';
  const NEVER_STORE = new Set(['password']);
  const form = document.getElementById('form');

  function save() {
    const data = Object.fromEntries(
      [...new FormData(form)].filter(([key]) => !NEVER_STORE.has(key)),
    );
    sessionStorage.setItem(KEY, JSON.stringify(data));
  }
  function restore() {
    const data = JSON.parse(sessionStorage.getItem(KEY) ?? '{}');
    for (const [key, value] of Object.entries(data)) {
      if (form.elements[key]) form.elements[key].value = value;
    }
  }
  form.addEventListener('input', save);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    sessionStorage.removeItem(KEY);
  });

  // Simulate: fill in, "reload", restore, send
  form.elements.name.value = 'Asha';
  form.elements.password.value = 'secret';
  form.dispatchEvent(new Event('input'));
  form.reset();
  restore();
  console.log(form.elements.name.value, '| password:', JSON.stringify(form.elements.password.value));
  console.log(sessionStorage.getItem(KEY));
  form.requestSubmit();
  console.log(sessionStorage.getItem(KEY));
</script>`,
      output: `Asha | password: ""
{"name":"Asha","city":""}
null`,
      steps: [
        'With each entry, the fields are stored, except the password.',
        '`form.reset()` stands for a reload here. Afterwards `restore()` fills in the values again.',
        'After sending, the data is removed.',
        'Two tabs with the same form do not mix their entries. With `localStorage`, they would.',
      ],
    },
    {
      title: 'A list that remembers its state',
      level: 'advanced',
      language: 'html',
      filename: 'list-state.html',
      code: `<div id="list" tabindex="0" aria-label="Courses" role="region"
     style="block-size: 100px; overflow: auto"><div style="block-size: 2000px">Long list</div></div>

<script>
  const list = document.getElementById('list');

  function rememberScroll(element, key) {
    const storageKey = 'scroll:' + key;
    const saved = Number(sessionStorage.getItem(storageKey));
    if (saved > 0) element.scrollTop = saved;

    const save = () => {
      try {
        sessionStorage.setItem(storageKey, Math.round(element.scrollTop));
      } catch { /* storage is full or blocked: the position is not essential */ }
    };
    addEventListener('pagehide', save);
    return { save, forget: () => sessionStorage.removeItem(storageKey) };
  }

  const key = location.pathname.split('/').pop() + '?level=beginner';
  const first = rememberScroll(list, key);
  list.scrollTop = 640;
  dispatchEvent(new Event('pagehide'));              // leaving the page

  list.scrollTop = 0;                                // coming back
  const second = rememberScroll(list, key);
  console.log('restored:', list.scrollTop);

  second.forget();
  list.scrollTop = 0;
  rememberScroll(list, key);
  console.log('after forget:', list.scrollTop);
</script>`,
      output: `restored: 640
after forget: 0`,
      steps: [
        'The key contains the address with its filter, so each list has its own position.',
        '`pagehide` is sent when leaving the page, also on mobile devices. `unload` is unreliable and should not be used.',
        'If saving fails, nothing bad happens, so the empty `catch` is justified and explained.',
        'Browsers restore the position of the main page themselves. This is useful for inner scroll areas.',
        'Filters belong in the URL rather than in storage, so that they can be shared and bookmarked.',
      ],
    },
  ],
  lineByLine: [
    { code: "sessionStorage.getItem('step')", note: 'The same functions as with `localStorage`.' },
    { code: 'NEVER_STORE.has(key)', note: 'Passwords and card numbers do not belong in any web storage.' },
    { code: "addEventListener('pagehide', save)", note: 'The right time to save when leaving.' },
    { code: 'sessionStorage.removeItem(KEY)', note: 'Tidy up when the task is finished.' },
  ],
  realWorld: [
    'After a login redirect, apps use it to find the page where the user was before.',
    'OAuth libraries keep the values `state` and `code_verifier` there for the short time of the login.',
    'It is also used to reload a page only once after a failed module load, so that no endless loop occurs.',
  ],
  mistakes: [
    { mistake: 'Expecting the data in another tab.', fix: 'Use `localStorage` or the server.' },
    { mistake: 'Regarding it as safer than `localStorage`.', fix: 'Scripts on the page can read it just the same.' },
    { mistake: 'Confusing it with the server session.', fix: 'That is connected with a cookie and lives on the server.' },
    { mistake: 'Storing filters that should be shared.', fix: 'Put them into the URL.' },
    { mistake: 'Relying on deletion when the tab is closed.', fix: 'Delete sensitive data actively.' },
  ],
  bestPractices: [
    'Use it for the state of one task in one tab.',
    'Remove data when the task is finished.',
    'Handle errors as with `localStorage`.',
    'Choose keys that contain the page or record.',
    'Never store secret data.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between localStorage and sessionStorage?', answer: '`localStorage` stays until it is deleted and is shared by all tabs of the same origin. `sessionStorage` belongs to one tab and ends with it. Functions, size limit and the restriction to strings are the same.' },
    { level: 'beginner', question: 'Does sessionStorage survive reloading the page?', answer: 'Yes. Reloading and moving to other pages of the same origin keep the data. Only closing the tab ends it. Even then, browsers may bring it back when a closed tab is restored.' },
    { level: 'intermediate', question: 'How do cookies, localStorage and sessionStorage differ?', answer: 'Cookies are small, about 4 KB, are sent with each matching request and can be protected from scripts with `HttpOnly`. They suit logins. `localStorage` and `sessionStorage` hold about 5 MB, are only in the browser and can be read by every script. One is permanent, the other lasts as long as the tab.' },
    { level: 'intermediate', question: 'What happens to sessionStorage when a tab is duplicated?', answer: 'The new tab receives a copy of the current content. After that both are separate. This can cause trouble if an id that should be unique per tab is stored there: both tabs then have the same one. Check for it, for example with a `BroadcastChannel`.' },
    { level: 'advanced', question: 'Why do OAuth libraries often use sessionStorage for the PKCE code verifier?', answer: 'The value must survive the redirect to the login page and back, but is needed only in this tab and for a short time. Memory would be lost with the redirect, and `localStorage` would mix several logins in different tabs. It is deleted after use. A script on the page could read it, so protection against cross-site scripting is still needed. A login through your own server with HttpOnly cookies avoids the problem.' },
    { level: 'scenario', question: 'Customers with two open tabs order the wrong product. What could be the cause?', answer: 'The current order is probably in `localStorage` or in the server session under one key, so the last tab overwrites the other. Put the state of the process into `sessionStorage` or, better, the product id into the URL and the form. The server should receive everything necessary with each request and not rely on "the last product viewed". Show a summary before ordering, and test with two tabs.' },
    { level: 'production', question: 'Which data of a web app would you store where?', answer: 'Login: an HttpOnly cookie. User data and everything important: on the server. Filters, page number and selected tab: in the URL. The state of one task: `sessionStorage`. Device settings such as theme: `localStorage`. Large offline data: IndexedDB, and files in the Cache API. Prices, rights and secrets never rely on the client. Write this down as a rule for the team, with expiry and deletion on logging out.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Hint once per visit', task: 'Show a hint only once per tab.', expected: 'It does not return after a reload, but does in a new tab.' },
    { level: 'intermediate', title: 'Order form', task: 'Build a form with three steps that survives a reload.', expected: 'Two tabs work independently, and nothing remains after sending.' },
    { level: 'advanced', title: 'Return after login', task: 'Remember the page before the login and go back to it.', expected: 'Only addresses of your own origin are accepted.' },
  ],
  quiz: [
    { question: 'When is sessionStorage deleted?', options: ['On reload', 'When the tab is closed', 'After 30 minutes', 'When logging out'], answer: 1, explanation: 'It belongs to the tab and survives reloading.' },
    { question: 'Which storage is sent to the server automatically?', options: ['localStorage', 'sessionStorage', 'Cookies', 'IndexedDB'], answer: 2, explanation: 'Cookies are added to each matching request.' },
    { question: 'Two tabs show the same page. Do they share sessionStorage?', options: ['Yes', 'No', 'Only in Chrome', 'Only with HTTPS'], answer: 1, explanation: 'Each tab has its own storage.' },
  ],
  diagrams: [],
};
