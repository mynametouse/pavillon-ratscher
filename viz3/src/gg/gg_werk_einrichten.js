// ===================== V52: „Einrichten“ – ticks for machines and knacks, what each is worth, what is missing in room and power (GGWEIN) =====================
// Falko, 27.12.2026, 11:00: „… ich muss wirklich einen schönen Einrichtungsmodus haben und eben auch sehr leicht aktivieren und deaktivieren können, was ich für Maschinen oder vielleicht auch
// Ideen und Prozesse … Das muss ich alles anklicken können, um dann zum einen von oben … zuschauen zu können, wie das Ganze dann abläuft, aber auch gleich zu sehen, was es zeitlich und
// budgettechnisch bedeutet, was ich vielleicht noch beschaffen muss“.
// The page beside the workshop seen from above (gg/gg_werk_oben.js). It draws and reads clicks; what a click means does the area itself (gg/gg_werkbereich.js), what it is worth reckons
// fert/fert_baukasten.js, the words of one machine or knack come from fert/fert_lexikon.js.
//   GGWEIN.html(E, o)   the page: E what is shown (gg_werkbereich.js), o: { hat: what they have bought, stufen: the ready stages, sel: the place chosen in the picture, var: the makes chosen, auf }
//   GGWEIN.blatt(id, E, o)  the page of one machine or knack        .summe(E, o)  the line of numbers under every page       .warnt(E)  what does not fit, as sentences
//   GGWEIN.werte(E, o)  Map id → what its tick is worth (FBK.wirkung)
import { FABLAUF } from '../fert/fert_ablauf.js';
import { FBK } from '../fert/fert_baukasten.js';
import { FSTELL } from '../fert/fert_aufstellen.js';
import { FLEX } from '../fert/fert_lexikon.js';
import { BASE } from '../core/head.js';
export const GGWEIN = (() => {
  const { round, abs } = Math,
    esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]),
    zahl = (v, n = 0) => v.toLocaleString('de-DE', { maximumFractionDigits: n }),
    rund = v => (v >= 1000 ? round(v / 50) * 50 : v >= 100 ? round(v / 10) * 10 : round(v)),
    spanne = ([a, b]) => (rund(a) === rund(b) ? `${zahl(rund(b))} €` : `${zahl(rund(a))} bis ${zahl(rund(b))} €`),
    HAKEN = '<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path d="M3 8.5 6.5 12 13 4.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>', // prettier-ignore
    TROPFEN = '<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path d="M8 1.6c2.6 3.3 4.3 5.6 4.3 7.8a4.3 4.3 0 0 1-8.6 0C3.7 7.2 5.4 4.9 8 1.6z" fill="currentColor"/></svg>'; // prettier-ignore
  // ---------------------------------------------------------------- what the ticks are worth ----------------------------------------------------------------
  // (all of them for one set of ticks take some fifty milliseconds: kept until something changes)
  const merk = { s: '', M: null };
  function werte(E, o) {
    const s = JSON.stringify([E.an, E.lieber, E.var, E.A.B, E.A.satz, E.A.tempo, E.A.zahlen, E.A.plan, o.hat]);
    if (merk.s !== s) {
      const M = new Map();
      for (const b of FBK.LISTE) if (!b.fest) M.set(b.id, FBK.wirkung(E.A, E.an, b.id, { J: E.J, lieber: E.lieber, var: E.var, hat: o.hat })); // prettier-ignore
      Object.assign(merk, { s, M });
    }
    return merk.M;
  }
  const minuten = v => {
    const m = abs(v);
    return m < 0.45 ? '' : `${v > 0 ? 'spart' : 'kostet'} ${m < 9.5 ? zahl(m, 1) : zahl(m)} min`;
  };
  const liste = L => (L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' und ' + L[L.length - 1]);
  // (without the drum the plan reckons with the joiner's machine: that is no reproach to the drum)
  const sonst = (b, w) => b.id === 'trommel' && !!w && w.an && w.m < 0,
    lohn = J => J.schritte.filter(z => /^planen/.test(z.id)).reduce((n, z) => n + z.vb, 0);
  function zeile(b, w, E, o) {
    const an = E.an.includes(b.id),
      da = b.da || o.hat.includes(b.id),
      nutzt = E.nutzt.has(b.id),
      nass = b.ort && E.P.nass.includes(b.ort) && nutzt,
      // one line: is it worth it, what does it cost – with what it brings along, as long as it is not ticked
      wert = b.fest ? 'gehört dazu' : an && !nutzt && b.id !== 'staub' ? 'steht nur da' : sonst(b, w) ? 'sonst der Tischler' : w ? minuten(w.m) : '', // prettier-ignore
      p = !an && w ? w.kauf : FBK.preis(b.id, (o.var || {})[b.id]),
      mit = !an && !da && w ? w.dabei.filter(i => FBK.preis(i)[1] > 0) : [],
      preis = da ? 'habt ihr' : b.id === 'lohn' && w ? `${zahl(lohn(w.an ? E.J : w.J), 2)} € je Brett` : p[1] > 0 ? spanne(p) : 'kostet nichts'; // prettier-ignore
    return `<li class="we-z${an ? ' an' : ''}${o.sel && o.sel === b.ort ? ' sel' : ''}" data-weo="${b.ort || ''}"><label><input type="checkbox" data-wean="${b.id}"${an ? ' checked' : ''}${b.fest ? ' disabled' : ''}><span><b>${esc(b.name)}${nass ? `<i class="we-nass" title="Steht im Freien">${TROPFEN}</i>` : ''}</b><small>${esc(b.fest || b.tut)}${mit.length ? `, dazu ${esc(liste(mit.map(i => FBK.finde(i).name)))}` : ''}</small></span></label><span class="we-w"><b${w && w.m < -0.45 && !sonst(b, w) ? ' class="rot"' : ''}>${wert}</b><small>${preis}</small></span><button type="button" class="we-i" data-wei="${b.id}" title="Wie es geht, was es kostet, wo es das gibt" aria-label="Einzelheiten: ${esc(b.name)}">i</button></li>`; // prettier-ignore
  }
  // ---------------------------------------------------------------- what does not fit ----------------------------------------------------------------
  function warnt(E) {
    const Z = [],
      { nass, stoesst } = E.P,
      eng = E.plan ? E.plan.wege.filter(q => !q.frei) : [];
    if (E.fehlt.length) Z.push({ art: 'fehlt', text: 'Zum Planen fehlt etwas: Ohne Trommel, Fräsbrücke oder Portalfräse rechnet der Plan mit dem Tischler.' }); // prettier-ignore
    if (nass.length) Z.push({ art: 'nass', text: E.W.hof ? `${liste(nass.map(FSTELL.name))} ${nass.length > 1 ? 'stehen' : 'steht'} im Hof. Bei Regen steht dort die Arbeit still.` : `Drinnen ist kein Platz mehr: ${liste(nass.map(FSTELL.name))} ${nass.length > 1 ? 'stehen' : 'steht'} im Hof und ${nass.length > 1 ? 'werden' : 'wird'} nass.` }); // prettier-ignore
    for (const [id, g] of Object.entries(stoesst)) Z.push({ art: 'eng', ort: id, text: g === 'raum' ? `${FSTELL.name(id)}: Dafür ist nirgends Platz.` : `${FSTELL.name(id)}: ${g === 'enge' ? 'Davor bleibt kein Platz zum Arbeiten.' : g === 'wand' ? 'Da ist eine Wand im Weg.' : g === 'tor' ? 'Das versperrt das Tor.' : g === 'ofen' ? 'Zu nah am Ofen.' : `Dort steht schon: ${FSTELL.name(g)}.`}` }); // prettier-ignore
    if (eng.length) {
      const q = [...new Set(eng.map(e => [e.von, e.nach].sort().map(FSTELL.name).join(' und ')))];
      Z.push({ art: 'eng', text: `Der Rollwagen kommt nicht durch: ${q.slice(0, 2).join(', ')}${q.length > 2 ? ` und ${q.length - 2 === 1 ? 'ein weiterer Weg' : q.length - 2 + ' weitere Wege'}` : ''}. Rück etwas zur Seite.` }); // prettier-ignore
    }
    return Z;
  }
  function daecher(E) {
    const L = E.daecher || [];
    if (!L.length || !(E.P.nass.length || E.dach.length)) return '';
    return `<div class="we-dach" role="group" aria-label="Ein Dach dazu">${L.map(a => `<button type="button" class="gg-chip sm${E.dach.includes(a.id) ? ' on' : ''}" data-wed="${a.id}" aria-pressed="${E.dach.includes(a.id)}" title="${esc(a.satz)}">${E.dach.includes(a.id) ? HAKEN : '+'} ${esc(a.name)}${a.eur ? `<small>${spanne(a.eur)}</small>` : ''}</button>`).join('')}</div>`; // prettier-ignore
  }
  // ---------------------------------------------------------------- the page ----------------------------------------------------------------
  function html(E, o) {
    const W = werte(E, o),
      z = warnt(E),
      J = E.J,
      zeit = ids => J.schritte.filter(q => ids.includes(q.id)).reduce((n, q) => n + q.m + q.e, 0) * J.schwund,
      stufen = [...o.stufen.map(s => ({ id: s.id, name: s.name })), ...(E.st === 'eigen' ? [{ id: 'eigen', name: 'Eigene' }] : [])]; // prettier-ignore
    const gruppe = ([g, name, ids]) => {
      const L = FBK.LISTE.filter(b => b.g === g && !b.spaeter && (!b.nur || E.an.includes(b.nur))),
        t = zeit(ids);
      return `<section class="we-g"><h5><span>${esc(name)}</span><em>${t < 0.05 ? '' : zahl(t, t < 9.5 ? 1 : 0) + ' min'}</em></h5><ul>${L.map(b => zeile(b, W.get(b.id), E, o)).join('')}</ul></section>`; // prettier-ignore
    };
    return `<div class="gv-var we-stufen" role="group" aria-label="Fertige Ausstattung">${stufen.map(s => `<button type="button" class="gg-chip sm${s.id === E.st ? ' on' : ''}" data-wbst="${s.id}" aria-pressed="${s.id === E.st}" title="${esc(s.name)}">${esc(s.id === 'fraesplatz' ? 'Fräsplatz' : s.name)}</button>`).join('')}</div>
${z.length || E.dach.length ? `<div class="we-warnt">${z.map(q => `<p class="${q.art}">${esc(q.text)}</p>`).join('')}${daecher(E)}</div>` : ''}
${FBK.GRUPPEN.map(gruppe).join('')}
<section class="we-g we-mehr"><h5><button type="button" data-wbf="spaeter" aria-expanded="${!!o.auf}"><span>Weiter in die Zukunft</span><em>${o.auf ? 'zuklappen' : 'zeigen'}</em></button></h5>${o.auf ? `<ul>${FBK.LISTE.filter(b => b.spaeter).map(b => zeile(b, W.get(b.id), E, o)).join('')}</ul>` : ''}</section>
<div class="we-fuss"><button type="button" class="gg-btn sm" data-wba="zeichnung" title="Der Grundriss mit dem Weg des Holzes, dem Lager an den Wänden, Strom und Luft">Als Zeichnung</button>${E.vonHand ? '<button type="button" class="gg-btn sm" data-wba="neustellen" title="Alles wieder so, wie es der Plan vorschlägt">Umgestelltes zurück</button>' : ''}</div>`; // prettier-ignore
  }
  // the line under every page: a board today and with these ticks, what is still to be bought
  function summe(E, o) {
    const J = E.J,
      H = E.heute,
      K = FBK.kauf(E.an, o.hat, o.var),
      weg = H.m - J.m,
      eur = H.kosten.alles - J.kosten.alles;
    return `<div class="we-summe" aria-live="polite"><span><b>${zahl(J.m)} min</b><small>je Brett, ${abs(weg) < 0.5 ? 'wie heute' : `heute ${zahl(H.m)}`}</small></span><span><b>${zahl(J.kosten.alles)} €</b><small>je Brett, ${abs(eur) < 0.5 ? 'wie heute' : `heute ${zahl(H.kosten.alles)}`}</small></span><span><b>${K.eur[1] ? spanne(K.eur).replace(' bis ', '–') : '0 €'}</b><small>${K.L.length ? `für ${K.L.length === 1 ? 'eine Sache' : K.L.length + ' Sachen'}` : 'nichts zu kaufen'}</small></span></div>`; // prettier-ignore
  }
  // ---------------------------------------------------------------- one machine, one knack ----------------------------------------------------------------
  const punkte = (t, L) => (L && L.length ? `<h5 class="gg-mono">${t}</h5><ol class="we-ol">${L.map(q => `<li>${esc(q)}</li>`).join('')}</ol>` : ''); // prettier-ignore
  const link = k => `<a href="${esc(k.url)}" target="_blank" rel="noopener noreferrer"><b>${esc(k.name)}</b><span>${k.eur ? `${k.eur.toLocaleString('de-DE', { minimumFractionDigits: k.eur % 1 ? 2 : 0, maximumFractionDigits: 2 })} €` : ''}</span><small>${esc(k.wo)}${k.satz ? `. ${esc(k.satz)}` : ''}</small></a>`; // prettier-ignore
  const bild = (svg, unter) => `<figure class="we-bild">${svg}${unter ? `<figcaption>${esc(unter)}</figcaption>` : ''}</figure>`; // prettier-ignore
  const dazu = (q, g, id, v) => {
    const e = (q.eur || [0, 0]).slice().sort((a, b) => a - b),
      t = [];
    if (g.ganz) t.push(spanne(FBK.preis(id, Object.assign({}, v, { [g.id]: q.id }))));
    else if (e[1] > 0) t.push(`+ ${spanne(e)}`);
    else if (e[0] < 0) t.push(`− ${spanne([-e[1], -e[0]])}`);
    if (q.mehr > 0.04) t.push(`${zahl(q.mehr, 1)} min mehr je Brett`);
    if (q.klein) t.push(`${zahl(q.klein.hand, 1)} min mehr von Hand`);
    return t.join(', ');
  };
  function variante(id, g, v, alle) {
    const an = v.id === g.wahl;
    return `<li class="we-var${an ? ' an' : ''}"><label><input type="radio" name="we-${id}-${g.id}" data-wevr="${id}:${g.id}:${v.id}"${an ? ' checked' : ''}><span><b>${esc(v.name)}</b><small>${esc(v.satz)}</small></span></label>${an ? `${v.svg ? bild(v.svg, v.unter) : ''}${v.gut || v.schlecht ? `<ul class="we-pro">${(v.gut || []).map(t => `<li class="gut">${esc(t)}</li>`).join('')}${(v.schlecht || []).map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}` : (t => (t ? `<em>${t}</em>` : ''))(dazu(v, g, id, alle))}</li>`; // prettier-ignore
  }
  function blatt(id, E, o) {
    const b = FBK.finde(id);
    if (!b) return '';
    const v = (o.var || {})[id],
      w = b.fest ? null : werte(E, o).get(id),
      an = E.an.includes(id),
      X = FLEX.karte(id, E.J, v),
      schritte = (E.nutzt.get(id) || []).map(s => FABLAUF.SCHRITTE.find(q => q.id === s).name),
      da = b.da || o.hat.includes(id),
      p = FBK.preis(id, v),
      ab = w && w.ab && w.kauf[1] > 0 ? (w.ab[0] === w.ab[1] ? `${zahl(w.ab[1])}` : `${zahl(w.ab[0])} bis ${zahl(w.ab[1])}`) : '', // prettier-ignore
      mit = w ? w.dabei.filter(i => FBK.finde(i).art !== 'kniff') : [],
      zeile = (n, t) => (t ? `<dt>${n}</dt><dd>${t}</dd>` : '');
    return `<div class="we-blatt"><p class="gv-satz">${esc(X.worum)}</p>
<button type="button" class="gg-btn ${an ? '' : 'pri '}we-an" data-weum="${id}"${b.fest ? ' disabled' : ''}>${b.fest ? 'Gehört immer dazu' : an ? (b.art === 'kniff' ? 'Doch nicht so' : 'Herausnehmen') : b.art === 'kniff' ? 'So machen wir es' : 'In die Werkstatt stellen'}</button>
<dl class="gv-daten">${zeile('Bringt', id === 'staub' ? 'Saubere Luft. Zeit spart sie nicht.' : sonst(b, w) ? 'Ebene Flächen im eigenen Haus. Ohne sie rechnet der Plan mit dem Tischler.' : w ? `${(t => (t ? t[0].toUpperCase() + t.slice(1) : 'Kaum Zeit'))(minuten(w.m))} je Brett${abs(w.eur) > 0.05 ? `, ${w.eur > 0 ? 'spart' : 'kostet'} ${zahl(abs(w.eur), 2)} €` : ''}` : '')}${zeile('Kostet', da ? 'Habt ihr schon.' : id === 'lohn' && w ? `${zahl(lohn(w.an ? E.J : w.J), 2)} € je Brett, nichts zu kaufen.` : p[1] ? `${spanne(p)}${mit.length && !an ? `<small>Dazu braucht es: ${esc(liste(mit.map(i => FBK.finde(i).name)))}${w.kauf[1] > p[1] ? `. Zusammen ${spanne(w.kauf)}` : ''}.</small>` : ''}${ab ? `<small>Bezahlt nach ${ab} Brettern.</small>` : ''}${mit.length && an ? `<small>Mit ihr geht auch weg: ${esc(liste(mit.map(i => FBK.finde(i).name)))}.</small>` : ''}` : 'Nichts.')}${zeile('Für', schritte.length ? esc([...new Set(schritte)].join(', ')) : an && id !== 'staub' ? 'Gerade nichts: Etwas anderes ist schneller.' : '')}${zeile('Strom', esc(X.strom))}${zeile('Ihr habt', esc(X.habt))}</dl>
${X.typ ? `<figure class="we-foto"><img src="${esc(BASE)}gbau/bilder/bau-${X.typ}.jpg" alt="" loading="lazy" decoding="async" onerror="this.parentElement.remove()"></figure>` : ''}
${X.bilder.map(q => bild(q.svg, q.unter)).join('')}
${X.gruppen.map(g => `<h5 class="gg-mono">${esc(g.name)}</h5><ul class="we-vars">${g.L.map(q => variante(id, g, q, v)).join('')}</ul>`).join('')}
${punkte('Aufbauen', X.aufbau)}${punkte('Benutzen', X.benutzen)}${punkte('Achten', X.achten)}
${X.plan ? `<h5 class="gg-mono">Selbst bauen</h5><p class="we-plan">${esc(X.plan.was)}, rund ${zahl(X.plan.std)} ${X.plan.std === 1 ? 'Stunde' : 'Stunden'}.</p><ul class="we-teile">${X.plan.teile.map(([n, e]) => `<li><span>${esc(n)}</span><b>${e ? zahl(e) + ' €' : 'habt ihr'}</b></li>`).join('')}<li class="sum"><span>Zusammen</span><b>${zahl(X.plan.eur)} €</b></li></ul>` : ''}
${X.kaufen.length ? `<h5 class="gg-mono">Kaufen</h5><div class="we-kauf">${X.kaufen.map(link).join('')}</div><p class="wb-unter">Beispiele vom 27.12.2026, keine Werbung. Preise ändern sich.</p>` : ''}
${!b.da && !b.fest ? `<div class="we-fuss"><button type="button" class="gg-btn sm" data-wehat="${id}">${da ? 'Doch noch nicht' : 'Haben wir jetzt'}</button></div>` : ''}</div>`; // prettier-ignore
  }
  return { html, blatt, summe, warnt, werte, spanne };
})();
window.GGWEIN = GGWEIN;
