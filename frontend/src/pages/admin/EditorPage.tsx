import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../../api/client';
import type { ContentInput, ContentKind, ContentStatus, DetailsByKind } from '../../api/types';
import { TextField } from '../../components/Fields';
import { ErrorState, Loading } from '../../components/States';
import { useToast } from '../../components/Toast';
import { UploadField } from '../../components/UploadField';
import { contentTypes, kinds, renderEditor } from '../../contentTypes/registry';
import { useAsync } from '../../hooks/useAsync';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { parseTags } from '../../utils/media';

const blank = (type: ContentKind): ContentInput => ({
  type,
  title: '',
  subtitle: '',
  status: 'draft',
  genreIds: [],
  tags: [],
  featured: false,
  coverUrl: '',
  authorName: '',
  details: contentTypes[type].emptyDetails(),
});

export function EditorPage() {
  const { id } = useParams();
  const editing = Boolean(id);
  useDocumentTitle(editing ? 'Modifier un contenu' : 'Nouveau contenu');
  const navigate = useNavigate();
  const toast = useToast();

  const genres = useAsync(() => api.listGenres(), []);
  const existing = useAsync(async () => (id ? api.admin.getContent(id) : undefined), [id]);

  const [form, setForm] = useState<ContentInput>(() => blank('article'));
  const [tagsText, setTagsText] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();

  useEffect(() => {
    const item = existing.data;
    if (!item) return;
    const { id: _id, createdAt: _c, updatedAt: _u, publishedAt: _p, ...input } = item;
    setForm(input as ContentInput);
    setTagsText(item.tags.join(', '));
  }, [existing.data]);

  const set = <K extends keyof ContentInput>(key: K, value: ContentInput[K]) => setForm((f) => ({ ...f, [key]: value }));

  const changeType = (type: ContentKind) => setForm((f) => ({ ...blank(type), title: f.title, subtitle: f.subtitle, genreIds: f.genreIds, tags: f.tags, featured: f.featured, coverUrl: f.coverUrl, authorName: f.authorName, status: f.status }));

  const toggleGenre = (genreId: string) =>
    set('genreIds', form.genreIds.includes(genreId) ? form.genreIds.filter((g) => g !== genreId) : [...form.genreIds, genreId]);

  const save = async (status: ContentStatus, event?: FormEvent) => {
    event?.preventDefault();
    setSaving(true);
    setError(undefined);
    const payload: ContentInput = { ...form, status, tags: parseTags(tagsText) };
    try {
      if (id) await api.admin.updateContent(id, payload);
      else await api.admin.createContent(payload);
      toast.success(status === 'published' ? 'Contenu enregistré et publié.' : 'Brouillon enregistré.');
      navigate('/admin');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Enregistrement impossible.';
      setError(message);
      toast.error(`Échec de l'enregistrement : ${message}`);
      setSaving(false);
    }
  };

  if (editing && existing.loading) return <Loading />;
  if (existing.error) return <ErrorState message={existing.error} onRetry={existing.reload} />;

  return (
    <form className="panel" onSubmit={(e) => save(form.status === 'published' ? 'published' : 'draft', e)}>
      <h1>{editing ? 'Modifier le contenu' : 'Nouveau contenu'}</h1>

      <div className="field">
        <label htmlFor="type">Type de contenu</label>
        <select id="type" value={form.type} disabled={editing} onChange={(e) => changeType(e.target.value as ContentKind)}>
          {kinds.map((k) => (
            <option key={k} value={k}>
              {contentTypes[k].label}
            </option>
          ))}
        </select>
        {editing && <p className="field__hint">Le type ne peut pas être modifié après la création.</p>}
      </div>

      <TextField label="Titre" required maxLength={160} value={form.title} onChange={(v) => set('title', v)} />
      <TextField label="Chapeau (sous-titre)" maxLength={300} value={form.subtitle} onChange={(v) => set('subtitle', v)} />

      <fieldset className="fieldset">
        <legend>Contenu {contentTypes[form.type].label.toLowerCase()}</legend>
        {renderEditor({ kind: form.type, details: form.details, onChange: (d: DetailsByKind[ContentKind]) => set('details', d) })}
      </fieldset>

      <UploadField label="Image de couverture" kind="image" value={form.coverUrl} onChange={(v) => set('coverUrl', v)} hint="Facultatif. Sans image, une couverture colorée est générée." />

      <TextField label="Auteur" value={form.authorName} onChange={(v) => set('authorName', v)} hint="« Rédaction » par défaut." />

      <fieldset className="fieldset">
        <legend>Genres</legend>
        <div className="checks">
          {genres.data?.map((g) => (
            <label key={g.id} className="check">
              <input type="checkbox" checked={form.genreIds.includes(g.id)} onChange={() => toggleGenre(g.id)} />
              {g.name}
            </label>
          ))}
          {genres.data?.length === 0 && (
            <span className="muted">
              Aucun genre. <Link to="/admin/genres">En créer</Link>
            </span>
          )}
        </div>
      </fieldset>

      <TextField label="Mots-clés" value={tagsText} onChange={setTagsText} hint="Séparés par des virgules (10 maximum)." />

      <label className="check">
        <input type="checkbox" checked={form.featured} onChange={(e) => set('featured', e.target.checked)} />À la une (affiché en grand sur l'accueil)
      </label>

      {error && (
        <p className="field__error" role="alert">
          {error}
        </p>
      )}

      <div className="form-actions">
        <Link className="btn btn--ghost" to="/admin">
          Annuler
        </Link>
        <button type="button" className="btn btn--ghost" disabled={saving} onClick={() => save('draft')}>
          Enregistrer en brouillon
        </button>
        <button type="button" className="btn" disabled={saving} onClick={() => save('published')}>
          {saving ? 'Enregistrement…' : 'Publier'}
        </button>
      </div>
    </form>
  );
}
