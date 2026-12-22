import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'nodejs',
  topicId: 'os',
  title: 'os',
  level: 'beginner',
  minutes: 10,
  summary: 'The Node.js os module: reading platform, architecture, CPU count, memory, uptime, user and network information, the EOL constant, and using these values to size worker pools and build health endpoints.',

  definition: [
    'The `os` module exposes information about the operating system and hardware the process runs on, such as CPUs, memory, platform, home and temp directories.',
  ],
  why: [
    'Applications use it to choose a worker count, write platform-specific code paths, report health metrics and find temp folders.',
  ],
  internals: [
    '`os.platform()`, `os.type()`, `os.arch()`, `os.release()` identify the system.',
    '`os.availableParallelism()` (preferred) or `os.cpus().length` gives how many threads can run in parallel.',
    '`os.totalmem()`, `os.freemem()`, `os.loadavg()` (always zeros on Windows) and `os.uptime()` describe resources.',
    '`os.tmpdir()`, `os.homedir()`, `os.hostname()`, `os.userInfo()` and `os.EOL` help with files and portability.',
    'In containers, `os` may report the host\'s CPUs and memory rather than the container limits; check cgroup limits or configuration.',
  ],
  syntax: [
    {
      title: 'System summary',
      level: 'beginner',
      language: 'javascript',
      code: `const os = require('node:os');
console.log(os.platform(), os.arch(), os.availableParallelism(), 'cpus');`,
    },
  ],
  examples: [
    {
      title: 'Inspecting the system',
      level: 'beginner',
      language: 'javascript',
      filename: 'sysinfo.js',
      code: `const os = require('node:os');

const info = {
  platform: os.platform(),
  arch: os.arch(),
  cpus: os.availableParallelism(),
  totalMemGB: +(os.totalmem() / 1024 ** 3).toFixed(1),
  freeMemGB: +(os.freemem() / 1024 ** 3).toFixed(1),
  uptimeHours: Math.floor(os.uptime() / 3600),
};
console.log('known platform:', ['linux', 'darwin', 'win32', 'freebsd'].includes(info.platform));
console.log('cpus >= 1:', info.cpus >= 1);
console.log('free <= total:', info.freeMemGB <= info.totalMemGB);
console.log('tmpdir is absolute:', require('node:path').isAbsolute(os.tmpdir()));
console.log('EOL is \\\\n or \\\\r\\\\n:', os.EOL === '\\n' || os.EOL === '\\r\\n');`,
      output: `known platform: true
cpus >= 1: true
free <= total: true
tmpdir is absolute: true
EOL is \\n or \\r\\n: true`,
      runnable: true,
      steps: [
        'The real values differ by machine, so the example prints checks instead of numbers.',
        'Print `info` yourself to see your machine\'s values.',
        '`os.EOL` is the line ending for the current platform.',
      ],
    },
    {
      title: 'Sizing a worker pool',
      level: 'intermediate',
      language: 'javascript',
      filename: 'pool-size.js',
      code: `const os = require('node:os');

function workerCount({ env = process.env, reserve = 1 } = {}) {
  const fromEnv = Number.parseInt(env.WORKERS ?? '', 10);
  if (Number.isInteger(fromEnv) && fromEnv > 0) return fromEnv;   // explicit config wins (containers)
  return Math.max(1, os.availableParallelism() - reserve);      // leave one core for the main thread
}

console.log('from env:', workerCount({ env: { WORKERS: '3' } }));
console.log('invalid env ignored:', workerCount({ env: { WORKERS: 'abc' } }) >= 1);
console.log('default at least 1:', workerCount({ env: {} }) >= 1);`,
      output: `from env: 3
invalid env ignored: true
default at least 1: true`,
      runnable: true,
      steps: [
        'Configuration overrides detection, which matters when containers report host CPUs.',
        'One core is reserved for the event loop thread.',
        'The result is never below 1, even on a single-core machine.',
      ],
    },
    {
      title: 'Health endpoint with system metrics',
      level: 'advanced',
      language: 'javascript',
      filename: 'health.js',
      code: `const http = require('node:http');
const os = require('node:os');

http.createServer((req, res) => {
  if (req.url !== '/health') { res.writeHead(404).end(); return; }
  const mem = process.memoryUsage();
  const body = {
    status: 'ok',
    host: os.hostname(),
    uptimeSeconds: Math.round(process.uptime()),
    load1m: os.loadavg()[0],                      // 0 on Windows
    systemFreeMemPct: Math.round((os.freemem() / os.totalmem()) * 100),
    processRssMB: Math.round(mem.rss / 1024 / 1024),
    heapUsedMB: Math.round(mem.heapUsed / 1024 / 1024),
  };
  res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(body));
}).listen(3000);`,
      output: `$ curl localhost:3000/health
{"status":"ok","host":"api-7f9c","uptimeSeconds":42,"load1m":0.31,"systemFreeMemPct":61,"processRssMB":48,"heapUsedMB":9}`,
      steps: [
        'System metrics come from `os`; process metrics from `process`.',
        'Do not expose this publicly with detailed values; restrict it to internal networks or monitoring.',
        'Values shown are illustrative and differ per machine.',
      ],
    },
  ],
  lineByLine: [
    { code: 'const tmp = \'/tmp/report.csv\'', note: 'Fails on Windows; use path.join(os.tmpdir(), ...).' },
    { code: 'new Worker(...) x os.cpus().length in a 1-CPU container', note: 'Host CPU count may be 64; respect limits.' },
  ],
  realWorld: [
    'A report generator uses `availableParallelism()` to size its worker pool and writes files with `os.EOL` for Windows users.',
  ],
  mistakes: [
    { mistake: 'Relying on loadavg on Windows.', fix: 'It always returns zeros there.' },
    { mistake: 'Mixing \\n and os.EOL in generated files.', fix: 'Pick one deliberately.' },
  ],
  bestPractices: [
    'Prefer `availableParallelism()` over `cpus().length`.',
    'Use `os.tmpdir()` instead of hard-coding `/tmp`.',
    'Make worker counts configurable for containers.',
  ],
  interview: [
    { level: 'beginner', question: 'What kind of information does the os module provide?', answer: 'Operating system and hardware details such as platform, architecture, CPU and memory figures, uptime, hostname, network interfaces, user info, temp and home directories and the line ending.' },
    { level: 'beginner', question: 'Why is `os.availableParallelism()` preferred over `os.cpus().length`?', answer: 'It returns the number of threads the process can actually use, accounting for affinity where supported, and avoids the cost of building the full CPU details array.' },
    { level: 'intermediate', question: 'How does `os.tmpdir()` help portability?', answer: 'It returns the platform\'s temporary directory (for example `/tmp` or `C:\\Users\\x\\AppData\\Local\\Temp`), so scripts do not hard-code paths that exist on only one OS.' },
    { level: 'intermediate', question: 'What is `os.EOL` and when do you use it?', answer: 'It is the platform line ending (`\\n` on POSIX, `\\r\\n` on Windows); use it when generating text files meant for users of that platform, or choose one ending consistently.' },
    { level: 'advanced', question: 'Why can `os` values be misleading inside Docker or Kubernetes?', answer: 'Containers may see the host\'s total CPUs and memory rather than cgroup limits, so a pool sized from `os` can oversubscribe; read limits from configuration or cgroup files.' },
    { level: 'scenario', question: 'A Node service in a 1-CPU container spawns 32 worker threads and becomes slow. What happened and how do you fix it?', answer: 'It sized the pool from the host\'s CPU count; set the size from configuration or detected container limits, keep it near the allowed CPUs, and measure.' },
    { level: 'production', question: 'What system metrics would you expose from a Node service for monitoring, and how?', answer: 'Process RSS and heap, event loop delay, CPU usage and uptime from `process` and `perf_hooks`, plus host memory and load from `os`, exported via a metrics library like Prometheus client on an internal endpoint.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Info', task: 'Print a formatted system report.', expected: 'Memory is shown in GB.' },
    { level: 'intermediate', title: 'Pool', task: 'Write workerCount with env override and tests.', expected: 'All tests pass.' },
    { level: 'advanced', title: 'Health', task: 'Build a /health endpoint with process and system metrics.', expected: 'JSON is returned.' },
  ],
  quiz: [
    { question: 'Which function returns the temp directory?', options: ['os.temp()', 'os.tmpdir()', 'os.homedir()'], answer: 1, explanation: 'It is platform-specific.' },
    { question: 'What does os.loadavg() return on Windows?', options: ['Real load', 'Zeros', 'An error'], answer: 1, explanation: 'It is not supported there.' },
    { question: 'Why make worker counts configurable?', options: ['Style', 'Containers may report host CPUs', 'It is faster'], answer: 1, explanation: 'Detection can mislead.' },
  ],
  diagrams: [],
};
