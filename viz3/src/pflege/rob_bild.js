// ===================== v25-roboter 3: the material of the garden's helpers (ROBBILD) =====================
// One picture for all of them (painted in slices by pflege/rob_bild_rein.js while the garden is drawn on: three milliseconds a frame), the standard program of the
// water devices (map, roughness, metal). Written words come last, in the browser's own type.
import * as THREE from 'three';
import { KERN } from '../core/kern.js';
import { markDirty, plain } from '../core/assets.js';
import { ROBFORM } from './rob_form.js';
import { ROBMAL } from './rob_bild_rein.js';
export const ROBBILD = (() => {
  const { N, FELD } = ROBFORM,
    S = { ms: 0, schritte: 0, fertig: false };
  let T = null;
  function schreibe(q) {
    q.textAlign = 'center';
    q.textBaseline = 'middle';
    for (const [f, s, t, px, text, farbe, fett] of ROBMAL.schrift) {
      const [x, y, w, h] = FELD[f];
      q.font = `${fett} ${px}px system-ui, "Segoe UI", sans-serif`;
      q.fillStyle = farbe;
      q.fillText(text, x + w * s, y + h * (1 - t), w * 0.9);
    }
  }
  function bilder() {
    if (T) return T;
    const mach = n => {
        const c = document.createElement('canvas');
        c.width = c.height = n;
        return [c, c.getContext('2d')];
      },
      M = ROBMAL.maler(),
      [c, q] = mach(N),
      [d, p] = mach(N / 2),
      map = new THREE.CanvasTexture(c),
      orm = new THREE.CanvasTexture(d);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    map.name = 'roboter';
    orm.name = 'roboter rauheit';
    const zeige = fertig => {
      q.putImageData(new ImageData(M.farbe, N, N), 0, 0);
      p.putImageData(new ImageData(M.orm, N / 2, N / 2), 0, 0);
      if (fertig) schreibe(q);
      map.needsUpdate = orm.needsUpdate = true;
      markDirty();
    };
    zeige(false);
    const ab = KERN.tick(() => {
      const t0 = performance.now(),
        f = M.schritt(3);
      S.schritte++;
      S.ms += performance.now() - t0;
      if (!f) return;
      ab();
      zeige(true);
      S.fertig = true;
    }, 'pflege/rob_bild');
    return (T = { map, orm });
  }
  const fest = () => {
    const { map, orm } = bilder(),
      m = plain({ color: 0xffffff, map, roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1 });
    m.name = 'rob';
    return m;
  };
  return { fest, bilder, S };
})();
window.ROBBILD = ROBBILD;
