// ===================== natur-spass 2: funny things one can really build and use (GBSPASS, pure) =====================
// Falko, 22.12.2026: „lustige Features, verrückte Sachen, die gebaut werden können … ohne das Spiel zu überladen, aber wirklich auf eine hohe
// Realismus- und Simulationsstufe“. Everything here is put together from the kit's real parts (gb_frei.js), so the same calculation says
// whether it holds (gb_frei_statik.js, with the rider in the rope and the swinging child on the beam), the same plan puts it up step by
// step (gb_frei_werk.js), the same lists say what it takes. What moves when one uses it is a part of its own: its material key
//   'sp:<name>:<material>'   – gb_3d.js gives it a mesh of its own in that material; gg/gg_spass*.js moves that mesh and puts it back.
// A thing hands back what GBBAU.build returns, and B.spass = { art, … }: the points one needs to use it, in the thing's own frame.
import { GBFREI as F } from './gb_frei.js';
import { GBSPREIN as R } from './gb_spass_rein.js';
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
    for (const [bez, n, einheit = 'Stück'] of X.liste || []) B.list.push({ kat: 'Spiel', bez, m2: n, einheit, ph: 3 });
    for (const c of X.cols || []) B.cols.push(c);
    for (const w of X.walks || []) B.walks.push(w);
    B.foot = Object.assign(B.foot, { hx: hw, hy: hd, roof: [-hw, hw, -hd, hd] }, X.foot || {});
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
              : 0
          )
        ),
      zwei = t => t.kg > 14 || lang(t) > 2.4;
    for (const s of X.schritte || []) {
      const griffe = s.setzt.map((id, i) => {
        const t = W.teile.find(q => q.id === id),
          an = mitte(t.p[0]).map(r2),
          l = Math.hypot(an[0], an[1]) || 1;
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
      P.push({
        t: 'pipe',
        m: 'sp:rolle:stahl',
        ax: 'y',
        c: [x + s * 0.11, 0, z + 0.035],
        len: 0.034,
        r: 0.038,
        seg: 14,
        cap: true,
      });
      P.push({
        t: 'box',
        m: 'sp:rolle:stahl',
        a: [x - 0.17, x + 0.17, s * 0.026 - 0.004, s * 0.026 + 0.004, z - 0.1, z + 0.06],
        g: 'x',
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
    P.push({ t: 'pipe', m: 'sp:sitz:moebel', ax: 'z', c: [x, 0, y0], len: 0.045, r: 0.165, seg: 20, cap: true });
    P.push({ t: 'pipe', m: 'sp:sitz:ofen', ax: 'z', c: [x, 0, y0 - 0.032], len: 0.02, r: 0.035, seg: 8, cap: true });
    return P;
  }
  // ---------------------------------------------------------------- 2. the pumpkin trebuchet ----------------------------------------------------------------
  // A small counterweight trebuchet from one's own timber: a frame of sills that lies on the grass (it is pushed round to aim), two posts with
  // braces, a round axle, the arm, a crate of field stones, a sling, a winch. It throws towards its front (local +y). All measures grow
  // with its length (3,1 m: axle 1,5 m high, arm 2,0 + 0,5 m, a pumpkin of 1,6 kg).
  const KG = [45, 60, 75, 90]; // stones in the crate for the 3,1 m one, in four fillings
  function katapultMass(o) {
    const s = o.d / 3.1,
      n = KG[['1', '2', '3', '4'].indexOf(o.gewicht)] || 60;
    return {
      s,
      yA: r2(0.3 * s), // the axle over the ground plan
      lang: r2(2 * s),
      kurz: r2(0.5 * s),
      achse: r2(1.5 * s),
      schlinge: r2(1.5 * s),
      haengt: r2(0.4 * s),
      ma: r2(12 * s * s),
      am: r2(0.65 * s),
      mk: r2(1.6 * s * s),
      rk: r2(0.085 * s),
      boden: 0.12,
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
          m: 'sp:arm:holz',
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
        m: 'sp:schlinge:stab',
        von: [x * 0.012, yA, zT + 0.02],
        bis: [x * 0.055, yA, zB + 0.06],
        q: [0.011, 0.011],
        rund: 5,
      }));
    schlinge.push({ t: 'form', art: 'beutel', m: 'sp:schlinge:stoff', c: [0, yA, zB], r: 0.1 * s, sz: 1 });
    // ---- what stands still: the trough, the winch with its handles, a crate of pumpkins ----
    const yR0 = yA - 1.75 * s,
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
      yW = -hy + 0.3,
      winde = [{ t: 'pipe', m: 'scheit', ax: 'x', c: [0, yW, 0.36], len: 2 * xF + 0.3, r: 0.045, seg: 12, cap: true }];
    for (const x of [-1, 1]) {
      winde.push({ t: 'box', m: 'holz', a: [x * xF - 0.03, x * xF + 0.03, yW - 0.05, yW + 0.05, zS, 0.46], g: 'z' });
      for (const w of [0.3, 0.3 + Math.PI / 2]) {
        const c = Math.cos(w) * 0.2,
          e = Math.sin(w) * 0.2,
          x1 = x * (xF + 0.11);
        winde.push({
          t: 'stab',
          m: 'stiel',
          von: [x1, yW - c, 0.36 - e],
          bis: [x1, yW + c, 0.36 + e],
          q: [0.026, 0.026],
          rund: 6,
        });
      }
    }
    // (the rope from the winch lies coiled on it)
    winde.push({ t: 'pipe', m: 'stab', ax: 'x', c: [0, yW, 0.36], len: 0.16, r: 0.062, seg: 14, cap: true });
    const kx = -hx + 0.02,
      ky = -hy + 0.42,
      kiste = [];
    for (const t of [-1, 1])
      for (const z of [0.02, 0.13]) {
        kiste.push({
          t: 'box',
          m: 'kiste',
          a: [kx - 0.26, kx + 0.26, ky + t * 0.18 - 0.008, ky + t * 0.18 + 0.008, z, z + 0.09],
          g: 'x',
        });
        kiste.push({
          t: 'box',
          m: 'kiste',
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
        m: 'orange',
        c: [kx + x, ky + y, z],
        r: M.rk * (0.9 + ((i * 7) % 5) * 0.03),
        sz: 1,
        k: i,
      })
    );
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
          was: `Die Gleitrinne liegt zwischen den Schwellen, hinten sitzt die Winde. Der Wurfarm aus gerader Esche misst ${de(M.lang + M.kurz)} m und dreht sich um die Achse: ${cm(M.lang)} cm auf der Wurfseite, ${cm(M.kurz)} cm auf der Gewichtsseite. Die Achse mit Seife einreiben.`,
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
      spass: { art: 'katapult', M, hx, hy, winde: [0, yW, 0.36], kiste: [kx, ky, 0.3], gewicht: +o.gewicht || 2 },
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
  // ---------------------------------------------------------------- shapes the kit does not have ----------------------------------------------------------------
  // triangles of { t: 'form', art, c, r, … } as the 3D garden draws them (x, up, −y): { pos, nor, uv }
  function netz(p) {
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
          return l > 1e-12 ? n.map(q => -q / l) : [0, i > nu / 2 ? 1 : -1, 0];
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
    if (p.art === 'kuerbis') {
      // ten ribs, flattened, sunk in at the stalk and at the blossom
      const rippen = 10,
        k = p.k || 0,
        h = 0.78 + ((k * 5) % 4) * 0.03;
      dreh(
        (u, w) => {
          const t = -Math.PI / 2 + u * Math.PI,
            tal = Math.pow(Math.abs(Math.cos((w * rippen) / 2 + k)), 0.7),
            q = Math.pow(Math.max(0, Math.cos(t)), 0.72) * (0.9 + 0.1 * tal);
          return [r * q, r * h * (Math.sin(t) * (1 - 0.2 * Math.pow(Math.abs(Math.sin(t)), 6)) - 0.02 * (1 - tal))];
        },
        9,
        30,
        p.c
      );
    } else if (p.art === 'beutel') {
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
        ...((site && site.trees) || []).map(t => ({ x: t[0], y: t[1], name: 'ein Baum' })),
        ...(x.plants || []).filter(q => q.tree).map(q => ({ x: q.x, y: q.y, name: q.name })),
      ];
    if (B.spass.art === 'seilbahn') {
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
        `In der Mitte zieht das Seil mit ${de(I.seilzug)} kN an jedem Mast, das ist das Gewicht von ${Math.round((I.seilzug * 1000) / 9.81 / 10) * 10} kg. Deshalb je zwei Abspannseile nach hinten in schwere Fundamente. Straffer gespannt zöge es noch stärker: halber Durchhang, doppelter Zug. Seil, Klemmen und Rolle jedes Frühjahr prüfen.`,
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
      if (!ziel && !grenze)
        out.push([
          'tipp',
          'katapult',
          `Kürbis-Katapult: mit dieser Füllung fliegt der Kürbis rund ${de(W, 0)} m nach ${nach}, das Feld davor ist frei.`,
          'Vor dem Wurf muss die ganze Bahn frei sein, zehn Meter zu beiden Seiten; alle stehen hinter der Winde. Mehr Steine im Kasten werfen weiter, ein stärker gebogener Dorn wirft flacher.',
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
    return '';
  }
  // ---------------------------------------------------------------- the catalogue ----------------------------------------------------------------
  const typen = (H, KLEIN) =>
    [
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
    ].map(e => ({
      id: e.id,
      name: e.name,
      gruppe: 'Spaß und Spiel',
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
    ['Laufrolle', 95],
    ['Sitzscheibe', 45],
    ['Bremsfeder', 60],
    ['Spannschlösser', 14],
    ['Eschenbohle', 48],
    ['Stahlachse', 55],
    ['Feldsteine für den Kasten', 0],
    ['Hanfseil 10 mm', 22],
  ];
  const preis = r => {
    const p = PREISE.find(e => r.bez.startsWith(e[0]));
    return p ? r.m2 * p[1] : 0;
  };
  return {
    eintrag: { typen, klein: {}, ganz: { seilbahn, katapult } },
    netz,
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
