// 画面と共有仮データの接続点。Firestore導入時に差し替える。
const mock = globalThis.CampusMock;
if (!mock) throw new Error('data.js を先に読み込んでください。');
export const STORAGE_KEY = mock.STORAGE_KEY;
const ATTENDANCE_KEY = 'open-campus-vanilla:attendance:v1';
export const readData = () => mock.readData();
export const writeData = transform => mock.writeData(transform);
export const subscribeData = listener => mock.subscribe(listener);

export function readAttendance() {
  if (typeof window === 'undefined') return null;
  try { return JSON.parse(sessionStorage.getItem(ATTENDANCE_KEY)); }
  catch { return null; }
}
export function writeAttendance(value) {
  if (value) sessionStorage.setItem(ATTENDANCE_KEY, JSON.stringify(value));
  else sessionStorage.removeItem(ATTENDANCE_KEY);
}
