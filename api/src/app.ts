import cookieParser from 'cookie-parser';
import express, { type Express } from 'express';
import helmet from 'helmet';
import type { Db } from 'mongodb';
import type { Catalog } from './catalog.ts';
import type { Config } from './config.ts';
import { collections } from './db.ts';
import { notFound } from './lib/errors.ts';
import type { Logger } from './lib/logger.ts';
import { createAccessTokens } from './lib/tokens.ts';
import { requireAuth } from './middleware/auth.ts';
import { cors } from './middleware/cors.ts';
import { errorHandler } from './middleware/error-handler.ts';
import { rateLimits } from './middleware/rate-limits.ts';
import { requestContext } from './middleware/request-context.ts';
import { learningRepository } from './repositories/learning.repository.ts';
import { refreshTokensRepository } from './repositories/refresh-tokens.repository.ts';
import { usersRepository } from './repositories/users.repository.ts';
import { authRoutes } from './routes/auth.routes.ts';
import { catalogRoutes } from './routes/catalog.routes.ts';
import { activityRoutes, bookmarkRoutes, meRoutes, noteRoutes, progressRoutes, quizResultRoutes } from './routes/learning.routes.ts';
import { authService } from './services/auth.service.ts';
import { learningService } from './services/learning.service.ts';

export interface AppDeps {
  config: Config;
  db: Db;
  catalog: Catalog;
  logger: Logger;
}

const IMPORT_PATH = '/api/v1/me/import';

/** Builds the Express app. No listening and no connecting here, so tests can run it against a throwaway database. */
export function createApp({ config, db, catalog, logger }: AppDeps): Express {
  const c = collections(db);
  const tokens = createAccessTokens(config);
  const auth = authService({ config, users: usersRepository(c), refreshTokens: refreshTokensRepository(c), accessTokens: tokens });
  const learning = learningService({ repo: learningRepository(c), catalog });
  const limits = rateLimits(config.RATE_LIMIT_ENABLED);
  const json = express.json({ limit: '100kb' });

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', config.TRUST_PROXY);
  app.set('etag', 'strong');

  app.use(requestContext(logger));
  app.use(
    helmet({
      // JSON only: nothing here should ever be rendered or framed.
      contentSecurityPolicy: { useDefaults: false, directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] } },
      crossOriginResourcePolicy: { policy: 'same-origin' },
    }),
  );
  app.use(cors(config.CORS_ORIGINS));
  app.use((req, res, next) => (req.path === IMPORT_PATH ? next() : json(req, res, next)));
  app.use(cookieParser());
  app.use((_req, res, next) => {
    // Personal data and tokens must never be cached by browsers or proxies. Catalogue routes override this.
    res.set('Cache-Control', 'no-store');
    next();
  });

  const v1 = express.Router();
  v1.get('/health', async (_req, res) => {
    await db.command({ ping: 1 });
    res.json({ status: 'ok' });
  });
  v1.use('/auth', authRoutes({ config, service: auth, tokens, limits }));
  v1.use(catalogRoutes(catalog));

  const signedIn = express.Router();
  signedIn.use(limits.api, requireAuth(tokens));
  signedIn.use('/me', meRoutes(learning));
  signedIn.use('/progress', progressRoutes(learning));
  signedIn.use('/bookmarks', bookmarkRoutes(learning));
  signedIn.use('/notes', noteRoutes(learning));
  signedIn.use('/quiz-results', quizResultRoutes(learning));
  signedIn.use('/activity', activityRoutes(learning));
  v1.use(signedIn);

  app.use('/api/v1', v1);
  app.use(() => {
    throw notFound('ROUTE_NOT_FOUND', 'No such API route.');
  });
  app.use(errorHandler(logger));
  return app;
}
