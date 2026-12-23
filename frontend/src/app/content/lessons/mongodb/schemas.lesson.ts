import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'mongodb',
  topicId: 'schemas',
  title: 'Schemas',
  level: 'intermediate',
  minutes: 14,
  summary: 'Mongoose 8.x schemas in depth: defining paths with types and options, the built-in schema types (String, Number, Boolean, Date, ObjectId, Array, Mixed, Decimal128, Map, Buffer, UUID and BigInt), nested objects and subdocuments, the timestamps option, schema options such as strict and versionKey, and how values are cast.',

  definition: [
    'A Mongoose schema is a configuration object describing each path of a document: its type, default, validation rules and other options, plus schema-level options such as timestamps, which together control how documents are cast, validated and saved.',
  ],
  why: [
    'The schema is the single, readable contract for a collection; getting types right (Date instead of string dates, Decimal128 for money, ObjectId for references) prevents bugs that are expensive to fix after data is stored.',
  ],
  internals: [
    'Paths: `name: String` is shorthand for `name: { type: String }`; options include `required`, `default`, `trim`, `lowercase`, `enum`, `min`, `max`, `index` and `select`.',
    'Arrays: `tags: [String]` and `scores: [{ type: Number, min: 0 }]`; arrays default to `[]`.',
    'Nested objects `address: { city: String }` are plain paths; `new Schema({...})` used as a type creates subdocuments with their own `_id` and validation.',
    '`{ timestamps: true }` adds `createdAt` and `updatedAt` Dates and keeps `updatedAt` current on saves and update queries.',
    'Money: use integers of the smallest unit (paise) or `Decimal128`, never floating-point Numbers, to avoid rounding errors.',
    'Schema options: `strict` (drop unknown paths), `versionKey` (`__v`), `toJSON: { virtuals: true, transform }` to shape API output, `collection` to override the collection name.',
  ],
  syntax: [
    {
      title: 'Schema definition',
      level: 'beginner',
      language: 'javascript',
      code: `const schema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  age: { type: Number, min: 16 },
  tags: [String],
  address: { city: String, pin: String },
}, { timestamps: true })`,
    },
  ],
  examples: [
    {
      title: 'A schema with common types and timestamps',
      level: 'beginner',
      language: 'javascript',
      filename: 'course.model.js',
      code: `const { Schema, model } = require('mongoose');

const courseSchema = new Schema({
  title: { type: String, required: true, trim: true },
  level: { type: String, enum: ['beginner', 'intermediate', 'advanced'], default: 'beginner' },
  feePaise: { type: Number, min: 0 },
  tags: [String],
  author: { type: Schema.Types.ObjectId, ref: 'User' },
  publishedAt: Date,
  meta: { lessons: Number, hours: Number },
}, { timestamps: true });

const Course = model('Course', courseSchema);
const c = new Course({ title: ' Node.js ', feePaise: '499900', publishedAt: '2026-03-01', meta: { lessons: '43' } });
console.log(c.title, c.level, c.feePaise, c.tags, c.publishedAt.toISOString(), c.meta.lessons);
console.log(courseSchema.path('meta.lessons').instance, courseSchema.path('createdAt').instance);`,
      output: `Node.js beginner 499900 [] 2026-03-01T00:00:00.000Z 43
Number Date`,
      steps: [
        'Strings were cast to Number and Date, `level` got its default, and `tags` defaulted to an empty array.',
        'Nested `meta` fields are stored as dotted paths such as `meta.lessons`; `timestamps` added the `createdAt` and `updatedAt` Date paths.',
        '`createdAt` and `updatedAt` are only filled when the document is saved.',
      ],
    },
    {
      title: 'How Mongoose casts Boolean values',
      level: 'intermediate',
      language: 'javascript',
      filename: 'cast-boolean.js',
      code: `// Mongoose 8 SchemaBoolean defaults: convertToTrue and convertToFalse
const TRUE = new Set([true, 'true', 1, '1', 'yes']);
const FALSE = new Set([false, 'false', 0, '0', 'no']);

function castBoolean(v) {
  if (TRUE.has(v)) return true;
  if (FALSE.has(v)) return false;
  throw new Error(\`Cast to Boolean failed for value \${JSON.stringify(v)}\`);
}

for (const v of ['true', 'no', 1, 'Yes', 'on']) {
  try {
    console.log(JSON.stringify(v), '->', castBoolean(v));
  } catch (e) {
    console.log(JSON.stringify(v), '->', e.message);
  }
}`,
      output: `"true" -> true
"no" -> false
1 -> true
"Yes" -> Cast to Boolean failed for value "Yes"
"on" -> Cast to Boolean failed for value "on"`,
      runnable: true,
      steps: [
        'The sets mirror Mongoose\'s default lists, so a checkbox value `on` from an HTML form is rejected rather than silently treated as true.',
        'Matching is exact, so `Yes` fails; normalise input (for example lowercase) at the API boundary if clients send varied casing.',
        'Mongoose lets you extend the lists through `mongoose.Schema.Types.Boolean.convertToTrue.add(\'on\')`, which changes casting for the whole app.',
      ],
    },
    {
      title: 'Subdocuments, toJSON transforms and money as integers',
      level: 'advanced',
      language: 'javascript',
      filename: 'order.model.js',
      code: `const { Schema, model } = require('mongoose');

const itemSchema = new Schema({ sku: String, qty: { type: Number, min: 1 }, pricePaise: Number });
const orderSchema = new Schema({
  items: [itemSchema],
  status: { type: String, enum: ['pending', 'paid'], default: 'pending' },
}, {
  timestamps: true,
  toJSON: { transform: (doc, ret) => { ret.id = ret._id.toString(); delete ret._id; delete ret.__v; return ret; } },
});
orderSchema.virtual('totalPaise').get(function () { return this.items.reduce((s, i) => s + i.qty * i.pricePaise, 0); });

const Order = model('Order', orderSchema);
const o = new Order({ items: [{ sku: 'A1', qty: 2, pricePaise: 19990 }, { sku: 'B2', qty: 1, pricePaise: 4950 }] });
console.log(o.totalPaise, (o.totalPaise / 100).toFixed(2));
console.log(Object.keys(o.toJSON()));
console.log(0.1 + 0.2);`,
      output: `44930 449.30
[ 'items', 'status', 'id' ]
0.30000000000000004`,
      steps: [
        'Each item is a subdocument with its own `_id` and validation (`qty` at least 1).',
        'Storing paise as integers keeps the total exact; floating-point rupees would accumulate errors like `0.1 + 0.2`.',
        'The `toJSON` transform renames `_id` to `id` and removes `__v`, so every API response has the same shape; timestamps appear only after saving.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Storing dates as strings like "15/01/2026"', note: 'Sorting and range queries break; use Date.' },
    { code: 'Using Number for currency in rupees', note: 'Floating-point errors; use integer paise or Decimal128.' },
    { code: 'Using Mixed for everything', note: 'No casting or validation; define real paths.' },
  ],
  realWorld: [
    'TUC\'s Progress schema uses ObjectId `userId`, String `domainId` and `topicId`, an enum `status`, a Date `completedAt` and `timestamps: true`, with `toJSON` removing `__v`.',
  ],
  mistakes: [
    { mistake: 'Expecting nested objects to have their own _id.', fix: 'Only subdocument schemas get _id.' },
    { mistake: 'Forgetting that timestamps update only through Mongoose.', fix: 'Raw driver writes do not touch updatedAt.' },
  ],
  bestPractices: [
    'Choose precise types, especially for dates and money.',
    'Use timestamps instead of hand-written date fields.',
    'Shape output with toJSON transforms.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a Mongoose schema?', answer: 'A definition of each path\'s type and options, plus schema-level settings, that Mongoose uses to cast, validate and shape documents of a collection.' },
    { level: 'beginner', question: 'Name some built-in schema types.', answer: 'String, Number, Boolean, Date, ObjectId, Array, Mixed, Buffer, Decimal128, Map, UUID and BigInt, plus nested schemas for subdocuments.' },
    { level: 'intermediate', question: 'What does the timestamps option do?', answer: 'It adds createdAt and updatedAt Date paths, setting both on creation and refreshing updatedAt on saves and Mongoose update operations.' },
    { level: 'intermediate', question: 'How should you store monetary values?', answer: 'As integers of the smallest currency unit or as Decimal128, never as floating-point numbers, so arithmetic and comparisons stay exact.' },
    { level: 'advanced', question: 'What is the difference between a nested object and a subdocument?', answer: 'A nested object only groups paths under one name, while a subdocument is defined by its own Schema, gets an _id and runs its own validators and middleware.' },
    { level: 'scenario', question: 'An API returns `_id` and `__v` and the frontend team wants `id` only. How do you change it centrally?', answer: 'Add a toJSON transform on the schema that sets id from _id and deletes _id and __v, or use a shared response mapper, so every endpoint returns the same shape.' },
    { level: 'production', question: 'Reports show wrong order totals like 449.29999. What happened and how do you fix it?', answer: 'Prices were stored as floating-point rupees; migrate them to integer paise or Decimal128 and compute totals with integers.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Schema', task: 'Design a Student schema with eight typed fields and timestamps.', expected: 'Cast results checked.' },
    { level: 'intermediate', title: 'Output', task: 'Add a toJSON transform and verify API responses.', expected: 'No __v in output.' },
    { level: 'advanced', title: 'Money', task: 'Convert a float price field to integer paise.', expected: 'Totals exact.' },
  ],
  quiz: [
    { question: 'What does timestamps: true add?', options: ['_id', 'createdAt and updatedAt', '__v'], answer: 1, explanation: '`timestamps: true` adds `createdAt` and `updatedAt` Date fields that Mongoose maintains automatically.' },
    { question: 'Which type is safest for money?', options: ['Floating Number in rupees', 'Integer paise or Decimal128', 'String'], answer: 1, explanation: 'Floating-point numbers round, so store money as integer paise or as Decimal128 for exact arithmetic.' },
    { question: 'Which value does Mongoose cast to false by default?', options: ['\'off\'', '\'no\'', '\'nope\''], answer: 1, explanation: '\'no\' is in convertToFalse.' },
  ],
  diagrams: [],
};
