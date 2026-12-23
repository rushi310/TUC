import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'mongodb',
  topicId: 'week-6-machine-test',
  title: 'Week 6 Machine Test: Institute Fee Management and Reporting',
  level: 'intermediate',
  minutes: 90,
  summary: 'A timed machine test: build an Express and MongoDB fee management API for an institute that records fee payments, keeps payment history, accepts payment screenshot uploads, calculates pending fees, produces batch-wise and monthly revenue reports with aggregation, and sends payment confirmation emails without duplicating payments.',

  definition: [
    'This machine test checks whether you can combine Mongoose models, validation, idempotent writes, file uploads, aggregation reports and background email within 90 minutes.',
  ],
  why: [
    'Fee systems mix money, reporting and side effects, so they test correctness under retries, data modelling for reports and clean separation of concerns.',
  ],
  internals: [
    'Requirements: POST /api/payments (studentId, amount, mode, reference, paidAt) with validation and a unique reference; GET /api/students/:id/payments history; POST /api/payments/:id/screenshot (image, 2 MB limit).',
    'GET /api/students/:id/pending returns fee minus paid; GET /api/reports/revenue?groupBy=batch|month returns aggregation results in Asia/Kolkata time.',
    'After a payment is stored, queue a confirmation email; email failure must not undo the payment, and retries must not send duplicates.',
    'Grading: correctness 35%, validation and errors 20%, aggregation reports 20%, code structure 15%, tests and README 10%.',
    'Suggested structure: models/ (Student, Batch, Payment), services/ (payment, report, email), routes/, middleware/ (validate, upload, error), tests/.',
  ],
  syntax: [
    {
      title: 'Reference report service',
      level: 'advanced',
      language: 'javascript',
      code: `const Payment = require('../models/payment.model');

const TZ = 'Asia/Kolkata';
const groupKeys = {
  batch: '$batch',
  month: { $dateToString: { format: '%Y-%m', date: '$paidAt', timezone: TZ } },
};

async function revenueReport(groupBy) {
  if (!Object.hasOwn(groupKeys, groupBy)) throw Object.assign(new Error('groupBy must be batch or month'), { status: 400 });
  return Payment.aggregate([
    { $match: { status: 'paid' } },
    { $group: { _id: groupKeys[groupBy], revenue: { $sum: '$amount' }, payments: { $sum: 1 } } },
    { $sort: { _id: 1 } },
    { $project: { _id: 0, key: '$_id', revenue: 1, payments: 1 } },
  ]).option({ maxTimeMS: 5000 });
}

module.exports = { revenueReport };`,
    },
  ],
  examples: [
    {
      title: 'Fee rules as pure functions',
      level: 'beginner',
      language: 'javascript',
      filename: 'fee-rules.js',
      code: `const batches = { B101: 12000, B102: 10000 };
const students = [
  { id: 's1', name: 'Asha', batch: 'B101' }, { id: 's2', name: 'Ravi', batch: 'B101' }, { id: 's3', name: 'Meera', batch: 'B102' },
];
const payments = [];
const paidBy = (studentId) => payments.filter((p) => p.studentId === studentId).reduce((t, p) => t + p.amount, 0);

function addPayment({ studentId, amount, paidAt, reference }) {
  if (!Number.isInteger(amount) || amount <= 0) return { status: 422, error: 'amount must be a positive integer' };
  if (payments.some((p) => p.reference === reference)) return { status: 409, error: 'duplicate payment reference' };
  const student = students.find((s) => s.id === studentId);
  if (!student) return { status: 404, error: 'student not found' };
  const paid = paidBy(studentId);
  if (paid + amount > batches[student.batch]) return { status: 422, error: 'amount exceeds pending fee' };
  payments.push({ studentId, amount, paidAt, reference, batch: student.batch });
  return { status: 201, pending: batches[student.batch] - paid - amount };
}
const log = (r) => console.log(JSON.stringify(r));
log(addPayment({ studentId: 's1', amount: 5000, paidAt: '2026-01-05', reference: 'UPI-1' }));
log(addPayment({ studentId: 's1', amount: 5000, paidAt: '2026-01-05', reference: 'UPI-1' }));
log(addPayment({ studentId: 's2', amount: 3000, paidAt: '2026-01-20', reference: 'CASH-7' }));
log(addPayment({ studentId: 's3', amount: 4000, paidAt: '2026-02-10', reference: 'CARD-3' }));
log(addPayment({ studentId: 's1', amount: 8000, paidAt: '2026-02-11', reference: 'UPI-2' }));
log(addPayment({ studentId: 's1', amount: 4000, paidAt: '2026-02-12', reference: 'UPI-3' }));

const report = {};
for (const p of payments) {
  const key = \`\${p.batch} \${p.paidAt.slice(0, 7)}\`;
  report[key] = (report[key] ?? 0) + p.amount;
}
console.log(JSON.stringify(report));
console.log(students.map((s) => \`\${s.name}:\${batches[s.batch] - paidBy(s.id)}\`).join(' '));`,
      output: `{"status":201,"pending":7000}
{"status":409,"error":"duplicate payment reference"}
{"status":201,"pending":9000}
{"status":201,"pending":6000}
{"status":422,"error":"amount exceeds pending fee"}
{"status":201,"pending":3000}
{"B101 2026-01":8000,"B102 2026-02":4000,"B101 2026-02":4000}
Asha:3000 Ravi:9000 Meera:6000`,
      runnable: true,
      steps: [
        'Writing the rules as pure functions first lets you test them in seconds before wiring Express and MongoDB.',
        'In the real API the duplicate check is a unique index on reference and the pending check is the conditional `$inc` from the Transactions lesson, so concurrent requests cannot break them.',
        'The batch-and-month totals are what the revenue report pipeline computes with `$group`.',
      ],
    },
    {
      title: 'Payment route with upload and queued email',
      level: 'advanced',
      language: 'javascript',
      filename: 'payments.routes.js',
      code: `const express = require('express');
const multer = require('multer');
const paymentService = require('../services/payment.service');
const emailQueue = require('../services/email.queue');

const router = express.Router();
const upload = multer({
  dest: 'uploads/screenshots',
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) => cb(null, ['image/png', 'image/jpeg'].includes(file.mimetype)),
});

router.post('/payments', async (req, res, next) => {
  try {
    const payment = await paymentService.record(req.body);
    emailQueue.add('payment-confirmation', { paymentId: payment.id }, { jobId: \`confirm-\${payment.id}\` });
    res.status(201).json(payment);
  } catch (err) {
    next(err);
  }
});

router.post('/payments/:id/screenshot', upload.single('screenshot'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(422).json({ error: 'PNG or JPEG screenshot required' });
    res.json(await paymentService.attachScreenshot(req.params.id, req.file.path));
  } catch (err) {
    next(err);
  }
});

module.exports = router;`,
      output: `POST /api/payments {"studentId":"s1","amount":5000,"mode":"upi","reference":"UPI-1"} -> 201 {"id":"6650...","pending":7000}
POST /api/payments (same body again) -> 409 {"error":"Duplicate payment reference"}
POST /api/payments/6650.../screenshot (receipt.pdf) -> 422 {"error":"PNG or JPEG screenshot required"}`,
      steps: [
        'The output is illustrative and assumes the payment service, error handler and a queue such as BullMQ (whose add method takes a name, data and options) exist; it uses multer 2.x for uploads.',
        'The email job uses the payment id as its jobId, so retrying the enqueue does not send a second confirmation, and a mail outage never rolls back the stored payment.',
        'The file filter rejects non-images without throwing, so the route answers 422 instead of a generic 500.',
      ],
    },
    {
      title: 'Integration test for the revenue report',
      level: 'intermediate',
      language: 'javascript',
      filename: 'reports.test.js',
      code: `const request = require('supertest');
const app = require('../src/app');
const { seed, reset } = require('./fixtures');

beforeEach(async () => {
  await reset();
  await seed();
});

test('revenue grouped by batch', async () => {
  const res = await request(app).get('/api/reports/revenue?groupBy=batch').expect(200);
  expect(res.body).toEqual([
    { key: 'B101', revenue: 12000, payments: 3 },
    { key: 'B102', revenue: 4000, payments: 1 },
  ]);
});

test('revenue grouped by month in India time', async () => {
  const res = await request(app).get('/api/reports/revenue?groupBy=month').expect(200);
  expect(res.body.map((r) => r.key)).toEqual(['2026-01', '2026-02']);
});

test('rejects unknown grouping', async () => {
  await request(app).get('/api/reports/revenue?groupBy=student').expect(400);
});`,
      output: `PASS tests/reports.test.js
✓ revenue grouped by batch
✓ revenue grouped by month in India time
✓ rejects unknown grouping
Tests: 3 passed, 3 total`,
      steps: [
        'This assumes Jest with supertest, a test MongoDB such as mongodb-memory-server, and fixtures seeding the accepted payments from the fee-rules example; the Jest summary is abbreviated and shown without indentation.',
        'The expected totals match the pure-function example: B101 has 5000, 3000 and 4000, and B102 has 4000.',
        'Testing the 400 path proves the groupBy allowlist in the report service, which also keeps user input out of the pipeline.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Checking duplicates with a find before insert', note: 'Races allow duplicates; use a unique index.' },
    { code: 'Sending email before the payment is saved', note: 'Emails for failed payments; queue after commit.' },
    { code: 'Grouping months in UTC', note: 'Indian month boundaries wrong; set timezone.' },
  ],
  realWorld: [
    'TUC\'s lessons on aggregation, transactions and file uploads provide the pieces this test combines into one service.',
  ],
  mistakes: [
    { mistake: 'Trusting the client\'s pending amount.', fix: 'Compute pending on the server.' },
    { mistake: 'Storing screenshots in MongoDB documents.', fix: 'Store files on disk or object storage and save the path.' },
  ],
  bestPractices: [
    'Validate input at the edge.',
    'Enforce uniqueness in the database.',
    'Keep side effects out of the request\'s critical path.',
  ],
  interview: [
    { level: 'beginner', question: 'How did you prevent duplicate payments in your fee API?', answer: 'A unique index on the payment reference turns a retried insert into a duplicate key error that the API maps to 409, and the email job uses the payment id so it is not sent twice.' },
    { level: 'beginner', question: 'How do you calculate a student\'s pending fee reliably?', answer: 'Compute it on the server as the batch fee minus the sum of paid payments, using an aggregation or a maintained paid counter updated with a conditional $inc.' },
    { level: 'intermediate', question: 'How did you build the monthly revenue report?', answer: 'A pipeline matches paid payments, groups by $dateToString with format %Y-%m and timezone Asia/Kolkata summing amounts, then sorts by month.' },
    { level: 'intermediate', question: 'How do you handle payment screenshot uploads safely?', answer: 'multer with a size limit and an image MIME allowlist, a generated file name on disk or object storage, and only the stored path saved on the payment document.' },
    { level: 'advanced', question: 'Why queue confirmation emails instead of sending them in the request?', answer: 'Email can be slow or fail; queueing keeps the API fast, lets the job retry independently, and never rolls back a valid payment because of a mail outage.' },
    { level: 'scenario', question: 'The examiner sends the same payment request twice quickly. What should happen in your API?', answer: 'The first insert succeeds with 201 and the second hits the unique reference index, returning 409 without changing the paid total or sending another email.' },
    { level: 'production', question: 'How would you extend the test to support partial refunds?', answer: 'Add a refunds collection or refunded status with amounts, include them as negative values in pending and revenue calculations, and write tests for over-refund attempts.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Build', task: 'Implement the fee API to the requirements within 90 minutes.', expected: 'All endpoints work.' },
    { level: 'intermediate', title: 'Reports', task: 'Add batch and month revenue reports with tests.', expected: 'Reports correct in India time.' },
    { level: 'advanced', title: 'Review', task: 'Write a README with setup, decisions and known limitations.', expected: 'Reviewer can run it.' },
  ],
  quiz: [
    { question: 'How do you stop duplicate payment inserts?', options: ['A find before insert', 'A unique index on reference', 'A setTimeout'], answer: 1, explanation: 'The database enforces it.' },
    { question: 'Where should confirmation emails be sent from?', options: ['Inside the request before saving', 'A queue after saving', 'The browser'], answer: 1, explanation: 'Sending from a queue after the save commits means a failed email never rolls back or blocks the saved data.' },
    { question: 'Which option fixes monthly boundaries for India?', options: ['utc: false', 'timezone: \'Asia/Kolkata\'', 'locale: \'en-IN\''], answer: 1, explanation: 'Date operators take timezone.' },
  ],
  diagrams: [],
};
