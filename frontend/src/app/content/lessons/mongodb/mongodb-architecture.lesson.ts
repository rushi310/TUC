import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'mongodb',
  topicId: 'mongodb-architecture',
  title: 'MongoDB Architecture',
  level: 'beginner',
  minutes: 12,
  summary: 'How MongoDB 8.0 is put together: the mongod server process, the WiredTiger storage engine with its cache, journal and compression, databases, collections and documents, and the tools you use every day: mongosh for the shell and MongoDB Compass for a graphical view.',

  definition: [
    'MongoDB runs as a server process called `mongod` that manages databases on disk through the WiredTiger storage engine; clients such as mongosh, Compass and the Node.js driver connect to it over the MongoDB wire protocol, by default on port 27017.',
  ],
  why: [
    'Knowing what happens inside mongod explains everyday behaviour: why the first query after a restart is slower, why writes are durable, why memory usage looks high and how indexes and documents are stored.',
  ],
  internals: [
    '`mongod` is the database server; `mongos` is the query router used only in sharded clusters; `mongosh` is the interactive JavaScript shell.',
    'WiredTiger stores each collection and each index in its own file, compresses data (snappy by default), and keeps a cache in RAM sized by default to the larger of 50% of (RAM − 1 GB) or 256 MB.',
    'Writes go to the journal (a write-ahead log) and are flushed to data files at checkpoints, so after a crash MongoDB replays the journal to recover acknowledged writes.',
    'WiredTiger uses document-level concurrency control, so two clients can update different documents in the same collection at the same time.',
    'Compass shows databases, collections, documents, indexes, explain plans and schema analysis; it is useful for exploring but every action can also be done in mongosh.',
    'Useful mongosh commands: `show dbs`, `use tuc`, `show collections`, `db.stats()`, `db.serverStatus()`, `db.version()`.',
  ],
  syntax: [
    {
      title: 'Connection string forms',
      level: 'beginner',
      language: 'text',
      code: `mongodb://host:27017/dbname                          single server
mongodb://h1:27017,h2:27017,h3:27017/db?replicaSet=rs0   replica set
mongodb+srv://user:password@cluster.example.net/db   DNS seed list (Atlas)`,
    },
  ],
  examples: [
    {
      title: 'Exploring a server with mongosh',
      level: 'beginner',
      language: 'text',
      filename: 'explore.mongosh.js',
      code: `// mongosh "mongodb://localhost:27017"
db.version()
show dbs
use tuc
db.courses.insertOne({ title: 'MongoDB Basics', level: 'beginner' })
show collections
db.courses.countDocuments()`,
      output: `8.0.4
admin    40.00 KiB
config   72.00 KiB
local    40.00 KiB
switched to db tuc
{ acknowledged: true, insertedId: ObjectId('...') }
courses
1`,
      steps: [
        '`use tuc` only switches context; the database is created when the first document is written.',
        'The `admin`, `config` and `local` databases are internal; do not store application data in them.',
        'The version and sizes on your machine will differ; the shape of the output is what matters.',
      ],
    },
    {
      title: 'Reading storage engine and cache statistics',
      level: 'intermediate',
      language: 'javascript',
      filename: 'storage.mongosh.js',
      code: `const s = db.serverStatus();
print('storage engine:', s.storageEngine.name);
const cache = s.wiredTiger.cache;
print('cache max bytes:', cache['maximum bytes configured']);
print('cache in use:', cache['bytes currently in the cache']);
const stats = db.courses.stats();
print('documents:', stats.count, 'storage size:', stats.storageSize);`,
      output: `storage engine: wiredTiger
cache max bytes: <depends on RAM, e.g. 3758096384 on an 8 GB machine>
cache in use: <bytes currently cached>
documents: 1 storage size: 20480`,
      steps: [
        '`serverStatus()` exposes WiredTiger internals; monitoring tools read the same values.',
        'When the cache is nearly full and data is constantly evicted, the working set no longer fits in RAM and queries slow down.',
        'Each collection and index uses its own file, which is why even a tiny collection reports a few kilobytes of storage.',
      ],
    },
    {
      title: 'Estimating the working set that must fit in the cache',
      level: 'advanced',
      language: 'javascript',
      filename: 'working-set.js',
      code: `const GB = 1024 ** 3;
function defaultCacheBytes(ramBytes) {
  return Math.max(0.5 * (ramBytes - 1 * GB), 256 * 1024 ** 2);   // WiredTiger default
}

const collections = [
  { name: 'users', docs: 200_000, avgDocBytes: 600, indexBytes: 30 * 1024 ** 2, hotFraction: 0.2 },
  { name: 'progress', docs: 4_000_000, avgDocBytes: 300, indexBytes: 450 * 1024 ** 2, hotFraction: 0.1 },
  { name: 'notes', docs: 1_000_000, avgDocBytes: 1200, indexBytes: 90 * 1024 ** 2, hotFraction: 0.05 },
];

let working = 0;
for (const c of collections) {
  const hotData = c.docs * c.avgDocBytes * c.hotFraction;
  working += hotData + c.indexBytes;                          // indexes are used for every query, keep them all
}
for (const ram of [4, 8, 16]) {
  const cache = defaultCacheBytes(ram * GB);
  console.log(\`\${ram} GB RAM: cache \${(cache / GB).toFixed(2)} GB, working set \${(working / GB).toFixed(2)} GB, fits: \${working <= cache}\`);
}`,
      output: `4 GB RAM: cache 1.50 GB, working set 0.75 GB, fits: true
8 GB RAM: cache 3.50 GB, working set 0.75 GB, fits: true
16 GB RAM: cache 7.50 GB, working set 0.75 GB, fits: true`,
      runnable: true,
      steps: [
        'The working set is the data and indexes touched regularly; here hot data is about 0.19 GB and indexes 0.56 GB.',
        'The default cache is half of (RAM − 1 GB), with a 256 MB minimum, so a 4 GB machine gets 1.5 GB.',
        'If indexes alone outgrow the cache, every query starts reading from disk; that is the moment to add RAM, drop unused indexes or shard.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Storing app data in the admin or local database', note: 'Reserved for MongoDB internals; create your own database.' },
    { code: 'Running production on a single mongod without a replica set', note: 'No failover and no transactions; use a replica set.' },
    { code: 'Disabling journaling for speed', note: 'Acknowledged writes can be lost on crash.' },
  ],
  realWorld: [
    'During development TUC connects to a local mongod or an Atlas cluster with a connection string from `.env`; Compass is used to inspect progress documents and confirm indexes exist.',
  ],
  mistakes: [
    { mistake: 'Thinking `use db` creates the database immediately.', fix: 'It is created on the first write.' },
    { mistake: 'Treating high mongod memory use as a leak.', fix: 'WiredTiger intentionally uses its cache; check eviction metrics instead.' },
  ],
  bestPractices: [
    'Give mongod enough RAM for the working set of hot data and indexes.',
    'Keep journaling on and use replica sets in production.',
    'Use mongosh scripts for repeatable admin tasks.',
  ],
  interview: [
    { level: 'beginner', question: 'What are mongod, mongos and mongosh?', answer: 'mongod is the database server that stores data, mongos is the router that directs queries in a sharded cluster, and mongosh is the JavaScript shell used to run commands and queries.' },
    { level: 'beginner', question: 'What is WiredTiger?', answer: 'It is MongoDB\'s default storage engine, providing document-level concurrency, compression, an in-memory cache, checkpoints and a journal for crash recovery.' },
    { level: 'intermediate', question: 'How does MongoDB make writes durable?', answer: 'Writes are recorded in the on-disk journal before being acknowledged with the default write concern, and data files are updated at periodic checkpoints, so recovery replays the journal after a crash.' },
    { level: 'intermediate', question: 'What is the working set and why does it matter?', answer: 'It is the portion of data and indexes accessed frequently; when it fits in the WiredTiger cache queries are served from memory, and when it does not, disk reads make latency jump.' },
    { level: 'advanced', question: 'What is MongoDB Compass used for?', answer: 'It is a graphical client for browsing databases, editing documents, building queries and aggregations, viewing explain plans and managing indexes without writing shell commands.' },
    { level: 'scenario', question: 'After a restart, the first requests to your API are slow and then speed up. Why?', answer: 'The WiredTiger cache starts empty, so the first queries read data and indexes from disk; once the working set is cached, responses come from memory.' },
    { level: 'production', question: 'Monitoring shows constant cache eviction and rising query latency on a growing database. What do you do?', answer: 'Confirm the working set exceeds the cache, remove unused indexes, add projections, archive cold data, increase RAM or shard the collection.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Explore', task: 'Use mongosh to list databases, create one and inspect stats.', expected: 'Commands and output recorded.' },
    { level: 'intermediate', title: 'Compass', task: 'Inspect a collection\'s schema and indexes in Compass.', expected: 'Screenshot with notes.' },
    { level: 'advanced', title: 'Size', task: 'Estimate the working set for a sample project.', expected: 'Calculation with assumptions.' },
  ],
  quiz: [
    { question: 'Which process is the MongoDB database server?', options: ['mongosh', 'mongod', 'mongos'], answer: 1, explanation: 'mongod stores and serves data.' },
    { question: 'What is MongoDB\'s default storage engine?', options: ['InnoDB', 'WiredTiger', 'RocksDB'], answer: 1, explanation: 'WiredTiger has been the default since 3.2.' },
    { question: 'When is a database created after `use tuc`?', options: ['Immediately', 'On the first write', 'After restart'], answer: 1, explanation: 'Databases are created lazily.' },
  ],
  diagrams: [],
};
