import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'nodejs',
  topicId: 'non-blocking-i-o',
  title: 'Non-blocking I/O',
  level: 'intermediate',
  minutes: 14,
  summary: 'How non-blocking I/O lets one Node.js process serve thousands of concurrent connections, why that works for I/O-bound workloads but not CPU-bound ones, and how to tell the two apart when designing a service.',

  definition: [
    'Non-blocking I/O means starting an input/output operation and continuing with other work immediately, being notified by a callback, promise or event when the operation completes, instead of waiting idle.',
  ],
  why: [
    'Most web requests spend their time waiting for databases, files and other services; not blocking during that wait lets a small process handle high concurrency.',
  ],
  internals: [
    'I/O-bound work: waiting on network, disk or databases; Node excels because waiting costs no thread.',
    'CPU-bound work: hashing, compression, image processing, large JSON parsing; it occupies the thread and blocks everyone.',
    'Concurrency (many tasks in progress) is not parallelism (many tasks executing at the same instant).',
    'Thread-per-request servers block a thread on each wait, which costs memory and context switches at high concurrency.',
  ],
  syntax: [
    {
      title: 'Blocking vs non-blocking read',
      level: 'beginner',
      language: 'javascript',
      code: `const data = fs.readFileSync('a.txt');            // waits; nothing else runs
fs.readFile('a.txt', (err, data) => { /* ... */ }); // returns immediately`,
    },
  ],
  examples: [
    {
      title: 'Concurrent waits on one thread',
      level: 'beginner',
      language: 'javascript',
      filename: 'concurrent.js',
      code: `const { setTimeout: sleep } = require('node:timers/promises');

async function fakeDbQuery(name, ms) {
  await sleep(ms);                 // stands in for waiting on a database
  return name;
}

(async () => {
  const start = Date.now();
  const results = await Promise.all([fakeDbQuery('students', 300), fakeDbQuery('courses', 300), fakeDbQuery('grades', 300)]);
  const took = Date.now() - start;
  console.log(results.join(', '));
  console.log('took about 300 ms, not 900 ms:', took < 600);
})();`,
      output: `students, courses, grades
took about 300 ms, not 900 ms: true`,
      runnable: true,
      steps: [
        'Three waits overlap because none of them uses the thread while waiting.',
        'Sequential `await`s would take about 900 ms.',
        'The same applies to real database and HTTP calls.',
      ],
    },
    {
      title: 'Many connections, one process',
      level: 'intermediate',
      language: 'javascript',
      filename: 'server.js',
      code: `const http = require('node:http');
let active = 0;

const server = http.createServer(async (req, res) => {
  active++;
  await new Promise((r) => setTimeout(r, 1000));   // simulates a 1 s database call
  res.end(\`ok (concurrent at start: \${active})\\n\`);
  active--;
});
server.listen(3000, () => console.log('listening on 3000'));

// In another terminal (with the autocannon tool):
// npx autocannon -c 1000 -d 10 http://localhost:3000`,
      output: `listening on 3000
autocannon summary (example):
  Latency avg ~1003 ms
  Req/Sec avg ~990
  1000 concurrent connections served by one thread`,
      steps: [
        'Each request waits one second, yet the process handles about 1,000 requests per second.',
        'A thread-per-request server would need 1,000 threads to match it.',
        'Replace the timer with a CPU loop of one second and throughput falls to about one request per second.',
      ],
    },
    {
      title: 'Classifying work',
      level: 'advanced',
      language: 'text',
      filename: 'workload.md',
      code: `Endpoint                          | Main cost                         | Type      | Plan
----------------------------------|-----------------------------------|-----------|---------------------------------
GET  /api/v1/courses              | MongoDB query 15 ms               | I/O       | handle in Node directly
GET  /api/v1/dashboard            | 3 service calls 40 ms each        | I/O       | Promise.all -> ~40 ms
POST /api/v1/auth/login           | bcrypt cost 12 ~250 ms CPU        | CPU       | async bcrypt (thread pool), rate-limit
POST /api/v1/reports/pdf          | render 200-page PDF ~4 s CPU      | CPU       | job queue + worker, return 202
GET  /api/v1/export.csv           | 500k rows                         | I/O+memory| stream rows, never buffer`,
      output: `Outcome: the event loop stays responsive (p99 lag < 20 ms) because CPU-heavy work leaves the main thread.`,
      steps: [
        'Classify each endpoint by where its time goes.',
        'I/O-bound endpoints are Node\'s strength; CPU-bound ones need workers or queues.',
        'Measure event loop lag to confirm (see the blocking vs non-blocking lesson).',
      ],
    },
  ],
  lineByLine: [
    { code: 'for (const id of ids) { results.push(await getStudent(id)); }', note: 'Sequential waits; use Promise.all for independent calls (with a concurrency limit for large lists).' },
    { code: 'JSON.parse on a 200 MB string in a request handler', note: 'CPU-bound and memory-heavy; stream-parse.' },
  ],
  realWorld: [
    'An API gateway that aggregates three back-end calls per request handles thousands of requests per second in Node because it mostly waits.',
  ],
  mistakes: [
    { mistake: 'Thinking non-blocking means faster single operations.', fix: 'Each wait takes as long; they just overlap.' },
    { mistake: 'Equating concurrency with parallelism.', fix: 'Node overlaps waits on one thread.' },
  ],
  bestPractices: [
    'Start independent I/O operations together with `Promise.all`.',
    'Stream large payloads instead of buffering.',
    'Keep CPU-heavy steps out of the request path.',
  ],
  interview: [
    { level: 'beginner', question: 'What is non-blocking I/O?', answer: 'Starting an I/O operation without waiting for it, so the thread continues other work and is notified through a callback, promise or event when the result is ready.' },
    { level: 'beginner', question: 'Why is Node.js suited to I/O-bound applications?', answer: 'Waiting for network or disk costs no thread, so a single process can keep thousands of requests in progress while their I/O completes, with low memory use.' },
    { level: 'intermediate', question: 'What is the difference between concurrency and parallelism?', answer: 'Concurrency is having many tasks in progress and interleaving them; parallelism is executing several at the same instant on multiple cores. Node\'s event loop is concurrent; workers add parallelism.' },
    { level: 'intermediate', question: 'Why are thread-per-request servers costly at high concurrency?', answer: 'Each blocked thread needs its own stack memory and scheduling, so thousands of mostly waiting threads consume memory and context-switching time that event-driven servers avoid.' },
    { level: 'advanced', question: 'How do you run 500 independent HTTP calls without overloading a partner?', answer: 'Run them concurrently with a limit, for example with a small pool or a library like p-limit, rather than sequentially or all at once, and handle failures per call.' },
    { level: 'scenario', question: 'A dashboard endpoint makes four sequential awaits to independent services and takes 800 ms. How do you improve it?', answer: 'Start the independent calls together with `Promise.all` or `Promise.allSettled`, add timeouts, and the endpoint takes roughly as long as the slowest call instead of the sum.' },
    { level: 'production', question: 'How do you decide whether a new feature belongs in the Node API or a separate worker?', answer: 'Measure its CPU time per request; if it takes more than a few milliseconds of CPU or scales with input size, move it to worker threads or an asynchronous job system and keep the API I/O-bound.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Overlap', task: 'Rewrite three sequential awaits with Promise.all.', expected: 'Total time equals the longest call.' },
    { level: 'intermediate', title: 'Load', task: 'Load-test the one-second server with autocannon.', expected: 'Throughput matches concurrency divided by latency.' },
    { level: 'advanced', title: 'Classify', task: 'Classify five endpoints of a project as I/O or CPU-bound.', expected: 'Each has a plan.' },
  ],
  quiz: [
    { question: 'What does non-blocking I/O give Node?', options: ['Faster disks', 'Concurrency without many threads', 'Parallel JS execution'], answer: 1, explanation: 'Waits overlap on one thread.' },
    { question: 'Which task is CPU-bound?', options: ['Database query', 'HTTP call', 'Image resizing'], answer: 2, explanation: 'It keeps the CPU busy.' },
    { question: 'Three independent 100 ms calls with Promise.all take about?', options: ['100 ms', '300 ms', '30 ms'], answer: 0, explanation: 'They wait concurrently.' },
  ],
  diagrams: ['node-event-loop'],
};
