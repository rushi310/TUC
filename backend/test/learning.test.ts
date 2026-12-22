import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, describe, it } from 'node:test';
import request from 'supertest';
import { signUp, startTestApp } from './helpers.ts';

describe('learning data', () => {
  let t: Awaited<ReturnType<typeof startTestApp>>;
  let alice: string;
  let bob: string;
  let key: { domainId: string; topicId: string };
  let key2: { domainId: string; topicId: string };
  const as = (token: string) => ({ authorization: `Bearer ${token}` });

  before(async () => {
    t = await startTestApp();
    alice = (await signUp(t.app, 'alice@example.com')).token;
    bob = (await signUp(t.app, 'bob@example.com')).token;
    [key, key2] = t.catalog.topics.slice(0, 2).map((x) => ({ domainId: x.domainId, topicId: x.topicId })) as [typeof key, typeof key];
  });
  after(async () => { await t.stop(); });

  it('requires sign-in', async () => {
    assert.equal((await request(t.app).get('/api/v1/progress')).status, 401);
  });

  it('marks and unmarks progress idempotently', async () => {
    const path = `/api/v1/progress/${key.domainId}/${key.topicId}`;
    assert.ok([200, 201, 204].includes((await request(t.app).put(path).set(as(alice))).status));
    assert.ok([200, 201, 204].includes((await request(t.app).put(path).set(as(alice))).status));
    const list = await request(t.app).get('/api/v1/progress').set(as(alice));
    assert.equal(JSON.stringify(list.body).split(key.topicId).length - 1, 1);
    await request(t.app).delete(path).set(as(alice));
    const after = await request(t.app).get('/api/v1/progress').set(as(alice));
    assert.equal(JSON.stringify(after.body).includes(key.topicId), false);
  });

  it('rejects lessons that do not exist', async () => {
    const res = await request(t.app).put('/api/v1/progress/no-such-domain/no-such-topic').set(as(alice));
    assert.equal(res.status, 404);
  });

  it('keeps one user out of another user\'s notes and bookmarks', async () => {
    const notePath = `/api/v1/notes/${key.domainId}/${key.topicId}`;
    await request(t.app).put(notePath).set(as(alice)).send({ text: 'Alice private note' });
    await request(t.app).put(`/api/v1/bookmarks/${key.domainId}/${key.topicId}`).set(as(alice));

    const bobNote = await request(t.app).get(notePath).set(as(bob));
    assert.equal(JSON.stringify(bobNote.body).includes('Alice private note'), false);
    const bobState = await request(t.app).get('/api/v1/me/state').set(as(bob));
    assert.equal(JSON.stringify(bobState.body).includes('Alice'), false);
    assert.equal(JSON.stringify(bobState.body).includes(key.topicId), false);

    // Bob deleting "the same lesson" only touches his own (absent) note.
    await request(t.app).delete(notePath).set(as(bob));
    const aliceNote = await request(t.app).get(notePath).set(as(alice));
    assert.equal(JSON.stringify(aliceNote.body).includes('Alice private note'), true);
  });

  it('validates quiz results', async () => {
    const bad = await request(t.app).post('/api/v1/quiz-results').set(as(alice)).send({ lessonKey: `${key.domainId}/${key.topicId}`, score: 9, total: 3 });
    assert.equal(bad.status, 400);
    const ok = await request(t.app).post('/api/v1/quiz-results').set(as(alice)).send({ lessonKey: `${key.domainId}/${key.topicId}`, score: 2, total: 3 });
    assert.ok([200, 201].includes(ok.status));
  });

  it('imports local progress once, keeps server notes, and replays safely', async () => {
    const importId = randomUUID();
    const body = {
      importId,
      state: {
        version: 1,
        completed: [`${key2.domainId}/${key2.topicId}`, 'ghost/lesson'],
        bookmarks: [`${key2.domainId}/${key2.topicId}`],
        recent: [],
        notes: { [`${key.domainId}/${key.topicId}`]: 'local copy that must not win' },
        quizzes: { [`${key2.domainId}/${key2.topicId}`]: { score: 1, total: 2 } },
      },
    };
    const first = await request(t.app).post('/api/v1/me/import').set(as(alice)).send(body);
    assert.equal(first.status, 201);
    assert.equal(first.body.replayed, false);
    assert.ok(first.body.skipped.length >= 1);
    assert.equal(first.body.noteConflicts.length, 1);
    assert.equal(first.body.state.notes[`${key.domainId}/${key.topicId}`], 'Alice private note');

    const replay = await request(t.app).post('/api/v1/me/import').set(as(alice)).send(body);
    assert.equal(replay.status, 200);
    assert.equal(replay.body.replayed, true);
    const progressCount = await t.db.collection('progress').countDocuments({});
    assert.equal(progressCount, 1);
  });

  it('serves the public catalog without sign-in', async () => {
    const domains = await request(t.app).get('/api/v1/domains');
    assert.equal(domains.status, 200);
    const search = await request(t.app).get('/api/v1/search').query({ q: 'closure' });
    assert.equal(search.status, 200);
  });

  it('sets security headers and hides the framework', async () => {
    const res = await request(t.app).get('/api/v1/domains');
    assert.equal(res.headers['x-powered-by'], undefined);
    assert.ok(res.headers['content-security-policy']);
    assert.ok(res.headers['x-content-type-options']);
  });
});
