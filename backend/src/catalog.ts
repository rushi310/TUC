import { readFileSync } from 'node:fs';

export interface CatalogDomain {
  id: string;
  title: string;
  shortTitle: string;
  group: string;
  summary: string;
  modules: number;
  topics: number;
}

export interface CatalogTopic {
  key: string;
  domainId: string;
  topicId: string;
  title: string;
  moduleNumber: number;
  moduleTitle: string;
  level: 'beginner' | 'intermediate' | 'advanced';
  hasLesson: boolean;
  minutes: number | null;
  summary: string | null;
  subtopics: string[];
}

export interface SearchHit {
  topic: CatalogTopic;
  score: number;
}

export interface Catalog {
  domains: CatalogDomain[];
  topics: CatalogTopic[];
  domain(id: string): CatalogDomain | undefined;
  topic(key: string): CatalogTopic | undefined;
  search(query: string, limit: number): SearchHit[];
}

/**
 * The curriculum catalogue generated from the Angular content by scripts/build-api-catalog.mjs.
 * Read-only and held in memory: 20 domains and ~700 topics are a few hundred kilobytes.
 */
export function loadCatalog(file: URL = new URL('../data/catalog.json', import.meta.url)): Catalog {
  const data = JSON.parse(readFileSync(file, 'utf8')) as { domains: CatalogDomain[]; topics: CatalogTopic[] };
  const domainById = new Map(data.domains.map((d) => [d.id, d]));
  const topicByKey = new Map(data.topics.map((t) => [t.key, t]));
  const index = data.topics.map((topic) => ({
    topic,
    title: topic.title.toLowerCase(),
    subtopics: topic.subtopics.join(' ').toLowerCase(),
    summary: (topic.summary ?? '').toLowerCase(),
    domain: (domainById.get(topic.domainId)?.title ?? '').toLowerCase(),
  }));

  return {
    domains: data.domains,
    topics: data.topics,
    domain: (id) => domainById.get(id),
    topic: (key) => topicByKey.get(key),
    search(query, limit) {
      const terms = query.toLowerCase().split(/\s+/).filter(Boolean).slice(0, 8);
      if (terms.length === 0) {
        return [];
      }
      const hits: SearchHit[] = [];
      for (const entry of index) {
        let score = 0;
        let matchedAll = true;
        for (const term of terms) {
          let s = 0;
          if (entry.title.includes(term)) s += entry.title.startsWith(term) ? 8 : 5;
          if (entry.subtopics.includes(term)) s += 2;
          if (entry.summary.includes(term)) s += 1;
          if (entry.domain.includes(term)) s += 1;
          if (s === 0) {
            matchedAll = false;
            break;
          }
          score += s;
        }
        if (matchedAll) {
          hits.push({ topic: entry.topic, score: score + (entry.topic.hasLesson ? 1 : 0) });
        }
      }
      return hits.sort((a, b) => b.score - a.score).slice(0, limit);
    },
  };
}
