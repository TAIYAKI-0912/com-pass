import { setup, $ } from '../components/common.js';
import { mountCounts } from '../components/counts.js';
import { subscribeData } from '../data/campus.js';
if(setup('staff')) subscribeData(mountCounts($('#counts')));
