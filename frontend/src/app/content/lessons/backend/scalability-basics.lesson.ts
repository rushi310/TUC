import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'backend',
  topicId: 'scalability-basics',
  title: 'Scalability Basics',
  level: 'advanced',
  minutes: 17,
  summary: 'How backends handle growth: vertical versus horizontal scaling, keeping API instances stateless so a load balancer can spread traffic, using the Node cluster module and multiple processes, connection pooling, read replicas, sharding, and finding the real bottleneck with Little\'s Law and load testing before adding hardware.',

  definition: [
    'Scalability is a system\'s ability to handle more load, such as users, requests or data, by adding resources while keeping latency and error rates acceptable; it differs from performance, which is how fast a single request is.',
  ],
  why: [
    'A platform that works for a hundred learners can collapse at exam time when thousands arrive together; knowing where the limits are, and designing so capacity can be added, avoids rewrites under pressure.',
  ],
  internals: [
    'Vertical scaling adds CPU and memory to one machine: simple but capped and a single point of failure. Horizontal scaling adds more instances behind a load balancer and needs the application to be stateless.',
    'Stateless services keep sessions, uploads, rate-limit counters and caches out of process memory and in shared stores (MongoDB, Redis, object storage), so any instance can serve any request and instances can be replaced freely.',
    'Node specifics: one process runs JavaScript on one core, so production runs several processes per machine (the cluster module, PM2 or one container per core) and moves CPU-heavy work to worker threads or jobs.',
    'Data tier: connection pools limit concurrent database connections per instance; read replicas spread reads at the cost of replication lag; sharding splits data by a key such as userId when one primary can no longer hold the writes or data.',
    'Capacity: Little\'s Law, concurrency = throughput x latency, links the numbers; load tests with tools such as k6 or autocannon find the bottleneck, which is usually the database, a lock or an external API rather than the web tier.',
  ],
  syntax: [
    {
      title: 'Read replicas with the MongoDB driver',
      level: 'intermediate',
      language: 'javascript',
      code: `// Writes and read-your-own-writes go to the primary
await progress.updateOne({ userId, lessonId }, { $set: { done: true } }, { upsert: true });
const mine = await progress.find({ userId }).toArray();

// Analytics can tolerate a few seconds of lag and run on secondaries
const leaderboard = await progress
  .aggregate(leaderboardPipeline, { readPreference: 'secondaryPreferred' })
  .toArray();`,
    },
  ],
  examples: [
    {
      title: 'Stateful versus stateless instances behind a load balancer',
      level: 'beginner',
      language: 'javascript',
      filename: 'stateless.js',
      code: `class Instance {
  constructor(name, sharedStore) {
    this.name = name;
    this.localSessions = new Map();
    this.sharedStore = sharedStore;
  }
  login(userId) {
    const sessionId = \`s-\${userId}\`;
    (this.sharedStore ?? this.localSessions).set(sessionId, { userId });
    return sessionId;
  }
  me(sessionId) {
    const session = (this.sharedStore ?? this.localSessions).get(sessionId);
    return session ? \`200 \${session.userId}\` : '401 session not found';
  }
}

function roundRobin(instances) {
  let next = 0;
  return () => instances[next++ % instances.length];
}

function scenario(label, sharedStore) {
  const instances = ['api-1', 'api-2', 'api-3'].map((name) => new Instance(name, sharedStore));
  const pick = roundRobin(instances);
  const loginInstance = pick();
  const sessionId = loginInstance.login('asha');
  const results = [1, 2, 3].map(() => {
    const instance = pick();
    return \`\${instance.name} \${instance.me(sessionId)}\`;
  });
  console.log(\`\${label}: login on \${loginInstance.name}; \${results.join('; ')}\`);
}

scenario('in-memory sessions', null);
scenario('shared session store', new Map());`,
      output: `in-memory sessions: login on api-1; api-2 401 session not found; api-3 401 session not found; api-1 200 asha
shared session store: login on api-1; api-2 200 asha; api-3 200 asha; api-1 200 asha`,
      runnable: true,
      steps: [
        'Run with `node stateless.js`; a Map passed to every instance plays the role of Redis or MongoDB.',
        'With sessions in process memory, only the instance that handled the login knows the user, so two of the next three requests fail. Sticky sessions hide this but break when that instance restarts or is removed.',
        'With a shared store every instance can answer every request, so instances can be added, removed and redeployed freely. The same applies to uploads, rate-limit counters and caches that must be consistent.',
      ],
    },
    {
      title: 'Little\'s Law, connection pools and the real bottleneck',
      level: 'intermediate',
      language: 'javascript',
      filename: 'capacity.js',
      code: `// Little's Law: requests in flight = arrival rate x time each request spends in the system
const concurrency = (ratePerSecond, latencyMs) => (ratePerSecond * latencyMs) / 1000;

const peakRps = 1200; // exam-week peak from last year's metrics, plus margin
const dbTimeMs = 25; // database time per request
const apiTimeMs = 40; // total request latency including the database

console.log(\`requests in flight at \${peakRps} req/s and \${apiTimeMs} ms: \${concurrency(peakRps, apiTimeMs)}\`);
console.log(\`database connections busy at \${dbTimeMs} ms per request: \${concurrency(peakRps, dbTimeMs)}\`);

const instances = 6;
const poolSize = 10;
const dbMaxConnections = 100;
console.log(\`pools: \${instances} instances x \${poolSize} = \${instances * poolSize} of \${dbMaxConnections} allowed connections\`);

const scaledInstances = 12;
console.log(\`after scaling to \${scaledInstances} instances: \${scaledInstances * poolSize} connections, over the limit by \${scaledInstances * poolSize - dbMaxConnections}\`);

// The database can only complete so many requests per second with the connections it has
const dbCapacityRps = (connections) => Math.floor((connections * 1000) / dbTimeMs);
console.log(\`max throughput with 60 database connections: \${dbCapacityRps(60)} req/s\`);
console.log(\`if a missing index makes queries take 120 ms: \${Math.floor((60 * 1000) / 120)} req/s, \${(peakRps / Math.floor((60 * 1000) / 120)).toFixed(1)}x short of the peak\`);`,
      output: `requests in flight at 1200 req/s and 40 ms: 48
database connections busy at 25 ms per request: 30
pools: 6 instances x 10 = 60 of 100 allowed connections
after scaling to 12 instances: 120 connections, over the limit by 20
max throughput with 60 database connections: 2400 req/s
if a missing index makes queries take 120 ms: 500 req/s, 2.4x short of the peak`,
      runnable: true,
      steps: [
        'Run with `node capacity.js`; the figures are an example capacity plan, so replace them with your own metrics.',
        'Little\'s Law turns rate and latency into concurrency: 1200 req/s at 25 ms of database time keeps about 30 connections busy, which tells you how big the pools need to be in total.',
        'Doubling API instances without shrinking each pool would exceed the database\'s connection limit. When queries slow from 25 ms to 120 ms, capacity falls below the peak whatever the number of web servers, so the fix is the index, not more instances.',
      ],
    },
    {
      title: 'Running one Node process per core with cluster and graceful restarts',
      level: 'advanced',
      language: 'javascript',
      filename: 'cluster.js',
      code: `const cluster = require('node:cluster');
const { availableParallelism } = require('node:os');

if (cluster.isPrimary) {
  const workers = Number(process.env.WEB_CONCURRENCY ?? availableParallelism());
  for (let i = 0; i < workers; i += 1) cluster.fork();

  cluster.on('exit', (worker, code, signal) => {
    if (!worker.exitedAfterDisconnect) {
      logger.warn({ pid: worker.process.pid, code, signal }, 'worker crashed, starting a replacement');
      cluster.fork();
    }
  });

  // Rolling restart on SIGHUP: replace workers one at a time so capacity never drops to zero
  process.on('SIGHUP', async () => {
    for (const worker of Object.values(cluster.workers)) {
      const replacement = cluster.fork();
      await new Promise((resolve) => replacement.once('listening', resolve));
      worker.disconnect(); // stops accepting connections and exits after in-flight requests finish
    }
  });
} else {
  const app = require('./app'); // stateless Express app: sessions and caches live in MongoDB and Redis
  const server = app.listen(Number(process.env.PORT ?? 3000));
  server.keepAliveTimeout = 65_000; // longer than the load balancer's idle timeout
  server.headersTimeout = 66_000;
}`,
      output: `primary 4100: forking 4 workers
worker 4101 listening on :3000
worker 4102 listening on :3000
worker 4103 listening on :3000
worker 4104 listening on :3000
worker 4103 crashed (exit 1), starting a replacement
worker 4105 listening on :3000`,
      steps: [
        'Uses only Node 24 built-ins; app and logger are your own modules, and the log lines are illustrative. Workers share the port, and on Linux the primary hands out connections round robin.',
        'In containers, the common alternative is one process per container with Kubernetes or ECS doing the restarts and replicas; WEB_CONCURRENCY lets the same code run either way.',
        'keepAliveTimeout above the load balancer\'s idle timeout avoids 502 errors when the balancer reuses a connection that Node has just closed. Clustering multiplies CPU for request handling but not for one CPU-heavy request: use worker threads or background jobs for that.',
      ],
    },
  ],
  lineByLine: [
    { code: '(this.sharedStore ?? this.localSessions).set(sessionId, { userId });', note: 'Shared state lets any instance answer.' },
    { code: 'const concurrency = (ratePerSecond, latencyMs) => (ratePerSecond * latencyMs) / 1000;', note: 'Little\'s Law in one line.' },
    { code: 'worker.disconnect();', note: 'Retires a worker after its in-flight requests finish.' },
  ],
  realWorld: [
    'TUC\'s API keeps sessions in HttpOnly refresh-token records in MongoDB, not in memory, so more Express instances can be added behind the load balancer during exam season without logging anyone out.',
  ],
  mistakes: [
    { mistake: 'Storing sessions or uploads in process memory.', fix: 'Move state to shared stores so instances are interchangeable.' },
    { mistake: 'Adding servers before finding the bottleneck.', fix: 'Load test and profile; fix slow queries first.' },
    { mistake: 'Raising pool sizes on every instance.', fix: 'Size pools from the database connection limit.' },
  ],
  bestPractices: [
    'Make API instances stateless.',
    'Measure the bottleneck before scaling.',
    'Size connection pools from database limits.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between vertical and horizontal scaling?', answer: 'Vertical scaling gives one machine more CPU and memory, which is simple but limited and fragile; horizontal scaling adds instances behind a load balancer, which is open-ended but requires stateless services and shared data stores.' },
    { level: 'beginner', question: 'Why must API instances be stateless to scale horizontally?', answer: 'A load balancer may send each request to a different instance, so sessions, uploads and counters held in one process are missing elsewhere; shared stores let any instance serve any request and be replaced safely.' },
    { level: 'intermediate', question: 'How do you use all CPU cores with Node.js?', answer: 'Run several Node processes, using the cluster module, a process manager such as PM2, or several containers, and move CPU-heavy work to worker threads or background jobs so the event loop stays responsive.' },
    { level: 'intermediate', question: 'What does Little\'s Law tell you about capacity?', answer: 'The average number of requests in the system equals throughput multiplied by latency, so you can size pools and concurrency limits, and see that higher latency reduces throughput for the same resources.' },
    { level: 'advanced', question: 'When would you use read replicas, and what is the trade-off?', answer: 'For read-heavy workloads such as analytics, searches and leaderboards; replicas lag behind the primary, so reads that must see the user\'s latest write should still go to the primary.' },
    { level: 'scenario', question: 'Response times spike at exam time although CPU usage is low. How do you investigate?', answer: 'Low CPU suggests waiting: check database latency and slow queries, connection pool queueing, locks, and external API calls; use traces to find the dominant span, then fix the query or index, or add capacity at that tier.' },
    { level: 'production', question: 'What is sharding and when is it needed?', answer: 'Sharding splits data across several databases by a key such as userId; it is needed when one primary cannot handle the write volume or data size, and requires a key that spreads load evenly and matches the common queries.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Stateless', task: 'Move sessions and rate-limit counters to a shared store and run three instances.', expected: 'Any instance serves any request.' },
    { level: 'intermediate', title: 'Capacity', task: 'Use Little\'s Law to size pools for your measured peak.', expected: 'Pools fit within database limits.' },
    { level: 'advanced', title: 'Load test', task: 'Load test an endpoint and find its bottleneck with traces.', expected: 'The slowest tier is identified.' },
  ],
  quiz: [
    { question: 'What does horizontal scaling require from the application?', options: ['Bigger machines', 'Stateless instances with shared stores', 'A single process'], answer: 1, explanation: 'Any instance must be able to serve any request.' },
    { question: 'By Little\'s Law, what happens when latency doubles at the same throughput?', options: ['Concurrency halves', 'Concurrency doubles', 'Nothing changes'], answer: 1, explanation: 'Concurrency equals throughput times latency.' },
    { question: 'How does Node.js use several CPU cores for request handling?', options: ['Automatically in one process', 'By running several processes', 'By using async/await'], answer: 1, explanation: 'One event loop runs JavaScript on one core.' },
  ],
  diagrams: [],
};
