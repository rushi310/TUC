import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'backend',
  topicId: 'shared-api-contracts',
  title: 'Shared API Contracts',
  level: 'advanced',
  minutes: 15,
  summary: 'How to keep an Angular client and a backend in agreement: treat an OpenAPI document as the shared contract, generate TypeScript types or clients from it, classify changes as compatible or breaking, version DTOs when a break is unavoidable, and read responses tolerantly.',

  definition: [
    'A shared API contract is a machine-readable description of endpoints, request and response shapes and error formats that both the server and its clients are built and tested against, typically an OpenAPI 3.1 document.',
  ],
  why: [
    'When the front end hand-writes interfaces that mirror the backend, every rename or new required field becomes a production incident; a shared contract plus generated types moves those failures to compile time and to CI.',
  ],
  internals: [
    'Contract first or code first: write OpenAPI and generate server stubs and clients, or annotate code (springdoc for Spring, zod-to-openapi or similar for Express) and publish the generated document; either way, the published document is the source of truth.',
    'Generated clients: openapi-typescript produces types only; openapi-generator\'s typescript-angular target produces Angular services; generated code is regenerated, never edited, and checked in CI.',
    'Compatible changes: adding optional request fields, adding response fields, adding endpoints. Breaking changes: removing or renaming fields, changing types, making a field required, tightening validation, changing status codes or error formats. Adding enum values can break strict clients.',
    'Versioned DTOs: the server keeps one internal model and maps it to /api/v1 and /api/v2 representations, so old clients keep working until a documented sunset date.',
    'Tolerant reader: clients ignore unknown fields and use defaults for missing optional ones, so additive server changes never break them.',
  ],
  syntax: [
    {
      title: 'One contract, two sides',
      level: 'beginner',
      language: 'typescript',
      code: `// shared/contracts.ts
export interface StudentDto { id: string; name: string; email: string }
export interface Page<T> { items: T[]; page: number; total: number }
// server:  res.json(page satisfies Page<StudentDto>)
// client:  http.get<Page<StudentDto>>('/api/v1/students')`,
    },
  ],
  examples: [
    {
      title: 'Typed calls generated from OpenAPI',
      level: 'beginner',
      language: 'typescript',
      filename: 'progress-api.ts',
      code: `// package.json script: "api:types": "openapi-typescript ../backend/openapi.yaml -o src/app/core/api/schema.d.ts"
import type { components, paths } from './api/schema';

type ProgressDto = components['schemas']['Progress'];
type SaveProgressBody = paths['/progress/{topicId}']['put']['requestBody']['content']['application/json'];

@Service()
export class ProgressApi {
  private readonly http = inject(HttpClient);

  get(topicId: string) {
    return this.http.get<ProgressDto>(\`/api/v1/progress/\${topicId}\`);
  }

  save(topicId: string, body: SaveProgressBody) {
    return this.http.put<ProgressDto>(\`/api/v1/progress/\${topicId}\`, body);
  }
}

// After the backend renames "percent" to "percentComplete" and the types are regenerated:
// this.progressApi.save('jwt', { percent: 60 });`,
      output: `$ npm run api:types
✨ openapi-typescript
🚀 ../backend/openapi.yaml → src/app/core/api/schema.d.ts

$ ng build
✘ [ERROR] TS2353: Object literal may only specify known properties, and 'percent' does not exist in type '{ percentComplete: number; }'.`,
      steps: [
        'Install openapi-typescript as a dev dependency and run the script whenever the contract changes; the command and compiler output are illustrative.',
        'The Angular code never declares its own copy of Progress; it derives every type from the generated schema, so a renamed field becomes a compile error instead of undefined at runtime.',
        'Commit the generated file or generate it in CI, but never edit it by hand; a CI step that regenerates and fails on a diff keeps it in sync.',
      ],
    },
    {
      title: 'Classifying contract changes as safe or breaking',
      level: 'intermediate',
      language: 'javascript',
      filename: 'contract-diff.js',
      code: `function diff(before, after) {
  const findings = [];
  for (const [schema, old] of Object.entries(before)) {
    const next = after[schema];
    const isResponse = old.usage === 'response';
    for (const [field, spec] of Object.entries(old.properties)) {
      const now = next.properties[field];
      if (!now) findings.push(['BREAKING', \`\${schema}.\${field} removed\`]);
      else if (now.type !== spec.type) findings.push(['BREAKING', \`\${schema}.\${field} changed from \${spec.type} to \${now.type}\`]);
      else if (isResponse && spec.enum && now.enum.some((v) => !spec.enum.includes(v))) findings.push(['RISKY', \`\${schema}.\${field} gained enum values \${now.enum.filter((v) => !spec.enum.includes(v)).join(', ')}\`]);
    }
    for (const field of Object.keys(next.properties)) {
      if (old.properties[field]) continue;
      const required = next.required.includes(field);
      if (!isResponse && required) findings.push(['BREAKING', \`\${schema}.\${field} added as required request field\`]);
      else findings.push(['SAFE', \`\${schema}.\${field} added\${isResponse ? ' to response' : ' as optional request field'}\`]);
    }
  }
  return findings;
}

const v1 = {
  SaveProgress: { usage: 'request', required: ['percent'], properties: { percent: { type: 'integer' } } },
  Progress: { usage: 'response', required: ['topicId', 'percent', 'status'], properties: { topicId: { type: 'string' }, percent: { type: 'integer' }, status: { type: 'string', enum: ['not-started', 'in-progress', 'done'] } } },
};
const proposal = {
  SaveProgress: { usage: 'request', required: ['percent', 'source'], properties: { percent: { type: 'integer' }, note: { type: 'string' }, source: { type: 'string' } } },
  Progress: { usage: 'response', required: ['topicId', 'percent', 'status'], properties: { topicId: { type: 'string' }, percent: { type: 'number' }, status: { type: 'string', enum: ['not-started', 'in-progress', 'done', 'archived'] }, updatedAt: { type: 'string' } } },
};

const findings = diff(v1, proposal);
for (const [level, message] of findings) console.log(\`\${level.padEnd(9)}\${message}\`);
const breaking = findings.filter(([level]) => level === 'BREAKING').length;
console.log(breaking ? \`verdict: \${breaking} breaking changes, ship as /api/v2 or redesign\` : 'verdict: compatible with /api/v1');`,
      output: `SAFE     SaveProgress.note added as optional request field
BREAKING SaveProgress.source added as required request field
BREAKING Progress.percent changed from integer to number
RISKY    Progress.status gained enum values archived
SAFE     Progress.updatedAt added to response
verdict: 2 breaking changes, ship as /api/v2 or redesign`,
      runnable: true,
      steps: [
        'Run with `node contract-diff.js`; it compares two tiny schema maps instead of full OpenAPI documents. Tools such as oasdiff apply the same rules to real OpenAPI files in CI.',
        'Requests and responses are judged differently: a new required request field breaks old clients that do not send it, while a new response field is safe for tolerant readers.',
        'Widening integer to number is flagged as breaking because generated clients and validators may reject or mishandle fractional values; an added enum value is risky because exhaustive switch statements on the client have no branch for it.',
      ],
    },
    {
      title: 'Versioned DTOs over one internal model',
      level: 'advanced',
      language: 'javascript',
      filename: 'versioned-dtos.js',
      code: `const express = require('express');

// One internal model
const progress = { userId: 'u1', topicId: 'jwt', completedLessons: 3, totalLessons: 5, updatedAt: new Date('2026-02-01T10:00:00Z'), internalScore: 0.83 };

// One mapper per published version
const toV1 = (p) => ({ topicId: p.topicId, percent: Math.round((100 * p.completedLessons) / p.totalLessons) });
const toV2 = (p) => ({ topicId: p.topicId, completed: p.completedLessons, total: p.totalLessons, updatedAt: p.updatedAt.toISOString() });

const app = express();
app.get('/api/v1/progress/:topicId', (req, res) => {
  res.set('Deprecation', '@1798761600');
  res.set('Sunset', 'Fri, 01 Jan 2027 00:00:00 GMT');
  res.set('Link', '</api/v2/progress>; rel="successor-version"');
  res.json(toV1(progress));
});
app.get('/api/v2/progress/:topicId', (req, res) => res.json(toV2(progress)));

// Tolerant reader on the client: picks what it needs, ignores the rest
const readV1 = (body) => ({ topicId: body.topicId, percent: body.percent ?? 0 });

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  const v1 = await fetch(\`\${base}/api/v1/progress/jwt\`);
  console.log(\`v1 -> \${await v1.text()}\`);
  console.log(\`v1 headers: Deprecation \${v1.headers.get('deprecation')}, Sunset \${v1.headers.get('sunset')}\`);
  const v2 = await fetch(\`\${base}/api/v2/progress/jwt\`);
  console.log(\`v2 -> \${await v2.text()}\`);
  const futureV1 = { topicId: 'jwt', percent: 60, streakDays: 4, badges: ['first-lesson'] };
  console.log(\`tolerant reader on an extended v1 body -> \${JSON.stringify(readV1(futureV1))}\`);
  server.close();
});`,
      output: `v1 -> {"topicId":"jwt","percent":60}
v1 headers: Deprecation @1798761600, Sunset Fri, 01 Jan 2027 00:00:00 GMT
v2 -> {"topicId":"jwt","completed":3,"total":5,"updatedAt":"2026-02-01T10:00:00.000Z"}
tolerant reader on an extended v1 body -> {"topicId":"jwt","percent":60}`,
      runnable: true,
      steps: [
        'Run with `node versioned-dtos.js` after `npm install express`.',
        'Both versions read the same internal record, so data is stored once and only the mapping differs; internalScore and userId never appear in either DTO.',
        'The v1 response announces its retirement with the Deprecation header (RFC 9745 structured date, here 1 January 2027 as a Unix timestamp), a Sunset header (RFC 8594) and a successor link, so clients and monitoring can plan the move. The tolerant reader keeps working when v1 later gains optional fields.',
      ],
    },
  ],
  lineByLine: [
    { code: 'type ProgressDto = components[\'schemas\'][\'Progress\'];', note: 'Derives client types from the generated contract.' },
    { code: 'if (!isResponse && required)', note: 'A new required request field breaks existing clients.' },
    { code: 'res.set(\'Sunset\', \'Fri, 01 Jan 2027 00:00:00 GMT\')', note: 'Announces when the old version stops working.' },
  ],
  realWorld: [
    'TUC\'s Angular app and Express backend are deployed separately; a contract test in CI can compare the published OpenAPI document with the previous one and block breaking changes on /api/v1.',
  ],
  mistakes: [
    { mistake: 'Hand-writing client interfaces that mirror the server.', fix: 'Generate them from the published contract.' },
    { mistake: 'Renaming fields in place on a live version.', fix: 'Add the new field, deprecate the old one, version if needed.' },
    { mistake: 'Clients that fail on unknown fields.', fix: 'Read tolerantly and ignore what you do not use.' },
  ],
  bestPractices: [
    'Publish one contract and generate from it.',
    'Classify every change before merging.',
    'Version only when a break is unavoidable.',
  ],
  interview: [
    { level: 'beginner', question: 'What is an API contract and why share it between Angular and the backend?', answer: 'It is a machine-readable description of endpoints, payloads and errors, usually OpenAPI; sharing it lets both sides generate types, validate requests and detect incompatible changes in CI instead of in production.' },
    { level: 'beginner', question: 'What is the difference between contract-first and code-first API development?', answer: 'Contract-first writes the OpenAPI document before code and generates stubs and clients; code-first annotates implementation code and exports the document. Contract-first suits several teams agreeing up front, code-first suits a single team iterating quickly.' },
    { level: 'intermediate', question: 'Which API changes are backward compatible?', answer: 'Adding endpoints, adding optional request fields and adding response fields that tolerant clients ignore; removing or renaming fields, changing types, adding required inputs and changing error formats are breaking.' },
    { level: 'intermediate', question: 'What is the tolerant reader pattern?', answer: 'Clients read only the fields they need, ignore unknown ones and default missing optional values, so servers can extend responses without coordinated releases.' },
    { level: 'advanced', question: 'How do you version DTOs without duplicating business logic?', answer: 'Keep one domain model and service, and add a mapper per published version at the controller boundary; v1 and v2 routes call the same service and differ only in how the result is shaped.' },
    { level: 'scenario', question: 'A backend team wants to change percent from integer to decimal in /api/v1. How do you handle it?', answer: 'Treat it as breaking for strict clients: add a new optional field such as percentExact, keep percent unchanged, update the Angular client to prefer the new field, and remove the old one only in a new version after the sunset date.' },
    { level: 'production', question: 'How can CI prevent accidental contract breaks?', answer: 'Generate the OpenAPI document on every build, diff it against the last released version with a tool like oasdiff, fail on breaking changes to supported versions, and run consumer contract tests against the server.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Generate', task: 'Generate TypeScript types from an OpenAPI file and use them in an Angular service.', expected: 'A renamed field breaks the build.' },
    { level: 'intermediate', title: 'Diff', task: 'Classify a list of contract changes as safe, risky or breaking.', expected: 'Each verdict has a reason.' },
    { level: 'advanced', title: 'Version', task: 'Serve v1 and v2 DTOs from one internal model with deprecation headers.', expected: 'Old clients keep working.' },
  ],
  quiz: [
    { question: 'Which change is safe for existing clients?', options: ['Removing a response field', 'Adding an optional request field', 'Renaming a field'], answer: 1, explanation: 'Optional additions do not break clients.' },
    { question: 'What should be done with generated client code?', options: ['Edit it by hand', 'Regenerate it from the contract', 'Copy it into the backend'], answer: 1, explanation: 'Generated code is never hand-edited.' },
    { question: 'What does a Sunset header announce?', options: ['A new feature', 'When an endpoint will stop working', 'A cache expiry'], answer: 1, explanation: 'RFC 8594 defines the Sunset header.' },
  ],
  diagrams: [],
};
