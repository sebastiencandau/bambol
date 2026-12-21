/**
 * Fonctions en test, visibles seulement des organisateurs qui ont le drapeau.
 *
 * Activer chez quelqu'un : console Firebase > Realtime Database, `flags/<uid de son compte>/<nom>: true`
 * (l'uid se lit dans Authentication, en face de l'e-mail). Seule la console peut écrire ces drapeaux.
 * Sortir une fonction pour tout le monde : retirer son entrée ici, puis les tests qui la citent.
 */
export const FLAGS = {
  // nom: 'ce que ça cache, en une ligne',
} as const satisfies Record<string, string>;

export type Flag = keyof typeof FLAGS;

/** Les drapeaux d'une table, figés à sa création : les règles tournent chez l'hôte, toute la table suit. */
export const tableFlagged = (settings: { flags?: unknown }, flag: Flag) =>
  typeof settings.flags === 'string' && settings.flags.split(',').includes(flag);
