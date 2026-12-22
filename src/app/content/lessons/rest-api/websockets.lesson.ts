import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'rest-api',
  topicId: 'websockets',
  title: 'WebSockets',
  level: 'advanced',
  minutes: 18,
  summary: 'How WebSockets give browsers and servers a persistent, full-duplex connection: the HTTP Upgrade handshake and Sec-WebSocket-Accept, frames, masking, opcodes and close codes, building on the protocol with Socket.IO and Spring WebSocket, authenticating connections, and scaling across many server instances.',

  definition: [
    'WebSocket (RFC 6455) is a protocol that upgrades one HTTP/1.1 connection into a long-lived, bidirectional channel over which client and server exchange framed text or binary messages at any time.',
  ],
  why: [
    'Polling wastes requests and adds latency; WebSockets let the server push updates instantly and let the client send messages without a new HTTP request each time, which suits chat, collaboration, live dashboards and games.',
  ],
  internals: [
    'Handshake: the client sends GET with `Upgrade: websocket`, `Connection: Upgrade`, `Sec-WebSocket-Version: 13` and a random `Sec-WebSocket-Key`; the server answers 101 Switching Protocols with `Sec-WebSocket-Accept` = base64(SHA-1(key + 258EAFA5-E914-47DA-95CA-C5AB0DC85B11)).',
    'Frames: a FIN bit, an opcode (0x1 text, 0x2 binary, 0x8 close, 0x9 ping, 0xA pong), a mask bit and a payload length of 7 bits, 7+16 bits or 7+64 bits. Client-to-server frames must be masked with a 4-byte key; server frames are not.',
    'Closing: either side sends a close frame with a status code such as 1000 (normal), 1001 (going away) or 1008 (policy violation), and the other side echoes it before the TCP connection closes.',
    'Libraries: Node\'s `ws` package is the common raw server; Socket.IO adds rooms, acknowledgements, automatic reconnection and an HTTP long-polling fallback, but needs its own client. Spring offers raw WebSocket handlers and STOMP messaging with @MessageMapping.',
    'Security: check the Origin header (browsers do not apply CORS to WebSockets), authenticate during the handshake with a cookie or short-lived token, authorize each message, limit message size and rate, and use wss:// in production.',
    'Scaling: each connection is pinned to one server, so broadcasts across instances need a pub/sub backbone such as the Socket.IO Redis adapter or an external broker, plus sticky sessions when Socket.IO uses long polling. Node 22 and later also ship a global WebSocket client.',
  ],
  syntax: [
    {
      title: 'Spring WebSocket with STOMP',
      level: 'advanced',
      language: 'java',
      code: `@Configuration
@EnableWebSocketMessageBroker
class WebSocketConfig implements WebSocketMessageBrokerConfigurer {

  @Override
  public void registerStompEndpoints(StompEndpointRegistry registry) {
    registry.addEndpoint("/ws").setAllowedOrigins("https://tuc.example.com");
  }

  @Override
  public void configureMessageBroker(MessageBrokerRegistry registry) {
    registry.setApplicationDestinationPrefixes("/app");
    registry.enableSimpleBroker("/topic");
  }
}

@Controller
class StudyRoomController {

  @MessageMapping("/rooms/{topicId}/progress")
  @SendTo("/topic/rooms/{topicId}")
  ProgressUpdate progress(@DestinationVariable String topicId, ProgressUpdate update, Principal user) {
    return new ProgressUpdate(user.getName(), update.percent());
  }
}

record ProgressUpdate(String user, int percent) {}`,
    },
  ],
  examples: [
    {
      title: 'The handshake and frame format by hand',
      level: 'beginner',
      language: 'javascript',
      filename: 'frames.js',
      code: `const crypto = require('node:crypto');

const GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const acceptFor = (key) => crypto.createHash('sha1').update(key + GUID).digest('base64');

function encodeText(text, mask) {
  const payload = Buffer.from(text);
  if (payload.length > 125) throw new Error('this demo supports payloads up to 125 bytes');
  const header = Buffer.from([0x81, (mask ? 0x80 : 0) | payload.length]);
  if (!mask) return Buffer.concat([header, payload]);
  return Buffer.concat([header, mask, payload.map((byte, i) => byte ^ mask[i % 4])]);
}

function decode(frame) {
  const fin = (frame[0] & 0x80) !== 0;
  const opcode = frame[0] & 0x0f;
  const masked = (frame[1] & 0x80) !== 0;
  const length = frame[1] & 0x7f;
  const start = masked ? 6 : 2;
  let payload = frame.subarray(start, start + length);
  if (masked) {
    const mask = frame.subarray(2, 6);
    payload = payload.map((byte, i) => byte ^ mask[i % 4]);
  }
  return { fin, opcode, masked, length, payload };
}

const hex = (buf) => [...buf].map((b) => b.toString(16).padStart(2, '0')).join(' ');

console.log(\`Sec-WebSocket-Accept: \${acceptFor('dGhlIHNhbXBsZSBub25jZQ==')}\`);
const serverFrame = encodeText('Hello');
const clientFrame = encodeText('Hello', Buffer.from([0x37, 0xfa, 0x21, 0x3d]));
console.log(\`server -> client (unmasked): \${hex(serverFrame)}\`);
console.log(\`client -> server (masked): \${hex(clientFrame)}\`);
const d = decode(clientFrame);
console.log(\`decoded: fin=\${d.fin} opcode=\${d.opcode} masked=\${d.masked} length=\${d.length} text=\${d.payload.toString()}\`);
const close = decode(Buffer.from([0x88, 0x02, 0x03, 0xe8]));
console.log(\`close frame: opcode=\${close.opcode} code=\${close.payload.readUInt16BE(0)}\`);`,
      output: `Sec-WebSocket-Accept: s3pPLMBiTxaQ9kYGzzhZRbK+xOo=
server -> client (unmasked): 81 05 48 65 6c 6c 6f
client -> server (masked): 81 85 37 fa 21 3d 7f 9f 4d 51 58
decoded: fin=true opcode=1 masked=true length=5 text=Hello
close frame: opcode=8 code=1000`,
      runnable: true,
      steps: [
        'Run with `node frames.js`; it uses only Node built-ins.',
        'The key and accept value are the worked example from RFC 6455 section 1.3, and the frames match its section 5.7 examples, so the output can be checked against the standard.',
        '0x81 means FIN plus opcode 1 (text); in the client frame the second byte 0x85 sets the mask bit plus length 5, and each payload byte is XORed with the 4-byte mask. Real libraries also handle 16- and 64-bit lengths, fragmentation and ping/pong.',
      ],
    },
    {
      title: 'A minimal WebSocket echo server with the built-in client',
      level: 'intermediate',
      language: 'javascript',
      filename: 'echo-server.js',
      code: `const http = require('node:http');
const crypto = require('node:crypto');

const GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const frame = (opcode, payload) => Buffer.concat([Buffer.from([0x80 | opcode, payload.length]), payload]);

const server = http.createServer((req, res) => {
  res.writeHead(426, { Upgrade: 'websocket', 'Content-Type': 'text/plain' });
  res.end('Upgrade required');
});

server.on('upgrade', (req, socket) => {
  if (req.url !== '/echo' || req.headers.upgrade?.toLowerCase() !== 'websocket') return socket.destroy();
  const accept = crypto.createHash('sha1').update(req.headers['sec-websocket-key'] + GUID).digest('base64');
  socket.write(['HTTP/1.1 101 Switching Protocols', 'Upgrade: websocket', 'Connection: Upgrade', \`Sec-WebSocket-Accept: \${accept}\`, '', ''].join('\\r\\n'));

  let buffered = Buffer.alloc(0);
  socket.on('data', (chunk) => {
    buffered = Buffer.concat([buffered, chunk]);
    while (buffered.length >= 6) {
      const opcode = buffered[0] & 0x0f;
      const length = buffered[1] & 0x7f;
      if (length > 125) return socket.destroy();
      const total = 6 + length;
      if (buffered.length < total) break;
      const mask = buffered.subarray(2, 6);
      const payload = buffered.subarray(6, total).map((byte, i) => byte ^ mask[i % 4]);
      buffered = buffered.subarray(total);
      if (opcode === 0x1) {
        console.log(\`server got: \${payload.toString()}\`);
        socket.write(frame(0x1, Buffer.from(payload.toString().toUpperCase())));
      } else if (opcode === 0x9) {
        socket.write(frame(0xa, payload));
      } else if (opcode === 0x8) {
        console.log(\`server got close \${payload.readUInt16BE(0)} \${payload.subarray(2).toString()}\`);
        socket.end(frame(0x8, payload));
      }
    }
  });
});

server.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  const plain = await fetch(\`\${base}/echo\`);
  console.log(\`GET without upgrade: \${plain.status} \${await plain.text()}\`);

  const words = ['hello', 'tuc'];
  const ws = new WebSocket(\`\${base.replace('http', 'ws')}/echo\`);
  const sendNext = () => {
    const word = words.shift();
    console.log(\`client sent: \${word}\`);
    ws.send(word);
  };
  ws.addEventListener('open', sendNext);
  ws.addEventListener('message', (event) => {
    console.log(\`client got: \${event.data}\`);
    if (words.length) sendNext();
    else ws.close(1000, 'done');
  });
  ws.addEventListener('close', (event) => {
    console.log(\`client closed: \${event.code} \${event.reason} clean=\${event.wasClean}\`);
    server.close();
  });
});`,
      output: `GET without upgrade: 426 Upgrade required
client sent: hello
server got: hello
client got: HELLO
client sent: tuc
server got: tuc
client got: TUC
server got close 1000 done
client closed: 1000 done clean=true`,
      runnable: true,
      steps: [
        'Run with `node echo-server.js` on Node 22 or later, which provides the global WebSocket client; the server uses only node:http and node:crypto.',
        'The \'upgrade\' event hands over the raw TCP socket after the HTTP handshake; from then on the server reads masked client frames, answers pings with pongs, and echoes the close frame to finish the closing handshake.',
        'The client sends the next word only after each reply, so the log order is deterministic. This server is for learning only: production code uses the ws package, which handles long payloads, fragmentation, limits and compression.',
      ],
    },
    {
      title: 'Socket.IO with authentication, rooms and the Redis adapter',
      level: 'advanced',
      language: 'javascript',
      filename: 'realtime.js',
      code: `const { createServer } = require('node:http');
const { Server } = require('socket.io');
const { createClient } = require('redis');
const { createAdapter } = require('@socket.io/redis-adapter');
const { verifyAccessToken } = require('./auth/tokens');
const { app } = require('./app');

async function start() {
  const httpServer = createServer(app);
  const io = new Server(httpServer, {
    cors: { origin: ['https://tuc.example.com'], credentials: true },
    maxHttpBufferSize: 16 * 1024,
  });

  const pubClient = createClient({ url: process.env.REDIS_URL });
  const subClient = pubClient.duplicate();
  await Promise.all([pubClient.connect(), subClient.connect()]);
  io.adapter(createAdapter(pubClient, subClient));

  io.use((socket, next) => {
    try {
      socket.data.user = verifyAccessToken(socket.handshake.auth.token);
      next();
    } catch {
      next(new Error('unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    socket.on('room:join', (topicId, ack) => {
      if (!/^[a-z0-9-]+$/.test(topicId)) return ack({ ok: false, error: 'invalid topic' });
      socket.join(\`topic:\${topicId}\`);
      ack({ ok: true });
    });
    socket.on('quiz:progress', ({ topicId, percent }) => {
      if (!socket.rooms.has(\`topic:\${topicId}\`) || typeof percent !== 'number') return;
      socket.to(\`topic:\${topicId}\`).emit('quiz:progress', { user: socket.data.user.displayName, percent });
    });
  });

  httpServer.listen(process.env.PORT ?? 3000);
}
start();`,
      output: `Instance A: asha connected, joined topic:jwt
Instance B: ravi connected, joined topic:jwt
asha emits quiz:progress { topicId: 'jwt', percent: 60 }
ravi (connected to instance B) receives quiz:progress { user: 'Asha', percent: 60 }`,
      steps: [
        'Install `socket.io`, `redis` and `@socket.io/redis-adapter`, run Redis, and start two instances behind a load balancer with sticky sessions; the output is an illustrative trace.',
        'The io.use middleware authenticates once during the handshake with a short-lived access token from the client\'s auth payload, and every event handler still checks its input and room membership.',
        'The Redis adapter publishes room broadcasts to every instance, so a learner connected to instance A reaches a learner on instance B; maxHttpBufferSize caps message size.',
      ],
    },
  ],
  lineByLine: [
    { code: '`Sec-WebSocket-Accept: base64(sha1(key + GUID))`', note: 'Proves the server understood the WebSocket handshake.' },
    { code: '`server.on(\'upgrade\', (req, socket) => ...)`', note: 'Takes over the raw socket after an Upgrade request.' },
    { code: '`io.adapter(createAdapter(pubClient, subClient))`', note: 'Shares Socket.IO broadcasts across instances through Redis.' },
  ],
  realWorld: [
    'TUC could use WebSockets for a live study room where learners in the same topic see each other\'s quiz progress; one-way notifications are better served by Server-Sent Events.',
  ],
  mistakes: [
    { mistake: 'Accepting connections from any Origin.', fix: 'Check Origin and authenticate in the handshake.' },
    { mistake: 'Broadcasting only to sockets on the local instance.', fix: 'Use a pub/sub adapter or broker.' },
    { mistake: 'Not detecting dead connections.', fix: 'Use ping/pong heartbeats and reconnect with backoff.' },
  ],
  bestPractices: [
    'Authenticate during the handshake and check Origin.',
    'Send heartbeats and reconnect with backoff.',
    'Share broadcasts across instances through pub/sub.',
  ],
  interview: [
    { level: 'beginner', question: 'How does the WebSocket opening handshake work?', answer: 'The client sends an HTTP GET with Upgrade: websocket and a random Sec-WebSocket-Key; the server replies 101 Switching Protocols with Sec-WebSocket-Accept, the base64 SHA-1 of the key plus a fixed GUID.' },
    { level: 'beginner', question: 'Why are client-to-server WebSocket frames masked?', answer: 'Masking with a random per-frame key prevents attackers from making browser traffic look like crafted HTTP to intermediaries, which protects caching proxies from cache-poisoning attacks.' },
    { level: 'intermediate', question: 'When would you choose WebSockets over Server-Sent Events?', answer: 'When both sides send frequent messages with low latency, such as chat, multiplayer games or collaborative editing; for one-way server updates, SSE is simpler and works over plain HTTP.' },
    { level: 'intermediate', question: 'What does Socket.IO add on top of WebSockets?', answer: 'Automatic reconnection, rooms and namespaces, acknowledgements, event names, and a long-polling fallback, using its own protocol so it needs the Socket.IO client on both ends.' },
    { level: 'advanced', question: 'How do you scale a WebSocket server horizontally?', answer: 'Run several instances behind a load balancer that supports upgrades, share broadcasts through Redis pub/sub or a broker, use sticky sessions when long polling is involved, and plan for connection limits per instance.' },
    { level: 'scenario', question: 'How do you authenticate WebSocket connections?', answer: 'During the handshake, using a session cookie with an Origin check or a short-lived token sent in the first message or Socket.IO auth payload, and then authorize every incoming message.' },
    { level: 'production', question: 'Users report that live updates stop after some minutes of inactivity. What do you investigate?', answer: 'Idle timeouts on proxies and load balancers, missing ping/pong heartbeats, and client reconnection logic; send periodic pings and reconnect with exponential backoff and jitter.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Frames', task: 'Encode and decode masked and unmasked text frames by hand.', expected: 'Output matches the RFC examples.' },
    { level: 'intermediate', title: 'Echo', task: 'Build a WebSocket echo server that completes the closing handshake.', expected: 'The client reports a clean close.' },
    { level: 'advanced', title: 'Scale', task: 'Broadcast to rooms across two Socket.IO instances with authentication.', expected: 'Learners on different instances receive events.' },
  ],
  quiz: [
    { question: 'What status code does a successful handshake return?', options: ['200', '101', '204'], answer: 1, explanation: '101 Switching Protocols completes the upgrade.' },
    { question: 'Which frames must be masked?', options: ['Server to client', 'Client to server', 'Both'], answer: 1, explanation: 'RFC 6455 requires clients to mask frames.' },
    { question: 'What is opcode 0x8?', options: ['Ping', 'Close', 'Binary'], answer: 1, explanation: '0x8 is the close frame.' },
  ],
  diagrams: [],
};
