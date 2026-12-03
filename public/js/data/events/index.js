// 汇总所有事件。新增事件文件后，在这里 import 并加进 ALL 即可。
import { STORY_EVENTS } from './story.js';
import { WILD_EVENTS } from './wild.js';
import { TRAVEL } from './travel.js';
import { PARTY_EVENTS } from './party.js';
import { PATH_EVENTS } from './paths.js';
import { REGIONAL_EVENTS } from './regional.js';
import { MEME_EVENTS } from './memes.js';
import { EVOLUTION_EVENTS } from './evolution.js';
import { ROMANCE_EVENTS } from './romance.js';

const ALL = [...STORY_EVENTS, ...WILD_EVENTS, ...TRAVEL, ...PARTY_EVENTS, ...PATH_EVENTS, ...REGIONAL_EVENTS, ...MEME_EVENTS, ...EVOLUTION_EVENTS, ...ROMANCE_EVENTS];

export const EVENT_MAP = {};
for (const ev of ALL) {
  if (EVENT_MAP[ev.id]) console.warn('事件 id 重复：', ev.id);
  EVENT_MAP[ev.id] = ev;
}

export const TRAVEL_EVENTS = ALL.filter((e) => e.type === 'travel');
export const ALL_EVENTS = ALL;
