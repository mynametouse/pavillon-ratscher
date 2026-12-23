// ===================== natur-innen: the materials of walls, ceilings and floors inside (INNENRAUMMAT) =====================
// Asked for by gbau/gb_3d.js mat() for the keys gbau/gb_innen_raum.js uses. The page's photographs in other colours and dimmed for a room (dimIndoor, as the
// garden buildings' inner walls). All with the same two numbers as the bungalow's ceiling (garden/garten_kit.js KM.ceil): they are part of the shader program,
// other ones would each make a new one; what light comes from below is that of floor and walls, not the brown of the ground.
import * as THREE from 'three';
import { ANISO, dimIndoor, pbrMat, plain } from '../core/assets.js';
import { boardMat } from '../garden/site_base.js';
// hand-made clay tiles, 20 cm, each its own burn, pale joints – painted once
function fliesenBild() {
  const c = document.createElement('canvas'),
    w = (c.width = 512),
    h = (c.height = 512),
    q = c.getContext('2d');
  let s0 = 63;
  const R = () => (s0 = (s0 * 16807) % 2147483647) / 2147483647;
  R.r = (a, b) => a + (b - a) * R();

  q.fillStyle = '#b3a48e';
  q.fillRect(0, 0, w, h);
  const n = 4,
    s = w / n;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const x = i * s + 3,
        y = j * s + 3,
        k = R.r(0.84, 1.12),
        c = [172 * k, (104 + R.r(-9, 12)) * k, 76 * k];
      q.fillStyle = `rgb(${c.map(v => Math.round(v)).join(',')})`;
      q.beginPath();
      q.roundRect(x, y, s - 6, s - 6, 5);
      q.fill();
      q.save();
      q.clip();
      for (let m = 0; m < 7; m++) {
        const gx = x + R() * s,
          gy = y + R() * s,
          r = R.r(20, 60),
          g = q.createRadialGradient(gx, gy, 0, gx, gy, r);
        g.addColorStop(0, `rgba(${R() > 0.5 ? '226,164,120' : '92,44,28'},0.2)`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        q.fillStyle = g;
        q.fillRect(x, y, s, s);
      }
      for (let m = 0; m < 260; m++) {
        q.fillStyle = `rgba(${R() > 0.5 ? '240,200,164' : '70,34,22'},${R.r(0.05, 0.25)})`;
        q.fillRect(x + R() * s, y + R() * s, R.r(1, 2.4), R.r(1, 2.4));
      }
      q.restore();
      q.strokeStyle = 'rgba(60,34,22,0.35)';
      q.lineWidth = 1.6;
      q.stroke();
    }

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / 0.8, 1 / 0.8);
  t.anisotropy = ANISO;
  return t;
}
export const INNENRAUMMAT = (() => {
  const K = [0.9, 0.85];
  const brett =
    (hex, vertikal = true, w = 0.12) =>
    () =>
      dimIndoor(boardMat(hex, w, vertikal, { wear: 0.03 }), ...K);
  const foto =
    (name, r, g, b, o = {}) =>
    () => {
      const m = pbrMat(name, Object.assign({ fallback: o.f || 0xe6dac6, nrm: o.nrm ?? 0.5 }, o));
      m.color.setRGB(r, g, b);
      return dimIndoor(m, ...K);
    };
  return {
    iw_bretter: brett(0xe0c8a2),
    iw_weiss: brett(0xf3efe4),
    iw_salbei: brett(0xa9b49a),
    iw_blau: brett(0x8ea3b0),
    iw_putz: foto('clay', 1.45, 1.46, 1.42, { nrm: 0.3, tile: [2.2, 2.2] }),
    iw_lehm: foto('clay', 0.86, 0.66, 0.44, { nrm: 0.8, tile: [1.3, 1.3] }),
    ic_weiss: brett(0xf4f1e8, false, 0.1),
    ic_hell: brett(0xe6c798, false, 0.1),
    // v25-drinnen: boards nobody has treated – pale and honey-coloured inside; grey is only what sun and rain get at ('boden', the terrace's)
    diele_innen: foto('larch', 0.9, 0.71, 0.5, { tile: [1.2, 1.2], nrm: 0.6, rough: 0.92, f: 0xc3a27a }),
    ib_geoelt: foto('larch', 0.8, 0.56, 0.36, { tile: [1.2, 1.2], nrm: 0.5, rough: 0.6, f: 0xb5814f }),
    ib_hell: foto('larch', 1.28, 1.2, 1.06, { tile: [1.2, 1.2], nrm: 0.4, rough: 0.8, f: 0xd8c6a8 }),
    ib_dunkel: foto('larch', 0.3, 0.2, 0.135, { tile: [1.2, 1.2], nrm: 0.5, rough: 0.55, f: 0x5d4533 }),
    ib_fliesen: () => dimIndoor(plain({ map: fliesenBild(), roughness: 0.78 }), ...K),
    il_natur: brett(0xd8b07c, true, 0.3),
    il_weiss: brett(0xf6f3ea, true, 0.3),
  };
})();
