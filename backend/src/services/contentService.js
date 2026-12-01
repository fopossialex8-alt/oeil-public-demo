import { getHandler } from '../contentTypes/index.js';
import { newId } from '../utils/id.js';
import { badRequest, notFound } from '../utils/errors.js';
import { mediaUrl, text } from '../utils/validation.js';
import { localMediaOf } from './mediaService.js';

const STATUSES = ['draft', 'published'];
const DEFAULT_PAGE_SIZE = 12;
const MAX_PAGE_SIZE = 50;

const normalize = (value) =>
  String(value ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

/** Règles métier des contenus : validation, publication, recherche et pagination. */
export class ContentService {
  constructor({ contentRepository, genreRepository, mediaService }) {
    this.contentRepository = contentRepository;
    this.genreRepository = genreRepository;
    this.mediaService = mediaService;
  }

  // ---------- Lecture ----------

  /** Contenus publiés visibles par le public. */
  listPublished(query = {}) {
    return this.#list(query, { status: 'published', sort: 'publishedAt' });
  }

  /** Tous les contenus (brouillons compris) pour l'administration. */
  listAll(query = {}) {
    const status = STATUSES.includes(query.status) ? query.status : undefined;
    return this.#list(query, { status, sort: 'updatedAt' });
  }

  get(id, { includeDrafts = false } = {}) {
    const item = this.contentRepository.findById(id);
    if (!item || (!includeDrafts && item.status !== 'published')) throw notFound('Contenu introuvable.');
    return item;
  }

  /** Quelques statistiques pour le tableau de bord. */
  stats() {
    const items = this.contentRepository.all();
    const byType = {};
    for (const item of items) byType[item.type] = (byType[item.type] ?? 0) + 1;
    return {
      total: items.length,
      published: items.filter((item) => item.status === 'published').length,
      drafts: items.filter((item) => item.status === 'draft').length,
      byType,
    };
  }

  // ---------- Écriture ----------

  async create(input) {
    const now = new Date().toISOString();
    const fields = this.#validate(input);
    const item = {
      id: newId('c'),
      ...fields,
      createdAt: now,
      updatedAt: now,
      publishedAt: fields.status === 'published' ? now : null,
    };
    return this.contentRepository.insert(item);
  }

  async update(id, input) {
    const existing = this.get(id, { includeDrafts: true });
    const fields = this.#validate(input);
    const now = new Date().toISOString();
    const updated = {
      ...existing,
      ...fields,
      updatedAt: now,
      publishedAt: fields.status === 'published' ? (existing.publishedAt ?? now) : existing.publishedAt,
    };
    await this.contentRepository.replace(updated);
    await this.mediaService.removeIfUnreferenced(localMediaOf(existing));
    return updated;
  }

  async setStatus(id, status) {
    const existing = this.get(id, { includeDrafts: true });
    const now = new Date().toISOString();
    const updated = {
      ...existing,
      status,
      updatedAt: now,
      publishedAt: status === 'published' ? (existing.publishedAt ?? now) : existing.publishedAt,
    };
    await this.contentRepository.replace(updated);
    return updated;
  }

  async remove(id) {
    const removed = await this.contentRepository.remove(id);
    if (!removed) throw notFound('Contenu introuvable.');
    await this.mediaService.removeIfUnreferenced(localMediaOf(removed));
  }

  // ---------- Interne ----------

  #validate(input = {}) {
    const handler = getHandler(input.type);
    if (!handler) throw badRequest('Type de contenu inconnu (article, video, podcast ou event).');

    const status = input.status ?? 'draft';
    if (!STATUSES.includes(status)) throw badRequest('Statut invalide (draft ou published).');

    const genreIds = [...new Set(Array.isArray(input.genreIds) ? input.genreIds : [])];
    for (const genreId of genreIds) {
      if (!this.genreRepository.findById(genreId)) throw badRequest(`Genre inconnu : ${genreId}.`);
    }

    const tags = [...new Set((Array.isArray(input.tags) ? input.tags : []).map((tag) => normalize(tag).trim()).filter(Boolean))];
    if (tags.length > 10) throw badRequest('Un contenu ne peut pas avoir plus de 10 mots-clés.');

    return {
      type: handler.type,
      title: text(input.title, { field: 'titre', required: true, max: 160 }),
      subtitle: text(input.subtitle, { field: 'sous-titre', max: 300 }),
      status,
      genreIds,
      tags,
      featured: Boolean(input.featured),
      coverUrl: mediaUrl(input.coverUrl, { field: 'image de couverture' }),
      authorName: text(input.authorName, { field: 'auteur', max: 80 }) || 'Rédaction',
      details: handler.validateDetails(input.details),
    };
  }

  #list(query, { status, sort }) {
    const pageSize = Math.min(Math.max(parseInt(query.pageSize, 10) || DEFAULT_PAGE_SIZE, 1), MAX_PAGE_SIZE);
    const page = Math.max(parseInt(query.page, 10) || 1, 1);
    const needle = normalize(query.q).trim();

    let items = this.contentRepository.all().filter((item) => {
      if (status && item.status !== status) return false;
      if (query.type && item.type !== query.type) return false;
      if (query.genre && !item.genreIds.includes(query.genre)) return false;
      if (query.featured === 'true' && !item.featured) return false;
      if (!needle) return true;
      const haystack = normalize([item.title, item.subtitle, item.authorName, item.tags.join(' '), item.details?.body, item.details?.description].join(' '));
      return haystack.includes(needle);
    });

    items = [...items].sort((a, b) => String(b[sort] ?? '').localeCompare(String(a[sort] ?? '')));
    const total = items.length;
    return { items: items.slice((page - 1) * pageSize, page * pageSize), total, page, pageSize };
  }
}
