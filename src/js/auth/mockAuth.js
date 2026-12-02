// 開発専用。ブラウザから改変可能。本物のパスワードを入力しないこと。
const AUTH_KEY = 'open-campus:mock-auth:v2';
const SESSION_KEY = 'open-campus-vanilla:auth:v2';
const listeners = new Set();
const normalizeEmail = email => email.trim().toLowerCase();
const initial = () => ({
  roomCode: globalThis.CampusMock.staffRoomCode,
  roomVersion: 'initial',
  admins: globalThis.CampusMock.adminAccounts.map(a => ({...a, id: `seed:${a.email}`}))
});
function load() {
  const raw = localStorage.getItem(AUTH_KEY);
  if (!raw) return initial();
  const data = JSON.parse(raw);
  if (!Array.isArray(data.admins) || typeof data.roomCode !== 'string') throw new Error('仮認証データが破損しています。');
  return data;
}
function notify() { for (const listener of listeners) listener(); }
function save(data) { localStorage.setItem(AUTH_KEY, JSON.stringify(data)); notify(); }
export function subscribeAuth(listener) { listeners.add(listener); return () => listeners.delete(listener); }
if (typeof window !== 'undefined') {
  window.addEventListener('storage', e => { if (e.key === AUTH_KEY || e.key === null) notify(); });
  window.addEventListener('pageshow', notify);
}
const active = a => Boolean(a?.passwordHash || a?.password);
export function readSession() {
  try {
    const s = JSON.parse(sessionStorage.getItem(SESSION_KEY));
    if (!s) return null;
    const data = load();
    if (s.role === 'staff' && s.roomVersion === data.roomVersion) return s;
    if (s.role === 'admin' && data.admins.some(a => a.id === s.id && a.email === s.email && active(a))) return s;
  } catch { /* invalid session */ }
  return null;
}
function saveSession(session) { sessionStorage.setItem(SESSION_KEY, JSON.stringify(session)); return session; }
export function signOut() { sessionStorage.removeItem(SESSION_KEY); }
function requireAdmin() {
  const session = readSession();
  if (session?.role !== 'admin') throw new Error('管理者権限が必要です。');
  return session;
}
export function signInStaff(code) {
  const data = load();
  if (code.trim().toUpperCase() !== data.roomCode) throw new Error('ルームコードが正しくありません。');
  return saveSession({role:'staff', roomVersion:data.roomVersion});
}
export function getAdminLoginMode(email) {
  const a = load().admins.find(a => a.email === normalizeEmail(email));
  // 登録済みの未設定アカウントだけ初回設定へ進む。
  return a && !active(a) ? 'setup' : 'login';
}
const hex = arr => Array.from(arr, n => n.toString(16).padStart(2,'0')).join('');
async function hash(password, salt) {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  return hex(new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2', hash:'SHA-256', salt:encoder.encode(salt), iterations:210000}, key, 256)));
}
async function matches(a, password) {
  if (!active(a)) return false;
  if (a.passwordHash) return await hash(password, a.salt) === a.passwordHash;
  return a.password === password; // 初期の公開テスト用アカウントのみ
}
export async function signInAdmin(email, password) {
  const a = load().admins.find(a => a.email === normalizeEmail(email));
  if (!a || !await matches(a, password)) throw new Error('メールアドレスまたはパスワードが正しくありません。');
  if (!load().admins.some(x => x.id === a.id && active(x))) throw new Error('アカウントは削除されました。');
  return saveSession({role:'admin', email:a.email, id:a.id});
}
export async function setInitialPassword(email, password, confirmation) {
  const a = load().admins.find(a => a.email === normalizeEmail(email));
  if (!a || active(a)) throw new Error('初回設定できるアカウントではありません。');
  if (password.length < 8 || password.length > 128) throw new Error('パスワードは8〜128文字で設定してください。');
  if (password !== confirmation) throw new Error('確認用パスワードが一致しません。');
  const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
  const passwordHash = await hash(password, salt);
  const data = load();
  const target = data.admins.find(x => x.id === a.id);
  if (!target || active(target)) throw new Error('アカウントの状態が変わりました。再度ログインしてください。');
  Object.assign(target, {salt, passwordHash});
  save(data);
  return saveSession({role:'admin', email:a.email, id:a.id});
}
export function listAdmins() {
  requireAdmin();
  return load().admins.map(a => ({id:a.id,email:a.email,configured:active(a)}));
}
export function addAdmin(email) {
  requireAdmin();
  const normalized = normalizeEmail(email);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized) || normalized.length > 254) throw new Error('有効なメールアドレスを入力してください。');
  const data = load();
  if (data.admins.some(a => a.email === normalized)) throw new Error('すでに登録されているメールアドレスです。');
  data.admins.push({id:generateUUID(), email:normalized});
  save(data);
}
export async function deleteAdmin(id, password) {
  const actor = requireAdmin();
  const before = load();
  const target = before.admins.find(a => a.id === id);
  if (!target) throw new Error('アカウントが見つかりません。');
  if (!active(target)) throw new Error('未設定のアカウントは招待の取り消しを使用してください。');
  if (!await matches(target, password)) throw new Error('削除対象のパスワードが正しくありません。');
  if (requireAdmin().id !== actor.id) throw new Error('セッションが変わりました。');
  const data = load();
  if (!data.admins.some(a => a.id === id)) throw new Error('アカウントはすでに削除されています。');
  if (data.admins.filter(active).length <= 1) throw new Error('最後の設定済み管理者は削除できません。');
  data.admins = data.admins.filter(a => a.id !== id);
  if (actor.id === id) signOut();
  save(data);
  return {self:actor.id === id};
}
// 未設定アカウントには対象パスワードがないため、別操作として招待を取り消す。
export async function cancelInvitation(id, password) {
  const actor = requireAdmin();
  const user = load().admins.find(a => a.id === actor.id);
  if (!await matches(user, password)) throw new Error('ログイン中の管理者のパスワードが正しくありません。');
  if (requireAdmin().id !== actor.id) throw new Error('セッションが変わりました。');
  const data = load();
  const target = data.admins.find(a => a.id === id);
  if (!target || active(target)) throw new Error('招待を取り消せません。現在の状態を確認してください。');
  data.admins = data.admins.filter(a => a.id !== id);
  save(data);
}
export function getRoomCode() { requireAdmin(); return load().roomCode; }
export function generateRoomCode() {
  requireAdmin();
  const data = load();
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 32文字
  let code;
  do { code = Array.from(crypto.getRandomValues(new Uint8Array(8)), n => alphabet[n & 31]).join(''); } while(code === data.roomCode);
  data.roomCode = code;
  data.roomVersion = generateUUID();
  save(data);
  return code;
}
