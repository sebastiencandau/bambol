<script setup lang="ts">
import { computed } from 'vue';
import { nameIn } from '../wording';
import { drawsAt, type View } from './palm';

/** Où en est la chaîne : qui a fini, qui joue, ce que font les suivants. */
const props = defineProps<{ view: View }>();
const name = computed(() => nameIn(props.view));
const sketch = computed(() => props.view.sketch!);
const role = (i: number) => (i === sketch.value.chain.length - 1 ? 'conclut' : drawsAt(i) ? 'dessine' : 'décrit');
</script>

<template>
  <ol class="chain">
    <li v-for="(id, i) in sketch.chain" :key="id" :class="{ done: i < sketch.turn, now: i === sketch.turn }">
      {{ name(id) }} <small>{{ role(i) }}</small>
    </li>
  </ol>
</template>

<style scoped lang="scss">
.chain {
  display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; padding: 0; list-style: none;
  li { padding: 6px 12px; border-radius: 99px; background: $paper; color: $ink; font-weight: 700; opacity: 0.5; @include long-words; }
  small { font-weight: 500; }
  .done { opacity: 1; text-decoration: line-through; }
  .now { opacity: 1; background: $tomato; color: $paper; }
}
</style>
