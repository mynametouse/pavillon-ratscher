// ===================== planer: the garden on paper – its sheets (GGPAPIERBLATT, pure) =====================
// Sheets of A4 with a fixed size: what one sees in the window is what comes out of the printer, and the scale is right. Drawings and pictures have sheets of their own;
// tables and words are one long strip (.fluss), which gg_papier.js cuts into sheets where they end (umbruch: only a browser knows how high a line is).
//   GGPAPIERBLATT.entwurf(D)         what goes on which sheet and at which scale, and which pictures that takes: { Z, K, plan, werk, bilder: [{ id, art, … px: [w, h] }], blicke(n): the frames of n views }
//   GGPAPIERBLATT.heft(D, E, bilder, o)   the document; bilder: { id: address }; o: { schrift: address of the style sheet with the typefaces, tag: the date as text,
//                                         handy: the pegs on the phone, { link, codes } (GGABSTECKLISTE.mappe) }
//   GGPAPIERBLATT.warten(o)          the page that stands there until the pictures are taken
//   GGPAPIERBLATT.umbruch(doc)       cuts the strips into sheets and numbers them all → how many there are
//   GGPAPIERBLATT.drucker(w)         the button for all sheets, and one on each that prints it alone
import { GBEINKAUF } from '../gbau/gb_einkauf.js';
import { GBFORM } from '../gbau/gb_form.js';
import { GGABSTECK } from './gg_papier_absteck.js';
import { GGPAPIERBAU as BAU } from './gg_papier_bau.js';
import { GGPAPIERGRUND } from './gg_papier_grund.js';
import { GGPAPIERREIN as R } from './gg_papier_rein.js';
import { GGPAPIERPLAN as P } from './gg_papier_plan.js';
export const GGPAPIERBLATT = (() => {
  const { min, max, ceil, round } = Math,
    esc = P.esc,
    mitte = GBFORM.mitte,
    // the space inside a sheet's margins, below its heading and above its foot
    W = 186,
    H = 246,
    NEBEN = [52, 46, 44], // the legend beside the plan
    LISTE = 43; // the names of the numbers beside the drawing
  const PX = 8.5; // points of a picture to a millimetre of paper
  // ---------------- what goes where ----------------
  // a group of the legend: its heading, a line for each kind (two for a long name), then the small things in one sentence
  function gruppeHoch(Z, b, dazu = liste(Z.filter(z => !z.nr).map(mal))) {
    const zeichen = b / 1.62;
    return 6.6 + Z.filter(z => z.nr).reduce((s, z) => s + (z.name.length > zeichen - 14 ? 8.6 : 5.2), 0) + (dazu ? ceil(dazu.length / zeichen + 0.2) * 3.95 + 1.2 : 0) + 3.4; // prettier-ignore
  }
  // … and all of them one after the other in three columns, none torn apart: as low as that goes
  function spalten3(L) {
    for (let h = max(0, ...L, L.reduce((s, v) => s + v, 0) / 3); ; h += 1) {
      let n = 1,
        da = 0;
      for (const v of L) {
        if (da + v > h + 1e-6) [n, da] = [n + 1, 0];
        da += v;
      }
      if (n <= 3) return h;
    }
  }
  function entwurf(D, o = {}) {
    const Z = R.sorten(D),
      K = R.kasten(D),
      b = K[2] - K[0],
      h = K[3] - K[1],
      cx = (K[0] + K[2]) / 2,
      cy = (K[1] + K[3]) / 2,
      um = (m, w, q) => ({
        m,
        x0: cx - (w * m) / 2000,
        x1: cx + (w * m) / 2000,
        y0: cy - (q * m) / 2000,
        y1: cy + (q * m) / 2000,
      });
    // the plan in colour: its legend beside it or below, whichever lets the plan be larger
    const G = R.gruppen(D, { dinge: Z.dinge, gehoelze: [] }),
      // how high its groups are, in columns b millimetres wide
      hoehen = b => [
        ...G.map(g => gruppeHoch(g.Z, b)),
        ...[bestand(D), abschied(D)].filter(L => L.length).map(L => gruppeHoch([], b, liste(L))),
      ],
      unten = ceil(spalten3(hoehen((W - 14) / 3))) + 7,
      rand = 4,
      hU = H - unten,
      // (a narrower legend where that makes the plan larger)
      [mN, , wN] = NEBEN.map((n, i) => [hoehen(n).reduce((s, v) => s + v, 0) < H ? R.massstab(b, h, W - n - 5 - rand, H - rand, R.BILD) : 1e9, i, W - n - 5]).sort((a, c) => a[0] - c[0] || a[1] - c[1])[0], // prettier-ignore
      mU = hU > 110 ? R.massstab(b, h, W - rand, hU - rand, R.BILD) : 1e9,
      // (a large garden gets nearly the whole sheet, below it only what the numbers mean: how much of it there is stands in the tables)
      hK = H - ceil(Z.dinge.filter(z => z.nr).length / 4) * 4.8 - 5,
      mK = R.massstab(b, h, W - rand, hK - rand, R.BILD),
      wo = mK * 1.4 < min(mN, mU) ? 'knapp' : mN < mU || (mN === mU && h > b * 1.25) ? 'neben' : 'unter',
      m = { knapp: mK, neben: mN, unter: mU }[wo],
      w = wo === 'neben' ? wN : W,
      hoch = min({ knapp: hK, neben: H, unter: hU }[wo], (h * 1000) / m + 26),
      plan = { wo, m, w, h: hoch, B: um(m, w, hoch) };
    // the drawing to build by: on one sheet at 1:50 or 1:100, a longer garden in two parts at 1:100 – beside each other where they are narrow enough –, on one sheet
    // at 1:200, a larger garden on several at 1:200, as long as that stays a dozen
    // what the numbers on it mean stands beside it or below, as long as that costs nothing of the scale (else the tables that follow say it)
    const wW = W - 4,
      wH = H - 13,
      nr = Z.dinge.filter(z => z.nr).length + Z.gehoelze.length,
      hoehe = n => ceil(n) * 4.3 + 3,
      moeglich = [
        { wo: 'neben', w: wW - LISTE - 5, h: hoehe(nr * 1.15) <= wH ? wH : 0 },
        { wo: 'unter', w: wW, h: wH - hoehe(nr / 4) },
        { wo: '', w: wW, h: wH },
      ].map(q => ({ ...q, m: q.h > 60 ? R.massstab(b, h, q.w - 7, q.h - 7) : 1e9 })),
      am = min(...moeglich.map(q => q.m)),
      // (a garden that lies across the sheet has room below it, one that stands up beside it)
      sitz = moeglich.filter(q => q.m === am).sort((a, c) => (a.wo === '') - (c.wo === '') || (h > b ? 1 : -1) * ((a.wo === 'unter') - (c.wo === 'unter')))[0]; // prettier-ignore
    const N = R.naht(D),
      teile = q => R.blaetter([K[0] - (8 * q) / 1000, K[1] - (8 * q) / 1000, K[2] + (8 * q) / 1000, K[3] + (8 * q) / 1000], q, wW, wH, D.grenze, N).map(B => ({ ...B, m: q })), // prettier-ignore
      zwei = am > 100 ? teile(100) : [];
    let L = [um(am, sitz.w, min(sitz.h, (h * 1000) / am + 18))],
      je = 1;
    if (zwei.length === 2) {
      L = zwei;
      // (parts below each other in the garden, beside each other on the paper)
      if (L[0].i === L[1].i && ((L[0].x1 - L[0].x0) * 1000) / 100 <= (wW - 8) / 2) je = 2;
    } else if (am > 200)
      for (const q of [200, 500, 1000]) {
        L = teile(q);
        if (L.length <= 12) break;
      }
    // of a garden on several sheets those parts where nothing is to be built make way for one sheet over the whole: meadow, hedges and trees are plain enough from far
    let ueber = null,
      alle = L;
    if (L.length > je) {
      const q = R.massstab(b, h, wW - 7, wH - 7),
        B = um(q, wW, min(wH, (h * 1000) / q + 18)),
        M = L.filter(B => R.dicht(D, B) >= 1);
      if (!M.length) alle = L = [B];
      else if (M.length < L.length) [L, ueber] = [M, B];
    }
    const mW = L[0].m;
    const px = (w, h) => [round(w * PX), round(h * PX)],
      bilder = o.ohne ? [] : [{ id: 'titel', art: 'vogel', px: px(210, 172) }, { id: 'plan', art: 'oben', kasten: [plan.B.x0, plan.B.y0, plan.B.x1, plan.B.y1], px: px(plan.w, plan.h) }]; // prettier-ignore
    // the views on foot: a wide one, two beside each other, a wide one – as many as there are
    const breit = (q, nah) => ({ breit: true, px: px(W, q), nah }),
      halb = q => ({ px: px((W - 5) / 2, q), nah: 1 }),
      blicke = n => [[], [breit(124, 1)], [breit(106, 0.94), breit(106, 0.94)], [breit(122, 1), halb(72), halb(72)], [breit(94, 0.86), halb(54), halb(54), breit(72, 0.72)]][min(4, n)]; // prettier-ignore
    return {
      Z,
      K,
      plan,
      werk: { m: mW, L, alle, ueber, je, raster: R.raster(K, mW), liste: alle.length > 1 || mW !== am ? '' : sitz.wo },
      bilder,
      blicke,
    };
  }
  // ---------------- pieces ----------------
  // what is there already and stays, what goes: in words
  const baeume = (D, weg) => ((n) => (n ? [`${n} ${n > 1 ? 'Bäume' : 'Baum'}`] : []))(D.baeume.filter(t => !!t[5] === weg && (D.grenze.length < 3 || GBFORM.drin(D.grenze, t[0], t[1]))).length), // prettier-ignore
    haeuser = (D, weg) => [...new Set(D.haus.filter(h => !h.nachbar && h.name && !!h.weg === weg).map(h => h.name))];
  function bestand(D) {
    const art = (v, a) => (D.alt.flaechen.some(q => q.art === v) ? [a] : []),
      zieht = (t, a) => ((D.alt.linien || []).some(q => q.typ === t) ? [a] : []),
      wege = D.alt.wege.length + D.alt.flaechen.filter(q => q.art === 'weg').length;
    return [...haeuser(D, false), ...art('terrasse', 'Terrasse'), ...art('hof', 'Hof'), ...art('parkplatz', 'Stellplatz'), ...zieht('mauer', 'Mauer'), ...zieht('hecke', 'Hecke'), ...zieht('zaun', 'Zaun'), ...(wege ? [wege > 1 ? 'Wege' : 'Weg'] : []), ...baeume(D, false)]; // prettier-ignore
  }
  const abschied = D => [...haeuser(D, true), ...baeume(D, true)];
  const nr = n => (n ? `<i class="nr">${n}</i>` : ''),
    datum = s => s.split('-').reverse().map(Number).join('.'),
    liste = L => (L.length > 1 ? L.slice(0, -1).join(', ') + ' und ' + L[L.length - 1] : L[0] || '');
  const mal = z => (z.n > 1 ? z.n + '\u00a0×\u00a0' : '') + z.name;
  // „186 m² Beete, 90 m² Rasen und 257 m² Blumenwiese“
  function kurz(g) {
    if (g.gruen) {
      const n = f => g.Z.filter(f).reduce((s, z) => s + z.n, 0),
        [b, s, k] = [n(z => z.baum), n(z => !z.baum && !z.kraut), n(z => z.kraut)];
      return liste([b ? `${b} ${b === 1 ? 'Baum' : 'Bäume'}` : '', s ? `${s} ${s === 1 ? 'Strauch' : 'Sträucher'}` : '', k ? `${k} einzelne ${k === 1 ? 'Staude' : 'Stauden'}` : ''].filter(Boolean)); // prettier-ignore
    }
    const beet = g.Z.filter(z => z.art === 'beet' && z.L[0].flaeche),
      L = beet.length ? [`${R.knapp(beet.reduce((s, z) => s + z.m2, 0))} m² Beete`] : [],
      rest = g.Z.filter(z => !beet.includes(z)),
      viel = rest.length > 6;
    // (stairs: how often, not how many square metres)
    const treppe = z => z.art === 'stufen' && !/ohne Stufen/.test(z.name),
      n = rest.filter(treppe).reduce((s, z) => s + z.n, 0);
    if (n) L.push(n > 1 ? `Stufen an ${n} Stellen` : 'Stufen an einer Stelle');
    for (const z of (viel ? rest.slice(0, 5) : rest).filter(z => !treppe(z)))
      L.push(
        z.art === 'stufen'
          ? mal(z)
          : z.L[0].flaeche || /^(hecke|mauer|zaun)$/.test(z.art)
            ? `${R.menge(z)} ${z.name}`
            : mal(z)
      );
    if (viel) L.push(`${rest.length - 5} weitere`);
    return liste(L);
  }
  const FUSS = (D, o) =>
    `<footer><span>${esc(D.name)}</span><span>${esc(entwurfName(D))}</span><span>${esc(o.tag || datum(D.tag))}</span><span class="z"></span></footer>`;
  const entwurfName = D => `Entwurf ${D.entwurf}${D.titel ? ' „' + D.titel + '“' : ''}`;
  const masstext = m =>
    `1 cm auf dem Papier ${m === 100 ? 'ist 1 m' : m < 100 ? `sind ${m} cm` : `sind ${R.knapp(m / 100)} m`} im Garten`;
  const blatt = (D, o, titel, inhalt, klasse = '', rechts = '', klein = '') =>
    `<section class="blatt ${klasse}" data-titel="${esc(titel)}">${titel && klasse !== 'titel' ? `<header><h2>${esc(titel)}${klein ? `<small>${klein}</small>` : ''}</h2>${rechts}</header>` : ''}<div class="inhalt">${inhalt}</div>${FUSS(D, o)}</section>`; // prettier-ignore
  const massstabKopf = m =>
    `<div class="gp-ms"><div><b>Maßstab 1:${R.de(m, 0)}</b><small>${masstext(m)}</small></div>${P.balken(m)}</div>`;
  // the widths of a table's columns in millimetres, 0: what is left
  const spalten = (...L) => `<colgroup>${L.map(w => `<col${w ? ` style="width:${w}mm"` : ''}>`).join('')}</colgroup>`;
  // ---------------- the sheets ----------------
  // (a design without anything in it: the garden of today to look at and one drawing to draw into)
  const leer = D => !D.dinge.length && !D.gehoelze.length && !(D.umbau || []).length,
    recht = D => `<p class="recht">Eine Skizze aus dem Modell, kein Lageplan eines Vermessers und keine Rechtsberatung. Verbindliche Auskunft gibt ${esc(D.amt || 'das Bauamt')}. Vor dem Graben nach Leitungen fragen.</p>${D.quellen.length ? `<p class="recht">${D.quellen.map(esc).join('; ')}</p>` : ''}`; // prettier-ignore
  function titelblatt(D, E, bilder, o) {
    const G = R.gruppen(D, E.Z),
      zeile = g =>
        `<tr><th>${esc(g.titel)}</th><td>${esc(kurz(g))}</td><td class="z">${g.eur ? R.grob(g.eur) : ''}</td></tr>`,
      qm = R.flaeche(D.grenze);
    return `<section class="blatt titel" data-titel="">${bilder.titel ? `<img class="gross" src="${bilder.titel}" alt="">` : '<div class="gross"></div>'}<div class="inhalt">
<h1>${esc(D.name)}</h1><p class="unterzeile">Gartenplan, ${esc(entwurfName(D))}<span>${qm > 1 ? R.de(round(qm), 0) + ' m² Grundstück' : ''}</span></p>
${leer(D) ? `<p>In diesem Entwurf ist noch nichts geplant. Auf dem letzten Blatt ist Platz, um Ideen einzuzeichnen.</p>${recht(D)}` : `<table class="was">${G.map(zeile).join('')}<tr class="summe"><th>Zusammen</th><td>Material und Pflanzen, geschätzt${D.summe.std >= 1 ? `; dazu etwa ${R.de(D.summe.std >= 100 ? round(D.summe.std / 10) * 10 : round(D.summe.std), 0)} Stunden eigene Arbeit` : ''}</td><td class="z">${R.grob(D.summe.eur)}</td></tr></table>`}
</div>${FUSS(D, o)}</section>`; // prettier-ignore
  }
  function legende(D, E) {
    return R.gruppen(D, { dinge: E.Z.dinge, gehoelze: [] })
      .map(g => {
        const mit = g.Z.filter(z => z.nr),
          ohne = g.Z.filter(z => !z.nr);
        return `<div class="gr"><h3>${esc(g.titel)}</h3>${mit.map(z => `<p>${nr(z.nr)}<span>${esc(z.name)}</span><em>${R.menge(z)}</em></p>`).join('')}${ohne.length ? `<p class="dazu">${esc(liste(ohne.map(mal)))}</p>` : ''}</div>`; // prettier-ignore
      })
      .join('') + [['Schon da', bestand(D)], ['Kommt weg', abschied(D)]].map(([t, L]) => (L.length ? `<div class="gr"><h3>${t}</h3><p class="dazu">${esc(liste(L))}</p></div>` : '')).join(''); // prettier-ignore
  }
  function planblatt(D, E, bilder, o) {
    const p = E.plan,
      bild = `<div class="gp-bild">${P.farbe(D, E.Z, p.B, bilder.plan)}</div>`;
    return blatt(D, o, 'Der Plan', bild + (p.wo === 'knapp' ? namen(E.Z.dinge) : `<div class="gp-leg">${legende(D, E)}</div>`), p.wo, massstabKopf(p.m)); // prettier-ignore
  }
  const auf = (p, B) => p[0] > B.x0 && p[0] < B.x1 && p[1] > B.y0 && p[1] < B.y1;
  // what the numbers mean, in columns
  const namen = Z => ((L) => (L.length ? `<div class="gp-namen">${L.map(z => `<p>${nr(z.nr)}<span>${esc(z.name)}</span></p>`).join('')}</div>` : ''))(Z.filter(z => z.nr)); // prettier-ignore
  function werkblaetter(D, E, o) {
    const { L, alle, ueber, je, m, raster } = E.werk,
      zeichen = [
        ['<path d="M.4 1.8H8.6" stroke="#23241f" stroke-width=".42" stroke-dasharray="3 .8 .6 .8"/>', 'Grenze'],
        [
          '<rect x=".5" y=".3" width="8" height="3" fill="url(#gp-haus)" stroke="#23241f" stroke-width=".3"/>',
          'von heute',
        ],
        E.Z.gehoelze.length ? ['<circle cx="4.5" cy="1.8" r="1.6" fill="#6f9447" fill-opacity=".16" stroke="#4c6b2c" stroke-width=".2"/><circle cx="4.5" cy="1.8" r=".34" fill="#2f4a17"/>', 'neues Gehölz, so breit wird es'] : null, // prettier-ignore
        D.baeume.length ? ['<circle cx="4.5" cy="1.8" r="1.6" fill="#8a8e83" fill-opacity=".08" stroke="#8a8e83" stroke-width=".18" stroke-dasharray="1 .6"/>', 'Baum von heute'] : null, // prettier-ignore
        abschied(D).length ? ['<path d="M3 .3l3 3m0 -3l-3 3" stroke="#8c2f16" stroke-width=".4"/>', 'kommt weg'] : null,
        (D.hoehen || []).length ? ['<path d="M.4 2.6Q3 .4 5 1.8T8.6 1.2" fill="none" stroke="#a9845a" stroke-width=".24"/>', `Höhenlinie${D.hoehenWas ? ', ' + esc(D.hoehenWas) : ''}`] : null, // prettier-ignore
      ].filter(Boolean),
      fuss = `<div class="gp-zl">${zeichen.map(([s, t]) => `<span><svg viewBox="0 0 9 3.6">${s}</svg>${t}</span>`).join('')}<span>Ein Feld ist ${raster.s} × ${raster.s} m</span></div>`,
      // the names of the numbers, of several sheets those that are on it, where there is room for them
      darauf = (z, B) =>
        z.L.some(d =>
          d.P ? d.P.some(p => auf(p, B)) || GBFORM.drin(d.P, (B.x0 + B.x1) / 2, (B.y0 + B.y1) / 2) : auf([d.x, d.y], B)
        ),
      dabei = T => {
        const Q = [...E.Z.dinge.filter(z => z.nr), ...E.Z.gehoelze].filter(z => alle.length < 2 || T.some(B => darauf(z, B))), // prettier-ignore
          frei = H - 13 - max(...T.map(B => ((B.y1 - B.y0) * 1000) / B.m)) - (je > 1 ? 5 : 0);
        return E.werk.liste || ceil(Q.length / 4) * 4.5 + 3 < frei ? namen(Q) : '';
      },
      // where the drawing goes on beyond this part's edge
      weiter = B => Object.fromEntries([['links', -1, 0], ['rechts', 1, 0], ['oben', 0, -1], ['unten', 0, 1]].map(([s, i, j]) => ((da) => [s, L.some(da) ? `weiter in Teil ${L.findIndex(da) + 1}` : alle.some(da) ? 'siehe Übersicht' : ''])(q => q.i === B.i + i && q.j === B.j + j))), // prettier-ignore
      zeichnung = B => P.werk(D, E.Z, B, { raster, id: L.indexOf(B), weiter: alle.length > 1 ? weiter(B) : null });
    let h = ueber ? blatt(D, o, 'Bauen und pflanzen', `<div class="gp-zeichnung">${P.werk(D, E.Z, ueber, { raster, id: 'u', teile: L })}</div>${fuss + dabei([ueber])}`, 'werk ', massstabKopf(ueber.m), `Übersicht, dazu ${L.length} ${L.length > 1 ? 'Teile' : 'Teil'} im Maßstab 1:${m}`) : ''; // prettier-ignore
    for (let i = 0; i < L.length; i += je) {
      const T = L.slice(i, i + je),
        bild =
          je > 1 ? T.map(B => `<div><h3>Teil ${L.indexOf(B) + 1}</h3>${zeichnung(B)}</div>`).join('') : zeichnung(T[0]);
      h += blatt(D, o, leer(D) ? 'Zum Einzeichnen' : 'Bauen und pflanzen', `<div class="gp-zeichnung${je > 1 ? ' paar' : ''}">${bild}</div>${E.werk.liste === 'neben' ? dabei(T) + fuss : fuss + dabei(T)}`, 'werk ' + (E.werk.liste === 'neben' ? 'neben' : ''), (alle.length > je ? `<div class="gp-teil">${P.teile(D, L, i, alle)}</div>` : '') + massstabKopf(m), alle.length > je ? (L.length > 1 ? `Teil ${i + 1} von ${L.length}` : 'Teil 1') : ''); // prettier-ignore
    }
    return h;
  }
  function ansichten(D, bilder, o) {
    const L = (bilder.blicke || []).filter(b => b.url);
    if (!L.length) return '';
    return blatt(D, o, 'So wird es aussehen', L.map((b, i) => `<figure class="${b.breit ? 'breit' : ''}"><img src="${b.url}" alt=""><figcaption>${esc(b.titel)}</figcaption></figure>`).join(''), 'blicke'); // prettier-ignore
  }
  // the property as it is today, for whoever is to build there (gg_papier_grund.js); without a packet nobody knows enough of it
  function grundblatt(D, o) {
    if (!D.grund) return '';
    const { m, html } = GGPAPIERGRUND.blatt(D),
      { titel, heute } = D.grund.worte;
    const B = blatt(D, o, titel, html, 'lage', massstabKopf(m), esc(heute));
    // (in English its words are English already: the page is to leave them alone)
    return D.grund.u ? B.replace('<div class="inhalt">', '<div class="inhalt" translate="no">') : B;
  }
  // ---------------- what is built and laid out ----------------
  // the fields a kind stands in, as one reads them: „B2, C2 (3), D4“
  const wo = (L, E, n = 12) => {
    const F = R.felder(L, E.werk.raster);
    return F.slice(0, n).map(f => (f.n > 1 ? `${f.feld}\u00a0(${f.n})` : f.feld)).join(', ') + (F.length > n ? ` und ${F.length - n} weitere` : ''); // prettier-ignore
  };
  const zurGrenze = (D, L) =>
    D.grenze.length < 3 ? '' : R.de(min(...L.map(Q => P.zurGrenze(Q, D.grenze).d)), 1) + '\u00a0m';
  function bauen(D, E) {
    const beete = new Set(R.stauden(D, E.Z).beete.map(b => b.nr)),
      Z = E.Z.dinge.filter(z => z.nr && !beete.has(z.nr));
    if (!Z.length) return '';
    const zeile = z => `<tr><td>${nr(z.nr)}</td><td><b>${esc(z.name)}</b></td><td>${R.masse(z)}</td><td>${wo(z.L.map(d => mitte(d.P)), E)}</td><td class="z">${/^(bau|klein|hecke|mauer)$/.test(z.art) ? zurGrenze(D, z.L.map(d => d.P)) : ''}</td></tr>`; // prettier-ignore
    return `<h2>Bauten, Wege und Flächen</h2><p>Die Nummern und Felder stehen auf der Zeichnung „Bauen und pflanzen“. Der Abstand zur Grenze ist der kleinste.</p>
<table class="mat">${spalten(8, 46, 0, 36, 18)}<thead><tr><th></th><th>Was</th><th>Maße</th><th>im Feld</th><th class="z">zur Grenze</th></tr></thead><tbody>${Z.map(zeile).join('')}</tbody></table>`; // prettier-ignore
  }
  // ---------------- plants ----------------
  const spanne = m => (m >= 1 ? R.de(m, 1).replace(/,0$/, '') + ' m' : round(m * 20) * 5 + ' cm');
  function gehoelze(D, E) {
    const Z = E.Z.gehoelze;
    if (!Z.length) return '';
    const holz = Z.filter(z => !z.kraut),
      kraut = Z.filter(z => z.kraut),
      z0 = holz.find(z => z.pflanz);
    return `<h2>${holz.length ? 'Bäume und Sträucher' : R.EINZELN}</h2><p>${E.Z.dinge.some(z => z.nr) ? '' : 'Die Nummern und Felder stehen auf der Zeichnung „Bauen und pflanzen“. '}${z0 && holz.every(z => !z.pflanz || String(z.pflanz) === String(z0.pflanz)) ? `Gepflanzt wird von ${MONAT[z0.pflanz[0] - 1]} bis ${MONAT[z0.pflanz[1] - 1]}, solange der Boden offen ist. ` : ''}Farbiger Balken: Blüte, gepunktete Linie: Ernte. Hoch und breit wird eine Pflanze erst mit den Jahren.</p>${tafel(D, E, holz.length ? holz : kraut)}${holz.length && kraut.length ? `<h3>${R.EINZELN}</h3>${tafel(D, E, kraut)}` : ''}`; // prettier-ignore
  }
  function tafel(D, E, Z) {
    return `<table class="pfl">${spalten(8, 0, 9, 15, 14, 58, 29, 15)}<thead><tr><th></th><th>Pflanze</th><th class="z">Stück</th><th class="z">wird hoch</th><th class="z">breit</th><th>${P.jahrKopf()}</th><th>im Feld</th><th class="z">zur Grenze</th></tr></thead><tbody>${Z.map(z => `<tr><td>${nr(z.nr)}</td><td><b>${esc(z.name)}</b>${z.latein ? ` <i class="lat">${esc(z.latein)}</i>` : ''}</td><td class="z">${z.n}</td><td class="z">${spanne(z.h)}</td><td class="z">${spanne(z.w)}</td><td>${P.jahr({ bl: z.bl && z.bl.monate ? P.monate(z.bl.monate) : [], farbe: z.bl && z.bl.farbe, ernte: z.ernte })}</td><td>${wo(z.L.map(g => [g.x, g.y]), E, 10)}</td><td class="z">${zurGrenze(D, z.L.map(g => [[g.x, g.y]]))}</td></tr>`).join('')}</tbody></table>`; // prettier-ignore
  }
  const MONAT = [
    'Januar',
    'Februar',
    'März',
    'April',
    'Mai',
    'Juni',
    'Juli',
    'August',
    'September',
    'Oktober',
    'November',
    'Dezember',
  ];
  function stauden(D, E) {
    const S = R.stauden(D, E.Z);
    if (!S.arten.length) return '';
    const n = S.arten.reduce((s, a) => s + a.n, 0);
    return `<h2>Stauden, Gräser und Kräuter</h2><p>${R.de(n, 0)} Pflanzen in ${S.arten.length} Arten, geordnet danach, wann sie blühen. Die letzte Spalte nennt die Beete.</p>
<table class="pfl">${spalten(0, 13, 15, 58, 32)}<thead><tr><th>Pflanze</th><th class="z">Stück</th><th class="z">Höhe</th><th>${P.jahrKopf()}</th><th>Beet</th></tr></thead><tbody>${S.arten.map(a => `<tr><td><b>${esc(a.name)}</b>${a.latein ? ` <i class="lat">${esc(a.latein)}</i>` : ''}</td><td class="z">${R.de(a.n, 0)}</td><td class="z">${a.h ? spanne(a.h) : ''}</td><td>${P.jahr({ bl: a.bl, farbe: a.farbe })}</td><td class="nrs">${a.in.map(nr).join('')}</td></tr>`).join('')}</tbody></table>
<h2>So wird jedes Beet bepflanzt</h2><p>Die Mischung gilt für alle Beete einer Sorte zusammen. Dahinter steht, wie viele Pflanzen davon in welches Feld der Zeichnung kommen; größere Beete bekommen von jeder Art entsprechend mehr.</p>
<table class="beete">${spalten(8, 38, 16, 12, 0)}<thead><tr><th></th><th>Beet</th><th class="z">Fläche</th><th class="z">je m²</th><th>Pflanzen</th></tr></thead><tbody>${S.beete.map(b => `<tr><td>${nr(b.nr)}</td><td><b>${esc(b.name)}</b>${b.n > 1 ? `<br><span class="leise">${b.n} Beete</span>` : ''}</td><td class="z">${R.knapp(b.m2)} m²</td><td class="z">${R.knapp(b.je)}</td><td>${b.arten.map(a => `${a.n}&nbsp;${esc(a.name)}`).join(', ')}${verteilt(b, E)}</td></tr>`).join('')}</tbody></table>`; // prettier-ignore
  }
  // how the plants of a mixture are spread: field by field
  function verteilt(b, E) {
    const F = R.felder(b.L.map(q => [...q.p, q.m2]), E.werk.raster),
      n = new Map(R.felder(b.L.map(q => [...q.p, q.n]), E.werk.raster).map(f => [f.feld, f.n])); // prettier-ignore
    return b.L.length < 2 ? '' : `<small>${F.map(f => `${f.feld}:\u00a0${n.get(f.feld)}\u00a0Stück auf\u00a0${R.knapp(f.n)}\u00a0m²`).join(', ')}</small>`; // prettier-ignore
  }
  // ---------------- material ----------------
  function material(D) {
    const M = R.bestellung(D);
    if (!M.gruppen.length) return '';
    const viel = z => (z.n ? GBEINKAUF.viel({ menge: z.n, einheit: z.einheit }).replace(/^\d{4,}/, n => R.de(+n, 0)) : ''), // prettier-ignore
      preis = z => (z.eur >= 0.5 ? R.grob(z.eur) : ''),
      unter = z => [z.liste ? `${z.arten} ${z.arten > 1 ? 'Arten' : 'Art'}, die Liste steht unter „${z.liste}“` : GBEINKAUF.wofuer(z.fuer), z.dazu, GBEINKAUF.schwer(z.kg || 0)].filter(Boolean).map(esc).join('; '), // prettier-ignore
      kant = L => `<table class="mat kant">${spalten(56, 0, 22, 20)}<thead><tr><th>Kantholz und Bretter</th><th>Stück und Länge</th><th class="z">insgesamt</th><th class="z">etwa</th></tr></thead><tbody>${L.map(z => `<tr><td><b>${esc(z.name)}</b><br><span class="leise">${unter(z)}</span></td><td>${z.laengen.slice(0, 7).map(([l, n]) => `${n}\u00a0×\u00a0${R.de(l, 2)}\u00a0m`).join(', ')}${z.laengen.length > 7 ? ` und ${z.laengen.length - 7} weitere Längen` : ''}</td><td class="z">${viel(z)}</td><td class="z">${preis(z)}</td></tr>`).join('')}</tbody></table>`; // prettier-ignore
    let h = `<h2 class="ort"><span>Material zum Bestellen</span><em>etwa ${R.grob(M.eur)}</em></h2><p>Für den ganzen Garten zusammengezählt und nach Händlern geordnet. Preise sind grobe Richtwerte 2026 ohne Arbeit; etwa ein Zehntel mehr nehmen.${M.fracht ? ' ' + esc(M.fracht) : ''}</p>`;
    for (const g of M.gruppen) {
      const H = g.zeilen.filter(z => z.laengen && z.laengen.length),
        L = g.zeilen.filter(z => !H.includes(z));
      h += `<h3 class="ort${g.zeilen.length ? '' : ' leer'}"><span>${esc(g.name)}<small>${esc(g.wo)}</small></span><em>${preis(g)}</em></h3>${H.length ? kant(H) : ''}`; // prettier-ignore
      if (L.length) h += `<ul class="kauf">${L.map(z => `<li><span><b>${esc(z.name)}</b><small>${unter(z)}</small></span><em>${esc(viel(z))}</em><em>${preis(z)}</em></li>`).join('')}</ul>`; // prettier-ignore
    }
    return h;
  }
  // ---------------- the idea, the timetable, the year (gg_papier_bau.js) ----------------
  function idee(D) {
    const I = D.idee;
    if (!I || !I.satz) return '';
    return `<h2>Die Idee</h2><p class="idee">${esc(I.satz)}</p>${I.warum && I.warum.length ? `<ul class="gruende">${I.warum.map(w => `<li><b>${esc(w.was)}</b>${w.m2 >= 1 ? ` <span class="leise">${R.knapp(w.m2)}\u00a0m²</span>` : ''}<small>${esc(w.satz)}</small></li>`).join('')}</ul>` : ''}`; // prettier-ignore
  }
  function ablauf(D, E) {
    const A = leer(D) ? null : BAU.plan(D, E.Z);
    if (!A) return '';
    const kauf = s => s.kauf.map(z => `${GBEINKAUF.viel(z).replace(/,0(?=\D)/, '')} ${esc(z.was)}`).join(', ');
    return `<h2>So entsteht der Garten</h2><p>${esc(A.satz)} Hellgrün sind die Monate, in denen der Schritt geht, dunkelgrün ist er dran. Stunden und Zeiten sind geschätzt.</p>
<table class="zeit">${spalten(8, 0, 60, 17, 18)}<thead><tr><th></th><th>Schritt</th><th>${BAU.kopf(A)}</th><th class="z">Arbeit</th><th class="z">etwa</th></tr></thead><tbody>${A.L.map((s, i) => `<tr><td><b class="sch">${i + 1}</b></td><td><b>${esc(s.name)}</b><small>${esc(s.text)}</small>${s.nrs.length ? `<span class="nrs">${s.nrs.map(nr).join('')}</span>` : ''}${s.kauf.length ? `<small class="leise">Vorher bestellen: ${kauf(s)}</small>` : ''}</td><td>${BAU.balken(A, s)}<small class="leise">${BAU.spanne(A, s)}</small></td><td class="z">${s.std >= 1 ? R.de(round(s.std), 0) + '\u00a0Std.' : ''}</td><td class="z">${s.eur ? R.grob(s.eur) : ''}</td></tr>`).join('')}</tbody></table>
<h3>Vor dem ersten Spatenstich</h3><ul class="gruende">${A.vorher.map(([a, b]) => `<li><b>${esc(a)}</b><small>${esc(b)}</small></li>`).join('')}</ul>`; // prettier-ignore
  }
  function pflege(D, E) {
    const L = leer(D) ? [] : BAU.pflege(D, E.Z);
    if (!L.length) return '';
    return `<h2>Das Jahr im Garten</h2><p>Was zu tun ist, wenn alles steht, in der Reihenfolge des Jahres.</p>
<table class="pfl jahr">${spalten(50, 58, 0)}<thead><tr><th>Arbeit</th><th>${P.jahrKopf()}</th><th></th></tr></thead><tbody>${L.map(q => `<tr><td><b>${esc(q.was)}</b></td><td>${P.jahr({ bl: q.m.flatMap(m => P.monate(m)), farbe: '#4f7a45' })}</td><td>${esc(q.wie)}</td></tr>`).join('')}</tbody></table>`; // prettier-ignore
  }
  // ---------------- years, hints, what has to be said ----------------
  function jahre(D, E) {
    const J = new Map(),
      fach = j => J.get(j) || J.set(j, { jahr: j, M: new Map(), eur: 0, std: 0 }).get(j);
    for (const z of E.Z.dinge) for (const d of z.L) ((F) => { F.eur += d.eur; F.std += d.std; const k = z.name; F.M.set(k, (F.M.get(k) || 0) + 1); })(fach(d.jahr)); // prettier-ignore
    for (const z of E.Z.gehoelze) for (const g of z.L) ((F) => { F.eur += g.eur; F.M.set(z.name, (F.M.get(z.name) || 0) + 1); })(fach(g.jahr)); // prettier-ignore
    for (const u of D.umbau || []) ((F) => { F.eur += u.eur; F.std += u.std; F.M.set(u.name, 1); })(fach(u.jahr)); // prettier-ignore
    if (J.size < 2) return '';
    return `<h2>Jahr für Jahr</h2><table class="mat">${spalten(16, 0, 26, 20)}<thead><tr><th>Jahr</th><th>Was dazukommt</th><th class="z">Arbeit</th><th class="z">etwa</th></tr></thead><tbody>${[...J.values()].sort((a, b) => a.jahr - b.jahr).map(F => `<tr><td><b>${F.jahr}</b></td><td>${esc(liste([...F.M].map(([k, n]) => (n > 1 ? n + ' × ' : '') + k)))}</td><td class="z">${F.std >= 1 ? round(F.std) + ' Std.' : ''}</td><td class="z">${R.grob(F.eur)}</td></tr>`).join('')}</tbody></table>`; // prettier-ignore
  }
  function wissen(D) {
    if (leer(D)) return '';
    const H = D.hinweise;
    let h = '<h2>Gut zu wissen</h2>';
    h += H.length
      ? `<ul class="hin">${H.map(w => `<li${w.lv === 'warn' ? ' class="warn"' : ''}><b>${esc(w.kopf)}</b>${w.wo.length ? ` <span class="leise">${esc(liste(w.wo.slice(0, 8)))}${w.wo.length > 8 ? ' …' : ''}</span>` : ''}${w.grund ? `<small>${esc(w.grund)}</small>` : ''}</li>`).join('')}</ul>` // prettier-ignore
      : '<p>Nichts einzuwenden: Grenzabstand, Nachbarbauten, Dach, Sonne, Feuerstätte und Pflanzabstände passen.</p>';
    h += recht(D);
    return h;
  }
  // ---------------- the document ----------------
  const SICHT = '<meta name="viewport" content="width=device-width,initial-scale=1">';
  const CSS = `@page{size:A4;margin:0}
*{box-sizing:border-box}html{background:#eceee8;-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{margin:0;padding:64px 0 40px;font:8.8pt/1.42 'IBM Plex Sans',system-ui,-apple-system,'Segoe UI',sans-serif;color:#23241f;font-variant-numeric:lining-nums tabular-nums}
h1,h2,h3{font-family:'Zen Kaku Gothic New','IBM Plex Sans',system-ui,sans-serif;font-weight:700;margin:0;letter-spacing:-.005em}
h1{font-size:30pt;line-height:1.08;text-wrap:balance}h2{font-size:17pt;line-height:1.15}h3{font-size:10.5pt;line-height:1.2}
p{margin:0}svg{display:block}.leise{color:#5f635a}
.blatt,.fluss{position:relative;width:210mm;margin:0 auto 8mm;background:#fff;box-shadow:0 1px 2px rgba(35,36,31,.12),0 10px 30px rgba(35,36,31,.1)}
.blatt{height:297mm;padding:12mm 12mm 0;overflow:hidden}.fluss{padding:12mm}
.blatt>header{display:flex;justify-content:space-between;align-items:flex-end;gap:5mm;height:16mm;padding-bottom:4.6mm}
.blatt>.inhalt{height:250mm}.blatt.folge>.inhalt{height:266mm}
.blatt>footer{position:absolute;left:12mm;right:12mm;bottom:7mm;display:flex;gap:7mm;padding-top:1.6mm;border-top:.25mm solid #23241f;font-size:7.4pt;color:#5f635a;white-space:nowrap}
.blatt>footer span:first-child{color:#23241f;font-weight:600}.blatt>footer .z{margin-left:auto;color:#23241f}
.titel{display:flex;flex-direction:column}.titel .gross{display:block;flex:1;width:210mm;min-height:110mm;margin:-12mm -12mm 0;object-fit:cover;background:#dfe3d8}.titel>.inhalt{flex:none;height:auto;padding:9mm 0 24mm}
.unterzeile{display:flex;justify-content:space-between;margin:2mm 0 6mm;font-size:11pt;color:#5f635a}
table{width:100%;border-collapse:collapse;table-layout:fixed}td,th{padding:1.1mm 2.4mm 1.1mm 0;text-align:left;vertical-align:top;font-weight:400;border-bottom:.18mm solid #dcdfd5}
td:last-child,th:last-child{padding-right:0}td.z,th.z{text-align:right;white-space:nowrap}thead th{color:#5f635a;font-size:7.8pt;vertical-align:bottom;border-bottom:.25mm solid #23241f}
b,th b{font-weight:600}tr{break-inside:avoid}.summe td,.summe th{font-weight:600;border-top:.25mm solid #23241f;border-bottom:0}
.was th{width:46mm;font-weight:600}.was .z{width:20mm}.was td,.was th{padding-top:1.35mm;padding-bottom:1.35mm}.was .summe td{font-weight:400}.was .summe .z{font-weight:600}
.gp-ms{display:flex;align-items:flex-end;gap:5mm;text-align:right}.gp-ms b{display:block;font-size:9pt}.gp-ms small{display:block;font-size:7.6pt;color:#5f635a;white-space:nowrap}
.gp-ms>svg{flex:none}.blatt>header h2{white-space:nowrap}.blatt>header small{display:block;margin-top:.6mm;font:400 9pt/1.2 'IBM Plex Sans',system-ui,sans-serif;color:#5f635a}.gp-teil{margin-right:auto}
.nr{display:inline-flex;align-items:center;justify-content:center;min-width:4.4mm;height:4.4mm;padding:0 .7mm;border:.22mm solid #23241f;border-radius:2.2mm;font:600 7pt/1 'IBM Plex Sans',system-ui,sans-serif;background:#fff}
.neben .inhalt{display:flex;gap:5mm}.neben .gp-leg{flex:1;min-width:0}.unter .gp-leg,.fluss .gp-leg{columns:3;column-gap:7mm;margin-top:5mm}
.gp-leg .gr{margin-bottom:3.4mm;break-inside:avoid}.gp-leg h3{margin-bottom:1mm;padding-bottom:.8mm;border-bottom:.25mm solid #23241f;break-after:avoid}.gp-leg p{display:flex;align-items:baseline;gap:1.6mm;padding:.35mm 0;font-size:8.4pt;line-height:1.3;break-inside:avoid}
.gp-leg p .nr{flex:none;align-self:flex-start}.gp-leg p span{flex:1;min-width:0;hyphens:auto;overflow-wrap:break-word}.gp-leg em{font-style:normal;color:#5f635a;white-space:nowrap}.gp-leg .dazu{color:#5f635a;padding-top:.8mm}
.gp-zeichnung{padding:2mm 0 0 4mm}.gp-zeichnung.paar{display:flex;gap:8mm}.paar h3{margin:0 0 3mm}.gp-namen{columns:4;column-gap:4mm;margin:3mm 0 0 4mm}.gp-namen p{display:flex;gap:1.5mm;align-items:baseline;padding:.2mm 0;font-size:7.9pt;line-height:1.25;break-inside:avoid}.gp-namen .nr{flex:none;transform:scale(.88);margin:-.2mm -.2mm}
.werk.neben .inhalt{flex-wrap:wrap;gap:0 5mm;align-content:flex-start}.werk.neben .gp-namen{flex:1;columns:1;margin:1mm 0 0}.werk.neben .gp-zl{flex-basis:100%}.gp-zeichnung svg{overflow:visible}.gp-zl{display:flex;flex-wrap:wrap;gap:1mm 6mm;margin:2.4mm 0 0 4mm;font-size:7.8pt;color:#5f635a}.gp-zl span{display:flex;align-items:center;gap:1.4mm}.gp-zl svg{width:9mm;height:3.6mm}
.gp-jahr{width:54mm;height:4.4mm}.pfl td{vertical-align:middle;padding-top:.65mm;padding-bottom:.65mm}.pfl th{padding-bottom:.4mm}.lat{color:#5f635a}.nrs{white-space:nowrap;overflow:hidden}.nrs .nr{margin-right:.8mm}
.fluss h2,.folge h2{margin:0 0 2mm}.fluss p,.folge .inhalt>p{max-width:150mm;margin-bottom:3mm;color:#3c3e37}.fluss table,.folge table{margin-bottom:9mm}.fluss h3,.folge h3{margin:0 0 1.2mm}.beete small{display:block;margin-top:.8mm;font-size:8pt;color:#5f635a}.fluss table.kant,.folge table.kant{margin-bottom:0}
.fluss h3.ort,.folge h3.ort{display:flex;align-items:baseline;gap:4mm;margin-bottom:0;padding-bottom:.9mm;border-bottom:.25mm solid #23241f}.ort span{flex:1}.ort small{margin-left:2.5mm;font:400 8pt/1.2 'IBM Plex Sans',system-ui,sans-serif;color:#5f635a}.ort em{font-style:normal}h2.ort{display:flex;justify-content:space-between;align-items:baseline}.fluss h3.leer,.folge h3.leer{margin-bottom:9mm}.mat td.z{padding-left:3mm}.kauf{list-style:none;margin:0 0 7mm;padding:0;columns:2;column-gap:8mm}.kauf li{display:flex;gap:2mm;padding:1mm 0;border-bottom:.18mm solid #dcdfd5;break-inside:avoid}.kauf span{flex:1;min-width:0}.kauf small{display:block;font-size:8pt;color:#5f635a}.kauf em{font-style:normal;text-align:right;white-space:nowrap;min-width:15mm}.hin{list-style:none;margin:0 0 5mm;padding:0;columns:2;column-gap:8mm}.hin li{break-inside:avoid;padding:1.8mm 0;border-bottom:.18mm solid #dcdfd5}.hin small{display:block;font-size:8.2pt;color:#5f635a;max-width:160mm}.hin .warn b{color:#8c2f16}
.fluss p.idee,.folge .inhalt>p.idee{max-width:150mm;margin-bottom:5mm;font-size:12.5pt;line-height:1.45;color:#23241f}.gruende{list-style:none;margin:0 0 9mm;padding:0;columns:2;column-gap:8mm}.gruende li{padding:1.4mm 0;border-bottom:.18mm solid #dcdfd5;break-inside:avoid}.gruende small{display:block;font-size:8.4pt;color:#3c3e37}
.zeit td{padding-top:1.5mm;padding-bottom:1.5mm}.zeit td>small{display:block;margin-top:.5mm;font-size:8.2pt;color:#3c3e37}.zeit td>small.leise{color:#5f635a}.zeit .nrs{display:block;white-space:normal;margin-top:1mm}.zeit .nrs .nr{margin:0 .8mm .6mm 0}.gp-zeit{display:block;width:58mm;height:4.4mm;overflow:visible}.sch{display:block;font:700 13pt/1 'Zen Kaku Gothic New','IBM Plex Sans',system-ui,sans-serif}.pfl.jahr td{padding-top:1.1mm;padding-bottom:1.1mm}
.recht{font-size:8pt;color:#5f635a!important}
.blicke .inhalt{display:grid;grid-template-columns:1fr 1fr;gap:5mm;align-content:start}.blicke figure{margin:0}.blicke figure.breit{grid-column:1/-1}.blicke img{display:block;width:100%;height:auto}figcaption{margin-top:1.4mm;font-size:8.4pt;color:#5f635a}
.gp-leiste{position:fixed;z-index:9;top:0;left:0;right:0;display:flex;align-items:center;gap:16px;height:48px;padding:0 20px;background:#fff;border-bottom:1px solid #cfd3c8;font:400 14px/1.3 'IBM Plex Sans',system-ui,sans-serif}
.gp-leiste>span{color:#5f635a}.gp-leiste button{margin-left:auto;height:34px;padding:0 16px;border:0;border-radius:4px;background:#23241f;color:#fff;font:600 14px 'IBM Plex Sans',system-ui,sans-serif;cursor:pointer}.gp-leiste a{margin-left:auto;color:inherit;font-weight:600;text-underline-offset:3px}.gp-leiste a+button{margin-left:0}.gp-leiste :is(a,button):focus-visible{outline:3px solid #8fa76a;outline-offset:2px}
.gp-zu,.gp-leiste .kurz{display:none}.gp-eins{position:absolute;z-index:1;top:8px;right:10mm;height:26px;padding:0 2mm;border:1px solid #cfd3c8;border-radius:4px;background:#fff;color:#5f635a;font:500 12px/1 'IBM Plex Sans',system-ui,sans-serif;cursor:pointer}.gp-eins:hover{border-color:#23241f;color:#23241f}.gp-eins:focus-visible{outline:3px solid #8fa76a;outline-offset:2px}@media (pointer:coarse){.gp-eins{top:3px;height:40px;padding:0 3mm;font-size:17px}}
@media screen{.blatt,.fluss{zoom:var(--gp-z,1)}}
@media screen and (max-width:700px){body{padding:74px 0 30px}.gp-leiste{gap:8px;height:60px;padding:0 10px}.gp-leiste :is(b,.gp-zahl,.lang){display:none}.gp-leiste .kurz{display:inline}.gp-leiste .gp-zu{display:block;margin:0 auto 0 0;background:none;color:#23241f;border:1px solid #cfd3c8}.gp-leiste :is(a,button){height:44px;font-size:15px;white-space:nowrap}.gp-leiste a{display:flex;align-items:center;margin:0 4px}.gp-leiste .gp-druck{margin-left:0}
.gp-eins.unter{position:static;display:block;height:44px;margin:-2px auto 24px;padding:0 16px;border-radius:8px;font-size:14px}}
@media print{html{background:#fff}body{padding:0}.gp-leiste,.gp-eins{display:none}.blatt{margin:0;box-shadow:none;break-after:page}.blatt:last-of-type{break-after:auto}body.eins .blatt:not(.allein){display:none}body.eins .blatt{break-after:auto}}`;
  function heft(D, E, bilder = {}, o = {}) {
    // staking out follows the timetable: a drawing with the pegs, then their lengths (gg_papier_absteck.js)
    const pflock = leer(D) ? '' : GGABSTECK.blaetter(D, E, (titel, inhalt, klasse, m, klein) => blatt(D, o, titel, inhalt, klasse, massstabKopf(m), klein)); // prettier-ignore
    const strip = L =>
      L.filter(Boolean)
        .map(h => `<section class="fluss">${h}</section>`)
        .join('');
    const vorn = [idee(D), ablauf(D, E)];
    const fluss = [
      pflock && GGABSTECK.masse(D, E, o.handy),
      bauen(D, E),
      gehoelze(D, E),
      stauden(D, E),
      material(D),
      jahre(D, E),
      pflege(D, E),
      wissen(D),
    ];
    return `<!doctype html><html lang="de" style="--gp-z:${o.zoom || 1}"><head><meta charset="utf-8">${SICHT}<title>${esc(D.name)} – Gartenplan</title>${o.schrift ? `<link rel="stylesheet" href="${esc(o.schrift)}">` : ''}<style>${CSS}${GGABSTECK.CSS}${D.grund ? GGPAPIERGRUND.CSS : ''}</style></head><body>${P.muster()}
<div class="gp-leiste"><button type="button" class="gp-zu">Zurück</button><b>${esc(D.name)}</b><span class="gp-zahl"></span>${pflock && o.handy ? `<a class="gp-handy" href="${esc(o.handy.link)}" target="_blank" rel="noopener">Pflöcke abhaken</a>` : ''}<button type="button" class="gp-druck"><span class="lang">Drucken / als PDF sichern</span><span class="kurz">Drucken, PDF</span></button></div>
${titelblatt(D, E, bilder, o)}${planblatt(D, E, bilder, o)}${ansichten(D, bilder, o)}${grundblatt(D, o)}${werkblaetter(D, E, o)}${strip(vorn)}${pflock}${strip(fluss)}
<template class="gp-folge"><section class="blatt folge"><div class="inhalt"></div>${FUSS(D, o)}</section></template></body></html>`; // prettier-ignore
  }
  // what stands in the window while the pictures are taken
  const warten = (o = {}) => `<!doctype html><html lang="de"><head><meta charset="utf-8">${SICHT}<title>Gartenplan</title>${o.schrift ? `<link rel="stylesheet" href="${esc(o.schrift)}">` : ''}<style>html{background:#eceee8}body{margin:0;min-height:100vh;display:grid;place-content:center;font:16px/1.5 'IBM Plex Sans',system-ui,sans-serif;color:#23241f}h1{margin:0 0 6px;font:700 28px/1.2 'Zen Kaku Gothic New','IBM Plex Sans',system-ui,sans-serif}p{margin:0;color:#5f635a}main{padding:0 24px}.gp-balken{width:min(320px,100%);height:4px;margin:22px 0 10px;background:#cfd3c8;border-radius:2px;overflow:hidden}.gp-balken i{display:block;width:0;height:100%;background:#23241f}</style></head><body><main><h1>Dein Gartenplan entsteht</h1><p>Der Garten wird von oben und von den schönsten Plätzen aus aufgenommen.</p><div class="gp-balken"><i></i></div><p class="gp-weit">Der Garten wird gelesen</p></main></body></html>`; // prettier-ignore
  // ---------------- a phone ----------------
  // (2.1.2027) There a sheet was as wide as the page, 980 points, and the page a third as large as it should be: nobody could read it, and its button was thirteen points high. Now a sheet is as
  // wide as the screen, two fingers bring it nearer, and on paper it is A4 as before. breit: the window's width in points → how large a sheet stands there
  const zoom = breit => (breit > 0 && breit < 700 ? Math.round(((breit - 16) / ((210 * 96) / 25.4)) * 1000) / 1000 : 1);
  function passend(w) {
    w.document.documentElement.style.setProperty('--gp-z', zoom(w.innerWidth));
  }
  // ---------------- cutting the strips into sheets ----------------
  // (measured at their real size; nobody sees that, it is done in one go)
  function umbruch(doc) {
    const E = doc.documentElement,
      z = E.style.getPropertyValue('--gp-z');
    E.style.setProperty('--gp-z', 1);
    try {
      return schneide(doc);
    } finally {
      E.style.setProperty('--gp-z', z || 1);
    }
  }
  function schneide(doc) {
    GGPAPIERGRUND.passe(doc);
    const muster = doc.querySelector('.gp-folge').content.firstElementChild;
    let ziel = null;
    const neu = vor => {
        const b = doc.importNode(muster, true);
        vor.parentNode.insertBefore(b, vor);
        return (ziel = b.querySelector('.inhalt'));
      },
      voll = () => ziel.scrollHeight > ziel.clientHeight + 1,
      // how much room is left, as a share of the sheet
      frei = () =>
        1 -
        (ziel.lastElementChild
          ? (ziel.lastElementChild.getBoundingClientRect().bottom - ziel.getBoundingClientRect().top) /
            ziel.clientHeight
          : 0);
    const strips = [...doc.querySelectorAll('.fluss')];
    const folgt = strips.map((s, i) => i > 0 && strips[i - 1].nextElementSibling === s);
    strips.forEach((s, i) => {
      // a strip goes on where the one before it ended, unless little is left there and it does not fit into that
      const an = folgt[i] && ziel && (frei() > 0.3 || s.offsetHeight - 2 * parseFloat(doc.defaultView.getComputedStyle(s).paddingTop) < (frei() - 0.02) * ziel.clientHeight); // prettier-ignore
      if (!an) neu(s);
      for (const k of [...s.children]) {
        ziel.appendChild(k);
        if (!voll()) continue;
        const zeilen = k.tagName === 'TABLE' ? k.tBodies[0] : k.tagName === 'UL' ? k : null;
        if (!zeilen || zeilen.children.length < 2) {
          // (a heading stays with what follows it)
          const mit = [k];
          while (ziel.children.length > mit.length + 1 && /^H[23]$|^P$/.test(ziel.children[ziel.children.length - mit.length - 1].tagName)) mit.unshift(ziel.children[ziel.children.length - mit.length - 1]); // prettier-ignore
          neu(s);
          mit.forEach(e => ziel.appendChild(e));
          continue;
        }
        teile(s, k);
      }
      s.remove();
    });
    // a table (or list) row by row, its head again on every sheet
    function teile(s, t) {
      const kopie = () => {
          const c = t.cloneNode(false);
          for (const q of t.children) if (/^(COLGROUP|THEAD)$/.test(q.tagName)) c.appendChild(q.cloneNode(true));
          if (t.tagName === 'TABLE') c.appendChild(doc.createElement('tbody'));
          return c;
        },
        korb = c => (c.tagName === 'TABLE' ? c.tBodies[0] : c),
        Z = [...korb(t).children],
        davor = [];
      let c = kopie();
      t.replaceWith(c);
      Z.forEach((z, i) => {
        korb(c).appendChild(z);
        if (!voll()) return;
        z.remove();
        // fewer than three rows below a heading: the whole piece begins on the next sheet
        if (korb(c).children.length < 3 && i < 3) {
          let v = c.previousElementSibling;
          while (v && /^H[23]$|^P$/.test(v.tagName)) {
            davor.unshift(v);
            v = v.previousElementSibling;
          }
          const da = [...korb(c).children];
          c.remove();
          neu(s);
          davor.splice(0).forEach(e => ziel.appendChild(e));
          c = kopie();
          ziel.appendChild(c);
          da.forEach(e => korb(c).appendChild(e));
        } else {
          // (the last row does not stand alone on a sheet)
          const mit = i === Z.length - 1 && korb(c).children.length > 3 ? korb(c).lastElementChild : null;
          neu(s);
          c = kopie();
          ziel.appendChild(c);
          if (mit) korb(c).appendChild(mit);
        }
        korb(c).appendChild(z);
      });
    }
    const B = [...doc.querySelectorAll('.blatt')];
    B.forEach((b, i) => (b.querySelector('footer .z').textContent = `${i + 1} von ${B.length}`));
    const z = doc.querySelector('.gp-zahl');
    if (z) z.textContent = `${B.length} Blätter A4`;
    return B.length;
  }
  // One sheet alone is for the pocket of whoever goes into the garden. The others come back with the first sign of somebody at the window, not at the end of the print: a phone
  // sets the pages anew while its print window is open, after it has said that it is done.
  function drucker(w) {
    const d = w.document,
      alle = () => {
        d.body.classList.remove('eins');
        for (const b of d.querySelectorAll('.allein')) b.classList.remove('allein');
      };
    d.querySelector('.gp-druck').addEventListener('click', () => (alle(), w.print()));
    d.querySelector('.gp-zu').addEventListener('click', () => w.close());
    w.addEventListener('resize', () => passend(w));
    const schmal = zoom(w.innerWidth) < 1;
    for (const b of d.querySelectorAll('.blatt')) {
      const k = d.createElement('button');
      k.type = 'button';
      k.className = 'gp-eins';
      k.textContent = 'Nur dieses Blatt drucken';
      k.addEventListener('click', () => {
        alle();
        b.classList.add('allein');
        d.body.classList.add('eins');
        w.print();
      });
      // (on a phone below the sheet: on it a finger would not find it)
      if (schmal) {
        k.classList.add('unter');
        b.after(k);
      } else b.appendChild(k);
    }
    for (const e of ['pointermove', 'pointerdown', 'keydown', 'wheel']) d.addEventListener(e, alle, { passive: true });
  }

  return { entwurf, heft, warten, umbruch, drucker, kurz, masstext, zoom, W, H };
})();
window.GGPAPIERBLATT = GGPAPIERBLATT;
