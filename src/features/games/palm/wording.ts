import { valueOf } from '../cards';
import type { Unit } from '../common';
import { penalty } from '../wording';
import { DRINK, GIVE, type Kind, LOST, POUR } from './palm';

/** Le titre et la règle de chaque carte, pour celui qui pioche. */
export function ruleOf(card: number, kings: number, cup: number, unit: Unit, kind?: Kind) {
  const lost = `Le piocheur désigne le perdant : ${penalty(LOST, unit)}.`;
  switch (valueOf(card)) {
    case 0: return { title: 'Cascade !', text: 'Tout le monde boit en même temps. Le piocheur commence, et chacun s\'arrête seulement quand son voisin s\'arrête.' };
    case 1: return { title: `Tu donnes ${GIVE}`, text: `Distribue ${penalty(GIVE, unit)}, à une ou deux personnes.` };
    case 2: return { title: `Tu bois ${DRINK}`, text: `${penalty(DRINK, unit)} pour le piocheur. Santé !` };
    case 3: return { title: 'Je n\'ai jamais…', text: 'Réponds honnêtement. Ceux qui l\'ont fait boivent une gorgée.' };
    case 4: return { title: 'Plutôt…', text: 'Le piocheur répond en secret. Les autres parient : les mauvais parieurs boivent, mais si tout le monde a deviné, c\'est le piocheur qui boit 2.' };
    case 5: if (kind === 'sketch') return { title: 'Téléphone dessiné', text: 'Une phrase, un dessin, une phrase, un dessin… La dernière ressemble-t-elle à la première ?' };
      return { title: 'Main au ciel', text: `Tout le monde lève la main, le plus vite possible. ${lost}` };
    case 6: return { title: '7 boum', text: `On compte chacun son tour. Un multiple de 7, ou un nombre avec un 7 : on dit « boum ». ${lost}` };
    case 7: return { title: 'Rimes', text: `Le piocheur dit un mot, et chacun son tour trouve une rime. ${lost}` };
    case 8: return { title: 'Catégorie', text: `Le piocheur choisit un thème, et chacun son tour cite un exemple. ${lost}` };
    case 9: return { title: 'Duel de regards', text: `Le piocheur défie quelqu'un les yeux dans les yeux. Le premier qui rit a perdu. ${lost}` };
    case 10: return { title: 'Nouvelle règle', text: 'Le piocheur invente une règle, valable jusqu\'à la fin. Qui l\'oublie boit.' };
    case 11: return { title: 'Partenaire', text: 'Le piocheur choisit un partenaire : chaque fois qu\'il boit, son partenaire boit autant.' };
    default: return kings < 3
      ? { title: `Roi n°${kings + 1}`, text: `Verse ${penalty(POUR, unit)} dans le verre du milieu. Le quatrième roi le boit.` }
      : { title: 'Le dernier roi !', text: `Cul sec : le verre du milieu, soit ${penalty(cup + POUR, unit)}.` };
  }
}

export const needsTable = (kind?: Kind) => kind === 'never' || kind === 'either';
