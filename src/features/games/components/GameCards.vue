<script setup lang="ts">
import { computed } from 'vue';
import { hasFlag } from '@/features/account/account';
import { GAMES } from '../catalog';
import type { Kind } from '../game.service';

/** Les jeux du catalogue, avec de la place pour un bouton. */
defineSlots<{ default?: (props: { kind: Kind }) => unknown }>();

const games = computed(() => (Object.entries(GAMES) as [Kind, (typeof GAMES)[Kind]][]).filter(([, game]) => hasFlag(game.flag)));
</script>

<template>
  <div class="games">
    <section v-for="[kind, game] in games" :key="kind" class="card" :class="kind">
      <h2>{{ game.title }}</h2>
      <p>{{ game.pitch }}</p>
      <p>De {{ game.players.min }} à {{ game.players.max }} joueurs, chacun sur son téléphone.</p>
      <slot :kind="kind" />
    </section>
  </div>
</template>

<style scoped lang="scss">
.games {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
  gap: 14px;
  margin-top: 20px;
}

.pyramid { background: $tomato; color: $paper; }
.purple { background: $purple; color: $paper; }
.palm { background: $pink; }
.race { background: $blue; color: $paper; }
</style>
