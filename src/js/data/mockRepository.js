// 未整備のアンケートと受講状態だけをローカルに保存する。
const SURVEY_KEY='com-pass:surveys-local:v3';
const ATTENDANCE_KEY='open-campus-vanilla:attendance:v1';
const seed=[{id:'survey-1',departmentId:'it',departmentName:'IT学科',rating:5,comment:'説明が分かりやすく、プログラミングに興味がわきました。',submittedAt:'2026-11-27T00:30:00Z'},{id:'survey-2',departmentId:'it',departmentName:'IT学科',rating:4,comment:'体験時間がもう少し長いとうれしいです。',submittedAt:'2026-11-27T00:15:00Z'}];
export function readSurveys(){try{const s=JSON.parse(localStorage.getItem(SURVEY_KEY));if(Array.isArray(s))return s;}catch{}return JSON.parse(JSON.stringify(seed));}
export function writeSurveys(fn){const s=fn(readSurveys());localStorage.setItem(SURVEY_KEY,JSON.stringify(s));return s;}
export function readAttendance(){try{return JSON.parse(sessionStorage.getItem(ATTENDANCE_KEY));}catch{return null;}}
export function writeAttendance(value){if(value)sessionStorage.setItem(ATTENDANCE_KEY,JSON.stringify(value));else sessionStorage.removeItem(ATTENDANCE_KEY);}
