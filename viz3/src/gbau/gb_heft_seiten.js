// ===================== echt-bauen heft: the building booklet as pages (GBHEFTSEITEN, pure) =====================
// A4 upright, every page a box of its own, printed one to one: the layout is worked out here with the widths of the letters of Arial, so that
// no step is torn over two pages, nothing runs out of a page and the browser has nothing left to decide. Text never under 10 pt; readable
// without colour.
//   const H = GBHEFTSEITEN.plane(B, W, o)    o: { datum, ort, entwurf } → { seiten: [html], bilder: [{ key, art, nr, mm }], P, SP, … }
//   H.bild(auftrag, png)                      draws one picture (one after the other, with a breath between them) → SVG
//   GBHEFTSEITEN.html(H, bilder: Map(key → SVG), o)   the whole document
import { GBHEFT } from './gb_heft.js';
import { GBHEFTBILD } from './gb_heft_bild.js';
import { GBHEFTSZENE } from './gb_heft_szene.js';
import { GBTRUPP } from './gb_trupp.js'; // natur-trupp
export const GBHEFTSEITEN = (() => {
  const { de, cm, eur, massText, dauer, wartet } = GBHEFT;
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  // ---------------------------------------------------------------- how wide a text runs ----------------------------------------------------------------
  // the advance widths of Arial (Liberation Sans and Helvetica have the same), thousandths of the size
  const BR = {};
  for (const [w, z] of [
    [191, "'"],
    [222, 'ijl'],
    [260, '|'],
    [278, ' !,./:;I[\\]ft'],
    [333, '-()`r„“”·²³'],
    [355, '"'],
    [389, '*'],
    [400, '°'],
    [500, 'Jckvxyz'],
    [556, '#$0123456789?L_abdeghnopquäöü–€'],
    [584, '+<=>~×≈'],
    [611, 'FTZß'],
    [667, '&ABEKPSVXYÄ'],
    [722, 'CDHNRUwÜ'],
    [778, 'GOQÖ'],
    [833, 'Mm½¼¾'],
    [889, '%'],
    [944, 'W'],
    [1000, '…—→'],
  ])
    for (const c of z) BR[c] = w;
  const PT = 0.352778,
    breite = (t, pt, fett) => {
      let s = 0;
      for (const c of String(t)) s += BR[c] || 600;
      return (s / 1000) * pt * PT * (fett ? 1.075 : 1) * 1.012;
    };
  // lines a text needs in a column of `mm` millimetres (words go to the next line whole)
  function zeilen(t, mm, pt, fett, vorne = 0) {
    let n = 1,
      x = vorne;
    const leer = breite(' ', pt, fett);
    for (const w of String(t).split(/\s+/)) {
      if (!w) continue;
      const b = breite(w, pt, fett);
      if (x > 0 && x + leer + b > mm) {
        n++;
        x = b;
      } else x += (x > 0 ? leer : 0) + b;
    }
    return n;
  }
  // ---------------------------------------------------------------- measures of the page ----------------------------------------------------------------
  const BREIT = 180, // what is printed on: 210 less 17 (to punch) and 13
    HOCH = 262, // between head and foot
    LH = 5, // line of the running text, 10.5 pt
    LK = 4.7, // … of lists, 10 pt
    SCHRITT = 129.5; // half a page
  const IC = {
    person:
      '<svg class="ic" viewBox="0 0 12 20"><circle cx="6" cy="4" r="3.1"/><path d="M1.2 20v-7.2A4.2 4.2 0 0 1 5.400 8.600h1.200a4.200 4.200 0 0 1 4.200 4.200V20z"/></svg>',
    uhr: '<svg class="ic li" viewBox="0 0 20 20"><circle cx="10" cy="10" r="8.200"/><path d="M10 5v5.400l3.600 2.200"/></svg>',
    warten:
      '<svg class="ic li" viewBox="0 0 20 20"><path d="M4.500 2h11M4.500 18h11M6 2c0 4.500 4 5.500 4 8s-4 3.500-4 8M14 2c0 4.500-4 5.500-4 8s4 3.500 4 8"/></svg>',
    ja: '<svg class="ic li dick" viewBox="0 0 20 20"><path d="M3 10.500 8 16 17.500 4"/></svg>',
    nein: '<svg class="ic li dick" viewBox="0 0 20 20"><path d="M4 4 16 16M16 4 4 16"/></svg>',
    warnung: '<svg class="ic li" viewBox="0 0 20 20"><path d="M10 2.200 19 18H1zM10 7.500v5.200M10 15v.600"/></svg>',
    akku: '<svg class="ic li" viewBox="0 0 24 20"><path d="M2 5.500h17v9H2zM19 8.500h3v3h-3M10.500 7 8 10.500h5L10.500 14"/></svg>',
  };
  const nrBlase = p => `<b class="pn${p.hilf ? ' h' : ''}">${esc(p.nr)}</b>`;
  // ---------------------------------------------------------------- blocks that flow over pages ----------------------------------------------------------------
  // a table as rows that may stand on different pages, its head repeated: sp: [{ w: mm, t, r: right, f: bold }]
  function tabelle(id, sp, reihen, o = {}) {
    const g = `grid-template-columns:${sp.map(s => s.w + 'mm').join(' ')}`,
      pt = o.pt || 10,
      kopf = {
        h: LK + 2.6,
        html: `<div class="z kopf" style="${g}">${sp.map(s => `<span${s.r ? ' class="r"' : ''}>${esc(s.t || '')}</span>`).join('')}</div>`,
      };
    const L = [Object.assign({ tab: id, mit: true }, kopf)];
    reihen.forEach((r, i) => {
      let n = 1;
      const z = r.zellen.map((c, j) => {
        const s = sp[j],
          t = c == null ? '' : typeof c === 'object' ? c.t || '' : String(c),
          k = typeof c === 'object' && c ? c : null;
        n = Math.max(n, k && k.n ? k.n : zeilen(t, s.w - 2.2 - ((k && k.ein) || 0), pt, s.f || (k && k.f)));
        return `<span class="${s.r ? 'r' : ''}${s.f || (k && k.f) ? ' f' : ''}">${k && k.h != null ? k.h : esc(t)}</span>`;
      });
      L.push({
        tab: id,
        wdh: kopf,
        h: Math.max(n * LK + 2.2, r.min || 0),
        html: `<div class="z${r.k ? ' ' + r.k : ''}" style="${g}${r.min ? `;min-height:${r.min}mm` : ''}">${z.join('')}</div>`,
        mit: !!r.mit || (reihen.length > 2 && i === 0),
      });
    });
    return L;
  }
  const abs = (t, o = {}) => ({
    h: zeilen(t, o.w || BREIT, 10.5) * LH + (o.nach == null ? 2 : o.nach),
    html: `<p style="margin-bottom:${o.nach == null ? 2 : o.nach}mm">${o.html || esc(t)}</p>`,
  });
  const titel2 = (t, neben = '', eng = false) => ({
    h: eng ? 9.5 : 11.5,
    mit: true,
    html: `<h3 class="ab${eng ? ' eng' : ''}"><span>${esc(t)}</span>${neben ? `<small>${esc(neben)}</small>` : ''}</h3>`,
  });
  const linien = h => `<div class="linien">${'<i></i>'.repeat(Math.floor(h / 9))}</div>`;
  const luft = h => ({ h, html: `<div style="height:${h}mm"></div>`, luft: true });
  // blocks → pages: [{ html, anker: [sections that begin here], von: the one that goes on }]; a heading never stays alone at the foot
  function fluss(B, hoch, weiter = null, hk = 0) {
    const S = [];
    let cur = null,
      y = 0,
      tab = null,
      ab = null;
    const neu = () => {
      cur = { html: '', anker: [], von: null };
      S.push(cur);
      y = 0;
      tab = null;
    };
    neu();
    for (let i = 0; i < B.length; i++) {
      const b = B[i];
      // together with what must follow
      let h = b.h;
      for (let j = i; B[j] && B[j].mit && B[j + 1]; j++) h += B[j + 1].h;
      if (y + h > hoch && y > 0) neu();
      // a group that fits on a page stays whole, if the page it leaves is at least half full
      else if (b.gh && y + b.gh > hoch && b.gh <= hoch - hk && y > hoch * 0.42) neu();
      if (b.luft && y === 0) continue;
      if (y === 0 && !b.anker && ab && weiter) {
        cur.html += weiter(ab);
        cur.von = ab;
        y += hk;
      }
      if (b.anker) {
        ab = b.anker;
        cur.anker.push(ab);
      }
      if (b.wdh && tab !== b.tab) {
        cur.html += b.wdh.html;
        y += b.wdh.h;
      }
      tab = b.tab || null;
      cur.html += b.html;
      y += b.h;
      cur.voll = y;
    }
    return S;
  }
  // ---------------------------------------------------------------- one step ----------------------------------------------------------------
  // the texts beside the picture: [class, icon, lead-in, text]
  const absaetze = s =>
    [
      ['was', '', '', s.was],
      // natur-trupp: where this crew lacks hands, or somebody would be in the way
      ['trupp', IC.person, (s.trupp || {}).kopf, (s.trupp || {}).text],
      ['ja', IC.ja, 'So stimmt es:', s.achten],
      ['nein', IC.nein, 'Typischer Fehler:', s.fehler],
      ['achtung', IC.warnung, 'Sicherheit:', s.sicher],
    ].filter(a => a[3]);
  const textHoehe = (s, w) =>
    absaetze(s).reduce((h, a) => h + zeilen(a[2] + ' ' + a[3], a[1] ? w - 7 : w, 10.5) * LH + 2.6, 0) +
    (s.sicher ? 2.4 : 0);
  function teileVon(P, s) {
    const M = new Map();
    for (const id of s.setzt || []) {
      const p = P.von.get(id);
      if (p) M.set(p, (M.get(p) || 0) + 1);
    }
    return [...M].map(([p, n]) => ({ p, n }));
  }
  const teilText = e => {
    const m = massText(e.p, true);
    return `${e.p.satz ? '' : e.n + ' × '}${e.p.name}${m ? ', ' + m : ''}${e.p.kg >= 25 && e.p.lager !== 'schuett' && !e.p.hilf ? `, ${de(e.p.kg, 0)} kg` : ''}`;
  };
  function teileListe(T, w) {
    // in one column or in two, whichever is lower
    const ein = T.reduce((q, e) => q + zeilen(teilText(e), w - 11.5, 10) * LK + 1.7, 0);
    if (w < 78 || T.length < 2) return { h: ein, zwei: false, k: T.length };
    const n = T.map(e => zeilen(teilText(e), (w - 4) / 2 - 11.5, 10)),
      k = Math.ceil(T.length / 2);
    let h = 0;
    for (let i = 0; i < k; i++) h += Math.max(n[i], n[i + k] || 0) * LK + 1.7;
    return h < ein - 0.5 ? { h, zwei: true, k } : { h: ein, zwei: false, k: T.length };
  }
  function schrittBlock(s, P, bilder) {
    const T = teileVon(P, s),
      wz = (s.werkzeug || []).join(', '),
      mt = (s.material || []).join(', '),
      weg = (s.nimmt || []).length
        ? [...new Set(s.nimmt.map(id => P.von.get(id)).filter(Boolean))].map(p => `${p.name} (${p.nr})`).join(', ')
        : '',
      FB = BREIT - 27, // the foot's lines, beside „fertig“
      fuss = [
        ['Werkzeug', wz],
        ['Material', mt],
        ['Wegräumen', weg],
      ].filter(e => e[1]),
      fz = fuss.reduce((n, e) => n + zeilen(e[0] + ': ' + e[1], FB, 10), 0),
      fh = Math.max(9, fz * LK + 2.6),
      kopf = 14.5;
    const baue = (hoch, wahl, tief) => {
      const mitte = hoch - kopf - fh - 1.5;
      for (const wr of wahl) {
        const wl = BREIT - wr - 5,
          tl = teileListe(T, wl),
          th = textHoehe(s, wr);
        if (th > mitte) continue;
        const bh = mitte - (T.length ? tl.h + 2.5 : 0);
        if (bh < tief) continue;
        return { hoch, mitte, wl, wr, tl, bh: Math.min(bh, 118) };
      }
      return null;
    };
    let L = baue(SCHRITT, [64, 70, 76, 82, 88, 94], 62) || baue(SCHRITT, [70, 76, 82, 88, 94, 100], 50),
      ganz = false;
    if (!L) {
      // much to say or many parts: a page of its own – picture on top, the texts below in two columns
      ganz = true;
      const sw = (BREIT - 6) / 2,
        A = absaetze(s),
        tl = teileListe(T, BREIT),
        th = Math.max(
          textHoehe({ was: s.was, achten: '', fehler: '', sicher: '' }, sw),
          textHoehe({ ...s, was: '' }, sw)
        );
      L = { hoch: HOCH, wl: BREIT, sw, tl, A, bh: Math.min(150, HOCH - kopf - fh - th - tl.h - 9), th };
    }
    const key = 's' + s.nr,
      w = L.wl,
      h = Math.max(50, L.bh);
    bilder.push({ key, art: 'schritt', nr: s.nr, mm: [w, h], titel: s.titel });
    const teile = T.length
        ? `<ul class="teile${L.tl.zwei ? ' zwei' : ''}"${L.tl.zwei ? ` style="grid-template-rows:repeat(${L.tl.k},auto)"` : ''}>${T.map(e => `<li>${nrBlase(e.p)}<span>${esc(teilText(e))}</span></li>`).join('')}</ul>`
        : '',
      text = A =>
        A.map(
          a =>
            `<p class="${a[0]}">${a[1]}${a[1] ? '<span>' : ''}${a[2] ? `<b>${a[2]}</b> ` : ''}${esc(a[3])}${a[1] ? '</span>' : ''}</p>`
        ).join(''),
      leute = Math.max(1, Math.min(6, (s.trupp && s.trupp.n) || s.leute || 1)); // natur-trupp: as many as work at it
    const html =
      `<article class="schritt" id="schritt-${s.nr}" style="height:${L.hoch}mm">` +
      `<header><b class="gross">${s.nr}</b><div class="t"><small>${esc(s.phase)}</small><h2>${esc(s.titel)}</h2></div><div class="meta"><span class="leute" aria-label="${leute} Personen">${IC.person.repeat(leute)}</span><span>${IC.uhr}${dauer(s.minuten || 30)}</span>${s.warten ? `<span class="wt">${IC.warten}danach ${wartet(s.warten)} warten</span>` : ''}</div></header>` +
      (ganz
        ? `<div class="bk" style="height:${h}mm">{{B:${key}}}</div>${teile}<div class="spalten" style="grid-template-columns:${L.sw}mm ${L.sw}mm"><div class="tx">${text(absaetze(s).slice(0, 1))}</div><div class="tx">${text(absaetze(s).slice(1))}</div></div>`
        : `<div class="mitte" style="height:${L.mitte}mm;grid-template-columns:${L.wl}mm ${L.wr}mm"><div><div class="bk" style="height:${h}mm">{{B:${key}}}</div>${teile}</div><div class="tx">${text(absaetze(s))}</div></div>`) +
      `<footer style="height:${fh}mm"><div>${fuss.map(e => `<p><b>${e[0]}:</b> ${esc(e[1])}</p>`).join('')}</div><span class="haken"><i></i>fertig</span></footer></article>`;
    return { html, ganz, nr: s.nr, phase: s.phase };
  }
  // ---------------------------------------------------------------- the saw plan as bars ----------------------------------------------------------------
  function balkenBild(g, b, max) {
    const X = 17,
      BW = BREIT - X - 1,
      k = BW / max,
      h = 10.4,
      s2 = 1.5;
    let s = '',
      x = X;
    const f = v => v.toFixed(2);
    s += `<rect x="0.3" y="3" width="4.6" height="4.6" fill="none" stroke="#141414" stroke-width=".35"/><text x="6.6" y="4.9" class="bl f">${b.mal > 1 ? b.mal + ' ×' : ''}</text><text x="6.6" y="${b.mal > 1 ? 9.7 : 7.2}" class="bl">${de(b.L / 1000)} m</text>`;
    // the bar itself: what is left stays hatched
    s += `<rect x="${f(X)}" y=".4" width="${f(b.L * k)}" height="${h - 0.8}" fill="url(#rest)" stroke="#141414" stroke-width=".3"/>`;
    x += GBHEFT.ANSCHNITT * k;
    for (const e of b.stuecke) {
      const w = e.l * k,
        [a0, a1] = e.h.enden || [0, 0],
        l0 = a0 < 0 ? s2 : 0,
        l1 = a0 > 0 ? s2 : 0,
        r0 = a1 < 0 ? s2 : 0,
        r1 = a1 > 0 ? s2 : 0;
      s += `<path d="M${f(x + l1)} .4L${f(x + w - r0)} .4L${f(x + w - r1)} ${h - 0.4}L${f(x + l0)} ${h - 0.4}Z" fill="${g.brett ? '#fbf3e4' : '#f7e7cc'}" stroke="#141414" stroke-width=".4"/>`;
      const m = x + w / 2,
        t = cm(e.l);
      const nr = String(e.pos.nr),
        nb = nr.length > 2 ? 8 : nr.length > 1 ? 6.2 : 5;
      if (w >= Math.max(9, nb + 1))
        s += `<rect x="${f(m - nb / 2)}" y=".9" width="${nb}" height="4.5" rx="2.25" fill="#fff" stroke="#141414" stroke-width=".3"/><text x="${f(m)}" y="4.4" class="bl m f">${esc(nr)}</text><text x="${f(m)}" y="9" class="bl m">${t}</text>`;
      else if (w >= breite(nr, 10, true) + 0.6) s += `<text x="${f(m)}" y="6.5" class="bl m f">${esc(nr)}</text>`;
      x += w + GBHEFT.BLATT * k;
    }
    const rw = b.rest * k;
    if (rw > 19)
      s += `<rect x="${f(X + b.L * k - rw / 2 - 9)}" y="2.600" width="18" height="5.300" fill="#fff"/><text x="${f(X + b.L * k - rw / 2)}" y="6.500" class="bl m">Rest ${de(b.rest / 10, 0)}</text>`;
    return `<svg class="bar" viewBox="0 0 ${BREIT} ${h}" style="height:${h}mm" role="img" aria-label="${esc(b.mal + ' mal ' + de(b.L / 1000) + ' m: ' + b.stuecke.map(e => e.pos.nr + ' ' + cm(e.l)).join(', '))}">${s}</svg>`;
  }
  const grad = v => de(Math.abs(v), 1) + '°';
  function endenText(M) {
    const [a, b] = M.enden || [0, 0];
    if (!a && !b) return '';
    if (a && b)
      return Math.abs(Math.abs(a) - Math.abs(b)) < 0.4
        ? `beide Enden ${grad(a)} schräg${Math.sign(a) === Math.sign(b) ? ', gleichlaufend' : ', gegeneinander'}`
        : `${grad(a)} und ${grad(b)} schräg`;
    return `ein Ende ${grad(a || b)} schräg, kurze Kante ${cm(M.kurz)}`;
  }
  const schritteText = L => {
    // 11, 12, 13 → „11–13“
    const A = [];
    for (const n of L) {
      const e = A[A.length - 1];
      if (e && n === e[1] + 1) e[1] = n;
      else A.push([n, n]);
    }
    return A.map(([a, b]) => (a === b ? a : b === a + 1 ? a + ', ' + b : a + '–' + b)).join(', ');
  };
  function zuschnitt(P, SP) {
    const B = [
      abs(
        `Jedes Stück hat eine Nummer. Dieselbe Nummer steht im Bild und im Schritt, in dem es gebraucht wird. Schreibt sie nach dem Sägen mit Bleistift auf das Holz. Alle Längen in Zentimetern, gemessen an der längsten Kante. Bei gleichen Stücken das erste genau sägen und als Schablone für die anderen nehmen.`
      ),
      abs(
        `So geht es: Das Ende gerade sägen, dabei fällt rund ein Zentimeter weg. Die Länge vom frischen Schnitt aus messen, sägen, wieder vom frischen Schnitt aus messen. Jeder Schnitt kostet ${GBHEFT.BLATT} mm, das ist eingerechnet. ${SP.staebe} Hölzer von 4, 5 und 6 m reichen für alle ${SP.n} Stücke, zusammen ${de(SP.kauf / 1000, 0)} m. Schraffiert ist, was übrig bleibt: ${de((SP.rest / SP.kauf) * 100, 0)} %.`,
        { nach: 4 }
      ),
    ];
    const max = Math.max(6000, ...SP.gruppen.flatMap(g => g.staebe.map(b => b.L)));
    SP.gruppen.forEach((g, i) => {
      const L = [titel2(g.name, `${g.n} Stück aus ${GBHEFT.stangen(g.zahl)}`, true)],
        // number, how many, what, how long; slanted ends on a second line
        E = g.reihen.map(({ pos, h, n }) => {
          const t = `${n} × ${pos.name}, ${cm(h.l)}`,
            e = [endenText(h), h.schmal ? `der Länge nach auf ${de(h.schmal)} cm Breite` : '']
              .filter(Boolean)
              .join(', '), // v25-praxis
            st = schritteText(pos.schritte);
          return {
            html: `${nrBlase(pos)}<span>${n} × ${esc(pos.name)}, <b>${cm(h.l)}</b>${e ? `<br><small>${esc(e)}</small>` : ''}</span><span class="r lei">${esc(st)}</span>`,
            n: Math.max(zeilen(t, 58, 10, true) + (e ? zeilen(e, 58, 10) : 0), zeilen(st, 16, 10)),
          };
        }),
        zwei = Math.ceil(E.length / 2);
      for (let k = 0; k < zwei; k++) {
        const q = [E[k], E[k + zwei]],
          h = Math.max(...q.filter(Boolean).map(e => e.n)) * LK + 1.8;
        L.push({
          h,
          mit: k < 2,
          html: `<div class="zu" style="height:${h}mm">${q.map(e => (e ? `<p>${e.html}</p>` : '')).join('')}</div>`,
        });
      }
      L.push(luft(1.6));
      for (const b of GBHEFT.gleiche(g.staebe))
        L.push({ h: 11.4, html: `<div style="height:11.4mm">${balkenBild(g, b, max)}</div>` });
      if (g.staebe.some(b => b.sonder))
        L.push(
          abs('Überlänge: beim Sägewerk bestellen oder über einem Auflager stoßen und vorher einen Zimmermann fragen.')
        );
      if (i) B.push(luft(3));
      L[0].gh = L.reduce((q, e) => q + e.h, 0);
      B.push(...L);
    });
    return B;
  }
  // everything that is not sawn from timber
  function teileSeiten(P) {
    const NAME = {
        platten: 'Platten',
        glas: 'Fenster, Türen, Glas',
        blech: 'Blech und Rinnen',
        stein: 'Steine und Platten',
        schuett: 'Beton, Kies, Schotter',
        klein: 'Kleines und Einrichtung',
        holz: 'Holz',
        bretter: 'Bretter',
      },
      R = ['schuett', 'stein', 'platten', 'blech', 'glas', 'klein', 'holz', 'bretter'],
      B = [];
    for (const l of R) {
      const L = P.liste.filter(p => !p.hilf && p.lager === l && p.mass.art !== 'stab');
      if (!L.length) continue;
      if (B.length) B.push(luft(3.5));
      B.push(titel2(NAME[l] || l, '', true));
      const ab = B.length;
      B.push(
        ...tabelle(
          't' + l,
          [
            { w: 12, t: 'Nr.' },
            { w: 66, t: 'Teil' },
            { w: 16, t: 'Stück', r: 1 },
            { w: 46, t: '  Maße' },
            { w: 20, t: 'je Stück', r: 1 },
            { w: 20, t: '  Schritt' },
          ],
          L.map(p => ({
            zellen: [
              { h: nrBlase(p), t: '', n: 1 },
              p.name,
              p.satz ? 'Satz' : p.n,
              { t: massText(p, true), h: '&nbsp; ' + esc(massText(p, true)), ein: 3 },
              p.kg >= 1000 ? de(p.kg / 1000, 1) + ' t' : p.kg >= 1 ? de(p.kg, 0) + ' kg' : '',
              { t: schritteText(p.schritte), h: '&nbsp; ' + schritteText(p.schritte) },
            ],
          }))
        )
      );
      B[ab - 1].gh = B.slice(ab - 1).reduce((q, e) => q + e.h, 0);
    }
    const HI = P.liste.filter(p => p.hilf);
    if (HI.length) {
      B.push(luft(4), titel2('Nur für die Bauzeit', 'im Bild blaugrau, mit Buchstaben', true));
      const ab = B.length;
      B.push(
        ...tabelle(
          'thilf',
          [
            { w: 12, t: '' },
            { w: 66, t: 'Teil' },
            { w: 16, t: 'Stück', r: 1 },
            { w: 66, t: '  Maße' },
            { w: 20, t: 'Schritt' },
          ],
          HI.map(p => ({
            zellen: [
              { h: nrBlase(p), t: '', n: 1 },
              p.name,
              p.n,
              { t: massText(p), h: '&nbsp; ' + esc(massText(p)) },
              schritteText(p.schritte),
            ],
          }))
        )
      );
      B[ab - 1].gh = B.slice(ab - 1).reduce((q, e) => q + e.h, 0);
    }
    return B;
  }
  // ---------------------------------------------------------------- the whole booklet ----------------------------------------------------------------
  function plane(B, W, o = {}) {
    const P = GBHEFT.positionen(W),
      SP = GBHEFT.saege(P),
      WZ = GBHEFT.werkzeug(W),
      EK = GBHEFT.einkauf(B, W, P, SP),
      // natur-trupp: the booklet is made for the crew one has chosen (o.trupp: { n, tempo, werkzeug, wetter }), four else
      TR = GBTRUPP.plan(W, o.trupp),
      MIT = GBTRUPP.ZU[TR.n],
      AB = GBHEFT.ablauf(W, TR),
      SZ = GBHEFTSZENE.fuer(B, W, P),
      f = B.facts || {},
      bilder = [],
      seiten = [], // { abschnitt, html, register }
      INHALT = [];
    const name = o.name || W.name || f.name || 'Bau';
    // a small thing: the sections follow each other on the page; a building: every section begins a page
    const knapp = W.schritte.length <= 9,
      HK = 14.5; // a section's title
    let offen = [];
    const seitenAus = () => {
      const L = offen;
      offen = [];
      if (!L.length) return;
      const B2 = L.flatMap((a, i) => {
        const b = a.blocks.slice();
        b[0] = Object.assign({}, b[0]);
        return [
          ...(i ? [luft(6)] : []),
          {
            h: HK,
            mit: true,
            anker: a,
            html: `<h1 class="st" id="${a.id}">${esc(a.titel)}</h1>`,
            gh:
              HK +
              Math.min(
                HOCH,
                b.reduce((q, e) => q + e.h, 0)
              ),
          },
          ...b,
        ];
      });
      const S = fluss(B2, HOCH, a => `<h1 class="st">${esc(a.titel)} <small>Fortsetzung</small></h1>`, HK);
      for (const q of S) {
        for (const a of q.anker) INHALT.push([a.titel, seiten.length + 1]);
        seiten.push({
          abschnitt: [...new Set([q.von, ...q.anker].filter(Boolean).map(a => a.titel))].join(', '),
          html: q.html,
        });
      }
    };
    const dazu = (id, titel, blocks) => {
      if (!blocks.length) return;
      offen.push({ id, titel, blocks });
      if (!knapp) seitenAus();
    };
    // ---- title
    bilder.push({ key: 'titel', art: 'titel', mm: [BREIT, 140], titel: 'Der fertige Bau' });
    const gr =
        B.o && B.o.w && B.o.d && !f.linie
          ? `${de(B.o.w, 2)} × ${de(B.o.d, 2)} m`
          : f.linie && B.o
            ? `${de(B.o.w, 1)} m lang`
            : '',
      andere = GBTRUPP.vergleich(W, o.trupp),
      // „allein 21, zu zweit 12 Tage“ – the two that differ most from the crew of the booklet
      vergleich = [1, 2, 4]
        .filter(n => n !== TR.n && andere[n - 1].tage !== andere[TR.n - 1].tage)
        .slice(0, 2)
        .map(n => `${GBTRUPP.ZU[n].toLowerCase()} ${andere[n - 1].tage}`)
        .join(', '),
      E = [
        ['Größe', gr, f.first ? `${de(f.first, 2)} m hoch` : ''],
        [
          'Schritte',
          String(W.schritte.length),
          `in ${AB.phasen.length} ${AB.phasen.length === 1 ? 'Abschnitt' : 'Abschnitten'}`,
        ],
        [
          MIT,
          AB.tage > 1 ? `etwa ${AB.tage} Tage` : `rund ${de(AB.min / 60, 0) || 1} Std.`,
          vergleich ? `${vergleich}${/\D1$/.test(vergleich) ? ' Tag' : ' Tage'}` : 'angenommen',
        ],
        SP.n ? ['Holz', `${de(SP.kauf / 1000, 0)} m`, `${SP.n} Stücke aus ${SP.staebe} Hölzern`] : null,
        EK.alles
          ? [
              'Material',
              `rund ${eur(EK.alles)}`,
              GBHEFT.eigenes(EK) ? `mit eigenem Holz rund ${eur(EK.eigen)}` : 'grober Richtwert 2026',
            ]
          : null,
      ].filter(e => e && e[1]);
    seiten.push({
      titel: true,
      html:
        `<div class="deckel"><p class="marke">Bauheft</p><h1>${esc(name)}</h1><p class="unter">${esc([o.ort, o.entwurf, o.datum ? 'Stand ' + o.datum : ''].filter(Boolean).join(' · '))}</p></div>` +
        `<div class="bk" style="height:140mm">{{B:titel}}</div>` +
        `<div class="zahlen" style="grid-template-columns:repeat(${E.length},1fr)">${E.map(e => `<div><small>${e[0]}</small><b>${esc(e[1])}</b><span>${esc(e[2])}</span></div>`).join('')}</div>` +
        `<div class="hinweis">${IC.warnung}<p><b>Eine Planungshilfe aus dem Modell, keine Statik.</b> Bevor Holz und Glas bestellt werden, dieses Heft mit einem Zimmermann oder Statiker durchgehen: Fundamente, Balkenmaße, Schnee und alles Glas über Kopf. Ob der Bau erlaubt ist, sagt das Bauamt.</p></div>` +
        `<div class="felder"><span>Gebaut von</span><span>Beginn</span><span>Fertig</span></div>`,
    });
    // ---- how to read it, contents (filled in when all pages are known)
    const lese = seiten.length;
    seiten.push({ abschnitt: 'So liest du dieses Heft', html: '' });
    // ---- in its place: the garden's own pictures, where there are any (gg/gg_heft.js) – to show, also at the building office
    if ((o.fotos || []).length)
      dazu('garten', 'So steht es im Garten', [
        abs('Bilder aus dem Gartenmodell, zum Zeigen: der Familie, dem Zimmermann oder beim Bauamt.', { nach: 3 }),
        ...o.fotos.slice(0, 2).map(q => ({
          h: 114,
          html: `<figure class="foto" style="height:114mm"><img src="${q.url}" alt="${esc(q.titel)}"><figcaption>${esc(q.titel)}</figcaption></figure>`,
        })),
      ]);
    // ---- measure first
    const MS = GBHEFT.messen(B, W),
      artText = { modell: 'aus dem Modell', angenommen: 'angenommen', gemessen: 'gemessen' };
    {
      const sk = SZ.messskizze([84, 74]) || SZ.platzskizze([84, 74]),
        b = [
          abs(
            'Diese Angaben stecken im Plan. Was nicht gemessen ist, kann am Ort anders sein. Tragt eure Maße ein. Weicht etwas ab, erst den Plan am Rechner anpassen, dann Holz bestellen.',
            { nach: 3 }
          ),
        ];
      if (sk) {
        const z = sk.zeilen.map(([k, t, v]) => ({ k, t, v, n: zeilen(t, 49, 10) })),
          h =
            Math.max(
              76,
              z.reduce((q, e) => q + Math.max(e.n * LK, 5) + 2.6, 7.3)
            ) + 4;
        b.push({
          h,
          html:
            `<div class="skizze" style="height:${h}mm"><div class="bk" style="height:${sk.mm}mm">${sk.svg}</div><div>` +
            `<p class="k"><span></span><span>${esc(sk.titel)}</span><span class="r">Plan</span><span>gemessen</span></p>` +
            z
              .map(
                e =>
                  `<p><span>${e.k ? `<b class="pn">${e.k}</b>` : ''}</span><span>${esc(e.t)}</span><span class="r">${e.v == null ? '' : e.v < 1 ? de(e.v * 100, 0) + ' cm' : de(e.v, 2) + ' m'}</span><i class="feld k"></i></p>`
              )
              .join('') +
            `</div></div>`,
        });
      }
      const FR = MS.fragen.filter(q => !(sk && SZ.amHaus && /ortgang|traufe|überstand/i.test(q.text)));
      if (FR.length)
        b.push(
          ...tabelle(
            'm',
            [
              { w: 74, t: 'Im Plan steht' },
              { w: 62, t: 'So messt ihr' },
              { w: 44, t: 'Am Ort gemessen' },
            ],
            FR.map(q => ({
              min: 15,
              zellen: [
                {
                  t: q.text + ' ' + (artText[q.art] || ''),
                  h: `${esc(q.text)}<br><i class="art ${q.art}">${artText[q.art] || ''}</i>`,
                  n: zeilen(q.text, 71.8, 10) + 1,
                },
                q.wie,
                q.art === 'gemessen'
                  ? { t: '', h: `<span class="ok">${IC.ja}</span>` }
                  : { t: '', h: '<i class="feld"></i>' },
              ],
            }))
          )
        );
      if (MS.notizen.length) {
        b.push({ h: 9, mit: true, html: '<p class="dazu gut">Gut zu wissen</p>' });
        for (const q of MS.notizen)
          b.push({ h: zeilen(q.text, BREIT - 5, 10) * LK + 1.4, html: `<p class="gz">${esc(q.text)}</p>` });
      }
      dazu('messen', 'Bitte zuerst nachmessen', b);
    }
    // ---- measures: front, side, footings
    {
      const vh = 74,
        gh = 146,
        G = SZ.grundriss([BREIT, gh]),
        b = [];
      bilder.push(
        { key: 'vorn', art: 'vorn', mm: [88, vh], titel: 'Ansicht von vorn' },
        { key: 'seite', art: 'seite', mm: [88, vh], titel: 'Ansicht von der Seite' }
      );
      b.push({
        h: vh + 9,
        html: `<div class="paar" style="height:${vh + 9}mm"><figure><div class="bk" style="height:${vh}mm">{{B:vorn}}</div><figcaption>Von vorn</figcaption></figure><figure><div class="bk" style="height:${vh}mm">{{B:seite}}</div><figcaption>Von der Seite</figcaption></figure></div>`,
      });
      if (G)
        b.push({
          h: gh + 18,
          html: `<h3 class="ab"><span>${G.loch ? 'Wo die Löcher hinkommen' : 'Wo die Fundamente hinkommen'}</span><small>Diagonalen je ${de(G.diag, 2)} m: gleich lang = rechtwinklig</small></h3><div class="bk" style="height:${gh}mm">${G.svg}</div>`,
        });
      dazu('masse', 'Maße', b);
    }
    // ---- natur-trupp: with how many? What it means in days, and for which steps one needs somebody
    {
      const max = Math.max(...andere.map(q => q.stunden)),
        TAGE = andere[0].tage > 2,
        wert = q => (TAGE ? q.tage : Math.max(1, Math.round(q.stunden))),
        einheit = v => (TAGE ? (v === 1 ? 'Tag' : 'Tage') : v === 1 ? 'Stunde' : 'Stunden'),
        b = [
          abs(
            `Dieses Heft rechnet ${MIT.toLowerCase() === 'allein' ? 'mit einem allein' : 'mit euch ' + MIT.toLowerCase()}. ${TR.satz} Zwei sind nicht doppelt so schnell wie einer, und an kleinen Stellen steht der Vierte im Weg. Alle Zeiten sind angenommen, für Leute, die nicht jeden Tag bauen${AB.warten >= 20 ? `; was trocknen oder hart werden muss, kommt dazu (${wartet(AB.warten)})` : ''}.`,
            { nach: 3 }
          ),
          ...andere.map(q => {
            const v = wert(q),
              w = 96 * (q.stunden / max),
              x = 32 + w;
            return {
              h: 7.4,
              html:
                `<div style="height:7.4mm"><svg class="bar" viewBox="0 0 ${BREIT} 7.4" style="height:7.4mm" role="img" aria-label="${GBTRUPP.ZU[q.n]}: etwa ${v} ${einheit(v)}">` +
                `<text x="0" y="5" class="bl${q.n === TR.n ? ' f' : ''}">${GBTRUPP.ZU[q.n]}</text>` +
                `<rect x="30" y="1.1" width="${w.toFixed(1)}" height="5" fill="${q.n === TR.n ? '#f08a24' : '#e9e4d8'}" stroke="#141414" stroke-width=".3"/>` +
                `<text x="${x.toFixed(1)}" y="5" class="bl${q.n === TR.n ? ' f' : ''}">${v} ${einheit(v)}</text></svg></div>`,
            };
          }),
          luft(3),
        ],
        HI = GBTRUPP.hilfe(W),
        // the same trick for several steps stands once
        G = [];
      for (const e of HI) {
        const v = G.find(q => q.text === e.text);
        if (v) v.L.push(e);
        else G.push({ text: e.text, L: [e] });
      }
      if (G.length) {
        b.push(titel2('Dafür fehlt allein eine Hand', 'jemanden dazuholen, oder so', true));
        b.push(
          ...tabelle(
            'hilfe',
            [
              { w: 20, t: 'Schritt' },
              { w: 62, t: 'Was' },
              { w: 18, t: 'Leute', r: 1 },
              { w: 80, t: '  Wenn niemand da ist' },
            ],
            G.map(q => ({
              zellen: [
                schritteText(q.L.map(e => e.s.nr)),
                q.L.map(e => e.s.titel).join(', '),
                String(Math.max(...q.L.map(e => e.n))),
                { t: q.text, h: `<span style="padding-left:2.5mm;display:block">${esc(q.text)}</span>`, ein: 3 },
              ],
            }))
          )
        );
      }
      dazu('leute', 'Mit wie vielen?', b);
    }
    // ---- the course: all steps on one page, two beside each other
    {
      const b = [
          abs(
            `${W.schritte.length} Schritte, ${MIT.toLowerCase()} rund ${de(AB.min / 60, 0)} Stunden. Das sind etwa ${AB.tage} ${AB.tage === 1 ? 'Arbeitstag' : 'Arbeitstage'}${AB.warten ? `, dazu ${wartet(AB.warten)} Wartezeit` : ''}. Alle Zeiten sind angenommen.`,
            { nach: 3 }
          ),
        ],
        Z = AB.phasen.flatMap(q => [
          { kopf: q.name, zeit: dauer(q.min) + (q.warten ? ' + ' + wartet(q.warten) : ''), h: 8.6 },
          ...q.schritte.map(e => ({
            nr: e.nr,
            t: e.titel,
            zeit: dauer(e.minuten || 30),
            h: zeilen(e.titel, 53, 10) * LK + 1.9,
          })),
        ]),
        hoehe = Z.reduce((q, e) => q + e.h, 0);
      // the two columns share the height; a phase's name never stays at the foot
      const platz = HOCH - 34,
        teile = [];
      let rest = Z.slice();
      while (rest.length) {
        const alles = rest.reduce((q, e) => q + e.h, 0),
          ziel = Math.min(platz, Math.max(alles / 2, 30)),
          spalte = [];
        let y = 0;
        while (rest.length && (y + rest[0].h <= ziel + 5 || !spalte.length)) {
          y += rest[0].h;
          spalte.push(rest.shift());
        }
        while (spalte.length > 1 && spalte[spalte.length - 1].kopf && rest.length) {
          const e = spalte.pop();
          y -= e.h;
          rest.unshift(e);
        }
        const zweite = [];
        let y2 = 0;
        while (rest.length && (y2 + rest[0].h <= platz || !zweite.length)) {
          y2 += rest[0].h;
          zweite.push(rest.shift());
        }
        teile.push([spalte, zweite, Math.max(y, y2)]);
      }
      const zeig = L =>
        `<div>${L.map(e =>
          e.kopf
            ? `<p class="kopf" style="height:${e.h}mm"><b>${esc(e.kopf)}</b><span>${e.zeit}</span></p>`
            : `<p style="height:${e.h}mm"><i class="kast"></i><b>${e.nr}</b><span>${esc(e.t)}</span><span class="r">${e.zeit}</span></p>`
        ).join('')}</div>`;
      for (const [a, c, h] of teile)
        b.push({ h: h + 1, html: `<div class="ablauf" style="height:${h}mm">${zeig(a)}${zeig(c)}</div>` });
      void hoehe;
      dazu('ablauf', 'Ablauf', b);
    }
    // ---- tools
    {
      const b = [
        {
          h: (zeilen(WZ.akku.join('  ·  '), BREIT - 18, 10.5, true) + 1) * LH + 7,
          html: `<div class="akku">${IC.akku}<p>Am Bauplatz gibt es keinen Strom. Am Abend vorher laden:<br><b>${WZ.akku.map(esc).join(' · ') || 'nichts'}</b></p></div>`,
        },
        (() => {
          const t = `${WZ.schutz.join(', ')}, Verbandkasten, Trinkwasser, geladenes Telefon (Notruf 112), Bleistift und dieses Heft. Die Zahlen in den Listen sind die Schritte.`;
          return abs('Immer dabei: ' + t, { nach: 2.5, html: `<b>Immer dabei:</b> ${esc(t)}` });
        })(),
      ];
      WZ.gruppen.forEach((g, i) => {
        if (i) b.push(luft(1.5));
        b.push(titel2(g.name, '', true));
        // two tools beside each other
        const L = g.liste.map(e => ({
          t: e.name + (e.akku && !/akku/i.test(e.name) ? ' (Akku)' : ''),
          s: e.schritte.length > 8 ? 'fast immer' : schritteText(e.schritte),
        }));
        for (let k = 0; k < Math.ceil(L.length / 2); k++) {
          const q = [L[k], L[k + Math.ceil(L.length / 2)]].map(e =>
              e ? { ...e, n: zeilen(e.t, 47, 10), m: zeilen(e.s, 30, 10) } : null
            ),
            h = Math.max(...q.filter(Boolean).map(e => Math.max(e.n, e.m))) * LK + 1.7;
          b.push({
            h,
            html: `<div class="wz" style="height:${h}mm">${q.map(e => (e ? `<i class="kast"></i><span>${esc(e.t)}</span><span class="lei">${esc(e.s)}</span>` : '')).join('')}</div>`,
          });
        }
      });
      dazu('werkzeug', 'Werkzeug', b);
    }
    // ---- shopping: what has a price as rows, the rest beside each other
    {
      const b = [
        abs(
          EK.alles
            ? `Alles gekauft kostet das Material rund ${eur(EK.alles)}${GBHEFT.eigenes(EK) ? `, mit Holz von der eigenen Säge rund ${eur(EK.eigen)}` : ''}. Das sind angenommene Richtwerte vom Dezember 2026, ohne Arbeit und ohne Lieferung. Was unter „Dazu“ steht, ist in diesen Summen enthalten.`
            : 'Die Mengen kommen aus dem Plan. Preise beim Händler erfragen.',
          { nach: EK.fracht && EK.fracht.text ? 1 : 3 }
        ),
      ];
      // v25-praxis: how it gets here
      if (EK.fracht && EK.fracht.text) b.push(abs('Hinbringen: ' + EK.fracht.text, { nach: 3 }));
      EK.gruppen.forEach((g, i) => {
        const gross = g.zeilen.filter(
            // (v25-praxis: the many small things have their price too – they stay beside each other, only what costs something gets a row)
            z =>
              z.eur != null && (z.neben ? z.eur >= 40 : z.eur >= 0.5 || z.genau || /gebraucht|vorhanden/i.test(z.was))
          ),
          kleine = g.zeilen.filter(z => !gross.includes(z)),
          teil = [titel2(g.name, g.eur >= 5 ? 'rund ' + eur(Math.round(g.eur / 10) * 10) : '', true)];
        if (gross.length)
          teil.push(
            ...tabelle(
              'e' + g.id,
              [
                { w: 8, t: '' },
                { w: 62, t: 'Was' },
                { w: 66, t: 'Menge' },
                { w: 22, t: 'Schritt' },
                { w: 22, t: 'Preis', r: 1 },
              ],
              gross.map(z => {
                const m = z.menge || (/reserve/i.test(z.was) ? '' : 'nach Bedarf');
                return {
                  zellen: [
                    { t: '', h: '<i class="kast"></i>', n: 1 },
                    z.was[0].toUpperCase() + z.was.slice(1),
                    {
                      t: m,
                      h: esc(m) + (z.genau ? `<br><small class="lei">${esc(z.genau)}</small>` : ''),
                      n: zeilen(m, 63.8, 10) + (z.genau ? zeilen(z.genau, 63.8, 10) : 0),
                    },
                    z.schritte.length > 6 ? 'mehrere' : schritteText(z.schritte),
                    z.eur < 0.5
                      ? /gebraucht|vorhanden/i.test(z.was)
                        ? 'vorhanden'
                        : ''
                      : eur(z.eur < 20 ? Math.max(1, z.eur) : Math.round(z.eur / 5) * 5),
                  ],
                };
              })
            )
          );
        if (kleine.length) {
          const L = kleine.map(z => {
            const t =
              (z.menge ? z.menge + ' ' : '') +
              z.was +
              (z.genau ? ' (' + z.genau + ')' : '') +
              (z.eur >= 1 ? `, ${eur(Math.max(1, z.eur < 20 ? z.eur : Math.round(z.eur / 5) * 5))}` : ''); // v25-praxis: its price
            return {
              t: t[0].toUpperCase() + t.slice(1),
              s: z.schritte.length > 4 ? 'mehrere' : schritteText(z.schritte),
            };
          });
          if (gross.length) teil.push({ h: LK + 2, mit: true, html: '<p class="dazu">Dazu:</p>' });
          const k2 = Math.ceil(L.length / 2);
          for (let k = 0; k < k2; k++) {
            const q = [L[k], L[k + k2]].map(e => (e ? { ...e, n: zeilen(e.t, 63, 10), m: zeilen(e.s, 14, 10) } : null)),
              h = Math.max(...q.filter(Boolean).map(e => Math.max(e.n, e.m))) * LK + 1.7;
            teil.push({
              h,
              html: `<div class="wz ek" style="height:${h}mm">${q.map(e => (e ? `<i class="kast"></i><span>${esc(e.t)}</span><span class="lei">${esc(e.s)}</span>` : '')).join('')}</div>`,
            });
          }
        }
        if (i) b.push(luft(3));
        teil[0].gh = teil.reduce((q, e) => q + e.h, 0);
        b.push(...teil);
      });
      dazu('einkauf', 'Einkauf', b);
    }
    // ---- cutting
    if (SP.n) dazu('zuschnitt', 'Zuschnitt und Sägeplan', zuschnitt(P, SP));
    const TS = teileSeiten(P);
    if (TS.length) dazu('teile', SP.n ? 'Alle anderen Teile' : 'Teile', TS);
    seitenAus();
    // ---- the steps: two on a page, in their order
    // natur-trupp: … as long as it takes this crew, and what it does about hands that are missing or too many
    const BL = W.schritte.map((s, i) => {
      const r = GBTRUPP.rat(W, s, TR.n),
        q = GBTRUPP.schau(W, s);
      return schrittBlock(
        {
          ...s,
          minuten: TR.schritte[i].min || s.minuten,
          trupp: {
            n: Math.min(TR.n, Math.max(q.hebt, Math.round(q.breit))),
            kopf: MIT + ':',
            text: r ? r.text : '',
          },
        },
        P,
        bilder
      );
    });
    let halb = null;
    INHALT.push(['Schritt für Schritt', seiten.length + 1]);
    const phasen = [...new Set(W.schritte.map(s => s.phase))],
      PS = [];
    for (const b of BL) {
      if (!PS.some(q => q[0] === b.phase)) PS.push([b.phase, 0, b.nr]);
      if (b.ganz) {
        halb = null;
        seiten.push({ abschnitt: 'Schritt für Schritt', html: b.html, phasen: [b.phase], nrn: [b.nr] });
      } else if (halb) {
        halb.html += b.html;
        halb.phasen.push(b.phase);
        halb.nrn.push(b.nr);
        halb = null;
      } else {
        halb = { abschnitt: 'Schritt für Schritt', html: b.html, phasen: [b.phase], nrn: [b.nr] };
        seiten.push(halb);
      }
      const q = PS.find(e => e[0] === b.phase);
      if (!q[1]) q[1] = seiten.length;
    }
    if (halb)
      halb.html += `<article class="schritt frei" style="height:${SCHRITT}mm"><h2>Was wir anders gemacht haben</h2>${linien(SCHRITT - 20)}</article>`;
    // ---- care, notes
    {
      const b = [
        abs('Zum Abhaken in den ersten drei Jahren. Danach reicht vieles mit einem Blick beim Vorbeigehen.', {
          nach: 3,
        }),
      ];
      GBHEFT.pflege(B, W).forEach((z, i) => {
        if (i) b.push(luft(3));
        b.push({
          h: 9.5,
          mit: true,
          html: `<h3 class="ab eng"><span>${esc(z.name)} <small>${esc(z.monate)}</small></span><small class="jahre"><i>1. J.</i><i>2. J.</i><i>3. J.</i></small></h3>`,
        });
        for (const t of z.liste) {
          const h = zeilen(t, 148, 10) * LK + 1.9;
          b.push({
            h,
            html: `<div class="pf" style="height:${h}mm"><span>${esc(t)}</span><i class="kast"></i><i class="kast"></i><i class="kast"></i></div>`,
          });
        }
      });
      dazu('pflege', 'Pflege im Lauf des Jahres', b);
      if (!knapp)
        dazu('notizen', 'Notizen', [
          {
            h: 40,
            html: `<div class="tel" style="height:38mm">${['Zimmermann oder Statiker', 'Bauamt', 'Sägewerk, Holzhandel', 'Baustoffhandel, Kies und Beton'].map(t => `<p><span>${t}</span><i></i></p>`).join('')}</div>`,
          },
          { h: HOCH - 60, html: linien(HOCH - 62) },
        ]);
    }
    seitenAus();
    // ---- page 2: how to read, contents
    {
      const muster = (f1, st, d = '') =>
        `<svg class="mus" viewBox="0 0 24 14"><rect x="1.500" y="1.500" width="21" height="11" fill="${f1}" stroke="#141414" stroke-width="${st}"${d ? ` stroke-dasharray="${d}"` : ''}/></svg>`;
      const lz = [
          [muster('#f08a24', 1.6), 'Kräftig mit dickem Rand', 'kommt in diesem Schritt dazu.'],
          [muster('#f0e2c6', 0.5), 'Hell', 'steht schon.'],
          [muster('#c4d2dc', 0.6), 'Blaugrau', 'wird nur für eine Zeit gebraucht: Stützen, Schnur, Schalung.'],
          [
            muster('none', 0.35),
            'Nur ein feiner Umriss',
            'steht davor und ist durchsichtig gezeichnet, damit man das Neue sieht.',
          ],
          [
            '<b class="pn">12</b>',
            'Nummer',
            'zeigt auf ein Teil. Dieselbe Nummer steht im Zuschnitt und in der Teileliste. Gleiche Teile haben dieselbe Nummer.',
          ],
          ['<b class="pn h">C</b>', 'Buchstabe', 'ein Hilfsteil, das wieder wegkommt.'],
          [IC.person + IC.person, 'Männchen', 'so viele Leute braucht der Schritt.'],
          [IC.uhr, 'Uhr', 'Arbeitszeit, angenommen für geübte Laien.'],
          [IC.warten, 'Sanduhr', 'so lange danach warten, zum Beispiel bis der Beton trägt.'],
        ],
        seite = SZ.seiten
          ? `<p class="wort"><b>Links und rechts</b> meint im ganzen Heft: Ihr steht ${SZ.amHaus ? 'mit dem Rücken zum Haus' : 'im Bau'} und schaut ${SZ.amHaus ? 'in den Garten' : 'nach vorn hinaus'}. Auf den Bildern steht es am Boden.</p>`
          : '';
      const zeile2 = (t, n, k = '') => `<p class="${k}"><span>${esc(t)}</span><i></i><b>${n}</b></p>`;
      seiten[lese].html =
        `<h1 class="st">So liest du dieses Heft</h1><div class="lese">${lz.map(e => `<p><span class="z">${e[0]}</span><span><b>${e[1]}:</b> ${e[2]}</span></p>`).join('')}</div>${seite}` +
        `<h3 class="ab" style="margin-top:7mm"><span>Inhalt</span></h3><div class="inhalt">${INHALT.map(([t, n]) => zeile2(t, n) + (t === 'Schritt für Schritt' && PS.length > 1 ? PS.map(q => zeile2(`${q[0]}`, q[1], 'ein')).join('') : '')).join('')}</div>`;
    }
    return { B, W, P, SP, WZ, EK, AB, SZ, name, seiten, bilder, phasen, o, bild: (a, png) => bildVon(SZ, a, png) };
  }
  function bildVon(SZ, a, png) {
    if (a.art === 'schritt') return SZ.schritt(a.nr, a.mm, png);
    if (a.art === 'titel') return SZ.titel(a.mm, png);
    return SZ.ansicht(a.art, a.mm, png);
  }
  // ---------------------------------------------------------------- the document ----------------------------------------------------------------
  const CSS = `@page{size:210mm 297mm;margin:0}
*{box-sizing:border-box;margin:0;padding:0}html{-webkit-print-color-adjust:exact;print-color-adjust:exact;-webkit-text-size-adjust:none;text-size-adjust:none}
body{background:#d8d5cc;color:#141414;font:10.5pt/5mm Arial,'Liberation Sans',Helvetica,sans-serif}
.seite{position:relative;width:210mm;height:297mm;margin:6mm auto;padding:9mm 13mm 0 17mm;background:#fff;overflow:hidden;break-after:page;break-inside:avoid}
.seite>.kopf{display:flex;justify-content:space-between;height:6.500mm;font-size:10pt;line-height:5mm;border-bottom:.350mm solid #141414;margin-bottom:3mm}
.seite>.fuss{position:absolute;left:17mm;right:13mm;bottom:7mm;height:5mm;display:flex;justify-content:space-between;font-size:10pt}.seite>.fuss b{font-size:12pt}
.inhaltsbereich{height:${HOCH}mm;overflow:hidden}
.reg{position:absolute;right:0;width:7mm;background:#e8e5dc;color:#141414;font-size:10pt;line-height:7mm;text-align:center;writing-mode:vertical-rl;white-space:nowrap;overflow:hidden}.reg.an{background:#141414;color:#fff;font-weight:700}
h1.st{font-size:20pt;line-height:9mm;letter-spacing:-.010em;margin-bottom:5.500mm}h1.st small{font-size:10.500pt;font-weight:400;letter-spacing:0}
h3.ab{display:flex;justify-content:space-between;align-items:baseline;height:8.500mm;margin-bottom:3mm;border-bottom:.600mm solid #141414;font-size:12.500pt;line-height:8mm}h3.ab small{font-size:10pt;font-weight:400}h3.ab.eng{height:7.500mm;line-height:7mm;margin-bottom:2mm}
p b{font-weight:700}small,.lei{font-size:10pt}.lei{color:#4c4a45}
.z{display:grid;padding:1mm 0 1mm;border-bottom:.200mm solid #a9a59b;font-size:10pt;line-height:4.700mm}.z>span{padding-right:2.200mm;overflow-wrap:break-word;min-width:0}.z .r{text-align:right}.z .f{font-weight:700}.z.kopf{border-bottom:.350mm solid #141414;font-weight:700;white-space:pre;padding-bottom:1.200mm}.z.phase{background:#f1eee6;border-bottom-color:#141414}
.pn{display:inline-block;min-width:6.400mm;height:4.700mm;padding:0 1mm;border:.350mm solid #141414;border-radius:2.400mm;background:#fff;font-size:10pt;line-height:4mm;text-align:center;font-weight:700;vertical-align:top}.pn.h{border-radius:.900mm;border-style:dashed;min-width:5.400mm}
.kast{display:inline-block;width:4mm;height:4mm;border:.350mm solid #141414;vertical-align:-.600mm}.feld{display:block;height:9mm;border-bottom:.300mm solid #141414}.feld.k{height:4.200mm;margin-left:2mm}.art{font-style:normal;font-weight:700}.art.angenommen{border-bottom:.350mm dashed #141414}
.ok .ic{width:6mm;height:6mm}
.ic{display:inline-block;width:4.200mm;height:4.200mm;fill:#141414;vertical-align:-.700mm}.ic.li{fill:none;stroke:#141414;stroke-width:1.700;stroke-linecap:round;stroke-linejoin:round}.ic.dick{stroke-width:3}
.bild{display:block;width:100%;height:100%}.bild path{fill:none;stroke-linecap:round;stroke-linejoin:round}.bild defs path{stroke-linecap:butt}.bild .nr path{fill:none}.bild .nr text{font:700 29px Arial,'Liberation Sans',Helvetica,sans-serif;text-anchor:middle;fill:#141414}.bild .nr .wo{fill:#fff;font-size:28.500px;font-weight:400}.bild .ort,.bild .mt{font:400 28.500px Arial,'Liberation Sans',Helvetica,sans-serif;text-anchor:middle;fill:#141414}.bild .ort{fill:#5d5a54;font-style:italic}.bild .mt.b{font-weight:700}
.bk{overflow:hidden}
.bar{display:block;width:100%}.bl{font:400 3.530px Arial,'Liberation Sans',Helvetica,sans-serif;fill:#141414}.bl.m{text-anchor:middle}.bl.f{font-weight:700}
.schritt{display:flex;flex-direction:column;overflow:hidden}.schritt+.schritt{margin-top:3mm;border-top:.250mm solid #a9a59b}
.schritt>header{display:flex;align-items:flex-start;gap:3.500mm;height:14.500mm;padding-top:1.500mm;flex:none}.schritt .gross{flex:none;min-width:12mm;height:10.500mm;padding:0 1.500mm;background:#141414;color:#fff;font-size:20pt;line-height:10.500mm;text-align:center;border-radius:1mm;letter-spacing:-.020em}
.schritt .t{flex:1;min-width:0}.schritt .t small{display:block;line-height:4.200mm;color:#4c4a45}.schritt h2{font-size:14.500pt;line-height:6.300mm;letter-spacing:-.005em;white-space:nowrap}
.meta{display:flex;align-items:center;gap:4mm;height:10.500mm;font-size:10.500pt;white-space:nowrap}.meta .ic{margin-right:1mm}.leute .ic{width:3mm;height:5mm;margin-right:.600mm;vertical-align:-1mm}.wt{font-weight:700}
.mitte{display:grid;gap:5mm;flex:none}.tx p{margin-bottom:2.600mm}.tx p>.ic{float:left;margin:.400mm 0 0}.tx .trupp>.ic{width:3mm;height:5mm;margin-left:1mm}.tx p>span{display:block;margin-left:7mm}.tx .achtung{border:.350mm solid #141414;border-radius:1mm;padding:1.200mm 0 1.200mm 0}.tx .achtung .ic{margin-left:1.200mm}.tx .achtung span{margin-left:7mm;padding-right:1mm}
.spalten{display:grid;gap:6mm;margin-top:3mm;flex:1}
.teile{list-style:none;margin-top:2.500mm;font-size:10pt;line-height:4.700mm}.teile.zwei{display:grid;grid-template-columns:1fr 1fr;grid-auto-flow:column;column-gap:4mm}.teile li{display:grid;grid-template-columns:9mm 1fr;column-gap:1.200mm;margin-bottom:1.700mm}.teile .pn{justify-self:start}
.schritt>footer{display:flex;justify-content:space-between;align-items:flex-start;margin-top:auto;padding-top:1.600mm;border-top:.250mm solid #a9a59b;font-size:10pt;line-height:4.700mm;flex:none}.schritt>footer>div{width:${BREIT - 27}mm}.haken{display:flex;align-items:center;gap:2mm;font-size:10.500pt;height:6mm}.haken i{width:6mm;height:6mm;border:.450mm solid #141414;border-radius:.600mm}
.deckel{border-top:2.400mm solid #141414;padding-top:5mm;margin-bottom:4mm}.marke{font-size:13pt;font-weight:700;letter-spacing:.180em;text-transform:uppercase;line-height:7mm}.deckel h1{font-size:33pt;line-height:14mm;letter-spacing:-.022em;margin:1mm 0 1.500mm}.unter{font-size:12pt;line-height:6mm}
.zahlen{display:grid;gap:0;margin:5mm 0 6mm;border-top:.600mm solid #141414;border-bottom:.250mm solid #141414}.zahlen div{padding:2.500mm 2.500mm 2.800mm;border-left:.250mm solid #a9a59b}.zahlen div:first-child{border-left:0;padding-left:0}.zahlen small,.zahlen span{display:block;font-size:10pt;line-height:4.600mm}.zahlen b{display:block;font-size:13.500pt;line-height:7mm;letter-spacing:-.010em;white-space:nowrap}
.hinweis{display:grid;grid-template-columns:11mm 1fr;border:.450mm solid #141414;border-radius:1.200mm;padding:3mm}.hinweis .ic{width:7mm;height:7mm}.felder{display:grid;grid-template-columns:2fr 1fr 1fr;gap:6mm;margin-top:12mm}.felder span{border-top:.300mm solid #141414;padding-top:1mm;font-size:10pt}
.lese p{display:grid;grid-template-columns:18mm 1fr;min-height:9mm;margin-bottom:1.600mm;align-items:start}.lese .z{display:block;border:0;padding:0}.mus{width:12mm;height:7mm;display:block}.wort{margin-top:2.500mm;border-left:1.200mm solid #141414;padding-left:3mm}
.inhalt p{display:flex;align-items:baseline;line-height:6.200mm;font-size:11pt}.inhalt i{flex:1;border-bottom:.300mm dotted #141414;margin:0 2mm}.inhalt .ein{padding-left:7mm;line-height:5.400mm;font-size:10.500pt}.inhalt .ein b{font-weight:400}
.akku{display:grid;grid-template-columns:12mm 1fr;border:.450mm solid #141414;border-radius:1.200mm;padding:2mm 2mm 1.500mm;margin-bottom:3mm}.akku .ic{width:8mm;height:6mm}
.dazu{font-weight:700;font-size:10pt;line-height:4.700mm;padding-top:2mm}
.skizze{display:grid;grid-template-columns:84mm 1fr;gap:4mm}.skizze p{display:grid;grid-template-columns:7.500mm 50mm 15mm 18mm;column-gap:.500mm;padding:1.200mm 0;border-bottom:.200mm solid #a9a59b;font-size:10pt;line-height:4.700mm}.skizze p.k{font-weight:700;border-bottom:.350mm solid #141414}.skizze .r{text-align:right;padding-right:1.500mm}.skizze .feld.k{height:4.700mm}
.ablauf{display:grid;grid-template-columns:86mm 86mm;column-gap:8mm}.ablauf p{display:grid;grid-template-columns:6mm 7mm 1fr 18mm;column-gap:.500mm;font-size:10pt;line-height:4.700mm;padding-top:1.100mm;border-bottom:.200mm solid #a9a59b}.ablauf p.kopf{display:flex;justify-content:space-between;align-items:flex-end;padding:0 0 .900mm;border-bottom:.500mm solid #141414;font-size:10.500pt}.ablauf .r{text-align:right}
.pf{display:grid;grid-template-columns:150mm 9mm 9mm 9mm;column-gap:1mm;padding-top:.900mm;border-bottom:.200mm solid #a9a59b;font-size:10pt;line-height:4.700mm}.jahre{width:29mm;display:grid;grid-template-columns:9mm 9mm 1fr;column-gap:1mm}.jahre i{font-style:normal}
.schritt.frei{padding-top:4mm}.schritt.frei h2{margin-bottom:3mm}
.zu{display:grid;grid-template-columns:87mm 87mm;column-gap:6mm;font-size:10pt;line-height:4.700mm}.zu p{display:grid;grid-template-columns:9mm 1fr 16mm;column-gap:1.200mm;padding-top:.900mm;border-bottom:.200mm solid #a9a59b}.zu .pn{justify-self:start}
.dazu.gut{padding-top:3.500mm;font-size:10.500pt;height:8.500mm}.gz{font-size:10pt;line-height:4.700mm;padding-left:5mm;margin-bottom:1.400mm;position:relative}.gz::before{content:'';position:absolute;left:0;top:1.900mm;width:2.500mm;border-top:.450mm solid #141414}
.wz{display:grid;grid-template-columns:7mm 48mm 33mm 7mm 48mm 33mm;column-gap:.800mm;align-items:start;padding:.800mm 0 0;font-size:10pt;line-height:4.700mm;border-bottom:.200mm solid #a9a59b}.wz.ek{grid-template-columns:7mm 64mm 16mm 7mm 64mm 16mm}
.paar{display:grid;grid-template-columns:88mm 88mm;gap:4mm}.paar figcaption{font-size:10pt;font-weight:700}
.foto img{display:block;width:100%;height:105mm;object-fit:cover;border:.250mm solid #a9a59b}.foto figcaption{font-size:10pt;font-weight:700;line-height:7mm}
.tel p{display:flex;align-items:flex-end;height:9mm}.tel span{width:70mm}.tel i{flex:1;border-bottom:.300mm solid #141414}
.linien i{display:block;height:9mm;border-bottom:.200mm solid #a9a59b}
.leiste{position:sticky;top:0;z-index:5;display:flex;gap:10px;justify-content:center;flex-wrap:wrap;padding:10px;background:#141414;color:#fff;font:400 15px/1.300 system-ui,sans-serif;align-items:center}.leiste button{font:600 15px system-ui,sans-serif;min-height:40px;padding:8px 18px;border:0;border-radius:8px;background:#fff;color:#141414;cursor:pointer}.leiste button.haupt{background:#f0a35a}.leiste :is(.weg,.kurz){display:none}
@media screen{.seite{zoom:var(--gp-z,1)}}
@media screen and (max-width:700px){body{padding-bottom:calc(80px + env(safe-area-inset-bottom))}.leiste{position:fixed;top:auto;right:0;bottom:0;left:0;flex-wrap:nowrap;justify-content:space-between;gap:8px;padding:10px 10px calc(10px + env(safe-area-inset-bottom))}.leiste :is(.wie,.lang){display:none}.leiste :is(.weg,.kurz){display:inline}.leiste button{min-height:48px;padding:0 14px;white-space:nowrap}}
@media print{body{background:#fff}.seite{margin:0;height:296.900mm}.seite:last-child{break-after:auto}.leiste{display:none!important}}`;
  // a phase's name for its tab: whole, up to „und“ or a comma, or cut
  function kurz(t, mm) {
    for (const k of [t, t.split(' und ')[0], t.split(',')[0], t.split(/[ ,]/)[0]])
      if (breite(k, 10, true) <= mm) return k;
    let k = t.split(/[ ,]/)[0];
    while (k.length > 3 && breite(k + '…', 10, true) > mm) k = k.slice(0, -1);
    return k + '…';
  }
  // o: { leiste: html of the bar above the pages, datum, zoom: how large a sheet stands on this screen (GBBLATT.zoom) }
  function html(H, bilder, o = {}) {
    const n = H.seiten.length,
      REST =
        '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><pattern id="rest" width="2.200" height="2.200" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="2.200" height="2.200" fill="#fff"/><path d="M0 0V2.200" stroke="#8b867b" stroke-width=".500"/></pattern></defs></svg>';
    const ph = H.phasen,
      rh = Math.min(44, 250 / Math.max(1, ph.length));
    const S = H.seiten.map((s, i) => {
      if (s.titel) return `<section class="seite">${s.html}</section>`;
      const reg =
        s.phasen && ph.length > 1
          ? ph
              .map(
                (p, k) =>
                  `<span class="reg${s.phasen.includes(p) ? ' an' : ''}" style="top:${(22 + k * rh).toFixed(1)}mm;height:${(rh - 1).toFixed(1)}mm">${esc(kurz(p, rh - 4))}</span>`
              )
              .join('')
          : '';
      const rechts = s.nrn
        ? `Schritt ${s.nrn.length > 1 ? s.nrn[0] + ' und ' + s.nrn[1] : s.nrn[0]} von ${H.W.schritte.length}`
        : s.abschnitt || '';
      return `<section class="seite"${s.id ? ` id="${s.id}"` : ''}><div class="kopf"><span>${esc(H.name)}</span><span>${esc(rechts)}</span></div><div class="inhaltsbereich">${s.html}</div>${reg}<div class="fuss"><span>Bauheft${H.o.datum ? ', Stand ' + esc(H.o.datum) : ''}. Planungshilfe, keine Statik.</span><b>${i + 1}</b></div></section>`;
    });
    const doc = S.join('\n').replace(
      /\{\{B:([a-z0-9]+)\}\}/g,
      (_, k) => bilder.get(k) || `<p class="lei">Bild ${esc(k)} fehlt.</p>`
    );
    void n;
    // (o.zoom: a window of its own, opened on this device. A file somebody keeps is as wide as a sheet wherever it is opened)
    return `<!doctype html><html lang="de"${o.zoom ? ` style="--gp-z:${o.zoom}"` : ''}><head><meta charset="utf-8"><meta name="viewport" content="${o.zoom ? 'width=device-width,initial-scale=1,viewport-fit=cover' : 'width=840'}"><title>Bauheft – ${esc(H.name)}</title><style>${CSS}</style></head><body>${o.leiste || ''}${REST}\n${doc}</body></html>`;
  }
  return { plane, html, breite, zeilen, CSS, HOCH, BREIT, SCHRITT, GBHEFTBILD };
})();
if (typeof window !== 'undefined') window.GBHEFTSEITEN = GBHEFTSEITEN;
