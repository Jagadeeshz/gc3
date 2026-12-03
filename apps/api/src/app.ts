import express, { type Express } from 'express';
import { env } from './config/env';
import { errorHandler, notFoundHandler } from './middleware/error-handler';
import { apiRateLimit, authRateLimit } from './middleware/rate-limit';
import { requestIdMiddleware, resolveRequestId } from './middleware/request-id';
import { securityHeaders } from './middleware/security-headers';
import { cors } from './middleware/cors';
import { v1Router } from './routes/v1';

/**
 * Express application factory. Kept separate from the server bootstrap so tests
 * and future serverless handlers can mount the same app.
 */
export function createApp(): Express {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', true);

  // Hardening goes first: a rate-limited request and a rejected one both carry
  // the same headers as a successful one, so a 429 is still a safe response.
  app.use(cors);
  app.use(securityHeaders);

  // Correlation id first: every later middleware and error envelope uses it.
  app.use((request, _response, next) => {
    request.requestId = resolveRequestId(request);
    next();
  });
  app.use(requestIdMiddleware);

  // JSON and form bodies for the ordinary API surface. The deliverable upload is
  // excluded: it takes raw bytes (any content type, including application/json),
  // so parsing it here would consume the body before the route sees a Buffer.
  const jsonParser = express.json({ limit: '1mb' });
  app.use((request, response, next) => {
    if (request.method === 'PUT' && /\/deliverables\/[^/]+\/file\/?$/.test(request.path)) {
      next();
      return;
    }

    jsonParser(request, response, next);
  });
  app.use(express.urlencoded({ extended: false }));

  // Explicit CORS allow-list; credentials stay off until the auth slice lands.
  app.use((request, response, next) => {
    const origin = request.header('origin');
    const allowed = env.CORS_ORIGINS.split(',').map((value) => value.trim());

    if (origin && allowed.includes(origin)) {
      response.setHeader('access-control-allow-origin', origin);
      response.setHeader('vary', 'Origin');
      response.setHeader(
        'access-control-allow-headers',
        'content-type, authorization, x-organization-id, x-actor-type, x-request-id',
      );
      response.setHeader('access-control-allow-methods', 'GET, POST, PATCH, PUT, DELETE, OPTIONS');
    }

    if (request.method === 'OPTIONS') {
      response.status(204).end();
      return;
    }

    next();
  });

  // Sign-in is limited before the body is even needed, and separately from the
  // general API budget: a brute force should not be able to spend a tenant's quota.
  app.use('/api/v1/auth/login', authRateLimit);

  /** A single-use token endpoint: same budget as login, because it is the same kind of guess. */
  app.use('/api/v1/onboarding/accept', authRateLimit);

  app.use('/api/v1', apiRateLimit, v1Router);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
