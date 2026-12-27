// planer: the program in the head of every page, before anything is painted (viz3/extra/planer-englisch/bauen.mjs puts it there with the addresses of the English tables).
import { SPRACHE } from './sprache.js';
window.SPRACHE = SPRACHE;
SPRACHE.start(window.SPRACHE_TAFELN || []);
