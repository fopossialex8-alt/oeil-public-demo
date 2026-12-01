import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { ContentCard } from '../components/ContentCard';
import { Cover } from '../components/Cover';
import { Empty, ErrorState, Loading } from '../components/States';
import { TypeBadge } from '../components/TypeBadge';
import { contentTypes, excerptOf, kinds } from '../contentTypes/registry';
import { useAsync } from '../hooks/useAsync';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { formatDate } from '../utils/format';

export function HomePage() {
  useDocumentTitle('');
  const featured = useAsync(() => api.listContent({ featured: true, pageSize: 1 }), []);
  const latest = useAsync(() => api.listContent({ pageSize: 6 }), []);

  if (featured.loading || latest.loading) return <Loading />;
  if (featured.error || latest.error)
    return <ErrorState message={featured.error ?? latest.error ?? ''} onRetry={() => (featured.reload(), latest.reload())} />;

  const hero = featured.data?.items[0] ?? latest.data?.items[0];
  const rest = (latest.data?.items ?? []).filter((item) => item.id !== hero?.id);

  if (!hero) return <Empty>Aucun contenu publié pour l'instant. Connectez-vous à l'administration pour en ajouter.</Empty>;

  return (
    <>
      <section className="hero">
        <Link to={`/contenu/${hero.id}`} className="hero__media" aria-label={hero.title}>
          <Cover src={hero.coverUrl} title={hero.title} kind={hero.type} />
        </Link>
        <div className="hero__body">
          <TypeBadge kind={hero.type} />
          <h1>
            <Link to={`/contenu/${hero.id}`}>{hero.title}</Link>
          </h1>
          <p className="hero__lead">{hero.subtitle || excerptOf(hero)}</p>
          <p className="muted">
            {hero.authorName} · {formatDate(hero.publishedAt)}
          </p>
        </div>
      </section>

      <section>
        <div className="section-head">
          <h2>À la une</h2>
          <Link to="/bibliotheque">Tout voir →</Link>
        </div>
        <div className="grid">
          {rest.map((item) => (
            <ContentCard key={item.id} item={item} />
          ))}
        </div>
      </section>

      <section className="shortcuts">
        {kinds.map((kind) => (
          <Link key={kind} to={`/bibliotheque?type=${kind}`} className="shortcut">
            {contentTypes[kind].plural}
          </Link>
        ))}
      </section>
    </>
  );
}
