import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'expressjs',
  topicId: 'services',
  title: 'Services',
  level: 'intermediate',
  minutes: 15,
  summary: 'The service layer in an Express API: where business rules live, separating services from data access through repositories, injecting dependencies, throwing domain errors, transactions spanning several operations, and testing services without HTTP or a real database.',

  definition: [
    'A service is a module that implements an application\'s business operations, such as enrolling a student or marking progress, independent of HTTP, by coordinating repositories, other services and external systems.',
  ],
  why: [
    'Services make rules testable, reusable from HTTP handlers, jobs and scripts, and keep them in one place, which prevents inconsistent behaviour between endpoints.',
  ],
  internals: [
    'Services receive plain values (`userId`, `courseId`, a validated DTO), never `req` or `res`.',
    'Services depend on repositories (data access) and other adapters (email, cache) passed in through a factory or constructor.',
    'Domain errors such as NotFoundError, ConflictError and ForbiddenError are thrown by services and translated into status codes by the error handler.',
    'Authorisation that depends on data, such as "users may only edit their own notes", belongs in the service, because it needs the record.',
    'Operations that change several records together should run in a database transaction coordinated by the service.',
  ],
  syntax: [
    {
      title: 'Service factory',
      level: 'beginner',
      language: 'javascript',
      code: `function createNotesService({ notesRepository, clock = () => new Date() }) {
  return {
    async create(userId, { topicId, text }) {
      return notesRepository.insert({ userId, topicId, text, createdAt: clock() });
    },
  };
}`,
    },
  ],
  examples: [
    {
      title: 'A service with a repository',
      level: 'beginner',
      language: 'javascript',
      filename: 'notes-service.js',
      code: `// repositories/notes.repository.js (in-memory version of the Mongo-backed one)
function createNotesRepository() {
  const rows = new Map();
  let next = 1;
  return {
    async insert(note) { const saved = { id: String(next++), ...note }; rows.set(saved.id, saved); return saved; },
    async findById(id) { return rows.get(id) ?? null; },
    async listByUser(userId) { return [...rows.values()].filter((n) => n.userId === userId); },
  };
}

// services/notes.service.js
function createNotesService({ notesRepository }) {
  return {
    async create(userId, { topicId, text }) {
      if (!text?.trim()) throw Object.assign(new Error('Note text is required'), { status: 422 });
      return notesRepository.insert({ userId, topicId, text: text.trim() });
    },
    async listMine(userId) {
      return notesRepository.listByUser(userId);
    },
  };
}

(async () => {
  const notes = createNotesService({ notesRepository: createNotesRepository() });
  await notes.create('asha', { topicId: 'routing', text: '  Order matters ' });
  await notes.create('ravi', { topicId: 'routing', text: 'Use routers' });
  console.log('asha sees:', JSON.stringify(await notes.listMine('asha')));
  try {
    await notes.create('asha', { topicId: 'routing', text: '   ' });
  } catch (err) {
    console.log('rejected:', err.status, err.message);
  }
})();`,
      output: `asha sees: [{"id":"1","userId":"asha","topicId":"routing","text":"Order matters"}]
rejected: 422 Note text is required`,
      runnable: true,
      steps: [
        'The service receives a user id and data, not a request, so it works from any entry point.',
        'Swapping the in-memory repository for a Mongo one changes no service code.',
        'Each user only sees their own notes because the service filters by `userId`.',
      ],
    },
    {
      title: 'Ownership checks that prevent id probing',
      level: 'intermediate',
      language: 'javascript',
      filename: 'ownership.js',
      code: `class NotFoundError extends Error { status = 404; }

function createNotesService({ notesRepository }) {
  const ALLOWED = ['text', 'pinned'];
  return {
    async update(userId, noteId, changes) {
      const note = await notesRepository.findById(noteId);
      // same error whether the note is missing or belongs to someone else
      if (!note || note.userId !== userId) throw new NotFoundError('Note not found');
      for (const key of ALLOWED) if (key in changes) note[key] = changes[key];
      return note;
    },
  };
}

(async () => {
  const rows = new Map([['n1', { id: 'n1', userId: 'asha', text: 'Mine', pinned: false }]]);
  const service = createNotesService({ notesRepository: { findById: async (id) => rows.get(id) ?? null } });

  console.log(JSON.stringify(await service.update('asha', 'n1', { pinned: true, userId: 'ravi' })));
  for (const [user, id] of [['ravi', 'n1'], ['ravi', 'n999']]) {
    try { await service.update(user, id, { text: 'hacked' }); }
    catch (err) { console.log(\`\${user} -> \${id}:\`, err.status, err.message); }
  }
  console.log('text after attempts:', rows.get('n1').text);
})();`,
      output: `{"id":"n1","userId":"asha","text":"Mine","pinned":true}
ravi -> n1: 404 Note not found
ravi -> n999: 404 Note not found
text after attempts: Mine`,
      runnable: true,
      steps: [
        'The `userId` in the changes was ignored because only allowlisted fields can be updated, so ownership cannot be transferred.',
        'Another user\'s note and a missing note produce the same 404, so attackers cannot discover which ids exist.',
        'Because the check lives in the service, every route and job that updates notes gets it automatically.',
      ],
    },
    {
      title: 'Testing a service with fakes and a fixed clock',
      level: 'advanced',
      language: 'javascript',
      filename: 'streak-service.test.js',
      code: `const assert = require('node:assert/strict');

function createStreakService({ activityRepository, clock }) {
  const day = (d) => d.toISOString().slice(0, 10);
  return {
    async recordActivity(userId) {
      const today = day(clock());
      const last = await activityRepository.lastDay(userId);
      const yesterday = day(new Date(clock().getTime() - 86_400_000));
      const current = await activityRepository.streak(userId);
      const streak = last === today ? current : last === yesterday ? current + 1 : 1;
      await activityRepository.save(userId, today, streak);
      return streak;
    },
  };
}

function fakeRepo(initial) {
  const state = { ...initial };
  return {
    state,
    async lastDay() { return state.lastDay; },
    async streak() { return state.streak; },
    async save(userId, lastDay, streak) { Object.assign(state, { lastDay, streak }); },
  };
}

(async () => {
  const at = (iso) => () => new Date(iso);
  const cases = [
    ['continues yesterday', { lastDay: '2026-03-09', streak: 4 }, 5],
    ['same day again', { lastDay: '2026-03-10', streak: 4 }, 4],
    ['gap resets', { lastDay: '2026-03-01', streak: 9 }, 1],
    ['first activity', { lastDay: null, streak: 0 }, 1],
  ];
  for (const [name, initial, expected] of cases) {
    const repo = fakeRepo(initial);
    const service = createStreakService({ activityRepository: repo, clock: at('2026-03-10T08:00:00Z') });
    const streak = await service.recordActivity('u1');
    assert.equal(streak, expected);
    assert.equal(repo.state.lastDay, '2026-03-10');
    console.log(\`ok - \${name}: \${streak}\`);
  }
})();`,
      output: `ok - continues yesterday: 5
ok - same day again: 4
ok - gap resets: 1
ok - first activity: 1`,
      runnable: true,
      steps: [
        'Injecting the clock makes date logic deterministic; tests never depend on the day they run.',
        'The fake repository is a few lines and lets every edge case be tested in milliseconds without a database.',
        'The same service is wired to the Mongo repository and the real clock in production.',
      ],
    },
  ],
  lineByLine: [
    { code: 'notesService.update(req, res)', note: 'Couples the service to Express; pass userId, noteId and validated changes instead.' },
    { code: 'Object.assign(note, req.body)', note: 'Mass assignment lets clients change userId, role or other protected fields; copy allowlisted fields only.' },
  ],
  realWorld: [
    'TUC\'s `notesService.update(userId, noteId, changes)` loads the note through `notesRepository`, throws NotFoundError when it does not exist or belongs to another user (so ids cannot be probed), applies allowed fields only and saves.',
  ],
  mistakes: [
    { mistake: 'Checking ownership only in the controller of one route.', fix: 'Put the rule in the service so every caller enforces it.' },
    { mistake: 'Calling new Date() deep inside business logic.', fix: 'Inject a clock so time-based rules can be tested.' },
  ],
  bestPractices: [
    'Never pass req or res into a service.',
    'Enforce ownership rules in services.',
    'Return plain data, not database documents with hidden fields.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the service layer in an Express API?', answer: 'The layer containing business operations and rules, called by controllers, jobs or scripts with plain arguments, that coordinates repositories and external systems and knows nothing about HTTP.' },
    { level: 'beginner', question: 'Why should services not receive req and res?', answer: 'It ties business logic to Express, makes it unusable from jobs, CLIs or other transports, and forces tests to fake HTTP objects; plain arguments keep services portable and easy to test.' },
    { level: 'intermediate', question: 'What is the difference between a service and a repository?', answer: 'A repository encapsulates data access such as Mongo queries for one collection; a service applies business rules and may combine several repositories and external calls in one operation.' },
    { level: 'intermediate', question: 'Where should ownership checks like "users edit only their own notes" be enforced?', answer: 'In the service, after loading the record, comparing its owner with the authenticated user id, so the rule applies to every route and caller and cannot be bypassed by a new endpoint.' },
    { level: 'advanced', question: 'Why return 404 instead of 403 when a user requests another user\'s note?', answer: 'It avoids revealing that the id exists, preventing enumeration of other users\' records; 403 is appropriate when the existence of the resource is not sensitive.' },
    { level: 'scenario', question: 'A bug lets a student change their role by sending role: "admin" in a profile update. How would you fix it at the service layer?', answer: 'Accept only an explicit allowlist of editable fields such as name and avatar, validate them with a schema, ignore or reject everything else and add a test that role cannot change.' },
    { level: 'production', question: 'How should a service handle an operation that writes to two collections?', answer: 'Run both writes in a database transaction or session so they commit or roll back together, keep the transaction inside the service, and make the operation idempotent where retries are possible.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Notes', task: 'Implement create, list, update and delete in a notes service with an in-memory repository.', expected: 'Ownership enforced in each method.' },
    { level: 'intermediate', title: 'Errors', task: 'Make the service throw NotFoundError and ConflictError and map them in the error handler.', expected: 'Correct status codes.' },
    { level: 'advanced', title: 'Tests', task: 'Write four unit tests for a service using fakes and a fixed clock.', expected: 'Tests run in under 100 ms.' },
  ],
  quiz: [
    { question: 'What should a service receive?', options: ['req and res', 'Plain values such as userId and data', 'The Express app'], answer: 1, explanation: 'Services are independent of HTTP.' },
    { question: 'Where do database queries live in a layered Express app?', options: ['Controllers', 'Repositories or models', 'Routes'], answer: 1, explanation: 'Repositories encapsulate data access used by services.' },
    { question: 'Why inject a clock into a service?', options: ['Performance', 'To test date logic deterministically', 'Express requires it'], answer: 1, explanation: 'A fake clock makes time-based rules repeatable in tests.' },
  ],
  diagrams: [],
};
