/**
 * Un dessin tient dans un coup (2 000 caractères) : chaque trait commence par sa couleur, puis
 * chaque point est posé sur une grille et s'écrit en deux caractères. Ce qu'on voit en dessinant
 * est exactement ce qui part.
 */
export type Point = [number, number];
export interface Stroke { color: number; points: Point[] }

export const GRID = 90; // 90 cases par côté : un trait de 4 px n'y voit pas la différence
export const INK = 1999; // place pour un dessin, préfixe compris
export const COLORS = 6; // la dernière est la gomme, de la couleur du papier
export const ERASER = COLORS - 1;
const PREFIX = 'D'; // distingue un dessin de la phrase de départ, même blanc

// De « # » à « } », sans la barre oblique inverse : rien à échapper dans le JSON.
const toChar = (v: number) => String.fromCharCode(35 + v + (35 + v >= 92 ? 1 : 0));
const fromChar = (c: string) => { const code = c.charCodeAt(0); return code - 35 - (code > 92 ? 1 : 0); };

export const clamp = (v: number) => Math.min(GRID - 1, Math.max(0, Math.round(v)));

export const inkOf = (strokes: Stroke[]) =>
  PREFIX.length + strokes.reduce((sum, stroke) => sum + 1 + stroke.points.length * 2, 0) + Math.max(0, strokes.length - 1);

export const encode = (strokes: Stroke[]) =>
  PREFIX + strokes.filter(stroke => stroke.points.length)
    .map(({ color, points }) => toChar(color) + points.map(([x, y]) => toChar(x) + toChar(y)).join('')).join(' ');

export const isSketch = (text: string) => text.startsWith(PREFIX) && text.length <= INK;

/** Les traits d'un dessin. Un texte qui n'en est pas un donne une page blanche. */
export function decode(text: string | undefined): Stroke[] {
  if (!text || !isSketch(text)) return [];
  return text.slice(PREFIX.length).split(' ').filter(Boolean).map(part => {
    const color = fromChar(part[0]!);
    const points: Point[] = [];
    for (let i = 1; i + 1 < part.length; i += 2) {
      const point: Point = [fromChar(part[i]!), fromChar(part[i + 1]!)];
      if (point.every(v => v >= 0 && v < GRID)) points.push(point);
    }
    return { color: color >= 0 && color < COLORS ? color : 0, points };
  }).filter(stroke => stroke.points.length);
}

export const BLANK = PREFIX;
