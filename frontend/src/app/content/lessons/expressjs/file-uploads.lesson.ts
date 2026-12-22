import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'expressjs',
  topicId: 'file-uploads',
  title: 'File Uploads with Multer and Cloudinary',
  level: 'intermediate',
  minutes: 18,
  summary: 'Handling file uploads in Express 5: multipart/form-data, the Multer middleware with disk and memory storage, size and count limits, validating file types by content rather than name, safe random file names, storing files on Cloudinary or object storage instead of the server disk, and serving uploads safely.',

  definition: [
    'File upload handling is receiving files sent as multipart/form-data, enforcing limits and type checks, and storing them safely so they can be retrieved later without exposing the server to oversized, malicious or misleading files.',
  ],
  why: [
    'Uploads are a common attack surface: unrestricted sizes exhaust disk and memory, fake extensions smuggle HTML or scripts, and user-controlled file names enable path traversal.',
  ],
  internals: [
    'HTML forms and Angular\'s FormData send files as `multipart/form-data`; `express.json()` does not parse it, so use Multer: `upload.single(\'avatar\')` puts the file in `req.file`.',
    'Storage options: `diskStorage` writes to a folder, `memoryStorage` keeps a Buffer for forwarding to Cloudinary or S3.',
    'Always set `limits: { fileSize, files }`; Multer then raises `LIMIT_FILE_SIZE` errors for the error handler.',
    'Check the real content (magic bytes such as PNG `89 50 4E 47`) instead of trusting `originalname` or the client-sent `mimetype`.',
    'Generate random names (`crypto.randomUUID()` plus a known extension); never use the client\'s file name as a path.',
    'Production apps store uploads in object storage or Cloudinary, keep only the URL and public id in MongoDB, and serve files from a different domain or with `Content-Disposition: attachment`.',
  ],
  syntax: [
    {
      title: 'Multer with memory storage and Cloudinary (requires npm install multer cloudinary)',
      level: 'intermediate',
      language: 'javascript',
      code: `const multer = require('multer');
const { v2: cloudinary } = require('cloudinary');      // configured from CLOUDINARY_URL

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
});

app.post('/api/v1/me/avatar', requireAuth, upload.single('avatar'), async (req, res) => {
  if (!req.file) return res.status(422).json({ error: 'avatar file is required' });
  if (!isAllowedImage(req.file.buffer)) return res.status(415).json({ error: 'PNG, JPEG or WebP only' });
  const result = await new Promise((resolve, reject) => {
    cloudinary.uploader.upload_stream({ public_id: \`avatars/\${req.user.id}\`, overwrite: true },
      (err, r) => (err ? reject(err) : resolve(r))).end(req.file.buffer);
  });
  await User.updateOne({ _id: req.user.id }, { avatarUrl: result.secure_url });
  res.json({ avatarUrl: result.secure_url });
});`,
    },
  ],
  examples: [
    {
      title: 'Detecting file types by magic bytes',
      level: 'beginner',
      language: 'javascript',
      filename: 'magic-bytes.js',
      code: `const SIGNATURES = [
  { type: 'image/png', ext: 'png', bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] },
  { type: 'image/jpeg', ext: 'jpg', bytes: [0xff, 0xd8, 0xff] },
  { type: 'application/pdf', ext: 'pdf', bytes: [0x25, 0x50, 0x44, 0x46, 0x2d] },
];
function sniff(buffer) {
  for (const sig of SIGNATURES) if (sig.bytes.every((b, i) => buffer[i] === b)) return sig;
  // WebP: "RIFF" at 0 and "WEBP" at 8
  if (buffer.subarray(0, 4).toString('latin1') === 'RIFF' && buffer.subarray(8, 12).toString('latin1') === 'WEBP') return { type: 'image/webp', ext: 'webp' };
  return null;
}

const uploads = [
  { originalname: 'avatar.png', mimetype: 'image/png', buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]) },
  { originalname: 'photo.jpeg', mimetype: 'image/jpeg', buffer: Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0x10]) },
  { originalname: 'pic.webp', mimetype: 'image/webp', buffer: Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBPVP8 ')]) },
  { originalname: 'cute-cat.png', mimetype: 'image/png', buffer: Buffer.from('<script>alert(document.cookie)</script>') },
  { originalname: 'resume.pdf', mimetype: 'application/pdf', buffer: Buffer.from('%PDF-1.7\\n') },
];
const ALLOWED = new Set(['image/png', 'image/jpeg', 'image/webp']);
for (const f of uploads) {
  const real = sniff(f.buffer);
  const verdict = real && ALLOWED.has(real.type) ? \`accept as .\${real.ext}\` : 'reject';
  console.log(\`\${f.originalname.padEnd(13)} claims \${f.mimetype.padEnd(16)} real \${(real?.type ?? 'unknown').padEnd(16)} -> \${verdict}\`);
}`,
      output: `avatar.png    claims image/png        real image/png        -> accept as .png
photo.jpeg    claims image/jpeg       real image/jpeg       -> accept as .jpg
pic.webp      claims image/webp       real image/webp       -> accept as .webp
cute-cat.png  claims image/png        real unknown          -> reject
resume.pdf    claims application/pdf  real application/pdf  -> reject`,
      runnable: true,
      steps: [
        'The file name and the mimetype both come from the client, so cute-cat.png can claim to be an image while containing a script.',
        'Checking the first bytes reveals the real format; the extension saved on disk comes from the detected type.',
        'The PDF is a genuine PDF but is not allowed on an avatar route, so it is rejected by the allowlist.',
        'Libraries such as `file-type` implement hundreds of signatures; use one in production.',
      ],
    },
    {
      title: 'A raw upload endpoint with limits and safe names',
      level: 'intermediate',
      language: 'javascript',
      filename: 'raw-upload.js',
      code: `const express = require('express');
const { randomUUID } = require('node:crypto');
const { mkdtempSync, writeFileSync, readdirSync, rmSync } = require('node:fs');
const { join } = require('node:path');
const { tmpdir } = require('node:os');

const uploadDir = mkdtempSync(join(tmpdir(), 'tuc-uploads-'));
const isPng = (b) => b.length >= 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));

const app = express();
app.put('/avatars', express.raw({ type: 'image/*', limit: '1kb' }), (req, res) => {
  if (!Buffer.isBuffer(req.body) || req.body.length === 0) return res.status(422).json({ error: 'image body required' });
  if (!isPng(req.body)) return res.status(415).json({ error: 'PNG only' });
  const name = \`\${randomUUID()}.png\`;                     // never derived from client input
  writeFileSync(join(uploadDir, name), req.body);
  res.status(201).json({ stored: 'uuid.png', bytes: req.body.length });
});
app.use((err, req, res, next) => {
  res.status(err.status ?? 500).json({ error: err.type === 'entity.too.large' ? 'file too large (max 1kb)' : 'upload failed' });
});

const server = app.listen(0, '127.0.0.1', async () => {
  const url = \`http://127.0.0.1:\${server.address().port}/avatars\`;
  const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(100)]);
  const send = async (label, body, headers) => {
    const res = await fetch(url, { method: 'PUT', headers: { 'Content-Type': 'image/png', ...headers }, body });
    console.log(label, res.status, await res.text());
  };
  await send('valid png', png);
  await send('fake png', Buffer.from('<html>not an image</html>'));
  await send('too large', Buffer.concat([png, Buffer.alloc(2000)]));
  await send('path traversal name ignored', png, { 'X-File-Name': '../../server.js' });
  console.log('files on disk:', readdirSync(uploadDir).length, 'all uuid names:', readdirSync(uploadDir).every((f) => /^[0-9a-f-]{36}\\.png$/.test(f)));
  rmSync(uploadDir, { recursive: true });
  server.close();
});`,
      output: `valid png 201 {"stored":"uuid.png","bytes":108}
fake png 415 {"error":"PNG only"}
too large 413 {"error":"file too large (max 1kb)"}
path traversal name ignored 201 {"stored":"uuid.png","bytes":108}
files on disk: 2 all uuid names: true`,
      runnable: true,
      steps: [
        'This example streams a single raw file to keep it dependency-free; multipart forms with several fields need Multer or Busboy.',
        'The size limit is enforced while reading the body, so oversized uploads are rejected with 413 before being stored.',
        'Client-supplied names such as `../../server.js` are never used; only random UUID names reach the disk.',
      ],
    },
    {
      title: 'Serving uploaded files safely',
      level: 'advanced',
      language: 'javascript',
      filename: 'serve-uploads.js',
      code: `const express = require('express');
const { mkdtempSync, writeFileSync, rmSync } = require('node:fs');
const { join, basename } = require('node:path');
const { tmpdir } = require('node:os');

const dir = mkdtempSync(join(tmpdir(), 'tuc-files-'));
writeFileSync(join(dir, '7f3c.png'), Buffer.from([0x89, 0x50, 0x4e, 0x47]));
writeFileSync(join(dir, '9a1b.html'), '<script>steal()</script>');
const files = new Map([
  ['f1', { ownerId: 'u1', stored: '7f3c.png', downloadName: 'my photo.png' }],
  ['f2', { ownerId: 'u2', stored: '9a1b.html', downloadName: 'notes.html' }],
]);

const app = express();
app.use((req, res, next) => { req.user = { id: req.get('X-Demo-User') }; next(); });   // stand-in for requireAuth
app.get('/files/:id', (req, res) => {
  const file = files.get(req.params.id);
  if (!file || file.ownerId !== req.user.id) return res.status(404).json({ error: 'not found' });
  res.set('X-Content-Type-Options', 'nosniff');
  res.set('Content-Security-Policy', "default-src 'none'; sandbox");
  res.download(join(dir, basename(file.stored)), file.downloadName);
});

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}/files\`;
  for (const [user, id] of [['u1', 'f1'], ['u1', 'f2'], ['u2', 'f2']]) {
    const res = await fetch(\`\${base}/\${id}\`, { headers: { 'X-Demo-User': user } });
    await res.arrayBuffer();
    console.log(\`\${user} GET \${id}: \${res.status} type=\${res.headers.get('content-type')} disposition=\${res.headers.get('content-disposition')} csp=\${res.headers.get('content-security-policy')}\`);
  }
  rmSync(dir, { recursive: true });
  server.close();
});`,
      output: `u1 GET f1: 200 type=image/png disposition=attachment; filename="my photo.png" csp=default-src 'none'; sandbox
u1 GET f2: 404 type=application/json; charset=utf-8 disposition=null csp=null
u2 GET f2: 200 type=text/html; charset=utf-8 disposition=attachment; filename="notes.html" csp=default-src 'none'; sandbox`,
      runnable: true,
      steps: [
        '`res.download` sends `Content-Disposition: attachment`, so even an uploaded HTML file is downloaded instead of rendered on your domain.',
        'The sandbox CSP and nosniff are a second layer in case a browser renders the file anyway.',
        'Ownership is checked before the path is touched, and the stored name comes from the database record, never from the URL.',
      ],
    },
  ],
  lineByLine: [
    { code: 'multer({ dest: \'uploads/\' }) with no limits', note: 'Unlimited sizes and counts; always configure limits.' },
    { code: 'if (file.originalname.endsWith(\'.png\')) accept()', note: 'Names and mimetypes are client-controlled; check content.' },
    { code: 'app.use(\'/uploads\', express.static(\'uploads\')) for user files', note: 'Serves HTML or SVG uploads inline on your origin; use attachment or a separate domain.' },
  ],
  realWorld: [
    'TUC accepts profile pictures up to 2 MB as PNG, JPEG or WebP, verifies magic bytes, uploads them to Cloudinary with an `avatars/<userId>` public id, and saves the secure URL on the user document.',
  ],
  mistakes: [
    { mistake: 'Saving uploads on the app server\'s disk in a scaled deployment.', fix: 'Use object storage so every instance sees the files.' },
    { mistake: 'Keeping orphaned files when database writes fail.', fix: 'Upload, save the record, and clean up on failure.' },
  ],
  bestPractices: [
    'Limit size and count for every upload route.',
    'Verify content signatures and generate file names.',
    'Store uploads outside the app server.',
  ],
  interview: [
    { level: 'beginner', question: 'How does Express receive uploaded files?', answer: 'Browsers send files as multipart/form-data, which Express does not parse by default, so middleware such as Multer or Busboy parses the parts and exposes files through req.file or req.files and other fields through req.body.' },
    { level: 'beginner', question: 'What is the difference between Multer\'s disk and memory storage?', answer: 'Disk storage writes uploaded files to a configured folder and gives you a path, while memory storage keeps each file as a Buffer, which suits forwarding to Cloudinary or S3 but requires strict size limits to avoid exhausting memory.' },
    { level: 'intermediate', question: 'Why should you not trust the client-provided mimetype or extension?', answer: 'Both are chosen by the client and can be spoofed, so a script can be labelled as an image; checking magic bytes or decoding the content verifies the real type.' },
    { level: 'intermediate', question: 'How do you prevent path traversal in uploads?', answer: 'Generate server-side names such as UUIDs, never join client-provided names into paths, store the mapping in the database, and use basename or a fixed directory when reading files.' },
    { level: 'advanced', question: 'Why store uploads in Cloudinary or S3 rather than on the server?', answer: 'Object storage scales independently, works across multiple instances and redeployments, provides CDN delivery and transformations, and keeps untrusted content off the application server\'s filesystem.' },
    { level: 'scenario', question: 'Users report that large video uploads time out and crash the server. How do you redesign it?', answer: 'Stop proxying large files through Express: issue pre-signed upload URLs so clients upload directly to object storage, enforce size limits there, then notify the API with the object key and process asynchronously.' },
    { level: 'production', question: 'How do you safely let users download files they uploaded?', answer: 'Check ownership by record id, look up the stored path or key, send with Content-Disposition attachment and nosniff, or redirect to short-lived signed URLs from object storage.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Multer', task: 'Add an avatar endpoint with Multer memory storage, a 2 MB limit and a 413 handler.', expected: 'Oversized files rejected.' },
    { level: 'intermediate', title: 'Types', task: 'Validate PNG, JPEG and WebP by magic bytes.', expected: 'Disguised files rejected.' },
    { level: 'advanced', title: 'Storage', task: 'Upload avatars to Cloudinary and save the URL on the user.', expected: 'Avatar appears in Angular.' },
  ],
  quiz: [
    { question: 'Which content type do forms use for file uploads?', options: ['application/json', 'multipart/form-data', 'text/plain'], answer: 1, explanation: 'Multipart encoding carries files and fields.' },
    { question: 'How should the real file type be verified?', options: ['From the extension', 'From the content\'s magic bytes', 'From the client mimetype'], answer: 1, explanation: 'Content cannot be relabelled as easily.' },
    { question: 'What status fits a file over the size limit?', options: ['400', '413', '500'], answer: 1, explanation: '413 Content Too Large.' },
  ],
  diagrams: [],
};
