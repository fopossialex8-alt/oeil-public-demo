import { parseVideoSource } from '../utils/media';

export function VideoPlayer({ url, title, poster }: { url: string; title: string; poster?: string }) {
  const source = parseVideoSource(url);
  if (source.kind === 'embed') {
    return (
      <div className="player player--embed">
        <iframe
          src={source.src}
          title={`${title} (${source.provider})`}
          allow="accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      </div>
    );
  }
  if (!source.src) return <p className="state">Aucune vidéo n'est associée à ce contenu.</p>;
  return (
    <div className="player">
      <video controls preload="metadata" poster={poster || undefined} src={source.src} aria-label={title}>
        Votre navigateur ne sait pas lire cette vidéo.
      </video>
    </div>
  );
}

export function AudioPlayer({ url, title }: { url: string; title: string }) {
  if (!url) return <p className="state">Aucun fichier audio n'est associé à ce contenu.</p>;
  return <audio className="audio" controls preload="metadata" src={url} aria-label={title} />;
}
