import { Router } from 'express';
import type { Catalog } from '../catalog.ts';
import { notFound } from '../lib/errors.ts';
import { parse } from '../lib/validate.ts';
import { searchQuery, slug, topicsQuery } from '../schemas.ts';

/** Public, read-only curriculum endpoints. Cacheable: the catalogue only changes on deploy. */
export function catalogRoutes(catalog: Catalog) {
  const router = Router();
  router.use((_req, res, next) => {
    res.set('Cache-Control', 'public, max-age=300');
    next();
  });

  router.get('/domains', (_req, res) => {
    res.json({ items: catalog.domains });
  });

  router.get('/domains/:domainId', (req, res) => {
    const domain = catalog.domain(parse(slug, req.params['domainId']));
    if (!domain) {
      throw notFound('UNKNOWN_DOMAIN', 'There is no such domain.');
    }
    res.json({ domain, topics: catalog.topics.filter((t) => t.domainId === domain.id) });
  });

  router.get('/topics', (req, res) => {
    const q = parse(topicsQuery, req.query);
    const all = catalog.topics.filter(
      (t) =>
        (!q.domainId || t.domainId === q.domainId) &&
        (!q.level || t.level === q.level) &&
        (!q.hasLesson || t.hasLesson === (q.hasLesson === 'true')),
    );
    const start = (q.page - 1) * q.pageSize;
    res.json({ items: all.slice(start, start + q.pageSize), page: q.page, pageSize: q.pageSize, total: all.length });
  });

  router.get('/topics/:domainId/:topicId', (req, res) => {
    const topic = catalog.topic(`${parse(slug, req.params['domainId'])}/${parse(slug, req.params['topicId'])}`);
    if (!topic) {
      throw notFound('UNKNOWN_LESSON', 'There is no such topic.');
    }
    res.json({ topic });
  });

  router.get('/search', (req, res) => {
    const q = parse(searchQuery, req.query);
    res.json({ query: q.q, items: catalog.search(q.q, q.limit).map((h) => ({ ...h.topic, score: h.score })) });
  });

  return router;
}
