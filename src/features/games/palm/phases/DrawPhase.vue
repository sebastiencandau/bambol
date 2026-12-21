<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { buzz } from '@/shared/buzz';
import { useTapGuard } from '@/shared/useTapGuard';
import { cardName, valueOf } from '../../cards';
import GameScreen from '../../components/GameScreen.vue';
import { listOf, nameIn, penalty, scoreOf } from '../../wording';
import PalmCircle from '../PalmCircle.vue';
import TableMemo from '../TableMemo.vue';
import { ruleOf } from '../wording';
import type { PhaseEmits, PhaseProps } from './props';

const props = defineProps<PhaseProps>();
const emit = defineEmits<PhaseEmits>();

const name = computed(() => nameIn(props.view));
const mine = computed(() => props.view.current === props.me);
const { tap } = useTapGuard();
const pick = (slot?: number) => tap(() => emit('play', slot === undefined ? 'slot:' : `slot:${slot}`));

/** Ce qui vient de se passer, en une phrase. */
const recap = computed(() => {
  const { last, settings } = props.view;
  if (!last) return '';
  const { title } = ruleOf(last.card, 0, 0, settings.unit, last.kind);
  const who = (id: string) => (id === props.me ? 'toi' : name.value(id));
  const drinks = Object.entries(last.drinks).filter(([, count]) => count);
  const said = last.answer !== undefined && last.prompt ? ` Sa réponse : ${last.prompt.split(' ou ')[last.answer]}.` : '';
  const what = drinks.length ? listOf(drinks.map(([id, count]) => `${who(id)} ${penalty(count, settings.unit)}`)) : 'personne ne boit';
  const verdict = last.found === undefined ? '' : last.found ? ' Trouvé !' : ' Raté !';
  return `${name.value(last.by)} a pioché ${cardName(valueOf(last.card))} (${title.replace(/ !$|…$/, '')}) : ${what}.${said}${verdict}`;
});

onMounted(() => { if (mine.value) buzz([60, 40, 60]); });
</script>

<template>
  <GameScreen :status="`${view.left} carte${view.left > 1 ? 's' : ''} dans le palmier`" :score="scoreOf(view, me)">
    <h2>{{ mine ? 'À toi de piocher' : `Au tour de ${name(view.current)}` }}</h2>
    <PalmCircle :slots="view.slots" :taken="view.taken" :kings="view.kings" :active="mine && !move" @pick="pick" />
    <p v-if="recap" class="recap">{{ recap }}</p>
    <TableMemo :view="view" />

    <template v-if="mine" #controls>
      <p>Touche une carte du cercle, ou laisse le hasard choisir.</p>
      <button class="btn" :disabled="!!move" @click="pick()">Piocher au hasard</button>
    </template>
  </GameScreen>
</template>

<style scoped lang="scss">
.recap { max-width: 440px; font-weight: 600; }
</style>
