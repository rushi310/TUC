import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'mongodb',
  topicId: 'validation',
  title: 'Mongoose Validation',
  level: 'intermediate',
  minutes: 14,
  summary: 'Validating data with Mongoose 8.x: built-in validators (required, enum, min and max, minLength and maxLength, match), setters such as trim and lowercase, defaults, the unique option as an index rather than a validator, custom and async validators, update validators with runValidators, and turning ValidationError, CastError and duplicate key errors into clear API responses.',

  definition: [
    'Mongoose validation is the set of rules declared on schema paths that run before a document is saved (and optionally before updates), collecting every failure into a ValidationError instead of writing invalid data.',
  ],
  why: [
    'The database is the last line of defence for data quality; validation in the schema catches bugs from every code path, not just the one endpoint that validated its request.',
  ],
  internals: [
    'Built-in validators: `required` for all types, `min`/`max` for Number and Date, `enum`, `match`, `minLength` and `maxLength` for String; messages can be customised, for example `required: [true, \'Email is required\']`.',
    'Setters run before validation: `trim`, `lowercase`, `uppercase`, and `default` fills missing values.',
    '`unique: true` builds a unique index; violations come from MongoDB as error code 11000 at write time, not as a ValidationError.',
    'Custom validators: `validate: { validator: (v) => ..., message: (props) => ... }`; returning a Promise makes them async.',
    'Validation runs on `save` and `create`; update methods like `findByIdAndUpdate` skip validators unless you pass `runValidators: true`, and even then they run only on the updated paths.',
    'A ValidationError has `errors` keyed by path, each with `kind`, `path`, `value` and `message`; a CastError has `path`, `kind` and `value`.',
  ],
  syntax: [
    {
      title: 'Built-in and custom validators',
      level: 'beginner',
      language: 'javascript',
      code: `new mongoose.Schema({
  email: { type: String, required: [true, 'Email is required'], match: /^\\S+@\\S+$/ },
  level: { type: String, enum: ['beginner', 'advanced'] },
  fee: { type: Number, min: 0, max: 100000 },
  phone: { type: String, validate: { validator: (v) => /^\\d{10}$/.test(v), message: 'Invalid phone' } },
})`,
    },
  ],
  examples: [
    {
      title: 'Built-in validators and the ValidationError structure',
      level: 'beginner',
      language: 'javascript',
      filename: 'validators.js',
      code: `const { Schema, model } = require('mongoose');

const Student = model('Student', new Schema({
  name: { type: String, required: true, minLength: 2, trim: true },
  email: { type: String, required: [true, 'Email is required'], lowercase: true, trim: true, match: /^\\S+@\\S+\\.\\S+$/ },
  age: { type: Number, min: 16, max: 60 },
  course: { type: String, enum: ['MEAN', 'MERN', 'Java'] },
}));

const err = new Student({ name: 'A', age: 12, course: 'PHP' }).validateSync();
for (const [path, e] of Object.entries(err.errors)) console.log(path, e.kind, '-', e.message);
console.log(new Student({ name: 'Asha', email: '  ASHA@TUC.DEV ', age: 21, course: 'MEAN' }).validateSync());`,
      output: `name minlength - Path \`name\` (\`A\`) is shorter than the minimum allowed length (2).
email required - Email is required
age min - Path \`age\` (12) is less than minimum allowed value (16).
course enum - \`PHP\` is not a valid enum value for path \`course\`.
undefined`,
      steps: [
        'Every failing path is reported in one error, so an API can return all problems at once.',
        'The custom message replaces the default for `email`; the others are Mongoose\'s default messages.',
        '`validateSync` returns undefined for a valid document; the email is stored as `asha@tuc.dev` thanks to `trim` and `lowercase`.',
      ],
    },
    {
      title: 'Mapping Mongoose and MongoDB errors to HTTP responses',
      level: 'intermediate',
      language: 'javascript',
      filename: 'error-mapper.js',
      code: `function toHttpError(err) {
  if (err.name === 'ValidationError') {
    const details = Object.values(err.errors).map((e) => ({ field: e.path, kind: e.kind, message: e.message }));
    return { status: 422, body: { error: { code: 'VALIDATION_FAILED', details } } };
  }
  if (err.name === 'CastError') return { status: 400, body: { error: { code: 'INVALID_ID', message: \`Invalid \${err.path}\` } } };
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    return { status: 409, body: { error: { code: 'DUPLICATE', message: \`\${field} already exists\` } } };
  }
  return { status: 500, body: { error: { code: 'INTERNAL', message: 'Something went wrong' } } };
}

// error objects shaped like those Mongoose 8 and the MongoDB driver produce
const errors = [
  { name: 'ValidationError', errors: {
    email: { path: 'email', kind: 'required', message: 'Path \`email\` is required.' },
    age: { path: 'age', kind: 'min', message: 'Path \`age\` (12) is less than minimum allowed value (16).' },
  } },
  { name: 'CastError', path: '_id', kind: 'ObjectId', value: 'abc' },
  { name: 'MongoServerError', code: 11000, keyValue: { email: 'asha@tuc.dev' } },
  new TypeError('student.save is not a function'),
];
for (const e of errors) console.log(JSON.stringify(toHttpError(e)));`,
      output: `{"status":422,"body":{"error":{"code":"VALIDATION_FAILED","details":[{"field":"email","kind":"required","message":"Path \`email\` is required."},{"field":"age","kind":"min","message":"Path \`age\` (12) is less than minimum allowed value (16)."}]}}}
{"status":400,"body":{"error":{"code":"INVALID_ID","message":"Invalid _id"}}}
{"status":409,"body":{"error":{"code":"DUPLICATE","message":"email already exists"}}}
{"status":500,"body":{"error":{"code":"INTERNAL","message":"Something went wrong"}}}`,
      runnable: true,
      steps: [
        'Validation problems are the client\'s fault (422) and list every field; a malformed id is a 400, and a duplicate email is a 409 Conflict.',
        'Unknown errors become a generic 500 so stack traces and internal messages never reach the client; log the original error on the server.',
        'The duplicate response names the field but not the submitted value, which avoids confirming other users\' data in error messages.',
      ],
    },
    {
      title: 'Custom, async and update validators',
      level: 'advanced',
      language: 'javascript',
      filename: 'custom-validators.js',
      code: `const { Schema, model } = require('mongoose');

const batchSchema = new Schema({
  code: { type: String, required: true, validate: { validator: (v) => /^B\\d{3}$/.test(v), message: (p) => \`\${p.value} is not a batch code like B101\` } },
  startDate: Date,
  endDate: { type: Date, validate: { validator: function (v) { return !this.startDate || v > this.startDate; }, message: 'endDate must be after startDate' } },
  mentorEmail: { type: String, validate: { validator: async (v) => (await Mentor.exists({ email: v })) !== null, message: 'mentor not found' } },
});
const Batch = model('Batch', batchSchema);

try { await Batch.create({ code: 'X1', startDate: '2026-03-01', endDate: '2026-02-01', mentorEmail: 'ghost@tuc.dev' }); }
catch (e) { console.log(Object.values(e.errors).map((x) => x.message)); }

const b = await Batch.create({ code: 'B101' });
console.log(await Batch.findByIdAndUpdate(b._id, { code: 'bad' }, { new: true }).then((d) => d.code));
try { await Batch.findByIdAndUpdate(b._id, { code: 'bad' }, { new: true, runValidators: true }); }
catch (e) { console.log(e.errors.code.message); }`,
      output: `[ 'X1 is not a batch code like B101', 'endDate must be after startDate', 'mentor not found' ]
bad
bad is not a batch code like B101`,
      steps: [
        'Custom validators can use other fields through `this` on save, and async validators can query other collections.',
        'The first update stored the invalid code because update validators are off by default; with `runValidators: true` the same update is rejected.',
        'With update validators, `this` is the Query rather than the document, so cross-field validators like `endDate` need care in updates; validating at the API layer covers that case.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Treating unique: true as validation', note: 'Duplicates surface as 11000 errors only after writing; handle them.' },
    { code: 'Updating with findByIdAndUpdate without runValidators', note: 'Invalid data is saved; pass runValidators: true.' },
    { code: 'Returning raw Mongoose error messages to clients', note: 'Internal details leak; map errors to a stable format.' },
  ],
  realWorld: [
    'TUC\'s User schema lowercases and trims email, enforces a unique index, and the error handler maps ValidationError to 422, CastError to 400 and 11000 to 409.',
  ],
  mistakes: [
    { mistake: 'Forgetting that min/max on String do nothing.', fix: 'Use minLength and maxLength for strings.' },
    { mistake: 'Writing validators that throw instead of returning false.', fix: 'Return a boolean or reject a promise with a clear message.' },
  ],
  bestPractices: [
    'Validate in the schema and at the API boundary.',
    'Always pass runValidators for updates.',
    'Map database errors to consistent HTTP responses.',
  ],
  interview: [
    { level: 'beginner', question: 'Which built-in validators does Mongoose provide?', answer: 'required for all types, min and max for numbers and dates, enum, match, minLength and maxLength for strings, plus custom validators for anything else.' },
    { level: 'beginner', question: 'Is unique a validator in Mongoose?', answer: 'No, it is an index option; MongoDB enforces it at write time and reports violations as duplicate key error 11000, which the application must handle.' },
    { level: 'intermediate', question: 'Do validators run on findByIdAndUpdate?', answer: 'Not by default; you must pass runValidators: true, and then only validators for the paths being updated run, with this referring to the query.' },
    { level: 'intermediate', question: 'How do you write an asynchronous validator?', answer: 'Provide a validator function that returns a Promise resolving to true or false, for example checking another collection, with a message for the failure case.' },
    { level: 'advanced', question: 'What is the difference between a ValidationError and a CastError?', answer: 'A ValidationError means values had the right type but broke rules such as required or min, while a CastError means a value could not be converted to the schema type, such as an invalid ObjectId.' },
    { level: 'scenario', question: 'Two users registered with "Asha@TUC.dev" and "asha@tuc.dev". How do you prevent this?', answer: 'Normalise emails with lowercase and trim in the schema, migrate existing data, then create a unique index on the normalised field and map 11000 errors to 409.' },
    { level: 'production', question: 'Invalid data keeps appearing in production even though the schema has validators. Where would you look?', answer: 'Update paths that skip validators without runValidators, raw driver or bulk writes that bypass Mongoose, and validators that only exist on save hooks.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Rules', task: 'Add validators for a Student schema including a custom phone validator.', expected: 'Invalid cases rejected.' },
    { level: 'intermediate', title: 'Mapper', task: 'Implement a central error mapper for 422, 400 and 409.', expected: 'Unit tests for each.' },
    { level: 'advanced', title: 'Updates', task: 'Enable runValidators globally or per query and test it.', expected: 'Invalid update rejected.' },
  ],
  quiz: [
    { question: 'Which option enforces uniqueness?', options: ['A validator', 'A unique index', 'enum'], answer: 1, explanation: 'unique builds an index.' },
    { question: 'What must you pass for update validators?', options: ['strict: true', 'runValidators: true', 'new: true'], answer: 1, explanation: 'Updates skip validators otherwise.' },
    { question: 'Which HTTP status suits a duplicate email?', options: ['400', '409', '500'], answer: 1, explanation: '409 Conflict means the request conflicts with the current state, such as an email that already exists.' },
  ],
  diagrams: [],
};
