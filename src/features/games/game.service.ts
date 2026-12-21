import {
  equalTo, onValue, orderByChild, push, query, ref, remove, serverTimestamp, set, update,
} from 'firebase/database';
import { accountDb, guestDb } from '@/core/firebase';
import { fail, uid } from '@/core/session';
import type { BaseGame, BaseView, GameRules, Moves, Player } from './common';

export type Kind = 'pyramid' | 'purple' | 'race' | 'palm';
export type Settings = Record<string, string | number>;

/** Une table de jeu, ouverte par un organisateur. */
export interface Table {
  id: string;
  owner: string;
  createdAt: number;
  kind: Kind;
  settings: Settings;
  view?: BaseView; // absent tant que la partie n'a pas commencé
}

export const isOver = (table: Table) => table.view?.phase === 'final';

/** Forme en base. `state` est du JSON : Firebase effacerait les listes vides et les `null`. */
interface StoredTable {
  owner: string;
  createdAt: number;
  step: string;
  kind?: Kind;
  settings?: string;
  state?: string;
  // Tables de Pyramide ouvertes avant l'arrivée des autres jeux
  mode?: string;
  unit?: string;
  rows?: number;
}

type Unsubscribe = () => void;

const toTable = (id: string, stored: StoredTable): Table => ({
  id,
  owner: stored.owner,
  createdAt: stored.createdAt,
  kind: stored.kind ?? 'pyramid',
  settings: stored.settings ? JSON.parse(stored.settings) : { mode: stored.mode, unit: stored.unit, rows: stored.rows },
  view: stored.state ? JSON.parse(stored.state) : undefined,
});

// ── Horloge commune ──────────────────────────────────────────────────────────

let offset = 0;
onValue(ref(guestDb, '.info/serverTimeOffset'), snapshot => (offset = snapshot.val() ?? 0));

/** Heure du serveur : le décompte tombe en même temps sur tous les téléphones. */
export const now = () => Date.now() + offset;

// ── Joueurs : identité anonyme ───────────────────────────────────────────────

const watch = <T>(path: string, read: (value: any) => T, next: (value: T) => void): Unsubscribe =>
  onValue(ref(guestDb, path), snapshot => next(read(snapshot.val())), fail);

export const watchTable = (id: string, next: (table: Table | null) => void) =>
  watch(`games/${id}`, value => value && toTable(id, value), next);

export const watchPlayers = (id: string, next: (players: Player[]) => void) =>
  watch(`gamePlayers/${id}`, value => Object.entries((value ?? {}) as Record<string, string>).map(([id, name]) => ({ id, name })), next);

/** Ma main, ou ce que je dois redessiner. N'existe que pendant l'écran où je peux la voir. */
export const watchMyHand = (id: string, next: (hand: string) => void) =>
  watch(`gameHands/${id}/${uid()}`, (value?: string) => value ?? '', next);

/** Mon coup pour cet écran, retrouvé après un rechargement. */
export const watchMyMove = (id: string, step: number, next: (move: string | undefined) => void) =>
  watch(`gameMoves/${id}/${step}/${uid()}`, value => value ?? undefined, next);

export const joinTable = (id: string, name: string) => set(ref(guestDb, `gamePlayers/${id}/${uid()}`), name);
export const leaveTable = (id: string) => remove(ref(guestDb, `gamePlayers/${id}/${uid()}`));
export const sendMove = (id: string, step: number, move: string) => set(ref(guestDb, `gameMoves/${id}/${step}/${uid()}`), move);

// ── Hôte : compte ────────────────────────────────────────────────────────────

export const watchMyTables = (owner: string, next: (tables: Table[]) => void, lost: (error: Error) => void): Unsubscribe =>
  onValue(
    query(ref(accountDb, 'games'), orderByChild('owner'), equalTo(owner)),
    snapshot => next(Object.entries((snapshot.val() ?? {}) as Record<string, StoredTable>)
      .map(([id, value]) => toTable(id, value))
      .sort((a, b) => b.createdAt - a.createdAt)),
    lost,
  );

export async function createTable(owner: string, kind: Kind, settings: Settings) {
  const id = push(ref(accountDb, 'games')).key!;
  await set(ref(accountDb, `games/${id}`), {
    owner, kind, settings: JSON.stringify(settings), step: '0', createdAt: serverTimestamp(),
  });
  return id;
}

export const updateSettings = (id: string, settings: Settings) => set(ref(accountDb, `games/${id}/settings`), JSON.stringify(settings));
export const removePlayer = (id: string, player: string) => remove(ref(accountDb, `gamePlayers/${id}/${player}`));

/** La partie complète, que seul l'hôte peut lire. Elle survit à un rechargement de son téléphone. */
export const watchGame = <Game extends BaseGame>(id: string, next: (game: Game | null) => void, lost: (error: Error) => void): Unsubscribe =>
  onValue(ref(accountDb, `gameSecrets/${id}`), snapshot => next(snapshot.exists() ? JSON.parse(snapshot.val()) : null), lost);

export const watchMoves = (id: string, step: number, next: (moves: Moves) => void, lost: (error: Error) => void): Unsubscribe =>
  onValue(ref(accountDb, `gameMoves/${id}/${step}`), snapshot => next(snapshot.val() ?? {}), lost);

/** Écriture atomique : la partie secrète et ce que voit la table avancent ensemble. */
export const publish = <Game extends BaseGame>(id: string, game: Game, rules: GameRules<Game, any>) => {
  const hands = rules.handsOf?.(game);
  return update(ref(accountDb), {
    [`games/${id}/step`]: String(game.step),
    [`games/${id}/state`]: JSON.stringify(rules.viewOf(game)),
    [`gameSecrets/${id}`]: JSON.stringify(game),
    [`gameHands/${id}`]: hands ? Object.fromEntries(Object.entries(hands).map(([player, hand]) => [player, typeof hand === 'string' ? hand : hand.join(',')])) : null,
  });
};

/** Ramène tout le monde à l'accueil de la table, avec les mêmes joueurs. */
export const resetTable = (id: string) =>
  update(ref(accountDb), {
    [`games/${id}/step`]: '0',
    [`games/${id}/state`]: null,
    [`gameSecrets/${id}`]: null,
    [`gameHands/${id}`]: null,
    [`gameMoves/${id}`]: null,
  });

export const deleteTable = (id: string) =>
  update(ref(accountDb), {
    [`games/${id}`]: null,
    [`gamePlayers/${id}`]: null,
    [`gameSecrets/${id}`]: null,
    [`gameHands/${id}`]: null,
    [`gameMoves/${id}`]: null,
  });
