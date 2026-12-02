// 入口
import { CONFIG } from './config.js';
import { initState, go } from './ui/app.js';
import './ui/setup.js';
import './ui/journey.js';
import './ui/screens.js';

document.title = CONFIG.title;
initState();
go('title');
