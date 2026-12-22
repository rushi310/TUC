import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'backend',
  topicId: 'real-time-communication',
  title: 'Real-Time Communication',
  level: 'advanced',
  minutes: 17,
  summary: 'How servers push updates to browsers: choosing between polling, long polling, Server-Sent Events and WebSockets, resuming SSE streams with Last-Event-ID, fanning messages out across several server instances with pub-sub, and authenticating WebSocket connections with short-lived tickets.',

  definition: [
    'Real-time communication means the server delivers new data to clients as it happens instead of waiting for the client to ask, using a long-lived HTTP response (Server-Sent Events) or a full-duplex connection (WebSockets).',
  ],
  why: [
    'Notifications, live quiz rooms and collaborative notes feel broken when users must refresh; choosing the wrong transport, or ignoring reconnects and multiple instances, produces lost messages, leaked connections and authentication holes.',
  ],
  internals: [
    'Polling and long polling: the client asks repeatedly (simple, cacheable, wasteful) or the server holds each request until data is available (fewer empty responses, but every message still costs a request).',
    'Server-Sent Events: one HTTP response with Content-Type text/event-stream carrying id, event and data lines; the browser\'s EventSource reconnects automatically and sends Last-Event-ID so the server can resume. Server to client only.',
    'WebSockets: an HTTP Upgrade turns the connection into a two-way message channel suitable for chat, multiplayer quizzes and collaborative editing; the application must handle heartbeats, reconnection and back-pressure itself.',
    'Scaling: each connection lives on one instance, so a message produced on instance A must reach users connected to instance B; a pub-sub bus (Redis, NATS, a broker) fans messages out to all instances, often with sticky sessions at the load balancer.',
    'Security: browsers cannot set an Authorization header on EventSource or WebSocket, so use cookies with origin checks, or exchange the access token for a short-lived single-use ticket; always validate the Origin header on WebSocket upgrades.',
  ],
  syntax: [
    {
      title: 'Server-Sent Events from Spring with SseEmitter',
      level: 'intermediate',
      language: 'java',
      code: `@GetMapping(path = "/api/v1/notifications/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
SseEmitter stream(@AuthenticationPrincipal Jwt jwt) {
  SseEmitter emitter = new SseEmitter(Duration.ofMinutes(30).toMillis());
  notifications.subscribe(jwt.getSubject(), n -> {
    try {
      emitter.send(SseEmitter.event().id(n.id()).name("notification").data(n));
    } catch (IOException e) {
      emitter.completeWithError(e);
    }
  });
  emitter.onCompletion(() -> notifications.unsubscribe(jwt.getSubject()));
  return emitter;
}`,
    },
  ],
  examples: [
    {
      title: 'A resumable Server-Sent Events stream',
      level: 'beginner',
      language: 'javascript',
      filename: 'sse-resume.js',
      code: `const express = require('express');

const notifications = ['Lesson JWT unlocked', 'Quiz score saved: 8/10', 'Streak: 5 days', 'New reply on your note', 'Certificate ready']
  .map((text, index) => ({ id: index + 1, text }));

const app = express();
app.get('/api/v1/notifications/stream', (req, res) => {
  const lastId = Number(req.get('Last-Event-ID') ?? 0);
  res.set({ 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' });
  res.flushHeaders();
  res.write('retry: 3000\\n\\n'); // tells EventSource how long to wait before reconnecting
  const pending = notifications.filter((n) => n.id > lastId);
  const timer = setInterval(() => {
    const next = pending.shift();
    if (!next) {
      clearInterval(timer);
      res.end();
      return;
    }
    res.write(\`id: \${next.id}\\nevent: notification\\ndata: \${JSON.stringify(next)}\\n\\n\`);
  }, 20);
  res.on('close', () => clearInterval(timer)); // the client went away: stop writing
});

async function listen(base, lastEventId, stopAfter) {
  const controller = new AbortController();
  const headers = lastEventId ? { 'Last-Event-ID': String(lastEventId) } : {};
  const res = await fetch(\`\${base}/api/v1/notifications/stream\`, { headers, signal: controller.signal });
  const decoder = new TextDecoder();
  let buffer = '';
  let lastId = lastEventId;
  let received = 0;
  try {
    for await (const chunk of res.body) {
      buffer += decoder.decode(chunk, { stream: true });
      let end;
      while ((end = buffer.indexOf('\\n\\n')) !== -1) {
        const block = buffer.slice(0, end);
        buffer = buffer.slice(end + 2);
        const fields = Object.fromEntries(block.split('\\n').map((line) => [line.slice(0, line.indexOf(':')), line.slice(line.indexOf(':') + 2)]));
        if (!fields.data) continue;
        lastId = Number(fields.id);
        received += 1;
        console.log(\`\${fields.event} #\${fields.id}: \${JSON.parse(fields.data).text}\`);
        if (received === stopAfter) {
          controller.abort(); // simulate the network dropping
          return lastId;
        }
      }
    }
  } catch (err) {
    if (err.name !== 'AbortError') throw err;
  }
  return lastId;
}

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  console.log('first connection');
  const lastSeen = await listen(base, 0, 2);
  console.log(\`connection dropped, reconnecting with Last-Event-ID: \${lastSeen}\`);
  const finalId = await listen(base, lastSeen, Infinity);
  console.log(\`stream ended, last event id \${finalId}\`);
  server.close();
});`,
      output: `first connection
notification #1: Lesson JWT unlocked
notification #2: Quiz score saved: 8/10
connection dropped, reconnecting with Last-Event-ID: 2
notification #3: Streak: 5 days
notification #4: New reply on your note
notification #5: Certificate ready
stream ended, last event id 5`,
      runnable: true,
      steps: [
        'Run with `node sse-resume.js` after `npm install express`. The client parses the stream by hand to show the format; in a browser, new EventSource(url) does the parsing, reconnects on its own and sends Last-Event-ID automatically.',
        'Each event carries an id. After the simulated drop the client reconnects with the last id it saw, and the server sends only newer events, so nothing is lost or repeated. A real server reads missed events from a database or a capped log instead of an array.',
        'res.on(\'close\') stops the timer when the client disconnects; without it, the server would keep writing to a dead connection and leak timers for every closed tab.',
      ],
    },
    {
      title: 'Fanning out messages across server instances',
      level: 'intermediate',
      language: 'javascript',
      filename: 'fan-out.js',
      code: `const { EventEmitter } = require('node:events');

class RealtimeInstance {
  constructor(name, bus) {
    this.name = name;
    this.bus = bus;
    this.connections = new Map(); // userId -> { room, inbox }
    if (bus) bus.on('room-message', ({ room, text }) => this.deliverLocally(room, text));
  }
  connect(userId, room) {
    this.connections.set(userId, { room, inbox: [] });
  }
  deliverLocally(room, text) {
    for (const connection of this.connections.values()) {
      if (connection.room === room) connection.inbox.push(text);
    }
  }
  sendToRoom(room, text) {
    if (this.bus) this.bus.emit('room-message', { room, text }); // every instance delivers to its own sockets
    else this.deliverLocally(room, text); // only this instance's sockets see it
  }
  inboxSize(userId) {
    return this.connections.get(userId)?.inbox.length ?? 0;
  }
}

function scenario(bus) {
  const a = new RealtimeInstance('A', bus);
  const b = new RealtimeInstance('B', bus);
  a.connect('asha', 'sql-joins');
  b.connect('ravi', 'sql-joins');
  b.connect('meera', 'jwt');
  a.sendToRoom('sql-joins', 'Asha: quiz in 5 minutes?');
  return \`asha got \${a.inboxSize('asha')}, ravi got \${b.inboxSize('ravi')}, meera got \${b.inboxSize('meera')}\`;
}

console.log(\`without a shared bus: \${scenario(null)}\`);
console.log(\`with a shared bus:    \${scenario(new EventEmitter())}\`);`,
      output: `without a shared bus: asha got 1, ravi got 0, meera got 0
with a shared bus:    asha got 1, ravi got 1, meera got 0`,
      runnable: true,
      steps: [
        'Run with `node fan-out.js`; an EventEmitter stands in for Redis pub-sub, NATS or a broker that connects the instances.',
        'Asha and Ravi are in the same study room but connected to different instances behind a load balancer. Without the bus, the message never leaves instance A and Ravi silently misses it.',
        'With the bus, the sending instance publishes once and every instance delivers to its own matching connections. Redis pub-sub is fire-and-forget, so messages that must not be lost also need to be stored, for example as notifications a client can fetch after reconnecting.',
      ],
    },
    {
      title: 'WebSocket authentication with a short-lived ticket',
      level: 'advanced',
      language: 'typescript',
      filename: 'quiz-room.ts',
      code: `// Server (Express + ws): exchange the access token for a 30-second single-use ticket
app.post('/api/v1/realtime/tickets', requireAuth, (req, res) => {
  const ticket = crypto.randomBytes(24).toString('base64url');
  tickets.set(ticket, { userId: req.user.id, expiresAt: Date.now() + 30_000 });
  res.status(201).json({ ticket });
});

const wss = new WebSocketServer({ noServer: true });
httpServer.on('upgrade', (req, socket, head) => {
  const url = new URL(req.url ?? '/', 'http://placeholder');
  const entry = tickets.get(url.searchParams.get('ticket') ?? '');
  tickets.delete(url.searchParams.get('ticket') ?? ''); // single use
  const originOk = allowedOrigins.has(req.headers.origin ?? '');
  if (url.pathname !== '/ws' || !originOk || !entry || entry.expiresAt < Date.now()) {
    socket.write('HTTP/1.1 401 Unauthorized\\r\\n\\r\\n');
    socket.destroy();
    return;
  }
  wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws, entry.userId));
});

// Angular client
@Service()
export class QuizRoomSocket {
  private readonly http = inject(HttpClient);
  readonly messages = signal<string[]>([]);

  async connect(roomId: string) {
    const { ticket } = await firstValueFrom(this.http.post<{ ticket: string }>('/api/v1/realtime/tickets', null));
    const ws = new WebSocket(\`wss://\${location.host}/ws?ticket=\${ticket}&room=\${roomId}\`);
    ws.onmessage = (event) => this.messages.update((list) => [...list, String(event.data)]);
    ws.onclose = (event) => {
      if (event.code !== 1000) setTimeout(() => this.connect(roomId), 2000); // reconnect with a new ticket
    };
  }
}`,
      output: `POST /api/v1/realtime/tickets  Authorization: Bearer eyJ...      -> 201 {"ticket":"q3V..."}
GET  /ws?ticket=q3V...&room=sql-joins  Upgrade: websocket         -> 101 Switching Protocols
GET  /ws?ticket=q3V...&room=sql-joins  (ticket replayed)          -> 401 Unauthorized
GET  /ws?ticket=...  Origin: https://evil.example                  -> 401 Unauthorized`,
      steps: [
        'Uses the ws 8.x package on the server with Express 5 and Angular 22 on the client; requireAuth, tickets (a Map, or Redis with expiry when running several instances) and allowedOrigins are your own code. The exchange is illustrative.',
        'Browsers cannot attach an Authorization header to a WebSocket, so the long-lived token never goes in the URL; the ticket that does appear in the URL (and possibly in proxy logs) is random, expires in 30 seconds and works once.',
        'Checking Origin during the upgrade blocks cross-site WebSocket hijacking, where another site opens a socket that would otherwise carry the victim\'s cookies. Each reconnect fetches a fresh ticket; a real client should also back off between attempts.',
      ],
    },
  ],
  lineByLine: [
    { code: 'res.set({ \'Content-Type\': \'text/event-stream\', \'Cache-Control\': \'no-cache\' })', note: 'Starts a Server-Sent Events response.' },
    { code: 'const lastId = Number(req.get(\'Last-Event-ID\') ?? 0);', note: 'Resumes after the last event the client saw.' },
    { code: 'bus.emit(\'room-message\', { room, text })', note: 'Fans the message out to every instance.' },
  ],
  realWorld: [
    'TUC could stream notifications such as unlocked lessons and certificates over SSE, and use WebSockets only for interactive features like live quiz rooms where clients also send messages.',
  ],
  mistakes: [
    { mistake: 'Using WebSockets for one-way notifications.', fix: 'Use SSE, which reconnects and resumes by itself.' },
    { mistake: 'Keeping connection state on one instance only.', fix: 'Fan out through a shared pub-sub bus.' },
    { mistake: 'Putting the access token in the WebSocket URL.', fix: 'Exchange it for a short-lived single-use ticket.' },
  ],
  bestPractices: [
    'Prefer SSE for one-way server updates.',
    'Make streams resumable with event ids.',
    'Fan out through a shared bus when running several instances.',
  ],
  interview: [
    { level: 'beginner', question: 'Compare polling, long polling, SSE and WebSockets.', answer: 'Polling asks on a timer, long polling holds each request until data arrives, SSE streams server events over one HTTP response with automatic reconnect, and WebSockets give a two-way channel for interactive features.' },
    { level: 'beginner', question: 'When is Server-Sent Events a better choice than WebSockets?', answer: 'When data flows only from server to client, such as notifications or progress; SSE uses plain HTTP, works with existing auth cookies and proxies, and the browser reconnects and resumes with Last-Event-ID automatically.' },
    { level: 'intermediate', question: 'How does an SSE client resume after a disconnect?', answer: 'Each event carries an id; EventSource remembers the last one and sends it in the Last-Event-ID header when reconnecting, and the server replays events after that id from storage.' },
    { level: 'intermediate', question: 'Why do real-time features need a pub-sub bus when you run several instances?', answer: 'Connections are pinned to the instance that accepted them, so a message produced elsewhere must be broadcast to every instance, which then delivers to its own local connections.' },
    { level: 'advanced', question: 'How do you authenticate WebSocket connections from a browser?', answer: 'Use cookies plus a strict Origin check during the upgrade, or have the client fetch a short-lived single-use ticket with its access token and present it in the connection URL, then verify and discard it.' },
    { level: 'scenario', question: 'Users report missing notifications after the app scaled to three instances. How do you investigate?', answer: 'Check whether notifications are published only to local connections; add a shared bus such as Redis pub-sub, store notifications so reconnecting clients can catch up, and verify load-balancer sticky sessions and timeouts.' },
    { level: 'production', question: 'How do you keep long-lived connections healthy in production?', answer: 'Send heartbeats or pings to detect dead peers, set proxy idle timeouts above the heartbeat, clean up resources on close, apply back-pressure for slow clients, and drain connections gracefully on deploy.' },
  ],
  assignments: [
    { level: 'beginner', title: 'SSE', task: 'Build a resumable notification stream with event ids.', expected: 'Reconnects resume without loss.' },
    { level: 'intermediate', title: 'Fan-out', task: 'Connect two server instances through a pub-sub bus.', expected: 'Users on both instances get room messages.' },
    { level: 'advanced', title: 'Tickets', task: 'Authenticate WebSocket upgrades with single-use tickets and an Origin check.', expected: 'Replayed tickets get 401.' },
  ],
  quiz: [
    { question: 'Which header lets an SSE stream resume?', options: ['If-None-Match', 'Last-Event-ID', 'Retry-After'], answer: 1, explanation: 'EventSource sends Last-Event-ID on reconnect.' },
    { question: 'Which transport suits a two-way live quiz room?', options: ['Polling', 'WebSockets', 'Static HTML'], answer: 1, explanation: 'WebSockets carry messages in both directions.' },
    { question: 'Why validate Origin on WebSocket upgrades?', options: ['To compress frames', 'To block cross-site WebSocket hijacking', 'To set cookies'], answer: 1, explanation: 'Other sites could open sockets with the user\'s cookies.' },
  ],
  diagrams: [],
};
