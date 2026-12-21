<script setup lang="ts">
/** La scène commune à tous les jeux : l'écran du moment, l'envoi des coups et les commandes de l'hôte. */
import { type Component, computed, ref, shallowRef, watch } from 'vue';
import { buzz } from '@/shared/buzz';
import { useAction } from '@/shared/useAction';
import type { BaseView, GameRules } from '../common';
import { sendMove, watchMyHand, watchMyMove } from '../game.service';
import HostPanel from './HostPanel.vue';

export type Tone = 'calm' | 'hit' | 'court' | 'purple';

const props = defineProps<{
  id: string;
  view: BaseView;
  me: string;
  hosting: boolean;
  closed: boolean; // l'hôte a supprimé la table, il ne reste que les scores
  rules: GameRules<any, any>;
  screens: Record<string, Component>;
  tones?: Record<string, Tone>;
  withHand?: boolean; // ma main est lisible pendant cet écran
  main?: string;
  skip?: string;
  canEnd?: boolean;
  lasting?: string; // écran à garder tel quel d'une étape à l'autre, pour ne pas couper une animation
}>();

/** Un téléphone qui n'a pas rejoint la table regarde la partie, sur une télé par exemple. */
const playing = computed(() => props.view.players.some(player => player.id === props.me));

const { message, run } = useAction();
const move = shallowRef<string>();
const tone = ref<Tone>(); // un écran peut changer d'ambiance en cours de route
watch(() => props.view.step, (step, _, onCleanup) => {
  move.value = tone.value = undefined;
  message.value = '';
  if (playing.value) onCleanup(watchMyMove(props.id, step, value => (move.value = value)));
}, { immediate: true });

const secret = shallowRef('');
const hand = computed(() => (secret.value ? secret.value.split(',').map(Number) : []));
watch(() => props.withHand && playing.value, (visible, _, onCleanup) => {
  secret.value = '';
  if (visible) onCleanup(watchMyHand(props.id, value => (secret.value = value)));
}, { immediate: true });

// Un téléphone resté ouvert pendant une mise en ligne ne connaît pas les nouveaux écrans.
const reload = () => location.reload();

async function play(value: string) {
  const { step } = props.view;
  buzz(15);
  const sent = await run(() => sendMove(props.id, step, value), 'Coup non enregistré. Réessaie.');
  if (!sent && props.view.step !== step) message.value = ''; // l'écran a changé entre-temps : trop tard, rien à refaire
}
</script>

<template>
  <div class="table" :class="tone ?? tones?.[view.phase]">
    <div class="backdrop" />
    <div v-if="!screens[view.phase]" class="stale">
      <h2>Bambol a été mis à jour</h2>
      <p>Ton téléphone a encore l'ancienne version du jeu.</p>
      <button class="btn" @click="reload">Recharger la page</button>
    </div>
    <component
      v-else
      :is="screens[view.phase]"
      :key="view.phase === lasting ? lasting : view.step"
      :view="view"
      :me="playing ? me : undefined"
      :move="move"
      :hand="hand"
      :secret="secret"
      :hosting="hosting"
      @play="play"
      @tone="(value: Tone) => (tone = value)"
    />
    <p v-if="message" class="warning" role="alert">{{ message }}</p>
    <p v-if="!hosting && view.phase === 'final'" class="after">
      {{ closed ? 'La table est fermée.' : "L'hôte peut relancer une partie." }} <RouterLink to="/">Découvrir Bambol</RouterLink>
    </p>
    <HostPanel
      v-if="hosting" :id="id" :rules="rules" :step="view.step" :over="view.phase === 'final'"
      :main="main" :skip="skip" :can-end="canEnd"
    />
  </div>
</template>

<style scoped lang="scss">
.table {
  --ground: #{$sun};

  display: flex;
  flex-direction: column;
  gap: 12px;
  width: min(100%, 560px);
  min-height: calc(100svh - 30px);
  margin: 0 auto;

  &.hit { --ground: #{$tomato}; color: $paper; }
  &.court { --ground: #{$ink}; color: $paper; }
  &.purple { --ground: #{$purple}; color: $paper; }
}

.backdrop { position: fixed; inset: 0; z-index: -1; background: var(--ground); transition: background-color 0.25s; }
.after { margin: 0; text-align: center; }
.stale { display: grid; flex: 1; place-content: center; gap: 14px; text-align: center; h2, p { margin: 0; } }
.warning { margin: 0; font-weight: 700; text-align: center; }

// Les boutons restent lisibles sur le fond sombre des accusations.
.court :deep(.btn:not(.light)) { background: $sun; color: $ink; }
</style>
