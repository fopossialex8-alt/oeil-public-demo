import { useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import type { ContentKind } from '../api/types';
import { ContentCard } from '../components/ContentCard';
import { Pagination } from '../components/Pagination';
import { Empty, ErrorState, Loading } from '../components/States';
import { contentTypes, kinds } from '../contentTypes/registry';
import { useAsync } from '../hooks/useAsync';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

const PAGE_SIZE = 9;

export function LibraryPage() {
  useDocumentTitle('Bibliothèque');
  const [params, setParams] = useSearchParams();
  const type = (params.get('type') ?? '') as ContentKind | '';
  const genre = params.get('genre') ?? '';
  const q = params.get('q') ?? '';
  const page = Math.max(1, Number(params.get('page')) || 1);

  const [draftQuery, setDraftQuery] = useState(q);
  useEffect(() => setDraftQuery(q), [q]);

  const genres = useAsync(() => api.listGenres(), []);
  const result = useAsync(
    () => api.listContent({ type, genre, q, page, pageSize: PAGE_SIZE }),
    [type, genre, q, page],
  );

  const update = (changes: Record<string, string>) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    if (!('page' in changes)) next.delete('page');
    setParams(next);
  };

  const onSearch = (event: FormEvent) => {
    event.preventDefault();
    update({ q: draftQuery.trim() });
  };

  return (
    <>
      <h1>Bibliothèque</h1>

      <form className="filters" role="search" onSubmit={onSearch}>
        <input
          type="search"
          value={draftQuery}
          onChange={(e) => setDraftQuery(e.target.value)}
          placeholder="Rechercher un titre, un sujet, un mot-clé…"
          aria-label="Rechercher"
        />
        <button className="btn" type="submit">
          Rechercher
        </button>
        <select value={genre} onChange={(e) => update({ genre: e.target.value })} aria-label="Genre">
          <option value="">Tous les genres</option>
          {genres.data?.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
      </form>

      <div className="tabs" role="tablist" aria-label="Type de contenu">
        {[{ value: '', label: 'Tout' }, ...kinds.map((k) => ({ value: k, label: contentTypes[k].plural }))].map((tab) => (
          <button
            key={tab.value}
            role="tab"
            aria-selected={type === tab.value}
            className={`tab${type === tab.value ? ' tab--active' : ''}`}
            onClick={() => update({ type: tab.value })}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {result.loading && <Loading />}
      {result.error && <ErrorState message={result.error} onRetry={result.reload} />}
      {!result.loading && !result.error && result.data && (
        <>
          <p className="muted" role="status">
            {result.data.total} résultat{result.data.total > 1 ? 's' : ''}
          </p>
          {result.data.items.length === 0 ? (
            <Empty>Aucun contenu ne correspond à votre recherche.</Empty>
          ) : (
            <div className="grid">
              {result.data.items.map((item) => (
                <ContentCard key={item.id} item={item} />
              ))}
            </div>
          )}
          <Pagination
            page={result.data.page}
            pageSize={result.data.pageSize}
            total={result.data.total}
            onChange={(p) => update({ page: p > 1 ? String(p) : '' })}
          />
        </>
      )}
    </>
  );
}
