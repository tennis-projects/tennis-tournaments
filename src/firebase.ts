import { initializeApp } from 'firebase/app';
import type { Auth } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore';

const useEmulator = import.meta.env.VITE_USE_EMULATOR === 'true';

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const firebaseConfigured = useEmulator || Boolean(config.apiKey && config.projectId);

const app = initializeApp(
  useEmulator
    ? { apiKey: 'demo-key', projectId: 'demo-tennis', appId: 'demo' }
    : firebaseConfigured
      ? config
      : { apiKey: 'missing', projectId: 'missing', appId: 'missing' },
);
export const db = getFirestore(app);

// Локальная разработка без интернета: `npm run emulators` + VITE_USE_EMULATOR=true
if (useEmulator) connectFirestoreEmulator(db, '127.0.0.1', 8080);

/**
 * Вход админов подгружается отдельно и в фоне: родителям он не нужен,
 * поэтому таблицы и счёт появляются на экране, не дожидаясь этой части.
 */
let authPromise: Promise<{ auth: Auth; mod: typeof import('firebase/auth') }> | null = null;
export function loadAuth() {
  authPromise ??= import('firebase/auth').then((mod) => {
    const auth = mod.getAuth(app);
    if (useEmulator) mod.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    return { auth, mod };
  });
  return authPromise;
}

export async function logout() {
  const { auth, mod } = await loadAuth();
  await mod.signOut(auth);
}
