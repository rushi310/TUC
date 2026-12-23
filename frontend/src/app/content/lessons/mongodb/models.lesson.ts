import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'mongodb',
  topicId: 'models',
  title: 'Models',
  level: 'intermediate',
  minutes: 12,
  summary: 'Mongoose 8.x models: compiling a model from a schema, model naming and collection names, creating documents with new and save, static query methods (find, findOne, findById, countDocuments, exists), queries as lazy, chainable, thenable objects, and organising models in an Express project.',

  definition: [
    'A Mongoose model is a constructor compiled from a schema and bound to a collection; its static methods build queries and its instances are documents that can be validated and saved.',
  ],
  why: [
    'Every database operation in a Mongoose app goes through models, so understanding when queries execute, what they return and how models are registered prevents double execution, missing awaits and duplicate model errors.',
  ],
  internals: [
    '`const Student = mongoose.model(\'Student\', studentSchema)` registers the model on the default connection; calling it again with the same name throws OverwriteModelError, so define each model once in its own module.',
    'Collection name: the model name lowercased and pluralised (`Student` → `students`, `Person` → `people`), or set explicitly with the `collection` schema option.',
    '`new Student(data)` creates an unsaved document; `await doc.save()` validates and inserts it; `Student.create(data)` does both.',
    'Query methods such as `find`, `findOne`, `findById`, `countDocuments` and `exists` return Query objects; nothing is sent to MongoDB until you `await` the query or call `.exec()`.',
    'Queries are chainable (`.where()`, `.select()`, `.sort()`, `.limit()`, `.lean()`) and can only be executed once; executing the same Query twice throws "Query was already executed".',
    '`Student.exists(filter)` resolves to `{ _id }` or `null`, a cheap existence check.',
  ],
  syntax: [
    {
      title: 'Model methods',
      level: 'beginner',
      language: 'javascript',
      code: `const Student = mongoose.model('Student', schema)   // collection: students
await Student.create(data)
await Student.find(filter).select('name email').sort({ name: 1 }).limit(10)
await Student.findById(id)
await Student.findByIdAndUpdate(id, update, { new: true, runValidators: true })
await Student.deleteOne({ _id: id })`,
    },
  ],
  examples: [
    {
      title: 'Creating documents and basic model queries',
      level: 'beginner',
      language: 'javascript',
      filename: 'models.js',
      code: `const Student = require('./models/student.model');

const s = new Student({ name: 'Asha', email: 'asha@tuc.dev', batch: 'B1' });
console.log(s.isNew);
await s.save();
console.log(s.isNew);
await Student.create([{ name: 'Ravi', email: 'ravi@tuc.dev', batch: 'B1' }, { name: 'Meera', email: 'meera@tuc.dev', batch: 'B2' }]);
console.log(await Student.countDocuments({ batch: 'B1' }));
console.log((await Student.findOne({ email: 'meera@tuc.dev' })).name);
console.log(await Student.exists({ email: 'nobody@tuc.dev' }));`,
      output: `true
false
2
Meera
null`,
      steps: [
        '`isNew` is true until the document has been saved.',
        '`create` with an array inserts several documents, each validated.',
        '`exists` returns null when nothing matches, or an object with the `_id` when something does.',
      ],
    },
    {
      title: 'Queries are lazy and thenable',
      level: 'intermediate',
      language: 'javascript',
      filename: 'lazy-query.js',
      code: `class Query {
  constructor(collection, filter) {
    this.collection = collection;
    this.op = { filter, projection: null, sort: null, limit: null };
  }
  select(fields) { this.op.projection = Object.fromEntries(fields.split(' ').map((f) => [f, 1])); return this; }
  sort(spec) { this.op.sort = spec; return this; }
  limit(n) { this.op.limit = n; return this; }
  exec() {
    console.log('executing', this.collection, JSON.stringify(this.op));
    return Promise.resolve([]);
  }
  then(resolve, reject) { return this.exec().then(resolve, reject); }
}

const Student = { find: (filter = {}) => new Query('students', filter) };

const q = Student.find({ batch: 'B1' }).select('name email').sort({ name: 1 }).limit(2);
console.log('query built, nothing sent yet');
(async () => {
  const rows = await q;
  console.log('rows:', rows.length);
})();`,
      output: `query built, nothing sent yet
executing students {"filter":{"batch":"B1"},"projection":{"name":1,"email":1},"sort":{"name":1},"limit":2}
rows: 0`,
      runnable: true,
      steps: [
        'Each chained method only records options; the query runs when `await` calls its `then` method, just like a Mongoose Query.',
        'Forgetting `await` therefore means the query never runs at all, a common silent bug.',
        'Mongoose additionally guards against running the same Query object twice and throws "Query was already executed"; call `.clone()` if you need to reuse it.',
      ],
    },
    {
      title: 'Static methods, OverwriteModelError and explicit collection names',
      level: 'advanced',
      language: 'javascript',
      filename: 'student.model.js',
      code: `const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema({ name: String, email: String, batch: String }, { collection: 'learners' });
studentSchema.statics.findByBatch = function (batch) { return this.find({ batch }).sort({ name: 1 }).lean(); };

const Student = mongoose.models.Student || mongoose.model('Student', studentSchema);
module.exports = Student;

// elsewhere
console.log(Student.collection.collectionName);
console.log((await Student.findByBatch('B1')).map((s) => s.name));
try { mongoose.model('Student', studentSchema); } catch (e) { console.log(e.name); }`,
      output: `learners
[ 'Asha', 'Ravi' ]
OverwriteModelError`,
      steps: [
        'The `collection` option overrides the default pluralised name `students`.',
        'Statics put reusable queries on the model, keeping controllers short.',
        '`mongoose.models.Student ||` avoids redefining the model when a module is loaded twice, for example by test runners with hot reload.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Calling mongoose.model with the same name in several files', note: 'OverwriteModelError; define once and import.' },
    { code: 'Forgetting await on a query', note: 'The query never runs; await or exec it.' },
    { code: 'Reusing an executed query object', note: 'Error thrown; clone it.' },
  ],
  realWorld: [
    'TUC keeps one file per model in `server/src/models/`, and repositories call model methods so controllers never build queries directly.',
  ],
  mistakes: [
    { mistake: 'Expecting find() to return null when nothing matches.', fix: 'find returns an empty array; findOne returns null.' },
    { mistake: 'Using findOne to check existence of large documents.', fix: 'Use exists or a projection.' },
  ],
  bestPractices: [
    'One model per file, registered once.',
    'Always await or exec queries.',
    'Keep query building in repositories or services.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a Mongoose model?', answer: 'A class compiled from a schema and bound to a MongoDB collection, providing static query methods and creating document instances that can be validated and saved.' },
    { level: 'beginner', question: 'How does Mongoose choose a collection name?', answer: 'It lowercases and pluralises the model name, for example Student to students, unless the schema\'s collection option sets a name explicitly.' },
    { level: 'intermediate', question: 'What is the difference between new Model() plus save() and Model.create()?', answer: 'new creates an unsaved document you can modify before calling save, while create builds and saves in one call and accepts an array for several documents.' },
    { level: 'intermediate', question: 'When is a Mongoose query actually executed?', answer: 'Only when it is awaited, has then called on it, or exec is called; building and chaining the query sends nothing to the database.' },
    { level: 'advanced', question: 'What do find and findOne return when nothing matches?', answer: 'find resolves to an empty array, while findOne and findById resolve to null, which controllers usually translate into a 404 response.' },
    { level: 'scenario', question: 'Tests fail with "OverwriteModelError: Cannot overwrite Student model once compiled". What is the cause?', answer: 'The model is defined more than once, usually because a module is re-evaluated; define it in one module and reuse `mongoose.models.Student` if it already exists.' },
    { level: 'production', question: 'A list endpoint occasionally returns nothing even though data exists, and no query appears in logs. What would you look for?', answer: 'A missing await on the query, so the controller sends the Query object or undefined before anything executes, or an early return before the awaited call.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Model', task: 'Create Student and Batch models in separate modules.', expected: 'Imported in routes.' },
    { level: 'intermediate', title: 'Statics', task: 'Add two static query helpers and use them in a controller.', expected: 'Controller simplified.' },
    { level: 'advanced', title: 'Debug', task: 'Reproduce and fix a missing await bug.', expected: 'Test demonstrates fix.' },
  ],
  quiz: [
    { question: 'What does Student.find() return before await?', options: ['Documents', 'A Query object', 'null'], answer: 1, explanation: 'Model methods like `find()` return a lazy Query that only runs when it is awaited or `exec()` is called.' },
    { question: 'What does findOne return when nothing matches?', options: ['[]', 'null', 'undefined throws'], answer: 1, explanation: 'findOne resolves to null.' },
    { question: 'Which error occurs when a model is compiled twice?', options: ['CastError', 'OverwriteModelError', 'ValidationError'], answer: 1, explanation: 'Models are registered once per name.' },
  ],
  diagrams: [],
};
