import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'rest-api',
  topicId: 'json',
  title: 'JSON',
  level: 'beginner',
  minutes: 14,
  summary: 'How JSON really behaves as an API format: naming and shape conventions, why dates travel as ISO 8601 strings, where JavaScript numbers lose precision and money should be sent as integers or strings, and the important difference between a null field and an absent field when updating resources.',

  definition: [
    'JSON (JavaScript Object Notation, RFC 8259) is a text format for structured data built from objects, arrays, strings, numbers, booleans and null, and it is the default representation for REST APIs.',
  ],
  why: [
    'Many production bugs come from JSON edge cases: dates shifted by time zones, 64-bit ids silently rounded in the browser, prices off by a cent, and PATCH requests that erase fields because null and missing were treated the same.',
  ],
  internals: [
    'Conventions: pick one key style (camelCase is common for JavaScript clients), use UTF-8, return objects rather than top-level arrays when metadata may be added, and keep field types stable.',
    'Dates: JSON has no date type; send ISO 8601 strings in UTC such as 2026-01-15T09:30:00.000Z. JSON.stringify calls Date.prototype.toJSON, and JSON.parse returns strings unless a reviver converts them.',
    'Numbers: JavaScript numbers are IEEE 754 doubles, exact only up to 2^53 - 1 (Number.MAX_SAFE_INTEGER). Larger ids must be sent as strings. NaN and Infinity become null, and BigInt throws a TypeError.',
    'Money: send integer minor units (1999 cents) or decimal strings, never floats, because 0.1 + 0.2 is not 0.3 in binary floating point.',
    'Null vs absent: JSON.stringify drops undefined properties. In JSON Merge Patch (RFC 7396), a null value deletes a field and an absent field leaves it unchanged, so the two must not be conflated.',
  ],
  syntax: [
    {
      title: 'JSON values',
      level: 'beginner',
      language: 'javascript',
      code: `const body = JSON.stringify({ name: 'Asha', age: 21, tags: ['node'], mentor: null, active: true })
const data = JSON.parse(body)
// types: string, number, boolean, null, array, object; no Date, undefined or functions
JSON.stringify({ when: new Date(0) })            // '{"when":"1970-01-01T00:00:00.000Z"}'`,
    },
  ],
  examples: [
    {
      title: 'What JSON.stringify keeps and drops',
      level: 'beginner',
      language: 'javascript',
      filename: 'stringify.js',
      code: `const note = {
  id: 7,
  title: 'JSON',
  archivedAt: null,
  draft: undefined,
  createdAt: new Date(Date.UTC(2026, 0, 15, 9, 30)),
  score: NaN,
};
const text = JSON.stringify(note);
console.log(text);
const back = JSON.parse(text);
console.log(typeof back.createdAt, 'draft' in back, back.archivedAt);
try {
  JSON.stringify({ views: 10n });
} catch (err) {
  console.log(err.name);
}`,
      output: `{"id":7,"title":"JSON","archivedAt":null,"createdAt":"2026-01-15T09:30:00.000Z","score":null}
string false null
TypeError`,
      runnable: true,
      steps: [
        'Run with `node stringify.js`; no packages are needed.',
        '`undefined` disappears, `null` survives, the Date becomes an ISO string via `toJSON`, and NaN becomes null.',
        'Parsing does not turn the string back into a Date, and BigInt values cannot be serialized without a custom replacer.',
      ],
    },
    {
      title: 'Large ids, money and date revivers',
      level: 'intermediate',
      language: 'javascript',
      filename: 'numbers.js',
      code: `const raw = '{"orderId":9007199254740993,"orderIdText":"9007199254740993","totalCents":1999,"paidAt":"2026-03-01T10:00:00Z"}';
const order = JSON.parse(raw, (key, value) => (key.endsWith('At') ? new Date(value) : value));

console.log(order.orderId);
console.log(order.orderIdText);
console.log((order.totalCents / 100).toFixed(2));
console.log(order.paidAt instanceof Date, order.paidAt.toISOString());
console.log(0.1 + 0.2);`,
      output: `9007199254740992
9007199254740993
19.99
true 2026-03-01T10:00:00.000Z
0.30000000000000004`,
      runnable: true,
      steps: [
        'Run with `node numbers.js`; no packages are needed.',
        '9007199254740993 is above 2^53, so the numeric id is silently rounded, while the string id keeps every digit.',
        'Integer cents format exactly, the reviver turns keys ending in "At" into Date objects, and the last line shows why prices must not be floats.',
      ],
    },
    {
      title: 'Null versus absent in JSON Merge Patch',
      level: 'advanced',
      language: 'javascript',
      filename: 'merge-patch.js',
      code: `function mergePatch(target, patch) {
  if (patch === null || typeof patch !== 'object' || Array.isArray(patch)) return patch;
  const result = target && typeof target === 'object' && !Array.isArray(target) ? { ...target } : {};
  for (const [key, value] of Object.entries(patch)) {
    if (value === null) delete result[key];
    else result[key] = mergePatch(result[key], value);
  }
  return result;
}

const profile = { name: 'Asha', bio: 'Learner', links: { github: 'asha-dev', blog: 'asha.dev' }, tags: ['java', 'sql'] };
console.log(JSON.stringify(mergePatch(profile, { bio: null })));
console.log(JSON.stringify(mergePatch(profile, { links: { blog: null }, tags: ['angular'] })));
console.log(JSON.stringify(mergePatch(profile, {})));`,
      output: `{"name":"Asha","links":{"github":"asha-dev","blog":"asha.dev"},"tags":["java","sql"]}
{"name":"Asha","bio":"Learner","links":{"github":"asha-dev"},"tags":["angular"]}
{"name":"Asha","bio":"Learner","links":{"github":"asha-dev","blog":"asha.dev"},"tags":["java","sql"]}`,
      runnable: true,
      steps: [
        'Run with `node merge-patch.js`; the function follows the algorithm in RFC 7396.',
        '`null` removes a field, nested objects merge recursively, and arrays are replaced as a whole rather than merged.',
        'An empty patch changes nothing, which is why a client must not send every field with null for "not edited".',
      ],
    },
  ],
  lineByLine: [
    { code: '`JSON.parse(raw, reviver)`', note: 'The reviver sees every key and can convert values.' },
    { code: '`Number.MAX_SAFE_INTEGER`', note: '9007199254740991 is the largest exactly representable integer.' },
    { code: '`if (value === null) delete result[key]`', note: 'Merge Patch treats null as removal.' },
  ],
  realWorld: [
    'TUC\'s API sends timestamps as UTC ISO strings, MongoDB ObjectIds as strings, and quiz scores as integers, so the Angular client never parses ambiguous values.',
  ],
  mistakes: [
    { mistake: 'Sending dates in local time without an offset.', fix: 'Send UTC ISO 8601 strings with a Z suffix.' },
    { mistake: 'Sending 64-bit database ids as JSON numbers.', fix: 'Serialize them as strings.' },
    { mistake: 'Storing prices as floating point numbers.', fix: 'Use integer minor units or decimal strings.' },
  ],
  bestPractices: [
    'Send dates as UTC ISO 8601 strings.',
    'Send large ids and money as strings or integer minor units.',
    'Treat null and absent fields differently in updates.',
  ],
  interview: [
    { level: 'beginner', question: 'What data types does JSON support?', answer: 'Objects, arrays, strings, numbers, the literals true and false, and null; there is no date, binary, undefined or integer type, so those need conventions.' },
    { level: 'beginner', question: 'How should an API represent dates in JSON?', answer: 'As ISO 8601 strings, normally in UTC with a Z suffix, because JSON has no date type and local times without offsets are ambiguous across time zones.' },
    { level: 'intermediate', question: 'Why might a 64-bit id from a Java backend arrive wrong in an Angular app?', answer: 'Java longs exceed 2^53, but JavaScript parses JSON numbers as doubles, so large values round silently; the backend should serialize such ids as strings.' },
    { level: 'intermediate', question: 'How should money be sent in JSON?', answer: 'As integer minor units such as cents together with a currency code, or as a decimal string, never as a binary float that cannot represent values like 0.1 exactly.' },
    { level: 'advanced', question: 'What is the difference between null and an absent field in a PATCH body?', answer: 'Under JSON Merge Patch, an absent field means leave it unchanged and null means remove or clear it; treating both the same either erases data or makes clearing impossible.' },
    { level: 'scenario', question: 'A frontend shows created dates one day early for some users. How would you debug it?', answer: 'Check whether the API sends a date-only or local timestamp without offset, whether the client parses it as UTC, and format it with the user\'s time zone at display time.' },
    { level: 'production', question: 'What happens when JSON.stringify meets undefined, NaN, a Date and a BigInt?', answer: 'undefined properties are dropped, NaN becomes null, a Date becomes its ISO string through toJSON, and a BigInt throws a TypeError unless a replacer converts it.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Shapes', task: 'Write JSON examples for a user, a list response and an error using one key style.', expected: 'Keys are consistent camelCase.' },
    { level: 'intermediate', title: 'Revive', task: 'Write a reviver that converts ISO date fields and test it with three payloads.', expected: 'Dates become Date objects.' },
    { level: 'advanced', title: 'Patch', task: 'Implement an Express PATCH route that applies JSON Merge Patch to a stored profile.', expected: 'null removes, absent keeps.' },
  ],
  quiz: [
    { question: 'What does JSON.stringify do with undefined properties?', options: ['Writes null', 'Drops them', 'Throws'], answer: 1, explanation: 'Undefined values are omitted from objects.' },
    { question: 'Largest exactly safe integer in JavaScript?', options: ['2^31 - 1', '2^53 - 1', '2^64 - 1'], answer: 1, explanation: 'Number.MAX_SAFE_INTEGER is 2^53 - 1.' },
    { question: 'In JSON Merge Patch, null means?', options: ['Leave unchanged', 'Remove the field', 'Set to empty string'], answer: 1, explanation: 'RFC 7396 treats null as deletion.' },
  ],
  diagrams: [],
};
