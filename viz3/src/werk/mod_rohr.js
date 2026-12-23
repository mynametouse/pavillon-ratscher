// ===================== V25 maschinen: the pipes of the dust extraction (MODROHR, pure) =====================
// A line drawn click by click (gg/gg_zeichnen.js) like a string of lights: galvanised duct from the extractor to the machines, elbows where it turns, at its
// ends a drop with a gate and a piece of hose. It rests on slim stands of its own, so it stands under a roof and in the open alike.
//   MODROHR.typ(H, FEST)     the type for the catalogue (gbau/gb_mehr_werkstatt.js puts it beside the machines)
//   MODROHR.klein            its builder      MODROHR.traegt(dn)  m³/h it carries at 20 m/s, the speed at which dry chips no longer settle
import { MODFORM } from './mod_form.js';
import { VSWERK } from '../vs/vs_werk.js';
export const MODROHR = (() => {
  const { hypot, max, min, round, ceil, PI } = Math;
  // assumed prices, 23.12.2026: a metre of duct, an elbow, a gate with its hose; a stand 22 €
  const ART = { 100: [9, 8, 34], 125: [11, 11, 42], 160: [14, 16, 58] };
  const traegt = dn => round(((PI / 4) * (dn / 1000) ** 2 * 20 * 3600) / 10) * 10,
    dnO = o => (ART[+o.dn] ? +o.dn : 125),
    abO = o => (['beide', 'eins', 'keiner'].includes(o.ab) ? o.ab : 'beide');
  const ENDE = 0.62; // the gate's height; under it a piece of hose
  const laenge = P => P.slice(1).reduce((s, p, i) => s + hypot(p[0] - P[i][0], p[1] - P[i][1]), 0);
  // where a stand goes: every two metres and a bit, not in an elbow and not where a drop comes down
  function staender(P) {
    const L = [];
    for (let i = 0; i + 1 < P.length; i++) {
      const [a, b] = [P[i], P[i + 1]],
        l = hypot(b[0] - a[0], b[1] - a[1]);
      if (l < 0.7) continue;
      const n = max(l > 1.6 ? 2 : 1, ceil(l / 2.4)),
        d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
      for (let k = 0; k < n; k++) {
        const t = n === 1 ? l / 2 : min(l - 0.45, max(0.45, ((k + 0.5) * l) / n));
        L.push({ x: a[0] + d[0] * t, y: a[1] + d[1] * t, d });
      }
    }
    return L;
  }
  function bauen(S, P, o) {
    const dn = dnO(o),
      ab = abO(o),
      r = dn / 2000 + 0.002,
      z = o.h - r,
      n = P.length,
      unten = [ab !== 'keiner', ab === 'beide'];
    // ---- the duct with its drops
    S.teil('Rohr');
    const W = P.map(p => [p[0], p[1], z]);
    if (unten[0]) W.unshift([P[0][0], P[0][1], ENDE]);
    if (unten[1]) W.push([P[n - 1][0], P[n - 1][1], ENDE]);
    S.rohr('zink', W, r, { biege: r * 2.6, seg: 18, zu: true });
    // the seam of the spiral shows as a line round it every hand's breadth, sleeves where two lengths meet
    for (let i = 0; i + 1 < W.length; i++) {
      const a = W[i],
        b = W[i + 1],
        l = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      if (l < r * 7) continue;
      const d = [0, 1, 2].map(c => (b[c] - a[c]) / l),
        k = max(1, round(l / 1.5));
      for (let j = 0; j <= k; j++) {
        const t = min(l - r * 3.4, max(r * 3.4, (j * l) / k)),
          c = [0, 1, 2].map(e => a[e] + d[e] * (t - 0.03));
        S.dreh('blank', c, [[r + 0.0008, 0], [r + 0.0035, 0.003], [r + 0.0035, 0.057], [r + 0.0008, 0.06]], { ax: d, seg: 16 }); // prettier-ignore
      }
    }
    // ---- its stands: a plate, a tube one can set in height, a cradle with a strap
    S.teil('Ständer');
    for (const { x, y, d } of staender(P)) {
      const w = (Math.atan2(d[1], d[0]) * 180) / PI;
      S.in({ t: [x, y, 0], r: ['z', w] }, () => {
        S.kasten('dunkel', -0.14, 0.14, -0.17, 0.17, 0, 0.008, { k: 0 });
        S.zyl('dunkel', [0, 0, 0.008], 0.022, z * 0.55, { seg: 12, k: 0 });
        S.zyl('zink', [0, 0, 0.008 + z * 0.55], 0.0165, z - r - 0.012 - z * 0.55, { seg: 10, k: 0 });
        S.schraube([0, -0.022, z * 0.55 - 0.04], [0, -1, 0], 0.012, 0.02);
        S.kasten('zink', -0.02, 0.02, -r * 0.8, r * 0.8, z - r - 0.008, z - r - 0.003, { k: 0 });
        S.dreh('zink', [-0.0125, 0, z], [[r + 0.001, 0], [r + 0.004, 0], [r + 0.004, 0.025], [r + 0.001, 0.025]], { ax: 'x', seg: 18 }); // prettier-ignore
        for (const [px, py] of [
          [-0.1, -0.13],
          [0.1, 0.13],
        ])
          S.schraube([px, py, 0.008], 'z', 0.012, 0.007);
      });
    }
    // ---- a gate at each drop, open only while its machine runs; a piece of hose under it
    [0, n - 1].forEach((i, q) => {
      const [x, y] = P[i],
        j = i ? n - 2 : min(1, n - 1),
        // the slide points away from the run
        l = hypot(P[j][0] - x, P[j][1] - y) || 1,
        w = (Math.atan2((y - P[j][1]) / l, (x - P[j][0]) / l) * 180) / PI;
      if (!unten[q]) {
        S.teil('Rohr');
        S.zyl('blank', [x, y, z], r + 0.004, 0.03, { ax: [x - P[j][0], y - P[j][1], 0], seg: 18, k: 0 });
        return;
      }
      S.teil('Schieber');
      S.in({ t: [x, y, ENDE], r: ['z', w] }, () => {
        S.kasten('alu', -r - 0.028, r + 0.05, -r - 0.02, r + 0.02, -0.02, 0.004, { k: 0.002 });
        S.kasten('blank', r * 0.4, r + 0.13, -r * 0.82, r * 0.82, -0.0105, -0.0065, { k: 0 });
        S.kasten('kunstrot', r + 0.125, r + 0.145, -r * 0.5, r * 0.5, -0.018, 0.001, { k: 0.004 });
        S.ring('zink', [0, 0, -0.035], r + 0.007, 0.004, { seg: 18, seg2: 4 });
      });
      S.teil('Schlauch');
      const a = (w * PI) / 180,
        v = [Math.cos(a), Math.sin(a)];
      S.rohr('schlauch', [[x, y, ENDE - 0.02], [x, y, 0.36], [x + v[0] * 0.2, y + v[1] * 0.2, 0.14], [x + v[0] * 0.42, y + v[1] * 0.42, 0.11]], r + 0.004, { biege: 0.2, seg: 14, zu: false }); // prettier-ignore
      S.dreh('schwarz', [x + v[0] * 0.4, y + v[1] * 0.4, 0.111], [[r - 0.002, 0.08], [r - 0.002, 0], [r + 0.008, 0], [r + 0.008, 0.08], [r - 0.002, 0.08]], { ax: [v[0], v[1], 0], seg: 16 }); // prettier-ignore
    });
  }
  function klein(K, T0, o, B) {
    const P = (o.f && o.f.p) || T0.form(o).p,
      S = MODFORM.sammler(),
      dn = dnO(o),
      ab = abO(o),
      L = laenge(P),
      N = staender(P),
      nAb = ab === 'beide' ? 2 : ab === 'eins' ? 1 : 0,
      m = L + nAb * (o.h - ENDE),
      [eurM, eurB, eurS] = ART[dn],
      boegen = max(0, P.length - 2) + nAb;
    bauen(S, P, o);
    MODFORM.inTeile(
      K,
      S,
      n => (n === 'Schieber' || n === 'Schlauch' ? 2 : 1),
      m * PI * (dn / 1000) * 0.0006 * 7850 * 1.25 + N.length * 3.5 + nAb * 1.2
    );
    for (const e of N) K.col(e.x - 0.03, e.x + 0.03, e.y - 0.03, e.y + 0.03, 0, o.h);
    const auf = v => ceil(v * 10) / 10,
      zeile = (bez, m2, einheit, eur) => m2 && K.L.push({ kat: 'Werkstatt', bez, m2, einheit, eur, ph: 1 }); // (eur: of one)
    zeile(`Wickelfalzrohr ${dn} mm, verzinkt`, auf(m), 'm', eurM);
    zeile(`Bogen ${dn} mm`, boegen, 'Stück', eurB);
    zeile(`Absperrschieber ${dn} mm mit Schlauch und Schellen`, nAb, 'Stück', eurS);
    zeile('Rohrständer, in der Höhe verstellbar', N.length, 'Stück', 22);
    B.zE = o.h;
    B.top = o.h;
    B.bare = false;
    B.drape = !o.spaene; // over a lawn it follows the ground on its stands, in a building the floor is level
    B.phasen = VSWERK.phasen(T0.auf);
    B.info = { rohr: { dn, laenge: m, traegt: traegt(dn) } };
    return B;
  }

  // ---------------------------------------------------------------- how it is put up ----------------------------------------------------------------
  const PHASEN = [
    [
      'Ständer und Rohr',
      'Rohr',
      'Das Rohr nimmt den kürzesten Weg mit möglichst wenigen Bögen. Es liegt auf Ständern, die man in der Höhe verstellt, und steigt zur Absaugung hin nirgends steil an.',
    ],
    [
      'Schieber und Anschluss',
      'Anschluss',
      'An jeder Maschine sitzt ein Schieber. Offen ist nur der, an dem gerade gearbeitet wird, so bleibt genug Zug für die Späne.',
    ],
  ];
  const s = (ph, titel, was, achten, fehler, x) =>
    Object.assign({ ph, titel, was, achten, fehler, minuten: 30, leute: 2 }, x);
  function schritte(o) {
    const dn = dnO(o),
      P = (o.f && o.f.p) || [],
      L = laenge(P),
      nAb = abO(o),
      de = v => String(round(v * 10) / 10).replace('.', ',');
    return [
      s(
        1,
        'Weg und Größe festlegen',
        `${de(L)} m Rohr mit ${dn} mm Durchmesser. Bei 20 Metern in der Sekunde trägt es rund ${traegt(dn)} m³ Luft in der Stunde, das muss zur größten Maschine passen.`,
        'Den Weg mit einer Schnur auslegen und jeden Bogen zählen: Jeder kostet so viel Zug wie zwei Meter Rohr.',
        'Zu weites Rohr nehmen. Die Luft wird langsam, die Späne bleiben liegen und verstopfen es.',
        { werkzeug: ['Schnur', 'Maßband'], leute: 1, minuten: 20 }
      ),
      s(
        1,
        'Ständer aufstellen',
        'Alle zwei bis zweieinhalb Meter ein Ständer, neben jedem Bogen einer. Höhe an der Schelle einstellen und die Schraube leicht anziehen.',
        'Über alle Schellen gepeilt liegen sie in einer Linie.',
        'Ständer in den Laufweg stellen. Dort geht man mit langen Brettern.',
        { teile: ['Ständer'], werkzeug: ['Schraubenschlüssel', 'Schnur'], minuten: 40 }
      ),
      s(
        1,
        'Rohre stecken und dichten',
        'Die Stücke mit den Muffen ineinander stecken, in Richtung der Luft, und jede Naht mit Aluminiumband umkleben. Bögen mit zwei Mal 45 Grad laufen ruhiger als einer mit 90.',
        'Mit der Hand über die Nähte gehen, während die Absaugung läuft: Nirgends zieht es.',
        'Schrauben durch das Rohr drehen. An den Spitzen bleiben Späne hängen.',
        { teile: ['Rohr'], werkzeug: ['Blechschere', 'Aluminiumband', 'Handschuhe'], minuten: 90, sicher: 'Schnittkanten von Blech sind scharf: Handschuhe tragen, Grat abziehen.' } // prettier-ignore
      ),
      s(
        2,
        nAb === 'keiner' ? 'Enden schließen' : 'Schieber und Schlauch',
        nAb === 'keiner'
          ? 'Beide Enden mit einem Deckel verschließen, bis ein Abzweig dazukommt.'
          : 'Den Schieber dort einsetzen, wo die Hand ihn im Stehen erreicht. Der Schlauch zur Maschine bleibt so kurz wie möglich, innen glatt, mit zwei Schellen.',
        'Zugeschoben ist es still, offen hört man die Luft.',
        'Einen langen gerippten Schlauch nehmen. Er bremst die Luft stärker als alle Bögen zusammen.',
        { teile: ['Schieber', 'Schlauch'], werkzeug: ['Schraubendreher', 'Schlauchschellen'] }
      ),
      s(
        2,
        'Erden und Zug prüfen',
        'Trockene Späne laden das Rohr auf. Ein Kupferdraht verbindet alle Stücke mit dem Schutzleiter der Absaugung, den Anschluss prüft eine Elektrikerin.',
        'Ein Streifen Papier am offenen Schlauch wird gerade hineingezogen.',
        'Alle Schieber zugleich öffnen. Dann reicht der Zug für keine Maschine.',
        { werkzeug: ['Messgerät', 'Kupferdraht'], leute: 1, minuten: 25 }
      ),
    ];
  }
  const opt = L => L.map(([id, name, text]) => ({ id: String(id), name, text: text || '' }));
  const typ = (H, FEST) => ({
    id: 'ws-rohr',
    name: 'Absaugrohr',
    gruppe: 'Werkstatt',
    kind: 'klein',
    frei: 'linie',
    eckig: true, // straight pipes and elbows: nothing to round (gg/gg_zeichnen.js)
    luft: true, // it hangs over heads: no rule about what stands where concerns it
    text: 'Blechrohr von der Absaugung zu den Maschinen, Punkt für Punkt gezeichnet, mit Schiebern an den Abgängen.',
    such: 'rohr leitung schlauch absaugung späne staub werkstatt holz',
    def: H({ w: 4, d: 0.16, h: 2.2, dach: 'pergola', neig: 0, ueb: 0, regen: false, dn: '125', ab: 'beide' }),
    form: r => ({
      p: [
        [-r.w / 2, 0],
        [r.w / 2, 0],
      ],
      b: 0.16,
    }),
    lim: { w: [0.5, 60], d: [0.1, 60], h: [1.6, 3] },
    breit: [0.16, 0.16, 0.16],
    gr: [],
    fest: FEST,
    wahl: [
      { k: 'dn', name: 'Rohr', def: '125', opt: opt([[100, '100 mm', 'bis 570 m³/h'], [125, '125 mm', 'bis 880 m³/h'], [160, '160 mm', 'bis 1.450 m³/h']]) }, // prettier-ignore
      { k: 'ab', name: 'Abgänge', def: 'beide', opt: opt([['beide', 'an beiden Enden'], ['eins', 'am Anfang'], ['keiner', 'keiner']]) }, // prettier-ignore
    ],
    zeichen: { fuell: '#aab4b8' },
    aufBoden: true, // its stands stand on the floor of the building they are in (gb_3d.js boden)
    // sheet metal turns in elbows: every point a corner, on the plan as in the model
    ok: (o, r) => {
      if (r.f && r.f.p) r.f = Object.assign({}, r.f, { p: r.f.p.map(p => [p[0], p[1], 1]) });
      if (o.spaene === true) r.spaene = true; // in a building (gb_modus.js)
    },
    auf: { phasen: PHASEN, schritte },
  });
  return { typ, klein, traegt, staender, bauen, ENDE };
})();
if (typeof window !== 'undefined') window.MODROHR = MODROHR;
