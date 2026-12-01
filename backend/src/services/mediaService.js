import { rm } from 'node:fs/promises';
import path from 'node:path';

const UPLOAD_PREFIX = '/uploads/';

/** Liste les médias hébergés localement référencés par un contenu. */
export function localMediaOf(item) {
  const candidates = [item.coverUrl, item.details?.videoUrl, item.details?.audioUrl];
  return candidates.filter((url) => typeof url === 'string' && url.startsWith(UPLOAD_PREFIX));
}

/** Supprime du disque les médias qui ne sont plus référencés par aucun contenu. */
export class MediaService {
  constructor({ uploadsDir, contentRepository }) {
    this.uploadsDir = uploadsDir;
    this.contentRepository = contentRepository;
  }

  async removeIfUnreferenced(urls) {
    const stillUsed = new Set(this.contentRepository.all().flatMap(localMediaOf));
    await Promise.all(
      urls
        .filter((url) => !stillUsed.has(url))
        .map((url) => rm(path.join(this.uploadsDir, path.basename(url)), { force: true })),
    );
  }
}
