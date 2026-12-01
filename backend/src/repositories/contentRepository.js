/** Accès aux contenus dans le stockage. Aucune règle métier ici : voir ContentService. */
export class ContentRepository {
  constructor(store) {
    this.store = store;
  }

  all() {
    return this.store.collection('content');
  }

  findById(id) {
    return this.all().find((item) => item.id === id);
  }

  insert(item) {
    return this.store.update((data) => {
      data.content.push(item);
      return item;
    });
  }

  replace(item) {
    return this.store.update((data) => {
      const index = data.content.findIndex((existing) => existing.id === item.id);
      if (index === -1) return undefined;
      data.content[index] = item;
      return item;
    });
  }

  remove(id) {
    return this.store.update((data) => {
      const index = data.content.findIndex((existing) => existing.id === id);
      if (index === -1) return undefined;
      return data.content.splice(index, 1)[0];
    });
  }
}
