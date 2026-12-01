import multer from 'multer';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { badRequest } from '../utils/errors.js';

const ALLOWED = {
  'video/mp4': 'video',
  'video/webm': 'video',
  'audio/mpeg': 'audio',
  'audio/mp4': 'audio',
  'audio/ogg': 'audio',
  'audio/wav': 'audio',
  'audio/x-wav': 'audio',
  'image/jpeg': 'image',
  'image/png': 'image',
  'image/webp': 'image',
  'image/gif': 'image',
};

/** Reçoit un fichier média (champ « file ») et le range dans le dossier des envois. */
export function createUpload(config) {
  return multer({
    storage: multer.diskStorage({
      destination: config.uploadsDir,
      filename: (_req, file, cb) => cb(null, `${randomUUID()}${path.extname(file.originalname).toLowerCase().replace(/[^.a-z0-9]/g, '')}`),
    }),
    limits: { fileSize: config.maxUploadBytes, files: 1 },
    fileFilter: (_req, file, cb) =>
      ALLOWED[file.mimetype]
        ? cb(null, true)
        : cb(badRequest('Format non pris en charge (MP4, WebM, MP3, M4A, OGG, WAV, JPG, PNG, WebP, GIF).')),
  }).single('file');
}

export const mediaKindOf = (mimetype) => ALLOWED[mimetype];
