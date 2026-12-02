// 管理者認証の唯一の入口。権限はFirestoreで確認する。
import { browserSessionPersistence, setPersistence, signInWithEmailAndPassword,
  signOut, onAuthStateChanged, sendPasswordResetEmail } from 'firebase/auth';
import { doc, getDocFromServer, collection, getDocsFromServer, onSnapshot } from 'firebase/firestore';
import { auth, db } from '../../utils/firebase.ts';

export const ADMIN_COLLECTION = 'admins'; // Firestore・Rulesと大文字小文字まで一致させる
let session = null;
let stopWatch = null;
const listeners = new Set();
let restoring;
let generation = 0;
export const readAdminSession = () => session?.id === auth.currentUser?.uid ? session : null;
export function subscribeAdminAuth(fn) { listeners.add(fn); return () => listeners.delete(fn); }
function publish(value) {
  session = value;
  for (const fn of listeners) fn();
}
function clearSession() {
  generation++;
  stopWatch?.(); stopWatch = null;
  if (session) publish(null);
}
export async function signOutAdmin() {
  // Firebaseの永続セッションを解除してから画面側へ通知する。
  try { await signOut(auth); }
  finally { clearSession(); }
}
function enabled(snapshot) { return snapshot.exists() && snapshot.data().enabled === true; }
async function verifyAdmin(user) {
  clearSession();
  const attempt = generation;
  const ref = doc(db, ADMIN_COLLECTION, user.uid);
  const snapshot = await getDocFromServer(ref);
  if (!enabled(snapshot)) throw new Error('有効な管理者として登録されていません。');
  if (attempt !== generation || auth.currentUser?.uid !== user.uid) throw new Error('認証状態が変わりました。');
  publish({ role: 'admin', id: user.uid, email: user.email ?? '' });
  // キャッシュから権限を新規付与しない。サーバー側で削除・無効化されたら退出。
  stopWatch = onSnapshot(ref, { includeMetadataChanges: true }, snap => {
    if (attempt !== generation) return;
    if (!snap.metadata.fromCache && !enabled(snap)) void signOutAdmin().catch(console.error);
  }, error => {
    console.error('管理者権限監視:', error.code);
    if (attempt === generation) void signOutAdmin().catch(console.error);
  });
  return readAdminSession();
}
onAuthStateChanged(auth, user => {
  if (session && user?.uid !== session.id) clearSession();
});
export function restoreAdminSession() {
  if (!restoring) restoring = (async () => {
    await auth.authStateReady();
    if (!auth.currentUser) return null;
    if (readAdminSession()) return readAdminSession();
    try { return await verifyAdmin(auth.currentUser); }
    catch (error) {
      console.warn('管理者セッション復元不可:', error.code ?? error.message);
      await signOutAdmin();
      return null;
    }
  })();
  return restoring;
}
export async function signInAdmin(email, password) {
  await setPersistence(auth, browserSessionPersistence);
  const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
  try { return await verifyAdmin(credential.user); }
  catch (error) { await signOutAdmin(); throw error; }
}
export async function resetAdminPassword(email) {
  auth.languageCode = 'ja';
  await sendPasswordResetEmail(auth, email.trim());
}
export async function listAdmins() {
  if (!readAdminSession()) throw new Error('管理者権限が必要です。');
  const snapshot = await getDocsFromServer(collection(db, ADMIN_COLLECTION));
  return snapshot.docs.map(d => ({ id: d.id, email: d.data().email ?? '', enabled: d.data().enabled === true }));
}
export function authErrorMessage(error) {
  switch (error?.code) {
    case 'auth/invalid-credential': case 'auth/wrong-password': case 'auth/user-not-found':
      return 'メールアドレスまたはパスワードが正しくありません。';
    case 'auth/invalid-email': return 'メールアドレスの形式を確認してください。';
    case 'auth/user-disabled': return 'アカウントが無効になっています。';
    case 'auth/operation-not-allowed': return 'Firebaseでメール・パスワード認証を有効にしてください。';
    case 'auth/unauthorized-domain': return 'Firebase Authenticationの承認済みドメインを確認してください。';
    case 'auth/too-many-requests': return '試行回数が多すぎます。時間をおいて再試行してください。';
    case 'auth/network-request-failed': case 'unavailable': return 'Firebaseに接続できません。ネットワークを確認してください。';
    case 'permission-denied': return 'Firestoreのルールまたは管理者ドキュメントのUIDを確認してください。';
    default: return error?.message ?? '処理に失敗しました。';
  }
}
