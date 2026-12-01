import type { ContentKind } from '../api/types';
import { contentTypes } from '../contentTypes/registry';

export function TypeBadge({ kind }: { kind: ContentKind }) {
  return <span className={`badge badge--${kind}`}>{contentTypes[kind].label}</span>;
}
