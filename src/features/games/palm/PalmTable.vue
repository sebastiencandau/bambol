<script setup lang="ts">
import { computed } from 'vue';
import GameTable, { type Tone } from '../components/GameTable.vue';
import { nameIn } from '../wording';
import { palm, type View } from './palm';
import ActPhase from './phases/ActPhase.vue';
import DrawPhase from './phases/DrawPhase.vue';
import FinalPhase from './phases/FinalPhase.vue';
import { needsTable } from './wording';

const props = defineProps<{ id: string; view: View; me: string; hosting: boolean; closed: boolean }>();

const SCREENS = { draw: DrawPhase, act: ActPhase, final: FinalPhase };
const TONES: Record<string, Tone> = { act: 'court' };

const skip = computed(() => {
  const { phase, current, card } = props.view;
  if (phase === 'act' && card !== undefined && needsTable(card)) return 'Ne plus attendre';
  return current === props.me ? undefined : `Passer ${nameIn(props.view)(current)}`;
});
</script>

<template>
  <GameTable v-bind="props" :rules="palm" :screens="SCREENS" :tones="TONES" :skip="skip" :can-end="view.phase === 'draw'" />
</template>
