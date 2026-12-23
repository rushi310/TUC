import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'mongodb',
  topicId: 'sql-vs-nosql',
  title: 'SQL vs NoSQL',
  level: 'beginner',
  minutes: 12,
  summary: 'Comparing relational SQL databases with NoSQL document databases such as MongoDB 8.0: table rows versus documents, fixed versus flexible schemas, joins versus embedding, transactions on both sides, horizontal scaling, and a practical way to decide which one a project needs.',

  definition: [
    'SQL databases store data in tables with a predefined schema and use SQL with joins and constraints; NoSQL is a family of non-relational databases, and MongoDB is a document database that stores flexible BSON documents queried with its own API.',
  ],
  why: [
    'Interviewers expect you to justify a database choice instead of reciting slogans such as "NoSQL scales"; the right answer depends on the shape of the data, the queries, consistency needs and team experience.',
  ],
  internals: [
    'SQL: rows and columns, `CREATE TABLE` defines types, foreign keys and constraints keep references valid, and joins combine tables at query time.',
    'MongoDB: documents in collections, fields can differ between documents, nested objects and arrays are first-class, and data read together is usually stored together.',
    'Schema flexibility is not schema absence: MongoDB supports JSON Schema validation, and Mongoose adds schemas in the application.',
    'Both support multi-record ACID transactions: relational databases always have, and MongoDB has supported multi-document transactions since version 4.0 on replica sets.',
    'MongoDB scales horizontally with sharding built in; relational databases usually scale vertically first and use replicas, partitioning or extensions for horizontal scale.',
    'Choose relational for heavily relational data with many ad-hoc joins and strict constraints (accounting, inventory); choose documents for hierarchical, evolving data read as a unit (catalogues, user profiles, content).',
  ],
  syntax: [
    {
      title: 'SQL and MongoDB side by side',
      level: 'beginner',
      language: 'text',
      code: `SQL                                   MongoDB
CREATE TABLE students (...)           (collection created on first insert)
INSERT INTO students VALUES (...)     db.students.insertOne({ ... })
SELECT * FROM students WHERE age > 20 db.students.find({ age: { $gt: 20 } })
UPDATE students SET age = 21 WHERE …  db.students.updateOne({ … }, { $set: { age: 21 } })
DELETE FROM students WHERE …          db.students.deleteOne({ … })
JOIN                                  $lookup (or embed the data)`,
    },
  ],
  examples: [
    {
      title: 'A student with courses: SQL rows versus a MongoDB document',
      level: 'beginner',
      language: 'text',
      filename: 'comparison.txt',
      code: `-- SQL (PostgreSQL)
CREATE TABLE students (id SERIAL PRIMARY KEY, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL);
CREATE TABLE enrollments (student_id INT REFERENCES students(id), course TEXT NOT NULL);
SELECT s.name, e.course FROM students s JOIN enrollments e ON e.student_id = s.id WHERE s.email = 'asha@tuc.dev';

// MongoDB (mongosh)
db.students.insertOne({ name: 'Asha', email: 'asha@tuc.dev', courses: ['Node.js', 'MongoDB'] })
db.students.findOne({ email: 'asha@tuc.dev' }, { name: 1, courses: 1, _id: 0 })`,
      output: `SQL result:
 name | course
 Asha | Node.js
 Asha | MongoDB
MongoDB result:
{ name: 'Asha', courses: [ 'Node.js', 'MongoDB' ] }`,
      steps: [
        'SQL returns one row per enrollment because the join multiplies the student row; the application then groups the rows.',
        'MongoDB returns the student with an embedded array in one read and no join.',
        'If courses had their own price, schedule and instructor shared by many students, a separate courses collection with references would be better.',
      ],
    },
    {
      title: 'Flexible documents still need validation',
      level: 'intermediate',
      language: 'javascript',
      filename: 'validator.js',
      code: `db.createCollection('students', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['name', 'email'],
      properties: {
        name: { bsonType: 'string', minLength: 2 },
        email: { bsonType: 'string', pattern: '^.+@.+$' },
        courses: { bsonType: 'array', items: { bsonType: 'string' } },
      },
    },
  },
})
db.students.insertOne({ name: 'Ravi', email: 'ravi@tuc.dev' })
db.students.insertOne({ name: 'R' })`,
      output: `{ ok: 1 }
{ acknowledged: true, insertedId: ObjectId('...') }
MongoServerError: Document failed validation`,
      steps: [
        'The collection accepts documents with or without `courses`, but rejects ones missing the required fields or breaking the types.',
        'The second insert fails because `email` is missing and `name` is shorter than 2 characters; the full error lists the failing rules.',
        'Server-side validation protects data even when a script or another service bypasses the Express API.',
      ],
    },
    {
      title: 'Choosing a database from the access patterns',
      level: 'advanced',
      language: 'javascript',
      filename: 'decide.js',
      code: `const features = [
  { name: 'Course catalogue with nested modules', joinsAcrossEntities: 'few', schemaChanges: 'often', strictConstraints: false },
  { name: 'Double-entry fee ledger', joinsAcrossEntities: 'many', schemaChanges: 'rarely', strictConstraints: true },
  { name: 'User lesson progress and notes', joinsAcrossEntities: 'few', schemaChanges: 'sometimes', strictConstraints: false },
  { name: 'Ad-hoc reports across 20 related tables', joinsAcrossEntities: 'many', schemaChanges: 'rarely', strictConstraints: true },
];

function suggest(f) {
  let relational = 0;
  if (f.joinsAcrossEntities === 'many') relational += 2;
  if (f.strictConstraints) relational += 2;
  if (f.schemaChanges === 'often') relational -= 1;
  return relational >= 2 ? 'relational (SQL)' : 'document (MongoDB)';
}

for (const f of features) console.log(\`\${f.name.padEnd(40)} -> \${suggest(f)}\`);`,
      output: `Course catalogue with nested modules     -> document (MongoDB)
Double-entry fee ledger                  -> relational (SQL)
User lesson progress and notes           -> document (MongoDB)
Ad-hoc reports across 20 related tables  -> relational (SQL)`,
      runnable: true,
      steps: [
        'The scoring is a deliberately simple teaching heuristic, not a rule: it shows which questions to ask about each feature.',
        'Many cross-entity joins and strict constraints push towards SQL; hierarchical data read as a unit pushes towards documents.',
        'Real systems often use both, for example MongoDB for content and PostgreSQL for billing.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Saying NoSQL databases do not support transactions', note: 'Outdated; MongoDB has multi-document ACID transactions.' },
    { code: 'Copying a normalised SQL design into MongoDB', note: 'Many references and $lookups; design around reads instead.' },
    { code: 'Skipping validation because the schema is flexible', note: 'Inconsistent documents; use $jsonSchema or Mongoose schemas.' },
  ],
  realWorld: [
    'TUC\'s syllabus and lesson progress are document-shaped (a user\'s progress map, notes per lesson), so MongoDB fits; a payroll system with strict double-entry rules would suit PostgreSQL better.',
  ],
  mistakes: [
    { mistake: 'Choosing MongoDB only because JSON is familiar.', fix: 'Check the joins and constraints the domain really needs.' },
    { mistake: 'Believing SQL databases cannot scale.', fix: 'Replicas, partitioning and good indexing take them very far.' },
  ],
  bestPractices: [
    'Decide from access patterns and consistency needs.',
    'Validate document shapes even in a flexible database.',
    'Do not assume NoSQL means no transactions or SQL means no scale.',
  ],
  interview: [
    { level: 'beginner', question: 'What are the main differences between SQL and MongoDB?', answer: 'SQL stores rows in tables with a fixed schema and joins related tables, while MongoDB stores flexible nested documents in collections, encourages storing related data together and scales out with built-in sharding.' },
    { level: 'beginner', question: 'Does MongoDB support ACID transactions?', answer: 'Yes. Single-document operations have always been atomic, and since MongoDB 4.0 multi-document transactions are supported on replica sets, extended to sharded clusters in 4.2.' },
    { level: 'intermediate', question: 'What does schema flexibility mean in MongoDB?', answer: 'Documents in the same collection may have different fields, so the shape can evolve without migrations, but applications should still enforce structure with JSON Schema validation or Mongoose.' },
    { level: 'intermediate', question: 'When would you choose a relational database over MongoDB?', answer: 'When data is highly relational with many-to-many joins, ad-hoc reporting across entities, strict referential integrity and constraints, such as accounting ledgers or inventory systems.' },
    { level: 'advanced', question: 'When is MongoDB a good fit?', answer: 'When entities are hierarchical and read as a whole, the shape evolves quickly, writes are high volume or horizontal scaling is needed, such as catalogues, content, profiles and event data.' },
    { level: 'scenario', question: 'Your team migrated a SQL schema table-by-table into MongoDB collections and now every page needs five $lookups. What went wrong?', answer: 'They kept a normalised relational design instead of modelling around access patterns; embedding data that is read together would remove most lookups.' },
    { level: 'production', question: 'A product needs both a flexible course catalogue and an audited payments ledger. What would you propose?', answer: 'Use the strengths of each: documents for the evolving catalogue and a relational store, or carefully designed MongoDB transactions with constraints and audits, for the ledger.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Compare', task: 'Write a comparison table of five features of SQL and MongoDB.', expected: 'Each row backed by an example.' },
    { level: 'intermediate', title: 'Translate', task: 'Translate a three-table SQL schema into MongoDB documents.', expected: 'Explain each embed or reference.' },
    { level: 'advanced', title: 'Decide', task: 'Recommend a database for three project briefs.', expected: 'Reasons tied to access patterns.' },
  ],
  quiz: [
    { question: 'What does MongoDB store in collections?', options: ['Rows', 'Documents', 'Tables'], answer: 1, explanation: 'MongoDB collections hold BSON documents.' },
    { question: 'Since which version does MongoDB support multi-document transactions?', options: ['2.6', '4.0', '8.0'], answer: 1, explanation: 'Version 4.0 added them on replica sets.' },
    { question: 'Which data suits a relational database best?', options: ['Nested catalogue content', 'A ledger with strict constraints and many joins', 'Session tokens'], answer: 1, explanation: 'Strict relational integrity favours SQL.' },
  ],
  diagrams: [],
};
