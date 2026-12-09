import { mountBatchControls } from '../components/batchControls.js';
import { setup, $ } from '../components/common.js';
import { mountCounts } from '../components/counts.js';
import { subscribeData, startData } from '../data/campus.js';
setup('staff').then(ok => { if(ok) {mountBatchControls($('#main'));subscribeData(mountCounts($('#counts')));startData();} }).catch(console.error);
