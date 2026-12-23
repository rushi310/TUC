import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'nodejs',
  topicId: 'buffers',
  title: 'Buffers',
  level: 'intermediate',
  minutes: 14,
  summary: 'Buffers in Node.js: what binary data is, creating buffers from strings, arrays and sizes, encodings such as utf8, hex and base64, slicing and copying, comparing and concatenating, and the relationship between Buffer and Uint8Array.',

  definition: [
    'A Buffer is a fixed-length sequence of bytes, a Node subclass of `Uint8Array`, used for binary data such as file contents, network packets, images and cryptographic output.',
  ],
  why: [
    'Files, sockets and crypto APIs produce bytes, not strings; handling encodings and byte lengths correctly avoids corrupted text and security bugs.',
  ],
  internals: [
    'Create with `Buffer.from(string, encoding)`, `Buffer.from(array)`, `Buffer.alloc(size)` (zero-filled) or `Buffer.allocUnsafe(size)` (uninitialised, faster).',
    '`buf.toString(encoding)` converts back; common encodings are `utf8`, `hex`, `base64`, `base64url` and `latin1`.',
    '`Buffer.byteLength(str)` differs from `str.length` for non-ASCII characters.',
    '`subarray` (and the older `slice`) shares memory with the original; `Buffer.from(buf)` copies.',
    '`Buffer.concat`, `buf.equals`, `Buffer.compare` and `crypto.timingSafeEqual` combine and compare buffers.',
  ],
  syntax: [
    {
      title: 'Buffer from a string',
      level: 'beginner',
      language: 'javascript',
      code: `const buf = Buffer.from('Asha', 'utf8');
console.log(buf, buf.toString('hex'));`,
    },
  ],
  examples: [
    {
      title: 'Creating and encoding buffers',
      level: 'beginner',
      language: 'javascript',
      filename: 'encodings.js',
      code: `const buf = Buffer.from('Hi Asha', 'utf8');
console.log(buf);
console.log('length:', buf.length);
console.log('hex:', buf.toString('hex'));
console.log('base64:', buf.toString('base64'));
console.log('back:', Buffer.from('SGkgQXNoYQ==', 'base64').toString('utf8'));

const zeroed = Buffer.alloc(4);
zeroed.writeUInt16BE(500, 0);
console.log('alloc + write:', zeroed);
console.log('is Uint8Array:', buf instanceof Uint8Array);`,
      output: `<Buffer 48 69 20 41 73 68 61>
length: 7
hex: 48692041736861
base64: SGkgQXNoYQ==
back: Hi Asha
alloc + write: <Buffer 01 f4 00 00>
is Uint8Array: true`,
      runnable: true,
      steps: [
        'Each character of this ASCII text is one byte, shown in hexadecimal.',
        'The same bytes can be shown as hex or base64 and decoded back.',
        '`writeUInt16BE` writes 500 (0x01F4) as two big-endian bytes.',
      ],
    },
    {
      title: 'Byte length and multi-byte characters',
      level: 'intermediate',
      language: 'javascript',
      filename: 'bytes.js',
      code: `const name = 'Zoë 🎓';
console.log('string length:', name.length);
console.log('byte length:', Buffer.byteLength(name, 'utf8'));

const bytes = Buffer.from(name);
const firstHalf = bytes.subarray(0, 7);
const secondHalf = bytes.subarray(7);
console.log('naive decode intact:', firstHalf.toString() + secondHalf.toString() === name);

const decoder = new TextDecoder('utf-8');
const safe = decoder.decode(firstHalf, { stream: true }) + decoder.decode(secondHalf);
console.log('stream decode:', safe);

const shared = bytes.subarray(0, 1);
shared[0] = 0x59; // 'Y'
console.log('subarray shares memory:', bytes.toString().startsWith('Yoë'));`,
      output: `string length: 6
byte length: 9
naive decode intact: false
stream decode: Zoë 🎓
subarray shares memory: true`,
      runnable: true,
      steps: [
        '`ë` takes 2 bytes and the emoji 4, so bytes exceed characters (the emoji also counts as 2 in `length`).',
        'Splitting a buffer in the middle of a character corrupts naive decoding (replacement characters appear).',
        'A streaming `TextDecoder` keeps partial characters until the next chunk arrives.',
      ],
    },
    {
      title: 'Checking file signatures and comparing secrets',
      level: 'advanced',
      language: 'javascript',
      filename: 'magic.js',
      code: `const crypto = require('node:crypto');

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function isPng(buf) {
  return buf.length >= 8 && buf.subarray(0, 8).equals(PNG_SIGNATURE);
}

const fakePng = Buffer.concat([Buffer.from('<?php echo 1; ?>')]);
const realPngHeader = Buffer.concat([PNG_SIGNATURE, Buffer.alloc(16)]);
console.log('fake is png:', isPng(fakePng));
console.log('real is png:', isPng(realPngHeader));

function safeEqual(a, b) {
  const ha = crypto.createHash('sha256').update(a).digest();
  const hb = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(ha, hb);       // equal-length buffers, constant time
}
console.log('token match:', safeEqual('abc123', 'abc123'), safeEqual('abc123', 'abc124'));`,
      output: `fake is png: false
real is png: true
token match: true false`,
      runnable: true,
      steps: [
        'File extensions and Content-Type headers can lie; the first bytes reveal the real format.',
        '`equals` compares buffer contents byte by byte.',
        '`timingSafeEqual` needs equal lengths, so both values are hashed first; this avoids leaking how many characters matched.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Buffer.allocUnsafe(1024) sent to a client without filling it', note: 'May leak old memory contents.' },
    { code: 'if (body.length > 1_000_000) reject() on a string', note: 'Counts UTF-16 units, not bytes; use Buffer.byteLength.' },
  ],
  realWorld: [
    'An upload endpoint checks the first bytes of a file (its "magic number") to confirm it is really a PNG before saving it.',
  ],
  mistakes: [
    { mistake: 'Concatenating chunk.toString() for each data chunk.', fix: 'Multi-byte characters break; collect buffers and decode once.' },
    { mistake: 'Assuming subarray copies data.', fix: 'It shares memory; use Buffer.from to copy.' },
  ],
  bestPractices: [
    'Use `Buffer.alloc` unless performance demands otherwise and you overwrite every byte.',
    'Decode multi-byte text with `TextDecoder` or `string_decoder` when chunks may split characters.',
    'Use `byteLength` for size limits.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a Buffer in Node.js?', answer: 'A fixed-size chunk of raw bytes, implemented as a subclass of `Uint8Array`, used to handle binary data from files, sockets, compression and cryptography.' },
    { level: 'beginner', question: 'How do you convert between strings and Buffers?', answer: '`Buffer.from(text, \'utf8\')` encodes a string into bytes and `buf.toString(\'utf8\')` decodes it; other encodings such as hex and base64 use the same methods.' },
    { level: 'intermediate', question: 'Why can `Buffer.byteLength(str)` differ from `str.length`?', answer: '`length` counts UTF-16 code units, while byte length counts encoded bytes; characters outside ASCII use 2 to 4 bytes in UTF-8, so size limits must use byte length.' },
    { level: 'intermediate', question: 'What is the difference between `Buffer.alloc` and `Buffer.allocUnsafe`?', answer: '`alloc` returns zero-filled memory, while `allocUnsafe` skips zeroing for speed and may contain old data, so it is safe only when every byte is overwritten before use.' },
    { level: 'advanced', question: 'Does `buf.subarray()` copy data?', answer: 'No, it returns a view over the same memory, so changes through one are visible in the other; use `Buffer.from(buf)` or `Buffer.copyBytesFrom` to copy.' },
    { level: 'scenario', question: 'Users report garbled names with accented letters after an upload handler change. What is the likely cause?', answer: 'Chunks are decoded to strings individually, splitting multi-byte characters across chunk boundaries; collect chunks and decode once, or use a streaming TextDecoder or string_decoder.' },
    { level: 'production', question: 'How would you verify that an uploaded file really is an image?', answer: 'Read the first bytes and compare them with known signatures such as the PNG or JPEG magic numbers, enforce byte size limits, and ideally re-encode the image with a trusted library instead of trusting extension or Content-Type.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Encode', task: 'Convert a name to hex and base64 and back.', expected: 'Round trips match.' },
    { level: 'intermediate', title: 'Bytes', task: 'Compare length and byteLength for five strings.', expected: 'Differences are explained.' },
    { level: 'advanced', title: 'Magic', task: 'Detect PNG and JPEG uploads by signature.', expected: 'Renamed text files are rejected.' },
  ],
  quiz: [
    { question: 'What does Buffer.alloc(4) contain?', options: ['Random bytes', 'Four zero bytes', 'Four spaces'], answer: 1, explanation: '`Buffer.alloc` zero-fills the memory, unlike `Buffer.allocUnsafe`, so it contains four zero bytes.' },
    { question: 'Does subarray copy memory?', options: ['Yes', 'No, it shares it', 'Only for strings'], answer: 1, explanation: '`subarray` returns a view on the same memory, so changing it also changes the original buffer.' },
    { question: 'What is byteLength of \'ë\' in UTF-8?', options: ['1', '2', '4'], answer: 1, explanation: 'Non-ASCII uses more bytes.' },
  ],
  diagrams: [],
};
