# Bambol

Organise une fête de l'idée au budget, fais voter les invités, et joue avec eux.

Contexte, conventions et décisions du projet : [CLAUDE.md](CLAUDE.md).

```sh
npm install
npm run dev     # développement
npm test        # tests des calculs
npm run build   # types + build dans dist/
```

## Structure

```
src/
  core/       Firebase, session anonyme des participants
  shared/     composants réutilisables entre modules
  styles/     tokens, base, boutons et formulaires
  features/   un dossier par module, avec ses propres routes
    home/     accueil des visiteurs
    account/  compte organisateur (e-mail et mot de passe)
    party/    budget.ts, shopping.ts et steps.ts (calculs purs), party.service.ts, une rubrique par case
    games/    catalog.ts (liste des jeux), useHost.ts et game.service.ts (synchro), un dossier par jeu
    vote/     condorcet.ts (calcul pur), poll.service.ts (Firebase), pages et composants
```

Ajouter un module : créer `features/<module>/` avec son `routes.ts`, puis l'ajouter dans `src/router.ts`.

## Firebase

- Authentication : activer **Anonyme** (participants) et **Adresse e-mail/Mot de passe** (organisateurs, e-mail à confirmer avant de créer une fête ou un vote).
- Realtime Database > Règles : coller `database.rules.json` à chaque modification.

Les deux identités coexistent dans le navigateur (`core/firebase.ts`) : un organisateur vote lui aussi anonymement.

```
flags/$uid         fonctions en test ouvertes à ce compte (écrit depuis la console)
parties/$id        la fête : date, invités, pistes, recettes, courses, budget (organisateur seul)
polls/$id          le vote, avec son propriétaire
voted/$id/$index   noms déjà utilisés (public)
votes/$id/$uid     bulletins (lisibles après avoir voté, ou à la clôture)
claims/$id/$uid    lien entre un navigateur et un nom (illisible)

games/$id               la table et ce que tout le monde voit
gamePlayers/$id/$uid    prénoms à table
gameMoves/$id/$step     coups des joueurs (hôte seul)
gameHands/$id/$uid      ma main, ou ce que je dois redessiner ou deviner
gameSecrets/$id         partie complète (hôte seul)
```

## Déploiement

Chaque push sur `main` publie le site (Settings > Pages > Source : **GitHub Actions**).
