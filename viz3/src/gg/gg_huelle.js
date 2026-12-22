// ===================== echt-bauen umbau: „Fenster und Türen“ of a building of today in the workplace's properties (GGHUELLE) =====================
// Falko, 22.12.2026: „Umbauten in jeglicher Form“ at his real buildings. A small plan of the building's walls as they stand, north up: a
// tap on a wall offers what can be set there – a window with its width and sill, a door –, a tap on an opening chooses it – wider,
// narrower, higher or lower sill, 10 cm to either side, closed –, and it is dragged along its wall. An opening of today that is closed
// stays on the plan, dashed: a tap opens it again. What does not fit is grey and says why (gbau/gb_huelle_rein.js). Every change is one
// step of „Rückgängig“ in this draft (GBAU.bestand('oeff', …)); gbau/gb_huelle.js builds the walls anew at once, inside and out.
//   GGHUELLE.setze(key, c)     a building's change as a whole (null: as today)      GGHUELLE.c(key)  the draft's change
//   GGHUELLE.dazu(key, w, art, a, b, s?, h?) → id    aendere(key, id, vals)    schliesse(key, id)    wieder(key, id)
//   GGHUELLE.durch(id)  a room built on to a building of today: its passage into it, and durchgang(id, 'offen' | 'tuer' | null) sets it –
//                       the opening belongs to the house's wall; the room's back wall follows (gbau/gb_anbau.js)
// The roof's overhang over a wall can be cut back here too – where something is built on (gbau/gb_passung.js then fits it to that wall).
import { GBAU } from '../gbau/gb_modus.js';
import { GBBEST } from '../gbau/gb_bestand.js';
import { GBHUELLE } from '../gbau/gb_huelle.js';
import { GBHREIN } from '../gbau/gb_huelle_rein.js';
import { GBHWERK } from '../gbau/gb_huelle_werk.js';
import { GPLAN } from '../gplan/gplan.js';
import { GPSUN } from '../gplan/gplan_sun.js';
import { GGHUSCHAU } from './gg_huelle_schau.js';
export const GGHUELLE = (() => {
  const R = GBHREIN,
    de = (v, n = 2) => (+v).toFixed(n).replace('.', ','),
    esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]),
    f1 = v => (+v).toFixed(1);
  // key: the building looked at; id: the opening chosen; neu: the place tapped { w, a }; br: the sill for new windows (over the floor);
  // zieht: the drag going on
  const S = { key: '', id: null, neu: null, br: null, zieht: null, gezogen: 0 };
  let GGr = null;
  const VB = 288;
  const c = k => ((GBAU.state.best || {}).oeff || {})[k] || null;
  function setze(k, ch) {
    const U = Object.assign({}, (GBAU.state.best || {}).oeff || {});
    if (ch) U[k] = ch;
    else delete U[k];
    return GBAU.bestand('oeff', Object.keys(U).length ? U : null);
  }
  function dazu(k, w, art, a, b, s, h) {
    const r = R.dazu(c(k), GBHUELLE.waende(k), w, art, a, b, s, h);
    return r && setze(k, r.c) ? r.id : null;
  }
  function aendere(k, id, vals) {
    const r = R.aendere(c(k), GBHUELLE.waende(k), id, vals);
    return r && setze(k, r.c) ? r.id : null;
  }
  const schliesse = (k, id) => {
    const r = R.schliesse(c(k), GBHUELLE.waende(k), id);
    return !!r && setze(k, r.c);
  };
  const wieder = (k, id) => {
    const r = R.wieder(c(k), GBHUELLE.waende(k), id);
    return !!r && setze(k, r.c);
  };
  function ueberstand(k, w, m) {
    const r = R.ueberstand(c(k), GBHUELLE.waende(k), w, m);
    return !!r && setze(k, r.c);
  }
  // ---------------- the passage of a room built on into a building of today ----------------
  function durch(id) {
    const it = GBAU.state.items.find(q => q.id === id),
      B = it && GBAU.built(it),
      f = B && B.facts.anbau,
      k = it && it.o.an;
    if (!f || f.art !== 'raum' || !k || !GBHUELLE.kann(k)) return null;
    // the middle of the room's back wall, and the wall of the house it stands at
    const az = (it.az * Math.PI) / 180,
      hd = B.o.d / 2,
      p = GBHUELLE.wandBei(k, it.x + hd * Math.cos(az), it.y - hd * Math.sin(az));
    if (!p) return null;
    const W = GBHUELLE.waende(k).find(q => q.id === p.w),
      st = R.stand(c(k), GBHUELLE.waende(k)),
      halb = B.o.w / 2 - R.RAND,
      e = st.find(q => q.w === p.w && R.istTuer(q.art) && Math.abs(q.a - p.a) + q.b / 2 <= halb + 0.02) || null,
      ue = (GBHUELLE.waende(k).dach || {})[p.w];
    return {
      k,
      W,
      st,
      a: p.a,
      halb,
      e,
      // (a joint before the house's overhang: the two walls do not touch)
      frei: p.ab > 0.12,
      ueber: ue,
      kurz: ((c(k) || {}).dach || {})[p.w],
      jetzt: e ? (e.art === 'durch' ? 'offen' : 'tuer') : '',
    };
  }
  // the place for a passage: as near to the room's middle as the house's wall is free, inside the room's back wall
  function durchOrt(D, art, b) {
    const H = R.hoehen(D.W, art);
    if (H.h - D.W.zf < R.TUERH) return null;
    let best = null;
    for (const [p0, p1] of R.frei(D.W, R.belegt(D.st, D.W.id), b, D.W.zf, H.h, true)) {
      const lo = Math.max(p0, D.a - D.halb + b / 2),
        hi = Math.min(p1, D.a + D.halb - b / 2);
      if (lo > hi + 1e-9) continue;
      const q = Math.max(lo, Math.min(hi, D.a));
      if (best === null || Math.abs(q - D.a) < Math.abs(best - D.a)) best = q;
    }
    return best;
  }
  function durchgang(id, was) {
    const D = durch(id);
    if (!D || D.frei) return false;
    const art = was === 'offen' ? 'durch' : was === 'tuer' ? 'dtuer' : null;
    if (D.e) {
      if (!art) return schliesse(D.k, D.e.id);
      if (D.jetzt === was) return false;
      return aendere(D.k, D.e.id, { art }) !== null;
    }
    if (!art) return false;
    for (const b of [0.9, 0.8]) {
      const a = durchOrt(D, art, b);
      if (a !== null) return dazu(D.k, D.W.id, art, a, b) !== null;
    }
    return false;
  }
  function durchHtml(id) {
    const D = durch(id);
    if (!D) return '';
    const n = GBBEST.name(D.k);
    if (D.frei)
      return D.ueber && (D.kurz || D.ueber) > 0.1
        ? `<p class="gb-hint">Kein Durchgang: der Raum steht mit einer Fuge vor dem Dachüberstand. Wird der Überstand hier gekürzt, rückt der Raum ans Haus.</p><div class="gg-akt"><button type="button" class="gg-btn sm" data-anbau="haus-kurz" title="Den Dachüberstand vom ${esc(n)} über dieser Wand auf 5 cm zurückschneiden">Dachüberstand kürzen</button></div>`
        : '<p class="gb-hint">Kein Durchgang: der Raum steht mit einer Fuge vor dem Haus.</p>';
    const platzDa = D.e || [0.9, 0.8].some(b => durchOrt(D, 'dtuer', b) !== null),
      heute = D.e && !D.e.neu;
    let h = `<div class="gb-row"><label>Durchgang</label><div class="gb-chips">${[
      ['', heute ? 'schließen' : 'keiner', 'Die Wand zwischen Raum und Haus ist geschlossen'],
      ['offen', 'offen', 'Eine Öffnung durch beide Wände, mit Futter und Sturz'],
      ['tuer', 'mit Tür', 'Eine Tür in der Hauswand, die in den Raum aufgeht'],
    ]
      .map(
        ([v, name, ti]) =>
          `<button type="button" data-anbau="haus" data-v="${v}" aria-pressed="${D.jetzt === v ? 'true' : 'false'}"${v && !platzDa ? ' disabled' : ''} title="${esc(ti)}">${name}</button>`
      )
      .join('')}</div></div>`;
    if (heute) h += `<p class="gb-hint">Durch die Tür von heute geht es vom ${esc(n)} in den Raum.</p>`;
    else if (!platzDa) {
      const H = R.hoehen(D.W, 'dtuer');
      h += `<p class="gb-hint">Für einen Durchgang ist hier kein Platz. ${esc(R.grund(D.W, R.belegt(D.st, D.W.id), 'dtuer', 0.8, D.W.zf, H.h, D.a))}</p>`;
    } else if (D.e)
      h += GBHWERK.rat(D.W, D.e, Infinity)
        .map(z => `<p class="gb-hint">${esc(z.text)}</p>`)
        .join('');
    return h;
  }
  function durchKlick(id, d) {
    if (d.anbau === 'haus-kurz') {
      const D = durch(id);
      if (D) ueberstand(D.k, D.W.id, 0.05);
    } else durchgang(id, d.v || null);
    if (GGr) GGr.neu();
  }
  // ---------------- the small plan ----------------
  const RICHT = ['Nord', 'Nordost', 'Ost', 'Südost', 'Süd', 'Südwest', 'West', 'Nordwest'],
    KURZ = ['N', 'NO', 'O', 'SO', 'S', 'SW', 'W', 'NW'];
  const nach = W => Math.round((GPSUN.wahr((Math.atan2(W.n[0], W.n[1]) * 180) / Math.PI) + 360) / 45) % 8; // (lage: true)
  const blick = W => RICHT[nach(W)];
  // the walls on the page: turned to the nearest quarter with north up, scaled to the panel
  function bild(L) {
    const w0 = L[0],
      len = Math.hypot(w0.b[0] - w0.a[0], w0.b[1] - w0.a[1]),
      e = [(w0.b[0] - w0.a[0]) / len, (w0.b[1] - w0.a[1]) / len],
      th = Math.atan2(e[1], e[0]),
      q = Math.round(th / (Math.PI / 2)) * (Math.PI / 2) - th,
      cs = Math.cos(q),
      sn = Math.sin(q),
      dreh = p => [p[0] * cs - p[1] * sn, -(p[0] * sn + p[1] * cs)],
      P = L.flatMap(W => [dreh(W.a), dreh(W.b)]),
      x0 = Math.min(...P.map(p => p[0])),
      x1 = Math.max(...P.map(p => p[0])),
      y0 = Math.min(...P.map(p => p[1])),
      y1 = Math.max(...P.map(p => p[1])),
      rand = 34,
      k = Math.min(58, (VB - 2 * rand) / (x1 - x0), 210 / (y1 - y0)),
      H = Math.round((y1 - y0) * k + 2 * rand),
      ox = VB / 2 - ((x0 + x1) / 2) * k,
      oy = H / 2 - ((y0 + y1) / 2) * k;
    return {
      k,
      H,
      at: p => {
        const d = dreh(p);
        return [ox + d[0] * k, oy + d[1] * k];
      },
      vek: v => dreh(v),
    };
  }
  // a stretch a0..a1 of a wall on the page as a line with its direction and its way out
  function strecke(M, W, a0, a1) {
    const L = W.a1 - W.a0,
      pt = a => [W.a[0] + ((W.b[0] - W.a[0]) * (a - W.a0)) / L, W.a[1] + ((W.b[1] - W.a[1]) * (a - W.a0)) / L];
    return { p: M.at(pt(a0)), q: M.at(pt(a1)), n: M.vek(W.n), pt };
  }
  const linie = (s, cls, u = 0) =>
    `<line class="${cls}" x1="${f1(s.p[0] + s.n[0] * u)}" y1="${f1(s.p[1] + s.n[1] * u)}" x2="${f1(s.q[0] + s.n[0] * u)}" y2="${f1(s.q[1] + s.n[1] * u)}"/>`;
  function zeichen(M, W, e, on) {
    const s = strecke(M, W, e.a - e.b / 2, e.a + e.b / 2);
    let h = linie(s, 'gg-hu-luecke');
    if (e.art === 'tuer' || e.art === 'dtuer') {
      const p = e.band === 1 ? s.q : s.p,
        z = e.band === 1 ? s.p : s.q,
        r = e.b * M.k,
        q = [p[0] + s.n[0] * r, p[1] + s.n[1] * r],
        sw = (q[0] - p[0]) * (z[1] - p[1]) - (q[1] - p[1]) * (z[0] - p[0]) > 0 ? 1 : 0;
      h += `<path class="gg-oe-blatt" d="M${f1(p[0])},${f1(p[1])} L${f1(q[0])},${f1(q[1])}"/><path class="gg-oe-bogen" d="M${f1(q[0])},${f1(q[1])} A${f1(r)},${f1(r)} 0 0 ${sw} ${f1(z[0])},${f1(z[1])}"/>`;
    } else h += linie(s, e.art === 'durch' ? 'gg-hu-durch' : 'gg-hu-glas');
    return `<g class="gg-hu-o${on ? ' on' : ''}${e.neu ? ' neu' : ''}" data-hu-i="${esc(e.id)}">${h}${linie(s, 'gg-hu-griff')}<title>${esc(R.name(e))} ${de(e.b)} m${e.neu ? ' (neu)' : ' (von heute)'}</title></g>`;
  }
  function plan(k, L, st) {
    const M = bild(L);
    let h = `<svg class="gg-oe-plan gg-hu-plan" viewBox="0 0 ${VB} ${M.H}" role="group" aria-label="Die Wände von oben, Norden ist oben">`;
    for (const W of L) {
      const s = strecke(M, W, W.a0, W.a1),
        mi = strecke(M, W, (W.a0 + W.a1) / 2, (W.a0 + W.a1) / 2),
        aus = 20;
      h += linie(s, 'gg-hu-wand');
      // what stands before it inside
      for (const q of W.innen)
        if (q.z0 < W.zf + 1.2)
          h += `<g>${linie(strecke(M, W, q.a0, q.a1), 'gg-hu-steht', -6)}<title>${esc('Innen steht hier ' + q.name)}</title></g>`;
      h += `<g class="gg-hu-w" data-hu-w="${W.id}">${linie(s, 'gg-hu-hit')}<title>${esc(blick(W))}seite: hier einsetzen</title></g>`;
      h += `<text class="gg-oe-txt" x="${f1(mi.p[0] + mi.n[0] * aus)}" y="${f1(mi.p[1] + mi.n[1] * aus + 3.5)}">${KURZ[nach(W)]}</text>`;
    }
    const zu = new Set((c(k) || {}).zu || []);
    for (const W of L)
      for (const o of W.ops)
        if (zu.has(o.id)) {
          const s = strecke(M, W, o.a0, o.a1);
          h += `<g class="gg-hu-o alt${S.id === o.id ? ' on' : ''}" data-hu-i="${esc(o.id)}">${linie(s, 'gg-hu-zu')}${linie(s, 'gg-hu-griff')}<title>${o.art === 'tuer' ? 'Tür' : 'Fenster'} von heute – im Entwurf geschlossen</title></g>`;
        }
    for (const e of st)
      h += zeichen(
        M,
        L.find(W => W.id === e.w),
        e,
        e.id === S.id
      );
    if (S.neu) {
      const W = L.find(q => q.id === S.neu.w),
        s = W && strecke(M, W, S.neu.a, S.neu.a);
      if (s)
        h += `<g class="gg-oe-neu"><circle cx="${f1(s.p[0])}" cy="${f1(s.p[1])}" r="8"/><path d="M${f1(s.p[0] - 4)},${f1(s.p[1])} h8 M${f1(s.p[0])},${f1(s.p[1] - 4)} v8"/></g>`;
    }
    return h + '</svg>';
  }
  // ---------------- what is said and offered ----------------
  const chip = (attr, text, on, zu, title) =>
    `<button type="button" ${attr}${on ? ' aria-pressed="true"' : ''}${zu ? ' disabled' : ''}${title ? ` title="${esc(title)}"` : ''}>${esc(text)}</button>`;
  const BR = [
    [0.12, 'bodentief'],
    [0.5, '0,50 m'],
    [0.95, '0,95 m'],
    [1.2, '1,20 m'],
    [1.4, '1,40 m'],
  ];
  // the sills a wall allows: at least 35 cm of glass under the head
  const bruest = W => BR.filter(([v]) => (R.hoehen(W, 'fenster').h || 0) - W.zf - v > 0.35);
  function reiheNeu(L, st) {
    const W = L.find(q => q.id === S.neu.w),
      bel = R.belegt(st, W.id),
      BL = bruest(W);
    if (S.br === null || !BL.some(([v]) => v === S.br))
      S.br = BL.some(([v]) => v === 0.95) ? 0.95 : BL[BL.length - 1][0];
    const zeile = (art, name) => {
      const H = R.hoehen(W, art, S.br),
        tuer = art !== 'fenster';
      let h = `<div class="gb-row"><label>${name}</label><div class="gb-chips">`,
        warum = '';
      for (const b of R.ARTEN[art].b) {
        const zuNiedrig = tuer && H.h - W.zf < R.TUERH,
          p = zuNiedrig ? null : R.platz(W, bel, b, tuer ? W.zf : H.s, H.h, tuer, S.neu.a),
          g = p === null || Math.abs(p - S.neu.a) > 0.6 ? R.grund(W, bel, art, b, H.s, H.h, S.neu.a) : '';
        if (p === null && !warum) warum = g;
        h += chip(`data-hu-neu="${art}" data-b="${b}"`, de(b) + ' m', false, p === null, p === null ? g : '');
      }
      h += '</div></div>';
      return (
        h +
        (warum && R.ARTEN[art].b.every(b => zuBreit(W, bel, art, b)) ? `<p class="gg-oe-hin">${esc(warum)}</p>` : '')
      );
    };
    const zuBreit = (W2, bel2, art, b) => {
      const H = R.hoehen(W2, art, S.br),
        tuer = art !== 'fenster';
      return (tuer && H.h - W2.zf < R.TUERH) || R.platz(W2, bel2, b, tuer ? W2.zf : H.s, H.h, tuer, S.neu.a) === null;
    };
    let h = `<p class="gg-oe-wo">Hier einsetzen (${blick(W)}seite, Wand ${de(R.laenge(W))} m):</p>`;
    h += zeile('fenster', 'Fenster');
    h += `<div class="gb-row"><label>Brüstung</label><div class="gb-chips">${BL.map(([v, n]) => chip(`data-hu-br="${v}"`, n, v === S.br, false, 'Höhe der Fensterbank über dem Fußboden')).join('')}</div></div>`;
    h += zeile('tuer', 'Tür');
    return h;
  }
  function reiheWahl(k, L, st) {
    const e = st.find(q => q.id === S.id);
    if (!e) {
      // one of today that is closed in this draft
      const W = L.find(q => q.ops.some(o => o.id === S.id));
      if (!W) return '';
      const o = W.ops.find(q => q.id === S.id);
      return `<p class="gg-oe-wo"><b>${o.art === 'tuer' ? 'Tür' : 'Fenster'} von heute</b> ${de(o.a1 - o.a0)} m · ${blick(W)}seite – im Entwurf geschlossen</p><div class="gg-akt"><button type="button" class="gg-btn sm" data-hu-auf="1">${GGr.ic('undo', 14)}Wieder öffnen</button></div>${GGHUSCHAU.html(k, S.id)}`;
    }
    const W = L.find(q => q.id === e.w),
      tuer = R.istTuer(e.art),
      bel = R.belegt(st, e.w, e.id),
      p = (b, s, a) => R.platz(W, bel, b, tuer ? W.zf : s, e.h, tuer, a);
    let h = `<p class="gg-oe-wo"><b>${esc(R.name(e))}</b> ${de(e.b)} × ${de(e.h - (tuer ? W.zf : e.s))} m · ${blick(W)}seite${e.neu ? (e.von ? ' · versetzt' : ' · neu') : ' · von heute'}</p>`;
    const breiten = [...new Set(R.ARTEN[e.art].b.concat(+e.b.toFixed(2)))].sort((x, y) => x - y);
    h += `<div class="gb-row"><label>Breite</label><div class="gb-chips">${breiten.map(b => chip(`data-hu-b="${b}"`, de(b) + ' m', Math.abs(b - e.b) < 0.005, p(b, e.s, e.a) === null, p(b, e.s, e.a) === null ? R.grund(W, bel, e.art, b, e.s, e.h, e.a) : '')).join('')}</div></div>`;
    if (!tuer) {
      const v0 = e.s - W.zf,
        BL = bruest(W).filter(([v]) => e.h - W.zf - v > 0.35);
      if (!BL.some(([v]) => Math.abs(v - v0) < 0.02)) BL.push([v0, de(v0) + ' m']);
      BL.sort((x, y) => x[0] - y[0]);
      h += `<div class="gb-row"><label>Brüstung</label><div class="gb-chips">${BL.map(([v, n]) => chip(`data-hu-s="${v}"`, n, Math.abs(v - v0) < 0.02, p(e.b, W.zf + v, e.a) === null, p(e.b, W.zf + v, e.a) === null ? R.grund(W, bel, e.art, e.b, W.zf + v, e.h, e.a) : 'Höhe der Fensterbank über dem Fußboden')).join('')}</div></div>`;
    }
    // 10 cm along the wall, as one sees the small plan
    const M = bild(L),
      s = strecke(M, W, e.a, e.a + 1),
      dx = s.q[0] - s.p[0],
      dy = s.q[1] - s.p[1],
      hor = Math.abs(dx) > Math.abs(dy),
      vor = hor ? (dx > 0 ? 1 : -1) : dy > 0 ? 1 : -1, // +a runs right or down on the page
      kann = d => {
        const q = p(e.b, e.s, e.a + d);
        return (
          q !== null && Math.abs(q - e.a) > 0.004 && Math.sign(q - e.a) === Math.sign(d) && Math.abs(q - e.a) < 0.5
        );
      };
    h += '<div class="gg-akt">';
    h += `<button type="button" class="gg-btn sm" data-hu-d="${-0.1 * vor}"${kann(-0.1 * vor) ? '' : ' disabled'} title="10 cm ${hor ? 'nach links' : 'nach oben'} im kleinen Plan">${hor ? '◀' : '▲'} 10 cm</button>`;
    h += `<button type="button" class="gg-btn sm" data-hu-d="${0.1 * vor}"${kann(0.1 * vor) ? '' : ' disabled'} title="10 cm ${hor ? 'nach rechts' : 'nach unten'} im kleinen Plan">10 cm ${hor ? '▶' : '▼'}</button>`;
    if (e.art === 'tuer' && e.neu)
      h += `<button type="button" class="gg-btn sm" data-hu-band="1" title="Die Bänder an die andere Seite – die Tür geht dann andersherum auf">Anschlag wechseln</button>`;
    h += `<button type="button" class="gg-btn sm" data-hu-zu="1" title="${e.neu && !e.von ? 'Diese Öffnung doch nicht machen' : 'Öffnung schließen – die Wand wird dort wieder verschalt'}">${GGr.ic('trash', 14)}${e.neu && !e.von ? 'Entfernen' : 'Schließen'}</button>`;
    if (e.von)
      h += `<button type="button" class="gg-btn sm" data-hu-heim="1" title="Wieder an seinen Platz von heute">${GGr.ic('undo', 14)}Wie heute</button>`;
    return h + '</div>' + rat(W, e) + (e.neu ? GGHUSCHAU.html(k, e.id) : '');
  }
  // the roof's overhang, wall by wall: as today, half, cut back to the wall
  function reiheDach(L, ch) {
    const D = L.dach,
      jetzt = (ch && ch.dach) || {};
    if (!D) return '';
    let h = `<details class="gg-mehr gg-falt" data-falt="eig:huelle-dach"${GGr.falt.offen('eig:huelle-dach') ? ' open' : ''}><summary><span class="gg-falt-n">Dachüberstand kürzen</span>${Object.keys(jetzt).length ? ` <span class="gg-falt-w">${Object.keys(jetzt).length === 1 ? 'eine Seite' : Object.keys(jetzt).length + ' Seiten'}</span>` : ''}</summary>`;
    for (const w of Object.keys(D)) {
      const W = L.find(q => q.id === w),
        wahl = [null, ...[0.25, 0.05].filter(v => v < D[w] - 0.05)];
      if (!W || wahl.length < 2) continue;
      h += `<div class="gb-row"><label>${blick(W)}</label><div class="gb-chips">${wahl
        .map(v =>
          chip(
            `data-hu-ue="${w}" data-v="${v == null ? '' : v}"`,
            v == null ? `heute ${de(D[w] * 100, 0)} cm` : de(v * 100, 0) + ' cm',
            v == null ? !(w in jetzt) : Math.abs((jetzt[w] || 0) - v) < 0.005
          )
        )
        .join('')}</div></div>`;
    }
    return (
      h +
      '<p class="gg-oe-hin">Der Überstand hält Regen von der Wand. Nur dort kürzen, wo ein Anbau anschließt – und vorher nachsehen, ob die Sparren das zulassen.</p></details>'
    );
  }
  // what a carpenter would say about it, in one or two sentences
  const rat = (W, e) =>
    GBHWERK.rat(W, e, grenze(W))
      .map(z => `<p class="gg-oe-hin${z.warn ? ' warn' : ''}">${esc(z.text)}</p>`)
      .join('');
  // how far the plot's boundary is from a wall, straight out (metres; Infinity: not known)
  function grenze(W) {
    const G = GPLAN.site ? GPLAN.site() : null,
      B = (G && G.boundary) || [],
      m = [(W.a[0] + W.b[0]) / 2, (W.a[1] + W.b[1]) / 2];
    let best = Infinity;
    for (let i = 0; i < B.length; i++) {
      const p = B[i],
        q = B[(i + 1) % B.length],
        d = [q[0] - p[0], q[1] - p[1]],
        den = W.n[0] * d[1] - W.n[1] * d[0];
      if (Math.abs(den) < 1e-9) continue;
      const t = ((p[0] - m[0]) * d[1] - (p[1] - m[1]) * d[0]) / den,
        u = ((p[0] - m[0]) * W.n[1] - (p[1] - m[1]) * W.n[0]) / den;
      if (t > -0.5 && u >= 0 && u <= 1) best = Math.min(best, Math.max(0, t));
    }
    return best;
  }
  const fuer = s =>
    !!s && s.art === 'bestand' && GBHUELLE.kann(s.id) && !GBBEST.weg(s.id) && !(GBBEST.fehlt && GBBEST.fehlt(s.id));
  function wert(s) {
    if (!fuer(s)) return '';
    const st = R.stand(c(s.id), GBHUELLE.waende(s.id)),
      ch = c(s.id),
      n = ch
        ? ch.neu.length + ch.zu.filter(id => !ch.neu.some(e => e.von === id)).length + Object.keys(ch.dach || {}).length
        : 0;
    return R.text(st) + (n ? ` · ${n} geändert` : '');
  }
  function html(s) {
    const k = s.id,
      L = GBHUELLE.waende(k);
    if (!L || !GGr) return '';
    if (S.key !== k) Object.assign(S, { key: k, id: null, neu: null, br: null });
    const ch = c(k),
      st = R.stand(ch, L);
    if (S.id !== null && !st.some(e => e.id === S.id) && !((ch && ch.zu) || []).includes(S.id)) S.id = null;
    let h = plan(k, L, st);
    h += S.neu
      ? reiheNeu(L, st)
      : S.id !== null
        ? reiheWahl(k, L, st)
        : '<p class="gg-oe-hin">Wand antippen: Fenster oder Tür einsetzen. Öffnung antippen: ändern oder schließen – oder an der Wand entlang ziehen.</p>';
    h += reiheDach(L, ch);
    if (ch) {
      const Z = GBHUELLE.liste({ [k]: ch })[0];
      h += `<p class="gg-fein" data-hu-bedarf>${esc(`Material etwa ${Z.eur} €, Arbeit etwa ${Z.std} Stunden (angenommen). Die Liste steht in „Plan & Listen“.`)}</p>`;
      h += `<div class="gg-akt"><button type="button" class="gg-btn sm" data-hu-alles="1" title="Alle Öffnungen dieses Gebäudes wieder wie heute">${GGr.ic('undo', 14)}Alles wie heute</button></div>`;
    }
    return h;
  }
  // the place along a wall under the pointer, in 5 cm steps
  function ort(svg, L, w, ev) {
    const r = svg.getBoundingClientRect(),
      sk = VB / (r.width || VB),
      x = (ev.clientX - r.left) * sk,
      y = (ev.clientY - r.top) * sk,
      W = L.find(q => q.id === w),
      s = strecke(bild(L), W, W.a0, W.a1),
      d = [s.q[0] - s.p[0], s.q[1] - s.p[1]],
      t = ((x - s.p[0]) * d[0] + (y - s.p[1]) * d[1]) / (d[0] * d[0] + d[1] * d[1]);
    return Math.round((W.a0 + t * (W.a1 - W.a0)) * 20) / 20;
  }
  const idVon = v => (/^\d+$/.test(v) ? +v : v);
  function klick(t, s, ev) {
    if (!fuer(s)) return;
    const k = s.id,
      L = GBHUELLE.waende(k),
      b = t.closest('button'),
      svg = t.closest('svg.gg-hu-plan');
    if (b) {
      const d = b.dataset,
        e = R.stand(c(k), L).find(q => q.id === S.id);
      let id;
      if (d.huSchau) return void GGHUSCHAU.klick(b, k);
      if (d.huBr) S.br = +d.huBr;
      else if (d.huUe) ueberstand(k, d.huUe, d.v ? +d.v : null);
      else if (d.huNeu && S.neu) {
        const W = L.find(q => q.id === S.neu.w),
          H = R.hoehen(W, d.huNeu, S.br);
        id = dazu(k, S.neu.w, d.huNeu, S.neu.a, +d.b, H.s, H.h);
        if (id !== null) Object.assign(S, { neu: null, id });
      } else if (d.huAlles) {
        setze(k, null);
        Object.assign(S, { id: null, neu: null });
      } else if (d.huAuf) wieder(k, S.id);
      else if (!e) return;
      else if (d.huB) id = aendere(k, S.id, { b: +d.huB });
      else if (d.huS) id = aendere(k, S.id, { s: L.find(q => q.id === e.w).zf + +d.huS });
      else if (d.huD) id = aendere(k, S.id, { a: e.a + +d.huD });
      else if (d.huBand) id = aendere(k, S.id, { band: e.band === 1 ? 0 : 1 });
      else if (d.huHeim) {
        const von = e.von;
        if (wieder(k, von)) S.id = von;
      } else if (d.huZu) {
        const von = e.von;
        if (schliesse(k, S.id)) S.id = e.neu ? von || null : S.id;
      } else return;
      if (id != null) S.id = id;
    } else if (svg) {
      if (performance.now() - S.gezogen < 400) return;
      const o = t.closest('[data-hu-i]'),
        w = t.closest('[data-hu-w]');
      if (o) Object.assign(S, { id: idVon(o.dataset.huI), neu: null });
      else if (w && ev) Object.assign(S, { neu: { w: w.dataset.huW, a: ort(svg, L, w.dataset.huW, ev) }, id: null });
      else Object.assign(S, { id: null, neu: null });
    } else return;
    if (GGr) GGr.neu();
  }
  // ---------------- dragging an opening along its wall ----------------
  function greif(ev) {
    const g = ev.target && ev.target.closest ? ev.target.closest('.gg-hu-plan [data-hu-i]:not(.alt)') : null;
    if (!g || ev.button > 0 || S.zieht) return;
    const L = GBHUELLE.waende(S.key),
      st = R.stand(c(S.key), L),
      e = st.find(q => q.id === idVon(g.dataset.huI)),
      svg = g.closest('svg');
    if (!e) return;
    S.zieht = {
      g,
      svg,
      L,
      e,
      W: L.find(q => q.id === e.w),
      bel: R.belegt(st, e.w, e.id),
      a: e.a,
      da: ort(svg, L, e.w, ev) - e.a,
    };
    g.classList.add('zieht');
    try {
      g.setPointerCapture(ev.pointerId);
    } catch (er) {}
  }
  function zieh(ev) {
    const Z = S.zieht;
    if (!Z) return;
    const e = Z.e,
      tuer = R.istTuer(e.art),
      p = R.platz(Z.W, Z.bel, e.b, tuer ? Z.W.zf : e.s, e.h, tuer, ort(Z.svg, Z.L, e.w, ev) - Z.da);
    if (p === null) return;
    Z.a = p;
    const M = bild(Z.L),
      s = strecke(M, Z.W, e.a, p);
    Z.g.setAttribute('transform', `translate(${f1(s.q[0] - s.p[0])},${f1(s.q[1] - s.p[1])})`);
    ev.preventDefault();
  }
  function los(ev) {
    const Z = S.zieht;
    if (!Z) return;
    S.zieht = null;
    try {
      Z.g.releasePointerCapture(ev.pointerId);
    } catch (e) {}
    Z.g.classList.remove('zieht');
    if (ev.type === 'pointerup' && Math.abs(Z.a - Z.e.a) > 0.02) {
      S.gezogen = performance.now();
      const id = aendere(S.key, Z.e.id, { a: Z.a });
      if (id !== null) Object.assign(S, { id, neu: null });
      else Z.g.removeAttribute('transform');
      if (GGr) GGr.neu();
    } else Z.g.removeAttribute('transform');
  }
  (window.GGQ = window.GGQ || []).push(GG => {
    GGr = GG;
    GG.eigenschaften.teil({ id: 'huelle', order: 11.4, fuer, falt: { name: 'Fenster und Türen', wert }, html, klick });
    // (in the capture phase: the frame keeps the pointer events of its panels to itself)
    document.addEventListener('pointerdown', greif, true);
    document.addEventListener('pointermove', zieh, true);
    document.addEventListener('pointerup', los, true);
    document.addEventListener('pointercancel', los, true);
  });
  return {
    c,
    setze,
    dazu,
    aendere,
    schliesse,
    wieder,
    ueberstand,
    durch,
    durchgang,
    durchHtml,
    durchKlick,
    grenze,
    get zustand() {
      return { key: S.key, id: S.id, neu: S.neu, br: S.br };
    },
    // for tests and other modules: choose an opening, or a place on a wall
    waehle(id) {
      Object.assign(S, { id, neu: null });
      if (GGr) GGr.neu();
    },
  };
})();
window.GGHUELLE = GGHUELLE;
