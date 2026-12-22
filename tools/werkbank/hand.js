// The workbench page of the figures: poses and grips as contact sheets (see README.md). window.HAND holds the calls for bild.py.
import { WB } from './buehne.js';
import { GGHAND } from '../../viz3/src/gg/gg_hand.js';
GGHAND.umgebung({ scene: WB.scene, lade: WB.lade, boden: WB.boden, dirty: WB.dirty, mat: WB.mat, cam: null, schatten: true });
const IDS = ['falko', 'christoph', 'sarah', 'ronald'];
const FIG = IDS.map(id => GGHAND.figur(id));
const warte = async () => {
  for (let i = 0; i < 600 && !FIG.every(f => f.da() || f.fehler); i++) await new Promise(r => setTimeout(r, 50));
};
const HAND = {
  FIG,
  // all four side by side
  alle() {
    FIG.forEach((f, i) => {
      f.stelle(i * 0.9 - 1.35, 0, 0, 180);
      f.takt(0);
    });
    WB.scene.updateMatrixWorld(true);
    WB.blick([0, -5.2, 1.5], [0, 0, 0.95], 32);
    WB.bild();
    return FIG.map(f => f.rig && f.rig.mass);
  },
};
window.HAND = HAND;
warte().then(() => {
  HAND.alle();
  window.FERTIG = true;
});
