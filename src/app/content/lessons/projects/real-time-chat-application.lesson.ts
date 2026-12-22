import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'projects',
  topicId: 'real-time-chat-application',
  title: 'Real-time Chat Application',
  level: 'advanced',
  minutes: 1500,
  summary: 'Build a real-time chat application: WebSocket connections authenticated with JWT, rooms and direct messages, ordered delivery with sequence numbers, de-duplication of retries, history with cursor pagination, presence and typing indicators, rate limiting, reconnection with resync, and horizontal scaling with a pub/sub adapter.',

  definition: [
    'A real-time chat application delivers messages between users within milliseconds over long-lived connections (WebSocket, usually through Socket.IO), persists history, and shows presence; the interesting work is keeping ordering, delivery and authorisation correct when connections drop and servers multiply.',
  ],
  why: [
    'Chat is the standard project for demonstrating event-driven back ends and Node\'s strength with many concurrent connections; system design interviews frequently ask for a chat design, and having built one lets you answer from experience.',
  ],
  internals: [
    'Requirements: one-to-one and group rooms (for example one per TUC batch); send, edit and delete own messages; history with infinite scroll; online presence and typing indicators; read receipts; attachments through upload URLs; moderation for admins; notifications for offline users.',
    'Connection lifecycle: the client connects with an access token in the handshake auth payload, the server verifies it before accepting, joins the socket to rooms the user belongs to, and disconnects sockets when the token expires unless the client re-authenticates.',
    'Message model: messages (room_id, seq unique per room, sender_id, client_message_id, text, created_at, edited_at, deleted flag); the server assigns seq, so all clients see the same order; the (sender, client_message_id) pair makes resends idempotent.',
    'Delivery and resync: the server acknowledges each message with its seq; clients track the last seq per room and, after reconnecting or detecting a gap, request messages after that seq over HTTP before resuming live updates.',
    'Scaling: Socket.IO with a Redis (or other pub/sub) adapter broadcasts across instances; sticky sessions are needed when HTTP long-polling fallback is enabled; history lives in MongoDB or PostgreSQL with an index on (room_id, seq); presence is kept in Redis with expiry.',
    'Abuse and limits: per-user token-bucket rate limits on sends, maximum message size, room membership checks on every event, content moderation hooks and blocking; never broadcast a payload to a room without checking that the sender belongs to it.',
  ],
  syntax: [
    {
      title: 'Event contract',
      level: 'advanced',
      language: 'text',
      code: `client -> server   room:join      { roomId }                         ack { ok, lastSeq }
client -> server   message:send   { roomId, clientMessageId, text }  ack { seq } | { error }
server -> room     message:new    { roomId, seq, senderId, text, createdAt }
client -> server   typing         { roomId }                         (throttled to 1 per 3 s)
server -> room     presence       { userId, online }
HTTP GET /api/v1/rooms/:roomId/messages?before=<seq>&limit=50   history page (newest first)
HTTP GET /api/v1/rooms/:roomId/messages?after=<seq>             resync after reconnect`,
    },
  ],
  examples: [
    {
      title: 'Rooms, ordering, de-duplication and history paging',
      level: 'beginner',
      language: 'javascript',
      filename: 'chat-hub.js',
      code: `// Node 24, no dependencies: the core of a chat server - rooms, ordered messages, de-duplication and history paging
class ChatHub {
  #rooms = new Map(); // roomId -> { members:Set, messages:[], seq, clientIds:Map }

  join(roomId, userId) {
    if (!this.#rooms.has(roomId)) this.#rooms.set(roomId, { members: new Set(), messages: [], seq: 0, clientIds: new Map() });
    this.#rooms.get(roomId).members.add(userId);
  }

  send(roomId, userId, clientMessageId, text) {
    const room = this.#rooms.get(roomId);
    if (!room?.members.has(userId)) return { error: 'NOT_A_MEMBER' };
    const trimmed = text.trim();
    if (!trimmed || trimmed.length > 2000) return { error: 'INVALID_TEXT' };
    const dedupeKey = \`\${userId}:\${clientMessageId}\`;
    if (room.clientIds.has(dedupeKey)) return { duplicate: true, message: room.clientIds.get(dedupeKey) }; // retry after a dropped ack
    const message = { seq: ++room.seq, userId, text: trimmed };
    room.messages.push(message);
    room.clientIds.set(dedupeKey, message);
    return { message };
  }

  // Cursor paging: messages strictly before \`beforeSeq\`, newest first, then returned oldest-first for display.
  history(roomId, userId, { beforeSeq = Infinity, limit = 2 } = {}) {
    const room = this.#rooms.get(roomId);
    if (!room?.members.has(userId)) return { error: 'NOT_A_MEMBER' };
    const page = room.messages.filter((m) => m.seq < beforeSeq).slice(-limit);
    return { messages: page, nextBefore: page.length && page[0].seq > 1 ? page[0].seq : null };
  }
}

const hub = new ChatHub();
hub.join('batch-fsj', 'asha');
hub.join('batch-fsj', 'rohan');
const fmt = (r) => JSON.stringify(r.message ? { seq: r.message.seq, dup: !!r.duplicate } : r);
console.log(fmt(hub.send('batch-fsj', 'asha', 'c1', 'Is the machine test on Friday?')));
console.log(fmt(hub.send('batch-fsj', 'rohan', 'c1', 'Yes, 10 am')));
console.log(fmt(hub.send('batch-fsj', 'asha', 'c1', 'Is the machine test on Friday?')));
console.log(fmt(hub.send('batch-fsj', 'asha', 'c2', '   ')));
console.log(fmt(hub.send('batch-fsj', 'neha', 'c1', 'hi')));
hub.send('batch-fsj', 'asha', 'c3', 'Thanks!');
let page = hub.history('batch-fsj', 'rohan');
console.log('latest:', page.messages.map((m) => \`\${m.seq}:\${m.text}\`).join(' | '), 'nextBefore', page.nextBefore);
page = hub.history('batch-fsj', 'rohan', { beforeSeq: page.nextBefore });
console.log('older :', page.messages.map((m) => \`\${m.seq}:\${m.text}\`).join(' | '), 'nextBefore', page.nextBefore);`,
      output: `{"seq":1,"dup":false}
{"seq":2,"dup":false}
{"seq":1,"dup":true}
{"error":"INVALID_TEXT"}
{"error":"NOT_A_MEMBER"}
latest: 2:Yes, 10 am | 3:Thanks! nextBefore 2
older : 1:Is the machine test on Friday? nextBefore null`,
      runnable: true,
      steps: [
        'Save as chat-hub.js and run node chat-hub.js (Node 18 or later; written for Node 24).',
        'The hub assigns seq per room, so every client renders messages in the same order regardless of network timing.',
        'Resending with the same clientMessageId returns the original message (dup: true) instead of a second copy, and history paging uses a seq cursor rather than an offset, so new messages do not shift pages.',
      ],
    },
    {
      title: 'Socket.IO server with JWT handshake and room checks',
      level: 'intermediate',
      language: 'javascript',
      filename: 'socket-server.js',
      code: `// Node 24, socket.io 4.x, jsonwebtoken 9 (illustrative; needs npm install socket.io jsonwebtoken)
const { createServer } = require('node:http');
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const { isMember, saveMessage } = require('./chat-repository'); // database access, not shown

const httpServer = createServer();
const io = new Server(httpServer, { cors: { origin: ['https://chat.example.in'] }, maxHttpBufferSize: 16 * 1024 });

io.use((socket, next) => {
  try {
    const token = socket.handshake.auth?.token;
    socket.data.user = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'], audience: 'chat' });
    next();
  } catch {
    next(new Error('UNAUTHENTICATED')); // the client receives a connect_error
  }
});

io.on('connection', (socket) => {
  const userId = socket.data.user.sub;

  socket.on('room:join', async ({ roomId }, ack) => {
    if (!(await isMember(roomId, userId))) return ack({ ok: false, error: 'NOT_A_MEMBER' });
    await socket.join(roomId);
    ack({ ok: true });
  });

  socket.on('message:send', async ({ roomId, clientMessageId, text }, ack) => {
    if (!socket.rooms.has(roomId)) return ack({ error: 'NOT_JOINED' });
    if (typeof text !== 'string' || !text.trim() || text.length > 2000) return ack({ error: 'INVALID_TEXT' });
    const msg = await saveMessage({ roomId, senderId: userId, clientMessageId, text: text.trim() }); // assigns seq, dedupes
    io.to(roomId).emit('message:new', msg);
    ack({ seq: msg.seq });
  });
});

httpServer.listen(process.env.PORT ?? 3000);`,
      output: `Behaviour (illustrative):
connect with a valid token -> connection; with no or bad token -> connect_error "UNAUTHENTICATED"
emit room:join for a room the user is not in -> ack { ok: false, error: "NOT_A_MEMBER" }
emit message:send after joining -> every socket in the room receives message:new, sender gets ack { seq: 42 }`,
      steps: [
        'Illustrative; requires socket.io 4, jsonwebtoken 9 and a chat-repository module backed by a database.',
        'The io.use middleware rejects connections before any event handler runs, and socket.data carries the verified user for the life of the connection.',
        'Membership is checked against the database when joining, and sends are allowed only to rooms the socket has joined; to scale out, add @socket.io/redis-adapter so io.to(room).emit reaches sockets on every instance.',
      ],
    },
    {
      title: 'Rate limiting and gap detection on reconnect',
      level: 'advanced',
      language: 'javascript',
      filename: 'resync.js',
      code: `// Node 24, no dependencies: per-user token-bucket rate limiting and gap detection on reconnect
class TokenBucket {
  constructor(capacity, refillPerSec, now) { Object.assign(this, { capacity, refillPerSec, tokens: capacity, last: now }); }
  take(now) {
    this.tokens = Math.min(this.capacity, this.tokens + ((now - this.last) / 1000) * this.refillPerSec);
    this.last = now;
    if (this.tokens < 1) return false;
    this.tokens -= 1;
    return true;
  }
}

// Client side: apply messages in seq order; when a gap appears, ask the server for what was missed.
function makeClient() {
  let lastSeq = 0;
  const shown = [];
  return {
    receive(msg, fetchSince) {
      if (msg.seq <= lastSeq) return 'ignored duplicate';
      if (msg.seq > lastSeq + 1) {
        for (const missed of fetchSince(lastSeq)) if (missed.seq < msg.seq) { shown.push(missed.seq); lastSeq = missed.seq; }
      }
      shown.push(msg.seq);
      lastSeq = msg.seq;
      return \`shown \${shown.join(',')}\`;
    },
  };
}

// Rate limiting with a fake clock so the output is deterministic
const bucket = new TokenBucket(3, 1, 0);
const times = [0, 100, 200, 300, 400, 1500, 1600];
console.log('rate:', times.map((t) => \`\${t}ms:\${bucket.take(t) ? 'ok' : 'LIMITED'}\`).join(' '));

const serverLog = [1, 2, 3, 4, 5].map((seq) => ({ seq, text: \`m\${seq}\` }));
const since = (after) => serverLog.filter((m) => m.seq > after);
const client = makeClient();
console.log(client.receive(serverLog[0], since));
console.log(client.receive(serverLog[1], since));
console.log(client.receive(serverLog[4], since)); // 3 and 4 were lost while the socket reconnected
console.log(client.receive(serverLog[3], since));`,
      output: `rate: 0ms:ok 100ms:ok 200ms:ok 300ms:LIMITED 400ms:LIMITED 1500ms:ok 1600ms:LIMITED
shown 1
shown 1,2
shown 1,2,3,4,5
ignored duplicate`,
      runnable: true,
      steps: [
        'Save as resync.js and run node resync.js (Node 18 or later; written for Node 24).',
        'The token bucket allows a burst of three messages and then one per second; the fake clock makes the output deterministic, while a real server uses Date.now() per user.',
        'When message 5 arrives while the client last saw 2, it fetches everything after 2 (3 and 4) before showing 5; the late duplicate of 4 is ignored because its seq is not newer.',
      ],
    },
  ],
  lineByLine: [
    { code: 'io.use((socket, next) => ...)', note: 'authenticates the WebSocket handshake before any events are accepted' },
    { code: 'io.to(roomId).emit(\'message:new\', msg)', note: 'broadcasts to every socket in a room, across instances with a Redis adapter' },
    { code: 'GET /messages?after=<lastSeq>', note: 'fetches exactly the messages a reconnecting client missed' },
  ],
  realWorld: [
    'At TUC this advanced project extends the Node.js and Express modules into event-driven systems; the batch discussion rooms in the TUC Institute Management System are a natural first use case.',
  ],
  mistakes: [
    { mistake: 'Using the client\'s timestamp to order messages', fix: 'Let the server assign a per-room sequence number and order by it.' },
    { mistake: 'Broadcasting a message to a room without checking that the sender is a member', fix: 'Verify membership when joining and check the joined rooms on every send.' },
    { mistake: 'Adding a second Node instance and finding that users on different instances cannot see each other\'s messages', fix: 'Use a pub/sub adapter such as the Redis adapter, and sticky sessions when long-polling is enabled.' },
  ],
  bestPractices: [
    'Let the server assign message order and acknowledge with it.',
    'Authenticate the socket handshake and check room membership on every event.',
    'Resync by last seen sequence after reconnecting.',
  ],
  interview: [
    { level: 'beginner', question: 'Why use WebSockets for chat instead of polling an HTTP endpoint?', answer: 'A WebSocket keeps one connection open in both directions, so the server pushes messages instantly without the latency and wasted requests of repeated polling.' },
    { level: 'beginner', question: 'How do you authenticate a Socket.IO connection?', answer: 'The client sends an access token in the handshake auth payload, and server middleware registered with io.use verifies it and attaches the user to socket.data or rejects the connection.' },
    { level: 'intermediate', question: 'How do you guarantee that all clients see messages in the same order?', answer: 'The server assigns an increasing sequence number per room when it persists the message, broadcasts it with the message, and clients sort and detect gaps by it.' },
    { level: 'intermediate', question: 'How do you prevent duplicate messages when a client resends after a lost acknowledgement?', answer: 'The client attaches a unique clientMessageId; the server stores it with a unique key per sender and returns the existing message when the same ID arrives again.' },
    { level: 'advanced', question: 'How does a client recover messages missed during a disconnection?', answer: 'It remembers the last sequence number seen per room and, after reconnecting, requests messages with a higher sequence over HTTP before applying new live events.' },
    { level: 'scenario', question: 'After deploying a second chat server, some users stop receiving messages. What is wrong and how do you fix it?', answer: 'Broadcasts only reach sockets on the same instance; add a pub/sub adapter such as Redis so emits fan out to all instances, and enable sticky sessions if polling fallback is used.' },
    { level: 'production', question: 'How would you design presence for a chat with 100,000 concurrent users?', answer: 'Keep presence in Redis with short expiry refreshed by heartbeats, publish changes only to interested rooms or contacts, and batch or throttle updates to avoid flooding clients.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Core chat', task: 'Build rooms, membership, message sending with server-assigned sequence numbers and history paging by cursor, backed by MongoDB or PostgreSQL.', expected: 'Two browser windows in the same room see identical ordering, and scrolling up loads older messages.' },
    { level: 'intermediate', title: 'Reliability', task: 'Add client message IDs, acknowledgements with timeout and retry, and resync after reconnect using the last seen sequence.', expected: 'Toggling the network off and on in developer tools loses no messages and creates no duplicates.' },
    { level: 'advanced', title: 'Scale out', task: 'Run two instances behind a load balancer with the Socket.IO Redis adapter and presence in Redis.', expected: 'Users connected to different instances chat normally, verified by a script that connects to each instance directly.' },
  ],
  quiz: [
    { question: 'Who should decide the order of messages in a room?', options: ['Each client\'s clock', 'The browser tab that sent first', 'The server, by assigning a per-room sequence number', 'Alphabetical order of senders'], answer: 2, explanation: 'Client clocks drift and network delays reorder delivery; a server-assigned sequence is the single source of truth.' },
    { question: 'What problem does the Redis adapter solve for Socket.IO?', options: ['It encrypts messages', 'It stores chat history', 'It forwards broadcasts between server instances so rooms work across them', 'It replaces authentication'], answer: 2, explanation: 'Without it, io.to(room).emit only reaches sockets connected to the same process.' },
    { question: 'A client last saw seq 10 and receives seq 13. What should it do?', options: ['Show 13 and ignore the gap', 'Reload the whole page', 'Fetch messages after 10, show 11 and 12, then 13', 'Disconnect permanently'], answer: 2, explanation: 'Gap detection by sequence number lets the client fill exactly the missing messages without refetching history.' },
  ],
  diagrams: ['fullstack-architecture', 'node-event-loop', 'jwt-auth'],
};
