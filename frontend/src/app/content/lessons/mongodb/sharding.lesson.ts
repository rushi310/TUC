import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'mongodb',
  topicId: 'sharding',
  title: 'Sharding',
  level: 'advanced',
  minutes: 14,
  summary: 'Horizontal scaling with MongoDB 8.0 sharding: shards, mongos routers and config servers, shard keys, ranged and hashed sharding, chunks (ranges) and the balancer, targeted versus scatter-gather queries, choosing a shard key by cardinality, frequency and monotonic growth, and when sharding is not yet needed.',

  definition: [
    'Sharding is MongoDB\'s method of distributing a collection\'s data across several replica sets called shards, using a shard key to decide which shard holds each document, so storage and throughput can grow beyond one server.',
  ],
  why: [
    'Most applications never need sharding, but understanding shard keys explains hot spots, slow scatter-gather queries and why schema decisions made early are expensive to change at scale.',
  ],
  internals: [
    'Components: shards (each a replica set), mongos query routers that applications connect to, and config servers storing cluster metadata.',
    'Shard key: an indexed field or fields in every document; `sh.shardCollection(\'tuc.payments\', { studentId: \'hashed\' })` or ranged `{ batch: 1, paidAt: 1 }`. Since 5.0 resharding is possible, but it is an expensive operation.',
    'Data is split into ranges called chunks; the balancer moves them between shards to keep data size even (MongoDB 6.0+ balances by data size).',
    'Queries that include the shard key are targeted to one or a few shards; queries without it are scatter-gather to every shard.',
    'A good key has high cardinality, evenly distributed frequency and is not monotonically increasing for ranged sharding; ObjectId or timestamps as ranged keys send all inserts to one shard (a hot spot). Hashed keys spread inserts but make range queries scatter-gather.',
  ],
  syntax: [
    {
      title: 'Sharding commands',
      level: 'beginner',
      language: 'javascript',
      code: `sh.enableSharding('shop')
sh.shardCollection('shop.orders', { customerId: 'hashed' })
sh.shardCollection('shop.events', { tenantId: 1, createdAt: 1 })
sh.status()
db.orders.getShardDistribution()`,
    },
  ],
  examples: [
    {
      title: 'Sharding a collection',
      level: 'beginner',
      language: 'javascript',
      filename: 'shard.mongosh.js',
      code: `// Connected to mongos of a two-shard cluster
sh.enableSharding('tuc')
db.payments.createIndex({ studentId: 'hashed' })
sh.shardCollection('tuc.payments', { studentId: 'hashed' })
db.payments.getShardDistribution()`,
      output: `Shard shard01 at shard01/host1:27018 { data: '24.1MiB', docs: 101233, chunks: 2 }
Shard shard02 at shard02/host2:27018 { data: '23.8MiB', docs: 99967, chunks: 2 }
Totals { data: '47.9MiB', docs: 201200, chunks: 4 }`,
      steps: [
        'Only the distribution report is shown, abbreviated to its main numbers; real output includes per-chunk estimates and percentages, and the values depend on your cluster.',
        '`sh.enableSharding` is optional since MongoDB 6.0, which enables it automatically when a collection is sharded.',
        'A hashed studentId key spreads students evenly, so both shards hold about half the documents.',
      ],
    },
    {
      title: 'Ranged versus hashed keys, simulated',
      level: 'intermediate',
      language: 'javascript',
      filename: 'shard-keys.js',
      code: `const crypto = require('node:crypto');
const ids = Array.from({ length: 100 }, (_, i) => 1000 + i);
const shards = ['shardA', 'shardB', 'shardC'];
const rangeShard = (id) => (id < 400 ? 'shardA' : id < 800 ? 'shardB' : 'shardC');
const hashShard = (id) => shards[crypto.createHash('md5').update(String(id)).digest().readUInt32BE(0) % 3];
const count = (fn) => ids.reduce((acc, id) => ({ ...acc, [fn(id)]: acc[fn(id)] + 1 }), { shardA: 0, shardB: 0, shardC: 0 });

console.log('ranged inserts', JSON.stringify(count(rangeShard)));
console.log('hashed inserts', JSON.stringify(count(hashShard)));
console.log('lookup id 1050 -> ranged', rangeShard(1050), '| hashed', hashShard(1050));
console.log('range 1000-1099 -> ranged touches', new Set(ids.map(rangeShard)).size, '| hashed touches', new Set(ids.map(hashShard)).size);`,
      output: `ranged inserts {"shardA":0,"shardB":0,"shardC":100}
hashed inserts {"shardA":34,"shardB":37,"shardC":29}
lookup id 1050 -> ranged shardC | hashed shardA
range 1000-1099 -> ranged touches 1 | hashed touches 3`,
      runnable: true,
      steps: [
        'The ids grow like ObjectIds or timestamps, so with ranged chunks every new insert lands in the last chunk on shardC, a hot spot.',
        'Hashing the key with MD5 spreads the same inserts across all three shards, much as MongoDB\'s hashed index does, though real chunk boundaries differ.',
        'The trade-off appears on the last line: a range query stays on one shard with ranged keys but must ask every shard with hashed keys.',
      ],
    },
    {
      title: 'Targeted and scatter-gather queries in explain',
      level: 'advanced',
      language: 'javascript',
      filename: 'targeting.mongosh.js',
      code: `db.payments.find({ studentId: 's1' }).explain().queryPlanner.winningPlan.stage
db.payments.find({ studentId: 's1' }).explain().queryPlanner.winningPlan.shards.length
db.payments.find({ paidAt: { $gte: ISODate('2026-02-01') } }).explain().queryPlanner.winningPlan.stage
db.payments.find({ paidAt: { $gte: ISODate('2026-02-01') } }).explain().queryPlanner.winningPlan.shards.length`,
      output: `SINGLE_SHARD
1
SHARD_MERGE
2`,
      steps: [
        'This runs through mongos on the two-shard cluster from the first example, with payments sharded on hashed studentId.',
        'The equality on the shard key is routed to exactly one shard, while the date filter, which does not include the shard key, is sent to both shards and merged.',
        'Frequent scatter-gather queries are a sign that the shard key does not match the workload.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Sharding a small collection early', note: 'Operational cost without benefit; scale vertically and index first.' },
    { code: 'A monotonically increasing ranged shard key', note: 'All inserts hit one shard; hash it or use a compound key.' },
    { code: 'A low-cardinality key such as status', note: 'Few huge chunks that cannot be split.' },
  ],
  realWorld: [
    'TUC\'s planned data volume fits comfortably on a single Atlas replica set; sharding is documented as a future option with userId as a candidate hashed key because nearly every query filters by the learner.',
  ],
  mistakes: [
    { mistake: 'Querying without the shard key everywhere.', fix: 'Include it in common filters.' },
    { mistake: 'Connecting applications directly to a shard.', fix: 'Always connect through mongos.' },
  ],
  bestPractices: [
    'Shard only when one replica set cannot cope.',
    'Include the shard key in common queries.',
    'Avoid monotonically increasing ranged keys.',
  ],
  interview: [
    { level: 'beginner', question: 'What is sharding?', answer: 'Horizontal partitioning of a collection across multiple replica sets called shards, using a shard key, so data and load can grow beyond the limits of one server.' },
    { level: 'beginner', question: 'What are the components of a sharded cluster?', answer: 'Shards that store data as replica sets, mongos routers that receive application queries and route them, and config servers that store metadata about chunks and shards.' },
    { level: 'intermediate', question: 'What makes a good shard key?', answer: 'High cardinality, evenly distributed values, inclusion in most queries, and for ranged sharding no monotonic growth, so writes and reads spread across shards.' },
    { level: 'intermediate', question: 'What is the difference between ranged and hashed sharding?', answer: 'Ranged sharding keeps nearby key values together, good for range queries but prone to hot spots; hashed sharding spreads values evenly but turns range queries into scatter-gather.' },
    { level: 'advanced', question: 'What is a scatter-gather query?', answer: 'A query without the shard key that mongos must send to every shard and then merge, which is slower and less scalable than a targeted query.' },
    { level: 'scenario', question: 'A sharded orders collection uses createdAt as a ranged key and one shard is overloaded. Why, and what would you change?', answer: 'New timestamps always fall in the highest chunk, so all inserts hit one shard; reshard on a hashed or compound key such as { customerId: \'hashed\' }.' },
    { level: 'production', question: 'Your team wants to shard a 20 GB collection because queries are slow. What would you advise?', answer: 'Check explain plans, indexes and schema first; 20 GB fits a single replica set, and sharding adds complexity without fixing unindexed queries.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Simulate', task: 'Compare ranged and hashed distribution for 1,000 ids.', expected: 'Hot spot shown.' },
    { level: 'intermediate', title: 'Choose', task: 'Pick shard keys for payments, activity and users with reasons.', expected: 'Trade-offs explained.' },
    { level: 'advanced', title: 'Explain', task: 'Identify targeted and scatter-gather queries from explain output.', expected: 'Correct classification.' },
  ],
  quiz: [
    { question: 'What routes queries in a sharded cluster?', options: ['Config server', 'mongos', 'Arbiter'], answer: 1, explanation: 'mongos is the query router: clients connect to it and it forwards each query to the right shards.' },
    { question: 'What problem does a monotonic ranged key cause?', options: ['Data loss', 'An insert hot spot', 'Slow reads only'], answer: 1, explanation: 'New values hit one chunk.' },
    { question: 'A query without the shard key is?', options: ['Targeted', 'Scatter-gather', 'Rejected'], answer: 1, explanation: 'Without the shard key, mongos cannot target a shard, so it sends the query to all shards and merges the results.' },
  ],
  diagrams: [],
};
