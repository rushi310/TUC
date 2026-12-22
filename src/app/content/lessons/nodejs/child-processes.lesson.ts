import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'nodejs',
  topicId: 'child-processes',
  title: 'Child Processes',
  level: 'advanced',
  minutes: 16,
  summary: 'The node:child_process module in Node.js 24: running other programs with execFile, exec, spawn and fork, streaming stdout and stderr, exit codes and signals, timeouts, IPC messaging between Node processes, and avoiding shell injection.',

  definition: [
    'A child process is a separate operating system process started by Node, with its own memory and event loop, that communicates with the parent through standard streams, exit codes and, for forked Node processes, an IPC channel.',
  ],
  why: [
    'Backends run external tools such as ffmpeg, git, image converters or report generators, and isolate risky or CPU-heavy work in separate processes so a crash or hang does not take down the server.',
  ],
  internals: [
    '`execFile(file, args)` runs a program without a shell and buffers its output; `exec(command)` runs through a shell, which is convenient but dangerous with user input.',
    '`spawn(command, args)` streams stdout and stderr as they are produced, suitable for long-running or large-output programs.',
    '`fork(modulePath)` starts another Node process with an IPC channel, so parent and child exchange messages with `send()` and the `message` event.',
    'Exit code 0 means success; a non-zero code or a signal such as SIGTERM means failure, reported in the `close` or `exit` event.',
    'Use `timeout`, `maxBuffer` and `AbortSignal` options so a stuck child cannot hang the parent.',
  ],
  syntax: [
    {
      title: 'Running a command without a shell',
      level: 'beginner',
      language: 'javascript',
      code: `const { execFile } = require('node:child_process');

execFile('git', ['log', '-1', '--format=%h %s'], (err, stdout) => {
  if (err) return console.error('git failed:', err.message);
  console.log('latest commit:', stdout.trim());
});`,
    },
  ],
  examples: [
    {
      title: 'execFile with output and exit codes',
      level: 'beginner',
      language: 'javascript',
      filename: 'exec-file.js',
      code: `const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const run = promisify(execFile);

(async () => {
  // process.execPath is the path of the node binary running this script
  const { stdout } = await run(process.execPath, ['-e', 'console.log(6 * 7)']);
  console.log('child printed:', stdout.trim());

  try {
    await run(process.execPath, ['-e', 'console.error("disk full"); process.exit(3)']);
  } catch (err) {
    console.log('exit code:', err.code, '| stderr:', err.stderr.trim());
  }

  try {
    await run(process.execPath, ['-e', 'setTimeout(() => {}, 10000)'], { timeout: 200 });
  } catch (err) {
    console.log('killed:', err.killed, '| signal:', err.signal);
  }
})();`,
      output: `child printed: 42
exit code: 3 | stderr: disk full
killed: true | signal: SIGTERM`,
      runnable: true,
      steps: [
        'The promisified `execFile` resolves with stdout and stderr, and rejects when the child exits with a non-zero code.',
        'The error carries `code`, `stdout` and `stderr`, so you can report exactly what went wrong.',
        '`timeout` kills a stuck child with SIGTERM; without it the parent would wait ten seconds or forever.',
      ],
    },
    {
      title: 'Streaming output with spawn',
      level: 'intermediate',
      language: 'javascript',
      filename: 'spawn.js',
      code: `const { spawn } = require('node:child_process');
const readline = require('node:readline');

const script = \`
for (let i = 1; i <= 3; i++) console.log('processed batch ' + i);
console.error('warning: 1 row skipped');
process.exitCode = 0;
\`;

const child = spawn(process.execPath, ['-e', script], { stdio: ['ignore', 'pipe', 'pipe'] });

const lines = readline.createInterface({ input: child.stdout });
lines.on('line', (line) => console.log('[stdout]', line));

let errors = '';
child.stderr.on('data', (chunk) => (errors += chunk));

child.on('error', (err) => console.log('could not start:', err.message));
child.on('close', (code, signal) => {
  console.log('[stderr]', errors.trim());
  console.log('closed with code', code, 'signal', signal);
});`,
      output: `[stdout] processed batch 1
[stdout] processed batch 2
[stdout] processed batch 3
[stderr] warning: 1 row skipped
closed with code 0 signal null`,
      runnable: true,
      steps: [
        '`spawn` gives streams, so each line can be handled as soon as the child prints it; nothing is buffered beyond what is needed.',
        'The `error` event fires when the program cannot be started at all, for example a misspelled command (ENOENT).',
        '`close` fires after the process has exited and its streams have ended, with either an exit code or a signal.',
      ],
    },
    {
      title: 'fork and IPC messaging',
      level: 'advanced',
      language: 'javascript',
      filename: 'fork-ipc.js',
      code: `const { fork } = require('node:child_process');

if (process.argv[2] === 'child') {
  // ---- child process: computes report totals on request ----
  process.on('message', (msg) => {
    if (msg.type === 'total') {
      const total = msg.marks.reduce((a, b) => a + b, 0);
      process.send({ type: 'result', id: msg.id, total });
    } else if (msg.type === 'crash') {
      throw new Error('bad input');
    }
  });
} else {
  // ---- parent process ----
  const child = fork(__filename, ['child'], { silent: true });   // silent: child's stderr is piped, not shown
  const pending = new Map();
  let nextId = 1;
  const ask = (marks) => new Promise((resolve) => {
    const id = nextId++;
    pending.set(id, resolve);
    child.send({ type: 'total', id, marks });
  });
  child.on('message', (msg) => { pending.get(msg.id)?.(msg.total); pending.delete(msg.id); });
  child.on('exit', (code) => console.log('child exited with code', code));

  (async () => {
    const [a, b] = await Promise.all([ask([91, 78]), ask([40, 45, 50])]);
    console.log('totals:', a, b);
    child.send({ type: 'crash' });   // the child dies, the parent keeps running
  })();
}`,
      output: `totals: 169 135
child exited with code 1`,
      runnable: true,
      steps: [
        '`fork` starts a new Node process running the same file; the `child` argument selects the child branch.',
        'Messages are serialised objects, and an `id` pairs each reply with its request even when several are in flight.',
        'The uncaught error kills only the child (exit code 1); the parent learns about it through `exit` and could start a replacement.',
      ],
    },
  ],
  lineByLine: [
    { code: 'exec(`convert ${req.query.file} out.png`)', note: 'A file name like "x; rm -rf /" is executed by the shell: command injection. Use execFile with an argument array.' },
    { code: 'const out = execSync(\'long-task\') // inside a request handler', note: 'Blocks the event loop for every user until the task ends.' },
  ],
  realWorld: [
    'The TUC certificate service forks a worker process to render PDF certificates; if rendering crashes on a malformed name, only the worker dies and the parent reports the failure and starts a new one.',
  ],
  mistakes: [
    { mistake: 'Ignoring the exit code of a child process.', fix: 'Treat non-zero codes and signals as failures.' },
    { mistake: 'Buffering huge output with exec.', fix: 'Use spawn and stream it; exec fails past maxBuffer.' },
  ],
  bestPractices: [
    'Prefer execFile or spawn with an argument array over exec.',
    'Always handle error, non-zero exit codes and timeouts.',
    'Use process.execPath to start Node children with the same Node version.',
  ],
  interview: [
    { level: 'beginner', question: 'What are the differences between exec, execFile, spawn and fork?', answer: 'exec runs a command string in a shell and buffers output; execFile runs a program directly with arguments and buffers output; spawn streams output; fork is spawn for Node scripts with an IPC message channel.' },
    { level: 'beginner', question: 'Why is exec with user input dangerous?', answer: 'exec passes the whole string to a shell, so characters like ; | and $() in user input run extra commands; execFile or spawn with an argument array never invokes a shell.' },
    { level: 'intermediate', question: 'How do you know whether a child process succeeded?', answer: 'Check the exit code in the close or exit event, where 0 means success, check the signal if it was killed, handle the error event for failures to start, and inspect stderr for details.' },
    { level: 'intermediate', question: 'How do parent and child communicate after fork?', answer: 'Through an IPC channel: each side calls send() with a serialisable object and listens to the message event, and including a request id lets replies be matched to requests.' },
    { level: 'advanced', question: 'When would you use a child process instead of a worker thread?', answer: 'When running a non-JavaScript program, when you need strong isolation so a crash or memory leak cannot affect the server, or when the work needs its own environment or permissions.' },
    { level: 'scenario', question: 'A video conversion endpoint occasionally leaves ffmpeg processes running forever. How do you fix it?', answer: 'Run ffmpeg with spawn and a timeout or AbortSignal, kill the child when the client disconnects, handle exit and error events, limit concurrent conversions with a queue, and log orphaned processes.' },
    { level: 'production', question: 'How would you run CPU-heavy report generation without slowing down the API?', answer: 'Move it into a separate worker process or a job queue consumed by worker processes, send progress or results back through messages or storage, cap concurrency, and keep the request handler responding immediately with a job id.' },
  ],
  assignments: [
    { level: 'beginner', title: 'execFile', task: 'Write a function that returns the current Git commit hash, with error handling when git is missing.', expected: 'ENOENT is reported clearly.' },
    { level: 'intermediate', title: 'spawn', task: 'Stream the output of a long-running script line by line to the console with a timeout.', expected: 'Killed after the timeout.' },
    { level: 'advanced', title: 'fork', task: 'Build a fork-based worker that squares numbers and restarts automatically if it crashes.', expected: 'Requests still succeed after a crash.' },
  ],
  quiz: [
    { question: 'Which function starts a Node script with a message channel?', options: ['exec', 'spawn', 'fork'], answer: 2, explanation: 'fork adds an IPC channel so parent and child can use send() and the message event.' },
    { question: 'Which is safe for arguments containing user input?', options: ['exec with a template string', 'execFile with an argument array', 'execSync'], answer: 1, explanation: 'No shell is involved, so special characters are passed as plain text.' },
    { question: 'What does exit code 0 mean?', options: ['Crash', 'Success', 'Killed by signal'], answer: 1, explanation: 'By convention 0 is success and any non-zero code signals failure.' },
  ],
  diagrams: [],
};
