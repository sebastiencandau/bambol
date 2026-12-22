/**
 * Les règles du Palmier. Aucune dépendance à Vue ni à Firebase.
 *
 * Les cartes sont en cercle autour d'un verre. À son tour, chacun pioche une carte, et sa valeur décide
 * de ce qui se passe. Le dernier roi boit le verre du milieu.
 */
import { newDeck, shuffle, valueOf } from '../cards';
import type { GameRules, Moves, Player, Unit } from '../common';
import { EITHER, NEVER } from './prompts';
import { BLANK, isSketch } from './sketch';

export interface Settings {
  cards: number; // 20, 32 ou 52
  unit: Unit;
}

/** Ce que fait chaque valeur, de l'as au roi. Les épreuves arriveront à la place des règles classiques. */
export type Kind = 'cascade' | 'give' | 'drink' | 'never' | 'either' | 'sketch' | 'loser' | 'rule' | 'partner' | 'king';
export const KINDS: Kind[] = ['cascade', 'give', 'drink', 'never', 'either', 'sketch', 'loser', 'loser', 'loser', 'loser', 'rule', 'partner', 'king'];
export const kindOf = (card: number) => KINDS[valueOf(card)]!;

export const GIVE = 2;
export const DRINK = 3;
export const LOST = 2; // pour qui perd une règle classique
export const POUR = 2; // ce qu'un roi verse dans le verre du milieu

export const SKETCH_SECONDS = 45;
export const DESCRIBE_SECONDS = 30;
export const MAX_LINKS = 6; // 3 dessins, 3 phrases : au-delà, la chaîne traîne et les autres décrochent
export const PHRASE_LENGTH = 60;
export const NOTHING = '…'; // phrase partie vide à la fin du temps : jamais de texte vide, Firebase le refuse

type Phase = 'draw' | 'act' | 'write' | 'sketch' | 'describe' | 'reveal' | 'final';

/**
 * Le téléphone dessiné : une phrase, puis dessin, phrase, dessin, phrase… Chacun ne voit que la page
 * d'avant. La dernière phrase est comparée à celle de départ.
 */
export interface Sketch {
  chain: string[]; // un maillon par page : les pairs dessinent, les impairs décrivent
  turn: number;
  phrase?: string; // secrets jusqu'à la révélation
  pages: string[];
  shown?: number; // pages dévoilées : le piocheur les tourne pour toute la table
}

export const drawsAt = (turn: number) => turn % 2 === 0;
/** Reste-t-il des pages à dévoiler ? Une page par maillon : la vue n'a que celles déjà montrées. */
export const revealing = (sketch: Pick<Sketch, 'chain' | 'shown'>) => (sketch.shown ?? 0) < sketch.chain.length;
export const closerOf = (sketch: Pick<Sketch, 'chain'>) => sketch.chain[sketch.chain.length - 1]!;
type Tally = Record<string, number>;

/** Ce qui vient de se passer, montré au piocheur suivant. */
export interface Outcome {
  card: number;
  kind: Kind;
  by: string;
  drinks: Tally;
  found?: boolean; // téléphone dessiné
  prompt?: string;
  answer?: number; // « plutôt » : la réponse du piocheur
  yes?: string[]; // « je n'ai jamais » : ceux qui l'ont fait
}

export interface Game {
  step: number;
  phase: Phase;
  endsAt?: number;
  settings: Settings;
  players: Player[];
  deck: number[];
  slots: number; // cartes dans le cercle au départ
  taken: number[]; // places déjà piochées
  current: string;
  card?: number;
  kind?: Kind; // celui de la carte, sauf repli (le dessin demande trois joueurs)
  sketch?: Sketch;
  prompt?: string; // « je n'ai jamais » ou « plutôt », selon la carte
  used: { never: number[]; either: number[] };
  done: number; // réponses reçues à l'écran en cours
  kings: number;
  cup: number; // gorgées versées dans le verre du milieu
  rules: { by: string; text: string }[];
  partners: Record<string, string>; // qui boit avec qui : quand la clé boit, la valeur aussi
  last?: Outcome;
  total: Tally;
  cupBy?: string; // qui a bu le verre du milieu
}

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 20;
export const MAX_RULES = 5;
export const RULE_LENGTH = 120;

const zeros = (players: Player[]): Tally => Object.fromEntries(players.map(player => [player.id, 0]));

/** Un paquet de la taille voulue, toujours avec ses quatre rois : sans eux, pas de verre du milieu. */
export function deckOf(cards: number, random = Math.random) {
  const all = newDeck(1, random);
  const kings = all.filter(card => valueOf(card) === 12);
  return shuffle([...kings, ...all.filter(card => valueOf(card) !== 12).slice(0, Math.max(0, cards - 4))], random);
}

export function deal(settings: Settings, players: Player[], _now: number, random = Math.random): Game {
  const deck = deckOf(settings.cards, random);
  return {
    step: 1, phase: 'draw', settings, players, deck, slots: deck.length, taken: [],
    current: players[Math.floor(random() * players.length)]!.id,
    used: { never: [], either: [] }, done: 0, kings: 0, cup: 0, rules: [], partners: {}, total: zeros(players),
  };
}

export function advance(game: Game, moves: Moves, now: number, force = false, random = Math.random): Game {
  const move = moves[game.current];
  if (game.phase === 'draw') {
    if (force) return draw(game, undefined, random);
    if (!move) return game;
    const slot = /^slot:(\d+)$/.exec(move)?.[1];
    return draw(game, slot === undefined ? undefined : Number(slot), random);
  }
  if (game.phase === 'act') return act(game, moves, force);
  if (game.sketch) return play(game, game.sketch, moves, now, force);
  return game;
}

function draw(game: Game, wanted: number | undefined, random: () => number): Game {
  const free = Array.from({ length: game.slots }, (_, i) => i).filter(i => !game.taken.includes(i));
  const slot = wanted !== undefined && free.includes(wanted) ? wanted : free[Math.floor(random() * free.length)]!;
  const [card, ...deck] = game.deck as [number, ...number[]];
  const kind = kindOf(card);
  const next: Game = { ...game, phase: 'act', step: game.step + 1, deck, taken: [...game.taken, slot], card, kind, done: 0, prompt: undefined };
  if (kind === 'sketch') {
    // Il faut au moins un dessin et une phrase pour fermer : à deux, règle classique.
    if (game.players.length < 3) return { ...next, kind: 'loser' };
    const seat = game.players.findIndex(player => player.id === game.current);
    const after = (i: number) => game.players[(seat + 1 + i) % game.players.length]!.id;
    // Toujours un nombre pair de maillons, pour finir sur une phrase. À 4 joueurs, un regarde.
    const links = Math.min(MAX_LINKS, (game.players.length - 1) & ~1);
    const chain = Array.from({ length: links }, (_, i) => after(i));
    return { ...next, phase: 'write', sketch: { chain, turn: 0, pages: [] } };
  }
  if (kind === 'never') return pick(next, 'never', NEVER.length, i => NEVER[i]!, random);
  if (kind === 'either') return pick(next, 'either', EITHER.length, i => EITHER[i]!.join(' ou '), random);
  return next;
}

/** Une question pas encore posée dans la partie, tant qu'il en reste. */
function pick(game: Game, list: 'never' | 'either', size: number, text: (i: number) => string, random: () => number): Game {
  const left = Array.from({ length: size }, (_, i) => i).filter(i => !game.used[list].includes(i));
  const pool = left.length ? left : Array.from({ length: size }, (_, i) => i);
  const index = pool[Math.floor(random() * pool.length)]!;
  return { ...game, prompt: text(index), used: { ...game.used, [list]: [...(left.length ? game.used[list] : []), index] } };
}

const isPlayer = (game: Game, id: string | undefined) => !!id && game.players.some(player => player.id === id);

function act(game: Game, moves: Moves, force: boolean): Game {
  const move = moves[game.current];
  const kind = game.kind!;
  const others = game.players.filter(player => player.id !== game.current).map(player => player.id);

  // Les cartes où tout le monde répond : on attend la table, sauf si l'hôte force.
  if (kind === 'never' || kind === 'either') {
    const answer = (id: string) => (['a', 'b'].includes(moves[id] ?? '') ? moves[id] : undefined);
    const needed = kind === 'never' ? game.players.map(player => player.id) : [game.current, ...others];
    const done = needed.filter(id => answer(id)).length;
    const ready = force || done === needed.length;
    if (!ready) return done === game.done ? game : { ...game, done };
    if (kind === 'never') {
      const yes = needed.filter(id => answer(id) === 'a');
      return finish(game, Object.fromEntries(yes.map(id => [id, 1])), { yes });
    }
    // Sans réponse du piocheur, l'hôte peut quand même passer : personne ne boit.
    if (!answer(game.current)) return finish(game, {});
    const truth = answer(game.current)!;
    const voters = others.filter(id => answer(id));
    const wrong = voters.filter(id => answer(id) !== truth);
    // Tout le monde a deviné : le piocheur est trop prévisible.
    const drinks = voters.length && !wrong.length ? { [game.current]: 2 } : Object.fromEntries(wrong.map(id => [id, 1]));
    return finish(game, drinks, { answer: truth === 'a' ? 0 : 1 });
  }

  const played = move ? choose(game, kind, move) : undefined;
  // L'hôte n'attend plus : un coup absent ou incomplet ne bloque pas la table.
  return played ?? (force ? finish(game, {}) : game);
}

/** Applique le coup du piocheur, ou `undefined` s'il ne veut rien dire. */
function choose(game: Game, kind: Kind, move: string): Game | undefined {
  switch (kind) {
    case 'cascade': return finish(game, {});
    case 'drink': return finish(game, { [game.current]: DRINK });
    case 'give': {
      let left = GIVE;
      const drinks: Tally = {};
      for (const part of move.split(',')) {
        const [id, amount] = part.split(':');
        const count = Math.min(left, Math.floor(Number(amount)));
        if (!isPlayer(game, id) || id === game.current || !(count > 0)) continue;
        drinks[id!] = (drinks[id!] ?? 0) + count;
        left -= count;
      }
      return finish(game, drinks);
    }
    case 'loser': return isPlayer(game, move) ? finish(game, { [move]: LOST }) : undefined;
    case 'rule': {
      const text = move.trim().slice(0, RULE_LENGTH);
      if (!text) return undefined;
      return finish({ ...game, rules: [...game.rules, { by: game.current, text }].slice(-MAX_RULES) }, {});
    }
    case 'partner': {
      if (!isPlayer(game, move) || move === game.current) return undefined;
      return finish({ ...game, partners: { ...game.partners, [game.current]: move } }, {});
    }
    case 'king': {
      const kings = game.kings + 1;
      if (kings < 4) return finish({ ...game, kings, cup: game.cup + POUR }, {});
      return finish({ ...game, kings, cup: 0, cupBy: game.current }, { [game.current]: game.cup + POUR });
    }
    default: return undefined;
  }
}

const text = (move: string | undefined) => move?.trim().slice(0, PHRASE_LENGTH) || undefined;

/** Le téléphone dessiné, écran par écran. L'hôte peut toujours passer un absent. */
function play(game: Game, sketch: Sketch, moves: Moves, now: number, force: boolean): Game {
  const next = (phase: Phase, change: Partial<Sketch>, endsAt?: number): Game =>
    ({ ...game, phase, step: game.step + 1, endsAt, sketch: { ...sketch, ...change } });
  const page = (turn: number) =>
    drawsAt(turn) ? next('sketch', { turn }, now + SKETCH_SECONDS * 1000) : next('describe', { turn }, now + DESCRIBE_SECONDS * 1000);

  if (game.phase === 'write') {
    const phrase = text(moves[game.current]);
    if (phrase) return next('sketch', { phrase, turn: 0 }, now + SKETCH_SECONDS * 1000);
    return force ? finish(game, {}) : game;
  }
  if (game.phase === 'sketch' || game.phase === 'describe') {
    const move = moves[sketch.chain[sketch.turn]!];
    const sent = game.phase === 'sketch' ? (move && isSketch(move) ? move : undefined) : text(move);
    // Le temps écoulé envoie ce qui est sur la feuille, même blanche.
    if (!sent && !force && now < (game.endsAt ?? Infinity)) return game;
    const pages = [...sketch.pages, sent ?? (game.phase === 'sketch' ? BLANK : NOTHING)];
    const turn = sketch.turn + 1;
    if (turn < sketch.chain.length) return { ...page(turn), sketch: { ...sketch, pages, turn } };
    return next('reveal', { pages, turn, shown: 0 });
  }
  if (game.phase === 'reveal' && revealing(sketch)) {
    if (moves[game.current] === 'next' || force) return next('reveal', { shown: (sketch.shown ?? 0) + 1 });
    return game;
  }
  if (game.phase === 'reveal') {
    // Le dernier maillon juge : il ne boit ni dans un cas ni dans l'autre.
    const verdict = moves[closerOf(sketch)];
    if (verdict === 'a') return finish(game, { [game.current]: LOST }, { found: true });
    const chain = sketch.chain.slice(0, -1);
    if (verdict === 'b') return finish(game, Object.fromEntries(chain.map(id => [id, LOST])), { found: false });
    return force ? finish(game, {}) : game;
  }
  return game;
}

/** Celui qu'on attend à cet écran. */
export function actorOf(game: Pick<Game, 'phase' | 'current' | 'sketch'>) {
  const { phase, sketch } = game;
  if (phase === 'sketch' || phase === 'describe') return sketch!.chain[sketch!.turn]!;
  if (phase === 'reveal') return revealing(sketch!) ? game.current : closerOf(sketch!);
  return game.current;
}

/** Ajoute les gorgées, partenaires compris, puis passe au piocheur suivant. */
function finish(game: Game, drinks: Tally, extra: Partial<Outcome> = {}): Game {
  const all: Tally = { ...drinks };
  for (const [id, count] of Object.entries(drinks)) {
    const partner = game.partners[id];
    // Un seul niveau : sinon deux partenaires l'un de l'autre boiraient à l'infini.
    if (partner && partner !== id) all[partner] = (all[partner] ?? 0) + count;
  }
  const total = { ...game.total };
  for (const [id, count] of Object.entries(all)) total[id] = (total[id] ?? 0) + count;
  const last: Outcome = { card: game.card!, kind: game.kind!, by: game.current, drinks: all, ...(game.prompt && { prompt: game.prompt }), ...extra };
  const cleared = { card: undefined, kind: undefined, sketch: undefined, prompt: undefined, endsAt: undefined };
  if (!game.deck.length) return { ...game, ...cleared, total, last, phase: 'final', step: game.step + 1 };

  const seat = game.players.findIndex(player => player.id === game.current);
  const current = game.players[(seat + 1) % game.players.length]!.id;
  return { ...game, ...cleared, total, last, current, phase: 'draw', step: game.step + 1, done: 0 };
}

export const end = (game: Game): Game => ({ ...game, phase: 'final', step: game.step + 1, card: undefined, prompt: undefined });

/** Tout est public, sauf l'ordre des cartes encore dans le cercle et la chaîne du dessin avant sa révélation. */
export interface View extends Omit<Game, 'deck'> {
  left: number;
  final?: { winners: string[]; thirsty: string[] };
}

export function viewOf({ deck, ...game }: Game): View {
  if (game.sketch) {
    // La chaîne se découvre page par page, au même moment pour toute la table.
    const { phrase, pages, ...open } = game.sketch;
    const shown = game.phase === 'reveal' ? { phrase, pages: pages.slice(0, open.shown) } : { pages: [] };
    return { ...game, sketch: { ...open, ...shown }, left: deck.length };
  }
  if (game.phase !== 'final') return { ...game, left: deck.length };
  const ids = game.players.map(player => player.id);
  const least = Math.min(...ids.map(id => game.total[id]!));
  const most = Math.max(...ids.map(id => game.total[id]!));
  return {
    ...game, left: deck.length,
    final: { winners: ids.filter(id => game.total[id] === least), thirsty: most ? ids.filter(id => game.total[id] === most) : [] },
  };
}

/** Chacun ne reçoit que la page d'avant : la phrase à dessiner ou le dessin à décrire. */
export function handsOf({ phase, sketch }: Game) {
  if (!sketch || (phase !== 'sketch' && phase !== 'describe')) return undefined;
  return { [sketch.chain[sketch.turn]!]: sketch.turn ? sketch.pages[sketch.turn - 1]! : sketch.phrase! };
}

export const palm: GameRules<Game, Settings> = { deal, advance, viewOf, handsOf, end };
