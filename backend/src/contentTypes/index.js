import { articleType } from './article.js';
import { eventType } from './event.js';
import { podcastType } from './podcast.js';
import { reelType } from './reel.js';
import { videoType } from './video.js';

/**
 * Registre des types de contenu. Pour ajouter un type (ex. « galerie »), créer un fichier qui exporte
 * { type, label, validateDetails } et l'ajouter ici : aucune autre modification côté API n'est nécessaire.
 */
const handlers = [articleType, videoType, reelType, podcastType, eventType];
const byType = new Map(handlers.map((handler) => [handler.type, handler]));

export const contentTypes = Object.freeze(handlers.map(({ type, label }) => ({ type, label })));

export function getHandler(type) {
  return byType.get(type);
}
