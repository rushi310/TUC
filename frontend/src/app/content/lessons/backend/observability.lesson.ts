import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'backend',
  topicId: 'observability',
  title: 'Observability',
  level: 'advanced',
  minutes: 17,
  summary: 'How to see what a running backend is doing: structured JSON logs with request ids and redaction, the RED metrics (rate, errors, duration) with percentiles instead of averages, distributed tracing with OpenTelemetry and W3C traceparent, health and readiness probes, and alerts on service level objectives.',

  definition: [
    'Observability is the ability to understand a system\'s internal state from the signals it emits, mainly logs (discrete events), metrics (numeric time series) and traces (the path of one request across services), so that new, unexpected problems can be diagnosed without shipping new code.',
  ],
  why: [
    'When learners report that saving progress is slow, the team needs to know which endpoint, how many users, since when and which dependency is responsible; without logs, metrics and traces that connect, every incident becomes guesswork and every fix a gamble.',
  ],
  internals: [
    'Logs: emit structured JSON with a timestamp, level, message, request id and context fields, so they can be filtered and aggregated; never log passwords, tokens, cookies or full personal data.',
    'Metrics: counters (requests, errors), gauges (connections, queue depth) and histograms (latency); track the RED method for each service: Rate, Errors and Duration, and use percentiles such as p95 and p99 because averages hide slow outliers.',
    'Traces: each request gets a trace id and each unit of work a span with timing and attributes; the W3C traceparent header carries the context between services, and OpenTelemetry provides vendor-neutral SDKs and exporters.',
    'Correlation: put the trace or request id in every log line and in error responses, so a support ticket quoting an id leads directly to the logs and the trace for that request.',
    'Health and alerting: a liveness probe says the process is alive, a readiness probe says it can serve traffic (database reachable); alerts should fire on symptoms users feel, such as an SLO burning its error budget, not on every CPU spike.',
  ],
  syntax: [
    {
      title: 'Liveness and readiness endpoints',
      level: 'beginner',
      language: 'javascript',
      code: `app.get('/health/live', (req, res) => res.json({ status: 'up' })); // the process is running

app.get('/health/ready', async (req, res) => {
  try {
    await mongoose.connection.db.admin().ping(); // can we serve real traffic?
    res.json({ status: 'ready' });
  } catch {
    res.status(503).json({ status: 'not ready', dependency: 'mongodb' });
  }
});`,
    },
  ],
  examples: [
    {
      title: 'Structured request logs with request ids and redaction',
      level: 'beginner',
      language: 'javascript',
      filename: 'request-logs.js',
      code: `const express = require('express');
const { randomUUID } = require('node:crypto');

const SENSITIVE = new Set(['password', 'token', 'authorization', 'cookie', 'refreshToken']);
const redact = (value) =>
  Object.fromEntries(Object.entries(value ?? {}).map(([k, v]) => [k, SENSITIVE.has(k) ? '[REDACTED]' : v]));

let tick = 0; // a fake clock keeps the durations deterministic for the demo
const now = () => (tick += 7);
const lines = [];
const log = (entry) => lines.push(JSON.stringify({ level: 'info', service: 'tuc-api', ...entry }));

const app = express();
app.use(express.json());
app.use((req, res, next) => {
  req.id = req.get('X-Request-Id') ?? randomUUID();
  res.set('X-Request-Id', req.id);
  const start = now();
  res.on('finish', () => {
    log({ msg: 'request', requestId: req.id, method: req.method, path: req.path, status: res.statusCode, durationMs: now() - start, body: req.method === 'GET' ? undefined : redact(req.body) });
  });
  next();
});
app.post('/api/v1/auth/login', (req, res) => res.status(401).json({ title: 'Invalid credentials', requestId: req.id }));
app.get('/api/v1/progress', (req, res) => res.json({ completed: 12 }));

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  const login = await fetch(\`\${base}/api/v1/auth/login\`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Request-Id': 'req-login-1' },
    body: JSON.stringify({ email: 'asha@example.com', password: 'hunter2!' }),
  });
  await login.text();
  const progress = await fetch(\`\${base}/api/v1/progress\`, { headers: { 'X-Request-Id': 'req-progress-2' } });
  await progress.text();
  lines.forEach((line) => console.log(line));
  console.log(\`password appears in logs: \${lines.some((l) => l.includes('hunter2'))}\`);
  server.close();
});`,
      output: `{"level":"info","service":"tuc-api","msg":"request","requestId":"req-login-1","method":"POST","path":"/api/v1/auth/login","status":401,"durationMs":7,"body":{"email":"asha@example.com","password":"[REDACTED]"}}
{"level":"info","service":"tuc-api","msg":"request","requestId":"req-progress-2","method":"GET","path":"/api/v1/progress","status":200,"durationMs":7}
password appears in logs: false`,
      runnable: true,
      steps: [
        'Run with `node request-logs.js` after `npm install express`. A fake clock replaces performance.now() so the durations match on every run; real code measures time.',
        'Every line is one JSON object with the same fields, so a log platform can filter all 401s on the login path or every line for one request id. JSON.stringify drops the undefined body on GET requests.',
        'The middleware reuses an incoming X-Request-Id or generates one, returns it in the response and in error bodies, and replaces sensitive fields before anything is written. In production, accept an incoming id only from trusted proxies and use a logger such as pino with its redact option.',
      ],
    },
    {
      title: 'RED metrics with percentiles and a latency histogram',
      level: 'intermediate',
      language: 'javascript',
      filename: 'red-metrics.js',
      code: `const latenciesMs = [42, 38, 51, 45, 40, 47, 39, 44, 1200, 43, 41, 46, 48, 950, 37, 44, 40, 52, 45, 43];
const statuses = latenciesMs.map((ms) => (ms > 900 ? 503 : 200));
const windowSeconds = 10;

function percentile(sorted, p) {
  const rank = Math.ceil((p / 100) * sorted.length) - 1; // nearest-rank method
  return sorted[Math.max(0, rank)];
}

const sorted = [...latenciesMs].sort((a, b) => a - b);
const average = latenciesMs.reduce((sum, ms) => sum + ms, 0) / latenciesMs.length;
const errors = statuses.filter((s) => s >= 500).length;

console.log(\`rate: \${latenciesMs.length / windowSeconds} req/s\`);
console.log(\`errors: \${errors} of \${latenciesMs.length} (\${((errors / latenciesMs.length) * 100).toFixed(1)}%)\`);
console.log(\`duration: avg \${average.toFixed(1)} ms, p50 \${percentile(sorted, 50)} ms, p90 \${percentile(sorted, 90)} ms, p95 \${percentile(sorted, 95)} ms, p99 \${percentile(sorted, 99)} ms\`);

// Prometheus-style cumulative histogram buckets (le = "less than or equal")
const buckets = [50, 100, 500, 1000, Infinity];
for (const le of buckets) {
  const count = latenciesMs.filter((ms) => ms <= le).length;
  console.log(\`http_request_duration_ms_bucket{route="/api/v1/progress",le="\${le === Infinity ? '+Inf' : le}"} \${count}\`);
}

const sloTarget = 0.99;
const budget = (1 - sloTarget) * latenciesMs.length;
console.log(\`SLO 99% success allows \${budget.toFixed(1)} failures here; observed \${errors}, budget burn \${(errors / budget).toFixed(0)}x\`);`,
      output: `rate: 2 req/s
errors: 2 of 20 (10.0%)
duration: avg 146.8 ms, p50 44 ms, p90 52 ms, p95 950 ms, p99 1200 ms
http_request_duration_ms_bucket{route="/api/v1/progress",le="50"} 16
http_request_duration_ms_bucket{route="/api/v1/progress",le="100"} 18
http_request_duration_ms_bucket{route="/api/v1/progress",le="500"} 18
http_request_duration_ms_bucket{route="/api/v1/progress",le="1000"} 19
http_request_duration_ms_bucket{route="/api/v1/progress",le="+Inf"} 20
SLO 99% success allows 0.2 failures here; observed 2, budget burn 10x`,
      runnable: true,
      steps: [
        'Run with `node red-metrics.js`; twenty fixed request samples stand in for ten seconds of traffic.',
        'The average of 146.8 ms describes no real request: most took about 44 ms and two took about a second. Percentiles show both facts: p50 is typical, p95 and p99 expose the slow tail that users actually complain about.',
        'Histograms let a metrics system compute percentiles across many instances by adding bucket counts, which is impossible with pre-computed averages. The burn rate compares failures with what the SLO allows; a sustained 10x burn should page someone.',
      ],
    },
    {
      title: 'Tracing an Express service with OpenTelemetry',
      level: 'advanced',
      language: 'javascript',
      filename: 'tracing.js',
      code: `// Load before the application: node --require ./tracing.js server.js
const { NodeSDK } = require('@opentelemetry/sdk-node');
const { getNodeAutoInstrumentations } = require('@opentelemetry/auto-instrumentations-node');
const { OTLPTraceExporter } = require('@opentelemetry/exporter-trace-otlp-http');
const { resourceFromAttributes } = require('@opentelemetry/resources');

const sdk = new NodeSDK({
  resource: resourceFromAttributes({ 'service.name': 'tuc-api', 'deployment.environment.name': process.env.NODE_ENV }),
  traceExporter: new OTLPTraceExporter({ url: process.env.OTEL_EXPORTER_OTLP_TRACES_ENDPOINT }),
  instrumentations: [getNodeAutoInstrumentations({ '@opentelemetry/instrumentation-fs': { enabled: false } })],
});
sdk.start();
process.on('SIGTERM', () => sdk.shutdown().finally(() => process.exit(0)));

// In a route: add a custom span and correlate logs with the active trace
const { trace } = require('@opentelemetry/api');
const tracer = trace.getTracer('tuc-progress');

async function saveProgress(req, res) {
  await tracer.startActiveSpan('progress.merge', async (span) => {
    try {
      span.setAttribute('tuc.lesson_count', req.body.lessons.length);
      const result = await progressService.merge(req.user.id, req.body.lessons);
      logger.info({ traceId: span.spanContext().traceId, merged: result.merged }, 'progress saved');
      res.json(result);
    } catch (err) {
      span.recordException(err);
      span.setStatus({ code: 2 }); // SpanStatusCode.ERROR
      throw err;
    } finally {
      span.end();
    }
  });
}`,
      output: `trace 4bf92f3577b34da6a3ce929d0e0e4736  PUT /api/v1/progress   182 ms
  ├─ express middleware: requireAuth                    3 ms
  ├─ progress.merge                                   171 ms   tuc.lesson_count=40
  │   ├─ mongodb find tuc.progress                     12 ms
  │   └─ mongodb bulkWrite tuc.progress               151 ms   <- the slow step
  └─ response 200`,
      steps: [
        'Uses @opentelemetry/sdk-node 0.200+ with auto-instrumentations for http, express and the MongoDB driver; logger and progressService are your own code, and the trace view is illustrative of what Jaeger, Tempo or a vendor UI shows.',
        'Auto-instrumentation creates spans for incoming requests and outgoing database and HTTP calls, and propagates the W3C traceparent header to downstream services, so one trace id follows the request everywhere.',
        'The custom span adds business context, and the trace id in the log line links logs and traces. Sample traces in high-traffic production (for example 10% plus all errors), and never put personal data in span attributes.',
      ],
    },
  ],
  lineByLine: [
    { code: 'res.set(\'X-Request-Id\', req.id);', note: 'Returns the correlation id so clients can quote it.' },
    { code: 'const rank = Math.ceil((p / 100) * sorted.length) - 1;', note: 'Nearest-rank percentile.' },
    { code: 'span.recordException(err);', note: 'Attaches the failure to the trace for diagnosis.' },
  ],
  realWorld: [
    'TUC\'s Express API logs one JSON line per request with the request id, records latency histograms per route, and alerts when more than 1% of progress saves fail over ten minutes.',
  ],
  mistakes: [
    { mistake: 'Logging free-text strings with secrets in them.', fix: 'Log structured fields and redact sensitive keys.' },
    { mistake: 'Alerting on average latency.', fix: 'Alert on percentiles and SLO burn rates.' },
    { mistake: 'Making liveness depend on the database.', fix: 'Check dependencies only in readiness.' },
  ],
  bestPractices: [
    'Log structured events with a request id.',
    'Measure percentiles, not just averages.',
    'Alert on user-facing symptoms and SLOs.',
  ],
  interview: [
    { level: 'beginner', question: 'What are the three main observability signals?', answer: 'Logs record individual events with context, metrics are aggregated numbers over time that are cheap to store and alert on, and traces follow a single request across services with timed spans.' },
    { level: 'beginner', question: 'Why use structured logs instead of plain text?', answer: 'JSON fields can be indexed, filtered and aggregated reliably, such as all errors for one request id or route, while free text needs fragile parsing and makes redacting sensitive fields harder.' },
    { level: 'intermediate', question: 'What are the RED metrics?', answer: 'Rate, the number of requests per second; Errors, the number or share of failed requests; and Duration, the latency distribution; together they describe the health of any request-driven service.' },
    { level: 'intermediate', question: 'Why are percentiles better than averages for latency?', answer: 'Averages blend fast and very slow requests into a number nobody experienced; p95 and p99 show the slow tail that real users hit, and a small share of slow requests can hide behind a good average.' },
    { level: 'advanced', question: 'How does distributed tracing connect services?', answer: 'The first service starts a trace id and passes it, with the parent span id, in the W3C traceparent header; each downstream service creates child spans, so a backend can rebuild the full request tree.' },
    { level: 'scenario', question: 'Progress saves became slow for some users this afternoon. How do you investigate?', answer: 'Check the p95 and error rate for the route by instance and time, open slow traces to find the dominant span, read logs for those trace ids, and correlate with deploys, database metrics and traffic changes.' },
    { level: 'production', question: 'What is the difference between liveness and readiness probes?', answer: 'Liveness tells the orchestrator whether to restart a stuck process and should not depend on external systems; readiness says whether to send traffic and can fail while a database or warm-up is unavailable.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Logs', task: 'Add structured request logging with ids and redaction.', expected: 'No secret ever appears in logs.' },
    { level: 'intermediate', title: 'Metrics', task: 'Record a latency histogram per route and compute p95.', expected: 'Dashboards show percentiles.' },
    { level: 'advanced', title: 'Tracing', task: 'Add OpenTelemetry to an Express API and find the slowest span.', expected: 'One trace covers the whole request.' },
  ],
  quiz: [
    { question: 'Which statistic exposes a slow tail of requests?', options: ['The average', 'The p99', 'The minimum'], answer: 1, explanation: 'Percentiles show what the slowest users experience.' },
    { question: 'Which header carries trace context between services?', options: ['X-Powered-By', 'traceparent', 'Accept'], answer: 1, explanation: 'traceparent is the W3C Trace Context header.' },
    { question: 'What should a liveness probe check?', options: ['The database', 'That the process itself responds', 'Every downstream API'], answer: 1, explanation: 'Dependency checks belong in readiness.' },
  ],
  diagrams: [],
};
