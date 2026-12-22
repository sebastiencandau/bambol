<script setup lang="ts">
import { computed, ref } from 'vue';
import { useTapGuard } from '@/shared/useTapGuard';
import GameScreen from '../../components/GameScreen.vue';
import { listOf, nameIn, scoreOf } from '../../wording';
import { closerOf, PHRASE_LENGTH } from '../palm';
import SketchChain from '../SketchChain.vue';
import { SKETCH } from '../prompts';
import type { PhaseEmits, PhaseProps } from './props';

const props = defineProps<PhaseProps>();
const emit = defineEmits<PhaseEmits>();

const name = computed(() => nameIn(props.view));
const mine = computed(() => props.view.current === props.me);
const sketch = computed(() => props.view.sketch!);
const closer = computed(() => closerOf(sketch.value));
const chain = computed(() => sketch.value.chain.slice(0, -1));
const phrase = ref('');
const idea = () => { phrase.value = SKETCH[Math.floor(Math.random() * SKETCH.length)]!; };
const { tap } = useTapGuard();
</script>

<template>
  <GameScreen :status="`Le 6 : téléphone dessiné`" :score="scoreOf(view, me)">
    <h2>{{ mine ? 'Écris une phrase, en secret' : `${name(view.current)} écrit une phrase…` }}</h2>
    <p>Ensuite, chacun ne voit que la page d'avant : on dessine la phrase, on décrit le dessin, et ainsi de suite.</p>
    <SketchChain :view="view" />
    <p class="stakes">
      Si la phrase de {{ name(closer) }} ressemble à celle de départ, {{ name(view.current) }} boit. Sinon, {{ listOf(chain.map(name)) }} boivent.
    </p>

    <template v-if="mine" #controls>
      <form v-if="!move" @submit.prevent="phrase.trim() && tap(() => emit('play', phrase))">
        <label class="field">Ta phrase<input v-model="phrase" :maxlength="PHRASE_LENGTH" placeholder="Un pingouin qui fait du ski" autocomplete="off" required /></label>
        <div class="pair">
          <button type="button" class="btn light" @click="idea">Une idée ?</button>
          <button class="btn">C'est parti</button>
        </div>
      </form>
    </template>
  </GameScreen>
</template>

<style scoped lang="scss">
.stakes { font-weight: 700; }
form { display: grid; gap: 10px; text-align: left; }
.pair { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
</style>
