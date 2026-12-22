import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'nodejs',
  topicId: 'path',
  title: 'path',
  level: 'beginner',
  minutes: 10,
  summary: 'The Node.js path module: joining and resolving paths portably, extracting directory, base name and extension, normalising, relative paths, POSIX versus Windows separators, and preventing path traversal when user input is involved.',

  definition: [
    'The `path` module manipulates file path strings without touching the disk, handling the differences between Windows (`\\`) and POSIX (`/`) separators.',
  ],
  why: [
    'Hard-coded separators and string concatenation break across operating systems and open security holes when paths come from users.',
  ],
  internals: [
    '`path.join` concatenates segments and normalises; `path.resolve` builds an absolute path from right to left, using the current working directory if needed.',
    '`dirname`, `basename(p, ext)`, `extname` and `parse`/`format` split and rebuild paths.',
    '`path.relative(from, to)` computes the route between two paths; `path.sep` and `path.delimiter` expose platform characters.',
    '`path.posix` and `path.win32` give platform-specific behaviour on any OS, which is useful for URLs or tests.',
    'In CommonJS, `__dirname` is the module\'s folder; in ES modules use `import.meta.dirname` (Node 20.11+).',
  ],
  syntax: [
    {
      title: 'Join relative to the module',
      level: 'beginner',
      language: 'javascript',
      code: `const path = require('node:path');
const dataFile = path.join(__dirname, 'data', 'students.json');`,
    },
  ],
  examples: [
    {
      title: 'Taking paths apart',
      level: 'beginner',
      language: 'javascript',
      filename: 'parts.js',
      code: `const path = require('node:path').posix;   // posix for identical output on every OS

const file = '/srv/college/uploads/reports/term-1.final.pdf';
console.log(path.dirname(file));
console.log(path.basename(file));
console.log(path.basename(file, path.extname(file)));
console.log(path.extname(file));
console.log(path.parse(file).name);
console.log(path.join('/srv/college', 'uploads', '..', 'logs', 'app.log'));
console.log(path.relative('/srv/college/uploads', '/srv/college/logs/app.log'));`,
      output: `/srv/college/uploads/reports
term-1.final.pdf
term-1.final
.pdf
term-1.final
/srv/college/logs/app.log
../logs/app.log`,
      runnable: true,
      steps: [
        '`extname` returns only the last extension, so `term-1.final` keeps its inner dot.',
        '`join` normalises `..` segments.',
        '`relative` gives the route from one folder to another file.',
      ],
    },
    {
      title: 'join versus resolve',
      level: 'intermediate',
      language: 'javascript',
      filename: 'resolve.js',
      code: `const path = require('node:path').posix;

console.log(path.join('a', 'b', '/c'));
console.log(path.resolve('/root', 'a', '/c', 'd'));
console.log(path.resolve('/root', 'a', 'b'));
console.log(path.normalize('/a//b/./c/../d/'));
console.log(path.isAbsolute('logs/app.log'), path.isAbsolute('/logs/app.log'));
console.log(require('node:path').win32.join('C:\\\\apps', 'tuc', 'config.json'));`,
      output: `a/b/c
/c/d
/root/a/b
/a/b/d/
false true
C:\\apps\\tuc\\config.json`,
      runnable: true,
      steps: [
        '`join` treats `/c` as just another segment; `resolve` treats it as a new absolute starting point.',
        '`resolve` always returns an absolute path (it would use `process.cwd()` if no absolute segment was given).',
        '`path.win32` shows Windows behaviour even when running on Linux.',
      ],
    },
    {
      title: 'Safe resolution of user-supplied file names',
      level: 'advanced',
      language: 'javascript',
      filename: 'safe-path.js',
      code: `const path = require('node:path').posix;

const ROOT = '/srv/college/public';

function safeResolve(userPath) {
  const decoded = decodeURIComponent(userPath);
  if (decoded.includes('\\0')) throw new Error('null byte');
  const full = path.resolve(ROOT, '.' + path.sep + decoded);
  if (full !== ROOT && !full.startsWith(ROOT + path.sep)) throw new Error('outside root');
  return full;
}

for (const p of ['css/site.css', '/index.html', '../../etc/passwd', '..%2F..%2Fetc%2Fpasswd', 'img/../../public-secrets/key']) {
  try { console.log('ok  ', safeResolve(p)); }
  catch (e) { console.log('deny', p, '-', e.message); }
}`,
      output: `ok   /srv/college/public/css/site.css
ok   /srv/college/public/index.html
deny ../../etc/passwd - outside root
deny ..%2F..%2Fetc%2Fpasswd - outside root
deny img/../../public-secrets/key - outside root`,
      runnable: true,
      steps: [
        'Prefixing `./` keeps an absolute user path inside the root.',
        'Decoding first catches encoded `..%2F` tricks.',
        'The check uses `ROOT + sep`, so a sibling folder like `public-secrets` is not accepted by a plain `startsWith(ROOT)`.',
      ],
    },
  ],
  lineByLine: [
    { code: 'fs.readFile(__dirname + \'/data/\' + name)', note: 'Breaks on Windows and allows ../ traversal.' },
    { code: 'fs.readFile(\'data/students.json\')', note: 'Relative to process.cwd(), which changes with where node is started.' },
  ],
  realWorld: [
    'A static file server resolves requested files under a `public` root and rejects any path that resolves outside it.',
  ],
  mistakes: [
    { mistake: 'Using startsWith(root) without a trailing separator.', fix: '/public-secrets passes; add path.sep.' },
    { mistake: 'Using path functions for URLs.', fix: 'Use the URL class or path.posix.' },
  ],
  bestPractices: [
    'Build paths with `join`/`resolve`, never with `+ \'/\'`.',
    'Resolve relative to the module (`__dirname`), not the current working directory.',
    'Validate that resolved user paths stay inside the allowed root.',
  ],
  interview: [
    { level: 'beginner', question: 'What does the path module do and does it access the disk?', answer: 'It only manipulates path strings, joining, normalising and splitting them according to platform rules; it never checks whether files exist.' },
    { level: 'beginner', question: 'What is the difference between `path.join` and `path.resolve`?', answer: '`join` concatenates segments and normalises the result, which may stay relative; `resolve` processes segments right to left until it forms an absolute path, falling back to the current working directory.' },
    { level: 'intermediate', question: 'How do you get a file\'s extension and name without extension?', answer: '`path.extname(p)` returns the final extension including the dot, and `path.basename(p, path.extname(p))` or `path.parse(p).name` returns the name without it.' },
    { level: 'intermediate', question: 'Why prefer `__dirname` over relative paths when reading project files?', answer: 'Relative paths are resolved from `process.cwd()`, which depends on where the process was started; `__dirname` (or `import.meta.dirname`) is always the module\'s own folder.' },
    { level: 'advanced', question: 'How do you write code that handles both Windows and POSIX paths?', answer: 'Use path functions instead of manual separators, `path.sep` when splitting, and `path.posix` or `path.win32` explicitly when processing paths from a specific platform, such as archive entries or URLs.' },
    { level: 'scenario', question: 'A static file handler lets attackers download files outside the public folder. How do you fix the path logic?', answer: 'Decode the request path, resolve it against the root, verify the result equals the root or starts with root plus separator, reject null bytes, and serve only regular files.' },
    { level: 'production', question: 'A build script works on macOS but fails on Windows CI because of paths. What do you look for?', answer: 'String concatenation with `/`, splitting on `/`, comparing paths case-sensitively, hard-coded absolute paths and glob patterns using backslashes; replace them with path functions and normalise before comparing.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Parts', task: 'Print dirname, basename, extname and name for five paths.', expected: 'Values match path.parse.' },
    { level: 'intermediate', title: 'Resolve', task: 'Explain the output of five join and resolve calls before running them.', expected: 'Predictions match.' },
    { level: 'advanced', title: 'Guard', task: 'Implement safeResolve and test it with ten malicious inputs.', expected: 'All are denied.' },
  ],
  quiz: [
    { question: 'What does path.extname(\'a.tar.gz\') return?', options: ['.tar.gz', '.gz', 'tar.gz'], answer: 1, explanation: 'Only the last extension.' },
    { question: 'Which function always returns an absolute path?', options: ['join', 'normalize', 'resolve'], answer: 2, explanation: 'It falls back to cwd.' },
    { question: 'Why add path.sep to the root check?', options: ['Speed', 'So sibling folders with the same prefix are rejected', 'Windows needs it'], answer: 1, explanation: '/public-secrets starts with /public.' },
  ],
  diagrams: [],
};
