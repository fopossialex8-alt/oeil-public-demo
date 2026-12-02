import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { ContentItem } from '../api/types';
import { parseVideoSource } from '../utils/media';
import { Cover } from './Cover';
import { PlayIcon } from './Icons';

/** Vignette verticale d'un reel : la vidéo se lance (sans son) au survol ou au focus. */
export function ReelCard({ item }: { item: ContentItem }) {
  const [hovering, setHovering] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const source = item.type === 'reel' ? parseVideoSource(item.details.videoUrl) : undefined;
  const previewable = source?.kind === 'file' && source.src !== '';

  const start = () => {
    setHovering(true);
    // Le <video> est monté au prochain rendu : on attend qu'il existe pour le lancer.
    requestAnimationFrame(() => videoRef.current?.play().catch(() => undefined));
  };
  const stop = () => setHovering(false);

  return (
    <Link
      to={`/reels/${item.id}`}
      className="reel-card"
      onMouseEnter={previewable ? start : undefined}
      onMouseLeave={stop}
      onFocus={previewable ? start : undefined}
      onBlur={stop}
    >
      <Cover src={item.coverUrl} title={item.title} kind="reel" />
      {hovering && source?.kind === 'file' && <video ref={videoRef} src={source.src} muted loop playsInline preload="auto" />}
      <span className="reel-card__play" aria-hidden="true">
        <PlayIcon width={18} height={18} />
      </span>
      <span className="reel-card__title">{item.title}</span>
    </Link>
  );
}
