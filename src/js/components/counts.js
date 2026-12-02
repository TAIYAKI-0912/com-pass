import { readData, role, updateCurrentCount, updateStaffCount } from '../data/campus.js';
import { esc, badge, meter, countText, toast } from './common.js';
function stepper(d, field, title, max, min){const n=d[field];return `<div class="stepper stack"><small>${title}</small><div class="row between"><button class="btn" data-field="${field}" data-id="${esc(d.id)}" data-delta="-1" aria-label="${esc(d.name)}の${title}を減らす" ${n<=min?'disabled':''}>−</button><strong>${n}</strong><button class="btn" data-field="${field}" data-id="${esc(d.id)}" data-delta="1" aria-label="${esc(d.name)}の${title}を増やす" ${n>=max?'disabled':''}>＋</button></div></div>`;}
export function mountCounts(root, allowCapacity=false){
 const admin=allowCapacity&&role()==='admin';
 function render(){root.innerHTML=readData().departments.map(d=>`<article class="card stack"><div class="row between wrap"><div class="row"><i class="dot" style="background:${esc(d.accentColor)}"></i><h3>${esc(d.name)}</h3><small>${countText(d)}</small></div>${badge(d)}</div>${meter(d)}<div class="count-grid">${stepper(d,'current','参加人数',999,0)}${admin?stepper(d,'staffCount','スタッフ数',20,1):''}</div></article>`).join('');}
 root.addEventListener('click',e=>{const b=e.target.closest('button[data-field]');if(!b)return;try{const change=b.dataset.field==='current'?updateCurrentCount:admin&&b.dataset.field==='staffCount'?updateStaffCount:null;if(!change)return;change(b.dataset.id,Number(b.dataset.delta));render();toast('人数を更新しました');}catch(err){toast(err.message);}});
 render();return render;
}
