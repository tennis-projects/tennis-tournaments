import { describe, expect, it } from 'vitest';
import { guessKid, kidOf } from './gender';

describe('guessKid', () => {
  it('угадывает по имени', () => {
    expect(guessKid('Анна')).toBe('girl');
    expect(guessKid('Святослав')).toBe('boy');
    expect(guessKid('Никита')).toBe('boy');
    expect(guessKid('Luka')).toBe('boy');
    expect(guessKid('Milica')).toBe('girl');
    expect(guessKid('Marko')).toBe('boy');
  });
  it('ручной выбор важнее', () => {
    expect(kidOf({ firstName: 'Саша', gender: 'f' })).toBe('girl');
    expect(kidOf({ firstName: 'Анна', gender: null })).toBe('girl');
  });
});
