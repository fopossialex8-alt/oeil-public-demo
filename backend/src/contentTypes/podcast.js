import { mediaUrl, optionalPositiveInt, text } from '../utils/validation.js';

/** Podcast : fichier audio envoyé ou lien direct. */
export const podcastType = {
  type: 'podcast',
  label: 'Podcast',
  validateDetails(details = {}) {
    return {
      audioUrl: mediaUrl(details.audioUrl, { field: 'audio', required: true }),
      durationSeconds: optionalPositiveInt(details.durationSeconds, { field: 'durée (secondes)' }),
      description: text(details.description, { field: 'description', max: 5000 }),
    };
  },
};
