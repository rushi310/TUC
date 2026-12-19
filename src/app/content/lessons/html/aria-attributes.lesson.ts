import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'html',
  topicId: 'aria-attributes',
  title: 'ARIA Attributes',
  level: 'intermediate',
  minutes: 35,
  summary: 'What ARIA roles, properties and states really change, how names are calculated, and why native HTML should come first.',

  definition: [
    'ARIA (Accessible Rich Internet Applications) is a set of attributes that describe interface elements to assistive technology when HTML alone cannot.',
    'There are three kinds. A role says what something is (`role="tab"`). A property describes it (`aria-describedby`). A state says how it is now (`aria-expanded="true"`).',
  ],
  why: [
    'HTML has no element for tabs, tree views or a search box with live suggestions. Without ARIA, a screen reader announces them as plain text.',
    'ARIA can also do harm. It changes what is announced, but nothing about behaviour. `<div role="button">` is announced as a button, yet it still ignores Enter and Space until you write that code.',
  ],
  internals: [
    'The browser combines HTML and ARIA into the accessibility tree. ARIA has priority over HTML semantics, so `<h2 role="button">` is no longer a heading for a screen reader.',
    'The accessible name follows a fixed order: `aria-labelledby`, then `aria-label`, then native sources such as `<label>`, `alt` or the element\'s text, and `title` last. The first one found is used, and others are ignored.',
    'A live region is observed for changes. `aria-live="polite"` waits for a pause in speech, while `assertive` interrupts. The region should exist before its text changes; many screen readers miss a region that is inserted together with its message.',
    'Some roles need partners. A `tab` must be inside a `tablist`, and an `option` inside a `listbox`. With part of the structure missing, the result is unpredictable.',
    'The first rule of ARIA is: if a native element does the job, use it.',
  ],
  syntax: [
    {
      title: 'Frequently used attributes',
      level: 'beginner',
      language: 'html',
      code: `<!-- name -->
<button type="button" aria-label="Search">🔍</button>
<section aria-labelledby="news-title"><h2 id="news-title">News</h2></section>

<!-- description -->
<input id="pin" aria-describedby="pin-hint" aria-label="PIN code" />
<p id="pin-hint">Six digits</p>

<!-- state -->
<button type="button" aria-expanded="false" aria-controls="panel">Filters</button>
<div id="panel" hidden>…</div>
<button type="button" aria-pressed="true">Bold</button>

<!-- live regions -->
<p role="status"></p>
<p role="alert"></p>`,
    },
  ],
  examples: [
    {
      title: 'A disclosure button',
      level: 'beginner',
      language: 'html',
      filename: 'disclosure.html',
      code: `<button type="button" id="toggle" aria-expanded="false" aria-controls="filters">Filters</button>
<div id="filters" hidden>
  <label><input type="checkbox" /> Free courses only</label>
</div>

<script>
  const toggle = document.getElementById('toggle');
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') === 'true';
    toggle.setAttribute('aria-expanded', String(!open));
    document.getElementById('filters').hidden = open;
  });
</script>`,
      output: `Focus the button: "Filters, button, collapsed"
Press Enter:      "expanded", and the checkbox becomes reachable with Tab`,
      steps: [
        'The role and keyboard support come from the native `<button>`. ARIA adds only the state.',
        '`aria-expanded` goes on the button, because that is where the user is.',
        'State and visibility are changed together. If they differ, the announcement is false.',
        'The label stays "Filters". Changing it to "Hide filters" as well would be announced as "Hide filters, expanded", which is confusing.',
      ],
    },
    {
      title: 'How the accessible name is chosen',
      level: 'intermediate',
      language: 'javascript',
      filename: 'name.mjs',
      code: `// A simplified version of the accessible name algorithm.
const page = { 'dialog-title': 'Delete account', 'user-name': 'Asha' };

function accessibleName(el) {
  if (el.labelledby) {
    const text = el.labelledby.split(' ').map((id) => page[id]).filter(Boolean).join(' ');
    if (text) return text + '   (aria-labelledby)';
  }
  if (el.ariaLabel?.trim()) return el.ariaLabel + '   (aria-label)';
  if (el.label) return el.label + '   (label element)';
  if (el.text) return el.text + '   (content)';
  if (el.title) return el.title + '   (title)';
  return '(no name)';
}

const elements = [
  { text: 'Save', ariaLabel: 'Save changes to profile' },
  { text: 'Delete', ariaLabel: 'Remove', labelledby: 'dialog-title user-name' },
  { text: 'Close', labelledby: 'missing-id' },
  { title: 'Settings' },
  {},
];
elements.forEach((el) => console.log(accessibleName(el)));`,
      output: `Save changes to profile   (aria-label)
Delete account Asha   (aria-labelledby)
Close   (content)
Settings   (title)
(no name)`,
      runnable: true,
      steps: [
        '`aria-label` replaces the visible text "Save". Because it still contains that word, voice control keeps working.',
        '`aria-labelledby` wins over everything and can join several elements.',
        'If the referenced id does not exist, the browser moves on to the next source.',
        '`title` is the last resort. It is unreliable on touch screens and for keyboard users.',
        'The last element has no name at all, and a screen reader can say only its role.',
      ],
    },
    {
      title: 'Tabs with keyboard support',
      level: 'advanced',
      language: 'html',
      filename: 'tabs.html',
      code: `<div role="tablist" aria-label="Course details">
  <button type="button" role="tab" id="tab-1" aria-controls="panel-1" aria-selected="true">Syllabus</button>
  <button type="button" role="tab" id="tab-2" aria-controls="panel-2" aria-selected="false" tabindex="-1">Fees</button>
  <button type="button" role="tab" id="tab-3" aria-controls="panel-3" aria-selected="false" tabindex="-1">Reviews</button>
</div>
<div role="tabpanel" id="panel-1" aria-labelledby="tab-1" tabindex="0">Six modules</div>
<div role="tabpanel" id="panel-2" aria-labelledby="tab-2" tabindex="0" hidden>₹4,999</div>
<div role="tabpanel" id="panel-3" aria-labelledby="tab-3" tabindex="0" hidden>4.8 out of 5</div>

<script>
  const tabs = [...document.querySelectorAll('[role=tab]')];

  function select(tab) {
    for (const t of tabs) {
      const active = t === tab;
      t.setAttribute('aria-selected', String(active));
      t.tabIndex = active ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !active;
    }
    tab.focus();
  }

  for (const [i, tab] of tabs.entries()) {
    tab.addEventListener('click', () => select(tab));
    tab.addEventListener('keydown', (event) => {
      const target = {
        ArrowRight: tabs[(i + 1) % tabs.length],
        ArrowLeft: tabs[(i - 1 + tabs.length) % tabs.length],
        Home: tabs[0],
        End: tabs[tabs.length - 1],
      }[event.key];
      if (!target) return;
      event.preventDefault();
      select(target);
    });
  }
</script>`,
      output: `Focus on Syllabus, press →:    Fees is selected, the panel shows ₹4,999
Press End:                     Reviews is selected
Press →:                       back to Syllabus
Announced: "Fees, tab, selected, 2 of 3"`,
      steps: [
        'The roles form a complete set: a `tablist` with `tab` children, each controlling a `tabpanel`.',
        'Only the selected tab has `tabindex="0"`. Tab enters the group once, and arrow keys move inside it. This is called roving tabindex.',
        '`select` updates state, focus order and visibility together.',
        '`preventDefault` stops Home and End from scrolling the page.',
        'Selecting on arrow keys suits content that is already loaded. If a panel needs a network request, wait for Enter instead.',
      ],
    },
  ],
  lineByLine: [
    { code: 'aria-labelledby="news-title"', note: 'Names the section with its visible heading, so the two can never differ.' },
    { code: 'aria-expanded="false"', note: 'A string value. Write "false" when collapsed rather than removing the attribute.' },
    { code: 'role="status"', note: 'A polite live region for messages such as "Saved".' },
    { code: 'role="alert"', note: 'Interrupts. Reserve it for errors that need attention now.' },
  ],
  realWorld: [
    'Component libraries such as Angular Material and Radix exist partly because correct ARIA widgets need a lot of testing.',
    'Bind ARIA in Angular templates with `[attr.aria-expanded]="open()"`, so the attribute is written as text.',
    'Surveys of popular home pages by WebAIM have repeatedly found more detected errors on pages that use ARIA than on pages without it. ARIA added without testing often makes things worse.',
  ],
  mistakes: [
    { mistake: 'Adding a role but no keyboard support.', fix: 'Use the native element, or implement every key in the ARIA Authoring Practices.' },
    { mistake: 'Putting `aria-label` on a plain `<div>` or `<span>`.', fix: 'Generic elements cannot be named this way. Use a suitable element or visually hidden text.' },
    { mistake: 'Using `role="menu"` for site navigation.', fix: 'That role means an application menu with arrow keys. Use `<nav>` with a list of links.' },
    { mistake: 'Putting `aria-hidden="true"` on a container that holds a button.', fix: 'The button can still receive focus, but nothing is announced. Use `hidden` or `inert`.' },
    { mistake: 'Making large areas live regions.', fix: 'Announce one short sentence in a separate element.' },
  ],
  bestPractices: [
    'Try native HTML first: `<button>`, `<details>`, `<dialog>`, `<select>`.',
    'Prefer visible text with `aria-labelledby` over `aria-label`, which translation tools may miss.',
    'Update ARIA states in the same function as the visual state.',
    'Follow the patterns in the ARIA Authoring Practices Guide exactly.',
    'Test with at least two screen reader and browser combinations.',
  ],
  interview: [
    { level: 'beginner', question: 'What is ARIA and when should you use it?', answer: 'ARIA is a set of roles, states and properties that describe elements to assistive technology. Use it when no native HTML element fits, such as for tabs, or to add information such as `aria-expanded`. If a native element exists, use that, since it also brings keyboard support.' },
    { level: 'beginner', question: 'What is the difference between aria-label and aria-labelledby?', answer: '`aria-label` contains the name as text. `aria-labelledby` points to the ids of one or more elements whose text becomes the name. If both are present, `aria-labelledby` wins. Prefer it when suitable text is already visible, so the name and the screen stay the same.' },
    { level: 'intermediate', question: 'What does aria-describedby add compared with a label?', answer: 'The label is the name: short and always announced. The description is extra help, read after the name and role, often after a pause. It suits hints and error messages such as "Six digits". It must never be the only place where the name of a control is given.' },
    { level: 'intermediate', question: 'What is the difference between role="status" and role="alert"?', answer: 'Both are live regions. `status` is polite, so the message is read when the user is idle. `alert` is assertive and interrupts the current speech. Use status for confirmations and result counts, and alert for urgent errors. Too many alerts make a page unusable.' },
    { level: 'advanced', question: 'What is a roving tabindex, and what is the alternative?', answer: 'In a composite widget such as tabs, only the current item has `tabindex="0"` and the rest have `-1`. Arrow keys move the zero and the focus. The alternative is `aria-activedescendant`: focus stays on the container or input, and the attribute names the active option. Comboboxes use that, because focus must remain in the text field while options are highlighted.' },
    { level: 'scenario', question: 'A toast notification appears visually, but screen readers stay silent. What do you check?', answer: 'Check whether the live region existed before the message. Often the whole toast is inserted with its role, and the change is missed. Keep an empty `role="status"` element in the page shell and write text into it. Also check that no ancestor has `aria-hidden` or `display: none`, that the same text is not written twice in a row, and that an open modal does not make the region inert.' },
    { level: 'production', question: 'How do you keep ARIA correct across a growing component library?', answer: 'Implement each pattern once and do not let product teams write roles by hand. Type the component inputs so that an accessible name is required. Test role, name and state with role-based queries, as in Testing Library or Playwright, and test the keyboard behaviour. Run axe on every story. Before releases, do a manual screen reader pass on complex widgets and record the supported combinations.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Inspect the tree', task: 'Open the Accessibility pane in DevTools and write down the name, role and state of ten controls on a site.', expected: 'At least one control with a missing or poor name, and a proposed fix.' },
    { level: 'intermediate', title: 'Remove unnecessary ARIA', task: 'Find a component that uses `role="button"` on a div and replace it with native HTML.', expected: 'Fewer attributes and less code, with the same announcement.' },
    { level: 'advanced', title: 'Combobox', task: 'Build a text field with suggestions following the combobox pattern with `aria-activedescendant`.', expected: 'Arrow keys, Enter and Escape work, and options are announced while focus stays in the field.' },
  ],
  quiz: [
    { question: 'An element has both aria-label and aria-labelledby (with a valid id). Which is used?', options: ['aria-label', 'aria-labelledby', 'Both are joined', 'Neither'], answer: 1, explanation: 'aria-labelledby has the highest priority in the name calculation.' },
    { question: 'What does role="button" on a div add?', options: ['Enter and Space support', 'Focusability', 'Only the announced role', 'A click event'], answer: 2, explanation: 'ARIA changes semantics, never behaviour. Focus and keys still have to be added.' },
    { question: 'Which is the right choice for a site\'s main links?', options: ['role="menu" with role="menuitem"', '<nav> with a list of links', 'role="tablist"', 'role="toolbar"'], answer: 1, explanation: 'Site navigation is a landmark with links. The menu role is for application-style menus.' },
  ],
  diagrams: ['html-dom-tree'],
};
