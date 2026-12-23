import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'mongodb',
  topicId: 'bson',
  title: 'BSON',
  level: 'beginner',
  minutes: 12,
  summary: 'BSON, the binary format MongoDB 8.0 uses to store and transmit documents: how it differs from JSON, the extra types it adds (ObjectId, Date, Int32, Int64/Long, Double, Decimal128, Binary), why type choice matters for money and large numbers, and how Extended JSON represents these types as text.',

  definition: [
    'BSON (Binary JSON) is a binary-encoded serialisation of JSON-like documents that adds length prefixes for fast traversal and extra data types such as dates, 64-bit integers, high-precision decimals and binary data.',
  ],
  why: [
    'JSON only has strings, numbers, booleans, null, arrays and objects; storing a date as a string or money as a floating-point number causes wrong sorting, wrong comparisons and rounding errors that BSON types prevent.',
  ],
  internals: [
    'Each BSON element stores a type byte, the field name and the value; documents start with their total length, so parsers can skip fields without reading them.',
    'Common types: String, Int32, Int64 (Long), Double, Decimal128, Boolean, Date (milliseconds since epoch, UTC), ObjectId, Array, embedded Document, Binary, Null.',
    'JavaScript numbers are doubles; the Node.js driver stores whole numbers that fit in 32 bits as Int32 and other numbers as Double, unless you use `Long` or `Decimal128` from the `bson` package.',
    'Use Decimal128 (or integer minor units such as paise or cents) for money; `0.1 + 0.2` is not `0.3` in binary floating point.',
    'Dates should be BSON Date, not strings, so range queries and sorting work chronologically and timezone handling stays in UTC.',
    'Extended JSON (EJSON) writes BSON types as text: `{ "$oid": "..." }`, `{ "$date": "..." }`, `{ "$numberDecimal": "19.99" }`; mongoexport and Compass use it.',
  ],
  syntax: [
    {
      title: 'BSON types in mongosh',
      level: 'beginner',
      language: 'javascript',
      code: `ObjectId('665f1c2e8a1b2c3d4e5f6789')
ISODate('2026-07-01T00:00:00Z')
NumberInt(42)            // 32-bit integer
NumberLong('9007199254740993')
NumberDecimal('19.99')   // Decimal128, exact
BinData(0, 'aGVsbG8=')`,
    },
  ],
  examples: [
    {
      title: 'What plain JSON loses',
      level: 'beginner',
      language: 'javascript',
      filename: 'json-loss.js',
      code: `const original = {
  createdAt: new Date('2026-03-01T09:00:00Z'),
  bigCounter: 9007199254740993n,          // a value that needs 64 bits
  price: 0.1 + 0.2,
};
const json = JSON.stringify({ ...original, bigCounter: Number(original.bigCounter) });
const back = JSON.parse(json);
console.log('createdAt type after JSON:', typeof back.createdAt);
console.log('bigCounter after JSON:', back.bigCounter);
console.log('price stored as double:', back.price);`,
      output: `createdAt type after JSON: string
bigCounter after JSON: 9007199254740992
price stored as double: 0.30000000000000004`,
      runnable: true,
      steps: [
        'The Date becomes a string, so comparing it with another date compares text, not time.',
        '9007199254740993 cannot be represented as a double; JavaScript silently rounds it to 9007199254740992, which is why BSON has Int64.',
        'Floating-point addition produces 0.30000000000000004; money needs Decimal128 or whole numbers of paise.',
      ],
    },
    {
      title: 'Sorting dates stored as strings versus Date values',
      level: 'intermediate',
      language: 'javascript',
      filename: 'date-sort.js',
      code: `const asStrings = ['9/1/2026', '10/1/2026', '1/15/2026'];
console.log('string sort:', [...asStrings].sort());

const asDates = asStrings.map((s) => {
  const [m, d, y] = s.split('/').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
});
console.log('date sort:  ', asDates.sort((a, b) => a - b).map((d) => d.toISOString().slice(0, 10)));

const iso = ['2026-09-01', '2026-10-01', '2026-01-15'];
console.log('ISO string sort:', [...iso].sort());`,
      output: `string sort: [ '1/15/2026', '10/1/2026', '9/1/2026' ]
date sort:   [ '2026-01-15', '2026-09-01', '2026-10-01' ]
ISO string sort: [ '2026-01-15', '2026-09-01', '2026-10-01' ]`,
      runnable: true,
      steps: [
        'Month/day strings sort character by character, putting 1 October before 1 September; MongoDB sorts string fields the same way.',
        'BSON Dates are stored as numbers, so `sort({ createdAt: 1 })` and `$gte` ranges work chronologically.',
        'ISO strings happen to sort correctly, but they still cannot use date operators such as `$dateToString` or `$month`; store real Dates.',
      ],
    },
    {
      title: 'Money with Decimal128 and integer minor units',
      level: 'advanced',
      language: 'javascript',
      filename: 'money.js',
      code: `// Option 1: integer minor units (paise). Exact with plain numbers up to 2^53.
const pricesPaise = [1999, 2999, 4999];
const totalPaise = pricesPaise.reduce((a, b) => a + b, 0);
console.log('total (paise):', totalPaise, '->', (totalPaise / 100).toFixed(2));

// What happens with floating-point rupees
const pricesRupees = [19.99, 29.99, 49.99];
console.log('float total:', pricesRupees.reduce((a, b) => a + b, 0));

// Option 2: Decimal128 in MongoDB keeps the decimal value exactly as text in Extended JSON
const ejson = { price: { $numberDecimal: '19.99' } };
console.log('Extended JSON:', JSON.stringify(ejson));`,
      output: `total (paise): 9997 -> 99.97
float total: 99.97
Extended JSON: {"price":{"$numberDecimal":"19.99"}}`,
      runnable: true,
      steps: [
        'Summing paise as integers is exact; dividing by 100 only for display avoids accumulated rounding errors.',
        'This particular float sum happens to print 99.97, but other sums such as `0.1 + 0.2` do not, so code that relies on luck will eventually produce a wrong bill.',
        'With the Node.js driver, `Decimal128.fromString(\'19.99\')` from the `bson` package stores the exact decimal; Mongoose exposes it as `Schema.Types.Decimal128`.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Storing dates as strings', note: 'Wrong sorting and no date operators; use BSON Date.' },
    { code: 'Storing money as floating point', note: 'Rounding errors in totals; use Decimal128 or integer paise.' },
    { code: 'Mixing Int32, Double and String for the same field', note: 'Equality queries miss documents of the other type.' },
  ],
  realWorld: [
    'TUC stores `createdAt` and `completedAt` as BSON Dates and quiz scores as integers, so progress can be sorted by time and averaged correctly.',
  ],
  mistakes: [
    { mistake: 'Thinking BSON is just compressed JSON.', fix: 'It is a typed binary format with extra types, not compression.' },
    { mistake: 'Exporting with plain JSON and expecting types to survive.', fix: 'Use Extended JSON (mongoexport defaults to it).' },
  ],
  bestPractices: [
    'Store dates as Date and money as Decimal128 or integer minor units.',
    'Keep each field\'s type consistent across documents.',
    'Use Extended JSON when exporting data that must keep its types.',
  ],
  interview: [
    { level: 'beginner', question: 'What is BSON and why does MongoDB use it?', answer: 'BSON is a binary serialisation of JSON-like documents with length prefixes and extra types, letting MongoDB traverse documents quickly and store dates, 64-bit integers, decimals and binary data precisely.' },
    { level: 'beginner', question: 'Which types does BSON add that JSON does not have?', answer: 'ObjectId, Date, Int32, Int64, Decimal128, Binary data, Timestamp, regular expressions, MinKey and MaxKey, plus a distinction between integers and doubles.' },
    { level: 'intermediate', question: 'How should monetary values be stored in MongoDB?', answer: 'As Decimal128 or as integers in the smallest currency unit, never as floating-point doubles, because binary floating point cannot represent most decimal fractions exactly.' },
    { level: 'intermediate', question: 'Why store dates as BSON Date instead of strings?', answer: 'Dates sort and compare chronologically, support range queries and date aggregation operators, and are stored in UTC, whereas strings sort lexically and depend on their format.' },
    { level: 'advanced', question: 'What is Extended JSON?', answer: 'A text representation of BSON that keeps type information using keys like `$oid`, `$date` and `$numberDecimal`, used by mongoexport, Compass and drivers to round-trip data without losing types.' },
    { level: 'scenario', question: 'A report sorts payments by date and October appears before February. What is the likely cause?', answer: 'The dates were stored as strings in a non-ISO format, so they sort lexically; migrate the field to BSON Date values and sort on that.' },
    { level: 'production', question: 'Invoice totals are occasionally off by one paisa. How would you investigate and fix it?', answer: 'Check whether amounts are stored and summed as doubles; migrate to Decimal128 or integer paise, round only at display time and add tests for known problematic sums.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Types', task: 'Insert one document using six BSON types and inspect it in Compass.', expected: 'Types visible in the schema view.' },
    { level: 'intermediate', title: 'Dates', task: 'Convert a collection of string dates to Date with an update pipeline.', expected: 'Sorting works chronologically.' },
    { level: 'advanced', title: 'Money', task: 'Rewrite a fee calculation to use paise.', expected: 'Totals exact in tests.' },
  ],
  quiz: [
    { question: 'Which type suits money values?', options: ['Double', 'Decimal128', 'String'], answer: 1, explanation: 'Decimal128 stores exact decimals.' },
    { question: 'How is a BSON Date stored?', options: ['As a formatted string', 'As milliseconds since the Unix epoch in UTC', 'As separate fields'], answer: 1, explanation: 'Dates are 64-bit UTC milliseconds.' },
    { question: 'How does Extended JSON write an ObjectId?', options: ['"ObjectId"', '{ "$oid": "..." }', 'A number'], answer: 1, explanation: 'Extended JSON writes an ObjectId as `{ "$oid": "..." }` so that its BSON type survives as JSON.' },
  ],
  diagrams: [],
};
