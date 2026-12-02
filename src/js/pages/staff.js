import { setup, $ } from '../components/common.js';
import { mountCounts } from '../components/counts.js';
import { subscribeData } from '../data/campus.js';
setup('staff').then(ok => { if(ok) subscribeData(mountCounts($('#counts'))); }).catch(console.error);
