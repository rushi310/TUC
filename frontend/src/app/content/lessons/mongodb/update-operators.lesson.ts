import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'mongodb',
  topicId: 'update-operators',
  title: 'Update Operators',
  level: 'beginner',
  minutes: 16,
  summary: 'MongoDB 8.0 update operators: $set, $unset, $inc, $mul, $min, $max, $rename, $currentDate and $setOnInsert for fields, plus $push, $addToSet, $pull, $pop, $each, $slice and the positional operators $, $[] and $[<id>] with arrayFilters for arrays, and why atomic operators beat read-modify-write code.',

  definition: [
    'Update operators are `$`-prefixed instructions in the update document that describe how to change specific fields of matching documents on the server, without sending the whole document back.',
  ],
  why: [
    'Incrementing a counter, adding a tag, removing a cart item or updating one element of an array must be correct under concurrent requests; server-side operators make each change atomic for a single document.',
  ],
  internals: [
    'Field operators: `$set` writes values (creating missing fields), `$unset` removes fields, `$inc` adds a number, `$mul` multiplies, `$min`/`$max` only change the value if the new one is lower or higher, `$rename` renames, `$currentDate` sets the server time.',
    'Array operators: `$push` appends (with `$each` for many, `$slice` to cap length, `$sort` to order), `$addToSet` appends only if absent, `$pull` removes matching elements, `$pop` removes the first (-1) or last (1).',
    'Positional `$` updates the first array element matched by the filter: `updateOne({ _id, \'items.sku\': \'A1\' }, { $inc: { \'items.$.qty\': 1 } })`.',
    '`$[]` updates all elements; `$[elem]` with `arrayFilters: [{ \'elem.score\': { $lt: 40 } }]` updates only elements matching the filter.',
    'Dot notation updates nested fields without replacing the parent: `{ $set: { \'address.city\': \'Pune\' } }` keeps the other address fields.',
    'Every update on a single document is atomic: other clients see the document either before or after the whole update.',
  ],
  syntax: [
    {
      title: 'Update operators',
      level: 'beginner',
      language: 'text',
      code: `{ $set: { status: 'active' } }      { $unset: { tempCode: '' } }
{ $inc: { attempts: 1 } }           { $mul: { price: 1.1 } }
{ $push: { tags: 'node' } }         { $addToSet: { tags: 'node' } }
{ $pull: { tags: 'old' } }          { $pop: { tags: 1 } }
{ $rename: { fname: 'firstName' } } { $currentDate: { updatedAt: true } }`,
    },
  ],
  examples: [
    {
      title: 'Field operators on a student document',
      level: 'beginner',
      language: 'javascript',
      filename: 'fields.mongosh.js',
      code: `db.students.insertOne({ _id: 1, name: 'Asha', email: 'ASHA@TUC.DEV', points: 10, bestScore: 70, temp: true })
db.students.updateOne({ _id: 1 }, {
  $set: { email: 'asha@tuc.dev', 'address.city': 'Pune' },
  $inc: { points: 5 },
  $max: { bestScore: 65 },
  $unset: { temp: '' },
  $currentDate: { updatedAt: true },
})
db.students.findOne({ _id: 1 }, { updatedAt: 0 })`,
      output: `{ acknowledged: true, insertedId: 1 }
{ acknowledged: true, insertedId: null, matchedCount: 1, modifiedCount: 1, upsertedCount: 0 }
{ _id: 1, name: 'Asha', email: 'asha@tuc.dev', points: 15, bestScore: 70, address: { city: 'Pune' } }`,
      steps: [
        '`$max` kept 70 because 65 is lower; it is the safe way to store a "best score".',
        '`$set` with dot notation created the `address` sub-document because it did not exist.',
        '`$unset` removed `temp`; the value given to `$unset` is ignored.',
      ],
    },
    {
      title: 'Array operators and the positional operators',
      level: 'intermediate',
      language: 'javascript',
      filename: 'arrays.mongosh.js',
      code: `db.carts.insertOne({ _id: 'c1', tags: ['new'], items: [{ sku: 'A1', qty: 1 }, { sku: 'B2', qty: 3 }], scores: [35, 80, 20] })
db.carts.updateOne({ _id: 'c1' }, { $addToSet: { tags: { $each: ['new', 'vip'] } } })
db.carts.updateOne({ _id: 'c1', 'items.sku': 'A1' }, { $inc: { 'items.$.qty': 2 } })
db.carts.updateOne({ _id: 'c1' }, { $pull: { items: { sku: 'B2' } } })
db.carts.updateOne({ _id: 'c1' }, { $set: { 'scores.$[low]': 40 } }, { arrayFilters: [{ low: { $lt: 40 } }] })
db.carts.updateOne({ _id: 'c1' }, { $push: { history: { $each: ['v1', 'v2', 'v3'], $slice: -2 } } })
db.carts.findOne({ _id: 'c1' })`,
      output: `{
  _id: 'c1',
  tags: [ 'new', 'vip' ],
  items: [ { sku: 'A1', qty: 3 } ],
  scores: [ 40, 80, 40 ],
  history: [ 'v2', 'v3' ]
}`,
      steps: [
        'Only the final query results are shown; the acknowledgement documents printed by the insert and update calls are omitted.',
        '`$addToSet` with `$each` added only `vip` because `new` was already present.',
        'The filter `\'items.sku\': \'A1\'` tells the positional `$` which element to increment.',
        '`arrayFilters` raised every score below 40 to 40, and `$slice: -2` kept only the last two history entries.',
      ],
    },
    {
      title: 'Turning a PATCH body into $set and $unset with dot notation',
      level: 'advanced',
      language: 'javascript',
      filename: 'patch-to-update.js',
      code: `const ALLOWED = new Set(['name', 'bio', 'social.github', 'social.linkedin', 'preferences.theme']);

function flatten(obj, prefix = '') {
  const out = {};
  for (const [key, value] of Object.entries(obj)) {
    const path = prefix ? \`\${prefix}.\${key}\` : key;
    if (value !== null && typeof value === 'object' && !Array.isArray(value)) Object.assign(out, flatten(value, path));
    else out[path] = value;
  }
  return out;
}

function toUpdate(body) {
  const $set = {};
  const $unset = {};
  const rejected = [];
  for (const [path, value] of Object.entries(flatten(body))) {
    if (!ALLOWED.has(path)) { rejected.push(path); continue; }
    if (value === null) $unset[path] = '';
    else $set[path] = value;
  }
  const update = {};
  if (Object.keys($set).length) update.$set = $set;
  if (Object.keys($unset).length) update.$unset = $unset;
  return { update, rejected };
}

const body = { bio: 'Backend learner', social: { github: 'asha-dev', linkedin: null }, role: 'admin', preferences: { theme: 'dark' } };
const { update, rejected } = toUpdate(body);
console.log(JSON.stringify(update, null, 2));
console.log('rejected:', rejected);`,
      output: `{
  "$set": {
    "bio": "Backend learner",
    "social.github": "asha-dev",
    "preferences.theme": "dark"
  },
  "$unset": {
    "social.linkedin": ""
  }
}
rejected: [ 'role' ]`,
      runnable: true,
      steps: [
        'Flattening to dot paths means a PATCH of `social.github` keeps `social.linkedin` unless the client explicitly sends `null`.',
        'Sending the nested object with `$set: { social: {...} }` instead would replace the whole `social` sub-document.',
        'The allowlist rejects `role`, so a profile update can never promote a user to admin.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Read the document, change it in JavaScript, save it back', note: 'Lost updates under concurrency; use $inc, $push and other operators.' },
    { code: '$set on a whole sub-document for a partial change', note: 'Other nested fields are erased; use dot notation.' },
    { code: 'Unbounded $push', note: 'Arrays grow towards 16 MB; use $slice or a separate collection.' },
  ],
  realWorld: [
    'TUC records quiz attempts with `$push: { attempts: { $each: [attempt], $slice: -20 } }` and `$max: { bestScore: score }`, keeping the last 20 attempts and the best score in one atomic update.',
  ],
  mistakes: [
    { mistake: 'Using $push for set-like data.', fix: 'Duplicates appear; use $addToSet.' },
    { mistake: 'Forgetting arrayFilters when using $[name].', fix: 'The update errors; supply a matching arrayFilters entry.' },
  ],
  bestPractices: [
    'Use operators for every partial update.',
    'Cap arrays with $slice to keep documents bounded.',
    'Prefer $addToSet for set-like arrays such as tags or bookmarks.',
  ],
  interview: [
    { level: 'beginner', question: 'What do $set and $unset do?', answer: '$set assigns values to fields, creating them and any missing parent documents if needed, while $unset removes the listed fields from the document entirely.' },
    { level: 'beginner', question: 'How do $inc, $min and $max help with concurrency?', answer: 'They compute the new value on the server inside one atomic document update, so concurrent requests cannot overwrite each other the way read-modify-write code can.' },
    { level: 'intermediate', question: 'Which update operator avoids duplicates in an array: $push or $addToSet?', answer: '$push always appends, allowing duplicates, while $addToSet appends a value only if an equal value is not already in the array.' },
    { level: 'intermediate', question: 'How does the positional $ operator work?', answer: 'It refers to the first array element matched by the query filter, so `items.$.qty` updates the quantity of the specific item that matched `items.sku` in the filter.' },
    { level: 'advanced', question: 'When do you need arrayFilters?', answer: 'When updating only the array elements that satisfy a condition using the `$[identifier]` filtered positional operator, for example raising all scores below a threshold.' },
    { level: 'scenario', question: 'Two requests add points to the same student at the same moment and one addition is lost. How do you fix it?', answer: 'Replace the find-modify-save logic with a single `updateOne` using `$inc`, which MongoDB applies atomically so both increments are kept.' },
    { level: 'production', question: 'A user\'s activity array grows with every click and the document is now several megabytes. What do you change?', answer: 'Cap the array with `$push` plus `$each` and `$slice`, move the full history into its own collection with an index on userId, and keep only a summary on the user document.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Fields', task: 'Apply eight field operators to a student document.', expected: 'Before and after documents.' },
    { level: 'intermediate', title: 'Cart', task: 'Implement add, increment, remove and clear for a cart array.', expected: 'One update per action.' },
    { level: 'advanced', title: 'Patch', task: 'Build a PATCH handler that maps JSON to dot-notation $set and $unset.', expected: 'Protected fields rejected.' },
  ],
  quiz: [
    { question: 'Which operator only appends if the value is absent?', options: ['$push', '$addToSet', '$each'], answer: 1, explanation: '$addToSet avoids duplicates.' },
    { question: 'Which operator keeps the higher of two values?', options: ['$inc', '$max', '$set'], answer: 1, explanation: '$max updates only if the new value is greater.' },
    { question: 'How do you keep only the last 10 elements when pushing?', options: ['$pop', '$push with $each and $slice: -10', '$pull'], answer: 1, explanation: '$slice caps array length.' },
  ],
  diagrams: ['mongodb-crud'],
};
