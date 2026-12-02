import { setup, $ } from '../components/common.js';
import { getAdminLoginMode, signInAdmin, setInitialPassword } from '../auth/mockAuth.js';
setup();
const form = $('#login-form'), {email, password, confirmation} = form.elements;
const submit = $('#login-submit'), back = $('#back-email');
let mode = null, pending = false;
function reset() {
  mode = null; email.readOnly = false; password.value = confirmation.value = '';
  password.required = confirmation.required = false;
  password.disabled = confirmation.disabled = true;
  $('#password-step').hidden = $('#confirmation-field').hidden = $('#setup-note').hidden = back.hidden = true;
  submit.textContent = '次へ'; $('#error').textContent = ''; email.focus();
}
back.addEventListener('click', reset);
form.addEventListener('submit', async e => {
  e.preventDefault(); if (pending) return; $('#error').textContent = '';
  try {
    if (!mode) {
      mode = getAdminLoginMode(email.value);
      const first = mode === 'setup';
      email.readOnly = true; $('#password-step').hidden = back.hidden = false;
      password.disabled = false; password.required = true;
      password.autocomplete = first ? 'new-password' : 'current-password';
      confirmation.disabled = !first; confirmation.required = first;
      $('#confirmation-field').hidden = $('#setup-note').hidden = !first;
      $('#password-label').textContent = first ? '新しいパスワード' : 'パスワード';
      submit.textContent = first ? 'パスワードを設定してログイン' : 'ログイン';
      password.focus(); return;
    }
    pending = submit.disabled = back.disabled = true;
    if (mode === 'setup') await setInitialPassword(email.value, password.value, confirmation.value);
    else await signInAdmin(email.value, password.value);
    location.href = 'admin.html';
  } catch (err) { $('#error').textContent = err.message; }
  finally { pending = submit.disabled = back.disabled = false; }
});
