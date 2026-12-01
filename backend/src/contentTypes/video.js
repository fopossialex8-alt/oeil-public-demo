import { mediaUrl, optionalPositiveInt, text } from '../utils/validation.js';

/** Vidéo : fichier envoyé, lien direct (.mp4/.webm) ou lien YouTube/Vimeo. */
export const videoType = {
  type: 'video',
  label: 'Vidéo',
  validateDetails(details = {}) {
    return {
      videoUrl: mediaUrl(details.videoUrl, { field: 'vidéo', required: true }),
      durationSeconds: optionalPositiveInt(details.durationSeconds, { field: 'durée (secondes)' }),
      description: text(details.description, { field: 'description', max: 5000 }),
    };
  },
};
