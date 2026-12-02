import type { ContentInput, ContentItem, ContentQuery, Genre, Page, Stats, UploadedMedia } from './types';

const TOKEN_KEY = 'oeil-demo-admin-token';

/** Erreur renvoyée par l'API, avec le message déjà rédigé en français. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

export const tokenStore = {
  get: () => {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set: (token: string | null) => {
    try {
      if (token) localStorage.setItem(TOKEN_KEY, token);
      else localStorage.removeItem(TOKEN_KEY);
    } catch {
      /* stockage indisponible : la session ne survivra pas au rechargement */
    }
  },
};

let onUnauthorized: () => void = () => {};
/** Permet au contexte d'authentification d'être prévenu quand le jeton est refusé. */
export const setUnauthorizedHandler = (handler: () => void) => {
  onUnauthorized = handler;
};

async function request<T>(method: string, url: string, body?: unknown, authenticated = false): Promise<T> {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const token = tokenStore.get();
  if (authenticated && token) headers.Authorization = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new ApiError('Le serveur est injoignable. Vérifiez qu\'il est bien démarré.', 0);
  }
  if (response.status === 204) return undefined as T;

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401 && authenticated) onUnauthorized();
    throw new ApiError(payload?.error?.message ?? `Erreur ${response.status}`, response.status);
  }
  return payload as T;
}

const queryString = (query: ContentQuery) => {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== '' && value !== false) params.set(key, String(value));
  }
  const text = params.toString();
  return text ? `?${text}` : '';
};

export const api = {
  login: (password: string) => request<{ token: string }>('POST', '/api/auth/login', { password }),

  listContent: (query: ContentQuery = {}) => request<Page<ContentItem>>('GET', `/api/content${queryString(query)}`),
  getContent: (id: string) => request<ContentItem>('GET', `/api/content/${id}`),
  listGenres: () => request<Genre[]>('GET', '/api/genres'),

  admin: {
    stats: () => request<Stats>('GET', '/api/admin/stats', undefined, true),
    listContent: (query: ContentQuery = {}) =>
      request<Page<ContentItem>>('GET', `/api/admin/content${queryString(query)}`, undefined, true),
    getContent: (id: string) => request<ContentItem>('GET', `/api/admin/content/${id}`, undefined, true),
    createContent: (input: ContentInput) => request<ContentItem>('POST', '/api/admin/content', input, true),
    updateContent: (id: string, input: ContentInput) =>
      request<ContentItem>('PUT', `/api/admin/content/${id}`, input, true),
    publish: (id: string) => request<ContentItem>('POST', `/api/admin/content/${id}/publish`, undefined, true),
    unpublish: (id: string) => request<ContentItem>('POST', `/api/admin/content/${id}/unpublish`, undefined, true),
    deleteContent: (id: string) => request<void>('DELETE', `/api/admin/content/${id}`, undefined, true),
    createGenre: (name: string) => request<Genre>('POST', '/api/admin/genres', { name }, true),
    deleteGenre: (id: string) => request<void>('DELETE', `/api/admin/genres/${id}`, undefined, true),
  },
};

function uploadFailureMessage(status: number): string {
  if (status === 413) return 'Fichier trop volumineux pour le serveur. Compressez la vidéo ou collez un lien YouTube / Vimeo.';
  if (status === 502 || status === 503 || status === 504) {
    return 'Le serveur n\'a pas répondu à temps (fichier trop lourd ou connexion lente). Réessayez ou collez un lien YouTube / Vimeo.';
  }
  return `Envoi impossible (erreur ${status}).`;
}

/** Envoie un média avec suivi de progression (XMLHttpRequest : fetch ne donne pas la progression d'envoi). */
export function uploadMedia(file: File, onProgress: (ratio: number) => void): Promise<UploadedMedia> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/admin/media');
    const token = tokenStore.get();
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    xhr.upload.onprogress = (event) => event.lengthComputable && onProgress(event.loaded / event.total);
    xhr.onerror = () =>
      reject(new ApiError('Envoi interrompu : connexion coupée ou fichier trop lourd. Réessayez ou collez un lien YouTube / Vimeo.', 0));
    xhr.ontimeout = xhr.onerror;
    xhr.onload = () => {
      let payload: { error?: { message?: string } } & Partial<UploadedMedia> = {};
      try {
        payload = JSON.parse(xhr.responseText);
      } catch {
        /* réponse non JSON */
      }
      if (xhr.status >= 200 && xhr.status < 300) return resolve(payload as UploadedMedia);
      if (xhr.status === 401) onUnauthorized();
      reject(new ApiError(payload.error?.message ?? uploadFailureMessage(xhr.status), xhr.status));
    };
    const form = new FormData();
    form.append('file', file);
    xhr.send(form);
  });
}
