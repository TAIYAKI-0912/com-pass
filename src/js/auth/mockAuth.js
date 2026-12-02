// スタッフとルームコードのみ仮運用。管理者はFirebaseで認証する。
import { readAdminSession, subscribeAdminAuth, signOutAdmin, restoreAdminSession } from './firebaseAdmin.js';
const AUTH_KEY = 'open-campus:mock-auth:v2';
const SESSION_KEY = 'open-campus-vanilla:auth:v2';
const listeners = new Set();
const initial = () => ({ roomCode: globalThis.CampusMock.staffRoomCode, roomVersion: 'initial' });
function load() {
  const raw = localStorage.getItem(AUTH_KEY);
  if (!raw) return initial();
  const data = JSON.parse(raw);
  if (typeof data.roomCode !== 'string') throw new Error('仮認証データが破損しています。');
  return { roomCode: data.roomCode, roomVersion: data.roomVersion ?? 'initial' };
}
function notify() { for (const fn of listeners) fn(); }
function save(data) { localStorage.setItem(AUTH_KEY, JSON.stringify(data)); notify(); }
export function subscribeAuth(fn) { listeners.add(fn); return () => listeners.delete(fn); }
subscribeAdminAuth(notify);
window.addEventListener('storage', e => { if (e.key === AUTH_KEY || e.key === null) notify(); });
window.addEventListener('pageshow', notify);
export function readSession() {
  const admin = readAdminSession();
  if (admin) return admin;
  try {
    const s = JSON.parse(sessionStorage.getItem(SESSION_KEY));
    if (s?.role === 'staff' && s.roomVersion === load().roomVersion) return s;
  } catch { /* invalid session */ }
  return null; // 過去の仮管理者セッションを信頼しない
}
export async function initializeAuth() {
  const raw = localStorage.getItem(AUTH_KEY);
  if (raw) {
    const old = JSON.parse(raw);
    if ('admins' in old) localStorage.setItem(AUTH_KEY, JSON.stringify(load()));
  }
  try {
    const old = JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null');
    if (old?.role === 'admin') sessionStorage.removeItem(SESSION_KEY);
  } catch { sessionStorage.removeItem(SESSION_KEY); }
  const admin = await restoreAdminSession();
  if (admin) sessionStorage.removeItem(SESSION_KEY);
}
export async function signOut() { sessionStorage.removeItem(SESSION_KEY); await signOutAdmin(); notify(); }
function requireAdmin() {
  if (!readAdminSession()) throw new Error('管理者権限が必要です。');
}
export async function signInStaff(code) {
  const data = load();
  if (code.trim().toUpperCase() !== data.roomCode) throw new Error('ルームコードが正しくありません。');
  await signOut();
  if (data.roomVersion !== load().roomVersion) throw new Error('ルームコードが変更されました。');
  const session = {role:'staff', roomVersion:data.roomVersion};
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return session;
}
export function getRoomCode() { requireAdmin(); return load().roomCode; }
export function generateRoomCode() {
  requireAdmin();
  const data = load();
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code;
  do { code = Array.from(crypto.getRandomValues(new Uint8Array(8)), n => alphabet[n & 31]).join(''); } while(code === data.roomCode);
  data.roomCode = code;
  data.roomVersion = generateUUID();
  save(data);
  return code;
}
