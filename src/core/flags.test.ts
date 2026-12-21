import { describe, expect, it } from 'vitest';
import { type Flag, tableFlagged } from './flags';

const flag: Flag = 'palm';

describe('drapeaux d\'une table', () => {
  it('suivent ceux de l\'hôte à la création', () => {
    expect(tableFlagged({ flags: 'autre,palm' }, flag)).toBe(true);
    expect(tableFlagged({ flags: 'palm-bis' }, flag)).toBe(false);
  });

  it('une table sans drapeaux, ou d\'avant leur arrivée, n\'en a aucun', () => {
    expect(tableFlagged({}, flag)).toBe(false);
    expect(tableFlagged({ flags: 3 }, flag)).toBe(false);
  });
});
