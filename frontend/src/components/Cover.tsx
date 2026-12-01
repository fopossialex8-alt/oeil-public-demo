import type { ContentKind } from '../api/types';

const HUES: Record<ContentKind, number> = { article: 215, video: 18, podcast: 160, event: 280 };

interface Props {
  src: string;
  title: string;
  kind: ContentKind;
  className?: string;
}

/** Image de couverture ; sans image, un aplat coloré par type avec l'initiale du titre. */
export function Cover({ src, title, kind, className = '' }: Props) {
  if (src) return <img className={`cover ${className}`} src={src} alt="" loading="lazy" />;
  const hue = HUES[kind];
  return (
    <div
      className={`cover cover--fallback ${className}`}
      style={{ background: `linear-gradient(135deg, hsl(${hue} 55% 28%), hsl(${hue} 60% 42%))` }}
      aria-hidden="true"
    >
      <span>{title.trim().charAt(0).toUpperCase() || 'Œ'}</span>
    </div>
  );
}
