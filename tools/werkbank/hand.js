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
  // carrying as the stage does it (gg/gg_schau_rein.js trageLage, trageAchsen, griffe): l = [long, second, thin], one person or two walking along y
  trage(art, l, o = {}) {
    const zu2 = /2|zwei/.test(art),
      [a, b, c] = l,
      T = WB.THREE,
      halb = art === 'kurz2' ? Math.max(0.52, a / 2 + 0.22) : Math.min(2.2, Math.max(0.5, a / 2 - 0.32)),
      zwei = zu2 ? [FIG[o.wer || 0], FIG[o.wer2 ?? 1]] : [FIG[o.wer || 0]],
      z = [];
    FIG.forEach(f => (f.g.visible = zwei.includes(f)));
    for (const m of stuetzen.splice(0)) WB.scene.remove(m);
    const h = Math.min(...zwei.map(f => f.person.h)),
      A = { arm: ['x', 'y', 'z'], schulter: ['y', 'x', 'z'], platte: a > 1.25 ? ['z', 'x', 'y'] : ['x', 'z', 'y'], kurz2: ['y', 'x', 'z'] }[art] || ['y', 'z', 'x'],
      E = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] },
      ax = A.map(k => E[k]),
      s = o.s ?? 1;
    let vor = 0,
      quer = 0,
      hoch = 1;
    if (art === 'arm') ((vor = 0.3 + Math.min(0.22, b / 2)), (hoch = h * 0.56 + c / 2));
    else if (art === 'schulter') ((vor = 0.08), (quer = 0.2), (hoch = h * 0.835 + c / 2));
    else if (art === 'platte') ((vor = 0.34), (hoch = Math.max(h * 0.6, 0.28 + (a > 1.25 ? a : b) / 2)));
    else if (art === 'platte2') ((quer = 0.3 * s), (hoch = (o.unten ?? 0.34) + b / 2));
    else if (art === 'kurz2') hoch = h * 0.5;
    else ((quer = 0.29 * s), (hoch = h * (o.hk ?? 0.52)));
    if (o.hoch) hoch = o.hoch;
    const G = r => {
      if (art === 'arm') return [-1, 1].map(k => [k * Math.min(a * 0.42, 0.26), 0, -c / 2]);
      if (art === 'schulter') return [null, [0.3, 0, 0]];
      if (art === 'platte') return a > 1.25 ? [[-0.12, -b / 2, 0], [-0.12, b / 2, 0]] : [[-a / 2, -0.05, 0], [a / 2, -0.05, 0]];
      const k = r ? -1 : 1;
      if (art === 'kurz2') return [-1, 1].map(v => [k * Math.max(0.05, a / 2 - 0.06), v * Math.min(b / 2, 0.24), -c / 4]);
      const u = k * halb;
      if (art === 'platte2') return [[u - 0.1 * k, -b / 2, 0], [u + 0.12 * k, Math.min(b / 2, -b / 2 + 0.62), 0]];
      return [[u - 0.17, 0, 0], [u + 0.17, 0, 0]];
    };
    const d = [0, 1, 2].map(i => Math.abs(ax[0][i]) * a + Math.abs(ax[1][i]) * b + Math.abs(ax[2][i]) * c),
      me = new T.Mesh(new T.BoxGeometry(d[0], d[2], d[1]), WB.mat(art.startsWith('platte') ? { color: 0xbfd6da, transparent: true, opacity: 0.5 } : { color: 0xc9a46c })),
      tr = zwei.map(() => new T.Object3D());
    me.castShadow = true;
    WB.scene.add(me);
    stuetzen.push(me);
    const bild = y => {
      const mt = [quer, y + vor, hoch];
      me.position.copy(WB.V(...mt));
      zwei.forEach((f, r) => {
        const fy = y + (zu2 ? (r ? -halb : halb) : 0),
          pt = G(r).map(e => e && [0, 1, 2].map(i => mt[i] + ax[0][i] * e[0] + ax[1][i] * e[1] + ax[2][i] * e[2]));
        tr[r].position.copy(WB.V(...mt));
        tr[r].userData.kasten = { a: ax, l };
        tr[r].updateMatrixWorld(true);
        if (pt[0] && pt[0][0] > pt[1][0] + 0.02) pt.reverse();
        f.geh([0, fy, 0, 0], 1 / 24);
        if (o.pkt) f.traegt(tr[r], { l: pt[0], r: pt[1] });
        else f.traegt(tr[r]);
        f.takt(1 / 24);
      });
    };
    const m = [];
    for (const [i, von] of (o.von || [[1.9, 1.3, 1.5], [-2, 0.9, 1.45], [0.2, 2.6, 1.35], [1.3, -1.8, 1.8]]).entries())
      z.push({
        vor: () => {
          for (let k = 0; k < 30; k++) bild(i * 0.32 + k * 0.035);
          m.push(zwei.map(f => [f.mess.hand, f.mess.gelenk, f.mess.dreh].map((v, j) => +(j ? v : v * 1000).toFixed(0))));
          const k2 = zu2 ? 1.2 + a * 0.35 : 1.15;
          z[i].von = [von[0] * k2, i * 0.32 + 1.0 + von[1] * k2, von[2]];
          z[i].nach = [0.1, i * 0.32 + 1.05, 0.95];
        },
        fov: 40,
        r: 3,
        text: art + ' ' + l.join(' × '),
      });
    WB.tafel(z, 4);
    return m;
  },
  // all tools in their own frames, z (the way they work) to the lower right; the handles as balls: red right, blue left
  async werkzeug(namen) {
    const { GGWERKZEUG } = await import('../../viz3/src/gg/gg_werkzeug.js');
    FIG.forEach(f => (f.g.visible = false));
    for (const m of stuetzen.splice(0)) WB.scene.remove(m);
    const T = WB.THREE,
      z = [],
      L = (namen || GGWERKZEUG.namen()).map(n => [n, GGWERKZEUG.hol(n)]);
    await ruhig(1500);
    L.forEach(([n, W], i) => {
      WB.scene.add(W.g);
      stuetzen.push(W.g);
      if (W.erde) W.erde.visible = true;
      if (W.zug) W.zug(0.4);
      const x = (i % 6) * 5 - 12,
        y = Math.floor(i / 6) * 6;
      W.g.position.copy(WB.V(x, y, 1.2));
      for (const [s, c] of [['R', 0xff2020], ['L', 0x2040ff]])
        if (W[s]) {
          const b = new T.Mesh(new T.SphereGeometry(Math.max(0.012, W[s].r * 1.25), 10, 8), WB.mat({ color: c }));
          b.position.copy(W[s].p);
          W.g.add(b);
          const e = new T.Mesh(new T.CylinderGeometry(0.004, 0.004, 0.12), WB.mat({ color: c }));
          e.position.copy(W[s].p).addScaledVector(W[s].t, 0.06);
          e.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), W[s].t);
          W.g.add(e);
        }
      W.g.updateMatrixWorld(true);
      const b = new T.Box3().setFromObject(W.g),
        c = b.getCenter(new T.Vector3()),
        r = b.getSize(new T.Vector3()).length();
      z.push({ von: [c.x + r * 0.95, -c.z - r * 0.75, c.y + r * 0.45], nach: [c.x, -c.z, c.y], fov: 40, text: n });
    });
    WB.tafel(z, 6);
    return L.length;
  },
  // taking up, setting or laying a part as the stage moves it (gg/gg_schau_rein.js teilPose): l = its size along x (across), y (ahead), z (up);
  // o: { h: height of its middle when it lies, trag: the middle while carried, dauer, ph }
  bewege(art, l, o = {}) {
    const f = FIG[o.wer || 0],
      T = WB.THREE,
      h = o.h ?? l[2] / 2,
      trag = o.trag || [0, 0.42, 1.0],
      ziel = [o.x || 0, o.vorn ?? 0.55, h],
      dauer = o.dauer || 3,
      ph = o.ph || [0.1, 0.38, 0.62, 0.95],
      me = new T.Mesh(new T.BoxGeometry(l[0], l[2], l[1]), WB.mat(o.glas ? { color: 0xbfd6da, transparent: true, opacity: 0.5 } : { color: 0xc9a46c })),
      ob = new T.Object3D(),
      gl = s => (s <= 0 ? 0 : s >= 1 ? 1 : s * s * (3 - 2 * s)),
      m = [];
    nurEine(f);
    for (const x of stuetzen.splice(0)) WB.scene.remove(x);
    me.castShadow = true;
    WB.scene.add(me);
    stuetzen.push(me);
    if (o.unter) stuetzen.push(WB.kasten(o.unter, { color: 0x9a7d52 }));
    ob.userData.kasten = { a: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], l };
    const lauf = (t, dt) => {
      const k = t / dauer;
      let p = trag,
        q = ziel,
        w = 1,
        hat = true;
      if (art === 'holen') {
        [p, q] = [ziel, trag];
        hat = k >= 0.3;
        w = gl((k - 0.3) / 0.7);
      } else w = gl(k / 0.66);
      const c = [0, 1, 2].map(i => p[i] + (q[i] - p[i]) * w);
      if (art === 'holen') c[2] += Math.sin(Math.PI * w) * 0.12;
      else if (k < 0.66) c[2] += 0.06 * w;
      else c[2] = ziel[2] + 0.06 * (1 - gl((k - 0.66) / 0.34));
      me.position.copy(WB.V(...c));
      ob.position.copy(me.position);
      ob.updateMatrixWorld(true);
      f.stelle(0, 0, 0, 0);
      f.traegt(hat ? ob : null);
      f.griff(art, { an: ziel, n: [0, -1], dauer, boden: 0 }, t);
      f.takt(dt);
    };
    // before it: standing with it in the hands, or empty
    const start = () => {
      f.g.visible = false;
      f.takt(0);
      f.g.visible = true;
      for (let i = 0; i < 12; i++) {
        f.geh([0, -0.35 + i * 0.03, 0, 0], 1 / 24);
        me.position.copy(WB.V(...(art === 'holen' ? ziel : [trag[0], trag[1] - 0.35 + i * 0.03, trag[2]])));
        ob.position.copy(me.position);
        ob.updateMatrixWorld(true);
        f.traegt(art === 'holen' ? null : ob);
        f.takt(1 / 24);
      }
    };
    const z = [];
    for (const [ax, ay] of [
      [0.85, 0.45],
      [-0.9, 0.35],
    ])
      ph.forEach((k, i) =>
        z.push({
          vor: () => {
            if (!i) {
              start();
              this._t = 0;
            }
            while (this._t < k * dauer - 1e-6) lauf((this._t += 1 / 24), 1 / 24);
            m.push([k, +(f.mess.hand * 1000).toFixed(0), +f.mess.gelenk.toFixed(0), +f.mess.dreh.toFixed(0)]);
          },
          von: [ax * (o.nah || 3.4), 0.3 + ay * (o.nah || 3.4), (o.mz || 0.85) + 0.5],
          nach: [0, 0.3, o.mz || 0.85],
          fov: 34,
          text: art + ' ' + l.join('×') + ' ' + (k * 100).toFixed(0) + ' %',
        })
      );
    WB.tafel(z, ph.length);
    return m.slice(0, ph.length);
  },
  // all grips in numbers, without a picture: every figure, art and height over the whole round → the worst of each: hand off the handle (mm), tool off
  // the place at a blow (mm), wrist and twist (degrees), standing feet that moved (mm)
  pruefe(arten = GGHAND.ARTEN, hoehen = [0.05, 0.3, 0.85, 1.2, 1.75, 2.5], wer = [0, 1, 2, 3]) {
    const o = [];
    for (const art of arten) {
      const r = { art, hand: 0, spitze: 0, wL: 0, wR: 0, twL: 0, twR: 0, fuss: 0, wo: {} };
      const max = (k, v, w) => {
        if (v > r[k]) {
          r[k] = v;
          r.wo[k] = w;
        }
      };
      const H = /graben|schaufeln|stampfen|mischen|giessen|abziehen/.test(art) ? [0.03] : /saegen|schneiden/.test(art) ? [0.75, 0.88] : hoehen;
      for (const w of wer)
        for (const h of H) {
          const f = FIG[w],
            T = GGHAND.schlaege(art).takt || 3;
          f.g.visible = false;
          f.takt(0);
          f.g.visible = true;
          let F0 = null;
          for (let i = 0; i < 40; i++) {
            const t = (T * i) / 40;
            f.stelle(0, 0, 0, 0);
            f.griff(art, { an: [0, 0.62, h], n: [0, -1], boden: 0 }, t);
            f.takt(0);
            const m = f.mess,
              M = f.rig.mess,
              wo = f.name + ' h' + h + ' t' + t.toFixed(2);
            max('hand', m.hand * 1000, wo);
            max('spitze', m.spitze * 1000, wo);
            max('wL', M.L.w, wo);
            max('wR', M.R.w, wo);
            max('twL', Math.abs(M.L.tw), wo);
            max('twR', Math.abs(M.R.tw), wo);
            const P = ['LeftFoot', 'RightFoot'].map(k => f.rig.n[k].wp.clone());
            if (!F0) F0 = P;
            else P.forEach((p, j) => !(j && art === 'graben') && max('fuss', p.distanceTo(F0[j]) * 1000, wo));
          }
        }
      for (const k of ['hand', 'spitze', 'wL', 'wR', 'twL', 'twR', 'fuss']) r[k] = Math.round(r[k]);
      o.push(r);
    }
    return o;
  },
  // does it flow? The largest turn of a joint from one picture to the next (60 a second, degrees), per art, height and figure
  ruckt(arten = GGHAND.ARTEN, hoehen = [0.05, 0.3, 0.85, 1.2, 1.75, 2.5], wer = [0, 1, 2, 3], grenze = 14) {
    const o = [];
    for (const art of arten) {
      const H = /graben|schaufeln|stampfen|mischen|giessen|abziehen/.test(art) ? [0.03] : /saegen|schneiden/.test(art) ? [0.75, 0.88] : hoehen;
      const L = [];
      for (const w of wer)
        for (const h of H) {
          const f = FIG[w],
            T = GGHAND.schlaege(art).takt || 3,
            R = f.rig;
          f.g.visible = false;
          f.takt(0);
          f.g.visible = true;
          let V = null;
          for (let i = 0; i < T * 60; i++) {
            f.stelle(0, 0, 0, 0);
            f.griff(art, { an: [0, 0.62, h], n: [0, -1], boden: 0 }, i / 60);
            f.takt(i ? 1 / 60 : 0);
            const q = R.list.map(j => j.q.clone());
            if (V) q.forEach((x, j) => {
              const a = (2 * Math.acos(Math.min(1, Math.abs(x.dot(V[j])))) * 180) / Math.PI;
              if (a > grenze) L.push([Math.round(a), R.list[j].name, f.name, 'h' + h, 't' + (i / 60).toFixed(2)]);
            });
            V = q;
          }
        }
      L.sort((a, b) => b[0] - a[0]);
      o.push(art + ' ' + L.length + ': ' + L.slice(0, 5).map(x => x.join(' ')).join(' | '));
    }
    return o;
  },
  // how long one figure takes to work out one picture (ms), per art, and what it leaves for the garbage collector (bytes per picture)
  dauer(arten = ['ruhe', 'geh', ...GGHAND.ARTEN], n = 400) {
    const f = FIG[0],
      o = [];
    nurEine(f);
    for (const art of arten) {
      const eins = i => {
        const t = i / 60;
        if (art === 'geh') f.geh([0, t * 1.1, 0, 0], 1 / 60);
        else f.stelle(0, 0, 0, 0);
        if (art === 'ruhe') f.ruhe([1, 2, 1]);
        else if (art !== 'geh') f.griff(art, { an: [0, 0.62, 0.4], n: [0, -1], boden: 0 }, t);
        f.takt(1 / 60);
      };
      for (let i = 0; i < 120; i++) eins(i);
      if (globalThis.gc) globalThis.gc();
      const m0 = globalThis.process ? process.memoryUsage().heapUsed : 0,
        t0 = performance.now();
      for (let i = 120; i < 120 + n; i++) eins(i);
      const t1 = performance.now();
      o.push(art + ' ' + ((t1 - t0) / n).toFixed(3) + ' ms ' + (globalThis.process ? Math.round((process.memoryUsage().heapUsed - m0) / n) + ' B' : ''));
    }
    return o;
  },
  // natur-trupp: the signs and the drink, each at its telling moments, from the right front and from the left
  async gesten(L = [['trinken', 2.9], ['trinken', 2.9, { becher: true }], ['winken', 0.7], ['winken', 1.35], ['halt', 0.8], ['daumen', 0.95], ['stirn', 0.9], ['stirn', 1.35]], o = {}) {
    const z = [];
    for (const m of stuetzen.splice(0)) WB.scene.remove(m);
    const setz = (f, art, t, q) => {
      nurEine(f);
      f.stelle(0, 0, 0, 0);
      f.griff(art, { an: [0, 1.6, 1.5], n: [0, -1], boden: 0, ort: [0, 0], ...q }, t);
      f.takt(0);
    };
    for (const [i, [art, t, q]] of L.entries()) setz(FIG[i % 4], art, t, q);
    await ruhig(500);
    for (const [ax, ay] of [
      [0.75, 0.75],
      [-0.95, 0.35],
    ])
      for (const [i, [art, t, q]] of L.entries()) {
        const f = FIG[o.wer ?? i % 4];
        z.push({
          vor: () => {
            // (the head follows a picture later: a few of them)
            for (let k = 0; k < 4; k++) setz(f, art, t, q);
          },
          von: [ax * 2.1, 0.1 + ay * 2.1, 1.62],
          nach: [0, 0.1, 1.28],
          fov: 32,
          text: f.name + ': ' + art + (q ? ' (Becher)' : '') + ' ' + t + ' s',
        });
      }
    WB.tafel(z, L.length);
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
      steht = h < 0.35 && /graben|schaufeln|stampfen|mischen|giessen|holen|setzen/.test(art),
      ab = o.nah || (steht ? 3.4 : h > 1.6 ? 3 : 2.5),
      mz = o.mz ?? (steht ? 0.82 : Math.max(0.55, Math.min(h > 1.6 ? 1.45 : 1.2, (h + 1.5) / 2 - 0.25))),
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
