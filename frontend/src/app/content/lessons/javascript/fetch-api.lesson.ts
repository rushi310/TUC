import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'javascript',
  topicId: 'fetch-api',
  title: 'Fetch API',
  level: 'intermediate',
  minutes: 35,
  summary: 'Talking to servers with fetch: reading and sending JSON, checking the status, time limits and cancelling, uploads, and credentials.',

  definition: [
    '`fetch(url, options)` sends an HTTP request and returns a promise for the response. It is built into browsers and Node.js.',
    'The response arrives in two steps: first the status and headers, then the body, which you read with `json()`, `text()` or `blob()`.',
  ],
  why: [
    'Pages load and save data without being loaded again.',
    'Compared with the older XMLHttpRequest, it works with promises, has a clear structure and supports streams.',
  ],
  internals: [
    'The promise is rejected only if no response arrives, for example when there is no network, with a CORS error or when cancelled. A 404 or 500 is a normal response. You must check `response.ok`.',
    'The body is a stream and can be read only once. If you need it twice, use `response.clone()`.',
    'Cookies are sent by default only to the same origin. For other origins you need `credentials: "include"`, and the server must allow it.',
    'For requests to another origin with JSON or special headers, the browser first sends an OPTIONS request, called a preflight, to ask for permission.',
    'There is no built-in time limit. `AbortSignal.timeout(ms)` or an `AbortController` ends a request.',
    'Cancelling ends waiting and receiving. The server may nevertheless have carried out the request.',
  ],
  syntax: [
    {
      title: 'Reading and sending',
      level: 'beginner',
      language: 'javascript',
      code: `async function examples() {
  const response = await fetch('/api/courses?level=beginner');
  if (!response.ok) throw new Error('HTTP ' + response.status);
  const courses = await response.json();

  await fetch('/api/courses', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'CSS' }),
  });

  const form = new FormData();                  // for files, without a Content-Type header
  form.append('photo', new Blob(['…']), 'photo.png');
  await fetch('/api/photos', { method: 'POST', body: form });

  await fetch('/api/slow', { signal: AbortSignal.timeout(5000) });   // time limit

  const url = new URL('/api/search', location.origin);
  url.searchParams.set('q', 'css & html');      // encoded correctly
  await fetch(url, { credentials: 'same-origin' });
}`,
    },
  ],
  examples: [
    {
      title: 'Loading data from a small server',
      level: 'beginner',
      language: 'javascript',
      filename: 'get.mjs',
      code: `import { createServer } from 'node:http';

// A tiny server, so that the example runs without the internet
const server = createServer((req, res) => {
  if (req.url === '/courses') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify([{ id: 1, title: 'CSS' }, { id: 2, title: 'Java' }]));
  } else {
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'not found' }));
  }
}).listen(0);
await new Promise((resolve) => server.once('listening', resolve));
const base = 'http://localhost:' + server.address().port;

const response = await fetch(base + '/courses');
console.log(response.status, response.ok, response.headers.get('content-type'));
const courses = await response.json();
for (const course of courses) console.log(course.id, course.title);

const missing = await fetch(base + '/nothing');
console.log(missing.status, missing.ok, await missing.json());

server.close();`,
      output: `200 true application/json
1 CSS
2 Java
404 false { error: 'not found' }`,
      runnable: true,
      steps: [
        'The first `await` waits for status and headers, and the second for the body.',
        '`json()` reads the text and parses it.',
        'A 404 does not cause an error in `fetch`. `response.ok` is true only for status 200 to 299.',
        'In the browser, you would write only `fetch("/courses")`.',
      ],
    },
    {
      title: 'A helper function with error handling',
      level: 'intermediate',
      language: 'javascript',
      filename: 'api.mjs',
      code: `import { createServer } from 'node:http';

const server = createServer(async (req, res) => {
  const send = (status, body) => {
    res.writeHead(status, { 'Content-Type': 'application/json' });
    res.end(body === undefined ? undefined : JSON.stringify(body));
  };
  if (req.method === 'DELETE') return send(204);
  if (req.url === '/broken') return res.writeHead(502, { 'Content-Type': 'text/html' }).end('<h1>Bad gateway</h1>');
  let text = '';
  for await (const chunk of req) text += chunk;
  const { title } = JSON.parse(text);
  title ? send(201, { id: 3, title }) : send(422, { message: 'title is required' });
}).listen(0);
await new Promise((resolve) => server.once('listening', resolve));
const base = 'http://localhost:' + server.address().port;

class HttpError extends Error {
  constructor(status, message) { super(message); this.name = 'HttpError'; this.status = status; }
}

async function api(path, { body, ...options } = {}) {
  const response = await fetch(base + path, {
    ...options,
    headers: { Accept: 'application/json', ...(body && { 'Content-Type': 'application/json' }), ...options.headers },
    body: body && JSON.stringify(body),
  });
  const isJson = response.headers.get('content-type')?.includes('application/json');
  const data = response.status === 204 ? null : isJson ? await response.json() : await response.text();
  if (!response.ok) throw new HttpError(response.status, isJson ? data.message : 'server error');
  return data;
}

console.log(await api('/courses', { method: 'POST', body: { title: 'SQL' } }));
console.log(await api('/courses/3', { method: 'DELETE' }));
for (const [path, body] of [['/courses', { title: '' }], ['/broken', { title: 'x' }]]) {
  try {
    await api(path, { method: 'POST', body });
  } catch (error) {
    console.log(error.name, error.status, error.message);
  }
}
server.close();`,
      output: `{ id: 3, title: 'SQL' }
null
HttpError 422 title is required
HttpError 502 server error`,
      runnable: true,
      steps: [
        'The helper sets headers, converts the body and checks the status in one place.',
        'Status 204 has no body, so `json()` would fail.',
        'An error page of a proxy is often HTML. The content type is checked before parsing.',
        'Your own error class carries the status, so that callers can react to 422 differently from 502.',
      ],
    },
    {
      title: 'Time limit, cancelling and progress',
      level: 'advanced',
      language: 'javascript',
      filename: 'abort.mjs',
      code: `import { createServer } from 'node:http';

const server = createServer(async (req, res) => {
  if (req.url === '/slow') return setTimeout(() => res.end('late'), 500);
  res.writeHead(200, { 'Content-Length': 40 });
  for (let i = 0; i < 4; i++) {
    res.write('0123456789');
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  res.end();
}).listen(0);
await new Promise((resolve) => server.once('listening', resolve));
const base = 'http://localhost:' + server.address().port;

// 1. Time limit
try {
  await fetch(base + '/slow', { signal: AbortSignal.timeout(50) });
} catch (error) {
  console.log(error.name);
}

// 2. Cancelled by the user or by the time limit
const controller = new AbortController();
setTimeout(() => controller.abort(), 20);
try {
  await fetch(base + '/slow', { signal: AbortSignal.any([controller.signal, AbortSignal.timeout(5000)]) });
} catch (error) {
  console.log(error.name, controller.signal.aborted);
}

// 3. Progress of a download
const response = await fetch(base + '/file');
const total = Number(response.headers.get('content-length'));
let received = 0;
for await (const chunk of response.body) received += chunk.length;
console.log(received, 'of', total, 'bytes', '| read again:', response.bodyUsed);

try {
  await response.text();
} catch (error) {
  console.log(error.name);
}

// 4. No connection
server.closeAllConnections();
await new Promise((resolve) => server.close(resolve));
try {
  await fetch(base + '/file');
} catch (error) {
  console.log(error.name, error.message);
}`,
      output: `TimeoutError
AbortError true
40 of 40 bytes | read again: true
TypeError
TypeError fetch failed`,
      runnable: true,
      steps: [
        '`AbortSignal.timeout` rejects with a `TimeoutError`.',
        '`AbortSignal.any` connects several reasons for cancelling. Cancelling by hand gives an `AbortError`, which you usually do not show to the user.',
        'The body arrives in pieces. Adding up their length gives the progress.',
        'After reading, the body is used up, and a second attempt fails.',
        'Without a connection, `fetch` throws a TypeError. The message differs: browsers say, for example, "Failed to fetch".',
      ],
    },
  ],
  lineByLine: [
    { code: 'if (!response.ok) throw …', note: 'The most frequently forgotten line.' },
    { code: 'url.searchParams.set(…)', note: 'Encodes special characters. Never join user input into an address by hand.' },
    { code: 'signal: AbortSignal.timeout(5000)', note: 'Ends the request after five seconds.' },
    { code: "credentials: 'include'", note: 'Also sends cookies to other origins, if the server allows it.' },
  ],
  realWorld: [
    'Angular offers `HttpClient` with interceptors for tokens and errors. With `withFetch()` it uses `fetch` internally, and in current versions this is the default.',
    'Libraries such as TanStack Query add storage, repetition and updating.',
    'Service workers can answer fetch requests, so that pages work offline.',
  ],
  mistakes: [
    { mistake: 'Expecting a 404 to land in `catch`.', fix: 'Check `response.ok`.' },
    { mistake: 'Setting `Content-Type` by hand with `FormData`.', fix: 'Leave it out. The browser adds the necessary boundary.' },
    { mistake: 'Trying to solve CORS errors with `mode: "no-cors"`.', fix: 'You get an unreadable response. The server must send the right headers.' },
    { mistake: 'Secret API keys in browser code.', fix: 'Everyone can read them. Send the request through your own server.' },
    { mistake: 'No time limit.', fix: 'Use `AbortSignal.timeout`.' },
  ],
  bestPractices: [
    'Put all requests behind one helper or service.',
    'Show loading, error and empty states.',
    'Cancel requests that are no longer needed.',
    'Check the structure of the data.',
    'Retry only GET and other repeatable requests.',
  ],
  interview: [
    { level: 'beginner', question: 'How do you load JSON with fetch?', answer: 'Call `const response = await fetch(url)`, check `response.ok`, and then read the body with `await response.json()`. Both steps are asynchronous, because the headers arrive first and the body later.' },
    { level: 'beginner', question: 'Does fetch throw an error for status 404 or 500?', answer: 'No. A response has arrived, so the promise is fulfilled, with `ok` false. It is rejected only for network failures, CORS blocks, invalid addresses and cancelling. So you must check the status yourself.' },
    { level: 'intermediate', question: 'How do you cancel a fetch request?', answer: 'Create an `AbortController`, pass `controller.signal` as an option, and call `controller.abort()`. The promise is rejected with an `AbortError`. `AbortSignal.timeout(ms)` creates a signal with a time limit, and `AbortSignal.any` combines several. The server may still process the request.' },
    { level: 'intermediate', question: 'When does fetch trigger a CORS preflight request?', answer: 'Before certain requests to another origin, the browser sends an OPTIONS request and asks whether the method and headers are allowed. This concerns, for example, PUT, DELETE, `application/json` and an `Authorization` header. Only if the server answers with suitable `Access-Control-Allow-` headers does the real request follow. `Access-Control-Max-Age` stores the answer.' },
    { level: 'advanced', question: 'What are the differences between fetch and XMLHttpRequest?', answer: '`fetch` uses promises, separate `Request` and `Response` objects, streams, and works in service workers and Node.js. XMLHttpRequest works with events, treats the time limit as a property and can report upload progress easily, which `fetch` cannot yet do in all browsers. XHR can also be synchronous, which should be avoided.' },
    { level: 'scenario', question: 'A request works in Postman, but the browser reports a CORS error. Why, and who must fix it?', answer: 'The same-origin policy exists only in browsers. Postman does not check it. The server must allow your origin with `Access-Control-Allow-Origin`, and also answer the OPTIONS request if necessary. Fix it on the server, with a list of allowed origins, not `*` together with cookies. If it is a foreign API, call it through your own server. During development, a dev proxy helps. CORS does not protect the API itself, so it still needs authentication.' },
    { level: 'production', question: 'How do you design a robust HTTP layer for a web application?', answer: 'One module sets the base address, headers, time limit and request id, and turns errors into a few clear types: no connection, not logged in, invalid input, server error. It retries only repeatable requests, with growing random pauses, and respects `Retry-After`. At 401 it renews the session once, with a single shared attempt for all waiting requests. It cancels requests when leaving a page, checks data against a schema, and measures duration and error rate. Components only know functions such as `getCourse(id)`.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Show a list', task: 'Load a public list and show loading, error and data.', expected: 'All three states can be demonstrated with the Network panel.' },
    { level: 'intermediate', title: 'Own client', task: 'Write `get`, `post` and `del` with a time limit and an error class.', expected: 'Tests for 200, 204, 404, invalid JSON and a timeout.' },
    { level: 'advanced', title: 'Retry', task: 'Add retries with random pauses that respect `Retry-After`.', expected: 'POST without an idempotency key is never repeated.' },
  ],
  quiz: [
    { question: 'When is the promise of fetch rejected?', options: ['At status 404', 'At status 500', 'If there is no network', 'If the JSON is empty'], answer: 2, explanation: 'Every received response counts as fulfilled.' },
    { question: 'How often can you read response.json()?', options: ['Any number of times', 'Once', 'Twice', 'Never'], answer: 1, explanation: 'The body is a stream. Use clone() before reading if you need it twice.' },
    { question: 'Which header do you leave out when sending FormData?', options: ['Accept', 'Authorization', 'Content-Type', 'Origin'], answer: 2, explanation: 'The browser sets it together with the boundary between the parts.' },
  ],
  diagrams: ['rest-request-lifecycle'],
};
