import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'backend',
  topicId: 'message-queues',
  title: 'Message Queues',
  level: 'advanced',
  minutes: 17,
  summary: 'How message brokers decouple services: queues versus publish-subscribe, at-least-once delivery with acknowledgements, retries and dead-letter queues, idempotent consumers, the transactional outbox for reliable publishing, and a RabbitMQ consumer with prefetch and quorum queues.',

  definition: [
    'A message queue is a broker that stores messages from producers until consumers process them, so the sender does not wait for or even know about the receiver; brokers such as RabbitMQ, Amazon SQS and Apache Kafka add durability, routing and redelivery.',
  ],
  why: [
    'Synchronous calls chain failures together: if the certificate service is down, completing a course fails. With a queue the course completion succeeds, the work waits in the broker, and the consumer catches up when it recovers.',
  ],
  internals: [
    'Queue versus pub-sub: a work queue delivers each message to one of several competing consumers; publish-subscribe (topic exchanges in RabbitMQ, consumer groups on topics in Kafka) delivers each event to every interested subscriber.',
    'Delivery guarantees: at-most-once may lose messages, at-least-once may duplicate them, and exactly-once end to end is only achievable with idempotent processing or transactions inside one system; most designs choose at-least-once plus idempotent consumers.',
    'Acknowledgements: the consumer acks after the work is done; a crash before the ack makes the broker redeliver. Failed messages are retried a limited number of times and then moved to a dead-letter queue for inspection.',
    'Outbox: writing to the database and publishing to the broker are two systems, so a crash between them loses or invents events; the outbox pattern writes the event to an outbox table in the same transaction and a relay publishes it afterwards.',
    'Ordering: most brokers only preserve order within a queue or partition, and retries reorder messages, so consumers should tolerate out-of-order events or use a partition key such as the user id.',
  ],
  syntax: [
    {
      title: 'Publishing with confirms so the broker owns the message',
      level: 'intermediate',
      language: 'javascript',
      code: `const channel = await connection.createConfirmChannel();
channel.publish('tuc.events', 'course.completed', Buffer.from(JSON.stringify(event)), {
  persistent: true,           // written to disk by the broker
  messageId: event.eventId,   // lets consumers deduplicate
  contentType: 'application/json',
});
await channel.waitForConfirms(); // resolves once the broker has accepted every pending message`,
    },
  ],
  examples: [
    {
      title: 'Acknowledgements, retries and a dead-letter queue',
      level: 'beginner',
      language: 'javascript',
      filename: 'queue-retries.js',
      code: `let sequence = 0;

class Queue {
  constructor(maxAttempts) {
    this.maxAttempts = maxAttempts;
    this.ready = [];
    this.deadLetters = [];
    this.acked = 0;
  }
  publish(body) {
    sequence += 1;
    this.ready.push({ id: \`m\${sequence}\`, body, attempts: 0 });
  }
  async drain(handler) {
    while (this.ready.length > 0) {
      const message = this.ready.shift();
      message.attempts += 1;
      const label = \`\${message.id} \${message.body.type} attempt \${message.attempts}\`;
      try {
        await handler(message);
        this.acked += 1;
        console.log(\`\${label}: acked\`);
      } catch (err) {
        if (message.attempts >= this.maxAttempts) {
          this.deadLetters.push(message);
          console.log(\`\${label}: failed (\${err.message}), dead-lettered\`);
        } else {
          this.ready.push(message);
          console.log(\`\${label}: failed (\${err.message}), requeued\`);
        }
      }
    }
  }
}

async function handle(message) {
  const { type, score } = message.body;
  if (type === 'certificate.requested' && message.attempts === 1) throw new Error('PDF service unavailable');
  if (type === 'quiz.submitted' && typeof score !== 'number') throw new Error('score must be a number');
}

const queue = new Queue(3);
queue.publish({ type: 'lesson.completed', lessonId: 'jwt' });
queue.publish({ type: 'certificate.requested', courseId: 'security' });
queue.publish({ type: 'quiz.submitted', score: 'eight' });
queue.publish({ type: 'lesson.completed', lessonId: 'oauth2' });

queue.drain(handle).then(() => {
  console.log(\`acked \${queue.acked}, dead letters: \${queue.deadLetters.map((m) => m.id).join(', ')}\`);
});`,
      output: `m1 lesson.completed attempt 1: acked
m2 certificate.requested attempt 1: failed (PDF service unavailable), requeued
m3 quiz.submitted attempt 1: failed (score must be a number), requeued
m4 lesson.completed attempt 1: acked
m2 certificate.requested attempt 2: acked
m3 quiz.submitted attempt 2: failed (score must be a number), requeued
m3 quiz.submitted attempt 3: failed (score must be a number), dead-lettered
acked 3, dead letters: m3`,
      runnable: true,
      steps: [
        'Run with `node queue-retries.js`; the in-memory queue imitates what RabbitMQ or SQS do with unacknowledged messages.',
        'The transient failure (the PDF service) succeeds on retry, while the poison message (a score that can never be valid) would loop forever without a limit, so after three attempts it moves to the dead-letter queue where a developer can inspect it.',
        'Notice that m4 was processed before m2: retries change the order of messages, which is why consumers must not assume strict ordering.',
      ],
    },
    {
      title: 'Transactional outbox with an idempotent consumer',
      level: 'intermediate',
      language: 'javascript',
      filename: 'outbox.js',
      code: `const db = { progress: new Map(), outbox: [] };
let nextEventId = 1;

// Both writes belong to ONE database transaction in a real system
function completeLesson(userId, lessonId) {
  db.progress.set(\`\${userId}:\${lessonId}\`, 'done');
  db.outbox.push({ eventId: \`evt-\${nextEventId++}\`, type: 'lesson.completed', userId, lessonId, sent: false });
}

const broker = [];

// The relay publishes unsent rows and marks them sent; a crash in between causes a duplicate
function relay({ crashAfterPublish = false } = {}) {
  for (const row of db.outbox.filter((r) => !r.sent)) {
    broker.push({ eventId: row.eventId, type: row.type, userId: row.userId });
    if (crashAfterPublish) {
      console.log(\`relay published \${row.eventId}, then crashed before marking it sent\`);
      return;
    }
    row.sent = true;
  }
}

const processedEventIds = new Set();
const xp = new Map();

function consume() {
  while (broker.length > 0) {
    const event = broker.shift();
    if (processedEventIds.has(event.eventId)) {
      console.log(\`consumer skipped duplicate \${event.eventId}\`);
      continue;
    }
    // In a real consumer the dedupe record and the XP update share one transaction
    processedEventIds.add(event.eventId);
    xp.set(event.userId, (xp.get(event.userId) ?? 0) + 10);
    console.log(\`consumer applied \${event.eventId}: \${event.userId} +10 XP\`);
  }
}

completeLesson('u1', 'jwt');
completeLesson('u1', 'oauth2');
relay({ crashAfterPublish: true });
relay(); // after the restart
console.log(\`broker holds \${broker.length} messages for \${db.outbox.length} events\`);
consume();
console.log(\`u1 XP: \${xp.get('u1')}, unsent outbox rows: \${db.outbox.filter((r) => !r.sent).length}\`);`,
      output: `relay published evt-1, then crashed before marking it sent
broker holds 3 messages for 2 events
consumer applied evt-1: u1 +10 XP
consumer skipped duplicate evt-1
consumer applied evt-2: u1 +10 XP
u1 XP: 20, unsent outbox rows: 0`,
      runnable: true,
      steps: [
        'Run with `node outbox.js`; arrays and maps stand in for the database, the outbox table and the broker.',
        'Because the event is saved in the same transaction as the progress row, an event can never be lost or published for a write that rolled back. The price is at-least-once publishing: the crash makes the relay send evt-1 twice.',
        'The consumer records processed event ids and ignores repeats, so the learner gets 20 XP, not 30. With MongoDB, a unique index on the processed event id enforces the same rule.',
      ],
    },
    {
      title: 'A RabbitMQ consumer with prefetch, quorum queues and dead-lettering',
      level: 'advanced',
      language: 'javascript',
      filename: 'certificate-consumer.js',
      code: `const amqp = require('amqplib');

async function start() {
  const connection = await amqp.connect(process.env.AMQP_URL);
  const channel = await connection.createChannel();

  await channel.assertExchange('tuc.events', 'topic', { durable: true });
  await channel.assertExchange('tuc.dlx', 'fanout', { durable: true });
  await channel.assertQueue('certificates.dead', { durable: true });
  await channel.bindQueue('certificates.dead', 'tuc.dlx', '');

  await channel.assertQueue('certificates', {
    durable: true,
    arguments: { 'x-queue-type': 'quorum', 'x-dead-letter-exchange': 'tuc.dlx', 'x-delivery-limit': 5 },
  });
  await channel.bindQueue('certificates', 'tuc.events', 'course.completed');
  await channel.prefetch(10); // at most 10 unacknowledged messages per consumer

  await channel.consume('certificates', async (msg) => {
    if (!msg) return; // the queue was deleted or the consumer cancelled
    const event = JSON.parse(msg.content.toString());
    try {
      await issueCertificate(event); // idempotent: keyed by event.eventId
      channel.ack(msg);
    } catch (err) {
      const permanent = err instanceof ValidationError;
      // requeue transient failures (counted against x-delivery-limit); dead-letter bad messages at once
      channel.nack(msg, false, !permanent);
      logger.warn({ err, eventId: event.eventId, permanent }, 'certificate failed');
    }
  }, { noAck: false });

  process.on('SIGTERM', async () => {
    await channel.close();
    await connection.close();
  });
}

start();`,
      output: `consumer started on queue certificates (prefetch 10)
evt-81 course.completed -> certificate issued, ack
evt-82 course.completed -> PDF service timeout, nack requeue (delivery 1 of 5)
evt-82 course.completed -> certificate issued, ack
evt-83 course.completed -> ValidationError: courseId missing, nack -> certificates.dead`,
      steps: [
        'Uses amqplib 0.10 with RabbitMQ 3.13 or 4.x; issueCertificate, ValidationError and logger are your own code, and the log lines are illustrative.',
        'Quorum queues are replicated and count deliveries, so x-delivery-limit stops a message that keeps failing from looping forever; it then goes to tuc.dlx and lands in certificates.dead.',
        'prefetch caps how many messages one consumer holds, which spreads work across consumers and stops a slow instance from hoarding the queue. Acks happen only after the certificate is stored.',
      ],
    },
  ],
  lineByLine: [
    { code: 'this.ready.push(message);', note: 'Requeues a failed message for another attempt.' },
    { code: 'if (processedEventIds.has(event.eventId)) continue;', note: 'Idempotent consumer: duplicates have no effect.' },
    { code: 'channel.nack(msg, false, !permanent);', note: 'Requeues transient failures and dead-letters permanent ones.' },
  ],
  realWorld: [
    'In TUC, completing a course could publish course.completed; separate consumers issue the certificate, send the email and update the leaderboard without slowing the learner\'s request.',
  ],
  mistakes: [
    { mistake: 'Acknowledging before the work is done.', fix: 'Ack only after the result is committed.' },
    { mistake: 'Publishing to the broker inside the database transaction.', fix: 'Use an outbox table and a relay.' },
    { mistake: 'Retrying poison messages forever.', fix: 'Cap attempts and dead-letter them.' },
  ],
  bestPractices: [
    'Ack only after the work is committed.',
    'Make every consumer idempotent.',
    'Send poison messages to a dead-letter queue.',
  ],
  interview: [
    { level: 'beginner', question: 'What problems does a message queue solve?', answer: 'It decouples producers from consumers in time and availability, absorbs load spikes, lets work be retried after failures and lets several services react to one event without the producer knowing them.' },
    { level: 'beginner', question: 'What is the difference between a work queue and publish-subscribe?', answer: 'In a work queue each message is handled by exactly one of several competing consumers; in publish-subscribe every subscribed queue or consumer group receives its own copy of each event.' },
    { level: 'intermediate', question: 'Why is at-least-once delivery the common choice and what does it require?', answer: 'It never silently loses messages, which is usually worse than duplicates; it requires idempotent consumers that recognise repeated message ids or make operations naturally repeatable.' },
    { level: 'intermediate', question: 'What is a dead-letter queue?', answer: 'A queue that receives messages which were rejected or exceeded their retry limit, so poison messages stop blocking or looping while staying available for inspection, fixing and replay.' },
    { level: 'advanced', question: 'Explain the transactional outbox pattern.', answer: 'The service writes the business change and an outbox row in one database transaction; a separate relay reads unsent rows and publishes them, guaranteeing events match committed data at the cost of possible duplicates.' },
    { level: 'scenario', question: 'Learners sometimes receive two certificate emails. How do you investigate and fix it?', answer: 'Check for redeliveries after timeouts, crashes before ack and duplicate outbox publishes; then make the email consumer idempotent by storing the event id with a unique index and skipping already processed events.' },
    { level: 'production', question: 'How would you choose between RabbitMQ and Kafka?', answer: 'RabbitMQ suits task queues with flexible routing, per-message acks and retries; Kafka suits high-throughput event streams with retention, replay and ordered partitions; choose by whether consumers need to re-read history.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Retries', task: 'Build a queue consumer with retry limits and a dead-letter queue.', expected: 'Poison messages stop looping.' },
    { level: 'intermediate', title: 'Outbox', task: 'Implement an outbox table and relay for course completion events.', expected: 'No event is lost on crash.' },
    { level: 'advanced', title: 'Idempotency', task: 'Make a consumer ignore duplicate events.', expected: 'Replaying an event changes nothing.' },
  ],
  quiz: [
    { question: 'When should a consumer acknowledge a message?', options: ['As soon as it is received', 'After the work is committed', 'Never'], answer: 1, explanation: 'Early acks lose work on crashes.' },
    { question: 'What does the outbox pattern guarantee?', options: ['Exactly-once delivery', 'Events are published only for committed changes', 'Faster queries'], answer: 1, explanation: 'The event is stored in the same transaction.' },
    { question: 'Which guarantee needs idempotent consumers?', options: ['At-most-once', 'At-least-once', 'Best effort with no retries'], answer: 1, explanation: 'At-least-once may deliver duplicates.' },
  ],
  diagrams: [],
};
