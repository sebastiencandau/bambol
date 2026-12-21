<script setup lang="ts">
import { computed } from 'vue';
import GameAwards from '../../components/GameAwards.vue';
import GameScreen from '../../components/GameScreen.vue';
import ScoreList from '../../components/ScoreList.vue';
import WinnerTitle from '../../components/WinnerTitle.vue';
import { scoreOf } from '../../wording';
import type { PhaseProps } from './props';

const props = defineProps<PhaseProps>();

const final = computed(() => props.view.final!);
const awards = computed(() => [
  { title: 'A bu le verre du milieu', ids: props.view.cupBy ? [props.view.cupBy] : [] },
  { title: 'Le plus servi', ids: final.value.thirsty },
]);
</script>

<template>
  <GameScreen status="Le palmier est tombé" :score="scoreOf(view, me)">
    <WinnerTitle :players="view.players" :winners="final.winners" :me="me" />
    <p>Le moins de {{ view.settings.unit === 'sip' ? 'gorgées' : 'points' }} l'emporte. Seules les cartes comptées par l'app y sont.</p>
    <ScoreList :players="view.players" :unit="view.settings.unit" :scores="view.total" :me="me" />
    <GameAwards :players="view.players" :awards="awards" :me="me" />
  </GameScreen>
</template>
