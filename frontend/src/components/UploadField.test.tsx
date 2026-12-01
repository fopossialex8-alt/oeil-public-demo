import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { UploadField } from './UploadField';

vi.mock('../api/client', () => ({
  uploadMedia: vi.fn(async (_file: File, onProgress: (r: number) => void) => {
    onProgress(1);
    return { url: '/uploads/x.mp4', kind: 'video', mimeType: 'video/mp4', size: 2048, originalName: 'x.mp4' };
  }),
}));

function Harness() {
  const [value, setValue] = useState('');
  return <UploadField label="Vidéo" kind="video" value={value} onChange={setValue} />;
}

describe('UploadField', () => {
  it('remplit le champ avec l\'URL renvoyée par le serveur', async () => {
    render(<Harness />);
    const file = new File(['abc'], 'x.mp4', { type: 'video/mp4' });
    fireEvent.change(screen.getByLabelText('Fichier : Vidéo'), { target: { files: [file] } });
    await waitFor(() => expect(screen.getByLabelText('Vidéo')).toHaveValue('/uploads/x.mp4'));
    expect(screen.getByText(/Envoyé : x\.mp4/)).toBeInTheDocument();
  });

  it('accepte aussi un lien collé', () => {
    render(<Harness />);
    fireEvent.change(screen.getByLabelText('Vidéo'), { target: { value: 'https://youtu.be/abcdefghijk' } });
    expect(screen.getByLabelText('Vidéo')).toHaveValue('https://youtu.be/abcdefghijk');
  });
});
