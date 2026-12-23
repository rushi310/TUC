import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'mongodb',
  topicId: 'mongoose',
  title: 'Mongoose',
  level: 'intermediate',
  minutes: 12,
  summary: 'An introduction to Mongoose 8.x, the object data modelling (ODM) library for MongoDB in Node.js: what it adds on top of the official MongoDB driver (schemas, casting, validation, middleware, population), installing it, a first model, and when the plain driver is the better choice.',

  definition: [
    'Mongoose is a Node.js library that lets you define schemas for MongoDB collections and work with documents through models that cast types, apply defaults, validate data and run hooks before talking to the database through the official MongoDB driver.',
  ],
  why: [
    'MongoDB itself accepts any document shape, so without a layer that enforces structure, typos and wrong types reach the database; Mongoose gives an Express API one place to define and enforce the shape of each collection.',
  ],
  internals: [
    'Install with `npm install mongoose`; Mongoose 8 requires Node.js 16 or later and bundles MongoDB Node driver 6.',
    'A Schema describes paths, types and rules; `mongoose.model(\'Student\', schema)` compiles a Model bound to the `students` collection; each document is an instance of the model.',
    'Casting: values are converted to the schema type, so `\'21\'` becomes `21` for a Number path, and a value that cannot be cast raises a CastError.',
    'Strict mode (default) silently drops fields not in the schema when saving, which also blocks unexpected fields such as `role` from request bodies.',
    'Driver versus Mongoose: the driver is thinner and faster for bulk or schema-less work; Mongoose adds structure, validation and hooks at some overhead; both can be used in the same project.',
  ],
  syntax: [
    {
      title: 'Connect, schema, model',
      level: 'beginner',
      language: 'javascript',
      code: `import mongoose from 'mongoose'
await mongoose.connect(process.env.MONGODB_URI)
const studentSchema = new mongoose.Schema({ name: String, email: String })
const Student = mongoose.model('Student', studentSchema)
await Student.create({ name: 'Asha', email: 'asha@example.com' })`,
    },
  ],
  examples: [
    {
      title: 'A first schema, model and document',
      level: 'beginner',
      language: 'javascript',
      filename: 'first-model.js',
      code: `const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  age: Number,
  active: { type: Boolean, default: true },
});
const Student = mongoose.model('Student', studentSchema);

(async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  const doc = await Student.create({ name: '  Asha ', age: '21', role: 'admin' });
  console.log(doc.toObject());
  console.log(Student.collection.collectionName);
  await mongoose.disconnect();
})();`,
      output: `{ name: 'Asha', age: 21, active: true, _id: new ObjectId('...'), __v: 0 }
students`,
      steps: [
        '`trim` removed the spaces, `\'21\'` was cast to the number 21, and `active` received its default.',
        '`role` is not in the schema, so strict mode dropped it.',
        'The model name `Student` maps to the pluralised, lowercased collection `students`; `__v` is the version key Mongoose adds.',
      ],
    },
    {
      title: 'What an ODM does: casting, defaults and validation in plain JavaScript',
      level: 'intermediate',
      language: 'javascript',
      filename: 'mini-odm.js',
      code: `const schema = {
  name: { type: String, required: true, trim: true },
  age: { type: Number, min: 16 },
  active: { type: Boolean, default: true },
};

function castValue(type, value) {
  if (type === Number) {
    const n = Number(value);
    if (Number.isNaN(n)) throw new Error(\`Cast to Number failed for value "\${value}"\`);
    return n;
  }
  if (type === Boolean) return value === true || value === 'true';
  return String(value);
}

function build(input) {
  const doc = {};
  const errors = [];
  for (const [path, opts] of Object.entries(schema)) {
    let value = input[path];
    if (value === undefined && 'default' in opts) value = opts.default;
    if (value === undefined) { if (opts.required) errors.push(\`\${path} is required\`); continue; }
    try { value = castValue(opts.type, value); } catch (e) { errors.push(e.message); continue; }
    if (opts.trim) value = value.trim();
    if (opts.min !== undefined && value < opts.min) errors.push(\`\${path} (\${value}) is less than \${opts.min}\`);
    doc[path] = value;
  }
  return errors.length ? { errors } : { doc };
}

for (const input of [{ name: '  Asha ', age: '21', role: 'admin' }, { age: 'twelve' }, { name: 'Ravi', age: 14, active: 'false' }]) {
  const r = build(input);
  console.log(r.errors ? 'errors: ' + r.errors.join('; ') : r.doc);
}`,
      output: `{ name: 'Asha', age: 21, active: true }
errors: name is required; Cast to Number failed for value "twelve"
errors: age (14) is less than 16`,
      runnable: true,
      steps: [
        'Only paths declared in the schema are copied, which is why `role` disappears, just as in Mongoose strict mode.',
        'Collecting every error instead of stopping at the first mirrors Mongoose\'s ValidationError, which lists all failing paths.',
        'This is a teaching model; real Mongoose also handles nested paths, arrays, ObjectIds, custom validators and async validation.',
      ],
    },
    {
      title: 'Choosing between the driver and Mongoose',
      level: 'advanced',
      language: 'javascript',
      filename: 'driver-vs-mongoose.js',
      code: `// Native driver: no schema, no casting, maximum control
const { MongoClient } = require('mongodb');
const client = new MongoClient(process.env.MONGODB_URI);
const events = client.db('tuc').collection('events');
await events.insertMany(bigBatch, { ordered: false });          // bulk analytics import

// Mongoose: schema, casting, validation and hooks for application data
const Student = require('./models/student.model');
await Student.create(req.body);                                   // validated, cast, hooks run

// Mongoose models expose the underlying driver collection when needed
await Student.collection.createIndex({ email: 1 }, { unique: true });`,
      output: `Driver insertMany: 50000 events written, no validation or casting applied
Mongoose create: ValidationError raised for missing name before any network call
Student.collection.createIndex: email_1`,
      steps: [
        'Bulk imports of schema-less events are faster and simpler with the driver.',
        'Request-driven application data benefits from Mongoose validation and defaults.',
        'The output lines describe the behaviour for a 50 000 event batch and an invalid student body; they are not literal console output.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Treating Mongoose validation as API input validation', note: 'Error messages leak schema details and unknown fields are dropped silently; validate requests too.' },
    { code: 'Hydrating full documents for large read-only lists', note: 'Slower and memory heavy; use .lean().' },
    { code: 'Mixing several Mongoose versions in one app', note: 'Models registered on different instances; use one dependency.' },
  ],
  realWorld: [
    'TUC\'s backend uses Mongoose models for users, progress, bookmarks and notes so every write is validated against one schema per collection.',
  ],
  mistakes: [
    { mistake: 'Assuming Mongoose creates the database schema in MongoDB.', fix: 'Schemas live only in your Node process unless you add JSON Schema validation.' },
    { mistake: 'Expecting unique: true to be a validator.', fix: 'It creates a unique index; handle error 11000.' },
  ],
  bestPractices: [
    'Keep schemas in their own module per model.',
    'Let Mongoose cast and validate, then still validate requests at the API boundary.',
    'Use .lean() for read-only queries.',
  ],
  interview: [
    { level: 'beginner', question: 'What is Mongoose?', answer: 'An object data modelling library for Node.js that adds schemas, type casting, validation, middleware and population on top of the official MongoDB driver.' },
    { level: 'beginner', question: 'What is the difference between a schema and a model?', answer: 'A schema describes the paths, types and rules of documents, while a model is the compiled class bound to a collection that you use to query and create documents.' },
    { level: 'intermediate', question: 'What does casting mean in Mongoose?', answer: 'Converting incoming values to the schema type, such as the string \'21\' to the number 21, and raising a CastError when the conversion is impossible.' },
    { level: 'intermediate', question: 'What does strict mode do?', answer: 'When saving, fields that are not declared in the schema are silently removed, which keeps documents consistent and drops unexpected request fields.' },
    { level: 'advanced', question: 'When would you use the native driver instead of Mongoose?', answer: 'For bulk imports, analytics, schema-less or highly dynamic data, and performance-critical paths where schema casting and hydration add unwanted overhead.' },
    { level: 'scenario', question: 'A teammate wants to remove Mongoose because "MongoDB is schemaless". How do you respond?', answer: 'The database is flexible but the application still has a shape; Mongoose or JSON Schema validation keeps data consistent, and the driver can still be used where flexibility matters.' },
    { level: 'production', question: 'Why does a document saved through Mongoose have a __v field?', answer: 'It is the version key Mongoose uses for optimistic concurrency on array changes; it increments when arrays are modified and can be renamed or disabled in schema options.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Model', task: 'Create Student and Batch models and insert sample data.', expected: 'Documents cast and defaulted.' },
    { level: 'intermediate', title: 'Compare', task: 'Implement the same insert with the driver and with Mongoose.', expected: 'Differences documented.' },
    { level: 'advanced', title: 'Strict', task: 'Show strict mode dropping an unknown field.', expected: 'Saved document printed.' },
  ],
  quiz: [
    { question: 'What does Mongoose add to the MongoDB driver?', options: ['A new database engine', 'Schemas, casting and validation', 'SQL support'], answer: 1, explanation: 'It is an ODM on top of the driver.' },
    { question: 'What happens to unknown fields in strict mode?', options: ['They cause an error', 'They are dropped', 'They are stored'], answer: 1, explanation: 'Strict mode drops them.' },
    { question: 'Which collection does model \'Student\' use by default?', options: ['Student', 'students', 'student_collection'], answer: 1, explanation: 'Model names are pluralised and lowercased.' },
  ],
  diagrams: [],
};
