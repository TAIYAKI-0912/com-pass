import { setup, $ } from '../components/common.js';
import { signInStaff } from '../auth/mockAuth.js';
setup();
const form=$('#login-form');form.elements.code.value=new URLSearchParams(location.search).get('code')??'';
form.addEventListener('submit',e=>{e.preventDefault();try{signInStaff(form.elements.code.value);location.href='staff.html';}catch(err){$('#error').textContent=err.message;}});
