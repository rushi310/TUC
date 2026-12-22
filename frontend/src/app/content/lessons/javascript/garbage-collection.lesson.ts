import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'javascript',
  topicId: 'garbage-collection',
  title: 'Garbage Collection',
  level: 'advanced',
  minutes: 30,
  summary: 'How the engine finds objects that nobody can reach, why most of them are cheap to remove, and what WeakMap and WeakRef are for.',

  definition: [
    'Garbage collection is the automatic search for memory that is no longer needed. The part of the engine that does it is called the garbage collector, or GC.',
    'An object is garbage if it can no longer be reached from a root. Roots are, for example, global variables and the variables of running functions.',
  ],
  why: [
    'In languages such as C, programmers free memory themselves. Forgetting it causes leaks, and doing it too early causes crashes.',
    'The automatic way is safer, but it takes time. Knowing how it works helps you write code that gives it little to do.',
  ],
  internals: [
    'Mark and sweep: starting from the roots, the GC follows all references and marks what it finds. Everything unmarked is freed. Objects that refer only to each other are therefore no problem.',
    'Most objects die young. V8 places new objects in a small area, the "young generation", which is cleaned often and quickly by a scavenger: living objects are copied, and the rest is dropped.',
    'Objects that survive two such rounds move to the "old generation". It is cleaned less often, and this takes longer.',
    'V8 does much of the work in small steps and on other threads, so that pauses usually last only a few milliseconds.',
    'A `WeakMap` holds its keys weakly. If the key object is no longer reachable otherwise, the entry disappears. Therefore a `WeakMap` cannot be listed and has no size.',
    'A `WeakRef` refers to an object without keeping it alive. `deref()` returns it or `undefined`. When or whether something is cleaned up is never guaranteed.',
  ],
  syntax: [
    {
      title: 'Weak references',
      level: 'beginner',
      language: 'javascript',
      code: `const extra = new WeakMap();          // keys must be objects (or unregistered symbols)
let user = { name: 'Asha' };
extra.set(user, { visits: 1 });
extra.get(user);                      // { visits: 1 }
user = null;                          // the entry may now disappear

const seen = new WeakSet();           // remembers objects without holding them
const object = {};
seen.add(object);
seen.has(object);                     // true

const ref = new WeakRef(object);
ref.deref();                          // the object, or undefined

const registry = new FinalizationRegistry((label) => console.log(label));
registry.register(object, 'object was cleaned up');   // perhaps called, at some time`,
    },
  ],
  examples: [
    {
      title: 'Mark and sweep as a model',
      level: 'beginner',
      language: 'javascript',
      filename: 'mark-sweep.js',
      code: `const heap = {
  app: ['user', 'settings'],
  user: ['address'],
  address: [],
  settings: [],
  oldPage: ['oldButton'],
  oldButton: ['oldPage'],        // these two refer only to each other
};

function collect(heap, roots) {
  const marked = new Set();
  const open = [...roots];
  while (open.length) {
    const name = open.pop();
    if (marked.has(name)) continue;
    marked.add(name);
    open.push(...heap[name]);
  }
  return Object.keys(heap).filter((name) => !marked.has(name));
}

console.log('garbage:', collect(heap, ['app']));

heap.app = ['settings'];         // app.user = null
console.log('garbage:', collect(heap, ['app']));`,
      output: `garbage: [ 'oldPage', 'oldButton' ]
garbage: [ 'user', 'address', 'oldPage', 'oldButton' ]`,
      runnable: true,
      steps: [
        'Each name is an object, and its list contains the references.',
        'The search begins at the root `app` and marks everything it can reach.',
        '`oldPage` and `oldButton` hold each other, but no path from the root leads there. They are garbage.',
        'A method that only counted references would never free them. Old versions of Internet Explorer had this problem.',
        'After removing the reference to `user`, its address is unreachable too.',
      ],
    },
    {
      title: 'Data about objects with WeakMap',
      level: 'intermediate',
      language: 'javascript',
      filename: 'weakmap.js',
      code: `const views = new WeakMap();
let computed = 0;

// Remembers the result per object without changing the object
function summary(course) {
  if (!views.has(course)) {
    computed++;
    views.set(course, \`\${course.title} (\${course.lessons.length} lessons)\`);
  }
  return views.get(course);
}

const css = Object.freeze({ title: 'CSS', lessons: [1, 2, 3] });
console.log(summary(css));
console.log(summary(css), '| computed', computed, 'time');
console.log(summary({ ...css }), '| computed', computed, 'times');

// Protection against circular references
function depth(value, seen = new WeakSet()) {
  if (typeof value !== 'object' || value === null || seen.has(value)) return 0;
  seen.add(value);
  return 1 + Math.max(0, ...Object.values(value).map((v) => depth(v, seen)));
}
const loop = { a: { b: {} } };
loop.a.b.back = loop;
console.log(depth(loop));

try {
  views.set('text', 1);
} catch (error) {
  console.log(error.name, '|', views.size);
}`,
      output: `CSS (3 lessons)
CSS (3 lessons) | computed 1 time
CSS (3 lessons) | computed 2 times
3
TypeError | undefined`,
      runnable: true,
      steps: [
        'The result is stored under the object itself. This works even with frozen objects.',
        'If the course is no longer used anywhere, the stored text disappears by itself. With a normal `Map`, it would remain forever.',
        'A copy is another object and therefore another key.',
        '`WeakSet` remembers the objects already visited, so that the circle does not lead to endless recursion.',
        'Strings cannot be keys, and there is no `size`, since the content may change at any time.',
      ],
    },
    {
      title: 'Watching the collector at work',
      level: 'advanced',
      language: 'javascript',
      filename: 'weakref.js',
      code: `const { execFileSync } = require('node:child_process');

const program = \`
  const tick = () => new Promise((resolve) => setImmediate(resolve));

  (async () => {
    let strong = { name: 'kept' };
    const refs = [new WeakRef(strong), new WeakRef({ name: 'temporary' })];

    const inMap = new Map(), inWeakMap = new WeakMap();
    (() => {
      const a = { id: 'a' }, b = { id: 'b' };
      inMap.set(a, 1);
      inWeakMap.set(b, 1);
      refs.push(new WeakRef(a), new WeakRef(b));
    })();

    await tick();                  // WeakRef targets live at least until the end of the job
    global.gc();
    console.log(refs.map((ref) => ref.deref()?.name ?? ref.deref()?.id ?? 'collected'));
    console.log(strong.name, inMap.size);
  })();
\`;
console.log(execFileSync(process.execPath, ['--expose-gc', '-e', program], { encoding: 'utf8' }).trim());`,
      output: `[ 'kept', 'collected', 'a', 'collected' ]
kept 1`,
      runnable: true,
      steps: [
        'The program starts Node.js with `--expose-gc`, so that collection can be triggered for this demonstration.',
        '"kept" is still held by the variable `strong`.',
        '"temporary" had only a weak reference and is gone.',
        'Object a is a key in a normal `Map`, which holds it. Object b was a key in a `WeakMap` and has been collected.',
        'In normal programs, the time is unpredictable. Never build logic on it. Close files and connections explicitly, with `try…finally` or `using`.',
      ],
    },
  ],
  lineByLine: [
    { code: 'while (open.length) { … }', note: 'The marking phase: follows references from the roots.' },
    { code: 'new WeakMap()', note: 'Additional data that disappears together with its object.' },
    { code: 'ref.deref()', note: 'Always check the result for `undefined`.' },
    { code: 'global.gc()', note: 'Exists only with the flag `--expose-gc`.' },
  ],
  realWorld: [
    'Frameworks and libraries use `WeakMap` to connect DOM elements or class instances with internal data.',
    'In games and animations, many short-lived objects per frame cause small stutters. Such code reuses objects.',
    'With `node --trace-gc`, Node.js prints each collection with its duration.',
  ],
  mistakes: [
    { mistake: 'Believing that circular references cause leaks.', fix: 'Modern engines follow reachability. Circles are harmless.' },
    { mistake: 'Relying on `FinalizationRegistry` to close files.', fix: 'It may run late or never. Close them explicitly.' },
    { mistake: 'Writing `delete` or `= null` everywhere.', fix: 'Local variables disappear by themselves. It matters only for long-living references.' },
    { mistake: 'Using `WeakMap` with strings as keys.', fix: 'Only objects are possible. Use an LRU cache for strings.' },
    { mistake: 'Optimising for the GC without measuring.', fix: 'Look first at the Performance panel for long GC phases.' },
  ],
  bestPractices: [
    'Let objects live for a short time, or use them for long.',
    'Use `WeakMap` for metadata about objects you do not own.',
    'Avoid `WeakRef` unless you can explain exactly why you need it.',
    'Reuse objects only in code that runs very often and has been measured.',
    'Look for leaks first, and only then at GC settings.',
  ],
  interview: [
    { level: 'beginner', question: 'What is garbage collection?', answer: 'It is the automatic freeing of memory. The engine regularly looks for objects that can no longer be reached from the program and frees their memory. Programmers do not free anything themselves, but must make sure that no unnecessary references remain.' },
    { level: 'beginner', question: 'What does it mean that an object is reachable?', answer: 'There is a path of references to it from a root, such as a global variable, a variable of a running function, an active timer or a registered listener. As long as one path exists, the object is kept.' },
    { level: 'intermediate', question: 'How does the mark-and-sweep algorithm work?', answer: 'In the marking phase the collector begins at the roots, follows all references and marks each object it reaches. In the sweep phase the memory of all unmarked objects is freed. Objects that only refer to each other are not marked and are removed, unlike with simple reference counting.' },
    { level: 'intermediate', question: 'What is the difference between Map and WeakMap?', answer: 'A `Map` holds keys and values strongly, allows any key, can be listed and has a size. A `WeakMap` allows only objects and unregistered symbols as keys and holds them weakly: if the key is otherwise unreachable, the entry disappears. Therefore it cannot be listed. It suits additional data for objects.' },
    { level: 'advanced', question: 'What is generational garbage collection, and why is it efficient?', answer: 'It is based on the observation that most objects live only briefly. New ones are put into a small area that is cleaned often. The cost depends on the few survivors that are copied, not on the many dead ones. Survivors move to the old generation, which is cleaned rarely with mark and sweep and compacted if necessary. V8 also works incrementally and in parallel to keep pauses short.' },
    { level: 'scenario', question: 'An animation stutters every few seconds, and the Performance panel shows "Minor GC" and "Major GC". What do you do?', answer: 'Look at the memory curve: a saw-tooth pattern means that many short-lived objects are created. Find the place with allocation sampling. In code per frame, avoid creating new arrays and objects, spreads and string building, reuse buffers, and use typed arrays. If the lower level of the curve also rises, there is a leak, which makes major collections longer. Measure again after each change.' },
    { level: 'production', question: 'When would you use WeakRef in a production application?', answer: 'Rarely. A possible use is a cache for large objects, in which an entry may be lost and can be created again at any time, or an observer list whose entries should not keep components alive. The code must work properly even if `deref()` returns `undefined` at once or the object is never collected. Explicit clean-up and limited caches are easier to understand and test. Behaviour also differs between engines.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Draw reachability', task: 'Draw the references of ten objects and mark what can be freed after a reference is removed.', expected: 'Checked with the model from the first example.' },
    { level: 'intermediate', title: 'Private data', task: 'Store private data of a class in a `WeakMap`, and compare it with `#private` fields.', expected: 'A short list of advantages and disadvantages of each.' },
    { level: 'advanced', title: 'Less garbage', task: 'Optimise a function that is called 60 times per second and creates new arrays each time.', expected: 'Allocation before and after, measured with the Memory panel.' },
  ],
  quiz: [
    { question: 'Two objects refer to each other, but nothing else refers to them. What happens?', options: ['They stay forever', 'They can be collected', 'An error is thrown', 'Only one is removed'], answer: 1, explanation: 'They are not reachable from a root.' },
    { question: 'Why has a WeakMap no size property?', options: ['It was forgotten', 'Entries can disappear at any time', 'It is always 0', 'It is private'], answer: 1, explanation: 'The result would depend on when the collector runs.' },
    { question: 'Where do new objects usually begin in V8?', options: ['Old generation', 'Young generation', 'On the disk', 'In the WeakMap'], answer: 1, explanation: 'Only those that survive several rounds move to the old generation.' },
  ],
  diagrams: [],
};
