import type { ContentKind } from '../api/types';

interface Props {
  src: string;
  title: string;
  kind: ContentKind;
  className?: string;
}

/** Image de couverture ; sans image, un aplat aux couleurs du type avec l'initiale du titre. */
export function Cover({ src, title, kind, className = '' }: Props) {
  if (src) return <img className={`cover ${className}`} src={src} alt="" loading="lazy" />;
  return (
    <div className={`cover cover--fallback cover--${kind} ${className}`} aria-hidden="true">
      <span>{title.trim().charAt(0).toUpperCase() || 'A'}</span>
    </div>
  );
}
