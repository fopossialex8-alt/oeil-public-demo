import { randomUUID } from 'node:crypto';

/** Identifiant court et lisible, ex. « c-3f9a1b2c ». */
export const newId = (prefix) => `${prefix}-${randomUUID().slice(0, 8)}`;

/** Transforme un libellé en identifiant d'URL (« Société & vie » → « societe-vie »). */
export function slugify(value) {
  return String(value)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
