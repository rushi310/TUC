import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'mongodb',
  topicId: 'projection',
  title: 'Projection',
  level: 'beginner',
  minutes: 10,
  summary: 'Projection in MongoDB 8.0: returning only the fields a client needs, inclusion versus exclusion, suppressing `_id`, projecting nested fields and array slices with $slice and $elemMatch, why projection reduces network and memory use, and why it is not a substitute for an output allowlist of sensitive fields.',

  definition: [
    'A projection is the second argument to find or findOne (or a $project stage) that specifies which fields the database returns for each matching document.',
  ],
  why: [
    'Returning entire documents sends unnecessary data over the network, slows mobile clients and risks leaking fields such as password hashes or internal notes; projection fixes the size problem and is one layer of the leak problem.',
  ],
  internals: [
    'Inclusion: `{ name: 1, price: 1 }` returns those fields plus `_id`; exclusion: `{ passwordHash: 0 }` returns everything else.',
    'You cannot mix inclusion and exclusion in one projection, except to exclude `_id` from an inclusion: `{ name: 1, _id: 0 }`.',
    'Nested fields use dot notation: `{ \'address.city\': 1 }`; arrays can be cut with `{ comments: { $slice: 5 } }` or `{ $slice: [10, 5] }`.',
    '`{ reviews: { $elemMatch: { verified: true } } }` in a projection returns only the first matching element of the array.',
    'A covered query returns only fields that are in the index used, so MongoDB answers from the index without reading documents; that requires excluding `_id` unless it is in the index.',
    'In Mongoose, `.select(\'name price\')` or `.select(\'-passwordHash\')` builds projections, and `select: false` on a schema path hides a field by default.',
  ],
  syntax: [
    {
      title: 'Projection',
      level: 'beginner',
      language: 'javascript',
      code: `db.students.find({}, { name: 1, email: 1 })          // include (plus _id)
db.students.find({}, { name: 1, _id: 0 })            // include, drop _id
db.students.find({}, { password: 0 })                // exclude
db.students.find({}, { scores: { $slice: 3 } })      // first three array items
db.students.find({}, { 'address.city': 1 })          // nested field`,
    },
  ],
  examples: [
    {
      title: 'Inclusion, exclusion and nested projections',
      level: 'beginner',
      language: 'javascript',
      filename: 'projection.mongosh.js',
      code: `db.users.insertOne({ _id: 1, name: 'Asha', email: 'asha@tuc.dev', passwordHash: '$2b$12$...', address: { city: 'Pune', pin: '411001' }, roles: ['student'] })
db.users.findOne({ _id: 1 }, { name: 1, 'address.city': 1 })
db.users.findOne({ _id: 1 }, { name: 1, _id: 0 })
db.users.findOne({ _id: 1 }, { passwordHash: 0, address: 0 })
db.users.findOne({ _id: 1 }, { name: 1, passwordHash: 0 })`,
      output: `{ _id: 1, name: 'Asha', address: { city: 'Pune' } }
{ name: 'Asha' }
{ _id: 1, name: 'Asha', email: 'asha@tuc.dev', roles: [ 'student' ] }
MongoServerError: Cannot do exclusion on field passwordHash in inclusion projection`,
      steps: [
        'Only the final query results are shown; the acknowledgement documents printed by the insert and update calls are omitted.',
        'Inclusion projections return `_id` unless you exclude it explicitly.',
        'Exclusion keeps every other field, so a newly added secret field would be returned until someone remembers to exclude it.',
        'Mixing inclusion and exclusion (other than `_id`) is rejected by the server.',
      ],
    },
    {
      title: 'Projecting array slices and the first matching element',
      level: 'intermediate',
      language: 'javascript',
      filename: 'array-projection.mongosh.js',
      code: `db.courses.insertOne({
  _id: 'node', title: 'Node.js',
  lessons: ['intro', 'modules', 'fs', 'events', 'streams', 'http'],
  reviews: [{ user: 'a', verified: false, score: 3 }, { user: 'b', verified: true, score: 5 }, { user: 'c', verified: true, score: 4 }],
})
db.courses.findOne({ _id: 'node' }, { title: 1, lessons: { $slice: 2 }, _id: 0, reviews: 0 })
db.courses.findOne({ _id: 'node' }, { lessons: { $slice: [2, 3] }, _id: 0, title: 0, reviews: 0 })
db.courses.findOne({ _id: 'node' }, { reviews: { $elemMatch: { verified: true } }, _id: 0 })`,
      output: `{ title: 'Node.js', lessons: [ 'intro', 'modules' ] }
{ lessons: [ 'fs', 'events', 'streams' ] }
{ reviews: [ { user: 'b', verified: true, score: 5 } ] }`,
      steps: [
        'Only the final query results are shown; the acknowledgement documents printed by the insert and update calls are omitted.',
        '`$slice: 2` returns the first two lessons; `$slice: [2, 3]` skips two and returns three, which is a simple way to page through an embedded array.',
        '`$slice` counts as neither inclusion nor exclusion, so it combines with either style.',
        'The `$elemMatch` projection returns only the first verified review, not all of them; use an aggregation `$filter` to return every match.',
      ],
    },
    {
      title: 'Sparse fieldsets with an allowlist',
      level: 'advanced',
      language: 'javascript',
      filename: 'fields-param.js',
      code: `const PUBLIC_FIELDS = ['title', 'level', 'minutes', 'domainId', 'summary'];
const DEFAULT_FIELDS = ['title', 'level', 'minutes'];

function projectionFromQuery(fieldsParam) {
  const requested = typeof fieldsParam === 'string' ? fieldsParam.split(',').map((f) => f.trim()).filter(Boolean) : DEFAULT_FIELDS;
  const unknown = requested.filter((f) => !PUBLIC_FIELDS.includes(f));
  if (unknown.length) return { error: \`unknown fields: \${unknown.join(', ')}\` };
  return { projection: Object.fromEntries([...requested.map((f) => [f, 1]), ['_id', 1]]) };
}

console.log(projectionFromQuery(undefined));
console.log(projectionFromQuery('title,summary'));
console.log(projectionFromQuery('title,authorEmail,passwordHash'));
console.log(projectionFromQuery(['title', 'summary']));`,
      output: `{ projection: { title: 1, level: 1, minutes: 1, _id: 1 } }
{ projection: { title: 1, summary: 1, _id: 1 } }
{ error: 'unknown fields: authorEmail, passwordHash' }
{ projection: { title: 1, level: 1, minutes: 1, _id: 1 } }`,
      runnable: true,
      steps: [
        'Clients can ask for fewer fields (`?fields=title,summary`) but never for fields outside the public allowlist.',
        'An array value, which Express produces for `?fields=a&fields=b`, is not a string, so the default projection is used instead of crashing.',
        'Projection reduces payload size; hiding secrets still needs `select: false` or a response mapper, because a future code path may forget the projection.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Returning full documents from list endpoints', note: 'Large payloads and leaked fields; project only needed fields.' },
    { code: 'Relying on exclusion projections to hide secrets', note: 'New sensitive fields leak automatically; use inclusion or select: false.' },
    { code: 'Mixing inclusion and exclusion', note: 'Server error; use one style plus optional _id: 0.' },
  ],
  realWorld: [
    'TUC\'s course list returns only `title`, `level`, `minutes` and `domainId`, and the users collection marks `passwordHash` with `select: false` so it is never loaded unless the login handler explicitly asks for it.',
  ],
  mistakes: [
    { mistake: 'Expecting the $elemMatch projection to return all matches.', fix: 'It returns only the first; use $filter in aggregation.' },
    { mistake: 'Forgetting that _id is included by default.', fix: 'Add _id: 0 when the client must not see it or for covered queries.' },
  ],
  bestPractices: [
    'Project list endpoints down to what the UI shows.',
    'Hide secrets by default at the schema level.',
    'Still map responses through a DTO or allowlist.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a projection in MongoDB?', answer: 'The optional second argument of find or a $project stage that lists which fields to include or exclude, so the server returns only the data the client needs.' },
    { level: 'beginner', question: 'Can you mix inclusion and exclusion in a projection?', answer: 'No, a projection is either inclusive or exclusive; the only exception is excluding _id from an inclusion projection with `_id: 0`.' },
    { level: 'intermediate', question: 'How do you return part of an embedded array?', answer: 'Use `$slice` with a count or a [skip, limit] pair in the projection, or `$elemMatch` to return the first element matching a condition.' },
    { level: 'intermediate', question: 'What is a covered query?', answer: 'A query whose filter and projected fields are all in one index, so MongoDB returns results from the index alone without fetching documents, shown as no FETCH stage in explain.' },
    { level: 'advanced', question: 'How do you hide a password hash in Mongoose?', answer: 'Mark the schema path with `select: false` so queries never load it by default, and explicitly add `.select(\'+passwordHash\')` only in the login flow.' },
    { level: 'scenario', question: 'A mobile app\'s course list endpoint returns 2 MB per page. How do you reduce it?', answer: 'Project only the fields the list displays, move large content such as lesson bodies to the detail endpoint, page the results and compress responses.' },
    { level: 'production', question: 'After adding an `internalNotes` field, it started appearing in API responses. Why, and how do you prevent it in future?', answer: 'The endpoint used an exclusion projection or none, so new fields pass through; switch to inclusion projections or select: false and map responses through an explicit DTO.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Project', task: 'Rewrite three endpoints to use inclusion projections.', expected: 'Payload sizes before and after.' },
    { level: 'intermediate', title: 'Arrays', task: 'Page through an embedded array with $slice.', expected: 'Pages verified.' },
    { level: 'advanced', title: 'Secrets', task: 'Add select: false to sensitive Mongoose fields and test login still works.', expected: 'Hash never appears in responses.' },
  ],
  quiz: [
    { question: 'What does { name: 1 } return besides name?', options: ['Nothing', '_id', 'All fields'], answer: 1, explanation: '_id is included unless excluded.' },
    { question: 'Which projection returns only the first matching array element?', options: ['$slice', '$elemMatch', '$all'], answer: 1, explanation: '$elemMatch in projection returns the first match.' },
    { question: 'Which projection is invalid?', options: ['{ name: 1, _id: 0 }', '{ name: 1, email: 0 }', '{ email: 0 }'], answer: 1, explanation: 'Inclusion and exclusion cannot mix except _id.' },
  ],
  diagrams: [],
};
