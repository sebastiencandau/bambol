<script setup lang="ts">
import { computed } from 'vue';
import type { Settings } from './palm';

const props = defineProps<{ settings: Settings }>();
const unit = computed(() => (props.settings.unit === 'sip' ? 'gorgées' : 'points'));
</script>

<template>
  <ol>
    <li>Les {{ settings.cards }} cartes sont en cercle autour du verre. <strong>À ton tour, pioches-en une</strong> : sa valeur décide de ce qui se passe.</li>
    <li><strong>As</strong> cascade, <strong>2</strong> tu donnes, <strong>3</strong> tu bois, <strong>4</strong> je n'ai jamais, <strong>5</strong> plutôt ceci ou cela.</li>
    <li><strong>6</strong> : téléphone dessiné. Le piocheur écrit une phrase, puis on alterne : un dessin, une phrase qui le décrit, un dessin… Chacun ne voit que la page d'avant. Si la dernière phrase ressemble à la première, le piocheur boit. Sinon, toute la chaîne boit, sauf le dernier.</li>
    <li><strong>7 à 10</strong> : 7 boum, rimes, catégorie, duel de regards. Le piocheur désigne le perdant.</li>
    <li><strong>Valet</strong> : nouvelle règle. <strong>Dame</strong> : un partenaire qui boit avec toi.</li>
    <li>Chaque <strong>roi</strong> remplit le verre du milieu. Le quatrième le boit cul sec.</li>
    <li>L'app compte les {{ unit }} qu'elle voit passer. Le reste, c'est à vous.</li>
  </ol>
</template>
