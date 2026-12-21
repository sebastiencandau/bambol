/**
 * Un dessin tient dans un coup (2 000 caractères). Chaque trait commence par sa couleur (rouge, vert,
 * bleu) et sa taille, puis chaque point est posé sur une grille. Un nombre s'écrit en un caractère :
 * ce qu'on voit en dessinant est exactement ce qui part.
 */
export type Point = [number, number];
export type Rgb = [number, number, number];
export interface Pen { rgb: Rgb; size: number }
export interface Stroke extends Pen { points: Point[] }

export const GRID = 90; // 90 cases par côté : un trait de 4 px n'y voit pas la différence
export const LEVELS = 90; // nuances par canal de couleur
export const SIZES = 9; // tailles de crayon, de 1 à 9
export const INK = 1999; // place pour un dessin, préfixe compris
const PREFIX = 'D'; // distingue un dessin de la phrase de départ, même blanc
const HEAD = 4; // couleur et taille, au début de chaque trait

// De « # » à « } », sans la barre oblique inverse : rien à échapper dans le JSON.
const toChar = (v: number) => String.fromCharCode(35 + v + (35 + v >= 92 ? 1 : 0));
const fromChar = (c: string) => { const code = c.charCodeAt(0); return code - 35 - (code > 92 ? 1 : 0); };
const within = (v: number, max: number) => Number.isInteger(v) && v >= 0 && v < max;

/** Épaisseur d'un trait, en cases de la grille. */
export const widthOf = (size: number) => size * 0.75;

export const clamp = (v: number) => Math.min(GRID - 1, Math.max(0, Math.round(v)));

/** Une couleur CSS (`#rrggbb` ou `rgb(r, g, b)`) ramenée aux nuances qu'un dessin sait transporter. */
export function rgbOf(css: string): Rgb {
  const hex = /^#([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(css.trim());
  const parts = hex ? hex.slice(1).map(h => parseInt(h, 16)) : (css.match(/\d+(\.\d+)?/g) ?? []).slice(0, 3).map(Number);
  return [0, 1, 2].map(i => Math.round(((parts[i] ?? 0) / 255) * (LEVELS - 1))) as Rgb;
}

export const cssOf = ([r, g, b]: Rgb) => `rgb(${[r, g, b].map(v => Math.round((v / (LEVELS - 1)) * 255)).join(' ')})`;

export const inkOf = (strokes: Stroke[]) =>
  PREFIX.length + strokes.reduce((sum, stroke) => sum + HEAD + stroke.points.length * 2, 0) + Math.max(0, strokes.length - 1);

export const encode = (strokes: Stroke[]) =>
  PREFIX + strokes.filter(stroke => stroke.points.length)
    .map(({ rgb, size, points }) => [...rgb, size - 1].map(toChar).join('') + points.map(([x, y]) => toChar(x) + toChar(y)).join(''))
    .join(' ');

export const isSketch = (text: string) => text.startsWith(PREFIX) && text.length <= INK;

/** Les traits d'un dessin. Un texte qui n'en est pas un donne une page blanche. */
export function decode(text: string | undefined): Stroke[] {
  if (!text || !isSketch(text)) return [];
  return text.slice(PREFIX.length).split(' ').filter(part => part.length > HEAD).map(part => {
    const head = [...part.slice(0, HEAD)].map(fromChar);
    const rgb = (head.slice(0, 3).every(v => within(v, LEVELS)) ? head.slice(0, 3) : [0, 0, 0]) as Rgb;
    const size = within(head[3]!, SIZES) ? head[3]! + 1 : 2;
    const points: Point[] = [];
    for (let i = HEAD; i + 1 < part.length; i += 2) {
      const point: Point = [fromChar(part[i]!), fromChar(part[i + 1]!)];
      if (point.every(v => within(v, GRID))) points.push(point);
    }
    return { rgb, size, points };
  }).filter(stroke => stroke.points.length);
}

export const BLANK = PREFIX;
