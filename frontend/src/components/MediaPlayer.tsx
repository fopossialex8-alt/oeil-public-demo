import { useState } from 'react';
import { parseVideoSource } from '../utils/media';

const WatchLink = ({ href }: { href: string }) => (
  <p className="state">
    <a className="btn" href={href} target="_blank" rel="noopener noreferrer">
      Regarder la vidéo (nouvel onglet)
    </a>
  </p>
);

export function VideoPlayer({ url, title, poster }: { url: string; title: string; poster?: string }) {
  const [failed, setFailed] = useState(false);
  const source = parseVideoSource(url);

  if (source.kind === 'embed') {
    return (
      <div className="player player--embed">
        <iframe
          src={source.src}
          title={`${title} (${source.provider})`}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      </div>
    );
  }
  if (source.kind === 'link') return <WatchLink href={source.src} />;
  if (!source.src) return <p className="state">Aucune vidéo n'est associée à ce contenu.</p>;
  // Fichier illisible (lien expiré, format non pris en charge…) : on propose au moins le lien.
  if (failed) return <WatchLink href={source.src} />;
  return (
    <div className="player">
      <video controls preload="metadata" poster={poster || undefined} src={source.src} aria-label={title} onError={() => setFailed(true)}>
        Votre navigateur ne sait pas lire cette vidéo.
      </video>
    </div>
  );
}

export function AudioPlayer({ url, title }: { url: string; title: string }) {
  if (!url) return <p className="state">Aucun fichier audio n'est associé à ce contenu.</p>;
  return <audio className="audio" controls preload="metadata" src={url} aria-label={title} />;
}
