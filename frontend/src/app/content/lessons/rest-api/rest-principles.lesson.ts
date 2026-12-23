import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'rest-api',
  topicId: 'rest-principles',
  title: 'REST Principles',
  level: 'intermediate',
  minutes: 16,
  summary: 'The architectural constraints Roy Fielding defined for REST: resources identified by URLs and exchanged as representations, the uniform interface, statelessness so any server instance can answer any request, and HATEOAS links that let clients discover the next actions, plus why most real APIs stop short of full hypermedia.',

  definition: [
    'REST (Representational State Transfer) is an architectural style for networked applications in which clients manipulate resources through representations, using a uniform interface over a stateless client-server protocol such as HTTP.',
  ],
  why: [
    'Following the constraints gives APIs that cache well, scale horizontally behind load balancers and stay predictable for every client team; ignoring them produces RPC-over-HTTP endpoints that each need their own documentation and retry rules.',
  ],
  internals: [
    'Resource: any named thing the API exposes (a course, a user\'s progress, an order). Representation: the bytes sent for it at one moment, such as JSON or CSV, chosen through content negotiation.',
    'Uniform interface: resources are identified by URIs, manipulated through representations with the standard HTTP methods, messages are self-descriptive (Content-Type, status codes, cache headers), and hypermedia links connect states.',
    'Stateless: the server keeps no client session between requests; authentication and context travel with each request, so any instance can serve it and instances can be added or replaced freely.',
    'Other constraints: client-server separation, cacheable responses marked as such, a layered system (proxies, gateways and CDNs are invisible to the client) and optional code on demand.',
    'HATEOAS (Hypermedia as the Engine of Application State): responses include links to the actions allowed in the current state. It is rare in practice because typed clients such as Angular services are generated from an OpenAPI contract instead of following links at runtime; the Richardson Maturity Model calls such APIs level 2.',
  ],
  syntax: [
    {
      title: 'REST constraints',
      level: 'beginner',
      language: 'text',
      code: `Client–server        UI and storage evolve separately
Stateless            every request carries what it needs (e.g. the token)
Cacheable            responses say whether they may be cached
Uniform interface    resources by URL, standard methods, representations
Layered system       proxies, gateways and caches in between
Code on demand       optional`,
    },
  ],
  examples: [
    {
      title: 'One resource, two representations',
      level: 'beginner',
      language: 'bash',
      filename: 'representations.sh',
      code: `curl -s http://localhost:3000/api/v1/courses/angular
curl -s -H 'Accept: text/csv' http://localhost:3000/api/v1/courses/angular`,
      output: `{"id":"angular","title":"Angular","lessons":42}
id,title,lessons
angular,Angular,42`,
      steps: [
        'This assumes an Express server whose /courses/:id route uses `res.format()` to answer JSON or CSV; the data is illustrative.',
        'The URL identifies the resource; the Accept header picks the representation, so both commands address the same course.',
        'Changing the representation never changes the resource identifier, which is the separation REST relies on.',
      ],
    },
    {
      title: 'Hypermedia links that depend on state',
      level: 'intermediate',
      language: 'javascript',
      filename: 'hateoas.js',
      code: `const express = require('express');
const app = express();
const orders = new Map([
  ['1', { id: '1', status: 'pending', total: 40 }],
  ['2', { id: '2', status: 'shipped', total: 25 }],
]);
const links = (order) => {
  const self = \`/orders/\${order.id}\`;
  const result = { self: { href: self } };
  if (order.status === 'pending') {
    result.pay = { href: \`\${self}/payment\`, method: 'POST' };
    result.cancel = { href: self, method: 'DELETE' };
  }
  if (order.status === 'shipped') result.track = { href: \`\${self}/tracking\` };
  return result;
};
app.get('/orders/:id', (req, res) => {
  const order = orders.get(req.params.id);
  if (!order) return res.status(404).json({ title: 'Order not found' });
  res.json({ ...order, _links: links(order) });
});

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  for (const id of ['1', '2']) {
    const body = await (await fetch(\`\${base}/orders/\${id}\`)).json();
    console.log(\`order \${id} \${body.status}: \${Object.keys(body._links).join(', ')}\`);
  }
  server.close();
});`,
      output: `order 1 pending: self, pay, cancel
order 2 shipped: self, track`,
      runnable: true,
      steps: [
        'Run with `node hateoas.js` after `npm install express` (Express 5, Node 18 or later for global fetch).',
        'The `_links` object follows the HAL convention: every response links to itself, and only the actions valid in the current state are offered.',
        'A hypermedia client would show a Pay button only when a `pay` link exists, so the business rule lives on the server.',
      ],
    },
    {
      title: 'Why statelessness lets you scale out',
      level: 'advanced',
      language: 'javascript',
      filename: 'stateless.js',
      code: `const express = require('express');

function createInstance(name, store) {
  const app = express();
  app.use(express.json());
  app.post('/cart/:user/items', (req, res) => {
    const items = store.get(req.params.user) ?? [];
    items.push(req.body.item);
    store.set(req.params.user, items);
    res.json({ instance: name, items });
  });
  return app;
}
const start = (app) => new Promise((resolve) => {
  const server = app.listen(0, '127.0.0.1', () => resolve(server));
});

async function run(label, stores) {
  const servers = await Promise.all(stores.map((store, i) => start(createInstance(\`api-\${i + 1}\`, store))));
  let last;
  for (const [n, item] of ['book', 'pen', 'lamp'].entries()) {
    const port = servers[n % servers.length].address().port;
    const res = await fetch(\`http://127.0.0.1:\${port}/cart/u1/items\`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ item }),
    });
    last = await res.json();
  }
  console.log(\`\${label}: \${last.instance} sees \${last.items.join(', ')}\`);
  servers.forEach((server) => server.close());
}

const shared = new Map();
run('memory per instance', [new Map(), new Map()]).then(() => run('shared store', [shared, shared]));`,
      output: `memory per instance: api-1 sees book, lamp
shared store: api-1 sees book, pen, lamp`,
      runnable: true,
      steps: [
        'Run with `node stateless.js`; the loop sends requests round-robin to two instances, as a load balancer would.',
        'With state kept in each instance\'s memory, api-1 never saw the pen added through api-2, so the cart is wrong.',
        'With a shared store (in production Redis or a database) each instance is stateless and every request sees the full cart.',
      ],
    },
  ],
  lineByLine: [
    { code: '`res.json({ ...order, _links: links(order) })`', note: 'Adds hypermedia links next to the resource fields.' },
    { code: '`servers[n % servers.length]`', note: 'Simulates a round-robin load balancer.' },
    { code: '`store.get(req.params.user) ?? []`', note: 'Reads state from the injected store, not from the instance.' },
  ],
  realWorld: [
    'TUC\'s planned /api/v1 is level 2 REST: resources such as /progress/:topicId and /bookmarks, standard methods and status codes, a stateless access token on each request, and no hypermedia links.',
  ],
  mistakes: [
    { mistake: 'Using verbs in URLs such as /createOrder.', fix: 'Use POST /orders and let the method express the action.' },
    { mistake: 'Keeping user sessions in a process-local Map.', fix: 'Use stateless tokens or a shared store such as Redis.' },
    { mistake: 'Returning 200 with an error message in the body.', fix: 'Use the status code that describes the result.' },
  ],
  bestPractices: [
    'Model nouns as resources and let methods carry the verbs.',
    'Keep servers stateless; store session data in tokens or a shared store.',
    'Make responses self-descriptive with correct Content-Type and status codes.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between a resource and a representation?', answer: 'A resource is the concept identified by a URI, such as a course; a representation is a concrete serialization of its current state, such as JSON or CSV, selected by content negotiation.' },
    { level: 'beginner', question: 'Which constraints make up the REST uniform interface?', answer: 'Identification of resources by URI, manipulation through representations, self-descriptive messages with standard methods, headers and status codes, and hypermedia as the engine of application state.' },
    { level: 'intermediate', question: 'Why does statelessness help horizontal scaling?', answer: 'Because no instance holds client session state, a load balancer can send any request to any instance, and instances can be added, restarted or removed without losing user context.' },
    { level: 'intermediate', question: 'What is HATEOAS and why do few public APIs implement it fully?', answer: 'It means responses carry links to the actions allowed next; most teams instead share an OpenAPI contract and generate typed clients, so runtime link-following adds payload and complexity with little benefit.' },
    { level: 'advanced', question: 'Describe the Richardson Maturity Model levels.', answer: 'Level 0 tunnels everything through one endpoint, level 1 introduces separate resources, level 2 uses HTTP methods and status codes correctly, and level 3 adds hypermedia controls.' },
    { level: 'scenario', question: 'A team stores a multi-step checkout wizard in server memory and sees random failures after adding a second instance. What do you change?', answer: 'Move the wizard state into a persisted draft resource or a shared store keyed by user, or carry it in the client, so every request is independent of which instance serves it.' },
    { level: 'production', question: 'Is an API that only uses POST /api with an action field RESTful? Explain.', answer: 'No; it is RPC over HTTP because resources are not addressed by URIs and methods lose their meaning, so caches, retries and tooling cannot rely on GET being safe or PUT being idempotent.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Resources', task: 'List the resources and their URIs for a library system with books, members and loans.', expected: 'URIs use plural nouns and no verbs.' },
    { level: 'intermediate', title: 'Links', task: 'Add state-dependent _links to a ticket resource with open and closed states.', expected: 'Closed tickets offer only reopen.' },
    { level: 'advanced', title: 'Scale', task: 'Refactor a session-based counter API so two instances return consistent results.', expected: 'State moved to a shared store.' },
  ],
  quiz: [
    { question: 'What does the Accept header choose?', options: ['The resource', 'The representation', 'The method'], answer: 1, explanation: 'Content negotiation picks the representation format.' },
    { question: 'Which constraint lets any instance handle any request?', options: ['Cacheable', 'Stateless', 'Code on demand'], answer: 1, explanation: 'Stateless servers keep no per-client session.' },
    { question: 'HATEOAS responses contain?', options: ['SQL queries', 'Links to allowed actions', 'Session ids'], answer: 1, explanation: 'Hypermedia links describe what the client can do next.' },
  ],
  diagrams: [],
};
