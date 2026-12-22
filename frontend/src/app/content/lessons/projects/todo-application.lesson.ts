import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'projects',
  topicId: 'todo-application',
  title: 'Todo Application',
  level: 'beginner',
  minutes: 240,
  summary: 'Build a todo list application in plain JavaScript with add, edit, complete, delete, filter and persistence: requirements, an immutable state and render architecture, a data model, localStorage persistence with safe parsing, accessibility, tests for the state functions and static deployment.',

  definition: [
    'A todo application keeps a list of tasks that the user can add, complete, edit, filter and delete, persisting them between visits; as a project it is the standard exercise for state management, rendering lists and persistence.',
  ],
  why: [
    'It is the smallest complete CRUD application: building it well teaches state design, rendering from state, event delegation, storage and accessibility, which transfer directly to Angular and backend CRUD projects.',
  ],
  internals: [
    'Requirements: add a task with a non-empty title, toggle completion, edit the title, delete, filter All, Active and Completed, show the count of remaining tasks, clear completed, keep tasks after reload, keyboard and screen-reader friendly.',
    'Data model: a task is { id, title, done, createdAt }; ids come from crypto.randomUUID() or a counter; state is { tasks, filter }.',
    'Architecture: pure functions take the current state and an action and return a new state; a render function draws the list from state; a save function persists tasks after each change; the UI only dispatches actions.',
    'Persistence: store JSON in localStorage under a versioned key, parse inside try and catch, validate the shape and fall back to an empty list on bad data; never store secrets there.',
    'Testing and deployment: unit-test the state functions, manually test keyboard use and reload, then deploy as static files.',
  ],
  syntax: [
    {
      title: 'Folder structure and model',
      level: 'beginner',
      language: 'text',
      code: `todo/
  index.html          form (label + input + button), filter buttons, <ul> list, live status
  css/todo.css
  js/state.js         pure functions: addTask, toggleTask, editTask, removeTask, visibleTasks
  js/storage.js       load() and save() with a versioned localStorage key
  js/app.js           event listeners, dispatch, render
  test/state.test.js
Task:  { id: string, title: string, done: boolean, createdAt: string }
State: { tasks: Task[], filter: 'all' | 'active' | 'completed' }`,
    },
  ],
  examples: [
    {
      title: 'Immutable state functions',
      level: 'beginner',
      language: 'javascript',
      filename: 'state.js',
      code: `// Node.js 24 (CommonJS): pure state functions shared by the UI and tests
let counter = 0;
const newId = () => \`t\${++counter}\`;

function addTask(state, title) {
  const clean = title.trim();
  if (!clean) return state;
  return { ...state, tasks: [...state.tasks, { id: newId(), title: clean, done: false }] };
}
const toggleTask = (state, id) => ({ ...state, tasks: state.tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)) });
const removeTask = (state, id) => ({ ...state, tasks: state.tasks.filter((t) => t.id !== id) });
const setFilter = (state, filter) => ({ ...state, filter });
function visibleTasks(state) {
  if (state.filter === 'active') return state.tasks.filter((t) => !t.done);
  if (state.filter === 'completed') return state.tasks.filter((t) => t.done);
  return state.tasks;
}

let state = { tasks: [], filter: 'all' };
const before = state;
state = addTask(state, '  Revise closures ');
state = addTask(state, '   ');
state = addTask(state, 'Finish CSS grid assignment');
state = addTask(state, 'Push portfolio');
state = toggleTask(state, 't2');
state = removeTask(state, 't3');
console.log('original untouched:', before.tasks.length === 0);
console.log('all:', JSON.stringify(state.tasks));
console.log('active:', visibleTasks(setFilter(state, 'active')).map((t) => t.title));
console.log('completed:', visibleTasks(setFilter(state, 'completed')).map((t) => t.title));
console.log('remaining count:', state.tasks.filter((t) => !t.done).length);`,
      output: `original untouched: true
all: [{"id":"t1","title":"Revise closures","done":false},{"id":"t2","title":"Finish CSS grid assignment","done":true}]
active: [ 'Revise closures' ]
completed: [ 'Finish CSS grid assignment' ]
remaining count: 1`,
      runnable: true,
      steps: [
        'Run with node state.js.',
        'The blank title is rejected without consuming an id, so the second real task gets t2 and the third t3. Toggling t2 marks it done, and removing t3 deletes Push portfolio.',
        'Each function returns a new state object and new arrays instead of changing the old ones, so the original state is untouched; this makes changes easy to test and is the same pattern Angular signals and reducers use.',
      ],
    },
    {
      title: 'Safe localStorage persistence',
      level: 'intermediate',
      language: 'javascript',
      filename: 'storage.js',
      code: `// Node.js 24 (CommonJS): a Map stands in for window.localStorage so the logic can run here
const memory = new Map();
const storage = { getItem: (k) => (memory.has(k) ? memory.get(k) : null), setItem: (k, v) => memory.set(k, String(v)) };

const KEY = 'tuc.todo.v1';

function isTask(t) {
  return t && typeof t.id === 'string' && typeof t.title === 'string' && typeof t.done === 'boolean';
}

function load() {
  try {
    const parsed = JSON.parse(storage.getItem(KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter(isTask) : [];
  } catch {
    return [];
  }
}

function save(tasks) {
  storage.setItem(KEY, JSON.stringify(tasks));
}

console.log('empty storage:', load());
save([{ id: 't1', title: 'Revise closures', done: false }]);
console.log('after save:', load().length, 'task');
storage.setItem(KEY, '{not json');
console.log('corrupted JSON:', load());
storage.setItem(KEY, JSON.stringify([{ id: 't1', title: 'ok', done: false }, { title: 42 }]));
console.log('invalid item filtered:', load().map((t) => t.title));`,
      output: `empty storage: []
after save: 1 task
corrupted JSON: []
invalid item filtered: [ 'ok' ]`,
      runnable: true,
      steps: [
        'Run with node storage.js; in the browser, replace the stand-in with window.localStorage.',
        'A versioned key (v1) allows a later migration if the task shape changes. Corrupted or hand-edited data never crashes the app: JSON.parse errors fall back to an empty list and items with the wrong shape are dropped.',
        'localStorage is synchronous, limited to a few megabytes per origin and readable by any script on the page, so it suits a todo list but never tokens or passwords.',
      ],
    },
    {
      title: 'Rendering, delegation and accessibility',
      level: 'advanced',
      language: 'javascript',
      filename: 'app.js',
      code: `// Browser module: renders from state and dispatches actions
import { addTask, toggleTask, removeTask, setFilter, visibleTasks } from './state.mjs';
import { load, save } from './storage.mjs';

let state = { tasks: load(), filter: 'all' };
const list = document.querySelector('#tasks');
const status = document.querySelector('#status');      // <p id="status" role="status">

function dispatch(next, message) {
  state = next;
  save(state.tasks);
  render();
  if (message) status.textContent = message;
}

function render() {
  list.replaceChildren(...visibleTasks(state).map((task) => {
    const li = document.createElement('li');
    li.innerHTML = \`<input type="checkbox" id="c-\${task.id}"><label for="c-\${task.id}"></label>
      <button type="button" data-action="delete" aria-label="">Delete</button>\`;
    li.dataset.id = task.id;
    li.querySelector('input').checked = task.done;
    li.querySelector('label').textContent = task.title;                  // text, never HTML
    li.querySelector('button').setAttribute('aria-label', \`Delete \${task.title}\`);
    return li;
  }));
}

document.querySelector('#new-task').addEventListener('submit', (event) => {
  event.preventDefault();
  const input = event.target.elements.title;
  dispatch(addTask(state, input.value), \`Added \${input.value.trim()}\`);
  input.value = '';
});

list.addEventListener('change', (e) => dispatch(toggleTask(state, e.target.closest('li').dataset.id)));
list.addEventListener('click', (e) => {
  if (e.target.dataset.action !== 'delete') return;
  const id = e.target.closest('li').dataset.id;
  dispatch(removeTask(state, id), 'Task deleted');
  document.querySelector('#new-task input').focus();                    // focus does not vanish
});
render();`,
      output: `Behaviour (illustrative): adding "Revise closures" renders a labelled checkbox and a "Delete Revise closures" button,
the status region announces "Added Revise closures", and the list survives a page reload.`,
      steps: [
        'Illustrative; in the browser the state and storage files are ES modules exporting the functions from the previous examples.',
        'Every change goes through dispatch, which saves and re-renders, so the screen always matches the state. Two delegated listeners on the list handle all checkboxes and delete buttons, including ones rendered later.',
        'Titles are inserted with textContent so user text cannot inject markup, each delete button has a unique accessible name, the role status paragraph announces changes, and focus moves to the input after deletion instead of being lost.',
      ],
    },
  ],
  lineByLine: [
    { code: 'return { ...state, tasks: [...state.tasks, task] }', note: 'A new state object; the old one is unchanged.' },
    { code: 'JSON.parse(storage.getItem(KEY) ?? \'[]\')', note: 'Missing data falls back to an empty list.' },
    { code: 'li.querySelector(\'label\').textContent = task.title', note: 'User text is never parsed as HTML.' },
  ],
  realWorld: [
    'TUC learners rebuild this todo application three times: in plain JavaScript, in Angular with signals, and as a full-stack version whose tasks are saved through an Express and MongoDB API.',
  ],
  mistakes: [
    { mistake: 'Mutating the tasks array in place.', fix: 'Return new arrays and objects.' },
    { mistake: 'Trusting JSON from localStorage.', fix: 'Parse in try/catch and validate.' },
    { mistake: 'Losing focus after deleting an item.', fix: 'Move focus to a sensible element.' },
  ],
  bestPractices: [
    'Render the UI from state, not the other way round.',
    'Update state immutably.',
    'Parse stored data defensively.',
  ],
  interview: [
    { level: 'beginner', question: 'How do you structure state in a todo application?', answer: 'Keep a single state object with the task list and the current filter, change it only through pure functions that return new state, and render the whole view from it.' },
    { level: 'beginner', question: 'Why update state immutably?', answer: 'Returning new objects keeps previous states intact, makes changes easy to detect by reference, simplifies undo and testing, and matches how Angular signals and change detection expect updates.' },
    { level: 'intermediate', question: 'How do you persist todos safely in localStorage?', answer: 'Serialise them as JSON under a versioned key, parse inside try and catch, validate the shape of each item and fall back to an empty list, never storing secrets there.' },
    { level: 'intermediate', question: 'What is event delegation and why use it for the task list?', answer: 'One listener on the list container handles events from all current and future items by checking the event target, which avoids attaching and cleaning up a listener per task.' },
    { level: 'advanced', question: 'How do you make the todo list accessible?', answer: 'Use a labelled form, real checkboxes with labels, delete buttons whose accessible names include the task title, a status region for announcements and sensible focus after changes.' },
    { level: 'scenario', question: 'After an update, users report their saved tasks vanished. What do you check?', answer: 'Inspect the stored value under the key, check whether the key name or data shape changed without a migration, and whether a parse or validation failure reset the list, then add a versioned migration instead of discarding data.' },
    { level: 'production', question: 'How would you turn this into a full-stack application?', answer: 'Replace the storage module with calls to a REST API for tasks, add authentication so each user only sees their own tasks, store them in a database, and handle loading, errors and offline retries.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Build', task: 'Build the todo app with filters and persistence.', expected: 'Survives reload and bad data.' },
    { level: 'intermediate', title: 'Test', task: 'Unit-test every state function.', expected: 'Tests cover blank titles and filters.' },
    { level: 'advanced', title: 'Accessibility', task: 'Verify the app with keyboard only and a screen reader.', expected: 'All actions are reachable and announced.' },
  ],
  quiz: [
    { question: 'Which update keeps the original state unchanged?', options: ['tasks.push(task)', '[...tasks, task]', 'tasks.length++'], answer: 1, explanation: 'Spread creates a new array.' },
    { question: 'What should load() do with corrupted JSON?', options: ['Throw to the user', 'Fall back to an empty list', 'Delete the browser profile'], answer: 1, explanation: 'Never crash on stored data.' },
    { question: 'How should a task title be inserted into the DOM?', options: ['innerHTML', 'textContent', 'document.write'], answer: 1, explanation: 'Text cannot become markup.' },
  ],
  diagrams: [],
};
