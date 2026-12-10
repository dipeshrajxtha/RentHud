import path from 'path';
import fs from 'fs';
import express, { type Application, type NextFunction, type Request, type Response } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import type { Kysely } from 'kysely';

import config from '../config/env.js';
import { pingDatabase } from '../config/database.js';
import { NotFoundError } from './common/errors/index.js';
import { errorHandler } from './common/middleware/errorHandler.js';
import { createAuthRouter } from './modules/auth/auth.routes.js';
import { createUsersRouter } from './modules/users/users.routes.js';
import { createLandlordsRouter } from './modules/landlords/index.js';
import { createPropertiesRouter } from './modules/properties/index.js';
import { createTenancyRouter } from './modules/tenancy/index.js';
import { createOperationsRouter } from './modules/operations/index.js';
import { createRealtimeRouter } from './modules/realtime/index.js';
import { createAdminRouter } from './modules/admin/admin.routes.js';
import { createKycRouter } from './modules/kyc/index.js';
import { createChatbotRouter } from './modules/chatbot/index.js';
import type { Database } from './types/database.js';

export interface CreateAppOptions {
  webDistDir?: string;
}

export function createApp(
  overrideDb?: Kysely<Database>,
  options?: CreateAppOptions
): Application {
  const app = express();

  if (overrideDb) {
    app.locals.db = overrideDb;
  }

  // Ensure uploads directory exists
  const uploadsPath = path.resolve(process.cwd(), config.storage.uploadDir);
  if (!fs.existsSync(uploadsPath)) {
    fs.mkdirSync(uploadsPath, { recursive: true });
  }

  // ── Static uploaded assets
  app.use('/uploads', express.static(uploadsPath));

  // ── Security headers
  app.use(
    helmet({
      // Google Sign-In (GSI / One Tap) uses cross-origin postMessage from accounts.google.com.
      crossOriginOpenerPolicy: { policy: 'unsafe-none' },
      // Allow /uploads images (KYC documents, property gallery, signatures) to load cleanly in Vite dev proxy & cross-port setups.
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: false,
    })
  );

  // ── CORS — strictly limited to configured client origin
  app.use(
    cors({
      origin: config.cors.origin,
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Session-ID'],
    })
  );

  // ── Body parsing
  app.use(express.json({ limit: '25mb' }));
  app.use(express.urlencoded({ extended: false, limit: '25mb' }));

  // ── Cookie parsing (required for HttpOnly refresh token cookie)
  app.use(cookieParser());

  // ── Health check
  app.get('/health', async (_req: Request, res: Response) => {
    const dbStatus = await pingDatabase();
    res.status(dbStatus.connected ? 200 : 503).json({
      status: dbStatus.connected ? 'ok' : 'degraded',
      uptime: Math.floor(process.uptime()),
      database: {
        connected: dbStatus.connected,
        postgresVersion: dbStatus.postgresVersion ?? null,
        postgisVersion: dbStatus.postgisVersion ?? null,
        error: dbStatus.error ?? null,
      },
      timestamp: new Date().toISOString(),
    });
  });

  // ── Domain routers
  app.use('/api/auth', createAuthRouter());
  app.use('/api/users', createUsersRouter());
  app.use('/api/landlords', createLandlordsRouter(overrideDb));
  app.use('/api/properties', createPropertiesRouter(overrideDb));
  app.use('/api/tenancy', createTenancyRouter(overrideDb));
  app.use('/api', createOperationsRouter(overrideDb));
  app.use('/api/admin', createAdminRouter());
  app.use('/api/kyc', createKycRouter());
  app.use('/api/realtime', createRealtimeRouter());
  app.use('/api/events', createRealtimeRouter());
  app.use('/api/chatbot', createChatbotRouter(overrideDb));

  // ── Optional static frontend hosting (used by packaged desktop host to serve SPA on same origin)
  const resolvedWebDist = options?.webDistDir || config.server.serveWebDist;
  if (resolvedWebDist && fs.existsSync(resolvedWebDist)) {
    const resolvedRoot = path.resolve(resolvedWebDist);
    app.use(express.static(resolvedRoot));

    app.get(/.*/, (req: Request, res: Response, next: NextFunction) => {
      if (
        req.path === '/health' ||
        req.path === '/api' ||
        req.path.startsWith('/api/') ||
        req.path === '/uploads' ||
        req.path.startsWith('/uploads/')
      ) {
        return next();
      }
      return res.sendFile(path.join(resolvedRoot, 'index.html'));
    });
  }

  // ── 404 for unmatched routes — forwarded to centralized error handler
  app.use((_req: Request, _res: Response, next) => {
    next(new NotFoundError('Resource not found'));
  });

  // ── Centralized error handler (must be last)
  app.use(errorHandler);

  return app;
}
