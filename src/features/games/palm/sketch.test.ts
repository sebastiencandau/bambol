import { describe, expect, it } from 'vitest';
import { BLANK, decode, encode, ERASER, GRID, INK, inkOf, isSketch, type Stroke } from './sketch';

describe('dessin', () => {
  it('se retrouve à l\'identique, coins et couleurs compris', () => {
    const strokes: Stroke[] = [
      { color: 0, points: [[0, 0], [GRID - 1, GRID - 1], [57, 56]] },
      { color: ERASER, points: [[12, 80]] },
    ];
    const text = encode(strokes);
    expect(decode(text)).toEqual(strokes);
    expect(text.length).toBe(inkOf(strokes));
    expect(text).not.toMatch(/["\\]/);
  });

  it('une page blanche reste un dessin', () => {
    expect(encode([])).toBe(BLANK);
    expect(isSketch(BLANK)).toBe(true);
    expect(decode(BLANK)).toEqual([]);
  });

  it('ignore ce qui n\'est pas un dessin, et une couleur inconnue devient noire', () => {
    expect(decode('un chat')).toEqual([]);
    expect(decode(undefined)).toEqual([]);
    expect(isSketch('D' + 'a'.repeat(INK))).toBe(false);
    expect(decode('D}##')).toEqual([{ color: 0, points: [[0, 0]] }]);
  });

  it('remplit l\'encre sans dépasser un coup', () => {
    const full: Stroke[] = [{ color: 2, points: Array.from({ length: (INK - 2) / 2 }, (_, i) => [i % GRID, 3] as [number, number]) }];
    expect(inkOf(full)).toBeLessThanOrEqual(INK);
    expect(isSketch(encode(full))).toBe(true);
  });
});
