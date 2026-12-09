// Firestoreの形式と画面内部の形式の変換はここで行う。
import { db } from '../../utils/firebase.js';
import { collection, doc, onSnapshot, runTransaction } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';
const {departments: defaults, normalizeDepartmentItem} = globalThis.CampusDefaults;
const key = 'com-pass:gakka-local:v3';
const copy = value => JSON.parse(JSON.stringify(value));
const listeners = new Set();
const rawDocs = new Map();
// 未保存変更は画面（タブ）単位。通信失敗時にも勝手に再適用しない。
export const AUTO_SAVE_MS = 10 * 60 * 1000;
export let needsData = false;
const pending = new Map();
let firstDirtyAt = null, nextSaveAt = null, saveTimer, saving = false, saveMessage = '';
let snapshotRevision = 0, uncertain = false;
const clamp = (n, min, max) => Math.max(min, Math.min(max,n));
let connected = false, started = false, reason = '接続確認中', stop, timer;
const localSeed = () => copy(defaults);
function readLocal() {
  try { const stored = JSON.parse(localStorage.getItem(key)); if (Array.isArray(stored)) return stored; } catch {}
  return localSeed();
}
function storeLocal(items) { localStorage.setItem(key, JSON.stringify(items)); }
function withIds(d) {
  // 並列配列にはIDがないため、位置と内容から画面専用のIDを作る。
  return {...d, lectures: d.lectures.map((c,i) => ({...c, id: `${i}:${JSON.stringify([c.title,c.duration,c.desc])}`}))};
}
function normalize(raw,id) {
  const base = defaults.find(d => d.id === id);
  const d = normalizeDepartmentItem({...raw,id}, 0, base);
  // 壊れた数値は既定値に戻す。空文字/null/負数を人数として採用しない。
  for (const [field, value] of [['current',base?.current ?? 0],['max',base?.max ?? 0],['staffCount',base?.staffCount ?? 3]]) {
    if (!Number.isSafeInteger(d[field]) || d[field] < 0) d[field] = value;
  }
  return d;
}
export function readDepartments() {
  const local = readLocal();
  const ids = [...new Set([...defaults.map(d=>d.id), ...local.map(d=>d.id), ...(connected ? rawDocs.keys() : []), ...pending.keys()])];
  return ids.map(id=> {
    const entry = pending.get(id);
    if (entry) return {...withIds(entry.draft), source:entry.source, dirty:true};
    const raw = connected ? rawDocs.get(id) : undefined;
    const d = raw ? normalize(raw,id) : local.find(d=>d.id===id) ?? defaults.find(d=>d.id===id);
    return d ? {...withIds(d), source: raw ? 'firebase' : 'local'} : null;
  }).filter(Boolean);
}
export const connectionInfo = () => ({connected, reason});
function notify() { for (const fn of listeners) { try { fn(); } catch (e) { console.error(e); } } }
export function subscribeDepartments(fn) { listeners.add(fn); return () => listeners.delete(fn); }
function fallback(message) { connected=false; reason=message; notify(); }
export function startDepartments() {
  if (started) return;
  started=true; reason='接続確認中'; notify();
  timer=setTimeout(()=>fallback('接続確認がタイムアウトしました'), 6000);
  try {
    stop=onSnapshot(collection(db,'gakka'), {includeMetadataChanges:true}, snapshot=> {
      if (snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites) {
        if (connected && snapshot.metadata.fromCache) fallback('サーバーへの接続を確認できません');
        return;
      }
      clearTimeout(timer); snapshotRevision++; rawDocs.clear();
      for (const d of snapshot.docs) rawDocs.set(d.id,d.data());
      connected=true; reason='Firestore接続中'; notify();
    }, error=> { clearTimeout(timer); fallback(`読み取り不可 (${error.code ?? 'error'})`); });
  } catch(error) { clearTimeout(timer); fallback(`初期化失敗 (${error.code ?? 'error'})`); }
}
export function reconnectDepartments() { stop?.(); clearTimeout(timer); started=false; connected=false; startDepartments(); }
window.addEventListener('offline',()=>fallback('ネットワーク未接続'));
window.addEventListener('online',reconnectDepartments);
window.addEventListener('storage',e=>{if(e.key===key || e.key===null)notify();});
// 変更対象のフィールドだけを送る。未整備の他フィールドを勝手に上書きしない。
export function toFirestorePatch(d, kind) {
  if (kind==='count') return {count:d.current};
  if (kind==='staff') return {staffCount:d.staffCount,capa:d.max};
  if (kind==='course') return {course:d.lectures.map(c=>c.title),course_text:d.lectures.map(c=>c.desc),durations:d.lectures.map(c=>c.duration)};
  throw new Error('不明な更新種別');
}
function localChange(id, transform, seed) {
  const items=readLocal(); const index=items.findIndex(d=>d.id===id);
  const base=seed ?? items[index] ?? defaults.find(d=>d.id===id);
  if (!base) throw new Error('学科が見つかりません。');
  const next=transform(withIds(base)); delete next.source;
  if(index<0)items.push(next);else items[index]=next;
  storeLocal(items); notify(); return {source:'local'};
}
export async function changeDepartmentImmediately(id, kind, transform, authorize, expectedSource) {
  authorize();
  const visible = readDepartments().find(d=>d.id===id);
  if (!visible) throw new Error('学科が見つかりません。');
  if (expectedSource && visible.source!==expectedSource) throw new Error('接続先が変わりました。画面を確認して再操作してください。');
  if (visible.source==='local') return localChange(id,transform);
  const ref=doc(db,'gakka',id);
  try {
    await runTransaction(db,async tx=>{
      authorize(); const snap=await tx.get(ref);
      if(!snap.exists()) throw new Error('学科がFirestoreから削除されました。再読み込みしてください。');
      const base=withIds(normalize(snap.data(),id));
      const next=transform(base); authorize();
      tx.update(ref,toFirestorePatch(next,kind));
    });
    // onSnapshotで確定した値を反映する。楽観更新しない。
    return {source:'firebase'};
  } catch (error) {
    // 書き込み結果が不明な場合は勝手に再送・ローカル再適用しない。
    if (['unavailable','deadline-exceeded'].includes(error.code) || navigator.onLine===false) {
      fallback('通信に失敗しました。ローカル表示に切り替えました');
      throw new Error('Firebaseへの保存を確認できません。ローカル表示を確認してから操作し直してください。');
    }
    if(error.code==='permission-denied')throw new Error('Firestoreへの書き込み権限がありません。ルールを確認してください。');
    throw error;
  }
}


export function batchInfo() {
  return {needsData, saving, uncertain, firstDirtyAt, nextSaveAt, message:saveMessage,
    count:pending.size, remoteCount:[...pending.values()].filter(e=>e.source==='firebase').length};
}
function scheduleSave(at) {
  clearTimeout(saveTimer); nextSaveAt=at;
  saveTimer=setTimeout(()=>{void flushDepartments().catch(()=>{});},Math.max(0,at-Date.now()));
}
function updateDirty() {
  needsData=pending.size>0;
  if (!needsData) {clearTimeout(saveTimer);firstDirtyAt=nextSaveAt=null;}
  else if (firstDirtyAt===null) {firstDirtyAt=Date.now();scheduleSave(firstDirtyAt+AUTO_SAVE_MS);}
  notify();
}
function equalPatch(a,b,kind) {return JSON.stringify(toFirestorePatch(a,kind))===JSON.stringify(toFirestorePatch(b,kind));}
// ボタン操作はローカルの下書きだけを変更する。Firestoreは呼ばない。
export function changeDepartment(id, kind, transform, authorize, expectedSource) {
  authorize();
  if(saving) throw new Error('データ更新中です。完了後に操作してください。');
  if(uncertain) throw new Error('前回の送信結果が不明です。Firestoreを確認して下書きを破棄してください。');
  const visible=readDepartments().find(d=>d.id===id);
  if(!visible) throw new Error('学科が見つかりません。');
  if(expectedSource && visible.source!==expectedSource) throw new Error('接続先が変わりました。画面を確認して再操作してください。');
  const entry=pending.get(id) ?? {id,source:visible.source,base:copy(visible),draft:copy(visible), authorizers:new Map()};
  const next=transform(withIds(entry.draft));
  // スタッフ数を元に戻した場合は元の定員も維持する。
  if(kind==='staff' && next.staffCount===entry.base.staffCount) next.max=entry.base.max;
  entry.draft=next;
  if(equalPatch(entry.base,next,kind)) entry.authorizers.delete(kind);
  else entry.authorizers.set(kind,authorize);
  if(entry.authorizers.size) pending.set(id,entry);else pending.delete(id);
  saveMessage='';updateDirty();
  return {source:entry.source, queued:entry.authorizers.size>0};
}
function validateEntry(entry) {for(const authorize of entry.authorizers.values())authorize();}
// 人数は増減量を最新値に加算。講座は同じ学科の並列配列の競合を検出する。
export function buildBatchPatch(entry, latest) {
  const patch={};
  if(entry.authorizers.has('count'))patch.count=clamp(latest.current+entry.draft.current-entry.base.current,0,999);
  if(entry.authorizers.has('staff')) {
    const n=clamp(latest.staffCount+entry.draft.staffCount-entry.base.staffCount,1,20);
    patch.staffCount=n;patch.capa=n===latest.staffCount?latest.max:n*5;
  }
  if(entry.authorizers.has('course')) {
    if(!equalPatch(entry.base,latest,'course'))throw new Error(`${latest.name}の講座が別の画面で変更されています。下書きを確認し、破棄してから再編集してください。`);
    Object.assign(patch,toFirestorePatch(entry.draft,'course'));
  }
  return patch;
}
export function discardDepartments() {
  if(saving)throw new Error('データ更新中です。');
  pending.clear();uncertain=false;saveMessage='未保存の変更を破棄しました。';updateDirty();
}
// すべての読み取りを先に行い、学科ごとに1回だけ書き込むトランザクション。
// 書き込みの成功が確認できたものだけキューから取り除く。
export async function flushDepartments() {
  if(saving || !needsData)return;
  if(uncertain)throw new Error(saveMessage);
  clearTimeout(saveTimer);nextSaveAt=null;saving=true;saveMessage='更新中…';notify();
  let remoteSaved=0,localSaved=0, transactionStarted=false;
  try {
    const entries=[...pending.values()];
    entries.forEach(validateEntry);
    const locals=entries.filter(e=>e.source==='local');
    if(locals.length) {
      const items=readLocal();
      for(const e of locals) {
        const index=items.findIndex(d=>d.id===e.id);
        const latest=items[index] ?? e.base;
        const patch=buildBatchPatch(e,latest);
        const next={...latest};
        if('count' in patch)next.current=patch.count;
        if('staffCount' in patch){next.staffCount=patch.staffCount;next.max=patch.capa;}
        if('course' in patch)next.lectures=copy(e.draft.lectures);
        delete next.source;delete next.dirty;
        if(index<0)items.push(next);else items[index]=next;
      }
      storeLocal(items); // localStorage が失敗した場合はキューを残す
      for(const e of locals)pending.delete(e.id);
      localSaved=locals.length;
    }
    const remote=entries.filter(e=>e.source==='firebase');
    if(remote.length) {
      if(!connected || navigator.onLine===false)throw new Error('Firebaseに接続できません。未保存の変更は保持されています。再接続して更新してください。');
      const refs=remote.map(e=>doc(db,'gakka',e.id));
      const revision=snapshotRevision;
      transactionStarted=true;
      const committed=await runTransaction(db,async tx=>{
        remote.forEach(validateEntry);
        const snaps=await Promise.all(refs.map(ref=>tx.get(ref)));
        const results=remote.map((e,i)=>{
          if(!snaps[i].exists())throw new Error('学科がFirestoreから削除されています。未保存の変更を確認してください。');
          const raw=snaps[i].data();const patch=buildBatchPatch(e,normalize(raw,e.id));
          return {id:e.id,raw,patch};
        });
        remote.forEach(validateEntry);
        results.forEach((r,i)=>tx.update(refs[i],r.patch));
        return results;
      });
      // サーバー通知が未到着なら確定値を先に表示する。
      if(snapshotRevision===revision)for(const r of committed)rawDocs.set(r.id,{...r.raw,...r.patch});
      for(const e of remote)pending.delete(e.id);
      remoteSaved=remote.length;
    }
    saveMessage=`更新しました（Firebase ${remoteSaved}学科・ローカル ${localSaved}学科）`;
    return {remoteSaved,localSaved};
  } catch(error) {
    const prefix=localSaved?`ローカル ${localSaved}学科は保存済み。`:'';
    if(transactionStarted && ['unavailable','deadline-exceeded','unknown','internal','cancelled'].includes(error.code)) {
      uncertain=true;saveMessage=prefix+'送信結果を確認できません。二重加算を防ぐため再送を停止しました。Firestoreを確認してから下書きを破棄してください。';
      throw new Error(saveMessage);
    }
    saveMessage=prefix+(error.code==='permission-denied'?'Firestoreへの書き込み権限がありません。':error.message ?? '更新に失敗しました。');
    throw new Error(saveMessage);
  } finally {
    saving=false;updateDirty();
    // 失敗した変更は残す。自動再試行は10分間隔（手動更新も可能）。
    if(needsData&&!uncertain){scheduleSave(Date.now()+AUTO_SAVE_MS);notify();}
  }
}
// ページが開いている間のみ自動更新可能。バックグラウンド制限から復帰時も確認。
function checkDeadline(){if(needsData&&!saving&&nextSaveAt!==null&&Date.now()>=nextSaveAt)void flushDepartments().catch(()=>{});}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkDeadline();});
window.addEventListener('pageshow',checkDeadline);
window.addEventListener('beforeunload',e=>{if(needsData||saving){e.preventDefault();e.returnValue='';}});
