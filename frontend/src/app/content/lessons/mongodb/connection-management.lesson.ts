import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'mongodb',
  topicId: 'connection-management',
  title: 'Connection Management',
  level: 'intermediate',
  minutes: 14,
  summary: 'Managing MongoDB connections in a Node.js API with Mongoose 8.x: connecting once at startup, connection strings from environment variables, connection states and events, the connection pool and its options, command buffering, retrying the initial connection with backoff, automatic reconnection and graceful shutdown.',

  definition: [
    'Connection management is how an application opens, reuses, monitors and closes its pool of connections to MongoDB so requests share a small number of sockets and the server starts and stops cleanly.',
  ],
  why: [
    'Opening a connection per request exhausts the server, a missing database at startup should not leave an API accepting traffic it cannot serve, and an abrupt shutdown can drop in-flight writes.',
  ],
  internals: [
    'Call `mongoose.connect(uri, options)` once at startup, before `app.listen`; all models share `mongoose.connection`, which wraps a driver MongoClient with a connection pool.',
    '`connection.readyState`: 0 disconnected, 1 connected, 2 connecting, 3 disconnecting; events include `connected`, `disconnected`, `reconnected` and `error`.',
    'Pool options: `maxPoolSize` (driver default 100), `minPoolSize`, `serverSelectionTimeoutMS` (default 30000) and `socketTimeoutMS`; size the pool to the server\'s capacity, not to the number of users.',
    'Buffering: by default, model calls made before the connection is ready wait in a buffer; after `bufferTimeoutMS` (10 seconds) they fail with "buffering timed out"; set `bufferCommands: false` to fail fast.',
    'The driver reconnects automatically after transient failures; the initial connection is not retried by Mongoose, so startup code should retry with backoff or exit so a supervisor restarts it.',
    'Graceful shutdown: on SIGTERM stop accepting requests, wait for in-flight ones, then `await mongoose.connection.close()`.',
  ],
  syntax: [
    {
      title: 'Connection lifecycle',
      level: 'beginner',
      language: 'javascript',
      code: `await mongoose.connect(uri, { maxPoolSize: 10, serverSelectionTimeoutMS: 5000 })
mongoose.connection.on('connected', () => {})
mongoose.connection.on('error', (err) => {})
mongoose.connection.on('disconnected', () => {})
mongoose.connection.readyState      // 0 disconnected, 1 connected, 2 connecting, 3 disconnecting
await mongoose.disconnect()         // on shutdown`,
    },
  ],
  examples: [
    {
      title: 'Connecting at startup and reacting to connection events',
      level: 'beginner',
      language: 'javascript',
      filename: 'db.js',
      code: `const mongoose = require('mongoose');

mongoose.connection.on('connected', () => console.log('mongo connected'));
mongoose.connection.on('disconnected', () => console.log('mongo disconnected'));
mongoose.connection.on('error', (err) => console.error('mongo error', err.message));

async function connectDb() {
  await mongoose.connect(process.env.MONGODB_URI, { maxPoolSize: 20, serverSelectionTimeoutMS: 5000 });
  console.log('readyState', mongoose.connection.readyState);
}

module.exports = { connectDb };

// server.js
// await connectDb();
// app.listen(3000, () => console.log('listening on 3000'));`,
      output: `mongo connected
readyState 1
listening on 3000`,
      steps: [
        'The server only starts listening after the database is connected, so early requests do not fail.',
        '`serverSelectionTimeoutMS: 5000` makes a wrong URI or unreachable cluster fail in 5 seconds instead of 30.',
        'The URI comes from the environment and is never committed; the pool of up to 20 connections is shared by all models.',
      ],
    },
    {
      title: 'Retrying the initial connection with exponential backoff',
      level: 'intermediate',
      language: 'javascript',
      filename: 'retry-connect.js',
      code: `const STATES = ['disconnected', 'connected', 'connecting', 'disconnecting'];
const delayFor = (attempt, base = 500, max = 8000) => Math.min(max, base * 2 ** (attempt - 1));

async function connectWithRetry(connect, { retries = 5, sleep = () => Promise.resolve() } = {}) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const conn = await connect();
      console.log(\`attempt \${attempt}: \${STATES[conn.readyState]}\`);
      return conn;
    } catch (err) {
      const wait = delayFor(attempt);
      console.log(\`attempt \${attempt}: \${err.name} (\${err.message}), retrying in \${wait} ms\`);
      await sleep(wait);
    }
  }
  throw new Error(\`could not connect after \${retries} attempts\`);
}

function failingConnect(message, failures) {
  let calls = 0;
  return async () => {
    calls++;
    if (calls <= failures) {
      const err = new Error(message);
      err.name = 'MongooseServerSelectionError';
      throw err;
    }
    return { readyState: 1 };
  };
}

connectWithRetry(failingConnect('connect ECONNREFUSED 127.0.0.1:27017', 2))
  .then(() => console.log('server can start listening'))
  .then(() => connectWithRetry(failingConnect('getaddrinfo ENOTFOUND cluster0.example.net', Infinity), { retries: 2 }))
  .catch((err) => console.log(err.message));`,
      output: `attempt 1: MongooseServerSelectionError (connect ECONNREFUSED 127.0.0.1:27017), retrying in 500 ms
attempt 2: MongooseServerSelectionError (connect ECONNREFUSED 127.0.0.1:27017), retrying in 1000 ms
attempt 3: connected
server can start listening
attempt 1: MongooseServerSelectionError (getaddrinfo ENOTFOUND cluster0.example.net), retrying in 500 ms
attempt 2: MongooseServerSelectionError (getaddrinfo ENOTFOUND cluster0.example.net), retrying in 1000 ms
could not connect after 2 attempts`,
      runnable: true,
      steps: [
        'The delay doubles each attempt (500, 1000, 2000 ms...) up to a cap, so a database that is still starting gets time without the API hammering it.',
        '`sleep` is injected so the example runs instantly; in production pass `(ms) => new Promise((r) => setTimeout(r, ms))`.',
        'After the final failure the error propagates, and the process should exit with a non-zero code so Docker, Kubernetes or PM2 restarts it.',
      ],
    },
    {
      title: 'Health checks, buffering and graceful shutdown',
      level: 'advanced',
      language: 'javascript',
      filename: 'lifecycle.js',
      code: `const mongoose = require('mongoose');
mongoose.set('bufferCommands', false);                 // fail fast instead of waiting 10 s

app.get('/health', (req, res) => {
  const state = mongoose.connection.readyState;
  res.status(state === 1 ? 200 : 503).json({ db: ['disconnected', 'connected', 'connecting', 'disconnecting'][state] });
});

const server = app.listen(3000);
process.on('SIGTERM', () => {
  console.log('SIGTERM: closing HTTP server');
  server.close(async () => {
    await mongoose.connection.close();
    console.log('mongo connection closed, exiting');
    process.exit(0);
  });
});`,
      output: `GET /health -> 200 {"db":"connected"}
(database stopped) GET /health -> 503 {"db":"disconnected"}
SIGTERM: closing HTTP server
mongo connection closed, exiting`,
      steps: [
        'A load balancer can stop routing traffic to an instance whose health check returns 503.',
        'With buffering disabled, a query during an outage fails immediately with an error the API can turn into 503, instead of hanging for 10 seconds.',
        'On SIGTERM the server stops accepting connections, waits for in-flight requests, then closes the pool so no write is cut off mid-flight.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Calling mongoose.connect inside each route', note: 'Pools multiply and the server runs out of connections; connect once.' },
    { code: 'Hardcoding the Atlas URI with password in code', note: 'Credentials leak through Git; use environment variables.' },
    { code: 'Starting the HTTP server before connecting', note: 'Early requests hang in the buffer or fail; connect first.' },
  ],
  realWorld: [
    'TUC\'s backend reads `MONGODB_URI` from the environment, retries the initial connection with backoff, exposes readyState in its health endpoint and closes the connection on SIGTERM.',
  ],
  mistakes: [
    { mistake: 'Assuming Mongoose retries the initial connection.', fix: 'Only later reconnections are automatic; retry startup yourself.' },
    { mistake: 'Setting maxPoolSize to thousands.', fix: 'Each connection costs server memory; size to load and cluster limits.' },
  ],
  bestPractices: [
    'Connect once and reuse the pool.',
    'Keep URIs and credentials in environment variables.',
    'Report database state in health checks.',
  ],
  interview: [
    { level: 'beginner', question: 'Why should an application connect to MongoDB once rather than per request?', answer: 'Opening connections is slow and limited; a single shared pool reuses sockets across requests, keeping latency low and protecting the server from connection storms.' },
    { level: 'beginner', question: 'What are Mongoose\'s connection readyState values?', answer: '0 disconnected, 1 connected, 2 connecting and 3 disconnecting, available on mongoose.connection.readyState and useful for health checks.' },
    { level: 'intermediate', question: 'What is a connection pool and which option controls its size?', answer: 'A set of reusable sockets managed by the driver; maxPoolSize caps how many operations can run concurrently per server, with additional requests waiting for a free connection.' },
    { level: 'intermediate', question: 'What is command buffering in Mongoose?', answer: 'Model operations issued before the connection is ready are queued and run once it connects; if that takes longer than bufferTimeoutMS they fail with a buffering timeout error.' },
    { level: 'advanced', question: 'How should an API behave if MongoDB is unreachable at startup?', answer: 'Retry with exponential backoff for a bounded time, log each failure without the password, and then exit non-zero so an orchestrator restarts it rather than serving errors.' },
    { level: 'scenario', question: 'Production logs show "MongoServerSelectionError: connection timed out" after deploying to a new cloud host. What do you check?', answer: 'The Atlas IP access list or VPC peering, DNS resolution of the SRV record, credentials in the URI and outbound firewall rules on the new host.' },
    { level: 'production', question: 'During deployments some writes fail with "connection closed". How do you fix it?', answer: 'Implement graceful shutdown: handle SIGTERM, stop accepting new requests, let in-flight ones finish, then close the Mongoose connection before exiting.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Connect', task: 'Create db.js with events and environment-based URI.', expected: 'Server starts only after connect.' },
    { level: 'intermediate', title: 'Retry', task: 'Add exponential backoff for the initial connection.', expected: 'Logged attempts.' },
    { level: 'advanced', title: 'Shutdown', task: 'Implement /health and graceful shutdown.', expected: '503 when database is down.' },
  ],
  quiz: [
    { question: 'What readyState means connected?', options: ['0', '1', '2'], answer: 1, explanation: 'In Mongoose, readyState 0 means disconnected, 1 connected, 2 connecting and 3 disconnecting.' },
    { question: 'Where should the MongoDB URI live?', options: ['In the Angular environment file', 'In a server environment variable', 'In the repository README'], answer: 1, explanation: 'Secrets belong in server environment.' },
    { question: 'What happens to queries issued before connect finishes by default?', options: ['They fail instantly', 'They are buffered', 'They are dropped'], answer: 1, explanation: 'bufferCommands defaults to true.' },
  ],
  diagrams: [],
};
