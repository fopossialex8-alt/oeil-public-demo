import { Router } from 'express';
import { contentTypes } from '../contentTypes/index.js';

/** Routes publiques en lecture seule : seuls les contenus publiés sont exposés. */
export function publicRoutes({ contentService, genreService }) {
  const router = Router();

  router.get('/content-types', (_req, res) => res.json(contentTypes));
  router.get('/genres', (_req, res) => res.json(genreService.list()));
  router.get('/content', (req, res) => res.json(contentService.listPublished(req.query)));
  router.get('/content/:id', (req, res) => res.json(contentService.get(req.params.id)));

  return router;
}
