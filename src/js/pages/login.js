import { setup, $ } from '../components/common.js';
import { signInStaff } from '../auth/mockAuth.js';
async function main() {
if (!await setup()) return;
const form=$('#login-form');form.elements.code.value=new URLSearchParams(location.search).get('code')??'';
form.addEventListener('submit',async e=>{e.preventDefault();try{await signInStaff(form.elements.code.value);location.href='staff.html';}catch(err){$('#error').textContent=err.message;}});

}
void main().catch(console.error);
