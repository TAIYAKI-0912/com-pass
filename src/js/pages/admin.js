import { mountAdminManagement } from './admin-management.js';
import { setup,$,esc,toast } from '../components/common.js';
import { readSession } from '../auth/mockAuth.js';
import { readData,subscribeData,saveCourse,deleteCourse } from '../data/campus.js';
import { mountCounts } from '../components/counts.js';
async function main() {
if(await setup('admin')) {
 $('#email').textContent=readSession().email;
 mountAdminManagement();
 const select=$('#department'), dialog=$('#course-dialog'), form=$('#course-form');let editing=null, editingDepartment=null;
 const renderCounts=mountCounts($('#counts'),true);
 function renderCourses(){const ds=readData().departments, old=select.value;select.innerHTML=ds.map(d=>`<option value="${esc(d.id)}">${esc(d.name)}</option>`).join('');if(ds.some(d=>d.id===old))select.value=old;const d=ds.find(d=>d.id===select.value);if(!d)return;$('#course-heading').textContent=`${d.name}の講座（${d.lectures.length}件）`;$('#course-list').innerHTML=d.lectures.map(c=>`<article class="card stack"><div class="row between"><h3>${esc(c.title)}</h3><small>${esc(c.duration)}</small></div><p class="muted">${esc(c.desc)}</p><div class="row"><button class="btn small" data-edit="${esc(c.id)}">編集</button><button class="btn danger small" data-delete="${esc(c.id)}">削除</button></div></article>`).join('')||'<p class="card muted">講座がまだ登録されていません。</p>';}
 function renderSurveys(){const {surveys}=readData(),avg=surveys.length?(surveys.reduce((sum,s)=>sum+s.rating,0)/surveys.length).toFixed(1):'—';$('#surveys').innerHTML=`<div class="stats"><div class="card row between"><small>回答総数</small><strong>${surveys.length}件</strong></div><div class="card row between"><small>平均満足度</small><strong>${avg}/5.0</strong></div></div>${surveys.map(s=>`<article class="card stack"><div class="row between"><strong>${esc(s.departmentName)}</strong><small>${esc(new Date(s.submittedAt).toLocaleString('ja-JP'))}</small></div><span class="star-text">${'★'.repeat(s.rating)}${'☆'.repeat(5-s.rating)}</span><p>${esc(s.comment||'（コメントなし）')}</p></article>`).join('')||'<p class="card muted">アンケート回答はまだありません。</p>'}`;}
 function render(){renderCourses();renderCounts();renderSurveys();}
 function openCourse(c){editing=c?.id??null;editingDepartment=select.value;form.reset();form.elements.title.value=c?.title??'';form.elements.duration.value=c?.duration??'30分';form.elements.description.value=c?.desc??'';$('#dialog-title').textContent=editing?'講座を編集':'講座を追加';$('#course-error').textContent='';dialog.showModal();}
 document.querySelectorAll('[data-tab]').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('[data-tab]').forEach(t=>{t.setAttribute('aria-selected',String(t===b));$('#'+t.dataset.tab).hidden=t!==b;});}));
 select.addEventListener('change',renderCourses);$('#add-course').addEventListener('click',()=>openCourse());$('#cancel-course').addEventListener('click',()=>dialog.close());
 $('#course-list').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=readData().departments.find(d=>d.id===select.value);if(b.dataset.edit)openCourse(d.lectures.find(c=>c.id===b.dataset.edit));if(b.dataset.delete&&confirm('本当に削除しますか？')){try{deleteCourse(d.id,b.dataset.delete);renderCourses();toast('講座を削除しました');}catch(err){toast(err.message);}}});
 form.addEventListener('submit',e=>{e.preventDefault();try{saveCourse(editingDepartment,{id:editing,title:form.elements.title.value,duration:form.elements.duration.value,description:form.elements.description.value});dialog.close();renderCourses();toast('講座を保存しました');}catch(err){$('#course-error').textContent=err.message;}});
 render();subscribeData(render);
}

}
void main().catch(console.error);
