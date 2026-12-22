import express, { Router, type Request } from 'express';
import { parse } from '../lib/validate.ts';
import { auth } from '../middleware/auth.ts';
import { activityBody, activityQuery, noteBody, progressImportBody, quizBody, quizQuery, slug } from '../schemas.ts';
import type { LearningService } from '../services/learning.service.ts';

const keyOf = (req: Request) => `${parse(slug, req.params['domainId'])}/${parse(slug, req.params['topicId'])}`;

/** /progress: completed lessons. PUT marks complete (idempotent), DELETE unmarks. */
export function progressRoutes(service: LearningService) {
  const router = Router();
  router.get('/', async (req, res) => {
    res.json({ items: await service.listCompleted(auth(req).userId) });
  });
  router.put('/:domainId/:topicId', async (req, res) => {
    await service.setCompleted(auth(req).userId, keyOf(req), true);
    res.status(204).end();
  });
  router.delete('/:domainId/:topicId', async (req, res) => {
    await service.setCompleted(auth(req).userId, keyOf(req), false);
    res.status(204).end();
  });
  return router;
}

export function bookmarkRoutes(service: LearningService) {
  const router = Router();
  router.get('/', async (req, res) => {
    res.json({ items: await service.listBookmarks(auth(req).userId) });
  });
  router.put('/:domainId/:topicId', async (req, res) => {
    await service.setBookmark(auth(req).userId, keyOf(req), true);
    res.status(204).end();
  });
  router.delete('/:domainId/:topicId', async (req, res) => {
    await service.setBookmark(auth(req).userId, keyOf(req), false);
    res.status(204).end();
  });
  return router;
}

export function noteRoutes(service: LearningService) {
  const router = Router();
  router.get('/', async (req, res) => {
    res.json({ items: await service.listNotes(auth(req).userId) });
  });
  router.get('/:domainId/:topicId', async (req, res) => {
    res.json({ note: await service.getNote(auth(req).userId, keyOf(req)) });
  });
  router.put('/:domainId/:topicId', async (req, res) => {
    const note = await service.saveNote(auth(req).userId, keyOf(req), parse(noteBody, req.body).text);
    if (note) {
      res.json({ note });
    } else {
      res.status(204).end();
    }
  });
  router.delete('/:domainId/:topicId', async (req, res) => {
    await service.deleteNote(auth(req).userId, keyOf(req));
    res.status(204).end();
  });
  return router;
}

export function quizResultRoutes(service: LearningService) {
  const router = Router();
  router.get('/', async (req, res) => {
    res.json({ items: await service.listQuizResults(auth(req).userId, parse(quizQuery, req.query)) });
  });
  router.post('/', async (req, res) => {
    res.status(201).json({ result: await service.addQuizResult(auth(req).userId, parse(quizBody, req.body)) });
  });
  return router;
}

export function activityRoutes(service: LearningService) {
  const router = Router();
  router.get('/', async (req, res) => {
    const query = parse(activityQuery, req.query);
    const items = await service.listActivity(auth(req).userId, { limit: query.limit, before: query.before ? new Date(query.before) : undefined });
    const last = items.at(-1);
    res.json({ items, nextBefore: items.length === query.limit && last ? last.at.toISOString() : null });
  });
  router.post('/', async (req, res) => {
    const body = parse(activityBody, req.body);
    await service.recordView(auth(req).userId, body.lessonKey);
    res.status(204).end();
  });
  return router;
}

/** /me: the whole progress snapshot, and the one-time import of a browser's localStorage progress. */
export function meRoutes(service: LearningService) {
  const router = Router();
  router.get('/state', async (req, res) => {
    res.json({ state: await service.state(auth(req).userId) });
  });
  // A full local state can be larger than ordinary request bodies, so this route has its own, larger limit.
  router.post('/import', express.json({ limit: '2mb' }), async (req, res) => {
    const result = await service.importLocal(auth(req).userId, parse(progressImportBody, req.body));
    res.status(result.replayed ? 200 : 201).json(result);
  });
  return router;
}
