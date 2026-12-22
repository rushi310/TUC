/**
 * Writes backend/data/catalog.json from the real curriculum: domains, modules and topics with lesson summaries.
 * The API serves /api/v1/domains, /topics and /search from this file and validates lesson keys against it.
 * Usage: node scripts/build-api-catalog.mjs
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { importTs, ROOT } from './content-bundle.mjs';

const { DOMAINS, SYLLABUS_LOADERS, SUMMARY_LOADERS } = await importTs(`
  export { DOMAINS, SYLLABUS_LOADERS } from './src/app/content/domains';
  export { SUMMARY_LOADERS } from './src/app/content/lesson-summaries';`);

const domains = [];
const topics = [];
for (const domain of DOMAINS) {
  const syllabus = await SYLLABUS_LOADERS[domain.id]();
  const summaries = new Map((SUMMARY_LOADERS[domain.id] ? await SUMMARY_LOADERS[domain.id]() : []).map((s) => [s.topicId, s]));
  let count = 0;
  for (const module of syllabus.modules) {
    for (const topic of module.topics) {
      const summary = summaries.get(topic.id);
      topics.push({
        key: `${domain.id}/${topic.id}`,
        domainId: domain.id,
        topicId: topic.id,
        title: topic.title,
        moduleNumber: module.number,
        moduleTitle: module.title,
        level: topic.level ?? module.level,
        hasLesson: Boolean(summary),
        minutes: summary?.minutes ?? null,
        summary: summary?.summary ?? null,
        subtopics: topic.subtopics,
      });
      count++;
    }
  }
  domains.push({
    id: domain.id,
    title: domain.title,
    shortTitle: domain.shortTitle,
    group: domain.group,
    summary: domain.summary,
    modules: syllabus.modules.length,
    topics: count,
  });
}

const out = join(ROOT, '..', 'backend', 'data');
await mkdir(out, { recursive: true });
await writeFile(join(out, 'catalog.json'), JSON.stringify({ domains, topics }) + '\n');
console.log(`backend/data/catalog.json: ${domains.length} domains, ${topics.length} topics`);
