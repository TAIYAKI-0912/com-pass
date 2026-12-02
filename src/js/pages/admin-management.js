import { $, esc, toast } from '../components/common.js';
import { readSession, subscribeAuth, getRoomCode, generateRoomCode } from '../auth/mockAuth.js';
import { listAdmins, authErrorMessage } from '../auth/firebaseAdmin.js';
export function mountAdminManagement() {
  function renderRoom() {
    if (readSession()?.role !== 'admin') return;
    const code = getRoomCode();
    $('#room-code').textContent = code;
    const url = new URL('login.html', location.href);
    url.searchParams.set('code', code);
    $('#room-url').value = url.href;
  }
  async function renderAdmins() {
    const button = $('#refresh-admins');
    if (button.disabled || readSession()?.role !== 'admin') return;
    button.disabled = true;
    $('#admin-list-error').textContent = '';
    try {
      const admins = await listAdmins();
      const session = readSession();
      if (session?.role !== 'admin') return;
      $('#admin-list').innerHTML = admins.map(a => `<div class="course row between wrap"><div class="grow"><strong class="account-email">${esc(a.email || a.id)}</strong><p class="muted">${a.enabled ? '有効' : '無効'}${a.id === session.id ? '・ログイン中' : ''}</p></div></div>`).join('') || '<p>管理者が登録されていません。</p>';
    } catch (error) {
      $('#admin-list').replaceChildren();
      $('#admin-list-error').textContent = authErrorMessage(error);
    } finally { button.disabled = false; }
  }
  $('#refresh-admins').addEventListener('click', renderAdmins);
  $('#generate-room').addEventListener('click', () => {
    if (!confirm('新しいコードを発行しますか？ 現在のコードとスタッフのログインは無効になります。')) return;
    try { generateRoomCode(); toast('新しいルームコードを発行しました'); } catch(error) { toast(error.message); }
  });
  async function copy(value) {
    try { await navigator.clipboard.writeText(value); toast('コピーしました'); }
    catch { $('#room-url').select(); toast('自動コピーできません。表示されたコードまたはURLをコピーしてください。'); }
  }
  $('#copy-room').addEventListener('click', () => copy($('#room-code').textContent));
  $('#copy-url').addEventListener('click', () => copy($('#room-url').value));
  renderRoom(); subscribeAuth(renderRoom); void renderAdmins();
}
