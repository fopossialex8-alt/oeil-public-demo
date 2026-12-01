import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { rename, writeFile } from 'node:fs/promises';
import path from 'node:path';

/**
 * Stockage JSON en mémoire avec écriture atomique sur disque.
 * Les écritures sont sérialisées : deux requêtes simultanées ne peuvent pas corrompre le fichier.
 * Pour passer à une vraie base, il suffit de réimplémenter les dépôts (repositories) qui l'utilisent.
 */
export class JsonStore {
  #file;
  #data;
  #queue = Promise.resolve();

  constructor(file, initial = () => ({ content: [], genres: [] })) {
    this.#file = file;
    mkdirSync(path.dirname(file), { recursive: true });
    this.#data = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : initial();
  }

  /** Lecture : renvoie la collection (ne pas la modifier directement). */
  collection(name) {
    return this.#data[name] ?? [];
  }

  /** Écriture : applique `mutate` sur les données puis persiste le résultat. */
  update(mutate) {
    const run = this.#queue.then(async () => {
      const result = mutate(this.#data);
      const tmp = `${this.#file}.tmp`;
      await writeFile(tmp, JSON.stringify(this.#data, null, 2));
      await rename(tmp, this.#file);
      return result;
    });
    this.#queue = run.catch(() => {});
    return run;
  }

  get isEmpty() {
    return Object.values(this.#data).every((c) => c.length === 0);
  }
}
