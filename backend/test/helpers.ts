import { MongoMemoryServer } from 'mongodb-memory-server';
import { MongoClient } from 'mongodb';
import request from 'supertest';
import { createApp } from '../src/app.ts';
import { loadCatalog } from '../src/catalog.ts';
import { loadConfig } from '../src/config.ts';
import { collections, ensureIndexes } from '../src/db.ts';

/** Starts a throwaway mongod and an app wired to it. Call stop() in after(). */
export async function startTestApp() {
  const mongo = await MongoMemoryServer.create();
  try {
    return await wire(mongo);
  } catch (err) {
    await mongo.stop(); // otherwise the open mongod keeps node --test waiting forever
    throw err;
  }
}

async function wire(mongo: MongoMemoryServer) {
  const client = await MongoClient.connect(mongo.getUri());
  const db = client.db('tuc_test');
  await ensureIndexes(collections(db));
  const config = loadConfig({
    NODE_ENV: 'test',
    MONGODB_URI: mongo.getUri(),
    JWT_ACCESS_SECRET: 'test-secret-test-secret-test-secret-0123456789',
    COOKIE_SECURE: 'false',
    RATE_LIMIT_ENABLED: 'false',
    SCRYPT_N: '16384', // lowest value config.ts accepts
  });
  const catalog = loadCatalog();
  const app = createApp({ config, db, catalog, logger: { info() {}, warn() {}, error() {} } as never });
  return {
    app, db, catalog, config,
    async stop() { await client.close(); await mongo.stop(); },
  };
}

export const STRONG_PASSWORD = 'violet-harbour-lantern-42';

/** Registers a user and returns its access token and refresh cookie. */
export async function signUp(app: Parameters<typeof request>[0], email: string, name = 'Test Learner') {
  const res = await request(app).post('/api/v1/auth/register').send({ email, name, password: STRONG_PASSWORD });
  if (res.status !== 201) throw new Error(`register failed: ${res.status} ${JSON.stringify(res.body)}`);
  const cookie = ([] as string[]).concat(res.headers['set-cookie'] ?? [])[0]?.split(';')[0] ?? '';
  return { token: res.body.accessToken as string, cookie, user: res.body.user };
}
