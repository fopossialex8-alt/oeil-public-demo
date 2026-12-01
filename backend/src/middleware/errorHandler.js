import multer from 'multer';
import { HttpError } from '../utils/errors.js';

/** Réponses d'erreur JSON homogènes : { error: { message, details? } }. */
export function errorHandler(config) {
  // eslint-disable-next-line no-unused-vars
  return (err, _req, res, _next) => {
    if (err instanceof HttpError) {
      return res.status(err.status).json({ error: { message: err.message, details: err.details } });
    }
    if (err instanceof multer.MulterError) {
      const tooLarge = err.code === 'LIMIT_FILE_SIZE';
      const message = tooLarge
        ? `Fichier trop volumineux (maximum ${Math.round(config.maxUploadBytes / 1024 / 1024)} Mo).`
        : 'Envoi du fichier impossible.';
      return res.status(tooLarge ? 413 : 400).json({ error: { message } });
    }
    if (err?.type === 'entity.parse.failed') {
      return res.status(400).json({ error: { message: 'Corps de requête JSON invalide.' } });
    }
    console.error(err);
    return res.status(500).json({ error: { message: 'Erreur interne du serveur.' } });
  };
}
