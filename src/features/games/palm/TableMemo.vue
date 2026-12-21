<script setup lang="ts">
import { computed } from 'vue';
import { nameIn } from '../wording';
import type { View } from './palm';

/** Ce qui reste en vigueur : règles inventées et partenaires. */
const props = defineProps<{ view: View }>();
const name = computed(() => nameIn(props.view));
const partners = computed(() => Object.entries(props.view.partners));
</script>

<template>
  <div v-if="view.rules.length || partners.length" class="memo">
    <ul v-if="view.rules.length">
      <li v-for="(rule, i) in view.rules" :key="i"><strong>Règle de {{ name(rule.by) }}</strong> {{ rule.text }}</li>
    </ul>
    <p v-for="[who, partner] in partners" :key="who">{{ name(partner) }} boit avec {{ name(who) }}</p>
  </div>
</template>

<style scoped lang="scss">
.memo { display: grid; gap: 6px; width: 100%; padding: 12px 14px; border-radius: 12px; background: $paper; color: $ink; font-size: 15px; text-align: left; }
ul { display: grid; gap: 4px; margin: 0; padding: 0; list-style: none; }
li, p { margin: 0; @include long-words; }
strong { display: block; font-size: 13px; }
</style>
