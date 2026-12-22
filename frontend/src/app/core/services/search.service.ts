import { inject, Service } from '@angular/core';
import { Level } from '../models/curriculum.models';
import { CurriculumService } from './curriculum.service';
import { DiagramService } from './diagram.service';

export type SearchKind = 'domain' | 'module' | 'topic' | 'diagram' | 'path';

export interface SearchEntry {
  kind: SearchKind;
  title: string;
  context: string;
  domainId?: string;
  level?: Level;
  hasLesson?: boolean;
  link: string[];
  fragment?: string;
  /** Lower-cased text used for matching. */
  haystack: string;
}

/** Global search across domains, modules, topics, subtopics, diagrams and paths. */
@Service()
export class SearchService {
  private readonly curriculum = inject(CurriculumService);
  private readonly diagrams = inject(DiagramService);
  private index?: Promise<SearchEntry[]>;

  loadIndex(): Promise<SearchEntry[]> {
    this.index ??= this.build();
    return this.index;
  }

  query(index: SearchEntry[], text: string, kinds?: Set<SearchKind>, limit = 40): SearchEntry[] {
    const terms = text.toLowerCase().split(/\s+/).filter(Boolean);
    if (!terms.length) {
      return [];
    }
    const scored: { entry: SearchEntry; score: number }[] = [];
    for (const entry of index) {
      if (kinds && !kinds.has(entry.kind)) {
        continue;
      }
      if (!terms.every((t) => entry.haystack.includes(t))) {
        continue;
      }
      const title = entry.title.toLowerCase();
      let score = 0;
      for (const term of terms) {
        if (title === term) score += 50;
        else if (title.startsWith(term)) score += 20;
        else if (title.includes(term)) score += 10;
        else score += 1;
      }
      if (entry.kind === 'domain') score += 15;
      if (entry.hasLesson) score += 8;
      if (entry.kind === 'diagram') score += 4;
      scored.push({ entry, score });
    }
    return scored
      .sort((a, b) => b.score - a.score || a.entry.title.localeCompare(b.entry.title))
      .slice(0, limit)
      .map((s) => s.entry);
  }

  private async build(): Promise<SearchEntry[]> {
    const [syllabi, diagrams] = await Promise.all([this.curriculum.loadAllSyllabi(), this.diagrams.loadAll()]);
    const entries: SearchEntry[] = [];

    for (const domain of this.curriculum.domains) {
      entries.push({
        kind: 'domain',
        title: domain.title,
        context: domain.group,
        domainId: domain.id,
        link: ['/learn', domain.id],
        haystack: `${domain.title} ${domain.shortTitle} ${domain.summary}`.toLowerCase(),
      });
    }

    for (const path of this.curriculum.paths) {
      entries.push({
        kind: 'path',
        title: `${path.title} path`,
        context: path.tagline,
        link: ['/paths'],
        fragment: path.id,
        haystack: `${path.title} ${path.tagline} learning path`.toLowerCase(),
      });
    }

    for (const syllabus of syllabi) {
      const domain = this.curriculum.domain(syllabus.id);
      const domainTitle = domain?.title ?? syllabus.id;
      for (const module of syllabus.modules) {
        entries.push({
          kind: 'module',
          title: module.title,
          context: `${domainTitle} · Module ${module.number}`,
          domainId: syllabus.id,
          level: module.level,
          link: ['/learn', syllabus.id],
          fragment: module.id,
          haystack: `${module.title} ${domainTitle} ${module.outcomes.join(' ')}`.toLowerCase(),
        });
      }
      for (const ref of this.curriculum.topicRefs(syllabus)) {
        entries.push({
          kind: 'topic',
          title: ref.topic.title,
          context: `${domainTitle} · ${ref.moduleTitle}`,
          domainId: syllabus.id,
          level: ref.level,
          hasLesson: ref.hasLesson,
          link: ref.hasLesson ? ['/learn', syllabus.id, ref.topic.id] : ['/learn', syllabus.id],
          fragment: ref.hasLesson ? undefined : ref.moduleId,
          haystack: `${ref.topic.title} ${ref.topic.subtopics.join(' ')} ${domainTitle}`.toLowerCase(),
        });
      }
    }

    for (const diagram of diagrams) {
      entries.push({
        kind: 'diagram',
        title: diagram.title,
        context: `Diagram · ${this.curriculum.domain(diagram.domainId)?.title ?? ''}`,
        domainId: diagram.domainId,
        link: ['/diagrams', diagram.id],
        haystack: `${diagram.title} ${diagram.summary} diagram`.toLowerCase(),
      });
    }

    return entries;
  }
}
