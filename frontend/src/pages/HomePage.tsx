import { Link } from 'react-router-dom';
import { api } from '../api/client';
import type { ContentItem, ContentKind } from '../api/types';
import { ContentCard } from '../components/ContentCard';
import { Cover } from '../components/Cover';
import { PlayIcon } from '../components/Icons';
import { ReelCard } from '../components/ReelCard';
import { ErrorState, Loading } from '../components/States';
import { TypeBadge } from '../components/TypeBadge';
import { excerptOf } from '../contentTypes/registry';
import { useAsync } from '../hooks/useAsync';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { formatDate, formatDuration } from '../utils/format';
import { parseVideoSource } from '../utils/media';

const ofType = (type: ContentKind, pageSize: number) => api.listContent({ type, pageSize }).then((page) => page.items);

async function loadHome() {
  const [reels, articles, videos, podcasts, events, genres] = await Promise.all([
    ofType('reel', 8),
    ofType('article', 6),
    ofType('video', 6),
    ofType('podcast', 3),
    ofType('event', 3),
    api.listGenres(),
  ]);
  const byDate = (a: ContentItem, b: ContentItem) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? '');
  const stories = [...articles, ...videos].sort((a, b) => Number(b.featured) - Number(a.featured) || byDate(a, b));
  return { reels, stories, podcasts, events, genres };
}

export function HomePage() {
  useDocumentTitle('');
  const { data, error, loading, reload } = useAsync(loadHome, []);
  if (loading) return <Loading />;
  if (error || !data) return <ErrorState message={error ?? 'Chargement impossible.'} onRetry={reload} />;

  const { reels, stories, podcasts, events, genres } = data;
  const [lead, ...otherStories] = stories;

  return (
    <>
      <section className="hero">
        <div className="container hero__inner">
          <div className="hero__text">
            <h1>Chaque départ a une histoire.</h1>
            <p>Récits, vidéos, podcasts et reels : les parcours de celles et ceux qui ont pris la route, racontés avec leurs mots.</p>
            <div className="hero__actions">
              <Link className="btn btn--sun" to="/reels">
                Regarder les reels
              </Link>
              <Link className="btn btn--line" to="/bibliotheque">
                Parcourir la bibliothèque
              </Link>
            </div>
          </div>
          <ReelWall reels={reels.slice(0, 3)} />
        </div>
      </section>

      {reels.length > 0 && (
        <section className="section container" aria-labelledby="reels-title">
          <div className="section-head">
            <h2 id="reels-title">Reels</h2>
            <Link to="/reels">Tout le fil</Link>
          </div>
          <div className="rail">
            {reels.map((reel) => (
              <ReelCard key={reel.id} item={reel} />
            ))}
          </div>
        </section>
      )}

      {lead && (
        <section className="section container" aria-labelledby="stories-title">
          <div className="section-head">
            <h2 id="stories-title">À lire et à voir</h2>
            <Link to="/bibliotheque">Toute la bibliothèque</Link>
          </div>
          <div className="stories">
            <article className="lead">
              <Link to={`/contenu/${lead.id}`} className="lead__media" aria-label={lead.title}>
                <Cover src={lead.coverUrl} title={lead.title} kind={lead.type} />
              </Link>
              <div className="lead__body">
                <TypeBadge kind={lead.type} />
                <h3>
                  <Link to={`/contenu/${lead.id}`}>{lead.title}</Link>
                </h3>
                <p>{lead.subtitle || excerptOf(lead)}</p>
                <small>
                  {lead.authorName}, {formatDate(lead.publishedAt)}
                </small>
              </div>
            </article>
            <div className="stories__more">
              {otherStories.slice(0, 4).map((item) => (
                <ContentCard key={item.id} item={item} />
              ))}
            </div>
          </div>
        </section>
      )}

      {(podcasts.length > 0 || events.length > 0) && (
        <section className="section container split">
          {podcasts.length > 0 && (
            <div>
              <div className="section-head">
                <h2>À écouter</h2>
                <Link to="/bibliotheque?type=podcast">Tous les podcasts</Link>
              </div>
              <ul className="rows">
                {podcasts.map((item) => (
                  <li key={item.id}>
                    <Link to={`/contenu/${item.id}`} className="audio-row">
                      <span className="audio-row__play" aria-hidden="true">
                        <PlayIcon width={20} height={20} />
                      </span>
                      <span>
                        <strong>{item.title}</strong>
                        <small>{item.type === 'podcast' ? formatDuration(item.details.durationSeconds) : ''}</small>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {events.length > 0 && (
            <div>
              <div className="section-head">
                <h2>À venir</h2>
                <Link to="/bibliotheque?type=event">Tous les événements</Link>
              </div>
              <ul className="rows">
                {events.map((item) => (
                  <li key={item.id}>
                    <Link to={`/contenu/${item.id}`} className="event-row">
                      <time className="event-row__date" dateTime={item.type === 'event' ? item.details.eventDate : undefined}>
                        <b>{item.type === 'event' && item.details.eventDate ? new Date(item.details.eventDate).getDate() : '–'}</b>
                        {item.type === 'event' && item.details.eventDate
                          ? new Date(item.details.eventDate).toLocaleDateString('fr-FR', { month: 'short' })
                          : ''}
                      </time>
                      <span>
                        <strong>{item.title}</strong>
                        <small>{item.type === 'event' ? item.details.location : ''}</small>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {genres.length > 0 && (
        <section className="topics" aria-label="Rubriques">
          <div className="container">
            <ul>
              {genres.map((genre) => (
                <li key={genre.id}>
                  <Link to={`/bibliotheque?genre=${genre.id}`}>{genre.name}</Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </>
  );
}

/** Trois cadres verticaux décalés ; celui du centre joue en boucle, sans son. */
function ReelWall({ reels }: { reels: ContentItem[] }) {
  if (reels.length === 0) return null;
  return (
    <div className="wall" aria-label="Aperçu des reels">
      {reels.map((reel, index) => {
        const source = reel.type === 'reel' ? parseVideoSource(reel.details.videoUrl) : undefined;
        const playing = index === 0 && source?.kind === 'file' && source.src !== '';
        return (
          <Link key={reel.id} to={`/reels/${reel.id}`} className={`wall__frame wall__frame--${index + 1}`} aria-label={reel.title}>
            <Cover src={reel.coverUrl} title={reel.title} kind="reel" />
            {playing && source?.kind === 'file' && <video src={source.src} autoPlay muted loop playsInline preload="auto" />}
          </Link>
        );
      })}
    </div>
  );
}
