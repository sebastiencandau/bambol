import {
  createUserWithEmailAndPassword,
  onIdTokenChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import { onValue, ref } from 'firebase/database';
import { readonly, shallowRef } from 'vue';
import { accountAuth, accountDb } from '@/core/firebase';
import type { Flag } from '@/core/flags';

export interface Account {
  uid: string;
  email: string;
  verified: boolean;
}

const current = shallowRef<Account | null>(); // undefined = pas encore vérifié
const flags = shallowRef<ReadonlySet<string>>(new Set());
let stopFlags = () => {};

accountAuth.languageCode = 'fr'; // langue des e-mails envoyés par Firebase
onIdTokenChanged(accountAuth, user => {
  current.value = user && { uid: user.uid, email: user.email ?? '', verified: user.emailVerified };
  stopFlags();
  flags.value = new Set();
  // Un drapeau illisible ou absent cache la fonction : l'app reste celle de tout le monde.
  if (user) stopFlags = onValue(ref(accountDb, `flags/${user.uid}`), snapshot => {
    const value = (snapshot.val() ?? {}) as Record<string, unknown>;
    flags.value = new Set(Object.keys(value).filter(name => value[name] === true));
  }, () => (flags.value = new Set()));
});

/** Vrai si la fonction est sortie pour tout le monde (pas de drapeau), ou si le compte connecté a le drapeau. */
export const hasFlag = (flag?: Flag) => !flag || flags.value.has(flag);

/** Les drapeaux du compte, à figer dans les réglages d'une table. */
export const flagsOf = () => [...flags.value].sort().join(',');

/** Compte organisateur connecté. Les participants n'en ont pas besoin. */
export const account = readonly(current);

export async function signUp(email: string, password: string) {
  await createUserWithEmailAndPassword(accountAuth, email, password);
  // Le compte existe déjà à ce stade : si l'envoi échoue, l'écran suivant permet de le relancer.
  await sendVerification().catch(console.error);
}

export const sendVerification = () => sendEmailVerification(accountAuth.currentUser!);

/** Relit l'état du compte. Le nouveau jeton fait connaître la vérification aux règles Firebase. */
export async function refreshAccount() {
  const user = accountAuth.currentUser!;
  await user.reload();
  if (user.emailVerified) await user.getIdToken(true);
}

export const signIn = (email: string, password: string) => signInWithEmailAndPassword(accountAuth, email, password);
export const resetPassword = (email: string) => sendPasswordResetEmail(accountAuth, email);
export const signOut = () => firebaseSignOut(accountAuth);

const MESSAGES: Record<string, string> = {
  'auth/email-already-in-use': 'Un compte existe déjà avec cet e-mail. Connecte-toi, ou clique sur « Mot de passe oublié ».',
  'auth/invalid-credential': 'E-mail ou mot de passe incorrect.',
  'auth/user-not-found': 'E-mail ou mot de passe incorrect.',
  'auth/wrong-password': 'E-mail ou mot de passe incorrect.',
  'auth/invalid-email': "Cet e-mail n'est pas valide.",
  'auth/weak-password': 'Mot de passe trop faible. Choisis-en un plus long.',
  'auth/password-does-not-meet-requirements': 'Mot de passe trop faible. Choisis-en un plus long.',
  'auth/too-many-requests': 'Trop de tentatives. Réessaie dans quelques minutes.',
  'auth/network-request-failed': 'Pas de réseau. Vérifie ta connexion et réessaie.',
  'auth/operation-not-allowed': "La connexion par e-mail n'est pas activée dans Firebase.",
};

export const accountError = (error: unknown) =>
  MESSAGES[(error as { code?: string }).code ?? ''] ?? 'Connexion impossible. Réessaie.';
