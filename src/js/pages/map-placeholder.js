// 統合時にこのページとスクリプトは削除してよい。
import { setup, $ } from '../components/common.js';
import { role } from '../data/campus.js';
setup().then(ok => {
if (!ok) return;
$('#back').href = role() === 'admin' ? 'admin.html' : role() === 'staff' ? 'staff.html' : 'login.html';

}).catch(console.error);
