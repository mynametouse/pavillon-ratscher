// ===================== natur versorgung: water (VSWASSER, pure) – the first simple version of the core; chat `wasser` owns this file from here on =====================
// What the core (vs/vs_kern.js) calls: typen / klein (the devices), start(N, nutz) → Z, rechne(Z, W, x) → the hour, pruefe(N).
export const VSWASSER = (() => {
  // (dummy: a tank – the chat `wasser` puts real ones in its place)
  const typen = (H, FEST) => [
    {
      id: 'vs-wassertank',
      name: 'Vorratstank im Haus',
      gruppe: 'Wasser',
      kind: 'klein',
      text: 'Ein Tank für gefiltertes Wasser, drinnen und damit frostfrei.',
      def: H({ w: 0.6, d: 0.6, h: 1.1 }),
      gr: [['200 Liter', 0.6, 0.6]],
      lim: { w: [0.4, 1], d: [0.4, 1], h: [0.6, 1.6] },
      fest: FEST,
      vs: {
        gewerk: 'wasser',
        art: 'tank',
        anschl: [
          { id: 'zu', netz: 'kalt', p: [0, -0.3, 1], ein: true, max: 1000 },
          { id: 'ab', netz: 'kalt', p: [0, 0.3, 0.1], ein: false, max: 1000 },
        ],
        w: { l: 200 },
      },
    },
  ];
  const klein = {
    'vs-wassertank': (K, T0, o, B) => {
      K.phase(1);
      K.teil('Tank');
      K.pipe('tank', 'z', [0, 0, o.h / 2], o.h, o.w / 2, { cap: true });
      K.col(-o.w / 2, o.w / 2, -o.d / 2, o.d / 2, 0, o.h);
      K.fl('Versorgung', 'Wassertank 200 l (Annahme)', 1, 'Stück');
      B.top = o.h;
    },
  };
  function start(N) {
    const Z = { pumpen: [], l: 0, filter: 0, warm: 0, ofenwarm: false };
    for (const k of N.knoten.values()) {
      const w = k.w || {};
      if (k.gewerk === 'wasser') {
        if (k.art === 'pumpe')
          Z.pumpen.push({ id: k.id, lh: w.lh || 600, W: w.W || 0, hand: !!w.hand, frost: !!w.frost });
        if (k.art === 'tank') Z.l += w.l || 0;
        if (k.art === 'filter') Z.filter = Math.max(Z.filter, w.lTag || 20); // litres of drinking water a day
        if (k.art === 'boiler') Z.warm = Math.max(Z.warm, w.lTag || 80);
      }
      if (k.gewerk === 'waerme' && k.w && k.w.warmwasser) Z.warm = Math.max(Z.warm, k.w.warmwasser);
    }
    Z.voll = Z.l;
    return Z;
  }
  function rechne(Z, W, x) {
    const R = { bedarf: 0, gedeckt: 0, trink: 0, trinkDa: 0, warm: 0, warmDa: 0, regen: 0, strom: [] };
    let l = 0;
    for (const q of x.lasten) {
      if (q.e.netz === 'kalt') l += q.l;
      if (q.e.netz === 'trink') R.trink += q.l;
      if (q.e.netz === 'warm') R.warm += q.l;
    }
    const will = l + R.trink + R.warm;
    // a pump out in the open rests when it freezes, unless it is laid frost-proof
    const kalt = x.monat.Tmin < 0.5,
      P = Z.pumpen.find(p => (!kalt || p.frost) && (p.hand || x.stromDa));
    let da = 0;
    if (P) {
      da = Math.min(will + Math.max(0, Z.l - Z.voll), P.lh);
      if (P.W && da > 0) R.strom.push({ ort: P.id, wh: (da / P.lh) * P.W, name: 'Pumpe' });
    }
    const ausTank = Math.min(Z.voll, Math.max(0, will - da));
    Z.voll = Math.min(Z.l, Z.voll - ausTank + Math.max(0, da - will));
    const v = will ? Math.min(1, (da + ausTank) / will) : 1;
    R.bedarf = will;
    R.trinkDa = Z.filter ? R.trink * v : 0;
    R.warmDa = Z.warm ? R.warm * v : 0;
    R.gedeckt = l * v + R.trinkDa + R.warmDa;
    return R;
  }
  function pruefe() {
    return [];
  }
  return { typen, klein, start, rechne, pruefe };
})();
if (typeof window !== 'undefined') window.VSWASSER = VSWASSER;
