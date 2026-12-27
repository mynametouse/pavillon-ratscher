// ===================== natur-fertigung 9: the machines of the board shop as things of the planner (FERTIGUNG, pure – gathered by gb_mehr.js) =====================
// The router and its cell: types of the catalogue (group „Werkstatt“, shelf „Technik“) with the field `masch` as gbau/gb_mehr_werkstatt.js describes it, so that
// they are placed, turned, priced and checked like every machine. The models stand in fert/fert_mod_*.js as nets of triangles.
import { FNETZ } from './fert_netz.js';
import { FMASS } from './fert_mass.js';
import { FFRAESE } from './fert_mod_fraese.js';
import { FLEIT } from './fert_leitung.js';
import { FZELLE } from './fert_mod_zelle.js';
import { FMBLOCK } from './fert_mod_block.js';
import { FMSTROM } from './fert_mod_strom.js';
import { FMWERK } from './fert_mod_handwerk.js';
import { FMPLATZ } from './fert_mod_platz.js';
import { FHANDF } from './fert_handfraes.js';
import { FMHAND } from './fert_mod_handfraes.js';
import { FPRESSE } from './fert_presse.js';
import { FWAGEN } from './fert_wagen.js';
import { MODFORM } from '../werk/mod_form.js';
import { MODMOEBEL } from '../werk/mod_moebel.js';
import { VSWERK } from '../vs/vs_werk.js';
import { WSMASCH } from '../gbau/gb_mehr_werkstatt.js';
export const FERTIGUNG = (() => {
  const TAG = '23.12.2026',
    ANN = `Angenommen, ${TAG}`,
    r2 = v => Math.round(v * 100) / 100,
    { max, round, PI } = Math;
  const f = (art, x0, x1, y0, y1) => ({ art, r: [r2(x0), r2(x1), r2(y0), r2(y1)] });
  const L = [];
  const mach = (id, name, rang, text, x) => L.push(Object.assign({ id, name, rang, text }, x));
  const still = {}; // nets of the machines at rest, made once
  const ruhe = (id, fn) => still[id] || (still[id] = fn());
  // how it is set up, in the words vs/vs_werk.js reads (T.auf): two phases – what stands below the height z, and the rest – and three steps
  const s3 = (ph, titel, was, achten, fehler, x) => Object.assign({ ph, titel, was, achten, fehler }, x);
  const PLATZ = s3(
    1,
    'Platz anzeichnen',
    'Den Umriss mit Kreide auf den Boden zeichnen, dazu die Fläche, auf der man steht, und den Weg des Holzes.',
    'Türen, Klappen und lange Leisten stoßen nirgends an.',
    'Erst aufstellen und dann merken, dass eine Klappe an die Wand schlägt.',
    { minuten: 15, werkzeug: ['Bandmaß', 'Kreide'], leute: 1, art: 'messen', fest: null }
  );
  const aufbau = (z, teile, phasen, schritte) => ({ z, teile, phasen, schritte: [PLATZ, ...schritte] });
  // several nets with their places as one still picture: [[net, part, [x, y, z], turn about z, turn about x, turn about y (a lever thrown over)]]
  function lege(S) {
    const R = {};
    for (const [netze, teil, p = [0, 0, 0], dz = 0, dx = 0, dy = 0] of S)
      for (const [k, g] of Object.entries(netze)) {
        const [t, s] = k.split(':');
        if (t !== teil) continue;
        const q = (R[s] = R[s] || { pos: [], nor: [], col: [], idx: [] }),
          v0 = q.pos.length / 3,
          cz = Math.cos(dz),
          sz = Math.sin(dz),
          cx = Math.cos(dx),
          sx = Math.sin(dx),
          cy = Math.cos(dy),
          sy = Math.sin(dy);
        for (let i = 0; i < g.pos.length; i += 3) {
          // three's frame: first the lever, then the hinge about x, then the turn about the upright axis, then the shift
          const dreh = (a, b, z) => {
              const x = a * cy + b * sy,
                y = b * cy - a * sy,
                Y = y * cx - z * sx,
                Z = y * sx + z * cx;
              return [x * cz + Z * sz, Y, -x * sz + Z * cz];
            },
            a = dreh(g.pos[i], g.pos[i + 1], g.pos[i + 2]),
            n = dreh(g.nor[i], g.nor[i + 1], g.nor[i + 2]);
          q.pos.push(a[0] + p[0], a[1] + p[2], a[2] - p[1]);
          q.nor.push(...n);
          q.col.push(g.col[i], g.col[i + 1], g.col[i + 2]);
        }
        for (const e of g.idx) q.idx.push(e + v0);
      }
    return Object.fromEntries(Object.entries(R).map(([s, g]) => ['still:' + s, g]));
  }
  // a blank of end grain for the still picture: strips across, every piece a little lighter or darker; l along y, b along x
  function rohling(l, b, d) {
    const N = FNETZ.neu(),
      zf = FNETZ.zufall(23),
      n = 13,
      m = 7,
      ton = () => FNETZ.hell(FNETZ.lin('#b0854f'), 0.8 + 0.42 * zf());
    N.teil('holz').stoff('matt');
    for (let i = 0; i < n; i++) {
      const y0 = -l / 2 + (i * l) / n,
        y1 = y0 + l / n,
        // (every strip shifted by half a piece against the next one)
        X = [
          -b / 2,
          ...Array.from({ length: m }, (_, j) => -b / 2 + ((j + (i % 2 ? 0.5 : 1)) * b) / m).filter(
            x => x < b / 2 - 0.004
          ),
          b / 2,
        ];
      for (let j = 0; j < X.length - 1; j++) N.blatt('z', X[j], X[j + 1], y0, y1, d, ton());
      for (const s of [-1, 1]) N.blatt('x', y0, y1, 0, d, (s * b) / 2, ton(), s);
    }
    for (const s of [-1, 1]) N.blatt('y', -b / 2, b / 2, 0, d, (s * l) / 2, '#a97f4f', s);
    return N.fertig();
  }
  // ---- V27c: the router at rest: a blank lies in its corner, the gantry waits behind it, the tools hang in the magazine ----
  function fraeseStill() {
    const M = FFRAESE,
      F = FMASS,
      N = M.bau().netze,
      w = { x: 0.03, y: 0.21, n: F.Z0 + 0.135, b: 0 };
    w.b = Math.max(F.Z0, w.n + F.ABS.tief);
    const S = M.stelle(w).map(([t, p]) => [N, t, p]);
    S.push([FLEIT.netze(w, true), 'leit']);
    for (const [id, nr] of Object.entries(F.NR)) {
      const q = M.werkzeug(id, { r: 6 });
      // (what hangs under the plate nobody sees)
      S.push([
        FNETZ.schneide(q.netze, q.L - F.HALTER.kragen - 0.0005)[1],
        'wz',
        [F.MAG.x[nr - 1], F.MAG.y, F.GREIF - q.L],
      ]);
    }
    const k = M.klemmen(500, 300),
      p = F.platz(500, 300);
    for (const t of ['spann', 'spannX', 'spannY']) S.push([k.netze, t, [p[0], p[1], F.Z0]]);
    S.push([rohling(0.5, 0.3, 0.041), 'holz', [p[0], p[1], F.Z0]]);
    const ort = L => lege(L.map(([n, t, p = [0, 0, 0], ...x]) => [n, t, [p[0], p[1] + M.VERSATZ, p[2]], ...x]));
    return [ort([[M.gestell(), 'fest']]), ort(S)];
  }
  mach(
    'fert-fraese',
    'Portalfräse mit Werkzeugwechsler',
    'fraes',
    'Rohling in die Ecke legen, Maße eintippen: plant beide Seiten, zieht die Saftrille, schrägt die Kante an, fräst die Schweizer Kante. Jeden Fräser holt sie sich selbst.',
    {
      masse: () => ({ w: 1.1, d: 1.1, h: 1.6 }),
      frei: () => ({
        // (one stands before its middle; at its right – that is −x – the blank comes in from the little table, at its left front the screen hangs)
        flaechen: [f('person', -0.5, 0.5, 0.55, 1.4)],
        op: [0, 0.95],
        ein: [-0.75, 0.3],
        aus: [-0.75, 0.3],
        holz: [
          [-0.75, 0.3],
          [0.05, 0.1],
        ],
        lang: 0.6,
      }),
      technik: () => ({
        // (motor 1.4, vacuum 1.2, compressor 0.7, electronics 0.1; it brings its own extraction, the workshop needs none for it)
        kw: 3.4,
        volt: 230,
        anlauf: 1.4,
        luft: 0,
        stutzen: [],
        db: 82,
        kg: 140,
        preis: [7000, 7600],
        quelle:
          'Angenommen aus Listenpreisen, Dezember 2026: Fräse mit Wechsler und Magazin, Kompressor, Sauger, Funk-Taster, Fräser und Spannzeug, zusammen rund 7.300 €. Untergestell angenommen',
        ann: ['Untergestell', 'Anschluss', 'Lautstärke', 'Gewicht mit Zubehör'],
      }),
      zwei: () => ruhe('fraese', () => FNETZ.grob(fraeseStill)), // (coarse: one passes by; watched at work it is fine – gg/gg_fertigung_fraese.js)
      auf: aufbau(
        0.735,
        ['Untergestell', 'Fräse'],
        [
          [
            'Untergestell',
            'Gestell',
            'Ein Gestell aus Stahlrohr mit zwei Böden. Unten stehen Kompressor und Sauger, sie machen es schwer und ruhig. Es steht mit allen vier Füßen fest auf dem Boden, längs und quer in der Waage.',
          ],
          [
            'Fräse, Luft und Absaugung',
            'Fräse',
            'Die Fräse kommt fertig montiert und wiegt 35 Kilo. Zu zweit heben, an den Seitenprofilen, nie am Portal. Danach Magazin, Wechsler mit Motor, Luft, Absaugung und Rechner.',
          ],
        ],
        [
          s3(
            1,
            'Gestell ausrichten',
            'Das Gestell hinstellen und die Füße drehen, bis die Blase der Wasserwaage längs und quer in der Mitte steht. Dann Kompressor und Sauger auf den unteren Boden stellen.',
            'Auf jede Ecke drücken: Nichts wippt.',
            'Mit Pappe unterlegen. Sie gibt nach, und die Fräse zittert.',
            { minuten: 40, werkzeug: ['Wasserwaage', 'Schraubenschlüssel'], teile: ['Untergestell'], fest: null }
          ),
          s3(
            2,
            'Fräse aufsetzen',
            'Die Fräse zu zweit an den Seitenprofilen auf das Gestell heben und mit vier Schrauben sichern. Das Portal von Hand langsam nach vorn und hinten schieben.',
            'Das Portal läuft den ganzen Weg gleich leicht.',
            'Am Portal anheben. Es verzieht sich.',
            { minuten: 45, werkzeug: ['Schraubenschlüssel', 'Bandmaß'], teile: ['Fräse, Luft und Absaugung'] }
          ),
          s3(
            2,
            'Motor, Wechsler und Magazin',
            'Den Wechsler mit dem Motor in die 43-mm-Klemmung setzen und den Hebel schließen. Die hinterste Tischplatte gegen das Magazin tauschen. Kompressor auf 8 bar stellen, die blauen Schläuche einstecken.',
            'Der Wechsler greift einen leeren Halter und lässt ihn wieder los, ohne dass er kippt.',
            'Beim Probieren einen Halter mit Fräser nehmen. Lässt der Wechsler los, liegt die Schneide in der Hand.',
            { minuten: 60, werkzeug: ['Innensechskant'], leute: 1 }
          ),
          s3(
            2,
            'Absaugen, Strom, erste Fahrt',
            'Schlauch und Kabel über die Halter führen, Rechner anschließen. Referenzfahrt, dann alle Achsen einmal bis ans Ende, ohne Fräser. Not-Halt drücken und schauen, ob wirklich alles steht.',
            'Schlauch und Kabel hängen in keiner Stellung im Weg.',
            'Gleich mit einem Fräser anfangen. Die Fehler findet man billiger in der Luft.',
            {
              minuten: 60,
              werkzeug: ['Schraubendreher'],
              sicher:
                'Die Fräse ist offen: Brille und Gehörschutz auf, Hände weg vom Tisch, solange sie läuft. Der Not-Halt ist in Reichweite.',
              leute: 1,
            }
          ),
          s3(
            2,
            'Anschlag setzen und planen',
            'Den Anschlag vorn links in die Nuten schrauben. Eine Opferplatte aus Abfall einspannen und einmal planen. Danach stimmen Tisch und Spindel zueinander.',
            'Beide Diagonalen eines gefrästen Rechtecks sind auf einen halben Millimeter gleich.',
            'Den Anschlag nach Augenmaß setzen. Jeder Rohling liegt dann schief.',
            { minuten: 40, werkzeug: ['Innensechskant', 'Winkel', 'Bandmaß'], leute: 1 }
          ),
        ]
      ),
      // stand and frame, the gantry with its bows, the screen on its arm
      cols: [
        [-0.41, 0.41, -0.48, 0.54, 0, 0.84],
        [-0.4, 0.42, -0.3, 0.12, 0.84, 1.5],
        [0.38, 0.72, 0.3, 0.65, 0.55, 1.3],
      ],
    }
  );
  // ---------------------------------------------------------------- the cell ----------------------------------------------------------------
  // a net of FZELLE at rest: its parts put where they belong
  // with a turn for every part (rows of a turn, then the shift – FZELLE.pose)
  function stelle(R, P) {
    const aus = {};
    for (const [k, g] of Object.entries(R)) {
      const [t, s] = k.split(':'),
        M = P[t];
      if (!M) continue;
      const q = (aus['still:' + s] = aus['still:' + s] || { pos: [], nor: [], col: [], idx: [] }),
        v0 = q.pos.length / 3;
      for (let i = 0; i < g.pos.length; i += 3) {
        const x = g.pos[i],
          y = -g.pos[i + 2],
          z = g.pos[i + 1],
          a = g.nor[i],
          b = -g.nor[i + 2],
          c = g.nor[i + 1],
          X = [0, 3, 6].map((r, j) => M[r] * x + M[r + 1] * y + M[r + 2] * z + M[9 + j]),
          N = [0, 3, 6].map(r => M[r] * a + M[r + 1] * b + M[r + 2] * c);
        q.pos.push(X[0], X[2], -X[1]);
        q.nor.push(N[0], N[2], -N[1]);
        q.col.push(g.col[i], g.col[i + 1], g.col[i + 2]);
      }
      for (const e of g.idx) q.idx.push(e + v0);
    }
    return aus;
  }
  // a thing nobody has to assemble from much: two phases, two steps, in its own words
  const kurz = (z, a, b, ta, tb, x = {}) =>
    aufbau(
      z,
      [a, b],
      [
        [a, a.length <= 24 ? a : 'Gestell', ta],
        [b, b.length <= 24 ? b : 'Aufsatz', tb],
      ],
      [
        s3(1, x.t1 || 'Gestell aufstellen', x.w1, x.a1, x.f1, {
          minuten: x.m1 || 40,
          werkzeug: ['Wasserwaage', 'Schraubenschlüssel'],
          teile: [a],
          fest: null,
        }),
        s3(2, x.t2 || 'Aufsetzen und festschrauben', x.w2, x.a2, x.f2, {
          minuten: x.m2 || 60,
          werkzeug: ['Schraubenschlüssel', 'Schraubendreher'],
          teile: [b],
        }),
        s3(2, x.t3 || 'Einmal leer laufen lassen', x.w3, x.a3, x.f3, {
          minuten: x.m3 || 30,
          werkzeug: x.z3 || ['Schraubendreher'],
          leute: 1,
          ...(x.s3 ? { sicher: x.s3 } : {}),
        }),
      ]
    );
  const vorn = (w, d, t = 0.9) => [f('person', -w / 2, w / 2, d / 2, d / 2 + t)];
  const tech = x =>
    Object.assign(
      { kw: 0, volt: 0, anlauf: 1, luft: 0, stutzen: [], db: 0, kg: 60, preis: [0, 0], quelle: ANN, ann: ['alles'] },
      x
    );
  mach(
    'fert-magazin',
    'Magazin für Rohlinge',
    'fraes',
    'Links ein Stapel Rohlinge auf einem Hub: Der oberste liegt immer gleich hoch. Rechts ein Kamm für die fertigen Bretter.',
    {
      masse: () => ({ w: 1.3, d: 0.54, h: 1.32 }),
      frei: () => ({ flaechen: vorn(1.3, 0.54), op: [0, 0.8], ein: [0.31, 0.2], aus: [-0.31, 0.2], lang: 0.6 }),
      technik: () => tech({ kw: 0.1, volt: 230, kg: 55, preis: [700, 1600] }),
      netze: () =>
        ruhe('magazin', () =>
          (R =>
            lege([
              [R, 'fest'],
              [R, 'heber', [0, 0, FZELLE.MAG.oben]],
            ]))(FZELLE.magazin({}))
        ),
      auf: kurz(
        0.14,
        'Rahmen unten',
        'Schächte und Hub',
        'Der Rahmen aus Aluminiumprofilen steht auf sechs Füßen. Er muss in der Waage sein, sonst klemmt der Hub.',
        'Vier runde Stangen führen den Stapel, eine Spindel hebt ihn um eine Brettdicke. Ein Lichtstrahl meldet, wann der oberste Rohling richtig liegt.',
        {
          w1: 'Den unteren Rahmen hinstellen und die sechs Füße drehen, bis er in beiden Richtungen in der Waage steht.',
          a1: 'Beide Diagonalen sind gleich lang.',
          f1: 'Die Schrauben gleich ganz festziehen. Erst messen, dann fest.',
          w2: 'Stangen, Spindel und Motor einsetzen, dann den Kamm für die fertigen Bretter anschrauben.',
          a2: 'Die Hubplatte lässt sich von Hand drehen, ohne zu haken.',
          f2: 'Die Stangen schief einsetzen: Der dritte Rohling bleibt hängen.',
          w3: 'Einen Stapel einlegen und zehnmal um eine Brettdicke heben lassen. Der oberste muss jedes Mal gleich hoch liegen.',
          a3: 'Der rote Punkt trifft die Kante des obersten Rohlings.',
          f3: 'Krumme Rohlinge stapeln. Sie kippen beim Greifen.',
        }
      ),
    }
  );
  // (at rest it waits over the magazine behind it, its yoke out of everybody's way)
  const ARMP = [-0.04, -0.75, 1.446];
  mach(
    'fert-arm',
    'Greifarm auf Säule',
    'fraes',
    'Ein Bügel fasst das Brett an beiden Schmalseiten: Der Arm nimmt den Rohling vom Stapel, legt ihn in die Ecke, wendet ihn in der Luft und stellt das fertige Brett ab. Trägt 7 kg mit Greifer.',
    {
      masse: () => ({ w: 0.44, d: 0.44, h: 1.5 }),
      // (nobody works at it: before it stands the router, or what is docked)
      frei: () => ({ flaechen: [], op: [0, 0.6], lang: 0.6 }),
      technik: () =>
        tech({
          kw: 0.35,
          volt: 230,
          kg: 75,
          db: 60,
          preis: [7000, 18000],
          quelle: `Angenommen für einen kleinen Arm mit sechs Gelenken, 7 kg Traglast, mit Greifer und Säule, ${TAG}`,
        }),
      netze: () =>
        ruhe('arm', () => {
          const R = FZELLE.arm(),
            P = FZELLE.pose(FZELLE.winkel(ARMP, -Math.PI / 2), FZELLE.ARM.auf);
          return stelle(R, P);
        }),
      cols: [[-0.2, 0.2, -0.2, 0.2, 0, 1.0]],
      auf: kurz(
        0.735,
        'Säule',
        'Arm und Greifer',
        'Die Säule trägt den Arm und hält den Ruck aus, wenn er bremst. Vier Anker halten sie im Beton.',
        'Der Arm wird auf die Säule geschraubt, dann der Greifer an sein letztes Gelenk. Zuerst fährt er langsam und ohne Brett.',
        {
          t1: 'Säule verankern',
          w1: 'Vier Löcher bohren, die Säule aufstellen, ausrichten und mit Ankern im Boden festschrauben.',
          a1: 'Die Platte oben ist in der Waage. Wer kräftig drückt, bewegt nichts.',
          f1: 'Die Säule nur auf Dielen schrauben. Der Arm schwingt dann nach.',
          w2: 'Den Arm zu zweit aufsetzen und mit dem Drehmoment aus der Anleitung festziehen. Greifer anschrauben, Kabel mit Schlaufe verlegen.',
          a2: 'In keiner Stellung spannt ein Kabel.',
          f2: 'Den Greifer schwerer bauen als nötig. Jedes Kilo fehlt beim Tragen.',
          t3: 'Wege lehren, langsam fahren',
          w3: 'Den Arm von Hand an jede Stelle führen und merken lassen. Dann alles mit einem Zehntel der Geschwindigkeit abfahren.',
          a3: 'Der Weg führt nirgends durch Portal, Magazin oder Menschen. Solange der Arm arbeitet, wartet das Portal hinten.',
          f3: 'Gleich schnell fahren lassen.',
          m3: 180,
          s3: 'Um Arm und offene Fräse gehört ein Zaun oder ein Lichtvorhang. Wer hineingeht, hält beide an.',
        }
      ),
    }
  );
  // V42 (Falko, 25.12.2026: „Auch diese ganzen Trockenschränke … müssen ja irgendwo stehen“): what the arm needs round it, the very nets its scenes play at (FZELLE.teil)
  const armTeil = o => (o && FZELLE.TEILE[o.teil] ? o.teil : 'dock'),
    // nets of the cell as a still picture; az: turned as a compass turns
    ruht = (L, az = 0) => {
      const w = (az * Math.PI) / 180,
        [c, s] = [Math.cos(w), Math.sin(w)];
      return lege(L.map(([N, k, x = 0, y = 0, z = 0, a = 0]) => [N, k, [x * c + y * s, y * c - x * s, z], (-(a + az) * Math.PI) / 180])); // prettier-ignore
    };
  mach(
    'fert-armplatz',
    'Zubehör für den Greifarm',
    'fraes',
    'Ein Arm für viele Arbeiten: Köpfe wechselt man am Halter, Geräte rollen auf einen festen Platz und rasten ein. So steht jedes immer genau gleich.',
    {
      wahl: [
        {
          k: 'teil',
          name: 'Was',
          def: 'dock',
          opt: [
            { id: 'dock', name: 'Andockplatz und Tisch', text: 'Rollen zum Packen, Sauger zum Schleifen' },
            { id: 'halter', name: 'Halter mit Schleifkopf', text: 'Taster, Schlauch und Sauger' },
            { id: 'heber', name: 'Heber und Ablage', text: 'das oberste Brett immer gleich hoch' },
          ],
        },
      ],
      masse: o => (([, , w, d, h]) => ({ w, d, h }))(FZELLE.TEILE[armTeil(o)]),
      frei: o => (([, , w, d]) => ({ flaechen: vorn(w, d), op: [0, d / 2 + 0.4], lang: 0.6 }))(FZELLE.TEILE[armTeil(o)]), // prettier-ignore
      technik: o =>
        tech(
          Object.assign(
            {
              dock: { kw: 0.1, volt: 230, kg: 64, db: 55, preis: [460, 1100] },
              halter: { kw: 0.8, volt: 230, kg: 46, db: 72, preis: [1650, 4050] },
              heber: { kw: 0.1, volt: 230, kg: 38, preis: [390, 850] },
            }[armTeil(o)],
            { quelle: `Angenommen aus Profilen, Rollen, Spindel, Saugern und einer kleinen Schleifspindel, ${TAG}` }
          )
        ),
      netze: o => ruhe('armplatz' + armTeil(o), () => ruht(FZELLE.teil(armTeil(o)))),
      cols: o =>
        ({
          dock: [[-0.26, 0.39, -0.38, 0.38, 0, 0.9], [-0.47, -0.4, 0.3, 0.4, 0, 1.04]],
          halter: [[-0.2, 0.08, -0.2, 0.06, 0, 1.6], [0.04, 0.38, -0.2, 0.2, 0, 0.52]],
          heber: [[-0.33, 0.33, -0.65, -0.12, 0, 1.0], [-0.12, 0.16, -0.01, 0.65, 0, 0.78]],
        })[armTeil(o)], // prettier-ignore
      auf: kurz(
        0.3,
        'Grundplatte und Rahmen',
        'Tisch, Halter, Heber',
        'Alles steht so weit vom Arm, wie er reicht, und immer an derselben Stelle. Darauf verlässt er sich: Er sieht nichts, er kennt nur Orte.',
        'Der Tisch fährt auf Rollen heran und rastet in zwei Bolzen ein. Am Halter hängt der Kopf, den der Arm gerade nicht trägt.',
        {
          w1: 'Vom Fuß des Arms aus messen und anzeichnen. Platte, Halter und Heber ausrichten und im Boden verschrauben.',
          a1: 'Der Arm erreicht jede Stelle, ohne sich ganz zu strecken.',
          f1: 'Nach Augenmaß stellen. Der Arm greift dann daneben.',
          w2: 'Tisch einrasten, Sauger und Pumpe anschließen, Köpfe in die Gabeln hängen, Schlauch über den Galgen führen.',
          a2: 'Ausrasten und wieder einrasten: Der Tisch steht auf einen halben Millimeter gleich.',
          f2: 'Den Schlauch zu kurz lassen. Er zieht am Kopf.',
          t3: 'Kopf wechseln, einmal leer fahren',
          w3: 'Den Hebel öffnen, den Kopf in die Gabel hängen, den anderen ansetzen, Hebel zu. Dann jeden Weg langsam und ohne Brett.',
          a3: 'Rüttel am Kopf: Nichts hat Spiel.',
          f3: 'Mit offenem Hebel losfahren.',
          m3: 60,
          s3: 'Das gelbe Feld auf dem Boden gehört dem Arm. Wer hineingeht, drückt vorher den roten Taster.',
        }
      ),
    }
  );
  // a table beside it for what comes and what is done
  const rollt = o => !!o && o.rollen === 'ja', // on castors, as the arm has it docked: then no table beside it
    ablage = o => !!o && o.ablage === 'ja' && !rollt(o),
    ROLLEN = [
      {
        k: 'rollen',
        name: 'Steht',
        def: 'nein',
        opt: [
          { id: 'nein', name: 'fest' },
          { id: 'ja', name: 'auf Rollen', text: 'zum Andocken am Greifarm' },
        ],
      },
    ],
    ABLAGE = [
      {
        k: 'ablage',
        name: 'Tisch daneben',
        def: 'nein',
        opt: [
          { id: 'nein', name: 'ohne' },
          { id: 'ja', name: 'mit Tisch', text: 'für Bretter vorher und nachher' },
        ],
      },
    ],
    tischMit = (o, L) => {
      const N = FNETZ.neu();
      N.teil('fest');
      FMPLATZ.tisch(N, o);
      FMPLATZ.bretter(N, L);
      return N.fertig();
    };
  mach(
    'fert-tauchbad',
    'Tauchbad für Öl',
    'oel',
    'Zwei Bretter auf einmal ins Öl, daneben tropfen sie ab, und das Öl läuft zurück. Deckel zu, wenn niemand taucht.',
    {
      wahl: [...ABLAGE, ...ROLLEN],
      // (V42: with the little table beside it, as the scene has it – bath and table round one middle)
      masse: o => (rollt(o) ? { w: 0.7, d: 0.54, h: 0.95 } : { w: ablage(o) ? 2.24 : 1.28, d: 0.6, h: 1.25 }),
      frei: o => ({ flaechen: vorn(rollt(o) ? 0.7 : ablage(o) ? 2.24 : 1.28, 0.6), op: [0, 0.8], ein: [rollt(o) ? 0 : 0.4, 0.3], aus: [rollt(o) ? 0 : -0.4, 0.3], lang: 0.6 }), // prettier-ignore
      technik: o => tech(rollt(o) ? { kg: 38, preis: [260, 700] } : ablage(o) ? { kg: 68, preis: [320, 840] } : { kg: 45, preis: [280, 750] }), // prettier-ignore
      netze: o =>
        ruhe('tauchbad' + ablage(o) + rollt(o), () =>
          rollt(o)
            ? ruht(FZELLE.bad().ruht.map(([N, k, x = 0, y = 0, z = 0, a = 0]) => [N, k, x, y - FZELLE.BY, z, a]))
            : ablage(o)
              ? lege([
                  [FZELLE.tauchbad(), 'fest', [0.48, 0.005, 0]],
                  [tischMit({ w: 0.8, d: 0.6, h: 0.9 }, [[0, 0.07, 0.9]]), 'fest', [-0.72, 0, 0]],
                ])
              : lege([[FZELLE.tauchbad(), 'fest', [0, 0.005, 0]]])
        ),
      cols: o => (rollt(o) ? [[-0.33, 0.34, -0.25, 0.25, 0, 0.92]] : ablage(o) ? [[-0.15, 1.11, -0.26, 0.26, 0, 0.92], [-1.12, -0.32, -0.3, 0.3, 0, 0.92]] : [[-0.63, 0.63, -0.26, 0.26, 0, 0.92]]), // prettier-ignore
      auf: kurz(
        0.5,
        'Gestell und Wanne unten',
        'Bad, Korb und Deckel',
        'Ein Gestell aus Stahlrohr, darin eine flache Wanne: Was daneben tropft, bleibt drin und läuft nicht in den Boden.',
        'Die tiefe Wanne aus Edelstahl fasst zwei Bretter im Korb, in der flachen tropfen sie ab. Der Deckel hält Staub und Luft vom Öl fern.',
        {
          w1: 'Das Gestell an seinen Platz stellen, ein wenig zum Ablauf hin geneigt, und die Auffangwanne einlegen.',
          a1: 'Keine Heizung und keine offene Flamme in der Nähe.',
          f1: 'Auf Holzboden stellen, ohne Wanne darunter.',
          w2: 'Beide Wannen einhängen und den Deckel an seine Scharniere schrauben.',
          a2: 'Der Hahn schließt dicht. Erst mit Wasser prüfen, dann trocknen.',
          f2: 'Mehr Öl einfüllen, als man in zwei Monaten braucht. Es wird zäh.',
          t3: 'Öl einfüllen, Tücher sichern',
          w3: 'Öl einfüllen, bis zwei Bretter ganz darin stehen. Die Blechdose mit Deckel für ölige Tücher danebenstellen.',
          a3: 'Auf der Dose steht, was hineingehört.',
          f3: 'Ölige Tücher zusammengeknüllt liegen lassen.',
          z3: ['Trichter'],
          s3: 'Tücher mit Leinöl können sich selbst entzünden: ausbreiten oder in die geschlossene Blechdose.',
        }
      ),
    }
  );
  // V28 (Falko, 23.12.2026, 22:08): „Das Räuchern, das machen wir mit Ammoniaklösung bzw. Salmiakgeist in einer Box.“
  const kisteN = o => (o && o.gross === 'ja' ? 24 : 12);
  mach(
    'fert-raeucherkiste',
    'Räucherkiste',
    'oel',
    'Fertig geschliffene Eichenbretter stehen über Nacht darin, unten eine Schale Salmiakgeist: Sie werden dunkelbraun, tief ins Holz hinein.',
    {
      wahl: [
        {
          k: 'gross',
          name: 'Platz für',
          def: 'nein',
          opt: [
            { id: 'nein', name: '12 Bretter' },
            { id: 'ja', name: '24 Bretter', text: 'mit Einschub' },
          ],
        },
      ],
      masse: o => ({ w: r2(FMBLOCK.KISTE(kisteN(o)).w + 0.06), d: 0.7, h: 0.75 }),
      frei: o => {
        const w = FMBLOCK.KISTE(kisteN(o)).w;
        return kisteN(o) > 12
          ? { flaechen: [...vorn(w, 0.7), f('aus', w / 2, w / 2 + 2.6, -0.32, 0.32)], op: [0, 0.8], ein: [w / 2, 0], aus: [w / 2, 0], lang: 0.6 } // prettier-ignore
          : { flaechen: vorn(w, 0.7), op: [0, 0.8], ein: [0, 0.3], aus: [0, 0.3], lang: 0.6 };
      },
      technik: o => tech({ kg: kisteN(o) > 12 ? 48 : 28, preis: kisteN(o) > 12 ? [120, 240] : [60, 130] }),
      netze: o =>
        ruhe('kiste' + kisteN(o), () => {
          const n = kisteN(o),
            K = FMBLOCK.KISTE(n);
          // V42: the big one is another box: its insert comes in at the end, on wheels (as in the scene, gg/gg_fs_oel.js)
          if (n > 12) {
            const [leer, L, Q] = FMPLATZ.grosseKiste(),
              { GO } = FMPLATZ.GROSS;
            return lege([
              [leer, 'fest'],
              [leer, 'front'],
              [L, 'klappe', [0, K.d / 2, GO + 0.12]],
              [L, 'deckel', [0, -K.d / 2 - 0.008, K.z0 + K.h]],
              [Q, 'fest'],
              ...[-0.245, 0.245].map(x => [Q, 'knopf', [x, K.d / 2, 0.152]]),
              [Q, 'tuer', [K.w / 2, -K.d / 2 + K.wand + 0.002, GO + 0.001]],
              ...[0.2, 0.48].map(z => [Q, 'hebel', [K.w / 2, K.d / 2, GO + z]]),
            ]);
          }
          const N = FMBLOCK.kiste({ n });
          return lege([
            [N, 'fest'],
            [N, 'front'],
            [N, 'klappe', [0, K.d / 2, K.z0 + K.wand + 0.12]],
            [N, 'deckel', [0, -K.d / 2 - 0.008, K.z0 + K.h]],
          ]);
        }),
      cols: o => [[-FMBLOCK.KISTE(kisteN(o)).w / 2, FMBLOCK.KISTE(kisteN(o)).w / 2, -0.33, 0.33, 0, 0.74]],
      auf: kurz(
        0.3,
        'Kasten',
        'Deckel und Klappe',
        'Ein Kasten aus Sperrholz, innen geleimt, damit kein Gas hinausgeht. Ein Rost hält die Bretter auf der Kante, mit Abstand.',
        'Der Deckel liegt auf einer Gummidichtung. Unten vorn ist eine Klappe, durch sie schiebt man die Schale erst hinein, wenn der Deckel zu ist.',
        {
          w1: 'Den Kasten aus Sperrholz leimen und schrauben, den Rost einhängen.',
          a1: 'Gegen das Licht halten: Durch keine Fuge darf es hell scheinen.',
          f1: 'Beschläge aus Messing oder Kupfer nehmen. Ammoniak frisst sie an.',
          w2: 'Dichtung ringsum kleben, Deckel mit Scharnieren und zwei Spannverschlüssen anbringen, Klappe einsetzen.',
          a2: 'Der Deckel drückt die Dichtung überall ein wenig zusammen.',
          f2: 'Die Kiste ins Haus stellen.',
          t3: 'Draußen aufstellen, räuchern',
          w3: 'Bretter auf die Kante stellen, Deckel zu, dann die Schale mit Salmiakgeist durch die Klappe schieben. Am nächsten Tag öffnen und zurücktreten.',
          a3: 'Atemschutz mit Filter K, dichte Brille, Handschuhe. Der Wind trägt das Gas weg von Haus und Nachbarn.',
          f3: 'Hineingreifen, bevor das Gas abgezogen ist.',
          m3: 30,
          s3: 'Salmiakgeist und seine Dämpfe verätzen Augen und Lunge. Nur draußen, nie allein, Kinder und Tiere fern.',
        }
      ),
    }
  );
  mach(
    'fert-wagen',
    'Trockenwagen',
    'trocken',
    'Vierzig Bretter stehen auf der Kante zwischen Holzstiften, Luft kommt an beide Seiten. Er rollt von der Presse zur Fräse und vom Öl in die Ecke.',
    {
      masse: () => ({ w: 1.36, d: 0.66, h: 1.87 }),
      frei: () => ({ flaechen: vorn(1.24, 0.66, 0.8), op: [0, 0.8], ein: [0, 0.2], aus: [0, 0.2], lang: 0.6 }),
      technik: () => Object.assign(tech({ kg: 38, preis: [160, 420] }), { plaetze: 40 }),
      netze: () => ruhe('wagen', () => lege([[FZELLE.wagen({}), 'fest', [-0.03, 0, 0]]])),
      cols: [[-0.65, 0.6, -0.32, 0.32, 0, 1.87]],
      auf: kurz(
        0.13,
        'Rollen und Bodenrahmen',
        'Rahmen, Leisten und Stifte',
        'Vier Lenkrollen, zwei davon mit Bremse, tragen den Rahmen. Beladen wiegt der Wagen mit vierzig Brettern gut 160 Kilo.',
        'Fünf Böden aus zwei Buchenleisten mit Stiften. Die Bretter berühren das Holz nur an zwei schmalen Stellen, so trocknet das Öl überall.',
        {
          t1: 'Rollen anschrauben',
          w1: 'Den Bodenrahmen umdrehen und die vier Rollen anschrauben, die mit Bremse an die Griffseite.',
          a1: 'Alle vier Rollen berühren den Boden.',
          f1: 'Kleine harte Rollen nehmen. Sie bleiben an jedem Span stehen.',
          w2: 'Ständer, Querrohre und Leisten verschrauben, dann die Stifte alle 14 Zentimeter einleimen.',
          a2: 'Ein Brett steht zwischen zwei Stiften, ohne zu kippen.',
          f2: 'Die Stifte zu eng setzen. Dann kommt keine Luft dazwischen.',
          t3: 'Probe schieben',
          w3: 'Den Wagen von unten nach oben beladen und einmal um die Ecke schieben.',
          a3: 'Er läuft geradeaus und bleibt mit der Bremse stehen.',
          f3: 'Oben zuerst beladen. Er kippt.',
        }
      ),
    }
  );
  const breit = o => String(o.breit) === 'ja' && !rollt(o);
  mach(
    'fert-laser',
    'Laser zum Gravieren',
    'regal',
    'Brennt Zeichen oder Namen ins Brett. Unter einem Deckel aus getönter Scheibe, der Rauch geht durch einen Filter.',
    {
      wahl: [
        {
          k: 'breit',
          name: 'Platz für',
          def: 'nein',
          opt: [
            { id: 'nein', name: 'ein Brett' },
            { id: 'ja', name: 'vier Bretter', text: 'mit Anschlag, alle in einem Gang' },
          ],
        },
        ...ABLAGE,
        ...ROLLEN,
      ],
      masse: o =>
        breit(o)
          ? { w: ablage(o) ? 2.43 : 1.26, d: 1.02, h: 1.4 }
          : { w: ablage(o) ? 1.99 : 0.82, d: 0.8, h: rollt(o) ? 1.07 : 1.3 },
      frei: o => ({ flaechen: vorn(breit(o) ? 1.24 : 0.8, breit(o) ? 1.02 : 0.8).map(q => (ablage(o) ? f('person', q.r[0] - 0.585, q.r[1] + 0.585, q.r[2], q.r[3]) : q)), op: [ablage(o) ? -0.585 : 0, 0.8], lang: 0.6 }), // prettier-ignore
      technik: o => {
        const m = ablage(o) ? 1 : 0;
        return tech(
          breit(o)
            ? { kw: 0.2, volt: 230, db: 55, kg: 62 + 26 * m, preis: [1900 + 40 * m, 4200 + 90 * m] }
            : { kw: 0.15, volt: 230, db: 55, kg: (rollt(o) ? 42 : 34) + 26 * m, preis: [(rollt(o) ? 790 : 700) + 40 * m, (rollt(o) ? 1900 : 1700) + 90 * m] } // prettier-ignore
        );
      },
      netze: o =>
        ruhe('laser' + breit(o) + ablage(o) + rollt(o), () => {
          if (rollt(o)) return ruht(FZELLE.laserwagen().ruht, 90);
          const L = [[FZELLE.laser({ breit: breit(o) }), 'fest', [ablage(o) ? -0.585 : 0, 0.057, 0]]];
          if (ablage(o))
            L.push([
              tischMit({ w: 1.1, d: 0.62, h: 0.8 }, [[-0.275, 0.08, 0.8], [-0.278, 0.083, 0.83], [0.275, 0.08, 0.8]]), // prettier-ignore
              'fest',
              breit(o) ? [0.655, 0.187, 0] : [0.435, 0.077, 0],
            ]);
          return lege(L);
        }),
      cols: o => {
        const m = ablage(o) ? 0.585 : 0,
          [w, d] = breit(o) ? [0.63, 0.51] : [0.41, 0.4],
          t = breit(o) ? [0.105, 1.205, -0.123, 0.497] : [-0.115, 0.985, -0.233, 0.387];
        return [[-w - m, w - m, -d, d, 0, 1.3], ...(m ? [[...t, 0, 0.83]] : [])];
      },
      auf: kurz(
        0.755,
        'Tisch und Filter',
        'Laser und Deckel',
        'Ein fester Tisch, darunter der Filter für den Rauch. Verbranntes Eichenholz riecht und reizt, ohne Filter geht es nur mit einem Rohr ins Freie.',
        'Das Gehäuse mit dem Laser kommt auf den Tisch, der Schlauch an den Filter. Der Deckel aus getönter Scheibe schützt die Augen und schaltet beim Öffnen ab.',
        {
          t1: 'Tisch aufstellen',
          w1: 'Den Tisch hinstellen, ausrichten und den Filter auf den unteren Boden schieben.',
          a1: 'Der Tisch wackelt nicht.',
          f1: 'Den Filter zustellen. Er braucht Luft an der Seite.',
          w2: 'Das Gehäuse aufsetzen, den Schlauch mit einer Schelle an den Filter schließen und den Anschlag für die Bretter einschrauben.',
          a2: 'Der Deckel geht ganz auf, ohne an die Wand zu stoßen.',
          f2: 'Den Schlauch knicken.',
          t3: 'Schärfe einstellen, Probe brennen',
          w3: 'Auf einem Reststück dieselbe Linie mit fünf Geschwindigkeiten brennen und die beste aufschreiben.',
          a3: 'Die Linie ist braun, nicht schwarz, und hat keinen Rauchrand.',
          f3: 'Auf geöltem Holz einstellen und dann rohes gravieren.',
          s3: 'Nie ohne Aufsicht laufen lassen. Deckel zu, Löschdecke griffbereit, Rauchmelder darüber.',
        }
      ),
    }
  );
  mach(
    'fert-leimstation',
    'Leimstation mit warmer Presse',
    'leim',
    'Zukunft: Eine Walze gibt jeder Leiste gleich viel Leim, eine warme Presse macht aus drei Stunden Druck eine halbe. Für kleine Werkstätten gibt es das noch nicht fertig zu kaufen.',
    {
      masse: () => ({ w: 2.24, d: 0.84, h: 1.8 }),
      frei: () => ({ flaechen: vorn(2.2, 0.84), op: [0.5, 0.8], ein: [0.9, 0.3], aus: [-0.6, 0.3], lang: 0.6 }),
      technik: () =>
        Object.assign(tech({ kw: 3.5, volt: 400, db: 68, kg: 420, preis: [15000, 40000] }), { bretter: 4 }),
      netze: () => ruhe('leimstation', () => lege([[FZELLE.leimstation(), 'fest']])),
      auf: kurz(
        0.8,
        'Gestell',
        'Walze und Presse',
        'Ein schweres Gestell aus Stahl trägt Walze und Presse. Es steht auf acht Füßen und wird im Boden verankert.',
        'Links läuft die Leiste durch die Walze, rechts schließen sich zwei warme Platten über dem Brett. Ein Fühler hält sie bei sechzig Grad.',
        {
          w1: 'Das Gestell an seinen Platz fahren, ausrichten und verankern.',
          a1: 'Längs und quer in der Waage.',
          f1: 'Zu nah an die Wand stellen. Hinter die Walze muss man zum Putzen.',
          w2: 'Walze, Leimwanne und Presse aufsetzen und verschrauben, dann die Leitungen anschließen lassen.',
          a2: 'Die Platten stehen auf einen Zehntelmillimeter gleich weit auseinander.',
          f2: 'Leim über Nacht in der Walze lassen.',
          t3: 'Probe pressen',
          w3: 'Ein Probebrett pressen, abkühlen lassen und in einer Fuge brechen.',
          a3: 'Das Holz bricht, nicht die Fuge.',
          f3: 'Zu warm pressen. Stirnholz reißt.',
          s3: 'Zweihandschaltung: Die Presse schließt nur, wenn beide Hände draußen sind.',
        }
      ),
    }
  );
  const band = o => !!o && o.band === 'ja';
  mach(
    'fert-kamera',
    'Prüfplatz mit Kamera',
    'regal',
    'Zukunft: Streiflicht von beiden Seiten, eine Kamera von oben. Sie zeigt Risse, offene Fugen und Schleifkringel; ob das Brett gut ist, entscheidet ein Mensch.',
    {
      wahl: [
        {
          k: 'band',
          name: 'Zuführung',
          def: 'nein',
          opt: [
            { id: 'nein', name: 'von Hand' },
            { id: 'ja', name: 'Förderband', text: 'vier Meter, schiebt schlechte zur Seite' },
          ],
        },
      ],
      masse: o => (band(o) ? FMPLATZ.masse('band') : { w: 0.96, d: 0.62, h: 1.52 }),
      frei: o =>
        band(o)
          ? { flaechen: [f('person', -1.3, 0.8, 0.815, 1.65)], op: [-0.8, 1.2], lang: 0.6 }
          : { flaechen: vorn(0.96, 0.62), op: [0, 0.8], lang: 0.6 },
      technik: o =>
        tech(
          band(o)
            ? { kw: 0.3, volt: 230, kg: 96, preis: [1700, 5300] }
            : { kw: 0.1, volt: 230, kg: 32, preis: [1200, 3800] }
        ),
      netze: o =>
        ruhe('kamera' + band(o), () => {
          if (!band(o)) return lege([[FZELLE.kamera(), 'fest']]);
          const N = FNETZ.neu(),
            [x, y] = FMPLATZ.mitte('band');
          FMPLATZ.band(N);
          FMPLATZ.bretter(N, [
            [-0.62, 0.44, FMPLATZ.BAND.z],
            [0.9, 0, FMPLATZ.BAND.z],
          ]);
          return lege([
            [FZELLE.kamera(), 'fest', [-x, -y, 0]],
            [N.fertig(), 'fest', [-x, -y, 0]],
          ]);
        }),
      cols: o => (band(o) ? [[-1.98, 1.98, -0.05, 0.46, 0, 0.92], [-0.48, 0.48, -0.1, 0.51, 0, 1.52], [-1.17, -0.43, 0.48, 0.815, 0, 0.8]] : [[-0.48, 0.48, -0.31, 0.31, 0, 1.52]]), // prettier-ignore
      auf: kurz(
        0.7,
        'Rahmen unten',
        'Tisch, Licht und Kamera',
        'Ein Rahmen aus Profilen, damit Kamera und Tisch immer gleich zueinander stehen. Wackelt er, sieht die Kamera Fehler, die keine sind.',
        'Zwei Lichtleisten leuchten flach über das Brett, die Kamera schaut senkrecht darauf. Flaches Licht zeigt jeden Kratzer.',
        {
          w1: 'Den Rahmen hinstellen, ausrichten und die Füße festdrehen.',
          a1: 'Kein Fenster dahinter, das blendet.',
          f1: 'Neben die Schleifmaschine stellen. Staub liegt dann auf der Linse.',
          w2: 'Auflage, Lichtleisten und Kamera anschrauben, das Kabel zum Bildschirm führen.',
          a2: 'Das ganze Brett ist im Bild, ohne dunkle Ecke.',
          f2: 'Das Licht von oben kommen lassen. Dann sieht man nichts.',
          t3: 'Zeigen, was gut ist',
          w3: 'Zwanzig gute und zwanzig schlechte Bretter auflegen und jedes Mal sagen, was es ist.',
          a3: 'Sie findet alle schlechten. Ein paar gute zu viel sind in Ordnung.',
          f3: 'Ihr blind glauben.',
        }
      ),
    }
  );
  // V34 (Falko, 24.12.2026, 16:29: „Strom nutzen wir eben vom Aggregat … vom Benzingenerator“): the numbers are those of such a machine on its shop page, the price is what his cost
  mach(
    'fert-aggregat',
    'Stromerzeuger',
    'neben',
    'Benzin, 5,8 Kilowatt an 230 Volt, 25-Liter-Tank, zwei Räder. Er treibt eine große Maschine nach der anderen. Immer draußen: Die Abgase sind giftig.',
    {
      masse: () => ({ w: 0.78, d: 0.66, h: 0.58 }),
      frei: () => ({ flaechen: vorn(0.9, 0.64), op: [0, 0.8] }),
      technik: () =>
        tech({
          gibt: 5.8,
          volt: 230,
          db: 84,
          kg: 80,
          preis: [650, 730],
          quelle:
            'Leistung, Tank und Preis von der Shopseite eines Händlers, Gewicht und Lautstärke angenommen, 24.12.2026',
          ann: ['db', 'kg'],
        }),
      netze: () => ruhe('aggregat', () => { const N = FMSTROM.aggregat({ grob: true }); return lege([[N, 'aggregat'], [N, 'zug']]); }), // prettier-ignore
      cols: [[-0.38, 0.39, -0.32, 0.32, 0, 0.57]],
      auf: kurz(
        0.38,
        'Rahmen mit Motor',
        'Tank',
        'Ein Rahmen aus Stahlrohr auf zwei Rädern trägt Motor und Generator auf Gummi. Er steht auf festem, ebenem Boden.',
        'Der Tank fasst 25 Liter, das reicht bei halber Last etwa zwei Arbeitstage.',
        {
          w1: 'Räder, Füße und Griffe anschrauben, dann an seinen Platz draußen rollen.',
          a1: 'Er steht eben, mindestens drei Meter vom nächsten Fenster und zwei Meter von allem, was brennt.',
          f1: 'Ihn unter ein geschlossenes Dach stellen. Das Abgas ist geruchlos und tödlich.',
          w2: 'Motoröl einfüllen, dann Benzin, und die Starterbatterie anklemmen.',
          a2: 'Der Peilstab zeigt voll. Ohne Öl springt er nicht an.',
          f2: 'Bei laufendem oder heißem Motor tanken.',
          t3: 'Probelauf, Kabel auslegen',
          w3: 'Zwei Minuten ohne Last laufen lassen, dann eine Maschine nach der anderen einschalten. Die Kabeltrommel ganz abwickeln.',
          a3: 'Der Zeiger bleibt bei 230 Volt, auch wenn die Säge anläuft.',
          f3: 'Säge und Trommelschleifer gleichzeitig einschalten.',
          m3: 20,
          s3: 'Nie drinnen und nie unter einem geschlossenen Dach laufen lassen. Vor dem Tanken abstellen und abkühlen lassen.',
        }
      ),
    }
  );
  // ---------------------------------------------------------------- V42: what else stands at the places of the workshop ----------------------------------------------------------------
  // Falko, 25.12.2026: „Auch diese ganzen Trockenschränke und Wässerschränke und so weiter müssen ja irgendwo stehen … Das hilft mir nicht für die spätere Planung.“ The nets are those
  // of the scenes (fert/fert_mod_platz.js, fert_mod_handwerk.js, fert_mod_block.js, fert_wagen.js), in the frame of their scene; the middle of the ground they take is the zero of the thing
  const { TISCH: WT } = FMWERK,
    am = (k, S) => {
      const [x, y] = FMPLATZ.mitte(k);
      return lege(S.map(([n, t, p = [0, 0, 0], ...r]) => [n, t, [p[0] - x, p[1] - y, p[2]], ...r]));
    },
    // rectangles of the scene in the frame of the thing: the floor it needs, what one cannot walk through
    rahmen = (k, L) => L.map(([art, x0, x1, y0, y1]) => { const [x, y] = FMPLATZ.mitte(k); return f(art, x0 - x, x1 - x, y0 - y, y1 - y); }), // prettier-ignore
    fest = (k, L) => L.map(([x0, x1, y0, y1, z0, z1]) => { const [x, y] = FMPLATZ.mitte(k); return [x0 - x, x1 - x, y0 - y, y1 - y, z0, z1]; }), // prettier-ignore
    vor = (k, x, y) => { const [a, b] = FMPLATZ.mitte(k); return [r2(x - a), r2(y - b)]; }, // prettier-ignore
    male = fn => {
      const N = FNETZ.neu();
      N.teil('fest');
      fn(N);
      return N.fertig();
    },
    // boards on their long edge between the pins of the trolley
    imWagen = N => {
      N.stoff('matt');
      for (let k = 0; k < 5; k++)
        for (let i = 0; i < 8; i++)
          if ((k * 5 + i * 3) % 11 !== 4 && (k * 3 + i) % 5 !== 2) {
            const x = -0.49 + i * 0.14,
              z = 0.163 + k * 0.345;
            N.quader(x - 0.015, x + 0.015, -0.199, 0.199, z, z + 0.25, (i + k) % 3 ? '#94633a' : '#85552c', { f: 0.002 }); // prettier-ignore
          }
    },
    // a glue-up: panels on each other, their edges a little lighter or darker
    platten = (N, l, w, z0, n, d = 0.018) => {
      N.stoff('matt');
      for (let i = 0; i < n; i++)
        N.quader(-l / 2, l / 2, -w / 2, w / 2, z0 + i * d, z0 + (i + 1) * d - 0.0006, i % 2 ? '#b98d58' : '#a97c49', { f: 0 }); // prettier-ignore
    },
    // the vacuum behind a table and its hose; its mouth is where the scenes have it (gg/gg_fs_tisch.js)
    MUND = [0.5, -0.618, 0.34],
    AUG = 'Angenommen für Selbstbau, 25.12.2026';
  mach(
    'fert-schleifbank',
    'Schleifbank mit Sauger',
    'schleif',
    'Ein fester Tisch mit rutschfester Matte. Hier wird von Hand gefräst, geschliffen und nachgeschliffen. Der Sauger steht dahinter und hängt am Schleifer.',
    {
      masse: () => FMPLATZ.masse('schleifbank'),
      frei: () => ({ flaechen: rahmen('schleifbank', [['person', -0.62, 0.46, 0.33, 1.25]]), op: vor('schleifbank', 0, 0.75), ein: vor('schleifbank', -0.4, 0), aus: vor('schleifbank', 0.4, 0), lang: 0.6 }), // prettier-ignore
      technik: () => tech({ kw: 1.4, volt: 230, db: 80, kg: 52, preis: [180, 520], quelle: AUG }),
      netze: () =>
        ruhe('schleifbank', () => {
          const T = FMWERK.tisch(),
            z = WT.h + WT.matte;
          return am('schleifbank', [
            [T, 'tisch'],
            [T, 'matte'],
            [T, 'sauger'],
            [FNETZ.grob(() => FMWERK.schleifer()), 'schleifer', [0.2, 0.05, z]],
            [male(N => FMPLATZ.schlauch(N, [[0.2, -0.16, z + 0.047], [0.2, -0.27, z + 0.06], [0.27, -0.38, z + 0.03], [0.38, -0.45, 0.72], [0.49, -0.5, 0.52], [0.5, -0.545, 0.413], MUND])), 'fest'], // prettier-ignore
          ]);
        }),
      cols: fest('schleifbank', [
        [-0.55, 0.55, -0.33, 0.33, 0, 0.9],
        [0.33, 0.71, -1.06, -0.63, 0, 0.42],
      ]),
      auf: kurz(
        0.856,
        'Gestell und Sauger',
        'Platte, Matte, Schleifer',
        'Ein schweres Gestell aus Kantholz, damit nichts zittert. Der Sauger steht hinter dem Tisch, sein Schlauch kommt von oben ans Werkzeug.',
        'Die Platte liegt auf Hüfthöhe. Auf der Matte bleibt das Brett ohne Zwingen liegen.',
        {
          w1: 'Das Gestell verschrauben und hinstellen, wo Licht von der Seite kommt. Den Sauger dahinter stellen.',
          a1: 'Der Tisch wackelt nicht, wenn man sich darauf stützt.',
          f1: 'Zu niedrig bauen. Nach zehn Brettern merkt man es im Rücken.',
          w2: 'Die Platte aufschrauben, die Matte zuschneiden und auflegen, den Schlauch anstecken.',
          a2: 'Der Schlauch reicht bis in jede Ecke des Bretts.',
          f2: 'Die Matte festkleben. Sie muss man ausklopfen können.',
          t3: 'Probe schleifen',
          w3: 'Ein Reststück schleifen und mit der Lampe flach darüber leuchten.',
          a3: 'Kein Staub bleibt liegen, das Brett rutscht nicht.',
          f3: 'Ohne Absaugung schleifen.',
          s3: 'Eichenstaub schadet der Lunge: Sauger an, Maske auf, im Freien oder bei offenem Tor.',
        }
      ),
    }
  );
  const trocknen = o => (['regal', 'ohne'].includes(o.mit) ? o.mit : 'spitzen'),
    OELRAUM = { w: 1.15, d: 0.6, h: 1.75 }, // the rack of the scenes
    rack = S => MODMOEBEL.trockenregal(S, { boeden: 12 }, OELRAUM);
  mach(
    'fert-oeltisch',
    'Öltisch',
    'oel',
    'Hier wird geölt: Tisch, Wanne und Rolle. Daneben trocknen die Bretter auf Leisten mit Spitzen oder im Regal, Luft kommt an beide Seiten.',
    {
      wahl: [
        {
          k: 'mit',
          name: 'Zum Trocknen',
          def: 'spitzen',
          opt: [
            { id: 'spitzen', name: 'Gestell mit Spitzen', text: '8 Bretter, selbst gebaut' },
            { id: 'regal', name: 'Trockenregal', text: '24 Bretter, auf Rollen' },
            { id: 'ohne', name: 'nichts', text: 'nur der Tisch' },
          ],
        },
      ],
      masse: o => FMPLATZ.masse('oeltisch:' + trocknen(o)),
      frei: o => {
        const k = 'oeltisch:' + trocknen(o),
          x1 = { spitzen: 1.78, regal: 1.8, ohne: 0.8 }[trocknen(o)];
        return { flaechen: rahmen(k, [['person', trocknen(o) === 'regal' ? -1 : -0.8, x1, 0.36, 1.2]]), op: vor(k, 0, 0.75), ein: vor(k, 0.6, 0.1), aus: vor(k, x1 - 0.4, 0.2), lang: 0.6 }; // prettier-ignore
      },
      technik: o =>
        Object.assign(
          tech({
            kg: { spitzen: 58, regal: 86, ohne: 46 }[trocknen(o)],
            preis: { spitzen: [110, 240], regal: [200, 520], ohne: [60, 160] }[trocknen(o)],
            quelle: AUG,
          }),
          { plaetze: { spitzen: 8, regal: 24, ohne: 0 }[trocknen(o)] }
        ),
      netze: o =>
        ruhe('oeltisch' + trocknen(o), () => {
          const art = trocknen(o),
            W = FMPLATZ.walze(),
            [w, x, a] = art === 'regal' ? [1.55, -0.375, -0.85] : [1.9, 0, -0.6]; // (a: the tray)
          return am('oeltisch:' + art, [
            [
              male(N => {
                FMPLATZ.tisch(N, { w, d: 0.72 }, x, 0);
                FMPLATZ.bretter(N, [[-0.02, 0.06, 0.95]]);
                if (art !== 'spitzen') return;
                FMPLATZ.gestell(N, 0.398, 1.5, 0.1);
                FMPLATZ.bretter(N, FMPLATZ.STOCK.filter((_, i) => i !== 2 && i < 7).map(z => [1.5, 0.1, z])); // prettier-ignore
              }),
              'fest',
            ],
            [FMWERK.spitzen(0.398), 'spitzen', [-0.02, 0.06, 0.95]],
            [FMPLATZ.wanne(), 'w', [a, 0.02, 0.9]],
            [W, 'rolle', [a, -0.06, 0.9 + 0.02 + FMPLATZ.RR]],
            [W, 'griff', [a, -0.06, 0.9 + 0.02 + FMPLATZ.RR]],
            [FMBLOCK.dose(), 'dose', [a + 0.02, -0.25, 0.9]],
          ]);
        }),
      moebel: o => (trocknen(o) === 'regal' ? [[rack, ...vor('oeltisch:regal', 1.2, 0)]] : []),
      cols: o => fest('oeltisch:' + trocknen(o), [trocknen(o) === 'regal' ? [-1.15, 0.4, -0.36, 0.36, 0, 0.95] : [-0.95, 0.95, -0.36, 0.36, 0, 0.95], ...{ spitzen: [[1.24, 1.76, -0.12, 0.32, 0, 1.46]], regal: [[0.62, 1.78, -0.3, 0.3, 0, 1.75]], ohne: [] }[trocknen(o)]]), // prettier-ignore
      auf: kurz(
        0.862,
        'Gestelle',
        'Platte, Wanne und Rolle',
        'Ein Tisch auf vier Beinen, daneben das Gestell zum Trocknen. Beide stehen weg von Säge und Schleifer: Staub klebt im frischen Öl.',
        'Auf der Platte liegen Leisten mit Spitzen, die das Brett kaum berühren. So kann man es gleich umdrehen und die andere Seite ölen.',
        {
          w1: 'Tisch und Trockengestell nebeneinander aufstellen, einen Schritt Platz davor.',
          a1: 'Das Gestell steht im Schatten und trocken.',
          f1: 'Neben die Schleifbank stellen.',
          w2: 'Leisten, Wanne und Rolle auf die Platte legen, die Dose mit Deckel für ölige Tücher daneben.',
          a2: 'Vom Tisch zum Gestell ist es ein Handgriff, kein Weg.',
          f2: 'Bretter flach aufeinander trocknen lassen. Sie kleben und werden fleckig.',
          t3: 'Ein Brett ölen',
          w3: 'Dünn auftragen, nach einer Viertelstunde abwischen, auf die Spitzen legen.',
          a3: 'Am nächsten Tag ist die Fläche matt und trocken.',
          f3: 'Ölige Tücher zusammengeknüllt liegen lassen.',
          z3: ['Tuch', 'Rolle'],
          s3: 'Tücher mit Leinöl können sich selbst entzünden: ausbreiten oder in die geschlossene Blechdose.',
        }
      ),
    }
  );
  const haube = o => (o.art === 'haube' ? 'haube' : 'regal');
  mach(
    'fert-waesserhaube',
    'Wässerplatz',
    'schleif',
    'Vor dem letzten Schleifen werden die Bretter nass gemacht, damit sich die Fasern aufrichten. Sie stehen dabei im Regal oder unter einer Haube mit Nebel.',
    {
      wahl: [
        {
          k: 'art',
          name: 'Wie',
          def: 'regal',
          opt: [
            { id: 'regal', name: 'Regal und Sprühflasche', text: '24 Bretter' },
            { id: 'haube', name: 'Haube mit Nebel', text: 'mit Trockenwagen, 40 Bretter' },
          ],
        },
      ],
      masse: o => FMPLATZ.masse('wasser:' + haube(o)),
      frei: o =>
        haube(o) === 'haube'
          ? { flaechen: rahmen('wasser:haube', [['person', -0.75, 0.75, 0.53, 1.75]]), op: vor('wasser:haube', 0, 1.1), ein: vor('wasser:haube', 0, 0.4), aus: vor('wasser:haube', 0, 0.4), lang: 0.6 } // prettier-ignore
          : { flaechen: rahmen('wasser:regal', [['person', -0.7, 0.6, 0.36, 1.3]]), op: vor('wasser:regal', 0, 0.8), ein: vor('wasser:regal', 0, 0.2), aus: vor('wasser:regal', 0, 0.2), lang: 0.6 }, // prettier-ignore
      technik: o =>
        Object.assign(
          tech(
            haube(o) === 'haube'
              ? { kw: 0.1, volt: 230, kg: 74, preis: [460, 1320], quelle: AUG }
              : { kg: 42, preis: [160, 410], quelle: AUG }
          ),
          { plaetze: haube(o) === 'haube' ? 40 : 24 }
        ),
      netze: o =>
        ruhe('wasser' + haube(o), () => {
          if (haube(o) === 'regal') {
            const F = FMPLATZ.flasche();
            return am('wasser:regal', [
              [male(N => FMPLATZ.hocker(N, -0.98, 0.42, 0.6)), 'fest'],
              [F, 'f', [-1.03, 0.47, 0.825]],
              [F, 'hebel', [-1.03, 0.47, 0.825]],
              [FMBLOCK.eimer(), 'eimer', [-0.95, 0.03, 0]],
            ]);
          }
          const H = FMPLATZ.haube(),
            { NB, NV } = FMPLATZ.HAUBE,
            // (the curtain pushed together at its fixed end)
            auf = Object.fromEntries(Object.entries(H).filter(([k]) => k.startsWith('folie:')).map(([k, g]) => [k, Object.assign({}, g, { pos: g.pos.map((v, i) => (i % 3 ? v : v * 0.14)) })])), // prettier-ignore
            y = NB.y + 0.045;
          return am('wasser:haube', [
            [H, 'fest'],
            [H, 'hahn', NV],
            [auf, 'folie', [-NB.x + 0.02, y, 0]],
            [H, 'stab', [-NB.x + 0.16, y, 0]],
            [FZELLE.wagen({ n: 0 }), 'fest'],
            [male(imWagen), 'fest'],
          ]);
        }),
      moebel: o => (haube(o) === 'regal' ? [[rack, ...vor('wasser:regal', 0, 0)]] : []),
      cols: o => fest('wasser:' + haube(o), haube(o) === 'haube' ? [[-0.8, 0.8, -0.5, 0.52, 0, 2.04], [1.02, 1.34, -0.5, 0.12, 0, 0.36]] : [[-0.58, 0.58, -0.3, 0.3, 0, 1.75], [-1.14, -0.82, 0.26, 0.58, 0, 0.6]]), // prettier-ignore
      auf: kurz(
        0.3,
        'Rahmen unten',
        'Fächer oder Haube',
        'Wasser tropft hier auf den Boden. Er darf nass werden, und niemand rutscht aus: Splitt oder raue Platten sind richtig.',
        'Im Regal liegen die Bretter auf schmalen Leisten. Unter der Haube rollt der ganze Trockenwagen in den Nebel, die Folie hält ihn zusammen.',
        {
          w1: 'Den Platz neben der Schleifbank wählen und den Rahmen hinstellen.',
          a1: 'Wasser läuft weg von den Maschinen und ihren Kabeln.',
          f1: 'Auf Holzboden stellen.',
          w2: 'Regal oder Haube aufsetzen, Wasser bereitstellen. An der Haube Düsen, Rohr und Pumpe anschließen.',
          a2: 'Der Nebel ist fein, es laufen keine Tropfen über die Bretter.',
          f2: 'Steckdose und Pumpe in den Nebel stellen.',
          t3: 'Einmal wässern',
          w3: 'Alle Bretter von beiden Seiten nass machen und trocknen lassen, bis sich die Fläche rau anfühlt.',
          a3: 'Beide Seiten werden gleich nass, sonst wölbt sich das Brett.',
          f3: 'Mit dem Wasser sparen. Halb nass heißt fleckig.',
          s3: 'Strom und Wasser: Die Pumpe hängt an einer Leitung mit Fehlerstromschutz.',
        }
      ),
    }
  );
  mach(
    'fert-raeucherschrank',
    'Räucherschrank',
    'oel',
    'Der ganze Trockenwagen rollt hinein, Tür zu. Ein kleiner Lüfter verteilt das Gas, so wird die Eiche überall gleich dunkel. Nur draußen, weit weg vom Haus.',
    {
      masse: () => FMPLATZ.masse('schrank'),
      frei: () => ({ flaechen: rahmen('schrank', [['person', -0.75, 0.75, 0.5, 1.9]]), op: vor('schrank', 0, 1.2), ein: vor('schrank', 0, 0.3), aus: vor('schrank', 0, 0.3), lang: 0.6 }), // prettier-ignore
      technik: () => Object.assign(tech({ kw: 0.02, volt: 230, kg: 105, preis: [300, 900], quelle: AUG }), { plaetze: 40 }), // prettier-ignore
      netze: () =>
        ruhe('raeucherschrank', () => {
          const S = FMPLATZ.schrank(),
            { CB, CT, CH, CK, FL } = FMPLATZ.SCHRANK,
            T = [-CT.b / 2, CB.y1 + 0.001, CB.b + 0.004], // the hinge
            an = (x, y, z) => [T[0] + x, T[1] + y, T[2] + z];
          return am('schrank', [
            [S, 'fest'],
            [S, 'taste', [CK[0], CK[1], CK[2] + 0.02]],
            [S, 'tuer', T],
            [S, 'fluegel', an(FL[0], FL[1] + 0.016, FL[2])],
            ...CH.map(h => [S, 'hebel', an(CT.b - 0.055, CT.d, h - CB.b), 0, 0, PI / 2]), // (thrown over: it is shut)
          ]);
        }),
      cols: fest('schrank', [[-0.575, 0.575, -1.045, 0.49, 0, 2.09]]),
      auf: kurz(
        0.5,
        'Boden und Rampe',
        'Wände, Tür und Lüfter',
        'Ein Boden mit einer flachen Rampe davor, damit der Wagen ohne Ruck hineinrollt. Er steht eben auf festem Grund.',
        'Wände aus Sperrholz, die Fugen verklebt, die Tür mit Dichtung und zwei Hebeln. Durch die Scheibe sieht man, wie dunkel es schon ist.',
        {
          w1: 'Den Boden ausrichten, Rampe davor, mit dem leeren Wagen einmal hinein- und hinausrollen.',
          a1: 'Der Wind trägt das Gas weg von Haus, Terrasse und Nachbarn.',
          f1: 'Den Schrank in eine Halle stellen.',
          w2: 'Wände, Decke und Tür anschrauben, alle Fugen dichten, den Lüfter hinter die Scheibe hängen.',
          a2: 'Mit einer Lampe innen und im Dunkeln: Nirgends scheint Licht heraus.',
          f2: 'Beschläge aus Messing oder Kupfer nehmen. Ammoniak frisst sie an.',
          t3: 'Räuchern',
          w3: 'Wagen hinein, Schale mit Salmiakgeist auf den Boden, Tür zu, Lüfter an. Am nächsten Tag öffnen und eine halbe Stunde warten.',
          a3: 'Atemschutz mit Filter K, dichte Brille, Handschuhe.',
          f3: 'Hineingehen, bevor das Gas abgezogen ist.',
          m3: 40,
          s3: 'Salmiakgeist und seine Dämpfe verätzen Augen und Lunge. Nur draußen, nie allein, Kinder und Tiere fern.',
        }
      ),
    }
  );
  // ---- V50: the routing place one works by hand (fert/fert_handfraes.js), as the film leaves it between two boards: a board in its corner, the bridge aside, the routers on their mat
  // (bought bare: bridge and third router are what one adds later)
  const dazu = o => ({ bruecke: o.bruecke === 'ja' ? 'ja' : 'nein', schraege: o.schraege === 'ja' ? 'ja' : 'nein' }),
    fraesplatz = o => {
      const Q = FMHAND.still(dazu(o)),
        [x, y, z] = Q.brett;
      return am('fraesplatz', [
        ...Q.L,
        [rohling(Q.B.b / 1000, Q.B.l / 1000, Q.B.h / 1000), 'holz', [x, y, z]],
        [FNETZ.grob(() => FMWERK.fraese(Q.B)), 'fraese', Q.kante.slice(0, 3)],
      ]);
    };
  mach(
    'fert-fraesplatz',
    'Fräsplatz von Hand',
    'fraes',
    'Ein Tisch, auf dem das Brett bleibt, bis alles gefräst ist: Ein Rahmen führt die Fräse in der Rille, die Kantenfräse läuft außen herum. Eine Brücke zum Planen und eine dritte Fräse für die Schweizer Kante könnt ihr dazubauen.',
    {
      zubau: true,
      wahl: [
        {
          k: 'bruecke',
          name: 'Brücke zum Planen',
          def: 'nein',
          opt: [
            { id: 'nein', name: 'Ohne', text: 'die Trommel plant' },
            { id: 'ja', name: 'Mit Brücke', text: 'große Fräse auf Schienen' },
          ],
        },
        {
          k: 'schraege',
          name: 'Schweizer Kante',
          def: 'nein',
          opt: [
            { id: 'nein', name: 'Ohne', text: 'an der Tischkreissäge' },
            { id: 'ja', name: 'Mit dritter Fräse', text: 'Fasenfräser bleibt drin' },
          ],
        },
      ],
      masse: () => FMPLATZ.masse('fraesplatz'),
      frei: () => ({ flaechen: rahmen('fraesplatz', [['person', -0.95, 0.95, 0.45, 1.3]]), op: vor('fraesplatz', 0.05, 0.62), ein: vor('fraesplatz', -0.6, 0.6), aus: vor('fraesplatz', -0.6, 0.6), lang: 0.6 }), // prettier-ignore
      // (never two of them at once: the large router and the vacuum)
      technik: o => tech({ kw: o.bruecke === 'ja' ? 3.4 : 2.4, volt: 230, db: 95, kg: o.bruecke === 'ja' ? 104 : 82, preis: FHANDF.preis(dazu(o)), quelle: 'Angenommen aus Angeboten vom 26.12.2026, Holz und Kleinteile geschätzt' }), // prettier-ignore
      netze: o => ruhe('fraesplatz' + Object.values(dazu(o)).join(), () => fraesplatz(o)),
      cols: fest('fraesplatz', [
        [-0.7, 0.92, -0.345, 0.38, 0, 0.95],
        [-0.67, -0.61, -0.4, -0.345, 0, 1.97],
      ]),
      auf: kurz(
        0.8,
        'Gestell, Sauger, Fass',
        'Tisch, Schienen, Fräsen',
        'Sechs Beine aus Kantholz, fest verschraubt und schwer. Darunter stehen der Sauger und das Fass, das die Späne vorher fängt.',
        'Auf dem Tisch liegt das Bett mit zwei Anschlägen. Links stehen die Fräsen, vorn hängt der Rahmen, von hinten rechts kommt der Schlauch über das Brett. Mit Brücke liegen davor und dahinter zwei Schienen.',
        {
          t1: 'Gestell hinstellen',
          w1: 'Beine und Zargen verschrauben, den Tisch an die Wand rücken. Sauger und Fass darunterstellen.',
          a1: 'Er rührt sich nicht, wenn man sich mit beiden Händen dagegenstemmt.',
          f1: 'Zu leicht bauen. Beim Planen wandert er sonst durch die Werkstatt.',
          t2: 'Bett und Galgen',
          w2: 'Das Bett aufschrauben, bei der Brücke die Schienen genau parallel dazu. Den Galgen hinten rechts anschrauben, Schlauch und Kabel darüber führen.',
          a2: 'Ein gerades Brett wackelt nirgends auf dem Bett, und der Schlauch reicht bis in jede Ecke.',
          f2: 'Ein krummes Bett. Das Brett liegt dann hohl und federt beim Fräsen.',
          t3: 'Anschläge ausrichten',
          w3: 'Die zwei Anschläge mit einem Winkel anschrauben, ein Reststück spannen und die Rille ziehen. Dann rundum den Abstand zum Rand messen.',
          a3: 'Die Rille ist überall gleich weit vom Rand, und das Brett hat sich nicht gerührt.',
          f3: 'Mit einem teuren Brett anfangen.',
          s3: 'Vor jedem Fräserwechsel den Stecker ziehen. Brille, Gehörschutz und Staubmaske auf.',
          m1: 180,
          m2: 240,
          m3: 90,
        }
      ),
    }
  );
  mach(
    'fert-fraestisch',
    'Frästisch',
    'fraes',
    'Der Fräser steht fest, das Brett wird darüber geschoben. Vier Anschläge halten die Saftrille überall gleich weit vom Rand. Links und rechts warten die Bretter auf kleinen Wagen.',
    {
      masse: () => FMPLATZ.masse('fraestisch'),
      frei: () => ({ flaechen: rahmen('fraestisch', [['person', -1.1, 1.1, 0.39, 1.2]]), op: vor('fraestisch', 0, 0.75), ein: vor('fraestisch', -1, 0.2), aus: vor('fraestisch', 1, 0.2), lang: 0.6 }), // prettier-ignore
      technik: () => tech({ kw: 1.8, volt: 230, db: 88, kg: 78, preis: [250, 700], quelle: AUG }),
      netze: () =>
        ruhe('fraestisch', () => {
          const N = FMPLATZ.fraestisch(0.005);
          FMPLATZ.stopps(N, 0.398, 0.25, 0.02);
          FMPLATZ.schlauch(N, [[0, -0.29, 0.62], [0, -0.42, 0.6], [0.1, -0.55, 0.52], [0.3, -0.56, 0.47], [0.47, -0.53, 0.45], [0.5, -0.545, 0.413], MUND]); // prettier-ignore
          const F = N.fertig(),
            A = FMPLATZ.ablagewagen(0.72);
          return am('fraestisch', [
            [F, 'fest'],
            [FMWERK.tisch(), 'sauger'],
            [A, 'fest', [-0.99, 0.2, 0]],
            [A, 'fest', [0.99, 0.2, 0]],
            [male(N2 => FMPLATZ.bretter(N2, [[-0.99, 0.2, 0.72], [-0.985, 0.2, 0.75], [-0.99, 0.203, 0.78], [0.99, 0.2, 0.72]])), 'fest'], // prettier-ignore
          ]);
        }),
      cols: fest('fraestisch', [
        [-0.6, 0.69, -0.38, 0.34, 0, 0.95],
        [-1.28, -0.7, 0, 0.4, 0, 0.8],
        [0.7, 1.28, 0, 0.4, 0, 0.75],
        [0.33, 0.71, -1.06, -0.63, 0, 0.42],
      ]),
      auf: kurz(
        0.88,
        'Gestell, Motor und Sauger',
        'Platte und Anschläge',
        'Ein Gestell aus Kantholz, darin ein Kasten mit dem Motor. Der Sauger zieht die Späne nach unten weg.',
        'Eine glatte Platte mit Nuten. In ihnen schiebt man die Anschläge, bis die Rille den richtigen Abstand hat.',
        {
          w1: 'Gestell verschrauben, Motor in den Kasten hängen, Sauger dahinter anschließen.',
          a1: 'Der rote Schalter ist mit dem Knie zu erreichen.',
          f1: 'Den Schalter hinten anbringen.',
          w2: 'Platte aufschrauben, den Einsatz bündig legen, die vier Anschläge einsetzen.',
          a2: 'Ein Brett gleitet darüber, ohne an der Kante des Einsatzes zu haken.',
          f2: 'Den Einsatz zu tief setzen. Jede Rille bekommt dann eine Stufe.',
          t3: 'Probe fräsen',
          w3: 'Erst drei Millimeter tief, dann nachstellen. Immer gegen die Drehrichtung schieben.',
          a3: 'Die Rille ist überall gleich weit vom Rand.',
          f3: 'Mit der Drehrichtung schieben. Der Fräser reißt das Brett weg.',
          s3: 'Finger nie über den Fräser. Brille und Gehörschutz auf.',
        }
      ),
    }
  );
  // the carts of the film (fert/fert_wagen.js): there +y is the way they go, here one stands at the bar
  const RECHEN = o => o.rechen === 'ja',
    HUBY = 0.112; // (the lifting table's pedal reaches out: so far off its middle)
  mach(
    'fert-rollwagen',
    'Rollwagen für Bretter',
    'trocken',
    'Trägt vierzig Bretter von Platz zu Platz. Aus Sperrholz und vier Lenkrollen selbst gebaut, zwei mit Bremse.',
    {
      wahl: [
        {
          k: 'rechen',
          name: 'Oben',
          def: 'nein',
          opt: [
            { id: 'nein', name: 'glatte Böden' },
            { id: 'ja', name: 'Rechen', text: 'für nasse und geölte Bretter' },
          ],
        },
      ],
      masse: () => ({ w: 0.51, d: 1.04, h: 0.97 }),
      frei: () => ({ flaechen: vorn(0.6, 1.04, 0.8), op: [0, 0.95], lang: 0.6 }),
      technik: o => tech({ kg: RECHEN(o) ? 27 : 24, preis: RECHEN(o) ? [95, 210] : [80, 180], quelle: AUG }),
      netze: o =>
        ruhe('rollwagen' + RECHEN(o), () => lege([[FWAGEN.ding('bretter', { rechen: RECHEN(o) }), 'fest', [0, 0, 0], PI]])), // prettier-ignore
      auf: kurz(
        0.17,
        'Rollen und Boden',
        'Stützen, Böden, Griff',
        'Vier große Rollen mit weichem Gummi laufen auch über Fugen. Zwei haben eine Bremse.',
        'Zwei Böden auf Stützen, an beiden Enden ein Rohr zum Schieben. Mit Rechen stehen nasse Bretter auf der Kante, ohne sich zu berühren.',
        {
          t1: 'Rollen anschrauben',
          w1: 'Den Boden umdrehen und die vier Rollen anschrauben, die mit Bremse an eine Seite.',
          a1: 'Alle vier berühren den Boden.',
          f1: 'Kleine harte Rollen nehmen. Sie bleiben in jeder Fuge stehen.',
          w2: 'Stützen und Böden verschrauben, Griffrohre in ihre Halter stecken, nach Bedarf den Rechen aufsetzen.',
          a2: 'Der Griff ist auf Höhe der Hüfte.',
          f2: 'Den oberen Boden zu hoch bauen. Beladen kippt er.',
          t3: 'Probe schieben',
          w3: 'Mit vierzig Brettern beladen und einmal um jede Ecke der Werkstatt schieben.',
          a3: 'Er fährt überall durch, ohne dass man etwas wegräumt.',
          f3: 'Auf Kies fahren. Er braucht Platten oder festen Boden.',
        }
      ),
    }
  );
  mach(
    'fert-hubtisch',
    'Hubtisch auf Rollen',
    'leim',
    'Der fertige Block wiegt über einen halben Zentner. Mit dem Hubtisch fährt ihn einer allein vom Leimtisch in die Säge, ein Fußhebel pumpt ihn hoch.',
    {
      masse: () => ({ w: 0.5, d: 0.93, h: 0.97 }),
      frei: () => ({ flaechen: vorn(0.6, 0.93, 0.8), op: [0, 0.9], lang: 0.8 }),
      technik: () => tech({ kg: 48, preis: [180, 420], quelle: 'Angenommen aus Angeboten für 150 bis 300 kg Traglast, 25.12.2026' }), // prettier-ignore
      netze: () => ruhe('hubtisch', () => lege([[FWAGEN.ding('block'), 'fest', [0, -HUBY, 0], PI]])),
      auf: kurz(
        0.16,
        'Fahrgestell',
        'Schere und Tisch',
        'Ein Rahmen aus Stahl auf vier Rollen, zwei davon lenken. Er braucht festen, ebenen Boden.',
        'Eine Schere hebt den Tisch, der Fußhebel pumpt, ein Hebel am Griff lässt ihn langsam ab. Zwei Rundhölzer liegen darauf, über sie rollt der Block hinüber.',
        {
          w1: 'Auspacken, Rollen prüfen, einmal leer durch die Werkstatt fahren.',
          a1: 'Er läuft leicht und bleibt mit der Bremse stehen.',
          f1: 'Auf Rasen oder Kies fahren.',
          w2: 'Den Griff anschrauben, Öl prüfen, zehnmal auf und ab pumpen.',
          a2: 'Oben sinkt er nicht von allein.',
          f2: 'Unter den gehobenen Tisch greifen.',
          t3: 'Höhe der Säge merken',
          w3: 'An die Säge fahren, bis zur Schiene hochpumpen und die Höhe am Rahmen anzeichnen.',
          a3: 'Der Block rollt eben hinüber, ohne Stufe.',
          f3: 'Den Block einseitig auflegen. Der Wagen kippt.',
          s3: 'Bremse zu, bevor der Block bewegt wird. Finger weg von der Schere.',
        }
      ),
    }
  );
  // ---- the glue place, as each way of gluing has it ----
  const leimArt = o => (['rahmen', 'geraet', 'presse'].includes(o.art) ? o.art : 'zwingen'),
    LB = { l: 0.8, w: 0.27, n: 10, d: 0.018 }, // the block: panels 80 cm long
    BALKEN = art => FPRESSE.wo(art, LB.l * 1000),
    { ZW } = FMBLOCK,
    PM = FPRESSE.M;
  // what stands behind the table: panels on their stand, the bucket beside it
  const vorrat = () => [
    [FMBLOCK.bock(0.8, LB.w, 0.5), 'bock', [0, -1.36, 0], PI / 2],
    [male(N => N.mit(FNETZ.an(0, -1.36, 0), () => platten(N, LB.l, LB.w, 0.5, 9))), 'fest'],
    [FMBLOCK.eimer(), 'eimer', [-0.8, 0.22, 0]],
  ];
  // the frame with ten rods on the table that is as high as h
  function pressrahmen(h, x0 = 0) {
    const z = h + FMBLOCK.AUFBAU,
      t = LB.n * LB.d,
      O = FMBLOCK.oben(),
      S = FMBLOCK.stange(2 * (PM.balken + PM.laengs[1] + PM.platte) + t),
      ob = z + t,
      R = [
        [FMBLOCK.unten(LB.w, LB.l * 1000), 'unten', [x0, 0, h - FMBLOCK.TISCH.h]],
        [male(N => N.mit(FNETZ.an(x0, 0, 0), () => platten(N, LB.l, LB.w, z, LB.n))), 'fest'],
        [O, 'platte', [x0, 0, ob]],
        ...[-1, 1].map(v => [O, 'laengs', [x0, v * LB.w * PM.q, ob + PM.platte]]),
      ];
    for (const x of BALKEN('rahmen')) {
      const y = ob + PM.platte + PM.laengs[1];
      R.push([O, 'balken', [x0 + x, 0, y]]);
      for (const v of [-1, 1]) R.push([S, 'stange', [x0 + x, v * PM.y, h]], [S, 'scheibe', [x0 + x, v * PM.y, y + PM.balken]], [S, 'mutter', [x0 + x, v * PM.y, y + PM.balken]]); // prettier-ignore
    }
    return R;
  }
  const LEIM = {
    // small beams below and above, a clamp at either end of each
    zwingen: () => {
      const z = ZW.h + ZW.lauf,
        t = LB.n * LB.d,
        K = FMBLOCK.klein(LB.w),
        C = FNETZ.grob(() => FMBLOCK.zwinge(2 * ZW.balken + t)),
        y = LB.w / 2 + 0.05 + 0.055;
      return [
        [FMBLOCK.tisch(LB.w), 'tisch'],
        [male(N => platten(N, LB.l, LB.w, z + ZW.balken, LB.n)), 'fest'],
        ...BALKEN('zwingen').flatMap(x => [
          [K, 'klein', [x, 0, z]],
          [K, 'klein', [x, 0, z + ZW.balken + t]],
          ...[-1, 1].flatMap(v => ['zwinge', 'zwoben'].map(k => [C, k, [x, v * y, z], v > 0 ? 0 : PI])),
        ]),
        ...vorrat(),
      ];
    },
    rahmen: () => [...pressrahmen(FMBLOCK.TISCH.h), ...vorrat()],
    // the same frame on longer legs, its upper half on a stand; the device with the roller on the last panel
    geraet: () => {
      const O = FMBLOCK.oben(),
        h = FMBLOCK.TISCH.h + 0.1,
        z = h + FMBLOCK.AUFBAU,
        G = FMPLATZ.leimgeraet(0.24),
        { l, b } = FMBLOCK.TISCH;
      return [
        [FMBLOCK.unten(LB.w, LB.l * 1000), 'unten', [0, 0, 0.1]],
        [
          male(N => {
            N.stoff('matt');
            for (const x of [-l / 2 + 0.07, l / 2 - 0.07]) for (const y of [-b / 2 + 0.06, b / 2 - 0.06]) N.quader(x - 0.045, x + 0.045, y - 0.045, y + 0.045, 0, 0.101, '#a98556', { f: 0.004 }); // prettier-ignore
            platten(N, LB.l, LB.w, z, 5);
          }),
          'fest',
        ],
        [G, 'geraet', [0.12, 0, z + 5 * LB.d]],
        [G, 'walze', [0.12, 0, z + 5 * LB.d + FMPLATZ.GERAET.RW]],
        [FMBLOCK.bock(0.8, 0.72, 0.56), 'bock', [-1.5, 0, 0]],
        [O, 'platte', [-1.5, 0, 0.56 + PM.balken + PM.laengs[1]]],
        ...[-1, 1].map(v => [O, 'laengs', [-1.5, v * LB.w * PM.q, 0.56 + PM.balken]]),
        ...BALKEN('rahmen').map(x => [O, 'balken', [-1.5 + x, 0, 0.56]]),
      ];
    },
    presse: () => {
      const N = FNETZ.neu(),
        Q = FMPLATZ.PRESSE,
        X = -0.55;
      FMPLATZ.rahmenpresse(N, LB.w, LB.l);
      const F = N.fertig(),
        G = FMPLATZ.leimgeraet(0.24),
        PU = [X - 0.86, 0.235, 0.63];
      return [
        [F, 'fest', [X, 0, 0]],
        [F, 'balken', [X, 0, Q.auf]],
        [F, 'hebel', PU, 0, 1.3], // (upright, as long as nobody pumps)
        [F, 'zeiger', [X - 0.86, 0.0608, 0.86]],
        [F, 'ventil', [X - 0.81, 0.2, 0.57]],
        [
          male(M => {
            M.mit(FNETZ.an(X, 0, 0), () => platten(M, LB.l, LB.w, Q.tisch, LB.n));
            FMPLATZ.tisch(M, { w: 1.35, d: 0.62, h: 0.86 }, 1.2, 0);
            M.mit(FNETZ.an(1.09, 0, 0), () => platten(M, LB.l, LB.w, 0.86, 1));
            M.mit(FNETZ.reihe(FNETZ.an(2.3, 0, 0), FNETZ.um.z(PI / 2)), () => platten(M, LB.l, LB.w, 0.5, 9));
          }),
          'fest',
        ],
        [FMBLOCK.bock(0.8, LB.w, 0.5), 'bock', [2.3, 0, 0], 0],
        [FMBLOCK.eimer(), 'eimer', [1.62, 0.05, 0]],
        [G, 'geraet', [1.2, 0, 0.878]],
        [G, 'walze', [1.2, 0, 0.878 + FMPLATZ.GERAET.RW]],
      ];
    },
  };
  mach(
    'fert-leimplatz',
    'Leimplatz für den Block',
    'leim',
    'Hier wird aus Platten ein Block. Der Tisch ist niedrig, weil der Block schwer ist. Die Platten warten dahinter, der Leim steht daneben.',
    {
      wahl: [
        {
          k: 'art',
          name: 'Gepresst wird mit',
          def: 'zwingen',
          opt: [
            { id: 'zwingen', name: 'zehn Zwingen', text: 'wie heute' },
            { id: 'rahmen', name: 'Pressrahmen', text: 'Balken und zehn Stangen, selbst gebaut' },
            { id: 'geraet', name: 'Rahmen und Leimgerät', text: 'die Walze trägt gleichmäßig auf' },
            { id: 'presse', name: 'Rahmenpresse aus Stahl', text: 'mit Handpumpe' },
          ],
        },
      ],
      masse: o => FMPLATZ.masse('leim:' + leimArt(o)),
      frei: o => {
        const a = leimArt(o),
          k = 'leim:' + a;
        return {
          flaechen: rahmen(k, a === 'presse' ? [['person', -1.15, 1.95, 0.45, 1.3]] : a === 'geraet' ? [['person', -1.9, 0.75, 0.4, 1.25]] : [['person', -0.6, 0.6, 0.45, 1.25], ['person', -0.55, 0.55, -1.12, -0.45]]), // prettier-ignore
          op: vor(k, a === 'presse' ? 1.1 : 0, 0.85),
          ein: vor(k, a === 'presse' ? 2.3 : 0, a === 'zwingen' || a === 'rahmen' ? -1.3 : 0),
          aus: vor(k, a === 'presse' ? -0.55 : 0, 0.3),
          lang: 0.8,
        };
      },
      technik: o =>
        Object.assign(
          tech({
            kg: { zwingen: 62, rahmen: 118, geraet: 134, presse: 290 }[leimArt(o)],
            preis: { zwingen: [180, 450], rahmen: [390, 560], geraet: [490, 660], presse: [1810, 3890] }[leimArt(o)],
            quelle: AUG,
          }),
          { bretter: 1 }
        ),
      netze: o => ruhe('leimplatz' + leimArt(o), () => am('leim:' + leimArt(o), LEIM[leimArt(o)]())),
      cols: o =>
        fest(
          'leim:' + leimArt(o),
          {
            geraet: [[-0.5, 0.5, -0.35, 0.35, 0, 0.9], [-1.9, -1.1, -0.4, 0.4, 0, 0.85]], // prettier-ignore
            presse: [[-1.2, 0.1, -0.42, 0.42, 0, 2.06], [-1.5, -1.3, -0.05, 0.3, 0, 0.9], [0.52, 1.88, -0.31, 0.31, 0, 0.9], [2.1, 2.5, -0.4, 0.4, 0, 0.67]], // prettier-ignore
          }[leimArt(o)] || [[-0.58, 0.58, -0.35, 0.35, 0, 1], [-0.4, 0.4, -1.6, -1.14, 0, 0.68], [-0.93, -0.68, 0.09, 0.35, 0, 0.21]] // prettier-ignore
        ),
      auf: kurz(
        0.4,
        'Tisch und Ständer',
        'Presse und Leim',
        'Ein niedriger Tisch, denn auf ihm liegt am Ende ein halber Zentner. Dahinter ein Ständer für die Platten, die noch kommen.',
        'Unten Balken, darauf der Stapel, oben wieder Balken: So kommt der Druck überall an, auch in der Mitte.',
        {
          w1: 'Den Tisch hinstellen und ausrichten, den Ständer dahinter. Rundherum muss man gehen können.',
          a1: 'Die Platte ist eben: Eine lange Latte liegt überall auf.',
          f1: 'An die Wand stellen. Zwingen setzt man von beiden Seiten an.',
          w2: 'Balken und Platten mit Paketband bekleben, dort hält kein Leim. Anschläge für die Platten anschrauben.',
          a2: 'Alle Zwingen oder Muttern liegen bereit, bevor der Leim offen ist.',
          f2: 'Mit bloßem Holz pressen. Der Block klebt am Balken fest.',
          t3: 'Trocken üben',
          w3: 'Den Stapel einmal ohne Leim pressen und die Zeit stoppen.',
          a3: 'In zehn Minuten sitzt alles, so lange bleibt der Leim offen.',
          f3: 'Gleich mit Leim anfangen.',
          z3: ['Bandmaß', 'Uhr'],
        }
      ),
    }
  );
  mach(
    'fert-palette',
    'Palette mit Leimholz',
    'lager',
    'Die Eichenplatten liegen auf einer Palette, trocken und flach. So bleiben sie gerade, bis sie an den Leimtisch kommen.',
    {
      masse: () => ({ w: 1.2, d: 0.8, h: 0.7 }),
      frei: () => ({ flaechen: vorn(1.2, 0.8, 0.7), op: [0, 0.75], lang: 0.8 }),
      technik: () => tech({ kg: 24, preis: [5, 25], quelle: AUG }),
      netze: () =>
        ruhe('palette', () =>
          lege([
            [
              male(N => {
                FMPLATZ.palette(N);
                N.teil('palette');
                for (const y of [-0.29, 0, 0.29]) N.mit(FNETZ.an(0, y, 0), () => platten(N, 0.78, 0.27, 0.144, 30));
                // two straps hold them until they are needed
                N.stoff('lack');
                for (const y of [-0.27, 0.27]) {
                  N.quader(-0.392, 0.392, y - 0.008, y + 0.008, 0.144 + 30 * 0.018, 0.146 + 30 * 0.018, '#2b3034', {
                    f: 0,
                  });
                  for (const v of [-1, 1]) N.quader(v * 0.391 - 0.0006, v * 0.391 + 0.0006, y - 0.008, y + 0.008, 0.1, 0.146 + 30 * 0.018, '#2b3034', { f: 0 }); // prettier-ignore
                }
              }),
              'palette',
              [0, 0, 0],
              PI / 2,
            ],
          ])
        ),
      auf: kurz(
        0.144,
        'Palette',
        'Platten',
        'Eine Palette unter Dach, auf festem Boden, eine Handbreit weg von der Wand.',
        'Die Platten liegen flach aufeinander, die krummen kommen nach unten.',
        {
          t1: 'Palette hinlegen',
          w1: 'Die Palette unter Dach auf ebenen Boden legen.',
          a1: 'Keine Pfütze läuft darunter.',
          f1: 'Auf Gras legen. Das Holz zieht Wasser.',
          t2: 'Platten stapeln',
          w2: 'Die Platten in Reihen stapeln, Kante an Kante.',
          a2: 'Der Stapel ist überall gleich hoch.',
          f2: 'Hochkant anlehnen. Sie werden krumm.',
          t3: 'Abdecken',
          w3: 'Eine Platte als Deckel darauf und zwei Tage warten, bis das Holz so trocken ist wie die Luft.',
          a3: 'Die Platten fühlen sich nicht kühl an.',
          f3: 'Folie direkt aufs Holz legen. Es schwitzt.',
          z3: ['Bandmaß'],
        }
      ),
    }
  );
  // ---- the cheapest roof: no machine, it only stands over them ----
  mach(
    'fert-zelt',
    'Lagerzelt',
    'neben',
    'Rohre aus Stahl, darüber eine Plane, vorn offen. Das günstigste Dach für Maschinen: an einem Wochenende aufgebaut und ohne Spuren wieder weg.',
    {
      dach: { w: [4, 12], d: [3, 5.5], h: [2, 2.4] }, // (its size is free, and it is no machine)
      def: { w: 8, d: 4, h: 2 },
      masse: o => ({ w: o.w, d: o.d, h: r2(o.h + FMPLATZ.FIRST(o.d)) }),
      technik: o => tech({ kg: round(o.w * o.d * 2.6), preis: [round(o.w * o.d * 19), round(o.w * o.d * 27)], quelle: 'Angenommen aus Angeboten für Lager- und Weidezelte, 19 bis 27 € je m², Dezember 2026' }), // prettier-ignore
      netze: o => FMPLATZ.zelt(o),
      zwei: o => {
        const E = Object.entries(FMPLATZ.zelt(o));
        return [/^bogen/, /^(plane|wand)/].map(r => Object.fromEntries(E.filter(([k]) => r.test(k))));
      },
      // (one walks in and out; what stops one are the back and the ends)
      cols: o => [[-o.w / 2, o.w / 2, -o.d / 2, -o.d / 2 + 0.1, 0, o.h], ...[-1, 1].map(s => [(s * o.w) / 2 - 0.05, (s * o.w) / 2 + 0.05, -o.d / 2, o.d / 2, 0, o.h])], // prettier-ignore
      auf: kurz(
        1,
        'Gestell aus Rohr',
        'Plane',
        'Rohrbögen alle zwei Meter, unten auf breiten Füßen. Sie werden mit langen Erdankern gehalten, sonst nimmt der Wind das Zelt mit.',
        'Die Plane wird über die Bögen gezogen und unten rundum gespannt. Vorn bleibt es offen.',
        {
          w1: 'Die Bögen aufstellen, mit den Längsrohren verbinden und nach beiden Diagonalen ausrichten.',
          a1: 'Jeder Fuß hat zwei Erdanker, die sich nicht mit der Hand herausziehen lassen.',
          f1: 'Das Verankern auf später verschieben.',
          t2: 'Plane aufziehen',
          w2: 'Zu dritt an einem windstillen Tag die Plane über den First ziehen und an allen Seiten gleichmäßig spannen.',
          a2: 'Nirgends bildet sich ein Sack, in dem Wasser steht.',
          f2: 'Bei Wind anfangen.',
          t3: 'Winter bedenken',
          w3: 'Bei Schnee die Plane von innen abklopfen. Viele Zelte halten nur wenig Last aus.',
          a3: 'In der Anleitung steht, wie viel Schnee und Wind das Zelt trägt.',
          f3: 'Nassen Schnee über Nacht liegen lassen.',
          z3: ['Besen'],
          s3: 'Der Stromerzeuger steht nie unter dem Zelt. Abgase sind giftig.',
        }
      ),
    }
  );
  // ---------------------------------------------------------------- for the catalogue ----------------------------------------------------------------
  const BY = new Map(L.map(M => [M.id, M]));
  const masch = Object.fromEntries(
    L.filter(M => !M.dach).map(M => [
      M.id,
      {
        id: M.id,
        name: M.name,
        rang: M.rang,
        zubau: !!M.zubau, // (V50: its larger sizes are the small one and more, not another thing)
        masse: (o = {}) => M.masse(o || {}),
        frei: (o = {}) => M.frei(o || {}),
        technik: (o = {}) => M.technik(o || {}),
        // (v25-sinn: gbau/gb_modus.js shows it when one is chosen – without it the window of its properties stayed empty)
        zeile: (o = {}) => WSMASCH.daten(M.technik(o || {})),
      },
    ])
  );
  function klein(K, T0, o, B) {
    const M = BY.get(T0.id),
      m = M.masse(o),
      t = M.technik(o);
    // (V27c, zwei: a machine that says itself what belongs to its stand – a hose hanging down behind it does not)
    const bau = () => (M.zwei ? M.zwei(o) : FNETZ.schneide(M.netze(o), M.auf.z)),
      // (the tent has every size: none of them is kept)
      [unten, oben] = M.dach ? bau() : ruhe(T0.id + JSON.stringify(M.wahl ? o : 0) + ':zwei', bau);
    K.phase(1);
    FNETZ.inK(K, unten, 1, M.auf.teile[0]);
    FNETZ.inK(K, oben, 2, M.auf.teile[1]);
    B.phasen = VSWERK.phasen(M.auf);
    // what is furniture of the workshop stands with it (werk/mod_moebel.js): a rack
    const Q = M.moebel ? M.moebel(o) : [];
    if (Q.length) {
      const S = MODFORM.sammler();
      for (const [fn, x, y, az = 0] of Q) S.in({ t: [x, y, 0], r: ['z', -az] }, () => fn(S));
      MODFORM.inTeile(K, S, n => (n === 'Rahmen' ? 1 : 2));
    }
    const cols = typeof M.cols === 'function' ? M.cols(o) : M.cols;
    for (const c of cols || [[-m.w / 2, m.w / 2, -m.d / 2, m.d / 2, 0, m.h]]) K.col(...c);
    const eur = round((t.preis[0] + t.preis[1]) / 20) * 10,
      zeile = (bez, n, v) => K.L.push({ kat: 'Werkstatt', bez, m2: n, einheit: 'Stück', eur: v, ph: 1 });
    if (M.dach) {
      // (without them the wind takes it along)
      const n = 4 * (max(1, round(o.w / 2)) + 1);
      zeile(M.name, 1, eur - 5 * n);
      zeile('Erdanker, 60 cm', n, 5); // (€ each)
    } else zeile(M.name, 1, eur);
    B.zE = m.h;
    B.info = Object.assign(M.dach ? {} : { werkstatt: { rang: M.rang, technik: t }, fertigung: M.id }, B.info || {});
    return B;
  }
  const typen = (H, FEST) =>
    L.map(M => {
      const def = Object.fromEntries((M.wahl || []).map(e => [e.k, e.def])),
        A = M.dach ? M.def : M.masse(def),
        frei = k => (M.dach ? M.dach[k] : [A[k], A[k]]);
      return {
        id: M.id,
        name: M.name,
        gruppe: 'Werkstatt',
        kind: 'klein',
        text: M.text,
        def: H(Object.assign({ w: A.w, d: A.d, h: A.h, dach: 'pergola', neig: 0, ueb: 0, regen: false }, def)),
        lim: { w: frei('w'), d: frei('d'), h: frei('h') },
        gr: M.dach ? [['4 × 4', 4, 4], ['8 × 4', 8, 4], ['12 × 5', 12, 5]] : [], // prettier-ignore
        fest: FEST,
        ...(M.dach ? { luft: true } : {}), // (it hangs over everything: what stands in it is not in its way – gbau/gb_regeln.js)
        wahl: M.wahl || [],
        ok: (o, r) => {
          for (const e of M.wahl || [])
            if (o[e.k] != null && e.opt.some(q => q.id === String(o[e.k]))) r[e.k] = String(o[e.k]);
        },
        passe: r => {
          if (M.dach) return;
          const m = M.masse(r);
          r.w = m.w;
          r.d = m.d;
          r.h = m.h;
        },
        ...(M.dach ? {} : { masch: masch[M.id] }),
        auf: M.auf, // (vs/vs_werk.js: how it is set up)
      };
    });
  return { typen, klein: Object.fromEntries(L.map(M => [M.id, klein])), masch, KENN: L.map(M => M.id), lege, ANN };
})();
if (typeof window !== 'undefined') window.FERTIGUNG = FERTIGUNG;
