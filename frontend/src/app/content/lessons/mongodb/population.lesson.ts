import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'mongodb',
  topicId: 'population',
  title: 'Population',
  level: 'intermediate',
  minutes: 14,
  summary: 'Resolving references with Mongoose 8.x populate(): populating a single ObjectId and arrays of ids, choosing fields with select, filtering with match, nested populate across several levels, virtual populate for reverse relationships, the extra queries populate runs, and when MongoDB\'s $lookup aggregation stage is the better tool.',

  definition: [
    'Population is Mongoose\'s mechanism for replacing ObjectId references in query results with the referenced documents by running additional queries against the referenced collections and merging the results in Node.js.',
  ],
  why: [
    'APIs constantly need "the batch with its students" or "the payment with the student\'s name"; populate expresses this in one line, but it runs extra queries, so you need to know how to keep it fast and when to switch to $lookup.',
  ],
  internals: [
    '`Student.find().populate(\'batch\')` runs one query for students, then one `Batch.find({ _id: { $in: [...] } })` with the distinct ids, and replaces each id with its document.',
    'Options: `populate({ path: \'batch\', select: \'code startDate\' })` limits fields; `match` filters populated documents (non-matching ones become null or are removed from arrays); `options: { sort, limit }` shape arrays.',
    'Nested populate: `populate({ path: \'batch\', populate: { path: \'mentor\', select: \'name\' } })` adds one query per level.',
    'Virtual populate: `batchSchema.virtual(\'students\', { ref: \'Student\', localField: \'_id\', foreignField: \'batch\' })` lets a batch list its students without storing an array of ids.',
    '`$lookup` runs the join inside the database in one aggregation, which suits reports, filtering or sorting on joined fields and large datasets; populate suits simple API reads and works with Mongoose documents.',
  ],
  syntax: [
    {
      title: 'populate',
      level: 'beginner',
      language: 'javascript',
      code: `await Enrollment.find().populate('student')
await Enrollment.find().populate('student', 'name email')            // selected fields
await Enrollment.find().populate({ path: 'course', match: { active: true }, select: 'title' })
await Enrollment.find().populate('student').populate('course')`,
    },
  ],
  examples: [
    {
      title: 'Populating a reference and choosing fields',
      level: 'beginner',
      language: 'javascript',
      filename: 'populate-basic.js',
      code: `mongoose.set('debug', true);
const students = await Student.find({ name: /^A/ }).populate({ path: 'batch', select: 'code -_id' }).lean();
console.log(students);`,
      output: `Mongoose: students.find({ name: /^A/ }, {})
Mongoose: batches.find({ _id: { '$in': [ new ObjectId('6970c1a2b3c4d5e6f7a8b9c0') ] } }, { projection: { code: 1, _id: 0 } })
[ { _id: new ObjectId('6970c1a2b3c4d5e6f7a8b9d1'), name: 'Asha', batch: { code: 'B101' }, __v: 0 } ]`,
      steps: [
        'Debug mode shows the two queries: the students query, then one batches query with `$in` over the distinct batch ids.',
        '`select: \'code -_id\'` returns only the batch code, which keeps responses small.',
        'The ObjectIds and debug formatting are illustrative; the exact layout of debug lines differs slightly between Mongoose versions.',
      ],
    },
    {
      title: 'Why populate batches its queries',
      level: 'intermediate',
      language: 'javascript',
      filename: 'populate-batching.js',
      code: `let queries = 0;
const users = new Map([['u1', { _id: 'u1', name: 'Asha' }], ['u2', { _id: 'u2', name: 'Ravi' }], ['u3', { _id: 'u3', name: 'Meera' }]]);
const posts = [
  { _id: 'p1', title: 'Indexes', author: 'u1' },
  { _id: 'p2', title: 'Joins', author: 'u2' },
  { _id: 'p3', title: 'Aggregation', author: 'u1' },
  { _id: 'p4', title: 'Sharding', author: 'u3' },
];
const db = {
  findPosts: async () => { queries++; return posts.map((p) => ({ ...p })); },
  findUserById: async (id) => { queries++; return users.get(id); },
  findUsersIn: async (ids) => { queries++; return ids.map((id) => users.get(id)); },
};

async function naive() {
  const list = await db.findPosts();
  for (const p of list) p.author = (await db.findUserById(p.author)).name;
  return list;
}

async function batched() {
  const list = await db.findPosts();
  const ids = [...new Set(list.map((p) => p.author))];
  const byId = new Map((await db.findUsersIn(ids)).map((u) => [u._id, u]));
  for (const p of list) p.author = byId.get(p.author).name;
  return list;
}

(async () => {
  for (const fn of [naive, batched]) {
    queries = 0;
    const list = await fn();
    console.log(\`\${fn.name}: \${queries} queries ->\`, list.map((p) => \`\${p.title}/\${p.author}\`).join(', '));
  }
})();`,
      output: `naive: 5 queries -> Indexes/Asha, Joins/Ravi, Aggregation/Asha, Sharding/Meera
batched: 2 queries -> Indexes/Asha, Joins/Ravi, Aggregation/Asha, Sharding/Meera`,
      runnable: true,
      steps: [
        'The naive loop makes one query per post (the N+1 problem): with 100 posts it would make 101 queries.',
        'The batched version collects distinct ids and fetches them with one `$in` query, which is what Mongoose\'s populate does for each path.',
        'The query count grows with the number of populated paths and nesting levels, not with the number of documents.',
      ],
    },
    {
      title: 'Nested populate, virtual populate and the $lookup alternative',
      level: 'advanced',
      language: 'javascript',
      filename: 'populate-advanced.js',
      code: `batchSchema.virtual('students', { ref: 'Student', localField: '_id', foreignField: 'batch' });

const batch = await Batch.findOne({ code: 'B101' })
  .populate({ path: 'mentor', select: 'name' })
  .populate({ path: 'students', select: 'name -_id', options: { sort: { name: 1 } } })
  .lean({ virtuals: true });
console.log(batch.mentor.name, batch.students);

const report = await Batch.aggregate([
  { $lookup: { from: 'students', localField: '_id', foreignField: 'batch', as: 'students' } },
  { $project: { code: 1, studentCount: { $size: '$students' } } },
  { $match: { studentCount: { $gte: 2 } } },
]);
console.log(report);`,
      output: `Kiran Rao [ { name: 'Asha' }, { name: 'Ravi' } ]
[ { _id: new ObjectId('6970c1a2b3c4d5e6f7a8b9c0'), code: 'B101', studentCount: 2 } ]`,
      steps: [
        'The virtual `students` path lets a batch list its students without storing an array of student ids in the batch.',
        'The populate version runs three queries (batch, mentor, students); filtering batches by student count is impossible with populate because the join happens after the query.',
        'The `$lookup` report joins, counts and filters inside MongoDB in one aggregation, which is the right tool for reports; the ObjectId is an example value.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Populating every field of large documents', note: 'Responses bloat; pass select.' },
    { code: 'Using populate to filter parents by child fields', note: 'match only filters the populated docs; use $lookup.' },
    { code: 'Populating inside a loop of findById calls', note: 'N+1 queries; populate one find.' },
  ],
  realWorld: [
    'TUC\'s API returns a user\'s bookmarks with populated topic titles using select to fetch only the title and domain fields.',
  ],
  mistakes: [
    { mistake: 'Expecting populate to be a database join.', fix: 'It runs separate queries and merges in Node.js.' },
    { mistake: 'Forgetting that missing referenced documents populate as null.', fix: 'Handle null in responses.' },
  ],
  bestPractices: [
    'Select only the populated fields you need.',
    'Combine populate with lean for read-only responses.',
    'Use $lookup for reports and joined filters.',
  ],
  interview: [
    { level: 'beginner', question: 'What does populate() do in Mongoose?', answer: 'It replaces ObjectId references in query results with the referenced documents by running extra queries on the referenced collections and merging the results in Node.js.' },
    { level: 'beginner', question: 'How many queries does Student.find().populate(\'batch\') run?', answer: 'Two: one for the students and one batches query using $in over the distinct batch ids, regardless of how many students are returned.' },
    { level: 'intermediate', question: 'What is nested populate?', answer: 'Populating references inside already populated documents, such as a batch\'s mentor inside each student\'s batch, with one additional query per level.' },
    { level: 'intermediate', question: 'What is virtual populate?', answer: 'A virtual defined with ref, localField and foreignField that populates the documents pointing at this one, such as a batch\'s students, without storing an array of ids.' },
    { level: 'advanced', question: 'When would you use $lookup instead of populate?', answer: 'For reports and large datasets, when filtering or sorting by joined fields, or when the join should happen in one database round trip inside an aggregation pipeline.' },
    { level: 'scenario', question: 'An endpoint listing 50 orders with populated customers and products takes 3 seconds. How do you investigate?', answer: 'Enable Mongoose debug to count queries, check for populate inside loops, add select and lean, confirm indexes on the referenced fields, and consider $lookup for the report.' },
    { level: 'production', question: 'A populated author is null for some posts. What are the likely causes?', answer: 'The referenced user was deleted, the stored id has the wrong type such as a string instead of ObjectId, the ref names the wrong model, or a match option filtered it out.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Populate', task: 'Return students with batch code and mentor name.', expected: 'Two-level populate with select.' },
    { level: 'intermediate', title: 'Virtual', task: 'Add a virtual populate for a batch\'s students.', expected: 'No id array stored.' },
    { level: 'advanced', title: 'Report', task: 'Rewrite a slow populate report using $lookup.', expected: 'Query count and time compared.' },
  ],
  quiz: [
    { question: 'How does populate fetch referenced documents?', options: ['A server-side join', 'Separate queries merged in Node.js', 'GraphQL'], answer: 1, explanation: 'populate runs extra queries.' },
    { question: 'What happens when a referenced document is missing?', options: ['An error is thrown', 'The field becomes null', 'The parent is deleted'], answer: 1, explanation: 'Missing refs populate as null.' },
    { question: 'Which tool filters parents by joined fields?', options: ['populate match', '$lookup in an aggregation', 'select'], answer: 1, explanation: '$lookup joins in the database.' },
  ],
  diagrams: [],
};
