import { text } from '../utils/validation.js';

/** Article : texte long obligatoire. */
export const articleType = {
  type: 'article',
  label: 'Article',
  validateDetails(details = {}) {
    return { body: text(details.body, { field: 'texte de l\'article', required: true, max: 50000 }) };
  },
};
