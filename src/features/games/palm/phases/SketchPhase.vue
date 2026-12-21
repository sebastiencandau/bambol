<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { buzz } from '@/shared/buzz';
import CountDown from '../../components/CountDown.vue';
import GameScreen from '../../components/GameScreen.vue';
import { now } from '../../game.service';
import { nameIn, scoreOf } from '../../wording';
import { SKETCH_SECONDS } from '../palm';
import SketchCanvas from '../SketchCanvas.vue';
import { cssOf, decode, encode, INK, inkOf, type Pen, rgbOf, SIZES, type Stroke, widthOf } from '../sketch';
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

// Outils : une couleur de la charte, la sienne, ou la gomme. La couleur est lue sur la pastille elle-même.
const tool = ref<number | 'custom' | 'eraser'>(0);
const custom = ref('');
const size = ref(2);
const swatches = ref<HTMLElement[]>([]);
const eraser = ref<HTMLElement>();
const pen = ref<Pen>();
function choose() {
  const source = tool.value === 'eraser' ? eraser.value : tool.value === 'custom' ? undefined : swatches.value[tool.value];
  const css = tool.value === 'custom' ? custom.value : source && getComputedStyle(source).backgroundColor;
  if (css) pen.value = { rgb: rgbOf(css), size: size.value };
}
watch([tool, custom, size], choose, { flush: 'post' });
onMounted(choose);
const NAMES = ['Noir', 'Rouge', 'Bleu', 'Jaune', 'Violet'];
const pick = (event: Event) => { custom.value = (event.target as HTMLInputElement).value; tool.value = 'custom'; };

// « Tout effacer » se rattrape avec « Annuler ».
let cleared: Stroke[] = [];
const clear = () => { cleared = strokes.value; strokes.value = []; };
const undo = () => { strokes.value = strokes.value.length ? strokes.value.slice(0, -1) : cleared; cleared = []; };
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
      <SketchCanvas v-model:strokes="strokes" :pen="pen" />
      <div class="palette" role="radiogroup" aria-label="Couleur">
        <button
          v-for="(label, i) in NAMES" :key="i" ref="swatches" :class="[`c${i}`, { on: tool === i }]" role="radio"
          :aria-checked="tool === i" :aria-label="label" @click="tool = i"
        />
        <label class="mine" :class="{ on: tool === 'custom' }" :style="custom && { background: custom }" title="Ta couleur">
          <span v-if="!custom" aria-hidden="true">🎨</span>
          <input type="color" :value="custom" aria-label="Choisir ta couleur" @input="pick" @click="tool = 'custom'" />
        </label>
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
      <div class="tools">
        <label class="size" :title="`Taille ${size}`">
          <span class="dot"><i :style="{ width: `${widthOf(size) * 3.3}px`, height: `${widthOf(size) * 3.3}px`, background: pen && cssOf(pen.rgb) }" /></span>
          <input v-model.number="size" type="range" min="1" :max="SIZES" aria-label="Taille du crayon" />
        </label>
        <button ref="eraser" class="icon eraser" :class="{ on: tool === 'eraser' }" aria-label="Gomme" title="Gomme" @click="tool = 'eraser'">⌫</button>
        <button class="icon" :disabled="!strokes.length && !cleared.length" aria-label="Annuler" title="Annuler" @click="undo">↶</button>
        <button class="icon" :disabled="!strokes.length" aria-label="Tout effacer" title="Tout effacer" @click="clear">🗑</button>
      </div>
      <div class="ink" :class="{ empty: ink <= 0.02 }"><span :style="{ transform: `scaleX(${ink})` }" /></div>
      <button class="btn" @click="send">J'ai fini</button>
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
  > * {
    display: grid; place-items: center; width: 44px; height: 44px; padding: 0; border: 3px solid $ink; border-radius: 50%;
    color: $ink; font-size: 20px; cursor: pointer; transition: translate 0.15s;
    &.on { border-width: 6px; translate: 0 -5px; }
  }
  .c0 { background: $ink; } .c1 { background: $tomato; } .c2 { background: $blue; }
  .c3 { background: $sun; } .c4 { background: $purple; }
}
.mine { position: relative; overflow: hidden; background: $paper; }
.mine input { position: absolute; inset: 0; opacity: 0; cursor: pointer; }
.tools {
  display: flex; align-items: center; gap: 4px; min-width: 0;
  .icon { flex: none; width: 44px; height: 44px; padding: 0; border: 3px solid $ink; border-radius: 12px; background: $paper; color: $ink; font-size: 20px; cursor: pointer; }
  .icon:disabled { opacity: 0.4; cursor: default; }
  .eraser.on { border-width: 6px; } // le fond reste papier : c'est lui qui donne la couleur de la gomme
}
.size {
  display: flex; flex: 1; align-items: center; gap: 4px; min-width: 0; min-height: 44px;
  input { flex: 1; width: 0; min-width: 0; margin: 0; accent-color: $ink; } // sinon le curseur garde sa largeur par défaut et pousse les boutons
}
.dot { display: grid; flex: none; place-items: center; width: 24px; height: 24px; i { border: 1px solid $ink; border-radius: 50%; } }
</style>
