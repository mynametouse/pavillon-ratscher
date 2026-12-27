// ===================== natur-werkstrom: „Strom“ in the sheet of the production (GGFSTROM) =====================
// Falko, 24.12.2026, 16:29: „… mit welcher Powerstation die Maschinen jeweils einzeln laufen könnten … wie viel Solarkraft brauchen wir dafür, um ohne Benzin … zumindest einige
// sinnvolle Zeit diese Maschinen bedienen zu können und auch die Fräse zukünftig“. One fold: what the generator burns for a board today and which station each machine would need;
// then the stations one by one – how long every machine runs on a full battery, what the sun brings in June, October and December, what it costs, and a button that sets it into the
// garden. The reckoning: fert/fert_strom.js.
//   GGFSTROM.wert(J)      the words beside the fold's name        .html(J)  what is in it        .klick(d, J)  a button with data-kraft → true: draw anew
//   GGFSTROM.plan(Q, n)   the devices and lines for the garden (GGVS.setze)
import { SAVE } from '../core/save.js';
import { FSTROM as F } from '../fert/fert_strom.js';
import { FABLAUF as A } from '../fert/fert_ablauf.js';
export const GGFSTROM = (() => {
  const { round, max } = Math;
  const KEY = 'pav-werkstrom-v1';
  if (!SAVE.keys().some(k => k.key === KEY))
    SAVE.key(KEY, {
      owner: 'Fertigung: woher der Strom kommt',
      kind: 'json',
      def: null,
      check: v => v === null || (!!v && typeof v === 'object' && F.QUELLEN.some(q => q.id === v.q)),
    });
  let gut = null;
  try {
    gut = SAVE.get(KEY);
  } catch (e) {
    console.warn('werkstrom', e);
  }
  // ids: what the button has set, so that the next one takes its place; echt: what its modules harvest where they stand { q, n, monat: [12] }
  const Z = { q: (gut && gut.q) || 'benzin', n: (gut && +gut.n) || 0, ids: [], echt: null };
  const merke = () => SAVE.set(KEY, { q: Z.q, n: Z.n });
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]),
    de = (v, n = 0) => v.toLocaleString('de-DE', { maximumFractionDigits: n }),
    geld = v => v.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €',
    rund = v => (v >= 1000 ? round(v / 50) * 50 : v >= 100 ? round(v / 10) * 10 : round(v)),
    zeit = h => (h >= 10 ? `${de(h)} Std.` : h >= 1 ? `${de(h, 1)} Std.` : `${de(round((h * 60) / 5) * 5)} Min.`),
    module = n => (n === 1 ? 'ein Modul' : `${n} Module`),
    halbe = d => {
      // days in halves: ½ Tag, 1½ Tagen
      const h = d < 5 ? max(0.5, round(d * 2) / 2) : round(d),
        g = Math.floor(h);
      return `${g || ''}${h > g ? '½' : ''} ${h > 1 ? 'Tagen' : 'Tag'}`;
    };
  const dinge = () => (window.GBAU && window.GBAU.state && window.GBAU.state.items) || [];
  // (taken back with „Rückgängig“ it counts no longer)
  const steht = r =>
    Z.echt && Z.echt.q === r.Q.id && Z.echt.n === r.n && Z.echt.ids.every(id => dinge().some(it => it.id === id));
  function rechne(J) {
    const r = F.rechne(J, { q: Z.q, n: Z.n });
    return steht(r) ? Object.assign(F.rechne(J, { q: Z.q, n: Z.n, ernte: Z.echt.monat }), { echt: true }) : r;
  }
  // the harvest at the place, with the shade of the trees (vs/vs_strom_orte.js)
  function miss(r) {
    const L = Z.ids.map(id => dinge().find(it => it.id === id)).filter(it => it && it.typ === 'vs-modul'),
      E = L.map(it => window.VSORTE && window.VSORTE.ertrag(it));
    Z.echt =
      L.length && E.every(e => e && e.monat)
        ? {
            q: r.Q.id,
            n: r.n,
            ids: L.map(it => it.id),
            monat: E[0].monat.map((v, m) => E.reduce((t, e) => t + e.monat[m], 0)),
          }
        : null;
  }
  const chips = (name, L) =>
    `<div class="ff-stufen ff-kc" style="grid-template-columns:repeat(${L.length},auto)" role="group" aria-label="${name}">${L.map(([k, t, an]) => `<button type="button" data-kraft="${k}" aria-pressed="${!!an}">${esc(t)}</button>`).join('')}</div>`;
  const liste = L => (L.length < 2 ? L.join('') : `${L.slice(0, -1).join(', ')} und ${L[L.length - 1]}`);
  function wert(J) {
    const r = rechne(J);
    return r.Q.art === 'benzin' ? `${de(r.b.liter, 1)} Liter Benzin je Brett` : `${r.Q.kurz}, ${module(r.n)}`;
  }
  // the machines one under the other: b 0 … 1 the bar, rechts what stands at its end, dazu a word under it
  const zeile = (name, b, rechts, dazu, lv = 0) =>
    `<li class="lv${lv}"><b>${esc(name)}</b>${b ? `<i style="--b:${round(max(0.02, b) * 100)}%"></i>` : '<em></em>'}<span>${rechts}</span>${dazu ? `<small>${dazu}</small>` : ''}</li>`;
  function heute(J, r) {
    const n = J.block.n,
      je = r.masch
        .filter(m => m.min)
        .map(m => Object.assign({}, m, { l: F.benzin((m.min / 60) * F.PAUSE, m.kwh) * J.durst }))
        .sort((a, b) => b.l - a.l),
      best = F.vorschlag(J),
      flott = J.cnc
        ? null
        : F.vorschlag(A.rechne(Object.assign({}, { B: J.B }, { wege: A.STUFEN.find(s => s.id === 'schnell').wege }))),
      satz = q =>
        `<b>${q.Q.art === 'fest' ? 'die feste Anlage' : `eine ${q.Q.name}`} mit ${q.n === 1 ? 'einem Modul' : `${q.n} Modulen`}</b>, rund ${de(rund(q.eur))} €`,
      nimm = (q, t) => `<button type="button" class="ff-link" data-kraft="nimm:${q.Q.id}:${q.n}">${t}</button>`,
      // (at the sander it is the vacuum that asks for it)
      ab = m =>
        m.ab
          ? `ab ${m.ab.Q.kurz}${m.ab.lv ? (m.id === 'exzenter' ? ', wenn der Sauger sanft anläuft' : ' mit Sanftanlauf') : ''}`
          : 'mit keiner davon',
      fr = r.masch.find(m => m.id === 'fraese'),
      kw = m => `${de(m.kw, 1)} kW${m.id === 'exzenter' || m.id === 'fraese' ? ' mit Sauger' : ''}, ${ab(m)}`,
      // V52 (Falko, 27.12.2026: „Reichen die solar module mit welcher power station?“): the answer first
      sonne = best && F.rechne(J, { q: best.Q.id, n: best.n }).monate;
    return `${
      best
        ? `<h5>Reicht die Sonne?</h5><p>Ja. Ganz ohne Benzin geht es mit einem Block an jedem Wochenende von April bis September, dafür braucht ihr ${satz(best)}. Im Schnitt reicht das an einem Wochenende ${liste(sonne.map(e => `im ${e.name} für ${de(Math.floor(e.wochenende))}`))} Bretter. ${nimm(best, 'Ansehen')}</p>`
        : ''
    }${
      flott && best && flott.eur < best.eur - 100
        ? `<p>Mit der Stufe „Schneller“ genügt ${satz(flott)}. Wer kürzer schleift, braucht auch weniger Strom. ${nimm(flott, 'Ansehen')}</p>`
        : ''
    }<p>In jedem Brett stecken rund <b>${de(r.b.liter, 1)} Liter Benzin</b>, das sind ${geld(r.b.eur)}. Für einen Block mit ${n} Brettern sind es ${de(rund(r.b.liter * n))} Liter. Der Generator läuft dafür auch, wenn gerade nichts schneidet.</p>
<h5>Liter je Brett, Leistung, kleinste Powerstation</h5><ul class="ff-kl">${je.map(m => zeile(m.name, m.l / je[0].l, `${de(m.l, 2)} l`, kw(m))).join('')}${fr.min ? '' : zeile('Portalfräse', 0, '', `später: ${kw(fr)}`)}</ul>`;
  }
  function station(J, r) {
    const { Q, n } = r,
      aus = r.masch.filter(m => m.lv > 1 && m.min).map(m => m.name),
      an = r.masch.filter(m => m.lv < 2 && m.min).map(m => m.name),
      fr = r.masch.find(m => m.id === 'fraese'),
      lang = max(...r.masch.filter(m => m.lv < 2 && m.id !== 'laser').map(m => m.std)),
      M = r.monate;
    const oben = r.ganz
      ? `Damit geht es <b>ganz ohne Benzin</b>, immer eine Maschine nach der anderen. Voll geladen reicht sie für ${r.ladung < 2 ? `${de(r.ladung, 1)}` : de(Math.floor(r.ladung))} Bretter.${fr.lv > 1 ? ' Für die Portalfräse ist sie zu schwach.' : ''}`
      : `Reicht für ${liste(an)}. ${liste(aus)} ${aus.length > 1 ? 'bleiben' : 'bleibt'} am Generator, der dann nur noch ${de(r.rest.liter, 1)} statt ${de(r.b.liter, 1)} Liter je Brett braucht. Solange er läuft, lädt er sie nebenbei.`;
    return `<p>${oben}</p>
${
  Q.module.length > 1
    ? chips(
        'Solarmodule',
        Q.module.map(k => [`n:${k}`, module(k), k === n])
      )
    : ''
}
<h5>So lange läuft jede Maschine mit vollem Akku</h5><ul class="ff-kl">${r.masch
      .slice()
      .sort((a, b) => a.lv - b.lv || a.std - b.std)
      .map(m =>
        m.lv > 1
          ? zeile(m.name, 0, 'zu schwach', '', 2)
          : zeile(
              m.name,
              Math.min(1, m.std / lang),
              zeit(m.std),
              m.lv ? (m.id === 'exzenter' ? 'mit einem Sauger, der sanft anläuft' : 'mit Sanftanlauf') : '',
              m.lv
            )
      )
      .join('')}</ul>
<table class="ff-tab ff-km"><thead><tr><td></td>${M.map(e => `<td>${e.name}</td>`).join('')}</tr></thead><tbody><tr><td>Leerer Akku wieder voll nach</td>${M.map(e => `<td>${halbe(e.voll)}</td>`).join('')}</tr><tr><td>Bretter an einem Wochenende${r.ganz ? '' : ', nur Handgeräte'}</td>${M.map(e => `<td>${de(Math.floor(e.wochenende))}</td>`).join('')}</tr></tbody></table>
<p>${r.echt ? 'Gerechnet mit dem Platz im Garten und dem Schatten der Bäume.' : 'Gerechnet für Module nach Süden. Stellt ihr sie in den Garten, zählt der echte Platz mit seinem Schatten.'}</p>
<p>Scheint keine Sonne, füllt der Generator den Akku in ${zeit(r.notlade.std)} und geht wieder aus.${r.ganz ? ` Das braucht ${de(r.notlade.liter, 1)} statt ${de(r.b.liter, 1)} Liter je Brett.` : ''}</p>
<h5>Was es kostet</h5><table class="ff-tab"><tbody>${r.kosten.map(([t, v]) => `<tr><td>${esc(t)}</td><td>${de(v)} €</td></tr>`).join('')}<tr class="sum"><td>Zusammen</td><td>rund ${de(rund(r.eur))} €</td></tr></tbody></table>
<p>Ihr spart ${geld(r.spart)} Benzin je Brett. Bezahlt ist es nach etwa <b>${de(rund(r.ab))} Brettern</b>, dafür ist es leise und ohne Abgase, und der Strom ist auch für den Garten da.${Q.art === 'fest' ? ' Anschließen darf sie nur ein Elektriker.' : ''}</p>
<div class="ff-knoepfe"><button type="button" class="gg-btn sm acc" data-kraft="ein">In den Garten stellen</button></div>`;
  }
  const quellen = () =>
    `<p class="gg-leise">Leistung laut Typenschild, Kreissäge, Sauger und Laser geschätzt. Benzin nach dem Datenblatt eines ähnlichen Generators, der Liter zu ${de(F.LITER, 2)} € (ADAC, 2.12.2026). Sonne: Deutscher Wetterdienst, Mittel 1991–2020 am Garten. Wochenende heißt: fünf Tage laden, zwei Tage arbeiten. Preise vom 18. bis 24.12.2026: <a href="https://www.testbericht.de/produkte/ecoflow-delta-3-max-plus" target="_blank" rel="noopener">2 kWh</a>, <a href="https://www.guenstiger.de/Produkt/EcoFlow/Delta_Pro_3.html" target="_blank" rel="noopener">4 kWh</a>, <a href="https://preisvergleich.heise.de/victron-energy-multiplus-ii-48-5000-70-50-a2786354.html" target="_blank" rel="noopener">Wechselrichter</a>, <a href="https://www.shop-traub.de/gefistart-einschaltstrombegrenzer.html" target="_blank" rel="noopener">Sanftanlauf</a>.</p>`;
  function html(J) {
    const r = rechne(J);
    return `<div class="ff-kraft">${chips(
      'Woher der Strom kommt',
      F.QUELLEN.map(Q => [`q:${Q.id}`, Q.kurz, Q.id === r.Q.id])
    )}${r.Q.art === 'benzin' ? heute(J, r) : station(J, r)}${quellen()}</div>`;
  }
  // ---------------------------------------------------------------- into the garden ----------------------------------------------------------------
  // (three modules in a row stay under 150 volts on the coldest morning; the 4-kWh station has a second input for the fourth)
  const felder = (Q, n) => (Q.id === 's3' && n === 4 ? [3, 1] : n === 6 ? [3, 3] : [n]);
  function plan(Q, n, weg = [], bei) {
    const fest = Q.art === 'fest',
      akku = fest
        ? {
            gewerk: 'strom',
            art: 'speicher',
            typ: 'vs-zentrale',
            name: 'Stromzentrale',
            o: { sys: '48x2g', regler: n > 4 ? '2' : '1' },
            wo: 'werkstatt',
            n: 1,
          }
        : {
            gewerk: 'strom',
            art: 'station',
            typ: 'vs-station',
            name: 'Powerstation',
            o: { produkt: Q.id },
            wo: 'werkstatt',
            n: 1,
          },
      F1 = felder(Q, n).map(k => ({
        gewerk: 'strom',
        art: 'modul',
        typ: 'vs-modul',
        name: 'Solarmodule',
        o: { anz: String(k), traeger: 'holz', winkel: 'jahr', produkt: 'm440' },
        wo: 'sonne',
        n: 1,
        bei,
      })),
      linien = F1.map(d => ({ netz: 'pv', von: d, nach: akku }));
    if (fest) linien.push({ netz: 'ac230', von: akku, nach: 'werkstatt' });
    return { dinge: [akku, ...F1], linien, weg };
  }
  function klick(d, J) {
    const [k, a, b] = d.kraft.split(':');
    if (k === 'q') Object.assign(Z, { q: a, n: 0 });
    else if (k === 'n') Z.n = +a;
    else if (k === 'nimm') Object.assign(Z, { q: a, n: +b });
    else if (k === 'ein') {
      const r = rechne(J);
      if (!window.GGVS || r.Q.art === 'benzin') return false;
      // near the workshop: forty metres of cable would cost a fifteenth of it
      const w = window.GGVS.graph().knoten.get('b:werkstatt');
      Z.ids = window.GGVS.setze(plan(r.Q, r.n, Z.ids, w && w.p), r.Q.art === 'fest' ? 'Feste Anlage' : r.Q.name) || [];
      miss(r);
      return true;
    }
    merke();
    return true;
  }
  return { Z, wert, html, klick, plan, rechne };
})();
window.GGFSTROM = GGFSTROM;
