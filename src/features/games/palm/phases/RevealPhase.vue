<script setup lang="ts">
import { computed } from 'vue';
import { useTapGuard } from '@/shared/useTapGuard';
import GameScreen from '../../components/GameScreen.vue';
import { listOf, nameIn, scoreOf } from '../../wording';
import SketchCanvas from '../SketchCanvas.vue';
import { decode } from '../sketch';
import type { PhaseEmits, PhaseProps } from './props';

const props = defineProps<PhaseProps>();
const emit = defineEmits<PhaseEmits>();

const name = computed(() => nameIn(props.view));
const sketch = computed(() => props.view.sketch!);
const mine = computed(() => sketch.value.guesser === props.me);
const delay = (i: number) => ({ animationDelay: `${i * 1.2}s` });
const { tap } = useTapGuard();
</script>

<template>
  <GameScreen status="Le 6 : téléphone dessiné" :score="scoreOf(view, me)">
    <ol class="story">
      <li class="note" :style="delay(0)"><small>{{ name(view.current) }} a écrit</small>« {{ sketch.phrase }} »</li>
      <li v-for="(drawing, i) in sketch.drawings" :key="i" :style="delay(i + 1)">
        <small>{{ name(sketch.chain[i]!) }} a dessiné</small>
        <SketchCanvas :strokes="decode(drawing)" />
      </li>
      <li class="note guess" :style="delay(sketch.drawings.length + 1)">
        <small>{{ name(sketch.guesser) }} a répondu</small>{{ sketch.guess ? `« ${sketch.guess} »` : 'rien du tout' }}
      </li>
    </ol>

    <template #controls>
      <template v-if="mine && !move">
        <p class="ask">Alors, tu avais bon ?</p>
        <div class="pair">
          <button class="btn" @click="tap(() => emit('play', 'a'))">Bon, ou presque</button>
          <button class="btn light" @click="tap(() => emit('play', 'b'))">Raté</button>
        </div>
        <p>Bon : {{ name(view.current) }} boit. Raté : {{ listOf(sketch.chain.map(name)) }}.</p>
      </template>
      <p v-else>{{ name(sketch.guesser) }} juge sa réponse…</p>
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
.guess { background: $tomato; color: $paper; }
.ask { font: 400 22px/1.1 $font-display; }
.pair { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
@keyframes show { from { opacity: 0; translate: 0 12px; } to { opacity: 1; translate: 0; } }
@media (prefers-reduced-motion: reduce) { .story li { animation-duration: 0s; animation-delay: 0s !important; } }
</style>
