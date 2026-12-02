import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { ContentItem, ContentKind, DetailsByKind } from '../api/types';
import { NumberField, TextArea, TextField } from '../components/Fields';
import { AudioPlayer, VideoPlayer } from '../components/MediaPlayer';
import { UploadField } from '../components/UploadField';
import { formatDateTime, formatDuration, fromLocalInputValue, toLocalInputValue } from '../utils/format';
import { paragraphsOf } from '../utils/media';

/**
 * Registre des types de contenu côté interface.
 *
 * Pour ajouter un type : 1) l'ajouter dans `ContentKind`/`DetailsByKind` (api/types.ts),
 * 2) renseigner `contentTypes` ci-dessous, 3) compléter `renderDetail` et `renderEditor`.
 * Le back-end a son propre registre (backend/src/contentTypes) qui valide les détails.
 */
interface TypeInfo<K extends ContentKind> {
  label: string;
  plural: string;
  emptyDetails: () => DetailsByKind[K];
  excerpt: (details: DetailsByKind[K]) => string;
}

export const contentTypes: { [K in ContentKind]: TypeInfo<K> } = {
  article: {
    label: 'Article',
    plural: 'Articles',
    emptyDetails: () => ({ body: '' }),
    excerpt: (d) => truncate(paragraphsOf(d.body)[0] ?? ''),
  },
  video: {
    label: 'Vidéo',
    plural: 'Vidéos',
    emptyDetails: () => ({ videoUrl: '', durationSeconds: null, description: '' }),
    excerpt: (d) => truncate(d.description),
  },
  reel: {
    label: 'Reel',
    plural: 'Reels',
    emptyDetails: () => ({ videoUrl: '', durationSeconds: null, caption: '' }),
    excerpt: (d) => truncate(d.caption),
  },
  podcast: {
    label: 'Podcast',
    plural: 'Podcasts',
    emptyDetails: () => ({ audioUrl: '', durationSeconds: null, description: '' }),
    excerpt: (d) => truncate(d.description),
  },
  event: {
    label: 'Événement',
    plural: 'Événements',
    emptyDetails: () => ({ eventDate: '', location: '', capacity: null, description: '' }),
    excerpt: (d) => truncate(d.description),
  },
};

export const kinds = Object.keys(contentTypes) as ContentKind[];

function truncate(text: string, max = 160): string {
  return text.length > max ? `${text.slice(0, max).trimEnd()}…` : text;
}

export function excerptOf(item: ContentItem): string {
  switch (item.type) {
    case 'article':
      return contentTypes.article.excerpt(item.details);
    case 'video':
      return contentTypes.video.excerpt(item.details);
    case 'reel':
      return contentTypes.reel.excerpt(item.details);
    case 'podcast':
      return contentTypes.podcast.excerpt(item.details);
    case 'event':
      return contentTypes.event.excerpt(item.details);
  }
}

const Paragraphs = ({ text }: { text: string }) => (
  <>
    {paragraphsOf(text).map((p, i) => (
      <p key={i}>{p}</p>
    ))}
  </>
);

/** Corps de la page publique d'un contenu. */
export function renderDetail(item: ContentItem): ReactNode {
  switch (item.type) {
    case 'article':
      return (
        <div className="prose">
          <Paragraphs text={item.details.body} />
        </div>
      );
    case 'video':
      return (
        <>
          <VideoPlayer url={item.details.videoUrl} title={item.title} poster={item.coverUrl} />
          {item.details.durationSeconds && <p className="muted">Durée : {formatDuration(item.details.durationSeconds)}</p>}
          <div className="prose">
            <Paragraphs text={item.details.description} />
          </div>
        </>
      );
    case 'reel':
      return (
        <>
          <div className="reel-solo">
            <VideoPlayer url={item.details.videoUrl} title={item.title} poster={item.coverUrl} />
          </div>
          <div className="prose">
            <Paragraphs text={item.details.caption} />
          </div>
          <p>
            <Link className="btn" to={`/reels/${item.id}`}>
              Voir dans le fil des reels
            </Link>
          </p>
        </>
      );
    case 'podcast':
      return (
        <>
          <AudioPlayer url={item.details.audioUrl} title={item.title} />
          {item.details.durationSeconds && <p className="muted">Durée : {formatDuration(item.details.durationSeconds)}</p>}
          <div className="prose">
            <Paragraphs text={item.details.description} />
          </div>
        </>
      );
    case 'event':
      return (
        <>
          <dl className="facts">
            <div>
              <dt>Date</dt>
              <dd>{item.details.eventDate ? formatDateTime(item.details.eventDate) : 'À confirmer'}</dd>
            </div>
            <div>
              <dt>Lieu</dt>
              <dd>{item.details.location || 'À confirmer'}</dd>
            </div>
            {item.details.capacity !== null && (
              <div>
                <dt>Capacité</dt>
                <dd>{item.details.capacity} places</dd>
              </div>
            )}
          </dl>
          <div className="prose">
            <Paragraphs text={item.details.description} />
          </div>
        </>
      );
  }
}

interface EditorProps {
  kind: ContentKind;
  details: DetailsByKind[ContentKind];
  onChange: (details: DetailsByKind[ContentKind]) => void;
}

/** Champs spécifiques au type, dans l'éditeur d'administration. */
export function renderEditor({ kind, details, onChange }: EditorProps): ReactNode {
  switch (kind) {
    case 'article': {
      const d = details as DetailsByKind['article'];
      return (
        <TextArea
          label="Texte de l'article"
          required
          rows={14}
          hint="Séparez les paragraphes par une ligne vide."
          value={d.body}
          onChange={(body) => onChange({ ...d, body })}
        />
      );
    }
    case 'video': {
      const d = details as DetailsByKind['video'];
      return (
        <>
          <UploadField
            label="Vidéo"
            kind="video"
            required
            value={d.videoUrl}
            onChange={(videoUrl) => onChange({ ...d, videoUrl })}
            hint="Fichier MP4/WebM, lien direct, ou lien YouTube / Vimeo."
          />
          <NumberField label="Durée (secondes)" value={d.durationSeconds} onChange={(durationSeconds) => onChange({ ...d, durationSeconds })} />
          <TextArea label="Description" value={d.description} onChange={(description) => onChange({ ...d, description })} />
        </>
      );
    }
    case 'reel': {
      const d = details as DetailsByKind['reel'];
      return (
        <>
          <UploadField
            label="Vidéo verticale"
            kind="video"
            required
            value={d.videoUrl}
            onChange={(videoUrl) => onChange({ ...d, videoUrl })}
            hint="Format vertical 9:16, 90 secondes maximum conseillé. Fichier MP4/WebM, lien direct ou lien YouTube Shorts."
          />
          <NumberField label="Durée (secondes)" value={d.durationSeconds} onChange={(durationSeconds) => onChange({ ...d, durationSeconds })} />
          <TextArea label="Légende" rows={3} value={d.caption} onChange={(caption) => onChange({ ...d, caption })} />
        </>
      );
    }
    case 'podcast': {
      const d = details as DetailsByKind['podcast'];
      return (
        <>
          <UploadField
            label="Fichier audio"
            kind="audio"
            required
            value={d.audioUrl}
            onChange={(audioUrl) => onChange({ ...d, audioUrl })}
            hint="MP3, M4A, OGG ou WAV."
          />
          <NumberField label="Durée (secondes)" value={d.durationSeconds} onChange={(durationSeconds) => onChange({ ...d, durationSeconds })} />
          <TextArea label="Description" value={d.description} onChange={(description) => onChange({ ...d, description })} />
        </>
      );
    }
    case 'event': {
      const d = details as DetailsByKind['event'];
      return (
        <>
          <TextField
            label="Date et heure"
            type="datetime-local"
            required
            value={toLocalInputValue(d.eventDate)}
            onChange={(v) => onChange({ ...d, eventDate: fromLocalInputValue(v) })}
          />
          <TextField label="Lieu" required value={d.location} onChange={(location) => onChange({ ...d, location })} />
          <NumberField label="Capacité (places)" value={d.capacity} onChange={(capacity) => onChange({ ...d, capacity })} />
          <TextArea label="Description" value={d.description} onChange={(description) => onChange({ ...d, description })} />
        </>
      );
    }
  }
}
