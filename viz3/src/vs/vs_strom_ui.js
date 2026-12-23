// ===================== natur-strom 8: what flows here (VSSUI) – the electrician's section in the properties =====================
// Falko, 22.12.2026: „Hier möchte ich verstehen, wie das funktioniert“. A chosen device or cable shows what a meter would show, how the modules are joined
// (plus red, minus black, the volts adding up against what the input bears), what the place brings month by month, what a station starts and what not –
// each with one sentence and a „Warum?“. Registered through window.GGQ; nothing runs until something electrical is chosen.
//   VSSUI.html(id)      the section for a thing of the plan (also for the panel „Versorgung“)      VSSUI.klick(target, id) → true when it was one of its buttons
//   VSSUI.messwerte(N, id)   a cable: volts in and out, the numbers (gg/gg_versorgung.js shows it for a chosen line)
//   VSSUI.plaetze(id)   the best places for these modules, shown in the section
import { GBAU } from '../gbau/gb_modus.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { GPLAN } from '../gplan/gplan.js';
import { GPSUN } from '../gplan/gplan_sun.js';
import { VSKERN } from './vs_kern.js';
import { VSTROM } from './vs_strom.js';
import { VSELEK } from './vs_strom_rein.js';
import { VSPSTROM } from './vs_produkte_strom.js';
import { VSORTE } from './vs_strom_orte.js';
import { VSSONNE } from './vs_strom_sonne.js';
export const VSSUI = (() => {
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]),
    de = VSELEK.de,
    MON = 'JFMAMJJASOND';
  const U = { plaetze: null, nach: 'winter' };
  const item = id => GBAU.state.items.find(q => q.id === id),
    graph = () => VSKERN.netz(GBAU.state.items, GPLAN.site(), { wahr: GPSUN.wahr });
  const FARBE = ['var(--gg-okfg)', 'var(--gg-warnfg)', 'var(--gg-badfg)'];
  const warum = (t, k) =>
    t ? `<details class="vs-w" data-k="${k || ''}"><summary>Warum?</summary><p>${esc(t)}</p></details>` : '';
  const satz = (lv, t, w) => `<p class="vs-satz" style="--c:${FARBE[lv]}">${esc(t)}</p>${warum(w)}`;
  const tafel = L =>
    `<dl class="vs-messen">${L.map(([n, v]) => `<div><dt>${esc(n)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;
  // twelve bars, December marked: the year at one glance
  function balken(M, name) {
    const mx = Math.max(...M, 1);
    return `<svg class="vs-jahr" viewBox="0 -9 240 83" role="img" aria-label="${esc(name)}">${M.map((v, i) => {
      const h = (v / mx) * 48,
        w = i === 10 || i === 11 || i === 0;
      return `<rect x="${i * 20 + 2}" y="${56 - h}" width="16" height="${h}" rx="2" class="${w ? 'w' : ''}"/><text x="${i * 20 + 10}" y="68">${MON[i]}</text><text class="z" x="${i * 20 + 10}" y="${52 - h}">${v < 9.5 ? de(v, v < 2 ? 1 : 0) : de(v)}</text>`;
    }).join('')}</svg>`;
  }
  // how the modules are joined: rows of blocks, the wire through each row, the rows meeting at the input with its scale of volts
  function plan(s) {
    const n = s.n,
      par = s.par,
      bw = Math.min(30, 128 / n - 6),
      zh = 34,
      H = Math.max(par * zh + 30, 74),
      x0 = 14,
      xe = 190,
      S = s.S,
      E = s.E,
      zy = r => 18 + r * zh + (H - 30 - par * zh) / 2;
    let g = '';
    for (let r = 0; r < par; r++) {
      const y = zy(r);
      g += `<path class="m" d="M${x0 - 8} ${y + 10}H${x0}"/><path class="m" d="M${x0 - 8} ${y + 10}V${H - 8}H${xe}"/>`;
      for (let i = 0; i < n; i++) {
        const x = x0 + i * (bw + 6);
        g += `<rect class="mod" x="${x}" y="${y}" width="${bw}" height="20" rx="1.5"/><path class="zell" d="M${x + bw / 3} ${y}v20M${x + (2 * bw) / 3} ${y}v20M${x} ${y + 10}h${bw}"/>`;
        if (i < n - 1) g += `<path class="v" d="M${x + bw} ${y + 10}h6"/>`;
      }
      const xr = x0 + n * (bw + 6) - 6;
      g += `<path class="p" d="M${xr} ${y + 10}H${xe - 14}V${zy(0) + 10}H${xe}"/><text x="${xr + 4}" y="${y + 5}">${n > 1 ? `${n} × ${de(s.M.vmp)} V` : `${de(S.vmp)} V`}</text>`;
    }
    g += `<rect class="ger" x="${xe}" y="8" width="58" height="${H - 12}" rx="4"/>`;
    if (E) {
      // the scale: what the input bears, where the modules lie on a summer noon and on a frosty morning
      const top = Math.max(E.v[1] * 1.25, S.vocKalt * 1.05),
        y = v => H - 12 - (v / top) * (H - 26),
        zu = S.vocKalt > E.v[1];
      g += `<rect class="ok" x="${xe + 8}" y="${y(E.v[1])}" width="10" height="${y(Math.max(E.v[0], E.start || 0)) - y(E.v[1])}"/><path class="gr" d="M${xe + 5} ${y(E.v[1])}h16"/><text x="${xe + 23}" y="${y(E.v[1]) + 3}">${de(E.v[1])} V</text>`;
      g += `<path class="${zu ? 'bad' : 'kalt'}" d="M${xe + 3} ${y(S.vocKalt)}l5 -3v6z"/><path class="warm" d="M${xe + 3} ${y(S.vmpWarm)}l5 -3v6z"/>`;
    } else g += `<text x="${xe + 8}" y="${H / 2 + 2}">offen</text>`;
    return `<svg class="vs-plan" viewBox="0 0 250 ${H}" role="img" aria-label="${n} in Reihe, ${par} nebeneinander">${g}</svg>${
      E
        ? '<p class="vs-leg"><i class="kalt"></i>Frostmorgen <i class="warm"></i>Sommermittag <i class="ok"></i>erlaubt</p>'
        : ''
    }`;
  }
  // what one can buy for it, with price and page
  function produkte(it, o, T) {
    const L = (T.vs.produkte || []).map(k => [k, VSPSTROM.finde(k)]).filter(e => e[1]);
    if (L.length < 2) return '';
    // v25-menue: in the workplace the section „Versorgung“ right above holds this very choice – here only where its prices and numbers come from
    if (window.GG && window.GG.on) return quelle(VSPSTROM.finde(o.produkt));
    const ST = { 1: 'günstig', 2: 'solide', 3: 'sehr gut' };
    return `<div class="vs-prod" role="group" aria-label="Produkt">${L.map(
      ([k, q]) =>
        `<button type="button" data-vs-prod="${k}" aria-pressed="${o.produkt === k}"><b>${ST[q.stufe]}</b><span>${esc(q.name)}</span><small>${de(q.preis)} €${q.text ? ` · ${esc(q.text)}` : ''}</small></button>`
    ).join('')}</div>${quelle(VSPSTROM.finde(o.produkt))}`;
  }
  const seite = u => (/^https?:\/\/(?:www\.)?([^/]+)/.exec(u) || [])[1] || 'Quelle';
  const quelle = q =>
    q
      ? `<p class="vs-q">Preis ${esc(q.stand)}${q.ann.includes('preis') ? ' (Annahme)' : ''}, Werte: ${q.quelle.map(u => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(seite(u))}</a>`).join(', ')}</p>`
      : '';
  // a cable as the meter sees it: the volts that go in, those that arrive (the wedge: what the wire keeps for itself as heat), then the numbers
  function messwerte(N, id) {
    const e = N.kanten.find(q => q.id === id),
      m = e && ['pv', 'dc12', 'dc48', 'ac230'].includes(e.netz) ? VSTROM.messen(N, id) : null;
    if (!m) return '';
    const f = VSTROM.fluss(N, e),
      L = VSELEK.leitung(e.laenge, f.i, f.u, e.q),
      an = Math.max(0, f.u - L.du),
      k = Math.min(1, L.proz / 12), // (a drop of 12 % fills the picture)
      y = 6 + k * 22;
    return (
      `<div class="vs-strom"><svg class="vs-kabel" viewBox="0 0 240 44" role="img" aria-label="Spannung am Anfang und am Ende"><path class="soll" d="M0 6H240V34H0z"/><path style="fill:${FARBE[m.lv]}" d="M0 6L240 ${y}V34H0z"/><text x="6" y="24">${de(f.u, f.u < 100 ? 1 : 0)} V</text><text x="234" y="${Math.max(24, y + 8)}" text-anchor="end">${de(an, f.u < 100 ? 1 : 0)} V</text></svg>` +
      satz(m.lv, m.text, m.warum) +
      tafel(m.werte) +
      '</div>'
    );
  }
  // ---------------------------------------------------------------- what a station starts ----------------------------------------------------------------
  const GERAETE = [
    { name: 'Licht, Handy, Laptop', w: 120, motor: 'elektronik' },
    { name: 'Kühlschrank', w: 90, motor: 'induktion' },
    { name: 'Wasserkocher', w: 2000, motor: 'ohm' },
    { name: 'Gartenpumpe', w: 700, motor: 'induktion' },
    { name: 'Handkreissäge', w: 1200, motor: 'universal' },
    { name: 'Tischkreissäge', w: 1800, motor: 'induktion' },
    { name: 'Dickenhobel', w: 1800, motor: 'universal' },
  ];
  function laeuft(w) {
    const L = GERAETE.map(g => [g, VSELEK.anlauf(g, { ac: w.ac, spitze: w.spitze })]),
      S = VSELEK.sauna(6),
      nutz = w.kwh * (w.dod ?? 0.9);
    return (
      `<ul class="vs-lauf">${L.map(([g, e]) => `<li style="--c:${FARBE[e.lv]}" title="${esc(e.text)}"><b>${esc(g.name)}</b><span>${e.lv > 1 ? 'nein' : e.lv ? 'mit Sanftanlauf' : g.w >= 700 ? `${de((nutz * 1000) / g.w, 1)} h am Stück` : 'ja'}</span></li>`).join('')}</ul>` +
      `<details class="vs-w"><summary>Und die Sauna?</summary><p>Ein elektrischer Ofen für 6 m³ hat ${de(S.kw)} kW und braucht für einen Abend rund ${de(S.kwh, 1)} kWh und Drehstrom. Hier sind ${de(nutz, 1)} kWh nutzbar. Dieselbe Wärme steckt in ${de(S.holzKg, 1)} kg trockener Buche. Darum heizt Holz die Sauna und Strom macht das Licht.</p></details>`
    );
  }
  // ---------------------------------------------------------------- the best places ----------------------------------------------------------------
  function liste(it, o) {
    const P = U.plaetze && U.plaetze.id === it.id ? U.plaetze.L : null;
    if (!P) return `<button type="button" class="gg-btn sm" data-vs-suche>Besten Platz suchen</button>`;
    const mx = Math.max(...P.map(p => (U.nach === 'jahr' ? p.kwh : p.winter)), 1);
    return (
      `<div class="gb-row"><label>Gut für</label><div class="gb-chips">${[
        ['winter', 'den Winter'],
        ['jahr', 'das ganze Jahr'],
      ]
        .map(([k, n]) => `<button type="button" data-vs-nach="${k}" aria-pressed="${U.nach === k}">${n}</button>`)
        .join('')}</div></div><ol class="vs-orte">` +
      P.slice(0, 6)
        .map((p, i) => {
          const da = Math.hypot(p.x - it.x, p.y - it.y) < 0.6;
          return `<li><button type="button" data-vs-ort="${i}"${da ? ' class="on"' : ''}><span class="vs-b" style="width:${Math.round(((U.nach === 'jahr' ? p.kwh : p.winter) / mx) * 100)}%"></span><b>${esc(p.titel)}</b><small>${de(p.kwh)} kWh im Jahr, ${de(p.dez)} im Dezember${p.frei < 0.9 ? ` · Schatten nimmt ${de((1 - p.frei) * 100)} %` : ''}</small></button></li>`;
        })
        .join('') +
      `</ol>` +
      warum(
        `Gerechnet mit der Sonne jeder Stunde im Jahr, den Häusern, den Bäumen mit und ohne Laub und dem Wetter der Jahre 1991 bis 2020. Im Winter zählt vor allem freier Himmel nach Süden: Die Sonne steht mittags nur 16 Grad hoch.`
      )
    );
  }
  function html(id) {
    const it = item(id);
    if (!it) return '';
    const T = GBKAT.typ(it.typ),
      o = GBKAT.opts(it.typ, it.o),
      N = graph(),
      k = N.knoten.get(id),
      m = VSTROM.messen(N, id);
    let h = '';
    if (it.typ === 'vs-modul' || it.typ === 'vs-falt') {
      const E = VSORTE.ertrag(it);
      if (E)
        h +=
          `<div class="vs-gross"><span><b>${de(E.jahr)}</b> kWh im Jahr</span><span><b>${de(E.dez, E.dez < 9.5 ? 1 : 0)}</b> im Dezember</span></div>` +
          balken(E.monat, 'Ertrag je Monat in Kilowattstunden') +
          `<p class="vs-wo">${{ dach: 'Auf dem Dach', wand: 'An der Wand', boden: 'Auf dem Gestell' }[E.ort] || 'Aufgestellt'}, ${de(E.neig || 40)}° geneigt, schaut nach ${VSSONNE.richtung(E.front)}${E.frei < 0.97 ? `. Schatten nimmt ${de((1 - E.frei) * 100)} %` : ', kein Schatten'}.${E.reihe > 0.04 ? ` Im Dezember nimmt die Reihe davor ${de(E.reihe * 100)} %. Ab ${de(E.weit)} m Abstand stehen beide in der Sonne.` : ''}</p>`;
      const s = k && VSTROM.schaltung(N, k);
      if (s) h += plan(s);
      if (m) h += satz(m.lv, m.text, m.warum) + tafel(m.werte);
      if (it.typ === 'vs-modul') h += liste(it, o);
    } else if (k && k.w && k.w.kwh) {
      h += tafel(m.werte) + laeuft(k.w) + warum(m.warum);
    } else if (m) h += satz(m.lv, m.text, m.warum) + tafel(m.werte);
    for (const w of VSTROM.pruefe(N).filter(w => w.wo === id && !(m && w.text.endsWith(m.text))))
      h += satz(w.lv, w.text, w.warum);
    if (T.vs) h += produkte(it, o, T);
    return `<div class="vs-strom">${h}</div>`;
  }
  function plaetze(id) {
    const it = item(id);
    if (!it) return [];
    const o = GBKAT.opts(it.typ, it.o);
    // (its own shade and its own place do not count)
    U.plaetze = { id, L: VSORTE.suche({ zahl: +o.anz, produkt: o.produkt, nach: U.nach, ohne: id }) };
    return U.plaetze.L;
  }
  function klick(t, id) {
    const b = t && t.closest && t.closest('button');
    if (!b) return false;
    const d = b.dataset;
    if (d.vsProd) GBAU.setOpt(id, 'produkt', d.vsProd);
    else if ('vsSuche' in d) plaetze(id);
    else if (d.vsNach) {
      U.nach = d.vsNach;
      plaetze(id);
    } else if (d.vsOrt) {
      const p = U.plaetze && U.plaetze.L[+d.vsOrt];
      // (lying down on the roof comes by itself: VSORTE.anlegen)
      if (p) GBAU.versetze(id, { x: p.x, y: p.y, az: p.az, o: p.o });
    } else return false;
    return true;
  }
  (window.GGQ = window.GGQ || []).push(GG => {
    GG.eigenschaften.teil({
      id: 'strom',
      order: 13,
      fuer: s => {
        if (!s || s.art !== 'bau') return false;
        const it = item(s.id),
          T = it && GBKAT.typ(it.typ);
        return (
          !!T &&
          ((T.vs && T.vs.gewerk === 'strom') ||
            (it.typ === 'leitung' && ['pv', 'dc12', 'dc48', 'ac230'].includes(GBKAT.opts('leitung', it.o).netz)))
        );
      },
      html: s => html(s.id),
      klick(t, s) {
        if (klick(t, s.id)) GG.neu();
      },
    });
  });
  return { html, messwerte, klick, plaetze, graph, GERAETE };
})();
window.VSSUI = VSSUI;
