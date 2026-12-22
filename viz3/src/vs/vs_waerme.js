// ===================== natur versorgung: heat (VSWAERME, pure) – the first simple version of the core; chat `waerme` owns this file from here on =====================
// What the core (vs/vs_kern.js) calls: typen / klein (the devices), start(N, nutz) → Z, rechne(Z, W, x) → the hour, pruefe(N).
export const VSWAERME = (() => {
  // (dummy: a stove – the chat `waerme` puts real ones in its place)
  const typen = (H, FEST) => [
    {
      id: 'vs-ofen',
      name: 'Kaminofen 5 kW',
      gruppe: 'Wärme',
      kind: 'klein',
      text: 'Ein kleiner Ofen für Scheitholz.',
      def: H({ w: 0.5, d: 0.45, h: 1 }),
      gr: [['5 kW', 0.5, 0.45]],
      lim: { w: [0.4, 0.8], d: [0.35, 0.7], h: [0.7, 1.5] },
      fest: FEST,
      vs: {
        gewerk: 'waerme',
        art: 'ofen',
        anschl: [{ id: 'rauch', netz: 'rauch', p: [0, -0.1, 1], ein: false, max: 0 }],
        w: { kw: 5, eta: 0.78 },
      },
    },
  ];
  const klein = {
    'vs-ofen': (K, T0, o, B) => {
      K.phase(1);
      K.teil('Ofen');
      K.box('ofen', -o.w / 2, o.w / 2, -o.d / 2, o.d / 2, 0.08, o.h, 'z');
      K.box('glut', -o.w / 2 + 0.08, o.w / 2 - 0.08, o.d / 2, o.d / 2 + 0.005, 0.4, 0.7, 'x');
      K.col(-o.w / 2, o.w / 2, -o.d / 2, o.d / 2, 0, o.h);
      K.fl('Versorgung', 'Kaminofen 5 kW (Annahme)', 1, 'Stück');
      B.top = o.h;
    },
  };
  // the loss of a building in W per degree: walls and roof by area × U plus the air that is exchanged
  function verlust(h) {
    const u = h.u || { wand: 1.6, dach: 1.2, boden: 0.8, fenster: 2.8, luft: 0.8 }, // boards on posts with hardly any insulation (assumption)
      A = h.flaeche,
      U = h.umfang,
      wa = U * h.wandH;
    return (
      wa * 0.88 * u.wand + wa * 0.12 * u.fenster + A * 1.1 * u.dach + A * 0.5 * u.boden + A * h.wandH * u.luft * 0.34
    );
  }
  const RM = 1500; // kWh in a stacked cubic metre of air-dry mixed firewood (beech about 1900, spruce about 1300)
  // heated is where a stove stands; the others are summer rooms
  function start(N) {
    const H = [];
    for (const k of N.knoten.values()) {
      if (!k.haus) continue;
      const o = [...N.knoten.values()].filter(q => q.gewerk === 'waerme' && q.w && q.w.kw && q.im === k.id);
      if (!o.length && !k.wohnen) continue;
      H.push({
        id: k.id,
        G: verlust(k),
        kw: o.reduce((s, q) => s + q.w.kw, 0),
        eta: o.length ? o[0].w.eta || 0.75 : 0.75,
      });
    }
    return { H };
  }
  function rechne(Z, W, x) {
    const R = { kwh: 0, gedeckt: 0, holz: 0, strom: [] };
    if (!x.da) return R;
    const soll = x.h >= 7 && x.h < 22 ? 20 : 15;
    for (const h of Z.H) {
      const q = Math.max(0, (h.G * (soll - 2 - W.T)) / 1000), // people, light and sun give about two degrees
        g = Math.min(q, h.kw);
      R.kwh += q;
      R.gedeckt += g;
      R.holz += g / h.eta / RM;
    }
    return R;
  }
  function pruefe() {
    return [];
  }
  return { typen, klein, start, rechne, pruefe, verlust, RM };
})();
if (typeof window !== 'undefined') window.VSWAERME = VSWAERME;
