import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'projects',
  topicId: 'microservices-based-application',
  title: 'Microservices-based Application',
  level: 'advanced',
  minutes: 2400,
  summary: 'Build a microservices-based application: services split by business capability, an API gateway, database per service, synchronous calls with timeouts, retries and circuit breakers, asynchronous events through a message broker with the outbox pattern, distributed tracing, containerised local development and an honest view of when microservices are not worth it.',

  definition: [
    'A microservices-based application is one product built from several independently deployable services (for example users, catalogue, orders, inventory, payments, notifications), each owning its data and communicating over HTTP or messages, behind a gateway that clients call.',
  ],
  why: [
    'Microservices appear in most senior job descriptions and system design rounds; building a small one teaches the failure modes (timeouts, partial failure, data consistency, tracing) that interviewers probe, and teaches you when a modular monolith is the better choice.',
  ],
  internals: [
    'Service boundaries: split by business capability with clear ownership (orders owns orders, inventory owns stock); each service has its own database or schema and no other service reads its tables; shared libraries are limited to plumbing such as logging and auth verification.',
    'Communication: synchronous HTTP for queries that need an immediate answer, with per-call timeouts, limited retries with backoff for idempotent requests only, and circuit breakers; asynchronous events (OrderPlaced, StockReserved, PaymentCaptured) through RabbitMQ or Kafka for workflows.',
    'Consistency: there are no cross-service transactions; a saga coordinates multi-step workflows with compensating actions (release stock if payment fails), and the transactional outbox writes the event in the same local transaction as the state change, so events are never lost or invented.',
    'Edge and security: an API gateway routes requests, terminates TLS, validates JWTs and applies rate limits; services still verify tokens or trust only the gateway\'s network; service-to-service calls use mTLS or signed service tokens.',
    'Observability and operations: a correlation or trace ID propagated through HTTP headers and message metadata (W3C traceparent), OpenTelemetry tracing, structured logs, health and readiness endpoints, Docker Compose for local development, and a container orchestrator such as Kubernetes in production.',
    'When not to: with one small team and an unclear domain, a modular monolith with clean module boundaries is cheaper to build and run; extract services when independent scaling, deployment or ownership becomes a measured need.',
  ],
  syntax: [
    {
      title: 'Order workflow as a saga',
      level: 'advanced',
      language: 'text',
      code: `orders       POST /orders -> save order PENDING + outbox(OrderPlaced) in one transaction
             outbox relay publishes OrderPlaced
inventory    on OrderPlaced -> reserve stock -> publish StockReserved | StockRejected
payments     on StockReserved -> charge -> publish PaymentCaptured | PaymentFailed
orders       on PaymentCaptured -> mark CONFIRMED
inventory    on PaymentFailed -> release stock (compensation); orders marks CANCELLED
notify       on CONFIRMED / CANCELLED -> email the customer
Every consumer is idempotent: it records processed event IDs and ignores repeats.`,
    },
  ],
  examples: [
    {
      title: 'Local environment with Docker Compose',
      level: 'beginner',
      language: 'yaml',
      filename: 'docker-compose.yml',
      code: `# Docker Compose v2 (illustrative): gateway, two services, their own databases and a broker
services:
  gateway:
    build: ./gateway
    ports: ["8080:8080"]
    environment:
      ORDERS_URL: http://orders:3001
      INVENTORY_URL: http://inventory:3002
      JWT_PUBLIC_KEY_FILE: /run/secrets/jwt_public_key
    depends_on: [orders, inventory]
  orders:
    build: ./orders
    environment:
      DATABASE_URL: postgres://orders:\${ORDERS_DB_PASSWORD}@orders-db:5432/orders
      AMQP_URL: amqp://rabbitmq:5672
    depends_on:
      orders-db: { condition: service_healthy }
      rabbitmq: { condition: service_started }
  inventory:
    build: ./inventory
    environment:
      MONGODB_URI: mongodb://inventory-db:27017/inventory
      AMQP_URL: amqp://rabbitmq:5672
    depends_on: [inventory-db, rabbitmq]
  orders-db:
    image: postgres:17
    environment: { POSTGRES_USER: orders, POSTGRES_PASSWORD: "\${ORDERS_DB_PASSWORD}", POSTGRES_DB: orders }
    healthcheck: { test: ["CMD", "pg_isready", "-U", "orders"], interval: 5s, retries: 10 }
  inventory-db:
    image: mongo:8
  rabbitmq:
    image: rabbitmq:4-management
    ports: ["15672:15672"]`,
      output: `Behaviour (illustrative): docker compose up --build starts six containers; only the gateway (8080)
and the RabbitMQ management UI (15672) are published to the host; services reach each other by
service name on the Compose network, and ORDERS_DB_PASSWORD is read from a local .env file that is not committed.`,
      steps: [
        'Illustrative; needs Docker with Compose v2 and Dockerfiles in each service folder.',
        'Each service has its own database (PostgreSQL for orders, MongoDB for inventory), which enforces the rule that services never share tables.',
        'depends_on with a health condition waits for PostgreSQL to accept connections, but services must still retry connections at startup because dependencies can restart at any time.',
      ],
    },
    {
      title: 'Service-to-service call with timeout, retry and fallback',
      level: 'intermediate',
      language: 'javascript',
      filename: 'gateway.js',
      code: `// Node 24 + Express 5: an orders service calling an inventory service over HTTP with a timeout, retries and a fallback
const express = require('express');

let flakyCalls = 0;
const inventory = express();
inventory.get('/stock/:sku', async (req, res) => {
  if (req.params.sku === 'SLOW') await new Promise((r) => setTimeout(r, 400));     // slower than the caller's timeout
  if (req.params.sku === 'FLAKY' && ++flakyCalls === 1) return res.status(503).end(); // first call fails, retry succeeds
  res.json({ sku: req.params.sku, available: 5 });
});

async function getStock(base, sku, { timeoutMs = 200, retries = 2 } = {}) {
  for (let attempt = 1; attempt <= retries + 1; attempt++) {
    try {
      const r = await fetch(\`\${base}/stock/\${encodeURIComponent(sku)}\`, { signal: AbortSignal.timeout(timeoutMs) });
      if (r.status >= 500) throw new Error(\`upstream \${r.status}\`);
      return { ...(await r.json()), attempt };
    } catch (e) {
      if (attempt > retries) return { sku, available: null, degraded: true, reason: e.name === 'TimeoutError' ? 'timeout' : e.message };
      await new Promise((r) => setTimeout(r, 50 * 2 ** (attempt - 1))); // exponential backoff: 50, 100 ms
    }
  }
}

const invServer = inventory.listen(0, '127.0.0.1', () => {
  const invBase = \`http://127.0.0.1:\${invServer.address().port}\`;
  const orders = express();
  orders.get('/orders/preview/:sku', async (req, res) => res.json(await getStock(invBase, req.params.sku)));
  const ordServer = orders.listen(0, '127.0.0.1', async () => {
    const base = \`http://127.0.0.1:\${ordServer.address().port}\`;
    for (const sku of ['BOOK', 'FLAKY', 'SLOW']) {
      const r = await fetch(\`\${base}/orders/preview/\${sku}\`);
      console.log(\`\${sku.padEnd(6)} \${r.status} \${await r.text()}\`);
    }
    ordServer.close();
    invServer.closeAllConnections();
    invServer.close();
  });
});`,
      output: `BOOK   200 {"sku":"BOOK","available":5,"attempt":1}
FLAKY  200 {"sku":"FLAKY","available":5,"attempt":2}
SLOW   200 {"sku":"SLOW","available":null,"degraded":true,"reason":"timeout"}`,
      runnable: true,
      steps: [
        'Run from a folder where express 5 is installed: npm install express, then node gateway.js (Node 24 provides fetch and AbortSignal.timeout).',
        'The FLAKY call fails with 503 once and succeeds on the retry after a 50 ms backoff; retrying is safe here because a GET for stock is idempotent.',
        'The SLOW call exceeds the 200 ms timeout on every attempt, so the orders service returns a degraded answer quickly instead of hanging its own clients.',
      ],
    },
    {
      title: 'Circuit breaker that fails fast',
      level: 'advanced',
      language: 'javascript',
      filename: 'breaker.js',
      code: `// Node 24, no dependencies: a circuit breaker (CLOSED -> OPEN -> HALF_OPEN) driven by a fake clock
class CircuitBreaker {
  constructor({ failureThreshold, openMs }) {
    Object.assign(this, { failureThreshold, openMs, state: 'CLOSED', failures: 0, openedAt: 0 });
  }
  async call(fn, now) {
    if (this.state === 'OPEN') {
      if (now - this.openedAt < this.openMs) return { result: 'fallback', state: this.state }; // fail fast, no network call
      this.state = 'HALF_OPEN';                                                                // let one trial request through
    }
    try {
      const value = await fn();
      this.state = 'CLOSED';
      this.failures = 0;
      return { result: value, state: this.state };
    } catch {
      this.failures++;
      if (this.state === 'HALF_OPEN' || this.failures >= this.failureThreshold) {
        this.state = 'OPEN';
        this.openedAt = now;
      }
      return { result: 'error', state: this.state };
    }
  }
}

const breaker = new CircuitBreaker({ failureThreshold: 3, openMs: 1000 });
let upstreamCalls = 0;
const healthyAfter = 2500;
const payments = (now) => async () => {
  upstreamCalls++;
  if (now < healthyAfter) throw new Error('503');
  return 'ok';
};

(async () => {
  for (const t of [0, 100, 200, 300, 900, 1300, 1400, 2600]) {
    const r = await breaker.call(payments(t), t);
    console.log(\`t=\${String(t).padStart(4)}ms \${r.result.padEnd(8)} state=\${r.state}\`);
  }
  console.log('upstream calls:', upstreamCalls, 'of 8 requests');
})();`,
      output: `t=   0ms error    state=CLOSED
t= 100ms error    state=CLOSED
t= 200ms error    state=OPEN
t= 300ms fallback state=OPEN
t= 900ms fallback state=OPEN
t=1300ms error    state=OPEN
t=1400ms fallback state=OPEN
t=2600ms ok       state=CLOSED
upstream calls: 5 of 8 requests`,
      runnable: true,
      steps: [
        'Save as breaker.js and run node breaker.js (Node 18 or later; written for Node 24).',
        'After three failures the breaker opens and answers with a fallback without calling the struggling payments service, giving it time to recover.',
        'After 1000 ms one trial request is allowed (half-open); it fails at 1300 ms, so the breaker re-opens, and the trial at 2600 ms succeeds and closes it; only 5 of 8 requests reached the upstream service.',
      ],
    },
  ],
  lineByLine: [
    { code: 'AbortSignal.timeout(200)', note: 'bounds how long one remote call may take' },
    { code: 'INSERT INTO outbox (event_type, payload) in the same transaction as the order', note: 'guarantees the event is published if and only if the order is saved' },
    { code: 'traceparent: 00-<trace-id>-<span-id>-01', note: 'W3C header that links logs and spans across services' },
  ],
  realWorld: [
    'At TUC this is the last advanced project, after the Spring Boot or Node.js path; the IMS capstone can be split into users, academics, fees and notifications services as a practical exercise in drawing boundaries.',
  ],
  mistakes: [
    { mistake: 'Several services reading and writing the same database tables', fix: 'Give each service its own data store and expose data through its API or events.' },
    { mistake: 'Publishing an event to the broker and then committing the database transaction separately', fix: 'Use the transactional outbox so the state change and the event are recorded atomically.' },
    { mistake: 'Remote calls with no timeout, so one slow service exhausts every caller\'s connections', fix: 'Set timeouts on every call, add circuit breakers and limit retries to idempotent operations.' },
  ],
  bestPractices: [
    'Give each service its own data and talk only through APIs or events.',
    'Put timeouts on every remote call and retry only idempotent operations.',
    'Use the outbox for events and propagate trace IDs everywhere.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a microservice and how is it different from a module in a monolith?', answer: 'An independently deployable service that owns one business capability and its data, communicating over the network, whereas a module shares the process, deployment and usually the database.' },
    { level: 'beginner', question: 'Why should each microservice own its database?', answer: 'Shared tables couple services so a schema change breaks others and deployments cannot be independent; owning data keeps boundaries enforceable and allows different storage per service.' },
    { level: 'intermediate', question: 'When should a service call another synchronously and when should it publish an event?', answer: 'Use synchronous calls when the caller needs an answer now to respond, and events when other services only need to react, which decouples availability and lets work happen later.' },
    { level: 'intermediate', question: 'What is the transactional outbox pattern?', answer: 'Writing the outgoing event into an outbox table in the same local transaction as the state change, with a relay publishing outbox rows to the broker, so events are never lost or sent for rolled-back changes.' },
    { level: 'advanced', question: 'How does a saga keep data consistent without distributed transactions?', answer: 'It runs a workflow as a series of local transactions triggered by events, and when a step fails it runs compensating actions such as releasing reserved stock to undo earlier steps.' },
    { level: 'scenario', question: 'Checkout latency jumps to 30 seconds whenever the payments service is slow. How do you fix it?', answer: 'Add strict timeouts and a circuit breaker on the payments call, move payment to an asynchronous step with order status updates, and trace the slow spans to confirm the cause.' },
    { level: 'production', question: 'A team wants to split a two-person project into ten microservices. What do you advise?', answer: 'Start with a modular monolith with clean internal boundaries, measure where independent scaling or deployment is actually needed, and extract only those modules, since microservices add real operational cost.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Split the IMS', task: 'Divide the TUC IMS into users, academics, fees and notifications services with their own databases and a gateway, documenting each boundary and API.', expected: 'A Compose setup where each service starts independently and the gateway routes every existing endpoint.' },
    { level: 'intermediate', title: 'Event-driven fees', task: 'Implement FeePaid events with a transactional outbox in the fees service and an idempotent consumer in notifications.', expected: 'Killing the broker during a payment delays the notification but never loses or duplicates it.' },
    { level: 'advanced', title: 'Resilience and tracing', task: 'Add timeouts, retries for idempotent calls, a circuit breaker and OpenTelemetry tracing across the gateway and two services.', expected: 'One trace in the tracing UI shows the full request across services, and a stopped dependency produces a fast fallback.' },
  ],
  quiz: [
    { question: 'Which operation is generally safe to retry automatically after a timeout?', options: ['POST /payments without an idempotency key', 'GET /stock/:sku', 'POST /orders without an idempotency key', 'Sending an SMS'], answer: 1, explanation: 'Idempotent reads can be repeated without side effects; non-idempotent writes may run twice unless protected by an idempotency key.' },
    { question: 'What does an open circuit breaker do with new requests?', options: ['Queues them forever', 'Fails fast with an error or fallback without calling the failing service', 'Sends them to a random service', 'Retries each one ten times'], answer: 1, explanation: 'Failing fast protects both the caller\'s resources and the struggling dependency until a trial request shows it has recovered.' },
    { question: 'What problem does the transactional outbox solve?', options: ['Slow SQL queries', 'An event being published for a change that was rolled back, or a committed change whose event was never published', 'Password hashing', 'CSS conflicts between services'], answer: 1, explanation: 'Recording the event in the same transaction as the change makes the two atomic; a relay then delivers it at least once.' },
  ],
  diagrams: ['fullstack-architecture', 'rest-request-lifecycle', 'jwt-auth'],
};
