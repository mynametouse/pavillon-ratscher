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
        phasen: [
          [
            'Bodenplatte',
            'Platte',
            'Eine Platte aus Stahl oder Glas schützt den Holzboden vor Funken, 50 cm vor der Tür und 30 cm zu den Seiten.',
          ],
          [
            'Ofen und Rohr',
            'Ofen',
            'Den Ofen mit Abstand zum Holz aufstellen und das Rauchrohr anschließen. Vor dem ersten Feuer sieht ihn der Schornsteinfeger an.',
          ],
        ],
        schritte: [
          {
            ph: 0,
            titel: 'Mit dem Schornsteinfeger sprechen',
            was: 'Vor dem Kauf den Bezirksschornsteinfeger fragen: Platz, Abstand zum Holz und Schornstein.',
            achten: 'Er nennt die Abstände und nimmt den Ofen später ab.',
            fehler: 'Erst kaufen, dann fragen.',
            werkzeug: ['Telefon'],
            minuten: 30,
          },
          {
            ph: 1,
            titel: 'Platte legen',
            was: 'Die Bodenplatte eben auslegen.',
            achten: 'Sie reicht 50 cm vor die Ofentür.',
            fehler: 'Einen Teppich davor liegen lassen.',
            werkzeug: ['Wasserwaage'],
            minuten: 20,
            teile: ['Bodenplatte'],
            art: 'legen',
            fest: null,
          },
          {
            ph: 2,
            titel: 'Ofen aufstellen',
            was: 'Zu zweit auf die Platte heben.',
            achten: 'Rundum stimmt der Abstand vom Typenschild.',
            fehler: 'Den Ofen dicht an die Holzwand rücken.',
            werkzeug: ['Sackkarre', 'Maßband'],
            minuten: 40,
            leute: 2,
            teile: ['Ofen'],
            fest: null,
          },
          {
            ph: 2,
            titel: 'Rauchrohr anschließen',
            was: 'Die Rohre ineinanderstecken und mit Ofenkitt dichten.',
            achten: 'Das Rohr steigt immer an.',
            fehler: 'Den Ofen vor der Abnahme heizen.',
            sicher: 'Ein Kohlenmonoxid-Melder hängt im selben Raum.',
            werkzeug: ['Zange', 'Ofenkitt'],
            minuten: 40,
            teile: ['Rauchrohr'],
          },
        ],
        w: { kw: 5, eta: 0.78 },
      },
    },
  ];
  const klein = {
    'vs-ofen': (K, T0, o, B) => {
      const w = o.w / 2,
        d = o.d / 2;
      K.phase(1);
      K.teil('Bodenplatte');
      K.box('platte', -w - 0.1, w + 0.1, -d, d + 0.2, 0, 0.012, 'x');
      K.phase(2);
      K.teil('Ofen');
      for (const x of [-w + 0.05, w - 0.05])
        for (const y of [-d + 0.05, d - 0.05]) K.box('ofen', x - 0.02, x + 0.02, y - 0.02, y + 0.02, 0.012, 0.1, 'z');
      K.box('ofen', -w, w, -d, d, 0.1, o.h - 0.03, 'z');
      K.box('ofen', -w - 0.02, w + 0.02, -d - 0.02, d + 0.02, o.h - 0.03, o.h, 'x');
      K.box('glut', -w + 0.08, w - 0.08, d, d + 0.005, 0.42, 0.72, 'x');
      K.pipe('stahl', 'x', [w - 0.1, d + 0.03, 0.8], 0.1, 0.008, { cap: true });
      K.teil('Rauchrohr');
      K.pipe('ofen', 'z', [0, -d + 0.12, o.h + 0.3], 0.6, 0.075);
      K.col(-w, w, -d, d, 0, o.h);
      K.phase(1);
      K.fl('Versorgung', 'Bodenplatte aus Stahl oder Glas (Annahme)', 1, 'Stück');
      K.phase(2);
      K.fl('Versorgung', 'Kaminofen 5 kW (Annahme)', 1, 'Stück');
      B.top = o.h + 0.6;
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
