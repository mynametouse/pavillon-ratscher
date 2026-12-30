// ===================== tempo: the ground's two sheets (garden/env.js, 3072 pixels wide) are painted in a fraction of the time (BODENMALEN) =====================
//   BODENMALEN.korn(g, p, farbe)   the grain of the land around: one tile of 80 m, laid nine times, each time turned or mirrored – they were 105,000 single specks
//   BODENMALEN.nah(g, L, rand)     a blur works on the whole sheet, however small the shape: until g.restore() it keeps to the box round the points L, rand pixels wider
import * as THREE from 'three';
import { rnd, rr } from '../../core/zufall.js';
export const BODENMALEN = (() => {
  function korn(g, p, farbe, zaehl = p) {
    const n = 1024,
      c = document.createElement('canvas'),
      k = c.getContext('2d'),
      F = new THREE.Color();
    c.width = c.height = n;
    k.fillStyle = farbe;
    k.fillRect(0, 0, n, n);
    k.globalAlpha = 0.4;
    for (let i = 0; i < (n * n) / 90; i++) {
      F.set(farbe).offsetHSL(rr(-0.025, 0.025), rr(-0.08, 0.06), rr(-0.08, 0.08));
      k.fillStyle = '#' + F.getHexString();
      k.fillRect(rnd() * n, rnd() * n, rr(1, 3), rr(1, 4));
    }
    rnd.vor(7 * (Math.ceil((zaehl * zaehl) / 90) - Math.ceil((n * n) / 90))); // (the single specks took so many: what is built after stands as it did; zaehl: … on a sheet of so many points)
    let lage = 0;
    for (let y = 0; y < p; y += n)
      for (let x = 0; x < p; x += n, lage += 3) {
        g.save();
        g.translate(x + n / 2, y + n / 2);
        g.rotate(((lage & 3) * Math.PI) / 2);
        if (lage & 4) g.scale(-1, 1);
        g.drawImage(c, -n / 2, -n / 2);
        g.restore();
      }
    c.width = c.height = 1; // gives its memory back
  }
  function nah(g, L, rand) {
    const X = L.map(q => q[0]),
      Y = L.map(q => q[1]),
      x = Math.min(...X) - rand,
      y = Math.min(...Y) - rand;
    g.save();
    g.beginPath();
    g.rect(x, y, Math.max(...X) + rand - x, Math.max(...Y) + rand - y);
    g.clip();
  }
  return { korn, nah };
})();
