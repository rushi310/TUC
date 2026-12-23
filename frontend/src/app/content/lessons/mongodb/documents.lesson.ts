import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'mongodb',
  topicId: 'documents',
  title: 'Databases, Collections and Documents',
  level: 'beginner',
  minutes: 12,
  summary: 'The MongoDB 8.0 data hierarchy: a server holds databases, a database holds collections, a collection holds documents; plus the rules for field names, the mandatory `_id` field, how ObjectId values are built and what they reveal, and the 16 MB document size limit.',

  definition: [
    'A document is a set of field-value pairs stored as BSON, similar to a JSON object; documents are grouped into collections, collections into databases, and every document has a unique `_id` that acts as its primary key.',
  ],
  why: [
    'Every query, index and schema decision works on these three levels; misunderstanding `_id` or the document limit leads to duplicate records, broken references and documents that grow until writes fail.',
  ],
  internals: [
    'A database is a namespace for collections with its own users and files; names are case-sensitive and cannot contain `/\\. "$` and similar characters.',
    'Collections are created automatically on first insert or explicitly with `db.createCollection()` when you need options such as validation or capped size.',
    'Every document must have a unique `_id`; if you do not supply one the driver generates an ObjectId. `_id` is immutable and has a unique index.',
    'An ObjectId is 12 bytes: a 4-byte timestamp in seconds, a 5-byte random value unique to the process, and a 3-byte incrementing counter, so `id.getTimestamp()` returns its creation time.',
    'Field names are strings; avoid leading `$` and dots in names, and keep names short but readable because every document stores its field names.',
    'A single document cannot exceed 16 MB; large files go to GridFS or object storage, and unbounded arrays should become their own collection.',
  ],
  syntax: [
    {
      title: 'Document shape',
      level: 'beginner',
      language: 'javascript',
      code: `db.courses.insertOne({
  _id: ObjectId(),                // added automatically when omitted
  title: 'Node.js Basics',        // string
  fee: 4999,                      // number
  tags: ['node', 'backend'],      // array
  mentor: { name: 'Ravi' },       // embedded document
  startsOn: new Date('2026-07-01'),
})`,
    },
  ],
  examples: [
    {
      title: 'Creating a database, a collection and documents',
      level: 'beginner',
      language: 'text',
      filename: 'hierarchy.mongosh.js',
      code: `use tuc
db.students.insertMany([
  { name: 'Asha', email: 'asha@tuc.dev', batch: 'B1' },
  { _id: 'stu-002', name: 'Ravi', email: 'ravi@tuc.dev' },
])
db.students.find({}, { name: 1 })`,
      output: `switched to db tuc
{
  acknowledged: true,
  insertedIds: { '0': ObjectId('...'), '1': 'stu-002' }
}
[
  { _id: ObjectId('...'), name: 'Asha' },
  { _id: 'stu-002', name: 'Ravi' }
]`,
      steps: [
        'The first document gets a generated ObjectId; the second uses a string `_id` supplied by the application.',
        'The two documents have different fields (only Asha has `batch`), which MongoDB allows.',
        '`_id` is returned by default even when the projection asks only for `name`.',
      ],
    },
    {
      title: 'Decoding an ObjectId',
      level: 'intermediate',
      language: 'javascript',
      filename: 'objectid.js',
      code: `function decodeObjectId(hex) {
  if (!/^[0-9a-f]{24}$/i.test(hex)) throw new Error('not a 24-character hex ObjectId');
  const bytes = Buffer.from(hex, 'hex');
  return {
    createdAt: new Date(bytes.readUInt32BE(0) * 1000).toISOString(),
    random: bytes.subarray(4, 9).toString('hex'),
    counter: bytes.readUIntBE(9, 3),
  };
}

const a = '6970b880a1b2c3d4e5000001';
const b = '6970b880a1b2c3d4e5000002';
console.log(decodeObjectId(a));
console.log('same second and process, counter differs:', decodeObjectId(b).counter - decodeObjectId(a).counter);
try { decodeObjectId('12345'); } catch (e) { console.log('invalid:', e.message); }`,
      output: `{
  createdAt: '2026-01-21T11:29:04.000Z',
  random: 'a1b2c3d4e5',
  counter: 1
}
same second and process, counter differs: 1
invalid: not a 24-character hex ObjectId`,
      runnable: true,
      steps: [
        'The first 4 bytes `6970b880` are seconds since 1970, which decode to 21 January 2026, 11:29:04 UTC.',
        'ObjectIds therefore sort roughly by creation time, but they are not secret: anyone can read when a record was created.',
        'The validation regex is the same check you should run before passing a route parameter to `findById`.',
      ],
    },
    {
      title: 'Checking how close a document is to the 16 MB limit',
      level: 'advanced',
      language: 'javascript',
      filename: 'doc-size.js',
      code: `const LIMIT = 16 * 1024 * 1024;

function approxBytes(value) {
  return Buffer.byteLength(JSON.stringify(value));    // JSON size is a rough proxy for BSON size
}

const course = { title: 'MongoDB', reviews: [] };
const review = { userId: '6970b880a1b2c3d4e5000001', rating: 5, text: 'x'.repeat(400), createdAt: '2026-01-21T11:29:04.000Z' };
const perReview = approxBytes(review) + 1;            // plus a comma in the array
console.log('bytes per embedded review:', perReview);
console.log('reviews until the 16 MB limit:', Math.floor((LIMIT - approxBytes(course)) / perReview));
console.log('decision:', 'store reviews in their own collection with a courseId reference');`,
      output: `bytes per embedded review: 498
reviews until the 16 MB limit: 33689
decision: store reviews in their own collection with a courseId reference`,
      runnable: true,
      steps: [
        'Each review serialises to 497 bytes of JSON; embedding them means a popular course eventually hits the 16 MB ceiling and every update rewrites a large document.',
        'In mongosh, `Object.bsonsize(doc)` gives the exact BSON size; JSON length is only an estimate.',
        'Unbounded arrays are the classic reason to move from embedding to referencing.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Using an unvalidated route parameter in findById', note: 'Cast errors or 500s; validate the ObjectId first.' },
    { code: 'Embedding an array that grows forever', note: 'Hits 16 MB and slows updates; use a separate collection.' },
    { code: 'Storing the same field with different types', note: 'Queries and indexes miss documents; keep types consistent.' },
  ],
  realWorld: [
    'TUC\'s users collection holds one document per user with `_id` as an ObjectId, and progress documents reference that `_id` in a `userId` field.',
  ],
  mistakes: [
    { mistake: 'Assuming ObjectIds are secret or unguessable.', fix: 'They reveal creation time; authorise every access.' },
    { mistake: 'Trying to change `_id` with an update.', fix: '`_id` is immutable; insert a new document instead.' },
  ],
  bestPractices: [
    'Let MongoDB generate ObjectIds unless you have a natural unique key.',
    'Keep documents well below 16 MB and avoid unbounded growth.',
    'Use consistent field names and types across documents in a collection.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the hierarchy of data in MongoDB?', answer: 'A deployment contains databases, each database contains collections, and each collection contains BSON documents made of fields and values, including nested documents and arrays.' },
    { level: 'beginner', question: 'What is the `_id` field?', answer: 'It is the mandatory primary key of every document, unique within its collection, immutable once set, automatically indexed and generated as an ObjectId if the application does not provide one.' },
    { level: 'intermediate', question: 'How is an ObjectId structured?', answer: 'It is 12 bytes: a 4-byte creation timestamp in seconds, a 5-byte random value per process and a 3-byte incrementing counter, which makes it unique without central coordination.' },
    { level: 'intermediate', question: 'What is the maximum document size and how do you handle larger data?', answer: '16 MB per document; store large files in GridFS or object storage such as S3 and move growing lists into their own collection.' },
    { level: 'advanced', question: 'Can documents in one collection have different fields?', answer: 'Yes, MongoDB does not require identical shapes, but consistent fields and types make queries and indexes reliable, so schemas are usually enforced by validation or Mongoose.' },
    { level: 'scenario', question: 'A client sends `/courses/abc` and the API crashes with a CastError. How do you fix it?', answer: 'Validate that the parameter is a 24-character hex ObjectId before querying and return 400 or 404 for invalid values instead of letting the cast error become a 500.' },
    { level: 'production', question: 'A product document with embedded comments has become slow to update and is approaching 16 MB. What would you change?', answer: 'Move comments into a separate collection referencing the product id, index that field, paginate comments, and keep only a small summary such as the count or latest few on the product.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Create', task: 'Create a database with two collections and five documents.', expected: 'Commands and outputs recorded.' },
    { level: 'intermediate', title: 'Decode', task: 'Decode the timestamps of three ObjectIds.', expected: 'Dates verified against getTimestamp().' },
    { level: 'advanced', title: 'Limit', task: 'Identify a collection at risk of unbounded growth in a sample schema.', expected: 'Redesign proposed.' },
  ],
  quiz: [
    { question: 'What is the maximum size of a single document?', options: ['1 MB', '16 MB', '64 MB'], answer: 1, explanation: 'BSON documents are limited to 16 MB.' },
    { question: 'Which part of an ObjectId stores creation time?', options: ['The last 3 bytes', 'The first 4 bytes', 'The middle 5 bytes'], answer: 1, explanation: 'The leading 4 bytes are a seconds timestamp.' },
    { question: 'What happens if you insert a document without `_id`?', options: ['The insert fails', 'An ObjectId is generated', '_id is set to null'], answer: 1, explanation: 'Drivers generate an ObjectId automatically.' },
  ],
  diagrams: [],
};
