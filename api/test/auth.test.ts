import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import request from 'supertest';
import { STRONG_PASSWORD, signUp, startTestApp } from './helpers.ts';

describe('auth', () => {
  let t: Awaited<ReturnType<typeof startTestApp>>;
  before(async () => { t = await startTestApp(); });
  after(async () => { await t.stop(); });

  it('registers without exposing the password hash', async () => {
    const res = await request(t.app).post('/api/v1/auth/register')
      .send({ email: 'Ada@Example.com', name: 'Ada', password: STRONG_PASSWORD });
    assert.equal(res.status, 201);
    assert.equal(res.body.user.email, 'ada@example.com');
    assert.ok(res.body.accessToken);
    assert.equal(JSON.stringify(res.body).includes('scrypt$'), false);
    assert.equal('passwordHash' in res.body.user, false);
    const cookie = String(res.headers['set-cookie']);
    assert.match(cookie, /HttpOnly/i);
    assert.match(cookie, /SameSite=Strict/i);
    assert.match(cookie, /Path=\/api\/v1\/auth/);
  });

  it('stores only a hashed password', async () => {
    const user = await t.db.collection('users').findOne({ email: 'ada@example.com' });
    assert.ok(user);
    assert.match(String(user.passwordHash), /^scrypt\$/);
  });

  it('rejects a duplicate email and a weak password', async () => {
    const dup = await request(t.app).post('/api/v1/auth/register').send({ email: 'ada@example.com', name: 'A', password: STRONG_PASSWORD });
    assert.equal(dup.status, 409);
    const weak = await request(t.app).post('/api/v1/auth/register').send({ email: 'b@example.com', name: 'B', password: 'password123' });
    assert.equal(weak.status, 400);
    assert.equal(weak.body.error.code, 'WEAK_PASSWORD');
  });

  it('gives the same answer for a wrong password and an unknown email', async () => {
    const wrong = await request(t.app).post('/api/v1/auth/login').send({ email: 'ada@example.com', password: 'not-the-right-one-1' });
    const unknown = await request(t.app).post('/api/v1/auth/login').send({ email: 'nobody@example.com', password: 'not-the-right-one-1' });
    assert.equal(wrong.status, 401);
    assert.equal(unknown.status, 401);
    assert.deepEqual(wrong.body.error.code, unknown.body.error.code);
  });

  it('locks the account after repeated failures', async () => {
    await signUp(t.app, 'lock@example.com');
    for (let i = 0; i < t.config.MAX_FAILED_LOGINS; i++) {
      await request(t.app).post('/api/v1/auth/login').send({ email: 'lock@example.com', password: 'wrong-wrong-wrong-1' });
    }
    const res = await request(t.app).post('/api/v1/auth/login').send({ email: 'lock@example.com', password: STRONG_PASSWORD });
    assert.equal(res.status, 423);
  });

  it('protects /me and accepts a valid token', async () => {
    assert.equal((await request(t.app).get('/api/v1/auth/me')).status, 401);
    assert.equal((await request(t.app).get('/api/v1/auth/me').set('authorization', 'Bearer nonsense')).status, 401);
    const { token } = await signUp(t.app, 'me@example.com');
    const res = await request(t.app).get('/api/v1/auth/me').set('authorization', `Bearer ${token}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.user.email, 'me@example.com');
  });

  it('requires the CSRF header on refresh', async () => {
    const { cookie } = await signUp(t.app, 'csrf@example.com');
    const res = await request(t.app).post('/api/v1/auth/refresh').set('cookie', cookie);
    assert.equal(res.status, 403);
  });

  it('rotates the refresh token and revokes the family on reuse', async () => {
    const { cookie } = await signUp(t.app, 'rotate@example.com');
    const first = await request(t.app).post('/api/v1/auth/refresh').set('cookie', cookie).set('x-tuc-csrf', '1');
    assert.equal(first.status, 200);
    const next = String(([] as string[]).concat(first.headers['set-cookie'] ?? [])[0]).split(';')[0]!;
    assert.notEqual(next, cookie);

    // Wait past the race grace, then replay the old token: the whole family must die.
    await t.db.collection('refreshTokens').updateMany({}, { $set: { rotatedAt: new Date(Date.now() - 60_000) } });
    const replay = await request(t.app).post('/api/v1/auth/refresh').set('cookie', cookie).set('x-tuc-csrf', '1');
    assert.equal(replay.status, 401);
    const afterReuse = await request(t.app).post('/api/v1/auth/refresh').set('cookie', next).set('x-tuc-csrf', '1');
    assert.equal(afterReuse.status, 401);
  });

  it('logs out and the cookie no longer refreshes', async () => {
    const { cookie } = await signUp(t.app, 'out@example.com');
    const out = await request(t.app).post('/api/v1/auth/logout').set('cookie', cookie).set('x-tuc-csrf', '1');
    assert.equal(out.status, 204);
    const res = await request(t.app).post('/api/v1/auth/refresh').set('cookie', cookie).set('x-tuc-csrf', '1');
    assert.equal(res.status, 401);
  });
});
