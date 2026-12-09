import { $, esc, toast } from '../components/common.js';
import { readSession, subscribeAuth, getRoomCode, generateRoomCode } from '../auth/mockAuth.js';
import { listAdmins, inviteAdmin, removeAdmin, resendAdminSetup, authErrorMessage } from '../auth/firebaseAdmin.js';
export function mountAdminManagement() {
  function renderRoom() {
    if (readSession()?.role !== 'admin') return;
    const code = getRoomCode();
    $('#room-code').textContent = code;
    const url = new URL('login.html', location.href);
    url.searchParams.set('code', code);
    $('#room-url').value = url.href;
  }
  let accounts = [];
  let busy = false;
  let removing = null;
  async function renderAdmins() {
    const button = $('#refresh-admins');
    if (button.disabled || readSession()?.role !== 'admin') return;
    button.disabled = true;
    $('#admin-list-error').textContent = '';
    try {
      const admins = await listAdmins();
      accounts = admins;
      const session = readSession();
      if (session?.role !== 'admin') return;
      $('#admin-list').innerHTML = admins.map(a => `<div class="course row between wrap"><div class="grow"><strong class="account-email">${esc(a.email || a.id)}</strong><p class="muted">有効${a.id === session.id ? '・ログイン中' : ''}${a.protected ? '・保護対象' : ''}</p></div><div class="row wrap"><button class="btn small" data-resend="${esc(a.id)}">設定メール再送</button>${a.protected ? '' : `<button class="btn danger small" data-remove="${esc(a.id)}">無効化</button>`}</div></div>`).join('') || '<p>有効な管理者が登録されていません。</p>';
    } catch (error) {
      $('#admin-list').replaceChildren();
      $('#admin-list-error').textContent = authErrorMessage(error);
    } finally { button.disabled = false; }
  }
  $('#refresh-admins').addEventListener('click', renderAdmins);
  const inviteForm = $('#invite-admin-form');
  const inviteMessage = $('#invite-admin-message');
  inviteForm.addEventListener('submit', async e => {
    e.preventDefault(); if (busy) return;
    const button = inviteForm.querySelector('button'); busy = button.disabled = true;
    inviteMessage.textContent = '登録中…';
    try {
      const result = await inviteAdmin(inviteForm.elements.email.value);
      if (result.status === 'already-active') {
        inviteMessage.textContent = 'この管理者は既に有効です。';
      } else if (result.status === 'reactivated') {
        inviteMessage.textContent = '管理者を再有効化しました。以前のパスワードでログインできます。';
      } else {
        inviteMessage.textContent = result.mailSent ? '管理者を登録しました。本人に設定メールを送信しました。' : '管理者を登録しました。メール送信に失敗したため、一覧から再送してください。';
      }
      inviteForm.reset(); await renderAdmins();
    } catch (error) { inviteMessage.textContent = authErrorMessage(error); }
    finally { busy = button.disabled = false; }
  });
  const dialog = $('#remove-admin-dialog'), removeForm = $('#remove-admin-form');
  $('#admin-list').addEventListener('click', async e => {
    const button = e.target.closest('button'); if (!button || busy) return;
    if (button.dataset.resend) {
      if (!confirm('パスワード設定・再設定メールを送信しますか？')) return;
      busy = button.disabled = true;
      try { await resendAdminSetup(button.dataset.resend); toast('設定メールを送信しました'); }
      catch (error) { $('#admin-list-error').textContent = authErrorMessage(error); }
      finally { busy = button.disabled = false; }
    } else if (button.dataset.remove) {
      removing = accounts.find(a => a.id === button.dataset.remove);
      if (!removing || removing.protected) return;
      removeForm.reset(); $('#remove-admin-email').textContent = removing.email;
      $('#remove-admin-error').textContent = ''; dialog.showModal();
    }
  });
  $('#cancel-remove-admin').addEventListener('click', () => { if (!busy) dialog.close(); });
  dialog.addEventListener('cancel', e => { if (busy) e.preventDefault(); });
  dialog.addEventListener('close', () => { removeForm.reset(); removing = null; });
  removeForm.addEventListener('submit', async e => {
    e.preventDefault(); if (busy || !removing) return;
    const target = removing, button = removeForm.querySelector('button[type="submit"]');
    busy = button.disabled = true; $('#remove-admin-error').textContent = '';
    try {
      await removeAdmin(target.id, removeForm.elements.password.value);
      dialog.close(); toast('管理者権限を無効化しました'); await renderAdmins();
    } catch (error) { $('#remove-admin-error').textContent = authErrorMessage(error); }
    finally { removeForm.elements.password.value = ''; busy = button.disabled = false; }
  });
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
