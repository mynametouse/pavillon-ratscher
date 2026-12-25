// ===================== V42: the plan of purchases in the sheet of the production – picture, list, cards (GGFKAUF) =====================
// Falko, 25.12.2026, 0:23: „… eine schöne Darstellung, die zeigt, was sich wirklich rechnet, also was wirklich am meisten sinnvoll ist, zu welcher Zeit … aber auch um was es genau geht,
// wie es geht.“ On top one number to set – boards a month – and one picture: what a board costs after so much money has been spent (material, their time, and what was bought, spread over two
// years), with the minutes beside it. It falls steeply for next to nothing and rises again where a thing costs more than it saves. Under it the purchases in their order, and each opens to
// a card. The reckoning: fert/fert_kauf.js, the words of the cards: fert/fert_anleitung.js, switches and „Haben wir jetzt“: gg/gg_fertigung_treppe.js.
//   GGFKAUF.html(K, o)     K = GGFKETTE's side of it, o: { plan(monat): FKAUF.plan, habt: what they have (HTML), drin(s): is it in the ways chosen, zu(s): the router does
//                        it, film(s): can one watch it, ding(typ): the planner has it, steht(typ): it stands in the garden, zuerst(s): what the router would bring if it came first }
//   GGFKAUF.Z              { monat, eigen } kept in this browser        .bild(P, id)  the picture as SVG        .satz(P, K)  the words over it
import { SAVE } from '../core/save.js';
import { FKAUF } from '../fert/fert_kauf.js';
import { FANLEIT } from '../fert/fert_anleitung.js';
export const GGFKAUF = (() => {
  const { round, max, min, sqrt, ceil, floor, abs } = Math;
  const KEY = 'pav-fertigung-kauf-v1',
    VON = 5,
    BIS = 100;
  if (!SAVE.keys().some(k => k.key === KEY))
    SAVE.key(KEY, {
      owner: 'Fertigung: Bretter im Monat für den Anschaffungsplan',
      kind: 'json',
      def: null,
      check: v => v === null || (!!v && v.monat >= VON && v.monat <= BIS),
    });
  // (eigen: they have set it themselves; until then it is said to be assumed)
  const Z = { monat: FKAUF.MONAT, eigen: false };
  try {
    const v = SAVE.get(KEY);
    if (v) Object.assign(Z, { monat: v.monat, eigen: true });
  } catch (e) {
    console.warn('anschaffungsplan', e);
  }
  const de = (v, n = 0) => v.toLocaleString('de-DE', { maximumFractionDigits: n }),
    rund = v => (v >= 1000 ? round(v / 100) * 100 : v >= 100 ? round(v / 10) * 10 : round(v)),
    esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]),
    // (a hard space: no line ends before the €; two numbers that differ by less than a tenth are one)
    eur = ([a, b]) => {
      const t = v => de(rund(v));
      return a === b ? `${t(b)}\u00a0€` : b - a < b * 0.1 ? `rund ${t((a + b) / 2)}\u00a0€` : a < 1 ? `bis ${t(b)}\u00a0€` : `${t(a)}–${t(b)}\u00a0€`; // prettier-ignore
    };
  // (a number and its unit stay together)
  const satzfest = t => esc(t).replace(/(\d) (?=(?:€|mm|cm|m²|m|kg|g|kW|Grad|Volt|Watt|Liter|Prozent)(?![\wäöüß]))/g, '$1\u00a0'); // prettier-ignore
  const monate = m => (m <= 1 ? 'im ersten Monat' : `in ${ceil(m - 1e-6)} Monaten`);

  // ---------------------------------------------------------------- the picture ----------------------------------------------------------------
  // money runs along the bottom, drawn with its root: at true length the eight things for 120 € would be one line beside a router for 7300
  const B = { w: 352, h: 186, l: 27, r: 4, o: 10, u: 33, rest: 46 },
    GRUND = B.h - B.u;
  function bild(P, an = '') {
    const K = P.kurve,
      aus = K[K.length - 1],
      W = P.weiter && P.weiter.p,
      ende = W || aus,
      oben = 1.05 * max(P.start, K[0].summe),
      breit = B.w - B.l - B.r - B.rest,
      f1 = v => v.toFixed(1),
      Q = W ? [...K, W] : K,
      // (the timber is much the same all the way: its foot is cut off, and looks it)
      unten = 10 * max(0, floor((min(...Q.map(p => p.mat)) - 9) / 10)),
      X = v => B.l + (ende.eur > 0 ? sqrt(v / ende.eur) : 0) * breit,
      Y = v => GRUND - (max(0, min(v, oben) - unten) / (oben - unten)) * (GRUND - B.o),
      rechts = B.w - B.r;
    // a stair: level until the next thing is bought, then down (or up) to what a board costs with it
    const stufen = g => Q.map((p, i) => (i ? `H${f1(X(p.eur))}V${f1(Y(g(p)))}` : `M${f1(X(p.eur))} ${f1(Y(g(p)))}`)).join('') + `H${rechts}`; // prettier-ignore
    const flaeche = (g, u) => {
      let d = stufen(g) + `V${f1(Y(u(aus === ende ? aus : W)))}`;
      for (let i = Q.length - 1; i > 0; i--) d += `H${f1(X(Q[i].eur))}V${f1(Y(u(Q[i - 1])))}`;
      return d + `H${f1(X(0))}Z`;
    };
    const mat = p => p.mat,
      zeit = p => p.mat + p.zeit,
      alles = p => p.summe;
    let s = '';
    for (const v of [0, 20, 40, 60, 80, 100, 120])
      if (v > unten + 4 && v < oben * 0.97) s += `<path class="netz" d="M${B.l} ${f1(Y(v))}H${rechts}"/><text class="fein" x="${B.l - 5}" y="${f1(Y(v) + 3.5)}" text-anchor="end">${v} €</text>`; // prettier-ignore
    s += `<path class="mat" d="${flaeche(mat, () => 0)}"/><path class="zeit" d="${flaeche(zeit, mat)}"/><path class="ger" d="${flaeche(alles, zeit)}"/><path class="fuge" d="${stufen(mat)}"/><path class="fuge" d="${stufen(zeit)}"/>`; // prettier-ignore
    // beyond the plan everything is pale: so it would go on
    const xa = X(aus.eur);
    if (W) s += `<rect class="blass" x="${f1(xa + 5)}" y="0" width="${f1(rechts - xa - 5)}" height="${GRUND}"/>`;
    s += `<path class="linie" d="${stufen(alles)}"/>`;
    if (W) s += `<rect class="blass halb" x="${f1(xa + 5)}" y="0" width="${f1(rechts - xa - 5)}" height="${GRUND}"/>`;
    if (unten) {
      let w = `M${B.l} ${GRUND - 7}`;
      for (let x = B.l; x < rechts - 1; x += 7) w += `q1.75 -3.4 3.5 0t3.5 0`;
      s += `<path class="riss" d="${w}"/>`;
    }
    s += `<path class="achse" d="M${B.l} ${GRUND}H${rechts}"/>`;
    for (const p of K.slice(1)) s += `<circle class="kauf${p.id === an ? ' an' : ''}" cx="${f1(X(p.eur))}" cy="${f1(Y(p.summe))}" r="${p.id === an ? 5 : 2.7}"/>`; // prettier-ignore
    if (W) s += `<circle class="kauf spaet${W.id === an ? ' an' : ''}" cx="${f1(X(W.eur))}" cy="${f1(Y(W.summe))}" r="${W.id === an ? 5 : 3.4}"/>`; // prettier-ignore
    // ---- three numbers: today, with the plan, with what comes too early
    const wort = (x, y, name, p, ende = '') =>
      `<text class="wort" x="${f1(x)}" y="${f1(y)}"${ende}>${esc(name)} <tspan>${de(round(p.summe))} €, ${de(round(p.m))} min</tspan></text>`;
    // (beside the first number, if the stair falls at once; else over its first tread)
    const steil = K.some(p => X(p.eur) < X(0) + 10 && Y(p.summe) > Y(K[0].summe) + 9);
    s += `<circle class="punkt" cx="${f1(X(0))}" cy="${f1(Y(K[0].summe))}" r="4"/>`;
    s += wort(X(0) + (steil ? 8 : 3), Y(K[0].summe) + (steil ? 4 : -9), 'Heute', K[0]);
    // (above the line behind it, and clear of the stairs that lead down to it)
    const y = Y(aus.summe) - 8,
      mitPlan = (x, y, e) => (K.length > 1 ? wort(x, y, 'Mit dem Plan', aus, e) : '');
    if (K.length > 1) s += `<circle class="punkt" cx="${f1(xa)}" cy="${f1(Y(aus.summe))}" r="4"/>`;
    if (!W) {
      const hoch = K.reduce((m, p, i) => ((K[i + 1] ? X(K[i + 1].eur) : rechts) > rechts - 128 ? min(m, Y(p.summe)) : m), GRUND); // prettier-ignore
      s += mitPlan(rechts, hoch - 8, ' text-anchor="end"');
    } else {
      s += mitPlan(xa + 8, y);
      // (off the top: beside its line instead of over it)
      if (W.summe > oben)
        s += wort(X(W.eur) - 8, B.o + (K.length > 1 ? 4 : 22), P.weiter.s.name, W, ' text-anchor="end"'); // prettier-ignore
      else s += wort(rechts, min(Y(W.summe) - 8, y - 14), P.weiter.s.name, W, ' text-anchor="end"');
    }
    // ---- how much has been spent when a group is through, and its name between
    const G = [[X(0), 0, '']];
    for (const g of P.gruppen) {
      const p = g.id === 'ab' || g.id === 'nicht' ? null : K.find(q => q.id === g.L[g.L.length - 1].id);
      if (p && p.eur > 0) G.push([X(p.eur), p.eur, g.name]);
    }
    if (W) G.push([X(W.eur), W.eur, 'zu früh']);
    // (money: first the ends, then what still has room between them; what has none is left out)
    const da = [];
    for (const i of [0, G.length - 1, ...(W ? [G.length - 2] : []), ...G.keys()]) {
      const [x, v] = G[i],
        t = v ? `${de(rund(v))} €` : '0',
        b = t.length * 2.9;
      if (da.some(q => q.i === i || abs(q.x - x) < q.b + b + 5)) continue;
      da.push({ i, x, b, t });
    }
    for (const q of da) s += `<path class="achse" d="M${f1(q.x)} ${GRUND}v4"/><text class="fein" x="${f1(q.x)}" y="${GRUND + 13.5}" text-anchor="middle">${q.t}</text>`; // prettier-ignore
    G.forEach(([x, , name], i) => {
      if (!i) return;
      const x0 = G[i - 1][0],
        b = x - x0;
      if (b < 4) return;
      s += `<path class="band ${name === 'zu früh' ? 'spaet' : 'b' + i}" d="M${f1(x0 + 1)} ${GRUND + 19}H${f1(x - 1)}"/>`;
      if (b > name.length * 5) s += `<text class="fein name" x="${f1((x0 + x) / 2)}" y="${GRUND + 30}" text-anchor="middle">${name}</text>`; // prettier-ignore
    });
    const vor = `Was ein Brett kostet, je mehr ausgegeben ist. Heute ${de(round(K[0].summe))} Euro und ${de(round(K[0].m))} Minuten.${K.length > 1 ? ` Mit dem Plan, zusammen rund ${de(rund(aus.eur))} Euro, ${de(round(aus.summe))} Euro und ${de(round(aus.m))} Minuten.` : ''}${W ? ` Mit ${P.weiter.s.name}, zusammen rund ${de(rund(W.eur))} Euro, ${de(round(W.summe))} Euro und ${de(round(W.m))} Minuten.` : ''}`;
    return `<svg class="ffk-svg" viewBox="0 0 ${B.w} ${B.h}" role="img" aria-label="${esc(vor)}">${s}<path class="zeiger" d=""/></svg>`;
  }
  // where every point stands, for the finger over the picture
  function punkte(P) {
    const Q = P.weiter ? [...P.kurve, P.weiter.p] : P.kurve,
      e = Q[Q.length - 1].eur;
    return Q.map(p => ({ p, x: B.l + (e > 0 ? sqrt(p.eur / e) : 0) * (B.w - B.l - B.r - B.rest) }));
  }

  // ---------------------------------------------------------------- the words ----------------------------------------------------------------
  function satz(P) {
    const K = P.kurve,
      G = id => P.gruppen.find(g => g.id === id),
      s = G('sofort'),
      aus = K[K.length - 1],
      m0 = round(K[0].m),
      w = P.weiter && P.weiter.s,
      T = [];
    if (!P.L.length) T.push(`Bei ${P.monat} Brettern im Monat habt ihr alles, was sich lohnt.`);
    else {
      const p = s && K.find(q => q.id === s.L[s.L.length - 1].id);
      if (p) T.push(s.eur[1] < 1 ? `Ohne einen Euro werden aus ${m0} Minuten je Brett <b>${round(p.m)}</b>.` : `<b>Kleinteile für ${eur(s.eur)}</b> machen aus ${m0} Minuten je Brett <b>${round(p.m)}</b>.`); // prettier-ignore
      if (P.L.length > (s ? s.L.length : 0)) T.push(`Alles, was sich bei ${P.monat} Brettern im Monat lohnt, kostet zusammen ${eur(P.L[P.L.length - 1].summe)} und bringt euch auf ${round(aus.m)}.`); // prettier-ignore
    }
    if (w) T.push(`${esc(w.name)}: erst ab ${w.schwelle} Brettern im Monat.`);
    return T.join(' ');
  }
  function arbeit(P) {
    const std = m => de(round((m * P.monat) / 60)),
      aus = P.kurve[P.kurve.length - 1];
    return `${Z.eigen ? '' : 'Angenommen: Stellt es so ein, wie es bei euch ist. '}${P.monat} Bretter sind heute ${std(P.kurve[0].m)} Stunden Arbeit im Monat${P.L.length ? `, mit dem Plan ${std(aus.m)}` : ''}.`;
  }
  const quali = q =>
    `<span class="ffk-q" role="img" aria-label="Qualität ${q} von 3" title="Qualität ${q} von 3">${[1, 2, 3].map(i => `<i${i <= q ? ' class="an"' : ''}></i>`).join('')}</span>`;
  const preis = s => (s.fremd ? 'rund 3 € je Brett' : s.eur[1] < 1 ? 'nichts zu kaufen' : eur(s.eur));
  // what it brings, in one word for the end of the line
  function bringt(s) {
    if (s.minuten >= 0.95) return `−${de(round(s.minuten))} min`;
    if (s.jeBrett >= 0.1) return `−${s.jeBrett.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`; // prettier-ignore
    return s.muss ? (s.q > 1 ? 'hält besser' : 'schützt') : '';
  }
  function wann(s) {
    if (s.wann === 'ab') return `ab ${s.schwelle} Brettern im Monat`;
    if (s.wann === 'nicht') return '';
    if (s.muss) return s.q > 1 ? 'für die Fugen' : 'für eure Lunge';
    return s.eur[1] < 1 ? '' : `bezahlt ${monate(s.monate)}`;
  }

  // ---------------------------------------------------------------- the list ----------------------------------------------------------------
  const S = { K: null, o: null, P: null };
  function zeile(s) {
    const { K, o } = S,
      auf = K.F.tipp === s.id,
      an = o.drin(s),
      haken = s.wege && Object.keys(s.wege).length > 0 && (abs(s.minuten) > 0.01 || abs(s.jeBrett) > 0.01),
      zu = haken && !an && o.zu(s),
      klein = [preis(s), wann(s)].filter(Boolean).join(', ');
    return `<div class="ffk-z${an ? ' an' : ''}${auf ? ' auf' : ''}" data-ffk-z="${s.id}">${
      haken
        ? `<input type="checkbox" id="fft-${s.id}" data-tipp="${s.id}" aria-label="${esc(s.name)}: oben mitrechnen"${an ? ' checked' : ''}${zu ? ' disabled title="Das macht die Fräse"' : ''}>`
        : '<span></span>'
    }<button type="button" class="ffk-k" data-tippauf="${s.id}" aria-expanded="${auf}"${auf ? ` aria-controls="ffk-${s.id}"` : ''}><span class="ffk-n"><b>${s.nr ? `<u>${s.nr}</u>` : ''}${esc(s.name)}</b><small>${klein}</small>${s.wann === 'nicht' ? `<small>${esc(s.warum)}</small>` : ''}</span><span class="ffk-b"><b>${bringt(s)}</b>${quali(s.q)}</span><i class="ff-wi" aria-hidden="true"></i></button>${auf ? karte(s) : ''}</div>`;
  }
  function gruppe(g) {
    const kopf = (rechts, text) =>
      `<h5><span>${g.name}</span>${rechts ? `<small>${rechts}</small>` : ''}</h5>${text ? `<p class="gg-leise">${text}</p>` : ''}`;
    if (g.id === 'nicht') {
      const { tipp } = S.K.F,
        auf = tipp === 'nicht' || g.L.some(s => s.id === tipp);
      return `<section class="ffk-g">${kopf('')}<p class="gg-leise">${auf ? '' : `${esc(g.L.map(s => s.name).join(', '))}. `}<button type="button" class="ff-link" data-tippauf="nicht" aria-expanded="${auf}">${auf ? 'Zuklappen' : 'Warum nicht?'}</button></p>${auf ? g.L.map(zeile).join('') : ''}</section>`;
    }
    const summe = g.id === 'ab' ? '' : [g.eur[1] < 1 ? '' : eur(g.eur), g.minuten >= 0.95 ? `−${de(round(g.minuten))} min` : ''].filter(Boolean).join(', '); // prettier-ignore
    return `<section class="ffk-g">${kopf(summe, g.satz)}${g.L.map(zeile).join('')}</section>`;
  }

  // ---------------------------------------------------------------- the card ----------------------------------------------------------------
  function karte(s) {
    const T = FANLEIT.karte(s.id, s.J),
      { o } = S,
      F = [],
      feld = (name, wert) => wert && F.push(`<dt>${name}</dt><dd>${wert}</dd>`),
      eigen = s.selbst && !s.selbst.teil ? s.selbst : null;
    const teuer = s.fremd
      ? 'rund 3 € je Brett, nichts zu kaufen'
      : s.eur[1] < 1
        ? 'nichts zu kaufen'
        : `${!s.bau && (s.gebraucht || eigen) ? 'neu ' : ''}${eur(s.eur)}${s.gebraucht ? `, gebraucht ${eur(s.gebraucht)}` : ''}${eigen && !s.bau ? `, selbst gebaut rund ${de(rund(eigen.eur))}\u00a0€` : ''}`; // prettier-ignore
    feld(s.bau ? 'Material' : 'Preis', `${teuer}${s.sonst ? `. ${satzfest(s.sonst)}` : ''}`);
    if (s.minuten >= 0.05 || s.jeBrett >= 0.05)
      feld(
        'Spart',
        `${de(s.minuten, 1)} Minuten und ${s.jeBrett.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} € je Brett${s.mehr > 0 ? `, dazu ${s.mehr === 1 ? 'ein Brett' : `${s.mehr} Bretter`} mehr aus jedem Block` : ''}`
      );
    if (s.rettet) feld('Bezahlt', `sobald er ${s.rettet} Bretter gerettet hat`);
    else if (s.muss) feld('Bezahlt', 'Das ist für die Gesundheit, nicht für die Rechnung.');
    else if (s.eur[1] >= 1 && s.ab < 1e5) {
      const n = `nach ${de(s.ab >= 100 ? round(s.ab / 10) * 10 : s.ab)} Brettern`;
      feld('Bezahlt', s.wann === 'nicht' ? n : s.wann === 'ab' ? `${n}: bei euch ${de(ceil(s.monate))} Monate, ab ${s.schwelle} im Monat zwei Jahre` : `${n}, bei euch ${monate(s.monate)}`); // prettier-ignore
    }
    feld('Qualität', `${quali(s.q)}${esc(s.gut)}`);
    if (s.vor.length)
      feld('Vorher', `<ul>${s.vor.map(v => `<li class="${v.ok === false ? 'offen' : 'da'}">${satzfest(v.text)}${typeof v.ok === 'number' ? ` (Nummer ${v.ok})` : ''}</li>`).join('')}</ul>`); // prettier-ignore
    const steht = s.id === 'fraese' && o.steht('fert-fraese'),
      knopf = [
        s.V
          ? `<button type="button" class="gg-btn sm" data-akt="strom" data-kraft="nimm:${s.V.Q.id}:${s.V.n}">Ansehen</button>`
          : '',
        steht
          ? '<button type="button" class="gg-btn sm" data-akt="fraese">Zusehen</button>'
          : o.film(s)
            ? `<button type="button" class="gg-btn sm" data-akt="seh" data-seh="${s.id}">Zusehen</button>`
            : '',
        steht || !o.ding(s.typ)
          ? ''
          : s.id === 'fraese'
            ? '<button type="button" class="gg-btn sm" data-akt="stelle">In den Garten stellen</button>'
            : `<button type="button" class="gg-btn sm" data-ffk="stelle" data-typ="${s.typ}">In den Garten stellen</button>`,
        `<button type="button" class="gg-btn sm" data-habe="${s.id}${s.V ? `:${s.V.Q.id}:${s.V.n}` : ''}">Haben wir jetzt</button>`,
      ].join(''),
      // (the planner sets its usual size, the plan reckons with this one)
      groesse = s.wahl && o.ding(s.typ) ? `<p class="gg-leise">Im Garten dann ${esc(s.wahl)} wählen.</p>` : '';
    const liste = (titel, L) => `<h6>${titel}</h6><ol>${L.map(t => `<li>${satzfest(t)}</li>`).join('')}</ol>`,
      extra = [
        s.spaeter ? 'Kommt später die Portalfräse, macht sie das mit.' : '',
        s.id === 'fraese' ? o.zuerst(s) : '',
      ].filter(Boolean);
    const b = T.bauen;
    return `<div class="ffk-karte" id="ffk-${s.id}"><p>${satzfest(T.worum)}</p>${extra.map(t => `<p>${esc(t)}</p>`).join('')}<dl>${F.join('')}</dl><div class="ff-knoepfe">${knopf}</div>${groesse}${liste('So baust du es auf', T.aufbau)}${liste('So benutzt du es', T.benutzen)}<div class="ffk-acht"><h6>Darauf achten</h6><ul>${T.achten.map(t => `<li>${satzfest(t)}</li>`).join('')}</ul></div>${
      b
        ? `<h6>Selbst bauen</h6><p>${esc(b.was)}, rund ${b.std} ${b.std === 1 ? 'Stunde' : 'Stunden'}.</p><table class="ff-tab"><tbody>${b.teile.map(([t, v]) => `<tr><td>${satzfest(t)}</td><td>${de(v)}\u00a0€</td></tr>`).join('')}<tr class="sum"><td>Zusammen</td><td>rund ${de(rund(b.eur))} €</td></tr></tbody></table>`
        : ''
    }</div>`;
  }

  // ---------------------------------------------------------------- the whole ----------------------------------------------------------------
  const teile = {
    satz: () => satz(S.P),
    std: () => `${arbeit(S.P)} Eure Stunde zählt ${de(S.K.Z.satz)} €. <button type="button" class="ff-link" data-akt="satz">Ändern</button>`, // prettier-ignore
    bild: () => `${bild(S.P, S.K.F.tipp)}<p class="ffk-lese" hidden></p>`,
    liste: () => S.P.gruppen.map(gruppe).join(''),
  };
  function html(K, o) {
    Object.assign(S, { K, o, P: o.plan(Z.monat) });
    const teil = (id, tag, k = '') =>
      `<${tag}${k ? ` class="${k}"` : ''} data-ffk-teil="${id}">${teile[id]()}</${tag}>`;
    return `<section class="ff-tipps ffk" aria-labelledby="ffk-titel"><h4 id="ffk-titel">Anschaffungsplan</h4>${teil('satz', 'p')}
<div class="ff-regler"><label for="ffk-monat">Bretter im Monat</label><input id="ffk-monat" type="range" min="${VON}" max="${BIS}" step="5" value="${Z.monat}" data-ffk="monat"><output for="ffk-monat">${Z.monat}</output></div>${teil('std', 'p', 'gg-leise')}
<figure><h6>Was ein Brett kostet, je mehr ihr ausgegeben habt</h6>${teil('bild', 'div', 'ffk-bild')}<figcaption><span><i class="ger"></i>Geräte, auf zwei Jahre verteilt</span><span><i class="zeit"></i>eure Zeit</span><span><i class="mat"></i>Material und Benzin, unten gekürzt</span><span>Geld gestaucht gezeichnet</span></figcaption></figure>
${o.habt}<p class="gg-leise ffk-lies">Rechts steht, was es je Brett spart, darunter Punkte für die Qualität. Ein Klick zeigt, wie es geht.</p>${teil('liste', 'div')}
<p class="gg-leise">Der Haken rechnet es oben mit, „Haben wir jetzt“ macht es zu eurem Heute. Preise sind Richtpreise vom Dezember 2026, zum Teil geschätzt, ohne Dach und Anschluss. Auch die Minuten sind geschätzt, bis ihr unter „Eure Zeiten“ eigene eintragt. Nicht im Plan, aber von Anfang an nötig: Maske, Brille, Gehörschutz und ein Metalleimer mit Deckel für Öllappen.</p></section>`;
  }
  // only what follows from the number of boards: the slider itself stays under the finger
  function neu() {
    const e = document.querySelector('#ggfertigung .ffk');
    if (!e || !S.o) return;
    S.P = S.o.plan(Z.monat);
    for (const id of Object.keys(teile)) e.querySelector(`[data-ffk-teil="${id}"]`).innerHTML = teile[id]();
    e.querySelector('output').textContent = Z.monat;
  }

  // ---- its own controls; everything else goes through the sheet (gg/gg_fertigung.js, gg/gg_fertigung_kette.js) ----
  const in_ = (e, s) => (e.target && e.target.closest ? e.target.closest('#ggfertigung .ffk ' + s) : null);
  let spT = 0;
  document.addEventListener('input', e => {
    const t = in_(e, '[data-ffk="monat"]');
    if (!t) return;
    Object.assign(Z, { monat: max(VON, min(BIS, +t.value || FKAUF.MONAT)), eigen: true });
    neu();
    clearTimeout(spT);
    spT = setTimeout(() => SAVE.set(KEY, { monat: Z.monat }), 250);
  });
  // a card is opened, the one above it closes: the line under the finger stays where it is, and what it opens is in sight
  let hielt = null;
  document.addEventListener(
    'click',
    e => {
      const b = in_(e, '[data-tippauf]');
      hielt = b ? { id: b.dataset.tippauf, y: b.getBoundingClientRect().top } : null;
    },
    true
  );
  document.addEventListener('click', e => {
    const w = in_(e, '[data-ffk="stelle"]');
    if (w && window.GG && window.GGFERTIGUNG) {
      window.GGFERTIGUNG.zeige(false);
      window.GG.arm('bau', w.dataset.typ);
    }
    if (!hielt) return;
    const q = document.querySelector(`#ggfertigung .ffk [data-tippauf="${hielt.id}"]`),
      i = q && q.closest('.gg-inhalt');
    if (i) {
      i.scrollTop += q.getBoundingClientRect().top - hielt.y;
      const k = q.closest('.ffk-z.auf');
      if (k) {
        const a = k.getBoundingClientRect(),
          c = i.getBoundingClientRect();
        i.scrollTop += max(0, min(a.top - c.top - 4, a.bottom - c.bottom + 12));
      }
    }
    hielt = null;
  });
  // the finger over the picture: the purchase next to it, in words
  document.addEventListener('pointermove', e => {
    if (!document.body.dataset.ggfertigung) return;
    const f = in_(e, '.ffk-bild'),
      alt = document.querySelector('#ggfertigung .ffk-lese:not([hidden])');
    if (!f) {
      if (alt) {
        alt.hidden = true;
        alt.parentNode.querySelector('.zeiger').setAttribute('d', '');
      }
      return;
    }
    const v = f.querySelector('svg'),
      r = v.getBoundingClientRect(),
      x = ((e.clientX - r.left) / r.width) * B.w,
      L = punkte(S.P).filter(q => q.p.id),
      q = L.reduce((a, c) => (a && abs(a.x - x) <= abs(c.x - x) ? a : c), null),
      t = f.querySelector('.ffk-lese');
    if (!q) return;
    const n = [...S.P.L, ...S.P.ab].find(s => s.id === q.p.id);
    t.innerHTML = `<b>${esc(n.name)}</b>zusammen ${de(rund(q.p.eur))} €, ein Brett ${de(q.p.summe, 0)} € und ${de(round(q.p.m))} min`;
    t.hidden = false;
    v.querySelector('.zeiger').setAttribute('d', `M${q.x.toFixed(1)} ${B.o}V${GRUND}`);
  });
  return { Z, html, bild, satz, eur };
})();
window.GGFKAUF = GGFKAUF;
