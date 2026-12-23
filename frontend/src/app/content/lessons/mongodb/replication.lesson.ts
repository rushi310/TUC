import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'mongodb',
  topicId: 'replication',
  title: 'Replication',
  level: 'advanced',
  minutes: 14,
  summary: 'MongoDB 8.0 replication: replica sets with one primary and secondaries, the oplog that secondaries replay, automatic elections and failover, arbiters and priorities, read preferences, write concern including w: \'majority\', read concern, retryable writes, and connecting from Node.js with a replica set connection string.',

  definition: [
    'A replica set is a group of mongod processes that keep the same data set: one primary accepts writes and records them in its oplog, and secondaries copy and apply those operations, taking over through an election if the primary fails.',
  ],
  why: [
    'Replication provides high availability and data redundancy; it is also required for transactions and change streams, and Atlas clusters are always replica sets.',
  ],
  internals: [
    'Recommended: three data-bearing members (an odd number of voters); a primary needs votes from a majority of voting members, so a 3-member set tolerates one failure.',
    'Failover: if the primary is unreachable for electionTimeoutMillis (default 10 s), an eligible secondary with the most recent oplog calls an election; drivers rediscover the new primary and retryable writes (on by default) retry once.',
    'Write concern: `w: 1` waits for the primary, `w: \'majority\'` (the default since MongoDB 5.0 for most configurations) waits until a majority has the write, so it survives failover; `j: true` waits for the journal.',
    'Read preference: primary (default), primaryPreferred, secondary, secondaryPreferred, nearest; reading from secondaries can return stale data. Read concern \'majority\' returns only majority-committed data.',
    'Connection string: `mongodb://h1:27017,h2:27017,h3:27017/tuc?replicaSet=rs0` or `mongodb+srv://` for Atlas; never hard-code a single member.',
  ],
  syntax: [
    {
      title: 'Replica set commands',
      level: 'beginner',
      language: 'javascript',
      code: `rs.initiate({ _id: 'rs0', members: [
  { _id: 0, host: 'mongo1:27017' }, { _id: 1, host: 'mongo2:27017' }, { _id: 2, host: 'mongo3:27017' },
] })
rs.status()
rs.conf()
db.orders.insertOne(doc, { writeConcern: { w: 'majority' } })
db.orders.find().readPref('secondaryPreferred')`,
    },
  ],
  examples: [
    {
      title: 'Inspecting a replica set',
      level: 'beginner',
      language: 'javascript',
      filename: 'rs.mongosh.js',
      code: `// Local single-node replica set: mongod --replSet rs0 --dbpath ./data
rs.initiate()
rs.status().members.map((m) => ({ name: m.name, state: m.stateStr }))
db.hello().isWritablePrimary`,
      output: `{ info2: 'no configuration specified. Using a default configuration for the set', me: 'localhost:27017', ok: 1 }
[ { name: 'localhost:27017', state: 'PRIMARY' } ]
true`,
      steps: [
        'rs.initiate prints its result on one line here; the exact `me` value depends on your hostname, and it can take a few seconds before the member becomes PRIMARY.',
        'A single-node replica set is enough for local development of transactions and change streams, but gives no redundancy.',
        '`isWritablePrimary` is what drivers check to decide where to send writes; on a secondary it would be false.',
      ],
    },
    {
      title: 'Write concern and elections, simulated',
      level: 'intermediate',
      language: 'javascript',
      filename: 'replica-sim.js',
      code: `const members = [
  { name: 'm1', up: true, lastOpTime: 105, priority: 1 },
  { name: 'm2', up: true, lastOpTime: 107, priority: 1 },
  { name: 'm3', up: true, lastOpTime: 107, priority: 2 },
];
function acknowledged(writeOpTime, w) {
  const applied = members.filter((m) => m.up && m.lastOpTime >= writeOpTime).length;
  const needed = w === 'majority' ? Math.floor(members.length / 2) + 1 : w;
  return \`\${applied}/\${needed} \${applied >= needed ? 'acknowledged' : 'waiting'}\`;
}
function elect() {
  const up = members.filter((m) => m.up);
  if (up.length <= members.length / 2) return 'no primary: majority unavailable';
  const best = up.toSorted((a, b) => b.lastOpTime - a.lastOpTime || b.priority - a.priority)[0];
  return \`primary \${best.name}\`;
}
console.log('w:1 at op 107 ->', acknowledged(107, 1));
console.log('majority at op 107 ->', acknowledged(107, 'majority'));
console.log('majority at op 108 ->', acknowledged(108, 'majority'));
console.log(elect());
members[2].up = false;
console.log(elect());
members[1].up = false;
console.log(elect());`,
      output: `w:1 at op 107 -> 2/1 acknowledged
majority at op 107 -> 2/2 acknowledged
majority at op 108 -> 0/2 waiting
primary m3
primary m2
no primary: majority unavailable`,
      runnable: true,
      steps: [
        'A majority of three is two, so a write at op 107 that reached m2 and m3 is majority-committed and survives the loss of any single member.',
        'The election prefers the most up-to-date member and then the higher priority; real elections use votes, terms and catch-up, so this is a simplified model.',
        'With two of three members down, no primary can be elected and writes stop, which is why a 3-member set tolerates exactly one failure.',
      ],
    },
    {
      title: 'Connecting with read preference and write concern',
      level: 'advanced',
      language: 'javascript',
      filename: 'db.js',
      code: `const mongoose = require('mongoose');

async function connect() {
  await mongoose.connect(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 5000,
    writeConcern: { w: 'majority', wtimeoutMS: 5000 },
    retryWrites: true,
  });
  console.log('connected to', mongoose.connection.db.databaseName);
}

const ReportRow = mongoose.model('ReportRow', new mongoose.Schema({ month: String, revenue: Number }));
async function monthlyReport() {
  return ReportRow.find().read('secondaryPreferred').lean();
}

connect().then(async () => {
  const hello = await mongoose.connection.db.admin().command({ hello: 1 });
  console.log('set', hello.setName, '| members', hello.hosts.length);
  console.log('rows', (await monthlyReport()).length);
});`,
      output: `connected to tuc
set rs0 | members 3
rows 2`,
      steps: [
        'This assumes MONGODB_URI points to a three-member replica set named rs0 with a tuc database whose reportrows collection holds two documents.',
        'Important writes use w: \'majority\' with a timeout, so they are acknowledged only once they would survive a failover.',
        'The report uses secondaryPreferred, which offloads the primary but may return slightly stale data, acceptable for analytics but not for balances.',
      ],
    },
  ],
  lineByLine: [
    { code: 'A two-member replica set without an arbiter', note: 'Losing one member leaves no majority; use three members.' },
    { code: 'Reading balances from secondaries', note: 'Stale data; read from the primary.' },
    { code: 'Connecting to a single host of a replica set', note: 'No failover; list members or use SRV.' },
  ],
  realWorld: [
    'TUC\'s planned backend connects to an Atlas replica set with the default majority write concern, so a learner\'s saved progress survives a primary failover.',
  ],
  mistakes: [
    { mistake: 'Using w: 1 for payments.', fix: 'Use w: \'majority\' so writes survive failover.' },
    { mistake: 'Expecting secondaries to accept writes.', fix: 'Only the primary accepts writes.' },
  ],
  bestPractices: [
    'Run three data-bearing members.',
    'Keep w: \'majority\' for important writes.',
    'Read from secondaries only when staleness is acceptable.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a replica set?', answer: 'A group of mongod servers holding the same data, with one primary receiving writes and secondaries replicating its oplog, providing redundancy and automatic failover.' },
    { level: 'beginner', question: 'What is the oplog?', answer: 'A capped collection on each member recording every data-changing operation in an idempotent form, which secondaries copy and apply to stay in sync with the primary.' },
    { level: 'intermediate', question: 'How does failover work in a replica set?', answer: 'When the primary is unreachable beyond the election timeout, eligible secondaries call an election, the most up-to-date one receiving a majority of votes becomes primary, and drivers reconnect.' },
    { level: 'intermediate', question: 'What does w: \'majority\' guarantee?', answer: 'That the write has been applied by a majority of voting members, so it will not be rolled back after a failover; it is the default write concern in most deployments since MongoDB 5.0.' },
    { level: 'advanced', question: 'What are read preferences and when would you use secondaryPreferred?', answer: 'They choose which members serve reads; secondaryPreferred suits analytics or reports that tolerate slightly stale data while keeping load off the primary.' },
    { level: 'scenario', question: 'Users briefly see errors during a primary election. How do you make the application resilient?', answer: 'Use a replica set connection string, keep retryable writes and reads enabled, set sensible serverSelectionTimeoutMS, and make operations idempotent so retries are safe.' },
    { level: 'production', question: 'After a failover some recently saved payments disappeared. What was likely configured wrong?', answer: 'Writes used w: 1, so they were acknowledged by the old primary before replicating and were rolled back after the election; use w: \'majority\'.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Local set', task: 'Start a single-node replica set and run a transaction.', expected: 'Transaction succeeds.' },
    { level: 'intermediate', title: 'Simulator', task: 'Extend the simulator with five members and two failures.', expected: 'Primary still elected.' },
    { level: 'advanced', title: 'Config', task: 'Configure write concern and read preference per operation.', expected: 'Choices justified.' },
  ],
  quiz: [
    { question: 'How many members does a primary need votes from?', options: ['All', 'A majority', 'One'], answer: 1, explanation: 'A member becomes primary only with votes from a majority of the voting members of the replica set.' },
    { question: 'Which write concern survives failover?', options: ['w: 0', 'w: \'majority\'', 'w: 1'], answer: 1, explanation: 'Majority-committed writes persist.' },
    { question: 'Which members accept writes?', options: ['All', 'Only the primary', 'Secondaries'], answer: 1, explanation: 'Only the primary accepts writes; secondaries replicate its oplog and can serve reads.' },
  ],
  diagrams: [],
};
