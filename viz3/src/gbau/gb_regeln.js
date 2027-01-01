// ===================== feat/gartenbau 4: the adviser for planned buildings – building law and practice (GBREGELN, pure) =====================
// Falko, 2.12.2026: „Baurecht + Praxis“ – hints with the reason and the source, not legal advice. The garden is his own land but no
// building plot (most likely „Außenbereich“, § 35 BauGB). Researched 2.12.2026:
//   · Thüringer Bauordnung § 63 (1) Nr. 1 a: „eingeschossige Gebäude mit einer Grundfläche bis zu 30 m², außer im Außenbereich“ are free of
//     procedure – so not in the Außenbereich; Nr. 15 e: Terrassen, Pergolen as „unbedeutende Anlagen“ (https://gesetze.co/TH/ThürBO/63).
//   · ThürBO § 6 (5): Abstandsfläche 0,4 H, at least 3 m; (7): without one of their own at the boundary only „Garagen und Gebäude ohne
//     Aufenthaltsräume und Feuerstätten mit einer mittleren Wandhöhe bis zu 3 m und einer Gesamtlänge je Grundstücksgrenze bis zu 9 m“,
//     18 m altogether on one plot (https://gesetze.co/TH/ThürBO/6).
//   · Gewässerrandstreifen: § 38 WHG, § 29 (1) ThürWG – 10 m in the Außenbereich, 5 m inside built-up areas; no fertiliser or pesticides
//     there (§ 29 (3)), nothing stored that floods carry away (Umweltbundesamt, overview of the Länder, October 2022).
// check(items, site, x) → [{ id, lvl: 'warn' | 'hint' | 'gut', k, text, grund }] – id: the building (or null for the whole plan).
//   items: [{ id, typ, x, y, az, B }] with B = GBBAU.build(...); site: GPLAN.site(); x: { inPoly, edgeDist, plants: [{ id, x, y, r, tree, name }] }
// Whoever adds hints of his own may say where more stands: link: { wort: 'Plan ansehen', url, wo?: 'whose page.de' }      mehr(hint) → the html for it, '' without one
import { TIERE2 } from './gb_mehr_tierchen.js'; // natur-tierchen
import { GBKAT } from './gb_katalog.js';
import { GPSUN } from '../gplan/gplan_sun.js';
import { GPGIFT } from '../gplan/gp_gift.js'; // planer-pruefer: poisonous plants where children play
import { GBFORM } from './gb_form.js'; // natur-wege
import { GBWEG } from './gb_weg.js'; // natur-wege: what it says about a way
import { GBFLAECHE } from './gb_flaeche.js'; // natur-flaechen: its words on beds, meadows, places … in free forms
import { GBUFER } from './gb_bachufer.js'; // natur-bach
import { GBGEL } from './gb_gelaende.js'; // echt-bauen gelaende: what a wall, a terrace, a mound needs
import { GBSPASS } from './gb_spass.js'; // natur-spass: what a zip line, a trebuchet … asks for
import { GBBAU } from './gb_bau.js'; // garten-wasser2: wasserplan – brooks as chains, their spring stones
import { GBLINIE } from './gb_linie.js'; // natur-linien
import { GBHANGBACH } from './gb_hangbach.js'; // planer-gutachten
import { GBLAST } from './gb_last.js'; // natur-last
import { GBLASTHILF } from './gb_last_hilf.js'; // natur-last
import { KLEINGARTEN } from './gb_kleingarten.js'; // planer-pruefer: a plot in a colony of allotments
export const GBREGELN = (() => {
  // garten-zaeune (V21e): [the tip, why and how] for the fences and gates of the catalogue's group „Hecken und Zäune“
  const ZAUN_TIPP = {
    maschendraht: [
      'Maschendrahtzaun: Pfosten alle 2,50 m in Punktfundamenten, an Enden und Ecken eine Strebe, drei Spanndrähte.',
      'Das Geflecht erst spannen, wenn der Beton nach einer Woche fest ist. Unten eine Handbreit Luft für Igel – für Hund und Ziege statt dessen 20 cm eingraben. Zäune an der Grenze mit dem Nachbarn absprechen.',
    ],
    stabmatte: [
      'Stabmattenzaun: Felder von 2,50 m, die Pfosten 60 bis 80 cm tief in Punktfundamenten.',
      'Die Matten sind steif – bei Gefälle treppt man sie Feld für Feld ab. Sie halten Jahrzehnte ohne Pflege und wirken streng; mit Kletterpflanzen oder einer Hecke davor weicher. Zäune an der Grenze mit dem Nachbarn absprechen.',
    ],
    jaegerzaun: [
      'Jägerzaun: als Rolle gekauft, zwischen Pfosten alle 2 m auseinandergezogen und an zwei Riegel genagelt.',
      'Kesseldruckimprägnierte Kiefer hält 10 bis 15 Jahre. Die Spitzen unten 5 cm über dem Boden enden lassen, damit sie nicht faulen; Pfosten in Einschlaghülsen.',
    ],
    lattenzaun: [
      'Lattenzaun: die Latten mit einem Fingerbreit Fuge an zwei Riegel schrauben, oben schräg geschnitten – so läuft das Wasser ab.',
      'Lärche oder Douglasie bleiben roh (sie vergrauen) oder bekommen eine Lasur; unten 5 cm Luft zum Boden. Ab 1,80 m Höhe die Pfosten tiefer setzen oder abstreben.',
    ],
    koppelzaun: [
      'Koppelzaun: Ziegen hält er nur mit Knotengitter oder Litze dahinter – sie steigen zwischen den Riegeln durch.',
      'Die Pfosten angespitzt 70 cm tief rammen; die Riegel auf die Seite der Tiere, damit sie sie nicht abdrücken. Robinie und Eiche halten am längsten, Fichte nur imprägniert.',
    ],
    weidenzaun: [
      'Flechtzaun: Ruten im Winter schneiden und frisch verflechten, dicke und dünne Enden im Wechsel.',
      'Haselpfähle alle 40 cm, 30 cm tief. Frisch gesteckte Weidenpfähle treiben aus – wer das nicht will, nimmt Hasel oder Kastanie. Der Zaun hält acht bis zwölf Jahre und lässt sich aus eigenem Schnittgut erneuern.',
    ],
    gartentor: [
      'Gartentor: lichte Weite {licht} m – die Schubkarre braucht 0,80 m, der Aufsitzmäher 1,10 m.',
      'Die Torpfosten 80 cm tief setzen, sie tragen den Flügel. Die Strebe läuft vom unteren Band schräg hinauf zur Riegelseite – anders herum sackt der Flügel ab. Unten 7 cm Luft, damit er über Gras und Schnee geht.',
    ],
    einfahrtstor: [
      'Einfahrtstor: lichte Weite {licht} m – ein Auto braucht 2,50 m, der Traktor mit Anhänger 3,50 m.',
      'Beide Flügel gehen nach innen auf: dahinter so viel Platz freihalten, wie ein Flügel breit ist. Der Bodenriegel greift in eine Hülse im Boden; die Pfosten 80 cm tief in Beton.',
    ],
  };
  // (n: so many places after the comma – 1,96 m headroom is not „2 m“; without it one at most)
  const de = (v, n) => (n == null ? (Math.round(v * 10) / 10).toString() : v.toFixed(n)).replace('.', ',');
  const QUELLE = {
    aussen: 'Thüringer Bauordnung § 63 Abs. 1 Nr. 1 a; Baugesetzbuch § 35',
    abstand: 'Thüringer Bauordnung § 6 Abs. 5 und 7',
    bach: 'Wasserhaushaltsgesetz § 38; Thüringer Wassergesetz § 29',
    feuer: 'Thüringer Feuerungsverordnung; Schornsteinfeger-Handwerksgesetz',
  };
  function mehr({ link: l }) {
    if (!l || !/^https?:\/\//.test(l.url)) return '';
    const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
    return `<a class="gb-mehr" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.wort)}</a>${l.wo ? `<span class="gb-mehr" translate="no"> (${esc(l.wo)})</span>` : ''}`;
  }
  // corners of a local rectangle [x0, x1, y0, y1] of a building in site coordinates
  function corners(it, rect) {
    const a = (it.az * Math.PI) / 180,
      c = Math.sin(a),
      s = Math.cos(a);
    return [
      [rect[0], rect[2]],
      [rect[1], rect[2]],
      [rect[1], rect[3]],
      [rect[0], rect[3]],
    ].map(([lx, ly]) => [it.x + lx * c - ly * s, it.y + lx * s + ly * c]);
  }
  const wallRect = B => [-B.foot.hx, B.foot.hx, -B.foot.hy, B.foot.hy + B.foot.ver];
  // natur-wege: where a thing stands or lies – the outline of a free form (gb_form.js), else its rectangle
  const grundriss = (it, B) =>
    B.foot.form ? GBFORM.welt({ x: it.x, y: it.y, az: it.az }, B.foot.form) : corners(it, wallRect(B));
  function segDist(p, a, b) {
    const ux = b[0] - a[0],
      uy = b[1] - a[1],
      l2 = ux * ux + uy * uy,
      t = l2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * ux + (p[1] - a[1]) * uy) / l2)) : 0;
    return Math.hypot(a[0] + ux * t - p[0], a[1] + uy * t - p[1]);
  }
  // smallest distance between two polygons' edges (0 when they overlap – checked by the caller with inPoly)
  function polyDist(A, Bp) {
    let d = Infinity;
    for (let i = 0; i < A.length; i++)
      for (let j = 0; j < Bp.length; j++) {
        d = Math.min(d, segDist(A[i], Bp[j], Bp[(j + 1) % Bp.length]), segDist(Bp[j], A[i], A[(i + 1) % A.length]));
      }
    return d;
  }
  const inP = (p, poly) => {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i],
        b = poly[j];
      if (a[1] > p[1] !== b[1] > p[1] && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  };
  function segX(a, b, c, d) {
    const o = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
    return o(a, b, c) !== o(a, b, d) && o(c, d, a) !== o(c, d, b);
  }
  function overlap(A, Bp) {
    if (A.some(p => inP(p, Bp)) || Bp.some(p => inP(p, A))) return true;
    for (let i = 0; i < A.length; i++)
      for (let j = 0; j < Bp.length; j++)
        if (segX(A[i], A[(i + 1) % A.length], Bp[j], Bp[(j + 1) % Bp.length])) return true;
    return false;
  }
  // V53: two small things stand in each other only where both are solid (B.cols, what one bumps into): a sanding bench with its vacuum beside it leaves a corner free, and what merely
  // touches stands next to it
  const solide = q => (q.B.cols && q.B.cols.length ? q.B.cols : [[...wallRect(q.B), 0, 2]]);
  const ineinander = (a, b, e = 0.02) =>
    solide(a).some(p => solide(b).some(q => p[4] < q[5] - e && q[4] < p[5] - e && overlap(corners(a, [p[0] + e, p[1] - e, p[2] + e, p[3] - e]), corners(b, [q[0] + e, q[1] - e, q[2] + e, q[3] - e])))); // prettier-ignore
  // echt-bauen: the polygon A lies wholly inside P – also where P has a corner pointing inwards: then all corners of A may be inside while
  // an edge of it runs over the foreign ground between them
  function ganzIn(A, P) {
    if (A.some(p => !inP(p, P))) return false;
    // a true crossing only: something standing exactly on the line is still inside
    const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
    for (let i = 0; i < A.length; i++)
      for (let j = 0; j < P.length; j++) {
        const a = A[i],
          b = A[(i + 1) % A.length],
          c = P[j],
          d = P[(j + 1) % P.length];
        if (o(a, b, c) * o(a, b, d) < -1e-9 && o(c, d, a) * o(c, d, b) < -1e-9) return false;
      }
    return true;
  }
  // (garten-berater-kleines, V21o) the intersection of two convex polygons (Sutherland–Hodgman): how much the overlap covers
  function polyX(A, Bp) {
    const cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const half = (P, a, b) => {
      const out = [],
        inn = v => v >= -1e-9,
        X = (p, q, dp, dq) => {
          const t = dp / (dp - dq);
          out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]);
        };
      for (let i = 0; i < P.length; i++) {
        const p = P[i],
          q = P[(i + 1) % P.length],
          dp = cr(a, b, p),
          dq = cr(a, b, q);
        if (inn(dq)) {
          if (inn(dp)) out.push(q);
          else {
            X(p, q, dp, dq);
            out.push(q); // (V21p) the edge enters the clip: the vertex stays
          }
        } else if (inn(dp)) X(p, q, dp, dq);
      }
      return out;
    };
    let out = A.slice();
    for (let i = 0; i < Bp.length && out.length >= 3; i++) out = half(out, Bp[i], Bp[(i + 1) % Bp.length]);
    return out.length >= 3 ? out : [];
  }
  // (garten-berater-kleines, V21o) the small things of today (x.dinge: { name, weg, fehlt, P }) under the polygon foot; for a line
  // (hedge, fence) an overlap of less than 10 cm is only grazing and counts not
  function dingeTreffer(foot, D, streift) {
    const tre = [];
    for (const d of D) {
      if (!d || d.weg || d.fehlt || !d.P || !d.P.length) continue;
      if (!overlap(foot, d.P)) continue;
      if (streift) {
        const I = polyX(foot, d.P);
        if (!I.length) continue;
        let x0 = 1e9,
          y0 = 1e9,
          x1 = -1e9,
          y1 = -1e9;
        for (const p of I) {
          if (p[0] < x0) x0 = p[0];
          if (p[1] < y0) y0 = p[1];
          if (p[0] > x1) x1 = p[0];
          if (p[1] > y1) y1 = p[1];
        }
        if (Math.min(x1 - x0, y1 - y0) < 0.1) continue;
      }
      tre.push(d.name);
    }
    return tre;
  }
  // natur-szenen: what has a roof or beams on posts and an open floor – loose things stand under it on purpose
  const DACH = new Set(['pergola', 'sitzpavillon', 'anbau-vordach']);
  const darunter = (a, b) =>
    (DACH.has(typeOf(a)) && typeOf(b) === 'ding') ||
    (DACH.has(typeOf(b)) && typeOf(a) === 'ding') ||
    imBeet(a, b) ||
    imBeet(b, a) ||
    offen(a, b) ||
    offen(b, a);
  // v25-pflege: what waters a bed lies in it; a hose is no building
  const SCHLAUCH = /^(vs-tropf|pf-mikro)$/,
    BEETE = /^(hochbeet|gemuese|fruehbeet|gewaechshaus|orangerie|stauden)$/,
    imBeet = (a, b) => SCHLAUCH.test(typeOf(a)) && BEETE.test(typeOf(b));
  // … and an arch, a string of lights between two posts: another thing may stand between what is solid of it (gb_innen.js offen)
  const offen = (a, b) => {
    const F = a.B && a.B.innen && a.B.innen.offen;
    if (!F || !b.B) return false;
    const P = grundriss(b, b.B);
    return !F.some(f => overlap(corners(a, f), P));
  };
  const HANG = new Set(['lichterkette', 'sonnensegel']); // (V21o) things that hang over the small things of today
  // V65: the hints that only are good to know – it is allowed right there, how one uses it, what makes room for it. Nothing of that speaks against the plan
  // (gbau/gb_hinweis_rein.js puts them last and does not count them)
  const RAT = new Set(
    'grenze-ok hecke-grenze strauch-heute bach-beet gruendach ofen feuer-regel streifen baumhaus-fall fass-wasser rundhaus-lehm ufer-frei'.split(
      ' '
    )
  );
  const GRUND_KLEIN = 'Im Entwurf anklicken und verschieben oder entfernen. In echt vorher umräumen.';
  // (garten-berater-kleines, V21o) one hint per planned thing, naming all the small things of today it stands on, and what to do
  function heuteKlein(add, it, foot, D, streift) {
    const tre = dingeTreffer(foot, D, streift);
    if (!tre.length) return;
    const text =
      tre.length === 1
        ? `Hier steht heute ${tre[0]}.`
        : `Hier stehen heute ${tre.slice(0, -1).join(', ')} und ${tre[tre.length - 1]}.`;
    add(it.id, 'hint', 'heute-klein', text, GRUND_KLEIN);
  }
  // garten-wasser2: the spring stone – its list carries pump, hose and basin; here: whether they suit the brook it feeds
  // (k: its chain from GBBAU.wasserplan or undefined). Rules of thumb: 1000–1500 l/h per 10 cm of the brook's width; what is on
  // its way runs on when the pump stops (3 cm deep over the brook's water) – the basin must hold that
  function quellTipp(add, it, B, WP) {
    const q = (B.extra && B.extra.quelle) || { kl: 0, lh: 0, watt: 0, becken: 0, mm: 0, schlauch: 0 },
      k = WP.ketten[WP.quelle.get(it.id)] || null,
      Q = GBBAU.QUELLE;
    if (!k) {
      add(
        it.id,
        q.kl ? 'hint' : 'tipp',
        'quellstein',
        q.kl
          ? `Quellstein ohne Bachlauf: Pumpe und Becken in der Liste sind für einen Bachlauf bemessen (${q.lh} Liter in der Stunde) – für sich allein reicht die Größe „${Q[0].name}“.`
          : `Quellstein: das Wasser läuft im Kreis – die Pumpe (${q.lh} Liter in der Stunde, ${q.watt} W) steht im Becken unter dem Kies.`,
        `Das Wasser steigt durch die Bohrung (25 bis 30 mm), läuft über den Stein und versickert zwischen den Kieseln im Becken: kein offenes Wasser – sicher für kleine Kinder, und Vögel trinken daran. Für ruhiges Quellen reichen 300 bis 800 Liter in der Stunde. Das Becken fasst ${q.becken} Liter; im Sommer verdunsten einige Liter am Tag – alle ein bis zwei Wochen nachfüllen. Ohne Stromanschluss: eine Solarpumpe mit Akku (Modul 10 bis 20 W). Vor dem Frost die Pumpe herausnehmen und in einem Eimer Wasser frostfrei lagern. Beginnt hier ein Bachlauf, die Größe nach der Bachbreite wählen.`
      );
      return;
    }
    if (k.quellen[0] !== it.id) {
      add(
        it.id,
        'hint',
        'quelle-doppelt',
        'An diesem Bachlauf liegt schon ein Quellstein – eine Pumpe je Lauf genügt.',
        'Jeder Quellstein bringt Pumpe, Schlauch und Becken in die Liste. Zwei Quellen an einem Lauf speist eine Pumpe über ein T-Stück mit zwei Hähnen.'
      );
      return;
    }
    const n0 = Math.round(k.breit * 100) * 100,
      n1 = Math.round(k.breit * 150) * 100,
      pass =
        Q[
          Math.max(
            1,
            Q.findIndex((e, i) => i > 0 && e.pumpe[1] >= n0)
          )
        ] || Q[Q.length - 1],
      klein = q.lh < n0 * 0.9,
      gross = q.lh > n1 * 1.7,
      hl = Math.ceil(k.laenge + 2),
      V = Math.round(k.flaeche * 3) * 10,
      wo = `Quellstein am Bachlauf (${de(k.laenge)} m lang, Wasser rund ${de(k.breit)} m breit)`;
    add(
      it.id,
      klein ? 'hint' : gross ? 'tipp' : 'gut',
      'quellstein',
      klein
        ? `${wo}: der Lauf braucht ${n0} bis ${n1} Liter in der Stunde – die Pumpe in der Liste schafft ${q.lh}. Größe „${pass.name}“ wählen.`
        : gross
          ? `${wo}: die Pumpe in der Liste (${q.lh} Liter in der Stunde) ist größer als nötig – ${n0} bis ${n1} genügen, Größe „${pass.name}“.`
          : `${wo}: die Pumpe in der Liste passt – ${q.lh} Liter in der Stunde, nötig sind ${n0} bis ${n1}.`,
      `Faustwert: je 10 cm Bachbreite 1000 bis 1500 Liter in der Stunde. Die Pumpe steht im Becken am unteren Ende des Laufs (unter einem Gitter mit Kies) oder im Teich, in den er mündet; bei 1 m Förderhöhe bringt sie noch zwei Drittel bis drei Viertel ihrer Nennleistung. Schlauch: ${q.mm} mm innen (bis 4000 Liter in der Stunde 25 mm, bis 8000 32 mm, darüber 38 mm – ein zu dünner Schlauch bremst mehr als die Höhe), neben dem Lauf eingegraben, so lang wie der Lauf plus 2 m: hier rund ${hl} m${hl > q.schlauch ? ' – in der Liste stehen ' + q.schlauch + ' m' : ''}. Steht die Pumpe, läuft nach, was unterwegs ist: rund ${V} Liter (3 cm auf ${de(k.flaeche)} m² Wasser); ${k.teich != null ? 'der Teich, in den der Lauf mündet, nimmt das auf – dort steht auch die Pumpe, das Becken unter dem Quellstein ist dann nur sein Fuß' : 'das Becken fasst ' + q.becken + ' Liter' + (V > q.becken * 0.7 ? ' – zu knapp: den Lauf in einen Teich münden lassen oder den Quellstein größer wählen' : '')}.${k.fall > 0 ? ' Förderhöhe: die ' + (k.stufen > 1 ? k.stufen + ' Staustufen des Laufs heben' : 'Staustufe des Laufs hebt') + ' die Quelle um ' + Math.round(k.fall * 100) + ' cm.' : ''} Strom: ${q.watt} W, bei zwölf Stunden am Tag von April bis Oktober rund ${Math.round((q.watt * 12 * 200) / 1000)} kWh. Vor dem Frost die Pumpe herausnehmen.`
    );
    if (k.unten)
      add(
        it.id,
        'hint',
        'quelle-unten',
        'Das Wasser dieses Bachlaufs läuft auf den Quellstein zu – er ist von der anderen Seite her abgesteckt.',
        'Das Wasser läuft vom ersten Pflock zum nächsten. Den Quellstein an das andere Ende setzen – oder den Lauf vom Quellstein aus neu abstecken.'
      );
  }
  // garten-wasser2: weir step, footbridge, stepping stones – one tip each, and what the plan's waters say about its place
  function amWasserTipp(add, it, B, WP, items) {
    const art = GBKAT.amWasser(it.typ || B.typ),
      o = B.o,
      x = B.extra || {};
    if (art === 'quelle') return quellTipp(add, it, B, WP);
    if (art === 'stufe') {
      const pid = WP.stufe.get(it.id),
        k = pid != null ? WP.ketten[WP.lauf.get(pid)] : null,
        st = items.find(q => q.id === pid),
        cm = Math.round(((x.stufe && x.stufe.fall) || 0.1) * 100);
      if (!k)
        return add(
          it.id,
          'hint',
          'staustufe',
          'Die Staustufe liegt auf keinem Bachlauf – quer über einen Bachlauf abstecken, von Ufer zu Ufer.',
          'Sie staut das Wasser des Stücks, auf dem sie liegt: oberhalb steht es um ihren Fall höher.'
        );
      add(
        it.id,
        'tipp',
        'staustufe',
        `Staustufe: ${cm} cm Fall – oberhalb steht das Wasser um so viel höher, auch wenn die Pumpe aus ist.${k.stufen > 1 ? ` Der Lauf hat ${k.stufen} Stufen mit zusammen ${Math.round(k.fall * 100)} cm Fall.` : ''}`,
        'Die Steine hochkant in Mörtel oder Lehm auf die Folie setzen und an beiden Ufern in die Böschung einbinden – sonst läuft das Wasser um die Stufe herum. Die Überlaufkante waagerecht und 2 bis 3 cm tiefer als die Flügel: dort läuft das Wasser als breiter Film, je 10 cm Kante 1000 bis 1500 Liter in der Stunde. 5 bis 15 cm Fall plätschern, ohne zu spritzen; unter der Stufe ein tieferes Becken mit groben Kieseln, sonst spült es den Kies aus. Jede Stufe kostet Förderhöhe: die Pumpe hebt den ganzen Fall des Laufs wieder hinauf.'
      );
      // across the brook? (its local x against the piece's)
      if (st && Math.abs(Math.cos(((it.az - st.az) * Math.PI) / 180)) > 0.7)
        add(
          it.id,
          'hint',
          'stufe-laengs',
          'Die Staustufe liegt längs im Bachlauf – quer abstecken, von Ufer zu Ufer.',
          'Ihre Steine stehen quer zum Wasser; das Wasser fällt dort, wo ihre Mitte liegt.'
        );
      return;
    }
    const u = WP.ueber.get(it.id) || { wasser: false, enden: [false, false] };
    if (art === 'steg') {
      const s = x.steg || { q: [8, 14], hl: 0, deck: 0.25 };
      add(
        it.id,
        'tipp',
        'holzsteg',
        `Holzsteg ${de(o.w)} m: Tragbalken ${s.q[0]}/${s.q[1]} cm, quer darauf Bohlen mit Fuge${s.hl ? `, Handlauf in ${Math.round(s.hl * 100)} cm Höhe` : ` – ohne Geländer, das Deck liegt ${Math.round(s.deck * 100)} cm über dem Ufer`}.`,
        'Spannweiten für 500 kg je m²: Tragbalken 8/14 bis 2,5 m, 8/18 bis 3,2 m, 10/20 bis 4 m. Die Balken liegen an jedem Ufer 30 cm auf Gehwegplatten im Kiesbett – nie auf der Erde und nie auf der Teichfolie. Lärche, Douglasie oder Eiche halten ohne Anstrich 15 bis 25 Jahre; die Bohlen sägerau oder geriffelt mit 8 mm Fuge – glattes Holz wird nass rutschig. Ein Geländer braucht ein Steg erst ab 1 m Fallhöhe; für Kinder und am Teich ist ein Handlauf in 90 cm Höhe trotzdem gut.'
      );
      if (!u.wasser)
        add(
          it.id,
          'hint',
          'steg-trocken',
          'Unter dem Holzsteg liegt kein Wasser – von Ufer zu Ufer über einen Bachlauf oder die schmale Stelle eines Teichs abstecken.',
          'Er hebt sich mit dem Wasser, über dem er liegt: so bleibt er auch über einem gestauten Bachlauf trocken.'
        );
      else if (u.enden[0] || u.enden[1])
        add(
          it.id,
          'hint',
          'steg-kurz',
          'Ein Ende des Holzstegs liegt im Wasser – länger abstecken: beide Auflager gehören aufs Ufer.',
          'Die Balken brauchen an jedem Ufer 30 cm Auflager auf festem Grund neben der Folie.'
        );
      return;
    }
    const t = x.tritt || { n: 0, schritt: 0 };
    add(
      it.id,
      'tipp',
      'trittsteine',
      `Trittsteine ${de(o.w)} m: ${t.n} Platten, ${t.schritt} cm von Mitte zu Mitte${u.wasser ? ' – sie führen durchs Wasser' : ''}.`,
      'Schrittmaß 60 bis 65 cm von Mitte zu Mitte, die Platten mindestens 40 cm groß und rau. Im Rasen bündig mit der Grasnarbe in ein Splittbett legen – dann fährt der Mäher darüber. ' +
        (u.wasser
          ? 'Im Wasser: nur im Flachwasser bis 30 cm Tiefe, jede Platte auf einen Sockel aus Betonsteinen (auf Vlies, damit die Folie heil bleibt), die Trittfläche 3 bis 5 cm über dem Wasser. Nasse Steine sind glatt – für kleine Kinder kein Weg.'
          : 'Durch flaches Wasser gelegt, stehen sie auf Sockeln und ragen 3 bis 5 cm heraus.')
    );
  }
  const SUN = ['Norden', 'Nordosten', 'Osten', 'Südosten', 'Süden', 'Südwesten', 'Westen', 'Nordwesten'];
  // compass direction the front (local +y) faces – in the coordinates one computes in (lage: GPSUN.wahr makes the true one of it: every
  // word for a direction and every rule about the sun asks that)
  const frontDeg = it => (((it.az - 90) % 360) + 360) % 360;
  const dirName = deg => SUN[Math.round(GPSUN.wahr(deg) / 45) % 8];
  const typeOf = it => it.typ || (it.B && it.B.typ);
  const geraet = it => (T => !!(T.vs || T.masch))(GBKAT.typ(typeOf(it)) || {}); // natur-waerme: what belongs to the supply (stove, tank, battery); v25-werkstatt: a machine
  // v25-werkstatt: two workshops wall to wall (a hall and its annex) – what overlaps is their eaves
  const tiefIn = (A, B) =>
    A.some(p => inP(p, B) && Math.min(...B.map((q, i) => segDist(p, q, B[(i + 1) % B.length]))) > 0.75);
  const anbauWerk = (a, b, A, B) =>
    typeOf(a) === 'werkschuppen' && typeOf(b) === 'werkschuppen' && !tiefIn(A, B) && !tiefIn(B, A);
  // v44-werk: a stove, a shelf, a broom that stand wholly inside a workshop or a cleared garage are its furniture
  const imRaum = (it, F, R) =>
    typeOf(it) === 'ding' && F.every(p => inP(p, R) || Math.min(...R.map((q, i) => segDist(p, q, R[(i + 1) % R.length]))) < 0.15); // prettier-ignore
  // what of the things themselves is a poisonous or a prickly plant: a low hedge of box, ivy up a wall or a fence, roses along it
  const GRUEN = it => {
    const o = it.B.o || {};
    if (o.hecke === 'buchs' || o.hecke === 'wolke') return { id: 'buchsbaum', name: 'Buchs' };
    if (o.wuchs === 'efeu' || o.ranke === 'efeu') return { id: 'efeu', name: 'Efeu' };
    return o.ranke === 'rosen' ? { id: 'kletterrose', name: 'Kletterrosen' } : null;
  };
  // where children play and animals live: { kinder: is there a thing for them, gift, dornen: Map(thing → what of it grows near it) }
  function kinderNah(items, plants) {
    const was = it => (typeOf(it) === 'ding' ? ((it.B.innen && it.B.innen.liste[0]) || {}).d : typeOf(it)),
      D = items.map(it => ({ it, wer: GPGIFT.fuer(was(it)) })).filter(q => q.wer),
      leer = new Map();
    if (!D.length) return { kinder: false, gift: leer, dornen: leer };
    for (const q of D) {
      q.foot = grundriss(q.it, q.it.B);
      q.von = (px, py) => (inP([px, py], q.foot) ? 0 : polyDist(q.foot, [[px, py]]));
    }
    const P = [...(plants || [])];
    for (const it of items) {
      const g = GRUEN(it),
        F = g && grundriss(it, it.B);
      if (g) P.push({ ...g, von: q => (overlap(q.foot, F) ? 0 : polyDist(q.foot, F)) });
    }
    const zu = M => new Map([...M].map(([q, L]) => [q.it, L]));
    return { kinder: D.some(q => q.wer === 'kinder'), gift: zu(GPGIFT.gift(D, P)), dornen: zu(GPGIFT.dornen(D, P)), wer: new Map(D.map(q => [q.it, q.wer])) }; // prettier-ignore
  }
  function check(items, site, x = {}) {
    items = items.filter(it => it.typ !== 'leitung'); // natur-versorgung: a cable in the ground – vs/vs_kern.js checks it
    // natur-strom: a device of the supply on a roof, at a wall or in a building is where it belongs – vs/vs_kern.js checks it
    const drinnen = it => {
      if (!(GBKAT.typ(typeOf(it)) || {}).vs) return false;
      const v = (it.B.extra && it.B.extra.vs) || {};
      if (v.oben) return true;
      const p = [it.x, it.y],
        im = P => inP(p, P) || Math.min(...P.map((q, i) => segDist(p, q, P[(i + 1) % P.length]))) < 0.4;
      return (
        ((site && site.buildings) || []).some(b => im(b.foot)) ||
        items.some(q => q !== it && q.B.facts.geschlossen && im(corners(q, wallRect(q.B))))
      );
    };
    items = items.filter(it => !drinnen(it));
    const out = [],
      add = (id, lvl, k, text, grund, mit) => out.push({ id, lvl, k, text, grund: grund || '', ...(mit && { mit }) }); // (mit: where the plants stand it speaks of)
    const closed = items.filter(it => it.B.facts.geschlossen),
      lose = []; // natur-szenen: [id, metres to the brook] of the loose things there
    let atBoundary = 0;
    const SPIEL = kinderNah(items, x.plants);
    // open water in a plan with things for small children: said once, at the first of it
    const becken = it => typeOf(it) === 'ding' && !!it.B.innen && it.B.innen.liste.some(q => q.d === 'al-pool'),
      wasser = SPIEL.kinder && items.find(it => becken(it) || /^teich/.test(typeOf(it)));
    if (wasser)
      add(
        wasser.id,
        'hint',
        'wasser-kinder',
        `${wasser.B.facts.name}: Kleine Kinder können schon in wenigen Zentimetern Wasser ertrinken, und im Plan stehen Dinge zum Spielen.`,
        'Sicher ist ein Zaun rundherum, mindestens 1 m hoch, mit engen Latten und einem Tor, das ein kleines Kind nicht aufbekommt. ' +
          (becken(wasser)
            ? 'Nach dem Baden abdecken und die Leiter wegnehmen. '
            : 'Oder ein festes Gitter knapp unter der Oberfläche; unter drei Jahren können sich Kinder darauf aber nicht hochstützen. Ein Quellstein plätschert auch, ganz ohne offenes Wasser. ') +
          'Aufsicht braucht es immer (Aktion Das Sichere Haus).'
      );
    // garten-wasser2: brooks as chains with their spring stones – worked out once per check, when a water asks
    let WP = null;
    const wplan = () => WP || (WP = GBBAU.wasserplan(items));
    for (const it of items) {
      const B = it.B,
        f = B.facts,
        o = B.o,
        nm = f.name,
        foot = grundriss(it, B), // natur-wege
        roofC = B.foot.form ? foot : corners(it, B.foot.roof);
      // ---- the boundary: outside, the 3 m of § 6, what may stand at the boundary ----
      if (site && site.boundary) {
        const bd = site.boundary;
        if (!ganzIn(foot, bd))
          add(
            it.id,
            'warn',
            'grenze-aussen',
            `${nm} steht nicht ganz auf dem Grundstück.`,
            'Alles Geplante muss innerhalb der Grundstücksgrenze stehen.'
          );
        else {
          const d = polyDist(foot, bd);
          if (!ganzIn(roofC, bd))
            add(
              it.id,
              'warn',
              'dach-grenze',
              `Das Dach von „${nm}“ ragt über die Grenze.`,
              'Dachüberstand und Rinne müssen auf dem eigenen Grundstück bleiben.'
            );
          if (d < 3 - 1e-6) {
            const privileg = f.geschlossen && !f.aufenthalt && !f.feuer && f.wandMittel <= 3.0;
            if (f.klein) {
              // small things cast no distance area; what matters is the neighbour: smell and smoke
              if (typeOf(it) === 'kompost' && d < 1)
                add(
                  it.id,
                  'hint',
                  'kompost-grenze',
                  `Kompost: ${de(d)} m von der Grenze.`,
                  'Dicht an der Grenze stören Geruch und Fliegen die Nachbarn – ein, zwei Meter Abstand und ein Platz im Halbschatten auf offenem Boden sind besser.'
                );
              else if (f.funken && d < 5)
                add(
                  it.id,
                  'hint',
                  'feuer-grenze',
                  `${nm}: ${de(d)} m von der Grenze – der Rauch zieht hinüber.`,
                  'Nur trockenes Holz verbrennen und auf den Wind achten; mit etwas Abstand zur Grenze bleibt der Frieden mit den Nachbarn.'
                );
            } else if (!f.geschlossen)
              add(
                it.id,
                'hint',
                'grenze-offen',
                `${nm}: ${de(d)} m von der Grenze.`,
                'Offene Bauten wie Pergolen lösen in der Regel keine Abstandsfläche aus; Rücksicht auf die Nachbarn (Schatten, Einblick) lohnt trotzdem.'
              );
            else if (privileg) {
              atBoundary += Math.max(o.w, o.d);
              add(
                it.id,
                'hint',
                'grenze-ok',
                `${nm}: ${de(d)} m von der Grenze – als Gebäude ohne Aufenthaltsraum und Feuerstätte dort zulässig.`,
                `Ohne eigene Abstandsfläche dürfen Gebäude ohne Aufenthaltsräume und Feuerstätten mit mittlerer Wandhöhe bis 3 m an der Grenze stehen, je Grenze bis 9 m, zusammen bis 18 m (${QUELLE.abstand}).`
              );
            } else
              add(
                it.id,
                'warn',
                'grenze-3m',
                `${nm}: nur ${de(d)} m von der Grenze – 3 m Abstand halten.`,
                `${f.feuer ? 'Mit Feuerstätte' : f.aufenthalt ? 'Mit Aufenthaltsraum' : 'Mit mehr als 3 m mittlerer Wandhöhe'} gilt die Abstandsfläche: 0,4 × Wandhöhe, mindestens 3 m (${QUELLE.abstand}).`
              );
          }
        }
      }
      // ---- the brook ----
      if (site && site.brook && !f.flaeche && !SCHLAUCH.test(typeOf(it))) {
        const db = Math.min(...foot.map(p => site.brook(p[0], p[1])));
        // natur-szenen: a bench, a lantern, a tray is no building – one word for all the loose things there (below), not one each
        if (db < 10 && typeOf(it) === 'ding') lose.push([it.id, db]);
        else if (db < 10)
          add(
            it.id,
            db < 5 ? 'warn' : 'hint',
            'bach',
            `${nm}: ${de(db)} m vom Bach – im Gewässerrandstreifen.`,
            `Der Randstreifen ist im Außenbereich 10 m breit (im Ort 5 m): dort nichts lagern, was Hochwasser fortträgt, kein Dünger, keine Pflanzenschutzmittel; Bauten am Gewässer können eine wasserrechtliche Genehmigung brauchen – untere Wasserbehörde fragen (${QUELLE.bach}).${db < (site.wet || 6) ? ' Dazu ist der Boden so nah am Bach feucht: Pfostenfüße und Schwellen leiden.' : ''}`
          );
      }
      // ---- (garten-berater-kleines, V21o) a planned thing stands on the small things of today: the adviser knows them ----
      // a surface under them is right (a terrace under the table); a line grazing them by less than 10 cm and a hanging thing never
      if (x.dinge && x.dinge.length && !f.flaeche && !HANG.has(typeOf(it))) heuteKlein(add, it, foot, x.dinge, false);
      // ---- natur-linien: a hedge, a fence, a wall along a curve – measured along the whole line, no building ----
      if (GBLINIE.hat(typeOf(it))) {
        const dist =
          site && site.boundary
            ? L =>
                Math.min(
                  ...L.map(p =>
                    Math.min(
                      ...site.boundary.map((q, i) => segDist(p, q, site.boundary[(i + 1) % site.boundary.length]))
                    )
                  )
                )
            : null;
        const bach = site && site.brook ? L => Math.min(...L.map(p => site.brook(p[0], p[1]))) : null;
        for (const r of GBLINIE.rat({ ...it, typ: typeOf(it) }, B, { dist, bach, quelle: QUELLE.bach }))
          add(it.id, ...r);
        continue;
      }
      // ---- areas and beds: nothing of building law, the practice of gardening ----
      if (f.flaeche) {
        const A = B.foot.form ? f.grund : o.w * o.d, // natur-wege
          ty = typeOf(it),
          db = site && site.brook ? Math.min(...foot.map(p => site.brook(p[0], p[1]))) : 99,
          shade = [
            ...(x.plants || [])
              .filter(
                p =>
                  p.tree &&
                  p.r > 1 &&
                  (inP([p.x, p.y], foot) ||
                    Math.min(...foot.map((q, i) => segDist([p.x, p.y], q, foot[(i + 1) % foot.length]))) < p.r)
              )
              .map(p => p.name),
            ...(((site && site.trees) || []).some(t => inP([t[0], t[1]], foot)) ? ['einem Baum von heute'] : []),
          ];
        for (const q of GBFLAECHE.rat(ty, B, { schatten: shade, bach: db })) add(it.id, ...q); // natur-flaechen
        for (const q of GBHANGBACH.rat(ty, B, { bach: db })) add(it.id, ...q); // planer-gutachten: a brook down a slope
        if (ty === 'gemuese') {
          if (shade.length)
            add(
              it.id,
              'hint',
              'beet-schatten',
              `Das Gemüsebeet liegt unter ${shade[0]}.`,
              'Gemüse braucht Sonne, mindestens sechs Stunden am Tag; Baumwurzeln holen sich Wasser und Nährstoffe aus dem Beet. Im Halbschatten gedeihen noch Salat, Spinat, Mangold und Kräuter.'
            );
          add(
            it.id,
            'tipp',
            'beet-wasser',
            `Gemüsebeet ${de(A)} m²: im Sommer rund ${Math.round((A * 20) / 10) * 10} Liter Gießwasser in der Woche.`,
            'Faustwert 20 Liter je m² und Woche. Ohne Wasseranschluss: Regenwasser vom Dach sammeln (ein Glashaus- oder Laubendach füllt eine Tonne nach der anderen), mulchen, morgens gießen. Fruchtfolge: Starkzehrer (Kohl, Tomaten), dann Mittel-, dann Schwachzehrer.'
          );
        } else if (ty === 'wiese')
          add(
            it.id,
            'tipp',
            'wiese',
            `Blumenwiese ${de(A)} m²: ein- bis zweimal im Jahr mähen, nicht düngen.`,
            'Erster Schnitt ab Mitte Juni, wenn die Margeriten verblüht sind, der zweite im September; das Mähgut ein paar Tage liegen lassen (Samen fallen aus) und dann abräumen – auf magerem Boden blüht es am reichsten. Regionales Saatgut säen, im ersten Jahr braucht es Geduld.'
          );
        else if (ty === 'rasen')
          add(
            it.id,
            'tipp',
            'rasen',
            `Rasen ${de(A)} m²: ohne Wasseranschluss wird er im Hochsommer braun und erholt sich im Herbst.`,
            'Ein Kräuterrasen mit Klee, Gänseblümchen und Schafgarbe bleibt länger grün, braucht keinen Dünger und nur alle zwei, drei Wochen den Mäher.'
          );
        else if (ty === 'stauden')
          add(
            it.id,
            'tipp',
            'stauden',
            `Staudenbeet ${de(A)} m²: etwa ${Math.round(A * 7)} Pflanzen, in Gruppen zu drei bis fünf.`,
            `Sechs bis acht Stauden je m²; eine Mulchschicht spart Gießen und Jäten.${shade.length ? ' Unter Bäumen Schattenstauden wählen: Funkien, Storchschnabel, Elfenblume, Farne.' : ' In voller Sonne ohne Gießen: Lavendel, Katzenminze, Sonnenhut, Fetthenne, Salbei.'}`
          );
        else if (ty === 'kies' && A > 20)
          add(
            it.id,
            'hint',
            'kies-gross',
            `Kiesfläche ${de(A)} m²: große Kiesflächen heizen sich auf und bieten Tieren nichts.`,
            'Als Weg, Sitzplatz oder Stellfläche ist Kies gut – der Regen versickert. Als Fläche lieber bepflanzen oder als Blumenwiese anlegen.'
          );
        else if (GBKAT.wasser(ty) === 'lauf') {
          // garten-wasser (V21f): a brook of one's own – a liner, a pump, a basin at its end
          // garten-wasser2: pump, hose and basin stand in the list of the brook's spring stone – or the tip says that one is missing
          const kq = wplan().ketten[wplan().lauf.get(it.id)],
            hatQ = !!(kq && kq.quellen.length);
          add(
            it.id,
            'tipp',
            'bachlauf',
            `Bachlauf ${de(o.w)} m: Folie in einer Mulde, darauf Kies und Feldsteine; eine Pumpe im Teich oder in einem Becken am Ende hebt das Wasser zur Quelle${hatQ ? '' : ' – ein Quellstein fehlt noch'}.`,
            'Als Treppe aus flachen Becken bauen, jedes waagerecht mit 5 bis 15 cm Fall zum nächsten – so bleibt Wasser stehen, wenn die Pumpe aus ist, und Vögel können trinken. Die Folie an den Rändern hochziehen (Kapillarsperre), sonst saugt der Rasen den Lauf leer. Pumpe: je 10 cm Bachbreite rund 1000 bis 1500 Liter in der Stunde; ein Solarmodul reicht für ein Rinnsal. Das Becken am Ende muss das Wasser fassen, das im Lauf unterwegs ist. ' +
              (hatQ
                ? 'Pumpe, Schlauch und Becken stehen beim Quellstein dieses Laufs in der Materialliste – einmal je Lauf.'
                : 'Pumpe, Schlauch und Becken kommen mit einem Quellstein in die Materialliste (Regal „Wege“): ihn an den Anfang des Laufs setzen – einmal je Lauf.')
          );
          // garten-wasser2: this piece ends in a pond
          if (wplan().muendet.has(it.id))
            add(
              it.id,
              'gut',
              'bach-muendung',
              'Der Bachlauf mündet hier in den Teich: sein Wasser liegt auf der Höhe des Teichs.',
              'Ein Bachlauf endet auf der Höhe des Teichs oder darüber, nie darunter – sonst liefe der Teich in den Bach aus. Die Pumpe steht im Teich (in einem Korb, 20 cm über dem Grund) und hebt das Wasser zur Quelle; steht sie, nimmt der Teich auf, was nachläuft – er steigt dabei nur um Millimeter.'
            );
          if (db < 10)
            add(
              it.id,
              'hint',
              'bach-teich',
              `Der Bachlauf liegt ${de(db)} m vom Bach – im Gewässerrandstreifen.`,
              `Den Lauf nicht mit dem Bach verbinden und kein Bachwasser ableiten; im Randstreifen vorher die untere Wasserbehörde fragen (${QUELLE.bach}).`
            );
        } else if (GBKAT.wasser(ty) === 'teich') {
          add(
            it.id,
            'tipp',
            'teich',
            ty === 'teichfrei'
              ? `Teich in freier Form: dieses Stück fasst rund ${B.extra && B.extra.teich} Liter, die tiefste Stelle des Teichs mindestens 80 cm.`
              : ty === 'teich-rund' && o.w < 2.6
                ? `Tümpel: rund ${B.extra && B.extra.teich} Liter Wasser – für Molche und Libellen genug; er darf im Sommer flach werden.`
                : // echt-bauen gelaende: as deep as its width allows (gb_mulde.js)
                  `${nm}: rund ${B.extra && B.extra.teich} Liter Wasser, die tiefste Stelle ${Math.round(((B.extra && B.extra.tief) || 0.8) * 100)} cm.` +
                  (B.extra && B.extra.tief < 0.8
                    ? ' Für 80 cm müsste er breiter sein, so friert er im strengen Winter durch.'
                    : ''),
            (ty === 'teichfrei'
              ? 'In sanften Bögen abstecken – an scharfen Ecken wirft die Folie Falten; die Enden bleiben flache Kiesufer. '
              : '') +
              'Drei Zonen: Sumpfzone bis 20 cm, Flachwasser bis 50 cm, Tiefwasser ab 80 cm – dort friert er nicht durch. Ein flaches Ufer lässt Igel und Vögel wieder heraus. Mit Regenwasser füllen; ohne Fische kommen Molche, Frösche und Libellen. Für kleine Kinder den Teich einzäunen oder ein Gitter knapp unter die Wasseroberfläche legen. Im Außenbereich vor dem Ausheben beim Bauamt nachfragen.'
          );
          if (shade.length)
            add(
              it.id,
              'hint',
              'teich-laub',
              `Der Teich liegt unter ${shade[0]}.`,
              'Laub im Wasser wird zu Schlamm und nährt Algen: Abstand zu Bäumen halten oder im Herbst ein Netz spannen. Fünf bis sechs Stunden Sonne am Tag sind gut.'
            );
          if (db < 10)
            add(
              it.id,
              'hint',
              'bach-teich',
              `Der Teich liegt ${de(db)} m vom Bach – im Gewässerrandstreifen.`,
              `Den Teich nicht mit dem Bach verbinden und kein Bachwasser ableiten; im Randstreifen vorher die untere Wasserbehörde fragen (${QUELLE.bach}).`
            );
        } else if (ty === 'platten')
          add(
            it.id,
            'tipp',
            'platten',
            'Platten im Splittbett mit offenen Fugen verlegen, 2 % Gefälle vom Haus weg.',
            'So läuft Regen ab und versickert in den Fugen; unter dem Splitt 15 bis 20 cm Schotter als Frostschutz. Ohne Beton bleibt die Terrasse rückbaubar.'
          );
        if (ty === 'weg-frei') GBWEG.rat(add, it, { P: foot, site, inP }); // natur-wege
        if (GBKAT.amWasser(ty)) amWasserTipp(add, it, B, wplan(), items); // garten-wasser2
        if (ty === 'hecke' || ty === 'wildhecke') {
          // the neighbour law measures from the middle of the plants (§ 47); the distance grows with the height (§ 45)
          const need =
              o.h <= 1 ? 0.25 : o.h <= 1.5 ? 0.5 : o.h <= 2 ? 0.75 : Math.round((0.75 + (o.h - 2)) * 100) / 100,
            dm = site && site.boundary ? polyDist(corners(it, [-o.w / 2, o.w / 2, -0.01, 0.01]), site.boundary) : 99,
            dz = v => String(v).replace('.', ','),
            law =
              'Thüringer Nachbarrechtsgesetz § 45 Abs. 1: Hecken bis 1 m Höhe 0,25 m, bis 1,5 m 0,50 m, bis 2 m 0,75 m, darüber 0,75 m plus die Mehrhöhe – gemessen von der Mitte der Pflanzen (§ 47). Neben Acker, Weide oder Kleingarten gilt das Doppelte (§ 46).';
          if (dm < need - 1e-6)
            add(
              it.id,
              'warn',
              'hecke-grenze',
              `${nm}, ${dz(o.h)} m hoch: ihre Mitte steht ${de(dm)} m von der Grenze – nötig sind ${dz(need)} m.`,
              law
            );
          else if (dm < 2 * need)
            add(
              it.id,
              'hint',
              'hecke-grenze',
              `${nm}: ${de(dm)} m von der Grenze – das reicht (nötig ${dz(need)} m), neben Acker oder Weide aber das Doppelte.`,
              law
            );
          if (ty === 'hecke')
            add(
              it.id,
              'tipp',
              'hecke',
              `Schnitthecke ${de(o.w)} m: etwa ${Math.round(o.w * 3.5)} Pflanzen, Schnitt ab Ende Juni.`,
              'Drei bis vier Pflanzen je Meter (Hainbuche, Liguster, Feldahorn). Vom 1. März bis 30. September sind starke Rückschnitte und das Auf-den-Stock-Setzen verboten, Form- und Pflegeschnitte erlaubt (Bundesnaturschutzgesetz § 39 Abs. 5) – vor dem Schnitt nach Nestern sehen.'
            );
          else
            add(
              it.id,
              'tipp',
              'hecke',
              `Wildobst-Hecke ${de(o.w)} m: ${Math.max(2, Math.round(o.w / 1.15))} Sträucher, Blüte und Ernte von Mai bis Oktober.`,
              'Ein Strauch je gutem Meter, bei Platz zweireihig versetzt: Hasel, Holunder, Hundsrose, Kornelkirsche, Aronia, Maibeere. Alle paar Jahre abschnittsweise verjüngen (Oktober bis Februar). Dicht und dornig hält sie auch Ziegen ab.'
            );
        } else if (ty === 'zaun')
          add(
            it.id,
            'tipp',
            'zaun',
            'Staketenzaun: Pfosten alle 1,80 m, unten eine Handbreit Luft für Igel.',
            'Kastanie und Lärche halten ohne Anstrich 15 bis 20 Jahre; die Pfosten in Einschlaghülsen statt in Beton – so bleiben sie trocken und der Zaun rückbaubar. Zäune an der Grenze mit dem Nachbarn absprechen; im Außenbereich vorher das Bauamt fragen.'
          );
        else if (ty === 'sichtschutz')
          add(
            it.id,
            'tipp',
            'zaun',
            'Sichtschutzwand: zwischen den Latten einen Fingerbreit Luft lassen.',
            'So trocknet das Holz, und der Wind drückt weniger; ab 1,80 m Höhe die Pfosten tiefer setzen oder abstreben. Wände an der Grenze mit dem Nachbarn absprechen; im Außenbereich vorher das Bauamt fragen.'
          );
        else if (ZAUN_TIPP[ty]) {
          // garten-zaeune (V21e): the six fences and two gates added – one tip each, the gates with their clear width
          const z = ZAUN_TIPP[ty],
            licht = B.extra && B.extra.licht;
          add(it.id, 'tipp', 'zaun', z[0].replace('{licht}', (licht || 0).toFixed(2).replace('.', ',')), z[1]);
        }
        // natur-bach: what is built for the bank of the brook
        for (const w of GBUFER.rat(GBKAT.typ(ty), B, db, QUELLE.bach)) add(it.id, ...w);
        if (db < 10 && (ty === 'gemuese' || ty === 'stauden' || ty === 'rasen'))
          add(
            it.id,
            'hint',
            'bach-beet',
            `${nm}: ${de(db)} m vom Bach – hier nicht düngen und keine Pflanzenschutzmittel.`,
            `Im Gewässerrandstreifen (im Außenbereich 10 m, im Ort 5 m) sind Dünger und Pflanzenschutzmittel verboten (${QUELLE.bach}).`
          );
        else if (db < 10 && ty === 'wiese')
          add(
            it.id,
            'gut',
            'bach-wiese',
            'Die Blumenwiese am Bach passt in den Gewässerrandstreifen.',
            'Ungedüngt und selten gemäht schützt sie das Wasser und ist Lebensraum für Insekten.'
          );
        // (garten-berater-kleines, V21o) a hedge or fence may cross the small things of today; grazing them by less than 10 cm it does not
        if (f.linie && x.dinge && x.dinge.length) heuteKlein(add, it, foot, x.dinge, true);
        continue;
      }
      // ---- other buildings ----
      // natur-aussen: a lamp on a wall, a wreath on a door touch their house on purpose
      const anWand = q => !!(q.B && q.B.innen && q.B.innen.haengt) || !!(GBKAT.typ(typeOf(q)) || {}).luft; // … a string of lights hangs over everything
      if (anWand(it)) continue;
      for (const b of (site && site.buildings) || []) {
        if (geraet(it)) break; // natur-waerme: a device stands in a building on purpose
        if (imRaum(it, foot, b.foot)) continue; // v44-werk
        // garten-anbau (V20x): a lean-to stands at its house on purpose
        if (o.an && o.an === b.key) continue;
        // V42: a roof on posts over the mill and beside today's lean-to is what the workshop needs when it rains; one with walls is another building
        if (b.key === 'werkstatt' && typeOf(it) === 'werkschuppen' && o.zu === 'dach') continue;
        if (overlap(foot, b.foot))
          add(
            it.id,
            'warn',
            'ueber-' + b.key,
            `${nm} überschneidet sich mit ${b.name === 'Pavillon' ? 'dem geplanten Pavillon' : b.name}.`,
            'Zwei Bauten können nicht am selben Platz stehen – verschieben oder das andere Gebäude in der Draufsicht versetzen.'
          );
        else {
          const d = polyDist(foot, b.foot),
            // v43-vor: a roof open at both ends between two buildings is the covered way from one to the other
            // (v44-werk: … and today's garage moved to a workshop is one of its rooms)
            gang =
              typeOf(it) === 'werkschuppen' &&
              (b.key === 'garage' || (o.zu === 'einzeln' && o.sl === 'offen' && o.sr === 'offen'));
          if (d < 1 && !f.klein && !gang)
            add(
              it.id,
              'hint',
              'nah-' + b.key,
              `${nm}: nur ${de(d)} m neben ${b.name}.`,
              'Unter 1 m kommt man zum Streichen und Reparieren kaum noch an die Wand, und Laub und Nässe bleiben im Spalt.'
            );
          else if (f.feuer && d < 5)
            add(
              it.id,
              'hint',
              'feuer-nah-' + b.key,
              `${nm}: ${de(d)} m neben ${b.name} – Funkenflug bedenken.`,
              'Ein Holzofen wirft bei Wind Funken: zu Holzbauten und Holzlagern einige Meter Abstand, Ofenrohr mit Funkenschutz.'
            );
        }
      }
      for (const other of items) {
        if (other === it || other.id < it.id || other.B.facts.flaeche) continue;
        if ((geraet(it) && !other.B.facts.klein) || (geraet(other) && !f.klein)) continue; // natur-waerme
        if (anWand(other)) continue; // natur-aussen
        const of = grundriss(other, other.B); // natur-wege
        // garten-anbau (V20x): a lean-to and the planned house it leans on
        if (o.an === 'p:' + other.id || other.B.o.an === 'p:' + it.id) continue;
        if (GBGEL.vertraegt(it, other)) continue; // echt-bauen gelaende: walls meet, steps lead up to a terrace
        if (darunter(it, other)) continue; // natur-szenen: a bench under a canopy, a table in a pergola
        if (anbauWerk(it, other, foot, of)) continue; // v25-werkstatt
        if (typeOf(other) === 'werkschuppen' && imRaum(it, foot, of)) continue; // v44-werk
        if (typeOf(it) === 'werkschuppen' && imRaum(other, of, foot)) continue;
        if (overlap(foot, of) && !(f.klein && other.B.facts.klein && !ineinander(it, other)))
          add(
            it.id,
            'warn',
            'ueber-' + other.id,
            `${nm} und ${other.B.facts.name} überschneiden sich.`,
            'Zwei Bauten können nicht am selben Platz stehen.'
          );
        else if (!f.klein && !other.B.facts.klein && polyDist(foot, of) < 1)
          add(
            it.id,
            'hint',
            'nah-' + other.id,
            `${nm} und ${other.B.facts.name} stehen weniger als 1 m auseinander.`,
            'Unter 1 m kommt man kaum noch an die Wände.'
          );
      }
      // ---- the path ---- (garten-anbau, V20x: a canopy or veranda may stand over the path to the door; V20y: a room may not)
      // (an arch of roses is there to be walked through: only its two ladders can stand in the way)
      const leitern = typeOf(it) === 'rosenbogen' && [0, 1].map(i => foot[i].map((v, k) => (v + foot[3 - i][k]) / 2));
      for (const p of f.anbau && f.anbau.art !== 'raum' ? [] : (site && site.paths) || []) {
        const pts = p.pts || p;
        if (!Array.isArray(pts) || pts.length < 2 || !Array.isArray(pts[0])) continue;
        // (echt-bauen passung: a path that leads to the wall a room is built on to ends at the room's door from then on)
        if (
          o.an &&
          [pts[0], pts[pts.length - 1]].some(
            e => inP(e, foot) || Math.min(...foot.map((q, i) => segDist(e, q, foot[(i + 1) % 4]))) < 0.8
          )
        )
          continue;
        let hit = false;
        for (let i = 0; i + 1 < pts.length && !hit; i++)
          if (leitern) hit = leitern.some(q => segDist(q, pts[i], pts[i + 1]) < (site.pathW || 0.6) / 2);
          else for (let j = 0; j < 4 && !hit; j++) if (segX(pts[i], pts[i + 1], foot[j], foot[(j + 1) % 4])) hit = true;
        if (hit) {
          add(
            it.id,
            'warn',
            'weg',
            `${nm} steht auf dem Weg.`,
            'Der Weg durch den Garten bleibt besser frei – oder er wird um den Bau herumgeführt.'
          );
          break;
        }
      }
      // ---- trees standing in the garden today ----
      const inTree = ((site && site.trees) || []).filter(t => inP([t[0], t[1]], foot)).length;
      // (natur-szenen: a bench round a trunk has its tree in the middle on purpose)
      if (inTree && typeOf(it) !== 'pf-netz' && !(o.moebel && o.moebel[0] && o.moebel[0].d === 'baumbank'))
        // (v25-roboter: so has the harvest net)
        add(
          it.id,
          'warn',
          'baum-in',
          `Im Grundriss von „${nm}“ ${inTree === 1 ? 'steht ein Baum' : 'stehen ' + inTree + ' Bäume'} von heute.`,
          'Den Bau verschieben – oder der Baum müsste weichen (Fällzeit Oktober bis Februar, Nistzeiten beachten).'
        );
      // ---- planned plants and trees ----
      const tooClose = [];
      for (const p of x.plants || []) {
        if (typeOf(it) === 'pf-netz' && p.tree) continue; // v25-roboter: it belongs under a tree
        if (p.tree && o.moebel && o.moebel[0] && o.moebel[0].d === 'baumbank') continue; // V57: a bench round a trunk, also round one that is yet to be planted
        if (inP([p.x, p.y], foot))
          add(
            it.id,
            'warn',
            'pflanze-in',
            `${p.name} steht im Grundriss von „${nm}“.`,
            'Pflanze oder Bau verschieben.'
          );
        else if (p.tree && p.r > 1) {
          const d = Math.min(...foot.map((q, i) => segDist([p.x, p.y], q, foot[(i + 1) % 4])));
          if (d < p.r) tooClose.push(p.name);
        }
      }
      if (tooClose.length && f.klein) {
        if (typeOf(it) === 'hochbeet')
          add(
            it.id,
            'hint',
            'krone',
            `Über dem Hochbeet wächst später die Krone von ${tooClose.slice(0, 3).join(', ')}.`,
            'Gemüse braucht Sonne, mindestens sechs Stunden am Tag. Unter einer Krone wächst es dünn, und die Baumwurzeln holen sich Wasser und Nährstoffe aus dem Beet.'
          );
        else if (typeOf(it) === 'kompost')
          add(
            it.id,
            'gut',
            'krone',
            `Der Kompost steht im Halbschatten von ${tooClose[0]}.`,
            'So trocknet er im Sommer nicht aus und rottet gleichmäßig.'
          );
      } else if (tooClose.length)
        add(
          it.id,
          f.glas ? 'warn' : 'hint',
          'krone',
          `Über „${nm}“ wächst später die Krone von ${tooClose.slice(0, 3).join(', ')}${tooClose.length > 3 ? ' …' : ''}.`,
          f.glas
            ? 'Ein Glashaus braucht volle Sonne – Baumschatten und fallende Äste meiden.'
            : 'Laub in der Rinne, Schatten und Feuchte am Dach, Äste über dem Dach: Abstand von der ausgewachsenen Krone halten.'
        );
      // ---- the roof: pitch and weight of the covering ----
      const dk = GBKAT.DECKUNG.find(e => e.id === o.deck),
        // garten-anbau (V20x): a lean-to's pitch as built (taken back to fit under the eaves)
        neigIst = f.anbau ? f.anbau.neig : o.neig;
      if (f.anbau) {
        const wirt =
          ((site && site.buildings) || []).find(b => b.key === f.anbau.an) ||
          (items.find(q => 'p:' + q.id === f.anbau.an) || { B: { facts: {} } }).B.facts ||
          {};
        // echt-bauen passung: what was fitted, why, and the other way (gbau/gb_passung_rein.js chose the form)
        const A = f.anbau,
          raum = A.art === 'raum',
          wg = it.typ === 'anbau-wintergarten',
          wi = o.wirt || null,
          bei = wirt.gen || (wirt.name ? `von „${wirt.name}“` : 'des Hauses'),
          vorH = !wirt.name
            ? 'dem Haus'
            : wirt.gen
              ? `${wirt.g === 'f' ? 'der' : 'dem'} ${wirt.name}`
              : `„${wirt.name}“`,
          rand = wi && wi.art === 'traufe' ? 'der Traufe' : 'dem Dachüberstand',
          breite = A.schmaler && o.wn ? ` ${de(o.w)} statt ${de(o.wn)} m breit` : '',
          fragen = wg
            ? ' Glas über Kopf nur als Sicherheitsglas (VSG) – vorher einen Zimmermann oder Statiker fragen.'
            : '';
        if (!A.an)
          add(
            it.id,
            'tipp',
            'anbau-frei',
            `${nm} steht frei – an eine Hauswand gezogen, lehnt es sich an.`,
            raum
              ? 'Am Haus endet das Dach an der Wand, ein Blech schließt die Fuge, und die Rückwand wird an der Hauswand verankert; frei stehend ist es ein Gartenhaus mit Pultdach.'
              : 'Am Haus trägt ein Balken an der Wand die hohe Seite, ein Blech schließt die Fuge; frei stehend braucht es eine zweite Pfostenreihe.'
          );
        else if (A.form === 'giebel')
          add(
            it.id,
            'gut',
            'anbau-giebel',
            `„${nm}“ bleibt 8 cm unter dem Dachüberstand ${bei}, First unter First: am Haus wird nichts abgeschnitten.${breite ? ` Breite ${breite.trim().replace(' breit', '')}: weiter außen wird es unter dem Hausdach zu niedrig.` : ''}`,
            `Das Satteldach ist so steil wie das Hausdach (${de(A.neig, 0)}°), und der Überstand hält die Fuge an der Wand trocken. Alles steht auf eigenen Fundamenten, die Hauswand hält nur fest. Andere Möglichkeit: frei vor dem Haus mit eigenem Pultdach.${fragen}`
          );
        else if (A.form === 'frei') {
          const warum = {
            hoehe: `unter ${rand} wäre es zu niedrig`,
            weg: 'direkt an der Wand steht etwas im Weg',
            schmal: 'die Wand ist zu schmal dafür',
            glas: 'an Glas und dünnen Profilen hält nichts',
            blech: 'eine Blechwand trägt keinen Anbau',
            offen: 'dort ist keine Wand, an der er lehnen kann',
          }[o.formw === 'frei' ? '' : o.warum];
          add(
            it.id,
            'tipp',
            'anbau-davor',
            `„${nm}“ steht ${de(A.fuge, 2)} m vor ${vorH}${warum ? ': ' + warum : ', mit einer Fuge'}.`,
            `Nichts berührt das Haus, nichts wird abgeschnitten: ${raum ? 'vier eigene Wände, ein eigenes Dach' : 'eine zweite Pfostenreihe trägt die hohe Seite'}. In der Fuge kommst du an Wand und Dachrinne zum Streichen und Laub holen. ${o.giebel ? `Andere Möglichkeit: ${wg ? 'an der Giebelseite passt er direkt ans Haus, mit einem Satteldach unter dem Dachüberstand' : 'unter dem First an der Giebelseite, schmaler oder weniger tief'}.` : 'Direkt am Haus geht es mit weniger Tiefe oder an einer höheren Wand.'}${fragen}`
          );
        } else if (!raum && !A.auf && A.licht < 1.94)
          add(
            it.id,
            'warn',
            'anbau-niedrig',
            `Unter „${nm}“ bleiben nur ${de(A.licht, 2)} m Durchgangshöhe – ${rand === 'der Traufe' ? 'die Traufe' : 'der Dachrand'} ${bei} liegt niedrig.`,
            'Das Dach muss unter dem Dachrand des Hauses enden. Mehr Höhe gibt es mit weniger Tiefe, unter dem First einer Giebelseite – oder frei davor.'
          );
        else if (A.auf)
          add(
            it.id,
            'tipp',
            'anbau-auf',
            `„${nm}“ sitzt auf dem Dach ${bei}: unter der Traufe wäre es zu niedrig.${breite ? ` Breite ${breite.trim().replace(' breit', '')}: so lang ist die Wand.` : ''}`,
            'So werden Terrassendächer an Bungalows gebaut: verzinkte Dachsparrenhalter gehen über der Außenwand durch die Deckung auf die Sparren des Hauses und tragen die Pfette über der Traufe; jede Durchdringung wird abgedichtet. Die Dachrinne des Hauses läuft darunter weiter. Die Sparren des Hauses müssen die Last tragen – vorher einen Zimmermann fragen. Ohne Eingriff ins Dach geht es frei davor.'
          );
        else if (A.flacher || A.tiefer || breite)
          add(
            it.id,
            'tipp',
            'anbau-passt',
            `„${nm}“ passt unter ${rand === 'der Traufe' ? 'die Traufe' : 'den Dachüberstand'} ${bei}: ${de(A.neig, 0)}° Neigung, ${de(A.licht, 2)} m ${raum ? 'Wandhöhe vorn' : 'Durchgangshöhe'}${breite ? ',' + breite : ''}.`,
            `Das neue Dach endet unter allem, was vom Haus auskragt, mit Platz für das Anschlussblech; dafür ist es flacher, niedriger oder schmaler als eingestellt. Andere Möglichkeit: ${o.giebel ? 'an der Giebelseite unter dem First oder ' : ''}frei vor dem Haus.${fragen}`
          );
        // the doors and windows of the house where a room or a veranda's railing meets its wall
        if (A.an && A.form !== 'frei' && wi && A.art !== 'vordach') {
          const hw = o.w / 2,
            quer = wi.oeff.find(q => q.tuer && [-hw, hw].some(x => x + 0.1 > q.a && x - 0.1 < q.b)),
            zu = wi.oeff.filter(q => q.a > -hw && q.b < hw),
            tuer = zu.find(q => q.tuer),
            fenster = zu.filter(q => !q.tuer).length;
          if (quer)
            add(
              it.id,
              'warn',
              'anbau-tuer',
              `Die Seite von „${nm}“ endet vor der Tür ${bei}.`,
              'Ein Stück zur Seite schieben oder die Breite ändern, dann liegt die Tür ganz drinnen oder ganz draußen.'
            );
          else if (raum && tuer)
            add(
              it.id,
              'gut',
              'anbau-durchgang',
              `Die Tür ${bei} führt direkt in „${nm}“.`,
              'So kommst du trocken von einem Raum in den anderen, und die Wand des Hauses bleibt, wie sie ist.'
            );
          if (raum && !f.glas && fenster)
            add(
              it.id,
              'hint',
              'anbau-fenster',
              `„${nm}“ verdeckt ${fenster === 1 ? 'ein Fenster' : fenster + ' Fenster'} ${bei}.`,
              'Dahinter wird es dunkler, und gelüftet wird nur noch über die anderen Fenster. Mit Glas statt Brettern (Wintergarten) bleibt das Licht.'
            );
        }
      }
      // (natur-haeuser: a round or bent roof has no one pitch; those houses say themselves what theirs needs)
      if (dk && B.facts.dach > 0 && !(GBKAT.typ(it.typ) || {}).ganz) {
        // (echt-bauen passung: a winter garden's roof may be of translucent panels – those are tight from 5° on)
        if (it.typ === 'anbau-wintergarten' && o.wgdach !== 'vsg' && neigIst >= 5 && neigIst < dk.min)
          add(
            it.id,
            'hint',
            'neigung',
            `Bei ${de(neigIst, 0)}° Neigung das Dach aus Stegplatten bauen, nicht aus Glas.`,
            'Stegplatten sind ab 5° dicht (besser 7 bis 10°), Scheiben erst ab 15°: darunter steht das Wasser an den Leisten.'
          );
        else if (neigIst < dk.min)
          add(
            it.id,
            'warn',
            'neigung',
            `${dk.name}: erst ab ${dk.min}° Dachneigung dicht – hier ${de(neigIst, 0)}°.`,
            'Bei zu flachem Dach läuft das Wasser unter die Deckung. Steiler bauen oder Dachpappe, Blech oder Gründach wählen.'
          );
        if (o.neig > dk.max)
          add(
            it.id,
            'warn',
            'neigung',
            `${dk.name}: nur bis ${dk.max}° Dachneigung – hier ${o.neig}°.`,
            'Das Substrat eines Gründachs rutscht auf steilen Dächern ab.'
          );
        if (o.deck === 'gruen')
          add(
            it.id,
            'hint',
            'gruendach',
            `Gründach auf „${nm}“: nass etwa 100 kg je m² – ${de(B.facts.dach * 0.095)} t auf dem Dach.`,
            `Dafür sind hier Sparren ${o.qBalken ? '8/16' : '6/16'} statt 6/12 gerechnet. Es hält Regen zurück, kühlt im Sommer und schützt die Dachhaut.` // natur-budget
          );
        if (o.deck === 'ziegel' && !o.qBalken)
          // (natur-budget: strong rafters bought: nothing to say)
          add(
            it.id,
            'hint',
            'ziegel',
            `Dachziegel auf „${nm}“: etwa 50 kg je m² – das Tragwerk kräftiger wählen.`,
            'Für leichte Gartenbauten sind Schindeln, Blech oder Pappe üblich.'
          );
      }
      // ---- natur-last: snow and storm – one sentence when it does not hold (only where the planner itself asks: x.last) ----
      const nl = x.last ? GBLASTHILF.satz(GBLAST.von(B), nm) : null;
      if (nl) add(it.id, 'hint', 'last', nl.text, nl.grund);
      // ---- foundation ----
      if (o.fund === 'beton' && f.geschlossen)
        add(
          it.id,
          'hint',
          'beton',
          `Betonplatte unter „${nm}“: ${de(f.grund)} m² versiegelt.`,
          'Große neue Fundamente wolltest du vermeiden. Punkt- oder Schraubfundamente tragen einen leichten Holzbau genauso, lassen den Boden offen und sind rückbaubar.'
        );
      // natur-budget
      if (o.fund === 'streifen' && f.geschlossen) {
        const l = B.list.filter(r => r.bez.startsWith('Streifenfundament')).reduce((s, r) => s + r.m2, 0);
        add(
          it.id,
          'hint',
          'streifen',
          `Streifenfundament unter „${nm}“: ${de(l)} m Graben, 80 cm tief, ${de(l * 0.24)} m³ Beton.`,
          'Es trägt auch einen Sockel aus Stein und hebt sich im Winter nicht. Dafür bleibt es im Boden. Wer den Platz später wieder frei haben will, nimmt Schraubfundamente.'
        );
      }
      // ---- fire: the sauna stove ----
      if (f.strom)
        add(
          it.id,
          'hint',
          'ofen',
          `Elektro-Ofen in „${nm}“, etwa ${de(f.strom)} kW: Den Anschluss macht eine Elektrofachkraft.`,
          'Über 3,6 kW braucht er Drehstrom, also ein eigenes Kabel aus dem Haus. ' +
            (f.strom > 12 ? 'Über 12 kW muss der Netzbetreiber zustimmen, das beantragt der Elektrobetrieb. ' : '') +
            'Der Schalter sitzt außen neben der Tür, denn in die heiße Kabine gehören keine Schalter und Steckdosen (DIN VDE 0100-703). Die Tür einer Sauna geht nach außen auf und hat kein Schloss. Als Aufenthaltsraum hat ein Gericht so eine Gartensauna nicht gewertet (VG Bayreuth 2024, B 2 K 22.692). Ob sie ohne Genehmigung geht, sagt das Bauamt.'
        );
      if (f.feuer) {
        add(
          it.id,
          'hint',
          'ofen',
          `Holzofen in „${nm}“: vor dem ersten Anheizen nimmt der bevollmächtigte Bezirksschornsteinfeger Ofen und Ofenrohr ab.`,
          `Abstände zu Holz nach dem Typenschild des Ofens (hier: Hitzeschutzplatten und Steinplatte), das Rohr doppelwandig durch Decke und Dach, die Mündung über der Dachhaut (${QUELLE.feuer}). Die Tür einer Sauna geht nach außen auf und hat kein Schloss.`
        );
        const near = (x.plants || []).filter(p => p.tree && Math.hypot(p.x - it.x, p.y - it.y) < p.r + 2.5);
        if (near.length)
          add(
            it.id,
            'warn',
            'funken',
            `Über dem Ofenrohr von „${nm}“ wächst ${near[0].name}.`,
            'Funkenflug: keine Äste über oder dicht neben der Mündung – 2,5 m Abstand von der ausgewachsenen Krone.'
          );
      }
      // natur-innen: a stove somebody put into a room
      if (f.ofen && !f.feuer)
        add(
          it.id,
          'hint',
          'ofen',
          `Holzofen in „${nm}“: vor dem ersten Anheizen nimmt der bevollmächtigte Bezirksschornsteinfeger Ofen und Ofenrohr ab.`,
          `Abstände zu Holz nach dem Typenschild des Ofens, davor eine Platte, die nicht brennt. Das Rohr geht doppelwandig durch das Dach und endet 40 cm über dem First oder einen Meter von der Dachhaut (${QUELLE.feuer}).`
        );
      // ---- open fire and the tub's stove: sparks ----
      if (f.funken) {
        // an open fire throws sparks farther than a stove's flue with its cap; buildings of today and planned ones
        const reach = typeOf(it) === 'feuerstelle' ? 5 : 2,
          nearB = [
            ...((site && site.buildings) || []).map(b => ({ name: b.name, d: polyDist(foot, b.foot) })),
            ...items
              .filter(q => q !== it && !q.B.facts.klein)
              .map(q => ({ name: q.B.facts.name, d: polyDist(foot, corners(q, wallRect(q.B))) })),
          ]
            .filter(e => e.d < reach)
            .sort((a, b) => a.d - b.d)[0],
          nearT = (x.plants || []).filter(p => p.tree && Math.hypot(p.x - it.x, p.y - it.y) < p.r + 3)[0];
        if (nearB)
          add(
            it.id,
            'hint',
            'funken-bau',
            `${nm}: nur ${de(nearB.d)} m neben ${nearB.name} – Funkenflug.`,
            'Offenes Feuer und Ofenrohre werfen Funken: zu Holzbauten, Holzlager und trockenem Gras einige Meter Abstand, Wasser bereitstellen.'
          );
        if (nearT)
          add(
            it.id,
            'hint',
            'funken-baum',
            `${nm}: darüber wächst später ${nearT.name}.`,
            'Keine Äste über dem Feuer: Hitze und Funken schaden der Krone.'
          );
        if (typeOf(it) === 'feuerstelle')
          add(
            it.id,
            'hint',
            'feuer-regel',
            'Feuerstelle: nur trockenes, unbehandeltes Holz; bei Trockenheit und Wind kein Feuer.',
            'Zum Wald muss offenes Feuer Abstand halten – wie viel hier gilt, sagt das Forstamt. Bei hoher Waldbrandgefahr ganz darauf verzichten. Gartenabfälle gehören auf den Kompost, nicht ins Feuer.'
          );
      }
      // natur-hirnholz: a ground of end grain, what wood of one's own wants
      if (B.extra && B.extra.hirn && typeOf(it) === 'hirnplatz') GBWEG.ratHirn(add, it);
      else if (B.extra && B.extra.stamm && B.extra.rat && !f.flaeche)
        add(it.id, 'tipp', 'stamm', `${nm}: ${B.extra.rat.split(/(?<=[.:!]) /)[0]}`, B.extra.rat);
      // ---- the raised bed: both long sides in the sun, the middle within reach ----
      if (typeOf(it) === 'hochbeet') {
        const ax = ((GPSUN.wahr(o.w >= o.d ? it.az : it.az + 90) % 180) + 180) % 180, // compass direction of the long axis, 0…180
          off = Math.min(ax, 180 - ax);
        if (Math.max(o.w, o.d) >= 1.5 * Math.min(o.w, o.d)) {
          if (off <= 30)
            add(
              it.id,
              'gut',
              'beet-sonne',
              'Das Hochbeet liegt in Nord-Süd-Richtung: beide Längsseiten bekommen Sonne.',
              'Vormittags die Ostseite, nachmittags die Westseite – so wächst alles gleichmäßig. Hohes (Tomaten, Stangenbohnen) ans Nordende.'
            );
          else if (off >= 60)
            add(
              it.id,
              'hint',
              'beet-sonne',
              'Das Hochbeet liegt in Ost-West-Richtung – gedreht bekämen beide Längsseiten Sonne.',
              'In Nord-Süd-Richtung beschatten sich die Reihen am wenigsten. Bleibt es so: Hohes an die Nordseite, Niedriges nach Süden.'
            );
        }
        if (Math.min(o.w, o.d) > 1.3)
          add(
            it.id,
            'hint',
            'beet-breite',
            `Das Hochbeet ist ${de(Math.min(o.w, o.d))} m breit – die Mitte ist von den Seiten kaum zu erreichen.`,
            'Bis etwa 1,20 m Breite kommt man von beiden Seiten bequem an jede Pflanze.'
          );
      }
      // ---- echt-bauen gelaende: standing, draining, the edge, the soil ----
      if (f.gel)
        for (const [lvl, k, text, grund] of GBGEL.rat(
          it,
          items,
          site && site.boundary ? polyDist(foot, site.boundary) : null
        ))
          add(it.id, lvl, k, text, grund);
      // ---- natur-spass: free ways, flight paths ----
      if (f.spass)
        for (const [lvl, k, text, grund] of GBSPASS.rat(it, site, x, dirName(frontDeg(it))))
          add(it.id, lvl, k, text, grund);
      // ---- more small things: the practice ----
      if (B.extra && B.extra.tank)
        add(
          it.id,
          'tipp',
          'tank',
          `Wassertank ${B.extra.tank} Liter: ein Dach von 15 m² füllt ihn mit rund ${Math.round(B.extra.tank / 12)} mm Regen.`,
          'Je mm Regen bringt ein m² Dach knapp einen Liter (etwa 80 % kommen an). Den Tank dunkel abdecken oder streichen – im Licht wachsen Algen; im Winter leeren oder den Hahn offen lassen. Auf dem Podest passt die Gießkanne unter den Hahn.'
        );
      if (typeOf(it) === 'schaukel')
        add(
          it.id,
          'tipp',
          'schaukel',
          'Schaukel: zwei Meter freien Raum davor und dahinter, weicher Boden darunter.',
          'Rasen oder Rindenmulch dämpfen den Fall. Die Pfosten in Pfostenschuhen einbetonieren oder mit Bodenankern sichern, Schaukelhaken und Seile jedes Frühjahr prüfen.'
        );
      // a trampoline, a slide, a climbing frame: free room all round, that nobody jumps or falls against a fence or a wall
      if (B.innen && B.innen.platz) {
        const frei = B.innen.platz,
          bis = P => (overlap(foot, P) ? 0 : polyDist(foot, P)),
          nah = [
            // (what stands across the border has its warning already)
            ...(site && site.boundary && ganzIn(foot, site.boundary)
              ? [{ name: 'Grenze', d: polyDist(foot, site.boundary) }]
              : []),
            ...((site && site.buildings) || []).map(b => ({ name: b.name, d: bis(b.foot) })),
            ...items
              .filter(q => q !== it && !q.B.facts.flaeche && q.B.facts.first > 0.3 && !HANG.has(typeOf(q)))
              .filter(q => !(q.B.innen && q.B.innen.haengt))
              .map(q => ({ name: q.B.facts.name, d: bis(grundriss(q, q.B)) })),
            ...(x.plants || []).filter(p => p.tree).map(p => ({ name: p.name, d: bis([[p.x, p.y]]) })),
          ]
            .filter(e => e.d < frei - 0.11) // (a thing's outline in the plan is 10 cm wider than the thing)
            .sort((a, b) => a.d - b.d)[0];
        if (nah)
          add(
            it.id,
            'hint',
            'freiraum',
            nah.d < 0.05
              ? `${nm}: kein Abstand (${nah.name}), ringsum sollten ${de(frei, 0)} m frei sein.`
              : `${nm}: nur ${de(nah.d)} m Platz (${nah.name}), ringsum sollten ${de(frei, 0)} m frei sein.`,
            'So steht es in den Aufbauanleitungen: Abstand zu Zaun, Haus, Ästen, Wäscheleinen und Stromleitungen, damit niemand dagegen springt oder fällt. Am besten steht es eben und weich, auf Rasen oder Rindenmulch.'
          );
      }
      // a heat pump: room for the cold air it blows out at its front, and what has to be known before one decides where it stands
      if (B.innen && B.innen.vorn) {
        const frei = B.innen.vorn,
          yv = B.foot.hy + B.foot.ver,
          zone = corners(it, [-B.foot.hx, B.foot.hx, yv, yv + frei - 0.1]),
          davor = [
            ...((site && site.buildings) || []).map(b => ({ name: b.name, P: b.foot })),
            ...items
              .filter(q => q !== it && !q.B.facts.flaeche && q.B.facts.first > 0.3 && !HANG.has(typeOf(q)))
              .filter(q => !(q.B.innen && q.B.innen.haengt))
              .map(q => ({ name: q.B.facts.name, P: grundriss(q, q.B) })),
          ].find(e => overlap(zone, e.P));
        if (davor)
          add(
            it.id,
            'hint',
            'luft',
            `${nm}: Davor steht etwas (${davor.name}), vorn sollte ${de(frei, 0)} m frei sein.`,
            'Vorn kommt die kalte Luft heraus. Prallt sie zurück, saugt das Gerät sie wieder an und braucht mehr Strom.'
          );
        else if (site && site.boundary && zone.some(p => !inP(p, site.boundary)))
          add(
            it.id,
            'hint',
            'luft',
            `${nm}: Sie bläst zum Nachbarn hinüber.`,
            'Dort kommen kalte Luft und Schall zuerst an. Besser zeigt sie zur Straße oder in den eigenen Garten.'
          );
        add(
          it.id,
          'tipp',
          'waermepumpe',
          `${nm}: 1 m Abstand zu Fenstern, Türen und Lichtschächten, wenn sie mit Propan (R290) läuft.`,
          'Propan ist brennbar und schwerer als Luft, deshalb nennt jeder Hersteller einen Schutzbereich. Nachts darf vor dem Fenster des Nachbarn im allgemeinen Wohngebiet höchstens 40 dB(A) ankommen, im reinen 35 (TA Lärm). Ob das passt, rechnet der Schallrechner des Bundesverbands Wärmepumpe aus.'
        );
      }
      // what children put into their mouths, what a rabbit nibbles at, what one falls into: each plant is named once, at the thing it stands next to
      const reihe = L => L.slice(0, 3).map(e => `${e.name} (${e.d < 0.05 ? 'direkt daneben' : de(e.d) + ' m'})`).join(', ') + (L.length > 3 ? ' …' : '.'), // prettier-ignore
        mit = L => L.flatMap(e => e.wo),
        gift = SPIEL.gift.get(it),
        dornen = SPIEL.dornen.get(it);
      if (gift)
        add(
          it.id,
          'hint',
          'gift',
          `${nm}: In der Nähe wächst Giftiges: ${reihe(gift)}`,
          (GPGIFT.von(gift[0].id) ? `${gift[0].name}: ${GPGIFT.von(gift[0].id).text} ` : '') +
            (SPIEL.wer.get(it) === 'kinder'
              ? 'Kleine Kinder stecken in den Mund, was sie finden. Unbedenklich sind zum Beispiel Haselnuss, Felsenbirne, Kornelkirsche und Roter Hartriegel. Hat ein Kind etwas Giftiges gegessen: Giftnotruf anrufen, bei Beschwerden die 112.'
              : 'Tiere knabbern an, was sie erreichen. Hier besser etwas anderes pflanzen oder den Platz einzäunen.'),
          mit(gift)
        );
      if (dornen)
        add(
          it.id,
          'hint',
          'dornen',
          `${nm}: Daneben wächst, was sticht: ${reihe(dornen)}`,
          'Wer hier stolpert oder daneben springt, fällt hinein. Dornen und Stacheln gehören nicht an Spielgeräte und nicht dorthin, wo die Kleinsten spielen. So hält es auch die Unfallversicherung für Kitas (DGUV Information 202-023).',
          mit(dornen)
        );
      if (typeOf(it) === 'sandkasten')
        add(
          it.id,
          'tipp',
          'sandkasten',
          'Sandkasten: halbschattig stellen und abdecken.',
          'Eine Plane oder ein Deckel hält Katzen und Laub fern; den Sand alle ein bis zwei Jahre wechseln. Unter den Sand ein Vlies, damit er sich nicht mit der Erde mischt.'
        );
      for (const q of TIERE2.rat(typeOf(it), B.o, GPSUN.wahr(frontDeg(it)))) add(it.id, ...q); // natur-tierchen: nest box, feeder, leaves, stones
      if (typeOf(it) === 'rosenbogen')
        add(
          it.id,
          'tipp',
          'rosen',
          'Rosenbogen: sonnig und luftig, je Seite eine Kletterrose.',
          'Die Triebe schräg bis waagerecht anbinden – dann blühen sie auf ganzer Länge. Robuste, öfter blühende Sorten mit ADR-Prädikat brauchen keinen Pflanzenschutz.'
        );
      if (typeOf(it) === 'fruehbeet' || typeOf(it) === 'insektenhotel') {
        const fd0 = frontDeg(it),
          off = Math.abs(((GPSUN.wahr(fd0) - 180 + 540) % 360) - 180),
          fb = typeOf(it) === 'fruehbeet';
        if (off <= 60)
          add(
            it.id,
            'gut',
            'sonne-klein',
            fb ? 'Das Frühbeet neigt sich zur Sonne.' : 'Das Insektenhotel schaut in die Sonne.',
            fb
              ? 'Nach Süden geneigt fängt der Deckel die flache Frühjahrssonne; an sonnigen Tagen lüften, sonst wird es darunter zu heiß.'
              : 'Nach Südost bis Süd, regengeschützt und gut einen Meter über dem Boden nehmen Wildbienen es an.'
          );
        else
          add(
            it.id,
            'hint',
            'sonne-klein',
            fb
              ? `Das Frühbeet neigt sich nach ${dirName(fd0)} – nach Süden wärmt es am besten.`
              : `Das Insektenhotel schaut nach ${dirName(fd0)} – Wildbienen brauchen Sonne.`,
            fb
              ? 'Die niedrige Seite gehört nach Süden: so fällt die flache Frühjahrssonne auf das Glas.'
              : 'Die offene Seite nach Südost bis Süd drehen; im Schatten und bei Wetterseite bleibt es leer.'
          );
      }
      // natur-haeuser: what a building of a file of its own has to say (B.rat: [[lvl, k, text, grund] …])
      if (B.rat) for (const [lvl, k, text, grund] of B.rat(it)) add(it.id, lvl, k, text, grund);
      // ---- the tub: water, heating, emptying ----
      if (B.extra && B.extra.liter)
        add(
          it.id,
          'tipp',
          'zuber-wasser',
          `Badezuber: eine Füllung braucht rund ${Math.round(B.extra.liter / 100) * 100} Liter Wasser.`,
          'Ohne Wasseranschluss kommt es aus Regentonnen oder einem Tank; ob und wie viel aus dem Bach entnommen werden darf, sagt die untere Wasserbehörde. Der Holzofen braucht zwei bis drei Stunden zum Aufheizen. Das Badewasser ohne Zusätze im Garten versickern lassen, nicht in den Bach leiten.'
        );
      // ---- sun: glass houses and porches ----
      const fd = GPSUN.wahr(frontDeg(it));
      if (f.glas) {
        // the long glazed side should look south-east to south-west
        const longDeg = o.w >= o.d ? fd : (fd + 90) % 360,
          wort = deg => SUN[Math.round(deg / 45) % 8], // (lage: longDeg is a true heading already)
          off = Math.min(...[0, 180].map(a => Math.abs(((longDeg + a - 180 + 540) % 360) - 180)));
        if (off > 50)
          add(
            it.id,
            'hint',
            'sonne-glas',
            `„${nm}“: die lange Glasseite schaut nach ${wort(longDeg)} – nach Süden fängt sie am meisten Wintersonne.`,
            'Im Winter steht die Sonne flach im Süden; eine lange Seite nach Südost bis Südwest wärmt das Glashaus ohne Heizung am besten.'
          );
        else
          add(
            it.id,
            'gut',
            'sonne-glas',
            `„${nm}“ steht gut zur Sonne: die lange Glasseite schaut nach ${wort((longDeg + (Math.abs(((longDeg - 180 + 540) % 360) - 180) <= 90 ? 0 : 180)) % 360)}.`,
            'So fällt die flache Wintersonne tief hinein.'
          );
        if (o.innen === 'orangerie')
          add(
            it.id,
            'hint',
            'frost',
            'Orangerie ohne Stromanschluss: frostfrei hält sie nur mit Hilfe.',
            'Ein unbeheiztes Glashaus ist nachts kaum 3–5 °C wärmer als draußen. Zitrus, Olive und Feige brauchen im Winter über 0 bis 5 °C: Frostwächter mit Gas oder Petroleum, Wasserfässer als Wärmespeicher, Noppenfolie – oder die Kübel ziehen im Dezember in den Bungalow.'
          );
      }
      if (B.foot.ver > 0) {
        if (fd > 225 && fd < 315)
          add(
            it.id,
            'gut',
            'abend',
            `Die Veranda von „${nm}“ schaut nach Westen: Abendsonne und Sonnenuntergang.`,
            'Für den Feierabendplatz die beste Seite.'
          );
        else if (fd > 315 || fd < 45)
          add(
            it.id,
            'hint',
            'abend',
            `Die Veranda von „${nm}“ schaut nach Norden – dort liegt sie meist im Schatten.`,
            'Nach Westen gibt es Abendsonne, nach Süden Sonne den ganzen Tag, nach Osten Frühstückssonne.'
          );
      }
      // ---- rain water ----
      if (o.regen && f.dach > 0 && (f.glas || o.innen === 'gewaechshaus'))
        add(
          it.id,
          'gut',
          'regen',
          `Die Rinne von „${nm}“ füllt die Regentonne: rund ${de(f.dach * 0.75 * 0.8)} m³ Gießwasser im Jahr.`,
          `Ohne Wasseranschluss zählt jeder Liter: ${de(f.dach)} m² Dach × rund 800 mm Jahresniederschlag, davon etwa drei Viertel nutzbar.`
        );
      // ---- the door needs room ----
      if (B.foot.door) {
        const yd = B.foot.hy + B.foot.ver,
          dz = corners(it, [B.foot.door[0], B.foot.door[1], yd, yd + 1.1]);
        for (const b of (site && site.buildings) || [])
          if (overlap(dz, b.foot)) {
            add(
              it.id,
              'warn',
              'tuer',
              `Vor der Tür von „${nm}“ steht ${b.name}.`,
              'Die Tür geht nach außen auf und braucht gut einen Meter freien Platz.'
            );
            break;
          }
        if (site && site.boundary && dz.some(p => !inP(p, site.boundary)))
          add(
            it.id,
            'warn',
            'tuer',
            `Die Tür von „${nm}“ geht zur Grenze hin auf – kein Platz davor.`,
            'Den Bau drehen, damit die Tür in den Garten zeigt.'
          );
      }
    }
    // ---- natur-szenen: loose things by the brook, all together ----
    if (lose.length)
      add(
        lose.reduce((a, b) => (b[1] < a[1] ? b : a))[0],
        'hint',
        'bach',
        `${lose.length === 1 ? 'Ein loses Ding steht' : lose.length + ' lose Dinge stehen'} nah am Bach (${de(Math.min(...lose.map(q => q[1])))} m) – vor Hochwasser wegräumen.`,
        `Im Gewässerrandstreifen (im Außenbereich 10 m, im Ort 5 m) darf nichts auf Dauer liegen, was Hochwasser forttragen kann. Bank, Laterne und Kissen für die Zeit, in der man dort sitzt, sind kein Bauwerk (${QUELLE.bach}).`
      );
    // ---- the whole plan: in a colony of allotments (the garden's packet says so) one hut, and a third for fruit and vegetables ----
    for (const r of KLEINGARTEN.rat(items, site, x.plants)) add(null, ...r);
    // ---- the whole plan: building law in the Außenbereich ----
    if (closed.length) {
      const sum = closed.reduce((s, it) => s + it.B.facts.grund, 0);
      add(
        null,
        'hint',
        'aussenbereich',
        `Baugenehmigung: ${closed.length === 1 ? 'das geplante Gebäude braucht' : 'die ' + closed.length + ' geplanten Gebäude (' + de(sum) + ' m²) brauchen'} im Außenbereich voraussichtlich eine Genehmigung.`,
        `Verfahrensfrei sind eingeschossige Gebäude bis 30 m² Grundfläche nur außerhalb des Außenbereichs. Der Garten ist kein Baugrundstück: dort ist Neues nur ausnahmsweise zulässig, Umbau von Bestehendem eher. Vor dem Bauen beim Bauamt des Landkreises Hildburghausen nachfragen – eine Bauvoranfrage klärt es verbindlich (${QUELLE.aussen}). Dieser Hinweis ersetzt keine Rechtsberatung.`
      );
    }
    if (
      items.some(
        it => it.B.facts.terrasse || (!it.B.facts.geschlossen && !it.B.facts.klein && it.B.o.dach === 'pergola')
      )
    )
      add(
        null,
        'gut',
        'pergola',
        'Pergolen und Terrassen gelten als unbedeutende Anlagen und sind verfahrensfrei.',
        'Thüringer Bauordnung § 63 Abs. 1 Nr. 15 e; die übrigen Vorschriften (Grenze, Gewässer, Naturschutz) gelten trotzdem.'
      );
    if (atBoundary > 9)
      add(
        null,
        'warn',
        'grenze-9m',
        `An der Grenze stehen zusammen ${de(atBoundary)} m Gebäude – erlaubt sind 9 m je Grenze.`,
        `Ohne Abstandsfläche: je Grundstücksgrenze bis 9 m, auf dem Grundstück zusammen bis 18 m (${QUELLE.abstand}).`
      );
    return out;
  }
  return { check, corners, wallRect, grundriss, frontDeg, dirName, polyDist, overlap, inP, ganzIn, mehr, RAT }; // natur-wege: grundriss
})();
