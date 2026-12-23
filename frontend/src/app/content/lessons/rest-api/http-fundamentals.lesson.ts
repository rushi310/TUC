import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'rest-api',
  topicId: 'http-fundamentals',
  title: 'HTTP Fundamentals',
  level: 'beginner',
  minutes: 14,
  summary: 'The protocol every REST API rides on: the client-server model, what a raw HTTP/1.1 message looks like on the wire, how HTTP/2 and HTTP/3 change transport but not semantics, why HTTP is stateless, and the DNS and TLS steps that happen before the first byte of a request is sent.',

  definition: [
    'HTTP (Hypertext Transfer Protocol) is a text-based, request-response application protocol: a client sends a request with a method, target, headers and optional body, and a server returns a response with a status code, headers and optional body.',
  ],
  why: [
    'Every Angular HttpClient call, Express route and Spring controller is HTTP underneath; debugging CORS errors, caching bugs or 401 loops is far easier when you can read the raw messages.',
  ],
  internals: [
    'Client-server: the client (browser, mobile app, curl, another service) always starts the exchange; the server only answers. One TCP or QUIC connection can carry many request-response pairs.',
    'HTTP/1.1 (RFC 9112): plain text lines ending in CRLF, a blank line, then the body; persistent connections by default; the Host header is mandatory.',
    'HTTP/2 (RFC 9113): the same methods, headers and status codes, but binary frames, header compression (HPACK) and many concurrent streams on one TLS connection. HTTP/3 (RFC 9114) runs the same semantics over QUIC on UDP, avoiding TCP head-of-line blocking.',
    'Stateless: each request must carry everything the server needs (credentials, ids, parameters); state that persists between requests lives in cookies, tokens or the database, not in the connection.',
    'Before the request: DNS resolves the host name to an IP address, TCP (or QUIC) connects, TLS negotiates keys and verifies the server certificate, and only then is the HTTP message sent encrypted.',
  ],
  syntax: [
    {
      title: 'Shape of an HTTP message',
      level: 'beginner',
      language: 'text',
      code: `GET /api/v1/students?page=2 HTTP/1.1        ← request line: method, target, version
Host: api.example.com                       ← headers
Accept: application/json
                                            ← empty line
HTTP/1.1 200 OK                             ← status line
Content-Type: application/json
Content-Length: 27

{"items":[],"page":2}                       ← body`,
    },
  ],
  examples: [
    {
      title: 'Reading a response with curl -i',
      level: 'beginner',
      language: 'bash',
      filename: 'curl-health.sh',
      code: `curl -i http://localhost:3000/api/v1/health`,
      output: `HTTP/1.1 200 OK
X-Powered-By: Express
Content-Type: application/json; charset=utf-8
Content-Length: 15
Connection: keep-alive
{"status":"up"}`,
      steps: [
        'This assumes a local Express 5 server with a /api/v1/health route returning `{ status: \'up\' }`; the ETag, Date and Keep-Alive headers are omitted, and the blank line before the body is not shown.',
        '`-i` prints the status line and headers before the body, which is the fastest way to see what a server really returns.',
        'The status line holds the protocol version, the numeric status code and a reason phrase.',
      ],
    },
    {
      title: 'A raw HTTP/1.1 exchange over a socket',
      level: 'intermediate',
      language: 'javascript',
      filename: 'raw-http.js',
      code: `const http = require('node:http');
const net = require('node:net');

const server = http.createServer((req, res) => {
  const body = JSON.stringify({ status: 'up', method: req.method, path: req.url });
  res.writeHead(200, { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) });
  res.end(body);
});
server.listen(0, '127.0.0.1', () => {
  const socket = net.connect(server.address().port, '127.0.0.1', () => {
    socket.write('GET /health HTTP/1.1\\r\\nHost: localhost\\r\\nConnection: close\\r\\n\\r\\n');
  });
  let raw = '';
  socket.on('data', (chunk) => (raw += chunk));
  socket.on('end', () => {
    const [head, body] = raw.split('\\r\\n\\r\\n');
    for (const line of head.split('\\r\\n')) if (!line.startsWith('Date:')) console.log(line);
    console.log('body', body);
    server.close();
  });
});`,
      output: `HTTP/1.1 200 OK
Content-Type: application/json
Content-Length: 47
Connection: close
body {"status":"up","method":"GET","path":"/health"}`,
      runnable: true,
      steps: [
        'The client writes the request by hand: a request line, a Host header, `Connection: close` and an empty line marked by two CRLF pairs.',
        'The response is split at the first blank line into the head and the body; the Date header is skipped because it changes on every run.',
        'Because the client asked to close the connection, the server answers with `Connection: close` and ends the socket, which fires the `end` event.',
      ],
    },
    {
      title: 'Seeing DNS, TLS and HTTP/2 in curl -v',
      level: 'advanced',
      language: 'bash',
      filename: 'curl-verbose.sh',
      code: `curl -sv --http2 https://api.example.com/v1/health -o /dev/null 2>&1 | grep -E '^\\* (Trying|Connected|SSL connection|ALPN)|^[<>] (GET|HTTP|alt-svc)'`,
      output: `* Trying 93.184.215.14:443...
* Connected to api.example.com (93.184.215.14) port 443
* ALPN: server accepted h2
* SSL connection using TLSv1.3 / TLS_AES_256_GCM_SHA384
> GET /v1/health HTTP/2
< HTTP/2 200
< alt-svc: h3=":443"; ma=86400`,
      steps: [
        'The host and IP address are illustrative, and the exact wording of curl\'s verbose lines varies between curl versions.',
        'The lines show the order: DNS gave an address, TCP connected, TLS 1.3 negotiated with ALPN choosing h2, and only then was the request sent.',
        '`alt-svc: h3` advertises HTTP/3, so a capable client may use QUIC on later requests; methods, headers and status codes stay the same.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Treating HTTP/2 as a new API style', note: 'Semantics are unchanged; only framing and transport differ.' },
    { code: 'Storing per-user state in server memory between requests', note: 'Breaks with multiple instances; keep requests self-contained.' },
    { code: 'Ignoring the Host header', note: 'HTTP/1.1 requires it; virtual hosts depend on it.' },
  ],
  realWorld: [
    'TUC\'s planned API is plain HTTPS: the Angular app sends JSON requests to /api/v1 and the server answers with status codes and JSON bodies.',
  ],
  mistakes: [
    { mistake: 'Serving an API over plain HTTP in production.', fix: 'Use HTTPS so credentials and data are encrypted.' },
    { mistake: 'Assuming one request per TCP connection.', fix: 'Connections are reused; plan for keep-alive.' },
  ],
  bestPractices: [
    'Inspect real traffic in DevTools or curl.',
    'Always use HTTPS in production.',
    'Design every request to be self-contained.',
  ],
  interview: [
    { level: 'beginner', question: 'What does it mean that HTTP is stateless?', answer: 'Each request is processed independently and must carry all needed information, such as credentials and identifiers; any continuity comes from cookies, tokens or stored data, not the protocol.' },
    { level: 'beginner', question: 'What are the parts of an HTTP request?', answer: 'A request line with method, target and version, header fields, an empty line, and an optional body whose type and length are described by headers.' },
    { level: 'intermediate', question: 'How do HTTP/1.1, HTTP/2 and HTTP/3 differ?', answer: 'They share methods, status codes and headers; HTTP/1.1 is text over TCP, HTTP/2 is binary multiplexed streams over TCP, and HTTP/3 uses QUIC over UDP.' },
    { level: 'intermediate', question: 'What happens before an HTTPS request reaches the server application?', answer: 'The client resolves the name with DNS, opens a TCP or QUIC connection, completes a TLS handshake that verifies the certificate and agrees keys, then sends the encrypted request.' },
    { level: 'advanced', question: 'Why is the Host header required in HTTP/1.1?', answer: 'One IP address can serve many sites, so the server needs the Host header to choose the right virtual host and certificate configuration.' },
    { level: 'scenario', question: 'A colleague says the API is slow because each request opens a new connection. How do you check and fix it?', answer: 'Inspect the Connection headers and timings in DevTools or curl -v, enable keep-alive or HTTP/2 on the server or proxy, and reuse HTTP agents in server-to-server calls.' },
    { level: 'production', question: 'A mobile client and a browser get different responses from the same URL. What would you investigate?', answer: 'Compare their raw requests: Accept, Accept-Language, Authorization, cookies and caching headers often differ, and a proxy may vary responses on them.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Raw', task: 'Send a raw request with net and print the response head.', expected: 'Lines explained.' },
    { level: 'intermediate', title: 'Trace', task: 'Run curl -v against an HTTPS site and label DNS, TLS and HTTP steps.', expected: 'Steps labelled.' },
    { level: 'advanced', title: 'Compare', task: 'Compare one page over HTTP/1.1 and HTTP/2 in DevTools.', expected: 'Differences noted.' },
  ],
  quiz: [
    { question: 'What separates headers from the body?', options: ['A comma', 'An empty line', 'A semicolon'], answer: 1, explanation: 'An empty line (CRLF CRLF) ends the header section, and the body starts after it.' },
    { question: 'Which version runs over QUIC?', options: ['HTTP/1.1', 'HTTP/2', 'HTTP/3'], answer: 2, explanation: 'HTTP/3 runs over QUIC, which is based on UDP, instead of TCP.' },
    { question: 'Stateless means?', options: ['No cookies allowed', 'Each request is self-contained', 'No database'], answer: 1, explanation: 'Requests stand alone.' },
  ],
  diagrams: ['browser-to-api'],
};
