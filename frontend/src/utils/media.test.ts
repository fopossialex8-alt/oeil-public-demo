import { parseTags, parseVideoSource, paragraphsOf } from './media';

describe('parseVideoSource', () => {
  it('reconnaît YouTube (watch, youtu.be, shorts)', () => {
    const expected = { kind: 'embed', provider: 'YouTube', src: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ' };
    expect(parseVideoSource('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toEqual(expected);
    expect(parseVideoSource('https://youtu.be/dQw4w9WgXcQ')).toEqual(expected);
    expect(parseVideoSource('https://youtube.com/shorts/dQw4w9WgXcQ')).toEqual(expected);
  });
  it('reconnaît Vimeo', () => {
    expect(parseVideoSource('https://vimeo.com/123456')).toEqual({
      kind: 'embed',
      provider: 'Vimeo',
      src: 'https://player.vimeo.com/video/123456',
    });
  });
  it('traite le reste comme un fichier', () => {
    expect(parseVideoSource('/uploads/a.mp4')).toEqual({ kind: 'file', src: '/uploads/a.mp4' });
    expect(parseVideoSource('https://exemple.org/v.webm')).toEqual({ kind: 'file', src: 'https://exemple.org/v.webm' });
  });
});

describe('parseTags', () => {
  it('normalise, dédoublonne et ignore les vides', () => {
    expect(parseTags('Écologie, déchets ; ECOLOGIE,, ')).toEqual(['ecologie', 'dechets']);
  });
});

describe('paragraphsOf', () => {
  it('découpe sur les lignes vides', () => {
    expect(paragraphsOf('A\n\n\nB\n\n')).toEqual(['A', 'B']);
  });
});
