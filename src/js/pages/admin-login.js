import { setup, $ } from '../components/common.js';
import { signInAdmin, resetAdminPassword, authErrorMessage, readAdminSession } from '../auth/firebaseAdmin.js';
async function main() {
  if (!await setup()) return;
  if (readAdminSession()) { location.replace('admin.html'); return; }
  const form = $('#login-form'), { email, password } = form.elements;
  const submit = $('#login-submit'), reset = $('#reset-password');
  let pending = false;
  function busy(value) { pending = submit.disabled = reset.disabled = value; }
  function clear() { $('#error').textContent = $('#notice').textContent = ''; }
  form.addEventListener('submit', async e => {
    e.preventDefault(); if (pending) return; clear(); busy(true);
    try { await signInAdmin(email.value, password.value); location.replace('admin.html'); }
    catch (error) { $('#error').textContent = authErrorMessage(error); password.value = ''; }
    finally { busy(false); }
  });
  reset.addEventListener('click', async () => {
    if (pending || !email.reportValidity()) return;
    clear(); busy(true);
    try {
      await resetAdminPassword(email.value);
      $('#notice').textContent = '登録済みの場合、パスワード設定用のメールが送信されます。受信箱を確認してください。';
    } catch (error) {
      if (error.code === 'auth/user-not-found') $('#notice').textContent = '登録済みの場合、パスワード設定用のメールが送信されます。受信箱を確認してください。';
      else $('#error').textContent = authErrorMessage(error);
    } finally { busy(false); }
  });
}
void main().catch(console.error);
