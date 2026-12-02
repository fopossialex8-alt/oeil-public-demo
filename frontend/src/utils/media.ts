export type Provider = 'YouTube' | 'Vimeo' | 'Dailymotion' | 'Facebook';
export type VideoSource =
  | { kind: 'file'; src: string }
  | { kind: 'embed'; provider: Provider; src: string }
  | { kind: 'link'; src: string };

const FILE_EXTENSION = /\.(mp4|webm|ogg|ogv|mov|m4v)$/i;

/** Complète un lien collé sans schéma (« www.exemple.org/v ») ; laisse les chemins /uploads intacts. */
export function normalizeUrl(input: string): string {
  const url = input.trim();
  if (!url || /^[a-z][a-z0-9+.-]*:/i.test(url) || url.startsWith('/')) return url;
  return /^[\w-]+(\.[\w-]+)+(:\d+)?([/?#]|$)/.test(url) ? `https://${url}` : url;
}

/**
 * Détermine comment lire une vidéo :
 * - YouTube, Vimeo, Dailymotion, Facebook → lecteur intégré ;
 * - fichier (envoyé via l'administration ou lien direct .mp4/.webm) → balise <video> ;
 * - autre page web → lien « Regarder la vidéo » (ces sites n'autorisent pas l'intégration).
 */
export function parseVideoSource(raw: string): VideoSource {
  const url = normalizeUrl(raw);
  try {
    const parsed = new URL(url, window.location.origin);
    const host = parsed.hostname.replace(/^(www|m|web|music)\./, '');
    const path = parsed.pathname;

    if (host === 'youtu.be') return youtube(path.slice(1));
    if (host === 'youtube.com') {
      if (path === '/watch') return youtube(parsed.searchParams.get('v') ?? '');
      const embedded = path.match(/^\/(?:embed|shorts|live|v)\/([\w-]+)/);
      if (embedded) return youtube(embedded[1]);
    }
    if (host === 'vimeo.com') {
      const id = path.match(/\/(\d{5,})/)?.[1];
      if (id) return { kind: 'embed', provider: 'Vimeo', src: `https://player.vimeo.com/video/${id}` };
    }
    if (host === 'dailymotion.com' || host === 'dai.ly') {
      const id = host === 'dai.ly' ? path.slice(1) : path.match(/^\/video\/([\w]+)/)?.[1];
      if (id) return { kind: 'embed', provider: 'Dailymotion', src: `https://www.dailymotion.com/embed/video/${id}` };
    }
    if (host === 'facebook.com' || host === 'fb.watch') {
      return {
        kind: 'embed',
        provider: 'Facebook',
        src: `https://www.facebook.com/plugins/video.php?show_text=false&href=${encodeURIComponent(parsed.href)}`,
      };
    }
    if (parsed.origin !== window.location.origin && !FILE_EXTENSION.test(path)) return { kind: 'link', src: parsed.href };
  } catch {
    /* adresse invalide : traitée comme un fichier */
  }
  return { kind: 'file', src: url };
}

function youtube(id: string): VideoSource {
  return /^[\w-]{6,}$/.test(id)
    ? { kind: 'embed', provider: 'YouTube', src: `https://www.youtube-nocookie.com/embed/${id}` }
    : { kind: 'file', src: '' };
}

/** Paragraphes d'un texte brut (séparés par une ligne vide). */
export const paragraphsOf = (text: string): string[] =>
  text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

/** « Écologie, Déchets » → ['ecologie', 'dechets'] (même normalisation que le back-end). */
export const parseTags = (input: string): string[] => [
  ...new Set(
    input
      .split(/[,;\n]/)
      .map((tag) =>
        tag
          .normalize('NFD')
          .replace(/[̀-ͯ]/g, '')
          .toLowerCase()
          .trim(),
      )
      .filter(Boolean),
  ),
];
