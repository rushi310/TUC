import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'mongodb',
  topicId: 'unwind',
  title: 'Unwind',
  level: 'intermediate',
  minutes: 12,
  summary: 'Flattening arrays in MongoDB 8.0 aggregation with $unwind: producing one document per array element, the path and object forms, preserveNullAndEmptyArrays for documents whose array is missing, null or empty, includeArrayIndex, unwinding $lookup results, and the cost of multiplying documents.',

  definition: [
    '$unwind is the aggregation stage that deconstructs an array field so that each element becomes its own output document, copying the other fields of the original document.',
  ],
  why: [
    'Arrays of skills, order items or joined documents must be flattened before you can group, count or sort by their elements, and knowing what happens to empty arrays prevents documents from silently disappearing from reports.',
  ],
  internals: [
    'Short form: `{ $unwind: \'$skills\' }`; long form: `{ $unwind: { path: \'$skills\', preserveNullAndEmptyArrays: true, includeArrayIndex: \'position\' } }`.',
    'By default, documents whose field is missing, null or an empty array produce no output, so they vanish from later stages.',
    'With `preserveNullAndEmptyArrays: true` those documents are kept: the field is removed for an empty array, stays null if it was null, and stays missing if it was missing.',
    '`includeArrayIndex` adds the element\'s position (null for preserved documents); a non-array value is treated as a single-element array.',
    'Unwinding multiplies documents, so filter before unwinding and regroup quickly; for simple counts `$size` or array operators avoid unwinding entirely.',
  ],
  syntax: [
    {
      title: '$unwind',
      level: 'beginner',
      language: 'text',
      code: `{ $unwind: '$tags' }                                                // one document per array item
{ $unwind: { path: '$tags', preserveNullAndEmptyArrays: true } }  // keep empty or missing
{ $unwind: { path: '$items', includeArrayIndex: 'position' } }`,
    },
  ],
  examples: [
    {
      title: 'Flattening and counting array elements',
      level: 'beginner',
      language: 'javascript',
      filename: 'unwind.mongosh.js',
      code: `db.profiles.insertMany([
  { _id: 1, name: 'Asha', skills: ['node', 'mongodb'] },
  { _id: 2, name: 'Ravi', skills: [] },
  { _id: 3, name: 'Meera' },
  { _id: 4, name: 'Kiran', skills: ['node'] },
])
db.profiles.aggregate([{ $unwind: '$skills' }, { $project: { _id: 0, name: 1, skills: 1 } }])
db.profiles.aggregate([{ $unwind: '$skills' }, { $group: { _id: '$skills', people: { $sum: 1 } } }, { $sort: { people: -1, _id: 1 } }])`,
      output: `[ { name: 'Asha', skills: 'node' }, { name: 'Asha', skills: 'mongodb' }, { name: 'Kiran', skills: 'node' } ]
[ { _id: 'node', people: 2 }, { _id: 'mongodb', people: 1 } ]`,
      steps: [
        'Only the aggregation results are shown; the insert acknowledgement is omitted.',
        'Asha\'s document became two documents, one per skill, while Ravi (empty array) and Meera (no field) disappeared.',
        'After unwinding, grouping by `$skills` counts how many people have each skill.',
      ],
    },
    {
      title: 'Exactly what preserveNullAndEmptyArrays keeps',
      level: 'intermediate',
      language: 'javascript',
      filename: 'unwind-rules.js',
      code: `const profiles = [
  { name: 'Asha', skills: ['node', 'mongodb'] },
  { name: 'Ravi', skills: [] },
  { name: 'Meera' },
  { name: 'Kiran', skills: ['node'] },
  { name: 'Dev', skills: null },
];

function unwind(docs, field, { preserveNullAndEmptyArrays = false, includeArrayIndex } = {}) {
  const out = [];
  for (const doc of docs) {
    const value = doc[field];
    const index = (i) => (includeArrayIndex ? { [includeArrayIndex]: i } : {});
    if (Array.isArray(value) && value.length > 0) {
      value.forEach((item, i) => out.push({ ...doc, [field]: item, ...index(i) }));
    } else if (preserveNullAndEmptyArrays) {
      const copy = { ...doc };
      if (Array.isArray(value)) delete copy[field];
      out.push({ ...copy, ...index(null) });
    }
  }
  return out;
}

const show = (rows) => rows.map((r) => \`\${r.name}:\${'skills' in r ? r.skills : '-'}\${'i' in r ? '#' + r.i : ''}\`).join(' ');
console.log('default  ->', show(unwind(profiles, 'skills')));
console.log('preserve ->', show(unwind(profiles, 'skills', { preserveNullAndEmptyArrays: true })));
console.log('index    ->', show(unwind(profiles, 'skills', { preserveNullAndEmptyArrays: true, includeArrayIndex: 'i' })));`,
      output: `default  -> Asha:node Asha:mongodb Kiran:node
preserve -> Asha:node Asha:mongodb Ravi:- Meera:- Kiran:node Dev:null
index    -> Asha:node#0 Asha:mongodb#1 Ravi:-#null Meera:-#null Kiran:node#0 Dev:null#null`,
      runnable: true,
      steps: [
        '`-` means the field is absent: Ravi\'s empty array is removed, Meera\'s field was never there, and Dev\'s null value is kept as null, which matches MongoDB\'s documented behaviour.',
        'Without the option, three of the five people disappear, which is how unwinding silently drops rows from reports.',
        '`includeArrayIndex` records each element\'s position and null for documents that were preserved rather than unwound.',
      ],
    },
    {
      title: 'Course rosters including empty courses',
      level: 'advanced',
      language: 'javascript',
      filename: 'rosters.mongosh.js',
      code: `db.courses.insertMany([{ _id: 'node', title: 'Node.js' }, { _id: 'sql', title: 'SQL' }])
db.enrollments.insertMany([{ course: 'node', student: 'Asha' }, { course: 'node', student: 'Ravi' }])
db.enrollments.createIndex({ course: 1 })
db.courses.aggregate([
  { $lookup: { from: 'enrollments', localField: '_id', foreignField: 'course', as: 'e' } },
  { $unwind: { path: '$e', preserveNullAndEmptyArrays: true, includeArrayIndex: 'seat' } },
  { $project: { _id: 0, title: 1, student: { $ifNull: ['$e.student', '(none)'] }, seat: 1 } },
])
db.courses.aggregate([
  { $lookup: { from: 'enrollments', localField: '_id', foreignField: 'course', as: 'e' } },
  { $project: { _id: 0, title: 1, students: { $size: '$e' } } },
])`,
      output: `[ { title: 'Node.js', seat: 0, student: 'Asha' }, { title: 'Node.js', seat: 1, student: 'Ravi' }, { title: 'SQL', seat: null, student: '(none)' } ]
[ { title: 'Node.js', students: 2 }, { title: 'SQL', students: 0 } ]`,
      steps: [
        'Only the aggregation results are shown, printed on one line each; the insert acknowledgements and index name are omitted.',
        'With preserve, the SQL course with no enrollments survives as one row with seat null; without it, SQL would vanish from the roster.',
        'When you only need counts, `$size` on the lookup array avoids unwinding altogether and keeps one document per course.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Unwinding before $match', note: 'Multiplies documents that are later discarded; match first.' },
    { code: 'Forgetting preserveNullAndEmptyArrays in reports', note: 'Documents with empty arrays vanish; decide explicitly.' },
    { code: 'Unwinding just to count elements', note: 'Unnecessary work; use $size.' },
  ],
  realWorld: [
    'TUC\'s planned skills report unwinds each learner\'s completed domains to count how many learners finished each domain.',
  ],
  mistakes: [
    { mistake: 'Expecting $unwind to keep the array.', fix: 'Each output holds one element instead.' },
    { mistake: 'Forgetting that unwinding $lookup output drops unmatched documents.', fix: 'Preserve them when needed.' },
  ],
  bestPractices: [
    'Match before unwinding.',
    'Decide whether empty arrays should be preserved.',
    'Prefer array operators when unwinding is not needed.',
  ],
  interview: [
    { level: 'beginner', question: 'What does $unwind do?', answer: 'It turns a document with an array field into one output document per array element, each containing the original fields with the array replaced by a single element.' },
    { level: 'beginner', question: 'What happens to documents with an empty or missing array during $unwind?', answer: 'By default they produce no output and disappear from the pipeline, unless preserveNullAndEmptyArrays is set to true.' },
    { level: 'intermediate', question: 'What does preserveNullAndEmptyArrays do exactly?', answer: 'It keeps documents whose field is missing, null or an empty array; an empty array\'s field is removed, null stays null, and a missing field stays missing.' },
    { level: 'intermediate', question: 'What does includeArrayIndex add?', answer: 'A field holding each element\'s position in the original array, or null for documents kept by preserveNullAndEmptyArrays, which helps rebuild order or find first items.' },
    { level: 'advanced', question: 'Why can $unwind be expensive?', answer: 'It multiplies the number of documents by the array lengths, increasing memory and work for later stages, so filter first and use array operators like $size or $filter when possible.' },
    { level: 'scenario', question: 'A course enrollment report misses courses with no students. What is the likely cause?', answer: 'A $lookup followed by $unwind without preserveNullAndEmptyArrays dropped the courses whose joined array was empty; enable preserve or count with $size instead.' },
    { level: 'production', question: 'How would you find the most popular product across all orders\' line items?', answer: 'Match the relevant orders, unwind the items array, group by item sku summing quantity, sort descending and limit, with an index supporting the initial match.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Unwind', task: 'Count skills across profiles with $unwind and $group.', expected: 'Counts verified.' },
    { level: 'intermediate', title: 'Preserve', task: 'Show which documents preserve keeps for empty, null and missing arrays.', expected: 'Table of results.' },
    { level: 'advanced', title: 'Items', task: 'Compute units and revenue per sku from orders.', expected: 'Top seller identified.' },
  ],
  quiz: [
    { question: 'What happens to a document with an empty array by default?', options: ['It is kept', 'It is removed', 'It errors'], answer: 1, explanation: 'No elements, no output.' },
    { question: 'Which option keeps empty arrays?', options: ['includeArrayIndex', 'preserveNullAndEmptyArrays', 'keepEmpty'], answer: 1, explanation: 'By default $unwind drops documents whose array is empty or missing; `preserveNullAndEmptyArrays` keeps them.' },
    { question: 'How do you count array elements without unwinding?', options: ['$unwind', '$size', '$count'], answer: 1, explanation: '$size returns array length.' },
  ],
  diagrams: [],
};
