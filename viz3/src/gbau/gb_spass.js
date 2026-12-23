// ===================== natur-spass 2: funny things one can really build and use (GBSPASS, pure) =====================
// Falko, 22.12.2026: „lustige Features, verrückte Sachen, die gebaut werden können … ohne das Spiel zu überladen, aber wirklich auf eine hohe
// Realismus- und Simulationsstufe“. Everything here is put together from the kit's real parts (gb_frei.js), so the same calculation says
// whether it holds (gb_frei_statik.js, with the rider in the rope and the swinging child on the beam), the same plan puts it up step by
// step (gb_frei_werk.js), the same lists say what it takes. What moves when one uses it is a part of its own: its material key
//   'sp:<name>:<material>'   – gb_3d.js gives it a mesh of its own in that material; gg/gg_spass*.js moves that mesh and puts it back.
// A thing hands back what GBBAU.build returns, and B.spass = { art, … }: the points one needs to use it, in the thing's own frame.
import { GBFREI as F } from './gb_frei.js';
import { GBFREIBSP as BSP } from './gb_frei_beispiele.js';
import { GBSPREIN as R } from './gb_spass_rein.js';
import { GBSPFORM } from './gb_spass_form.js';
import { GBSPMURMEL } from './gb_spass_murmel.js';
import { GBSPRAD } from './gb_spass_rad.js';
export const GBSPASS = (() => {
  const T = -0.8, // footings reach 80 cm down …
    O = 0.06; // … and 6 cm out of the ground
  const r2 = v => Math.round(v * 100) / 100,
    cm = v => Math.round(v * 100),
    de = (v, n = 1) => v.toFixed(n).replace('.', ',');
  const teil = (k, a, b, o = {}) => Object.assign({ k, a, b }, o),
    fuss = (x, y, q = [40, 40], t = T) => teil('fundament', [x, y, t], [x, y, O], { q }),
    pfosten = (x, y, z, q = [10, 10], von = O) => teil('pfosten', [x, y, von], [x, y, z], { q }),
    quer = (x0, x1, y, z, q = [8, 16]) => teil('balken', [x0, y, z + q[1] / 200], [x1, y, z + q[1] / 200], { q }),
    laengs = (x, y0, y1, z, q = [8, 16]) => teil('balken', [x, y0, z + q[1] / 200], [x, y1, z + q[1] / 200], { q }),
    strebe = (a, b, q = [8, 8]) => teil('strebe', a, b, { q }),
    gel = (x0, y0, x1, y1, z, o = {}) => teil('gelaender', [x0, y0, z], [x1, y1, z], Object.assign({ q: [8, 100] }, o));
  // ---------------------------------------------------------------- from parts to a thing ----------------------------------------------------------------
  // X: { last: the parts as they are calculated (the load where it hurts most), extra: [{ id, name, kg, lager, p: [parts] }], schritte: the steps
  // that set the extras, phasen: { 1 | 2 | 3: [id, name, short, text] }, spass, liste: [[text, amount, unit]], hoch, foot }
  const PH = [0, 1, 2, 2, 2, 3, 3];
  function bau(K, T0, o, teile, X) {
    const L = F.norm(teile),
      B = F.baue(K, T0, Object.assign({}, o, { teile: L, name: T0.name })),
      hw = o.w / 2,
      hd = o.d / 2;
    B.o = o;
    for (const e of [...B.parts, ...B.list]) e.ph = PH[e.ph] || 3;
    // the ropes that move with somebody in them are drawn as parts of their own
    for (const [i, m] of X.beweglich || []) {
      const id = L[i] && L[i].i;
      for (const p of B.parts) if (p.f === id) p.m = `sp:${m}:${p.m}`;
    }
    let f = 9000;
    for (const e of X.extra || []) {
      f++;
      for (const p of e.p) B.parts.push(Object.assign(p, { ph: 3, f }));
    }
    vonNah(B.parts);
    for (const [bez, n, einheit = 'Stück'] of X.liste || []) B.list.push({ kat: 'Spiel', bez, m2: n, einheit, ph: 3 });
    for (const c of X.cols || []) B.cols.push(c);
    for (const w of X.walks || []) B.walks.push(w);
    // (round what one uses the meadow is kept short; under a rope or a bridge it grows as it likes)
    const kurz = T0.id !== 'seilbahn' && T0.id !== 'wackelbruecke';
    B.foot = Object.assign(B.foot, { hx: hw, hy: hd, roof: [-hw, hw, -hd, hd], bare: kurz }, X.foot || {});
    if (X.hoch) B.facts.first = r2(X.hoch);
    B.facts.name = T0.name;
    B.facts.spass = T0.id;
    B.spass = Object.assign({ art: T0.id }, X.spass);
    B.extra = Object.assign({ spass: B.spass }, X.info || {});
    B.phasen = X.phasen;
    // does it hold with somebody in it? (worked out when asked) X.last: the parts with the load lying on them; what only stands for a load
    // (everything after the first X.nurLast parts) is not judged itself
    let P = null;
    B.pruefung = () => {
      if (P || !F.EXT.pruefe) return P;
      const L1 = F.norm(X.last || teile);
      P = F.EXT.pruefe(L1, { nutz: 2 });
      if (X.nurLast) {
        const weg = new Set(L1.slice(X.nurLast).map(p => p.i));
        for (const i of weg) P.teile.delete(i);
        P.gesamt = P.gesamt.filter(g => !weg.has(g.i));
        P.stufe = Math.max(0, ...P.gesamt.map(g => g.stufe), ...[...P.teile.values()].map(e => e.stufe));
      }
      return P;
    };
    B.werk = () => plan(B, X);
    return B;
  }
  // how it looks from half a metre (gb_spass_form.js): timber with broken edges and its grain running along it, trunks peeled, tapering, their
  // sawn ends with rings. Place and size of a part stay what they are – only its picture changes (gb_3d.js reads fase)
  const HOLZ = new Set(['holz', 'moebel', 'boden', 'fun_esche', 'fun_nass', 'fun_kiste']);
  function vonNah(P) {
    for (const p of P.slice()) {
      const i = p.m.lastIndexOf(':') + 1,
        m = p.m.slice(i);
      if (m === 'scheit' && (p.t === 'pipe' || (p.t === 'stab' && p.rund))) {
        p.m = p.m.slice(0, i) + 'fun_stamm';
        p.fase = 2;
        P.push(Object.assign({}, p, { m: p.m.slice(0, i) + 'fun_hirn', fase: 3 }));
      } else if (HOLZ.has(m) && (p.t === 'box' || p.t === 'prism' || (p.t === 'stab' && !p.rund))) p.fase = 1;
    }
  }
  // the crew's plan: the kit's own for the frame, the thing's own steps for what makes it fun, before the last one (looking it all over)
  function plan(B, X) {
    const W = F.EXT.werk ? F.EXT.werk(B) : null;
    if (!W) return null;
    const ende = W.schritte.pop(),
      name = n => (B.phasen[n] || ['', ''])[1];
    let f = 9000;
    const mitte = p => {
      if (p.t === 'box') return [(p.a[0] + p.a[1]) / 2, (p.a[2] + p.a[3]) / 2, (p.a[4] + p.a[5]) / 2];
      if (p.t === 'prism') {
        const m = i => p.poly.reduce((s, q) => s + q[i], 0) / p.poly.length,
          a = (p.a0 + p.a1) / 2;
        return p.ax === 'x' ? [a, m(0), m(1)] : [m(0), a, m(1)];
      }
      if (p.t === 'stab') return p.von.map((v, i) => (v + p.bis[i]) / 2);
      return p.c.slice();
    };
    for (const e of X.extra || []) {
      f++;
      W.teile.push({
        id: e.id,
        name: e.name,
        p: B.parts.filter(p => p.f === f),
        m: e.p[0].m,
        mass: null,
        kg: e.kg,
        lager: e.lager || 'klein',
      });
    }
    // two for what is heavy or longer than three metres
    const lang = t =>
        Math.max(
          ...t.p.map(p =>
            p.t === 'prism'
              ? Math.hypot(...[0, 1].map(i => Math.max(...p.poly.map(q => q[i])) - Math.min(...p.poly.map(q => q[i]))))
              : p.t === 'pipe'
                ? p.len
                : p.t === 'stab'
                  ? Math.hypot(...[0, 1, 2].map(i => p.bis[i] - p.von[i]))
                  : 0
          )
        ),
      zwei = t => t.kg > 14 || lang(t) > 2.4;
    for (const s of X.schritte || []) {
      const griffe = s.setzt.map((id, i) => {
        const t = W.teile.find(q => q.id === id),
          an = mitte(t.p[0]).map(r2),
          l = Math.hypot(an[0], an[1]);
        return {
          wer: i % 2,
          art: 'setzen',
          an,
          n: l < 0.15 ? [0, 1] : [r2(an[0] / l), r2(an[1] / l)],
          teil: id,
          mit: zwei(t) ? (i + 1) % 2 : null,
          dauer: 4,
          zeit: i,
        };
      });
      W.schritte.push(
        Object.assign({ sicher: '', material: [], leute: 2, warten: 0, nimmt: [] }, s, {
          nr: W.schritte.length + 1,
          phase: name(3),
          griffe,
        })
      );
    }
    W.schritte.push(Object.assign(ende, { nr: W.schritte.length + 1 }));
    // the kit names its phases in its own way; here they are those of the thing
    const phVon = new Map();
    for (const t of W.teile) if (!t.hilf) phVon.set(t.id, Math.max(...t.p.map(p => p.ph || 0)));
    let vor = 'Vorbereiten';
    for (const s of W.schritte) {
      const n = Math.max(0, ...s.setzt.map(id => phVon.get(id) || 0));
      s.phase = s === ende ? 'Fertigstellen' : n ? name(n) : vor;
      vor = s.phase;
    }
    return W;
  }
  // ---------------------------------------------------------------- 1. the zip line ----------------------------------------------------------------
  // Drawn as a line from the start to the end. A mast of round larch at both ends, two steel ropes from its head back to the ground: they take
  // the pull. In front of the first mast a deck with a ladder: one hangs the seat in, sits down, pushes off. How high the masts stand
  // follows from the length: the rider's feet stay clear of the grass at the lowest point of the way.
  const SB = { ab: 2.5, seil: 12, haengt: 1.78, frei: 0.5, f: 0.05, m: 85 };
  function seilMass(o) {
    const l = o.w - 2 * SB.ab,
      unten = SB.haengt + SB.frei; // the lowest the rope may come with somebody in it
    for (let h = Math.max(1, o.h); h < 4; h += 0.1) {
      const za = r2(h + 2.32);
      for (let zb = 2.6; zb <= za - 0.028 * l + 1e-9; zb += 0.05) {
        const S = R.seil({ l, za, zb: r2(zb), d: SB.seil, m: SB.m, f: SB.f });
        if (S.tief.z >= unten) return { l, h: r2(h), za, zb: r2(zb), S };
      }
    }
    return null;
  }
  const SMASS = new Map();
  function seilbahn(K, T0, o) {
    const key = o.w + '|' + o.h,
      M = SMASS.get(key) || SMASS.set(key, seilMass(o)).get(key),
      { l, h, za, zb, S } = M,
      xA = -o.w / 2 + SB.ab,
      xB = o.w / 2 - SB.ab,
      L = [],
      d = 4;
    // the masts and their ropes to the ground
    for (const [x, z, s] of [
      [xA, za, -1],
      [xB, zb, 1],
    ]) {
      L.push(fuss(x, 0, [60, 60]), teil('rund', [x, 0, O], [x, 0, z + 0.18], { q: [20, 20] }));
      for (const y of [-1, 1]) {
        L.push(fuss(x + s * (SB.ab - 0.4), y * 0.85, [60, 60]));
        L.push(
          teil('seil', [x + s * 0.1, y * 0.04, z], [x + s * (SB.ab - 0.4), y * 0.85, O + 0.02], {
            q: [1.2, 1.2],
            v: 'stahl',
            s: 0,
          })
        );
      }
    }
    // the deck in front of the first mast
    const x1 = xA + 0.42,
      x2 = xA + 1.66,
      b = 0.8,
      zD = h - d / 100,
      zB = zD - 0.16;
    for (const x of [x1, x2]) {
      for (const y of [-b, b]) {
        L.push(fuss(x, y), pfosten(x, y, zB, [12, 12]));
        L.push(strebe([x, y - Math.sign(y) * 0.06, zB - 0.5], [x, y - Math.sign(y) * 0.56, zB]));
      }
      L.push(laengs(x, -b - 0.1, b + 0.1, zB));
    }
    // braced along the way: from the foot of the front posts up to the back beam
    for (const y of [-b, b]) L.push(strebe([x2 - 0.06, y, 0.22], [x1 + 0.06, y, zB - 0.12]));
    const e0 = x1 - 0.12,
      e1 = x2 + 0.12;
    L.push(teil('dielen', [e0, 0, zD + d / 200], [e1, 0, zD + d / 200], { q: [Math.round(200 * (b + 0.1)), d] }));
    // railing: closed at the back and on the far side, a gap for the ladder, a gap of 80 cm to push off through
    const g = b + 0.05;
    L.push(gel(e0 + 0.05, -g, e1 - 0.05, -g, h), gel(e0 + 0.05, -g + 0.07, e0 + 0.05, g - 0.07, h));
    L.push(gel(xA + 1.14, g, e1 - 0.05, g, h));
    for (const y of [-1, 1]) L.push(gel(e1 - 0.05, y * 0.42, e1 - 0.05, y * (g - 0.07), h));
    L.push(teil('leiter', [xA + 0.78, b + 0.12 + h * 0.36, 0], [xA + 0.78, b + 0.12, h], { q: [50, 8] }));
    // the rope: empty it hangs in its own curve
    const A = [xA + 0.1, 0, za],
      Z = [xB - 0.1, 0, zb],
      ls = xB - xA - 0.2,
      iS = L.length;
    L.push(teil('seil', A, Z, { q: [SB.seil / 10, SB.seil / 10], v: 'stahl', s: r2(S.f0) }));
    // … calculated with a rider in the middle, where it pulls hardest: he sits on the rope there, 1 kN on 70 × 70 cm
    const last = L.slice(0, iS),
      sag = SB.f * ls,
      auf = x => {
        const t = (x - A[0]) / ls;
        return za + (zb - za) * t - 4 * sag * t * (1 - t) + 0.028;
      };
    last.push(teil('seil', A, Z, { q: [SB.seil / 10, SB.seil / 10], v: 'stahl', s: sag }));
    last.push(teil('dielen', [-0.35, 0, auf(-0.35)], [0.35, 0, auf(0.35)], { q: [70, 4] }));
    // ---- what rides: the trolley with two wheels on the rope, a rope through a wooden disc, a handle; it waits at the start ----
    const x0 = 1.15,
      zR = S.leer(x0),
      sitz = seilSitz(xA + x0, zR),
      // the brake: a long coil on the rope before the end, an old tyre round the mast behind it
      feder = [];
    const f0 = l - 4.1,
      nF = 26;
    for (let i = 0; i < nF; i++) {
      const x = f0 + (2.2 * i) / (nF - 1);
      feder.push({ t: 'pipe', m: 'sp:feder:stahl', ax: 'x', c: [xA + x, 0, S.leer(x)], len: 0.035, r: 0.045, seg: 10 });
    }
    const reifen = [
      { t: 'pipe', m: 'reifen', ax: 'z', c: [xB, 0, zb - 1.42], len: 0.19, r: 0.31, seg: 20, cap: true },
      { t: 'pipe', m: 'reifen', ax: 'z', c: [xB, 0, zb - 1.63], len: 0.19, r: 0.31, seg: 20, cap: true },
    ];
    return bau(K, T0, o, L, {
      last,
      nurLast: iS + 1,
      beweglich: [[iS, 'seil']],
      extra: [
        { id: 'laufkatze', name: 'Laufrolle mit Sitz', kg: 9, p: sitz },
        { id: 'bremsfeder', name: 'Bremsfeder', kg: 6, p: feder },
        { id: 'reifen', name: 'alte Reifen', kg: 12, p: reifen },
      ],
      schritte: [
        {
          id: 'laufrolle',
          titel: 'Laufrolle, Bremsfeder und Sitz einhängen',
          was: `Zuerst die Bremsfeder auf das Seil schieben, dann die Laufrolle mit zwei gelagerten Rädern aufsetzen und verschließen. Der Sitz hängt ${cm(SB.haengt)} cm unter dem Seil an einem Stahlseil mit Kausche. Am Endmast kommen zwei alte Reifen um den Stamm.`,
          achten: `Mit einem Sandsack von 80 kg fahren lassen: Er bremst in der Feder und bleibt über einen halben Meter hoch über dem Gras.`,
          fehler: 'Gleich selbst aufsitzen. Die erste Fahrt macht immer der Sandsack, dreimal hintereinander.',
          sicher: 'Lange Haare und Schals gehören unter die Mütze, niemand steht in der Bahn.',
          werkzeug: ['Ringschlüssel', 'Bohrer 12 mm', 'Sandsack'],
          material: ['Laufrolle mit Kugellagern', 'Stahlseil 8 mm', 'Sitzscheibe aus Eschenholz', 'Druckfeder'],
          minuten: 90,
          setzt: ['laufkatze', 'bremsfeder', 'reifen'],
        },
      ],
      phasen: {
        1: [
          'fundament',
          'Fundamente',
          'Fundament',
          'Zwei Masten, vier Anker und das Podest bekommen Fundamente aus Beton, 80 cm tief. Die Anker halten den ganzen Seilzug: groß genug ausheben und den Beton eine Woche ruhen lassen.',
        ],
        2: [
          'tragwerk',
          'Masten und Podest',
          'Tragwerk',
          `Die Masten aus geschälter Lärche ins Lot stellen, ${de(za + 0.18, 2)} m und ${de(zb + 0.18, 2)} m hoch. Davor das Podest: Pfosten, Balken, Streben, Dielen in ${de(h)} m Höhe.`,
        ],
        3: [
          'seil',
          'Seile, Rolle und Sitz',
          'Seile',
          `Erst die Abspannseile, dann das Tragseil von ${de(ls)} m: leer hängt es ${cm(S.f0)} cm durch, das muss so sein. Zuletzt Geländer, Leiter, Laufrolle, Sitz und Bremsfeder.`,
        ],
      },
      spass: {
        art: 'seilbahn',
        // the rope's ends, the deck, where one stands to sit down, how the seat hangs
        a: [xA, 0, za],
        l,
        za,
        zb,
        m: SB.m,
        d: SB.seil,
        f: SB.f,
        haengt: SB.haengt,
        von: x0,
        podest: [xA + 1.0, 0, h],
        feder: f0,
      },
      info: { seilzug: Math.round(S.zugMax / 100) / 10, podest: h, tief: r2(S.tief.z - SB.haengt), l: r2(ls) },
      hoch: za + 0.18,
      liste: [
        ['Laufrolle, zwei Räder mit Kugellager', 1],
        ['Sitzscheibe mit Seil und Handgriff', 1],
        ['Bremsfeder für das Tragseil', 1],
        ['Spannschlösser M16 und Augenschrauben', 5],
      ],
    });
  }
  // trolley, rope and seat at x, the main rope there at the height z: 'sp:rolle' stays on the rope, 'sp:sitz' swings below it
  function seilSitz(x, z) {
    const y0 = z - SB.haengt,
      P = [];
    for (const s of [-1, 1]) {
      const wx = x + s * 0.075;
      // the wheel runs on the rope (its groove holds it), the axle's nuts outside
      P.push({
        t: 'pipe',
        m: 'sp:rolle:ofen',
        ax: 'y',
        c: [wx, 0, z + 0.034],
        len: 0.026,
        r: 0.042,
        seg: 16,
        cap: true,
      });
      P.push({
        t: 'pipe',
        m: 'sp:rolle:ofen',
        ax: 'y',
        c: [wx, 0, z + 0.034],
        len: 0.072,
        r: 0.011,
        seg: 6,
        cap: true,
      });
      P.push({
        t: 'prism',
        m: 'sp:rolle:zink',
        ax: 'y',
        a0: s * 0.024 - 0.0025,
        a1: s * 0.024 + 0.0025,
        poly: [
          [x - 0.022, z - 0.105],
          [x + 0.022, z - 0.105],
          [x + 0.112, z + 0.008],
          [x + 0.112, z + 0.04],
          [x + 0.092, z + 0.058],
          [x - 0.092, z + 0.058],
          [x - 0.112, z + 0.04],
          [x - 0.112, z + 0.008],
        ],
      });
    }
    P.push({ t: 'pipe', m: 'sp:rolle:ofen', ax: 'y', c: [x, 0, z - 0.075], len: 0.1, r: 0.013, seg: 8, cap: true });
    P.push({
      t: 'pipe',
      m: 'sp:sitz:stahl',
      ax: 'z',
      c: [x, 0, (z - 0.08 + y0) / 2],
      len: z - 0.08 - y0,
      r: 0.006,
      seg: 6,
    });
    P.push({ t: 'pipe', m: 'sp:sitz:stiel', ax: 'y', c: [x, 0, z - 0.72], len: 0.52, r: 0.018, seg: 10, cap: true });
    P.push({ t: 'pipe', m: 'sp:sitz:fun_esche', ax: 'z', c: [x, 0, y0], len: 0.045, r: 0.165, seg: 20, cap: true });
    P.push({ t: 'pipe', m: 'sp:sitz:ofen', ax: 'z', c: [x, 0, y0 - 0.032], len: 0.02, r: 0.035, seg: 8, cap: true });
    return P;
  }
  // ---------------------------------------------------------------- 2. the pumpkin trebuchet ----------------------------------------------------------------
  // A small counterweight trebuchet from one's own timber: a frame of sills that lies on the grass (it is pushed round to aim), two posts with
  // braces, a round axle, the arm, a crate of field stones, a sling, a winch. It throws towards its front (local +y). All measures grow
  // with its length (3,1 m: axle 1,5 m high, arm 2,0 + 0,5 m, a pumpkin of 1,6 kg).
  const KG = [45, 60, 75, 90]; // stones in the crate for the 3,1 m one, in four fillings
  // where the winch sits: over the last cross sill, as high as one's hands want it
  const WINDE = { y: 0.12, z: 0.72, r: 0.062, griff: 0.25 },
    WINDE_W = (55 * Math.PI) / 180; // how its handles stand at rest: one of them leans away from whoever turns it
  function katapultMass(o) {
    const s = o.d / 3.1,
      n = KG[['1', '2', '3', '4'].indexOf(o.gewicht)] || 60;
    return {
      s,
      // the axle over the ground plan: so far in front that the tip of the arm with its nail passes the winch on its way down
      yA: r2(WINDE.y - o.d / 2 + WINDE.r + 0.03 + Math.sqrt(Math.pow(2 * s + 0.1, 2) - Math.pow(1.5 * s - WINDE.z, 2))),
      lang: r2(2 * s),
      kurz: r2(0.5 * s),
      achse: r2(1.5 * s),
      schlinge: r2(1.5 * s),
      haengt: r2(0.4 * s),
      ma: r2(12 * s * s),
      am: r2(0.65 * s),
      mk: r2(1.6 * s * s),
      rk: r2(0.085 * s),
      boden: r2(0.125 + 0.068 * s), // the middle of the pumpkin in its trough
      mg: Math.round(n * s * s * s),
    };
  }
  function katapult(K, T0, o) {
    const M = katapultMass(o),
      { s, yA, achse } = M,
      xF = 0.36 * Math.sqrt(s), // the two sides: room for the crate between them
      hy = o.d / 2,
      hx = o.w / 2,
      L = [],
      zS = 0.2, // top of the long sills
      zP = achse - (s < 0.9 ? 0.04 : s < 1.12 ? 0.05 : 0.06); // the axle lies on the posts' heads
    for (const y of [-hy + 0.12, hy - 0.12]) L.push(quer(-xF - 0.12, xF + 0.12, y, 0, [10, 10]));
    L.push(quer(-hx, hx, yA, 0, [10, 10]));
    for (const x of [-xF, xF]) {
      const a = Math.sign(x);
      L.push(laengs(x, -hy, hy, 0.1, [10, 10]), pfosten(x, yA, zP, [10, 10], zS));
      // braces along the throw, to both sides of the post …
      for (const t of [-1, 1]) {
        const e = (t < 0 ? 0.95 : 0.8) * s;
        L.push(strebe([x, yA + t * e, zS], [x, yA + t * 0.05, zP - 0.16 * s], [8, 8]));
      }
      // … and across, from the ends of the middle sill
      L.push(strebe([a * (hx - 0.06), yA, 0.1], [x + a * 0.05, yA, zP * 0.72], [8, 8]));
    }
    const da = s < 0.9 ? 8 : s < 1.12 ? 10 : 12; // the axle: ash, as thick as the fullest crate asks
    L.push(teil('rund', [-xF - 0.13, yA, achse], [xF + 0.13, yA, achse], { q: [da, da] }));
    const n = L.length,
      // the axle under a shot: about four times the weight of the fullest crate for a moment
      kN = (4 * KG[3] * s * s * s * 9.81) / 1000,
      b = Math.min(xF * 1.5, 0.8),
      last = L.concat([
        teil('dielen', [0, yA - kN / 4 / b, achse + da / 200 + 0.02], [0, yA + kN / 4 / b, achse + da / 200 + 0.02], {
          q: [Math.round(b * 100), 4],
        }),
      ]);
    // ---- what moves: drawn with the arm upright, the crate hanging, the sling hanging down from the tip ----
    const zT = achse + M.lang,
      zE = achse - M.kurz,
      kb = 0.4 * s, // the crate
      kh = 0.36 * s,
      zK = zE - M.haengt + kh / 2, // its top
      arm = [
        {
          t: 'prism',
          m: 'sp:arm:fun_esche',
          ax: 'x',
          a0: -0.045,
          a1: 0.045,
          poly: [
            [yA - 0.07, zE - 0.08],
            [yA + 0.07, zE - 0.08],
            [yA + 0.07, achse + 0.25],
            [yA + 0.032, zT],
            [yA - 0.032, zT],
            [yA - 0.07, achse + 0.25],
          ],
        },
        { t: 'pipe', m: 'sp:arm:stahl', ax: 'z', c: [0, yA, zT + 0.05], len: 0.1, r: 0.007, seg: 6, cap: true },
        { t: 'box', m: 'sp:arm:stahl', a: [-0.052, 0.052, yA - 0.085, yA + 0.085, achse - 0.09, achse + 0.09], g: 'z' },
        { t: 'pipe', m: 'sp:arm:stahl', ax: 'x', c: [0, yA, zE], len: kb + 0.06, r: 0.012, seg: 8, cap: true },
      ],
      korb = [];
    const bx = (m, x0, x1, y0, y1, z0, z1, g) => ({ t: 'box', m, a: [x0, x1, yA + y0, yA + y1, z0, z1], g });
    for (const x of [-1, 1])
      korb.push(
        bx(
          'sp:korb:stahl',
          x * (kb / 2 + 0.012) - 0.006,
          x * (kb / 2 + 0.012) + 0.006,
          -0.02,
          0.02,
          zK - kh * 0.7,
          zE + 0.03,
          'z'
        )
      );
    const bn = 3;
    for (let i = 0; i < bn; i++) {
      const z0 = zK - kh + (i * kh) / bn,
        z1 = z0 + kh / bn - 0.012;
      for (const t of [-1, 1]) {
        korb.push(
          bx(
            'sp:korb:moebel',
            -kb / 2,
            kb / 2,
            t > 0 ? kb / 2 - 0.024 : -kb / 2,
            t > 0 ? kb / 2 : -kb / 2 + 0.024,
            z0,
            z1,
            'x'
          )
        );
        korb.push(
          bx(
            'sp:korb:moebel',
            t > 0 ? kb / 2 - 0.024 : -kb / 2,
            t > 0 ? kb / 2 : -kb / 2 + 0.024,
            -kb / 2 + 0.024,
            kb / 2 - 0.024,
            z0,
            z1,
            'y'
          )
        );
      }
    }
    korb.push(bx('sp:korb:moebel', -kb / 2, kb / 2, -kb / 2, kb / 2, zK - kh - 0.024, zK - kh, 'x'));
    // field stones up to the filling
    const voll = Math.min(1, 0.42 + 0.17 * (['1', '2', '3', '4'].indexOf(o.gewicht) + 1)),
      zF = zK - kh + kh * voll;
    [
      [-0.26, -0.22, 0.17],
      [0.2, -0.25, 0.19],
      [-0.02, 0.05, 0.2],
      [-0.27, 0.24, 0.18],
      [0.26, 0.2, 0.17],
      [0.02, -0.3, 0.14],
      [0.05, 0.31, 0.15],
    ].forEach(([x, y, r], i) =>
      korb.push({
        t: 'ball',
        m: 'sp:korb:w_stein' + ((i % 3) + 1),
        c: [x * kb, yA + y * kb, zF - r * kb * 0.55],
        r: r * kb,
        sz: 0.75,
        det: 1,
        knorrig: 7 + i * 3,
        s: [1.1, 0.9],
        rot: i,
      })
    );
    const zB = zT + 0.02 - M.schlinge,
      schlinge = [-1, 1].map(x => ({
        t: 'stab',
        m: 'sp:schlinge:fun_schnur',
        von: [x * 0.012, yA, zT + 0.02],
        bis: [x * 0.055, yA, zB + 0.06],
        q: [0.011, 0.011],
        rund: 5,
      }));
    schlinge.push({ t: 'form', art: 'beutel', m: 'sp:schlinge:stoff', c: [0, yA, zB], r: 0.1 * s, sz: 1 });
    // ---- what stands still: the trough, the winch with its handles, a crate of pumpkins ----
    const a1 = R.gespannt(M),
      yT = yA + M.lang * Math.cos(a1), // where the tip lies when the arm is down
      yR0 = yT + 0.02,
      yR1 = yA + 0.35 * s,
      rinne = [-1, 1].map(x => ({
        t: 'prism',
        m: 'moebel',
        ax: 'y',
        a0: yR0,
        a1: yR1,
        poly: [
          [x * 0.005, 0.1],
          [x * 0.15, 0.125],
          [x * 0.15, 0.15],
          [x * 0.005, 0.12],
        ],
      })),
      // the winch: a drum on two braced posts, two crosses of handles, a ratchet; its rope runs down under a roller below the tip of the
      // arm (from there it pulls the arm down – straight from the winch it would only pull it back)
      yW = -hy + WINDE.y,
      zW = WINDE.z,
      yR = yT - 0.06,
      winde = [
        { t: 'pipe', m: 'sp:winde:scheit', ax: 'x', c: [0, yW, zW], len: 2 * xF + 0.2, r: 0.042, seg: 12, cap: true },
        // the rope lies coiled on it
        { t: 'pipe', m: 'sp:winde:fun_schnur', ax: 'x', c: [0, yW, zW], len: 0.15, r: WINDE.r, seg: 14, cap: true },
        { t: 'pipe', m: 'scheit', ax: 'x', c: [0, yR, 0.15], len: 2 * xF - 0.1, r: 0.034, seg: 12, cap: true },
        {
          t: 'form',
          art: 'schnur',
          m: 'fun_schnur',
          c: [0, yR, 0.15],
          r: 0.0055,
          p: [
            [0, yW + 0.055, zW - 0.03],
            [0, (yW + yR) / 2 + 0.005, (zW + 0.1) / 2],
            [0, yR - 0.03, 0.135],
            [0, yR - 0.012, 0.112],
            [0, yR + 0.012, 0.112],
            [0, yR + 0.034, 0.135],
            [0, yR + 0.04, 0.155],
          ],
        },
        // its end with the hook, lying ready beside the trough's mouth (gg_spass_wurf.js: it follows the arm down)
        {
          t: 'stab',
          m: 'sp:zug:fun_schnur',
          von: [0, yR + 0.04, 0.155],
          bis: [0, yR + 0.18, 0.155],
          q: [0.011, 0.011],
          rund: 6,
        },
        { t: 'pipe', m: 'sp:zug:stahl', ax: 'x', c: [0, yR + 0.196, 0.155], len: 0.012, r: 0.018, seg: 10, cap: true },
      ],
      rad = [];
    for (let i = 0; i < 12; i++) {
      const w = (i / 12) * 2 * Math.PI;
      rad.push([yW + 0.074 * Math.cos(w), zW + 0.074 * Math.sin(w)]);
      rad.push([yW + 0.056 * Math.cos(w + 0.07), zW + 0.056 * Math.sin(w + 0.07)]);
    }
    winde.push({ t: 'prism', m: 'sp:winde:stahl', ax: 'x', a0: xF - 0.085, a1: xF - 0.073, poly: rad });
    winde.push({
      t: 'stab',
      m: 'stahl',
      von: [xF - 0.06, yW + 0.03, zW + 0.13],
      bis: [xF - 0.079, yW - 0.012, zW + 0.072],
      q: [0.012, 0.02],
    });
    for (const x of [-1, 1]) {
      winde.push({
        t: 'box',
        m: 'holz',
        a: [x * xF - 0.04, x * xF + 0.04, yW - 0.05, yW + 0.05, zS, zW + 0.09],
        g: 'z',
      });
      winde.push({
        t: 'stab',
        m: 'holz',
        von: [x * xF, yW + 0.44, zS + 0.01],
        bis: [x * xF, yW + 0.03, zW - 0.14],
        q: [0.06, 0.06],
      });
      for (const w of [WINDE_W, WINDE_W + Math.PI / 2]) {
        const c = Math.cos(w) * WINDE.griff,
          e = Math.sin(w) * WINDE.griff;
        winde.push({
          t: 'stab',
          m: 'sp:winde:fun_esche',
          von: [x * 0.2, yW - c, zW - e],
          bis: [x * 0.2, yW + c, zW + e],
          q: [0.03, 0.03],
          rund: 8,
        });
      }
    }
    const kx = -hx + 0.02,
      ky = -hy + 0.42,
      kiste = [];
    for (const t of [-1, 1])
      for (const z of [0.02, 0.13]) {
        kiste.push({
          t: 'box',
          m: 'fun_kiste',
          a: [kx - 0.26, kx + 0.26, ky + t * 0.18 - 0.008, ky + t * 0.18 + 0.008, z, z + 0.09],
          g: 'x',
        });
        kiste.push({
          t: 'box',
          m: 'fun_kiste',
          a: [kx + t * 0.252 - 0.008, kx + t * 0.252 + 0.008, ky - 0.17, ky + 0.17, z, z + 0.09],
          g: 'y',
        });
      }
    [
      [-0.15, -0.07, 0.11],
      [0.02, -0.08, 0.11],
      [0.17, -0.06, 0.11],
      [-0.13, 0.09, 0.11],
      [0.05, 0.1, 0.11],
      [0.17, 0.08, 0.11],
      [-0.06, 0.01, 0.23],
      [0.1, 0.01, 0.23],
    ].forEach(([x, y, z], i) =>
      kiste.push({
        t: 'form',
        art: 'kuerbis',
        m: 'fun_kuerbis',
        c: [kx + x, ky + y, z],
        r: M.rk * (0.9 + ((i * 7) % 5) * 0.03),
        sz: 1,
        k: i,
      })
    );
    for (const p of kiste.filter(p => p.art === 'kuerbis'))
      kiste.push(Object.assign({}, p, { art: 'kuerbisstiel', m: 'fun_kuerbisstiel' }));
    const steine = M.mg;
    return bau(K, T0, o, L, {
      last,
      nurLast: n,
      extra: [
        { id: 'rinne', name: 'Gleitrinne', kg: 6, lager: 'bretter', p: rinne },
        { id: 'winde', name: 'Winde', kg: 9, lager: 'holz', p: winde },
        { id: 'wurfarm', name: 'Wurfarm', kg: Math.round(M.ma), lager: 'holz', p: arm },
        { id: 'kasten', name: 'Gewichtskasten', kg: 24, lager: 'holz', p: korb },
        { id: 'schlinge', name: 'Schlinge mit Beutel', kg: 0.4, p: schlinge },
        { id: 'kuerbisse', name: 'Kiste mit Kürbissen', kg: 14, lager: 'klein', p: kiste },
      ],
      schritte: [
        {
          id: 'arm',
          titel: 'Rinne, Winde und Wurfarm einbauen',
          was: `Die Gleitrinne liegt zwischen den Schwellen, hinten steht die Winde mit Sperrklinke. Ihr Seil läuft unter der Rolle durch zum Arm: So zieht es ihn nach unten und nicht nur nach hinten. Der Wurfarm aus gerader Esche misst ${de(M.lang + M.kurz)} m und dreht sich um die Achse: ${cm(M.lang)} cm auf der Wurfseite, ${cm(M.kurz)} cm auf der Gewichtsseite. Die Achse mit Seife einreiben.`,
          achten: 'Von Hand gedreht läuft der Arm frei durch und berührt nirgends den Rahmen.',
          fehler: 'Fichte mit Ästen nehmen. Der Arm bricht am Ast, und zwar beim Wurf.',
          sicher: 'Niemand greift in den Rahmen, solange der Kasten hängt.',
          werkzeug: ['Säge', 'Bohrer 60 mm', 'Akkuschrauber', 'Ringschlüssel'],
          material: ['Eschenbohle ohne Äste', 'Stahlbolzen 24 mm', 'zwei Stahllaschen'],
          minuten: 180,
          setzt: ['rinne', 'winde', 'wurfarm'],
        },
        {
          id: 'gewicht',
          titel: 'Kasten füllen, Schlinge anknoten',
          was: `Den Kasten an seinen Bolzen hängen und mit ${steine} kg Feldsteinen füllen. Die Schlinge ist ${cm(M.schlinge)} cm lang: ein Seil fest am Arm, das andere mit einer Schlaufe lose über dem Dorn an der Spitze. Dort rutscht sie im richtigen Moment ab.`,
          achten: 'Der erste Wurf geht mit einem halb gefüllten Kasten und einem alten Ball auf die freie Wiese.',
          fehler:
            'Den Dorn gerade lassen. Je stärker er gebogen ist, desto später löst sich die Schlinge und desto flacher fliegt der Kürbis.',
          sicher: 'Alle stehen hinter der Winde, keiner vor oder neben dem Arm.',
          werkzeug: ['Messer', 'Zange', 'Eimer'],
          material: [`${steine} kg Feldsteine`, 'Hanfseil 10 mm', 'ein Stück Segeltuch'],
          minuten: 60,
          setzt: ['kasten', 'schlinge', 'kuerbisse'],
        },
      ],
      phasen: {
        1: ['schwellen', 'Schwellen', 'Schwellen', 'Der Rahmen liegt auf drei Querhölzern im Gras.'],
        2: [
          'rahmen',
          'Schwellen und Rahmen',
          'Rahmen',
          `Ohne Fundament: drei Querhölzer, darauf zwei lange Schwellen. Zwei Pfosten tragen die Achse in ${de(achse, 2)} m Höhe, vier Streben fangen den Stoß in Wurfrichtung auf, zwei weitere stützen zur Seite.`,
        ],
        3: [
          'wurf',
          'Wurfarm, Gewicht, Schlinge',
          'Wurfarm',
          `Wurfarm, Winde und Rinne einbauen, den Kasten mit ${steine} kg Feldsteinen füllen, die Schlinge anknoten. Zum Zielen dreht man das ganze Gestell mit einem Hebel.`,
        ],
      },
      spass: {
        art: 'katapult',
        M,
        hx,
        hy,
        winde: [0, yW, zW],
        griff: [0.2, WINDE.griff * 0.84, WINDE_W],
        rolle: [0, yR + 0.04, 0.155],
        kiste: [kx, ky, 0.3],
        gewicht: +o.gewicht || 2,
      },
      info: { gewicht: steine },
      hoch: zT + 0.1,
      liste: [
        ['Eschenbohle für den Wurfarm', 1],
        ['Stahlachse, Bolzen und Laschen', 1],
        ['Feldsteine für den Kasten (vom Acker)', steine, 'kg'],
        ['Hanfseil 10 mm und Segeltuch', 1, 'Satz'],
      ],
    });
  }
  // the reach with a filling of the crate (1 … 4), the nail bent for it: { weit, los }
  function katapultWeit(o, n) {
    const M = katapultMass(Object.assign({}, o, { gewicht: String(n || o.gewicht || 2) }));
    return Object.assign({ M }, R.bester(M));
  }
  // ---------------------------------------------------------------- 3. the giant swing ----------------------------------------------------------------
  // Two leaning pairs of peeled larch, tied twice, a heavy beam over them, a broad board on two long ropes: it swings along the thing's own y.
  function riesenschaukel(K, T0, o) {
    const L = [],
      H = o.h, // the heads of the legs
      e = 0.1 * H + 0.04, // the legs stand so much wider than they meet the beam
      b = o.w / 2 - 0.32 - e,
      tief = o.d / 2 - 0.32,
      d = H > 4.6 ? 20 : H > 3.7 ? 18 : 16,
      q = H > 4.6 ? [16, 32] : H > 3.7 ? [14, 28] : [14, 28],
      fl = H > 4.6 ? 80 : 60,
      x = z => b + e * (1 - (z - O) / (H - O)),
      y = z => 0.13 + (tief - 0.13) * (1 - (z - O) / (H - O)),
      r = d / 200,
      riegel = (s, z) =>
        teil('balken', [s * (x(z) - r - 0.035), -y(z) - 0.12, z], [s * (x(z) - r - 0.035), y(z) + 0.12, z], {
          q: H > 4.6 ? [10, 16] : [8, 12],
        });
    for (const s of [-1, 1]) {
      for (const v of [-1, 1])
        L.push(
          fuss(s * (b + e), v * tief, [fl, fl]),
          teil('rund', [s * (b + e), v * tief, O], [s * b, v * 0.13, H], { q: [d, d] })
        );
      L.push(riegel(s, H * 0.34), riegel(s, H * 0.68));
    }
    const u = H - 0.1, // the beam lies between the heads of the legs
      zR = H * 0.68;
    L.push(teil('balken', [-b - 0.32, 0, u + q[1] / 200], [b + 0.32, 0, u + q[1] / 200], { q }));
    // braces from the upper ties to the beam: they keep it from racking sideways
    for (const s of [-1, 1]) {
      const x0 = x(zR) - r - 0.075,
        l = u - zR;
      L.push(teil('strebe', [s * x0, 0, zR], [s * (x0 - l * 0.8), 0, u], { q: [8, 10] }));
    }
    const n = L.length,
      sb = 0.3, // the ropes left and right of the hips
      zS = 0.52,
      // at the lowest point of a high swing the ropes carry about two and a half times the weight
      last = L.concat([
        teil('dielen', [-0.6, 0, u + q[1] / 100 + 0.02], [0.6, 0, u + q[1] / 100 + 0.02], { q: [105, 4] }),
      ]),
      seil = [-1, 1].map(s => ({
        t: 'pipe',
        m: 'sp:sitz:fun_schnur',
        ax: 'z',
        c: [s * sb, 0, (u + zS) / 2],
        len: u - zS + 0.04,
        r: 0.012,
        seg: 7,
      })),
      sitz = [
        { t: 'box', m: 'sp:sitz:fun_esche', a: [-sb - 0.08, sb + 0.08, -0.12, 0.12, zS - 0.04, zS], g: 'x' },
        ...[-1, 1].map(s => ({
          t: 'ball',
          m: 'sp:sitz:fun_schnur',
          c: [s * sb, 0, zS - 0.062],
          r: 0.026,
          sz: 0.9,
          det: 1,
        })),
        ...[-1, 1].map(s => ({
          t: 'pipe',
          m: 'sp:sitz:fun_schnur',
          ax: 'z',
          c: [s * sb, 0, zS + 0.16],
          len: 0.05,
          r: 0.019,
          seg: 8,
          cap: true,
        })),
      ],
      haken = [-1, 1].flatMap(s => [
        { t: 'pipe', m: 'stahl', ax: 'y', c: [s * sb, 0, u + 0.02], len: 0.03, r: 0.03, seg: 12, cap: true },
        { t: 'box', m: 'stahl', a: [s * sb - 0.004, s * sb + 0.004, -0.05, 0.05, u - 0.01, u + 0.09], g: 'x' },
      ]);
    return bau(K, T0, o, L, {
      last,
      nurLast: n,
      extra: [
        { id: 'schaukelhaken', name: 'Schaukelhaken mit Lager', kg: 2, p: haken },
        { id: 'schaukelsitz', name: 'Sitzbrett an zwei Tauen', kg: 5, p: seil.concat(sitz) },
      ],
      schritte: [
        {
          id: 'sitz',
          titel: 'Haken, Taue und Sitzbrett',
          was: `Zwei Schaukelhaken mit Gelenklager gehen durch den Balken, ${cm(2 * sb)} cm auseinander. Die Taue sind ${de(u - zS)} m lang: oben mit Kausche, unten unter dem Brett verknotet. Der Sitz hängt ${cm(zS)} cm über dem Boden.`,
          achten: 'Das Brett hängt waagerecht, auch wenn zwei Leute daran ziehen.',
          fehler: 'Das Tau über den Balken legen. Es scheuert sich in einem Sommer durch.',
          sicher: 'Vor und hinter der Schaukel bleibt der Boden frei: kein Stein, kein Zaun, kein Beet.',
          werkzeug: ['Bohrer 12 mm', 'Ringschlüssel', 'Leiter'],
          material: ['zwei Schaukelhaken mit Lager', `${Math.ceil(2 * (u - zS) + 2)} m Hanftau 24 mm`, 'Eschenbrett'],
          minuten: 60,
          setzt: ['schaukelhaken', 'schaukelsitz'],
        },
      ],
      phasen: {
        1: [
          'fundament',
          'Fundamente',
          'Fundament',
          `Vier Fundamente ${fl} × ${fl} cm, 80 cm tief: Wer hoch schaukelt, zieht abwechselnd vorn und hinten an den Beinen. Zwei Tage ruhen lassen.`,
        ],
        2: [
          'gestell',
          'Gestell aus Rundholz',
          'Gestell',
          `Je zwei geschälte Stämme, ${d} cm dick, oben an den Balken gelehnt und zweimal verriegelt. Darauf der Balken ${de(q[0], 0)} × ${de(q[1], 0)} cm in ${de(u)} m Höhe, zwei Streben halten ihn seitlich.`,
        ],
        3: [
          'sitz',
          'Taue und Sitz',
          'Sitz',
          `Schaukelhaken durch den Balken schrauben, zwei Taue von ${de(u - zS)} m, das Sitzbrett. Darunter Rasen oder Rindenmulch, nichts Hartes.`,
        ],
      },
      spass: { art: 'riesenschaukel', u, sitz: zS, l: u - zS, sb },
      info: { seil: r2(u - zS), frei: r2((u - zS) * 0.94 + 0.8) },
      hoch: u + q[1] / 100,
      liste: [
        ['Schaukelhaken mit Lager', 2],
        ['Hanftau 24 mm', Math.ceil(2 * (u - zS) + 2), 'm'],
        ['Sitzbrett aus Esche', 1],
      ],
    });
  }
  // ---------------------------------------------------------------- 4. the open-air cinema ----------------------------------------------------------------
  // A sail between two masts with a yard, hay bales in two rows, an old projector on a crate. The audience looks at the sail along −y.
  function freiluftkino(K, T0, o) {
    const L = [],
      hx = o.w / 2,
      hy = o.d / 2,
      H = o.h,
      yS = -hy + 1.75, // the sail
      xM = hx - 0.25,
      bs = 2 * xM - 0.5, // its width
      zO = H - 0.22,
      hs = Math.min(bs * 0.6, zO - 0.75), // its height: 5 : 3
      zU = zO - hs;
    const dM = H > 3.3 || o.w > 4.8 ? 16 : 14,
      dR = o.w > 4.8 ? 16 : o.w > 3.9 ? 14 : 12,
      fl = o.w > 4.8 ? 80 : 60,
      zK = H * 0.7,
      yF = -hy + 0.1 + fl / 200;
    for (const s of [-1, 1]) {
      L.push(fuss(s * xM, yS, [fl, fl]), teil('rund', [s * xM, yS, O], [s * xM, yS, H + 0.1], { q: [dM, dM] }));
      // held from behind like an easel: a strut pushes and pulls, a rope only pulls – and nobody trips over it in the dark
      L.push(fuss(s * xM, yF, [fl, fl]), teil('rund', [s * xM, yF, O], [s * xM, yS - dM / 200, zK], { q: [12, 12] }));
    }
    L.push(teil('rund', [-xM + dM / 200, yS, zO + 0.08], [xM - dM / 200, yS, zO + 0.08], { q: [dR, dR] }));
    // head braces behind the cloth: without them the frame leans to the side
    for (const s of [-1, 1])
      L.push(
        teil('strebe', [s * (xM - dM / 200), yS, zO - 0.62], [s * (xM - dM / 200 - 0.62), yS, zO + 0.08 - dR / 200], {
          q: [7, 9],
        })
      );
    const n = L.length,
      // the kit reckons with a storm (0.5 kN/m²); a sail is taken down before one: it is sized for force 7 (17 m/s, 0.18 kN/m²), so 36 %
      // of the cloth stand for all of it. Three quarters of its pull hang in the yard, the lashings at the sides take the rest to the masts
      last = L.concat([
        teil('platte', [0, yS, zO - hs * 0.27], [0, yS, zO + 0.08 - dR / 200], {
          q: [Math.round((2 * xM - 0.3) * 100), 1.5],
        }),
      ]);
    // ---- the sail with its lashings ----
    const segel = [
        {
          t: 'form',
          art: 'segel',
          m: 'sp:segel:fun_segel',
          c: [0, yS + 0.045, (zO + zU) / 2],
          r: Math.max(bs, hs) / 2,
          b: bs,
          h: hs,
          sz: 1,
        },
      ],
      schnur = [];
    for (let i = 0; i <= 6; i++) {
      const x = -bs / 2 + (bs * i) / 6;
      schnur.push({
        t: 'stab',
        m: 'fun_schnur',
        von: [x, yS + 0.045, zO - 0.02],
        bis: [x + 0.03, yS + 0.02, zO + 0.08 + dR / 200],
        q: [0.009, 0.009],
        rund: 5,
      });
    }
    for (const s of [-1, 1])
      for (const z of [zU + 0.03, (zU + zO) / 2])
        schnur.push({
          t: 'stab',
          m: 'fun_schnur',
          von: [(s * bs) / 2, yS + 0.045, z],
          bis: [s * (xM - 0.05), yS, z - 0.1],
          q: [0.009, 0.009],
          rund: 5,
        });
    // ---- bales in two rows, the back one between the gaps of the front one; the projector looks over them ----
    const ballen = [],
      plaetze = [],
      cols = [];
    const reihe = (yy, k, xs) =>
      xs.forEach((x, i) => {
        if (Math.abs(x) + 0.5 > hx) return;
        const w = -x * 0.09 + (((i * 7 + k * 3) % 5) - 2) * 0.03;
        ballen.push({
          t: 'form',
          art: 'ballen',
          m: 'fun_stroh',
          c: [x, yy + Math.abs(x) * 0.06, 0.2],
          r: 0.5,
          b: 0.94,
          d: 0.46,
          h: 0.4,
          w,
          sz: 1,
          k: k * 5 + i,
        });
        // its two strings, drawn into the straw
        for (const u of [-0.216, 0.216]) {
          const ring = [];
          for (let j = 0; j <= 16; j++) {
            const a = (j / 16) * Math.PI * 2,
              e = q => Math.sign(q) * Math.pow(Math.abs(q), 0.34) * 0.974,
              y = e(Math.cos(a)) * 0.23,
              c = Math.cos(w),
              sn = Math.sin(w);
            ring.push([
              x + u * 0.94 * c - y * sn,
              yy + Math.abs(x) * 0.06 + u * 0.94 * sn + y * c,
              0.2 + e(Math.sin(a)) * 0.2,
            ]);
          }
          schnur.push({ t: 'form', art: 'schnur', m: 'fun_schnur', c: ring[0], r: 0.0038, nw: 4, p: ring });
        }
        cols.push([x - 0.42, x + 0.42, yy + Math.abs(x) * 0.06 - 0.2, yy + Math.abs(x) * 0.06 + 0.2, 0, 0.38]);
        for (const q of [-0.22, 0.22]) plaetze.push([x + q, yy + Math.abs(x) * 0.06, 0.4]);
      });
    reihe(yS + 3.1, 0, o.w > 3.9 ? [-1.12, 0, 1.12] : [-0.58, 0.58]);
    if (o.d > 6.4) reihe(yS + 4.25, 1, o.w > 3.9 ? [-0.62, 0.62] : [0]);
    const yP = Math.min(hy - 0.32, yS + 5.4),
      xP = o.d > 6.4 && o.w <= 3.9 ? 0.78 : 0,
      zP = 0.86,
      B = (m, x0, x1, y0, y1, z0, z1, g) => ({
        t: 'box',
        m,
        a: [xP + x0, xP + x1, yP + y0, yP + y1, z0, z1],
        g: g || null,
      });
    // two fruit crates on their ends of each other: thin boards nailed to a post in every corner
    const kiste = [];
    for (let i = 0; i < 2; i++) {
      const z0 = i * 0.42;
      for (const t of [-1, 1]) {
        for (let j = 0; j < 3; j++) {
          const z = z0 + 0.02 + j * 0.13;
          kiste.push(B('fun_kiste', -0.25, 0.25, t * 0.19 - 0.006, t * 0.19 + 0.006, z, z + 0.112, 'x'));
          kiste.push(B('fun_kiste', t * 0.243 - 0.006, t * 0.243 + 0.006, -0.183, 0.183, z, z + 0.112, 'y'));
        }
        for (const s of [-1, 1])
          kiste.push(
            B(
              'fun_kiste',
              s * 0.22 - 0.016,
              s * 0.22 + 0.016,
              t * 0.167 - 0.016,
              t * 0.167 + 0.016,
              z0 + 0.015,
              z0 + 0.4,
              'z'
            )
          );
      }
      for (let j = 0; j < 4; j++)
        kiste.push(B('fun_kiste', -0.236, 0.236, -0.176 + j * 0.09, -0.094 + j * 0.09, z0 + 0.012, z0 + 0.022, 'x'));
    }
    for (let j = 0; j < 3; j++)
      kiste.push(B('fun_kiste', -0.27, 0.27, -0.215 + j * 0.145, -0.075 + j * 0.145, zP - 0.022, zP, 'x'));
    // a small-gauge projector of the fifties: enamelled housing with rounded edges, the lamp house with its slots, lens towards the sail, two
    // reels on their arms, the film running from one to the other through the gate, a cable into the grass
    const R = (m, c, mass, kr) => ({
        t: 'form',
        art: 'rundbox',
        m,
        c: [xP + c[0], yP + c[1], zP + c[2]],
        r: Math.max(...mass) / 2,
        mass,
        kr,
      }),
      rohr = (m, ax, c, len, r, seg = 14) => ({
        t: 'pipe',
        m,
        ax,
        c: [xP + c[0], yP + c[1], zP + c[2]],
        len,
        r,
        seg,
        cap: true,
      }),
      stab = (m, von, bis, q) => ({
        t: 'stab',
        m,
        von: [xP + von[0], yP + von[1], zP + von[2]],
        bis: [xP + bis[0], yP + bis[1], zP + bis[2]],
        q,
      }),
      SP = [
        [0.055, -0.2, 0.4],
        [0.055, 0.2, 0.36],
      ],
      pro = [
        R('fun_lack', [-0.015, 0, 0.026], [0.19, 0.3, 0.03], 0.012), // its foot
        R('fun_lack', [0.004, -0.01, 0.135], [0.094, 0.27, 0.2], 0.02),
        R('fun_lack', [-0.084, 0.05, 0.128], [0.082, 0.15, 0.156], 0.022), // the lamp house
        R('stahl', [0.052, -0.03, 0.135], [0.012, 0.2, 0.15], 0.0055), // the door of the gate, its two knobs
        rohr('ofen', 'x', [0.064, -0.09, 0.085], 0.016, 0.013),
        rohr('ofen', 'x', [0.064, 0.04, 0.085], 0.016, 0.018),
        rohr('stahl', 'y', [0.02, -0.19, 0.14], 0.11, 0.021, 16), // the lens in its mount
        rohr('ofen', 'y', [0.02, -0.158, 0.14], 0.03, 0.029, 16),
        rohr('ofen', 'y', [0.02, -0.243, 0.14], 0.014, 0.0245, 16),
        rohr('sp:linse:lampe', 'y', [0.02, -0.2505, 0.14], 0.004, 0.018, 16),
        stab('fun_lack', [0.03, -0.09, 0.2], [0.03, -0.2, 0.4], [0.02, 0.012]),
        stab('fun_lack', [0.03, 0.09, 0.2], [0.03, 0.2, 0.36], [0.02, 0.012]),
        // the film: from the full reel into the housing, out of it to the other one
        stab('ofen', [0.055, -0.125, 0.4], [0.055, -0.075, 0.235], [0.013, 0.0015]),
        stab('ofen', [0.055, 0.07, 0.235], [0.055, 0.162, 0.345], [0.013, 0.0015]),
        ...[0, 1, 2, 3].map(i => R('ofen', [-0.1255, 0.02 + i * 0.022, 0.15], [0.002, 0.008, 0.07], 0.0009)),
        ...[0, 1, 2, 3].map(i => R('ofen', [-0.084, 0.02 + i * 0.022, 0.2065], [0.046, 0.008, 0.002], 0.0009)),
        {
          t: 'form',
          art: 'schnur',
          m: 'ofen',
          c: [xP - 0.1, yP + 0.3, 0.4],
          r: 0.0045,
          nw: 5,
          weich: 5,
          p: [
            [xP - 0.06, yP + 0.12, zP + 0.05],
            [xP - 0.08, yP + 0.19, zP + 0.045],
            [xP - 0.1, yP + 0.235, zP - 0.03],
            [xP - 0.11, yP + 0.23, zP - 0.4],
            [xP - 0.14, yP + 0.245, 0.06],
            [xP - 0.26, yP + 0.31, 0.014],
            [xP - 0.5, yP + 0.22, 0.01],
            [xP - 0.74, yP + 0.33, 0.01],
            [xP - 1.05, yP + 0.24, 0.004],
          ],
        },
        ...SP.flatMap((q, i) => {
          const c = [xP + q[0], yP + q[1], zP + q[2]],
            n = `sp:spule${i + 1}:`;
          return [
            { t: 'form', art: 'spule', m: n + 'stahl', c, r: 0.098, b: 0.017 },
            { t: 'pipe', m: n + 'ofen', ax: 'x', c, len: 0.0145, r: i ? 0.045 : 0.078, seg: 20, cap: true },
          ];
        }),
      ];
    cols.push([xP - 0.26, xP + 0.26, yP - 0.2, yP + 0.2, 0, 1.1]);
    return bau(K, T0, o, L, {
      last,
      nurLast: n,
      cols,
      extra: [
        { id: 'segel', name: 'Segeltuch', kg: 6, lager: 'platten', p: segel.concat(schnur) },
        { id: 'strohballen', name: `${ballen.length} Strohballen`, kg: 14, lager: 'platten', p: ballen },
        { id: 'projektor', name: 'Projektor auf zwei Obstkisten', kg: 11, p: kiste.concat(pro) },
      ],
      schritte: [
        {
          id: 'leinwand',
          titel: 'Segel setzen, Ballen und Projektor stellen',
          was: `Das Segeltuch, ${de(bs)} × ${de(hs)} m, mit Leinen durch die Ösen an die Rah binden, dann seitlich an die Masten spannen. Die Strohballen in ${o.d > 6.4 ? 'zwei Reihen' : 'einer Reihe'} davor, ${de(3.1)} m vom Tuch. Dahinter zwei Obstkisten mit dem Projektor.`,
          achten: 'Das Tuch steht glatt, wölbt sich im Wind aber ein wenig: Dann reißt keine Öse aus.',
          fehler: 'Das Tuch fest anschrauben. Bei der ersten Bö zieht es sonst die Masten um.',
          sicher: 'Ab Windstärke 7 das Segel bergen: Für mehr sind Masten und Fundamente nicht gebaut.',
          werkzeug: ['Messer', 'Leiter', 'Schubkarre'],
          material: [
            'Segeltuch mit Ösen',
            '20 m Leine 8 mm',
            `${ballen.length} Strohballen`,
            'alter Schmalfilmprojektor',
          ],
          minuten: 60,
          setzt: ['segel', 'strohballen', 'projektor'],
        },
      ],
      phasen: {
        1: [
          'fundament',
          'Fundamente',
          'Fundament',
          `Zwei Fundamente für die Masten, zwei für die Streben dahinter. Ein Segel fängt viel Wind, deshalb müssen sie schwer sein: ${fl} × ${fl} cm und 80 cm tief.`,
        ],
        2: [
          'masten',
          'Masten, Streben, Rah',
          'Masten',
          `Zwei geschälte Stämme von ${de(H)} m aufrichten und von hinten abstreben wie eine Staffelei. Dazwischen kommt die Rah, ${dR} cm dick, an der das Segel hängt.`,
        ],
        3: [
          'kino',
          'Segel, Ballen, Projektor',
          'Kino',
          `Das Segel an die Rah binden und seitlich spannen, die Strohballen in Reihen stellen, den Projektor auf zwei Obstkisten. Gespielt wird, wenn es dunkel ist.`,
        ],
      },
      spass: {
        art: 'freiluftkino',
        segel: [0, yS + 0.05, (zO + zU) / 2, bs, hs],
        plaetze,
        projektor: [xP, yP, zP + 0.14],
        spulen: SP.map(q => [xP + q[0], yP + q[1], zP + q[2]]),
      },
      info: { plaetze: plaetze.length },
      hoch: H + 0.1,
      liste: [
        ['Segeltuch mit Ösen', Math.round(bs * hs * 10) / 10, 'm²'],
        ['Leinen 8 mm', 20, 'm'],
        ['Strohballen', ballen.length],
        ['Schmalfilmprojektor (gebraucht)', 1],
      ],
    });
  }
  // ---------------------------------------------------------------- 5. the boule court ----------------------------------------------------------------
  // A frame of squared timber on the ground, filled with fine gravel, a bench beside it, the balls in a rack. One throws along +y.
  function boulebahn(K, T0, o) {
    const L = [],
      hx = o.w / 2 - 0.5, // the court; its bench and the rack stand beside it, inside the thing's width
      hy = o.d / 2,
      n2 = Math.ceil(o.d / 5);
    for (const s of [-1, 1]) {
      for (let i = 0; i < n2; i++)
        L.push(
          laengs(s * (hx - 0.05), -hy + (o.d * i) / n2 + (i ? 0.005 : 0), -hy + (o.d * (i + 1)) / n2, 0, [10, 12])
        );
      L.push(quer(-hx + 0.1, hx - 0.1, s * (hy - 0.05), 0, [10, 12]));
    }
    // the board behind the far end stops what rolls too far
    for (const x of [-1, 0, 1])
      L.push(teil('pfosten', [x * (hx - 0.3), hy - 0.05, 0.12], [x * (hx - 0.3), hy - 0.05, 0.42], { q: [8, 8] }));
    L.push(teil('brett', [-hx + 0.12, hy - 0.11, 0.3], [hx - 0.12, hy - 0.11, 0.3], { q: [2.8, 24] }));
    const kx = -hx - 0.02,
      ky = -hy + 1.1,
      flaeche = [{ t: 'box', m: 'fun_splitt', a: [-hx + 0.1, hx - 0.1, -hy + 0.1, hy - 0.1, 0.0, 0.055], g: 'x' }],
      // the circle one stands in, scratched into the gravel
      kreis = [];
    for (let i = 0; i < 22; i++) {
      const w = (i / 22) * 6.2832;
      kreis.push({
        t: 'box',
        m: 'gel_erde',
        a: [
          Math.cos(w) * 0.25 - 0.03,
          Math.cos(w) * 0.25 + 0.03,
          -hy + 0.95 + Math.sin(w) * 0.25 - 0.012,
          -hy + 0.95 + Math.sin(w) * 0.25 + 0.012,
          0.054,
          0.0565,
        ],
        g: null,
      });
    }
    // a rack: two boards with six holes, the balls in them, the jack beside
    const gestell = [];
    for (const z of [0.3]) {
      gestell.push({ t: 'box', m: 'moebel', a: [kx - 0.09, kx + 0.05, ky - 0.36, ky + 0.36, z, z + 0.03], g: 'y' });
      for (const t of [-1, 1])
        gestell.push({
          t: 'box',
          m: 'holz',
          a: [kx - 0.05, kx + 0.01, ky + t * 0.33 - 0.03, ky + t * 0.33 + 0.03, 0, z],
          g: 'z',
        });
    }
    const kugeln = [];
    for (let i = 0; i < 6; i++)
      kugeln.push({
        t: 'form',
        art: 'kugel',
        m: `sp:kugel${i}:${i < 3 ? 'fun_kugel' : 'fun_kugel2'}`,
        c: [kx - 0.02, ky - 0.29 + i * 0.115, 0.36],
        r: 0.037,
        sz: 1,
        nu: 10,
        nw: 18,
      });
    // a rake leans on the board at the far end: the gravel is drawn smooth after a game
    const re = [];
    re.push({
      t: 'stab',
      m: 'moebel',
      von: [hx * 0.55, hy - 0.62, 0.07],
      bis: [hx * 0.42, hy - 0.11, 1.28],
      q: [0.026, 0.026],
      rund: 7,
    });
    re.push({
      t: 'stab',
      m: 'moebel',
      von: [hx * 0.55 - 0.24, hy - 0.62, 0.09],
      bis: [hx * 0.55 + 0.24, hy - 0.62, 0.09],
      q: [0.03, 0.03],
    });
    for (let i = 0; i < 9; i++)
      re.push({
        t: 'box',
        m: 'stahl',
        a: [
          hx * 0.55 - 0.215 + i * 0.054 - 0.003,
          hx * 0.55 - 0.215 + i * 0.054 + 0.003,
          hy - 0.624,
          hy - 0.616,
          0.055,
          0.09,
        ],
        g: null,
      });
    kugeln.push({ t: 'ball', m: 'sp:sau:bl_rot', c: [kx - 0.02, ky + 0.345, 0.345], r: 0.016, sz: 1, det: 2 });
    // the bench on the other side: a log cut in half on two pieces of trunk
    const bank = [],
      by = 0,
      bx = hx + 0.28;
    for (const t of [-1, 1])
      bank.push({
        t: 'pipe',
        m: 'scheit',
        ax: 'z',
        c: [bx, by + t * 0.62, 0.18],
        len: 0.36,
        r: 0.15,
        seg: 12,
        cap: true,
      });
    bank.push({ t: 'box', m: 'moebel', a: [bx - 0.17, bx + 0.17, by - 0.9, by + 0.9, 0.36, 0.44], g: 'y' });
    return bau(K, T0, o, L, {
      extra: [
        { id: 'splitt', name: 'Splitt 0–5, abgezogen', kg: 900, lager: 'schuett', p: flaeche },
        { id: 'wurfkreis', name: 'Wurfkreis', kg: 1, p: kreis },
        { id: 'kugelbrett', name: 'Brett mit sechs Kugeln', kg: 7, p: gestell.concat(kugeln) },
        { id: 'rechen', name: 'Rechen', kg: 1.5, p: re },
        { id: 'bank', name: 'Bank aus einer Bohle', kg: 24, lager: 'holz', p: bank },
      ],
      cols: [[bx - 0.17, bx + 0.17, by - 0.9, by + 0.9, 0, 0.44]],
      schritte: [
        {
          id: 'splitt',
          titel: 'Splitt einfüllen und abziehen',
          was: `Die Grasnarbe innerhalb des Rahmens abheben, 10 cm Schotter verdichten, darauf ${de(2 * hx * o.d * 0.055, 1)} m³ Splitt. Mit einer Latte über den Rahmen abziehen und mit der Handwalze zweimal längs und quer gehen.`,
          achten: 'Eine Kugel, ganz langsam gerollt, läuft geradeaus und bleibt nicht vor der ersten Mulde liegen.',
          fehler: 'Rundkies nehmen. Darin bleibt jede Kugel stecken, Splitt verzahnt sich.',
          sicher: 'Den Handstampfer nicht barfuß führen.',
          werkzeug: ['Schaufel', 'Abziehlatte', 'Handwalze', 'Schubkarre'],
          material: [`${de(2 * hx * o.d * 0.18, 1)} t Schotter 0–32`, `${de(2 * hx * o.d * 0.1, 1)} t Splitt 0–5`],
          leute: 2,
          minuten: Math.round(2 * hx * o.d * 9),
          setzt: ['splitt', 'wurfkreis'],
        },
        {
          id: 'zubehoer',
          titel: 'Bank und Kugelbrett aufstellen',
          was: 'Neben die Bahn eine Bohle auf zwei Stammstücke legen und verschrauben, dazu ein Brett mit Mulden für sechs Kugeln und das Schweinchen, die kleine Zielkugel aus Holz. Der Rechen zieht den Splitt nach dem Spiel wieder glatt.',
          achten: 'Von der Bank aus sieht man die ganze Bahn, sie steht im Abendschatten.',
          fehler: 'Die Bank ans Ende stellen. Dort landen die Kugeln.',
          werkzeug: ['Akkuschrauber', 'Lochsäge 60 mm'],
          material: ['Lärchenbohle', 'zwei Stammstücke', 'sechs Kugeln, ein Schweinchen', 'Holzrechen'],
          minuten: 45,
          setzt: ['kugelbrett', 'bank', 'rechen'],
        },
      ],
      phasen: {
        2: [
          'rahmen',
          'Rahmen',
          'Rahmen',
          'Kanthölzer aus Lärche rechtwinklig auf den Boden legen und an den Ecken verschrauben, am Ende ein Brett, das zu weite Kugeln aufhält. Die Diagonalen müssen gleich lang sein.',
        ],
        3: [
          'bahn',
          'Splitt, Bank, Kugeln',
          'Bahn',
          'Grasnarbe abheben, Schotter verdichten, Splitt einfüllen und abziehen. Dazu die Bank und das Brett mit den Kugeln.',
        ],
      },
      spass: {
        art: 'boulebahn',
        hx: hx - 0.1,
        hy: hy - 0.1,
        z: 0.055,
        kreis: [0, -hy + 0.95],
        bande: hy - 0.125,
        brett: [kx - 0.02, ky, 0.36],
        bank: [
          [bx, by - 0.5, 0.44],
          [bx, by + 0.5, 0.44],
        ],
      },
      info: {},
      foot: { bare: true },
      hoch: 0.62,
      liste: [
        ['Schotter 0–32', Math.round(2 * hx * o.d * 1.8) / 10, 't'],
        ['Splitt 0–5', Math.round(2 * hx * o.d) / 10, 't'],
        ['Boulekugeln und Schweinchen', 1, 'Satz'],
        ['Holzrechen', 1],
        ['Bohle und Stammstücke für die Bank', 1, 'Satz'],
      ],
    });
  }
  // ---------------------------------------------------------------- 6. the wobbly bridge ----------------------------------------------------------------
  // Two decks with stairs, between them boards on steel ropes (the kit's rope bridge, gb_frei_beispiele.js): new is that it moves under one's
  // steps – the walkway is drawn as parts of its own (gg/gg_spass_steg.js), its data go along.
  function wackelbruecke(K, T0, o) {
    const weit = Math.max(3, Math.min(8, o.w - 6.9)),
      L = F.norm(BSP.BEISPIELE.find(e => e.id === 'seilbruecke').baue({ weit, hoch: Math.max(1, o.h) })),
      iS = L.findIndex(p => p.k === 'haengesteg'),
      p = L[iS];
    return bau(K, T0, o, L, {
      beweglich: [[iS, 'steg']],
      phasen: {
        1: [
          'fundament',
          'Fundamente',
          'Fundament',
          'Acht Fundamente für die zwei Podeste. Der Steg zieht kräftig nach innen: Die Abspannseile leiten den Zug in die äußeren Fundamente, die deshalb größer sind.',
        ],
        2: [
          'podeste',
          'Zwei Podeste',
          'Podeste',
          `Pfosten, Balken, Streben und Dielen: zwei Podeste, ${de(Math.max(1, o.h))} m hoch. Die inneren Pfosten stehen einen Meter über, an ihnen hängen die Seile.`,
        ],
        3: [
          'steg',
          'Steg, Geländer, Treppen',
          'Steg',
          `Zwei Tragseile über ${de(weit)} m spannen und ${cm(p.s)} cm durchhängen lassen, Brett für Brett auflegen, Handseile, Geländer, Treppen. Straffer gespannt schwankt er weniger, zieht aber umso stärker.`,
        ],
      },
      spass: {
        art: 'wackelbruecke',
        a: p.a,
        b: p.b,
        s: p.s,
        breit: p.q[0] / 100,
        l: Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1]),
      },
      info: { weit },
      hoch: Math.max(1, o.h) + 1.1,
    });
  }
  // a point of the cinema's sail (u, v 0 … 1 from its lower left corner as the audience sees it from behind): filled a little by the wind, the
  // lower edge hanging in shallow bows; t: seconds – the evening air moves it (null: as built)
  function tuch(u, v, c, b, h, t = null) {
    const rand = Math.sin(Math.PI * u) * Math.sin(Math.PI * Math.min(1, v * 0.9 + 0.12)),
      wind =
        t === null
          ? 0
          : 0.026 * Math.sin(t * 0.83 + 0.4 * Math.sin(t * 0.31)) +
            0.011 * Math.sin(u * 7 - t * 2.3) +
            0.008 * Math.sin(u * 4 + v * 5 - t * 3.1),
      zipfel = 0.035 * Math.abs(Math.sin(u * Math.PI * 3)) * (1 - v) * (1 - v);
    return [c[0] + (u - 0.5) * b, c[1] + (0.1 + wind) * rand, c[2] + (v - 0.5) * h + zipfel];
  }
  // ---------------------------------------------------------------- 7. the marble run that plays Bach ----------------------------------------------------------------
  const HILF = {
    teil,
    fuss,
    bau,
    de,
    cm,
    // a squared timber anywhere: a → b its middle line
    balken: (a, b, q) => teil('balken', a, b, { q }),
  };
  const murmelbahn = (K, T0, o) => GBSPMURMEL.bau(HILF, K, T0, o);
  // ---------------------------------------------------------------- 8. the water wheel with its chimes ----------------------------------------------------------------
  const glockenrad = (K, T0, o) => GBSPRAD.bau(HILF, K, T0, o);
  // ---------------------------------------------------------------- shapes the kit does not have ----------------------------------------------------------------
  // triangles of { t: 'form', art, c, r, … } as the 3D garden draws them (x, up, −y): { pos, nor, uv }
  function netz(p) {
    const eigen = GBSPFORM.netz(p);
    if (eigen) return eigen;
    const P = [],
      N = [],
      U = [],
      tri = (a, b, c, na, nb, nc) => {
        for (const [q, n] of [
          [a, na],
          [b, nb],
          [c, nc],
        ]) {
          P.push(q[0], q[1], q[2]);
          N.push(n[0], n[1], n[2]);
          U.push(q[0] + q[2] * 0.3, q[1]);
        }
      };
    // a surface of revolution whose radius may change with the angle: f(u 0…1 from the bottom to the top, w) → [radius, height]
    const dreh = (f, nu, nw, c) => {
      const at = (i, j) => {
          const w = (j / nw) * Math.PI * 2,
            [r, h] = f(i / nu, w);
          return [c[0] + Math.cos(w) * r, c[2] + h, -(c[1] + Math.sin(w) * r)];
        },
        nr = (i, j) => {
          const a = at(Math.max(0, i - 0.5), j),
            b = at(Math.min(nu, i + 0.5), j),
            d = at(i, j - 0.5),
            e = at(i, j + 0.5),
            u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
            v = [e[0] - d[0], e[1] - d[1], e[2] - d[2]],
            n = [v[1] * u[2] - v[2] * u[1], v[2] * u[0] - v[0] * u[2], v[0] * u[1] - v[1] * u[0]],
            l = Math.hypot(...n);
          return l > 1e-12 ? n.map(q => q / l) : [0, i > nu / 2 ? 1 : -1, 0];
        };
      for (let i = 0; i < nu; i++)
        for (let j = 0; j < nw; j++) {
          const a = at(i, j),
            b = at(i, j + 1),
            d = at(i + 1, j + 1),
            e = at(i + 1, j),
            q = [nr(i, j), nr(i, j + 1), nr(i + 1, j + 1), nr(i + 1, j)];
          tri(a, b, d, q[0], q[1], q[2]);
          tri(a, d, e, q[0], q[2], q[3]);
        }
    };
    const r = p.r;
    if (p.art === 'beutel') {
      // a leather pouch, open to the top: a shallow bowl, longer than wide
      dreh(
        (u, w) => [r * Math.sin((0.08 + u * 0.92) * 1.5) * (1 + 0.18 * Math.cos(2 * w)), -r * 0.62 * Math.cos(u * 1.5)],
        4,
        12,
        p.c
      );
      dreh(
        (u, w) => [
          r * 0.96 * Math.sin((0.08 + (1 - u) * 0.92) * 1.5) * (1 + 0.18 * Math.cos(2 * w)),
          -r * 0.58 * Math.cos((1 - u) * 1.5),
        ],
        4,
        12,
        p.c
      );
    } else if (p.art === 'segel') {
      // canvas b × h in the plane x–z, filled a little by the wind, its lower edge hanging in shallow bows; both sides; the picture once over it
      const nx = 18,
        nz = 12,
        at = (i, j) => {
          const q = tuch(i / nx, j / nz, p.c, p.b, p.h);
          return [q[0], q[2], -q[1]];
        },
        n0 = (i, j) => {
          const a = at(i - 0.5, j),
            b = at(i + 0.5, j),
            c = at(i, j - 0.5),
            d = at(i, j + 0.5),
            u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
            v = [d[0] - c[0], d[1] - c[1], d[2] - c[2]],
            n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]],
            l = Math.hypot(...n) || 1;
          return n.map(q => q / l);
        };
      for (const seite of [1, -1])
        for (let i = 0; i < nx; i++)
          for (let j = 0; j < nz; j++) {
            const E = [
              [i, j],
              [i + 1, j],
              [i + 1, j + 1],
              [i, j + 1],
            ];
            for (const D of seite > 0
              ? [
                  [0, 1, 2],
                  [0, 2, 3],
                ]
              : [
                  [0, 2, 1],
                  [0, 3, 2],
                ])
              for (const k of D) {
                const q = at(...E[k]),
                  n = n0(...E[k]);
                P.push(q[0], q[1], q[2] - (seite < 0 ? 0.002 : 0));
                N.push(n[0] * seite, n[1] * seite, n[2] * seite);
                // (the audience looks along −y: its left is the thing's +x … the picture runs from there)
                U.push(E[k][0] / nx, E[k][1] / nz);
              }
          }
    } else if (p.art === 'ballen') {
      // a small square bale: edges pressed round, sides bulging between its two strings
      const c = Math.cos(p.w || 0),
        sn = Math.sin(p.w || 0),
        k = p.k || 0,
        nz = 10,
        profil = 16,
        ring = u => {
          // u along the bale: waisted where the strings cut in
          const schnur =
            1 -
            0.045 * (Math.exp(-(((u - 0.27) / 0.035) ** 2)) + Math.exp(-(((u - 0.73) / 0.035) ** 2))) -
            0.05 * Math.pow(Math.abs(2 * u - 1), 9);
          return schnur;
        },
        at = (i, j) => {
          const u = i / nz,
            w = (j / profil) * Math.PI * 2,
            // a rounded rectangle
            e = 0.34,
            y = Math.sign(Math.cos(w)) * Math.pow(Math.abs(Math.cos(w)), e) * (p.d / 2),
            z = Math.sign(Math.sin(w)) * Math.pow(Math.abs(Math.sin(w)), e) * (p.h / 2),
            f = ring(u) * (1 + 0.012 * Math.sin(w * 3 + k + u * 5)),
            x = (u - 0.5) * p.b;
          return [p.c[0] + x * c - y * f * sn, p.c[2] + z * f, -(p.c[1] + x * sn + y * f * c)];
        },
        // the way its side looks there: round over the edges, flat between them
        nr = j => {
          const w = (j / profil) * Math.PI * 2,
            y = (Math.sign(Math.cos(w)) * Math.pow(Math.abs(Math.cos(w)), 1.66)) / p.d,
            z = (Math.sign(Math.sin(w)) * Math.pow(Math.abs(Math.sin(w)), 1.66)) / p.h,
            l = Math.hypot(y, z) || 1;
          return [(-y * sn) / l, z / l, (-y * c) / l];
        },
        // the straw's picture in metres, over the face it lies in
        uv = (q, oben) => [q[0] * 1.4 + (oben ? 0 : q[2] * 0.6), oben ? q[2] * 1.4 : q[1] * 1.4],
        drei = (e, n, oben) =>
          e.forEach((q, i) => {
            P.push(...q);
            N.push(...n[i]);
            U.push(...uv(q, oben));
          });
      for (let i = 0; i < nz; i++)
        for (let j = 0; j < profil; j++) {
          const A = at(i, j),
            Bq = at(i, j + 1),
            Cq = at(i + 1, j + 1),
            D = at(i + 1, j),
            n0 = nr(j),
            n1 = nr(j + 1),
            oben = Math.abs(n0[1] + n1[1]) > 1.4;
          drei([A, Bq, Cq], [n0, n1, n1], oben);
          drei([A, Cq, D], [n0, n1, n0], oben);
        }
      for (const i of [0, nz]) {
        const g = i ? 1 : -1,
          m = [p.c[0] + g * 0.5 * p.b * c * 1.01, p.c[2], -(p.c[1] + g * 0.5 * p.b * sn * 1.01)],
          n = [g * c, 0, -g * sn];
        for (let j = 0; j < profil; j++)
          drei(i ? [m, at(i, j), at(i, j + 1)] : [m, at(i, j + 1), at(i, j)], [n, n, n], false);
      }
    }
    return { pos: new Float32Array(P), nor: new Float32Array(N), uv: new Float32Array(U) };
  }
  // ---------------------------------------------------------------- what the adviser says ----------------------------------------------------------------
  // [[level, key, text, reason]] for a planned thing; site: GPLAN.site(), x.plants: [{ x, y, r, tree, name }], nach: where its
  // front looks („Süden“)
  const drin = (p, poly) => {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i],
        b = poly[j];
      if (a[1] > p[1] !== b[1] > p[1] && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  };
  const zur = { m: 'der ', f: 'die ', n: 'das ' };
  function rat(it, site, x = {}, nach = '') {
    const out = [],
      B = it.B,
      a = (it.az * Math.PI) / 180,
      u = [Math.sin(a), Math.cos(a)], // along the thing's own x …
      v = [-Math.cos(a), Math.sin(a)], // … and y
      eigen = (px, py) => [(px - it.x) * u[0] + (py - it.y) * u[1], (px - it.x) * v[0] + (py - it.y) * v[1]],
      baeume = [
        ...((site && site.trees) || []).map(t => ({ x: t[0], y: t[1], r: t[2] || 1.6, name: 'ein Baum' })),
        ...(x.plants || []).filter(q => q.tree).map(q => ({ x: q.x, y: q.y, r: q.r || 1.6, name: q.name })),
      ];
    if (B.spass.art === 'murmelbahn') out.push(...GBSPMURMEL.rat(B));
    else if (B.spass.art === 'glockenrad')
      out.push(...GBSPRAD.rat(B, { bach: !!(site && site.brook && site.brook(it.x, it.y) < 9) }));
    else if (B.spass.art === 'seilbahn') {
      const S = B.spass,
        I = B.extra;
      // what stands in the way of the feet
      let nah = null;
      for (const b of baeume) {
        const [l, q] = eigen(b.x, b.y);
        if (l > S.a[0] + 1.5 && l < S.a[0] + S.l && Math.abs(q) < 1.5 && (!nah || Math.abs(q) < nah.d))
          nah = { d: Math.abs(q), name: b.name };
      }
      if (nah)
        out.push([
          'warn',
          'seil-baum',
          `Seilbahn: neben der Bahn steht ${nah.name}, nur ${de(nah.d)} m vom Seil.`,
          'Links und rechts vom Seil müssen 1,50 m frei sein: Der Sitz pendelt, und mit den Beinen lenkt niemand. Die Linie ein Stück versetzen.',
        ]);
      out.push([
        'tipp',
        'seilbahn',
        `Seilbahn: das Podest wird ${de(I.podest)} m hoch, am tiefsten Punkt schwebt man ${cm(I.tief)} cm über dem Gras.`,
        `In der Mitte zieht das Seil mit ${de(I.seilzug)} kN an jedem Mast, das ist das Gewicht von ${Math.round((I.seilzug * 1000) / 9.81 / 10) * 10} kg. Deshalb je zwei Abspannseile nach hinten in schwere Fundamente. Straffer gespannt zöge es noch stärker: halber Durchhang, doppelter Zug. Seil, Klemmen und Rolle jedes Frühjahr prüfen. Sicherheitshinweis: Unter der Bahn steht niemand, der seinen Hut behalten will.`,
      ]);
    } else if (B.spass.art === 'katapult') {
      const W = katapultWeit(B.o).weit,
        f = v;
      let ziel = null;
      for (const b of (site && site.buildings) || []) {
        // the nearest point of the building in the line of fire
        for (let l = 1.5; l <= W + 5; l += 0.5) {
          const s = 1 + l * 0.05;
          if ([-s, 0, s].some(q => drin([it.x + f[0] * l + u[0] * q, it.y + f[1] * l + u[1] * q], b.foot))) {
            if (!ziel || l < ziel.l) ziel = { l, b };
            break;
          }
        }
      }
      if (ziel) {
        const n = (zur[ziel.b.g] || '') + ziel.b.name;
        out.push([
          ziel.l > W * 0.55 ? 'warn' : 'hint',
          'katapult-ziel',
          `Kürbis-Katapult: in Wurfrichtung steht nach ${de(Math.round(ziel.l), 0)} m ${n} – der Kürbis fliegt rund ${de(W, 0)} m.`,
          ziel.b.key === 'greenhouse'
            ? 'Ein Kürbis von anderthalb Kilo kommt mit über 50 km/h herunter. Das überlebt keine Scheibe: das Gestell drehen oder Steine aus dem Kasten nehmen.'
            : 'Das Gestell drehen oder Steine aus dem Kasten nehmen, bis der Bogen davor endet.',
        ]);
      }
      // a tree under the arc: the sling throws at about 45°, in the middle the arc is a quarter of its length high
      let ast = null;
      for (const b of baeume) {
        const [q, l] = eigen(b.x, b.y);
        if (l < 0.5 || l > W * 0.95 || Math.abs(q) > 1.2 + b.r * 0.8) continue;
        if (4 + b.r * 1.5 > l * (1 - l / W) && (!ast || l < ast.l)) ast = { l, name: b.name };
      }
      if (ast)
        out.push([
          'warn',
          'katapult-baum',
          `Kürbis-Katapult: nach ${de(Math.max(1, Math.round(ast.l)), 0)} m steht ${ast.name} in der Flugbahn.`,
          'Der Kürbis steigt erst steil auf und bleibt in der Krone hängen. Das Gestell drehen oder ein paar Meter versetzen, bis der Himmel davor frei ist.',
        ]);
      let grenze = 0;
      if (site && site.boundary)
        for (let l = 1; l <= W && !grenze; l += 0.5)
          if (!drin([it.x + f[0] * l, it.y + f[1] * l], site.boundary)) grenze = l;
      if (grenze)
        out.push([
          'hint',
          'katapult-grenze',
          `Kürbis-Katapult: nach ${de(Math.round(grenze), 0)} m fliegt der Kürbis über die Grenze.`,
          'Drüben stehen auch Gewächshäuser. Erst mit den Nachbarn reden – oder anders herum stellen.',
        ]);
      if (!ziel && !grenze && !ast)
        out.push([
          'tipp',
          'katapult',
          `Kürbis-Katapult: mit dieser Füllung fliegt der Kürbis rund ${de(W, 0)} m nach ${nach}, das Feld davor ist frei.`,
          'Vor dem Wurf muss die ganze Bahn frei sein, zehn Meter zu beiden Seiten; alle stehen hinter der Winde. Mehr Steine im Kasten werfen weiter, ein stärker gebogener Dorn wirft flacher. Sicherheitshinweis: Vor dem Wurf zählt man Kürbisse und Nachbarn, danach nur noch die Nachbarn.',
        ]);
    } else if (B.spass.art === 'riesenschaukel') {
      const I = B.extra,
        weit = I.frei;
      // what stands where the feet fly: a strip two metres wide before and behind
      let nah = null;
      const sieh = (px, py, r, name) => {
        const [q, l] = eigen(px, py);
        if (Math.abs(q) < 1 + r && Math.abs(l) < weit + r && (!nah || Math.abs(l) - r < nah.l))
          nah = { l: Math.max(0, Math.abs(l) - r), name };
      };
      for (const b of baeume) sieh(b.x, b.y, 0.25, b.name);
      for (const b of (site && site.buildings) || [])
        for (const q of b.foot) sieh(q[0], q[1], 0, (zur[b.g] || '') + b.name);
      if (nah)
        out.push([
          'warn',
          'schaukel-frei',
          `Riesenschaukel: ${de(Math.round(nah.l * 10) / 10)} m davor oder dahinter steht ${nah.name}.`,
          `Die Taue sind ${de(I.seil)} m lang, mit ausgestreckten Beinen braucht man vorn und hinten je ${de(weit)} m. Die Schaukel drehen oder weiter weg stellen.`,
        ]);
      out.push([
        'tipp',
        'schaukel',
        `Riesenschaukel: vorn und hinten je ${de(weit)} m frei halten, ein Hin und Her dauert ${de(R.periode(I.seil, 0.6))} s.`,
        'Bei vollem Schwung ziehen die Taue mit dem Zweieinhalbfachen des Gewichts am Balken, abwechselnd nach vorn und nach hinten. Darum stehen die Beine schräg und die Fundamente 80 cm tief. Taue und Haken jedes Frühjahr ansehen. Sicherheitshinweis: Wer abspringt, sollte wissen, wo die Rosen stehen.',
      ]);
    } else if (B.spass.art === 'freiluftkino') {
      // the audience looks along −y: into the evening sun?
      const kurs = (((it.az + 90) % 360) + 360) % 360;
      if (kurs > 255 && kurs < 335)
        out.push([
          'hint',
          'kino-sonne',
          'Freiluftkino: das Publikum schaut nach Nordwesten, genau in die Abendsonne.',
          'Im Juni wird es erst gegen 22 Uhr dunkel, und bis dahin blendet der helle Himmel hinter dem Segel. Mit Blick nach Osten oder Süden kann der Film eine halbe Stunde früher beginnen.',
        ]);
      out.push([
        'tipp',
        'kino',
        `Freiluftkino: ${B.extra.plaetze} Plätze auf Stroh, das Segel hält Wind bis Stärke 7 aus.`,
        'Vor einem Sturm wird das Tuch abgenommen, dafür ist es nur gebunden. Die Strohballen halten einen Sommer, danach mulchen sie die Beete. Strom für den Projektor: 60 bis 100 Watt, das schafft eine kleine Powerstation den ganzen Abend. Sicherheitshinweis: Kerzen und Strohballen sitzen nie in derselben Reihe.',
      ]);
    } else if (B.spass.art === 'boulebahn') {
      const boden = x.ground || (typeof window !== 'undefined' && window.KERN && window.KERN.ground),
        h = [-1, 1].map(s => {
          const l = s * (B.foot.hy - 0.5);
          return (boden && boden(it.x + v[0] * l, it.y + v[1] * l)) || 0;
        }),
        fall = Math.abs(h[1] - h[0]);
      if (fall / (2 * B.foot.hy - 1) > 0.015)
        out.push([
          'hint',
          'boule-gefaelle',
          `Boule-Bahn: der Boden fällt auf der Länge um ${cm(fall)} cm.`,
          'Eine Kugel rollt schon bei zwei Prozent Gefälle merklich weiter. Quer zum Hang stellen oder den Untergrund vor dem Schotter waagerecht abziehen.',
        ]);
      out.push([
        'tipp',
        'boule',
        'Boule-Bahn: zwei Zentimeter Quergefälle genügen, dann läuft der Regen ab.',
        'Darunter gehören 10 cm Schotter, verdichtet, sonst bleibt der Splitt nach jedem Regen weich. Unkraut kommt nur, wo lange niemand spielt. Sicherheitshinweis: Barfuß spielt man hier genau einmal.',
      ]);
    } else if (B.spass.art === 'wackelbruecke') {
      out.push([
        'tipp',
        'steg',
        `Wackelbrücke: der Steg hängt ${de(B.extra.weit)} m frei zwischen den Podesten und gibt unter jedem Schritt nach.`,
        'Höchstens zwei Leute auf einmal, und nicht im Gleichschritt: Dann schaukelt er sich auf. Straffere Seile schwanken weniger, ziehen aber viel stärker an den Podesten. Sicherheitshinweis: Niemand geht hier mit vollem Kaffee hinüber.',
      ]);
    }
    return out;
  }
  // ---------------------------------------------------------------- how it looks in the plan ----------------------------------------------------------------
  // p(lx, ly) → a point of the picture; the lines over the thing's outline as SVG
  function planbild(B, p) {
    const S = B.spass,
      P = q =>
        p(q[0], q[1])
          .map(w => w.toFixed(1))
          .join(','),
      zug = (L, zu) => 'M' + L.map(P).join(' L') + (zu ? ' Z' : ''),
      strich = (d, w = 1.6, f = 'none', c = '#5b4632') =>
        `<path d="${d}" fill="${f}" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" pointer-events="none"/>`,
      kreis = (x, y, r, f) => {
        const L = [];
        for (let i = 0; i < 14; i++) L.push([x + r * Math.cos((i / 14) * 6.283), y + r * Math.sin((i / 14) * 6.283)]);
        return strich(zug(L, true), 1, f);
      };
    if (S.art === 'murmelbahn') return GBSPMURMEL.bild({ strich, zug, kreis }, B);
    if (S.art === 'glockenrad') return GBSPRAD.bild({ strich, zug, kreis }, B);
    if (S.art === 'seilbahn') {
      const [x] = S.a,
        e = x + S.l,
        h = B.foot.hx - 0.4;
      return (
        strich(
          zug(
            [
              [x + 0.3, -0.9],
              [x + 1.78, -0.9],
              [x + 1.78, 0.9],
              [x + 0.3, 0.9],
            ],
            true
          ),
          1,
          '#c8a06a'
        ) +
        [-1, 1]
          .map(s =>
            strich(
              zug([
                [-h, s * 0.85],
                [x, 0],
              ]) +
                zug([
                  [h, s * 0.85],
                  [e, 0],
                ]),
              1
            )
          )
          .join('') +
        strich(
          zug([
            [x, 0],
            [e, 0],
          ]),
          1.8,
          'none',
          '#3a3f45'
        ) +
        strich(
          zug([
            [e - 2.4, 0.5],
            [e - 1.6, 0],
            [e - 2.4, -0.5],
          ]),
          1.8,
          'none',
          '#3a3f45'
        ) +
        kreis(x, 0, 0.16, '#6b4f33') +
        kreis(e, 0, 0.16, '#6b4f33')
      );
    }
    if (S.art === 'katapult') {
      const M = S.M,
        y = B.foot.hy;
      return (
        strich(
          zug([
            [-0.4, -y],
            [-0.4, y],
          ]) +
            zug([
              [0.4, -y],
              [0.4, y],
            ]),
          2.2
        ) +
        strich(
          zug([
            [-0.6, M.yA],
            [0.6, M.yA],
          ]),
          2
        ) +
        strich(
          zug([
            [0, M.yA - M.lang * 0.76],
            [0, M.yA + M.kurz],
          ]),
          2.6,
          'none',
          '#a9763f'
        ) +
        strich(
          zug([
            [0, y + 0.4],
            [0, y + 2.2],
          ]) +
            zug([
              [-0.45, y + 1.5],
              [0, y + 2.2],
              [0.45, y + 1.5],
            ]),
          1.6,
          'none',
          '#c0562b'
        )
      );
    }
    if (S.art === 'riesenschaukel') {
      const hx = B.foot.hx - 0.3,
        hy = B.foot.hy - 0.3,
        w = B.extra.frei;
      return (
        strich(
          zug([
            [-hx, -hy],
            [-hx * 0.72, 0],
            [-hx, hy],
          ]) +
            zug([
              [hx, -hy],
              [hx * 0.72, 0],
              [hx, hy],
            ]),
          1.8
        ) +
        strich(
          zug([
            [-hx * 0.9, 0],
            [hx * 0.9, 0],
          ]),
          2.6,
          'none',
          '#a9763f'
        ) +
        // where the feet fly
        strich(
          zug([
            [0, -w],
            [0, w],
          ]) +
            zug([
              [-0.35, -w + 0.5],
              [0, -w],
              [0.35, -w + 0.5],
            ]) +
            zug([
              [-0.35, w - 0.5],
              [0, w],
              [0.35, w - 0.5],
            ]),
          1.2,
          'none',
          '#c0562b'
        ) +
        strich(
          zug(
            [
              [-0.35, -0.13],
              [0.35, -0.13],
              [0.35, 0.13],
              [-0.35, 0.13],
            ],
            true
          ),
          1,
          '#c8a06a'
        )
      );
    }
    if (S.art === 'freiluftkino') {
      const [, y, , b] = S.segel;
      let d = '';
      for (let i = 0; i < S.plaetze.length; i += 2) {
        const p = S.plaetze[i],
          q = S.plaetze[i + 1];
        d += zug(
          [
            [p[0] - 0.24, p[1] - 0.2],
            [q[0] + 0.24, q[1] - 0.2],
            [q[0] + 0.24, q[1] + 0.2],
            [p[0] - 0.24, p[1] + 0.2],
          ],
          true
        );
      }
      return (
        strich(
          zug([
            [-b / 2, y],
            [-b / 4, y + 0.1],
            [0, y + 0.13],
            [b / 4, y + 0.1],
            [b / 2, y],
          ]),
          3.4,
          'none',
          '#f2ede0'
        ) +
        strich(
          zug([
            [-b / 2 - 0.3, y],
            [b / 2 + 0.3, y],
          ]),
          1.2
        ) +
        strich(d, 0.8, '#dcc377') +
        strich(
          zug([
            [S.projektor[0], S.projektor[1]],
            [-b / 2, y],
          ]) +
            zug([
              [S.projektor[0], S.projektor[1]],
              [b / 2, y],
            ]),
          0.7,
          'none',
          '#b08a3a'
        ) +
        kreis(S.projektor[0], S.projektor[1], 0.16, '#3a3f45')
      );
    }
    if (S.art === 'boulebahn')
      return (
        strich(
          zug(
            [
              [-S.hx, -S.hy],
              [S.hx, -S.hy],
              [S.hx, S.hy],
              [-S.hx, S.hy],
            ],
            true
          ),
          2.2,
          '#cfc7b4'
        ) +
        kreis(S.kreis[0], S.kreis[1], 0.26, 'none') +
        [
          [-0.3, 0.55],
          [0.16, 0.61],
          [0.3, 0.47],
        ]
          .map(q => kreis(q[0] * S.hx, q[1] * S.hy, 0.09, '#8b9094'))
          .join('') +
        kreis(0.05, S.hy * 0.56, 0.06, '#d8402f')
      );
    if (S.art === 'wackelbruecke') {
      let d = '';
      const n = Math.round(S.l / 0.3);
      for (let i = 0; i <= n; i++) {
        const lx = S.a[0] + (S.l * i) / n;
        d += zug([
          [lx, -S.breit / 2],
          [lx, S.breit / 2],
        ]);
      }
      const p = (x0, x1) =>
        zug(
          [
            [x0, -0.6],
            [x1, -0.6],
            [x1, 0.6],
            [x0, 0.6],
          ],
          true
        );
      return (
        strich(p(S.a[0] - 1.45, S.a[0]) + p(S.b[0], S.b[0] + 1.45), 1, '#c8a06a') +
        strich(d, 1.4, 'none', '#a9763f') +
        strich(
          zug([
            [S.a[0], -0.5],
            [S.b[0], -0.5],
          ]) +
            zug([
              [S.a[0], 0.5],
              [S.b[0], 0.5],
            ]),
          1
        )
      );
    }
    return '';
  }
  // ---------------------------------------------------------------- the catalogue ----------------------------------------------------------------
  const typen = (H, KLEIN) =>
    [
      GBSPMURMEL.TYP,
      GBSPRAD.TYP,
      {
        id: 'seilbahn',
        name: 'Seilbahn',
        text: 'Quer durch den Garten schweben: zwei Masten, ein Stahlseil, ein Sitz an der Laufrolle. Man zieht im Plan die Linie vom Start zum Ziel, steigt aufs Podest, stößt sich ab – das Seil gibt nach, eine Feder bremst. Masten und Podest werden so hoch, wie die Länge es braucht.',
        w: 20,
        d: 2.4,
        h: 1.3,
        gr: [
          ['kurz', 15, 2.4, 1.2],
          ['mittel', 20, 2.4, 1.3],
          ['lang', 28, 2.4, 1.5],
        ],
        lim: { w: [13, 34], d: [2.4, 2.4], h: [1.1, 2.2] },
        pflock: 'linie',
      },
      {
        id: 'katapult',
        name: 'Kürbis-Katapult',
        text: 'Eine kleine Blide aus eigenem Holz: ein Kasten voller Feldsteine zieht den Arm herum, die Schlinge schleudert den Kürbis in hohem Bogen über die Wiese. Laden, zielen, loslassen – ein Fähnchen steckt, wo der weiteste gelandet ist. Steht ohne Fundament im Gras.',
        w: 1.5,
        d: 3.1,
        h: 1.5,
        gr: [
          ['klein', 1.3, 2.6, 1.5],
          ['mittel', 1.5, 3.1, 1.5],
          ['groß', 1.8, 3.7, 1.5],
        ],
        lim: { w: [1.3, 1.9], d: [2.5, 3.8], h: [1.5, 1.5] },
        wahl: [
          {
            k: 'gewicht',
            name: 'Steine im Kasten',
            def: '2',
            opt: [
              { id: '1', name: 'wenig', text: '' },
              { id: '2', name: 'halb voll', text: '' },
              { id: '3', name: 'gut gefüllt', text: '' },
              { id: '4', name: 'randvoll', text: '' },
            ],
          },
        ],
      },
      {
        id: 'riesenschaukel',
        name: 'Riesenschaukel',
        text: 'Vier geschälte Stämme, ein dicker Balken, zwei lange Taue und ein breites Brett. Je länger die Taue, desto ruhiger und weiter der Schwung: Hier dauert ein Hin und Her fast vier Sekunden. Wer im richtigen Augenblick Schwung holt, kommt hoch hinaus.',
        w: 3.6,
        d: 3.1,
        h: 4.2,
        gr: [
          ['klein', 3.3, 2.6, 3.4],
          ['mittel', 3.6, 3.1, 4.2],
          ['riesig', 4, 3.7, 5],
        ],
        lim: { w: [3.2, 4.4], d: [2.5, 4], h: [3.2, 5.2] },
      },
      {
        id: 'freiluftkino',
        name: 'Freiluftkino',
        text: 'Ein Segel zwischen zwei Masten, davor Strohballen, dahinter ein alter Projektor auf zwei Obstkisten. Tagsüber bläht sich das Tuch im Wind, nach Sonnenuntergang läuft ein stiller Schattenfilm: Vögel, Bäume, ein Fuchs, der Mond über den Hügeln.',
        w: 4.4,
        d: 7.2,
        h: 3.2,
        gr: [
          ['klein', 3.6, 6, 3],
          ['mittel', 4.4, 7.2, 3.2],
          ['groß', 5.4, 8, 3.5],
        ],
        lim: { w: [3.4, 5.6], d: [5.8, 8.4], h: [2.9, 3.6] },
      },
      {
        id: 'boulebahn',
        name: 'Boule-Bahn',
        text: 'Ein Rahmen aus Lärche, gefüllt mit Splitt, eine Bank im Schatten, sechs Kugeln und ein rotes Schweinchen. Man wirft wirklich: weich gelegt, hoch geworfen oder flach geschossen. Die Kugeln rollen aus, stoßen sich an und bleiben liegen, bis man sie wieder aufhebt.',
        w: 3.4,
        d: 10,
        h: 0.4,
        gr: [
          ['kurz', 3, 7, 0.4],
          ['mittel', 3.4, 10, 0.4],
          ['lang', 4, 13, 0.4],
        ],
        lim: { w: [2.8, 5], d: [6, 15], h: [0.4, 0.4] },
      },
      {
        id: 'wackelbruecke',
        name: 'Wackelbrücke',
        text: 'Zwei Podeste mit Treppen, dazwischen Brett an Brett auf zwei Stahlseilen. Unter jedem Schritt gibt der Steg nach und schwingt weiter: Wer im falschen Takt geht, schaukelt sich auf, wer kurz stehen bleibt, kommt ruhig hinüber. Schön über einem Teich oder dem Bach.',
        w: 11.9,
        d: 1.9,
        h: 1.2,
        gr: [
          ['kurz', 10.4, 1.9, 1.1],
          ['mittel', 11.9, 1.9, 1.2],
          ['lang', 13.9, 1.9, 1.5],
        ],
        lim: { w: [9.9, 14.4], d: [1.9, 1.9], h: [1, 1.7] },
        pflock: 'linie',
      },
    ].map(e => ({
      id: e.id,
      name: e.name,
      gruppe: 'Verrücktes',
      kind: 'klein',
      spass: true,
      text: e.text,
      def: Object.assign(
        H({ w: e.w, d: e.d, h: e.h, dach: 'pergola', neig: 0, ueb: 0, farbe: 'natur', innen: e.id, regen: false }),
        Object.fromEntries((e.wahl || []).map(q => [q.k, q.def]))
      ),
      gr: e.gr,
      lim: e.lim,
      fest: KLEIN,
      pflock: e.pflock || null,
      wahl: e.wahl || null,
    }));
  // what the extras cost (rough prices of 2026, assumed): [beginning of the row, € per piece]
  const PREISE = [
    ...GBSPMURMEL.PREISE,
    ...GBSPRAD.PREISE,
    ['Laufrolle', 95],
    ['Sitzscheibe', 45],
    ['Bremsfeder', 60],
    ['Spannschlösser', 14],
    ['Eschenbohle', 48],
    ['Stahlachse', 55],
    ['Feldsteine für den Kasten', 0],
    ['Hanfseil 10 mm', 22],
    ['Schaukelhaken mit Lager', 28],
    ['Hanftau 24 mm', 6.5],
    ['Sitzbrett aus Esche', 35],
    ['Segeltuch mit Ösen', 16],
    ['Leinen 8 mm', 1.2],
    ['Strohballen', 5],
    ['Schmalfilmprojektor', 90],
    ['Schotter 0–32', 28],
    ['Splitt 0–5', 38],
    ['Boulekugeln und Schweinchen', 45],
    ['Holzrechen', 18],
    ['Bohle und Stammstücke', 60],
  ];
  const preis = r => {
    const p = PREISE.find(e => r.bez.startsWith(e[0]));
    return p ? r.m2 * p[1] : 0;
  };
  return {
    eintrag: {
      typen,
      klein: {},
      ganz: { murmelbahn, glockenrad, seilbahn, katapult, riesenschaukel, freiluftkino, boulebahn, wackelbruecke },
    },
    netz,
    tuch,
    rat,
    planbild,
    katapultMass,
    katapultWeit,
    SB,
    PREISE,
    preis,
    bau,
    seilMass,
  };
})();
if (typeof window !== 'undefined') window.GBSPASS = GBSPASS;
