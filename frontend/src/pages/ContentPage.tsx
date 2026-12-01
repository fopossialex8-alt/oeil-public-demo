import { Link, useParams } from 'react-router-dom';
import { api } from '../api/client';
import { Cover } from '../components/Cover';
import { ErrorState, Loading } from '../components/States';
import { TypeBadge } from '../components/TypeBadge';
import { renderDetail } from '../contentTypes/registry';
import { useAsync } from '../hooks/useAsync';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { formatDate } from '../utils/format';
import { NotFound } from './NotFound';

export function ContentPage() {
  const { id = '' } = useParams();
  const { data: item, error, loading, reload } = useAsync(() => api.getContent(id), [id]);
  useDocumentTitle(item?.title ?? '');

  if (loading) return <Loading />;
  if (error) {
    return error.toLowerCase().includes('introuvable') ? <NotFound /> : <ErrorState message={error} onRetry={reload} />;
  }
  if (!item) return <NotFound />;

  const showCover = item.type !== 'video' && item.coverUrl;
  return (
    <article className="detail">
      <Link to="/bibliotheque" className="back">
        ← Bibliothèque
      </Link>
      <header className="detail__head">
        <TypeBadge kind={item.type} />
        <h1>{item.title}</h1>
        {item.subtitle && <p className="detail__lead">{item.subtitle}</p>}
        <p className="muted">
          Par {item.authorName} · {formatDate(item.publishedAt)}
        </p>
      </header>
      {showCover && <Cover className="detail__cover" src={item.coverUrl} title={item.title} kind={item.type} />}
      {renderDetail(item)}
      {item.tags.length > 0 && (
        <ul className="tags" aria-label="Mots-clés">
          {item.tags.map((tag) => (
            <li key={tag}>
              <Link to={`/bibliotheque?q=${encodeURIComponent(tag)}`}>#{tag}</Link>
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}
