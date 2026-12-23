// ===================== v25-roboter 3: the material of the garden's helpers (ROBBILD) =====================
// One picture for all of them, painted beside the page (lazy/roboter.js, pflege/rob_bild_rein.js; without a worker in slices of three milliseconds between the
// frames), and the standard program of the water devices (map, roughness, metal). Until it is there every field stands in its middle colour. Written
// words come last, in the browser's own type.
//   ROBBILD.fest()   the material 'rob' of gbau/gb_3d.js        ROBBILD.S   { fertig, ms }        ROBBILD.bereit   a promise: painted (tests, card pictures)
import * as THREE from 'three';
import { BASE } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty, plain } from '../core/assets.js';
import { ROBFORM } from './rob_form.js';
import { ROBMAL } from './rob_bild_rein.js';
export const ROBBILD = (() => {
  const { N, FELD } = ROBFORM,
    S = { ms: 0, fertig: false, werk: '' };
  let T = null,
    fertig;
  const bereit = new Promise(r => (fertig = r));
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
  // a small picture for the first moments: every field in one colour
  function zuerst(q, p) {
    for (const [k, [x, y, w, h]] of Object.entries(FELD)) {
      const n = k === 'farben' ? 64 : 1;
      for (let i = 0; i < n; i++) {
        const s = n > 1 ? (i + 0.5) / n : 0.55,
          c = ROBMAL.MALEN[k](s, 0.55, x + w * s, y + h * 0.45);
        q.fillStyle = `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
        q.fillRect(x + (w / n) * i, y, w / n, h);
        p.fillStyle = `rgb(255,${(c[3] * 255) | 0},${(c[4] * 255) | 0})`;
        p.fillRect((x + (w / n) * i) / 2, y / 2, w / n / 2, h / 2);
      }
    }
  }
  function bilder() {
    if (T) return T;
    const mach = n => {
        const c = document.createElement('canvas');
        c.width = c.height = n;
        return [c, c.getContext('2d')];
      },
      [c, q] = mach(N),
      [d, p] = mach(N / 2),
      map = new THREE.CanvasTexture(c),
      orm = new THREE.CanvasTexture(d),
      t0 = performance.now();
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    map.name = 'roboter';
    orm.name = 'roboter rauheit';
    zuerst(q, p);
    schreibe(q);
    const zeige = M => {
      q.putImageData(new ImageData(M.farbe, N, N), 0, 0);
      p.putImageData(new ImageData(M.orm, N / 2, N / 2), 0, 0);
      schreibe(q);
      map.needsUpdate = orm.needsUpdate = true;
      S.fertig = true;
      S.ms = Math.round(performance.now() - t0);
      markDirty();
      fertig(S.ms);
    };
    // no worker here (a page that forbids it): a little between the frames
    const selbst = () => {
      if (S.werk === 'selbst') return;
      S.werk = 'selbst';
      const M = ROBMAL.maler(),
        ab = KERN.tick(() => {
          if (!M.schritt(3)) return;
          ab();
          zeige(M);
        }, 'pflege/rob_bild');
    };
    try {
      const W = new Worker(new URL('lazy/roboter.js', new URL(BASE, document.baseURI)).href, { type: 'module' });
      S.werk = 'nebenher';
      W.onmessage = e => {
        W.terminate();
        if (e.data.fehler) selbst();
        else zeige(e.data);
      };
      W.onerror = () => {
        W.terminate();
        selbst();
      };
      W.postMessage(1);
    } catch (e) {
      selbst();
    }
    return (T = { map, orm });
  }
  const fest = () => {
    const { map, orm } = bilder(),
      m = plain({ color: 0xffffff, map, roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1 });
    m.name = 'rob';
    return m;
  };
  // … with a colour at every corner: soil that gets dark where it is wet (pflege/rob_leben_beet.js)
  let E = null;
  const erde = () => {
    if (E) return E;
    E = fest();
    E.vertexColors = true;
    E.name = 'rob erde';
    return E;
  };
  return { fest, erde, bilder, bereit, S };
})();
window.ROBBILD = ROBBILD;
