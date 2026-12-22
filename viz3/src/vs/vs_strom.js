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
      def: H({ w: 0.5, d: 0.32, h: 0.35 }),
      gr: [['mittel', 0.5, 0.32]],
      lim: { w: [0.4, 0.6], d: [0.3, 0.45], h: [0.25, 0.5] },
      fest: FEST,
      vs: {
        gewerk: 'strom',
        art: 'station',
        anschl: [
          { id: 'pv', netz: 'pv', p: [-0.15, 0.15, 0.2], ein: true, max: 500 },
          { id: 'ac', netz: 'ac230', p: [0.1, 0.15, 0.2], ein: false, max: 1800 },
          { id: 'dc', netz: 'dc12', p: [0.16, 0.15, 0.2], ein: false, max: 120 },
        ],
        phasen: [
          [
            'Platz und Kabel',
            'Kabel',
            'Ein trockener, schattiger Platz im Haus, nicht unter 0 Grad. Das Kabel der Module kommt durch die Wand herein.',
          ],
          [
            'Hinstellen, anstecken',
            'Anstecken',
            'Erst die Station hinstellen, dann das Modulkabel anstecken, zuletzt die Geräte. Mehr ist es nicht.',
          ],
        ],
        schritte: [
          {
            ph: 0,
            titel: 'Platz suchen',
            was: 'Drinnen, trocken, im Schatten und nah an den Geräten. Ein Akku mag es zwischen 5 und 30 Grad.',
            achten: 'Rundum bleibt eine Handbreit Luft für den Lüfter.',
            fehler: 'Die Station im Sommer in die Sonne stellen. Sie schaltet dann ab.',
            werkzeug: ['Maßband'],
            minuten: 10,
          },
          {
            ph: 1,
            titel: 'Kabel hereinführen',
            was: 'Das Modulkabel durch eine Bohrung mit Gummitülle nach innen führen, außen mit einem Bogen nach unten, damit kein Wasser am Kabel entlang läuft.',
            achten: 'Plus und Minus sind an den Steckern beschriftet.',
            fehler: 'Das Kabel im Fenster einklemmen.',
            werkzeug: ['Akkuschrauber', 'Bohrer 12 mm'],
            minuten: 30,
            teile: ['Kabel und Module'],
          },
          {
            ph: 2,
            titel: 'Aufstellen',
            was: 'Die Station hinstellen und ausgeschaltet lassen.',
            achten: 'Sie steht eben und kippelt nicht.',
            fehler: 'Etwas daraufstellen.',
            werkzeug: ['Hände'],
            minuten: 5,
            teile: ['Powerstation'],
            fest: null,
          },
          {
            ph: 2,
            titel: 'Anstecken und einschalten',
            was: 'Zuerst das Modulkabel, dann die Geräte. Die Anzeige sagt, wie viel Watt hereinkommen und wie viel hinausgehen.',
            achten: 'Bei Sonne kommen mehr als 50 Watt herein.',
            fehler:
              'Ein Gerät mit mehr Watt anstecken, als die Station kann. Sie schaltet dann ab, kaputt geht nichts.',
            werkzeug: ['Hände'],
            minuten: 10,
          },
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
        phasen: [
          [
            'Gestell',
            'Gestell',
            'Das Gestell nach Süden ausrichten und mit Gehwegplatten beschweren. Der Wind fasst unter ein Modul wie unter ein Segel.',
          ],
          [
            'Modul',
            'Modul',
            'Das Modul zu zweit auflegen und mit vier Klemmen am Rahmen festschrauben. Das Kabel bleibt vorerst offen.',
          ],
        ],
        schritte: [
          {
            ph: 0,
            titel: 'Platz und Richtung',
            was: 'Von 9 bis 15 Uhr soll kein Schatten auf das Modul fallen. Schon ein Ast kostet viel.',
            achten: 'Mittags zeigt der eigene Schatten nach Norden, das Modul schaut in die andere Richtung.',
            fehler: 'Im Sommer aussuchen und den langen Winterschatten vergessen.',
            werkzeug: ['Kompass', 'Maßband'],
            minuten: 20,
          },
          {
            ph: 1,
            titel: 'Gestell aufstellen',
            was: 'Die beiden Dreiecke hinstellen und mit Platten beschweren.',
            achten: 'Beide Seiten stehen gleich hoch.',
            fehler: 'Auf das Gewicht verzichten.',
            werkzeug: ['Wasserwaage', 'Schraubenschlüssel'],
            minuten: 40,
            leute: 2,
            teile: ['Gestell'],
          },
          {
            ph: 2,
            titel: 'Modul auflegen',
            was: 'Zu zweit auflegen und den Rahmen an vier Stellen klemmen.',
            achten: 'Es verrutscht nicht, wenn man am Rahmen zieht.',
            fehler: 'Am Kabel oder auf dem Glas anfassen.',
            sicher: 'Bei Licht steht Spannung an den Steckern. Nicht offen liegen lassen.',
            werkzeug: ['Akkuschrauber'],
            minuten: 20,
            leute: 2,
            teile: ['Modul'],
          },
          {
            ph: 2,
            titel: 'Kabel anstecken',
            was: 'Die Stecker rasten hörbar ein. Das Kabel mit Schellen am Gestell führen.',
            achten: 'Das Kabel liegt nicht auf dem Boden.',
            fehler: 'Unter Last trennen. Erst abschalten, dann ziehen.',
            werkzeug: ['Hände'],
            minuten: 10,
          },
        ],
        w: { wp: 440, neig: 35 },
      },
    },
  ];
  const klein = {
    'vs-station': (K, T0, o, B) => {
      const w = o.w / 2,
        d = o.d / 2;
      K.phase(1);
      K.teil('Kabel und Module');
      K.box('stahl', -w, w, -d - 0.02, -d, 0, 0.03, 'x');
      K.phase(2);
      K.teil('Powerstation');
      for (const [x, y] of [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ])
        K.box(
          'sack',
          x * (w - 0.04) - 0.02,
          x * (w - 0.04) + 0.02,
          y * (d - 0.04) - 0.02,
          y * (d - 0.04) + 0.02,
          0,
          0.02,
          'x'
        );
      K.box('sack', -w, w, -d, d, 0.02, o.h - 0.06, 'x');
      K.box('stahl', -w + 0.03, w - 0.03, d, d + 0.004, 0.08, o.h - 0.1, 'x');
      K.box('wasser', -0.06, 0.06, d + 0.004, d + 0.007, o.h - 0.17, o.h - 0.11, 'x');
      for (const x of [-0.12, 0, 0.12]) K.pipe('sack', 'y', [x, d + 0.005, 0.14], 0.012, 0.022, { cap: true });
      for (const x of [-w + 0.03, w - 0.03]) K.box('stahl', x - 0.015, x + 0.015, -0.05, 0.05, o.h - 0.06, o.h, 'z');
      K.col(-w, w, -d, d, 0, o.h);
      K.fl('Versorgung', 'Powerstation 1 kWh (Annahme)', 1, 'Stück');
      K.phase(1);
      K.fl('Versorgung', 'Ladekabel und Verlängerung (Annahme)', 1, 'Satz');
      B.top = o.h;
    },
    'vs-modul': (K, T0, o, B) => {
      const t = Math.tan((35 * Math.PI) / 180),
        y0 = o.d / 2 - 0.12,
        y1 = -o.d / 2 + 0.12,
        z = y => 0.25 + (y0 - y) * t;
      K.phase(1);
      for (const x of [-o.w / 2 + 0.1, o.w / 2 - 0.1]) {
        K.teil('Gestell', x > 0 ? 'r' : 'l');
        K.box('stahl', x - 0.02, x + 0.02, y1 - 0.05, y0 + 0.05, 0, 0.04, 'y');
        K.box('stahl', x - 0.02, x + 0.02, y1 - 0.02, y1 + 0.02, 0.04, z(y1) - 0.02, 'z');
        K.box('stahl', x - 0.02, x + 0.02, y0 - 0.02, y0 + 0.02, 0.04, z(y0) - 0.02, 'z');
        K.stab('stahl', [x, y0, z(y0) - 0.02], [x, y1, z(y1) - 0.02], [0.04, 0.03]);
        K.box('platte', x - 0.1, x + 0.1, -0.15, 0.15, 0.04, 0.09, 'x');
      }
      K.phase(2);
      K.teil('Modul');
      K.P.push({
        t: 'stab',
        m: 'wasser',
        von: [0, y0 + 0.08, z(y0 + 0.08) + 0.015],
        bis: [0, y1 - 0.08, z(y1 - 0.08) + 0.015],
        q: [o.w, 0.035],
        ph: 2,
        bt: 'Modul',
      });
      K.box('sack', -0.06, 0.06, -0.05, 0.05, z(0) - 0.05, z(0) - 0.005, 'x');
      K.col(-o.w / 2, o.w / 2, -o.d / 2, o.d / 2, 0, o.h);
      K.phase(1);
      K.fl('Versorgung', 'Modulgestell mit Platten (Annahme)', 1, 'Stück');
      K.phase(2);
      K.fl('Versorgung', 'Solarmodul 440 Wp (Annahme)', 1, 'Stück');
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
