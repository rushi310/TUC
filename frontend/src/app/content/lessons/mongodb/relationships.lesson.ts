import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'mongodb',
  topicId: 'relationships',
  title: 'Relationships',
  level: 'intermediate',
  minutes: 14,
  summary: 'Modelling one-to-one, one-to-many and many-to-many relationships in MongoDB 8.0 with Mongoose 8.x: embedding versus ObjectId references for each cardinality, ref in schemas, arrays of references, join collections for many-to-many relationships with attributes, indexing reference fields and handling references to deleted documents.',

  definition: [
    'A relationship links documents in different collections, or nested in one another, so that the application can navigate from one entity to related ones; in MongoDB it is expressed by embedding or by storing ObjectId references, which the application or $lookup resolves.',
  ],
  why: [
    'Every real application has users with profiles, batches with students and students in many courses; choosing the right representation for each cardinality decides query counts, consistency and growth.',
  ],
  internals: [
    'One-to-one: usually embedded (student and address); reference only when the related data is large or has different access rules (user and a sensitive profile).',
    'One-to-many: embed when the "many" is small and bounded; otherwise store `parentId` in each child, as `{ batch: { type: ObjectId, ref: \'Batch\' } }` on the student, and index it.',
    'Many-to-many: arrays of ids on one or both sides for small, stable sets (`courseIds`), or a join collection such as `enrollments` when the link has attributes (enrolledAt, grade) or is large.',
    '`ref: \'Batch\'` tells Mongoose which model to use for `populate()`; MongoDB itself stores only the ObjectId and does not enforce existence or cascading deletes.',
    'Deletes: decide per relationship whether to block deletion, cascade, or set references to null, and implement it in services or middleware.',
  ],
  syntax: [
    {
      title: 'One-to-many in Mongoose',
      level: 'beginner',
      language: 'javascript',
      code: `const courseSchema = new mongoose.Schema({ title: String })
const enrollmentSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
  course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
})
enrollmentSchema.index({ student: 1, course: 1 }, { unique: true })`,
    },
  ],
  examples: [
    {
      title: 'One-to-one and one-to-many with ObjectId references',
      level: 'beginner',
      language: 'javascript',
      filename: 'refs.model.js',
      code: `const { Schema, model, Types } = require('mongoose');

const Batch = model('Batch', new Schema({ code: { type: String, unique: true } }));
const Student = model('Student', new Schema({
  name: String,
  address: { city: String, pin: String },                              // one-to-one, embedded
  batch: { type: Schema.Types.ObjectId, ref: 'Batch', index: true },  // many students -> one batch
}));

const b = await Batch.create({ code: 'B101' });
await Student.create([{ name: 'Asha', address: { city: 'Pune', pin: '411001' }, batch: b._id }, { name: 'Ravi', batch: b._id }]);
console.log(await Student.countDocuments({ batch: b._id }));
console.log(Types.ObjectId.isValid(String(b._id)), typeof (await Student.findOne({ name: 'Asha' })).batch);`,
      output: `2
true object`,
      steps: [
        'The address is embedded because it belongs to one student and is always shown with them.',
        'Each student stores the batch\'s ObjectId; the `index: true` makes "students of a batch" an index lookup.',
        'Without `populate()` the `batch` field is an ObjectId object, not the batch document.',
      ],
    },
    {
      title: 'Many-to-many through a join collection',
      level: 'intermediate',
      language: 'javascript',
      filename: 'enrollments.js',
      code: `const students = [{ _id: 's1', name: 'Asha' }, { _id: 's2', name: 'Ravi' }, { _id: 's3', name: 'Meera' }];
const courses = [{ _id: 'c1', title: 'Node.js' }, { _id: 'c2', title: 'MongoDB' }];
const enrollments = [
  { studentId: 's1', courseId: 'c1', enrolledAt: '2026-01-10' },
  { studentId: 's1', courseId: 'c2', enrolledAt: '2026-02-01' },
  { studentId: 's2', courseId: 'c2', enrolledAt: '2026-02-03' },
];
const byId = (list) => new Map(list.map((d) => [d._id, d]));
const studentMap = byId(students);
const courseMap = byId(courses);

const coursesOf = (sid) => enrollments.filter((e) => e.studentId === sid).map((e) => courseMap.get(e.courseId).title);
const studentsIn = (cid) => enrollments.filter((e) => e.courseId === cid).map((e) => studentMap.get(e.studentId).name);

function enroll(studentId, courseId) {
  if (enrollments.some((e) => e.studentId === studentId && e.courseId === courseId)) return 'duplicate enrollment rejected';
  enrollments.push({ studentId, courseId, enrolledAt: '2026-03-01' });
  return \`enrolled \${studentMap.get(studentId).name} in \${courseMap.get(courseId).title}\`;
}

console.log('Asha takes', coursesOf('s1'));
console.log('MongoDB has', studentsIn('c2'));
console.log('Meera takes', coursesOf('s3'));
console.log(enroll('s3', 'c1'));
console.log(enroll('s1', 'c1'));
console.log('Node.js has', studentsIn('c1'));`,
      output: `Asha takes [ 'Node.js', 'MongoDB' ]
MongoDB has [ 'Asha', 'Ravi' ]
Meera takes []
enrolled Meera in Node.js
duplicate enrollment rejected
Node.js has [ 'Asha', 'Meera' ]`,
      runnable: true,
      steps: [
        'The join collection answers both directions, courses of a student and students of a course, and stores `enrolledAt` on the link itself.',
        'In MongoDB the duplicate check is a unique compound index `{ studentId: 1, courseId: 1 }`, which also serves the "courses of a student" query; add `{ courseId: 1 }` for the other direction.',
        'Arrays such as `student.courseIds` work for small sets but cannot hold link attributes and grow on both sides.',
      ],
    },
    {
      title: 'Handling deletes and dangling references',
      level: 'advanced',
      language: 'javascript',
      filename: 'delete-batch.js',
      code: `async function deleteBatch(batchId, { mode }) {
  const count = await Student.countDocuments({ batch: batchId });
  if (mode === 'restrict' && count > 0) throw Object.assign(new Error(\`batch has \${count} students\`), { status: 409 });
  if (mode === 'set-null') await Student.updateMany({ batch: batchId }, { $set: { batch: null } });
  await Batch.findByIdAndDelete(batchId);
  return { deleted: batchId.toString(), studentsUpdated: mode === 'set-null' ? count : 0 };
}

console.log(await deleteBatch(b101, { mode: 'restrict' }).catch((e) => \`\${e.status} \${e.message}\`));
console.log(await deleteBatch(b101, { mode: 'set-null' }));
console.log(await Student.countDocuments({ batch: b101 }));`,
      output: `409 batch has 2 students
{ deleted: '6970c1a2b3c4d5e6f7a8b9c0', studentsUpdated: 2 }
0`,
      steps: [
        'MongoDB never cascades or blocks deletes by itself; the service chooses restrict, set-null or cascade per relationship.',
        '`restrict` protects data by refusing to delete a batch that still has students and returning 409 Conflict.',
        'For full consistency run the update and delete in a transaction; the ObjectId in the output is an example value.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Storing references as plain strings', note: 'Type mismatches break queries and populate; use ObjectId with ref.' },
    { code: 'Forgetting to index reference fields', note: 'Lookups by parent scan the collection; index them.' },
    { code: 'Leaving references to deleted documents', note: 'populate returns null unexpectedly; define deletion rules.' },
  ],
  realWorld: [
    'TUC models user-to-bookmark as one-to-many with `userId` in each bookmark, and user-to-topic progress as a join-like collection keyed by userId and topicId with status and completedAt attributes.',
  ],
  mistakes: [
    { mistake: 'Storing student ids in the batch and batch id in the student.', fix: 'Two copies drift apart; keep one side as the source of truth.' },
    { mistake: 'Putting link attributes like grade in an id array.', fix: 'Arrays cannot hold them cleanly; use a join collection.' },
  ],
  bestPractices: [
    'Index every reference field you query.',
    'Use join collections when links have data.',
    'Define deletion behaviour explicitly.',
  ],
  interview: [
    { level: 'beginner', question: 'How do you model a one-to-one relationship in MongoDB?', answer: 'Usually by embedding the related data, such as an address in a student; a separate referenced document is used when it is large, sensitive or accessed separately.' },
    { level: 'beginner', question: 'How do you model one-to-many when the many side is large?', answer: 'Store the parent\'s ObjectId in each child document, index that field, and query children by parent id, rather than keeping a growing array of ids in the parent.' },
    { level: 'intermediate', question: 'What options exist for many-to-many relationships?', answer: 'Arrays of ObjectIds on one or both sides for small stable sets, or a join collection holding both ids and link attributes, protected by a unique compound index.' },
    { level: 'intermediate', question: 'What does ref do in a Mongoose schema?', answer: 'It names the model that an ObjectId path points to so populate() knows which collection to query; MongoDB itself does not enforce that the referenced document exists.' },
    { level: 'advanced', question: 'Does MongoDB enforce referential integrity?', answer: 'No, there are no foreign keys or cascades, so the application must validate references and decide whether deletes are restricted, cascaded or set references to null.' },
    { level: 'scenario', question: 'Students occasionally show "batch: null" after admins clean up old batches. What design change would you make?', answer: 'Define the deletion rule explicitly, for example refusing to delete batches with students or reassigning them first, and run the change in a transaction with an audit log.' },
    { level: 'production', question: 'A product needs students in many courses with a grade per course. How would you model it?', answer: 'Use an enrollments collection with studentId, courseId, grade and dates, a unique compound index on studentId and courseId, and a courseId index for the reverse lookup.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Model', task: 'Model one-to-one, one-to-many and many-to-many for a learning institute.', expected: 'Schemas with indexes.' },
    { level: 'intermediate', title: 'Join', task: 'Build an enrollments collection with a unique compound index.', expected: 'Duplicate enrollment rejected.' },
    { level: 'advanced', title: 'Delete', task: 'Implement restrict and set-null delete behaviours.', expected: 'Tests cover both.' },
  ],
  quiz: [
    { question: 'Where is the reference stored for students in a batch?', options: ['In a growing array on the batch', 'On each student', 'In a third database'], answer: 1, explanation: 'The many side stores the parent id.' },
    { question: 'What suits many-to-many with link attributes?', options: ['Embedding both sides', 'A join collection', 'String concatenation'], answer: 1, explanation: 'Links with data need their own documents.' },
    { question: 'Does MongoDB cascade deletes?', options: ['Yes, always', 'No, the application decides', 'Only with ref'], answer: 1, explanation: 'No foreign keys exist.' },
  ],
  diagrams: [],
};
