export type VideoSource =
  | { kind: 'file'; src: string }
  | { kind: 'embed'; provider: 'YouTube' | 'Vimeo'; src: string };

/**
 * Détermine comment lire une vidéo : lien YouTube/Vimeo → lecteur intégré, sinon balise <video>
 * (fichier envoyé via l'administration ou lien direct .mp4/.webm).
 */
export function parseVideoSource(url: string): VideoSource {
  try {
    const parsed = new URL(url, window.location.origin);
    const host = parsed.hostname.replace(/^www\./, '');

    if (host === 'youtu.be') return youtube(parsed.pathname.slice(1));
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      if (parsed.pathname === '/watch') return youtube(parsed.searchParams.get('v') ?? '');
      const embedded = parsed.pathname.match(/^\/(?:embed|shorts)\/([\w-]+)/);
      if (embedded) return youtube(embedded[1]);
    }
    if (host === 'vimeo.com') {
      const id = parsed.pathname.match(/^\/(\d+)/)?.[1];
      if (id) return { kind: 'embed', provider: 'Vimeo', src: `https://player.vimeo.com/video/${id}` };
    }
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
