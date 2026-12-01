import { Link } from 'react-router-dom';
import type { ContentItem } from '../api/types';
import { excerptOf } from '../contentTypes/registry';
import { formatDate } from '../utils/format';
import { Cover } from './Cover';
import { TypeBadge } from './TypeBadge';

export function ContentCard({ item }: { item: ContentItem }) {
  return (
    <article className="card">
      <Link to={`/contenu/${item.id}`} className="card__media" aria-label={item.title}>
        <Cover src={item.coverUrl} title={item.title} kind={item.type} />
      </Link>
      <div className="card__body">
        <TypeBadge kind={item.type} />
        <h3 className="card__title">
          <Link to={`/contenu/${item.id}`}>{item.title}</Link>
        </h3>
        <p className="card__excerpt">{item.subtitle || excerptOf(item)}</p>
        <p className="card__meta">
          {item.authorName} · {formatDate(item.publishedAt ?? item.createdAt)}
        </p>
      </div>
    </article>
  );
}
