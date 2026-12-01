import { Router } from 'express';
import { createUpload, mediaKindOf } from '../middleware/upload.js';
import { badRequest } from '../utils/errors.js';

/** Routes d'administration (protégées) : contenus, genres et envoi de médias. */
export function adminRoutes({ config, contentService, genreService }) {
  const router = Router();
  const upload = createUpload(config);

  router.get('/stats', (_req, res) => res.json(contentService.stats()));

  router.get('/content', (req, res) => res.json(contentService.listAll(req.query)));
  router.get('/content/:id', (req, res) => res.json(contentService.get(req.params.id, { includeDrafts: true })));
  router.post('/content', async (req, res) => res.status(201).json(await contentService.create(req.body)));
  router.put('/content/:id', async (req, res) => res.json(await contentService.update(req.params.id, req.body)));
  router.post('/content/:id/publish', async (req, res) => res.json(await contentService.setStatus(req.params.id, 'published')));
  router.post('/content/:id/unpublish', async (req, res) => res.json(await contentService.setStatus(req.params.id, 'draft')));
  router.delete('/content/:id', async (req, res) => {
    await contentService.remove(req.params.id);
    res.status(204).end();
  });

  router.post('/genres', async (req, res) => res.status(201).json(await genreService.create(req.body)));
  router.delete('/genres/:id', async (req, res) => {
    await genreService.remove(req.params.id);
    res.status(204).end();
  });

  router.post('/media', upload, (req, res) => {
    if (!req.file) throw badRequest('Aucun fichier reçu (champ « file »).');
    res.status(201).json({
      url: `/uploads/${req.file.filename}`,
      kind: mediaKindOf(req.file.mimetype),
      mimeType: req.file.mimetype,
      size: req.file.size,
      originalName: req.file.originalname,
    });
  });

  return router;
}
