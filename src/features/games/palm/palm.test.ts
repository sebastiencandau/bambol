import { describe, expect, it } from 'vitest';
import { valueOf } from '../cards';
import { actorOf, advance, deal, deckOf, DESCRIBE_SECONDS, DRINK, type Game, handsOf, LOST, NOTHING, POUR, SKETCH_SECONDS, viewOf } from './palm';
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
  const S = SKETCH_SECONDS * 1000;
  const D = DESCRIBE_SECONDS * 1000;
  const drawing = encode([{ rgb: [80, 10, 10], size: 3, points: [[1, 2], [3, 4]] }]);

  it('à deux, le 6 garde sa règle classique', () => {
    const game = on(5, {}, 2);
    expect([game.phase, game.kind, game.sketch]).toEqual(['act', 'loser', undefined]);
    expect(advance(game, { j0: 'j1' }, 0).total.j1).toBe(LOST);
  });

  it('finit toujours sur une phrase, et pas plus de six maillons', () => {
    expect([3, 4, 5, 6, 7, 12].map(n => on(5, {}, n).sketch!.chain.length)).toEqual([2, 2, 4, 4, 6, 6]);
    expect(on(5, {}, 5).sketch!.chain).toEqual(['j1', 'j2', 'j3', 'j4']);
  });

  it('alterne dessin et phrase, chacun ne voyant que la page d\'avant', () => {
    let game = on(5, {}, 5);
    expect(advance(game, { j0: '   ' }, 0)).toBe(game);
    game = advance(game, { j0: 'Un chat qui pilote un avion' }, 0);
    expect([game.phase, game.endsAt, actorOf(game), handsOf(game)]).toEqual(['sketch', S, 'j1', { j1: 'Un chat qui pilote un avion' }]);
    expect(JSON.stringify(viewOf(game))).not.toContain('avion');

    expect(advance(game, { j1: 'avion' }, 10)).toBe(game); // un texte n'est pas un dessin
    game = advance(game, { j1: drawing }, 10);
    expect([game.phase, game.endsAt, handsOf(game)]).toEqual(['describe', 10 + D, { j2: drawing }]);
    expect(JSON.stringify(viewOf(game))).not.toContain(drawing);

    // Le temps écoulé : la phrase part vide, le dessin part blanc.
    expect(advance(game, {}, 10 + D - 1)).toBe(game);
    game = advance(game, {}, 10 + D);
    expect([game.phase, handsOf(game)]).toEqual(['sketch', { j3: NOTHING }]);
    game = advance(game, {}, 10 + D + S);
    expect([game.phase, actorOf(game), handsOf(game)]).toEqual(['describe', 'j4', { j4: BLANK }]);

    game = advance(game, { j4: '  Un oiseau  ' }, 20);
    expect([game.phase, actorOf(viewOf(game)), handsOf(game)]).toEqual(['reveal', 'j0', undefined]);
    expect(viewOf(game).sketch).toMatchObject({ phrase: 'Un chat qui pilote un avion', pages: [] });

    // Le piocheur tourne les pages pour toute la table : rien d'autre ne les dévoile.
    expect(advance(game, { j4: 'next' }, 20)).toBe(game);
    expect(advance(game, { j4: 'a' }, 20)).toBe(game); // pas de jugement avant la fin
    game = advance(game, { j0: 'next' }, 20);
    expect(viewOf(game).sketch!.pages).toEqual([drawing]);
    expect(JSON.stringify(viewOf(game))).not.toContain('Un oiseau');
    for (let i = 0; i < 3; i++) game = advance(game, { j0: 'next' }, 20);
    expect(viewOf(game).sketch!.pages).toEqual([drawing, NOTHING, BLANK, 'Un oiseau']);
    expect(actorOf(viewOf(game))).toBe('j4');
  });

  const reveal = () => {
    let game = on(5, {}, 5);
    const steps: Record<string, string>[] = [{ j0: 'Une pizza' }, { j1: drawing }, { j2: 'Un cercle' }, { j3: drawing }, { j4: 'Une pizza' }, ...Array(4).fill({ j0: 'next' })];
    for (const moves of steps) game = advance(game, moves, 0);
    return game;
  };

  it('ressemblant : le piocheur boit', () => {
    const game = advance(reveal(), { j4: 'a' }, 0);
    expect([game.phase, game.total, game.last?.found, game.sketch]).toEqual(['draw', { j0: LOST, j1: 0, j2: 0, j3: 0, j4: 0 }, true, undefined]);
  });

  it('raté : toute la chaîne boit, sauf celui qui conclut et juge', () => {
    expect(advance(reveal(), { j3: 'b' }, 0).phase).toBe('reveal'); // seul le dernier juge
    const game = advance(reveal(), { j4: 'b' }, 0);
    expect([game.total, game.last?.found]).toEqual([{ j0: 0, j1: LOST, j2: LOST, j3: LOST, j4: 0 }, false]);
  });

  it('l\'hôte passe les absents', () => {
    let game = on(5, {}, 3);
    expect(advance(game, {}, 0, true).phase).toBe('draw'); // pas de phrase : la carte est passée
    game = advance(game, { j0: 'Un requin' }, 0);
    for (let i = 0; i < 2; i++) game = advance(game, {}, 0, true);
    expect(game.sketch!.pages).toEqual([BLANK, NOTHING]);
    for (let i = 0; i < 2; i++) game = advance(game, {}, 0, true); // les pages tournent sans le piocheur
    expect([game.phase, game.sketch!.shown]).toEqual(['reveal', 2]);
    game = advance(game, {}, 0, true);
    expect([game.phase, game.total.j0]).toEqual(['draw', 0]);
  });
});
