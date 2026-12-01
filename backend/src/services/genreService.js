import { newId, slugify } from '../utils/id.js';
import { badRequest, notFound } from '../utils/errors.js';
import { text } from '../utils/validation.js';

export class GenreService {
  constructor({ genreRepository }) {
    this.genreRepository = genreRepository;
  }

  list() {
    return this.genreRepository.all();
  }

  async create(input = {}) {
    const name = text(input.name, { field: 'nom', required: true, max: 60 });
    const slug = slugify(name);
    if (!slug) throw badRequest('Le nom du genre doit contenir des lettres ou des chiffres.');
    if (this.genreRepository.all().some((genre) => genre.slug === slug)) {
      throw badRequest(`Le genre « ${name} » existe déjà.`);
    }
    return this.genreRepository.insert({ id: newId('g'), name, slug });
  }

  async remove(id) {
    if (!(await this.genreRepository.remove(id))) throw notFound('Genre introuvable.');
  }
}
