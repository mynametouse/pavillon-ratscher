// the workbench page of the holes (gg/gg_loch.js): one place at several depths and heights of the eye
//   node tools/werkbank/skizze_bild.mjs loch bild="LOCH.bild()"
import { WB } from './buehne.js';
import { GGLOCH } from '../../viz3/src/gg/gg_loch.js';
const F = GGLOCH.feld(WB.mat(GGLOCH.MAT));
WB.scene.add(F.g);
WB.sonne(0, 0, 4);
WB.kasten([0.45, 0.55, -0.05, 0.05, 0, 1.75], { color: 0x3a5f8a });
WB.kasten([-0.62, -0.58, 0.28, 0.32, -0.02, 1.0], { color: 0x9a7348 });
const loch = (tief, voll = 0, stoff = null) => {
  F.leer();
  F.setze('a', { x0: -0.2, x1: 0.14, y0: 0.2, y1: 0.54, z: 0, tief, voll, stoff });
  F.setze('b', { x0: -1.2, x1: -0.86, y0: 0.2, y1: 0.54, z: 0, tief: tief * 0.6, voll: 0, stoff: null });
  F.setze('c', { x0: -1.4, x1: 0.6, y0: -1.8, y1: -0.8, z: 0, tief: 0.5 * tief, voll: 0, stoff: null });
};
const blick = (von, tief, voll, stoff, text) => ({
  vor: () => {
    loch(tief, voll, stoff);
    F.takt(von);
  },
  von,
  nach: [-0.3, -0.2, 0],
  fov: 40,
  text,
});
window.LOCH = {
  bild: () =>
    WB.tafel(
      [
        blick([1.8, -3.4, 1.7], 0.15, 0, null, '15 cm'),
        blick([1.8, -3.4, 1.7], 0.5, 0, null, '50 cm'),
        blick([1.8, -3.4, 1.7], 0.9, 0, null, '90 cm'),
        blick([1.8, -3.4, 1.7], 0.9, 0.55, 'beton', 'Beton 55 cm'),
        blick([1.8, -3.4, 1.7], 0.9, 0.86, 'beton', 'Beton voll'),
        blick([-2.4, 3, 3.2], 0.9, 0.1, 'schotter', 'von Norden, Schotter'),
      ],
      3
    ),
};
window.FERTIG = true;
