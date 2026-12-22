import { describe, expect, it } from 'vitest';
import { DiagramStep, Lesson } from '../core/models/curriculum.models';
import { DIAGRAMS } from './diagrams';
import { DOMAINS, SYLLABUS_LOADERS } from './domains';
import { QUESTION_COUNTS, SUMMARY_LOADERS } from './lesson-summaries';
import { LESSONS } from './lessons';
import { LEARNING_PATHS } from './paths';

/**
 * Content integrity checks. These guard the content rules of the platform:
 * no broken links between syllabus, lessons and diagrams, and no empty or malformed lessons.
 */
describe('curriculum content', () => {
  it('has a syllabus loader for every domain and no orphans', () => {
    expect(Object.keys(SYLLABUS_LOADERS).sort()).toEqual(DOMAINS.map((d) => d.id).sort());
  });

  it('has unique domain ids', () => {
    expect(new Set(DOMAINS.map((d) => d.id)).size).toBe(DOMAINS.length);
  });

  it('every syllabus is complete and topic ids are unique within a domain', async () => {
    for (const domain of DOMAINS) {
      const syllabus = await SYLLABUS_LOADERS[domain.id]();
      expect(syllabus.id, domain.id).toBe(domain.id);
      expect(syllabus.modules.length, `${domain.id} modules`).toBeGreaterThan(0);
      expect(syllabus.outcomes.length, `${domain.id} outcomes`).toBeGreaterThan(0);

      const ids = syllabus.modules.flatMap((m) => m.topics.map((t) => t.id));
      const dupes = ids.filter((id, i) => ids.indexOf(id) !== i);
      expect(dupes, `${domain.id} duplicate topic ids`).toEqual([]);

      syllabus.modules.forEach((m, i) => {
        expect(m.number, `${domain.id} module numbering`).toBe(i + 1);
        expect(m.topics.length, `${domain.id}/${m.id} topics`).toBeGreaterThan(0);
        expect(m.hours, `${domain.id}/${m.id} hours`).toBeGreaterThan(0);
        expect(m.outcomes.length, `${domain.id}/${m.id} outcomes`).toBeGreaterThan(0);
      });
    }
  });

  it('every learning path references existing domains', () => {
    const ids = new Set(DOMAINS.map((d) => d.id));
    for (const path of LEARNING_PATHS) {
      for (const step of path.steps) {
        expect(ids.has(step.domainId), `${path.id} → ${step.domainId}`).toBe(true);
      }
    }
  });
});

describe('generated lesson summaries', () => {
  it('match the lessons they describe (run `npm run generate:lessons` if this fails)', async () => {
    const summaryKeys: string[] = [];
    // Load side by side: one lesson after another takes longer than the test limit.
    const lessons = new Map(await Promise.all(Object.entries(LESSONS).map(async ([key, load]) => [key, await load()] as const)));
    for (const [domainId, load] of Object.entries(SUMMARY_LOADERS)) {
      let questions = 0;
      for (const s of await load()) {
        const key = `${domainId}/${s.topicId}`;
        summaryKeys.push(key);
        const lesson = lessons.get(key)!;
        expect([s.title, s.summary, s.level, s.minutes, s.questions], key).toEqual([
          lesson.title, lesson.summary, lesson.level, lesson.minutes, lesson.interview.length,
        ]);
        questions += s.questions;
      }
      expect(QUESTION_COUNTS[domainId], `${domainId} question count`).toBe(questions);
    }
    expect(summaryKeys.sort()).toEqual(Object.keys(LESSONS).sort());
  });
});

describe('reference provenance', () => {
  it('is retained for the Java and Node.js curricula', async () => {
    for (const id of ['core-java', 'advanced-java', 'jdbc', 'spring-boot', 'nodejs', 'expressjs', 'mongodb']) {
      const syllabus = await SYLLABUS_LOADERS[id]();
      expect(syllabus.modules.some((m) => m.sources?.length), `${id} lost its source tags`).toBe(true);
    }
  });
});

describe('lessons', () => {
  const diagramIds = new Set(DIAGRAMS.map((d) => d.id));

  it('every registered lesson maps to a real syllabus topic', async () => {
    for (const key of Object.keys(LESSONS)) {
      const [domainId, topicId] = key.split('/');
      const syllabus = await SYLLABUS_LOADERS[domainId]();
      const topicIds = syllabus.modules.flatMap((m) => m.topics.map((t) => t.id));
      expect(topicIds, `lesson ${key} has no syllabus topic`).toContain(topicId);
    }
  });

  it('every lesson is complete (no empty sections) and internally consistent', async () => {
    const questionOwner = new Map<string, string>();
    for (const [key, load] of Object.entries(LESSONS)) {
      const lesson: Lesson = await load();
      expect(`${lesson.domainId}/${lesson.topicId}`).toBe(key);

      const required: (keyof Lesson)[] = [
        'definition', 'why', 'internals', 'syntax', 'examples', 'lineByLine',
        'realWorld', 'mistakes', 'bestPractices', 'interview', 'assignments', 'quiz',
      ];
      for (const field of required) {
        expect((lesson[field] as unknown[]).length, `${key}.${field} is empty`).toBeGreaterThan(0);
      }

      expect(lesson.title.length, `${key} title`).toBeGreaterThan(0);
      expect(lesson.summary.length, `${key} summary`).toBeGreaterThan(40);
      expect(lesson.examples.length, `${key} needs three practical examples`).toBeGreaterThanOrEqual(3);
      expect(
        [...new Set(lesson.examples.map((e) => e.level))].sort(),
        `${key} needs beginner, intermediate and advanced examples`,
      ).toEqual(['advanced', 'beginner', 'intermediate']);
      for (const e of lesson.examples) {
        expect(e.steps?.length ?? 0, `${key} "${e.title}" needs execution steps`).toBeGreaterThan(0);
        if (e.runnable) expect(e.output, `${key} "${e.title}" is runnable but has no output`).toBeTruthy();
      }

      expect(lesson.interview.length, `${key} needs 7–10 interview questions`).toBeGreaterThanOrEqual(7);
      expect(lesson.interview.length, `${key} needs 7–10 interview questions`).toBeLessThanOrEqual(10);
      const levels = new Set(lesson.interview.map((q) => q.level));
      for (const level of ['beginner', 'intermediate', 'advanced', 'scenario', 'production'] as const) {
        expect(levels.has(level), `${key} has no ${level} interview question`).toBe(true);
      }
      for (const q of lesson.interview) {
        expect(q.answer.length, `${key} answer too short: "${q.question}"`).toBeGreaterThan(60);
        const owner = questionOwner.get(q.question);
        expect(owner, `"${q.question}" is repeated in ${key} and ${owner}`).toBeUndefined();
        questionOwner.set(q.question, key);
      }
      for (const a of lesson.assignments) {
        expect(a.expected.length, `${key} assignment "${a.title}" needs an expected outcome`).toBeGreaterThan(0);
      }
      expect(JSON.stringify(lesson), `${key} contains placeholder text`).not.toMatch(/lorem ipsum|\bTODO:|\bTBD\b|coming soon/i);

      for (const q of lesson.quiz) {
        expect(new Set(q.options).size, `${key} quiz "${q.question}" repeats an option`).toBe(q.options.length);
        expect(q.explanation.length, `${key} quiz "${q.question}" needs an explanation`).toBeGreaterThan(20);
        expect(q.answer, `${key} quiz "${q.question}"`).toBeGreaterThanOrEqual(0);
        expect(q.answer, `${key} quiz "${q.question}"`).toBeLessThan(q.options.length);
      }
      for (const id of lesson.diagrams) {
        expect(diagramIds.has(id), `${key} references missing diagram ${id}`).toBe(true);
      }
    }
  });
});

describe('diagrams', () => {
  it('have unique ids and belong to existing domains', () => {
    const domainIds = new Set(DOMAINS.map((d) => d.id));
    expect(new Set(DIAGRAMS.map((d) => d.id)).size).toBe(DIAGRAMS.length);
    for (const d of DIAGRAMS) {
      expect(domainIds.has(d.domainId), d.id).toBe(true);
    }
  });

  it('edges and steps only reference existing nodes and edges', () => {
    for (const d of DIAGRAMS) {
      const nodes = new Set(d.nodes.map((n) => n.id));
      const edges = new Set(d.edges.map((e) => e.id));
      expect(nodes.size, `${d.id} duplicate node ids`).toBe(d.nodes.length);
      expect(edges.size, `${d.id} duplicate edge ids`).toBe(d.edges.length);
      for (const e of d.edges) {
        expect(nodes.has(e.from) && nodes.has(e.to), `${d.id} edge ${e.id}`).toBe(true);
      }
      expect(d.steps.length, `${d.id} steps`).toBeGreaterThan(1);
      d.steps.forEach((s: DiagramStep, i) => {
        for (const n of s.nodes) expect(nodes.has(n), `${d.id} step ${i + 1} node ${n}`).toBe(true);
        for (const e of s.edges ?? []) expect(edges.has(e), `${d.id} step ${i + 1} edge ${e}`).toBe(true);
      });
    }
  });

  it('nodes fit inside the canvas', () => {
    for (const d of DIAGRAMS) {
      for (const n of d.nodes) {
        expect(n.x >= 0 && n.y >= 0 && n.x + n.w <= d.width && n.y + n.h <= d.height, `${d.id}/${n.id} out of bounds`).toBe(true);
      }
    }
  });
});
