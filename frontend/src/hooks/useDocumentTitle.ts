import { useEffect } from 'react';

export function useDocumentTitle(title: string) {
  useEffect(() => {
    document.title = title ? `${title} — Œil Public` : 'Œil Public — démo';
  }, [title]);
}
