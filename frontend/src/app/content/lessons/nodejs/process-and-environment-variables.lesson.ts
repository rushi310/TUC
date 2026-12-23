import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'nodejs',
  topicId: 'process-and-environment-variables',
  title: 'Process and Environment Variables',
  level: 'beginner',
  minutes: 14,
  summary: 'The process object and environment variables in Node.js: process.argv, process.env, loading .env files with --env-file or process.loadEnvFile, validating configuration at startup, exit codes, standard streams, and keeping secrets out of code.',

  definition: [
    '`process` is a global object describing the running Node process: its arguments, environment variables, working directory, memory, exit code and standard input/output streams.',
  ],
  why: [
    'Configuration such as ports, database URLs and secrets comes from the environment, so services can run in different environments with the same code (the twelve-factor approach).',
  ],
  internals: [
    '`process.argv` holds the node path, the script path and then the user\'s arguments; `util.parseArgs` parses flags.',
    '`process.env` values are always strings (or undefined); convert and validate them.',
    '`node --env-file=.env app.js` (Node 20.6+) or `process.loadEnvFile()` (Node 21.7+) loads a .env file without the dotenv package.',
    '`process.exitCode = 1` sets the exit code while letting pending work finish; `process.exit()` stops immediately.',
    '`process.cwd()`, `process.pid`, `process.memoryUsage()`, `process.stdout`, `process.stdin` and `process.on(\'SIGTERM\')` are commonly used.',
  ],
  syntax: [
    {
      title: 'Reading configuration',
      level: 'beginner',
      language: 'javascript',
      code: `const port = Number(process.env.PORT ?? 3000);
console.log('listening on', port);`,
    },
  ],
  examples: [
    {
      title: 'Command-line arguments',
      level: 'beginner',
      language: 'javascript',
      filename: 'args.js',
      code: `const { parseArgs } = require('node:util');

// Simulate: node args.js report --term 2 --verbose students.csv
const argv = ['report', '--term', '2', '--verbose', 'students.csv'];

const { values, positionals } = parseArgs({
  args: argv,
  allowPositionals: true,
  options: {
    term: { type: 'string', short: 't' },
    verbose: { type: 'boolean', default: false },
  },
});
console.log('command:', positionals[0]);
console.log('file:', positionals[1]);
console.log('term:', Number(values.term), 'verbose:', values.verbose);
console.log('real argv has node and script first:', process.argv.length >= 2);`,
      output: `command: report
file: students.csv
term: 2 verbose: true
real argv has node and script first: true`,
      runnable: true,
      steps: [
        'In a real CLI, pass `process.argv.slice(2)` as `args`.',
        '`parseArgs` is built in, so small CLIs do not need a flag-parsing package.',
        'Option values are strings; convert numbers yourself.',
      ],
    },
    {
      title: 'Validating configuration at startup',
      level: 'intermediate',
      language: 'javascript',
      filename: 'config.js',
      code: `function loadConfig(env) {
  const errors = [];
  const port = Number(env.PORT ?? '3000');
  if (!Number.isInteger(port) || port < 1 || port > 65535) errors.push('PORT must be 1-65535');
  if (!env.MONGODB_URI?.startsWith('mongodb')) errors.push('MONGODB_URI is required');
  if (!env.JWT_SECRET || env.JWT_SECRET.length < 32) errors.push('JWT_SECRET must be at least 32 characters');
  const nodeEnv = env.NODE_ENV ?? 'development';
  if (errors.length) throw new Error('Invalid configuration:\\n- ' + errors.join('\\n- '));
  return Object.freeze({ port, mongoUri: env.MONGODB_URI, jwtSecret: env.JWT_SECRET, isProd: nodeEnv === 'production' });
}

try {
  loadConfig({ PORT: 'abc', JWT_SECRET: 'short' });
} catch (err) {
  console.log(err.message);
}
const cfg = loadConfig({ MONGODB_URI: 'mongodb://localhost/tuc', JWT_SECRET: 'x'.repeat(32), NODE_ENV: 'production' });
console.log('port:', cfg.port, 'prod:', cfg.isProd, 'frozen:', Object.isFrozen(cfg));`,
      output: `Invalid configuration:
- PORT must be 1-65535
- MONGODB_URI is required
- JWT_SECRET must be at least 32 characters
port: 3000 prod: true frozen: true`,
      runnable: true,
      steps: [
        'All problems are reported at once, so operators fix them in one go.',
        'Values are converted and defaulted in one place; the rest of the code imports `cfg`.',
        'In the real app call `loadConfig(process.env)` before starting the server and set `process.exitCode = 1` on failure.',
      ],
    },
    {
      title: '.env files, exit codes and streams',
      level: 'advanced',
      language: 'bash',
      filename: 'env-demo.sh',
      code: `# .env  (git-ignored; commit .env.example with empty values instead)
PORT=4000
MONGODB_URI=mongodb://localhost:27017/tuc

# Load it with Node's built-in flag (no dotenv needed)
node --env-file=.env -e "console.log(process.env.PORT, typeof process.env.PORT)"

# Variables already set in the environment take precedence over the file
PORT=5000 node --env-file=.env -e "console.log(process.env.PORT)"

# Exit codes are what CI and supervisors check
node -e "process.exitCode = 3" ; echo "exit code: $?"

# stdout for data, stderr for diagnostics
node -e "console.log('data'); console.error('warning')" 2>/dev/null`,
      output: `4000 string
5000
exit code: 3
data`,
      steps: [
        '`--env-file` loads variables before your code runs; values are strings.',
        '`process.exitCode` lets Node finish pending work and then exit with that code.',
        'Writing diagnostics to stderr keeps stdout clean for piping data.',
      ],
    },
  ],
  lineByLine: [
    { code: 'if (process.env.DEBUG) ... with DEBUG=false', note: '\'false\' is a non-empty string, so it is truthy.' },
    { code: 'const secret = \'hardcoded-jwt-secret\'', note: 'Secrets in code end up in git history; use the environment.' },
  ],
  realWorld: [
    'The API reads `PORT`, `MONGODB_URI` and `JWT_SECRET` from the environment, validates them at startup, and exits with a clear message if any are missing.',
  ],
  mistakes: [
    { mistake: 'Reading process.env all over the code base.', fix: 'Load and validate once in a config module.' },
    { mistake: 'Calling process.exit() right after writing logs.', fix: 'Output may be cut off; set exitCode.' },
  ],
  bestPractices: [
    'Validate all configuration once at startup and fail fast.',
    'Commit `.env.example`, never `.env`.',
    'Prefer `process.exitCode` over `process.exit()`.',
  ],
  interview: [
    { level: 'beginner', question: 'What does `process.argv` contain?', answer: 'An array whose first element is the Node executable path, second is the script path, and the rest are the command-line arguments passed by the user.' },
    { level: 'beginner', question: 'Why are environment variables used for configuration?', answer: 'They let the same build run in development, testing and production with different settings, and keep secrets out of source code and images.' },
    { level: 'intermediate', question: 'What type are values in `process.env`, and what bug does that cause?', answer: 'They are always strings or undefined, so `\'false\'` and `\'0\'` are truthy and numbers must be parsed; convert and validate values explicitly.' },
    { level: 'intermediate', question: 'How can Node load a .env file without the dotenv package?', answer: 'Use the `--env-file=.env` flag (Node 20.6+) or call `process.loadEnvFile()` (Node 21.7+); both populate `process.env` from the file.' },
    { level: 'advanced', question: 'What is the difference between `process.exit()` and setting `process.exitCode`?', answer: '`process.exit()` terminates immediately, possibly dropping pending writes and callbacks, while `process.exitCode` records the code and lets the event loop finish naturally.' },
    { level: 'scenario', question: 'A service started in production with a missing database URL and failed only on the first request hours later. How do you prevent this?', answer: 'Validate all required configuration at startup with a schema, report every problem together, and exit non-zero so the deployment fails immediately and visibly.' },
    { level: 'production', question: 'How should secrets such as JWT keys be supplied to a Node service in production?', answer: 'From a secret manager or orchestrator secrets injected as environment variables or mounted files, never committed to git or baked into images, with rotation supported and values never logged.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Args', task: 'Build a CLI with parseArgs supporting --term and --verbose.', expected: 'Help text prints on --help.' },
    { level: 'intermediate', title: 'Config', task: 'Write loadConfig with validation and tests.', expected: 'Missing values are all reported together.' },
    { level: 'advanced', title: 'Env file', task: 'Run an app with --env-file and add .env to .gitignore.', expected: '.env.example is committed.' },
  ],
  quiz: [
    { question: 'What type is process.env.PORT?', options: ['number', 'string or undefined', 'any'], answer: 1, explanation: 'Environment values are strings.' },
    { question: 'Which flag loads a .env file natively?', options: ['--dotenv', '--env-file', '--config'], answer: 1, explanation: 'Since Node 20.6, the `--env-file` flag loads a `.env` file without the dotenv package.' },
    { question: 'Why prefer process.exitCode?', options: ['It is faster', 'Pending work can finish', 'It hides errors'], answer: 1, explanation: 'exit() stops immediately.' },
  ],
  diagrams: [],
};
