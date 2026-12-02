import { mediaUrl, optionalPositiveInt, text } from '../utils/validation.js';

/** Reel : vidéo courte verticale (fichier 9:16 envoyé, lien direct ou YouTube Shorts). */
export const reelType = {
  type: 'reel',
  label: 'Reel',
  validateDetails(details = {}) {
    return {
      videoUrl: mediaUrl(details.videoUrl, { field: 'vidéo', required: true }),
      durationSeconds: optionalPositiveInt(details.durationSeconds, { field: 'durée (secondes)' }),
      caption: text(details.caption, { field: 'légende', max: 500 }),
    };
  },
};
