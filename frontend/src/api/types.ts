export type ContentKind = 'article' | 'video' | 'reel' | 'podcast' | 'event';
export type ContentStatus = 'draft' | 'published';

export interface ArticleDetails {
  body: string;
}
export interface VideoDetails {
  videoUrl: string;
  durationSeconds: number | null;
  description: string;
}
export interface ReelDetails {
  videoUrl: string;
  durationSeconds: number | null;
  caption: string;
}
export interface PodcastDetails {
  audioUrl: string;
  durationSeconds: number | null;
  description: string;
}
export interface EventDetails {
  eventDate: string;
  location: string;
  capacity: number | null;
  description: string;
}

export interface DetailsByKind {
  article: ArticleDetails;
  video: VideoDetails;
  reel: ReelDetails;
  podcast: PodcastDetails;
  event: EventDetails;
}

interface ContentBase<K extends ContentKind> {
  id: string;
  type: K;
  title: string;
  subtitle: string;
  status: ContentStatus;
  genreIds: string[];
  tags: string[];
  featured: boolean;
  coverUrl: string;
  authorName: string;
  details: DetailsByKind[K];
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
}

/** Contenu tel que renvoyé par l'API (union discriminée sur `type`). */
export type ContentItem = { [K in ContentKind]: ContentBase<K> }[ContentKind];

/** Corps envoyé à l'API pour créer ou modifier un contenu. */
export interface ContentInput {
  type: ContentKind;
  title: string;
  subtitle: string;
  status: ContentStatus;
  genreIds: string[];
  tags: string[];
  featured: boolean;
  coverUrl: string;
  authorName: string;
  details: DetailsByKind[ContentKind];
}

export interface Genre {
  id: string;
  name: string;
  slug: string;
}

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ContentQuery {
  type?: ContentKind | '';
  genre?: string;
  q?: string;
  status?: ContentStatus | '';
  featured?: boolean;
  page?: number;
  pageSize?: number;
}

export interface Stats {
  total: number;
  published: number;
  drafts: number;
  byType: Partial<Record<ContentKind, number>>;
}

export interface UploadedMedia {
  url: string;
  kind: 'video' | 'audio' | 'image';
  mimeType: string;
  size: number;
  originalName: string;
}
