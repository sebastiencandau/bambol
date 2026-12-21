<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { buzz } from '@/shared/buzz';
import CountDown from '../../components/CountDown.vue';
import GameScreen from '../../components/GameScreen.vue';
import { now } from '../../game.service';
import { nameIn, scoreOf } from '../../wording';
import { SKETCH_SECONDS } from '../palm';
import SketchCanvas from '../SketchCanvas.vue';
import { decode, encode, INK, inkOf, type Stroke } from '../sketch';
import type { PhaseEmits, PhaseProps } from './props';

const props = defineProps<PhaseProps>();
const emit = defineEmits<PhaseEmits>();

const name = computed(() => nameIn(props.view));
const sketch = computed(() => props.view.sketch!);
const drawer = computed(() => sketch.value.chain[sketch.value.turn]!);
const mine = computed(() => drawer.value === props.me);
const first = computed(() => sketch.value.turn === 0);
const model = computed(() => decode(props.secret));

const strokes = ref<Stroke[]>([]);
const ink = computed(() => 1 - inkOf(strokes.value) / INK);
const send = () => { if (!props.move) emit('play', encode(strokes.value)); };

// Juste avant la fin, la feuille part telle quelle : personne n'attend un dessin oublié.
let timer: ReturnType<typeof setTimeout>;
onMounted(() => {
  if (!mine.value || !props.view.endsAt) return;
  buzz([60, 40, 60]);
  timer = setTimeout(send, Math.max(0, props.view.endsAt - now() - 500));
});
onUnmounted(() => clearTimeout(timer));
</script>

<template>
  <GameScreen :status="`Dessin ${sketch.turn + 1} sur ${sketch.chain.length}`" :score="scoreOf(view, me)">
    <CountDown v-if="view.endsAt" :ends-at="view.endsAt" :seconds="SKETCH_SECONDS" />

    <template v-if="mine && !move">
      <p v-if="first" class="model">Dessine : <strong>« {{ secret }} »</strong></p>
      <div v-else class="copy">
        <SketchCanvas :strokes="model" class="small" />
        <p class="model">Redessine ça, sans écrire de mot !</p>
      </div>
      <SketchCanvas v-model:strokes="strokes" editable />
    </template>
    <template v-else>
      <h2>{{ mine ? 'Envoyé !' : `${name(drawer)} dessine…` }}</h2>
      <ol class="chain">
        <li v-for="(id, i) in sketch.chain" :key="id" :class="{ done: i < sketch.turn, now: i === sketch.turn }">{{ name(id) }}</li>
        <li>{{ name(sketch.guesser) }} devine</li>
      </ol>
    </template>

    <template v-if="mine && !move" #controls>
      <div class="ink" :class="{ empty: ink <= 0.02 }"><span :style="{ transform: `scaleX(${ink})` }" /></div>
      <div class="pair">
        <button class="btn light" :disabled="!strokes.length" @click="strokes = strokes.slice(0, -1)">Annuler un trait</button>
        <button class="btn" @click="send">J'ai fini</button>
      </div>
    </template>
  </GameScreen>
</template>

<style scoped lang="scss">
.model { margin: 0; font-size: 18px; @include long-words; }
.copy { display: grid; grid-template-columns: 96px 1fr; gap: 12px; align-items: center; text-align: left; }
.chain {
  display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; padding: 0; list-style: none;
  li { padding: 6px 12px; border-radius: 99px; background: $paper; color: $ink; font-weight: 700; opacity: 0.5; @include long-words; }
  .done { opacity: 1; text-decoration: line-through; }
  .now { opacity: 1; background: $tomato; color: $paper; }
}
.ink {
  height: 10px; overflow: hidden; border-radius: 9px; background: color-mix(in srgb, currentColor 20%, transparent);
  span { display: block; height: 100%; background: currentColor; transform-origin: left; }
  &.empty { background: $tomato; }
}
.pair { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
</style>
