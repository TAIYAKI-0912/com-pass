// UIから利用するデータ操作。Firebase移行時の差し替え境界。
import * as repository from './mockRepository.js';
import { readSession } from '../auth/mockAuth.js';
export { readData, subscribeData, readAttendance } from './mockRepository.js';
export const role = () => readSession()?.role ?? 'participant';
function authorize(...roles) {
  if (!roles.includes(role())) throw new Error('この操作を行う権限がありません。');
}
function change(id, update) {
  return repository.writeData(data => {
    if (!data.departments.some(d => d.id === id)) throw new Error('学科が見つかりません。');
    return {...data, departments: data.departments.map(d => d.id === id ? update(d) : d)};
  });
}
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
export function updateCurrentCount(id, delta) {
  authorize('staff', 'admin');
  if (!Number.isInteger(delta)) throw new Error('整数を指定してください。');
  return change(id, d => ({...d, current: clamp(d.current + delta, 0, 999)}));
}
export function updateStaffCount(id, delta) {
  authorize('admin');
  if (!Number.isInteger(delta)) throw new Error('整数を指定してください。');
  return change(id, d => {
    const staffCount = clamp(d.staffCount + delta, 1, 20);
    return {...d, staffCount, max: staffCount === d.staffCount ? d.max : staffCount * 5};
  });
}
export function startAttendance(id) {
  authorize('participant');
  if (repository.readAttendance()) throw new Error('既に受講中です。');
  change(id, d => ({...d, current: d.current + 1}));
  repository.writeAttendance({departmentId:id, startedAt:Date.now()});
}
export function endAttendance() {
  authorize('participant');
  const active = repository.readAttendance();
  if (!active) return null;
  const department = repository.readData().departments.find(d => d.id === active.departmentId);
  if (department) change(department.id, d => ({...d, current: Math.max(0, d.current - 1)}));
  repository.writeAttendance(null);
  return department;
}
export function submitSurvey(department, rating, comment) {
  authorize('participant');
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new Error('満足度を選択してください。');
  return repository.writeData(data => ({...data, surveys: [{id:generateUUID(), departmentId:department.id, departmentName:department.name, rating, comment:comment.trim(), submittedAt:new Date().toISOString()}, ...data.surveys]}));
}
export function saveCourse(id, course) {
  authorize('admin');
  const title=course.title.trim(), duration=course.duration.trim(), description=course.description.trim();
  if (!title || !description) throw new Error('講座名と概要を入力してください。');
  const next = {id:course.id || generateUUID(), title, duration, desc:description};
  return change(id, d => ({...d, lectures:course.id ? d.lectures.map(c => c.id === course.id ? {...c, ...next} : c) : [...d.lectures,next]}));
}
export function deleteCourse(id, courseId) {
  authorize('admin');
  return change(id, d => ({...d, lectures:d.lectures.filter(c => c.id !== courseId)}));
}
