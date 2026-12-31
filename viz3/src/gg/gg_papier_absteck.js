// ===================== planer: staking the garden out – its sheets in the printed folder (GGABSTECK, pure) =====================
// Where every peg stands is worked out by gg_papier_absteck_rein.js. Here it goes on paper: the drawing with the pegs and the corners one measures from, then the two lengths of each peg, sorted as
// the garden is built, so that one stakes out what comes next. The list to tick off on a phone is gg_papier_absteck_liste.js.
//   GGABSTECK.blaetter(D, E, blatt)   the sheets for the drawing ('' when there is nothing to stake out)      blatt(titel, inhalt, klasse, m, klein): a sheet of the folder (gg_papier_blatt.js)
//   GGABSTECK.masse(D, E, handy)      the strip with the lengths; handy: the same list on the phone, { codes: [{ name, svg, mm }] } (GGABSTECKLISTE.mappe)
//   GGABSTECK.plan(D, E)              the pegs of this document, worked out once
//   GGABSTECK.zeichnung(D, A, B, o)   the drawing → svg          B: { m, x0, y0, x1, y1 }
//   GGABSTECK.CSS
import { GBFORM } from '../gbau/gb_form.js';
import { GGABSTECKREIN as A0 } from './gg_papier_absteck_rein.js';
import { GGABSTECKLISTE as LISTE } from './gg_papier_absteck_liste.js';
import { GGPAPIERPLAN as P } from './gg_papier_plan.js';
import { GGPAPIERREIN as R } from './gg_papier_rein.js';
export const GGABSTECK = (() => {
  const { min, max, hypot, atan2, PI } = Math,
    TINTE = '#23241f',
    LEISE = '#5f635a',
    BAND = '#a86a12', // the tape
    esc = P.esc,
    f = v => +v.toFixed(2),
    { worte, und } = LISTE;
  const plan = (D, E) => E.absteck || (E.absteck = A0.plan(D, E.Z));

  // ---------------- in words ----------------
  const m2 = v => R.de(v, 2);
  const reihe = e =>
    e.wand
      ? `<span class="w">${e.wand.vor ? `${m2(e.wand.l)} ab <b>${e.wand.b}</b> an der Wand, dort ${m2(e.wand.vor)} davor` : `Wand, ${m2(e.wand.l)} ab <b>${e.wand.b}</b>`}</span>`
      : e.von
        ? e.von.map(([b, v]) => `<span><b>${b}</b>${m2(v)}</span>`).join('')
        : '<span class="w">nach der Zeichnung</span>'; // prettier-ignore

  // ---------------- the drawing ----------------
  const FARBE = {
    belag: '#f4f1ea',
    stufen: '#ebe6db',
    beet: '#eef3e4',
    wasser: '#e3edf2',
    hecke: '#dfe9d2',
    mauer: '#c9cbc3',
    zaun: '#c9cbc3',
    bau: '#fff',
    klein: '#fff',
  };
  function zeichnung(D, A, B, o = {}) {
    const S = P.lage(B),
      mm = B.m / 1000,
      id = 'gp-a' + (o.id || 0),
      auf = (x, y, r = 0) => x > B.x0 - r && x < B.x1 + r && y > B.y0 - r && y < B.y1 + r,
      weg = (L, zu, mehr) => `<path d="${zu ? P.pfad(L, S) : P.zug(L, S)}" ${mehr}/>`,
      zettel = R.zettel();
    let h = P.kopf(S, 'gp-absteck') + `<defs><clipPath id="${id}"><rect width="${f(S.w)}" height="${f(S.h)}"/></clipPath></defs><rect width="${f(S.w)}" height="${f(S.h)}" fill="#fff"/><g clip-path="url(#${id})">`; // prettier-ignore
    if (D.grenze.length > 2) h += weg(D.grenze, true, 'fill="#fdfdfb"');
    // today
    for (const w of D.alt.wege) for (const [c, b] of [['#c3c7bb', w.b / mm], ['#eceee8', w.b / mm - 0.3]]) h += weg(w.L, false, `fill="none" stroke="${c}" stroke-width="${f(max(0.2, b))}" stroke-linejoin="round"`); // prettier-ignore
    for (const w of D.alt.flaechen)
      h += weg(w.P, true, 'fill="#eceee8" stroke="#c3c7bb" stroke-width=".16" stroke-linejoin="round"');
    for (const w of D.alt.linien || []) h += weg(w.L, false, `fill="none" stroke="${w.typ === 'zaun' ? '#8a8e83' : '#d3d6cb'}" stroke-width="${f(w.typ === 'zaun' ? 0.16 : max(0.3, w.b / mm))}"`); // prettier-ignore
    // what is planned, pale: the lines are what one lays
    const Z = A.teile.flatMap(t => t.Z.map(z => ({ ...z, teil: t.id }))),
      rang = { erde: 0, saat: 1, fest: 2, teich: 3, stauden: 4, gehoelz: 5, bau: 6 },
      L = Z.filter(z => z.form !== 'baum' && z.d.P).sort((a, b) => rang[a.teil] - rang[b.teil]);
    for (const z of L) {
      if (z.form === 'rundum')
        h += weg(z.d.P, true, 'fill="none" stroke="#9a7b52" stroke-width=".16" stroke-dasharray="1.4 .8"');
      else
        h += weg(
          z.d.P,
          true,
          `fill="${FARBE[z.art] || 'none'}" stroke="#b9bdb2" stroke-width=".14" stroke-linejoin="round"`
        );
    }
    for (const b of D.haus) if (!b.weg) h += weg(b.P, true, `fill="${b.nachbar ? '#f0f1ec' : 'url(#gp-haus)'}" stroke="${b.nachbar ? '#bfc3b8' : TINTE}" stroke-width="${b.nachbar ? 0.16 : 0.4}"`); // prettier-ignore
    for (const z of L) {
      const dick = `fill="none" stroke="${TINTE}" stroke-width=".34" stroke-linejoin="round" stroke-linecap="round"`;
      if (z.form === 'linie' && z.L.length) h += weg(z.d.achse && z.d.achse.length > 1 ? GBFORM.kurve(z.d.achse, false, 0.3) : z.L.map(e => [e.x, e.y]), false, `fill="none" stroke="${TINTE}" stroke-width=".22" stroke-dasharray="2.4 .7 .4 .7"`); // prettier-ignore
      else if (z.form === 'kasten' && z.L.length === 2) h += weg(z.d.P, true, `fill="none" stroke="${TINTE}" stroke-width=".16"`) + weg(z.L.map(e => [e.x, e.y]), false, dick); // prettier-ignore
      else if (z.kanten) for (const K of z.kanten) h += weg(K, false, dick);
      else if (z.form === 'umriss' ? z.L.length : z.form !== 'linie' && z.form !== 'rundum') h += weg(z.d.P, true, dick); // prettier-ignore
    }
    if (D.grenze.length > 2)
      h += weg(
        D.grenze,
        true,
        `fill="none" stroke="${TINTE}" stroke-width=".32" stroke-dasharray="6 1.1 .6 1.1" stroke-linejoin="round"`
      );
    // the corners: a disc beside each, away from the wall
    let mark = '';
    const scheibe = (x, y, b, hilf) => `<circle cx="${f(x)}" cy="${f(y)}" r="2.5" fill="${hilf ? '#fff' : TINTE}" stroke="${TINTE}" stroke-width=".35"/><text x="${f(x)}" y="${f(y)}" dy=".355em" text-anchor="middle" font-size="3.3" font-weight="700" fill="${hilf ? TINTE : '#fff'}">${b}</text>`; // prettier-ignore
    // (what is written stays on the sheet: at its edge on the inner side)
    const innerhalb = L => ((M) => (M.length ? M : L))(L.filter(({ k }) => k[0] > 0.3 && k[1] > 0.3 && k[2] < S.w - 0.3 && k[3] < S.h - 0.3)); // prettier-ignore
    for (const e of A.ecken) {
      if (!auf(e.x, e.y)) continue;
      const x = S.X(e.x),
        y = S.Y(e.y),
        H = D.haus.find(b => !b.weg && b.P.some(p => hypot(p[0] - e.x, p[1] - e.y) < 0.1)),
        c = H ? GBFORM.mitte(H.P) : [e.x, e.y + 1],
        w = atan2(-(e.y - c[1]), e.x - c[0]),
        // (inside the building, where nothing else is drawn; outside where it is too small for that)
        q = zettel.beste(innerhalb((H ? [PI, PI - 0.3, PI + 0.3, 0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9, 2.5, -2.5] : [0, 0.6, -0.6, 1.2, -1.2, 2, -2, PI]).map(v => ((u, t) => ({ x: u, y: t, k: [u - 2.6, t - 2.6, u + 2.6, t + 2.6] }))(x + Math.cos(w + v) * 4.4, y + Math.sin(w + v) * 4.4)))); // prettier-ignore
      zettel.dazu([x - 0.8, y - 0.8, x + 0.8, y + 0.8]);
      mark += `<path d="M${f(x)} ${f(y)}L${f(q.x)} ${f(q.y)}" stroke="${TINTE}" stroke-width=".3"/>${e.hilf ? `<path d="M${f(x)} ${f(y - 1.1)}l1 1.75h-2Z" fill="#fff" stroke="${TINTE}" stroke-width=".3"/>` : `<rect x="${f(x - 0.6)}" y="${f(y - 0.6)}" width="1.2" height="1.2" fill="${TINTE}"/>`}${scheibe(q.x, q.y, e.b, e.hilf)}`; // prettier-ignore
    }
    // one peg shows how it is meant
    const E = Z.flatMap(z => z.L.filter(e => !e.wie && auf(e.x, e.y, -2 * mm)).map(e => ({ z, e }))),
      gut = E.filter(({ e }) => e.q === 0 && !e.wand && A.paare[0] && [A.paare[0].i, A.paare[0].j].every(i => auf(A.ecken[i].x, A.ecken[i].y))),
      c0 = A.paare[0] ? A.paare[0].d : 1,
      // (two tapes about equally long that cross as few other things as may be)
      quer = e => [A.paare[0].i, A.paare[0].j].reduce((s, i) => s + E.filter(q => q.e !== e && A0.daneben([q.e.x, q.e.y], [[A.ecken[i].x, A.ecken[i].y], [e.x, e.y]], false) < 2.4 * mm).length, 0), // prettier-ignore
      bsp = o.beispiel === false ? null : gut.map(q => ({ q, w: Math.abs(q.e.a - q.e.b) + Math.abs(min(q.e.a, q.e.b) - c0 * 0.8) + quer(q.e) * c0 * 0.12 })).sort((a, b) => a.w - b.w)[0]; // prettier-ignore
    if (bsp) {
      const { e } = bsp.q;
      for (const [k, v] of [
        [A.paare[0].i, e.a],
        [A.paare[0].j, e.b],
      ]) {
        const p = A.ecken[k],
          [x1, y1, x2, y2] = [S.X(p.x), S.Y(p.y), S.X(e.x), S.Y(e.y)],
          w = (atan2(y2 - y1, x2 - x1) * 180) / PI,
          [cx, cy] = [(x1 + x2) / 2, (y1 + y2) / 2];
        h += `<path d="M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}" stroke="${BAND}" stroke-width=".38"/>`;
        mark += P.text(cx, cy, m2(v) + ' m', { gr: 2.5, farbe: BAND, fett: true, dreh: w > 90.01 ? w - 180 : w <= -89.99 ? w + 180 : w, hof: 1 }); // prettier-ignore
        zettel.dazu([cx - 4.6, cy - 3.6, cx + 4.6, cy + 3.6]);
      }
      mark += `<circle cx="${f(S.X(e.x))}" cy="${f(S.Y(e.y))}" r="1.3" fill="none" stroke="${BAND}" stroke-width=".38"/>`;
    }
    // the pegs and their names, each where nothing else is written
    for (const { e } of E) ((x, y) => zettel.dazu([x - 0.6, y - 0.6, x + 0.6, y + 0.6]))(S.X(e.x), S.Y(e.y));
    const gr = B.m <= 100 ? 2.4 : B.m <= 200 ? 2.05 : 1.8;
    for (const { z, e } of E) {
      const x = S.X(e.x),
        y = S.Y(e.y),
        b = e.id.length * gr * 0.58,
        innen = z.form === 'umriss' || z.form === 'kasten' ? GBFORM.mitte(z.d.P) : null,
        w0 = innen ? atan2(-(innen[1] - e.y), innen[0] - e.x) : -PI / 4,
        // (into its own thing first: there it can only mean that)
        q = zettel.beste(innerhalb([0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, PI].flatMap(v => [1, 1.6].map(r => [v, r])).concat([2.4, 3.3, 4.4].flatMap(r => [0, 0.7, -0.7, 1.4, -1.4, 2.1, -2.1, PI].map(v => [v, r]))).map(([v, r]) => ((u, t) => ({ x: u, y: t, k: [u - b / 2, t - gr * 0.42, u + b / 2, t + gr * 0.42] }))(x + Math.cos(w0 + v) * (r > 2 ? 1.6 * r : (b / 2 + 0.75) * r), y + Math.sin(w0 + v) * (r > 2 ? 1.6 * r : (gr * 0.42 + 0.75) * r))))); // prettier-ignore
      if (hypot(q.x - x, q.y - y) > b / 2 + 1.7)
        mark += `<path d="M${f(x)} ${f(y)}L${f(q.x)} ${f(q.y)}" stroke="${LEISE}" stroke-width=".1"/>`;
      mark += `<circle cx="${f(x)}" cy="${f(y)}" r=".55" fill="${z.form === 'baum' ? '#2f4a17' : TINTE}" stroke="#fff" stroke-width=".16"/>` + P.text(q.x, q.y, e.id, { gr, farbe: z.form === 'baum' ? '#2f4a17' : TINTE, fett: true, hof: 0.6 }); // prettier-ignore
    }
    h +=
      mark +
      `</g><rect x=".1" y=".1" width="${f(S.w - 0.2)}" height="${f(S.h - 0.2)}" fill="none" stroke="${TINTE}" stroke-width=".2"/>`;
    return h + '</svg>';
  }

  // ---------------- the sheets ----------------
  const ZEICHEN = (A, bild) => [
    [`<circle cx="4.5" cy="1.8" r=".7" fill="${TINTE}"/>`, 'Pflock'],
    [`<path d="M.6 2.6Q3 .4 8.4 1.6" fill="none" stroke="${TINTE}" stroke-width=".45"/>`, 'Linie, die du legst'],
    [`<rect x=".5" y=".4" width="8" height="2.8" fill="#eef3e4" stroke="#b9bdb2" stroke-width=".2"/>`, 'Kante, die an etwas anderem liegt'],
    [`<circle cx="4.5" cy="1.8" r="1.6" fill="${TINTE}"/><text x="4.5" y="1.8" dy=".355em" text-anchor="middle" font-size="2.2" font-weight="700" fill="#fff">A</text>`, 'Hausecke zum Messen'],
    A.ecken.some(e => e.hilf) ? [`<circle cx="4.5" cy="1.8" r="1.6" fill="#fff" stroke="${TINTE}" stroke-width=".3"/><text x="4.5" y="1.8" dy=".355em" text-anchor="middle" font-size="2.2" font-weight="700" fill="${TINTE}">${A.ecken.find(e => e.hilf).b}</text>`, 'Hilfspflock, bleibt stehen'] : null,
    bild.includes(BAND) ? [`<path d="M.4 1.8H8.6" stroke="${BAND}" stroke-width=".45"/>`, 'Maßband, ein Beispiel'] : null,
  ].filter(Boolean); // prettier-ignore
  function blaetter(D, E, blatt) {
    const A = plan(D, E);
    if (!A.n || A.ecken.length < 2) return '';
    const { L, alle, m } = E.werk,
      K = R.kasten(D),
      mitFuss = bild => `<div class="gp-zeichnung">${bild}</div><div class="gp-zl">${ZEICHEN(A, bild).map(([s, t]) => `<span><svg viewBox="0 0 9 3.6">${s}</svg>${t}</span>`).join('')}</div>`, // prettier-ignore
      // one sheet over the whole as long as its pegs can be read
      W = 182,
      H = 231,
      eins = R.massstab(K[2] - K[0], K[3] - K[1], W - 6, H - 6, [50, 75, 100, 150, 200, 250]),
      um = q => ({ m: q, x0: (K[0] + K[2]) / 2 - (W * q) / 2000, x1: (K[0] + K[2]) / 2 + (W * q) / 2000, y0: (K[1] + K[3]) / 2 - (min(H, ((K[3] - K[1]) * 1000) / q + 18) * q) / 2000, y1: (K[1] + K[3]) / 2 + (min(H, ((K[3] - K[1]) * 1000) / q + 18) * q) / 2000 }); // prettier-ignore
    if (eins <= 250)
      return blatt('Abstecken', mitFuss(zeichnung(D, A, um(eins))), 'werk', eins, 'Wo jeder Pflock hinkommt');
    const T = L.filter(B => A.teile.some(t => t.Z.some(z => z.L.some(e => !e.wie && e.x > B.x0 && e.x < B.x1 && e.y > B.y0 && e.y < B.y1)))); // prettier-ignore
    return T.map((B, i) => blatt('Abstecken', mitFuss(zeichnung(D, A, B, { id: i })), 'werk', m, alle.length > 1 ? `Teil ${i + 1} von ${T.length}` : '')).join(''); // prettier-ignore
  }
  // two tapes, two corners, one peg: how it is done
  const FIGUR = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 62 34" style="width:62mm;height:34mm"><rect x="9" y="1" width="44" height="8" fill="url(#gp-haus)" stroke="${TINTE}" stroke-width=".4"/><path d="M9 9L24 28L53 9" fill="none" stroke="${BAND}" stroke-width=".5" stroke-linejoin="round"/><path d="M17.3 32.4A24.2 24.2 0 0 0 31 21.7M19.2 25.4A34.7 34.7 0 0 0 28.2 30.2" fill="none" stroke="${BAND}" stroke-width=".25" stroke-dasharray=".9 .7"/><circle cx="24" cy="28" r="1" fill="${TINTE}"/>${P.text(28.4, 28.4, '7a', { gr: 3, fett: true })}${P.text(13.4, 20.4, '7,35', { gr: 2.7, farbe: BAND, fett: true })}${P.text(42.5, 20.4, '10,40', { gr: 2.7, farbe: BAND, fett: true })}${[['A', 4.6], ['B', 57.4]].map(([b, x]) => `<circle cx="${x}" cy="9" r="2.6" fill="${TINTE}"/><text x="${x}" y="9" dy=".355em" text-anchor="middle" font-size="3.4" font-weight="700" fill="#fff">${b}</text>`).join('')}</svg>`; // prettier-ignore
  function masse(D, E, handy) {
    const A = plan(D, E);
    if (!A.n || A.ecken.length < 2) return '';
    const ecke = e => `<li><b class="eck${e.hilf ? ' hilf' : ''}">${e.b}</b><span>${e.hilf ? `Hilfspflock <b>${A.ecken[A.paare[e.q].i].b}</b> ${m2(e.a)} <b>${A.ecken[A.paare[e.q].j].b}</b> ${m2(e.b2)}` : `${esc(e.was)}, ${e.wo}ecke`}</span></li>`, // prettier-ignore
      hilf = A.ecken.some(e => e.hilf),
      zeile = e => (e.wie ? `<p class="da"><b>${e.id}</b><span class="w">steht schon</span></p>` : `<p><b>${e.id}</b>${reihe(e)}<i></i></p>`), // prettier-ignore
      // (ways, hedges and trees of one kind and width: one heading, a gap between them)
      block = (G, schritt) => {
        const z = G[0],
          w = worte(z),
          viel = G.reduce((s, z) => s + z.L.length, 0) > 12;
        return `<li class="${schritt ? 'neu' : ''}${viel ? ' viel' : ''}">${schritt ? `<h3>${esc(schritt)}</h3>` : ''}<h4><i class="nr">${z.nr}</i><span>${esc(z.name)}${w.art ? ` <small>${w.art}</small>` : ''}</span></h4>${G.map(z => (z.L.some(e => !e.wie) ? z.L.map(zeile).join('') : '')).filter(Boolean).join('<hr>')}${w.rest ? `<small class="rest">${w.rest}</small>` : ''}</li>`; // prettier-ignore
      },
      buendel = Z => {
        const L = [];
        for (const z of Z) {
          const v = L[L.length - 1];
          if (
            v &&
            /^(linie|baum|kasten)$/.test(z.form) &&
            v[0].nr === z.nr &&
            v[0].form === z.form &&
            z.L.length &&
            worte(v[0]).art === worte(z).art
          )
            v.push(z); // prettier-ignore
          else L.push([z]);
        }
        return L;
      };
    const lang = max(...A.teile.flatMap(t => t.Z.flatMap(z => z.L.flatMap(e => (e.von || []).map(v => v[1]))))),
      band = [20, 30, 50, 100].find(l => l >= lang),
      zugleich = max(...A.teile.map(t => t.Z.reduce((s, z) => s + z.L.filter(e => !e.wie).length, 0))),
      C = (handy && handy.codes) || [],
      viele = C.length > 1,
      // how exact this is, in whole centimetres (a tape is read to one, and gives a little)
      G = A.teile.flatMap(t => t.Z.flatMap(z => z.L.filter(e => !e.wie && e.fehler >= 0).map(e => e.fehler))).sort((a, b) => a - b), // prettier-ignore
      genau = i => Math.ceil(G[i] * 100),
      code = c => `<figure style="width:${m2(c.mm).replace(',', '.')}mm">${c.svg}${c.name ? `<figcaption>${esc(c.name)}</figcaption>` : ''}</figure>`,
      codes = `<p><b>Zum Abhaken am Handy</b>${viele ? 'Diese Muster enthalten dieselben Pflöcke, jedes für seinen Teil der Arbeit' : 'Das Muster enthält alle Pflöcke dieser Liste'}. Halt die Kamera darauf und tippe auf den Link.</p>`,
      probe = [
        'Stimmt eine Länge nicht auf zehn Zentimeter, steht das Haus im Plan nicht ganz richtig, und alle Maße hängen daran.',
        C.length ? 'Trag die gemessene Länge am Handy ein, dann rechnet es alles um.' : 'Dann bessere zuerst das Haus im Plan nach und druck neu.', // prettier-ignore
        G.length > 3 && `So genau wird es, geschätzt: die Hälfte der Pflöcke auf ${genau(G.length >> 1)}\u00a0cm, alle auf ${genau(G.length - 1)}\u00a0cm.`, // prettier-ignore
        hilf && 'Die Hilfspflöcke bleiben stehen, bis alles fertig ist: Von ihnen misst du weiter, wo es vom Haus zu weit wäre.', // prettier-ignore
        A.schraeg && 'Der Garten ist geneigt: Die Längen sind so gerechnet, wie ein straffes Band am Boden liegt.',
      ],
      schritte = `<ol><li>Bei jedem Pflock stehen zwei Ecken. Dort hält je einer ein Maßband an, unten an der Wand.</li><li>Du ziehst beide Bänder straff, bis sich die zwei Längen treffen. Dort kommt der Pflock hin.</li><li>Gerade Linien mit der Schnur verbinden, runde mit dem Schlauch, dann mit Sand nachziehen.</li></ol>`; // prettier-ignore
    return `<h2>Abstecken: die Maße in Metern</h2>
<p>Du brauchst zwei Maßbänder von ${band}\u00a0m, ${zugleich} Pflöcke (so viele stehen höchstens zugleich), Maurerschnur, einen Gartenschlauch und hellen Sand.</p>
<div class="ab-so${C.length === 1 ? ' eins' : ''}"><div>${FIGUR}${schritte}</div>${C.length === 1 ? `<div class="ab-c">${code(C[0])}${codes}</div>` : ''}</div>${viele ? `<div class="ab-c viele">${codes}${C.map(code).join('')}</div>` : ''}
<h3>Zuerst die Ecken</h3><ul class="ab-e">${A.ecken.map(ecke).join('')}</ul>
<p><b>Zur Probe:</b> ${und(A.paare.filter(p => !A.ecken[p.i].hilf && !A.ecken[p.j].hilf).map(p => `von ${A.ecken[p.i].b} nach ${A.ecken[p.j].b} ${m2(p.d)} m`))}. ${probe.filter(Boolean).join(' ')}</p>
<ul class="ab">${A.teile.map(t => buendel(t.Z).map((G, i) => block(G, i ? '' : t.name)).join('')).join('')}</ul>`; // prettier-ignore
  }
  const CSS = `.ab-so{margin:0 0 5mm}.ab-so>div:first-child{display:flex;gap:7mm;align-items:center}.ab-so svg{flex:none}.ab-so ol{flex:1;margin:0;padding-left:5mm}.ab-so li{margin:0 0 1.2mm;padding-left:1mm}.ab-so.eins{display:flex;gap:8mm;justify-content:space-between}.ab-so.eins>div:first-child{flex:1;flex-direction:column;gap:5mm;align-items:flex-start}.ab-so.eins ol{flex:none}.ab-c{flex:none}.ab-c figure{margin:0 0 1mm}.ab-c figure svg{display:block;width:100%;height:auto}.fluss .ab-c p,.folge .ab-c p{margin:0 1.5mm;font-size:8.2pt;line-height:1.35}.ab-c p b{display:block;font-size:9.4pt;color:#23241f}.ab-so.eins .ab-c{width:min-content}.ab-c.viele{display:flex;flex-wrap:wrap;gap:2mm .8mm;margin:0 -1.5mm 5mm}.ab-c.viele figure{flex:0 0 auto;min-width:62mm}.ab-c.viele p{flex:0 0 100%;max-width:none}.ab-c.viele figcaption{white-space:pre-line;margin:.6mm 1.5mm 0;font-size:8pt;line-height:1.3}
.ab-e{list-style:none;margin:0 0 3mm;padding:0;columns:3;column-gap:6mm}.ab-e li{display:flex;gap:2mm;align-items:center;padding:.7mm 0;break-inside:avoid}.eck{display:inline-flex;flex:none;align-items:center;justify-content:center;width:5mm;height:5mm;border:.35mm solid #23241f;border-radius:50%;background:#23241f;color:#fff;font-size:8pt;line-height:1}.eck.hilf{background:#fff;color:#23241f}
.ab{list-style:none;margin:0 0 5mm;padding:0;columns:4;column-gap:5mm}.ab>li{break-inside:avoid;padding:1.2mm 0 1.4mm;border-top:.18mm solid #dcdfd5}.ab>li.neu{padding-top:0;border-top:0}.fluss .ab h3,.folge .ab h3{margin:0 0 1.2mm;padding:2.4mm 0 .9mm;border-bottom:.35mm solid #23241f}.ab h4{display:flex;gap:1.4mm;align-items:baseline;margin:0 0 .4mm;font-size:8.2pt;font-weight:600;line-height:1.25}.ab h4 .nr{flex:none}.ab h4 span{min-width:0;hyphens:auto;overflow-wrap:break-word}.ab small{hyphens:manual;font-size:7.6pt;font-weight:400;color:#5f635a}.ab .nr{transform:scale(.86);margin:-.3mm -.2mm}
.ab p{display:flex;gap:1.6mm;align-items:baseline;margin:0;padding:.28mm 0;line-height:1.25;max-width:none;color:#23241f}.ab p>b{width:7.6mm;flex:none}.ab p>span{flex:1;white-space:nowrap}.ab p>span b{margin-right:.8mm;color:#5f635a;font-weight:600}.ab p>span.w{white-space:normal;font-size:8pt}.ab p>span.w b{margin:0}.ab p>i{flex:none;align-self:center;width:2.6mm;height:2.6mm;border:.2mm solid #8a8e83;border-radius:.5mm}.ab p.da,.ab p.da b{color:#5f635a}.ab .rest{display:block;margin-top:.4mm}.ab hr{height:0;margin:.7mm 0 .7mm 9.2mm;border:0;border-top:.18mm dotted #a9ada0}.ab>li.viel{break-inside:auto}.ab .viel h4{break-after:avoid}`;
  return { plan, blaetter, masse, reihe, zeichnung, CSS };
})();
if (typeof window !== 'undefined') window.GGABSTECK = GGABSTECK;
