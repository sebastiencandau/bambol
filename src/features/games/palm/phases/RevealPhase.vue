<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import { buzz } from '@/shared/buzz';
import { useTapGuard } from '@/shared/useTapGuard';
import GameScreen from '../../components/GameScreen.vue';
import { listOf, nameIn, scoreOf } from '../../wording';
import { closerOf, drawsAt, revealing } from '../palm';
import SketchCanvas from '../SketchCanvas.vue';
import { decode } from '../sketch';
import type { PhaseEmits, PhaseProps } from './props';

const props = defineProps<PhaseProps>();
const emit = defineEmits<PhaseEmits>();

const name = computed(() => nameIn(props.view));
const sketch = computed(() => props.view.sketch!);
const closer = computed(() => closerOf(sketch.value));
const pending = computed(() => revealing(sketch.value));
const left = computed(() => sketch.value.chain.length - sketch.value.pages.length);
const turner = computed(() => props.view.current === props.me);
const judge = computed(() => closer.value === props.me);
const losers = computed(() => listOf(sketch.value.chain.slice(0, -1).map(name.value)));
const { tap } = useTapGuard();

// Chaque page arrive en même temps sur toute la table : on l'amène sous les yeux.
const story = ref<HTMLElement>();
watch(() => sketch.value.pages.length, async () => {
  await nextTick();
  story.value?.lastElementChild?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  if (!pending.value) buzz([80, 60, 160]);
});
</script>

<template>
  <GameScreen status="Le 6 : téléphone dessiné" :score="scoreOf(view, me)">
    <ol ref="story" class="story">
      <li class="note"><small>{{ name(view.current) }} a écrit</small>« {{ sketch.phrase }} »</li>
      <li v-for="(page, i) in sketch.pages" :key="i" :class="{ note: !drawsAt(i), last: i === sketch.chain.length - 1 }">
        <small>{{ name(sketch.chain[i]!) }} a {{ drawsAt(i) ? 'dessiné' : 'écrit' }}</small>
        <SketchCanvas v-if="drawsAt(i)" :strokes="decode(page)" />
        <template v-else>« {{ page }} »</template>
      </li>
      <li v-if="pending" class="hidden" aria-hidden="true">
        {{ left }} page{{ left > 1 ? 's' : '' }} encore cachée{{ left > 1 ? 's' : '' }}
      </li>
    </ol>

    <template #controls>
      <template v-if="pending">
        <button v-if="turner" class="btn" :disabled="!!move" @click="tap(() => emit('play', 'next'))">
          {{ left === 1 ? 'Dévoiler la phrase finale' : 'Page suivante' }}
        </button>
        <p v-else>{{ name(view.current) }} tourne les pages…</p>
      </template>
      <template v-else-if="judge && !move">
        <p class="ask">Alors, ça ressemble à la phrase de départ ?</p>
        <div class="pair">
          <button class="btn" @click="tap(() => emit('play', 'a'))">Oui, ou presque</button>
          <button class="btn light" @click="tap(() => emit('play', 'b'))">Raté</button>
        </div>
        <p>Oui : {{ name(view.current) }} boit. Raté : {{ losers }}.</p>
      </template>
      <p v-else>{{ name(closer) }} juge…</p>
    </template>
  </GameScreen>
</template>

<style scoped lang="scss">
.story {
  display: grid; gap: 14px; width: min(100%, 340px); margin: 0 auto; padding: 0; list-style: none;
  li { display: grid; gap: 4px; animation: show 0.4s; }
  small { font-weight: 700; }
}
.note { padding: 14px; border-radius: 12px; background: $paper; color: $ink; font: 400 22px/1.15 $font-display; @include long-words; small { font: 700 13px/1 $font-body; } }
.last { background: $tomato; color: $paper; animation: stamp 0.5s; }
.hidden { padding: 18px 14px; border: 3px dashed currentColor; border-radius: 12px; font-weight: 700; text-align: center; opacity: 0.6; }
.ask { font: 400 22px/1.1 $font-display; }
.pair { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
@keyframes show { from { opacity: 0; translate: 0 12px; } }
@keyframes stamp { from { opacity: 0; scale: 1.4; } }
@media (prefers-reduced-motion: reduce) { .story li { animation: none; } }
</style>
