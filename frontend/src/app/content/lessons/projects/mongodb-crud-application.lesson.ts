import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'projects',
  topicId: 'mongodb-crud-application',
  title: 'MongoDB CRUD Application',
  level: 'intermediate',
  minutes: 420,
  summary: 'Build a MongoDB-backed CRUD application for a course catalogue with reviews: requirements, document modelling with embedding and referencing, a Mongoose schema with validation and indexes, an Express API with filtering, pagination and partial updates, safe handling of ObjectIds and duplicates, tests against a test database and deployment to MongoDB Atlas.',

  definition: [
    'The MongoDB CRUD application stores courses and their reviews as documents, exposes create, read, update and delete operations through an Express API, and shows how document design, indexes and validation work in practice.',
  ],
  why: [
    'It moves a learner from the in-memory API to a real database, where the important questions are schema design, validation, indexes, query performance and error handling rather than just routing.',
  ],
  internals: [
    'Requirements: create, list, view, update and delete courses (title, slug unique, level, tags, price, published); add reviews with rating 1 to 5; filter by level and tag, search by title, sort by newest or price, paginate; average rating on each course; invalid ids return 400, missing ones 404, duplicate slugs 409.',
    'Document design: embed small bounded data such as tags and a ratings summary in the course document; store reviews in their own collection referencing courseId because they grow without limit; keep ratingCount and ratingSum on the course for fast averages.',
    'Indexes: unique index on slug; compound index on { level: 1, createdAt: -1 } for the common filter and sort; index on reviews { courseId: 1, createdAt: -1 }; a text index on title for search.',
    'API specification: GET /api/v1/courses?level=&tag=&q=&sort=&page=&limit=, GET /api/v1/courses/:id, POST, PATCH, DELETE /api/v1/courses/:id, POST /api/v1/courses/:id/reviews, GET /api/v1/courses/:id/reviews.',
    'Testing and deployment: use a separate test database or mongodb-memory-server, test validation, duplicate slug, invalid id and pagination; deploy with the connection string in an environment variable and an Atlas user limited to that database.',
  ],
  syntax: [
    {
      title: 'Document shapes',
      level: 'intermediate',
      language: 'jsonc',
      code: `// course.json (a document in courses)
{ "_id": "665f1c2e9b1d4c3a2e8f0a11", "title": "Express APIs", "slug": "express-apis", "level": "intermediate",
  "tags": ["node", "rest"], "price": 4999, "published": true,
  "ratingCount": 2, "ratingSum": 9, "createdAt": "2026-06-04T10:00:00Z" }
// review.json (a document in reviews, a separate collection because reviews are unbounded)
{ "_id": "665f1c2e9b1d4c3a2e8f0a90", "courseId": "665f1c2e9b1d4c3a2e8f0a11", "userId": "665f...", "rating": 5,
  "comment": "Clear examples", "createdAt": "2026-06-05T08:30:00Z" }`,
    },
  ],
  examples: [
    {
      title: 'Mongoose schema with validation and indexes',
      level: 'beginner',
      language: 'javascript',
      filename: 'course.model.js',
      code: `// Node.js 24, Mongoose 8 (CommonJS)
const { Schema, model } = require('mongoose');

const courseSchema = new Schema({
  title: { type: String, required: true, trim: true, minlength: 3, maxlength: 120 },
  slug: { type: String, required: true, lowercase: true, match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/ },
  level: { type: String, required: true, enum: ['beginner', 'intermediate', 'advanced'] },
  tags: { type: [String], validate: { validator: (t) => t.length <= 10, message: 'At most 10 tags' } },
  price: { type: Number, required: true, min: 0 },
  published: { type: Boolean, default: false },
  ratingCount: { type: Number, default: 0 },
  ratingSum: { type: Number, default: 0 },
}, { timestamps: true, toJSON: { virtuals: true, versionKey: false } });

courseSchema.virtual('averageRating').get(function () {
  return this.ratingCount ? Math.round((this.ratingSum / this.ratingCount) * 10) / 10 : null;
});

courseSchema.index({ slug: 1 }, { unique: true });
courseSchema.index({ level: 1, createdAt: -1 });
courseSchema.index({ title: 'text' });

module.exports = model('Course', courseSchema);`,
      output: `Behaviour (illustrative): saving { title: 'JS', slug: 'Bad Slug', level: 'expert', price: -1 } fails with a
ValidationError listing title, slug, level and price; a second course with slug express-apis fails with E11000 duplicate key.`,
      steps: [
        'Illustrative; it needs mongoose installed and a MongoDB server. Indexes are built by autoIndex in development; in production create them in a migration or with syncIndexes during deployment.',
        'Schema validation runs before writes, but the unique index is enforced by MongoDB itself, which is the only reliable way to prevent duplicates under concurrency.',
        'averageRating is a virtual derived from the stored counters, so listing courses needs no extra query over reviews.',
      ],
    },
    {
      title: 'Express routes with filters, pagination and safe ids',
      level: 'intermediate',
      language: 'javascript',
      filename: 'courses.routes.js',
      code: `// Node.js 24, Express 5, Mongoose 8 (CommonJS)
const express = require('express');
const { isValidObjectId } = require('mongoose');
const Course = require('./course.model');

const router = express.Router();
const ALLOWED_UPDATE = ['title', 'level', 'tags', 'price', 'published'];

function parseId(req, res, next) {
  if (!isValidObjectId(req.params.id)) return res.status(400).json({ error: { code: 'INVALID_ID', message: 'Invalid course id' } });
  next();
}

router.get('/', async (req, res) => {
  const filter = {};
  if (['beginner', 'intermediate', 'advanced'].includes(req.query.level)) filter.level = req.query.level;
  if (typeof req.query.tag === 'string') filter.tags = req.query.tag;          // string only: blocks {$ne: ...} injection
  if (typeof req.query.q === 'string' && req.query.q.trim()) filter.$text = { $search: req.query.q.trim() };
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 10));
  const sort = req.query.sort === 'price' ? { price: 1, _id: 1 } : { createdAt: -1, _id: -1 };
  const [items, total] = await Promise.all([
    Course.find(filter).sort(sort).skip((page - 1) * limit).limit(limit).lean({ virtuals: true }),
    Course.countDocuments(filter),
  ]);
  res.json({ items, page, limit, total });
});

router.get('/:id', parseId, async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Course not found' } });
  res.json(course);
});

router.patch('/:id', parseId, async (req, res) => {
  const update = Object.fromEntries(Object.entries(req.body ?? {}).filter(([k]) => ALLOWED_UPDATE.includes(k)));
  const course = await Course.findByIdAndUpdate(req.params.id, { $set: update }, { new: true, runValidators: true });
  if (!course) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Course not found' } });
  res.json(course);
});

module.exports = router;
// error middleware maps err.name === 'ValidationError' to 422 and err.code === 11000 to 409`,
      output: `Behaviour (illustrative): GET /api/v1/courses?level=intermediate&page=2&limit=5 returns items 6 to 10 with the total;
GET /api/v1/courses/123 returns 400 INVALID_ID; PATCH with { "slug": "x", "price": -5 } ignores slug and fails validation on price with 422.`,
      steps: [
        'Illustrative; lean({ virtuals: true }) needs the mongoose-lean-virtuals plugin, otherwise compute averageRating in the route. The routes rely on Express 5 forwarding rejected promises to the error middleware.',
        'Only allowlisted fields are updated with $set, and runValidators applies schema rules to updates, which Mongoose skips by default. Accepting only string query values prevents operator injection such as tag[$ne]=x.',
        'Sorting includes _id as a tie-breaker so pages are stable; for very large collections switch from skip to range (cursor) pagination.',
      ],
    },
    {
      title: 'Adding a review atomically',
      level: 'advanced',
      language: 'javascript',
      filename: 'add-review.js',
      code: `// Node.js 24, Mongoose 8: insert the review and update the counters in one transaction (replica set or Atlas required)
const mongoose = require('mongoose');
const Course = require('./course.model');
const Review = require('./review.model');

async function addReview(courseId, userId, rating, comment) {
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw Object.assign(new Error('Rating must be a whole number from 1 to 5'), { status: 422 });
  }
  const session = await mongoose.startSession();
  try {
    return await session.withTransaction(async () => {
      const [review] = await Review.create([{ courseId, userId, rating, comment }], { session });
      const updated = await Course.updateOne(
        { _id: courseId, published: true },
        { $inc: { ratingCount: 1, ratingSum: rating } },
        { session },
      );
      if (updated.matchedCount === 0) throw Object.assign(new Error('Course not found'), { status: 404 });
      return review;
    });
  } finally {
    await session.endSession();
  }
}
module.exports = { addReview };
// review.model.js adds reviewSchema.index({ courseId: 1, userId: 1 }, { unique: true }) so each user reviews a course once`,
      output: `Behaviour (illustrative): a valid review inserts one document and increments ratingCount by 1 and ratingSum by the rating;
reviewing a missing or unpublished course throws 404 and the inserted review is rolled back; a second review by the same user fails with E11000 (409).`,
      steps: [
        'Illustrative; multi-document transactions require a replica set, which MongoDB Atlas always provides; a single local mongod must be started as a one-node replica set.',
        '$inc updates the counters atomically on the server, so concurrent reviews cannot overwrite each other the way a read-modify-write in JavaScript could.',
        'withTransaction retries transient errors automatically. Without transactions, an alternative is to recompute the counters with an aggregation, accepting brief inconsistency.',
      ],
    },
  ],
  lineByLine: [
    { code: 'courseSchema.index({ slug: 1 }, { unique: true })', note: 'The database rejects duplicate slugs.' },
    { code: 'if (typeof req.query.tag === \'string\')', note: 'Objects in query strings cannot inject operators.' },
    { code: '{ $inc: { ratingCount: 1, ratingSum: rating } }', note: 'Counters are updated atomically on the server.' },
  ],
  realWorld: [
    'In the TUC Node.js path this project prepares learners for the MongoDB side of the TUC Institute Management Backend, where students, batches and fee payments use the same embedding and referencing decisions.',
  ],
  mistakes: [
    { mistake: 'Embedding an unbounded reviews array in each course.', fix: 'Use a separate collection.' },
    { mistake: 'Querying without indexes for the common filters.', fix: 'Add compound indexes matching filter and sort.' },
    { mistake: 'Passing req.body straight into an update.', fix: 'Allowlist fields and run validators.' },
  ],
  bestPractices: [
    'Embed bounded data; reference unbounded data.',
    'Create indexes for your real queries.',
    'Validate ids and input before querying.',
  ],
  interview: [
    { level: 'beginner', question: 'When do you embed and when do you reference in MongoDB?', answer: 'Embed data that is small, bounded and read with its parent, such as tags; reference data that grows without limit, is shared or is queried independently, such as reviews or users.' },
    { level: 'beginner', question: 'How do you design indexes for a course listing?', answer: 'Look at the actual filters and sorts and create compound indexes that follow the equality, sort, range order, such as level then createdAt, and confirm with explain that queries use IXSCAN.' },
    { level: 'intermediate', question: 'Why must update queries run validators in Mongoose?', answer: 'findByIdAndUpdate and updateOne skip schema validation by default, so without runValidators an update could store a negative price or an invalid level.' },
    { level: 'intermediate', question: 'How do you return correct status codes for MongoDB errors?', answer: 'Check ObjectId validity first for 400, return 404 when nothing matches, map ValidationError to 422 and duplicate key error 11000 to 409, and hide other errors behind a generic 500.' },
    { level: 'advanced', question: 'What is NoSQL injection and how do you prevent it in this API?', answer: 'Query parameters parsed as objects can inject operators like $ne or $gt; accept only expected primitive types, allowlist fields and use sanitising middleware or schema validation for input.' },
    { level: 'scenario', question: 'The course list gets slow once the collection reaches a million documents. How do you investigate?', answer: 'Run explain with executionStats on the slow query, look for COLLSCAN or large docsExamined, add or reorder a compound index for the filter and sort, and replace deep skip pagination with range pagination.' },
    { level: 'production', question: 'How do you keep average ratings accurate when many users review at once?', answer: 'Store count and sum on the course and update them with $inc in the same transaction as inserting the review, or recompute them periodically with an aggregation.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Model', task: 'Create the course and review schemas with indexes.', expected: 'Validation and duplicates are rejected.' },
    { level: 'intermediate', title: 'API', task: 'Implement filtered, paginated listing and partial updates.', expected: 'Unknown fields are ignored.' },
    { level: 'advanced', title: 'Performance', task: 'Load 100,000 courses and check explain plans.', expected: 'Listing queries use indexes.' },
  ],
  quiz: [
    { question: 'Where should unbounded reviews be stored?', options: ['Embedded array in the course', 'A separate collection referencing courseId', 'In the course title'], answer: 1, explanation: 'Unbounded arrays bloat the parent document.' },
    { question: 'What does runValidators do on an update?', options: ['Creates indexes', 'Applies schema validation to the update', 'Starts a transaction'], answer: 1, explanation: 'Updates skip validation by default.' },
    { question: 'Which operator updates a counter atomically?', options: ['$set after reading', '$inc', '$push'], answer: 1, explanation: 'The server applies the increment in one step.' },
  ],
  diagrams: [],
};
