import type { Tone } from '../../components/GameTable.vue';
import type { View } from '../palm';

/** Ce que reçoit chaque écran. `me` est absent pour ceux qui regardent sans jouer. */
export interface PhaseProps {
  view: View;
  me?: string;
  move?: string;
  secret?: string; // ce que je dois redessiner ou deviner
  hosting: boolean;
}

export interface PhaseEmits {
  play: [move: string];
  tone: [tone: Tone];
}
