import { badRequest } from './errors.js';

/** Champ texte : obligatoire ou facultatif, rogné, avec longueur maximale. */
export function text(value, { field, required = false, max = 200 }) {
  const trimmed = typeof value === 'string' ? value.trim() : '';
  if (!trimmed) {
    if (required) throw badRequest(`Le champ « ${field} » est obligatoire.`);
    return '';
  }
  if (trimmed.length > max) throw badRequest(`Le champ « ${field} » ne doit pas dépasser ${max} caractères.`);
  return trimmed;
}

/** URL http(s) ou chemin de média hébergé par l'application (/uploads/...). */
export function mediaUrl(value, { field, required = false }) {
  const url = text(value, { field, required, max: 2000 });
  if (!url) return '';
  const isUpload = /^\/uploads\/[\w.-]+$/.test(url);
  let isHttp = false;
  try {
    isHttp = ['http:', 'https:'].includes(new URL(url).protocol);
  } catch {
    isHttp = false;
  }
  if (!isUpload && !isHttp) {
    throw badRequest(`Le champ « ${field} » doit être une adresse http(s) ou un média envoyé via l'interface.`);
  }
  return url;
}

/** Entier positif facultatif (durée, capacité…). */
export function optionalPositiveInt(value, { field }) {
  if (value === undefined || value === null || value === '') return null;
  const number = Number(value);
  if (!Number.isInteger(number) || number <= 0) throw badRequest(`Le champ « ${field} » doit être un entier positif.`);
  return number;
}

/** Date ISO 8601 valide, renvoyée normalisée. */
export function isoDate(value, { field, required = false }) {
  if (value === undefined || value === null || value === '') {
    if (required) throw badRequest(`Le champ « ${field} » est obligatoire.`);
    return null;
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw badRequest(`Le champ « ${field} » n'est pas une date valide.`);
  return date.toISOString();
}
