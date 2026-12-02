import { $, esc, toast } from '../components/common.js';
import { readSession, subscribeAuth, listAdmins, addAdmin, deleteAdmin, cancelInvitation, getRoomCode, generateRoomCode } from '../auth/mockAuth.js';

export function mountAdminManagement() {
  const addForm = $('#add-admin-form'), deleteForm = $('#delete-admin-form');
  const dialog = $('#delete-admin-dialog'), confirmButton = $('#confirm-delete-admin');
  let selected = null;
  function render() {
    const session = readSession();
    if (session?.role !== 'admin') return;
    const code = getRoomCode();
    $('#room-code').textContent = code;
    const url = new URL('login.html', location.href);
    url.searchParams.set('code', code);
    $('#room-url').value = url.href;
    const admins = listAdmins(), activeCount = admins.filter(a => a.configured).length;
    $('#admin-list').innerHTML = admins.map(a => `<div class="course row between wrap"><div class="grow"><strong class="account-email">${esc(a.email)}</strong><p class="muted">${a.configured ? '設定済み' : '初回設定待ち'}${a.id === session.id ? '・ログイン中' : ''}</p></div><button class="btn danger small" data-account="${esc(a.id)}" ${a.configured && activeCount <= 1 ? 'disabled title="最後の設定済み管理者は削除できません"' : ''}>${a.configured ? '削除' : '招待を取り消す'}</button></div>`).join('');
  }
  $('#generate-room').addEventListener('click', () => {
    if (!confirm('新しいコードを発行しますか？ 現在のコードとスタッフのログインは無効になります。')) return;
    try { generateRoomCode(); toast('新しいルームコードを発行しました'); } catch(err) { toast(err.message); }
  });
  async function copy(value) {
    try { await navigator.clipboard.writeText(value); toast('コピーしました'); }
    catch { $('#room-url').select(); toast('自動コピーできません。表示されたコードまたはURLをコピーしてください。'); }
  }
  $('#copy-room').addEventListener('click', () => copy($('#room-code').textContent));
  $('#copy-url').addEventListener('click', () => copy($('#room-url').value));
  addForm.addEventListener('submit', e => {
    e.preventDefault(); $('#add-admin-error').textContent = '';
    try { addAdmin(addForm.elements.email.value); addForm.reset(); toast('管理者を追加しました'); }
    catch(err) { $('#add-admin-error').textContent = err.message; }
  });
  $('#admin-list').addEventListener('click', e => {
    const button = e.target.closest('[data-account]'); if (!button) return;
    selected = listAdmins().find(a => a.id === button.dataset.account); if (!selected) return;
    deleteForm.reset(); $('#delete-admin-error').textContent = '';
    $('#delete-admin-title').textContent = selected.configured ? '管理者を削除' : '招待を取り消す';
    $('#delete-admin-email').textContent = selected.email;
    $('#delete-password-label').textContent = selected.configured ? '削除対象の管理者のパスワード' : 'ログイン中の管理者のパスワード';
    confirmButton.textContent = selected.configured ? '削除する' : '取り消す';
    dialog.showModal();
  });
  $('#cancel-delete-admin').addEventListener('click', () => dialog.close());
  dialog.addEventListener('cancel', e => { if (confirmButton.disabled) e.preventDefault(); });
  dialog.addEventListener('close', () => { deleteForm.reset(); selected = null; });
  deleteForm.addEventListener('submit', async e => {
    e.preventDefault(); if (!selected || confirmButton.disabled) return;
    const target = selected;
    confirmButton.disabled = $('#cancel-delete-admin').disabled = true;
    $('#delete-admin-error').textContent = '';
    try {
      if (target.configured) {
        const result = await deleteAdmin(target.id, deleteForm.elements.password.value);
        if (result.self) { location.replace('admin-login.html'); return; }
      } else await cancelInvitation(target.id, deleteForm.elements.password.value);
      dialog.close(); toast(target.configured ? '管理者を削除しました' : '招待を取り消しました');
    } catch(err) { $('#delete-admin-error').textContent = err.message; }
    finally { confirmButton.disabled = $('#cancel-delete-admin').disabled = false; }
  });
  render(); subscribeAuth(render);
}
