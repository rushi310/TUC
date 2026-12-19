import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'javascript',
  topicId: 'template-literals',
  title: 'Template Literals',
  level: 'beginner',
  minutes: 20,
  summary: 'Strings with embedded values and several lines, and tagged templates that can process text safely.',

  definition: [
    'A template literal is a string between backticks. With `${…}` you insert the value of any expression.',
    'A tagged template puts a function name in front of the backticks. The function receives the text parts and the values separately and decides what to make of them.',
  ],
  why: [
    'Joining with `+` is hard to read and easily loses spaces.',
    'Multi-line text needs no special characters. Tagged templates can protect against injection, because they know which parts come from you and which from outside.',
  ],
  internals: [
    'Each `${…}` is evaluated and converted to a string. `null` becomes "null", and an object becomes "[object Object]". A symbol causes an error.',
    'Line breaks and spaces in the source are part of the string, including the indentation.',
    'A tag function receives an array of the fixed text parts, followed by the values. There is always one more text part than values.',
    'The array of text parts has a property `raw` with the text as written, without processing `\\n` and similar. `String.raw` uses it.',
    'For the same place in the code, a tag function always receives the same array object. Libraries use this for caching.',
  ],
  syntax: [
    {
      title: 'Writing templates',
      level: 'beginner',
      language: 'javascript',
      code: `const name = 'Asha';
const count = 3;

\`Hello, \${name}!\`;
\`Total: \${count * 250}\`;                          // any expression
\`\${count} \${count === 1 ? 'lesson' : 'lessons'}\`;

\`First line
Second line\`;                                     // a real line break

\`A backtick: \\\` and a dollar sign: \\\${\`;          // escaped
String.raw\`C:\\new\\test\`;                          // backslashes stay as they are

tag\`Hello \${name}\`;                              // calls tag(['Hello ', ''], name)
function tag(parts, ...values) { return parts.raw.join('|') + values.join(); }`,
    },
  ],
  examples: [
    {
      title: 'Inserting values',
      level: 'beginner',
      language: 'javascript',
      filename: 'receipt.js',
      code: `const customer = { name: 'Asha', city: 'Pune' };
const items = [['Pen', 10], ['Book', 250]];
const total = items.reduce((sum, [, price]) => sum + price, 0);

console.log('Dear ' + customer.name + ' from ' + customer.city + ',');
console.log(\`Dear \${customer.name} from \${customer.city},\`);

const receipt = \`Receipt
\${items.map(([name, price]) => \`- \${name}: ₹\${price}\`).join('\\n')}
Total: ₹\${total.toFixed(2)}\`;
console.log(receipt);

console.log(\`\${customer} \${null} \${[1, 2]}\`);`,
      output: `Dear Asha from Pune,
Dear Asha from Pune,
Receipt
- Pen: ₹10
- Book: ₹250
Total: ₹260.00
[object Object] null 1,2`,
      runnable: true,
      steps: [
        'Both greetings are the same, but the second is easier to read.',
        'Inside `${…}` any expression is allowed, even another template.',
        'The line breaks in the receipt are those in the source.',
        'An object is not shown usefully. Insert single properties or use `JSON.stringify`.',
      ],
    },
    {
      title: 'Formatting numbers and dates',
      level: 'intermediate',
      language: 'javascript',
      filename: 'format.js',
      code: `const price = 1234567.5;
const date = new Date(Date.UTC(2026, 11, 25));

const money = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });
const day = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' });
const plural = new Intl.PluralRules('en');

console.log(\`Price: \${money.format(price)}\`);
console.log(\`Date: \${day.format(date)}\`);

const forms = { one: 'lesson', other: 'lessons' };
for (const n of [0, 1, 2]) console.log(\`\${n} \${forms[plural.select(n)]}\`);

const dedent = (text) => text.split('\\n').map((line) => line.trim()).filter(Boolean).join('\\n');
console.log(dedent(\`
    Indented in the code,
    but not in the output.
\`));`,
      output: `Price: ₹12,34,567.50
Date: 25 December 2026
0 lessons
1 lesson
2 lessons
Indented in the code,
but not in the output.`,
      runnable: true,
      steps: [
        'The template only inserts text. `Intl` takes care of formatting for a country.',
        'For India, digits are grouped in lakhs.',
        'The time zone is fixed, so that the result is the same on every computer.',
        '`Intl.PluralRules` chooses the right form, which is important for languages with several plurals.',
        '`dedent` removes the indentation that comes from the source code.',
      ],
    },
    {
      title: 'Tagged templates for safe HTML and SQL',
      level: 'advanced',
      language: 'javascript',
      filename: 'tagged.js',
      code: `const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (c) => ESCAPES[c]);

function html(parts, ...values) {
  return parts.reduce((result, part, i) => result + escapeHtml(values[i - 1]) + part);
}

const comment = '<img src=x onerror="alert(1)">';
console.log(html\`<p>\${comment}</p>\`);

// The idea behind safe SQL libraries: text and values stay separate
function sql(parts, ...values) {
  return { text: parts.reduce((query, part, i) => query + '$' + i + part), values };
}
const email = "' OR 1=1 --";
console.log(sql\`SELECT * FROM users WHERE email = \${email} AND active = \${true}\`);

const show = (parts, ...values) => \`\${parts.length} parts, \${values.length} values, raw: \${parts.raw[0]}\`;
console.log(show\`a\\nb\${1}\`);
console.log(String.raw\`C:\\new\\test\`);`,
      output: `<p>&lt;img src=x onerror=&quot;alert(1)&quot;&gt;</p>
{
  text: 'SELECT * FROM users WHERE email = $1 AND active = $2',
  values: [ "' OR 1=1 --", true ]
}
2 parts, 1 values, raw: a\\nb
C:\\new\\test`,
      runnable: true,
      steps: [
        '`html` receives the fixed parts and the values separately. It escapes only the values.',
        'The dangerous comment becomes harmless text.',
        '`sql` does not build a finished query. It creates placeholders and passes the values on separately, so they can never become part of the command.',
        'An ordinary template would have put the input directly into the SQL text. That is an injection hole.',
        'These functions show the principle. In projects use a proven library such as `lit` or `postgres`, because the rules for attributes, URLs and scripts differ.',
      ],
    },
  ],
  lineByLine: [
    { code: '`Hello, ${name}!`', note: 'Backticks, not normal quotes. In quotes, `${name}` would be printed literally.' },
    { code: 'function html(parts, ...values)', note: 'The signature of a tag function.' },
    { code: 'String.raw`C:\\new`', note: 'The built-in tag that does not process backslashes.' },
    { code: "query + '$' + i + part", note: 'Creates the placeholders $1, $2, as used by PostgreSQL.' },
  ],
  realWorld: [
    'styled-components and Lit are based on tagged templates, and `gql` marks GraphQL queries.',
    'Prisma and the library `postgres` use them for parameterised SQL.',
    'Angular templates are often written as a template literal in `template`, but the expressions inside use `{{ }}`, not `${}`.',
  ],
  mistakes: [
    { mistake: 'Using normal quotes with `${…}`.', fix: 'Nothing is inserted there. Use backticks.' },
    { mistake: 'Building SQL or HTML from user input with a simple template.', fix: 'Use parameters and escaping.' },
    { mistake: 'Inserting objects directly.', fix: 'Use single properties or `JSON.stringify`.' },
    { mistake: 'Overlooking extra spaces from indentation.', fix: 'Start in the first column, or use a dedent function.' },
    { mistake: 'Complicated logic inside `${…}`.', fix: 'Calculate it before in a variable with a name.' },
  ],
  bestPractices: [
    'Use templates instead of `+` as soon as a value is inserted.',
    'Use normal quotes for fixed text.',
    'Format numbers and dates with `Intl`.',
    'Keep expressions short.',
    'For texts in several languages, use a translation library with placeholders.',
  ],
  interview: [
    { level: 'beginner', question: 'What are template literals?', answer: 'They are strings in backticks. They can contain expressions in `${…}` and real line breaks. `Hello ${name}` is easier to read than joining with plus signs.' },
    { level: 'beginner', question: 'Which expressions can you use inside ${}?', answer: 'Any expression: variables, calculations, function calls, conditional operators and even other template literals. Statements such as `if` or `for` are not allowed. The result is converted to a string.' },
    { level: 'intermediate', question: 'What is a tagged template?', answer: 'A function is written directly in front of the template. It is called with an array of the fixed text parts and with the values as further arguments. It can return anything, not only a string. This is used for escaping HTML, for SQL parameters and for CSS in JavaScript.' },
    { level: 'intermediate', question: 'What does String.raw do?', answer: 'It is a built-in tag that returns the text without interpreting backslash sequences, so `\\n` remains a backslash and an n. It is useful for Windows paths, regular expressions and LaTeX. `${…}` is still evaluated.' },
    { level: 'advanced', question: 'Why can a tagged template prevent SQL injection when a normal template cannot?', answer: 'A normal template joins everything into one string, and the database can no longer tell command from data. A tag function receives both separately. It creates a query with placeholders and sends the values as parameters, so input is never parsed as SQL. The protection comes from the parameters. A tag that only joined strings would be just as unsafe.' },
    { level: 'scenario', question: 'A search page shows user input with innerHTML = `Results for ${query}`. What is wrong, and how do you fix it?', answer: 'This is cross-site scripting: a link with `<img src=x onerror=…>` in the query runs code in the visitor\'s session. Set the text with `textContent`, or let a framework such as Angular insert it, which escapes values. If HTML is really needed, clean it with DOMPurify. A Content Security Policy is an additional barrier. Search the code for other uses of `innerHTML`.' },
    { level: 'production', question: 'Why should you not build translated sentences by joining templates?', answer: 'Word order, plural forms and gender differ between languages, so fragments such as `${count} + " items found"` cannot be translated correctly. Give translators whole sentences with named placeholders, and use ICU messages or `Intl.PluralRules` for plurals. Format dates and numbers for the locale. Check with a long artificial language whether the layout copes with it.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Invitation', task: 'Create an invitation with name, date and place over several lines.', expected: 'Changing an object changes the whole text.' },
    { level: 'intermediate', title: 'Table as text', task: 'Print a list of products as an aligned table with formatted prices.', expected: 'All columns line up for names of different length.' },
    { level: 'advanced', title: 'Highlight tag', task: 'Write a tag that wraps all inserted values in `<mark>` and escapes them.', expected: 'Arrays are joined, and dangerous characters stay harmless.' },
  ],
  quiz: [
    { question: 'Which characters enclose a template literal?', options: ['Single quotes', 'Double quotes', 'Backticks', 'Brackets'], answer: 2, explanation: 'Only backticks allow ${} and line breaks.' },
    { question: 'What is `${[1, 2]}`?', options: ['"[1, 2]"', '"1,2"', '"[object Array]"', 'An error'], answer: 1, explanation: 'An array is converted to its items joined with commas.' },
    { question: 'How many text parts does tag`a${1}b${2}` receive?', options: ['1', '2', '3', '4'], answer: 2, explanation: 'There is always one more text part than values: "a", "b" and "".' },
  ],
  diagrams: [],
};
