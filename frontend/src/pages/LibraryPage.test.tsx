import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { LibraryPage } from './LibraryPage';

const item = {
  id: 'c1', type: 'video', title: 'Reportage test', subtitle: 'Chapeau', status: 'published', genreIds: [], tags: [],
  featured: false, coverUrl: '', authorName: 'Rédaction', createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z',
  publishedAt: '2026-01-02T00:00:00Z', details: { videoUrl: '/uploads/a.mp4', durationSeconds: 60, description: 'd' },
};

vi.mock('../api/client', () => ({
  api: {
    listGenres: vi.fn(async () => [{ id: 'g1', name: 'Société', slug: 'societe' }]),
    listContent: vi.fn(async () => ({ items: [item], total: 1, page: 1, pageSize: 9 })),
  },
}));

describe('LibraryPage', () => {
  it('affiche les contenus et le nombre de résultats', async () => {
    render(
      <MemoryRouter initialEntries={['/bibliotheque']}>
        <LibraryPage />
      </MemoryRouter>,
    );
    expect(await screen.findByText('Reportage test')).toBeInTheDocument();
    expect(screen.getByRole('status', { name: '' })).toHaveTextContent('1 résultat');
    expect(screen.getByRole('option', { name: 'Société' })).toBeInTheDocument();
  });
});
