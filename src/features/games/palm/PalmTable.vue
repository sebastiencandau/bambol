<script setup lang="ts">
import { computed } from 'vue';
import GameTable, { type Tone } from '../components/GameTable.vue';
import { nameIn } from '../wording';
import { actorOf, palm, type View } from './palm';
import ActPhase from './phases/ActPhase.vue';
import DescribePhase from './phases/DescribePhase.vue';
import DrawPhase from './phases/DrawPhase.vue';
import FinalPhase from './phases/FinalPhase.vue';
import RevealPhase from './phases/RevealPhase.vue';
import SketchPhase from './phases/SketchPhase.vue';
import WritePhase from './phases/WritePhase.vue';
import { needsTable } from './wording';

const props = defineProps<{ id: string; view: View; me: string; hosting: boolean; closed: boolean }>();

const SCREENS = { draw: DrawPhase, act: ActPhase, write: WritePhase, sketch: SketchPhase, describe: DescribePhase, reveal: RevealPhase, final: FinalPhase };
const TONES: Record<string, Tone> = { act: 'court', write: 'court', describe: 'court' };

const skip = computed(() => {
  const { phase, kind } = props.view;
  if (phase === 'act' && needsTable(kind)) return 'Ne plus attendre';
  const actor = actorOf(props.view);
  return actor === props.me ? undefined : `Passer ${nameIn(props.view)(actor)}`;
});
</script>

<template>
  <GameTable v-bind="props" :rules="palm" :screens="SCREENS" :tones="TONES" :skip="skip" :can-end="view.phase === 'draw'" lasting="reveal" :with-hand="['sketch', 'describe'].includes(view.phase)" />
</template>
