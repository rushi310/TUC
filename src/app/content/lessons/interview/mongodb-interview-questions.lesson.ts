import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'interview',
  topicId: 'mongodb-interview-questions',
  title: 'MongoDB Interview Questions',
  level: 'intermediate',
  minutes: 100,
  summary: 'MongoDB interview question bank from beginner to production level: documents and BSON, SQL versus MongoDB, query operators such as $in and $nin, projection, null versus missing fields, compound indexes and collection scans, embedding versus referencing, aggregation with $lookup, $unwind and $facet, Mongoose populate and lean, and transactions.',

  definition: [
    'This bank collects the MongoDB questions asked for MEAN, MERN and Node back-end roles: modelling data as documents, writing efficient queries, designing indexes, building aggregation pipelines and knowing when transactions and schema validation are needed.',
  ],
  why: [
    'MongoDB questions reveal whether a candidate designs schemas around queries or just stores JSON; interviewers ask about indexes, explain plans and embedding decisions because those choices decide performance and correctness in production.',
  ],
  internals: [
    'Data model: documents are stored as BSON with types such as ObjectId, Date and Decimal128; a collection does not enforce a schema unless you add JSON Schema validation; documents are limited to 16 MB, which guides embedding decisions.',
    'Querying and indexing: filters with comparison, logical and array operators, projection to return only needed fields, compound indexes following the equality, sort, range rule, explain(\'executionStats\') to spot COLLSCAN, covered queries and TTL and unique indexes.',
    'Advanced: aggregation pipelines ($match, $group, $lookup, $unwind, $facet, $project), embedding for data read together versus referencing for large or shared data, multi-document transactions on replica sets, read and write concerns, and Mongoose populate versus lean.',
  ],
  syntax: [
    {
      title: 'Equality, sort, range rule for compound indexes',
      level: 'advanced',
      language: 'javascript',
      code: `// Query: one student's completed lessons, newest first, after a date
db.progress.find({ userId: uid, status: 'completed', updatedAt: { $gte: since } }).sort({ updatedAt: -1 })

// Index: equality fields first, then the sort field, then range fields
db.progress.createIndex({ userId: 1, status: 1, updatedAt: -1 })
// updatedAt serves both the sort and the range here, so one index covers the whole query.
// Wrong order such as { updatedAt: -1, userId: 1 } scans far more keys.`,
    },
  ],
  examples: [
    {
      title: 'Queries, operators and projection',
      level: 'beginner',
      language: 'javascript',
      filename: 'queries.mongosh.js',
      code: `// mongosh against MongoDB 8 (illustrative): a small enrolments collection
db.enrolments.insertMany([
  { _id: 1, name: 'Asha',  course: 'angular', fee: 45000, tags: ['online'],            mentor: 'Ravi' },
  { _id: 2, name: 'Rohan', course: 'java',    fee: 50000, tags: ['offline', 'weekend'], mentor: null },
  { _id: 3, name: 'Meera', course: 'node',    fee: 40000, tags: ['online', 'weekend'] }
])

// $in / $nin
db.enrolments.find({ course: { $in: ['angular', 'node'] } }, { _id: 0, name: 1 })
db.enrolments.find({ course: { $nin: ['angular', 'node'] } }, { _id: 0, name: 1 })

// Array contains a value, and array contains all values
db.enrolments.find({ tags: 'weekend' }, { _id: 0, name: 1 })
db.enrolments.find({ tags: { $all: ['online', 'weekend'] } }, { _id: 0, name: 1 })

// null versus missing
db.enrolments.find({ mentor: null }, { _id: 0, name: 1 })                 // null OR missing
db.enrolments.find({ mentor: { $exists: false } }, { _id: 0, name: 1 })    // missing only
db.enrolments.find({ mentor: { $type: 'null' } }, { _id: 0, name: 1 })     // stored null only`,
      output: `Output (illustrative, mongosh prints these as documents):
$in angular,node     -> { name: 'Asha' }, { name: 'Meera' }
$nin angular,node    -> { name: 'Rohan' }
tags: 'weekend'      -> { name: 'Rohan' }, { name: 'Meera' }
$all online,weekend  -> { name: 'Meera' }
mentor: null         -> { name: 'Rohan' }, { name: 'Meera' }
$exists: false       -> { name: 'Meera' }
$type: 'null'        -> { name: 'Rohan' }`,
      steps: [
        'Illustrative; run in mongosh connected to a MongoDB 7 or 8 server, or to a free Atlas cluster.',
        'The second argument to find is a projection: 1 includes a field, and _id must be excluded explicitly with 0.',
        'Querying { mentor: null } matches both stored nulls and missing fields, a frequent interview trick; use $exists or $type to tell them apart.',
      ],
    },
    {
      title: 'Finding and fixing a collection scan',
      level: 'intermediate',
      language: 'javascript',
      filename: 'explain.mongosh.js',
      code: `// mongosh against MongoDB 8 (illustrative): 200,000 orders
db.orders.find({ customerId: 'C-1042', status: 'paid' }).sort({ createdAt: -1 }).limit(10)
  .explain('executionStats')

// Before indexing (trimmed):
// winningPlan.stage: 'SORT' <- 'COLLSCAN'
// executionStats: { nReturned: 10, totalKeysExamined: 0, totalDocsExamined: 200000, executionTimeMillis: 180 }

db.orders.createIndex({ customerId: 1, status: 1, createdAt: -1 })

// After indexing (trimmed):
// winningPlan.stage: 'LIMIT' <- 'FETCH' <- 'IXSCAN' { customerId: 1, status: 1, createdAt: -1 }
// executionStats: { nReturned: 10, totalKeysExamined: 10, totalDocsExamined: 10, executionTimeMillis: 1 }

// Check which indexes are actually used before adding more
db.orders.aggregate([{ $indexStats: {} }, { $project: { name: 1, 'accesses.ops': 1 } }])`,
      output: `Result (illustrative; times depend on hardware):
Before: 200,000 documents examined, in-memory sort, about 180 ms.
After: 10 keys and 10 documents examined, no in-memory sort, about 1 ms.`,
      steps: [
        'Illustrative; generate test data with a loop in mongosh, then compare the two explain outputs yourself.',
        'COLLSCAN with totalDocsExamined far above nReturned means the query reads the whole collection; a SORT stage means the index does not provide the order.',
        'The compound index follows the equality, sort, range rule, so the database reads exactly the ten documents it returns; every index also slows writes, so remove unused ones.',
      ],
    },
    {
      title: 'Aggregation with $lookup, $unwind and $facet',
      level: 'advanced',
      language: 'javascript',
      filename: 'report.mongosh.js',
      code: `// mongosh against MongoDB 8 (illustrative): revenue per course plus a paginated list in one query
db.enrolments.aggregate([
  { $match: { status: 'paid', paidAt: { $gte: ISODate('2026-01-01') } } },
  { $lookup: { from: 'courses', localField: 'courseId', foreignField: '_id', as: 'course' } },
  { $unwind: '$course' },                       // one document per enrolment, course as an object
  { $facet: {
      revenueByCourse: [
        { $group: { _id: '$course.title', students: { $sum: 1 }, revenue: { $sum: '$amount' } } },
        { $sort: { revenue: -1 } }
      ],
      latest: [
        { $sort: { paidAt: -1 } },
        { $limit: 2 },
        { $project: { _id: 0, student: '$studentName', course: '$course.title', amount: 1 } }
      ],
      total: [{ $count: 'count' }]
  } }
])`,
      output: `Output (illustrative):
{
  revenueByCourse: [
    { _id: 'Java Full Stack', students: 3, revenue: 150000 },
    { _id: 'MEAN Stack', students: 2, revenue: 90000 }
  ],
  latest: [
    { student: 'Kiran', course: 'MEAN Stack', amount: 45000 },
    { student: 'Asha', course: 'Java Full Stack', amount: 50000 }
  ],
  total: [ { count: 5 } ]
}`,
      steps: [
        'Illustrative; insert sample courses and enrolments documents with matching courseId values to reproduce it.',
        '$match comes first so the index on status and paidAt limits the documents before the expensive $lookup.',
        '$facet runs several sub-pipelines on the same input, which is a common way to return a page of results and totals in one round trip; each facet result must stay under the 16 MB document limit.',
      ],
    },
  ],
  lineByLine: [
    { code: 'db.users.createIndex({ email: 1 }, { unique: true })', note: 'enforces one account per email at the database level' },
    { code: 'db.sessions.createIndex({ createdAt: 1 }, { expireAfterSeconds: 86400 })', note: 'a TTL index that deletes sessions after one day' },
    { code: 'const users = await User.find({ active: true }).select(\'name email\').lean()', note: 'returns plain objects with only needed fields, skipping Mongoose document overhead' },
  ],
  realWorld: [
    'At TUC, MongoDB is the database of the MEAN path and the store planned for this platform\'s progress, bookmarks and notes; these questions match the database round of MEAN stack interviews.',
  ],
  mistakes: [
    { mistake: 'Embedding an array that grows without limit, such as every comment on a post', fix: 'Store unbounded data in its own collection with a reference, and embed only a small recent subset if needed.' },
    { mistake: 'Adding an index on every field', fix: 'Create compound indexes for real query patterns, check usage with $indexStats and remove unused indexes that slow writes.' },
    { mistake: 'Using populate in a loop and causing many round trips', fix: 'Populate once on the query, use $lookup in an aggregation, or denormalise fields that are read together often.' },
  ],
  bestPractices: [
    'Design the schema from the application\'s queries.',
    'Check every important query with explain and add a matching index.',
    'Embed data read together; reference data that grows without limit.',
  ],
  interview: [
    { level: 'beginner', question: 'How is MongoDB different from a SQL database?', answer: 'MongoDB stores flexible JSON-like documents in collections and favours embedding related data, while SQL databases store rows in tables with fixed schemas and use joins across normalised tables.' },
    { level: 'beginner', question: 'What is BSON?', answer: 'Binary JSON, the format MongoDB uses to store documents; it adds types JSON lacks, such as ObjectId, Date, Int64 and Decimal128, and is efficient to traverse.' },
    { level: 'intermediate', question: 'What do $in and $nin do?', answer: '$in matches documents where a field equals any value in a list, and $nin matches where it equals none of them, including documents where the field is missing.' },
    { level: 'intermediate', question: 'What is projection in MongoDB?', answer: 'The second argument to find that chooses which fields to return, reducing network transfer and memory; it can include or exclude fields but not mix both except for _id.' },
    { level: 'advanced', question: 'What is the difference between a null field and a missing field in queries?', answer: 'Querying { field: null } matches documents where the field is null or does not exist; use { $exists: false } for missing only and { $type: \'null\' } for stored nulls only.' },
    { level: 'scenario', question: 'A dashboard query on the orders collection takes seconds. How do you troubleshoot it?', answer: 'Run explain(\'executionStats\'), look for COLLSCAN, in-memory SORT and high docsExamined to returned ratios, then add a compound index matching the filter and sort and verify again.' },
    { level: 'production', question: 'When do you embed documents and when do you reference them?', answer: 'Embed data that is read together, owned by the parent and bounded in size, like an address; reference data that is shared, large, grows without limit or is updated independently.' },
    { level: 'advanced', question: 'What is the difference between populate and lean in Mongoose?', answer: 'populate replaces referenced ids with documents by running extra queries; lean returns plain JavaScript objects without Mongoose documents, which is faster for read-only responses.' },
    { level: 'scenario', question: 'Two requests sometimes create duplicate accounts with the same email. How do you prevent it?', answer: 'Add a unique index on the normalised email so the database rejects the second insert, catch the duplicate key error code 11000 and return 409 Conflict.' },
    { level: 'production', question: 'When do you need multi-document transactions in MongoDB?', answer: 'When several documents or collections must change together atomically, such as debiting one account and crediting another; they need a replica set and should be short, since single-document writes are already atomic.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Schema design', task: 'Design collections for a learning platform with users, courses, progress, notes and quiz results, explaining each embed or reference choice.', expected: 'A written schema with indexes for the five most common queries and the reasoning behind each.' },
    { level: 'intermediate', title: 'Index tuning', task: 'Load 100,000 documents, write five slow queries, and fix each with an index verified by explain output.', expected: 'A table showing documents examined and execution time before and after each index.' },
    { level: 'advanced', title: 'Reporting pipeline', task: 'Write an aggregation that returns monthly revenue, top courses and paginated recent payments in one query with $facet.', expected: 'The pipeline returns correct totals checked against a manual calculation.' },
  ],
  quiz: [
    { question: 'What does db.users.find({ phone: null }) match?', options: ['Only documents where phone is stored as null', 'Only documents without a phone field', 'Documents where phone is null or missing', 'No documents'], answer: 2, explanation: 'A null equality filter matches both stored null values and missing fields.' },
    { question: 'In explain output, what does COLLSCAN indicate?', options: ['The query used a covered index', 'MongoDB read every document in the collection', 'The collection is sharded', 'The query was cached'], answer: 1, explanation: 'COLLSCAN means no index was used, so every document had to be examined.' },
    { question: 'Which data is the best candidate for embedding?', options: ['All comments on a viral post', 'A user\'s shipping address shown with the user', 'Products shared by many orders', 'Log entries that grow every second'], answer: 1, explanation: 'Small, bounded data owned by the parent and read together with it fits embedding.' },
  ],
  diagrams: ['fullstack-architecture'],
};
