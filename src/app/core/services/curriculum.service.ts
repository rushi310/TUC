import { Service } from '@angular/core';
import { DOMAINS, SYLLABUS_LOADERS } from '../../content/domains';
import { LESSONS, lessonKey } from '../../content/lessons';
import { SUMMARY_LOADERS } from '../../content/lesson-summaries';
import { LEARNING_PATHS } from '../../content/paths';
import { DomainMeta, DomainSyllabus, LearningPath, Lesson, LessonSummary, TopicRef } from '../models/curriculum.models';

/**
 * Read-only access to curriculum content. Content is code-split per domain and per lesson;
 * this service caches loaded chunks so navigation back and forth never re-downloads them.
 */
@Service()
export class CurriculumService {
  readonly domains: readonly DomainMeta[] = DOMAINS;
  readonly paths: readonly LearningPath[] = LEARNING_PATHS;

  private readonly syllabusCache = new Map<string, Promise<DomainSyllabus>>();
  private readonly lessonCache = new Map<string, Promise<Lesson>>();

  domain(id: string): DomainMeta | undefined {
    return this.domains.find((d) => d.id === id);
  }

  path(id: string): LearningPath | undefined {
    return this.paths.find((p) => p.id === id);
  }

  hasLesson(domainId: string, topicId: string): boolean {
    return lessonKey(domainId, topicId) in LESSONS;
  }

  lessonCount(domainId?: string): number {
    const keys = Object.keys(LESSONS);
    return domainId ? keys.filter((k) => k.startsWith(`${domainId}/`)).length : keys.length;
  }

  loadSyllabus(domainId: string): Promise<DomainSyllabus> {
    const loader = SYLLABUS_LOADERS[domainId];
    if (!loader) {
      return Promise.reject(new Error(`Unknown domain "${domainId}"`));
    }
    let cached = this.syllabusCache.get(domainId);
    if (!cached) {
      cached = loader();
      this.syllabusCache.set(domainId, cached);
    }
    return cached;
  }

  loadAllSyllabi(): Promise<DomainSyllabus[]> {
    return Promise.all(this.domains.map((d) => this.loadSyllabus(d.id)));
  }

  loadLesson(domainId: string, topicId: string): Promise<Lesson> {
    const key = lessonKey(domainId, topicId);
    const loader = LESSONS[key];
    if (!loader) {
      return Promise.reject(new Error(`No lesson for "${key}"`));
    }
    let cached = this.lessonCache.get(key);
    if (!cached) {
      cached = loader();
      this.lessonCache.set(key, cached);
    }
    return cached;
  }

  /** Listing data for a domain's lessons. Much smaller than the lessons themselves. */
  loadSummaries(domainId: string): Promise<LessonSummary[]> {
    return SUMMARY_LOADERS[domainId]?.() ?? Promise.resolve([]);
  }

  /** Loads the full lessons of one domain, or of every domain when none is given. */
  loadLessons(domainId?: string): Promise<Lesson[]> {
    const keys = Object.keys(LESSONS).filter((k) => !domainId || k.startsWith(`${domainId}/`));
    return Promise.all(
      keys.map((key) => {
        const [domain, topic] = key.split('/');
        return this.loadLesson(domain, topic);
      }),
    );
  }

  /** Flattened, ordered topic list for a syllabus, enriched with module context. */
  topicRefs(syllabus: DomainSyllabus): TopicRef[] {
    return syllabus.modules.flatMap((module) =>
      module.topics.map((topic) => ({
        domainId: syllabus.id,
        moduleId: module.id,
        moduleNumber: module.number,
        moduleTitle: module.title,
        topic,
        level: topic.level ?? module.level,
        hasLesson: this.hasLesson(syllabus.id, topic.id),
      })),
    );
  }
}
