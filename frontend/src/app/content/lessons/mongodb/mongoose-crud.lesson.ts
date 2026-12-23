import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'mongodb',
  topicId: 'mongoose-crud',
  title: 'Mongoose CRUD',
  level: 'intermediate',
  minutes: 16,
  summary: 'CRUD with Mongoose 8.x in an Express API: create and insertMany, find, findOne and findById, findByIdAndUpdate with new and runValidators, findByIdAndDelete, shaping reads with select, sort, skip, limit and lean, and validating ObjectIds and update fields before querying.',

  definition: [
    'Mongoose CRUD is the set of model methods used to create, read, update and delete documents, each returning a query or promise whose result an Express controller turns into an HTTP response.',
  ],
  why: [
    'These calls are the core of almost every Node backend; using the right method and options decides whether updates are validated, whether responses contain fresh data, and whether bad ids crash the API.',
  ],
  internals: [
    'Create: `Model.create(doc)` or `create([...])` validates and saves; `insertMany(docs)` is faster for bulk inserts and validates by default but skips save middleware.',
    'Read: `find(filter)` returns an array, `findOne(filter)` and `findById(id)` return a document or null; chain `.select()`, `.sort()`, `.skip()`, `.limit()` and `.lean()`.',
    '`.lean()` returns plain JavaScript objects without getters, virtuals or save methods, using less memory, which suits read-only API responses.',
    'Update: `findByIdAndUpdate(id, update, { new: true, runValidators: true })` returns the updated document; without `new: true` it returns the document as it was before the update.',
    'Delete: `findByIdAndDelete(id)` returns the deleted document or null; `deleteMany(filter)` returns `{ deletedCount }`.',
    '`findById(\'abc\')` throws a CastError because `abc` is not a valid ObjectId; check ids first with `mongoose.isValidObjectId` or a 24-hex-character pattern.',
  ],
  syntax: [
    {
      title: 'Mongoose CRUD',
      level: 'beginner',
      language: 'javascript',
      code: `const s = await Student.create({ name: 'Asha' })                       // Create
const list = await Student.find({ batch: 'B1' }).lean()                // Read
await Student.updateOne({ _id: s._id }, { $set: { batch: 'B2' } })     // Update
await Student.findByIdAndDelete(s._id)                                 // Delete`,
    },
  ],
  examples: [
    {
      title: 'Student CRUD controller',
      level: 'beginner',
      language: 'javascript',
      filename: 'student.controller.js',
      code: `const Student = require('../models/student.model');

exports.create = async (req, res) => res.status(201).json(await Student.create(req.body));

exports.list = async (req, res) => {
  const students = await Student.find({ batch: req.query.batch }).select('name email batch').sort({ name: 1 }).lean();
  res.json(students);
};

exports.get = async (req, res) => {
  const s = await Student.findById(req.params.id).lean();
  if (!s) return res.status(404).json({ error: { code: 'NOT_FOUND' } });
  res.json(s);
};

exports.update = async (req, res) => {
  const s = await Student.findByIdAndUpdate(req.params.id, { $set: req.validatedUpdate }, { new: true, runValidators: true });
  if (!s) return res.status(404).json({ error: { code: 'NOT_FOUND' } });
  res.json(s);
};

exports.remove = async (req, res) => {
  const s = await Student.findByIdAndDelete(req.params.id);
  res.status(s ? 204 : 404).end();
};`,
      output: `POST   /students              201 {"name":"Asha","email":"asha@tuc.dev","batch":"B1","_id":"...","__v":0}
GET    /students?batch=B1     200 [{"_id":"...","name":"Asha","email":"asha@tuc.dev","batch":"B1"}]
GET    /students/<id>         200 {"_id":"...","name":"Asha",...}
PATCH  /students/<id>         200 {"_id":"...","name":"Asha K",...}
DELETE /students/<id>         204
GET    /students/<id>         404 {"error":{"code":"NOT_FOUND"}}`,
      steps: [
        'Express 5 forwards rejected promises from async handlers to the error middleware, so database errors reach the central error handler.',
        '`req.validatedUpdate` is produced by validation middleware so only allowed fields are updated.',
        'The lines show the HTTP status and abbreviated JSON for each call in order.',
      ],
    },
    {
      title: 'Validating ids and update fields before querying',
      level: 'intermediate',
      language: 'javascript',
      filename: 'plan-update.js',
      code: `const isObjectId = (v) => typeof v === 'string' && /^[0-9a-fA-F]{24}$/.test(v);
const UPDATABLE = ['name', 'phone', 'batch'];

const pick = (body) => Object.fromEntries(Object.entries(body).filter(([k]) => UPDATABLE.includes(k)));

function planUpdate(id, body) {
  if (!isObjectId(id)) return { status: 400, error: 'invalid id' };
  const update = pick(body);
  if (!Object.keys(update).length) return { status: 400, error: 'no updatable fields' };
  return { status: 'query', call: \`Student.findByIdAndUpdate('\${id}', \${JSON.stringify({ $set: update })}, { new: true, runValidators: true })\` };
}

const cases = [
  ['6970b880c3d2a1f4e5b6c7d8', { name: 'Asha K', role: 'admin' }],
  ['abc', { name: 'Asha K' }],
  ['6970b880c3d2a1f4e5b6c7d8', { role: 'admin' }],
];
for (const [id, body] of cases) {
  const r = planUpdate(id, body);
  console.log(r.status === 'query' ? r.call : \`\${r.status} \${r.error}\`);
}`,
      output: `Student.findByIdAndUpdate('6970b880c3d2a1f4e5b6c7d8', {"$set":{"name":"Asha K"}}, { new: true, runValidators: true })
400 invalid id
400 no updatable fields`,
      runnable: true,
      steps: [
        'Checking the id format first returns a clean 400 instead of letting `findById` throw a CastError.',
        'The allowlist removes `role`, so a student cannot promote themselves; a body with only forbidden fields is rejected outright.',
        '`mongoose.isValidObjectId` also accepts 12-character strings and ObjectId instances; a strict 24-hex check is clearer for URL parameters.',
      ],
    },
    {
      title: 'lean(), new: true and owner-scoped updates',
      level: 'advanced',
      language: 'javascript',
      filename: 'crud-details.js',
      code: `const doc = await Student.findOne({ email: 'asha@tuc.dev' });
const plain = await Student.findOne({ email: 'asha@tuc.dev' }).lean();
console.log(typeof doc.save, typeof plain.save, plain.constructor.name);

const before = await Student.findByIdAndUpdate(doc._id, { $set: { batch: 'B2' } });
const after = await Student.findByIdAndUpdate(doc._id, { $set: { batch: 'B3' } }, { new: true });
console.log(before.batch, after.batch);

const other = await Note.findOneAndUpdate({ _id: noteOfRavi, userId: ashaId }, { $set: { body: 'hacked' } }, { new: true });
console.log(other);
console.log(await Student.deleteMany({ batch: 'OLD' }));`,
      output: `function undefined Object
B1 B3
null
{ acknowledged: true, deletedCount: 4 }`,
      steps: [
        'A lean result is a plain object, so it has no `save` method; this makes lists faster but means you cannot modify and save it.',
        'Without `new: true` the method returns the old document (B1); with it, the updated one (B3).',
        'Including `userId` in the filter means Asha cannot update Ravi\'s note by changing the id; the query simply finds nothing and the API returns 404.',
      ],
    },
  ],
  lineByLine: [
    { code: 'findByIdAndUpdate without new: true', note: 'Response shows old data; pass new: true.' },
    { code: 'Passing req.body straight into update', note: 'Mass assignment of fields like role; allowlist fields.' },
    { code: 'findById(req.params.id) for user-owned data', note: 'Anyone can read others\' records by id; filter by owner.' },
  ],
  realWorld: [
    'TUC\'s notes service uses `Note.find({ userId }).sort({ updatedAt: -1 }).lean()` for lists and `findOneAndUpdate({ _id, userId }, ...)` so a user can only change their own notes.',
  ],
  mistakes: [
    { mistake: 'Calling save() on a lean() result.', fix: 'Lean results are plain objects; query without lean to modify.' },
    { mistake: 'Forgetting that insertMany skips save middleware.', fix: 'Use create when hooks such as password hashing must run.' },
  ],
  bestPractices: [
    'Use lean() for read-only lists.',
    'Always pass new and runValidators on updates.',
    'Include the owner in filters for user data.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between create and insertMany?', answer: 'create saves documents one by one, running validation and save middleware, while insertMany sends a bulk insert that is faster, validates by default, but skips save hooks.' },
    { level: 'beginner', question: 'What does lean() do?', answer: 'It makes the query return plain JavaScript objects instead of Mongoose documents, skipping hydration, getters and virtuals, which reduces memory and CPU for read-only data.' },
    { level: 'intermediate', question: 'What does the new option do in findByIdAndUpdate?', answer: 'With new: true the method resolves to the document after the update; by default it returns the document as it was before the update.' },
    { level: 'intermediate', question: 'How do you handle an invalid id in GET /students/:id?', answer: 'Validate the id format before querying and return 400, or catch the CastError in the error handler and map it to 400, rather than letting it become a 500.' },
    { level: 'advanced', question: 'How do you prevent a user from editing another user\'s records by changing the id?', answer: 'Always include the authenticated user\'s id in the filter, for example findOneAndUpdate({ _id, userId }), and return 404 when nothing matches.' },
    { level: 'scenario', question: 'A list endpoint returning 5000 students uses a lot of memory. What would you change?', answer: 'Add pagination with a capped limit, select only the needed fields and use lean() so Mongoose does not hydrate thousands of full documents.' },
    { level: 'production', question: 'After switching from create to insertMany for a bulk import, users\' passwords were stored unhashed. Why?', answer: 'The hashing ran in a pre(\'save\') hook, which insertMany does not trigger; hash before insertMany or use a pre(\'insertMany\') hook.' },
  ],
  assignments: [
    { level: 'beginner', title: 'CRUD', task: 'Build Student CRUD routes with a controller and model.', expected: 'All six requests behave as documented.' },
    { level: 'intermediate', title: 'Safety', task: 'Add id validation, field allowlists and owner filters.', expected: 'Tests prove another user\'s id returns 404.' },
    { level: 'advanced', title: 'Performance', task: 'Convert list endpoints to select plus lean with pagination.', expected: 'Memory and payload compared.' },
  ],
  quiz: [
    { question: 'What does findByIdAndUpdate return by default?', options: ['The updated document', 'The document before the update', 'The count'], answer: 1, explanation: 'Pass new: true for the updated version.' },
    { question: 'What does lean() return?', options: ['Mongoose documents', 'Plain objects', 'Cursors'], answer: 1, explanation: 'Lean skips hydration.' },
    { question: 'What happens with findById(\'abc\')?', options: ['Returns null', 'Throws a CastError', 'Returns all documents'], answer: 1, explanation: 'abc is not a valid ObjectId.' },
  ],
  diagrams: ['mongodb-crud'],
};
