import express from 'express';
import { existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { errorHandler } from './middleware/errorHandler.js';
import { requireAdmin } from './middleware/auth.js';
import { ContentRepository } from './repositories/contentRepository.js';
import { GenreRepository } from './repositories/genreRepository.js';
import { adminRoutes } from './routes/adminRoutes.js';
import { authRoutes } from './routes/authRoutes.js';
import { publicRoutes } from './routes/publicRoutes.js';
import { ContentService } from './services/contentService.js';
import { GenreService } from './services/genreService.js';
import { MediaService } from './services/mediaService.js';
import { JsonStore } from './store/jsonStore.js';
import { notFound } from './utils/errors.js';

/**
 * Assemble l'application Express (injection manuelle des dépendances).
 * Séparée de server.js pour pouvoir être démarrée dans les tests avec un stockage temporaire.
 */
export function createApp(config, store = new JsonStore(config.dataFile)) {
  mkdirSync(config.uploadsDir, { recursive: true });

  const contentRepository = new ContentRepository(store);
  const genreRepository = new GenreRepository(store);
  const mediaService = new MediaService({ uploadsDir: config.uploadsDir, contentRepository });
  const contentService = new ContentService({ contentRepository, genreRepository, mediaService });
  const genreService = new GenreService({ genreRepository });

  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));
  app.use((_req, res, next) => {
    res.set('X-Content-Type-Options', 'nosniff');
    next();
  });

  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
  app.use('/api/auth', authRoutes({ config }));
  app.use('/api/admin', requireAdmin(config), adminRoutes({ config, contentService, genreService }));
  app.use('/api', publicRoutes({ contentService, genreService }));
  app.use('/api', (_req, _res, next) => next(notFound('Route inconnue.')));

  // Médias envoyés : express.static gère les requêtes Range (lecture/avance rapide des vidéos).
  app.use('/uploads', express.static(config.uploadsDir, { fallthrough: false, maxAge: '1h' }));

  // En production, l'API sert aussi le front compilé (npm run build à la racine).
  if (existsSync(config.frontendDist)) {
    app.use(express.static(config.frontendDist));
    app.get(/^(?!\/api|\/uploads).*/, (_req, res) => res.sendFile(path.join(config.frontendDist, 'index.html')));
  }

  app.use(errorHandler(config));
  return app;
}
