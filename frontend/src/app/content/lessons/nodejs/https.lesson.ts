import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'nodejs',
  topicId: 'https',
  title: 'https',
  level: 'intermediate',
  minutes: 16,
  summary: 'HTTPS in Node.js 24: what TLS provides, certificates and private keys, creating a server with node:https, local development certificates, TLS termination at a reverse proxy, HSTS and redirecting HTTP to HTTPS, and making outbound HTTPS requests with fetch, timeouts and certificate validation.',

  definition: [
    'HTTPS is HTTP sent over a TLS connection, which encrypts traffic, protects it from tampering and proves the server\'s identity with a certificate signed by a trusted certificate authority.',
  ],
  why: [
    'Browsers mark plain HTTP sites as not secure, secure cookies and many web APIs require HTTPS, and without TLS anyone on the network path can read passwords and tokens.',
  ],
  internals: [
    'A TLS server needs a private key and a certificate chain; `https.createServer({ key, cert }, handler)` takes the same handler as `http.createServer`.',
    'In production, TLS is usually terminated by a reverse proxy or load balancer (Nginx, a cloud load balancer) that forwards plain HTTP to Node on a private network.',
    'Behind a proxy, the original scheme arrives in the `X-Forwarded-Proto` header; only trust it when the request really comes from your proxy.',
    'HSTS (`Strict-Transport-Security`) tells browsers to use HTTPS only for this host for a period, preventing downgrade attacks after the first visit.',
    'Outbound `fetch` verifies certificates by default; setting `rejectUnauthorized: false` or `NODE_TLS_REJECT_UNAUTHORIZED=0` disables that protection and must never reach production.',
  ],
  syntax: [
    {
      title: 'Generate a local development certificate',
      level: 'beginner',
      language: 'bash',
      code: `# development only: a self-signed certificate valid for localhost
openssl req -x509 -newkey rsa:2048 -nodes -days 30 \\
  -keyout localhost-key.pem -out localhost-cert.pem -subj "/CN=localhost"`,
    },
  ],
  examples: [
    {
      title: 'A minimal HTTPS server',
      level: 'beginner',
      language: 'javascript',
      filename: 'https-server.js',
      code: `const https = require('node:https');
const fs = require('node:fs');

const options = {
  key: fs.readFileSync('localhost-key.pem'),
  cert: fs.readFileSync('localhost-cert.pem'),
};

https.createServer(options, (req, res) => {
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ secure: req.socket.encrypted === true }));
}).listen(8443, () => console.log('https://localhost:8443'));

// In another terminal:
//   curl --cacert localhost-cert.pem https://localhost:8443`,
      output: `https://localhost:8443
{"secure":true}   (printed by curl)`,
      steps: [
        'The key and certificate come from the openssl command above; never commit real private keys to Git.',
        '`req.socket.encrypted` is true for TLS connections.',
        '`--cacert` tells curl to trust this one self-signed certificate instead of turning off verification with `-k`.',
      ],
    },
    {
      title: 'Outbound requests with status checks and timeouts',
      level: 'intermediate',
      language: 'javascript',
      filename: 'outbound.js',
      code: `const http = require('node:http');

// A local stand-in for a remote API: /slow answers after 300 ms
const api = http.createServer((req, res) => {
  const reply = () => { res.writeHead(req.url === '/missing' ? 404 : 200, { 'Content-Type': 'application/json' }); res.end('{"ok":true}'); };
  if (req.url === '/slow') setTimeout(reply, 300); else reply();
});

async function getJson(url, timeoutMs) {
  const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
  if (!res.ok) throw new Error(\`Upstream responded \${res.status}\`);   // fetch does not throw on 4xx/5xx
  return res.json();
}

api.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${api.address().port}\`;
  for (const path of ['/fast', '/missing', '/slow']) {
    try {
      console.log(path, await getJson(base + path, 100));
    } catch (err) {
      console.log(path, err.name === 'TimeoutError' ? 'timed out' : err.message);
    }
  }
  api.closeAllConnections();
  api.close();
});`,
      output: `/fast { ok: true }
/missing Upstream responded 404
/slow timed out`,
      runnable: true,
      steps: [
        'The same code works for `https://` URLs; fetch validates the remote certificate automatically.',
        '`fetch` only rejects on network failures, so check `res.ok` yourself.',
        '`AbortSignal.timeout` cancels a request that takes too long, so a slow dependency cannot hold your request handlers forever.',
      ],
    },
    {
      title: 'Redirect to HTTPS and send HSTS behind a proxy',
      level: 'advanced',
      language: 'javascript',
      filename: 'force-https.js',
      code: `const http = require('node:http');

const TRUSTED_PROXIES = new Set(['127.0.0.1', '::ffff:127.0.0.1']);

function isHttps(req) {
  if (req.socket.encrypted) return true;
  // only believe X-Forwarded-Proto when the connection comes from our proxy
  return TRUSTED_PROXIES.has(req.socket.remoteAddress) && req.headers['x-forwarded-proto'] === 'https';
}

const server = http.createServer((req, res) => {
  if (!isHttps(req)) {
    res.writeHead(308, { Location: \`https://tuc.example\${req.url}\` });   // fixed host, never the Host header
    return res.end();
  }
  res.writeHead(200, { 'Strict-Transport-Security': 'max-age=31536000; includeSubDomains' });
  res.end('secure content');
});

server.listen(0, '127.0.0.1', async () => {
  const url = \`http://127.0.0.1:\${server.address().port}/courses?page=2\`;
  let res = await fetch(url, { redirect: 'manual' });
  console.log('plain http ->', res.status, res.headers.get('location'));
  res = await fetch(url, { headers: { 'X-Forwarded-Proto': 'https' } });
  console.log('via proxy  ->', res.status, res.headers.get('strict-transport-security'));
  server.close();
});`,
      output: `plain http -> 308 https://tuc.example/courses?page=2
via proxy  -> 200 max-age=31536000; includeSubDomains`,
      runnable: true,
      steps: [
        '308 keeps the method and body, unlike 301, which clients may change to GET.',
        'The redirect uses a configured host name; copying the request\'s Host header would allow open-redirect and cache-poisoning tricks.',
        'HSTS is only meaningful over HTTPS; once a browser has seen it, it refuses plain HTTP to this host for a year.',
      ],
    },
  ],
  lineByLine: [
    { code: 'process.env.NODE_TLS_REJECT_UNAUTHORIZED = \'0\'', note: 'Disables certificate checks for every request in the process, allowing man-in-the-middle attacks.' },
    { code: 'res.redirect(\'https://\' + req.headers.host + req.url)', note: 'A forged Host header turns this into an open redirect; use a configured host name.' },
  ],
  realWorld: [
    'The TUC API runs plain HTTP on port 3000 inside a private network; the load balancer holds the certificate, redirects HTTP to HTTPS and the API adds an HSTS header to every response.',
  ],
  mistakes: [
    { mistake: 'Committing private keys or .pem files.', fix: 'Keep them in a secret store and add them to .gitignore.' },
    { mistake: 'Trusting X-Forwarded-Proto from any client.', fix: 'Only trust it from known proxy addresses.' },
  ],
  bestPractices: [
    'Terminate TLS at a managed proxy and automate certificate renewal.',
    'Never disable certificate verification to "fix" an error.',
    'Add a timeout to every outbound request.',
  ],
  interview: [
    { level: 'beginner', question: 'What does HTTPS add on top of HTTP?', answer: 'TLS provides confidentiality through encryption, integrity so data cannot be altered in transit, and server authentication through a certificate chain that the client verifies against trusted authorities.' },
    { level: 'beginner', question: 'What does a Node HTTPS server need to start?', answer: 'A private key and a certificate, usually with the intermediate chain, passed as `key` and `cert` options to `https.createServer`, plus a handler identical to an HTTP server\'s.' },
    { level: 'intermediate', question: 'What is TLS termination and why is it common in front of Node apps?', answer: 'A reverse proxy or load balancer decrypts HTTPS and forwards plain HTTP to the app; it centralises certificate management and renewal, offloads crypto work and lets the app stay simple.' },
    { level: 'intermediate', question: 'What is HSTS?', answer: 'The Strict-Transport-Security response header, which instructs browsers to use only HTTPS for the host for max-age seconds, so later visits cannot be downgraded to plain HTTP by an attacker.' },
    { level: 'advanced', question: 'Why is setting rejectUnauthorized to false dangerous?', answer: 'It accepts any certificate, including one presented by an attacker intercepting the connection, so encryption no longer proves who you are talking to; fix the trust chain or add the CA instead.' },
    { level: 'scenario', question: 'Your API calls a partner service over HTTPS and occasionally hangs for minutes. What do you change?', answer: 'Add a timeout with AbortSignal.timeout, check response status, retry idempotent calls with backoff, reuse connections with keep-alive, and add a circuit breaker so failures do not consume every request slot.' },
    { level: 'production', question: 'How do you serve HTTPS correctly when Node runs behind a load balancer?', answer: 'Terminate TLS at the balancer, redirect HTTP to HTTPS there, configure the app to trust only the proxy\'s forwarded headers, mark cookies Secure, and add HSTS once HTTPS works everywhere.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Local', task: 'Run an HTTPS server with a self-signed certificate and call it with curl --cacert.', expected: 'No -k flag needed.' },
    { level: 'intermediate', title: 'Client', task: 'Write getJson with a timeout and one retry for 503 responses.', expected: 'Retries once, then fails clearly.' },
    { level: 'advanced', title: 'Proxy', task: 'Add HTTPS redirect and HSTS to a small server, trusting only 127.0.0.1.', expected: 'Forged headers from other IPs are ignored.' },
  ],
  quiz: [
    { question: 'Which header keeps browsers on HTTPS for future visits?', options: ['X-Forwarded-Proto', 'Strict-Transport-Security', 'Upgrade-Insecure-Requests'], answer: 1, explanation: 'HSTS tells the browser to refuse plain HTTP for this host until max-age expires.' },
    { question: 'Does fetch reject on a 500 response?', options: ['Yes', 'No, check res.ok', 'Only for HTTPS'], answer: 1, explanation: 'fetch rejects only for network errors or aborts; HTTP error statuses resolve normally.' },
    { question: 'Where is TLS usually terminated in production?', options: ['Inside every route', 'At a reverse proxy or load balancer', 'In the browser'], answer: 1, explanation: 'The proxy holds the certificate and forwards traffic to the app over a private network.' },
  ],
  diagrams: [],
};
