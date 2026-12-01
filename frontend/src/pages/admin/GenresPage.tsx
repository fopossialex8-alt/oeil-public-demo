import { useState, type FormEvent } from 'react';
import { api } from '../../api/client';
import type { Genre } from '../../api/types';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { Empty, ErrorState, Loading } from '../../components/States';
import { useToast } from '../../components/Toast';
import { useAsync } from '../../hooks/useAsync';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';

export function GenresPage() {
  useDocumentTitle('Genres');
  const toast = useToast();
  const genres = useAsync(() => api.listGenres(), []);
  const [name, setName] = useState('');
  const [toDelete, setToDelete] = useState<Genre>();

  const add = async (event: FormEvent) => {
    event.preventDefault();
    try {
      await api.admin.createGenre(name.trim());
      setName('');
      toast.success('Genre ajouté.');
      genres.reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Ajout impossible.');
    }
  };

  const remove = async () => {
    const genre = toDelete;
    setToDelete(undefined);
    if (!genre) return;
    try {
      await api.admin.deleteGenre(genre.id);
      toast.success(`Genre « ${genre.name} » supprimé.`);
      genres.reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Suppression impossible.');
    }
  };

  return (
    <>
      <h1>Genres</h1>
      <form className="toolbar" onSubmit={add}>
        <input aria-label="Nom du genre" placeholder="Nouveau genre…" required maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
        <button className="btn" type="submit">
          Ajouter
        </button>
      </form>

      {genres.loading && <Loading />}
      {genres.error && <ErrorState message={genres.error} onRetry={genres.reload} />}
      {genres.data &&
        (genres.data.length === 0 ? (
          <Empty>Aucun genre pour l'instant.</Empty>
        ) : (
          <ul className="list">
            {genres.data.map((g) => (
              <li key={g.id}>
                <span>{g.name}</span>
                <button className="btn btn--small btn--danger" onClick={() => setToDelete(g)}>
                  Supprimer
                </button>
              </li>
            ))}
          </ul>
        ))}

      {toDelete && (
        <ConfirmDialog
          title="Supprimer ce genre ?"
          message={`« ${toDelete.name} » sera retiré de tous les contenus qui l'utilisent.`}
          confirmLabel="Supprimer"
          onConfirm={remove}
          onCancel={() => setToDelete(undefined)}
        />
      )}
    </>
  );
}
