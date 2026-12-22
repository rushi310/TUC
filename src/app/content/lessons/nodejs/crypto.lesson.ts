import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'nodejs',
  topicId: 'crypto',
  title: 'crypto',
  level: 'advanced',
  minutes: 16,
  summary: 'The Node.js crypto module: hashing with SHA-256, HMAC signatures, secure random values, password hashing with scrypt, symmetric encryption with AES-256-GCM, timing-safe comparison, and which jobs belong to libraries such as bcrypt or jose.',

  definition: [
    'The `crypto` module provides cryptographic primitives backed by OpenSSL: hashes, HMACs, random bytes, key derivation, ciphers, signatures and key generation.',
  ],
  why: [
    'Authentication, password storage, tokens, webhooks and data protection all depend on using the right primitive correctly; misuse is a common source of breaches.',
  ],
  internals: [
    'Hash (`createHash(\'sha256\')`) for integrity and fingerprints, not for passwords.',
    'HMAC (`createHmac`) proves a message came from someone with the shared key, for example webhook signatures.',
    '`randomBytes`, `randomUUID` and `randomInt` produce cryptographically secure randomness; `Math.random` does not.',
    'Passwords need slow, salted key derivation: `scrypt` (built in), or bcrypt/argon2 packages.',
    'AES-256-GCM encrypts and authenticates data; never reuse an IV with the same key.',
  ],
  syntax: [
    {
      title: 'SHA-256 hash',
      level: 'beginner',
      language: 'javascript',
      code: `const hash = crypto.createHash('sha256').update('hello').digest('hex');`,
    },
  ],
  examples: [
    {
      title: 'Hashes, HMACs and random values',
      level: 'beginner',
      language: 'javascript',
      filename: 'basics.js',
      code: `const crypto = require('node:crypto');

const sha = crypto.createHash('sha256').update('hello').digest('hex');
console.log('sha256(hello):', sha);
console.log('same input, same hash:', sha === crypto.createHash('sha256').update('hello').digest('hex'));

const mac = crypto.createHmac('sha256', 'shared-secret').update('{"orderId":7}').digest('hex');
console.log('hmac length:', mac.length);

const token = crypto.randomBytes(32).toString('base64url');
console.log('token length:', token.length);
console.log('two tokens differ:', token !== crypto.randomBytes(32).toString('base64url'));
console.log('random int in range:', [...Array(100)].every(() => { const n = crypto.randomInt(1, 7); return n >= 1 && n <= 6; }));`,
      output: `sha256(hello): 2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824
same input, same hash: true
hmac length: 64
token length: 43
two tokens differ: true
random int in range: true`,
      runnable: true,
      steps: [
        'A hash is deterministic: the same input always gives the same digest.',
        'An HMAC also depends on a secret key, so only key holders can produce it.',
        '32 random bytes encode to 43 base64url characters; `randomInt` upper bound is exclusive.',
      ],
    },
    {
      title: 'Password hashing with scrypt',
      level: 'intermediate',
      language: 'javascript',
      filename: 'passwords.js',
      code: `const crypto = require('node:crypto');
const { promisify } = require('node:util');
const scrypt = promisify(crypto.scrypt);

async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(password, salt, 64);
  return \`scrypt$\${salt.toString('base64')}$\${key.toString('base64')}\`;
}

async function verifyPassword(password, stored) {
  const [alg, saltB64, keyB64] = stored.split('$');
  if (alg !== 'scrypt') return false;
  const expected = Buffer.from(keyB64, 'base64');
  const actual = await scrypt(password, Buffer.from(saltB64, 'base64'), expected.length);
  return crypto.timingSafeEqual(actual, expected);
}

(async () => {
  const a = await hashPassword('Correct-Horse-42');
  const b = await hashPassword('Correct-Horse-42');
  console.log('format ok:', a.startsWith('scrypt$'));
  console.log('same password, different hashes:', a !== b);
  console.log('correct password:', await verifyPassword('Correct-Horse-42', a));
  console.log('wrong password:', await verifyPassword('correct-horse-42', a));
})();`,
      output: `format ok: true
same password, different hashes: true
correct password: true
wrong password: false`,
      runnable: true,
      steps: [
        'A random salt makes identical passwords produce different hashes, defeating precomputed tables.',
        '`scrypt` is deliberately slow and memory-hard, which makes brute force expensive.',
        'The stored string records the algorithm and salt so verification can repeat the computation.',
      ],
    },
    {
      title: 'Authenticated encryption with AES-256-GCM',
      level: 'advanced',
      language: 'javascript',
      filename: 'encrypt.js',
      code: `const crypto = require('node:crypto');

const key = crypto.randomBytes(32);     // in production: from a key manager, not generated per run

function encrypt(plaintext) {
  const iv = crypto.randomBytes(12);    // unique per message
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const data = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), data]).toString('base64');
}

function decrypt(payload) {
  const raw = Buffer.from(payload, 'base64');
  const iv = raw.subarray(0, 12), tag = raw.subarray(12, 28), data = raw.subarray(28);
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
}

const secret = encrypt('Aadhaar: XXXX-XXXX-1234');
console.log('round trip:', decrypt(secret));
console.log('same text encrypts differently:', secret !== encrypt('Aadhaar: XXXX-XXXX-1234'));

const tampered = Buffer.from(secret, 'base64');
tampered[tampered.length - 1] ^= 1;
try { decrypt(tampered.toString('base64')); }
catch (err) { console.log('tampering detected:', err.message); }`,
      output: `round trip: Aadhaar: XXXX-XXXX-1234
same text encrypts differently: true
tampering detected: Unsupported state or unable to authenticate data`,
      runnable: true,
      steps: [
        'GCM produces an authentication tag; decryption fails if the ciphertext or tag was changed.',
        'A fresh random IV per message makes identical plaintexts encrypt differently.',
        'Key management (storage, rotation) is the hard part; use a KMS in production.',
      ],
    },
  ],
  lineByLine: [
    { code: 'crypto.createHash(\'md5\').update(password)', note: 'Fast unsalted hashes are cracked in seconds; use scrypt, bcrypt or argon2.' },
    { code: 'if (req.headers[\'x-signature\'] === expected)', note: 'String comparison leaks timing; use timingSafeEqual.' },
  ],
  realWorld: [
    'The platform stores password hashes with scrypt, signs webhook payloads with HMAC-SHA256, and generates refresh tokens with randomBytes, storing only their hash.',
  ],
  mistakes: [
    { mistake: 'Using Math.random for tokens.', fix: 'It is predictable; use randomBytes.' },
    { mistake: 'Reusing the same IV with GCM.', fix: 'Generate a new IV per encryption.' },
  ],
  bestPractices: [
    'Never invent your own crypto; use vetted primitives and libraries.',
    'Compare secrets with `timingSafeEqual`.',
    'Store only hashes of tokens and passwords.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between hashing and encryption?', answer: 'Hashing is a one-way function producing a fixed-size digest that cannot be reversed; encryption is reversible with a key, so it protects confidentiality of data you need to read again.' },
    { level: 'beginner', question: 'Why should SHA-256 not be used directly for passwords?', answer: 'It is designed to be fast, so attackers can test billions of guesses per second; password hashing needs a slow, salted, memory-hard function like scrypt, bcrypt or argon2.' },
    { level: 'intermediate', question: 'What is an HMAC used for?', answer: 'To verify integrity and authenticity of a message with a shared secret, for example validating webhook payloads or signing cookies, because only key holders can compute the correct tag.' },
    { level: 'intermediate', question: 'Why use `crypto.timingSafeEqual` to compare secrets?', answer: 'Ordinary comparison stops at the first differing character, so response time leaks how much of a guess was correct; the timing-safe version always compares every byte.' },
    { level: 'advanced', question: 'Why is AES-GCM preferred over AES-CBC for new code?', answer: 'GCM is authenticated encryption: it detects tampering through its tag, whereas CBC alone provides only confidentiality and needs a separate MAC done correctly.' },
    { level: 'scenario', question: 'You need to verify webhooks from a payment provider. How do you implement it in Node?', answer: 'Read the raw request body, compute an HMAC-SHA256 with the shared secret, compare it with the signature header using timingSafeEqual, check a timestamp to block replays, and reject on any mismatch.' },
    { level: 'production', question: 'How would you store refresh tokens securely in the database?', answer: 'Generate them with randomBytes, send the raw token only to the client, store a SHA-256 hash with user, expiry and family id, rotate on each use and revoke the family if a used token is presented again.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Hash', task: 'Compute SHA-256 of a file using a stream.', expected: 'Matches sha256sum output.' },
    { level: 'intermediate', title: 'Passwords', task: 'Implement hashPassword and verifyPassword with scrypt.', expected: 'Wrong passwords fail.' },
    { level: 'advanced', title: 'Webhook', task: 'Verify an HMAC-signed webhook with a timestamp check.', expected: 'Altered payloads are rejected.' },
  ],
  quiz: [
    { question: 'Which is suitable for password storage?', options: ['sha256', 'md5', 'scrypt', 'base64'], answer: 2, explanation: 'It is slow and salted.' },
    { question: 'What does a GCM auth tag provide?', options: ['Compression', 'Tamper detection', 'Faster decryption'], answer: 1, explanation: 'Authenticated encryption.' },
    { question: 'Which generates secure tokens?', options: ['Math.random', 'crypto.randomBytes', 'Date.now'], answer: 1, explanation: 'Cryptographically secure.' },
  ],
  diagrams: [],
};
