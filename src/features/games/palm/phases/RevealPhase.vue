<script setup lang="ts">
import { computed } from 'vue';
import { useTapGuard } from '@/shared/useTapGuard';
import GameScreen from '../../components/GameScreen.vue';
import { listOf, nameIn, scoreOf } from '../../wording';
import { closerOf, drawsAt } from '../palm';
import SketchCanvas from '../SketchCanvas.vue';
import { decode } from '../sketch';
import type { PhaseEmits, PhaseProps } from './props';

const props = defineProps<PhaseProps>();
const emit = defineEmits<PhaseEmits>();

const name = computed(() => nameIn(props.view));
const sketch = computed(() => props.view.sketch!);
const closer = computed(() => closerOf(sketch.value));
const mine = computed(() => closer.value === props.me);
const losers = computed(() => listOf(sketch.value.chain.slice(0, -1).map(name.value)));
const delay = (i: number) => ({ animationDelay: `${i * 1.2}s` });
const { tap } = useTapGuard();
</script>

<template>
  <GameScreen status="Le 6 : téléphone dessiné" :score="scoreOf(view, me)">
    <ol class="story">
      <li class="note" :style="delay(0)"><small>{{ name(view.current) }} a écrit</small>« {{ sketch.phrase }} »</li>
      <li
        v-for="(page, i) in sketch.pages" :key="i" :style="delay(i + 1)"
        :class="{ note: !drawsAt(i), last: i === sketch.pages.length - 1 }"
      >
        <small>{{ name(sketch.chain[i]!) }} a {{ drawsAt(i) ? 'dessiné' : 'écrit' }}</small>
        <SketchCanvas v-if="drawsAt(i)" :strokes="decode(page)" />
        <template v-else>« {{ page }} »</template>
      </li>
    </ol>

    <template #controls>
      <template v-if="mine && !move">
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
  li { display: grid; gap: 4px; opacity: 0; animation: show 0.4s forwards; }
  small { font-weight: 700; }
}
.note { padding: 14px; border-radius: 12px; background: $paper; color: $ink; font: 400 22px/1.15 $font-display; @include long-words; small { font: 700 13px/1 $font-body; } }
.last { background: $tomato; color: $paper; }
.ask { font: 400 22px/1.1 $font-display; }
.pair { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
@keyframes show { from { opacity: 0; translate: 0 12px; } to { opacity: 1; translate: 0; } }
@media (prefers-reduced-motion: reduce) { .story li { animation-duration: 0s; animation-delay: 0s !important; } }
</style>
