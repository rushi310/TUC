import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'backend',
  topicId: 'clean-and-hexagonal-architecture',
  title: 'Clean and Hexagonal Architecture',
  level: 'advanced',
  minutes: 16,
  summary: 'How Clean Architecture and Hexagonal (ports and adapters) architecture put the domain and its use cases at the centre, define ports for what the core needs and offers, plug in driving adapters such as HTTP and CLI and driven adapters such as databases and email, and when the extra structure pays for itself.',

  definition: [
    'Hexagonal architecture, introduced by Alistair Cockburn, isolates application logic behind ports (interfaces owned by the core) that adapters implement or call; Clean Architecture, by Robert C. Martin, expresses the same idea as concentric circles where source dependencies only point inward.',
  ],
  why: [
    'When business logic depends directly on Express, Mongoose or an email SDK, replacing or testing any of them touches the rules themselves; ports and adapters keep the core independent so infrastructure can change and use cases can be tested in milliseconds.',
  ],
  internals: [
    'Core: entities and use cases (interactors) with no framework imports. Use cases express what the application does, such as IssueCertificate or AddBookmark.',
    'Driven (secondary) ports: interfaces the core needs, such as ProgressRepository or Notifier, implemented by adapters for MongoDB, PostgreSQL, SMTP or an in-memory fake.',
    'Driving (primary) ports: the use-case interfaces the outside world calls, invoked by adapters such as REST controllers, CLI commands, message consumers or scheduled jobs.',
    'The dependency rule: adapters depend on the core, never the reverse; composition happens at the edge (main, a Spring configuration or an Express bootstrap file) where concrete adapters are wired in.',
    'Trade-offs: more files and mapping code. It pays off for long-lived, rule-heavy domains with several entry points or replaceable infrastructure, and is overkill for thin CRUD services.',
  ],
  syntax: [
    {
      title: 'Port and adapter',
      level: 'beginner',
      language: 'typescript',
      code: `// port: owned by the core
interface StudentRepository {
  findById(id: string): Promise<Student | null>
  save(student: Student): Promise<void>
}
// adapter: owned by the infrastructure
class MongoStudentRepository implements StudentRepository { /* uses the driver */ }
// use case depends on the port only
class EnrollStudent { constructor(private readonly students: StudentRepository) {} }`,
    },
  ],
  examples: [
    {
      title: 'Ports and swappable driven adapters',
      level: 'beginner',
      language: 'javascript',
      filename: 'certificates.js',
      code: `// Core use case: no imports from frameworks, databases or HTTP
function createIssueCertificate({ progress, certificates, notifier, clock }) {
  return async function issueCertificate(userId, courseId) {
    const { completed, total } = await progress.forCourse(userId, courseId);
    if (completed < total) return { issued: false, reason: \`\${total - completed} lessons remaining\` };
    const certificate = { userId, courseId, issuedOn: clock().slice(0, 10) };
    await certificates.save(certificate);
    await notifier.certificateIssued(certificate);
    return { issued: true, certificate };
  };
}

// Driven adapters that implement the ports
const progressTable = { 'u1:java': { completed: 12, total: 12 }, 'u2:java': { completed: 9, total: 12 } };
const inMemoryProgress = { forCourse: async (userId, courseId) => progressTable[\`\${userId}:\${courseId}\`] };
const inMemoryCertificates = {
  rows: [],
  async save(certificate) {
    this.rows.push(certificate);
  },
};
const consoleNotifier = { certificateIssued: async (c) => console.log(\`[console] certificate for \${c.userId} in \${c.courseId}\`) };
const outboxNotifier = {
  outbox: [],
  async certificateIssued(c) {
    this.outbox.push({ type: 'email', to: c.userId, template: 'certificate' });
  },
};
const fixedClock = () => '2026-03-01T09:30:00.000Z';

async function main() {
  const devIssue = createIssueCertificate({ progress: inMemoryProgress, certificates: inMemoryCertificates, notifier: consoleNotifier, clock: fixedClock });
  console.log(JSON.stringify(await devIssue('u1', 'java')));
  console.log(JSON.stringify(await devIssue('u2', 'java')));

  const outboxIssue = createIssueCertificate({ progress: inMemoryProgress, certificates: inMemoryCertificates, notifier: outboxNotifier, clock: fixedClock });
  await outboxIssue('u1', 'java');
  console.log(\`outbox: \${JSON.stringify(outboxNotifier.outbox)}\`);
  console.log(\`certificates saved: \${inMemoryCertificates.rows.length}\`);
}
main();`,
      output: `[console] certificate for u1 in java
{"issued":true,"certificate":{"userId":"u1","courseId":"java","issuedOn":"2026-03-01"}}
{"issued":false,"reason":"3 lessons remaining"}
outbox: [{"type":"email","to":"u1","template":"certificate"}]
certificates saved: 2`,
      runnable: true,
      steps: [
        'Run with `node certificates.js`; it uses no packages.',
        'The use case only knows three ports (progress, certificates, notifier) and a clock; it never learns whether they are MongoDB, PostgreSQL, SMTP or in-memory objects.',
        'Swapping consoleNotifier for outboxNotifier changes how the learner is told without touching the rule that 12 of 12 lessons earn a certificate.',
      ],
    },
    {
      title: 'One use case, two driving adapters',
      level: 'intermediate',
      language: 'javascript',
      filename: 'bookmarks-adapters.js',
      code: `const express = require('express');

class InvalidInput extends Error {}

// Core use case
function createAddBookmark({ bookmarks }) {
  return async ({ userId, topicId }) => {
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(topicId ?? '')) throw new InvalidInput('topicId must be kebab-case');
    const bookmark = { userId, topicId };
    await bookmarks.add(bookmark);
    return bookmark;
  };
}

// Driven adapter
const store = new Set();
const addBookmark = createAddBookmark({ bookmarks: { add: async (b) => store.add(\`\${b.userId}:\${b.topicId}\`) } });

// Driving adapter 1: HTTP
const app = express();
app.use(express.json());
app.post('/bookmarks', async (req, res) => {
  try {
    res.status(201).json(await addBookmark({ userId: req.get('X-Demo-User'), topicId: req.body.topicId }));
  } catch (err) {
    if (err instanceof InvalidInput) return res.status(400).json({ error: err.message });
    throw err;
  }
});

// Driving adapter 2: command line
async function cli(argv) {
  const [command, action, userId, topicId] = argv;
  if (command !== 'bookmark' || action !== 'add') return 'usage: bookmark add <userId> <topicId>';
  try {
    return \`ok \${JSON.stringify(await addBookmark({ userId, topicId }))}\`;
  } catch (err) {
    if (err instanceof InvalidInput) return \`error: \${err.message}\`;
    throw err;
  }
}

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  for (const topicId of ['jwt', 'JWT Basics']) {
    const res = await fetch(\`\${base}/bookmarks\`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Demo-User': 'u1' },
      body: JSON.stringify({ topicId }),
    });
    console.log(\`http POST /bookmarks \${topicId} -> \${res.status} \${await res.text()}\`);
  }
  for (const args of [['bookmark', 'add', 'u1', 'sql-joins'], ['bookmark', 'add', 'u1', 'Bad_Topic'], ['bookmark', 'list']]) {
    console.log(\`cli \${args.join(' ')} -> \${await cli(args)}\`);
  }
  console.log(\`stored: \${[...store].join(', ')}\`);
  server.close();
});`,
      output: `http POST /bookmarks jwt -> 201 {"userId":"u1","topicId":"jwt"}
http POST /bookmarks JWT Basics -> 400 {"error":"topicId must be kebab-case"}
cli bookmark add u1 sql-joins -> ok {"userId":"u1","topicId":"sql-joins"}
cli bookmark add u1 Bad_Topic -> error: topicId must be kebab-case
cli bookmark list -> usage: bookmark add <userId> <topicId>
stored: u1:jwt, u1:sql-joins`,
      runnable: true,
      steps: [
        'Run with `node bookmarks-adapters.js` after `npm install express`. The X-Demo-User header stands in for real authentication to keep the example short; never trust such a header in production.',
        'Both adapters translate their input into the same use-case call and translate InvalidInput back into their own language: a 400 response for HTTP, an error line for the CLI.',
        'The validation rule lives once in the core, so a message-queue consumer or scheduled job added later gets it for free.',
      ],
    },
    {
      title: 'Package layout and an architecture test in Java',
      level: 'advanced',
      language: 'java',
      filename: 'HexagonalArchitectureTest.java',
      code: `// src/main/java/com/tuc/progress/
//   domain/             Progress, LessonId            (plain Java, no Spring imports)
//   application/        RecordLessonCompleted (use case), ProgressRepository (port), ProgressEvents (port)
//   adapter/in/web/     ProgressController             (driving adapter)
//   adapter/out/mongo/  MongoProgressRepository        (driven adapter implementing the port)
//   config/             ProgressConfiguration          (composition root: @Bean wiring)

package com.tuc.progress.application;

public interface ProgressRepository {
  Optional<Progress> find(UserId user, TopicId topic);
  void save(Progress progress);
}

public class RecordLessonCompleted {
  private final ProgressRepository repository;
  private final ProgressEvents events;

  public RecordLessonCompleted(ProgressRepository repository, ProgressEvents events) {
    this.repository = repository;
    this.events = events;
  }

  public Progress handle(UserId user, TopicId topic, LessonId lesson) {
    Progress progress = repository.find(user, topic).orElseGet(() -> Progress.start(user, topic));
    if (progress.complete(lesson)) {
      repository.save(progress);
      events.lessonCompleted(user, topic, lesson);
    }
    return progress;
  }
}

// src/test/java/com/tuc/progress/HexagonalArchitectureTest.java
@AnalyzeClasses(packages = "com.tuc.progress")
class HexagonalArchitectureTest {

  @ArchTest
  static final ArchRule coreIsFrameworkFree = noClasses()
      .that().resideInAnyPackage("..domain..", "..application..")
      .should().dependOnClassesThat().resideInAnyPackage("org.springframework..", "..adapter..");

  @ArchTest
  static final ArchRule adaptersDoNotTalkToEachOther = noClasses()
      .that().resideInAPackage("..adapter.in..")
      .should().dependOnClassesThat().resideInAPackage("..adapter.out..");
}`,
      output: `$ ./mvnw test -Dtest=HexagonalArchitectureTest
[INFO] Tests run: 2, Failures: 0, Errors: 0, Skipped: 0

After adding \`import org.springframework.stereotype.Service;\` to RecordLessonCompleted:
Architecture Violation [Priority: MEDIUM] - Rule 'no classes that reside in any package ['..domain..', '..application..'] should depend on classes that reside in any package ['org.springframework..', '..adapter..']' was violated (1 times)`,
      steps: [
        'Add the com.tngtech.archunit:archunit-junit5 test dependency and lay out packages as shown; the Maven and ArchUnit output is illustrative.',
        'The use case and its ports live in application and are plain Java; Spring only appears in the adapters and in a configuration class that creates RecordLessonCompleted as a @Bean.',
        'The ArchUnit rules turn the dependency rule into a failing test, so a convenient framework import into the core is caught by CI rather than months later.',
      ],
    },
  ],
  lineByLine: [
    { code: 'createIssueCertificate({ progress, certificates, notifier, clock })', note: 'The use case receives its driven ports.' },
    { code: 'if (err instanceof InvalidInput) return res.status(400)...', note: 'A driving adapter translates core errors into its protocol.' },
    { code: 'noClasses().that().resideInAnyPackage("..domain..", "..application..")', note: 'ArchUnit enforces the dependency rule in tests.' },
  ],
  realWorld: [
    'TUC\'s migration logic for localStorage progress is a good candidate: the same use case can be driven by the REST endpoint and by an administrative CLI, with MongoDB behind a repository port.',
  ],
  mistakes: [
    { mistake: 'Letting framework annotations leak into the domain.', fix: 'Keep the core plain and wire it in configuration.' },
    { mistake: 'Designing ports around one database\'s API.', fix: 'Name ports after what the use case needs.' },
    { mistake: 'Applying hexagonal layers to trivial CRUD.', fix: 'Use it where rules and entry points justify it.' },
  ],
  bestPractices: [
    'Keep frameworks out of the core.',
    'Define ports from the core\'s point of view.',
    'Wire adapters in one composition root.',
  ],
  interview: [
    { level: 'beginner', question: 'What are ports and adapters in hexagonal architecture?', answer: 'Ports are interfaces owned by the application core, describing what it offers or needs; adapters are the technology-specific implementations, such as REST controllers, database repositories or email senders, that plug into them.' },
    { level: 'beginner', question: 'What is the difference between driving and driven adapters?', answer: 'Driving adapters, such as HTTP controllers, CLIs and message consumers, call the application\'s use cases; driven adapters, such as repositories and notifiers, are called by the core through its outbound ports.' },
    { level: 'intermediate', question: 'What is the dependency rule in Clean Architecture?', answer: 'Source code dependencies only point inward toward entities and use cases, so outer layers like frameworks, UI and databases depend on the core and never the other way around.' },
    { level: 'intermediate', question: 'How is hexagonal architecture different from classic layered architecture?', answer: 'Layers stack top to bottom and often let services depend on concrete persistence, while hexagonal treats all infrastructure, inbound and outbound, as interchangeable adapters around a framework-free core.' },
    { level: 'advanced', question: 'When is hexagonal architecture worth the extra effort?', answer: 'For long-lived systems with significant business rules, several entry points or replaceable infrastructure; for small CRUD services the additional interfaces and mapping are usually unnecessary.' },
    { level: 'scenario', question: 'A team wants to move from MongoDB to PostgreSQL without touching business logic. How does ports and adapters help?', answer: 'The core only depends on repository ports, so the team writes a PostgreSQL adapter that implements them, runs the same use-case tests against both, and switches the wiring in the composition root.' },
    { level: 'production', question: 'How do you stop architecture rules from eroding over time?', answer: 'Encode them as automated checks, such as ArchUnit for Java or dependency-cruiser and ESLint import rules for Node, and run them in CI alongside the regular tests.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Ports', task: 'Write a use case that depends only on ports and test it with in-memory adapters.', expected: 'No framework imports in the core.' },
    { level: 'intermediate', title: 'Adapters', task: 'Drive one use case from HTTP and a CLI.', expected: 'Both share the same validation rule.' },
    { level: 'advanced', title: 'Enforce', task: 'Add an architecture test that forbids framework imports in the core.', expected: 'The test fails on a violation.' },
  ],
  quiz: [
    { question: 'Who owns a port interface?', options: ['The adapter', 'The application core', 'The framework'], answer: 1, explanation: 'Ports are defined by the core for its own needs.' },
    { question: 'Which is a driving adapter?', options: ['A MongoDB repository', 'A REST controller', 'An SMTP client'], answer: 1, explanation: 'Controllers call into the use cases.' },
    { question: 'Which way do source dependencies point?', options: ['Outward', 'Inward', 'Both ways'], answer: 1, explanation: 'Dependencies point toward the core.' },
  ],
  diagrams: [],
};
