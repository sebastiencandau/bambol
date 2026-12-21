import { describe, expect, it } from 'vitest';
import { type Flag, tableFlagged } from './flags';

// Aucun drapeau n'existe en permanence : on teste avec un nom quelconque.
const flag = 'essai' as Flag;

describe('drapeaux d\'une table', () => {
  it('suivent ceux de l\'hôte à la création', () => {
    expect(tableFlagged({ flags: 'autre,essai' }, flag)).toBe(true);
    expect(tableFlagged({ flags: 'essai-bis' }, flag)).toBe(false);
  });

  it('une table sans drapeaux, ou d\'avant leur arrivée, n\'en a aucun', () => {
    expect(tableFlagged({}, flag)).toBe(false);
    expect(tableFlagged({ flags: 3 }, flag)).toBe(false);
  });
});
