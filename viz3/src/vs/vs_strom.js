// ===================== natur versorgung: power (VSTROM, pure) – the first simple version of the core; chat `strom` owns this file from here on =====================
// What the core (vs/vs_kern.js) calls: typen / klein (the devices), start(N, nutz) → Z (state over the hours), rechne(Z, W, x) → the hour, pruefe(N).
// See docs/features/natur-versorgung.md, „Schnittstellen“.
import { VSWETTER } from './vs_wetter.js';
export const VSTROM = (() => {
  // ---------------- devices ----------------
  // (dummy: a power station as a plain box – the chat `strom` puts real ones in its place)
  const typen = (H, FEST) => [
    {
      id: 'vs-station',
      name: 'Powerstation',
      gruppe: 'Strom',
      kind: 'klein',
      text: 'Akku, Laderegler und Steckdosen in einem Gehäuse. Module anstecken, Geräte anstecken, fertig.',
      def: H({ w: 0.4, d: 0.3, h: 0.35 }),
      gr: [['mittel', 0.4, 0.3]],
      lim: { w: [0.3, 0.5], d: [0.2, 0.4], h: [0.25, 0.5] },
      fest: FEST,
      vs: {
        gewerk: 'strom',
        art: 'station',
        anschl: [
          { id: 'pv', netz: 'pv', p: [-0.15, 0.15, 0.2], ein: true, max: 500 },
          { id: 'ac', netz: 'ac230', p: [0.1, 0.15, 0.2], ein: false, max: 1800 },
          { id: 'dc', netz: 'dc12', p: [0.16, 0.15, 0.2], ein: false, max: 120 },
        ],
        w: { kwh: 1, dod: 0.9, eta: 0.85, pv: 500, ac: 1800, spitze: 2700, tragbar: true, leer: 8 },
      },
    },
    {
      id: 'vs-modul',
      name: 'Solarmodul',
      gruppe: 'Strom',
      kind: 'klein',
      text: 'Ein Modul auf einem Gestell, nach Süden geneigt.',
      def: H({ w: 1.13, d: 1.5, h: 1.1 }),
      gr: [['Standard', 1.13, 1.5]],
      lim: { w: [1, 2.4], d: [1, 2], h: [0.5, 1.6] },
      fest: FEST,
      vs: {
        gewerk: 'strom',
        art: 'modul',
        anschl: [{ id: 'pv', netz: 'pv', p: [0, -0.4, 0.5], ein: false, max: 440 }],
        w: { wp: 440, neig: 35 },
      },
    },
  ];
  const klein = {
    'vs-station': (K, T0, o, B) => {
      K.phase(1);
      K.teil('Gehäuse');
      K.box('sack', -o.w / 2, o.w / 2, -o.d / 2, o.d / 2, 0, o.h, 'x');
      K.col(-o.w / 2, o.w / 2, -o.d / 2, o.d / 2, 0, o.h);
      K.fl('Versorgung', 'Powerstation 1 kWh (Annahme)', 1, 'Stück');
      B.top = o.h;
    },
    'vs-modul': (K, T0, o, B) => {
      const t = Math.tan((35 * Math.PI) / 180);
      K.phase(1);
      K.teil('Modul');
      const y0 = o.d / 2 - 0.1,
        y1 = -o.d / 2 + 0.1;
      K.stab('glut', [0, y0, 0.25], [0, y1, 0.25 + (y0 - y1) * t], [o.w, 0.035]);
      for (const x of [-o.w / 2 + 0.1, o.w / 2 - 0.1]) {
        K.box('stahl', x - 0.02, x + 0.02, y1 - 0.02, y1 + 0.02, 0, 0.25 + (y0 - y1) * t, 'z');
        K.box('stahl', x - 0.02, x + 0.02, y0 - 0.02, y0 + 0.02, 0, 0.25, 'z');
      }
      K.fl('Versorgung', 'Solarmodul 440 Wp mit Gestell (Annahme)', 1, 'Stück');
      B.top = o.h;
    },
  };
  // ---------------- the hours ----------------
  // islands: what is joined by wires (or stands in the same building, or takes a portable station along) shares sources, stores and loads
  function start(N) {
    const I = N.inseln(['pv', 'dc12', 'dc48', 'ac230']).map(q => {
      const G = q.knoten;
      let wp = 0,
        kwh = 0,
        ac = 0,
        pvMax = 0,
        eta = 0.85,
        leer = 0;
      const mod = [];
      for (const k of G) {
        const w = k.w || {};
        if (k.gewerk !== 'strom') continue;
        if (w.wp) {
          wp += w.wp;
          mod.push({ wp: w.wp, neig: w.neig ?? 35, az: k.suedAz ?? 180, schatten: w.schatten ?? 0 });
        }
        if (w.kwh) {
          kwh += w.kwh * (w.dod ?? 0.9);
          eta = w.eta ?? eta;
          leer += w.leer ?? 5; // W the electronics take day and night
        }
        if (w.pv) pvMax += w.pv;
        if (w.ac) ac += w.ac;
      }
      return { ids: new Set(G.map(k => k.id)), mod, wp, kwh, ac, pvMax: pvMax || 1e9, eta, leer, voll: kwh * 0.7 };
    });
    return { I, kwh: I.reduce((s, i) => s + i.kwh, 0) };
  }
  // one hour: x.lasten [{ ort: node id, e: need, wh }], x.extra [{ ort, wh, name }] from the other trades
  function rechne(Z, W, x) {
    const R = { ernte: 0, moeglich: 0, bedarf: 0, gedeckt: 0, akku: 0, spitze: 0 };
    for (const i of Z.I) {
      let e = 0;
      for (const m of i.mod) e += (VSWETTER.flaeche(W, m.neig, m.az, { schatten: m.schatten }) / 1000) * m.wp * 0.84;
      e = Math.min(e, i.pvMax) / 1000; // kWh of this hour
      let b = 0;
      for (const l of x.lasten) if (i.ids.has(l.ort)) b += l.wh;
      for (const l of x.extra) if (i.ids.has(l.ort)) b += l.wh;
      b = b / 1000;
      const still = i.kwh ? i.leer / 1000 / 4 : 0; // (standby: switched off three quarters of the time)
      R.moeglich += e;
      // straight from the module what fits, the rest through the store
      const direkt = Math.min(e, b),
        lade = Math.min(e - direkt, (i.kwh - i.voll) / 0.95);
      i.voll += Math.max(0, lade) * 0.95;
      const hol = Math.min(b - direkt, Math.max(0, i.voll) * i.eta);
      i.voll = Math.max(0, i.voll - hol / i.eta - still);
      R.ernte += direkt + Math.max(0, lade);
      R.bedarf += b;
      R.gedeckt += i.kwh || i.wp ? direkt + hol : 0;
      R.akku += i.voll;
    }
    // loads no island reaches
    for (const l of x.lasten.concat(x.extra)) if (!Z.I.some(i => i.ids.has(l.ort))) R.bedarf += l.wh / 1000;
    R.voll = Z.kwh ? R.akku / Z.kwh : 0;
    return R;
  }
  function pruefe(N) {
    const out = [];
    for (const k of N.knoten.values())
      if (
        k.gewerk === 'strom' &&
        k.w &&
        k.w.wp &&
        !k.heute &&
        !N.kanten.some(q => q.von[0] === k.id || q.nach[0] === k.id)
      )
        out.push({
          lv: 1,
          wo: k.id,
          text: `${k.name}: noch an nichts angeschlossen.`,
          warum: 'Ein Modul braucht ein Kabel zum Laderegler oder zur Powerstation, sonst liefert es nichts.',
        });
    return out;
  }
  return { typen, klein, start, rechne, pruefe };
})();
if (typeof window !== 'undefined') window.VSTROM = VSTROM;
