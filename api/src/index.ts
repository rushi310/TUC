import { loadCatalog } from './catalog.ts';
import { loadConfig } from './config.ts';
import { connect, collections, ensureIndexes } from './db.ts';
import { createApp } from './app.ts';
import { createLogger } from './lib/logger.ts';

const config = loadConfig();
const logger = createLogger(true);
const catalog = loadCatalog();
const { client, db } = await connect(config.MONGODB_URI, config.MONGODB_DB);
await ensureIndexes(collections(db));

const app = createApp({ config, db, catalog, logger });
const server = app.listen(config.API_PORT, config.API_HOST, () => {
  logger.info('api listening', { url: `http://${config.API_HOST}:${config.API_PORT}/api/v1`, env: config.NODE_ENV, topics: catalog.topics.length });
});

let closing = false;
async function shutdown(signal: string): Promise<void> {
  if (closing) return;
  closing = true;
  logger.info('shutting down', { signal });
  server.close();
  await client.close();
  process.exit(0);
}
process.on('SIGTERM', () => void shutdown('SIGTERM'));
process.on('SIGINT', () => void shutdown('SIGINT'));
