# Bambol : contexte pour Claude

Structure du code, données Firebase et commandes : @README.md

## État du projet

_Mis à jour le 21 décembre 2026._

- **En ligne :** https://sebastiencandau.github.io/bambol/
- **Fait :** comptes organisateurs, votes Condorcet par lien unique, module Fête (date, lieu, invités, repas, courses, budget, extras), jeux à plusieurs (la Pyramide, le Purple, le PMU). Le Palmier, avec son téléphone dessiné sur le 6, est derrière le drapeau `palm`.
- **Validé** par Seb sur un cas réel : la fête et son budget. Le PMU essayé à deux téléphones. Les jeux restent à essayer à une vraie tablée.

## Le produit

**Promesse :** organiser une grosse fête soi-même, sans prestataire.

**Pour qui :** des particuliers, des BDE. Gratuit pour une petite fête (invités, jeux, votes), avec des outils plus complets quand elle grossit. Ce n'est pas un outil pour commerciaux : on guide, on ne fait pas un CRM.

**Principes à respecter dans chaque nouvelle fonction :**
- Une fête commence avec un nom. **Tout le reste est facultatif** et se remplit dans n'importe quel ordre : une info manquante est une case vide, jamais un blocage.
- **Une seule fête, du projet flou au bilan.** Pas d'objet « pré-fête » séparé : ce sont les étapes qui avancent (idée, devis, confirmé).
- **Les participants n'ont pas de compte.** Seul l'organisateur en a un.
- L'app dit toujours la prochaine chose utile à faire (`steps.ts`).
- Un chiffre incertain s'affiche en fourchette, et une dépense sans prix est signalée. On n'affiche jamais un faux chiffre précis.

## Travailler avec Seb

- Développeur full-stack (Angular, Symfony). Pas besoin d'expliquer les bases.
- Tout se passe **en français** : réponses, interface, commentaires, commits, PR.
- Réponses courtes, avec des extraits ciblés plutôt que des fichiers entiers.
- Il n'aime pas la sur-ingénierie ni les abstractions « au cas où ». Faire simple, réutiliser l'existant, une seule source de vérité.
- Dire franchement ce qui n'a pas été testé ou ce qui semble être une mauvaise idée.

**Git**
- Jamais de push direct sur `main` : il est publié automatiquement. Une branche et une PR par sujet, que **Seb merge lui-même**.
- Partir d'un `main` à jour. Merge plutôt que rebase.
- Commits conventionnels, courts : `feat: module fête, de l'idée au budget`.
- Dans la PR : ce qui change, et **en gras** toute action à faire dans Firebase, avec son ordre par rapport au merge.

**Le repo est public.** Ne jamais y écrire de données réelles : noms d'invités, date ou montants d'une vraie fête, mot de passe. La config dans `core/firebase.ts` est publique par nature, ce sont les règles qui protègent.

## Coder proprement ici

**Organisation**
- Un module = un dossier dans `features/`, avec ses routes. Ce qui sert à plusieurs modules va dans `shared/`.
- **Calculs dans des fichiers `.ts` purs et testés**, sans Vue ni Firebase : `condorcet.ts`, `budget.ts`, `steps.ts`, `shopping.ts`, `pyramid.ts`, `purple.ts`, `race.ts`, `track.ts`, `palm.ts`, `sketch.ts`. Un composant affiche, il ne calcule pas.
- **Firebase uniquement dans** `*.service.ts`, `account.ts` et `core/`. Jamais d'import `firebase/*` dans un composant.
- Dans une fête, les rubriques utilisent `useParty()` (`context.ts`) : elles lisent `party` et `budget`, et écrivent avec `save({ 'guests/abc/paid': true })`.
- **Jeux :** les règles sont des fonctions pures (`GameRules` dans `common.ts`) qui tournent sur le téléphone de l'hôte (`useHost.ts`). Les joueurs envoient des coups et n'affichent que `viewOf`, sans calculer. Un écran = un fichier dans `phases/`.
- **Ajouter un jeu :** un dossier avec ses règles, ses écrans et son guide, une entrée dans `catalog.ts`, son nom dans `Kind` et dans les règles Firebase. Table, QR code, cartes, hôte et scores sont déjà là.
- **Drapeaux** (`core/flags.ts`) : une nouveauté se déploie cachée, puis s'ouvre à quelques comptes. Un jeu prend `flag` dans `catalog.ts`. Ailleurs, `hasFlag('nom')` d'`account.ts` dans un `v-if`. Dans les règles d'un jeu, `tableFlagged(settings, 'nom')` : les drapeaux de l'hôte sont figés dans la table à sa création. Seb les pose dans la console, `flags/<uid>/<nom>: true`. Quand la fonction sort pour tous, retirer l'entrée et ses tests.
- `useAction()` pour toute action réseau : bouton occupé, message d'échec, alerte si le réseau ne répond pas.

**Style**
- `<script setup lang="ts">`, props et emits typés, pas de store global.
- Noms du code en anglais, textes et commentaires en français.
- Un commentaire dit **pourquoi**, pas ce que fait la ligne.
- Pas de nouvelle dépendance sans vraie raison.

**Interface**
- Ton direct et complice, tutoiement, une pointe d'humour (« Panne de sono »). Les messages d'erreur disent quoi faire.
- Couleurs, polices et mixins : `styles/_tokens.scss`, injectés partout. Pas de couleur en dur (exception : les confettis, en JS).
- Classes communes dans `_ui.scss` (`.card`, `.btn`, `.btn-link`, `.field`, `.lead`, `.error`…) : regarder là avant d'en créer.
- Style : fond jaune, aplats francs, typo Shrikhand pour les titres, objets de fête (fanions, badges, billets, tampon, podium). Ni dégradés décoratifs ni ombres.
- **Mobile d'abord :** rien ne déborde à 320 px, zones d'appui d'au moins 44 px, champs à 16 px minimum.
- Survol avec `@include hover`, jamais `:hover` seul. Textes saisis par l'utilisateur avec `@include long-words`.

## Décisions à ne pas défaire sans raison

| Décision | Pourquoi |
|---|---|
| Deux apps Firebase dans le navigateur (`guest` et `account`) | Se connecter ou se déconnecter ne doit pas changer l'identité qui vote. |
| Bulletin, nom et lien écrits d'un bloc | Deux personnes ne peuvent pas prendre le même nom. |
| Classement visible après avoir voté, ou à la clôture | Vaut aussi pour l'organisateur : personne n'est influencé. |
| Vote non modifiable après création | Changer les choix fausserait les bulletins reçus. |
| Condorcet, puis Schulze en cas de cycle | Le choix qui bat tous les autres gagne toujours. Les égalités restent affichées comme telles. |
| Résultat montré en escalier (duel avec le suivant), jamais en nombre de duels gagnés | Le premier peut gagner moins de duels que le deuxième tout en le battant : un compteur fait croire à une erreur. |
| Fête lisible par son organisateur seul | Surprises, montants et régimes alimentaires sont privés. |
| Les courses du repas remplacent son estimation, seulement quand toute la recette a un prix | Les additionner compterait le repas deux fois. Une recette à moitié chiffrée ferait croire qu'il est moins cher. |
| Prix au kilo, au litre ou à l'unité | Le total suit quand des invités s'ajoutent. |
| Boissons : un verre d'alcool et un de soft par heure et par personne, partagés entre les boissons | Repère le plus cité par les calculateurs de fête. Corrigeable boisson par boisson et invité par invité. |
| L'hôte arbitre les jeux, pas un serveur | Firebase est déjà en temps réel. Un hôte bricoleur pourrait voir les cartes : accepté entre amis. |
| Pyramide : chrono pour viser, jamais pour répondre | Le débat « menteur ou pas » est le cœur du jeu. |
| Pyramide : la cible relance après un verdict, l'hôte retourne les cartes | Un seul joueur fait avancer tout le monde. L'hôte peut toujours passer un absent. |
| Purple : on compte les cartes posées, pas les bonnes réponses | Purple en pose deux, c'est tout son intérêt. |
| Purple : les tours s'égalisent, même quand on choisit le suivant | Personne n'est oublié ni acharné toute la soirée. |
| PMU : la position est une fonction de l'heure, seuls les écarts entre chevaux passent sur le réseau | Chaque téléphone anime seul, sans saccade. |
| PMU : le sprint cache la piste, et les chevaux ne bougent qu'au retour, avec leur score affiché | Essayé avec la course visible pendant les appuis : on ne comprenait pas pourquoi son cheval n'avançait qu'après. Toute nouvelle épreuve doit suivre ce modèle (les haies ont été retirées pour ça). |
| PMU : tout est figé avant la ligne d'arrivée | L'arrivée est identique sur tous les écrans. |
| PMU : moyenne de l'écurie, sans les absents | Un cheval populaire n'est pas avantagé, un téléphone en veille ne pénalise personne. |
| Palmier : les quatre rois restent dans le paquet, quelle que soit sa taille | Sans eux, pas de verre du milieu ni de fin. |
| Palmier : l'app ne compte que les gorgées qu'elle voit (cartes, votes) | Cascade et règles inventées se jouent à table : le score est un repère, pas un arbitre. |
| Palmier, dessin : un dessin tient dans un coup (grille de 90, 2 caractères par point, 4 par trait pour sa couleur et sa taille), l'encre est limitée. La gomme repeint en papier | Pas de stockage à part ni de règle de plus. Ce qu'on voit en dessinant est exactement ce qui part. |
| Palmier, dessin : phrase, dessin, phrase, dessin… toujours un nombre pair de maillons pour finir sur une phrase, 6 au plus (à 4 joueurs, un regarde) | Voulu par Seb, comme le téléphone arabe. Une chaîne trop longue fait décrocher la table. |
| Palmier, dessin : 45 s par dessin, 30 s par phrase, la page part même vide | Un absent ne bloque personne. Une phrase vide devient « … » : Firebase refuse un texte vide dans `gameHands`. |
| Palmier, dessin : la chaîne se dévoile page par page, le piocheur les tourne pour toute la table, et les pages pas encore montrées ne sont pas dans la vue | Voulu par Seb : tout le monde découvre la chaîne ensemble, la phrase finale en dernier. |
| Palmier, dessin : le dernier maillon juge si sa phrase ressemble à celle de départ | Il ne boit dans aucun cas, il n'a pas d'intérêt à tricher. Ressemblant : le piocheur boit. Raté : le reste de la chaîne boit. À deux joueurs, le 6 reste « main au ciel ». |
| Les jeux se jouent sans télé | Tout s'affiche sur chaque téléphone. Ouvrir le lien sans prénom sert à regarder. |
| Table supprimée quand l'hôte quitte les scores, pas dès la fin de la partie | Il doit pouvoir rejouer, et un téléphone en veille recevoir les scores. Si l'onglet a été fermé, la page Jeux nettoie à la visite suivante. |
| Nom du site et retour (`BackLink`) sur toutes les pages, sauf pendant une partie | Un appui à côté ferait sortir, et si c'est l'hôte, toute la table se fige. Le retour mène au menu du dessus, pas à la page précédente : un lien partagé s'ouvre sans historique. |
| L'accueil montre la vraie app (`exampleTiles`, vrai calcul des duels, vraie scène du PMU), pas des captures | Il reste juste quand l'app change. Réservé aux visiteurs : connecté, `/` mène aux fêtes. |
| Drapeaux par compte organisateur, écrits seulement depuis la console | Les participants n'ont pas de compte : c'est l'hôte ou l'organisateur qui ouvre la nouveauté à sa table. Un drapeau illisible cache la fonction, l'app reste celle de tout le monde. |
| URL avec `#` | GitHub Pages ne redirige pas les URL profondes. |
| E-mail vérifié pour créer une fête ou un vote | Évite les comptes irrécupérables et les adresses des autres. |

## Pièges connus

**Firebase**
- **Les règles ne se déploient pas toutes seules.** Modifier `database.rules.json` ne change rien tant que Seb ne l'a pas collé dans la console.
- Tout nouveau champ doit être ajouté aux règles, sinon l'écriture est refusée (`$other: false`).
- `undefined` est refusé : ne pas envoyer la clé, ou envoyer `null` pour effacer.
- Sans réseau, une écriture **n'échoue pas**, elle attend. D'où `useAction()` et le brouillon du vote (`draft.ts`).
- Supprimer des données coupe les écoutes en cours avec une erreur de permission : ce n'est pas forcément une panne (voir `watchBallots`).
- Une écriture refusée ne dit pas pourquoi : retrouver la raison avant d'afficher un message (voir `explainRefusal`).
- Firebase efface les listes vides et les `null` : l'état d'une partie est stocké en JSON dans une chaîne.
- Rien de secret dans `viewOf` (mains, cartes cachées, mensonges) : tout le monde peut lire `games/$id`. Un test le vérifie.
- Changer la forme de l'état d'un jeu fait planter les parties déjà commencées à l'ouverture. Elles se suppriment depuis la liste : ne jamais y lire l'état en détail.
- `onValue` peut répondre immédiatement depuis son cache : mettre `{ immediate: true }` sur les `watch` qui en dépendent.

**Interface**
- Un téléphone resté ouvert pendant une mise en ligne garde l'ancien code : un nouvel écran de jeu lui est inconnu. `GameTable` propose alors de recharger.
- Les champs gardent un fond blanc : leur texte est toujours `$ink`, même sur un écran sombre.
- Pendant un suspense, rien à l'écran ne doit différer entre gagné et perdu, même un texte secondaire.
- Un double appui tombe sur l'écran suivant : `useTapGuard()` ignore les appuis pendant 350 ms.
- Comparer les heures avec `now()` de `game.service.ts`, pas `Date.now()` : les téléphones ne sont pas à la même heure.
- Les minuteurs se figent quand l'écran s'éteint : d'où `useWakeLock()` et la reprise au réveil dans `useHost`.
- Dans `App.vue`, la `key` du `RouterView` utilise l'`id` de la route pour ne pas recharger la fête à chaque rubrique.

**Déploiement**
- L'app s'appelait Bamboche. L'identifiant Firebase `bamboche-1362a` garde l'ancien nom et **ne doit pas être renommé** dans le code : il ne peut pas changer.
- **Page blanche et run « pages build and deployment »** dans Actions : Settings > Pages > Source est repassé sur « Deploy from a branch », qui publie le code source brut. Remettre **GitHub Actions**.
- Erreur `No artifacts named "github-pages"` : raté de GitHub. Relancer avec « Re-run **failed** jobs », jamais « Re-run all jobs » (le site serait envoyé deux fois).

## Avant d'ouvrir une PR

1. `npm test` et `npm run build` passent.
2. Tout nouveau calcul a ses tests, cas limites compris : personne, zéro, indécis, prix manquant.
3. Parcours essayé dans un navigateur, à 320 px et sur grand écran.
4. Si les règles changent : vérifier aussi ce qui doit être **refusé** (anonyme, autre compte, champ inconnu).
5. Fonctionnement sans réseau, au rechargement et dans deux onglets.
6. Ce fichier et le README sont à jour.

Les parcours complets ont été testés avec un Firebase simulé (Playwright, et `targaryen` pour les règles). Ces scripts **ne sont pas dans le repo**.

## Limites connues, acceptées

- Un vote par navigateur : on peut revoter en navigation privée s'il reste un nom libre, ou voter à la place d'un autre.
- Changer de navigateur (Messenger puis Safari, par exemple) fait perdre la reconnaissance du votant.
- On ne peut pas annuler un seul bulletin.
- À deux ou trois votants, on peut deviner les bulletins. L'organisateur du projet Firebase peut les relier aux noms.
- L'e-mail de confirmation est celui de Firebase, peu personnalisable.
- Pyramide : l'hôte ne peut pas être remplacé en cours de partie, et on ne rejoint pas une partie commencée.

## Pistes pour la suite

Rien n'est décidé. Dans l'ordre conseillé :
1. **Qui ramène quoi**, sur les lignes des courses, avec un récap à coller dans un groupe.
2. **Bilan après la fête :** ce qu'il restait, pour ajuster les quantités de la suivante.
3. **Rétroplanning** selon la date, et liste des oublis classiques.
4. **Démarchage :** demandes de devis prêtes à envoyer, comparaison au prix par personne.
5. **Documents :** devis signés, factures.
6. **Paiement :** d'abord un lien de cagnotte, un prestataire intégré seulement si c'est réclamé.
7. **Jeux :** épreuves du Palmier, une PR chacune, sur le modèle du sprint (phrase à trous « limite » pour le 9 avec nos propres phrases, culture pour le 10, agilité et logique pour le 7 et le 8). Nouvelles épreuves du PMU (dopage : boire pour un boost, coup bas : ralentir un autre), rattacher une table à une fête, points et défis. Pour la Pyramide, un plafond de pénalités par carte si un joueur se fait acharner dessus.

Côté style : révélation du podium, affiche du résultat à partager, thème par fête.

Écarté pour l'instant par Seb : le **lien d'invitation** où chacun s'enregistre, trop agressif entre amis. L'organisateur note lui-même les réponses.

**Serveur :** Firebase suffit jusqu'au point 4. Pour les documents, les paiements et les relances automatiques, envisager Symfony et PostgreSQL en gardant le front Vue.

## Tenir ce fichier à jour

À faire **dans la même PR** que le changement :
- fonction livrée, abandonnée ou commencée : « État du projet » et « Pistes » ;
- choix qui pourrait surprendre plus tard : « Décisions », avec sa raison ;
- bug qui a fait perdre du temps : « Pièges connus » ;
- correction de Seb sur la manière de faire : la section concernée, pour ne pas la refaire.

Corriger ou supprimer ce qui est devenu faux plutôt qu'empiler. Ce qui se lit facilement dans le code n'a rien à faire ici. Rester sous 200 lignes.
