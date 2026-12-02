import { role } from '../data/campus.js';
import { signOut, subscribeAuth } from '../auth/mockAuth.js';
import { getCongestion } from '../congestion.js';
import { MAP_URL } from '../config.js';

export const $ = selector => document.querySelector(selector);

// 外部入力をHTMLに埋め込むときは必ずエスケープする。
export const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));

export function badge(department) {
  const c = getCongestion(department.current, department.max);
  return `<span class="badge" style="color:${c.color};background:${c.background};border-color:${c.border}">${c.label}</span>`;
}

export function meter(department) {
  const c = getCongestion(department.current, department.max);
  return `<div class="meter" aria-label="混雑度 ${c.percentage}%"><span style="width:${c.percentage}%;background:${c.color}"></span></div>`;
}

export function countText(department) {
  return `${department.current}/${getCongestion(department.current, department.max).capacity}名`;
}

let toastTimer;
export function toast(message) {
  const el = $('#toast');
  el.textContent = message;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.hidden = true, 2300);
}

// 開発用の画面アクセス制御。実運用ではサーバー側でも検証する。
export function setup(required) {
  const current = role();
  if (required && current !== required) {
    location.replace(required === 'admin' ? 'admin-login.html' : 'login.html');
    return false;
  }
  if (required) subscribeAuth(() => {
    if (role() !== required) location.replace(required === 'admin' ? 'admin-login.html' : 'login.html');
  });
  $('#main').hidden = false;
  $('#shell').classList.add('operations');
  const signedIn = current !== 'participant';
  const loginUrl = current === 'admin' ? 'admin-login.html' : 'login.html';
  const operationsUrl = current === 'admin' ? 'admin.html' : 'staff.html';
  $('#header').innerHTML = `
    <a class="brand" href="${signedIn ? operationsUrl : 'login.html'}">
      <span class="brand-icon">⌖</span><h1>Com-Pass</h1>
    </a>
    <nav>${signedIn ? `
      <small>${current === 'admin' ? '管理者' : 'スタッフ'}</small>
      <a class="btn small" href="${esc(MAP_URL)}">マップ</a>
      <a class="btn small primary" href="${operationsUrl}">運営画面</a>
      <button id="logout" class="btn small">ログアウト</button>
    ` : `
      <a class="btn small" href="login.html">スタッフ</a>
      <a class="btn small" href="admin-login.html">管理者</a>
    `}</nav>`;
  $('#logout')?.addEventListener('click', () => {
    signOut();
    location.href = loginUrl;
  });
  document.querySelectorAll('[data-map-link]').forEach(link => link.href = MAP_URL);
  return true;
}
