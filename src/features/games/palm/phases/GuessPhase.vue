<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { buzz } from '@/shared/buzz';
import { useTapGuard } from '@/shared/useTapGuard';
import GameScreen from '../../components/GameScreen.vue';
import { nameIn, scoreOf } from '../../wording';
import { PHRASE_LENGTH } from '../palm';
import SketchCanvas from '../SketchCanvas.vue';
import { decode } from '../sketch';
import type { PhaseEmits, PhaseProps } from './props';

const props = defineProps<PhaseProps>();
const emit = defineEmits<PhaseEmits>();

const name = computed(() => nameIn(props.view));
const guesser = computed(() => props.view.sketch!.guesser);
const mine = computed(() => guesser.value === props.me);
const strokes = computed(() => decode(props.secret));
const guess = ref('');
const { tap } = useTapGuard();
onMounted(() => { if (mine.value) buzz([60, 40, 60]); });
</script>

<template>
  <GameScreen status="Le 6 : téléphone dessiné" :score="scoreOf(view, me)">
    <template v-if="mine && !move">
      <h2>Quelle était la phrase de départ ?</h2>
      <SketchCanvas :strokes="strokes" />
      <p v-if="secret && !strokes.length">Page blanche… Bonne chance.</p>
    </template>
    <h2 v-else>{{ mine ? 'Réponse envoyée' : `${name(guesser)} devine…` }}</h2>

    <template v-if="mine && !move" #controls>
      <form @submit.prevent="guess.trim() && tap(() => emit('play', guess))">
        <label class="field">Ta réponse<input v-model="guess" :maxlength="PHRASE_LENGTH" autocomplete="off" required /></label>
        <button class="btn">Valider</button>
      </form>
    </template>
  </GameScreen>
</template>

<style scoped lang="scss">
form { display: grid; gap: 10px; text-align: left; }
</style>
