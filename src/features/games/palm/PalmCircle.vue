<script setup lang="ts">
import { computed } from 'vue';
import PlayingCard from '../components/PlayingCard.vue';

/** Les cartes en cercle autour du verre, comme les feuilles d'un palmier. */
const props = defineProps<{ slots: number; taken: number[]; kings: number; active: boolean }>();
defineEmits<{ pick: [slot: number] }>();

const cards = computed(() => Array.from({ length: props.slots }, (_, i) => ({ i, angle: (i / props.slots) * 360 }))
  .filter(card => !props.taken.includes(card.i)));
</script>

<template>
  <div class="palm" :style="{ '--w': slots > 32 ? '24px' : '30px' }">
    <button
      v-for="card in cards" :key="card.i" class="leaf" :disabled="!active"
      :style="{ transform: `rotate(${card.angle}deg) translateY(calc(var(--r) * -1))` }"
      :aria-label="`Piocher la carte ${card.i + 1}`" @click="$emit('pick', card.i)"
    >
      <PlayingCard />
    </button>
    <div class="cup" :aria-label="`${kings} roi${kings > 1 ? 's' : ''} sur 4`">
      <span class="liquid" :style="{ height: `${kings * 25}%` }" />
      <span class="crowns">{{ '♛'.repeat(kings) }}<i>{{ '♛'.repeat(4 - kings) }}</i></span>
    </div>
  </div>
</template>

<style scoped lang="scss">
.palm {
  --r: min(38vw, 150px);

  position: relative;
  display: grid;
  place-items: center;
  width: calc(var(--r) * 2 + 60px);
  aspect-ratio: 1;
  max-width: 100%;
}

.leaf {
  position: absolute;
  padding: 0;
  border: 0;
  background: none;
  transform-origin: center;
  transition: transform 0.3s;
  cursor: pointer;

  &:disabled { cursor: default; }
  &:not(:disabled) { @include hover { filter: brightness(1.15); } }
}

.cup {
  position: relative;
  display: grid;
  place-items: center;
  width: 86px;
  height: 104px;
  overflow: hidden;
  border: 4px solid $ink;
  border-top-width: 0;
  border-radius: 0 0 28px 28px;
  background: rgba($paper, 0.6);
}

.liquid { position: absolute; inset: auto 0 0; background: $tomato; transition: height 0.6s; }
.crowns { position: relative; font-size: 18px; letter-spacing: 1px; i { opacity: 0.3; font-style: normal; } }
</style>
