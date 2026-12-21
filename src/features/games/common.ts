/** Ce que tous les jeux partagent : une partie qui tourne chez l'hôte, et une vue publique pour la table. */
export type Unit = 'sip' | 'point';

export interface Player {
  id: string;
  name: string;
}

/** Coups reçus pour l'écran en cours, par joueur. */
export type Moves = Record<string, string>;

export interface BaseGame {
  step: number; // change à chaque écran : un coup ne vaut que pour l'écran où il a été joué
  phase: string;
  endsAt?: number;
}

export interface BaseView extends BaseGame {
  players: Player[];
}

/** Les règles d'un jeu, sans Vue ni Firebase. Un réglage est toujours un texte ou un nombre. */
export interface GameRules<Game extends BaseGame, Settings> {
  deal(settings: Settings, players: Player[], now: number): Game;
  /** Avance si les coups reçus ou l'heure le permettent, sinon renvoie `game` telle quelle. `force` : l'hôte n'attend plus. */
  advance(game: Game, moves: Moves, now: number, force?: boolean): Game;
  /** Ce que tout le monde peut voir. Rien de caché ne doit y figurer. */
  viewOf(game: Game): BaseView;
  /** Mains à montrer en privé à chaque joueur, seulement pendant les écrans où il peut les voir. */
  handsOf?(game: Game): Record<string, number[] | string> | undefined;
  /** Arrête la partie avant la fin, pour les jeux qui le permettent. */
  end?(game: Game): Game;
}
