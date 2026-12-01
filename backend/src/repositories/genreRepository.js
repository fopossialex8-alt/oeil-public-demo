/** Accès aux genres (rubriques) dans le stockage. */
export class GenreRepository {
  constructor(store) {
    this.store = store;
  }

  all() {
    return [...this.store.collection('genres')].sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  }

  findById(id) {
    return this.store.collection('genres').find((genre) => genre.id === id);
  }

  insert(genre) {
    return this.store.update((data) => {
      data.genres.push(genre);
      return genre;
    });
  }

  /** Supprime le genre et le retire des contenus qui y étaient rattachés. */
  remove(id) {
    return this.store.update((data) => {
      const before = data.genres.length;
      data.genres = data.genres.filter((genre) => genre.id !== id);
      for (const item of data.content) item.genreIds = item.genreIds.filter((genreId) => genreId !== id);
      return data.genres.length < before;
    });
  }
}
