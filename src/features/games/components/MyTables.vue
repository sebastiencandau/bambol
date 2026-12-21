<script setup lang="ts">
import { onScopeDispose, ref, shallowRef } from 'vue';
import { useRouter } from 'vue-router';
import { flagsOf } from '@/features/account/account';
import TicketList from '@/shared/TicketList.vue';
import { useAction } from '@/shared/useAction';
import { GAMES } from '../catalog';
import { createTable, deleteTable, isOver, type Kind, type Table, watchMyTables } from '../game.service';
import GameCards from './GameCards.vue';

const props = defineProps<{ owner: string }>();

const router = useRouter();
const { busy, message, run } = useAction();
const tables = shallowRef<Table[]>();
const failed = ref(false);

onScopeDispose(watchMyTables(
  props.owner,
  value => {
    tables.value = value.filter(table => !isOver(table));
    // Onglet fermé sur l'écran des scores : la table n'a pas pu être supprimée en partant.
    value.filter(isOver).forEach(table => deleteTable(table.id).catch(console.error));
  },
  error => {
    console.error(error);
    failed.value = true;
  },
));

const day = (time: number) => new Date(time).toLocaleString('fr', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });

const tickets = (list: Table[]) => list.map(table => ({
  id: table.id,
  title: GAMES[table.kind].title,
  detail: `${table.view ? 'En cours' : 'Prête à jouer'}, ouverte ${day(table.createdAt)}`,
  to: { name: 'table', params: { id: table.id } },
}));

const create = (kind: Kind) => run(async () => {
  const flags = flagsOf();
  const id = await createTable(props.owner, kind, flags ? { ...GAMES[kind].defaults, flags } : GAMES[kind].defaults);
  await router.push({ name: 'table', params: { id } });
}, 'Création impossible. Réessaie.');
</script>

<template>
  <h1>Jeux</h1>
  <GameCards v-slot="{ kind }">
    <button class="btn light" :disabled="busy" @click="create(kind)">Ouvrir une table</button>
  </GameCards>
  <p v-if="message" class="error" role="alert">{{ message }}</p>
  <p v-if="failed" class="error" role="alert">Impossible de charger tes tables. Recharge la page.</p>
  <TicketList v-else-if="tables" :tickets="tickets(tables)" :remove="deleteTable" warning="La partie s'arrêtera pour tout le monde." />
</template>
