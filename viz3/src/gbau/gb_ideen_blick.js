// ===================== natur-ideen 8: where one stands to see a garden at its best (GBIDBLICK, pure) =====================
// Falko, 23.12.2026: „… um einfach mal ein Gefühl dafür zu bekommen, wie es ist, Zeit in dem Garten zu verbringen“. A garden drawn by the generator
// (gb_ideen.js), the site it was drawn for and the plant data → the place on foot from which the piece that carries it stands in the middle of the
// picture, with much of what is lovely round it and a path at one's feet. In the coordinates of the drawing (gg/gg_fertig.js turns them).
//   GBIDBLICK.platz(garten, { site, db, zeig: 'feuerrund', abend, ausser: [x, y], sicht: 'vorn' | 'hinten' }) → { x, y, yaw } or null
//   GBIDBLICK.lichter(garten)  how many things in it give light
import { GBFORM as F } from './gb_form.js';
import { GBNATUR as N } from './gb_natuerlich.js';
import { GPMODEL } from '../gplan/gplan_model.js';
export const GBIDBLICK = (() => {
  const RAD = Math.PI / 180,
    LICHT = /latern|licht|leucht|feuer|glaes|kette|kerze|fackel/,
    weit = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]),
    r2 = v => Math.round(v * 100) / 100,
    n360 = a => ((a % 360) + 360) % 360,
    kompass = (a, b) => n360(Math.atan2(b[0] - a[0], b[1] - a[1]) / RAD);
  // does the straight line a–b cross this outline?
  const quer = (a, b, Q) =>
    Q.some((p, i) => {
      const q = Q[(i + 1) % Q.length],
        o = (u, v, w) => (v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0]);
      return o(a, b, p) * o(a, b, q) < 0 && o(p, q, a) * o(p, q, b) < 0;
    });
  const was = it => (it.o && it.o.moebel && it.o.moebel[0] ? it.o.moebel[0].d : it.typ),
    lichter = g => g.items.filter(it => LICHT.test(was(it))).length;
  // what a free form is worth in the picture
  const WERT = {
    'beet-frei': 2,
    'teich-frei': 3,
    'hecke-frei': 0.8,
    'mauer-frei': 1.2,
    'wiese-frei': 0.7,
    'huegel-frei': 1.2,
  };
  function platz(g, { site, db, zeig, abend = false, ausser = null, sicht = '' }) {
    const haupt = g.items.filter(it => it.st === zeig);
    if (!haupt.length) return null;
    // sicht 'vorn': the seat itself from where it looks to; 'hinten': over the seat onto what it looks at (a pond)
    const sitz = sicht && haupt.find(it => /bank|sessel|liege|stuhl/.test(was(it))),
      front = sitz ? sitz.az - 90 : 0,
      seite = p => Math.abs(((kompass([sitz.x, sitz.y], p) - front + 540) % 360) - 180);
    const m =
        sitz && sicht === 'vorn'
          ? [sitz.x, sitz.y]
          : haupt.reduce((s, it) => [s[0] + it.x / haupt.length, s[1] + it.y / haupt.length], [0, 0]),
      E = N.umfeld(site),
      frei = g.items
        .filter(it => it.o && it.o.f)
        .map(it => {
          const U = F.welt(it, F.umriss(it.o.f, { q: 0.5 }));
          return { it, U, c: F.mitte(U) };
        }),
      fest = frei.filter(e => /^(beet|hecke|teich|mauer|huegel|zaun)-frei$/.test(e.it.typ)),
      wege = frei.filter(e => e.it.typ === 'weg-frei'),
      hoch = frei.filter(e => e.it.typ === 'wiese-frei' && ['hoch', 'mohn'].includes(e.it.o.wiese)),
      dinge = g.items.filter(it => !(it.o && it.o.f)),
      art = id => db && db.byId.get(id),
      baeume = [
        ...site.trees.map(t => [t[0], t[1], 0.5]),
        ...g.pflanzen.filter(p => art(p.id) && GPMODEL.isTree(art(p.id))).map(p => [p.x, p.y, 0.35]),
        ...g.pflanzen.filter(p => art(p.id) && art(p.id).schicht === 'strauch').map(p => [p.x, p.y, 0.9]),
      ];
    let best = null;
    for (const r of [4.6, 5.4, 6.3, 7.4, 8.6])
      for (let a = 0; a < 360; a += 7.5) {
        const p = [m[0] + Math.sin(a * RAD) * r, m[1] + Math.cos(a * RAD) * r],
          yaw = kompass(p, m);
        if (E.klar(p[0], p[1]) < 0.7 || E.innen(p[0], p[1]) < 1.2) continue;
        if (fest.some(e => F.drin(e.U, p[0], p[1]) || (e.it.typ === 'hecke-frei' && quer(p, m, e.U)))) continue;
        if (sitz && (sicht === 'vorn' ? seite(p) > 48 : seite(p) < 128)) continue;
        // (nothing right before one's nose)
        if (
          dinge.some(it => {
            const d = weit([it.x, it.y], p);
            return d < 1.3 || (d < 2.3 && Math.abs(((kompass(p, [it.x, it.y]) - yaw + 540) % 360) - 180) < 32);
          })
        )
          continue;
        if (site.buildings.some(b => quer(p, m, b.foot))) continue;
        if (baeume.some(t => N.randD([p, m], t[0], t[1], true) < t[2] || weit(t, p) < 1.6)) continue;
        if (ausser && weit(ausser, p) < 2.5) continue;
        const imBild = (x, y, von = 1.5, bis = 17) => {
          const d = weit([x, y], p),
            da = Math.abs(((kompass(p, [x, y]) - yaw + 540) % 360) - 180);
          return d > von && d < bis && da < 33 ? 1 - 0.035 * d : 0;
        };
        let w = 0;
        for (const it of dinge)
          w += imBild(it.x, it.y) * (it.typ === 'rosenbogen' ? 3 : LICHT.test(was(it)) ? (abend ? 2.4 : 0.8) : 1);
        for (const e of frei) w += imBild(e.c[0], e.c[1], 1) * (WERT[e.it.typ] || 0);
        for (const t of g.pflanzen) w += imBild(t.x, t.y) * 0.5;
        if (wege.some(e => F.drin(e.U, p[0], p[1]))) w += 2;
        // tall beds between here and there hide it
        for (const e of fest) if (e.it.typ === 'beet-frei' && quer(p, m, e.U)) w -= 2;
        if (hoch.some(e => F.drin(e.U, p[0], p[1]))) w -= 2.5;
        // (true headings: the garden's own „up“ points 23.5° east of north)
        const echt = n360(yaw + 23.5);
        if (abend && echt > 255 && echt < 350) w += 1.5; // the last glow behind it
        if (!abend && echt > 200 && echt < 300) w -= 1.5; // (into the low sun)
        w -= 0.12 * Math.abs(r - 6);
        if (!best || w > best.w) best = { w, p, yaw };
      }
    return best ? { x: r2(best.p[0]), y: r2(best.p[1]), yaw: Math.round(best.yaw) } : null;
  }
  return { platz, lichter };
})();
if (typeof window !== 'undefined') window.GBIDBLICK = GBIDBLICK;
