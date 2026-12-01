import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api/client';
import type { ContentItem, ContentKind, ContentStatus } from '../../api/types';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { Pagination } from '../../components/Pagination';
import { Empty, ErrorState, Loading } from '../../components/States';
import { TypeBadge } from '../../components/TypeBadge';
import { useToast } from '../../components/Toast';
import { contentTypes, kinds } from '../../contentTypes/registry';
import { useAsync } from '../../hooks/useAsync';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { formatDate } from '../../utils/format';

const PAGE_SIZE = 10;

export function DashboardPage() {
  useDocumentTitle('Tableau de bord');
  const toast = useToast();
  const [type, setType] = useState<ContentKind | ''>('');
  const [status, setStatus] = useState<ContentStatus | ''>('');
  const [page, setPage] = useState(1);
  const [toDelete, setToDelete] = useState<ContentItem>();

  const stats = useAsync(() => api.admin.stats(), []);
  const list = useAsync(() => api.admin.listContent({ type, status, page, pageSize: PAGE_SIZE }), [type, status, page]);

  const refresh = () => {
    stats.reload();
    list.reload();
  };

  const run = async (action: () => Promise<unknown>, success: string) => {
    try {
      await action();
      toast.success(success);
      refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Action impossible.');
    }
  };

  const confirmDelete = async () => {
    const item = toDelete;
    setToDelete(undefined);
    if (item) await run(() => api.admin.deleteContent(item.id), `« ${item.title} » a été supprimé.`);
  };

  return (
    <>
      <h1>Tableau de bord</h1>

      {stats.data && (
        <div className="stats">
          <div className="stat">
            <strong>{stats.data.total}</strong>
            <span>contenus</span>
          </div>
          <div className="stat">
            <strong>{stats.data.published}</strong>
            <span>publiés</span>
          </div>
          <div className="stat">
            <strong>{stats.data.drafts}</strong>
            <span>brouillons</span>
          </div>
          {kinds.map((kind) => (
            <div className="stat" key={kind}>
              <strong>{stats.data?.byType[kind] ?? 0}</strong>
              <span>{contentTypes[kind].plural.toLowerCase()}</span>
            </div>
          ))}
        </div>
      )}

      <div className="toolbar">
        <select
          aria-label="Filtrer par type"
          value={type}
          onChange={(e) => (setType(e.target.value as ContentKind | ''), setPage(1))}
        >
          <option value="">Tous les types</option>
          {kinds.map((k) => (
            <option key={k} value={k}>
              {contentTypes[k].plural}
            </option>
          ))}
        </select>
        <select
          aria-label="Filtrer par statut"
          value={status}
          onChange={(e) => (setStatus(e.target.value as ContentStatus | ''), setPage(1))}
        >
          <option value="">Tous les statuts</option>
          <option value="published">Publiés</option>
          <option value="draft">Brouillons</option>
        </select>
        <Link className="btn" to="/admin/contenu/nouveau">
          + Nouveau contenu
        </Link>
      </div>

      {list.loading && <Loading />}
      {list.error && <ErrorState message={list.error} onRetry={list.reload} />}
      {list.data && !list.error && (
        <>
          {list.data.items.length === 0 ? (
            <Empty>Aucun contenu pour ces filtres.</Empty>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Titre</th>
                    <th>Type</th>
                    <th>Statut</th>
                    <th>Mis à jour</th>
                    <th>
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {list.data.items.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <Link to={`/admin/contenu/${item.id}`}>{item.title}</Link>
                      </td>
                      <td>
                        <TypeBadge kind={item.type} />
                      </td>
                      <td>
                        <span className={`status status--${item.status}`}>{item.status === 'published' ? 'Publié' : 'Brouillon'}</span>
                      </td>
                      <td>{formatDate(item.updatedAt)}</td>
                      <td className="table__actions">
                        {item.status === 'published' ? (
                          <button className="btn btn--small btn--ghost" onClick={() => run(() => api.admin.unpublish(item.id), 'Contenu repassé en brouillon.')}>
                            Dépublier
                          </button>
                        ) : (
                          <button className="btn btn--small" onClick={() => run(() => api.admin.publish(item.id), 'Contenu publié.')}>
                            Publier
                          </button>
                        )}
                        <Link className="btn btn--small btn--ghost" to={`/admin/contenu/${item.id}`}>
                          Modifier
                        </Link>
                        <button className="btn btn--small btn--danger" onClick={() => setToDelete(item)}>
                          Supprimer
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Pagination page={list.data.page} pageSize={list.data.pageSize} total={list.data.total} onChange={setPage} />
        </>
      )}

      {toDelete && (
        <ConfirmDialog
          title="Supprimer ce contenu ?"
          message={`« ${toDelete.title} » sera définitivement supprimé, ainsi que les fichiers envoyés qui ne servent qu'à lui.`}
          confirmLabel="Supprimer"
          onConfirm={confirmDelete}
          onCancel={() => setToDelete(undefined)}
        />
      )}
    </>
  );
}
