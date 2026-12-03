// 入口
import { CONFIG } from './config.js';
import { initState, go } from './ui/app.js';
import { SVG_DEFS } from './ui/art.js';
import './ui/setup.js';
import './ui/journey.js';
import './ui/screens.js';

document.title = CONFIG.title;
document.body.insertAdjacentHTML('afterbegin', SVG_DEFS);
initState();
go('title');
