import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'javascript',
  topicId: 'json',
  title: 'JSON',
  level: 'beginner',
  minutes: 30,
  summary: 'Turning data into text and back with stringify and parse, what gets lost on the way, and why parsed data must be checked.',

  definition: [
    'JSON (JavaScript Object Notation) is a text format for data. It looks like JavaScript objects, but it is only text and can be read by every programming language.',
    '`JSON.stringify()` turns a value into JSON text. `JSON.parse()` turns the text back into a value.',
  ],
  why: [
    'Networks and files transport text or bytes, not JavaScript objects. JSON is the common language between front end and back end.',
    'It is easy to read for people, and smaller and simpler than XML.',
  ],
  internals: [
    'JSON knows only six kinds of values: object, array, string, number, true or false, and null. Keys and strings need double quotes. Comments and trailing commas are forbidden.',
    '`stringify` leaves out properties with `undefined`, functions or symbols. In arrays they become `null`. `NaN` and `Infinity` also become `null`.',
    'If an object has a `toJSON()` method, its result is used. Dates have one, so they become text in ISO format. `parse` does not turn them back.',
    'Maps and Sets become `{}`. A `bigint` and circular references cause an error.',
    'A replacer can filter or change values while writing, and a reviver can do so while reading. The reviver works from the inside outwards.',
    'JSON has no limit for numbers, but JavaScript does. Integers beyond 2⁵³ lose digits when parsed.',
  ],
  syntax: [
    {
      title: 'stringify and parse',
      level: 'beginner',
      language: 'javascript',
      code: `const text = JSON.stringify({ name: 'Asha', tags: ['a', 'b'] });
// '{"name":"Asha","tags":["a","b"]}'

const value = JSON.parse(text);              // an object again

JSON.stringify(value, null, 2);              // indented for people
JSON.stringify(value, ['name']);             // only these keys
JSON.stringify(value, (key, v) => (key === 'secret' ? undefined : v));   // replacer
JSON.parse('{"d":"2026-12-25"}', (key, v) => (key === 'd' ? new Date(v) : v));   // reviver`,
    },
    {
      title: 'A valid JSON file',
      level: 'beginner',
      language: 'json',
      code: `{
  "title": "CSS Course",
  "price": 999,
  "published": true,
  "teacher": null,
  "tags": ["web", "design"],
  "address": { "city": "Pune" }
}`,
    },
  ],
  examples: [
    {
      title: 'There and back',
      level: 'beginner',
      language: 'javascript',
      filename: 'roundtrip.js',
      code: `const course = { title: 'CSS', price: 999, tags: ['web'] };

const text = JSON.stringify(course);
console.log(text);
console.log(typeof text);

const copy = JSON.parse(text);
console.log(copy.title, copy.tags[0], copy === course);

console.log(JSON.stringify(course, null, 2));

for (const broken of ["{'a': 1}", '{"a": 1,}', 'undefined']) {
  try {
    JSON.parse(broken);
  } catch (error) {
    console.log(error.name, 'for', broken);
  }
}`,
      output: `{"title":"CSS","price":999,"tags":["web"]}
string
CSS web false
{
  "title": "CSS",
  "price": 999,
  "tags": [
    "web"
  ]
}
SyntaxError for {'a': 1}
SyntaxError for {"a": 1,}
SyntaxError for undefined`,
      runnable: true,
      steps: [
        'The object becomes one line of text.',
        'After parsing you have a new object with the same content.',
        'The third argument, 2, sets the indentation.',
        'Single quotes, a comma at the end and the word `undefined` are not valid JSON.',
        'Always protect `JSON.parse` with `try` if the text comes from outside.',
      ],
    },
    {
      title: 'What gets lost',
      level: 'intermediate',
      language: 'javascript',
      filename: 'lost.js',
      code: `const data = {
  nothing: undefined,
  method() {},
  list: [undefined, 1],
  notANumber: NaN,
  map: new Map([['a', 1]]),
  date: new Date(0),
};
const text = JSON.stringify(data);
console.log(text);
console.log(typeof JSON.parse(text).date);

const order = { id: 10n, total: 5 };
try {
  JSON.stringify(order);
} catch (error) {
  console.log(error.message);
}
console.log(JSON.stringify(order, (key, value) => (typeof value === 'bigint' ? value.toString() : value)));

console.log(JSON.parse('{"id": 9007199254740993}').id);

class Price {
  constructor(amount) { this.amount = amount; }
  toJSON() { return this.amount.toFixed(2); }
}
console.log(JSON.stringify({ price: new Price(10) }));`,
      output: `{"list":[null,1],"notANumber":null,"map":{},"date":"1970-01-01T00:00:00.000Z"}
string
Do not know how to serialize a BigInt
{"id":"10","total":5}
9007199254740992
{"price":"10.00"}`,
      runnable: true,
      steps: [
        '`undefined` and the method disappear. In the array, `undefined` becomes `null`.',
        'The Map loses its content. Use `[...map]` or `Object.fromEntries(map)` first.',
        'The date is a string after parsing. You must convert it back yourself.',
        'A `bigint` causes an error. The replacer turns it into text.',
        'A large id loses its last digit while parsing. Send such ids as strings.',
        'With `toJSON`, a class decides how it is written.',
      ],
    },
    {
      title: 'Checking data from outside',
      level: 'advanced',
      language: 'javascript',
      filename: 'validate.js',
      code: `function parseSettings(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, error: 'not valid JSON' };
  }
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    return { ok: false, error: 'object expected' };
  }
  const { theme, fontSize } = data;
  if (theme !== 'light' && theme !== 'dark') return { ok: false, error: 'theme is invalid' };
  if (!Number.isInteger(fontSize) || fontSize < 10 || fontSize > 40) return { ok: false, error: 'fontSize is invalid' };
  return { ok: true, value: { theme, fontSize } };      // only known fields
}

for (const text of [
  '{"theme":"dark","fontSize":16,"isAdmin":true}',
  '{"theme":"dark","fontSize":"16"}',
  'null',
  '{theme:dark}',
]) console.log(parseSettings(text));

const evil = JSON.parse('{"__proto__": {"isAdmin": true}}');
console.log(Object.keys(evil), evil.isAdmin, {}.isAdmin);
const copied = Object.assign({}, evil);
console.log(copied.isAdmin, {}.isAdmin);`,
      output: `{ ok: true, value: { theme: 'dark', fontSize: 16 } }
{ ok: false, error: 'fontSize is invalid' }
{ ok: false, error: 'object expected' }
{ ok: false, error: 'not valid JSON' }
[ '__proto__' ] undefined undefined
true undefined`,
      runnable: true,
      steps: [
        'Valid JSON is not the same as valid data. First the form is checked, then the content.',
        'The extra field `isAdmin` is not taken over, because only known fields are copied.',
        '`null` is valid JSON, but not an object. Without the check, the next line would crash.',
        '`JSON.parse` creates `__proto__` as a normal own property, which is harmless at first.',
        '`Object.assign` then sets the prototype of the copy, and `isAdmin` suddenly appears there. Careless deep merging can even change all objects. This is called prototype pollution.',
        'In projects, use a schema library such as Zod for these checks.',
      ],
    },
  ],
  lineByLine: [
    { code: 'JSON.stringify(value, null, 2)', note: 'The second argument is the replacer, and the third the indentation.' },
    { code: 'toJSON()', note: 'Called automatically by `stringify`.' },
    { code: 'catch { … }', note: 'The error variable can be left out if you do not need it.' },
    { code: 'data === null', note: '`JSON.parse("null")` returns null without an error.' },
  ],
  realWorld: [
    'REST APIs exchange JSON with the header `Content-Type: application/json`.',
    'Configuration files such as `package.json` are JSON. `tsconfig.json` allows comments, which is an extension.',
    '`localStorage` stores only text, so objects are kept there as JSON.',
    'Logs are often written as one JSON object per line, so that tools can search them.',
  ],
  mistakes: [
    { mistake: 'Calling `JSON.parse` on an object that has already been parsed.', fix: 'It becomes "[object Object]" and fails. `response.json()` already returns an object.' },
    { mistake: 'Using JSON for deep copies.', fix: 'Use `structuredClone`, which keeps dates and Maps.' },
    { mistake: 'Trusting parsed data.', fix: 'Check structure and types.' },
    { mistake: 'Putting passwords or tokens into logs with `stringify`.', fix: 'Remove sensitive fields with a replacer or choose the fields.' },
    { mistake: 'Building JSON by joining strings.', fix: 'Quotes in the data break it. Always use `stringify`.' },
  ],
  bestPractices: [
    'Send dates as ISO 8601 text in UTC.',
    'Send large ids and amounts as strings or whole numbers.',
    'Use the same naming style for all fields.',
    'Describe the structure in a schema and share it.',
    'Limit the size of JSON you accept.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between JSON and a JavaScript object?', answer: 'JSON is text in a fixed format. An object is a value in memory. JSON needs double quotes around keys and allows only a few types, with no functions, `undefined` or comments. `JSON.parse` and `JSON.stringify` convert between them.' },
    { level: 'beginner', question: 'How do you print an object as readable JSON?', answer: 'Use `JSON.stringify(obj, null, 2)`. The third argument sets the indentation in spaces. The second one can filter or change values and is `null` if it is not needed.' },
    { level: 'intermediate', question: 'What happens to undefined, functions and dates in JSON.stringify?', answer: 'Properties with `undefined` or functions are left out, and inside arrays they become `null`. Dates become ISO strings through their `toJSON` method. `JSON.parse` does not turn them back into dates, so you need a reviver or a conversion.' },
    { level: 'intermediate', question: 'What are the replacer and the reviver for?', answer: 'The replacer of `stringify` is called for each property and can change, rename or leave out values, for example to remove secrets. It can also be a list of allowed keys. The reviver of `parse` does the same while reading, for example to create dates.' },
    { level: 'advanced', question: 'How do you handle circular references and very large JSON?', answer: '`stringify` throws a TypeError for circular references. Store ids instead of references, or use a replacer with a `WeakSet` for logs. Large JSON blocks the thread, as `parse` is synchronous and needs several times the memory. Use pages, a stream with one object per line, or parse in a worker.' },
    { level: 'scenario', question: 'response.json() reports "Unexpected token \'<\'". What has happened?', answer: 'The server sent HTML, not JSON: often an error page, a login page after a redirect, or the index page of the single-page app because the API path is wrong. Look at the status, the URL and the `Content-Type` in the Network panel. Check `response.ok` and the content type before parsing, and make sure the server returns JSON for API errors as well.' },
    { level: 'production', question: 'How do you change a JSON API without breaking existing clients?', answer: 'Only add optional fields and never change the meaning or type of existing ones. Clients must ignore unknown fields. For changes that break something, offer a new version or a new field next to the old one, announce the end of the old one and measure its use. Describe the contract with OpenAPI or JSON Schema, and check in CI whether a change is compatible. Treat a change from number to string, or from required to missing, as breaking.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Save a list', task: 'Turn a list of tasks into JSON and back, and print it indented.', expected: 'The list is the same after the round trip.' },
    { level: 'intermediate', title: 'Dates', task: 'Write a reviver that turns ISO date strings back into `Date` objects.', expected: 'A normal text such as "2026" is not converted.' },
    { level: 'advanced', title: 'Safe log', task: 'Write `toLog(value)` that hides passwords and tokens at all levels and copes with circular references.', expected: 'It never throws an error, not even for a bigint.' },
  ],
  quiz: [
    { question: 'Which is valid JSON?', options: ["{'a': 1}", '{a: 1}', '{"a": 1}', '{"a": 1,}'], answer: 2, explanation: 'Keys need double quotes, and trailing commas are not allowed.' },
    { question: 'What is JSON.stringify({ a: undefined, b: null })?', options: ['{"a":undefined,"b":null}', '{"b":null}', '{"a":null,"b":null}', '{}'], answer: 1, explanation: 'undefined is left out, and null is a valid JSON value.' },
    { question: 'What type does a date have after stringify and parse?', options: ['Date', 'number', 'string', 'object'], answer: 2, explanation: 'Dates are written as ISO text, and parse leaves them as text.' },
  ],
  diagrams: [],
};
