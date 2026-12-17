import { initializeApp } from 'firebase/app';
import {
  getAuth,
  signInAnonymously,
  signOut,
  type User,
} from 'firebase/auth';
import {
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const DIGEST_NAMESPACE = 'atfal-school-mod-v1:';
const SESSIONS_COLLECTION = 'moderatorSessions';
const CONFIG_COLLECTION = 'moderatorConfig';
const CONFIG_LOCK_ID = 'lock';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId ?? null,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

async function sha256Bytes(input: string): Promise<Uint8Array> {
  if (!window.crypto?.subtle) {
    throw new Error('Требуется защищённое HTTPS-соединение для проверки пароля.');
  }
  const encoded = new TextEncoder().encode(input);
  const hashBuffer = await window.crypto.subtle.digest('SHA-256', encoded);
  return new Uint8Array(hashBuffer);
}

async function computePasswordDigest(password: string): Promise<string> {
  const bytes = await sha256Bytes(`${DIGEST_NAMESPACE}${password}`);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function computeDoubleHashHex(digestHex: string): Promise<string> {
  const bytes = await sha256Bytes(digestHex);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
}

export function generateStrongPassword(length = 20): string {
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const digits = '23456789';
  const symbols = '!@#$%*-_';
  const all = lower + upper + digits + symbols;

  const pick = (pool: string) => {
    const arr = new Uint32Array(1);
    window.crypto.getRandomValues(arr);
    return pool[arr[0] % pool.length];
  };

  const chars: string[] = [pick(lower), pick(upper), pick(digits), pick(symbols)];
  while (chars.length < length) {
    chars.push(pick(all));
  }

  for (let i = chars.length - 1; i > 0; i -= 1) {
    const arr = new Uint32Array(1);
    window.crypto.getRandomValues(arr);
    const j = arr[0] % (i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }

  return chars.join('');
}

export function isStrongModeratorPassword(pw: string): { ok: boolean; message?: string } {
  if (typeof pw !== 'string' || pw.length < 10 || pw.length > 128) {
    return { ok: false, message: 'Пароль должен содержать от 10 до 128 символов.' };
  }
  let classes = 0;
  if (/[a-z]/.test(pw)) classes += 1;
  if (/[A-Z]/.test(pw)) classes += 1;
  if (/[0-9]/.test(pw)) classes += 1;
  if (/[^a-zA-Z0-9\s]/.test(pw)) classes += 1;
  if (classes < 3) {
    return {
      ok: false,
      message: 'Используйте минимум 3 категории символов: заглавные, строчные, цифры и спецсимволы.',
    };
  }
  return { ok: true };
}

let authFlowInProgress = false;

export function isModeratorAuthFlowInProgress(): boolean {
  return authFlowInProgress;
}

export async function isAuthorizedModeratorUser(user: User | null): Promise<boolean> {
  if (!user) return false;
  try {
    const sessionSnap = await getDoc(doc(db, SESSIONS_COLLECTION, user.uid));
    return sessionSnap.exists() && sessionSnap.data()?.active === true;
  } catch {
    return false;
  }
}

export async function signInModeratorWithPassword(password: string): Promise<User> {
  const trimmed = password.trim();
  if (!trimmed) {
    throw new Error('Введите пароль модератора.');
  }

  authFlowInProgress = true;
  try {
    const digest = await computePasswordDigest(trimmed);

    let user: User;
    try {
      if (auth.currentUser) {
        user = auth.currentUser;
      } else {
        const cred = await signInAnonymously(auth);
        user = cred.user;
      }
    } catch (err) {
      console.error('Anonymous sign-in failed:', err);
      const code = (err as { code?: string } | null)?.code || '';
      const raw = err instanceof Error ? err.message : String(err);
      if (
        code === 'auth/admin-restricted-operation' ||
        code === 'auth/operation-not-allowed' ||
        raw.includes('admin-restricted-operation') ||
        raw.includes('operation-not-allowed')
      ) {
        throw new Error(
          'Включите Anonymous-вход в Firebase Console: Authentication → Sign-in method → Anonymous → Enable.',
        );
      }
      if (code === 'auth/unauthorized-domain' || raw.includes('unauthorized-domain')) {
        throw new Error(
          `Домен ${window.location.hostname} не добавлен в Firebase Console → Authentication → Settings → Authorized domains.`,
        );
      }
      if (code === 'auth/network-request-failed' || raw.includes('network-request-failed')) {
        throw new Error('Ошибка сети при обращении к Firebase Authentication.');
      }
      throw new Error(`Не удалось подключиться к Firebase Authentication (${code || 'unknown'}).`);
    }

    try {
      await setDoc(doc(db, SESSIONS_COLLECTION, user.uid), {
        active: true,
        digest,
        createdAt: serverTimestamp(),
      });
      return user;
    } catch (err) {
      console.error('Moderator session verification failed:', err);
      try {
        await signOut(auth);
      } catch {
        // ignore cleanup error
      }
      const code = (err as { code?: string } | null)?.code || '';
      const raw = err instanceof Error ? err.message : String(err);
      if (
        code === 'permission-denied' ||
        raw.includes('permission-denied') ||
        raw.includes('Missing or insufficient permissions')
      ) {
        throw new Error('Неверный пароль модератора.');
      }
      throw new Error(`Ошибка проверки пароля в Firebase (${code || 'unknown'}). Попробуйте снова.`);
    }
  } finally {
    authFlowInProgress = false;
  }
}

export async function changeModeratorPassword(newPassword: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || !(await isAuthorizedModeratorUser(user))) {
    throw new Error('Требуется активная сессия модератора.');
  }

  const trimmed = newPassword.trim();
  const check = isStrongModeratorPassword(trimmed);
  if (!check.ok) {
    throw new Error(check.message || 'Ненадёжный пароль.');
  }

  const digest = await computePasswordDigest(trimmed);
  const doubleHash = await computeDoubleHashHex(digest);

  const lockPath = `${CONFIG_COLLECTION}/${CONFIG_LOCK_ID}`;
  try {
    await setDoc(doc(db, CONFIG_COLLECTION, CONFIG_LOCK_ID), {
      doubleHash,
      updatedAt: serverTimestamp(),
      updatedBy: user.uid,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, lockPath);
  }
}

export async function signOutModerator(): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (uid) {
    try {
      await deleteDoc(doc(db, SESSIONS_COLLECTION, uid));
    } catch {
      // ignore cleanup error
    }
  }
  await signOut(auth);
}
