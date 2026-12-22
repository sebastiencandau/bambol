<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { buzz } from '@/shared/buzz';
import { useTapGuard } from '@/shared/useTapGuard';
import CountDown from '../../components/CountDown.vue';
import GameScreen from '../../components/GameScreen.vue';
import { now } from '../../game.service';
import { nameIn, scoreOf } from '../../wording';
import { DESCRIBE_SECONDS, PHRASE_LENGTH } from '../palm';
import SketchCanvas from '../SketchCanvas.vue';
import SketchChain from '../SketchChain.vue';
import { decode } from '../sketch';
import type { PhaseEmits, PhaseProps } from './props';

const props = defineProps<PhaseProps>();
const emit = defineEmits<PhaseEmits>();

const name = computed(() => nameIn(props.view));
const sketch = computed(() => props.view.sketch!);
const writer = computed(() => sketch.value.chain[sketch.value.turn]!);
const mine = computed(() => writer.value === props.me);
const last = computed(() => sketch.value.turn === sketch.value.chain.length - 1);
const strokes = computed(() => decode(props.secret));
const phrase = ref('');
const { tap } = useTapGuard();
const send = () => { if (!props.move && phrase.value.trim()) emit('play', phrase.value); };

// Juste avant la fin, ce qui est tapé part tel quel.
let timer: ReturnType<typeof setTimeout>;
onMounted(() => {
  if (!mine.value || !props.view.endsAt) return;
  buzz([60, 40, 60]);
  timer = setTimeout(send, Math.max(0, props.view.endsAt - now() - 500));
});
onUnmounted(() => clearTimeout(timer));
</script>

<template>
  <GameScreen :status="`Page ${sketch.turn + 1} sur ${sketch.chain.length}`" :score="scoreOf(view, me)">
    <CountDown v-if="view.endsAt" :ends-at="view.endsAt" :seconds="DESCRIBE_SECONDS" />
    <template v-if="mine && !move">
      <h2>{{ last ? 'Dernier maillon : qu\'est-ce que c\'est ?' : 'Décris ce dessin en une phrase' }}</h2>
      <SketchCanvas :strokes="strokes" class="seen" />
      <p v-if="secret && !strokes.length">Page blanche… Invente !</p>
      <p v-if="last">Ta phrase sera comparée à celle de départ.</p>
    </template>
    <template v-else>
      <h2>{{ mine ? 'Envoyé !' : `${name(writer)} ${last ? 'conclut' : 'décrit le dessin'}…` }}</h2>
      <SketchChain :view="view" />
    </template>

    <template v-if="mine && !move" #controls>
      <form @submit.prevent="tap(send)">
        <label class="field">Ta phrase<input v-model="phrase" :maxlength="PHRASE_LENGTH" autocomplete="off" required /></label>
        <button class="btn">Valider</button>
      </form>
    </template>
  </GameScreen>
</template>

<style scoped lang="scss">
form { display: grid; gap: 10px; text-align: left; }
.seen { width: min(100%, 100svh - 340px); margin: 0 auto; } // le champ reste visible sans défiler
</style>
