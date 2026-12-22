import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../lib/errors.ts';
import type { Logger } from '../lib/logger.ts';

/** Central error handler: known errors keep their status and code; anything else becomes a generic 500. */
export function errorHandler(logger: Logger) {
  return (err: unknown, req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) {
      next(err);
      return;
    }
    let status = 500;
    let code = 'INTERNAL';
    let message = 'Something went wrong. Try again.';
    let details: unknown;

    const bodyError = err as { type?: string; status?: number };
    if (err instanceof AppError) {
      ({ status, code, message, details } = err);
    } else if (bodyError.type === 'entity.parse.failed') {
      status = 400;
      code = 'INVALID_JSON';
      message = 'The request body is not valid JSON.';
    } else if (bodyError.type === 'entity.too.large') {
      status = 413;
      code = 'PAYLOAD_TOO_LARGE';
      message = 'The request body is too large.';
    } else if (bodyError.type === 'encoding.unsupported' || bodyError.type === 'charset.unsupported') {
      status = 415;
      code = 'UNSUPPORTED_ENCODING';
      message = 'Send the body as UTF-8 JSON.';
    } else if ((err as { code?: number }).code === 11000) {
      status = 409;
      code = 'DUPLICATE';
      message = 'That record already exists.';
    }

    if (status >= 500) {
      logger.error('unhandled error', {
        requestId: req.requestId,
        method: req.method,
        path: req.originalUrl.split('?')[0],
        error: err instanceof Error ? { name: err.name, message: err.message, stack: err.stack } : String(err),
      });
    }
    res.status(status).json({ error: { code, message, ...(details === undefined ? {} : { details }), requestId: req.requestId } });
  };
}
