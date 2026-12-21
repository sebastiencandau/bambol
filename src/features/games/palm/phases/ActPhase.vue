<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { buzz } from '@/shared/buzz';
import { useTapGuard } from '@/shared/useTapGuard';
import GameScreen from '../../components/GameScreen.vue';
import PlayerBadges from '../../components/PlayerBadges.vue';
import PlayingCard from '../../components/PlayingCard.vue';
import { nameIn, penalty, scoreOf } from '../../wording';
import { GIVE, kindOf, RULE_LENGTH } from '../palm';
import TableMemo from '../TableMemo.vue';
import { ruleOf } from '../wording';
import type { PhaseEmits, PhaseProps } from './props';

const props = defineProps<PhaseProps>();
const emit = defineEmits<PhaseEmits>();

const name = computed(() => nameIn(props.view));
const mine = computed(() => props.view.current === props.me);
const kind = computed(() => kindOf(props.view.card!));
const rule = computed(() => ruleOf(props.view.card!, props.view.kings, props.view.cup, props.view.settings.unit));
const options = computed(() => props.view.prompt?.split(' ou ') ?? []);

const { tap } = useTapGuard();
const send = (move: string) => tap(() => emit('play', move));

// La carte se retourne d'abord : le temps que tout le monde lève les yeux.
const up = ref(false);
onMounted(() => setTimeout(() => { up.value = true; buzz(40); }, 500));

const others = computed(() => props.view.players.filter(player => player.id !== props.view.current));
const gifts = ref<Record<string, number>>({});
const given = computed(() => Object.values(gifts.value).reduce((sum, count) => sum + count, 0));
const give = (id: string) => { if (given.value < GIVE) gifts.value = { ...gifts.value, [id]: (gifts.value[id] ?? 0) + 1 }; };

const text = ref('');
const waiting = computed(() => `${props.view.done} sur ${props.view.players.length} ont répondu`);
</script>

<template>
  <GameScreen :status="mine ? 'Ta carte' : `Carte de ${name(view.current)}`" :score="scoreOf(view, me)">
    <PlayingCard :card="view.card" :up="up" class="card" />
    <h2>{{ rule.title }}</h2>
    <p v-if="view.prompt && kind === 'never'" class="big">Je n'ai jamais {{ view.prompt }}</p>
    <p v-if="view.prompt && kind === 'either'" class="big">{{ mine ? 'Toi' : name(view.current) }} : {{ view.prompt }} ?</p>
    <p>{{ rule.text }}</p>
    <TableMemo :view="view" />

    <template #controls>
      <template v-if="kind === 'never' && me">
        <div v-if="!move" class="pair">
          <button class="btn" @click="send('a')">Moi, si</button>
          <button class="btn light" @click="send('b')">Jamais</button>
        </div>
        <p>{{ waiting }}</p>
      </template>

      <template v-else-if="kind === 'either' && me">
        <p v-if="!move" class="ask">{{ mine ? 'Ta réponse, en secret' : `Qu'a répondu ${name(view.current)} ?` }}</p>
        <div v-if="!move" class="pair">
          <button v-for="(option, i) in options" :key="option" class="btn" :class="{ light: i }" @click="send(i ? 'b' : 'a')">{{ option }}</button>
        </div>
        <p>{{ waiting }}</p>
      </template>

      <template v-else-if="mine && !move">
        <template v-if="kind === 'give'">
          <p class="ask">Encore {{ penalty(GIVE - given, view.settings.unit) }} à donner</p>
          <PlayerBadges :players="others" :selected="Object.keys(gifts)" :detail="id => (gifts[id] ? `+${gifts[id]}` : '')" @pick="give" />
          <button class="btn" :disabled="given < GIVE" @click="send(Object.entries(gifts).map(gift => gift.join(':')).join(','))">C'est cadeau</button>
        </template>
        <template v-else-if="kind === 'loser'">
          <p class="ask">Qui a perdu ?</p>
          <PlayerBadges :players="view.players" :selected="[]" @pick="send" />
        </template>
        <template v-else-if="kind === 'partner'">
          <p class="ask">Qui boira avec toi ?</p>
          <PlayerBadges :players="others" :selected="[]" @pick="send" />
        </template>
        <form v-else-if="kind === 'rule'" @submit.prevent="text.trim() && send(text)">
          <label class="field">Ta règle<input v-model="text" :maxlength="RULE_LENGTH" placeholder="Interdit de dire « boire »" required /></label>
          <button class="btn">Valider la règle</button>
        </form>
        <button v-else class="btn" @click="send('ok')">C'est fait</button>
      </template>

      <p v-else-if="!['never', 'either'].includes(kind) && !mine">{{ name(view.current) }} {{ kind === 'rule' ? 'invente sa règle…' : kind === 'cascade' || kind === 'drink' || kind === 'king' ? 's\'exécute…' : 'choisit…' }}</p>
    </template>
  </GameScreen>
</template>

<style scoped lang="scss">
.card { --w: clamp(90px, 26vw, 130px); }
.ask { font: 400 22px/1.1 $font-display; }
.pair { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; .btn { min-height: 64px; @include long-words; } }
form { display: grid; gap: 10px; text-align: left; }
</style>
