import { batchInfo, flushData, discardData, subscribeData, connectionInfo, reconnectData } from '../data/campus.js';
import { toast } from './common.js';

// 管理者はどのタブからも、スタッフは人数画面から更新できる。
export function mountBatchControls(root) {
  const panel=document.createElement('section');
  panel.className='card stack';
  panel.innerHTML=`<div class="row between wrap"><h3>データ更新</h3><strong data-batch-state></strong></div>
    <p class="muted" data-batch-detail role="status"></p>
    <p data-batch-message role="status"></p>
    <div class="row wrap"><button class="btn primary" data-batch-save>データを更新</button>
    <button class="btn small" data-batch-discard>未保存の変更を破棄</button>
    <button class="btn small" data-batch-reconnect>再接続</button></div>
    <p class="muted">最初の変更から10分で自動更新します。ローカルの変更はFirebaseに自動同期されません。</p>`;
  root.firstElementChild.after(panel);
  const get=name=>panel.querySelector(`[data-batch-${name}]`);
  function render(){
    const s=batchInfo(), c=connectionInfo();
    get('state').textContent=s.saving?'更新中…':s.needsData?'未保存の変更あり':'未保存の変更なし';
    get('state').style.color=s.needsData?'#b45309':'#047857';
    const remaining=s.nextSaveAt===null?'':`・自動更新まで ${Math.ceil(Math.max(0,s.nextSaveAt-Date.now())/1000/60)}分`;
    get('detail').textContent=`${c.connected?'Firebase接続中':'ローカル表示'}・${s.count}学科（Firebase ${s.remoteCount}学科）${remaining}`;
    get('message').textContent=s.message;
    get('save').disabled=s.saving||!s.needsData||s.uncertain;
    get('discard').disabled=s.saving||!s.needsData;
    get('reconnect').disabled=s.saving;
  }
  get('save').addEventListener('click',async()=>{try{await flushData();toast(batchInfo().message);}catch(e){toast(e.message);}});
  get('discard').addEventListener('click',()=>{if(confirm('未保存の変更をすべて破棄しますか？'))discardData();});
  get('reconnect').addEventListener('click',reconnectData);
  subscribeData(render);setInterval(render,1000);render();
}
