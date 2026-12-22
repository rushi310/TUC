import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'nodejs',
  topicId: 'clustering',
  title: 'Clustering',
  level: 'advanced',
  minutes: 15,
  summary: 'Scaling a Node.js 24 server across CPU cores with the node:cluster module: primary and worker processes, shared ports, restarting crashed workers, how connections are distributed, PM2 cluster mode and when containers or a load balancer replace clustering.',

  definition: [
    'Clustering runs several copies of the same Node server as separate worker processes, managed by a primary process, all accepting connections on the same port so the application can use every CPU core.',
  ],
  why: [
    'One Node process runs JavaScript on a single thread, so on an 8-core server it uses one core for request handling; clustering multiplies throughput and keeps the app up when one worker crashes.',
  ],
  internals: [
    '`cluster.isPrimary` distinguishes the manager from workers; the primary calls `cluster.fork()` once per worker, usually `os.availableParallelism()` times.',
    'Workers call `server.listen(port)` normally; the primary shares the listening socket, and on most platforms hands connections to workers round-robin.',
    'Workers do not share memory: sessions, caches and rate-limit counters held in memory differ per worker, so shared state belongs in Redis or a database.',
    'The primary listens for `exit` and forks a replacement, with a restart limit to avoid crash loops.',
    'PM2\'s cluster mode (`pm2 start app.js -i max`) wraps the same module with restarts, zero-downtime reloads and logs; in Kubernetes or Docker setups you usually run one process per container and scale containers instead.',
  ],
  syntax: [
    {
      title: 'Forking one worker per core',
      level: 'beginner',
      language: 'javascript',
      code: `const cluster = require('node:cluster');
const http = require('node:http');
const os = require('node:os');

if (cluster.isPrimary) {
  for (let i = 0; i < os.availableParallelism(); i++) cluster.fork();
} else {
  http.createServer((req, res) => res.end(\`handled by \${process.pid}\\n\`)).listen(3000);
}`,
    },
  ],
  examples: [
    {
      title: 'Workers sharing one port',
      level: 'beginner',
      language: 'javascript',
      filename: 'cluster-basic.js',
      code: `const cluster = require('node:cluster');
const http = require('node:http');

if (cluster.isPrimary) {
  const reports = [];
  for (let i = 0; i < 2; i++) cluster.fork();
  cluster.on('message', (worker, msg) => {
    reports.push({ id: worker.id, ...msg });
    if (reports.length < 2) return;
    reports.sort((a, b) => a.id - b.id);
    for (const r of reports) console.log(\`worker \${r.id} listening, separate process: \${r.pid !== process.pid}\`);
    console.log('both workers share one port:', reports[0].port === reports[1].port);
    for (const w of Object.values(cluster.workers)) w.disconnect();   // graceful stop
  });
  let exited = 0;
  cluster.on('exit', () => { if (++exited === 2) console.log('all workers stopped'); });
} else {
  const server = http.createServer((req, res) => res.end(String(process.pid)));
  server.listen(0, '127.0.0.1', () => process.send({ pid: process.pid, port: server.address().port }));
}`,
      output: `worker 1 listening, separate process: true
worker 2 listening, separate process: true
both workers share one port: true
all workers stopped`,
      runnable: true,
      steps: [
        'The same file runs in the primary and in each worker; `cluster.isPrimary` selects the branch.',
        'In a cluster, workers that listen on port 0 all receive the same port, because the primary owns the real socket.',
        '`worker.disconnect()` closes the worker\'s servers and lets it exit once in-flight work is done.',
      ],
    },
    {
      title: 'Restarting crashed workers with a limit',
      level: 'intermediate',
      language: 'javascript',
      filename: 'cluster-restart.js',
      code: `const cluster = require('node:cluster');

if (cluster.isPrimary) {
  const MAX_RESTARTS = 2;
  let restarts = 0;
  cluster.on('message', (worker, msg) => console.log(\`worker \${worker.id} \${msg}\`));
  cluster.on('exit', (worker, code) => {
    if (restarts < MAX_RESTARTS) {
      restarts++;
      console.log(\`worker \${worker.id} died (code \${code}), restarting\`);
      cluster.fork();
    } else {
      console.log(\`worker \${worker.id} died (code \${code}), restart limit reached\`);
    }
  });
  cluster.fork();
} else {
  // simulate a worker that crashes right after start-up
  process.send('started', () => process.exit(1));
}`,
      output: `worker 1 started
worker 1 died (code 1), restarting
worker 2 started
worker 2 died (code 1), restarting
worker 3 started
worker 3 died (code 1), restart limit reached`,
      runnable: true,
      steps: [
        'The primary learns about every crash through the `exit` event and forks a replacement, so users of other workers are not affected.',
        'The restart limit stops a crash loop, for example a missing environment variable that makes every worker fail immediately.',
        'Real supervisors add a delay that grows between restarts and alert on repeated crashes.',
      ],
    },
    {
      title: 'Comparing load distribution strategies',
      level: 'advanced',
      language: 'javascript',
      filename: 'balancing.js',
      code: `// Requests with different costs (ms), arriving in this order
const requests = [50, 400, 50, 50, 400, 50, 50, 50];

function roundRobin(workers) {
  const busy = Array(workers).fill(0);
  requests.forEach((cost, i) => (busy[i % workers] += cost));
  return busy;
}

function leastLoaded(workers) {
  const busy = Array(workers).fill(0);
  for (const cost of requests) {
    const target = busy.indexOf(Math.min(...busy));
    busy[target] += cost;
  }
  return busy;
}

for (const [name, fn] of [['round-robin', roundRobin], ['least-loaded', leastLoaded]]) {
  const busy = fn(2);
  console.log(name.padEnd(12), 'work per worker:', busy.join(' / '), '| slowest finishes at', Math.max(...busy), 'ms');
}`,
      output: `round-robin  work per worker: 200 / 900 | slowest finishes at 900 ms
least-loaded work per worker: 600 / 500 | slowest finishes at 600 ms`,
      runnable: true,
      steps: [
        'Round-robin, the default in Node\'s cluster module on Linux and macOS, ignores request cost, so the expensive requests here all land on the same worker.',
        'A least-loaded strategy, used by many load balancers, spreads the work more evenly.',
        'This is a model, not a benchmark: it shows why one slow endpoint can make a single worker the bottleneck even with clustering.',
      ],
    },
  ],
  lineByLine: [
    { code: 'const sessions = new Map(); // in a clustered app', note: 'Each worker has its own Map, so a user logged in on worker 1 appears logged out on worker 2.' },
    { code: 'cluster.on(\'exit\', () => cluster.fork())', note: 'Restarts forever with no limit or delay, turning a startup bug into a crash loop.' },
  ],
  realWorld: [
    'The TUC API on a 4-core VM runs under PM2 with four workers; login sessions live in signed tokens and rate limits in Redis, so it does not matter which worker serves a request.',
  ],
  mistakes: [
    { mistake: 'Using clustering to fix a blocked event loop.', fix: 'It only adds processes; fix the CPU-heavy code or move it to workers.' },
    { mistake: 'Running a cluster inside every container in Kubernetes.', fix: 'Usually run one process per container and scale replicas.' },
  ],
  bestPractices: [
    'Keep workers stateless; store shared state externally.',
    'Restart crashed workers with backoff and a limit.',
    'Use one process per container when an orchestrator already scales replicas.',
  ],
  interview: [
    { level: 'beginner', question: 'What problem does the cluster module solve?', answer: 'A single Node process executes JavaScript on one core; cluster starts several worker processes behind one port so the server uses all cores and survives the crash of an individual worker.' },
    { level: 'beginner', question: 'How do cluster workers share the same port?', answer: 'The primary process owns the listening socket and distributes incoming connections to workers, round-robin by default on most platforms, so every worker can call listen on the same port.' },
    { level: 'intermediate', question: 'Why must clustered applications avoid in-memory state?', answer: 'Each worker is an isolated process with its own memory, so sessions, caches or counters stored in one worker are invisible to others; shared state must live in Redis, a database or signed tokens.' },
    { level: 'intermediate', question: 'What is the difference between cluster and worker_threads?', answer: 'Cluster creates separate processes that each run a full server and accept connections, whereas worker threads run inside one process for CPU-bound tasks and can share memory.' },
    { level: 'advanced', question: 'What does PM2 cluster mode add over the raw cluster module?', answer: 'It manages the primary for you, restarts crashed workers, performs zero-downtime reloads one worker at a time, aggregates logs and provides monitoring commands, without writing cluster code.' },
    { level: 'scenario', question: 'After enabling clustering, users are randomly logged out. What is wrong?', answer: 'Sessions are stored in process memory, so requests that land on a different worker do not find them; move sessions to a shared store like Redis or use stateless signed tokens.' },
    { level: 'production', question: 'How would you scale a Node API to 16 cores across two servers?', answer: 'Run stateless workers on each machine with PM2 cluster or one container per core, put a load balancer with health checks in front, store shared state externally and roll out deployments gradually.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Cluster', task: 'Start one worker per core and print which pid handled each of 10 requests.', expected: 'Requests are spread across pids.' },
    { level: 'intermediate', title: 'Restart', task: 'Add an increasing delay between worker restarts and stop after five failures within a minute.', expected: 'Crash loops stop.' },
    { level: 'advanced', title: 'State', task: 'Demonstrate an in-memory counter diverging between two workers, then move it to a file or Redis.', expected: 'Counter becomes consistent.' },
  ],
  quiz: [
    { question: 'What does cluster.fork() create?', options: ['A thread', 'A new worker process', 'A container'], answer: 1, explanation: 'Each fork starts a separate Node process running the same script.' },
    { question: 'Where should sessions live in a clustered app?', options: ['In a module-level Map', 'In a shared store such as Redis', 'In each worker\'s global'], answer: 1, explanation: 'Workers do not share memory, so state must be stored externally.' },
    { question: 'Which PM2 command starts one instance per core?', options: ['pm2 start app.js', 'pm2 start app.js -i max', 'pm2 fork app.js'], answer: 1, explanation: '-i max starts the app in cluster mode with as many instances as CPU cores.' },
  ],
  diagrams: [],
};
