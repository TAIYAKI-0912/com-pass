import * as repository from './mockRepository.js';
import * as gakka from './gakkaRepository.js';
import { readSession } from '../auth/mockAuth.js';
export const role = () => readSession()?.role ?? 'participant';
export const readData = () => ({departments:gakka.readDepartments(), surveys:repository.readSurveys()});
export const subscribeData = gakka.subscribeDepartments;
export const startData = gakka.startDepartments;
export const reconnectData = gakka.reconnectDepartments;
export const connectionInfo = gakka.connectionInfo;
export const batchInfo = gakka.batchInfo;
export const flushData = gakka.flushDepartments;
export const discardData = gakka.discardDepartments;
export { needsData } from './gakkaRepository.js';
export { readAttendance } from './mockRepository.js';
function authorize(...roles) { if (!roles.includes(role())) throw new Error('この操作を行う権限がありません。'); }
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
function sameSession(...roles) {
  const original=readSession();
  return ()=>{authorize(...roles);const current=readSession();
    if(!original || current?.role!==original.role || current?.id!==original.id || current?.roomVersion!==original.roomVersion)throw new Error('認証状態が変わりました。');
  };
}
export function updateCurrentCount(id,delta,source) {
  if(!Number.isInteger(delta))throw new Error('整数を指定してください。');
  return gakka.changeDepartment(id,'count',d=>({...d,current:clamp(d.current+delta,0,999)}),sameSession('staff','admin'),source);
}
export function updateStaffCount(id,delta,source) {
  if(!Number.isInteger(delta))throw new Error('整数を指定してください。');
  return gakka.changeDepartment(id,'staff',d=>{const staffCount=clamp(d.staffCount+delta,1,20);return {...d,staffCount,max:staffCount===d.staffCount?d.max:staffCount*5};},sameSession('admin'),source);
}
export function saveCourse(id,course,source) {
  const title=course.title.trim(),duration=course.duration.trim(),desc=course.description.trim();
  if(!title||!desc)throw new Error('講座名と概要を入力してください。');
  return gakka.changeDepartment(id,'course',d=>{
    if(course.id&&!d.lectures.some(c=>c.id===course.id))throw new Error('講座が変更されました。開き直してください。');
    return {...d,lectures:course.id?d.lectures.map(c=>c.id===course.id?{title,duration,desc}:c):[...d.lectures,{title,duration,desc}]};
  },sameSession('admin'),source);
}
export function deleteCourse(id,courseId,source) {
  return gakka.changeDepartment(id,'course',d=>{
    if(!d.lectures.some(c=>c.id===courseId))throw new Error('講座が変更されました。再確認してください。');
    return {...d,lectures:d.lectures.filter(c=>c.id!==courseId)};
  },sameSession('admin'),source);
}
// 参加者画面の統合までは従来の公開APIを残す。
export async function startAttendance(id) {
  authorize('participant'); if(repository.readAttendance())throw new Error('既に受講中です。');
  const result=await gakka.changeDepartmentImmediately(id,'count',d=>({...d,current:clamp(d.current+1,0,999)}),()=>authorize('participant'));
  repository.writeAttendance({departmentId:id,startedAt:Date.now(),source:result.source});
}
export async function endAttendance() {
  authorize('participant'); const active=repository.readAttendance(); if(!active)return null;
  const d=readData().departments.find(d=>d.id===active.departmentId);
  if(d)await gakka.changeDepartmentImmediately(d.id,'count',x=>({...x,current:Math.max(0,x.current-1)}),()=>authorize('participant'),active.source);
  repository.writeAttendance(null);return d;
}
export function submitSurvey(department,rating,comment) {
  authorize('participant');if(!Number.isInteger(rating)||rating<1||rating>5)throw new Error('満足度を選択してください。');
  return repository.writeSurveys(surveys=>[{id:generateUUID(),departmentId:department.id,departmentName:department.name,rating,comment:comment.trim(),submittedAt:new Date().toISOString()},...surveys]);
}
