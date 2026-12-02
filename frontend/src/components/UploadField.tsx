import { useId, useRef, useState } from 'react';
import { uploadMedia } from '../api/client';
import { formatBytes } from '../utils/format';
import { normalizeUrl } from '../utils/media';

type MediaKind = 'video' | 'audio' | 'image';

const ACCEPT: Record<MediaKind, string> = {
  video: 'video/mp4,video/webm',
  audio: 'audio/mpeg,audio/mp4,audio/ogg,audio/wav,.mp3,.m4a,.ogg,.wav',
  image: 'image/jpeg,image/png,image/webp,image/gif',
};

interface Props {
  label: string;
  kind: MediaKind;
  value: string;
  onChange: (url: string) => void;
  hint?: string;
  required?: boolean;
}

/** Champ média : on peut coller un lien ou envoyer un fichier (progression affichée). */
export function UploadField({ label, kind, value, onChange, hint, required }: Props) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string>();
  const [sent, setSent] = useState<string>();

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setError(undefined);
    setSent(undefined);
    setProgress(0);
    try {
      const media = await uploadMedia(file, setProgress);
      onChange(media.url);
      setSent(`${media.originalName} (${formatBytes(media.size)})`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Envoi impossible.');
    } finally {
      setProgress(null);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const uploading = progress !== null;
  return (
    <div className="field">
      <label htmlFor={id}>
        {label}
        {required && <span className="field__required"> *</span>}
      </label>
      <div className="upload">
        <input
          id={id}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onBlur={(e) => kind !== 'image' || e.target.value ? onChange(normalizeUrl(e.target.value)) : undefined}
          placeholder="https://… ou envoyez un fichier"
          required={required}
        />
        <button type="button" className="btn btn--ghost" disabled={uploading} onClick={() => inputRef.current?.click()}>
          {uploading ? `${Math.round((progress ?? 0) * 100)} %` : 'Envoyer un fichier'}
        </button>
        <input
          ref={inputRef}
          type="file"
          hidden
          accept={ACCEPT[kind]}
          aria-label={`Fichier : ${label}`}
          onChange={(e) => onFile(e.target.files?.[0])}
        />
      </div>
      {uploading && <progress className="upload__progress" value={progress ?? 0} max={1} />}
      {sent && <p className="field__hint field__hint--ok">Envoyé : {sent}</p>}
      {error && (
        <p className="field__error" role="alert">
          {error}
        </p>
      )}
      {hint && !error && <p className="field__hint">{hint}</p>}
      {kind === 'image' && value && <img className="upload__preview" src={value} alt="Aperçu" />}
    </div>
  );
}
