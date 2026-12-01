import { formatBytes, formatDuration, fromLocalInputValue, toLocalInputValue } from './format';

describe('formatDuration', () => {
  it.each([
    [0, ''],
    [null, ''],
    [45, '45 s'],
    [125, '2 min 05 s'],
    [3725, '1 h 02 min'],
  ])('%s → %s', (input, expected) => expect(formatDuration(input)).toBe(expected));
});

describe('formatBytes', () => {
  it('choisit la bonne unité', () => {
    expect(formatBytes(512)).toBe('512 o');
    expect(formatBytes(2048)).toBe('2 Ko');
    expect(formatBytes(5 * 1024 * 1024)).toBe('5.0 Mo');
  });
});

describe('datetime-local', () => {
  it('fait l\'aller-retour', () => {
    const iso = '2026-12-05T18:30:00.000Z';
    expect(fromLocalInputValue(toLocalInputValue(iso))).toBe(iso);
    expect(toLocalInputValue('')).toBe('');
    expect(fromLocalInputValue('')).toBe('');
  });
});
