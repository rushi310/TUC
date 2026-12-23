import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'mongodb',
  topicId: 'transactions',
  title: 'Transactions',
  level: 'advanced',
  minutes: 16,
  summary: 'MongoDB 8.0 transactions from Node.js: why single-document writes are already atomic, when multi-document ACID transactions are needed, client sessions and session.withTransaction in the driver and Mongoose 8.x, the replica set requirement, transient errors and retries, and preventing duplicate payments with unique idempotency keys.',

  definition: [
    'A transaction is a group of reads and writes, possibly across several documents and collections, that MongoDB commits all together or aborts entirely, giving all-or-nothing behaviour and snapshot isolation.',
  ],
  why: [
    'Recording a payment usually touches a payments collection and a student\'s fee balance; if the server crashes between the two writes, data becomes inconsistent unless both happen atomically.',
  ],
  internals: [
    'Every single-document write is atomic, including updates to embedded arrays, so designs that keep related data in one document often avoid transactions entirely.',
    'Multi-document transactions require a replica set or sharded cluster (Atlas or a local single-node replica set), run inside a client session, and default to a 60-second lifetime limit (transactionLifetimeLimitSeconds).',
    'Driver: `await session.withTransaction(async () => { await a.insertOne(doc, { session }); await b.updateOne(filter, update, { session }); })`; every operation must pass the session, and withTransaction retries on TransientTransactionError and UnknownTransactionCommitResult.',
    'Mongoose 8: `await mongoose.connection.transaction(async (session) => { ... })` or `Model.create([doc], { session })`; the callback may run more than once, so it must be safe to retry.',
    'Duplicate payment prevention: a unique index on an idempotency key or gateway reference makes a retried request fail with E11000 instead of charging twice; atomic conditional updates (`$inc` with a filter) prevent overpayment without transactions.',
  ],
  syntax: [
    {
      title: 'Transaction with a session',
      level: 'beginner',
      language: 'javascript',
      code: `const session = await mongoose.startSession()
try {
  await session.withTransaction(async () => {
    await Account.updateOne({ _id: from }, { $inc: { balance: -amount } }, { session })
    await Account.updateOne({ _id: to }, { $inc: { balance: amount } }, { session })
  })
} finally {
  await session.endSession()
}`,
    },
  ],
  examples: [
    {
      title: 'Atomic single-document updates',
      level: 'beginner',
      language: 'javascript',
      filename: 'atomic.mongosh.js',
      code: `db.fees.insertOne({ _id: 's1', due: 12000, paid: 5000 })
db.fees.updateOne(
  { _id: 's1', $expr: { $lte: [{ $add: ['$paid', 4000] }, '$due'] } },
  { $inc: { paid: 4000 } },
)
db.fees.updateOne(
  { _id: 's1', $expr: { $lte: [{ $add: ['$paid', 5000] }, '$due'] } },
  { $inc: { paid: 5000 } },
)
db.fees.findOne({ _id: 's1' })`,
      output: `{ acknowledged: true, insertedId: 's1' }
{ acknowledged: true, insertedId: null, matchedCount: 1, modifiedCount: 1, upsertedCount: 0 }
{ acknowledged: true, insertedId: null, matchedCount: 0, modifiedCount: 0, upsertedCount: 0 }
{ _id: 's1', due: 12000, paid: 9000 }`,
      steps: [
        'Each acknowledgement is printed on one line here; mongosh spreads longer ones across several lines.',
        'The filter and the `$inc` are applied atomically in one document, so two concurrent requests cannot both pass the check and overpay.',
        'The second update matched nothing because 9000 + 5000 exceeds 12000, which the API can report as an overpayment error without any transaction.',
      ],
    },
    {
      title: 'Commit, rollback and idempotency keys',
      level: 'intermediate',
      language: 'javascript',
      filename: 'transaction-model.js',
      code: `const db = { fees: { s1: { due: 12000, paid: 5000 } }, payments: [], receipts: new Set() };

function withTransaction(work) {
  const snapshot = structuredClone(db);
  try {
    return work(db);
  } catch (err) {
    Object.assign(db, snapshot);
    throw err;
  }
}
function pay(studentId, amount, idempotencyKey) {
  return withTransaction((tx) => {
    if (tx.receipts.has(idempotencyKey)) return 'duplicate ignored';
    tx.payments.push({ studentId, amount, idempotencyKey });
    tx.fees[studentId].paid += amount;
    if (tx.fees[studentId].paid > tx.fees[studentId].due) throw new Error('overpayment');
    tx.receipts.add(idempotencyKey);
    return \`paid \${amount}, pending \${tx.fees[studentId].due - tx.fees[studentId].paid}\`;
  });
}
const attempt = (...args) => {
  try {
    console.log(pay(...args));
  } catch (err) {
    console.log('rolled back:', err.message);
  }
};
attempt('s1', 4000, 'k1');
attempt('s1', 4000, 'k1');
attempt('s1', 5000, 'k2');
console.log('payments', db.payments.length, 'paid', db.fees.s1.paid);`,
      output: `paid 4000, pending 3000
duplicate ignored
rolled back: overpayment
payments 1 paid 9000`,
      runnable: true,
      steps: [
        'The snapshot-and-restore wrapper models all-or-nothing: the third payment had already been pushed and added when the check failed, and both writes were undone.',
        'The idempotency key makes a retried request harmless; in MongoDB this is a unique index on the key, so a duplicate insert fails with E11000.',
        'MongoDB uses snapshot isolation and write conflicts rather than copying data, but the visible guarantee is the same: no partial payment is ever stored.',
      ],
    },
    {
      title: 'A payment transaction with Mongoose',
      level: 'advanced',
      language: 'javascript',
      filename: 'record-payment.js',
      code: `const mongoose = require('mongoose');
const Payment = mongoose.model('Payment', new mongoose.Schema({
  studentId: { type: String, required: true },
  amount: { type: Number, required: true, min: 1 },
  reference: { type: String, required: true, unique: true },
}));
const Fee = mongoose.model('Fee', new mongoose.Schema({ _id: String, due: Number, paid: Number }));

async function recordPayment({ studentId, amount, reference }) {
  try {
    return await mongoose.connection.transaction(async (session) => {
      const fee = await Fee.findOneAndUpdate(
        { _id: studentId, $expr: { $lte: [{ $add: ['$paid', amount] }, '$due'] } },
        { $inc: { paid: amount } },
        { new: true, session },
      );
      if (!fee) throw Object.assign(new Error('Amount exceeds pending fee'), { status: 422 });
      await Payment.create([{ studentId, amount, reference }], { session });
      return { pending: fee.due - fee.paid };
    });
  } catch (err) {
    if (err.code === 11000) throw Object.assign(new Error('Duplicate payment reference'), { status: 409 });
    throw err;
  }
}

(async () => {
  await Fee.create({ _id: 's1', due: 12000, paid: 5000 });
  console.log(await recordPayment({ studentId: 's1', amount: 4000, reference: 'UPI-1' }));
  await recordPayment({ studentId: 's1', amount: 1000, reference: 'UPI-1' }).catch((e) => console.log(e.status, e.message));
  console.log((await Fee.findById('s1')).paid);
})();`,
      output: `{ pending: 3000 }
409 Duplicate payment reference
9000`,
      steps: [
        'This assumes Mongoose 8 connected to a replica set (Atlas or a local single-node replica set) with the unique index on reference already built; transactions fail on a standalone server.',
        'The retried request incremented the fee inside the transaction, then the duplicate reference aborted it, so `paid` stays 9000 instead of 10000.',
        '`Payment.create` takes an array when passing options; the session must be given to every operation inside the callback.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Using transactions for every write', note: 'Adds latency and contention; design for single-document atomicity.' },
    { code: 'Forgetting { session } on one operation', note: 'That write happens outside the transaction.' },
    { code: 'Side effects such as emails inside the callback', note: 'Retries send duplicates; do them after commit.' },
  ],
  realWorld: [
    'TUC\'s planned backend keeps each user\'s progress, notes and bookmarks in documents that are updated atomically one at a time, so it does not need multi-document transactions for these writes.',
  ],
  mistakes: [
    { mistake: 'Running transactions on a standalone mongod.', fix: 'Use a replica set, even single-node, locally.' },
    { mistake: 'Relying on app-level duplicate checks only.', fix: 'Add a unique index on the payment reference.' },
  ],
  bestPractices: [
    'Prefer single-document atomic designs.',
    'Pass the session to every operation.',
    'Keep transactions short and retry-safe.',
  ],
  interview: [
    { level: 'beginner', question: 'Are single-document operations in MongoDB atomic?', answer: 'Yes; any write to one document, including changes to embedded arrays and subdocuments, is applied atomically, which is why embedding often removes the need for transactions.' },
    { level: 'beginner', question: 'When do you need a multi-document transaction?', answer: 'When several documents or collections must change together or not at all, such as inserting a payment and updating the fee balance, and the data cannot be modelled in one document.' },
    { level: 'intermediate', question: 'What are the requirements for MongoDB transactions?', answer: 'A replica set or sharded cluster, a client session passed to every operation, and keeping each transaction short, under the default 60-second lifetime limit.' },
    { level: 'intermediate', question: 'What does session.withTransaction do for you?', answer: 'It starts the transaction, runs your callback, commits, and automatically retries the callback or commit on TransientTransactionError and UnknownTransactionCommitResult labels.' },
    { level: 'advanced', question: 'How do you prevent duplicate payments when a client retries a request?', answer: 'Store a client-supplied idempotency key or gateway reference with a unique index, so the second insert fails with E11000, and return the original or a 409 response.' },
    { level: 'scenario', question: 'A payment API double-charged a student after a network timeout and retry. How would you fix it?', answer: 'Require an idempotency key per payment attempt, enforce it with a unique index, and treat duplicate key errors as already processed rather than creating a second payment.' },
    { level: 'production', question: 'Your transaction callback sends a confirmation email and some students receive two emails. Why?', answer: 'withTransaction can rerun the callback on transient errors, so side effects inside it repeat; send emails after a successful commit, ideally through a job queue.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Atomic', task: 'Prevent overpayment with a conditional $inc update.', expected: 'No overpayment possible.' },
    { level: 'intermediate', title: 'Transaction', task: 'Implement recordPayment with a Mongoose transaction on a replica set.', expected: 'Payment and fee stay consistent.' },
    { level: 'advanced', title: 'Idempotency', task: 'Add a unique reference index and map E11000 to 409.', expected: 'Retries do not double charge.' },
  ],
  quiz: [
    { question: 'What is atomic without transactions?', options: ['Multi-collection writes', 'Single-document writes', 'Nothing'], answer: 1, explanation: 'One document is atomic.' },
    { question: 'What do transactions require?', options: ['A standalone server', 'A replica set or sharded cluster', 'Mongoose'], answer: 1, explanation: 'Sessions need replica sets.' },
    { question: 'What stops a retried payment from being stored twice?', options: ['A loop', 'A unique idempotency key', 'A sleep'], answer: 1, explanation: 'Unique index rejects duplicates.' },
  ],
  diagrams: [],
};
