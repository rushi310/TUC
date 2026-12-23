import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'rest-api',
  topicId: 'file-uploads',
  title: 'File Uploads',
  level: 'intermediate',
  minutes: 18,
  summary: 'How APIs accept files safely: multipart/form-data with Multer in Express, size limits that answer 413, validating the real content by its magic bytes instead of trusting the file name or Content-Type, and pre-signed URLs that let clients upload directly to object storage with an expiring signature.',

  definition: [
    'A file upload is a request whose body carries binary content, usually as multipart/form-data parts or as a raw body, which the server must limit, validate and store outside the web root.',
  ],
  why: [
    'Uploads are a common attack surface: oversized files exhaust disk and memory, fake extensions smuggle HTML or executables, and path tricks in file names overwrite server files.',
  ],
  internals: [
    'multipart/form-data splits the body into parts separated by a boundary string; each part has its own Content-Disposition (field name, file name) and Content-Type. Browsers send it from forms and from FormData in Angular\'s HttpClient.',
    'Express does not parse multipart bodies; Multer 2.x (built on Busboy) parses them into req.file or req.files, with memory or disk storage and limits for file size, file count and fields.',
    'Validation: enforce a size limit, allow-list types, and check magic bytes (PNG starts with 89 50 4E 47, PDF with %PDF) because both the extension and the Content-Type header are chosen by the client.',
    'Storage: generate your own file names (never use the client\'s for the path), store outside the public folder or in object storage, and serve downloads with Content-Disposition: attachment and X-Content-Type-Options: nosniff.',
    'Pre-signed URLs: the API signs a short-lived URL for one object key (for example with S3\'s getSignedUrl or an HMAC), the browser uploads straight to storage, and the API never streams the bytes itself.',
  ],
  syntax: [
    {
      title: 'Multipart upload',
      level: 'beginner',
      language: 'text',
      code: `POST /api/v1/students/42/photo HTTP/1.1
Content-Type: multipart/form-data; boundary=----x

------x
Content-Disposition: form-data; name="photo"; filename="asha.png"
Content-Type: image/png

<binary data>
------x--`,
    },
  ],
  examples: [
    {
      title: 'Accepting a file with Multer',
      level: 'beginner',
      language: 'javascript',
      filename: 'upload-multer.js',
      code: `const express = require('express');
const multer = require('multer');

const app = express();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
});

app.post('/avatars', upload.single('avatar'), (req, res) => {
  if (!req.file) return res.status(400).json({ title: 'avatar file is required' });
  res.status(201).json({
    field: req.file.fieldname,
    originalName: req.file.originalname,
    mimetype: req.file.mimetype,
    size: req.file.size,
  });
});

app.listen(3000);
// curl -F "avatar=@photo.png" http://localhost:3000/avatars`,
      output: `{"field":"avatar","originalName":"photo.png","mimetype":"image/png","size":48213}`,
      steps: [
        'Install with `npm install express multer` (Multer 2.x); the output is what the curl command in the last comment prints for an illustrative 48 KB PNG.',
        '`upload.single(\'avatar\')` reads one file from the form field named avatar into `req.file`; memory storage keeps it in a Buffer.',
        'A file over 2 MB makes Multer raise a LIMIT_FILE_SIZE error, which an error handler should map to 413.',
      ],
    },
    {
      title: 'Size limits and magic-byte checks',
      level: 'intermediate',
      language: 'javascript',
      filename: 'validate-upload.js',
      code: `const express = require('express');
const app = express();
const signatures = { 'image/png': [0x89, 0x50, 0x4e, 0x47], 'application/pdf': [0x25, 0x50, 0x44, 0x46] };

app.put('/uploads/:name', express.raw({ type: '*/*', limit: '1kb' }), (req, res) => {
  const declared = req.get('Content-Type');
  const magic = signatures[declared];
  if (!magic) return res.status(415).json({ title: \`Unsupported type \${declared}\` });
  if (!magic.every((byte, i) => req.body[i] === byte)) return res.status(422).json({ title: 'Content does not match type' });
  res.status(201).json({ name: req.params.name, bytes: req.body.length });
});
app.use((err, req, res, next) => res.status(err.status ?? 500).json({ title: err.type ?? 'error' }));

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(92)]);
  const cases = [
    ['avatar.png', 'image/png', png],
    ['fake.png', 'image/png', Buffer.from('<script>alert(1)</script>')],
    ['big.pdf', 'application/pdf', Buffer.alloc(2048)],
    ['run.exe', 'application/x-msdownload', Buffer.from('MZ')],
  ];
  for (const [name, type, body] of cases) {
    const res = await fetch(\`\${base}/uploads/\${name}\`, { method: 'PUT', headers: { 'Content-Type': type }, body });
    console.log(res.status, name, JSON.stringify(await res.json()));
  }
  server.close();
});`,
      output: `201 avatar.png {"name":"avatar.png","bytes":100}
422 fake.png {"title":"Content does not match type"}
413 big.pdf {"title":"entity.too.large"}
415 run.exe {"title":"Unsupported type application/x-msdownload"}`,
      runnable: true,
      steps: [
        'Run with `node validate-upload.js` after `npm install express`; the bodies are raw bytes, as a client sends when uploading a single file with PUT.',
        'The fake PNG claims image/png but starts with `<`, so the magic-byte check rejects it with 422.',
        'The 2 KB PDF exceeds the 1 KB limit, so the body parser stops with a 413 error before the route runs; unknown types get 415.',
      ],
    },
    {
      title: 'Pre-signed upload URLs with an HMAC',
      level: 'advanced',
      language: 'javascript',
      filename: 'presigned.js',
      code: `const express = require('express');
const crypto = require('node:crypto');
const app = express();
const SECRET = 'demo-signing-secret';
let clock = 1767225600;
let counter = 0;
const sign = (key, expires) => crypto.createHmac('sha256', SECRET).update(\`PUT\\n\${key}\\n\${expires}\`).digest('base64url');

app.post('/upload-urls', (req, res) => {
  const key = \`avatars/u1/upload-\${++counter}.png\`;
  const expires = clock + 300;
  res.status(201).json({ url: \`/storage/\${key}?expires=\${expires}&signature=\${sign(key, expires)}\` });
});
app.put('/storage/*key', express.raw({ type: 'image/png', limit: '100kb' }), (req, res) => {
  const key = req.params.key.join('/');
  const expires = Number(req.query.expires);
  const given = Buffer.from(String(req.query.signature ?? ''));
  const expected = Buffer.from(sign(key, expires));
  if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) {
    return res.status(403).json({ title: 'Bad signature' });
  }
  if (clock > expires) return res.status(403).json({ title: 'URL expired' });
  res.status(201).json({ key, bytes: req.body.length });
});

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  const issue = async () => (await (await fetch(\`\${base}/upload-urls\`, { method: 'POST' })).json()).url;
  const put = async (url) => {
    const res = await fetch(base + url, { method: 'PUT', headers: { 'Content-Type': 'image/png' }, body: Buffer.alloc(10) });
    console.log(res.status, JSON.stringify(await res.json()));
  };
  const first = await issue();
  console.log('issued', first.split('&signature=')[0]);
  await put(first);
  await put(first.replace('/u1/', '/u2/'));
  const second = await issue();
  clock += 600;
  await put(second);
  server.close();
});`,
      output: `issued /storage/avatars/u1/upload-1.png?expires=1767225900
201 {"key":"avatars/u1/upload-1.png","bytes":10}
403 {"title":"Bad signature"}
403 {"title":"URL expired"}`,
      runnable: true,
      steps: [
        'Run with `node presigned.js` after `npm install express`; one process plays both the API and the storage service, and the clock is a variable so expiry is deterministic.',
        'The signature covers the method, object key and expiry, so changing the key to another user\'s folder invalidates it, and `timingSafeEqual` avoids timing leaks.',
        'After the clock moves 600 seconds past issue, the 300-second URL is rejected. Amazon S3 and Google Cloud Storage implement the same idea with their own signing schemes.',
      ],
    },
  ],
  lineByLine: [
    { code: '`upload.single(\'avatar\')`', note: 'Multer middleware that parses one file field.' },
    { code: '`express.raw({ limit: \'1kb\' })`', note: 'Reads a raw body and rejects larger ones with 413.' },
    { code: '`crypto.timingSafeEqual(given, expected)`', note: 'Compares signatures in constant time.' },
  ],
  realWorld: [
    'TUC does not need uploads today; if profile avatars are added, the API would issue pre-signed URLs and validate the stored object before attaching it to the user.',
  ],
  mistakes: [
    { mistake: 'Trusting the file extension or Content-Type.', fix: 'Check magic bytes and allow-list types.' },
    { mistake: 'Saving files with the client\'s file name.', fix: 'Generate a server-side name or object key.' },
    { mistake: 'Streaming large uploads through the API server.', fix: 'Use pre-signed URLs to upload directly to storage.' },
  ],
  bestPractices: [
    'Limit size, count and type of every upload.',
    'Check magic bytes, not just extensions.',
    'Generate server-side names and store outside the web root.',
  ],
  interview: [
    { level: 'beginner', question: 'How does multipart/form-data work?', answer: 'The body is split into parts separated by a boundary declared in the Content-Type header; each part has headers naming the form field, an optional file name and its own content type.' },
    { level: 'beginner', question: 'Why must uploads be validated by magic bytes?', answer: 'The file name and Content-Type header are supplied by the client and can lie; the first bytes reveal the real format, so a script renamed to .png is caught.' },
    { level: 'intermediate', question: 'What limits should an upload endpoint enforce?', answer: 'Maximum file size, number of files, number and size of other fields, allowed types, and request rate per user, returning 413 for oversized bodies and 415 for unsupported types.' },
    { level: 'intermediate', question: 'What are pre-signed URLs and why use them?', answer: 'Short-lived URLs signed by the server that authorize one upload or download of one object directly with storage, so large files bypass the API server and credentials never reach the browser.' },
    { level: 'advanced', question: 'How should uploaded files be stored and served safely?', answer: 'Under server-generated names outside the web root or in object storage, served with Content-Disposition: attachment, the validated content type and X-Content-Type-Options: nosniff, ideally from a separate domain.' },
    { level: 'scenario', question: 'Users report the API runs out of memory during video uploads. How do you redesign it?', answer: 'Stop buffering bodies in memory: stream to disk or storage with limits, or better issue pre-signed URLs so clients upload directly to object storage, then confirm the object with a callback.' },
    { level: 'production', question: 'How do you upload a file from Angular?', answer: 'Build a FormData, append the File from an input element, and post it with HttpClient without setting Content-Type, so the browser adds the multipart boundary; reportProgress with observe events shows progress.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Multer', task: 'Accept a single avatar with Multer, limits and a 413 error handler.', expected: 'Oversized files return 413.' },
    { level: 'intermediate', title: 'Validate', task: 'Add magic-byte checks for PNG, JPEG and PDF uploads with tests.', expected: 'Renamed files are rejected.' },
    { level: 'advanced', title: 'Presign', task: 'Issue HMAC-signed upload URLs that expire after five minutes.', expected: 'Tampered and expired URLs fail.' },
  ],
  quiz: [
    { question: 'Which status means the body is too large?', options: ['400', '413', '415'], answer: 1, explanation: '413 Content Too Large signals an oversized body.' },
    { question: 'What identifies a PNG reliably?', options: ['The .png extension', 'Its first bytes', 'The Content-Type header'], answer: 1, explanation: 'Magic bytes come from the content itself.' },
    { question: 'What does a pre-signed URL allow?', options: ['Unlimited uploads', 'One time-limited action on one object', 'Database access'], answer: 1, explanation: 'It authorizes a specific object and expires.' },
  ],
  diagrams: [],
};
