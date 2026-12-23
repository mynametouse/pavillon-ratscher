// ===================== versorgung waerme: heat to see and to use (GGWAERME) =====================
// 1. „Wärme“ in the properties of a building (planned or of today): where its heat goes, what insulation changes, a January morning as a curve, the wood a
//    year takes. Of a stove: what it can do here, the model with its price and source. Of a round stack: how the wood dries. Of an insulation: the wall's
//    temperatures from inside to outside with the dew point. All numbers from vs/vs_waerme*.js.
// 2. The stoves of the plan burn: lay wood, light it, put more on (GGFEUER: light, crackle, smoke from the chimney); flames only while it burns.
// Nothing is computed before a section is shown, nothing runs per frame without a stove in the plan.
import * as THREE from 'three';
import { GG } from './gg_rahmen.js';
import { KERN } from '../core/kern.js';
import { scene } from '../core/head.js';
import { markDirty } from '../core/assets.js';
import { BUILD, COL, DOORS } from '../core/geo.js';
import { cellItems, CG, phOk, toLocal } from '../game/walkable.js';
import { PLAY } from '../game/play.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBFORM } from '../gbau/gb_form.js';
import { GBINNEN } from '../gbau/gb_innen.js';
import { GPLAN } from '../gplan/gplan.js';
import { VSKERN } from '../vs/vs_kern.js';
import { VSNUTZ } from '../vs/vs_nutzung.js';
import { VSPROD } from '../vs/vs_produkte.js';
import { VSWAERME } from '../vs/vs_waerme.js';
import { VSWHAUS } from '../vs/vs_waerme_haus.js';
import { VSWHOLZ } from '../vs/vs_waerme_holz.js';
import { VSWORT } from '../vs/vs_waerme_ort.js';
import { GGFEUER } from './gg_feuer.js';
export const GGWAERME = (() => {
  const { esc } = GG,
    de = (v, n = 0) =>
      (+v).toLocaleString('de-DE', { minimumFractionDigits: n, maximumFractionDigits: n }).replace('-', '−'),
    GRUND = { stoff: 'holzfaser', cm: '10', glas: 'zwei' };
  // how often one is there, and what stands today: the tool „Versorgung“ knows (gg/gg_versorgung.js), else weekends for two
  const nutzung = () => VSNUTZ.ok((window.GGVS && window.GGVS.stand.nutz) || { wie: 'wochenende', leute: 2 });
  const item = id => GBAU.state.items.find(q => q.id === id) || null;
  const netz = () =>
    VSKERN.netz(GBAU.state.items, GPLAN.site(), {
      heute: (window.GGVS && window.GGVS.stand.heute) || undefined,
      ohnePavillon: (window.PHASE | 0) < 1, // (today it is an idea: only the old garage stands on its slab)
    });
  // the node of what is chosen: a planned house or a building of today
  const knotenId = s => (s.art === 'bestand' ? 'b:' + s.id : s.id);
  const istHaus = s => {
    if (s.art === 'bestand') return VSWHAUS.HEUTE.includes(s.id);
    const it = s.art === 'bau' && item(s.id),
      T = it && GBKAT.typ(it.typ);
    return !!T && T.kind === 'haus';
  };
  const geraet = s => {
    const it = s.art === 'bau' && item(s.id),
      T = it && GBKAT.typ(it.typ);
    return T && T.vs && T.vs.gewerk === 'waerme' ? { it, T, o: GBKAT.opts(it.typ, it.o) } : null;
  };
  const daemmungIn = (N, id) => [...N.knoten.values()].find(k => k.im === id && k.art === 'daemmung') || null;

  // ---------------- small pictures ----------------
  // the felt temperature on a January morning: grey as it is without insulation, coloured as it stands now
  function kurve(L, ziel, ta) {
    const W = 268,
      H = 118,
      x0 = 24,
      y0 = 96,
      T1 = 150,
      x = m => x0 + (m / T1) * (W - x0 - 6),
      y = t => y0 - ((Math.min(28, t) - -4) / 32) * (y0 - 8),
      weg = P =>
        P.filter(p => p[0] <= T1 && p[0] % 3 === 0)
          .map((p, i) => (i ? 'L' : 'M') + x(p[0]).toFixed(1) + ' ' + y(p[2]).toFixed(1))
          .join('');
    let h = `<svg class="gg-wa-bild" viewBox="0 0 ${W} ${H}" role="img" aria-label="Aufheizen an einem Januarmorgen">`;
    for (const t of [0, 10, 20])
      h += `<path class="g" d="M${x0} ${y(t)}H${W - 6}"/><text x="${x0 - 4}" y="${y(t) + 3}" text-anchor="end">${t}°</text>`;
    for (const m of [0, 60, 120])
      h += `<text x="${x(m)}" y="${y0 + 14}" text-anchor="${m ? 'middle' : 'start'}">${m ? m / 60 + ' Std.' : 'anzünden'}</text>`;
    h += `<path class="z" d="M${x0} ${y(ziel)}H${W - 6}"/>`;
    for (const e of L) h += `<path class="${e.k}" d="${weg(e.A.P)}"/>`;
    const B = L[L.length - 1];
    if (B.A.min != null && B.A.min <= T1) h += `<circle class="p" cx="${x(B.A.min)}" cy="${y(ziel)}" r="3.5"/>`;
    return h + `<text x="${W - 6}" y="${y0 - 5}" text-anchor="end">draußen ${de(ta)} °C</text></svg>`;
  }
  // where the heat goes
  const balken = V =>
    `<ul class="gg-wa-balken">${V.teile
      .filter(t => t.anteil > 0.015)
      .map(
        t =>
          `<li><span>${esc(t.name)}</span><i><b style="width:${Math.max(2, t.anteil * 100).toFixed(0)}%"></b></i><em>${de(t.anteil * 100)} %</em></li>`
      )
      .join('')}</ul>`;
  // the wall from inside to outside: layers, the temperature through them, the dew point
  function wand(w) {
    const S = VSWHAUS.STOFF[w.stoff],
      D = [
        ['Innenschalung', 1.5, 0.13, 's'],
        ['', w.cm, S.l * 1, 'd'],
        ['Holzfaserplatte', 2.2, 0.048, 'w'],
        ['Luft', 3, 0, 'l'],
        ['Bretter', 2.2, 0.13, 's'],
      ],
      W = 268,
      H = 126,
      sum = D.reduce((s, e) => s + e[1], 0),
      k = 168 / sum,
      ti = 20,
      ta = -5,
      R = 0.26 + D.reduce((s, e) => s + (e[2] ? e[1] / 100 / e[2] : 0), 0) - 2.2 / 100 / 0.13,
      y = t => 90 - ((t - -10) / 34) * 76,
      tau = VSWHAUS.taupunkt(w).tau;
    let x = 50,
      r = 0.13,
      P = [
        [6, ti],
        [44, ti],
        [50, ti - (25 * 0.13) / R],
      ],
      xt = null,
      h = `<svg class="gg-wa-bild" viewBox="0 0 ${W} ${H}" role="img" aria-label="Temperatur in der Wand">`;
    for (const e of D) {
      const b = e[1] * k;
      h += `<rect class="${e[3]}" x="${x.toFixed(1)}" y="8" width="${b.toFixed(1)}" height="84"/>`;
      if (e[3] === 'd')
        h += `<path class="b" d="M${x} 8V92"/><text x="${(x + b / 2).toFixed(1)}" y="106" text-anchor="middle">${esc(S.name)} ${w.cm} cm</text>`;
      x += b;
      if (e[3] === 'l') P.push([x, ta]);
      else if (P[P.length - 1][1] > ta) {
        r += e[1] / 100 / e[2];
        P.push([x, Math.max(ta, ti - (25 * r) / R)]);
      }
    }
    P.push([W - 6, ta]);
    for (let i = 1; i < P.length; i++)
      if (xt == null && P[i][1] <= tau)
        xt = P[i - 1][0] + ((P[i][0] - P[i - 1][0]) * (P[i - 1][1] - tau)) / (P[i - 1][1] - P[i][1]);
    h += `<path class="z" d="M6 ${y(tau).toFixed(1)}H${W - 6}"/><path class="jetzt" d="${P.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + y(p[1]).toFixed(1)).join('')}"/>`;
    if (xt != null) h += `<circle class="p" cx="${xt.toFixed(1)}" cy="${y(tau).toFixed(1)}" r="3.5"/>`;
    return (
      h +
      `<text x="6" y="${y(ti) - 5}">20°</text><text x="${W - 6}" y="${y(ta) + 13}" text-anchor="end">−5°</text><text x="6" y="${y(tau) + 12}">${de(tau)}° nass</text><text x="6" y="122">Zimmer</text><text x="${W - 6}" y="122" text-anchor="end">draußen</text></svg>`
    );
  }
  function trockenBild(art) {
    const T = VSWHOLZ.trocken({ art }),
      R = VSWHOLZ.trocken({ art, spalt: false }),
      W = 268,
      H = 108,
      x = m => 24 + (m / 24) * (W - 30),
      y = w => 88 - (w / 0.6) * 80,
      weg = K =>
        K.filter(e => e[0] <= 24)
          .map((e, i) => (i ? 'L' : 'M') + x(e[0]).toFixed(1) + ' ' + y(e[1]).toFixed(1))
          .join('');
    let h = `<svg class="gg-wa-bild" viewBox="0 0 ${W} ${H}" role="img" aria-label="Trocknen des Holzes">`;
    for (const w of [0, 0.2, 0.4])
      h += `<path class="${w === 0.2 ? 'z' : 'g'}" d="M24 ${y(w)}H${W - 6}"/><text x="20" y="${y(w) + 3}" text-anchor="end">${w * 100}</text>`;
    h += `<path class="alt" d="${weg(R.kurve)}"/><path class="jetzt" d="${weg(T.kurve)}"/>`;
    if (T.fertig) h += `<circle class="p" cx="${x(T.fertig)}" cy="${y(0.2)}" r="3.5"/>`;
    h += `<text x="24" y="102">Januar gefällt</text><text x="${x(12)}" y="102" text-anchor="middle">1 Jahr</text><text x="${W - 6}" y="102" text-anchor="end">2 Jahre</text></svg>`;
    return { h, T, R };
  }

  // ---------------- the section of a building ----------------
  const MERK = new Map();
  function jahrVon(S, Q, nu) {
    const k = JSON.stringify([S.name, S.warm, S.V, S.teile.map(t => [t.A, t.U]), Q.map(q => [q.kw, q.art]), nu]);
    if (!MERK.has(k)) {
      if (MERK.size > 60) MERK.clear();
      MERK.set(k, VSWAERME.hausjahr(S, Q, nu));
    }
    return MERK.get(k);
  }
  const rest = (S, id, N) => {
    const k = N.knoten.get(id);
    return VSWHAUS.vonKnoten(k, null) || S;
  };
  // a stove that is part of the furnishing (gbau/gb_innen.js: „Winterabend am Ofen“) warms the room just as well; its power is assumed
  const MOEBELOFEN = { holzofen: { kw: 4, eta: 0.75, kg: 70 }, kaminofen: { kw: 5, eta: 0.8, kg: 110 } };
  function moebelOfen(it) {
    const B = it && GBAU.built(it),
      e = B && B.innen && (B.innen.liste || []).find(q => MOEBELOFEN[q.d]),
      d = e && GBINNEN.ding(e.d);
    return e ? Object.assign({ name: d ? d.name : 'Ofen', art: 'dauer', moebel: true }, MOEBELOFEN[e.d]) : null;
  }
  function lage(s) {
    const N = netz(),
      id = knotenId(s),
      S = VSWAERME.haus(N, id);
    if (!S) return null;
    const S0 = rest(S, id, N),
      Q = VSWAERME.quellen(N, id),
      moebel = s.art === 'bau' && !Q.some(q => q.kw) ? moebelOfen(item(s.id)) : null,
      nu = nutzung(),
      ofen = Q.find(q => q.kw) || moebel,
      gedacht = ofen || { kw: 4, eta: 0.78, kg: 90, art: 'dauer', gedacht: true };
    if (moebel) Q.push(moebel);
    return { N, id, S, S0, Q, nu, ofen, gedacht, D: daemmungIn(N, id) };
  }
  // a cold January morning: −3 °C outside, inside hardly warmer
  const TA = -3;
  const morgen = (S, o) => VSWHAUS.aufheizen(S, o, { ta: TA, t0: 0, ziel: 18, dauer: 180 });
  const zeit = A => (A.min < 60 ? `${Math.round(A.min)} Minuten` : `${de(A.min / 60, 1)} Stunden`);
  const satz = (A, womit) =>
    A.min == null
      ? `${womit[0].toUpperCase()}${womit.slice(1)} <b>wird es nicht 18 Grad warm</b>`
      : `<b>${zeit(A)} bis 18 Grad</b> ${womit}`;
  const ofenDazu = '<button type="button" class="gg-btn sm pri" data-wa="ofen">Ofen hineinstellen</button>';
  function hausHtml(s) {
    const L = lage(s);
    if (!L) return '';
    const { S, S0, Q, nu, ofen, gedacht, D } = L,
      V = VSWHAUS.verlust(S),
      last = VSWHAUS.last(S),
      wer = `${VSNUTZ.WIE.find(w => w.id === nu.wie).name}, ${nu.leute} ${nu.leute > 1 ? 'Leute' : 'Person'}`,
      J = jahrVon(S, Q.length ? Q : [gedacht], nu),
      m = VSWHOLZ.menge(J.kwh, { eta: 1 }),
      rm = Q.length ? J.rm : m.rm / 0.78;
    let h = '';
    if (S.kabine) {
      h += `<p class="gg-wa-satz">Eine Sauna wird kurz und kräftig geheizt: <b>rund ${S.art ? 10 : 12} kg Holz</b> für einen Abend. ${S.art ? 'Das Fass hat keine Dämmung, dafür ist der Raum klein: Nach einer guten halben Stunde kann es losgehen.' : 'Die 5 cm Dämmung hinter der Schalung ist schon dabei.'}</p>`;
      h += `<p class="gg-wa-satz">Im Jahr etwa <b>${de(J.rm, 1)} Raummeter</b> (${esc(wer)}).</p>`;
      return h;
    }
    // a house for the warm half of the year: why no stove, where the warmth would go, what one does instead
    if (S.sommer) {
      h += `<p class="gg-wa-satz"><b>Ein Platz für die warme Zeit.</b> ${esc(S.sommer)}</p>`;
      h += `<div class="gg-mono">Wo die Wärme hinginge</div>${balken(V)}<p class="gg-wa-satz">Bei 0 °C draußen wären <b>${de((V.h * 20) / 1000, 1)} kW</b> nötig, für ${de(S.grund)} m².</p>`;
      return h + hilft(S, V) + annahmen(S);
    }
    // --- the morning ---
    const A = morgen(S, gedacht),
      A0 = morgen(S0, gedacht),
      zu = !!D;
    // clay and a storage stove: slow, and warm for long
    const traege = S.art && A.min == null && gedacht.art === 'speicher';
    h += `<div class="gg-mono">Ein Januarmorgen</div><p class="gg-wa-satz">${
      traege
        ? `<b>Lehm wird langsam warm.</b> Am ersten Tag bleibt es kühl, nach etwa ${de(Math.max(2, (S.cwirk / V.h / 24) * 2.5))} Tagen mit Feuer morgens und abends ist die Wand warm. Dann hält das Haus 20 Grad, bis es draußen ${de(20 - (gedacht.kw * 1000) / V.h)} °C hat`
        : `${satz(A, ofen ? (ofen.moebel ? `mit dem Ofen im Zimmer (${de(ofen.kw)} kW, Annahme)` : `mit ${de(ofen.kw, 1)} kW`) : 'mit einem Ofen von 4 kW')}${zu && A0.min !== A.min ? `. ${S0.schon ? 'So wie gebaut' : 'Ohne Dämmung'}: ${A0.min == null ? 'nie' : zeit(A0)}` : ''}`
    }.</p>`;
    h += kurve(
      zu
        ? [
            { k: 'alt', A: A0 },
            { k: 'jetzt', A },
          ]
        : [{ k: 'jetzt', A }],
      18,
      TA
    );
    if (!ofen)
      h += S.art
        ? '<p class="gg-wa-satz">Leer geräumt hat es keinen Ofen. Mit der Einrichtung kommt er wieder.</p>'
        : `<div class="gg-row">${ofenDazu}</div>`;
    // --- where it goes ---
    h += `<div class="gg-mono">Wo die Wärme hingeht</div>${balken(V)}`;
    h += `<p class="gg-wa-satz">Bei 0 °C draußen braucht es <b>${de((V.h * 20) / 1000, 1)} kW</b>, bei −15 °C ${de(last, 1)} kW.${ofen && last > ofen.kw * 1.1 && !traege ? ` Der Ofen hält 20 Grad bis ${de(20 - (ofen.kw * 1000) / V.h)} °C.` : ''}</p>`;
    // --- insulation, or what helps a house of another kind ---
    h += S.art ? hilft(S, V) : daemmen(S0, V, D);
    // --- the year ---
    const wald = VSWHOLZ.wald();
    h += `<div class="gg-mono">Holz im Jahr</div><p class="gg-wa-satz"><b>${rm < 0.05 ? 'fast keins' : de(rm, 1) + ' Raummeter Fichte'}</b> · ${esc(wer)}${rm > 0.2 ? `, rund ${de(Math.max(2, VSWHOLZ.arbeit(rm).h))} Stunden Arbeit` : ''}. Die Klinge gibt jedes Jahr etwa ${de(wald.rm)} Raummeter Brennholz her, ohne weniger zu werden.</p>`;
    if (S.glashaus) {
      const J0 = jahrVon(Object.assign({}, S, { glas: 0, name: S.name + ' ohne Sonne' }), Q.length ? Q : [gedacht], nu);
      if (J0.kwh > 50)
        h += `<p class="gg-wa-satz">Die Sonne durchs Glas deckt <b>${de((1 - J.kwh / J0.kwh) * 100)} %</b> der Wärme im Jahr. Nachts geht sie wieder hinaus: Ein Steinboden und volle Wasserfässer heben sie bis zum Abend auf.</p>`;
    }
    if (Q.length && J.deckung < 0.96)
      h += `<p class="gg-note warn"><span>An den kältesten Tagen reicht der Ofen nicht: ${de(J.deckung * 100)} % der Wärme kommen an.</span></p>`;
    // --- frost ---
    const Ta = -5,
      hh = (-S.cwirk / V.h) * Math.log((0 - Ta) / (18 - Ta));
    h += `<details class="gg-wa-mehr"><summary>Wenn niemand da ist</summary><p>Geht das Feuer bei −5 °C aus, friert es hier drinnen nach etwa <b>${de(hh)} Stunden</b>. Vor der Abfahrt Wasser ablassen: Pumpe, Filter, Boiler, Hähne.</p><p>Ein Akku darf unter 0 °C nicht geladen werden. Eine Kiste mit 5 cm Dämmung hält ihn mit rund ${de(VSWHAUS.frostfrei(1.7, 0.65, -10))} Watt auch bei −10 °C frostfrei. Einfacher: im Winter mit nach Hause nehmen.</p></details>`;
    if (ofen && S.rohr) h += `<p class="gg-wa-satz">${esc(S.rohr)}</p>`;
    if (ofen && (S.art || ofen.moebel))
      h +=
        '<p class="gg-wa-satz">Vor dem ersten Feuer nimmt der Schornsteinfeger den Ofen ab. In den Raum gehört ein Kohlenmonoxid-Melder, er kostet um 40 €.</p>';
    return h + annahmen(S);
  }
  const annahmen = S =>
    S.annahme && S.annahme.length
      ? `<details class="gg-wa-mehr"><summary>Annahmen</summary><p>${S.annahme.map(esc).join('. ')}.</p><p>Gerechnet nach DIN EN ISO 6946 und DIN EN 12831, Wetter vom Deutschen Wetterdienst.</p></details>`
      : '';
  // the chips of the insulation; walls that have some from the start say so
  function daemmen(S0, V, D) {
    const w = D ? D.o : null,
      chip = (cm, t) =>
        `<button type="button" class="gg-chip sm${(w ? String(w.cm) : '0') === cm ? ' on' : ''}" data-wa="cm" data-v="${cm}">${t}</button>`;
    let h = `<div class="gg-mono">Dämmen</div><div class="gg-row">${chip('0', S0.schon ? 'wie gebaut' : 'ohne')}${VSWHAUS.DICK.filter(
      c => !S0.schon || c > 6
    )
      .map(c => chip(String(c), c + ' cm'))
      .join('')}</div>`;
    if (S0.schon && !D)
      h +=
        '<p class="gg-wa-satz">In Wänden und Dach stecken schon 6 cm Holzfaser. Der Boden ist noch kalt: Mehr Dämmung nimmt ihn mit.</p>';
    if (D) {
      const spar = VSWHAUS.verlust(S0).h / V.h;
      h += `<div class="gg-row">${['holzfaser', 'hanf', 'zellulose'].map(k => `<button type="button" class="gg-chip sm${w.stoff === k ? ' on' : ''}" data-wa="stoff" data-v="${k}">${esc(VSWHAUS.STOFF[k].name)}</button>`).join('')}</div>`;
      h += `<p class="gg-wa-satz">Es geht nur noch <b>${bruch(spar)}</b> der Wärme verloren. Material etwa ${de(kosten(D.id))} €.</p>`;
    }
    return h;
  }
  // what makes a yurt, a wagon, a round house warmer (vs/vs_waerme_arten.js), and by how much
  const hilft = (S, V) =>
    S.hilft && S.hilft.length
      ? `<div class="gg-mono">Was hilft</div><ul class="gg-wa-hilft">${S.hilft
          .map(e => {
            const p = e.S ? (1 - VSWHAUS.verlust(e.S).h / V.h) * 100 : 0;
            return `<li>${esc(e.text)}${e.S ? `: <b>${de(p)} % weniger</b> Wärme verloren` : ''}.</li>`;
          })
          .join('')}</ul>`
      : '';
  const bruch = v =>
    [
      'fast alles',
      'die Hälfte',
      'ein Drittel',
      'ein Viertel',
      'ein Fünftel',
      'ein Sechstel',
      'ein Siebtel',
      'ein Achtel',
      'ein Neuntel',
    ][Math.min(9, Math.max(1, Math.round(v))) - 1];
  function kosten(id) {
    const it = item(id),
      B = it && GBAU.built(it);
    return B && window.GBLISTE ? window.GBLISTE.summe(B).alles : 0;
  }
  // ---------------- the furniture round a stove (planned houses) ----------------
  const FREI = 0.4; // Feuerungsverordnung § 4 (7): 40 cm to what can burn unless the maker says otherwise
  const abstand = (a, b) => Math.hypot(Math.max(0, a[0] - b[1], b[0] - a[1]), Math.max(0, a[2] - b[3], b[2] - a[3]));
  // what stands on the floor or hangs low in a house: [{ i, name, r: [x0, x1, y0, y1] }]
  function moebelVon(hausIt) {
    const B = GBAU.built(hausIt),
      I = B && B.innen;
    if (!I || !I.raum) return { raum: null, L: [] };
    const L = [];
    I.liste.forEach((e, i) => {
      const d = GBINNEN.ding(e.d),
        h = d && GBINNEN.huelle(e, I.raum);
      if (h && h[4] < 1.7 && h[5] > 0.05 && d.id !== 'holzkiste') L.push({ i, name: d.name, r: h });
    });
    for (const f of I.raum.fest || []) L.push({ i: -1, name: 'Eingebautes', r: f });
    return { raum: I.raum, L };
  }
  // the best place along the walls for a stove w × d: 40 cm to wall and things, not before a door or a window, its pipe between two rafters; the front
  // into the room
  function ofenPlatz(hausIt, w, d) {
    const { raum: R, L } = moebelVon(hausIt),
      o = GBKAT.opts(hausIt.typ, hausIt.o),
      hw = o.w / 2 - 0.09,
      hd = o.d / 2 - 0.09,
      t = d / 2 + FREI,
      q = w / 2 + FREI,
      H = VSWORT.holz(GBAU.built(hausIt)),
      rohr = VSWORT.rohrVon({ typ: 'vs-ofen', o: {} }, GBKAT.typ('vs-ofen')) || [0, 0],
      dachfrei = (x, y, dreh) => {
        const [p] = GBFORM.welt({ x, y, az: 90 + dreh }, [rohr]); // (90: the house's own frame)
        return !VSWORT.balken(H, p[0], p[1]).length;
      };
    let best = null;
    // [wall, run, turn of the stove against the house, its middle from the run a and e further from the wall]
    for (const [k, lang, dreh, m] of [
      ['h', hw, 0, (a, e) => [a, -hd + t + e]],
      ['l', hd, 90, (a, e) => [-hw + t + e, a]],
      ['r', hd, 270, (a, e) => [hw - t - e, a]],
    ])
      for (let i = 0, a = -lang + q; a <= lang - q + 1e-6; i++, a = -lang + q + Math.floor(i / 4) * 0.1) {
        const [x, y] = m(a, (i % 4) * 0.1),
          quer = k !== 'h',
          r = quer ? [x - d / 2, x + d / 2, y - w / 2, y + w / 2] : [x - w / 2, x + w / 2, y - d / 2, y + d / 2];
        let g = -(i % 4) * 0.12;
        if (!dachfrei(x, y, dreh)) g -= 1.5;
        for (const e of L) g -= Math.max(0, FREI - abstand(r, e.r)) * 3;
        const T = R && R.tuer;
        if (T) g -= Math.max(0, 1 - abstand(r, [T.a0, T.a1, hd, hd + 0.1])) * 4;
        for (const f of (R && R.fenster) || [])
          if (f.wand === k && a + w / 2 > f.a0 - 0.1 && a - w / 2 < f.a1 + 0.1) g -= 0.6;
        g -= Math.abs(a) * 0.02;
        if (!best || g > best.g) best = { g, x, y, dreh };
      }
    return best || { x: 0, y: -hd + t, dreh: 0 };
  }
  // furniture that stands too near to a stove: [{ i, name, a (m) }]
  function zuNah(it, o, hausIt) {
    const r = GB3D.rotOf(hausIt),
      dx = it.x - r.cx,
      dy = it.y - r.cy,
      x = dx * r.c + dy * r.s,
      y = -dx * r.s + dy * r.c,
      quer = Math.abs(Math.sin(((it.az - hausIt.az) * Math.PI) / 180)) > 0.7,
      hx = (quer ? o.d : o.w) / 2,
      hy = (quer ? o.w : o.d) / 2,
      R = [x - hx, x + hx, y - hy, y + hy];
    return moebelVon(hausIt)
      .L.filter(e => e.i >= 0)
      .map(e => ({ i: e.i, name: e.name, a: abstand(R, e.r) }))
      .filter(e => e.a < FREI - 0.02)
      .sort((p, q) => p.a - q.a);
  }
  // how far a stove has to go so that its pipe passes between two rafters, [dx, dy] | null
  const sparrenWeg = it => VSWORT.ruecken(it, GBAU.state.items, GPLAN.site(), GBAU.built);
  // an insulation or a stove set into the building by one click
  function platzIn(s, kind) {
    const N = netz(),
      k = N.knoten.get(knotenId(s));
    if (!k) return null;
    const f = k.teile[0],
      it = k.it;
    // along the back wall (a planned house: its own frame), the stove 60 cm from it, the sample of the wall in the corner
    if (it) {
      const hw = k.o.w / 2,
        hd = k.o.d / 2,
        O = kind === 'ofen' ? ofenPlatz(it, 0.5, 0.4) : { x: -hw + 0.62, y: -hd + 0.42, dreh: 0 },
        p = GB3D.toSite(GB3D.rotOf(it), O.x, O.y);
      return { x: p[0], y: p[1], az: (it.az + O.dreh) % 360 };
    }
    const ux = [f[1][0] - f[0][0], f[1][1] - f[0][1]],
      uy = [f[3][0] - f[0][0], f[3][1] - f[0][1]],
      q = kind === 'ofen' ? [0.5, 0.78] : [0.8, 0.22],
      az = (Math.atan2(ux[0], ux[1]) * 180) / Math.PI,
      p = {
        x: f[0][0] + ux[0] * q[0] + uy[0] * q[1],
        y: f[0][1] + ux[1] * q[0] + uy[1] * q[1],
        az: (az + (kind === 'ofen' ? 540 : 360)) % 360,
      },
      d = kind === 'ofen' && sparrenWeg(Object.assign({ typ: 'vs-ofen', o: {} }, p));
    if (d) [p.x, p.y] = [p.x + d[0], p.y + d[1]];
    return p;
  }
  function klick(t, s) {
    const b = t.closest('[data-wa]');
    if (!b) return;
    const was = b.dataset.wa,
      v = b.dataset.v;
    if (was === 'platz') {
      // the furniture round the stove goes (one step back brings it again)
      const G = geraet(s),
        N0 = netz(),
        k = G && N0.knoten.get(G.it.id),
        H = k && k.im ? N0.knoten.get(k.im) : null;
      if (!H || !H.it) return;
      const weg_ = new Set(zuNah(G.it, G.o, H.it).map(e => e.i)),
        L = GBAU.built(H.it).innen.liste.filter((e, i) => !weg_.has(i));
      GBAU.setOpt(H.it.id, 'moebel', L);
      return void zurueck(s);
    }
    if (was === 'ruecken') {
      const G = geraet(s),
        d = G && sparrenWeg(G.it);
      if (d) GBAU.setze(G.it.id, { x: G.it.x + d[0], y: G.it.y + d[1] });
      return void zurueck(s);
    }
    if (was === 'ofen') {
      const p = platzIn(s, 'ofen'),
        L = lage(s);
      if (!p || !L) return;
      const last = VSWHAUS.last(L.S);
      GBAU.add('vs-ofen', p.x, p.y, {
        az: p.az,
        genau: true,
        o: { produkt: last < 1.2 ? 'ofen-klein' : 'ofen-stahl' },
      });
      return void zurueck(s);
    }
    const N = netz(),
      D = daemmungIn(N, knotenId(s));
    if (was === 'cm') {
      if (v === '0') D && GBAU.remove(D.id);
      else if (D) GBAU.setOpt(D.id, 'cm', v);
      else {
        const p = platzIn(s, 'daemmung');
        if (p) GBAU.add('vs-daemmung', p.x, p.y, { az: p.az, genau: true, o: Object.assign({}, GRUND, { cm: v }) });
      }
      return void zurueck(s);
    }
    if (was === 'stoff' && D) {
      GBAU.setOpt(D.id, 'stoff', v);
      zurueck(s);
    }
  }
  // the building stays chosen, not the thing just set into it
  function zurueck(s) {
    GG.waehle(s.art, s.id);
    GG.neu();
  }

  // ---------------- the section of a device ----------------
  function geraetHtml(s) {
    const G = geraet(s);
    if (!G) return '';
    const { it, T, o } = G,
      N = netz(),
      k = N.knoten.get(it.id),
      h0 = k && k.im ? N.knoten.get(k.im) : null,
      p = o.produkt ? VSPROD.von(o.produkt) : null;
    let h = '';
    if (T.vs.art === 'daemmung') {
      const w = VSWHAUS.warmOk({ stoff: o.stoff, cm: +o.cm, glas: o.glas });
      h += `<p class="gg-wa-satz">${h0 ? `Gilt für <b>${esc(h0.name)}</b>: ${de(o.aw + o.ad + o.ab)} m² Wand, Dach und Boden.` : 'Stell das Stück in ein Gebäude, dann gilt es für alle Wände, Dach und Boden.'}</p>`;
      h += `<div class="gg-mono">Durch die Wand</div>${wand(w)}<p class="gg-wa-satz">Am Punkt wird Zimmerluft so kalt, dass sie nass wird (Taupunkt). Darum innen die Dampfbremse: Sie lässt fast keine Feuchte bis dorthin. Außen bleibt die Wand offen, damit sie trocknen kann.</p>`;
      h += `<p class="gg-wa-satz">${esc(VSWHAUS.STOFF[w.stoff].text)}</p>`;
    } else if (T.vs.art === 'lager') {
      const rm = VSWHOLZ.hausen(o.w, o.h),
        B = trockenBild('fichte');
      h += `<p class="gg-wa-satz">Fasst etwa <b>${de(rm, 1)} Raummeter</b>. Als trockene Fichte sind das ${de(rm * VSWHOLZ.kwhRm('fichte', 0.18), 0)} kWh, so viel wie ${de((rm * VSWHOLZ.kwhRm('fichte', 0.18)) / 10)} Liter Heizöl.</p>`;
      h += `<div class="gg-mono">Wasser im Holz, Prozent</div>${B.h}<p class="gg-wa-satz">Gespalten und luftig ist es nach <b>${de(B.T.fertig)} Monaten</b> trocken genug (unter 20 %). Als ganzes Rundholz (graue Linie) dauert es ${de(B.R.fertig)} Monate. Nasses Holz gibt nur halb so viel Wärme und verrußt den Schornstein.</p>`;
    } else {
      if (h0 && k.w && k.w.kw) {
        const S = VSWAERME.haus(N, h0.id),
          V = S && VSWHAUS.verlust(S);
        if (S) {
          const A = morgen(S, k.w);
          h += `<div class="gg-mono">Hier: ${esc(h0.name)}</div><p class="gg-wa-satz">${satz(A, `an einem Januarmorgen mit ${de(TA)} °C`)}. ${VSWHAUS.last(S) > k.w.kw ? `Er hält 20 Grad, bis es draußen ${de(20 - (k.w.kw * 1000) / V.h)} °C hat.` : 'Er hält 20 Grad auch bei −15 °C.'}</p>${kurve([{ k: 'jetzt', A }], 18, TA)}`;
          if (k.w.art === 'speicher')
            h += `<p class="gg-wa-satz">Ein Feuer von 90 Minuten reicht für etwa acht Stunden. Morgens ist es noch warm.</p>`;
        }
      } else if (!h0 && !(k && k.w && k.w.draussen))
        h +=
          '<p class="gg-wa-satz">In ein Gebäude stellen: Dann bekommt der Ofen Schornstein und Hitzeschutz passend zum Dach.</p>';
      if (o.zk != null)
        h += `<p class="gg-wa-satz">Schornstein: Mündung ${de(o.zk, 2)} m über dem Boden, ${de(o.zk - o.zd, 2)} m über der Dachhaut.</p><p class="gg-wa-satz">Frische Luft kommt durch das Gitter im Boden daneben. 150 cm² ins Freie verlangt die Thüringer Feuerungsverordnung (§ 3), das ist ein Rohr von 15 cm.${k && k.w && k.w.zu ? ' Dieser Ofen lässt sich direkt daran anschließen.' : ''}</p>`;
    }
    if (h0 && h0.it && k.w && k.w.kw && moebelOfen(h0.it))
      h += `<p class="gg-note warn"><span>In der Einrichtung steht schon ein Ofen. Einer reicht: Nimm einen von beiden heraus.</span></p>`;
    if (h0 && h0.it && k.w && (k.w.kw || k.w.kwW || k.art === 'boiler')) {
      const M = zuNah(it, o, h0.it);
      if (M.length)
        h += `<p class="gg-note warn"><span>${esc(M[0].name)}: ${M[0].a < 0.02 ? 'steht am Ofen an' : `nur ${de(M[0].a * 100)} cm bis zum Ofen`}. Was brennen kann, bleibt 40 cm weg.</span></p><div class="gg-row"><button type="button" class="gg-btn sm" data-wa="platz">Platz schaffen${M.length > 1 ? ` (${M.length} Dinge)` : ''}</button></div>`;
    }
    const S_ = sparrenWeg(it);
    if (S_)
      h += `<p class="gg-note warn"><span>Das Rohr träfe einen Sparren oder den First. Dazwischen passt es hindurch.</span></p><div class="gg-row"><button type="button" class="gg-btn sm" data-wa="ruecken">${Math.max(1, Math.round(Math.hypot(...S_) * 100))} cm rücken</button></div>`;
    if (h0 && h0.key && k.w && k.w.kw && !k.heute)
      h += '<p class="gg-wa-satz">Regal, Vorhang und Stoff 40 cm vom Ofen weg räumen.</p>';
    if (p)
      h += `<p class="gg-wa-prod"><b>${esc(p.name)}</b><br>${de(p.eur, p.eur < 30 ? 2 : 0)} €, gesehen am ${esc(p.datum)} · <a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">Quelle</a>${p.offen ? `<br><small>${esc(p.offen)}</small>` : ''}</p>`;
    // what the check says about this one
    const W = VSWAERME.pruefe(N).filter(w => w.wo === it.id || (h0 && w.wo === h0.id && T.vs.art === 'daemmung'));
    if (W.length)
      h += `<ul class="gb-warns">${W.map(w => `<li class="lv-${w.lv === 2 ? 'warn' : 'hint'}"><details><summary><b>${w.lv === 2 ? 'Warnung' : 'Hinweis'}</b>${esc(w.text)}</summary><small>${esc(w.warum)}</small></details></li>`).join('')}</ul>`;
    return h;
  }

  // the wood shed of the library: what it holds and how far that goes
  const istLager = s => s.art === 'bau' && (item(s.id) || {}).typ === 'holzlager';
  function lagerHtml(s) {
    const it = item(s.id);
    if (!it) return '';
    const o = GBKAT.opts(it.typ, it.o),
      rm = VSWHOLZ.lager(o),
      N = netz(),
      nu = nutzung();
    let braucht = 0;
    for (const k of N.knoten.values()) {
      if (!k.haus) continue;
      const Q = VSWAERME.quellen(N, k.id),
        S = Q.length ? VSWAERME.haus(N, k.id) : null;
      if (S) braucht += jahrVon(S, Q, nu).rm;
    }
    let h = `<p class="gg-wa-satz">Fasst etwa <b>${de(rm, 1)} Raummeter</b> Scheite von 33 cm.</p>`;
    if (braucht > 0.1)
      h += `<p class="gg-wa-satz">Die Öfen im Entwurf brauchen <b>${de(braucht, 1)} Raummeter</b> im Jahr. ${rm >= braucht * 2 ? 'Es passen zwei Winter hinein: einer trocknet, einer brennt. So soll es sein.' : rm >= braucht ? 'Ein Winter passt hinein. Für das Holz, das noch trocknet, braucht es einen zweiten Platz, zum Beispiel einen Holzhausen.' : 'Das reicht nicht für einen Winter.'}</p>`;
    return h;
  }

  // ---------------- fire in the stoves of the plan ----------------
  const FEUER = new Map(); // item id → { sig, aid, key }
  const denke = (t, ms) => {
    if (PLAY.think) PLAY.think(t, ms);
  };
  // the soft flames all fires of the garden share (gg/gg_dinge_schein.js, chat `aussen`), when they are there: three tongues in the firebox
  const SCHEIN = new Map(); // item id → where they stand
  const weich = l => {
    const f = l.B.extra && l.B.extra.feuer;
    return (f && window.GGSCHEIN && window.GGSCHEIN.frei && f.brenn) || null;
  };
  function schein(id, l) {
    const f = l && weich(l),
      sig = f ? [l.it.x, l.it.y, l.it.az, l.gz, f].join('|') : '';
    if ((SCHEIN.get(id) || '') === sig) return;
    if (!f) {
      SCHEIN.delete(id);
      return void window.GGSCHEIN.frei('vsw:' + id, null);
    }
    SCHEIN.set(id, sig);
    const [x, y, z, w, h] = f;
    window.GGSCHEIN.frei(
      'vsw:' + id,
      [
        [-0.25, 0.012, 0.6, 0.78],
        [0.02, -0.015, 0.82, 1],
        [0.27, 0.01, 0.55, 0.68],
      ].map(([a, t, b, c], i) => {
        const q = GB3D.toSite(l.r, x + a * w, y + t);
        return {
          a: 'feuer',
          p: [q[0], q[1], l.gz + z],
          w: b * w,
          h: c * h,
          k: 0.9,
          fl: 0.18,
          s: (id * 0.37 + i * 0.618) % 1,
        };
      })
    );
  }
  function flammen(id, an) {
    const l = GB3D.LIVE.get(id);
    if (!l) return void (SCHEIN.has(id) && schein(id, null));
    const m = GB3D.mat('vsw_flamme', l.B.o),
      v = an && !weich(l); // else the stove's own simple tongues
    for (const c of l.group.children)
      if (c.isMesh && c.material === m && c.visible !== v) {
        c.visible = v;
        markDirty();
      }
    if (weich(l)) schein(id, an ? l : null);
  }
  function weg(id) {
    const E = FEUER.get(id);
    if (!E) return;
    KERN.unact(E.aid);
    GGFEUER.weg(E.key);
    FEUER.delete(id);
    if (SCHEIN.has(id)) schein(id, null);
  }
  function melde(it, l) {
    const f = l.B.extra && l.B.extra.feuer,
      sig = [it.x, it.y, it.az, l.key].join('|'),
      E = FEUER.get(it.id);
    if (!f) return;
    if (E && E.sig === sig && E.l === l) return;
    const key = 'vsw:' + it.id,
      aid = 'gg-waerme:' + it.id,
      T = GBKAT.typ(it.typ);
    if (E) KERN.unact(aid);
    GGFEUER.quelle(key, {
      id: it.id,
      art: 'ofen',
      x: f.x,
      y: f.y,
      z: f.z,
      flue: f.flue,
      sauna: false,
      zuber: false,
      i: -1,
      // who is with it: all in the room it stands in; in the open those round it
      drin: (x, y) => {
        const q = item(it.id),
          R = q && raumUm(q);
        return R ? R.tief(x, y) > -0.1 : !!q && Math.hypot(x - q.x, y - q.y) < 3.3;
      },
    });
    const an = () => {
      const z = GGFEUER.zustand(key);
      return !!z && z.brennt;
    };
    flammen(it.id, an());
    KERN.act({
      id: aid,
      r: 1.5,
      prio: 0.02,
      label: () => {
        const z = GGFEUER.zustand(key);
        if (!z || PLAY.seat || !GB3D.LIVE.get(it.id)) return null;
        return (z.brennt ? 'Holz nachlegen' : z.holz ? 'Feuer anzünden' : 'Holz einlegen') + ' · ' + T.name;
      },
      pos: () => {
        const q = GB3D.LIVE.get(it.id);
        if (!q) return null;
        const p = GB3D.toSite(q.r, f.x, f.y);
        return [p[0], p[1], q.gz + f.z];
      },
      run: () => {
        const z = GGFEUER.zustand(key);
        if (!z) return;
        if (z.brennt) {
          GGFEUER.nachlegen(key);
          denke('Erst nachlegen, wenn nur noch Glut da ist: ein, zwei Scheite, Luft kurz auf.');
        } else if (z.holz) {
          GGFEUER.anzuenden(key);
          flammen(it.id, true);
          denke(spruch(it.id));
        } else {
          GGFEUER.einlegen(key);
          denke('Zwei Scheite unten, kreuzweise Anzündholz darauf, obenauf der Anzünder. Luft ganz auf.');
        }
      },
    });
    FEUER.set(it.id, { sig, aid, key, l });
  }
  // what one thinks when it burns: how long until it is warm, from this very building
  function spruch(id) {
    const N = netz(),
      k = N.knoten.get(id),
      S = k && k.im ? VSWAERME.haus(N, k.im) : null;
    if (k && k.art === 'boiler') return 'Das Feuer brennt. In etwa 35 Minuten sind hundert Liter Wasser heiß.';
    if (k && k.w && k.w.draussen) return 'Es faucht im Rohr. Nach zwanzig Minuten ist das Essen fertig.';
    if (!S || !k.w.kw) return 'Das Feuer brennt. Von oben angezündet raucht es kaum.';
    const A = morgen(S, k.w);
    return A.min == null
      ? 'Das Feuer brennt. An einem Januartag wird es hier trotzdem nicht 18 Grad: Es zieht durch die dünnen Wände.'
      : `Das Feuer brennt. An einem kalten Januarmorgen dauert es ${zeit(A)}, bis es warm ist.`;
  }
  // while one watches how a device is put up in a building, planned or of today, it shows only its floor and what stands on it: one looks into the
  // room as into a doll's house
  const OFFEN = { id: 0, weg: [], dazu: [] };
  // a place in the frame of a planned house: how far inside its walls (negative: outside)
  function drin(q, x, y) {
    const o = GBKAT.opts(q.typ, q.o),
      r = GB3D.rotOf(q),
      dx = x - r.cx,
      dy = y - r.cy;
    return Math.min(o.w / 2 - Math.abs(dx * r.c + dy * r.s), o.d / 2 - Math.abs(-dx * r.s + dy * r.c));
  }
  // the room a device of the supply stands in: { id, it | key, zb: its floor over the ground, tief(x, y): metres inside its walls } | null
  function raumUm(it) {
    const T = it && GBKAT.typ(it.typ);
    if (!T || !T.vs) return null;
    const S = GPLAN.site(),
      w = VSWORT.wo(GBAU.state.items, S, it.x, it.y);
    if (!w) return null;
    const zb = (VSWORT.dach(GBAU.state.items, S, it.x, it.y) || {}).zb || 0;
    if (w.it) return { id: w.it.id, it: w.it, zb, tief: (x, y) => drin(w.it, x, y) };
    // (the bungalow's third rectangle is the open lean-to)
    const F = S.buildings
      .filter(b => b.key === w.key)
      .slice(0, w.key === 'bungalow' ? 2 : 9)
      .map(b => b.foot);
    return { id: w.key, key: w.key, F, zb, tief: (x, y) => Math.max(...F.map(f => GBFORM.abstand(f, x, y))) };
  }
  // for the camera (gg/gg_schau.js hindernis): the building it may look through
  const hausVon = id => {
    const R = raumUm(item(id));
    return R ? R.id : null;
  };
  // the furniture of a planned house: [{ g, b }], b its box in the world (THREE axes)
  const moebel = hid =>
    (window.GGINNEN ? window.GGINNEN.dinge(hid) : [])
      .filter(t => t.g)
      .map(t => ({ g: t.g, b: new THREE.Box3().setFromObject(t.g) }));
  // for the show (gg/gg_schau.js): people walk on the floor of that room and round its furniture – (x, y) → height of the floor,
  // 0 in the strip where its walls are, -1 furniture, null outside
  function innenraum(id) {
    const it = item(id),
      R = raumUm(it),
      l = GB3D.LIVE.get(id);
    if (!R) return null;
    const z0 = l ? l.gz : 0,
      zf = z0 + R.zb,
      M = R.it
        ? moebel(R.id)
            .map(m => m.b)
            .filter(b => b.max.y > zf + 0.15 && b.min.y < zf + 1)
        : [],
      // today's furniture has colliders: what ends below a wall's height
      steht = R.it
        ? (x, y) => M.some(b => x > b.min.x - 0.12 && x < b.max.x + 0.12 && -y > b.min.z - 0.12 && -y < b.max.z + 0.12)
        : (x, y) =>
            cellItems(CG, x, y).some(i => {
              const c = COL[i];
              if (!phOk(c) || c[5] < zf + 0.15 || c[5] > zf + 1.75 || c[4] > zf + 1) return false;
              const q = c[9] ? toLocal(c, x, y) : [x, y];
              return q[0] > c[0] - 0.12 && q[0] < c[1] + 0.12 && q[1] > c[2] - 0.12 && q[1] < c[3] + 0.12;
            });
    return (x, y) => {
      const t = R.tief(x, y);
      return t < -0.6 ? null : steht(x, y) ? -1 : t > 0 ? R.zb : 0;
    };
  }
  // what is taken away: of a planned house all but its floor and what lies under it …
  function wegGeplant(R, z0) {
    const l = GB3D.LIVE.get(R.id),
      L = [];
    if (!l) return L;
    const boden = ['boden', 'beton', 'platte'].map(k => GB3D.mat(k, l.B.o)),
      tief = c => {
        if (boden.includes(c.material)) return true;
        const g = c.geometry;
        if (g && !g.boundingBox) g.computeBoundingBox();
        return !!g && l.group.position.y + g.boundingBox.max.y < z0 + R.zb + 0.12;
      };
    for (const c of l.group.children) if (!(c.isMesh && tief(c)) && !(c.name || '').startsWith('gginnen:')) L.push(c);
    // (what hangs on the walls and from the ceiling would float, a door without its wall stands in the way)
    for (const m of moebel(R.id)) if (m.b.min.y > z0 + 1.2) L.push(m.g);
    for (const k of l.doors || []) if (DOORS[k] && DOORS[k].group) L.push(DOORS[k].group);
    return L;
  }
  // a mesh of many buildings' parts (merged by its material): the same without the triangles f(lowest, highest, x, y) takes, or null when it takes none
  function ohneTeil(m, f) {
    const g = m.geometry,
      p = g.attributes.position,
      ix = g.index,
      n = ix ? ix.count : p.count,
      v = new THREE.Vector3(),
      bleibt = [];
    if (n > 60000) return null;
    let raus = 0;
    for (let i = 0; i + 2 < n; i += 3) {
      let lo = 1e9,
        hi = -1e9,
        x = 0,
        y = 0;
      const T = [0, 1, 2].map(k => (ix ? ix.getX(i + k) : i + k));
      for (const k of T) {
        v.fromBufferAttribute(p, k).applyMatrix4(m.matrixWorld);
        lo = Math.min(lo, v.y);
        hi = Math.max(hi, v.y);
        x += v.x / 3;
        y -= v.z / 3;
      }
      if (f(lo, hi, x, y)) raus++;
      else bleibt.push(...T);
    }
    if (!raus) return null;
    const h = new THREE.BufferGeometry();
    for (const k of Object.keys(g.attributes)) h.setAttribute(k, g.attributes[k]);
    h.setIndex(bleibt);
    const c = new THREE.Mesh(h, m.material);
    c.matrixAutoUpdate = false;
    c.matrix.copy(m.matrixWorld);
    Object.assign(c, { castShadow: m.castShadow, receiveShadow: m.receiveShadow, renderOrder: m.renderOrder });
    c.userData.noMerge = true;
    return c;
  }
  // … of a building of today (many meshes of the garden, garden/*.js) what reaches higher than furniture, and what hangs or lies on something
  function wegHeute(R, z0) {
    const X = R.F.flat().map(p => p[0]),
      Y = R.F.flat().map(p => p[1]),
      K = [Math.min(...X) - 0.9, Math.max(...X) + 0.9, Math.min(...Y) - 0.9, Math.max(...Y) + 0.9],
      zf = z0 + R.zb,
      b = new THREE.Box3(),
      hoch = (lo, hi) => hi > zf + 1.75 || (lo > zf + 0.36 && lo > z0 + 0.36),
      L = [],
      neu = [];
    scene.traverseVisible(m => {
      if (!m.isMesh || m.isSkinnedMesh || m.isInstancedMesh || !m.geometry || (m.name || '').startsWith('farb:'))
        return;
      if (m.userData.gbau != null || !m.geometry.attributes.position) return;
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      b.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld);
      if (b.max.x < K[0] || b.min.x > K[1] || -b.min.z < K[2] || -b.max.z > K[3]) return;
      if (b.min.x < K[0] || b.max.x > K[1] || -b.max.z < K[2] || -b.min.z > K[3]) {
        // reaches farther than this building: only its triangles here
        if (!m.userData.merged || b.max.y < zf + 0.4) return;
        const c = ohneTeil(m, (lo, hi, x, y) => hoch(lo, hi) && R.tief(x, y) > -0.75);
        if (c) {
          L.push(m);
          neu.push(c);
        }
        return;
      }
      if (R.tief((b.min.x + b.max.x) / 2, -(b.min.z + b.max.z) / 2) < -0.25 && b.max.y < zf + 1.5) return; // (a bench at its wall)
      if (hoch(b.min.y, b.max.y)) L.push(m);
    });
    for (const c of neu) scene.add(c);
    OFFEN.dazu = neu;
    for (const q of (BUILD[R.key] || {}).doors || [])
      if (DOORS[q.key] && DOORS[q.key].group) L.push(DOORS[q.key].group);
    return L;
  }
  function aufklappen() {
    const H = window.GGSCHAU,
      it = H && H.an && H.S ? item(H.S.id) : null,
      R = it ? raumUm(it) : null,
      id = R ? R.id : 0;
    if (id === OFFEN.id) return;
    for (const c of OFFEN.weg) c.visible = true;
    for (const c of OFFEN.dazu) {
      scene.remove(c);
      // (its points belong to the mesh it stood for)
      c.geometry.setIndex(null);
      for (const k of Object.keys(c.geometry.attributes)) c.geometry.deleteAttribute(k);
      c.geometry.dispose();
    }
    OFFEN.weg = [];
    OFFEN.dazu = [];
    OFFEN.id = id;
    // (rooms drawn in one piece, gg/gg_innen_buendel.js, come apart while the house is open)
    if (window.GGINNENBUENDEL && window.GGINNENBUENDEL.schalte) window.GGINNENBUENDEL.schalte(!id);
    const l = R && GB3D.LIVE.get(it.id);
    if (l) {
      OFFEN.weg = (R.it ? wegGeplant : wegHeute)(R, l.gz).filter(c => c.visible);
      for (const c of OFFEN.weg) c.visible = false;
    }
    markDirty(true);
  }
  const S = { brennt: false, o: {}, buehne: null, glut: [] };
  let acc = 0,
    tt = 0;
  KERN.tick(dt => {
    const L = GBAU.state && GBAU.state.items;
    if (!L || (!FEUER.size && !L.some(it => /^vs-/.test(it.typ)))) return;
    acc += dt;
    // the flames flicker with the frames that are drawn anyway
    if (S.brennt) {
      tt += dt;
      GB3D.mat('vsw_flamme', S.o).emissiveIntensity = 1.6 + 0.35 * Math.sin(tt * 11.3) * Math.sin(tt * 6.1 + 1);
    }
    if (acc < 0.3) return;
    acc = 0;
    S.brennt = false;
    aufklappen();
    // in the show the fire comes with the last step, after the chimney sweep has been there
    const H = window.GGSCHAU,
      B = H && H.an ? H.B : null;
    const zeigt = !!B && B.i >= B.N - 1,
      gebaut = B && H.S ? GB3D.LIVE.get(H.S.id) : null,
      ofen = gebaut && gebaut.B.extra && gebaut.B.extra.feuer && FEUER.has(H.S.id) ? gebaut : null;
    if (S.buehne !== B) {
      S.buehne = B;
      S.glut = [];
      if (B && B.G) B.G.traverse(m => /^schau:(vsw_flamme|glut)$/.test(m.name) && S.glut.push(m));
    }
    for (const m of S.glut) {
      const v = zeigt && !(ofen && weich(ofen) && m.name === 'schau:vsw_flamme');
      if (m.visible !== v) {
        m.visible = v;
        markDirty();
      }
    }
    const da = new Set();
    for (const it of L) {
      const l = GB3D.LIVE.get(it.id);
      if (!l || !l.B.extra || !l.B.extra.feuer) continue;
      da.add(it.id);
      melde(it, l);
      const z = GGFEUER.zustand('vsw:' + it.id);
      flammen(it.id, l === ofen ? zeigt : !!z && z.brennt);
      if (z && z.brennt) {
        S.brennt = true;
        S.o = l.B.o;
      }
    }
    for (const id of [...FEUER.keys()]) if (!da.has(id)) weg(id);
  }, 'gg/gg_waerme');

  // ---------------- into the frame ----------------
  (window.GGQ = window.GGQ || []).push(G => {
    const sicher = f => s => {
      try {
        return f(s);
      } catch (e) {
        console.warn('gg/gg_waerme', e);
        return '';
      }
    };
    G.eigenschaften.teil({
      id: 'waerme-haus',
      order: 31,
      fuer: istHaus,
      falt: {
        name: 'Wärme',
        wert: s => {
          const L = lage(s);
          return L
            ? L.S.kabine
              ? 'Sauna'
              : L.S.sommer
                ? 'für die warme Zeit'
                : `${de((VSWHAUS.verlust(L.S).h * 20) / 1000, 1)} kW bei 0 °C`
            : '';
        },
        offen: false,
      },
      html: sicher(hausHtml),
      klick,
    });
    G.eigenschaften.teil({ id: 'waerme-lager', order: 13, fuer: istLager, html: sicher(lagerHtml), klick });
    G.eigenschaften.teil({ id: 'waerme-geraet', order: 13, fuer: s => !!geraet(s), html: sicher(geraetHtml), klick });
  });
  return { hausHtml, geraetHtml, netz, lage, nutzung, FEUER, morgen, flammen, innenraum, hausVon, OFFEN };
})();
window.GGWAERME = GGWAERME;
