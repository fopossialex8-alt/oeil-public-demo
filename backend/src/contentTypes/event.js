import { isoDate, optionalPositiveInt, text } from '../utils/validation.js';

/** Événement : date, lieu et capacité facultative. */
export const eventType = {
  type: 'event',
  label: 'Événement',
  validateDetails(details = {}) {
    return {
      eventDate: isoDate(details.eventDate, { field: 'date de l\'événement', required: true }),
      location: text(details.location, { field: 'lieu', required: true, max: 200 }),
      capacity: optionalPositiveInt(details.capacity, { field: 'capacité' }),
      description: text(details.description, { field: 'description', max: 5000 }),
    };
  },
};
