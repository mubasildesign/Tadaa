/* the only file that talks to Firebase. It loads when someone opens the login box */
import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, signInWithPopup, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail, signOut, deleteUser } from "firebase/auth";
export async function start({ apiKey, projectId }) {
  const a = getAuth(initializeApp({ apiKey, projectId, authDomain: `${projectId}.firebaseapp.com` }));
  a.useDeviceLanguage(); await a.authStateReady();
  return { user: () => a.currentUser, hasPassword: () => a.currentUser.providerData.some(p => p.providerId === "password"), token: () => a.currentUser.getIdToken(), google: () => signInWithPopup(a, new GoogleAuthProvider()),
    signIn: (e, p) => signInWithEmailAndPassword(a, e, p), signUp: (e, p) => createUserWithEmailAndPassword(a, e, p), reset: e => sendPasswordResetEmail(a, e), out: () => signOut(a), remove: () => deleteUser(a.currentUser) };
}
