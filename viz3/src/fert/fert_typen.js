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
import { VSWERK } from '../vs/vs_werk.js';
import { WSMASCH } from '../gbau/gb_mehr_werkstatt.js';
export const FERTIGUNG = (() => {
  const TAG = '23.12.2026',
    ANN = `Angenommen, ${TAG}`,
    r2 = v => Math.round(v * 100) / 100,
    { round } = Math;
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
  // several nets with their places as one still picture: [[net, part, [x, y, z], turn about z, turn about x]]
  function lege(S) {
    const R = {};
    for (const [netze, teil, p = [0, 0, 0], dz = 0, dx = 0] of S)
      for (const [k, g] of Object.entries(netze)) {
        const [t, s] = k.split(':');
        if (t !== teil) continue;
        const q = (R[s] = R[s] || { pos: [], nor: [], col: [], idx: [] }),
          v0 = q.pos.length / 3,
          cz = Math.cos(dz),
          sz = Math.sin(dz),
          cx = Math.cos(dx),
          sx = Math.sin(dx);
        for (let i = 0; i < g.pos.length; i += 3) {
          // three's frame: first the hinge about x, then the turn about the upright axis, then the shift
          const dreh = (x, y, z) => {
              const Y = y * cx - z * sx,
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
      frei: () => ({ flaechen: [f('person', -0.6, 0.6, 0.22, 0.82)], op: [0, 0.6], lang: 0.6 }),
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
  mach(
    'fert-tauchbad',
    'Tauchbad für Öl',
    'oel',
    'Zwei Bretter auf einmal ins Öl, daneben tropfen sie ab, und das Öl läuft zurück. Deckel zu, wenn niemand taucht.',
    {
      masse: () => ({ w: 1.28, d: 0.6, h: 1.25 }),
      frei: () => ({ flaechen: vorn(1.28, 0.6), op: [0, 0.8], ein: [0.4, 0.3], aus: [-0.4, 0.3], lang: 0.6 }),
      technik: () => tech({ kg: 45, preis: [280, 750] }),
      netze: () => ruhe('tauchbad', () => lege([[FZELLE.tauchbad(), 'fest', [0, 0.005, 0]]])),
      cols: [[-0.63, 0.63, -0.26, 0.26, 0, 0.92]],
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
        return { flaechen: vorn(w, 0.7), op: [0, 0.8], ein: [0, 0.3], aus: [0, 0.3], lang: 0.6 };
      },
      technik: o => tech({ kg: kisteN(o) > 12 ? 48 : 28, preis: kisteN(o) > 12 ? [120, 240] : [60, 130] }),
      netze: o =>
        ruhe('kiste' + kisteN(o), () => {
          const n = kisteN(o),
            K = FMBLOCK.KISTE(n),
            N = FMBLOCK.kiste({ n });
          return lege([
            [N, 'fest'],
            [N, 'front'],
            [N, 'klappe', [0, K.d / 2, K.z0 + K.wand + 0.12]],
            [N, 'deckel', [0, -K.d / 2 - 0.008, K.z0 + K.h]],
          ]);
        }),
      cols: [[-0.62, 0.62, -0.33, 0.33, 0, 0.74]],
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
  const breit = o => String(o.breit) === 'ja';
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
      ],
      masse: o => (breit(o) ? { w: 1.26, d: 1.02, h: 1.4 } : { w: 0.82, d: 0.8, h: 1.3 }),
      frei: o => ({ flaechen: vorn(breit(o) ? 1.24 : 0.8, breit(o) ? 1.02 : 0.8), op: [0, 0.8], lang: 0.6 }),
      technik: o =>
        tech(
          breit(o)
            ? { kw: 0.2, volt: 230, db: 55, kg: 62, preis: [1900, 4200] }
            : { kw: 0.15, volt: 230, db: 55, kg: 34, preis: [700, 1700] }
        ),
      netze: o =>
        ruhe('laser' + breit(o), () =>
          lege([[FZELLE.laser({ breit: breit(o) }), 'fest', [0, breit(o) ? 0.057 : 0.057, 0]]])
        ),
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
  mach(
    'fert-kamera',
    'Prüfplatz mit Kamera',
    'regal',
    'Zukunft: Streiflicht von beiden Seiten, eine Kamera von oben. Sie zeigt Risse, offene Fugen und Schleifkringel; ob das Brett gut ist, entscheidet ein Mensch.',
    {
      masse: () => ({ w: 0.96, d: 0.62, h: 1.52 }),
      frei: () => ({ flaechen: vorn(0.96, 0.62), op: [0, 0.8], lang: 0.6 }),
      technik: () => tech({ kw: 0.1, volt: 230, kg: 32, preis: [1200, 3800] }),
      netze: () => ruhe('kamera', () => lege([[FZELLE.kamera(), 'fest']])),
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
  // ---------------------------------------------------------------- for the catalogue ----------------------------------------------------------------
  const BY = new Map(L.map(M => [M.id, M]));
  const masch = Object.fromEntries(
    L.map(M => [
      M.id,
      {
        id: M.id,
        name: M.name,
        rang: M.rang,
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
    const [unten, oben] = ruhe(T0.id + JSON.stringify(M.wahl ? o : 0) + ':zwei', () =>
      M.zwei ? M.zwei(o) : FNETZ.schneide(M.netze(o), M.auf.z)
    );
    K.phase(1);
    FNETZ.inK(K, unten, 1, M.auf.teile[0]);
    FNETZ.inK(K, oben, 2, M.auf.teile[1]);
    B.phasen = VSWERK.phasen(M.auf);
    for (const c of M.cols || [[-m.w / 2, m.w / 2, -m.d / 2, m.d / 2, 0, m.h]]) K.col(...c);
    K.L.push({
      kat: 'Werkstatt',
      bez: M.name,
      m2: 1,
      einheit: 'Stück',
      eur: round((t.preis[0] + t.preis[1]) / 20) * 10,
      ph: 1,
    });
    B.zE = m.h;
    B.info = Object.assign({ werkstatt: { rang: M.rang, technik: t }, fertigung: M.id }, B.info || {});
    return B;
  }
  const typen = (H, FEST) =>
    L.map(M => {
      const def = Object.fromEntries((M.wahl || []).map(e => [e.k, e.def])),
        A = M.masse(def);
      return {
        id: M.id,
        name: M.name,
        gruppe: 'Werkstatt',
        kind: 'klein',
        text: M.text,
        def: H(Object.assign({ w: A.w, d: A.d, h: A.h, dach: 'pergola', neig: 0, ueb: 0, regen: false }, def)),
        lim: { w: [A.w, A.w], d: [A.d, A.d], h: [A.h, A.h] },
        gr: [],
        fest: FEST,
        wahl: M.wahl || [],
        ok: (o, r) => {
          for (const e of M.wahl || [])
            if (o[e.k] != null && e.opt.some(q => q.id === String(o[e.k]))) r[e.k] = String(o[e.k]);
        },
        passe: r => {
          const m = M.masse(r);
          r.w = m.w;
          r.d = m.d;
          r.h = m.h;
        },
        masch: masch[M.id],
        auf: M.auf, // (vs/vs_werk.js: how it is set up)
      };
    });
  return { typen, klein: Object.fromEntries(L.map(M => [M.id, klein])), masch, KENN: L.map(M => M.id), lege, ANN };
})();
if (typeof window !== 'undefined') window.FERTIGUNG = FERTIGUNG;
