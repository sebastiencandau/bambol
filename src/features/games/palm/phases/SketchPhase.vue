<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { buzz } from '@/shared/buzz';
import CountDown from '../../components/CountDown.vue';
import GameScreen from '../../components/GameScreen.vue';
import { now } from '../../game.service';
import { nameIn, scoreOf } from '../../wording';
import { SKETCH_SECONDS } from '../palm';
import SketchCanvas from '../SketchCanvas.vue';
import { COLORS, decode, encode, ERASER, INK, inkOf, type Stroke } from '../sketch';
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
const color = ref(0);
const NAMES = ['Noir', 'Rouge', 'Bleu', 'Jaune', 'Violet', 'Gomme'];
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
      <SketchCanvas v-model:strokes="strokes" :color="color" editable />
      <div class="palette" role="radiogroup" aria-label="Couleur">
        <button
          v-for="i in COLORS" :key="i" :class="[`c${i - 1}`, { on: color === i - 1 }]" role="radio"
          :aria-checked="color === i - 1" :aria-label="NAMES[i - 1]" @click="color = i - 1"
        ><span v-if="i - 1 === ERASER">⌫</span></button>
      </div>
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
.palette {
  display: flex; justify-content: center; gap: 3px; width: 100%; // six pastilles de 44 px tiennent à 320 px
  button {
    width: 44px; height: 44px; padding: 0; border: 3px solid $ink; border-radius: 50%; color: $ink; font-size: 18px; cursor: pointer;
    transition: translate 0.15s;
    &.on { border-width: 6px; translate: 0 -5px; }
  }
  .c0 { background: $ink; } .c1 { background: $tomato; } .c2 { background: $blue; }
  .c3 { background: $sun; } .c4 { background: $purple; } .c5 { background: $paper; }
}
</style>
