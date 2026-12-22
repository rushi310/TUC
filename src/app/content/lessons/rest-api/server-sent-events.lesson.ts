import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'rest-api',
  topicId: 'server-sent-events',
  title: 'Server-Sent Events',
  level: 'intermediate',
  minutes: 14,
  summary: 'How Server-Sent Events stream one-way updates from server to browser over plain HTTP: the text/event-stream format and its id, event, data and retry fields, the browser EventSource API and its automatic reconnection with Last-Event-ID, consuming streams in Angular, and when to pick SSE instead of WebSockets.',

  definition: [
    'Server-Sent Events (SSE) is a part of the HTML Living Standard in which the server keeps an HTTP response open and writes UTF-8 text events, and the browser\'s EventSource object parses them and reconnects automatically.',
  ],
  why: [
    'Many real-time features are one-way: notifications, progress bars, live scores and log tails. SSE delivers them with ordinary HTTP infrastructure, built-in reconnection and resumption, and much less machinery than WebSockets.',
  ],
  internals: [
    'Format: lines of `field: value`; data lines (multiple allowed, joined with newlines), event to name the type, id to set the last event ID, retry to set the reconnection delay in milliseconds, and lines starting with a colon as comments or keep-alives. A blank line dispatches the event.',
    'Server: respond with `Content-Type: text/event-stream` and `Cache-Control: no-cache`, flush each event, send periodic comment lines so proxies do not time out, and stop the work when the client disconnects.',
    'Browser: `new EventSource(url, { withCredentials })` fires onmessage for unnamed events and addEventListener(name) for named ones; after a drop it reconnects and sends Last-Event-ID so the server can resume.',
    'Limits: text only and one-way; EventSource cannot set custom headers such as Authorization, so use cookies or a fetch-based reader; HTTP/1.1 browsers allow about six connections per origin, which HTTP/2 multiplexing removes.',
    'SSE vs WebSockets: SSE suits server-to-client streams, works through standard proxies and resumes automatically; WebSockets suit frequent two-way messages. Spring MVC offers SseEmitter, and WebFlux streams Flux of ServerSentEvent.',
  ],
  syntax: [
    {
      title: 'SseEmitter in Spring MVC',
      level: 'intermediate',
      language: 'java',
      code: `@RestController
@RequestMapping("/api/v1/sync")
class SyncProgressController {

  private final SyncService sync;

  SyncProgressController(SyncService sync) {
    this.sync = sync;
  }

  @GetMapping(path = "/progress", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
  SseEmitter progress(Principal user,
      @RequestHeader(name = "Last-Event-ID", required = false) String lastEventId) {
    SseEmitter emitter = new SseEmitter(Duration.ofMinutes(5).toMillis());
    sync.streamProgress(user.getName(), lastEventId, (id, step) -> {
      try {
        emitter.send(SseEmitter.event().id(id).name("progress").data(step).reconnectTime(2000));
      } catch (IOException e) {
        emitter.completeWithError(e);
      }
    }, emitter::complete);
    return emitter;
  }
}`,
    },
  ],
  examples: [
    {
      title: 'Streaming progress events',
      level: 'beginner',
      language: 'javascript',
      filename: 'progress-stream.js',
      code: `const express = require('express');

const app = express();
app.get('/progress', (req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' });
  const steps = ['downloading', 'compiling', 'done'];
  let sent = 0;
  const timer = setInterval(() => {
    const step = steps[sent++];
    const percent = Math.round((sent / steps.length) * 100);
    res.write(\`event: progress\\ndata: \${JSON.stringify({ step, percent })}\\n\\n\`);
    if (sent === steps.length) {
      clearInterval(timer);
      res.end();
    }
  }, 20);
  req.on('close', () => clearInterval(timer));
});

const server = app.listen(0, '127.0.0.1', async () => {
  const res = await fetch(\`http://127.0.0.1:\${server.address().port}/progress\`);
  console.log(res.status, res.headers.get('content-type'));
  const text = await res.text();
  for (const block of text.trim().split('\\n\\n')) console.log(block.split('\\n').join(' | '));
  server.close();
});`,
      output: `200 text/event-stream
event: progress | data: {"step":"downloading","percent":33}
event: progress | data: {"step":"compiling","percent":67}
event: progress | data: {"step":"done","percent":100}`,
      runnable: true,
      steps: [
        'Run with `node progress-stream.js` after `npm install express`.',
        'The handler keeps the response open and writes one event every 20 ms; each event is an event line, a data line and a blank line, and the close listener stops the timer if the client disconnects early.',
        'The demo reads the finished stream with res.text() to print it in one go; a browser would use EventSource and receive each event as soon as it is written.',
      ],
    },
    {
      title: 'Parsing events and resuming with Last-Event-ID',
      level: 'intermediate',
      language: 'javascript',
      filename: 'resume-stream.js',
      code: `const express = require('express');

function createParser(onEvent) {
  let buffer = '';
  let data = [];
  let type = '';
  let lastId = '';
  let retry;
  return {
    get lastId() { return lastId; },
    get retry() { return retry; },
    feed(chunk) {
      buffer += chunk;
      const lines = buffer.split(/\\r\\n|\\r|\\n/);
      buffer = lines.pop();
      for (const line of lines) {
        if (line === '') {
          if (data.length) onEvent({ id: lastId, type: type || 'message', data: data.join('\\n') });
          data = [];
          type = '';
          continue;
        }
        if (line.startsWith(':')) continue;
        const colon = line.indexOf(':');
        const field = colon === -1 ? line : line.slice(0, colon);
        let value = colon === -1 ? '' : line.slice(colon + 1);
        if (value.startsWith(' ')) value = value.slice(1);
        if (field === 'data') data.push(value);
        else if (field === 'event') type = value;
        else if (field === 'id') lastId = value;
        else if (field === 'retry' && /^\\d+$/.test(value)) retry = Number(value);
      }
    },
  };
}

const completed = ['variables', 'loops', 'methods', 'classes', 'records'].map((lesson, i) => ({ id: i + 1, lesson }));
const app = express();
app.get('/stream', (req, res) => {
  const header = req.get('Last-Event-ID');
  console.log(\`server: connection with Last-Event-ID \${header ?? 'none'}\`);
  const after = Number(header ?? 0);
  res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' });
  res.write(': connected\\nretry: 2000\\n\\n');
  const missed = completed.filter((e) => e.id > after);
  for (const e of header ? missed : missed.slice(0, 3)) {
    res.write(\`id: \${e.id}\\nevent: lesson-completed\\ndata: {"lesson":"\${e.lesson}"}\\n\\n\`);
  }
  if (header) res.write('event: end\\ndata: bye\\ndata: see you\\n\\n');
  res.end();
});

async function connect(base, parser, lastEventId) {
  const res = await fetch(\`\${base}/stream\`, { headers: lastEventId ? { 'Last-Event-ID': lastEventId } : {} });
  const decoder = new TextDecoder();
  for await (const chunk of res.body) parser.feed(decoder.decode(chunk, { stream: true }));
}

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  let finished = false;
  const parser = createParser((e) => {
    console.log(\`client: \${e.type} id=\${e.id} data=\${e.data.replace(/\\n/g, '\\\\n')}\`);
    if (e.type === 'end') finished = true;
  });
  await connect(base, parser);
  console.log(\`client: stream closed, retry=\${parser.retry}ms, reconnecting with Last-Event-ID \${parser.lastId}\`);
  await new Promise((resolve) => setTimeout(resolve, 20));
  await connect(base, parser, parser.lastId);
  console.log(\`client: finished=\${finished}\`);
  server.close();
});`,
      output: `server: connection with Last-Event-ID none
client: lesson-completed id=1 data={"lesson":"variables"}
client: lesson-completed id=2 data={"lesson":"loops"}
client: lesson-completed id=3 data={"lesson":"methods"}
client: stream closed, retry=2000ms, reconnecting with Last-Event-ID 3
server: connection with Last-Event-ID 3
client: lesson-completed id=4 data={"lesson":"classes"}
client: lesson-completed id=5 data={"lesson":"records"}
client: end id=5 data=bye\\nsee you
client: finished=true`,
      runnable: true,
      steps: [
        'Run with `node resume-stream.js` after `npm install express`.',
        'The first response ends after three events to simulate a dropped connection; the client reconnects with Last-Event-ID 3 and the server sends only the missed events 4 and 5. The demo waits 20 ms instead of the advertised 2000 ms retry to stay fast.',
        'The parser follows the EventSource rules: comment lines are ignored, the last event ID persists across events (so the end event still shows id=5), and multiple data lines are joined with a newline. It does not handle a CRLF split across two chunks, which a production parser must.',
      ],
    },
    {
      title: 'Consuming SSE in Angular with signals',
      level: 'advanced',
      language: 'typescript',
      filename: 'progress-stream.service.ts',
      code: `import { DestroyRef, Service, inject, signal } from '@angular/core';

export interface SyncProgress {
  step: string;
  percent: number;
}

@Service()
export class ProgressStreamService {
  private readonly destroyRef = inject(DestroyRef);
  readonly progress = signal<SyncProgress | null>(null);
  readonly connected = signal(false);
  readonly finished = signal(false);

  connect(url = '/api/v1/sync/progress'): void {
    if (typeof EventSource === 'undefined') return;
    const source = new EventSource(url, { withCredentials: true });
    source.onopen = () => this.connected.set(true);
    source.addEventListener('progress', (event) => {
      this.progress.set(JSON.parse((event as MessageEvent<string>).data) as SyncProgress);
    });
    source.addEventListener('end', () => {
      this.finished.set(true);
      source.close();
      this.connected.set(false);
    });
    source.onerror = () => this.connected.set(source.readyState === EventSource.OPEN);
    this.destroyRef.onDestroy(() => source.close());
  }
}`,
      output: `connected() -> true
progress() -> { step: 'downloading', percent: 33 }
progress() -> { step: 'compiling', percent: 67 }
progress() -> { step: 'done', percent: 100 }
finished() -> true, connected() -> false`,
      steps: [
        'Inject the service into a component, call connect(), and bind the signals in the template, for example a progress element with an aria-live status message; the output is an illustrative trace of the signal values.',
        'The typeof check skips the connection during server-side rendering, where EventSource does not exist; withCredentials sends the session cookie because EventSource cannot set an Authorization header.',
        'On errors the browser reconnects by itself and sends Last-Event-ID; the service only calls close() when the stream ends or the injector is destroyed, otherwise the browser would keep reconnecting.',
      ],
    },
  ],
  lineByLine: [
    { code: '`Content-Type: text/event-stream`', note: 'Marks a response as an SSE stream.' },
    { code: '`id: 4\\nevent: lesson-completed\\ndata: {...}\\n\\n`', note: 'One event with an id, a type and data, ended by a blank line.' },
    { code: '`new EventSource(url, { withCredentials: true })`', note: 'Opens a browser stream that reconnects automatically.' },
  ],
  realWorld: [
    'TUC can stream progress-sync and migration status to the Angular app with SSE, while learner actions continue to use ordinary REST requests.',
  ],
  mistakes: [
    { mistake: 'Not sending event ids.', fix: 'Send ids so clients can resume with Last-Event-ID.' },
    { mistake: 'Proxies buffering or timing out the stream.', fix: 'Disable buffering and send keep-alive comments.' },
    { mistake: 'Leaving work running after the client disconnects.', fix: 'Clean up on the request\'s close event.' },
  ],
  bestPractices: [
    'Send ids so clients can resume after reconnecting.',
    'Send keep-alive comments and clean up on disconnect.',
    'Disable proxy buffering for event-stream responses.',
  ],
  interview: [
    { level: 'beginner', question: 'How does the SSE wire format work?', answer: 'The server writes UTF-8 lines such as id, event, data and retry fields, comment lines start with a colon, and a blank line marks the end of each event, all within one long-lived text/event-stream response.' },
    { level: 'beginner', question: 'How does EventSource reconnect after a dropped connection?', answer: 'It waits for the retry delay the server set (a few seconds by default), reconnects automatically, and sends the last received event id in the Last-Event-ID header so the server can resend missed events.' },
    { level: 'intermediate', question: 'What are the main limitations of SSE?', answer: 'It is one-way and text-only, EventSource cannot send custom headers or use methods other than GET, and HTTP/1.1 limits connections per origin unless HTTP/2 is used.' },
    { level: 'intermediate', question: 'How do you authenticate an EventSource connection?', answer: 'Use a same-site HttpOnly session cookie with withCredentials, or replace EventSource with a fetch-based reader that can send an Authorization header; avoid long-lived tokens in query strings.' },
    { level: 'advanced', question: 'How do you implement SSE in Spring?', answer: 'In Spring MVC return an SseEmitter and send events from another thread, or in WebFlux return a Flux of ServerSentEvent with the text/event-stream media type.' },
    { level: 'scenario', question: 'An SSE stream works locally but delivers events in bursts in production. What is the cause?', answer: 'A proxy or load balancer is buffering the response or compressing it; disable buffering for the route (for example X-Accel-Buffering: no on nginx), avoid compression, and flush each event.' },
    { level: 'production', question: 'How do you use EventSource with Angular SSR?', answer: 'Only open the connection in the browser, for example by checking that EventSource exists or using afterNextRender, update signals from the events, and close the source when the injector is destroyed.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Stream', task: 'Stream progress events from Express and stop the work on disconnect.', expected: 'Events arrive in order.' },
    { level: 'intermediate', title: 'Resume', task: 'Parse events and resume with Last-Event-ID after a drop.', expected: 'No events are lost or repeated.' },
    { level: 'advanced', title: 'Angular', task: 'Expose an SSE stream as signals in an Angular service.', expected: 'The UI updates live.' },
  ],
  quiz: [
    { question: 'Which header resumes a stream?', options: ['If-None-Match', 'Last-Event-ID', 'Retry-After'], answer: 1, explanation: 'EventSource sends Last-Event-ID on reconnect.' },
    { question: 'What ends one SSE event?', options: ['A semicolon', 'A blank line', 'A closing brace'], answer: 1, explanation: 'A blank line dispatches the event.' },
    { question: 'Which direction does SSE carry messages?', options: ['Client to server', 'Server to client', 'Both'], answer: 1, explanation: 'SSE streams only from server to client.' },
  ],
  diagrams: [],
};
