import { describe, expect, it } from 'vitest';
import { BLANK, cssOf, decode, encode, GRID, INK, inkOf, isSketch, LEVELS, rgbOf, SIZES, type Stroke } from './sketch';

describe('dessin', () => {
  it('se retrouve à l\'identique, coins, couleurs et tailles compris', () => {
    const strokes: Stroke[] = [
      { rgb: [0, 0, 0], size: 1, points: [[0, 0], [GRID - 1, GRID - 1], [57, 56]] },
      { rgb: [LEVELS - 1, 40, 12], size: SIZES, points: [[12, 80]] },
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

  it('ignore ce qui n\'est pas un dessin', () => {
    expect(decode('un chat')).toEqual([]);
    expect(decode(undefined)).toEqual([]);
    expect(isSketch('D' + 'a'.repeat(INK))).toBe(false);
    expect(decode('D####')).toEqual([]); // un trait sans point
  });

  it('remplit l\'encre sans dépasser un coup', () => {
    const full: Stroke[] = [{ rgb: [1, 2, 3], size: 4, points: Array.from({ length: (INK - 5) / 2 }, (_, i) => [i % GRID, 3] as [number, number]) }];
    expect(inkOf(full)).toBeLessThanOrEqual(INK);
    expect(isSketch(encode(full))).toBe(true);
  });

  it('lit les couleurs du CSS et du sélecteur', () => {
    expect(rgbOf('#ffffff')).toEqual([LEVELS - 1, LEVELS - 1, LEVELS - 1]);
    expect(rgbOf('rgb(0, 0, 0)')).toEqual([0, 0, 0]);
    expect(rgbOf('#DD3226')).toEqual(rgbOf('rgb(221, 50, 38)'));
    expect(cssOf(rgbOf('#2b1245'))).toBe('rgb(43 17 69)'); // à une nuance près
    expect(rgbOf('n\'importe quoi')).toEqual([0, 0, 0]);
  });
});
