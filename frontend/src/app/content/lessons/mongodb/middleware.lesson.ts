import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'mongodb',
  topicId: 'middleware',
  title: 'Mongoose Middleware',
  level: 'intermediate',
  minutes: 14,
  summary: 'Mongoose 8.x middleware and schema extensions: document middleware (pre and post save and validate), query middleware (find, updateOne, findOneAndUpdate, deleteOne), aggregate and model middleware, the pre-save hook for hashing passwords with isModified, instance and static methods, and virtual properties with getters and setters.',

  definition: [
    'Mongoose middleware are functions registered on a schema that run before (pre) or after (post) operations such as save, validate, find or deleteOne, while methods, statics and virtuals add behaviour and computed properties to documents and models.',
  ],
  why: [
    'Hooks keep cross-cutting rules such as hashing passwords, normalising data, soft-delete filters and audit logging in the model instead of repeating them in every controller, but they only run for the operations they are registered on.',
  ],
  internals: [
    'Document middleware: `schema.pre(\'save\', async function () {...})` where `this` is the document; throwing (or rejecting) aborts the save with that error.',
    'Query middleware: `schema.pre(/^find/, function () { this.where({ deletedAt: null }); })` where `this` is the Query; it does not run for `save`, and document middleware does not run for `updateOne`.',
    'The pre-save password hook must check `this.isModified(\'password\')`, otherwise every save rehashes the already hashed value.',
    '`schema.methods.comparePassword = function (plain) {...}` adds an instance method; `schema.statics.findByEmail = function (email) {...}` adds a model method; use regular functions, not arrows, so `this` is bound.',
    'Virtuals: `schema.virtual(\'fullName\').get(function () {...})` computes values that are not stored; they appear in JSON only with `toJSON: { virtuals: true }` and are not available in queries.',
  ],
  syntax: [
    {
      title: 'Hooks',
      level: 'beginner',
      language: 'javascript',
      code: `schema.pre('save', async function () { this.email = this.email.toLowerCase() })
schema.post('save', function (doc) { /* after saving */ })
schema.pre('findOneAndUpdate', function () { this.set({ updatedAt: new Date() }) })
schema.pre('deleteOne', { document: true, query: false }, async function () { /* cleanup */ })
schema.virtual('fullName').get(function () { return this.first + ' ' + this.last })`,
    },
  ],
  examples: [
    {
      title: 'Pre-save hashing and instance methods',
      level: 'beginner',
      language: 'javascript',
      filename: 'user.model.js',
      code: `const { Schema, model } = require('mongoose');
const bcrypt = require('bcrypt');

const userSchema = new Schema({ email: { type: String, lowercase: true, unique: true }, password: { type: String, select: false } });

userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 12);
});
userSchema.methods.comparePassword = function (plain) { return bcrypt.compare(plain, this.password); };

const User = model('User', userSchema);
const u = await User.create({ email: 'Asha@TUC.dev', password: 'S3cure!pass' });
console.log(u.email, u.password.startsWith('$2b$12$'));
const found = await User.findOne({ email: 'asha@tuc.dev' }).select('+password');
console.log(await found.comparePassword('S3cure!pass'), await found.comparePassword('wrong'));`,
      output: `asha@tuc.dev true
true false`,
      steps: [
        'The hook hashes only when the password changed, so updating the email later does not rehash the hash.',
        '`select: false` hides the password from normal queries; login explicitly asks for it with `select(\'+password\')`.',
        '`bcrypt` (the npm package) produces `$2b$` hashes with the cost factor 12 embedded; hashes differ each time because of the random salt.',
      ],
    },
    {
      title: 'How pre and post save hooks run',
      level: 'intermediate',
      language: 'javascript',
      filename: 'hooks.js',
      code: `class Model {
  static pre = [];
  static post = [];
  constructor(data) { this.data = { ...data }; this.modified = new Set(Object.keys(data)); this.isNew = true; }
  set(path, value) { this.data[path] = value; this.modified.add(path); }
  isModified(path) { return this.modified.has(path); }
  async save() {
    for (const fn of Model.pre) await fn.call(this);
    console.log(this.isNew ? 'insert' : 'update', JSON.stringify(this.data));
    this.isNew = false;
    this.modified.clear();
    for (const fn of Model.post) await fn.call(this);
  }
}

Model.pre.push(function () {
  if (this.isModified('email')) this.data.email = this.data.email.trim().toLowerCase();
});
Model.pre.push(function () {
  if (!this.isModified('password')) return;
  this.data.password = \`hashed(\${this.data.password.length} chars)\`;
  console.log('pre-save: password hashed');
});
Model.post.push(function () { console.log('post-save: audit log for', this.data.email); });

(async () => {
  const u = new Model({ email: ' Asha@TUC.dev ', password: 'S3cure!pass' });
  await u.save();
  u.set('name', 'Asha Rao');
  await u.save();
  u.set('password', 'N3w!passw0rd');
  await u.save();
})();`,
      output: `pre-save: password hashed
insert {"email":"asha@tuc.dev","password":"hashed(11 chars)"}
post-save: audit log for asha@tuc.dev
update {"email":"asha@tuc.dev","password":"hashed(11 chars)","name":"Asha Rao"}
post-save: audit log for asha@tuc.dev
pre-save: password hashed
update {"email":"asha@tuc.dev","password":"hashed(12 chars)","name":"Asha Rao"}
post-save: audit log for asha@tuc.dev`,
      runnable: true,
      steps: [
        'Pre hooks run in registration order before the write and post hooks after it, exactly as in Mongoose.',
        'The second save changes only `name`, so the password hook skips; without the `isModified` guard it would hash the already hashed value and lock the user out.',
        'The string `hashed(...)` stands in for a real bcrypt or argon2 hash so the output is deterministic.',
      ],
    },
    {
      title: 'Query middleware, statics and virtuals',
      level: 'advanced',
      language: 'javascript',
      filename: 'soft-delete.js',
      code: `studentSchema.add({ deletedAt: { type: Date, default: null }, firstName: String, lastName: String });
studentSchema.pre(/^find/, function () { if (!this.getOptions().withDeleted) this.where({ deletedAt: null }); });
studentSchema.statics.softDelete = function (id) { return this.updateOne({ _id: id }, { $set: { deletedAt: new Date() } }); };
studentSchema.virtual('fullName').get(function () { return \`\${this.firstName} \${this.lastName}\`; });
studentSchema.set('toJSON', { virtuals: true });

await Student.softDelete(ravi._id);
console.log((await Student.find()).map((s) => s.fullName));
console.log((await Student.find().setOptions({ withDeleted: true })).length);
console.log(await Student.countDocuments());`,
      output: `[ 'Asha Rao', 'Meera Iyer' ]
3
3`,
      steps: [
        'The regex `/^find/` registers the hook for find, findOne, findOneAndUpdate and the other find operations, so soft-deleted students disappear from reads.',
        '`countDocuments` is not a find operation, so the hook does not run and it still counts the deleted student; register the hook for `countDocuments` too, or the numbers disagree.',
        '`fullName` is computed on read, is included in JSON because of `virtuals: true`, and cannot be used in a query filter.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Hashing in pre(\'save\') without isModified', note: 'Hashes get rehashed on every save; guard the hook.' },
    { code: 'Using arrow functions for hooks and methods', note: 'this is not the document; use function.' },
    { code: 'Relying on save hooks for findByIdAndUpdate', note: 'They do not run; add query middleware or use save.' },
  ],
  realWorld: [
    'TUC\'s User model hashes passwords in a pre-save hook guarded by isModified, has a comparePassword method, and removes passwordHash in toJSON so it never reaches API responses.',
  ],
  mistakes: [
    { mistake: 'Expecting virtuals in query filters.', fix: 'Virtuals are not stored; query real fields.' },
    { mistake: 'Forgetting that insertMany and updateMany skip save hooks.', fix: 'Use the right hook type or create.' },
  ],
  bestPractices: [
    'Guard hooks with isModified.',
    'Use regular functions for hooks and methods.',
    'Know which operations trigger which hooks.',
  ],
  interview: [
    { level: 'beginner', question: 'What is Mongoose middleware?', answer: 'Functions registered on a schema with pre or post that run before or after operations such as save, validate, find, updateOne or aggregate, used for cross-cutting model logic.' },
    { level: 'beginner', question: 'What is the difference between document and query middleware?', answer: 'Document middleware runs for save and validate with this as the document, while query middleware runs for operations like find and updateOne with this as the Query object.' },
    { level: 'intermediate', question: 'Why must a password-hashing pre-save hook check isModified?', answer: 'Because save runs on every update; without the check an already hashed password would be hashed again, so the user could never log in with their real password.' },
    { level: 'intermediate', question: 'What is the difference between methods and statics?', answer: 'methods add functions to each document instance, such as comparePassword, while statics add functions to the model itself, such as findByEmail.' },
    { level: 'advanced', question: 'What is a virtual property?', answer: 'A computed property defined with getters or setters that is not stored in MongoDB, such as fullName, included in output only when toJSON or toObject enable virtuals.' },
    { level: 'scenario', question: 'Passwords set through PATCH /users/:id are stored in plain text, but registration hashes them. Why?', answer: 'The update uses findByIdAndUpdate, which skips the pre-save hook; hash in the service, add a findOneAndUpdate hook, or load the document and call save.' },
    { level: 'production', question: 'A soft-delete hook hides deleted users from lists, but the admin dashboard total is wrong. What happened?', answer: 'The total uses countDocuments or an aggregation, which the find hook does not cover; register the same filter for countDocuments and aggregate, or centralise queries.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Hash', task: 'Add a pre-save hashing hook and comparePassword method.', expected: 'Login works after profile updates.' },
    { level: 'intermediate', title: 'Soft delete', task: 'Implement soft delete with query middleware covering find and count.', expected: 'Deleted users hidden everywhere.' },
    { level: 'advanced', title: 'Virtual', task: 'Add fullName and age virtuals and expose them in JSON.', expected: 'Response includes virtuals.' },
  ],
  quiz: [
    { question: 'What is this inside a pre(\'save\') hook?', options: ['The Query', 'The document', 'The model'], answer: 1, explanation: 'Document middleware binds the document.' },
    { question: 'Which call skips pre(\'save\') hooks?', options: ['doc.save()', 'findByIdAndUpdate()', 'Model.create()'], answer: 1, explanation: 'Updates run query middleware.' },
    { question: 'Can virtuals be used in query filters?', options: ['Yes', 'No', 'Only with lean'], answer: 1, explanation: 'Virtuals are computed in the application and never stored in MongoDB, so queries cannot filter on them.' },
  ],
  diagrams: [],
};
