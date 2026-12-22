// The workbench page of the figures: poses and grips as contact sheets (see README.md). window.HAND holds the calls for bild.py.
import { WB } from './buehne.js';
import { GGHAND } from '../../viz3/src/gg/gg_hand.js';
GGHAND.umgebung({ scene: WB.scene, lade: WB.lade, boden: WB.boden, dirty: WB.dirty, mat: WB.mat, cam: null, schatten: true });
const IDS = ['falko', 'christoph', 'sarah', 'ronald'];
const FIG = IDS.map(id => GGHAND.figur(id));
const warte = async () => {
  for (let i = 0; i < 600 && !FIG.every(f => f.da() || f.fehler); i++) await new Promise(r => setTimeout(r, 50));
};
const ruhig = ms => new Promise(r => setTimeout(r, ms));
let stuetzen = [];
const nurEine = f => FIG.forEach(x => (x.g.visible = x === f));
const HAND = {
  FIG,
  // all four side by side
  alle() {
    FIG.forEach((f, i) => {
      f.g.visible = true;
      f.stelle(i * 0.9 - 1.35, 0, 0, 180);
      f.ruhe();
      f.takt(0);
    });
    WB.scene.updateMatrixWorld(true);
    WB.blick([0, -5.2, 1.5], [0, 0, 0.95], 32);
    WB.bild();
    return FIG.map(f => f.fehler || (f.rig && f.rig.mass));
  },
  // the hands from close up: every finger pose round a handle (radius r) – from the palm side and from the back
  finger(sd = 'R', r = 0.015, namen = ['greif', 'rund', 'faust', 'abzug', 'haken', 'spitz', 'flach', 'locker'], wer = 0) {
    const f = FIG[wer],
      T = WB.THREE;
    nurEine(f);
    for (const m of stuetzen.splice(0)) WB.scene.remove(m);
    f.stelle(0, 0, 0, 0);
    f.ruhe();
    f.takt(0);
    const R = f.rig,
      k = sd === 'L' ? -1 : 1,
      P = new T.Vector3(-0.22 * k, 1.15, 0.42),
      z = [],
      rohr = new T.Mesh(new T.CylinderGeometry(r, r, 0.4, 16), WB.mat({ color: 0xd9a441 }));
    WB.scene.add(rohr);
    stuetzen.push(rohr);
    for (const seite of [0, 1])
      for (const n of namen)
        z.push({
          vor: () => {
            R.brustkorb();
            R.greife(sd, { P, t: new T.Vector3(0, 1, 0), f: new T.Vector3(0, 0, 1), fl: null, r });
            R.finger(sd, n);
            R.schreibe();
            rohr.position.set(-P.x, P.y, -P.z);
          },
          von: seite ? [0.22 * k + 0.42 * k, 0.42 + 0.12, 1.3] : [0.22 * k - 0.42 * k, 0.42 + 0.12, 1.3],
          nach: [0.22 * k, 0.4, 1.15],
          fov: 26,
          text: sd + ' ' + n,
        });
    WB.tafel(z, namen.length);
    return R.mess[sd];
  },
  // one grip as a sheet: the phases (seconds) in columns, seen from the right front and from the left; o: { h: height of the place, wer, seite, … }
  async griff(art, o = {}) {
    const f = FIG[o.wer || 0],
      h = o.h ?? 1.2,
      an = [0, 0.62, h],
      n = [0, -1],
      S = GGHAND.schlaege(art),
      takt = o.dauer || S.takt || 4,
      ph = o.ph || [0.05, 0.3, 0.6, 0.85].map(x => +(x * takt).toFixed(2));
    nurEine(f);
    for (const m of stuetzen.splice(0)) WB.scene.remove(m);
    if (o.holz !== 0) stuetzen.push(...holz(o.holz || (h > 0.95 ? 'pfosten' : 'balken'), h, o));
    const setz = t => {
      f.stelle(0, 0, 0, 0);
      f.griff(art, { an, n, seite: o.seite, dauer: o.dauer, boden: 0 }, t);
      f.takt(0);
    };
    setz(0.1);
    await ruhig(700); // the tool's model
    const m = [],
      ab = o.nah || 2.5,
      mz = o.mz ?? Math.max(0.55, Math.min(1.2, (h + 1.5) / 2 - 0.25)),
      z = [];
    for (const [ax, ay] of o.von || [
      [0.8, 0.42],
      [-0.86, 0.3],
    ])
      for (const t of ph)
        z.push({
          vor: () => {
            setz(t);
            m.push([t, +(f.mess.hand * 1000).toFixed(0), +(f.mess.spitze * 1000).toFixed(0), +f.mess.gelenk.toFixed(0), +f.mess.dreh.toFixed(0)]);
          },
          von: [ax * ab, 0.3 + ay * ab, mz + (o.hoch ?? 0.35)],
          nach: [0, 0.28, mz],
          fov: o.fov || 34,
          text: art + ' ' + t.toFixed(2) + ' s',
        });
    WB.tafel(z, ph.length);
    return { mess: '[t, Hand mm, Spitze mm, Gelenk °, Drehung °]', m: m.slice(0, ph.length) };
  },
};
function holz(was, h, o) {
  const l = [];
  if (was === 'pfosten') l.push(WB.kasten([-0.05, 0.05, 0.62, 0.72, 0, 2.4]));
  else if (was === 'balken') l.push(WB.kasten([-1.1, 1.1, 0.57, 0.67, Math.max(0, h - 0.12), h]));
  else if (was === 'wand') l.push(WB.kasten([-1, 1, 0.62, 0.66, 0, 2.4]));
  if (was === 'balken' && h > 0.35) for (const x of [-0.8, 0.8]) l.push(WB.kasten([x - 0.04, x + 0.04, 0.4, 0.84, 0, h - 0.12], { color: 0xa88a5c }));
  return l;
}
window.HAND = HAND;
warte().then(() => {
  HAND.alle();
  window.FERTIG = true;
});
