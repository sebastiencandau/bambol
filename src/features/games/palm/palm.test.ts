import { describe, expect, it } from 'vitest';
import { valueOf } from '../cards';
import { actorOf, advance, deal, deckOf, DRINK, type Game, handsOf, LOST, POUR, SKETCH_SECONDS, viewOf } from './palm';
import { BLANK, encode } from './sketch';

const people = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `j${i}`, name: `Joueur ${i}` }));
const start = (n = 3, cards = 52) => ({ ...deal({ cards, unit: 'sip' }, people(n), 0, () => 0) });
/** Partie arrêtée sur la carte voulue, piochée par j0. */
const on = (value: number, over: Partial<Game> = {}, n = 3): Game => {
  const game = start(n);
  const deck = [value, ...game.deck.filter(card => card !== value)];
  return advance({ ...game, deck, ...over }, { j0: 'slot:5' }, 0);
};

describe('paquet', () => {
  it('garde toujours les quatre rois, quelle que soit la taille', () => {
    for (const size of [20, 32, 52]) {
      const deck = deckOf(size);
      expect(deck).toHaveLength(size);
      expect(deck.filter(card => valueOf(card) === 12)).toHaveLength(4);
      expect(new Set(deck).size).toBe(size);
    }
  });

  it('cache l\'ordre des cartes', () => {
    const view = viewOf(start());
    expect('deck' in view).toBe(false);
    expect(view.left).toBe(52);
  });
});

describe('pioche', () => {
  it('prend la place touchée, ou une libre au hasard', () => {
    const game = on(2);
    expect([game.phase, game.taken, game.card]).toEqual(['act', [5], 2]);
    const again = advance({ ...game, phase: 'draw' }, { j0: 'slot:5' }, 0).taken;
    expect(again[0]).toBe(5);
    expect(again[1]).not.toBe(5);
    expect(advance({ ...game, phase: 'draw' }, { j0: 'slot:' }, 0, false, () => 0.99).taken[1]).toBe(51);
  });

  it('passe la main au voisin, et finit quand le cercle est vide', () => {
    const game = on(2);
    const next = advance(game, { j0: 'ok' }, 0);
    expect([next.phase, next.current, next.total.j0]).toEqual(['draw', 'j1', DRINK]);
    const last = on(2, { deck: [2] });
    expect(advance(last, { j0: 'ok' }, 0).phase).toBe('final');
  });
});

describe('cartes', () => {
  it('2 : donne deux gorgées, jamais à soi ni plus que prévu', () => {
    expect(advance(on(1), { j0: 'j1:1,j0:5,j2:9' }, 0).last!.drinks).toEqual({ j1: 1, j2: 1 });
  });

  it('je n\'ai jamais : attend tout le monde, puis ceux qui l\'ont fait boivent', () => {
    const game = on(3);
    expect(game.prompt).toBeTruthy();
    const waiting = advance(game, { j0: 'a', j1: 'b' }, 0);
    expect([waiting.phase, waiting.done]).toEqual(['act', 2]);
    expect(advance(waiting, { j0: 'a', j1: 'b', j2: 'a' }, 0).last).toMatchObject({ drinks: { j0: 1, j2: 1 }, yes: ['j0', 'j2'] });
  });

  it('plutôt : les mauvais parieurs boivent, et un piocheur trop prévisible aussi', () => {
    const game = on(4);
    expect(advance(game, { j0: 'a', j1: 'b', j2: 'a' }, 0).last).toMatchObject({ drinks: { j1: 1 }, answer: 0 });
    expect(advance(game, { j0: 'b', j1: 'b', j2: 'b' }, 0).last!.drinks).toEqual({ j0: 2 });
    expect(advance(game, { j1: 'a', j2: 'a' }, 0, true).last!.drinks).toEqual({}); // sans réponse du piocheur
  });

  it('règle classique : le perdant désigné boit', () => {
    expect(advance(on(6), { j0: 'j2' }, 0).last!.drinks).toEqual({ j2: LOST });
    expect(advance(on(6), { j0: 'inconnu' }, 0).phase).toBe('act');
  });

  it('valet : garde les dernières règles inventées', () => {
    let game = on(10);
    game = advance(game, { j0: `  ${'x'.repeat(300)} ` }, 0);
    expect(game.rules).toEqual([{ by: 'j0', text: 'x'.repeat(120) }]);
    expect(advance(on(10), { j0: '   ' }, 0).phase).toBe('act');
  });

  it('dame : le partenaire boit avec toi, sans boucle infinie', () => {
    let game = advance(on(11), { j0: 'j1' }, 0);
    expect(game.partners).toEqual({ j0: 'j1' });
    game = advance(on(2, { partners: { j0: 'j1', j1: 'j0' } }), { j0: 'ok' }, 0);
    expect(game.last!.drinks).toEqual({ j0: DRINK, j1: DRINK });
    expect(advance(on(11), { j0: 'j0' }, 0).phase).toBe('act');
  });

  it('roi : remplit le verre, le quatrième le boit', () => {
    let game = advance(on(12), { j0: 'ok' }, 0);
    expect([game.kings, game.cup]).toEqual([1, POUR]);
    game = advance(on(12, { kings: 3, cup: 3 * POUR }), { j0: 'ok' }, 0);
    expect([game.kings, game.cup, game.cupBy, game.last!.drinks]).toEqual([4, 0, 'j0', { j0: 4 * POUR }]);
  });

  it('l\'hôte peut passer un absent', () => {
    expect(advance(on(1), {}, 0, true)).toMatchObject({ phase: 'draw', current: 'j1' });
    expect(advance(start(), {}, 0, true).phase).toBe('act');
  });
});

describe('partie complète', () => {
  it('se joue jusqu\'au bout, quels que soient les coups', () => {
    for (let n = 0; n < 200; n++) {
      let game = deal({ cards: 20, unit: 'sip' }, people(2 + (n % 6)), 0);
      for (let i = 0; i < 2000 && game.phase !== 'final'; i++) {
        const moves = Object.fromEntries(game.players.map(({ id }) => [id, ['ok', 'a', 'b', 'j1', 'j0:2', 'Règle'][(i + id.length) % 6]!]));
        game = advance(game, moves, 0, i % 7 === 0);
      }
      expect(game.phase).toBe('final');
      expect(game.taken).toHaveLength(20);
      expect(game.kings).toBe(4);
      expect(viewOf(game).final!.winners.length).toBeGreaterThan(0);
    }
  });
});

describe('téléphone dessiné', () => {
  const T = SKETCH_SECONDS * 1000;
  const drawing = encode([{ rgb: [80, 10, 10], size: 3, points: [[1, 2], [3, 4]] }]);

  it('à deux, le 6 garde sa règle classique', () => {
    const game = on(5, {}, 2);
    expect([game.phase, game.kind, game.sketch]).toEqual(['act', 'loser', undefined]);
    expect(advance(game, { j0: 'j1' }, 0).total.j1).toBe(LOST);
  });

  it('passe la phrase puis les dessins de main en main, en secret', () => {
    let game = on(5, {}, 4);
    expect(game.sketch).toMatchObject({ chain: ['j1', 'j2'], guesser: 'j3' });
    expect(advance(game, { j0: '   ' }, 0)).toBe(game);
    game = advance(game, { j0: 'Un chat qui pilote un avion' }, 0);
    expect([game.phase, game.endsAt, actorOf(game)]).toEqual(['sketch', T, 'j1']);
    expect(handsOf(game)).toEqual({ j1: 'Un chat qui pilote un avion' });
    expect(JSON.stringify(viewOf(game))).not.toContain('avion');

    // Un texte n'est pas un dessin : on attend encore.
    expect(advance(game, { j1: 'avion' }, 10)).toBe(game);
    game = advance(game, { j1: drawing }, 10);
    expect([game.sketch!.turn, game.endsAt, handsOf(game)]).toEqual([1, 10 + T, { j2: drawing }]);
    expect(JSON.stringify(viewOf(game))).not.toContain(drawing);

    // Le temps est écoulé : la feuille part blanche.
    expect(advance(game, {}, 10 + T - 1)).toBe(game);
    game = advance(game, {}, 10 + T);
    expect([game.phase, actorOf(game), handsOf(game)]).toEqual(['guess', 'j3', { j3: BLANK }]);

    game = advance(game, { j3: 'Un oiseau' }, 20);
    const view = viewOf(game);
    expect([view.phase, view.sketch]).toEqual(['reveal', expect.objectContaining({ phrase: 'Un chat qui pilote un avion', drawings: [drawing, BLANK], guess: 'Un oiseau' })]);
    expect(handsOf(game)).toBeUndefined();
    return game;
  });

  const reveal = () => {
    let game = on(5, {}, 4);
    const steps: Record<string, string>[] = [{ j0: 'Une pizza' }, { j1: drawing }, { j2: drawing }, { j3: 'Une pizza' }];
    for (const moves of steps) game = advance(game, moves, 0);
    return game;
  };

  it('trouvé ou presque : le piocheur boit', () => {
    const game = advance(reveal(), { j3: 'a' }, 0);
    expect([game.phase, game.total, game.last?.found, game.sketch]).toEqual(['draw', { j0: LOST, j1: 0, j2: 0, j3: 0 }, true, undefined]);
  });

  it('raté : tous les dessinateurs boivent', () => {
    const game = advance(reveal(), { j3: 'b' }, 0);
    expect([game.total, game.last?.found]).toEqual([{ j0: 0, j1: LOST, j2: LOST, j3: 0 }, false]);
  });

  it('limite la chaîne, et l\'hôte passe les absents', () => {
    let game = on(5, {}, 12);
    expect(game.sketch!.chain).toHaveLength(5);
    expect(game.sketch!.guesser).toBe('j6');
    expect(advance(game, {}, 0, true).phase).toBe('draw'); // pas de phrase : la carte est passée
    game = advance(game, { j0: 'Un requin' }, 0);
    for (let i = 0; i < 5; i++) game = advance(game, {}, 0, true);
    expect(game.sketch!.drawings).toEqual(Array(5).fill(BLANK));
    game = advance(advance(game, {}, 0, true), {}, 0, true);
    expect([game.phase, game.total.j0]).toEqual(['draw', 0]);
  });
});
