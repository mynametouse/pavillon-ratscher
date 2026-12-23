// ===================== echt-bauen assistent: the program asks, looks round and proposes what really fits (GBASSI, pure) =====================
// Falko, 22.12.2026: „Wenn keine Bilder vorhanden, dann muss die Software Vorschläge machen oder fragen.“ Somebody who has never built
// answers at most five short questions by tapping – or lets the program choose – and gets three buildings that differ in their thought,
// not only in their size. Every one of them is a real construction (GBBAU.build), stands where it fits the house as measured
// (gbau/gb_passung_rein.js) and breaks no rule of the adviser (gbau/gb_regeln.js). Numbers are computed: hours of sun, free depth,
// headroom, price, days of work. What is only assumed is called so.
//   the place („ort“), handed in: { haeuser, tabu: [{ key, name, trifft }], site, items: [{ id, typ, x, y, az, B }], dinge, plants,
//                  sonne: { sommer: [obstacles], winter: [obstacles] }, jahr, werk: B → WERKPLAN | null }  (GBPASSUNG, GPLAN, GPSONNE)
//   the answers („A“): { wofuer, wo: wall id | null, haus: key | null, da: [ids], gross, mittel, typ } – a missing one: „schlag vor“
//   GBASSI.fragen(A)              the questions with their choices as they are now (the sizes' words follow the purpose)
//   GBASSI.waende(ort, o)         every wall as a card: { id, key, haus, name, sommer, winter, tiefe, bis, hoch, geht, grund … }
//                                 (waendeNach: the same as a generator, a wall per step)
//   GBASSI.eignung(w, zweck)      0 … 1: how well a wall suits a purpose · GBASSI.wort(w, zweck) says it in two or three words
//   GBASSI.suche(A, ort, W)       a generator: looks at one building at one wall per step → every proposal that fits (a pool)
//   GBASSI.drei(pool, A, schon)   the three best that differ in thought, without those shown before → { L, neu: begins anew }
//   GBASSI.genau(p, werk)         the proposal with days, difficulty and sentences from its building plan (werk: B → WERKPLAN | null)
//   GBASSI.wunsch(text, W)        a wish in words → answers („Wintergarten mit alten Fenstern für die Oliven“); with a key: kiFrage, pruefeAntwort
// The measures that decide a building („Stimmen diese Maße?“) and the sheet to take along: gbau/gb_assistent_mass.js.
import { GPSONNE } from '../gplan/gp_sonnenkarte.js';
import { GPSUN } from '../gplan/gplan_sun.js';
import { GBKAT } from './gb_katalog.js';
import { GBBAU } from './gb_bau.js';
import { GBLISTE } from './gb_liste.js';
import { GBBUDGET } from './gb_budget.js'; // natur-budget
import { GBREGELN } from './gb_regeln.js';
import { GBPASSREIN as PR } from './gb_passung_rein.js';
import { GBIDAT } from './gb_ideen_daten.js';
import { GBPROJ } from './gb_projekte.js';
export const GBASSI = (() => {
  const { MASS } = PR;
  const de = (v, n = 1) => (+v).toFixed(n).replace('.', ','),
    // a length in metres as one says it: 2,1 m · 2,46 m
    m = (v, n = 2) =>
      de(v, n)
        .replace(/(,\d*?)0+$/, '$1')
        .replace(/,$/, '') + ' m',
    eur = v => (Math.round(v / 10) * 10).toLocaleString('de-DE') + ' €',
    halb = v => Math.round(v * 2) / 2,
    std = v => (halb(v) === 1 ? '1 Stunde' : de(halb(v)).replace(',0', '') + ' Stunden'),
    kl = v => Math.max(0, Math.min(1, v));
  // ---------------------------------------------------------------- the questions ----------------------------------------------------------------
  const ZWECK = [
    { id: 'sitzen', name: 'Sitzen', text: 'Kaffee, Buch, Feierabend' },
    { id: 'pflanzen', name: 'Pflanzen überwintern', text: 'Oliven, Zitronen, Anzucht' },
    { id: 'regen', name: 'Regenschutz', text: 'trocken vor der Tür' },
    { id: 'lager', name: 'Lager, Werkstatt', text: 'Geräte, Holz, Werkbank' },
    { id: 'schlafen', name: 'Schlafen', text: 'ein Zimmer für Gäste' },
    { id: 'schwitzen', name: 'Schwitzen', text: 'Sauna mit Holzofen' },
    { id: 'treff', name: 'Treffpunkt', text: 'die lange Tafel für alle' },
  ];
  const DA = [
    { id: 'holz', name: 'Holz von der eigenen Säge', text: 'Balken und Bretter kosten dann nur Zeit' },
    { id: 'fenster', name: 'Alte Fenster', text: 'Flügel aus einem Abriss' },
    { id: 'steg', name: 'Stegplatten', text: 'leicht, bruchfest, hell' },
    { id: 'glas', name: 'Neues Glas', text: 'klar, schwer, teurer' },
    { id: 'stein', name: 'Steine und Platten', text: 'für Boden und Fundament' },
    { id: 'ziegel', name: 'Dachziegel', text: 'für steile, feste Dächer' },
  ];
  // the sizes in the words of the purpose: small, middle, large
  const GROSS = {
    sitzen: [
      'Für wie viele?',
      ['Zu zweit', 'Bank und Tischchen'],
      ['Zu viert', 'Tisch und Stühle'],
      ['Zu acht', 'die lange Tafel'],
    ],
    pflanzen: [
      'Wie viel soll hinein?',
      ['Ein paar Töpfe', 'bis fünf Kübel'],
      ['Zehn Kübel', 'und ein Stuhl dazwischen'],
      ['Ein Glashaus voll', 'Kübel, Beet und Sitzplatz'],
    ],
    regen: [
      'Wie viel soll trocken sein?',
      ['Nur die Tür', 'ein paar Schritte'],
      ['Tür und Bank', 'dazu ein Fahrrad'],
      ['Die ganze Wand', 'Holz, Räder, Tisch'],
    ],
    lager: [
      'Was kommt hinein?',
      ['Gartengeräte', 'Spaten, Rechen, Kanne'],
      ['Geräte und Mäher', 'dazu Räder und Regale'],
      ['Eine Werkstatt', 'mit Werkbank'],
    ],
    schlafen: [
      'Für wie viele?',
      ['Ein Bett', 'schmal und gemütlich'],
      ['Zwei Betten', 'und ein Schrank'],
      ['Eine Familie', 'mit Tisch und Ofenecke'],
    ],
    schwitzen: [
      'Für wie viele?',
      ['Zu zweit', 'kleine Kabine'],
      ['Zu viert', 'zwei Bänke'],
      ['Zu sechst', 'mit Platz zum Ruhen'],
    ],
    treff: [
      'Für wie viele?',
      ['Bis vier', 'ein runder Tisch'],
      ['Bis acht', 'eine Tafel'],
      ['Mehr als acht', 'alle auf einmal'],
    ],
  };
  // time and money together: how large the project may be – what it may cost, how many days four people work on it
  const MITTEL = [
    { id: 'klein', name: 'Klein', text: 'ein, zwei Wochenenden, bis etwa 800 €', eur: 800, tage: 4.5 },
    { id: 'mittel', name: 'Mittel', text: 'ein paar Wochenenden, bis etwa 2.500 €', eur: 2500, tage: 10 },
    { id: 'gross', name: 'Groß', text: 'ein ganzer Sommer, gern auch mehr', eur: 1e9, tage: 1e9 },
  ];
  const STUFE = { klein: 0, mittel: 1, gross: 2 };
  function fragen(A = {}) {
    const g = GROSS[A.wofuer] || [
      'Wie groß?',
      ['Klein', 'für ein, zwei Leute'],
      ['Mittel', 'für vier'],
      ['Groß', 'für alle zusammen'],
    ];
    return [
      {
        id: 'wofuer',
        kurz: 'Wofür',
        titel: 'Was soll es werden?',
        hilfe: 'Ein Tipp genügt. Alles lässt sich später ändern.',
        wahl: ZWECK,
      },
      {
        id: 'wo',
        kurz: 'Wo',
        titel: A.haus ? 'An welcher Seite?' : 'An welcher Wand?',
        hilfe: 'Dieselben Nummern stehen im Garten zum Antippen.',
      },
      {
        id: 'da',
        kurz: 'Material',
        titel: 'Was hast du schon?',
        hilfe: 'Mehreres geht. Es macht den Bau günstiger.',
        mehrere: true,
        wahl: DA,
      },
      {
        id: 'gross',
        kurz: 'Größe',
        titel: g[0],
        hilfe: 'Was nicht ganz passt, wird etwas kleiner.',
        wahl: ['klein', 'mittel', 'gross'].map((id, i) => ({ id, name: g[i + 1][0], text: g[i + 1][1] })),
      },
      {
        id: 'mittel',
        kurz: 'Aufwand',
        titel: 'Wie viel Zeit und Geld?',
        hilfe: 'Gerechnet zu viert, Material nach Preisen von 2026.',
        wahl: MITTEL,
      },
    ];
  }
  // the first question without an answer | null (an answer „schlag vor“ is null, an open one undefined)
  const offen = A => fragen(A).find(f => A[f.id] === undefined) || null;
  // ---------------------------------------------------------------- the houses in words ----------------------------------------------------------------
  const HAUS = {
    bungalow: ['m', 'des Bungalows'],
    holzhaus: ['n', 'des Holzhauses'],
    washhouse: ['n', 'des Waschhauses'],
    greenhouse: ['n', 'des Gewächshauses'],
    carport: ['m', 'des Carports'],
    garage: ['f', 'der Garage'],
    werkstatt: ['f', 'der Werkstatt'],
    pavillon: ['m', 'des Pavillons'],
  };
  const vom = (key, name) => (HAUS[key] ? (HAUS[key][0] === 'f' ? 'von der ' : 'vom ') + name : 'von „' + name + '“');
  const des = (key, name) => (HAUS[key] ? HAUS[key][1] : 'von „' + name + '“');
  const RICHT = ['Nord', 'Nordost', 'Ost', 'Südost', 'Süd', 'Südwest', 'West', 'Nordwest'];
  const grad = n => ((Math.atan2(n[0], n[1]) * 180) / Math.PI + 360) % 360,
    richtung = g => RICHT[Math.round(GPSUN.wahr(g) / 45) % 8]; // (lage: the true heading)
  // ---------------------------------------------------------------- the walls ----------------------------------------------------------------
  const segD = (p, a, b) => {
    const ux = b[0] - a[0],
      uy = b[1] - a[1],
      l2 = ux * ux + uy * uy,
      t = l2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * ux + (p[1] - a[1]) * uy) / l2)) : 0;
    return Math.hypot(a[0] + ux * t - p[0], a[1] + uy * t - p[1]);
  };
  const WEIT = 8, // how far one looks
    SCHRITT = 0.25;
  // what stands before a wall: marched outward from every quarter metre of it → [{ s, t, bis }]
  function strahlen(ort, h, W) {
    const S = ort.site || {},
      L = Math.hypot(W.b[0] - W.a[0], W.b[1] - W.a[1]),
      e = [(W.b[0] - W.a[0]) / L, (W.b[1] - W.a[1]) / L],
      nah = p => Math.hypot(p[0] - W.a[0] - (e[0] * L) / 2, p[1] - W.a[1] - (e[1] * L) / 2) < L / 2 + WEIT + 6,
      bauten = (S.buildings || []).filter(b => b.key !== h.key && b.foot && b.foot.some(nah)),
      geplant = (ort.items || []).filter(
        it => it.B && !it.B.facts.flaeche && 'p:' + it.id !== h.key && nah([it.x, it.y])
      ),
      P2 = geplant.map(it => ({ name: it.B.facts.name, foot: GBREGELN.corners(it, GBREGELN.wallRect(it.B)) })),
      baeume = (S.trees || []).filter(nah),
      out = [];
    for (let s = SCHRITT / 2; s < L; s += SCHRITT) {
      let t = 0.3,
        bis = '';
      for (; t <= WEIT && !bis; t += 0.1) {
        const p = [W.a[0] + e[0] * s + W.n[0] * t, W.a[1] + e[1] * s + W.n[1] * t],
          b = bauten.find(q => GBREGELN.inP(p, q.foot)) || P2.find(q => GBREGELN.inP(p, q.foot));
        if (b) bis = b.name;
        else if (S.boundary && !GBREGELN.inP(p, S.boundary)) bis = 'Grenze';
        else if (S.brook && S.brook(p[0], p[1]) < 5) bis = 'Bach';
        else if (baeume.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.45)) bis = 'Baum';
      }
      out.push({ s, t: bis ? Math.max(0, t - 0.1) : WEIT, bis });
    }
    return out;
  }
  // the hours of sun where one would sit before the wall: 21 June and 21 December, 1 m over the ground
  const TAGE = { sommer: [6, 21], winter: [12, 21] };
  const LAUF = new Map();
  function sonne(ort, x, y) {
    const out = {};
    for (const [k, [mo, d]] of Object.entries(TAGE)) {
      const j = ort.jahr || 2026,
        key = k + j;
      if (!LAUF.has(key)) LAUF.set(key, GPSONNE.lauf({ y: j, m: mo, d }, { schritt: 20 }));
      const q = GPSONNE.punkt(x, y, { y: j, m: mo, d }, (ort.sonne && ort.sonne[k]) || [], {
        lauf: LAUF.get(key),
        z0: 1,
      });
      out[k] = halb(q.h);
      if (k === 'sommer') out.abend = q.zeiten.some(z => z[1] >= 19 && z[1] - Math.max(z[0], 17) > 0.9);
    }
    return out;
  }
  const DAVOR = { Grenze: 'davor liegt die Grenze', Bach: 'davor liegt der Bach', Baum: 'davor steht ein Baum' };
  // how far along c → d the line a – b is met (metres, 9: not at all)
  function segX(a, b, c, d) {
    const r = [b[0] - a[0], b[1] - a[1]],
      s = [d[0] - c[0], d[1] - c[1]],
      k = r[0] * s[1] - r[1] * s[0];
    if (Math.abs(k) < 1e-9) return 9;
    const u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / k,
      t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / k;
    return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? u * Math.hypot(s[0], s[1]) : 9;
  }
  // what a wall is called („Südgiebel“, „Westwand“)
  const wandname = W => {
    const l = Math.hypot(W.b[0] - W.a[0], W.b[1] - W.a[1]);
    return richtung(grad(W.n)) + (W.R && PR.artOf(W.R, l / 2, Math.min(l, 3)) === 'giebel' ? 'giebel' : 'wand');
  };
  const NIE = { glas: 'an Glas und dünnen Profilen hält nichts', blech: 'eine Blechwand trägt nichts' };
  // o: { haus: only the walls of this house, nurZahl: without sun (tests) }
  function* waendeNach(ort, o = {}) {
    const L = [],
      von = (ort.haeuser || []).filter(h => !o.haus || h.key === o.haus).reduce((n, h) => n + (h.W || []).length, 0);
    let nr = 0;
    for (const h of ort.haeuser || []) {
      if (o.haus && h.key !== o.haus) continue;
      for (const [i, W] of (h.W || []).entries()) {
        yield { n: ++nr, von };
        const l = Math.hypot(W.b[0] - W.a[0], W.b[1] - W.a[1]),
          R = W.R;
        if (!R || l < 0.8) continue;
        const e = [(W.b[0] - W.a[0]) / l, (W.b[1] - W.a[1]) / l],
          g = grad(W.n),
          f = PR.first(R),
          b = Math.min(l, 3),
          S = strahlen(ort, h, W),
          n = Math.max(1, Math.round(b / SCHRITT));
        // the deepest free strip three metres wide (or as wide as the wall)
        let best = null;
        for (let k = 0; k + n <= S.length || !k; k++) {
          const Q = S.slice(k, k + n),
            q = Q.reduce((a, c) => (c.t < a.t ? c : a), Q[0]),
            s = (Q[0].s + Q[Q.length - 1].s) / 2,
            c = Math.abs(s - (f ? f.s : l / 2));
          if (!best || q.t > best.t + 0.05 || (q.t > best.t - 0.05 && c < best.c)) best = { t: q.t, bis: q.bis, s, c };
        }
        const wi = PR.wirt(R, W, best.s, b, 1.5),
          frei = wi.uk.filter(q => Math.abs(q[0]) <= b / 2 && q[1] < MASS.LEER).map(q => q[1]),
          p = [W.a[0] + e[0] * best.s + W.n[0] * 1.3, W.a[1] + e[1] * best.s + W.n[1] * 1.3],
          w = {
            id: h.key + ':' + i,
            key: h.key,
            haus: h.name,
            nr: i,
            W,
            L: l,
            grad: g,
            richtung: richtung(g),
            art: wi.art,
            wand: W.art,
            name: (l < 1.6 ? 'schmale ' : '') + richtung(g) + (wi.art === 'giebel' ? 'giebel' : 'wand'),
            weiblich: wi.art !== 'giebel',
            s: best.s,
            m: [W.a[0] + e[0] * best.s, W.a[1] + e[1] * best.s],
            n: W.n,
            e,
            tiefe: Math.round(best.t * 10) / 10,
            bis: best.bis,
            vor: wi.vor,
            hoch: frei.length ? Math.min(...frei) : 0,
            first: f ? f.z : 0,
            tuer: (W.oeff || []).some(q => q.tuer),
            fenster: (W.oeff || []).filter(q => !q.tuer).length,
            geht: true,
            grund: '',
            nur: '', // what is possible here only: 'frei'
          };
        // the garden path before it: what is built there gives it a bend
        w.weg = Math.min(
          9,
          ...((ort.site && ort.site.paths) || [])
            .map(q => q.pts || q)
            .flatMap(q => q.slice(1).map((z, k) => segX(q[k], z, w.m, [w.m[0] + w.n[0] * 6, w.m[1] + w.n[1] * 6])))
        );
        if (l < 1.6) w.grund = 'zu schmal: ' + m(l, 1);
        else if (best.t < 1.9) w.grund = `${DAVOR[best.bis] || 'davor steht ' + best.bis} (${m(best.t, 1)})`;
        w.geht = !w.grund;
        if (NIE[W.art]) w.nur = NIE[W.art];
        Object.assign(w, w.geht && !o.nurZahl ? sonne(ort, p[0], p[1]) : { sommer: 0, winter: 0, abend: false });
        L.push(w);
      }
    }
    return L;
  }
  const fertig = g => {
    let r = g.next();
    while (!r.done) r = g.next();
    return r.value;
  };
  const waende = (ort, o) => fertig(waendeNach(ort, o));
  // how well a wall suits a purpose, 0 … 1 – and why, in a few words
  function eignung(w, zweck) {
    if (!w.geht) return 0;
    const platz = kl((w.tiefe - 1.6) / 2.4),
      sommer = kl(w.sommer / 8),
      winter = kl(w.winter / 5.5),
      E = {
        pflanzen: 0.75 * winter + 0.25 * sommer,
        sitzen: 0.55 * sommer + (w.abend ? 0.3 : 0) + (w.tuer ? 0.15 : 0),
        treff: 0.45 * sommer + (w.abend ? 0.25 : 0) + 0.3 * kl((w.tiefe - 2.5) / 3),
        regen: (w.tuer ? 0.75 : 0.35) + 0.25 * kl(w.L / 4),
        lager: 0.55 + 0.45 * (1 - 0.6 * winter - 0.4 * sommer),
        schlafen: 0.5 + 0.3 * sommer + 0.2 * kl((w.tiefe - 3) / 3),
        schwitzen: 0.45 + 0.25 * (w.abend ? 1 : 0) + 0.3 * kl((w.tiefe - 3) / 3),
      },
      v = E[zweck] === undefined ? 0.5 * sommer + 0.25 * winter + (w.tuer ? 0.25 : 0) : E[zweck];
    return kl(v * (0.35 + 0.65 * platz) * (w.nur ? 0.55 : w.wand === 'pfosten' ? 0.6 : 1) * (w.L < 2.2 ? 0.75 : 1));
  }
  function wort(w, zweck) {
    if (!w.geht) return w.grund;
    if (zweck === 'pflanzen')
      return w.winter >= 5 ? 'viel Wintersonne' : w.winter >= 2.5 ? 'etwas Wintersonne' : 'im Winter fast nur Schatten';
    if (zweck === 'regen') return w.tuer ? 'hier ist die Tür' : 'ohne Tür';
    if (zweck === 'lager') return w.sommer <= 6 ? 'schattig, gut fürs Lager' : 'zu schade fürs Lager: viel Sonne';
    if (w.abend && w.sommer >= 5) return 'Abendsonne';
    if (w.sommer >= 9) return 'viel Sonne';
    if (w.sommer >= 5) return 'gute Sonne';
    return w.sommer > 0 ? 'wenig Sonne' : 'Schatten';
  }
  // ---------------------------------------------------------------- the thoughts ----------------------------------------------------------------
  // Each idea: gr – its thought (three proposals have three), typ of the catalogue, form – how it meets the house (gbau/gb_passung_rein.js)
  // or 'garten' (on its own in the garden, beside the wall), fuer – how well it serves a purpose, mag – what it can use of what is
  // there, o(c) – its options, warum(c), aber(c): why it is good here, what is honestly bad about it.
  // c: { A, w (the wall's card), B, F (how passung built it), S (its price), T (its days), an, vom, des, ab (the way to the house) … }
  const hat = (A, k) => (A.da || []).includes(k);
  const FROST =
      'Ohne Heizung bleibt es nachts nur 3 bis 5 Grad wärmer als draußen. Bei strengem Frost brauchen Oliven und Zitronen einen Frostwächter.',
    HEISS = 'Unter dem hellen Dach wird es im Juli heiß. Lüftungsklappen und ein Sonnentuch gehören dazu.',
    sommersonne = c =>
      c.w.sommer >= 4 ? ` Im Juni ${std(c.w.sommer)} Sonne${c.w.abend ? ', auch am Abend' : ''}.` : '',
    wintersonne = c => (c.w.winter >= 2 ? ` Selbst im Dezember scheint hier ${std(c.w.winter)} die Sonne.` : '');
  const wgo = c => ({
    wgwand: hat(c.A, 'fenster') ? 'fluegel' : hat(c.A, 'glas') ? 'glas' : hat(c.A, 'steg') ? 'steg' : 'glas',
    wgdach: hat(c.A, 'glas') && !hat(c.A, 'steg') && !c.krone && c.A.mittel === 'gross' ? 'vsg' : 'steg',
    wgboden: hat(c.A, 'stein') || c.zweck === 'pflanzen' ? 'platten' : hat(c.A, 'holz') ? 'dielen' : 'platten',
  });
  const DECK = c => (hat(c.A, 'ziegel') ? 'ziegel' : 'schindel');
  const IDEEN = [
    {
      id: 'wg-giebel',
      gr: 'giebel',
      typ: 'anbau-wintergarten',
      form: 'giebel',
      name: 'Wintergarten unter dem Giebel',
      gedanke: 'Dach unter Dach',
      fuer: { pflanzen: 1, sitzen: 0.92, treff: 0.55 },
      mag: ['holz', 'fenster', 'steg', 'glas', 'stein'],
      o: c => Object.assign({ wa: c.stufe > 0 }, wgo(c)),
      warum: c =>
        `Sein Satteldach läuft unter dem Dachrand ${c.des} entlang, First unter First. Am Haus wird nichts abgesägt, in der Mitte sind ${m(c.B.facts.anbau.mitte)} Platz zum Stehen.` +
        (c.zweck === 'pflanzen' ? wintersonne(c) : ''),
      aber: c => (c.zweck === 'pflanzen' ? FROST : HEISS),
    },
    {
      id: 'wg-wand',
      gr: 'glas-wand',
      typ: 'anbau-wintergarten',
      form: 'pult',
      name: 'Glashaus an der Wand',
      gedanke: 'Die Wand hält den Wind ab',
      fuer: { pflanzen: 0.95, sitzen: 0.8, treff: 0.4 },
      mag: ['holz', 'glas', 'stein'],
      o: () => ({}),
      warum: c =>
        `Es lehnt ${c.an}, das Dach endet unter dem Dachrand. Rückwand und Haus halten den kalten Wind ab.` +
        wintersonne(c),
      aber: c =>
        c.B.facts.anbau.licht < 2.05
          ? `Vorn ist es nur ${m(c.B.facts.anbau.licht)} hoch. Große Pflanzen stehen besser hinten.`
          : c.zweck === 'pflanzen'
            ? FROST
            : HEISS,
    },
    {
      id: 'wg-frei',
      gr: 'glas-frei',
      typ: 'anbau-wintergarten',
      form: 'frei',
      name: 'Glashaus frei davor',
      gedanke: 'Auf eigenen Füßen',
      fuer: { pflanzen: 0.85, sitzen: 0.72, treff: 0.45 },
      mag: ['holz', 'glas', 'stein'],
      o: () => ({}),
      warum: c =>
        `Es steht ${m(c.F.fuge, 1)} vor der Wand und berührt das Haus nirgends. An Wand und Dachrinne kommst du weiter heran.` +
        wintersonne(c),
      aber: () => 'Vom Haus hinüber geht es durch den Regen, und zum Windschutz fehlt die Hauswand.',
    },
    {
      id: 'gewaechshaus',
      weit: 2.5,
      gr: 'glas-garten',
      typ: 'gewaechshaus',
      form: 'garten',
      name: 'Gewächshaus im Garten',
      gedanke: 'Licht von allen Seiten',
      fuer: { pflanzen: 0.88 },
      mag: ['holz', 'glas'],
      o: () => ({}),
      warum: c =>
        `Es steht ${c.ab} für sich und bekommt im Juni ${std(c.so.sommer)}, im Dezember ${std(c.so.winter)} Sonne. Jede Seite ist Glas.`,
      aber: () => 'Zum Sitzen ist es zu schwül und zu eng. Und ohne Heizung schützt es nur vor leichtem Frost.',
    },
    {
      id: 'orangerie',
      weit: 2.5,
      gr: 'orangerie',
      typ: 'orangerie',
      form: 'garten',
      name: 'Orangerie',
      gedanke: 'Ein Glashaus zum Wohnen',
      fuer: { pflanzen: 0.8, treff: 0.62, sitzen: 0.55 },
      mag: ['holz', 'glas', 'stein'],
      gross: true,
      o: () => ({}),
      warum: c =>
        `Hohe Fenster, ${m(c.B.facts.first, 1)} bis zum First, Platz für große Kübel und einen Tisch. Sie steht ${c.ab} in der Sonne.`,
      aber: c => `Das größte Vorhaben von allen: etwa ${eur(c.S.v)} und ${tage(c.T)} Arbeit.`,
    },
    {
      id: 'quartier',
      gr: 'raum',
      typ: 'anbau-raum',
      form: 'giebel|pult|frei',
      name: 'Helles Winterquartier',
      gedanke: 'Wände statt Glas',
      fuer: { pflanzen: 0.62 },
      mag: ['holz', 'fenster', 'ziegel'],
      o: () => ({ fenster: 'zwei', tuer: 'glas' }),
      warum: c =>
        `Ein Raum aus Holz mit zwei Fenstern und Glastür${c.F.form === 'frei' ? `, ${m(c.F.fuge, 1)} vor der Wand` : ''}. Seine Wände lassen sich dämmen, das hält den Frost länger ab als Glas.`,
      aber: () => 'Weniger Licht: Oliven und Oleander kommen damit durch den Winter, Zitronen werfen eher Blätter ab.',
    },
    {
      id: 'veranda-giebel',
      gr: 'giebel',
      typ: 'anbau-veranda',
      form: 'giebel',
      name: 'Veranda unter dem Giebel',
      gedanke: 'Dach unter Dach',
      fuer: { sitzen: 1, treff: 0.88, regen: 0.74 },
      mag: ['holz'],
      o: () => ({}),
      warum: c =>
        `Holzdeck mit Satteldach, First unter First: ${m(c.B.facts.anbau.mitte)} hoch in der Mitte, und am Haus wird nichts abgesägt.` +
        (c.tuer ? ' Aus der Tür trittst du direkt ins Trockene.' : '') +
        sommersonne(c),
      aber: c =>
        c.B.facts.anbau.licht < 1.95
          ? `An den Seiten ist das Dach nur ${m(c.B.facts.anbau.licht)} hoch: Hinein geht es von vorn.`
          : 'Sie ist an drei Seiten offen. Bei Wind und Schlagregen wird es ungemütlich.',
    },
    {
      id: 'veranda',
      gr: 'veranda',
      typ: 'anbau-veranda',
      form: 'pult',
      name: 'Veranda an der Wand',
      gedanke: 'Boden und Dach in einem',
      fuer: { sitzen: 1, treff: 0.88, regen: 0.7 },
      mag: ['holz'],
      o: () => ({}),
      warum: c =>
        (c.tuer
          ? 'Aus der Tür direkt aufs Holzdeck: trocken sitzen, den Garten vor dir.'
          : 'Holzdeck und Dach in einem: ein fester Platz im Trockenen, vorn der Garten.') + sommersonne(c),
      aber: c =>
        c.fenster
          ? 'Das Dach nimmt den Fenstern dahinter Licht.'
          : 'Sie ist an drei Seiten offen. Bei Wind und Schlagregen wird es ungemütlich.',
    },
    {
      id: 'veranda-auf',
      gr: 'veranda',
      typ: 'anbau-veranda',
      form: 'auf',
      name: 'Veranda auf dem Dachrand',
      gedanke: 'Das Hausdach läuft weiter',
      fuer: { sitzen: 0.97, treff: 0.86, regen: 0.66 },
      mag: ['holz'],
      o: () => ({}),
      warum: c =>
        `${c.zuTief} Deshalb sitzt das neue Dach auf Haltern darüber, und du stehst mit ${m(c.B.facts.anbau.licht)} aufrecht.` +
        sommersonne(c),
      aber: () =>
        'Die Halter gehen durch die Deckung des Hauses. Jede Stelle muss dicht werden, und die Sparren sieht sich vorher ein Zimmermann an.',
    },
    {
      id: 'veranda-frei',
      gr: 'dach-frei',
      typ: 'anbau-veranda',
      form: 'frei',
      name: 'Überdachtes Deck davor',
      gedanke: 'Auf eigenen Füßen',
      fuer: { sitzen: 0.8, treff: 0.8, regen: 0.45 },
      mag: ['holz'],
      o: () => ({}),
      warum: c =>
        `Holzdeck mit Dach auf eigenen Pfosten, ${m(c.F.fuge, 1)} vor der Wand. Am Haus wird nichts angeschraubt, und die Fenster behalten ihr Licht.`,
      aber: () => 'Zwischen Haus und Deck tropft es, und hinten fehlt die Wand zum Anlehnen.',
    },
    {
      id: 'vordach-giebel',
      gr: 'giebel',
      typ: 'anbau-vordach',
      form: 'giebel',
      name: 'Vordach unter dem Giebel',
      gedanke: 'Dach unter Dach',
      fuer: { regen: 1, lager: 0.5, sitzen: 0.6 },
      mag: ['holz'],
      o: () => ({}),
      warum: c =>
        `Ein kleines Satteldach unter dem Dachrand ${c.des}, ${m(c.B.facts.anbau.mitte)} hoch in der Mitte.` +
        (c.tuer ? ' Trocken bis zur Tür, auch mit vollen Händen.' : ' Trockener Platz für Bank, Räder oder Brennholz.'),
      aber: c =>
        c.B.facts.anbau.licht < 1.95
          ? `An den Seiten bleiben nur ${m(c.B.facts.anbau.licht)}: Durchgehen kann man in der Mitte.`
          : 'Der Boden bleibt Wiese, bis du Platten legst.',
    },
    {
      id: 'vordach',
      gr: 'vordach',
      typ: 'anbau-vordach',
      form: 'pult',
      name: 'Vordach',
      gedanke: 'Nur ein Dach',
      fuer: { regen: 1, lager: 0.5, sitzen: 0.55 },
      mag: ['holz'],
      o: () => ({}),
      warum: c =>
        c.tuer
          ? 'Trocken bis zur Tür: Schlüssel suchen, Schuhe ausziehen, Holz holen, ohne nass zu werden.'
          : 'Ein Balken an der Wand, vorn Pfosten, darüber das Dach: trockener Platz für Bank, Räder oder Brennholz.',
      aber: () => 'Es ist nur ein Dach. Der Boden bleibt Wiese, bis du Platten legst.',
    },
    {
      id: 'vordach-auf',
      gr: 'vordach',
      typ: 'anbau-vordach',
      form: 'auf',
      name: 'Vordach auf dem Dachrand',
      gedanke: 'Über die niedrige Traufe hinweg',
      fuer: { regen: 0.96, lager: 0.45, sitzen: 0.5 },
      mag: ['holz'],
      o: () => ({}),
      warum: c => `${c.zuTief} Auf Haltern über dem Dachrand bleiben ${m(c.B.facts.anbau.licht)} zum Durchgehen.`,
      aber: () =>
        'Die Halter gehen durch die Deckung des Hauses. Jede Stelle muss dicht werden, und die Sparren sieht sich vorher ein Zimmermann an.',
    },
    {
      id: 'vordach-frei',
      gr: 'dach-frei',
      typ: 'anbau-vordach',
      form: 'frei',
      name: 'Schutzdach frei davor',
      gedanke: 'Auf eigenen Füßen',
      fuer: { regen: 0.6, lager: 0.42 },
      mag: ['holz'],
      o: () => ({}),
      warum: c => `Vier Pfosten und ein Dach, ${m(c.F.fuge, 1)} vor der Wand. Am Haus bleibt alles, wie es ist.`,
      aber: () => 'Zwischen Haus und Dach bleibt ein Spalt: Die letzten Schritte bis zur Tür sind nass.',
    },
    {
      id: 'pavillon',
      weit: 3.5,
      gr: 'pavillon',
      typ: 'sitzpavillon',
      form: 'garten',
      name: 'Offener Pavillon',
      gedanke: 'Ein Dach mitten im Garten',
      fuer: { treff: 1, sitzen: 0.82, regen: 0.4 },
      mag: ['holz', 'ziegel'],
      o: c => ({ deck: DECK(c) }),
      warum: c =>
        `Ein festes Dach auf vier Pfosten, ${c.ab}: Platz für den Tisch und Blick nach allen Seiten.` +
        (c.so.sommer >= 4 ? ` Ringsum im Juni ${std(c.so.sommer)} Sonne.` : ''),
      aber: () => 'Vom Haus sind es ein paar Schritte durch den Regen, und bei Schlagregen wird der Rand nass.',
    },
    {
      id: 'pergola',
      weit: 2.5,
      gr: 'pergola',
      typ: 'pergola',
      form: 'garten',
      name: 'Pergola zum Bewachsen',
      gedanke: 'Laub statt Dach',
      fuer: { sitzen: 0.78, treff: 0.75 },
      mag: ['holz'],
      o: () => ({}),
      warum: c =>
        `Pfosten, Balken und Wein darüber: im Sommer Schatten, im Winter Licht. Mit ${eur(c.S.v)} der günstigste feste Platz.`,
      aber: () => 'Regen kommt durch. Und bis der Wein das Dach schließt, vergehen etwa drei Sommer.',
    },
    {
      id: 'deck',
      gr: 'deck',
      typ: 'holzdeck',
      form: 'garten',
      name: 'Erst nur die Terrasse',
      gedanke: 'Klein anfangen',
      fuer: { sitzen: 0.6, treff: 0.5 },
      mag: ['holz', 'stein'],
      nah: true,
      o: () => ({}),
      warum: c =>
        `Ein Holzdeck, ${c.ab}: für ${eur(c.S.v)} sitzt du schon diesen Sommer draußen. Ein Dach kann später darüber.`,
      aber: () => 'Ohne Dach bleibt bei Regen nur das Haus, und nasses Holz ist rutschig.',
    },
    {
      id: 'steinterrasse',
      gr: 'stein',
      weit: 2,
      typ: 'hangterrasse',
      form: 'garten',
      name: 'Terrasse aus Naturstein',
      gedanke: 'Stein statt Holz',
      nur: ['stein'],
      fuer: { sitzen: 0.66, treff: 0.72 },
      mag: ['stein'],
      o: () => ({}),
      warum: c =>
        `Eine Stufe höher sitzen, ${c.ab}: Trockenmauern ohne Mörtel, Platten in Splitt. Hält länger als jedes Holz und braucht keinen Anstrich.`,
      aber: () => 'Schwere Arbeit: Jeder Stein geht durch die Hände. Und ein Dach hat sie nicht.',
    },
    {
      id: 'raum-giebel',
      gr: 'giebel',
      typ: 'anbau-raum',
      form: 'giebel',
      name: 'Raum unter dem Giebel',
      gedanke: 'Dach unter Dach',
      fuer: { lager: 0.93, schlafen: 0.95 },
      mag: ['holz', 'fenster', 'stein'],
      o: c => ({
        fenster: c.zweck === 'schlafen' ? 'zwei' : 'eins',
        tuer: c.zweck === 'schlafen' ? 'glas' : c.stufe > 0 ? 'doppel' : 'einfach',
      }),
      warum: c =>
        `Wände aus Brettern und ein Satteldach unter dem Dachrand ${c.des}: ${de(c.B.facts.innen)} m² innen, ${m(c.B.facts.anbau.mitte)} hoch in der Mitte. Am Haus wird nichts abgesägt.`,
      aber: c =>
        `An den Seitenwänden ist er nur ${m(c.B.facts.anbau.licht)} hoch.` +
        (c.zweck === 'schlafen'
          ? ' Und ungedämmt taugt er nur für warme Nächte.'
          : ' Hohe Regale stehen besser an der Hauswand.'),
    },
    {
      id: 'raum',
      gr: 'raum',
      typ: 'anbau-raum',
      form: 'pult',
      name: 'Raum am Haus',
      gedanke: 'Ein Zimmer mehr',
      fuer: { lager: 0.95, schlafen: 0.95 },
      mag: ['holz', 'fenster', 'stein'],
      o: c => ({
        fenster: c.zweck === 'schlafen' ? 'zwei' : 'eins',
        tuer: c.zweck === 'schlafen' ? 'glas' : c.stufe > 0 ? 'doppel' : 'einfach',
      }),
      warum: c =>
        `Vier eigene Wände unter dem Dachrand, ${de(c.B.facts.innen)} m² innen, mit eigener Tür. Zum Haus bleibt keine Lücke, in der Laub fault.`,
      aber: c =>
        c.zweck === 'schlafen'
          ? 'Ungedämmt nur etwas für warme Nächte. Und ein Aufenthaltsraum braucht 3 m Abstand zur Grenze.'
          : c.B.facts.anbau.licht < 2.05
            ? `Vorn ist er nur ${m(c.B.facts.anbau.licht)} hoch: Ein hohes Regal passt nur hinten hinein.`
            : 'Du gehst außen herum, eine Tür ins Haus gehört nicht dazu.',
    },
    {
      id: 'raum-frei',
      gr: 'raum-frei',
      typ: 'anbau-raum',
      form: 'frei',
      name: 'Raum frei davor',
      gedanke: 'Auf eigenen Füßen',
      fuer: { lager: 0.8, schlafen: 0.82 },
      mag: ['holz', 'fenster', 'stein'],
      o: c => ({
        fenster: c.zweck === 'schlafen' ? 'zwei' : 'eins',
        tuer: c.zweck === 'schlafen' ? 'glas' : c.stufe > 0 ? 'doppel' : 'einfach',
      }),
      warum: c =>
        `Eigene Wände, eigenes Dach, ${m(c.F.fuge, 1)} vor dem Haus: volle Höhe innen, und am Haus wird nichts angefasst.`,
      aber: () => 'Der Gang zwischen Haus und Raum will jeden Herbst vom Laub befreit werden.',
    },
    {
      id: 'schuppen',
      gr: 'schuppen',
      typ: 'schuppen',
      form: 'garten',
      name: 'Geräteschuppen',
      gedanke: 'Klein, schnell, fertig',
      fuer: { lager: 0.9 },
      mag: ['holz', 'stein'],
      o: c => ({ fund: hat(c.A, 'stein') ? 'platten' : 'punkt' }),
      warum: c =>
        `In ${inTagen(c.T)} aufgestellt, ${c.ab}. Alles hat seinen Platz, und abschließen lässt er sich auch.`,
      aber: c => `Zum Arbeiten zu klein: Auf ${m(c.B.o.w, 1)} × ${m(c.B.o.d, 1)} passt keine Werkbank.`,
    },
    {
      id: 'holzlager',
      gr: 'holzlager',
      typ: 'holzlager',
      form: 'garten',
      name: 'Holzlager',
      gedanke: 'Luft statt Wände',
      fuer: { lager: 0.72 },
      mag: ['holz'],
      o: () => ({}),
      warum: c =>
        `Latten statt Bretterwände: Der Wind trocknet das Holz, das Dach hält den Regen ab. Mit ${eur(c.S.v)} und ${inTagen(c.T)} ist es getan.`,
      aber: () => 'Es ist offen: Werkzeug und Mäher sind hier nicht sicher.',
    },
    {
      id: 'werkstatt',
      gr: 'haus',
      typ: 'pulthaus',
      form: 'garten',
      name: 'Werkstatt mit breiter Tür',
      gedanke: 'Ein Haus zum Arbeiten',
      fuer: { lager: 0.82 },
      mag: ['holz', 'fenster'],
      gross: true,
      o: () => ({ tuer: 'doppel', fenster: 'zwei', innen: 'leer' }),
      warum: c =>
        `${de(c.B.facts.innen)} m² mit Doppeltür: Lange Bretter kommen hinein, und die Werkbank steht am Fenster.`,
      aber: c => `Ein ganzes Haus: etwa ${tage(c.T)} Arbeit, und ohne Stromanschluss brauchst du Akkuwerkzeug.`,
    },
    {
      id: 'gaestehaus',
      weit: 4,
      gr: 'haus',
      typ: 'pulthaus',
      form: 'garten',
      name: 'Gästehaus mit Pultdach',
      gedanke: 'Ein Haus für sich',
      fuer: { schlafen: 0.92, sitzen: 0.35 },
      mag: ['holz', 'fenster'],
      o: () => ({ fenster: 'zwei', tuer: 'glas' }),
      warum: c =>
        `${de(c.B.facts.innen)} m² mit eigener Tür, ${c.ab}: Gäste haben ihre Ruhe und die Morgensonne für sich.`,
      aber: () => 'Ungedämmt nur etwas für warme Nächte. Zum Waschen gehen Gäste hinüber.',
    },
    {
      id: 'laube-veranda',
      weit: 4,
      gr: 'laube',
      typ: 'laube-veranda',
      form: 'garten',
      name: 'Laube mit Veranda',
      gedanke: 'Drinnen und draußen',
      fuer: { schlafen: 0.86, sitzen: 0.68, treff: 0.72 },
      mag: ['holz', 'fenster', 'ziegel'],
      gross: true,
      o: c => ({ deck: DECK(c) }),
      warum: c =>
        `Ein Zimmer und ein überdachter Platz davor unter einem Dach, ${c.ab}. Bei Regen rückst du einfach zurück.`,
      aber: c => `Zwei Bauten in einem: etwa ${tage(c.T)} Arbeit.`,
    },
    {
      id: 'blockhaus',
      weit: 4,
      gr: 'block',
      typ: 'blockhaus',
      form: 'garten',
      name: 'Blockbohlenhaus',
      gedanke: 'Bohle auf Bohle',
      fuer: { schlafen: 0.8, lager: 0.5 },
      mag: ['holz', 'ziegel'],
      o: c => ({ deck: DECK(c), innen: c.zweck === 'schlafen' ? 'laube' : 'leer' }),
      warum: () =>
        'Die Bohlen greifen ineinander und sind Wand und Verkleidung zugleich. Kein Rahmen, kein Zuschnitt auf Gehrung.',
      aber: () => 'Das Holz setzt sich im ersten Jahr um einige Zentimeter: Türen und Fenster brauchen oben Luft.',
    },
    {
      id: 'kubus',
      weit: 4,
      gr: 'kubus',
      typ: 'kubus',
      form: 'garten',
      name: 'Kubus mit Gründach',
      gedanke: 'Die Wiese wächst weiter',
      fuer: { schlafen: 0.72, sitzen: 0.4, lager: 0.45 },
      mag: ['holz'],
      o: () => ({}),
      warum: () => 'Flach und ruhig, oben blüht es. Das Gründach hält Regen zurück und den Raum im Sommer kühl.',
      aber: c =>
        `Nass wiegt das Dach rund ${de(c.B.facts.dach * 0.095)} t. Die Balken rechnet vorher ein Zimmermann nach.`,
    },
    {
      id: 'sauna',
      gr: 'sauna',
      typ: 'sauna',
      form: 'garten',
      name: 'Saunahaus',
      gedanke: 'Klein und schnell warm',
      fuer: { schwitzen: 1 },
      mag: ['holz'],
      o: () => ({}),
      warum: c => `Eine kleine Kabine mit Holzofen, ${c.ab}. Wenig Raum heißt wenig Holz und kurze Wartezeit.`,
      aber: () => 'Der Holzofen muss vor dem ersten Feuer vom Schornsteinfeger abgenommen werden.',
    },
    {
      id: 'sauna-ruhe',
      gr: 'sauna-ruhe',
      typ: 'sauna-veranda',
      form: 'garten',
      name: 'Sauna mit Ruheveranda',
      gedanke: 'Heiß und kalt unter einem Dach',
      fuer: { schwitzen: 0.98 },
      mag: ['holz', 'ziegel'],
      o: c => ({ deck: DECK(c) }),
      warum: () => 'Vor der Tür gleich die überdachte Bank: abkühlen, ausruhen, in den Garten schauen.',
      aber: c =>
        `Das Dach über der Bank macht sie größer: etwa ${eur(c.S.v)} und ${tage(c.T)} Arbeit. Den Ofen nimmt der Schornsteinfeger ab.`,
    },
    {
      id: 'zuber',
      weit: 2.5,
      gr: 'zuber',
      typ: 'badezuber',
      form: 'garten',
      name: 'Badezuber unter freiem Himmel',
      gedanke: 'Heißes Wasser statt heißer Luft',
      fuer: { schwitzen: 0.72 },
      mag: [],
      fest: true,
      o: () => ({}),
      warum: c => `Fass aufstellen, Ofen anschließen, fertig nach ${inTagen(c.T)}. Baden mit Blick in die Sterne.`,
      aber: c =>
        `Eine Füllung braucht rund ${(Math.round((c.B.extra.liter || 1400) / 100) * 100).toLocaleString('de-DE')} Liter, und einen Wasseranschluss gibt es hier nicht.`,
    },
    {
      id: 'sauna-gruen',
      gr: 'sauna-gruen',
      typ: 'sauna',
      form: 'garten',
      name: 'Sauna mit Gründach',
      gedanke: 'Verschwindet im Grün',
      fuer: { schwitzen: 0.85 },
      mag: ['holz'],
      o: () => ({ dach: 'flach', deck: 'gruen', farbe: 'schwarz' }),
      warum: () => 'Schwarz geflämmtes Holz, oben Sedum: Sie duckt sich in den Garten, und das Dach hält die Wärme.',
      aber: c =>
        `Das Dach wiegt nass rund ${de(c.B.facts.dach * 0.095)} t. Die Balken rechnet vorher ein Zimmermann nach.`,
    },
  ];
  // ---------------------------------------------------------------- price, days, difficulty ----------------------------------------------------------------
  // days of work for four people, 8 hours each, one step after the other. For sorting dozens of buildings: a quick estimate from the hours of
  // the project list. v25-praxis: those are the work plan's own now (one person's hours); the steps one after the other take half of them on
  // the clock – within a tenth for every building, a little more for small things (before: a line fitted to other hours, within a quarter).
  // For what is shown: the building plan itself (genau) – the sum of its steps' minutes, and the days concrete and paint take to dry
  function schnell(B) {
    const h = GBPROJ.arbeit(B),
      n = B.facts.klein ? 1 + 0.5 * h : 0.5 * h;
    return { tage: Math.max(0.5, halb(n / 8)), warten: 0, schritte: 0, quelle: 'faustwert' };
  }
  function arbeit(B, werk) {
    let P = null;
    try {
      P = (werk && werk(B)) || (typeof B.werk === 'function' ? B.werk() : null);
    } catch (e) {
      P = null;
    }
    if (!P || !Array.isArray(P.schritte) || !P.schritte.length) return schnell(B);
    return {
      tage: Math.max(0.5, halb(P.schritte.reduce((s, q) => s + (q.minuten || 0), 0) / 480)),
      warten: Math.round(P.schritte.reduce((s, q) => s + (q.warten || 0), 0) / 24),
      schritte: P.schritte.length,
      quelle: 'werkplan',
    };
  }
  // a proposal with the days of its building plan in its facts and sentences
  function genau(p, werk) {
    if (p.genau) return p;
    const T = arbeit(p.B, werk),
      c = p.c;
    c.T = T;
    p.genau = true;
    p.arbeit = T;
    p.schwer = schwer(p.B, p.F, T);
    p.warum = c.idee.warum(c);
    p.aber = c.idee.aber(c) + (p.bogen ? BOGEN : '');
    return p;
  }
  // natur-budget: as it will stand when it is set – in the level „Solide“: the same look, but it bears snow and storm. Its price, hours and words are those
  function solide(p) {
    if (p.solide || !GBBUDGET.geht(p.typ)) return p;
    p.solide = true;
    const B = GBBAU.build(p.typ, GBBUDGET.solide(p.typ, p.voll));
    if (!B) return p;
    const s = GBLISTE.summe(B),
      c = p.c;
    p.preis = c.S = Object.assign({}, p.preis, { v: p.preis.holz ? s.eigen : s.alles, alles: s.alles, eigen: s.eigen });
    p.B = c.B = B;
    p.arbeit = c.T = schnell(B);
    p.schwer = schwer(B, p.F, c.T);
    p.warum = c.idee.warum(c);
    p.aber = c.idee.aber(c) + (p.bogen ? BOGEN : '');
    return p;
  }
  const BOGEN = ' Der Weg davor macht dann einen Bogen.';
  const zahl = T => (T.tage >= 6 ? String(Math.round(T.tage)) : de(T.tage).replace(',0', '')),
    inTagen = T => (T.tage < 1 ? 'einem halben Tag' : T.tage === 1 ? 'einem Tag' : zahl(T) + ' Tagen'),
    tage = T => (T.tage < 1 ? 'einen halben Tag' : T.tage === 1 ? 'einen Tag' : zahl(T) + ' Tage'),
    // … as a fact on the card („8 Tage zu viert“)
    tageZeile = T => (T.tage < 1 ? '½ Tag' : T.tage === 1 ? '1 Tag' : zahl(T) + ' Tage') + ' zu viert';
  function schwer(B, F, T) {
    const o = B.o,
      f = B.facts,
      gr = [];
    let p = 0;
    const wegen = (n, t) => {
      p += n;
      gr.push(t);
    };
    if (f.glas) wegen(o.form === 'giebel' && o.wgdach !== 'vsg' ? 0.8 : 1.2, 'Glasdach über dem Kopf');
    if (F && F.form === 'giebel') wegen(1, 'Anschluss ans Haus');
    if (F && F.form === 'auf') wegen(1.6, 'Halter im Hausdach');
    if (f.geschlossen && !f.glas) wegen(1, 'Wände und Fenster');
    if (f.feuer) wegen(1, 'Ofen und Rohr');
    if (o.deck === 'gruen') wegen(0.8, 'schweres Dach');
    if (T.tage > 8) wegen(0.5, 'viele Schritte');
    return {
      stufe: p < 0.9 ? 0 : p < 2.2 ? 1 : 2,
      name: p < 0.9 ? 'leicht' : p < 2.2 ? 'mittel' : 'anspruchsvoll',
      gruende: gr,
    };
  }
  // whether a carpenter or structural engineer looks at it before: glass overhead, brackets on the house's rafters, a heavy roof
  const fachmann = (B, F) =>
    !!((F && F.form === 'auf') || B.facts.glas || B.o.deck === 'gruen' || B.o.deck === 'ziegel');
  // ---------------------------------------------------------------- one idea at one wall ----------------------------------------------------------------
  const ID = -1; // the candidate's number for the adviser: below every planned one, so that it is told of every clash
  function rat(ort, it) {
    return GBREGELN.check([...(ort.items || []), it], ort.site, {
      plants: ort.plants || [],
      dinge: ort.dinge || [],
    }).filter(w => w.id === ID);
  }
  // everything planned that stands counts as in the way too (the planned things of the plan: an open veranda is no closed house)
  function hindernis(ort, h) {
    const L = (ort.tabu || []).slice();
    for (const it of ort.items || []) {
      if (!it.B || it.B.facts.flaeche || 'p:' + it.id === h || L.some(q => q.key === 'p:' + it.id)) continue;
      const P0 = GBREGELN.corners(it, it.B.foot.roof || GBREGELN.wallRect(it.B));
      L.push({ key: 'p:' + it.id, name: it.B.facts.name, trifft: P => PR.trifft(P, P0) });
    }
    return L;
  }
  // built on to the wall: how passung places it → { o: the wish, voll: the complete options, x, y, az, F } | null
  function anWand(form, T, o, w, ort) {
    const f = form === 'giebel' ? PR.first(w.W.R) : null,
      s = f ? f.s : w.s,
      t = o.d / 2 + 0.3,
      H = [{ key: w.key, name: w.haus, W: [w.W] }],
      tabu = hindernis(ort, w.key),
      wunsch = Object.assign({}, o, { formw: form });
    let full = GBKAT.opts(T.id, wunsch);
    if (o.wa) {
      full.wa = true;
      full.w = T.def.w;
    }
    let q = PR.ort(T, full, w.W.a[0] + w.e[0] * s + w.n[0] * t, w.W.a[1] + w.e[1] * s + w.n[1] * t, H, tabu);
    // the width that fits best is found: from here on it is a size like any other (left to itself, a winter garden would choose its
    // depth anew as well when it is set down, and stand deeper than it was shown)
    if (o.wa && q && q.F.form === form) {
      Object.assign(wunsch, { w: q.F.w, d: q.F.d });
      delete wunsch.wa;
      full = GBKAT.opts(T.id, wunsch);
      q = PR.ort(T, full, q.x, q.y, H, tabu);
    }
    if (!q || q.F.form !== form) return null;
    const { F } = q,
      voll = Object.assign({}, wunsch, PR.optionen(q, full)),
      r2 = v => Math.round(v * 100) / 100;
    const P = (q.L || []).find(e => e.form === 'pult' && !e.geht);
    return {
      wunsch,
      voll,
      x: r2(q.x),
      y: r2(q.y),
      az: r2(q.az),
      F,
      zuTief: P && P.grund ? P.grund.charAt(0).toUpperCase() + P.grund.slice(1) + '.' : '',
    };
  }
  // on its own in the garden, near the wall: the nearest place the adviser has nothing against (and the fewest hints)
  function imGarten(idee, T, o, w, ort) {
    const B = GBBAU.build(T.id, o);
    if (!B) return null;
    const S = ort.site || {},
      f = B.foot,
      feuer = B.facts.feuer || B.facts.funken,
      [rx0, rx1, ry0, ry1] = f.roof || [-f.hx, f.hx, -f.hy, f.hy + f.ver],
      // the front away from the house, to the right, to the left, to the house
      az0 = ((Math.atan2(w.n[1], -w.n[0]) * 180) / Math.PI + 360) % 360,
      tabu = hindernis(ort, ''),
      haus = (ort.haeuser || []).find(h => h.key === w.key),
      hausF = [
        ...((S.buildings || []).filter(b => b.key === w.key).map(b => b.foot) || []),
        ...(haus && haus.P && w.key.startsWith('p:') ? [haus.P] : []),
      ],
      gap = idee.nah ? 0.15 : 1.05,
      weit = Math.max(gap, idee.weit || (feuer ? 5 : gap)),
      L = [];
    for (const [dreh, malus] of [
      [0, 0],
      [90, 0.5],
      [270, 0.5],
      [180, 0.8],
    ]) {
      const quer = dreh % 180 !== 0,
        hintenT = dreh === 0 ? -ry0 : dreh === 180 ? ry1 : quer ? Math.max(-rx0, rx1) : 0,
        halbS = quer ? Math.max(-ry0, ry1) : Math.max(-rx0, rx1);
      for (let t = Math.max(w.vor, 0) + gap; t <= WEIT; t += 0.4)
        for (let s = -3; s <= w.L + 3; s += 0.5) {
          const tt = t + hintenT,
            x = Math.round((w.W.a[0] + w.e[0] * s + w.n[0] * tt) * 10) / 10,
            y = Math.round((w.W.a[1] + w.e[1] * s + w.n[1] * tt) * 10) / 10,
            vorbei = Math.max(0, halbS - s, s + halbS - w.L);
          L.push({
            x,
            y,
            az: (az0 + dreh) % 360,
            k: malus + Math.abs(t - weit) * (feuer ? 0.1 : 0.3) + Math.abs(s - w.s) * 0.12 + vorbei * 0.1,
            t,
          });
        }
    }
    L.sort((a, b) => a.k - b.k);
    let best = null,
      n = 0;
    for (const c of L) {
      if (best && c.k >= best.k) break;
      const it = { id: ID, typ: T.id, x: c.x, y: c.y, az: c.az, B },
        P = GBREGELN.corners(it, f.roof || GBREGELN.wallRect(B));
      if (S.boundary && P.some(p => !GBREGELN.inP(p, S.boundary))) continue;
      if (S.brook && P.some(p => S.brook(p[0], p[1]) < 5)) continue;
      if (tabu.some(q => q.trifft(P)) || hausF.some(q => PR.trifft(P, q))) continue;
      if ((S.trees || []).some(q => GBREGELN.inP([q[0], q[1]], P))) continue;
      if (++n > 90) break;
      const W = rat(ort, it);
      if (W.some(q => q.lvl === 'warn')) continue; // (what stands on its own keeps clear of the path too)
      const k =
        c.k +
        W.filter(q => q.lvl === 'hint' && !/^(ofen|gruendach|ziegel|frost|feuer-regel)$/.test(q.k)).length * 0.9 -
        W.filter(q => q.lvl === 'gut' && /sonne|abend/.test(q.k)).length * 0.5;
      if (!best || k < best.k) best = { x: c.x, y: c.y, az: c.az, k, W };
    }
    if (!best) return null;
    const fuss = GBREGELN.corners({ x: best.x, y: best.y, az: best.az }, GBREGELN.wallRect(B)),
      ab = hausF.length ? Math.min(...hausF.map(q => GBREGELN.polyDist(fuss, q))) : 0;
    return { wunsch: o, voll: o, x: best.x, y: best.y, az: best.az, F: { form: 'garten', w: B.o.w, d: B.o.d }, ab, B };
  }
  // one idea at one wall → a proposal | null
  function pruefe(idee, w, A, ort) {
    const T = GBKAT.typ(idee.typ);
    if (!T) return null;
    const mittel = MITTEL.find(q => q.id === A.mittel) || null,
      zweck = A.wofuer || Object.entries(idee.fuer).sort((a, b) => b[1] - a[1])[0][0];
    let stufe = A.gross ? STUFE[A.gross] : mittel && mittel.id === 'klein' ? 0 : 1,
      best = null;
    // (a project meant to stay small takes the next smaller size when it would cost too much)
    for (; stufe >= 0 && !best; stufe--) {
      const c = { A, w, zweck, stufe, krone: krone(ort, w) },
        [, bw, bd] = T.gr[Math.min(stufe, T.gr.length - 1)],
        o = Object.assign({ w: bw, d: bd }, idee.o(c));
      if (o.wa) delete o.w;
      const q =
        idee.form === 'garten'
          ? imGarten(idee, T, Object.assign({ w: bw, d: bd }, o), w, ort)
          : idee.form
              .split('|')
              .reduce((r, form) => r || anWand(form, T, Object.assign({ w: bw, d: bd }, o), w, ort), null);
      if (!q) continue;
      const B = q.B || GBBAU.build(T.id, q.voll);
      if (!B) continue;
      const W = rat(ort, { id: ID, typ: T.id, x: q.x, y: q.y, az: q.az, B });
      // (built on to a house right at the door, a room stands on the path that leads there: the path gets a bend – the adviser says so)
      const bogen = W.some(e => e.lvl === 'warn' && e.k === 'weg');
      if (W.some(e => e.lvl === 'warn' && e.k !== 'weg')) continue;
      const S0 = GBLISTE.summe(B),
        S = { v: hat(A, 'holz') ? S0.eigen : S0.alles, alles: S0.alles, eigen: S0.eigen, holz: hat(A, 'holz') };
      const TG = schnell(B),
        teuer = mittel ? Math.max(S.v / mittel.eur, TG.tage / mittel.tage) : 0;
      if (teuer > 1.25 && stufe > 0 && !A.gross) continue;
      // the openings of the house behind what is built on
      const hinter = (w.W.oeff || []).filter(
          e => q.F.s !== undefined && e.b > q.F.s - q.F.w / 2 && e.a < q.F.s + q.F.w / 2
        ),
        so = idee.form === 'garten' ? sonne(ort, q.x, q.y) : { sommer: w.sommer, winter: w.winter, abend: w.abend };
      Object.assign(c, {
        idee,
        B,
        F: q.F,
        S,
        T: TG,
        so,
        tuer: hinter.some(e => e.tuer),
        fenster: hinter.filter(e => !e.tuer).length,
        an: (w.weiblich ? 'an der ' : 'am ') + w.name,
        zuTief: q.zuTief || 'Unter dem Dachrand ist es zu niedrig.',
        des: des(w.key, w.haus),
        ab: `${m(Math.max(0.1, q.ab || 0), 1)} ${vom(w.key, w.haus)} entfernt`,
      });
      const wunschM2 = T.gr[Math.min(A.gross ? STUFE[A.gross] : 1, T.gr.length - 1)],
        klein = Math.max(0, 1 - (B.o.w * B.o.d) / (wunschM2[1] * wunschM2[2])),
        fuer =
          idee.fuer[A.wofuer] === undefined
            ? A.wofuer
              ? 0
              : Math.max(...Object.values(idee.fuer)) * 0.9
            : idee.fuer[A.wofuer],
        E = eignung(w, zweck),
        mag = (A.da || []).filter(k => (idee.mag || []).includes(k)).length,
        hint = W.filter(e => e.lvl === 'hint' && !/^(ofen|heute-klein|ziegel|gruendach|frost)$/.test(e.k)).length,
        wert =
          fuer * 10 +
          (A.typ && A.typ === T.id ? 4 : 0) + // the thing the wish names leads
          E * 3 +
          Math.min(3, mag) * 0.35 -
          klein * 3 -
          hint * 0.35 -
          (bogen ? 0.8 : 0) -
          (teuer > 1 ? Math.min(14, (teuer - 1) * 14) : 0) - // (v25-praxis: 6 and 5 – who says „bis etwa 800 €“ is not shown something for 2.100 €)
          (idee.gross && (A.mittel === 'klein' || (!A.mittel && !A.gross)) ? 1.2 : 0);
      best = {
        id: idee.id + '@' + w.id,
        idee: idee.id,
        gr: idee.gr,
        typ: T.id,
        name: idee.name,
        gedanke: idee.gedanke,
        warum: idee.warum(c),
        aber: idee.aber(c) + (bogen ? BOGEN : ''),
        bogen,
        c,
        zweck,
        wand: w.id,
        ort:
          idee.form === 'garten' ? `${m(Math.max(0.1, q.ab || 0), 1)} ${vom(w.key, w.haus)}` : `${w.haus}, ${w.name}`,
        x: q.x,
        y: q.y,
        az: q.az,
        o: q.wunsch,
        voll: q.voll,
        form: q.F.form,
        F: q.F,
        B,
        preis: S,
        arbeit: TG,
        schwer: schwer(B, q.F, TG),
        fachmann: fachmann(B, q.F),
        teuer,
        hinweise: W.filter(e => e.lvl === 'hint' || e.lvl === 'warn').map(e => ({ k: e.k, text: e.text })),
        wert,
      };
    }
    return best;
  }
  // whether the crown of a tree of today hangs over the place before a wall (glass overhead is no good there)
  function krone(ort, w) {
    const p = [w.m[0] + w.n[0] * 1.5, w.m[1] + w.n[1] * 1.5];
    return ((ort.site && ort.site.trees) || []).some(t => Math.hypot(t[0] - p[0], t[1] - p[1]) < t[2] + 1);
  }
  // every building at every wall that comes into question, one per step: yields { n, von, passt }; returns the pool
  function* suche(A, ort, W) {
    const alle = W || waende(ort, { haus: A.haus || undefined }),
      wand = A.wo ? alle.filter(w => w.id === A.wo) : alle.filter(w => w.geht && (!A.haus || w.key === A.haus)),
      I = IDEEN.filter(
        i =>
          GBKAT.typ(i.typ) &&
          (!i.nur || i.nur.some(k => hat(A, k))) &&
          (!A.wofuer || i.fuer[A.wofuer] > 0 || (A.typ && i.typ === A.typ))
      ),
      zweck = i => A.wofuer || Object.entries(i.fuer).sort((a, b) => b[1] - a[1])[0][0],
      P = [],
      paare = [];
    for (const i of I) {
      // the walls best for this idea first; with „schlag vor“ the best four of them (one for what stands on its own in the garden)
      const L = wand.slice().sort((a, b) => eignung(b, zweck(i)) - eignung(a, zweck(i)));
      for (const w of A.wo ? L : L.slice(0, i.form === 'garten' ? 2 : 7)) {
        // what cannot be at once: nothing of a saddle roof without a gable, nothing fixed to glass or sheet metal
        if (i.form === 'giebel' && w.art !== 'giebel') continue;
        if (/^(giebel|pult|auf)$/.test(i.form) && w.nur) continue;
        if (i.form === 'auf' && w.art !== 'traufe') continue;
        paare.push([i, w]);
      }
    }
    let n = 0;
    for (const [i, w] of paare) {
      const p = pruefe(i, w, A, ort);
      n++;
      if (p) P.push(p);
      yield { n, von: paare.length, passt: P.length };
    }
    P.sort((a, b) => b.wert - a.wert);
    P.geprueft = n;
    return P;
  }
  function pool(A, ort, W) {
    return fertig(suche(A, ort, W));
  }
  // three that differ in thought: the best, then the best of another thought (a little rather at another wall when that is open)
  function drei(P, A, schon = []) {
    const war = new Map();
    for (const id of schon) {
      const p = P.find(q => q.id === id);
      if (p) war.set(p.gr, (war.get(p.gr) || 0) + 1);
    }
    const nimm = (L, frisch) => {
      const out = [];
      while (out.length < 3) {
        let best = null;
        for (const p of L) {
          if (out.some(q => q.gr === p.gr)) continue;
          const w =
            p.wert -
            (out.some(q => q.B.facts.name === p.B.facts.name) ? 1.4 : 0) -
            (!A.wo && out.some(q => q.wand === p.wand) ? 0.5 : 0) -
            (out.some(q => q.form === p.form && p.form !== 'garten') ? 0.6 : 0) -
            (!A.wofuer && out.some(q => q.zweck === p.zweck) ? 2.5 : 0) -
            (frisch ? (war.get(p.gr) || 0) * 6 : 0);
          if (!best || w > best.w) best = { w, p };
        }
        if (!best) break;
        out.push(best.p);
      }
      return out;
    };
    let rest = P.filter(p => !schon.includes(p.id)),
      L = nimm(rest, true),
      neu = false;
    // fewer than three thoughts left: fill up with other places of the same thought, then begin anew
    for (const p of rest) if (L.length < 3 && !L.includes(p) && !L.some(q => q.idee === p.idee)) L.push(p);
    if (L.length < 3 && schon.length && P.length > L.length) {
      neu = true;
      rest = P;
      L = nimm(rest, false);
      for (const p of rest) if (L.length < 3 && !L.includes(p)) L.push(p);
    }
    return { L, neu, rest: Math.max(0, rest.length - L.length) };
  }
  // ---------------------------------------------------------------- the wish in words ----------------------------------------------------------------
  const NORM = s =>
    ' ' +
    String(s || '')
      .toLowerCase()
      .replace(/[.,;:!?()"„“”'’/+&-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim() +
    ' ';
  // key words of this assistant; what they leave open the ideas' own words answer (gbau/gb_ideen_daten.js WORTE: a type that must be in)
  const WORTE = {
    wofuer: [
      [
        'pflanzen',
        [
          'überwinter',
          'ueberwinter',
          'oliv',
          'zitron',
          'zitrus',
          'orange',
          'kübel',
          'kuebel',
          'oleander',
          'feige',
          'jungpflanz',
          'anzucht',
          'pflanz',
          'tomate',
          'palme',
        ],
      ],
      ['schwitzen', ['sauna', 'schwitz', 'aufguss', 'badezuber', 'badefass', 'zuber', 'hot tub']],
      [
        'schlafen',
        [
          'schlaf',
          'übernacht',
          'uebernacht',
          'gästezimmer',
          'gaestezimmer',
          'gästehaus',
          'gaestehaus',
          'bett',
          'zimmer',
          'enkel',
        ],
      ],
      [
        'lager',
        [
          'lager',
          'werkstatt',
          'werkbank',
          'schuppen',
          'gerät',
          'geraet',
          'abstell',
          'mäher',
          'maeher',
          'werkzeug',
          'brennholz',
          'stauraum',
          'räder',
          'raeder',
          'fahrrad',
        ],
      ],
      ['treff', ['treff', 'feier', 'fest', 'freunde', 'familie', 'tafel', 'gäste', 'gaeste', 'grillen', 'zusammen']],
      ['regen', ['regen', 'vordach', 'trocken', 'nass', 'unterstell']],
      [
        'sitzen',
        [
          'sitz',
          'kaffee',
          'lesen',
          'veranda',
          'terrasse',
          'frühstück',
          'fruehstueck',
          'feierabend',
          'liege',
          'wintergarten',
          'pergola',
          'ausruh',
          'sonnen',
        ],
      ],
    ],
    da: [
      [
        'fenster',
        [
          'alte fenster',
          'alten fenster',
          'fensterflügel',
          'fensterfluegel',
          'gebrauchte fenster',
          'gebrauchten fenster',
          'altes fenster',
        ],
      ],
      ['holz', ['eigenes holz', 'eigenem holz', 'eigene bretter', 'säge', 'saege', 'holz ist da', 'balken']],
      ['steg', ['stegplatte', 'doppelsteg', 'polycarbonat', 'kunststoffplatte']],
      ['glas', ['neues glas', 'neuem glas', 'glasscheibe', 'sicherheitsglas']],
      ['stein', ['stein', 'gehwegplatte', 'klinker', 'pflaster']],
      ['ziegel', ['ziegel']],
    ],
    gross: [
      ['klein', ['klein', 'winzig', 'für mich', 'fuer mich', 'zu zweit', 'zwei leute', 'schmal']],
      [
        'gross',
        [
          'groß',
          'gross',
          'riesig',
          'zu acht',
          'zu zehnt',
          'für alle',
          'fuer alle',
          'viele leute',
          'geräumig',
          'geraeumig',
        ],
      ],
      ['mittel', ['zu viert', 'für vier', 'fuer vier', 'zu dritt', 'mittelgroß', 'mittelgross']],
    ],
    mittel: [
      [
        'klein',
        [
          'billig',
          'günstig',
          'guenstig',
          'wenig geld',
          'schnell',
          'ein wochenende',
          'einem wochenende',
          'einfach',
          'sparsam',
        ],
      ],
      [
        'gross',
        [
          'ganzer sommer',
          'ganzen sommer',
          'geld spielt',
          'egal was es kostet',
          'darf kosten',
          'aufwendig',
          'aufwändig',
        ],
      ],
      ['mittel', ['ein paar wochenenden']],
    ],
    // the thing named itself: its idea first
    typ: [
      ['anbau-wintergarten', ['wintergarten', 'glasanbau']],
      ['gewaechshaus', ['gewächshaus', 'gewaechshaus', 'treibhaus', 'glashaus']],
      ['orangerie', ['orangerie']],
      ['anbau-veranda', ['veranda']],
      ['anbau-vordach', ['vordach']],
      ['pergola', ['pergola', 'weinlaube']],
      ['sitzpavillon', ['pavillon']],
      ['schuppen', ['schuppen']],
      ['holzlager', ['holzlager', 'brennholz']],
      ['sauna', ['sauna']],
      ['badezuber', ['zuber', 'badefass', 'hot tub']],
      ['holzdeck', ['terrasse', 'holzdeck']],
      ['laube-veranda', ['laube']],
      ['blockhaus', ['blockhaus']],
    ],
  };
  const NACHTYP = {
    sauna: 'schwitzen',
    badezuber: 'schwitzen',
    gewaechshaus: 'pflanzen',
    schuppen: 'lager',
    holzlager: 'lager',
    grill: 'treff',
    feuerstelle: 'treff',
    hochbeet: 'pflanzen',
    gemuese: 'pflanzen',
    pergola: 'sitzen',
  };
  const KOMP = [
    ['Süd', ['südost', 'suedost', 'südwest', 'suedwest', 'süd', 'sued', 'sonnenseite', 'sonnenwand']],
    ['Nord', ['nord', 'schattenseite']],
    ['Ost', ['ostseite', 'ostwand', 'ostgiebel', 'osten', 'morgensonne']],
    ['West', ['westseite', 'westwand', 'westgiebel', 'westen', 'abendsonne']],
  ];
  const HAUSWORT = [
    ['bungalow', ['bungalow']],
    ['holzhaus', ['holzhaus', 'holzhütte', 'holzhuette', 'atelier']],
    ['washhouse', ['waschhaus']],
    ['greenhouse', ['am gewächshaus', 'am gewaechshaus']],
    ['carport', ['carport', 'wohnwagen']],
    ['garage', ['garage']],
    ['werkstatt', ['an der werkstatt', 'an die werkstatt', 'neben der werkstatt']],
    ['pavillon', ['am pavillon']],
  ];
  // text → { wofuer?, wo?, haus?, da?, gross?, mittel?, typ?, erkannt: [words for the user] } – only what the wish really says; W: the walls
  function wunsch(text, W = []) {
    const t = NORM(text).slice(0, 400),
      A = { erkannt: [] },
      nein = i =>
        t
          .slice(0, i)
          .trim()
          .split(' ')
          .slice(-2)
          .some(v => GBIDAT.NEIN.includes(v)),
      find = L => {
        for (const w of L) {
          const i = t.indexOf(' ' + w);
          if (i >= 0 && !nein(i)) return i;
        }
        return -1;
      },
      nennt = (id, n) => A.erkannt.push(n || id);
    if (t.length < 4) return A;
    for (const [typ, L] of WORTE.typ) if (!A.typ && find(L) >= 0) A.typ = typ;
    for (const [z, L] of WORTE.wofuer) if (!A.wofuer && find(L) >= 0) A.wofuer = z;
    // the ideas' own words
    if (!A.wofuer)
      for (const e of GBIDAT.WORTE) {
        const z = (e.muss || []).map(k => NACHTYP[k]).find(Boolean);
        if (z && find(e.w) >= 0) {
          A.wofuer = z;
          break;
        }
      }
    if (A.wofuer) nennt('', ZWECK.find(q => q.id === A.wofuer).name);
    for (const [d, L] of WORTE.da)
      if (find(L) >= 0) {
        (A.da = A.da || []).push(d);
        nennt('', DA.find(q => q.id === d).name);
      }
    for (const k of ['gross', 'mittel'])
      for (const [v, L] of WORTE[k])
        if (!A[k] && find(L) >= 0) {
          A[k] = v;
          nennt(
            '',
            k === 'gross'
              ? { klein: 'klein', mittel: 'mittelgroß', gross: 'groß' }[v]
              : 'Aufwand ' + MITTEL.find(q => q.id === v).name.toLowerCase()
          );
        }
    // an amount of money: „unter 1.500 Euro“
    const g = String(text || '').match(/(\d{1,3}(?:[. ]\d{3})+|\d{3,6})\s*(?:€|euro)/i);
    if (g) {
      const v = +g[1].replace(/[. ]/g, '');
      A.mittel = v <= 1000 ? 'klein' : v <= 3500 ? 'mittel' : 'gross';
      nennt('', 'bis ' + eur(v));
    }
    // the house, the side
    for (const [k, L] of HAUSWORT) if (!A.haus && find(L) >= 0 && W.some(w => w.key === k)) A.haus = k;
    const seite = KOMP.find(([, L]) => find(L) >= 0),
      giebel = find(['giebel']) >= 0 || /giebel/.test(t);
    if (A.haus || seite || giebel) {
      const L = W.filter(
        w =>
          w.geht &&
          (!A.haus || w.key === A.haus) &&
          (!seite || w.richtung.includes(seite[0]) || w.richtung.includes(seite[0].toLowerCase())) &&
          (!giebel || w.art === 'giebel')
      ).sort((a, b) => eignung(b, A.wofuer) - eignung(a, A.wofuer));
      if (L.length && (seite || giebel)) {
        A.wo = L[0].id;
        nennt('', L[0].haus + ', ' + L[0].name);
      } else if (A.haus) nennt('', W.find(w => w.key === A.haus).haus);
    }
    return A;
  }
  // ---- with the key the user stored (npc/ki.js): what leaves the browser is the wish and the lists of answers, nothing about the garden ----
  const KI_SCHEMA = {
    type: 'object',
    properties: {
      wofuer: { type: 'string', enum: [...ZWECK.map(q => q.id), 'offen'] },
      da: { type: 'array', items: { type: 'string', enum: DA.map(q => q.id) } },
      gross: { type: 'string', enum: ['klein', 'mittel', 'gross', 'offen'] },
      mittel: { type: 'string', enum: ['klein', 'mittel', 'gross', 'offen'] },
      satz: { type: 'string' },
    },
    required: ['wofuer', 'da', 'gross', 'mittel', 'satz'],
    additionalProperties: false,
  };
  function kiFrage(text) {
    return {
      system:
        'Du ordnest den Wunsch eines Gartenbesitzers vier Fragen eines Bau-Assistenten zu. Antworte nur mit dem JSON nach dem Schema. Was der Wunsch nicht sagt, ist „offen“ (oder eine leere Liste): nichts erfinden. ' +
        'satz: ein kurzer deutscher Satz, wie du den Wunsch verstanden hast (höchstens 18 Wörter).',
      user: `wofuer: ${ZWECK.map(q => q.id + ' = ' + q.name + ' (' + q.text + ')').join('; ')}.\nda (schon vorhandenes Material): ${DA.map(q => q.id + ' = ' + q.name).join('; ')}.\ngross: klein, mittel, gross.\nmittel (Zeit und Geld): ${MITTEL.map(q => q.id + ' = ' + q.text).join('; ')}.\nWunsch: ${String(text || '').slice(0, 400)}`,
      schema: KI_SCHEMA,
      max: 300,
    };
  }
  function pruefeAntwort(a) {
    if (typeof a === 'string')
      try {
        a = JSON.parse(a);
      } catch (e) {
        return null;
      }
    if (!a || typeof a !== 'object' || Array.isArray(a)) return null;
    const aus = (v, L) => (v === 'offen' ? undefined : L.includes(v) ? v : null),
      wofuer = aus(
        a.wofuer,
        ZWECK.map(q => q.id)
      ),
      gross = aus(a.gross, ['klein', 'mittel', 'gross']),
      mittel = aus(a.mittel, ['klein', 'mittel', 'gross']);
    if (wofuer === null || gross === null || mittel === null) return null;
    if (!Array.isArray(a.da) || a.da.length > DA.length || a.da.some(d => !DA.some(q => q.id === d))) return null;
    const satz = typeof a.satz === 'string' && a.satz.length <= 200 && !/[<>{}]/.test(a.satz) ? a.satz.trim() : '';
    const A = { satz };
    if (wofuer) A.wofuer = wofuer;
    if (gross) A.gross = gross;
    if (mittel) A.mittel = mittel;
    if (a.da.length) A.da = [...new Set(a.da)];
    return A;
  }
  return {
    ZWECK,
    DA,
    MITTEL,
    IDEEN,
    fragen,
    offen,
    waende,
    waendeNach,
    wandname,
    eignung,
    wort,
    sonne,
    pruefe,
    suche,
    pool,
    drei,
    arbeit,
    genau,
    solide,
    tageZeile,
    schwer,
    wunsch,
    kiFrage,
    pruefeAntwort,
    KI_SCHEMA,
    des,
    vom,
    _: { strahlen, imGarten, anWand, m, de, eur, std },
  };
})();
if (typeof window !== 'undefined') window.GBASSI = GBASSI;
