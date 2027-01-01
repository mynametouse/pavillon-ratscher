// planer: in garten.html before the program (bauen3d.py): window.LEICHT, the page's list of light pictures, becomes what core/assets.js asks (leicht.js)
import { leicht } from './leicht.js';
window.LEICHT = leicht(window.LEICHT, { wurzel: window.ASSET_BASE });
