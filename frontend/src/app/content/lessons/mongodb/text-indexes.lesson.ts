import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'mongodb',
  topicId: 'text-indexes',
  title: 'Text Indexes',
  level: 'intermediate',
  minutes: 14,
  summary: 'Full-text search in MongoDB 8.0 with text indexes: creating a text index over several fields with weights, the $text operator with phrases and negation, sorting by textScore, tokenisation, stop words and stemming, the one-text-index-per-collection limit, and when to use Atlas Search instead.',

  definition: [
    'A text index tokenises string fields into stemmed words with language-specific stop words removed, so `$text: { $search: \'...\' }` can find documents containing words rather than exact strings.',
  ],
  why: [
    'Users type "streaming" and expect to find "streams"; regex on unindexed fields cannot do stemming or relevance ranking and scans every document, while a text index gives word-based search with scores.',
  ],
  internals: [
    '`createIndex({ title: \'text\', body: \'text\' }, { weights: { title: 10, body: 1 }, name: \'content_text\' })` — a collection can have only one text index, but it can cover several fields or all strings with `\'$**\'`.',
    '`find({ $text: { $search: \'node streams\' } })` matches documents containing either word (OR); `"\\"error handling\\""` requires the phrase; `-legacy` excludes a word.',
    '`{ score: { $meta: \'textScore\' } }` in the projection and the sort returns the most relevant documents first; weights multiply the contribution of each field.',
    'Text search is case-insensitive and diacritic-insensitive by default and uses English stemming unless `default_language` or a per-document `language` field says otherwise.',
    'Limits: no partial-word or fuzzy matching, at most one $text per query, no autocomplete, and a text query must use the text index.',
    'Atlas Search (Lucene-based, on Atlas clusters) adds fuzzy matching, autocomplete, facets, synonyms and highlighting through the `$search` aggregation stage.',
  ],
  syntax: [
    {
      title: 'Text index and $text',
      level: 'beginner',
      language: 'javascript',
      code: `db.courses.createIndex({ title: 'text', description: 'text' }, { weights: { title: 5 } })
db.courses.find({ $text: { $search: 'node express' } })          // any word
db.courses.find({ $text: { $search: '"rest api"' } })            // phrase
db.courses.find({ $text: { $search: 'node -deno' } })            // exclude a word
db.courses.find({ $text: { $search: 'node' } }, { score: { $meta: 'textScore' } })
  .sort({ score: { $meta: 'textScore' } })`,
    },
  ],
  examples: [
    {
      title: 'Creating a weighted text index and searching',
      level: 'beginner',
      language: 'javascript',
      filename: 'text.mongosh.js',
      code: `db.lessons.insertMany([
  { _id: 1, title: 'Node streams guide', body: 'Streams process data in chunks' },
  { _id: 2, title: 'Express routing', body: 'Routing maps URLs to handlers; streams are not covered' },
  { _id: 3, title: 'Legacy streaming API', body: 'Old stream interfaces' },
])
db.lessons.createIndex({ title: 'text', body: 'text' }, { weights: { title: 10, body: 1 }, name: 'lesson_text' })
db.lessons.find({ $text: { $search: 'streaming' } }, { _id: 1 }).sort({ _id: 1 })
db.lessons.find({ $text: { $search: 'stream -legacy' } }, { _id: 1 }).sort({ _id: 1 })
db.lessons.find({ $text: { $search: '"express routing"' } }, { _id: 1 })`,
      output: `lesson_text
[ { _id: 1 }, { _id: 2 }, { _id: 3 } ]
[ { _id: 1 }, { _id: 2 } ]
[ { _id: 2 } ]`,
      steps: [
        'Stemming reduces "streaming", "streams" and "stream" to the same root, so all three lessons match.',
        '`-legacy` removes lesson 3; the phrase wrapped in double quotes matches only lesson 2.',
        'The insertMany acknowledgement is omitted; only the index name and query results are shown.',
      ],
    },
    {
      title: 'A simplified inverted index with weights',
      level: 'intermediate',
      language: 'javascript',
      filename: 'inverted-index.js',
      code: `const STOP = new Set(['a', 'an', 'the', 'in', 'to', 'and', 'for', 'are', 'not', 'of']);
const stem = (w) => (w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w);
const tokens = (text) => text.toLowerCase().split(/[^a-z]+/).filter((w) => w && !STOP.has(w)).map(stem);

const docs = [
  { id: 1, title: 'Node streams guide', body: 'Streams process data in chunks' },
  { id: 2, title: 'Express routing', body: 'Routing maps URLs to handlers; streams are not covered' },
  { id: 3, title: 'MongoDB text search', body: 'Text indexes tokenize and stem words for search' },
];
const WEIGHTS = { title: 10, body: 1 };

const index = new Map();                       // term -> Map(docId -> weighted count)
for (const doc of docs) {
  for (const [field, weight] of Object.entries(WEIGHTS)) {
    for (const term of tokens(doc[field])) {
      if (!index.has(term)) index.set(term, new Map());
      const postings = index.get(term);
      postings.set(doc.id, (postings.get(doc.id) ?? 0) + weight);
    }
  }
}

function search(query) {
  const scores = new Map();
  for (const term of tokens(query)) {
    for (const [id, score] of index.get(term) ?? []) scores.set(id, (scores.get(id) ?? 0) + score);
  }
  return [...scores].map(([id, score]) => ({ id, score })).sort((a, b) => b.score - a.score);
}

for (const q of ['streams', 'text search', 'the']) console.log(q, '->', search(q));`,
      output: `streams -> [ { id: 1, score: 11 }, { id: 2, score: 1 } ]
text search -> [ { id: 3, score: 22 } ]
the -> []`,
      runnable: true,
      steps: [
        'Lesson 1 scores 11 because "stream" appears in its title (weight 10) and body (weight 1); lesson 2 only mentions it in the body.',
        'A query made only of stop words has no searchable terms, which is also how MongoDB behaves.',
        'MongoDB\'s real scoring and its Snowball stemmer are more sophisticated, but the structure — terms pointing to documents with weighted counts — is the same idea.',
      ],
    },
    {
      title: 'Relevance sorting, and why regex is not a substitute',
      level: 'advanced',
      language: 'javascript',
      filename: 'relevance.mongosh.js',
      code: `db.lessons.find(
  { $text: { $search: 'stream' } },
  { title: 1, score: { $meta: 'textScore' }, _id: 0 },
).sort({ score: { $meta: 'textScore' } }).toArray().map((d) => \`\${d.title} \${d.score.toFixed(2)}\`)
db.lessons.find({ title: { $regex: 'stream', $options: 'i' } }).explain('executionStats').executionStats.totalDocsExamined
db.lessons.createIndex({ summary: 'text' })`,
      output: `[ 'Node streams guide 6.88', 'Legacy streaming API 6.67', 'Express routing 0.58' ]
3
MongoServerError: An equivalent index already exists with a different name and options. ... (only one text index per collection)`,
      steps: [
        'Weighted title matches rank above body-only matches; the exact score values depend on MongoDB\'s formula and document lengths, so treat them as illustrative.',
        'An unanchored, case-insensitive regex examines every document (all 3 here), and it would miss "streaming" versus "streams" stem variations in other queries.',
        'A second text index is rejected; to search more fields, drop and recreate the single text index with all of them.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Using case-insensitive regex for search on large collections', note: 'Full scans and no ranking; use a text index or Atlas Search.' },
    { code: 'Creating a second text index', note: 'Rejected; extend the single text index.' },
    { code: 'Expecting partial words like "mong" to match', note: 'Text indexes match whole stemmed words; use Atlas Search autocomplete.' },
  ],
  realWorld: [
    'TUC\'s lesson search would index lesson titles with weight 10 and summaries with weight 2, so a query word in a title ranks above the same word in a summary.',
  ],
  mistakes: [
    { mistake: 'Forgetting to sort by textScore.', fix: 'Results come back in arbitrary order.' },
    { mistake: 'Searching for a phrase without escaped quotes.', fix: 'The words are ORed instead.' },
  ],
  bestPractices: [
    'Weight the most important fields higher.',
    'Sort by textScore for relevance.',
    'Move to Atlas Search when you need autocomplete or typo tolerance.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a text index?', answer: 'An index that tokenises string fields into stemmed, lowercase words without stop words, enabling $text queries that match words and rank documents by relevance.' },
    { level: 'beginner', question: 'How many text indexes can a collection have?', answer: 'Only one, but it can include several fields with different weights, or every string field using the wildcard `\'$**\'` specification.' },
    { level: 'intermediate', question: 'How do you search for an exact phrase or exclude a word with $text?', answer: 'Wrap the phrase in escaped double quotes inside the search string, and prefix a word with a minus sign to exclude documents containing it.' },
    { level: 'intermediate', question: 'How do you sort text search results by relevance?', answer: 'Project and sort on `{ $meta: \'textScore\' }`, which MongoDB computes from term frequency and field weights for each matching document.' },
    { level: 'advanced', question: 'What can Atlas Search do that a text index cannot?', answer: 'It provides Lucene-based fuzzy matching, autocomplete, synonyms, facets, highlighting and custom analyzers through the `$search` aggregation stage on Atlas clusters.' },
    { level: 'scenario', question: 'Users report that searching "index" does not find a lesson titled "Indexing basics". Why might that be and what are your options?', answer: 'Text search matches stemmed whole words and stemming may not map these the way users expect; check the language setting, add the term to a keywords field, or use Atlas Search with autocomplete or fuzzy matching.' },
    { level: 'production', question: 'Product search uses `name: { $regex: q, $options: \'i\' }` and is slow. What do you change?', answer: 'Replace it with a weighted text index sorted by textScore or with Atlas Search, and if regex is still needed, anchor it with `^` on a case-normalised indexed field and escape user input.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Index', task: 'Create a weighted text index for lessons and run five searches.', expected: 'Ranked outputs.' },
    { level: 'intermediate', title: 'Compare', task: 'Compare explain for regex search versus $text.', expected: 'Docs examined compared.' },
    { level: 'advanced', title: 'Research', task: 'Document three features that require Atlas Search.', expected: 'Use cases listed.' },
  ],
  quiz: [
    { question: 'How many text indexes per collection?', options: ['Unlimited', 'One', 'One per field'], answer: 1, explanation: 'One text index, many fields.' },
    { question: 'How do you exclude a word?', options: ['NOT word', '-word', '!word'], answer: 1, explanation: 'In a $text search, a word prefixed with a minus sign excludes documents containing that word.' },
    { question: 'What orders by relevance?', options: ['sort({ _id: 1 })', 'sort({ score: { $meta: \'textScore\' } })', 'sort({ text: 1 })'], answer: 1, explanation: 'textScore is the relevance metadata.' },
  ],
  diagrams: [],
};
