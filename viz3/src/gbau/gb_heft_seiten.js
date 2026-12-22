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
  const titel2 = (t, neben = '') => ({
    h: 11.5,
    mit: true,
    html: `<h3 class="ab"><span>${esc(t)}</span>${neben ? `<small>${esc(neben)}</small>` : ''}</h3>`,
  });
  const luft = h => ({ h, html: `<div style="height:${h}mm"></div>`, luft: true });
  // blocks → pages: [{ html }]; a heading never stays alone at the foot
  function fluss(B, hoch) {
    const S = [];
    let cur = null,
      y = 0,
      tab = null;
    const neu = () => {
      cur = { html: '' };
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
      if (b.luft && y === 0) continue;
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
    return `${e.n} × ${e.p.name}${m ? ', ' + m : ''}${e.p.kg >= 25 && e.p.lager !== 'schuett' && !e.p.hilf ? `, ${de(e.p.kg, 0)} kg` : ''}`;
  };
  function teileListe(T, w) {
    // in two columns where the names are short enough
    const zwei = w >= 96 && T.length > 2,
      sw = zwei ? (w - 4) / 2 : w,
      n = T.map(e => zeilen(teilText(e), sw - 9, 10));
    if (zwei) {
      const k = Math.ceil(T.length / 2);
      let h = 0;
      for (let i = 0; i < k; i++) h += Math.max(n[i], n[i + k] || 0) * LK + 1.7;
      return { h, zwei, k };
    }
    return { h: n.reduce((s, q) => s + q * LK + 1.7, 0), zwei, k: T.length };
  }
  function schrittBlock(s, P, bilder) {
    const T = teileVon(P, s),
      wz = (s.werkzeug || []).join(', '),
      mt = (s.material || []).join(', '),
      weg = (s.nimmt || []).length
        ? [...new Set(s.nimmt.map(id => P.von.get(id)).filter(Boolean))]
            .map(p => p.name + (p.n > 1 ? ` (${p.nr})` : ''))
            .join(', ')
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
    const baue = (hoch, wahl) => {
      const mitte = hoch - kopf - fh - 1.5;
      for (const wr of wahl) {
        const wl = BREIT - wr - 5,
          tl = teileListe(T, wl),
          th = textHoehe(s, wr);
        if (th > mitte) continue;
        const bh = mitte - (T.length ? tl.h + 2.5 : 0);
        if (bh < 60) continue;
        return { hoch, mitte, wl, wr, tl, bh: Math.min(bh, 118) };
      }
      return null;
    };
    let L = baue(SCHRITT, [64, 70, 76, 82, 88, 94]),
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
      leute = Math.max(1, Math.min(6, s.leute || 1));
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
      h = 11.2,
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
        [a0, a1] = e.pos.mass.enden || [0, 0],
        l0 = a0 > 0 ? s2 : 0,
        l1 = a0 < 0 ? s2 : 0,
        r0 = a1 < 0 ? s2 : 0,
        r1 = a1 > 0 ? s2 : 0;
      s += `<path d="M${f(x + l1)} .4L${f(x + w - r0)} .4L${f(x + w - r1)} ${h - 0.4}L${f(x + l0)} ${h - 0.4}Z" fill="${g.brett ? '#fbf3e4' : '#f7e7cc'}" stroke="#141414" stroke-width=".4"/>`;
      const m = x + w / 2,
        t = cm(e.l);
      if (w >= 9)
        s += `<rect x="${f(m - (String(e.pos.nr).length > 1 ? 3.1 : 2.5))}" y="1" width="${String(e.pos.nr).length > 1 ? 6.2 : 5}" height="4.7" rx="2.35" fill="#fff" stroke="#141414" stroke-width=".3"/><text x="${f(m)}" y="4.6" class="bl m f">${esc(e.pos.nr)}</text><text x="${f(m)}" y="9.8" class="bl m">${t}</text>`;
      else s += `<text x="${f(m)}" y="6.9" class="bl m f">${esc(e.pos.nr)}</text>`;
      x += w + GBHEFT.BLATT * k;
    }
    const rw = b.rest * k;
    if (rw > 19)
      s += `<rect x="${f(X + b.L * k - rw / 2 - 9)}" y="2.900" width="18" height="5.300" fill="#fff"/><text x="${f(X + b.L * k - rw / 2)}" y="6.900" class="bl m">Rest ${de(b.rest / 10, 0)}</text>`;
    return `<svg class="bar" viewBox="0 0 ${BREIT} ${h}" style="height:${h}mm" role="img" aria-label="${esc(b.mal + ' mal ' + de(b.L / 1000) + ' m: ' + b.stuecke.map(e => e.pos.nr + ' ' + cm(e.l)).join(', '))}">${s}</svg>`;
  }
  const grad = v => de(Math.abs(v), 1) + '°';
  function endenText(M) {
    const [a, b] = M.enden || [0, 0];
    if (!a && !b) return 'gerade';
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
        `Jedes Stück hat eine Nummer. Dieselbe Nummer steht im Bild und im Schritt, in dem es gebraucht wird. Schreibt sie nach dem Sägen mit Bleistift auf das Holz. Alle Längen in Zentimetern, gemessen an der langen Kante.`
      ),
      abs(
        `Der Sägeplan kommt mit ${SP.staebe} Hölzern von 4, 5 und 6 m Länge aus (zusammen ${de(SP.kauf / 1000, 0)} m für ${SP.n} Stücke). Am Anfang jedes Holzes fällt ein Zentimeter weg, damit das Ende gerade ist, jeder Schnitt kostet ${GBHEFT.BLATT} mm. Schraffiert ist, was übrig bleibt: ${de((SP.rest / SP.kauf) * 100, 0)} %.`,
        { nach: 4 }
      ),
    ];
    const max = Math.max(6000, ...SP.gruppen.flatMap(g => g.staebe.map(b => b.L)));
    SP.gruppen.forEach((g, i) => {
      if (i) B.push(luft(4));
      B.push(titel2(g.name, `${g.n} Stück · ${GBHEFT.stangen(g.zahl)}`));
      const reihen = g.pos.map(p => ({
        zellen: [
          { h: nrBlase(p), t: '', n: 1 },
          p.name,
          p.n,
          { t: cm(p.mass.l), f: 1 },
          endenText(p.mass),
          schritteText(p.schritte),
        ],
      }));
      B.push(
        ...tabelle(
          'z' + i,
          [
            { w: 12, t: 'Nr.' },
            { w: 56, t: 'Teil' },
            { w: 16, t: 'Stück', r: 1 },
            { w: 24, t: 'Länge cm', r: 1 },
            { w: 52, t: '  Enden' },
            { w: 20, t: 'Schritt' },
          ],
          reihen
        )
      );
      B.push(luft(2.5));
      for (const b of GBHEFT.gleiche(g.staebe))
        B.push({ h: 12.8, html: `<div style="height:12.8mm">${balkenBild(g, b, max)}</div>` });
      if (g.staebe.some(b => b.sonder))
        B.push(
          abs('Überlänge: beim Sägewerk bestellen oder über einem Auflager stoßen und vorher einen Zimmermann fragen.')
        );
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
      if (B.length) B.push(luft(4));
      B.push(titel2(NAME[l] || l));
      B.push(
        ...tabelle(
          't' + l,
          [
            { w: 12, t: 'Nr.' },
            { w: 66, t: 'Teil' },
            { w: 16, t: 'Stück', r: 1 },
            { w: 46, t: '  Maße' },
            { w: 20, t: 'je kg', r: 1 },
            { w: 20, t: '  Schritt' },
          ],
          L.map(p => ({
            zellen: [
              { h: nrBlase(p), t: '', n: 1 },
              p.name,
              p.n,
              { t: massText(p, true), h: '&nbsp; ' + esc(massText(p, true)), ein: 3 },
              p.kg >= 1 ? 'etwa ' + de(p.kg, 0) : '',
              { t: schritteText(p.schritte), h: '&nbsp; ' + schritteText(p.schritte) },
            ],
          }))
        )
      );
    }
    const HI = P.liste.filter(p => p.hilf);
    if (HI.length) {
      B.push(luft(4), titel2('Nur für die Bauzeit', 'im Bild blaugrau, mit Buchstaben'));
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
              {
                t: p.mass.art === 'stab' && p.mass.l > 500 && p.lager === 'holz' ? massText(p) : '',
                h: '&nbsp; ' + (p.mass.art === 'stab' && p.mass.l > 500 && p.lager === 'holz' ? esc(massText(p)) : ''),
              },
              schritteText(p.schritte),
            ],
          }))
        )
      );
    }
    return B;
  }
  // ---------------------------------------------------------------- the whole booklet ----------------------------------------------------------------
  function plane(B, W, o = {}) {
    const P = GBHEFT.positionen(W),
      SP = GBHEFT.saege(P),
      WZ = GBHEFT.werkzeug(W),
      EK = GBHEFT.einkauf(B, W, P, SP),
      AB = GBHEFT.ablauf(W),
      SZ = GBHEFTSZENE.fuer(B, W, P),
      f = B.facts || {},
      bilder = [],
      seiten = [], // { abschnitt, html, register }
      INHALT = [];
    const name = o.name || W.name || f.name || 'Bau';
    const dazu = (id, titel, blocks, reg) => {
      const S = fluss(blocks, HOCH - 14.5);
      INHALT.push([titel, seiten.length + 1]);
      S.forEach((s, i) =>
        seiten.push({
          abschnitt: titel,
          register: reg || '',
          html: `<h1 class="st">${esc(titel)}${i ? ' <small>Fortsetzung</small>' : ''}</h1>${s.html}`,
          id: i ? '' : id,
        })
      );
    };
    // ---- title
    bilder.push({ key: 'titel', art: 'titel', mm: [BREIT, 122], titel: 'Der fertige Bau' });
    const gr =
        B.o && B.o.w && B.o.d && !f.linie
          ? `${de(B.o.w, 2)} × ${de(B.o.d, 2)} m`
          : f.linie && B.o
            ? `${de(B.o.w, 1)} m lang`
            : '',
      wort = ['', 'allein', 'zu zweit', 'zu dritt', 'zu viert', 'zu fünft', 'zu sechst'],
      E = [
        ['Größe', gr, f.first ? `höchster Punkt ${de(f.first, 2)} m` : ''],
        [
          'Schritte',
          String(W.schritte.length),
          `in ${AB.phasen.length} ${AB.phasen.length === 1 ? 'Abschnitt' : 'Abschnitten'}`,
        ],
        [
          'Arbeit',
          `rund ${de(AB.min / 60, 0)} Std.`,
          `etwa ${AB.tage} ${AB.tage === 1 ? 'Tag' : 'Tage'} ${wort[AB.leute] || ''} (angenommen)`,
        ],
        SP.n ? ['Holz', `${de(SP.kauf / 1000, 0)} m`, `${SP.n} Stücke aus ${SP.staebe} Hölzern`] : null,
        EK.alles
          ? [
              'Material',
              `rund ${eur(EK.alles)}`,
              EK.eigen < EK.alles ? `mit eigenem Holz rund ${eur(EK.eigen)}` : 'grober Richtwert 2026',
            ]
          : null,
      ].filter(e => e && e[1]);
    seiten.push({
      titel: true,
      html:
        `<div class="deckel"><p class="marke">Bauheft</p><h1>${esc(name)}</h1><p class="unter">${esc([o.ort, o.entwurf, o.datum ? 'Stand ' + o.datum : ''].filter(Boolean).join(' · '))}</p></div>` +
        `<div class="bk" style="height:122mm">{{B:titel}}</div>` +
        `<div class="zahlen" style="grid-template-columns:repeat(${E.length},1fr)">${E.map(e => `<div><small>${e[0]}</small><b>${esc(e[1])}</b><span>${esc(e[2])}</span></div>`).join('')}</div>` +
        `<div class="hinweis">${IC.warnung}<p><b>Eine Planungshilfe aus dem Modell, keine Statik.</b> Bevor Holz und Glas bestellt werden, dieses Heft mit einem Zimmermann oder Statiker durchgehen: Fundamente, Balkenmaße, Schnee und alles Glas über Kopf. Ob der Bau erlaubt ist, sagt das Bauamt.</p></div>` +
        `<div class="felder"><span>Gebaut von</span><span>Beginn</span><span>Fertig</span></div>`,
    });
    // ---- how to read it, contents (filled in when all pages are known)
    const lese = seiten.length;
    seiten.push({ abschnitt: 'So liest du dieses Heft', html: '' });
    // ---- measure first
    const MS = GBHEFT.messen(B, W),
      artText = { modell: 'aus dem Modell', angenommen: 'angenommen', gemessen: 'gemessen' };
    dazu('messen', 'Bitte zuerst nachmessen', [
      abs(
        'Diese Angaben stecken im Plan. Was nicht gemessen ist, kann am Ort anders sein. Tragt eure Maße ein. Weicht etwas ab, erst den Plan am Rechner anpassen, dann Holz bestellen.',
        { nach: 4 }
      ),
      ...tabelle(
        'm',
        [
          { w: 74, t: 'Im Plan steht' },
          { w: 62, t: 'So messt ihr' },
          { w: 44, t: 'Am Ort gemessen' },
        ],
        MS.fragen.map(q => ({
          min: 17,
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
      ),
    ]);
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
        h: vh + 8,
        html: `<div class="paar" style="height:${vh + 8}mm"><figure><div class="bk" style="height:${vh}mm">{{B:vorn}}</div><figcaption>Von vorn</figcaption></figure><figure><div class="bk" style="height:${vh}mm">{{B:seite}}</div><figcaption>Von der Seite</figcaption></figure></div>`,
      });
      if (G)
        b.push({
          h: gh + 18,
          html: `<h3 class="ab"><span>Wo die Löcher hinkommen</span><small>Diagonalen je ${de(G.diag, 2)} m: gleich lang = rechtwinklig</small></h3><div class="bk" style="height:${gh}mm">${G.svg}</div>`,
        });
      dazu('masse', 'Maße', b);
    }
    // ---- the course
    dazu('ablauf', 'Ablauf', [
      abs(
        `${W.schritte.length} Schritte, zusammen rund ${de(AB.min / 60, 0)} Stunden für geübte Laien. Das sind etwa ${AB.tage} ${AB.tage === 1 ? 'Arbeitstag' : 'Arbeitstage'} zu ${AB.tag} Stunden${AB.warten ? `, dazu ${wartet(AB.warten)} Wartezeit` : ''}. Alle Zeiten sind angenommen.`,
        { nach: 4 }
      ),
      ...tabelle(
        'a',
        [
          { w: 10, t: 'Nr.', r: 1 },
          { w: 98, t: '  Schritt' },
          { w: 24, t: 'Zeit', r: 1 },
          { w: 20, t: 'Leute', r: 1 },
          { w: 28, t: '  fertig am' },
        ],
        AB.phasen.flatMap(q => [
          {
            k: 'phase',
            mit: true,
            zellen: [
              '',
              { t: q.name, h: '&nbsp; ' + esc(q.name), f: 1 },
              { t: dauer(q.min), f: 1 },
              '',
              q.warten ? { t: '+ ' + wartet(q.warten), h: '&nbsp; + ' + wartet(q.warten) } : '',
            ],
          },
          ...q.schritte.map(s => ({
            zellen: [
              s.nr,
              { t: s.titel, h: '&nbsp; ' + esc(s.titel), ein: 3 },
              dauer(s.minuten || 30),
              s.leute || 1,
              { t: '', h: '<i class="feld k"></i>' },
            ],
          })),
        ])
      ),
    ]);
    // ---- tools
    {
      const b = [
        { ...abs('Am Bauplatz gibt es keinen Strom. Diese Akkus am Abend vorher laden:', { nach: 1.5 }), mit: true },
        {
          h: zeilen(WZ.akku.join('  ·  '), BREIT - 14, 10.5, true) * LH + 7,
          html: `<div class="akku">${IC.akku}<p><b>${WZ.akku.map(esc).join(' · ') || 'keine'}</b></p></div>`,
        },
        abs(
          'Immer dabei: ' +
            WZ.schutz.join(', ') +
            ', Verbandkasten, Trinkwasser, geladenes Telefon (Notruf 112), Bleistift und dieses Heft.',
          {
            nach: 4,
            html: `<b>Immer dabei:</b> ${esc(WZ.schutz.join(', '))}, Verbandkasten, Trinkwasser, geladenes Telefon (Notruf 112), Bleistift und dieses Heft.`,
          }
        ),
      ];
      for (const g of WZ.gruppen) {
        b.push(titel2(g.name));
        // two tools beside each other
        const L = g.liste.map(e => ({
          t: e.name + (e.akku ? ' (Akku)' : ''),
          s: e.schritte.length > 8 ? 'fast immer' : 'Schritt ' + schritteText(e.schritte),
        }));
        for (let i = 0; i < Math.ceil(L.length / 2); i++) {
          const q = [L[i], L[i + Math.ceil(L.length / 2)]].map(e =>
              e ? { ...e, n: zeilen(e.t, 47, 10), m: zeilen(e.s, 30, 10) } : null
            ),
            h = Math.max(...q.filter(Boolean).map(e => Math.max(e.n, e.m))) * LK + 2.4;
          b.push({
            h,
            html: `<div class="wz" style="height:${h}mm">${q.map(e => (e ? `<i class="kast"></i><span>${esc(e.t)}</span><span class="lei">${esc(e.s)}</span>` : '')).join('')}</div>`,
          });
        }
        b.push(luft(2.5));
      }
      dazu('werkzeug', 'Werkzeug', b);
    }
    // ---- shopping
    {
      const b = [
        abs(
          EK.alles
            ? `Alles gekauft kostet das Material rund ${eur(EK.alles)}${EK.eigen < EK.alles ? `, mit Holz von der eigenen Säge rund ${eur(EK.eigen)}` : ''}. Das sind grobe Richtwerte von 2026 ohne Arbeit und ohne Lieferung. Wo kein Preis steht, ist die Position in der Reserve oder in einer anderen Zeile enthalten.`
            : 'Die Mengen kommen aus dem Plan. Preise beim Händler erfragen.',
          { nach: 4 }
        ),
      ];
      EK.gruppen.forEach((g, i) => {
        if (i) b.push(luft(3.5));
        b.push(titel2(g.name, g.eur >= 5 ? 'rund ' + eur(Math.round(g.eur / 10) * 10) : ''));
        b.push(
          ...tabelle(
            'e' + g.id,
            [
              { w: 8, t: '' },
              { w: 66, t: 'Was' },
              { w: 62, t: 'Menge' },
              { w: 24, t: 'Schritt' },
              { w: 20, t: 'Preis', r: 1 },
            ],
            g.zeilen.map(z => {
              const m = z.menge || 'nach Bedarf';
              return {
                zellen: [
                  { t: '', h: '<i class="kast"></i>', n: 1 },
                  z.was[0].toUpperCase() + z.was.slice(1),
                  {
                    t: m,
                    h: esc(m) + (z.genau ? `<br><small class="lei">${esc(z.genau)}</small>` : ''),
                    n: zeilen(m, 59.8, 10) + (z.genau ? zeilen(z.genau, 59.8, 10) : 0),
                  },
                  z.schritte.length > 6 ? 'mehrere' : schritteText(z.schritte),
                  z.eur == null || z.eur < 0.5
                    ? z.eur === 0 && /gebraucht|vorhanden/i.test(z.was)
                      ? 'vorhanden'
                      : ''
                    : eur(z.eur < 20 ? Math.max(1, z.eur) : Math.round(z.eur / 5) * 5),
                ],
              };
            })
          )
        );
      });
      dazu('einkauf', 'Einkauf', b);
    }
    // ---- cutting
    if (SP.n) dazu('zuschnitt', 'Zuschnitt und Sägeplan', zuschnitt(P, SP));
    const TS = teileSeiten(P);
    if (TS.length) dazu('teile', SP.n ? 'Alle anderen Teile' : 'Teile', TS);
    // ---- the steps: two on a page, in their order
    const BL = W.schritte.map(s => schrittBlock(s, P, bilder));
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
    // ---- care, notes
    {
      const b = [
        abs('Zum Abhaken in den ersten drei Jahren. Danach geht vieles von allein mit dem Blick beim Vorbeigehen.', {
          nach: 4,
        }),
      ];
      GBHEFT.pflege(B, W).forEach((z, i) => {
        if (i) b.push(luft(4));
        b.push(titel2(z.name, z.monate));
        b.push(
          ...tabelle(
            'p' + z.id,
            [
              { w: 147, t: '' },
              { w: 11, t: '1. J.' },
              { w: 11, t: '2. J.' },
              { w: 11, t: '3. J.' },
            ],
            z.liste.map(t => ({ zellen: [t, ...[1, 2, 3].map(() => ({ t: '', h: '<i class="kast"></i>', n: 1 }))] }))
          )
        );
      });
      dazu('pflege', 'Pflege im Lauf des Jahres', b);
      dazu('notizen', 'Notizen', [
        {
          h: 40,
          html: `<div class="tel" style="height:38mm">${['Zimmermann oder Statiker', 'Bauamt', 'Sägewerk, Holzhandel', 'Baustoffhandel, Kies und Beton'].map(t => `<p><span>${t}</span><i></i></p>`).join('')}</div>`,
        },
        { h: HOCH - 60, html: `<div class="linien" style="height:${HOCH - 62}mm"></div>` },
      ]);
    }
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
h3.ab{display:flex;justify-content:space-between;align-items:baseline;height:8.500mm;margin-bottom:3mm;border-bottom:.600mm solid #141414;font-size:12.500pt;line-height:8mm}h3.ab small{font-size:10pt;font-weight:400}
p b{font-weight:700}small,.lei{font-size:10pt}.lei{color:#4c4a45}
.z{display:grid;padding:1mm 0 1mm;border-bottom:.200mm solid #a9a59b;font-size:10pt;line-height:4.700mm}.z>span{padding-right:2.200mm;overflow-wrap:break-word;min-width:0}.z .r{text-align:right}.z .f{font-weight:700}.z.kopf{border-bottom:.350mm solid #141414;font-weight:700;white-space:pre;padding-bottom:1.200mm}.z.phase{background:#f1eee6;border-bottom-color:#141414}
.pn{display:inline-block;min-width:6.400mm;height:4.700mm;padding:0 1mm;border:.350mm solid #141414;border-radius:2.400mm;background:#fff;font-size:10pt;line-height:4mm;text-align:center;font-weight:700;vertical-align:top}.pn.h{border-radius:.900mm;border-style:dashed;min-width:5.400mm}
.kast{display:inline-block;width:4mm;height:4mm;border:.350mm solid #141414;vertical-align:-.600mm}.feld{display:block;height:9mm;border-bottom:.300mm solid #141414}.feld.k{height:4.200mm;margin-left:2mm}.art{font-style:normal;font-weight:700}.art.angenommen{border-bottom:.350mm dashed #141414}
.ok .ic{width:6mm;height:6mm}
.ic{display:inline-block;width:4.200mm;height:4.200mm;fill:#141414;vertical-align:-.700mm}.ic.li{fill:none;stroke:#141414;stroke-width:1.700;stroke-linecap:round;stroke-linejoin:round}.ic.dick{stroke-width:3}
.bild{display:block;width:100%;height:100%}.bild path{fill:none;stroke-linecap:round;stroke-linejoin:round}.bild defs path{stroke-linecap:butt}.bild .nr path{fill:none}.bild .nr text{font:700 29px Arial,'Liberation Sans',Helvetica,sans-serif;text-anchor:middle;fill:#141414}.bild .ort,.bild .mt{font:400 28.500px Arial,'Liberation Sans',Helvetica,sans-serif;text-anchor:middle;fill:#141414}.bild .ort{fill:#5d5a54;font-style:italic}.bild .mt.b{font-weight:700}
.bk{overflow:hidden}
.bar{display:block;width:100%}.bl{font:400 3.530px Arial,'Liberation Sans',Helvetica,sans-serif;fill:#141414}.bl.m{text-anchor:middle}.bl.f{font-weight:700}
.schritt{display:flex;flex-direction:column;overflow:hidden}.schritt+.schritt{margin-top:3mm;border-top:.250mm solid #a9a59b}
.schritt>header{display:flex;align-items:flex-start;gap:3.500mm;height:14.500mm;padding-top:1.500mm;flex:none}.schritt .gross{flex:none;min-width:12mm;height:10.500mm;padding:0 1.500mm;background:#141414;color:#fff;font-size:20pt;line-height:10.500mm;text-align:center;border-radius:1mm;letter-spacing:-.020em}
.schritt .t{flex:1;min-width:0}.schritt .t small{display:block;line-height:4.200mm;color:#4c4a45}.schritt h2{font-size:14.500pt;line-height:6.300mm;letter-spacing:-.005em;white-space:nowrap}
.meta{display:flex;align-items:center;gap:4mm;height:10.500mm;font-size:10.500pt;white-space:nowrap}.meta .ic{margin-right:1mm}.leute .ic{width:3mm;height:5mm;margin-right:.600mm;vertical-align:-1mm}.wt{font-weight:700}
.mitte{display:grid;gap:5mm;flex:none}.tx p{margin-bottom:2.600mm}.tx p>.ic{float:left;margin:.400mm 0 0}.tx p>span{display:block;margin-left:7mm}.tx .achtung{border:.350mm solid #141414;border-radius:1mm;padding:1.200mm 0 1.200mm 0}.tx .achtung .ic{margin-left:1.200mm}.tx .achtung span{margin-left:7mm;padding-right:1mm}
.spalten{display:grid;gap:6mm;margin-top:3mm;flex:1}
.teile{list-style:none;margin-top:2.500mm;font-size:10pt;line-height:4.700mm}.teile.zwei{display:grid;grid-template-columns:1fr 1fr;grid-auto-flow:column;column-gap:4mm}.teile li{display:grid;grid-template-columns:7.600mm 1fr;column-gap:1.400mm;margin-bottom:1.700mm}.teile .pn{justify-self:start}
.schritt>footer{display:flex;justify-content:space-between;align-items:flex-start;margin-top:auto;padding-top:1.600mm;border-top:.250mm solid #a9a59b;font-size:10pt;line-height:4.700mm;flex:none}.schritt>footer>div{width:${BREIT - 27}mm}.haken{display:flex;align-items:center;gap:2mm;font-size:10.500pt;height:6mm}.haken i{width:6mm;height:6mm;border:.450mm solid #141414;border-radius:.600mm}
.deckel{border-top:2.400mm solid #141414;padding-top:5mm;margin-bottom:4mm}.marke{font-size:13pt;font-weight:700;letter-spacing:.180em;text-transform:uppercase;line-height:7mm}.deckel h1{font-size:33pt;line-height:14mm;letter-spacing:-.022em;margin:1mm 0 1.500mm}.unter{font-size:12pt;line-height:6mm}
.zahlen{display:grid;gap:0;margin:5mm 0 6mm;border-top:.600mm solid #141414;border-bottom:.250mm solid #141414}.zahlen div{padding:2.500mm 2.500mm 2.800mm;border-left:.250mm solid #a9a59b}.zahlen div:first-child{border-left:0;padding-left:0}.zahlen small,.zahlen span{display:block;font-size:10pt;line-height:4.600mm}.zahlen b{display:block;font-size:13.500pt;line-height:7mm;letter-spacing:-.010em;white-space:nowrap}
.hinweis{display:grid;grid-template-columns:11mm 1fr;border:.450mm solid #141414;border-radius:1.200mm;padding:3mm}.hinweis .ic{width:7mm;height:7mm}.felder{display:grid;grid-template-columns:2fr 1fr 1fr;gap:6mm;margin-top:14mm}.felder span{border-top:.300mm solid #141414;padding-top:1mm;font-size:10pt}
.lese p{display:grid;grid-template-columns:18mm 1fr;min-height:9mm;margin-bottom:1.600mm;align-items:start}.lese .z{display:block;border:0;padding:0}.mus{width:12mm;height:7mm;display:block}.wort{margin-top:2.500mm;border-left:1.200mm solid #141414;padding-left:3mm}
.inhalt p{display:flex;align-items:baseline;line-height:6.200mm;font-size:11pt}.inhalt i{flex:1;border-bottom:.300mm dotted #141414;margin:0 2mm}.inhalt .ein{padding-left:7mm;line-height:5.400mm;font-size:10.500pt}.inhalt .ein b{font-weight:400}
.akku{display:grid;grid-template-columns:12mm 1fr;border:.450mm solid #141414;border-radius:1.200mm;padding:2mm 2mm 1.500mm;margin-bottom:3mm}.akku .ic{width:8mm;height:6mm}
.wz{display:grid;grid-template-columns:7mm 48mm 33mm 7mm 48mm 33mm;column-gap:.800mm;align-items:start;padding:.800mm 0 0;font-size:10pt;line-height:4.700mm;border-bottom:.200mm solid #a9a59b}
.paar{display:grid;grid-template-columns:88mm 88mm;gap:4mm}.paar figcaption{font-size:10pt;font-weight:700}
.tel p{display:flex;align-items:flex-end;height:9mm}.tel span{width:70mm}.tel i{flex:1;border-bottom:.300mm solid #141414}
.linien{background:repeating-linear-gradient(#fff 0,#fff 8.800mm,#b9b5ab 8.800mm,#b9b5ab 9mm)}
.leiste{position:sticky;top:0;z-index:5;display:flex;gap:10px;justify-content:center;flex-wrap:wrap;padding:10px;background:#141414;color:#fff;font:400 15px/1.300 system-ui,sans-serif;align-items:center}.leiste button{font:600 15px system-ui,sans-serif;min-height:40px;padding:8px 18px;border:0;border-radius:8px;background:#fff;color:#141414;cursor:pointer}.leiste button.haupt{background:#f0a35a}
@media print{body{background:#fff}.seite{margin:0;height:296.900mm}.seite:last-child{break-after:auto}.leiste{display:none!important}}`;
  // o: { leiste: html of the bar above the pages, datum }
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
                  `<span class="reg${s.phasen.includes(p) ? ' an' : ''}" style="top:${(22 + k * rh).toFixed(1)}mm;height:${(rh - 1).toFixed(1)}mm">${rh > 24 || breite(p, 10, true) < rh - 3 ? esc(p) : ''}</span>`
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
    return `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=840"><title>Bauheft – ${esc(H.name)}</title><style>${CSS}</style></head><body>${o.leiste || ''}${REST}\n${doc}</body></html>`;
  }
  return { plane, html, breite, zeilen, CSS, HOCH, BREIT, SCHRITT, GBHEFTBILD };
})();
if (typeof window !== 'undefined') window.GBHEFTSEITEN = GBHEFTSEITEN;
