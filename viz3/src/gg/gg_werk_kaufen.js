// ===================== V52: „Zusehen“ and „Kaufen, bauen“ – how a board runs through, who works while the router runs, what is still missing, in which order (GGWKAUF) =====================
// Falko, 27.12.2026, 11:00: „… um dann zum einen von oben wirklich, ähnlich wie jetzt bei GTA 2 oder bei den Sims, zuschauen zu können, wie das Ganze dann abläuft, aber auch gleich zu sehen,
// was es zeitlich und budgettechnisch bedeutet, was ich vielleicht noch beschaffen muss“ – and: „… dass während die automatische Fräse zum Beispiel läuft, der Mensch natürlich in der Zeit was
// anderes machen kann … das Brett nämlich fertig machen“.
// Two pages of the area „Werkstatt“ (gg/gg_werkbereich.js). They draw; what a click means does the area itself. The reckoning: fert/fert_ablauf.js, fert/fert_baukasten.js, fert/fert_strom.js.
//   GGWKAUF.zusehen(E, o)    o: { brett: the chips of its size, B: the board }        .balken(E)  where the minutes go, today behind it       .spuren(J)  the two tracks of a board as SVG: one's own hands, the router
//   GGWKAUF.html(E, o)       o: GGWEIN's and { falt: open folds, werte: Map id → worth, ziel, M, bauen(), vergleich(), spanne }        .naechste(E, o)  what would be worth most now
import { FABLAUF } from '../fert/fert_ablauf.js';
import { FBK } from '../fert/fert_baukasten.js';
import { FWERKST } from '../fert/fert_werkstatt.js';
import { FLICHT } from '../fert/fert_licht.js';
import { GGFSTROM } from './gg_fertigung_strom.js';
export const GGWKAUF = (() => {
  const { round, max } = Math,
    esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]),
    zahl = (v, n = 0) => v.toLocaleString('de-DE', { maximumFractionDigits: n }),
    f = v => +v.toFixed(1),
    SPIEL = '<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M5 3.2v9.6L13 8z" fill="currentColor"/></svg>'; // prettier-ignore
  // the groups of the page „Einrichten“, a colour and a short word for each
  const FARBE = { block: '#8a6a44', flaechen: '#b4561c', kanten: '#8d4a2a', schliff: '#c08a3e', oel: '#7a5a2c', ende: '#5f7d57' },
    KURZ = { block: 'Block', flaechen: 'Flächen', kanten: 'Kanten', schliff: 'Schleifen', oel: 'Ölen', ende: 'Paket' }; // prettier-ignore
  const minuten = (J, ids) => J.schritte.filter(z => z.da && ids.includes(z.id)).reduce((n, z) => n + z.m + z.e, 0) * J.schwund; // prettier-ignore
  // ---------------------------------------------------------------- where the minutes go ----------------------------------------------------------------
  // a bar for every group, behind it a light one: today
  function balken(E) {
    const L = FBK.GRUPPEN.map(([id, name, ids]) => ({ id, name, neu: minuten(E.J, ids), alt: minuten(E.heute, ids) })).filter(q => q.neu > 0.04 || q.alt > 0.04), // prettier-ignore
      w = max(...L.flatMap(q => [q.neu, q.alt])),
      p = v => f((v / w) * 100);
    return `<ul class="wz-r">${L.map(q => `<li title="${esc(q.name)}: ${zahl(q.neu, 1)} Minuten, heute ${zahl(q.alt, 1)}"><span>${esc(q.name)}</span><i style="--n:${p(q.neu)}%;--a:${p(q.alt)}%;--c:${FARBE[q.id]}"></i><b>${zahl(q.neu, q.neu < 9.5 ? 1 : 0)}</b></li>`).join('')}</ul>`; // prettier-ignore
  }
  // ---------------------------------------------------------------- one board, two tracks ----------------------------------------------------------------
  // With the router the second track is the machine's: over it stands what one does to the board before in the same minutes.
  function stuecke(J) {
    if (!J.cnc) return null;
    const w = J.schritte.find(z => z.id === 'wenden'),
      rest = FBK.GRUPPEN.filter(([id]) => ['schliff', 'oel', 'ende'].includes(id)).map(([id, , ids]) => ({ id, n: KURZ[id], m: minuten(J, ids) })).filter(q => q.m > 0.04); // prettier-ignore
    return { rest, seite: J.cnc.min / 2, h: w ? ((w.m + w.e) * J.schwund) / 2 : 0, min: J.cnc.min };
  }
  const klotz = (x, y, w, h, c, t, titel) => `<g><title>${esc(titel)}</title><rect x="${f(x)}" y="${y}" width="${f(max(1.2, w - 1))}" height="${h}" rx="3" fill="${c}"/>${w > t.length * 5.9 + 6 && t ? `<text x="${f(x + w / 2)}" y="${y + h / 2 + 4}" text-anchor="middle">${esc(t)}</text>` : ''}</g>`; // prettier-ignore
  function spuren(J) {
    const S = stuecke(J),
      B = 336;
    if (!S) return '';
    // the rhythm of the router: lay in, first side, turn, second side; the hands work on the board before it meanwhile, what does not fit follows
    const { seite, h } = S,
      r = S.rest.reduce((n, q) => n + q.m, 0),
      ende = max(2 * (seite + h), 2 * h + r),
      px = B / ende,
      zu = '#3f6f8c',
      H = [klotz(0, 18, h * px, 30, zu, '', `Einlegen: ${zahl(h, 1)} Minuten`)],
      M = [
        klotz(h * px, 74, seite * px, 30, '#59636a', 'Oberseite', `Die Fräse, Oberseite: ${zahl(seite, 1)} Minuten`),
        klotz((2 * h + seite) * px, 74, seite * px, 30, '#59636a', 'Unterseite', `Die Fräse, Unterseite: ${zahl(seite, 1)} Minuten`), // prettier-ignore
      ],
      wendeAb = h + seite;
    let t = h;
    const leg = (q, m) => {
      if (m > 0.05) H.push(klotz(t * px, 18, m * px, 30, FARBE[q.id], q.n, `${q.n}: ${zahl(q.m, 1)} Minuten`));
      t += m;
    };
    for (const q of S.rest) {
      let m = q.m;
      // (a step that is under way when the router calls waits for a moment)
      if (t < wendeAb && t + m >= wendeAb) {
        m -= wendeAb - t;
        leg(q, wendeAb - t);
        H.push(klotz(t * px, 18, h * px, 30, zu, '', `Wenden: ${zahl(h, 1)} Minuten`));
        t += h;
      }
      leg(q, m);
    }
    return `<svg class="wz-spur" viewBox="0 0 ${B} 122" role="img" aria-label="Während die Fräse läuft, macht ihr das vorige Brett fertig"><text class="l" x="0" y="11">Eure Hände, am Brett davor</text>${H.join('')}<text class="l" x="0" y="67">Die Fräse, am nächsten Brett</text>${M.join('')}<text class="z" x="0" y="119">0</text><text class="z" x="${B}" y="119" text-anchor="end">${zahl(ende)} min</text></svg>`; // prettier-ignore
  }
  // ---------------------------------------------------------------- watching ----------------------------------------------------------------
  function zusehen(E, { brett, B }) {
    const J = E.J,
      S = stuecke(J),
      WARTET = { leimen: 'Leim', waessern: 'nach dem Wässern', raeuchern: 'Räuchern', oelen: 'Öl' },
      an = (k, v, n) => `<label><input type="checkbox" data-wbx="${k}"${v ? ' checked' : ''}>${n}</label>`,
      dazu = S
        ? E.A.zusehen
          ? 'So steht ihr nur daneben. Hakt beim Einrichten „Neben der Fräse weiterarbeiten“ an.'
          : `Während sie fräst, macht ihr das vorige Brett fertig. Alle ${zahl(max(S.min, S.rest.reduce((n, q) => n + q.m, 0)) + 2 * S.h)} Minuten kommt eines dazu.`
        : '',
      warten = J.schritte.filter(z => z.da && z.w >= 60).map(z => `${WARTET[z.id] || z.name} ${z.w >= 1440 ? zahl(z.w / 1440) + (round(z.w / 1440) === 1 ? ' Tag' : ' Tage') : zahl(z.w / 60) + ' Stunden'}`); // prettier-ignore
    return `<p class="gv-satz">Seht zu, wie hier ein Brett entsteht, mit genau dem, was ihr angehakt habt.</p>
<button type="button" class="gg-btn pri wb-film" data-wba="oben">${SPIEL} Von oben zusehen</button>
<div class="wb-zwei"><button type="button" class="gg-btn" data-wba="film" title="Jeder Handgriff aus der Nähe, vom Leimen bis zum Paket">Aus der Nähe</button><button type="button" class="gg-btn" data-wba="rundgang" title="Eine Minute mit Stimme. Lässt sich als Datei sichern und verschicken">Als kurzer Film</button></div>
${S ? `<h5 class="gg-mono">Ihr und die Fräse</h5>${spuren(J)}<p class="wb-unter">${esc(dazu)}</p>` : ''}
<h5 class="gg-mono">Minuten je Brett</h5>${balken(E)}<p class="wb-unter">Der helle Balken ist heute.</p>
<dl class="gv-daten"><dt>Am Tag</dt><dd>${zahl(Math.floor(J.proTag + 1e-9))} Bretter<small>${J.klemmt.art === 'mensch' ? 'Mehr schaffen zwei Hände nicht.' : J.klemmt.cnc ? 'Mehr schafft die Fräse nicht.' : `Mehr geht nicht durch: ${esc(J.klemmt.name)}.`}</small></dd><dt>Bis zum Paket</dt><dd>${zahl(J.tage)} Tage<small>Warten: ${esc(warten.join(', '))}.</small></dd></dl>
<h5 class="gg-mono">Welches Brett</h5><div class="wb-ziel">${brett}</div><div class="wz-extra">${an('rille', B.rille, 'Saftrille')}${an('schweizer', B.unten === 'schweizer', 'Schweizer Kante')}${an('rauch', B.holz === 'raeucher', 'geräuchert')}${an('gravur', !!B.gravur, 'Gravur')}</div>
<div class="we-fuss"><button type="button" class="gg-btn sm" data-wba="einzeln" title="Jeder Schritt mit Minuten, Kosten und euren eigenen Zahlen">Alle Zahlen im Einzelnen</button></div>`; // prettier-ignore
  }
  // ---------------------------------------------------------------- what is missing, what comes next ----------------------------------------------------------------
  // of all that is not ticked: what is paid soonest. (What costs nothing comes first, what is far ahead or somebody else's work not at all)
  function naechste(E, o, n = 4) {
    return FBK.LISTE.filter(b => !b.spaeter && !b.fest && !b.nur && b.id !== 'lohn' && !E.an.includes(b.id))
      .map(b => ({ b, w: o.werte.get(b.id) }))
      .filter(q => q.w && q.w.m > 0.5 && q.w.eur > 0.2)
      .map(q => Object.assign(q, { ab: (q.w.kauf[0] + q.w.kauf[1]) / 2 / q.w.eur }))
      .filter(q => q.ab < 1500)
      .sort((a, c) => a.ab - c.ab || c.w.m - a.w.m)
      .slice(0, n);
  }
  function einkauf(E, o) {
    const K = FBK.kauf(E.an, o.hat, o.var),
      L = K.L.map(q => Object.assign(q, { w: o.werte.get(q.id) })).sort((a, b) => ((a.w && a.w.ab && a.w.ab[1]) || 1e6) - ((b.w && b.w.ab && b.w.ab[1]) || 1e6)), // prettier-ignore
      N = naechste(E, o);
    const zeile = q => `<li><button type="button" class="wk-n" data-wei="${q.id}" title="Einzelheiten, Varianten, wo es das gibt"><b>${esc(q.name)}</b><small>${q.w && q.w.ab ? `bezahlt nach ${zahl(q.w.ab[1])} ${q.w.ab[1] === 1 ? 'Brett' : 'Brettern'}` : q.id === 'staub' ? 'für die Lunge' : E.nutzt.has(q.id) ? 'spart hier keine Zeit' : 'wird hier nicht gebraucht'}</small></button><b class="wk-p">${o.spanne(q.eur)}</b><button type="button" class="gg-btn sm" data-wehat="${q.id}" title="Ab jetzt gehört es zu heute">Haben wir</button></li>`; // prettier-ignore
    return `${L.length ? `<ul class="wk-l">${L.map(zeile).join('')}<li class="sum"><span>Zusammen</span><b class="wk-p">${o.spanne(K.eur)}</b><i></i></li></ul>` : '<p class="wb-unter">Für diese Haken müsst ihr nichts kaufen.</p>'}
${N.length ? `<h5 class="gg-mono">Lohnt sich als Nächstes</h5><ul class="wk-l">${N.map(q => `<li><button type="button" class="wk-n" data-wei="${q.b.id}"><b>${esc(q.b.name)}</b><small>spart ${zahl(q.w.m, q.w.m < 9.5 ? 1 : 0)} min je Brett${q.w.kauf[1] ? `, bezahlt nach ${zahl(max(1, round(q.ab)))}` : ''}</small></button><b class="wk-p">${q.w.kauf[1] ? o.spanne(q.w.kauf) : 'nichts'}</b><button type="button" class="gg-btn sm" data-weum="${q.b.id}">Anhaken</button></li>`).join('')}</ul>` : ''}`; // prettier-ignore
  }
  // V52: how far the little stove reaches
  function warm(E) {
    const w = FWERKST.waerme(E.W, E.st);
    if (!w) return '';
    return `<p class="wb-unter">Im Winter macht der kleine Ofen die ${w.raum} rund ${w.grad} Grad wärmer als draußen. Leim bindet erst ab etwa 10 Grad gut ab, bei Frost wird es also knapp. Mit 6 cm Dämmung in Wänden und Dach, ${o0(w.eur)}, reicht derselbe Ofen auch dann, mit viel weniger Holz. Beides geschätzt.</p>`; // prettier-ignore
  }
  const o0 = e => `rund ${e[0].toLocaleString('de-DE')} bis ${e[1].toLocaleString('de-DE')} €`;
  // V53: what the lamps draw on a winter's evening
  const licht = (L = []) => {
    const w = FLICHT.watt(L);
    return L.length ? `<p class="wb-unter">Dazu das Licht: ${L.length} Leuchten mit zusammen ${zahl(w)} Watt. Drei Stunden an einem Winterabend sind rund ${zahl((w * 3) / 1000, 1)} kWh.</p>` : ''; // prettier-ignore
  };
  function html(E, o) {
    const K = FBK.kauf(E.an, o.hat, o.var),
      D = E.eur,
      ziel = o.M.ziel,
      // boards a year times what a board costs less than today
      jahr = max(0, (E.heute.kosten.alles - E.J.kosten.alles) * ziel),
      auf = (id, name, wert, inhalt) =>
        `<section class="wk-falt${o.falt[id] ? ' auf' : ''}"><button type="button" data-wbf="${id}" aria-expanded="${!!o.falt[id]}"><b>${name}</b><span>${wert}</span><i></i></button>${o.falt[id] ? `<div>${inhalt()}</div>` : ''}</section>`; // prettier-ignore
    const tage = max(1, Math.ceil((E.J.m * ziel) / 60 / 8 / max(1, o.M.leute) - 1e-9));
    return `${o.ziel}<p class="wb-tage"><b>${zahl(tage)}</b> Arbeitstage im Jahr${jahr >= 50 ? `, ${zahl(round(jahr / 50) * 50)} € weniger als wie heute` : ''}</p>
${auf('einkauf', 'Einkauf', K.L.length ? o.spanne(K.eur) : 'nichts', () => einkauf(E, o))}
${auf('halle', 'Halle und Garage', o.spanne(D.alles), () => `<p class="wb-unter">Der kleine Wert mit eigenem Holz und gebraucht gekauft, der große alles neu. Boden, Ofen, Regale, Licht, Strom und das Umsetzen der Garage sind drin.</p><ul class="wk-l"><li><span>Halle, Boden, Garage umsetzen</span><b class="wk-p">${o.spanne(D.bau)}</b><i></i></li><li><span>Ofen, Regale, Licht, Verteiler</span><b class="wk-p">${o.spanne(D.ein)}</b><i></i></li>${E.dach.length ? E.daecher.filter(a => E.dach.includes(a.id)).map(a => `<li><span>davon ${esc(a.name)}</span><b class="wk-p">${o.spanne(a.eur)}</b><i></i></li>`).join('') : ''}</ul>${warm(E)}`)}
${auf('bauen', 'So wird gebaut', E.W.alt ? 'in sechs Schritten' : 'in sieben Schritten', o.bauen)}
${auf('strom', 'Strom: Benzin oder Sonne', GGFSTROM.wert(E.J), () => `${licht(E.licht)}<div class="ff">${GGFSTROM.html(E.J)}</div>`)}
${auf('vergleich', 'Alle Ausstattungen im Vergleich', '', o.vergleich)}
<div class="we-fuss"><button type="button" class="gg-btn sm" data-wba="einzeln" title="Jeder Schritt mit Minuten, Kosten und euren eigenen Zahlen">Alle Zahlen im Einzelnen</button></div>`; // prettier-ignore
  }
  return { zusehen, spuren, balken, html, naechste, stuecke, stufen: FABLAUF.STUFEN };
})();
window.GGWKAUF = GGWKAUF;
