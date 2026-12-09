// 管理者認証の唯一の入口。権限はFirestoreで確認する。
import { initializeApp, deleteApp } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js';
import { initializeAuth, inMemoryPersistence, createUserWithEmailAndPassword, browserSessionPersistence, setPersistence, signInWithEmailAndPassword,
  signOut, onAuthStateChanged, sendPasswordResetEmail } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import { doc, getDocFromServer, collection, getDocsFromServer, onSnapshot, getFirestore, setDoc, runTransaction, serverTimestamp } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';
import { auth, db } from '../../utils/firebase.js';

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
async function readAllAdmins() {
  if (!readAdminSession()) throw new Error('管理者権限が必要です。');
  const snapshot = await getDocsFromServer(collection(db, ADMIN_COLLECTION));
  return snapshot.docs.map(d => ({ id: d.id, email: d.data().email ?? '', enabled: d.data().enabled === true, protected: d.data().protected === true }));
}
export async function listAdmins() {
  return (await readAllAdmins()).filter(admin => admin.enabled);
}
export function authErrorMessage(error) {
  switch (error?.code) {
    case 'auth/invalid-credential': case 'auth/wrong-password': case 'auth/user-not-found':
      return 'メールアドレスまたはパスワードが正しくありません。';
    case 'auth/email-already-in-use': return 'Authenticationに登録済みですが、対応する管理者情報が見つかりません。Firebase ConsoleでUIDを確認し、admins/{UID} を復元してください。';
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

// 新規ユーザー作成・削除対象の本人確認は、主セッションと分離する。
let secondarySerial = 0;
async function withSecondaryAuth(operation) {
  const app = initializeApp(auth.app.options, `admin-operation-${Date.now()}-${++secondarySerial}`);
  try {
    const secondaryAuth = initializeAuth(app, { persistence: inMemoryPersistence });
    await secondaryAuth.authStateReady();
    try { return await operation(secondaryAuth, app); }
    finally { await signOut(secondaryAuth).catch(console.warn); }
  } finally { await deleteApp(app).catch(console.warn); }
}
function requireAdmin() {
  if (!readAdminSession()) throw new Error('管理者権限が必要です。');
}
function temporaryPassword() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return 'Aa9!' + Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
}
export async function inviteAdmin(email) {
  requireAdmin();
  email = email.trim().toLowerCase();
  if (!email || email.length > 254) throw new Error('メールアドレスを確認してください。');
  // 一覧表示とは異なり、無効な管理者も含めて検索する。
  const matches = (await readAllAdmins()).filter(admin => admin.email.trim().toLowerCase() === email);
  if (matches.length > 1) throw new Error('同じメールの管理者情報が複数あります。ConsoleでUIDを確認してください。');
  if (matches.length === 1) {
    const existing = matches[0];
    if (existing.enabled) return { status: 'already-active' };
    if (existing.protected) throw new Error('保護された管理者はConsoleからのみ変更できます。');
    const ref = doc(db, ADMIN_COLLECTION, existing.id);
    const status = await runTransaction(db, async tx => {
      requireAdmin();
      const current = await tx.get(ref);
      if (!current.exists() || current.data().email?.trim().toLowerCase() !== email) {
        throw new Error('管理者情報が変更されました。再度追加してください。');
      }
      if (enabled(current)) return 'already-active';
      if (current.data().protected === true) throw new Error('保護された管理者はConsoleからのみ変更できます。');
      if (current.data().enabled !== false) throw new Error('管理者のenabledが不正です。Consoleで確認してください。');
      tx.update(ref, { enabled: true });
      return 'reactivated';
    });
    return { status };
  }
  // 新規ユーザーのみ仮パスワードを生成し、設定メールを送る。
  const uid = await withSecondaryAuth(async secondaryAuth => {
    const credential = await createUserWithEmailAndPassword(secondaryAuth, email, temporaryPassword());
    return credential.user.uid;
  });
  try {
    requireAdmin();
    await setDoc(doc(db, ADMIN_COLLECTION, uid), { email, enabled: true, createdAt: serverTimestamp() });
  } catch (error) {
    console.error('管理者権限の登録結果を確認してください:', error.code);
    throw new Error(`Authenticationにユーザーを作成しましたが、権限登録の完了を確認できません。Consoleで admins/${uid} とAuthenticationを確認してください。`);
  }
  try { await resetAdminPassword(email); return { status: 'created', mailSent: true }; }
  catch (error) { console.error('設定メール:', error.code); return { status: 'created', mailSent: false }; }
}
export async function resendAdminSetup(uid) {
  requireAdmin();
  const snap = await getDocFromServer(doc(db, ADMIN_COLLECTION, uid));
  if (!enabled(snap)) throw new Error('有効な管理者が見つかりません。');
  await resetAdminPassword(snap.data().email);
}
export async function removeAdmin(uid, password) {
  requireAdmin();
  const snap = await getDocFromServer(doc(db, ADMIN_COLLECTION, uid));
  if (!enabled(snap)) throw new Error('有効な管理者が見つかりません。');
  if (snap.data().protected === true) throw new Error('保護された管理者はConsoleからのみ変更できます。');
  const self = readAdminSession()?.id === uid;
  await withSecondaryAuth(async (secondaryAuth, app) => {
    const credential = await signInWithEmailAndPassword(secondaryAuth, snap.data().email, password);
    if (credential.user.uid !== uid) throw new Error('削除対象のアカウントと一致しません。');
    requireAdmin();
    // 対象本人として enabled だけを変更する。認証情報・UIDは残す。
    const secondaryDb = getFirestore(app);
    const ref = doc(secondaryDb, ADMIN_COLLECTION, uid);
    await runTransaction(secondaryDb, async tx => {
      const current = await tx.get(ref);
      if (!enabled(current)) throw new Error('有効な管理者が見つかりません。');
      if (current.data().protected === true) throw new Error('保護された管理者はConsoleからのみ変更できます。');
      tx.update(ref, { enabled: false });
    });
  });
  // Authentication・Firestoreドキュメントは削除しない。
  if (self) await signOutAdmin();
}
