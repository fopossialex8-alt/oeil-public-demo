import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api/client';
import type { ContentItem } from '../api/types';
import { ChevronIcon, HeartIcon, ShareIcon, VolumeIcon } from '../components/Icons';
import { Empty, ErrorState, Loading } from '../components/States';
import { useToast } from '../components/Toast';
import { useAsync } from '../hooks/useAsync';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { parseVideoSource } from '../utils/media';

const LIKES_KEY = 'ancrage-reels-likes';

function readLikes(): string[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(LIKES_KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

export function ReelsPage() {
  useDocumentTitle('Reels');
  const { id } = useParams();
  const { data, error, loading, reload } = useAsync(() => api.listContent({ type: 'reel', pageSize: 50 }), []);
  const feedRef = useRef<HTMLDivElement>(null);
  const [activeId, setActiveId] = useState<string>();
  const [muted, setMuted] = useState(true);
  const [likes, setLikes] = useState<string[]>(readLikes);
  const toast = useToast();
  const items = useMemo(() => data?.items ?? [], [data]);

  // Le reel visible (au moins 65 % de la hauteur) est celui qui se lit.
  useEffect(() => {
    const feed = feedRef.current;
    if (!feed || items.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((entry) => entry.isIntersecting);
        if (visible) setActiveId((visible.target as HTMLElement).dataset.reelId);
      },
      { root: feed, threshold: 0.65 },
    );
    feed.querySelectorAll('[data-reel-id]').forEach((slide) => observer.observe(slide));
    return () => observer.disconnect();
  }, [items]);

  // Lien direct /reels/:id : on amène ce reel à l'écran au premier affichage.
  useEffect(() => {
    if (!id || items.length === 0) return;
    feedRef.current?.querySelector(`[data-reel-id="${CSS.escape(id)}"]`)?.scrollIntoView({ block: 'start' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items.length > 0]);

  const go = useCallback((direction: 1 | -1) => {
    const feed = feedRef.current;
    feed?.scrollBy({ top: direction * feed.clientHeight, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName)) return;
      if (event.key === 'ArrowDown' || event.key === 'j') (event.preventDefault(), go(1));
      if (event.key === 'ArrowUp' || event.key === 'k') (event.preventDefault(), go(-1));
      if (event.key === 'm') setMuted((value) => !value);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go]);

  const toggleLike = (reelId: string) => {
    setLikes((current) => {
      const next = current.includes(reelId) ? current.filter((value) => value !== reelId) : [...current, reelId];
      try {
        localStorage.setItem(LIKES_KEY, JSON.stringify(next));
      } catch {
        /* stockage indisponible : le j'aime ne survivra pas au rechargement */
      }
      return next;
    });
  };

  const share = async (item: ContentItem) => {
    const url = `${window.location.origin}/reels/${item.id}`;
    try {
      if (navigator.share) await navigator.share({ title: item.title, url });
      else {
        await navigator.clipboard.writeText(url);
        toast.success('Lien copié.');
      }
    } catch {
      /* partage annulé par la personne */
    }
  };

  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (items.length === 0) return <Empty>Aucun reel publié pour l'instant.</Empty>;

  return (
    <div className="reels-wrap">
      <div className="reels" ref={feedRef} tabIndex={-1} aria-label="Fil de reels">
        {items.map((item) => (
          <ReelSlide
            key={item.id}
            item={item}
            active={item.id === (activeId ?? items[0].id)}
            muted={muted}
            liked={likes.includes(item.id)}
            onToggleMute={() => setMuted((value) => !value)}
            onLike={() => toggleLike(item.id)}
            onShare={() => share(item)}
          />
        ))}
      </div>
      <div className="reels-nav" aria-label="Navigation entre les reels">
        <button className="round" onClick={() => go(-1)} aria-label="Reel précédent">
          <ChevronIcon dir="up" />
        </button>
        <button className="round" onClick={() => go(1)} aria-label="Reel suivant">
          <ChevronIcon />
        </button>
      </div>
    </div>
  );
}

interface SlideProps {
  item: ContentItem;
  active: boolean;
  muted: boolean;
  liked: boolean;
  onToggleMute: () => void;
  onLike: () => void;
  onShare: () => void;
}

function ReelSlide({ item, active, muted, liked, onToggleMute, onLike, onShare }: SlideProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const details = item.type === 'reel' ? item.details : undefined;
  const source = details ? parseVideoSource(details.videoUrl) : undefined;

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (active) {
      setPaused(false);
      video.play().catch(() => setPaused(true));
    } else {
      video.pause();
      video.currentTime = 0;
      setProgress(0);
    }
  }, [active]);

  const togglePlayback = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) (video.play().catch(() => undefined), setPaused(false));
    else (video.pause(), setPaused(true));
  };

  const embedSrc =
    source?.kind === 'embed'
      ? `${source.src}${source.src.includes('?') ? '&' : '?'}autoplay=1&mute=${muted ? 1 : 0}&loop=1&playsinline=1&controls=0`
      : undefined;

  return (
    <section className="reel" data-reel-id={item.id} aria-label={item.title}>
      <div className="reel__stage">
        {source?.kind === 'file' && source.src ? (
          <video
            ref={videoRef}
            className="reel__video"
            src={source.src}
            poster={item.coverUrl || undefined}
            muted={muted}
            loop
            playsInline
            preload={active ? 'auto' : 'metadata'}
            onClick={togglePlayback}
            onTimeUpdate={(event) => setProgress(event.currentTarget.currentTime / (event.currentTarget.duration || 1))}
          />
        ) : embedSrc && active ? (
          <iframe className="reel__video" src={embedSrc} title={item.title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
        ) : (
          <div className="reel__video reel__video--idle" style={item.coverUrl ? { backgroundImage: `url(${item.coverUrl})` } : undefined}>
            {source?.kind === 'link' && (
              <a className="btn" href={source.src} target="_blank" rel="noopener noreferrer">
                Regarder la vidéo (nouvel onglet)
              </a>
            )}
          </div>
        )}

        {paused && source?.kind === 'file' && (
          <button className="reel__resume" onClick={togglePlayback} aria-label="Reprendre la lecture">
            ▶
          </button>
        )}

        <div className="reel__caption">
          <Link to={`/contenu/${item.id}`} className="reel__title">
            {item.title}
          </Link>
          {details?.caption && <p>{details.caption}</p>}
          <small>{item.authorName}</small>
        </div>
        <div className="reel__progress" aria-hidden="true">
          <span style={{ transform: `scaleX(${progress})` }} />
        </div>
      </div>

      <div className="reel__actions">
        <button className={`round${liked ? ' round--on' : ''}`} onClick={onLike} aria-pressed={liked} aria-label={liked ? 'Retirer des favoris' : 'Ajouter aux favoris'}>
          <HeartIcon filled={liked} />
        </button>
        <button className="round" onClick={onToggleMute} aria-pressed={!muted} aria-label={muted ? 'Activer le son' : 'Couper le son'}>
          <VolumeIcon muted={muted} />
        </button>
        <button className="round" onClick={onShare} aria-label="Partager ce reel">
          <ShareIcon />
        </button>
      </div>
    </section>
  );
}
