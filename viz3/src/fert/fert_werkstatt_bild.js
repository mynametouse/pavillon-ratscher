// ===================== V44: the plan of a ready-made workshop as a drawing (FWBILD, pure) =====================
// Falko, 25.12.2026, 13:06: „… so ein Werkstatthallenplan. Also wie wirklich im Detail in der Werkstatt die Werkstatt ausgestattet ist, wie die Laufrichtungen sind, ja, das auch, aber auch wie sonst
// die Aufbewahrung läuft, wo Material lagert und all das. Auch Verbrauchsmaterialien, wo was sinnvoll trocknet, wie die Wände genutzt werden können, die Decken und so weiter“
// Turned as one stands before it: the yard with the gate is below, the hedge in the south above, the garage of the long hall at the left. Classes fv-… as the five plans of V42 (css/gg_fertigung_vorschlag.css), wb-… beside them (css/gg_werkbereich.css).
//   FWBILD.svg(W, stage, Q, moebel, { ebene, ort })   Q: FWERKST.plan      ebene: 'weg' the way of the wood | 'lager' what hangs and is stored | 'strom' power, air, heat      ort: the chosen place
//   FWBILD.liste(W, stage, F, moebel, ebene, licht)   [{ nr, ort, name, text }] the lines beside it       licht: its lamps (fert/fert_licht.js), here and in o of svg
import { FHALLE } from './fert_halle.js';
import { FWERKST } from './fert_werkstatt.js';
import { FLICHT } from './fert_licht.js';
export const FWBILD = (() => {
  const { min, max, round, hypot, atan2, PI } = Math,
    f1 = v => (Math.round(v * 10) / 10).toString();
  const FARBE = { platten: 'holz', leim: 'holz', saege: 'saege', trommel: 'saege', kreis: 'saege', fraese: 'fraese', fraesplatz: 'fraese', bank: 'bank', wasser: 'wasser', rauch: 'rauch', oel: 'oel', gravur: 'ende', ende: 'ende' }; // prettier-ignore
  // what happens at a place, in one sentence
  const TUN = {
    platten: 'Hier kommen die Leimholzplatten an, auf Palette oder Plattenwagen, gleich neben dem Tor.',
    leim: 'Vierzehn Platten werden zum Block verleimt. Der Tisch steht direkt vor der Säge, der Block wird nur gekippt.',
    saege: 'Der Block steht zwischen den Schienen, Scheibe für Scheibe zu 3,3 cm.',
    trommel: 'Schleift die Sägerillen weg. Braucht vorn und hinten je eineinhalb Meter.',
    kreis: 'Seiten gerade schneiden, dann die Schweizer Kante.',
    fraese: 'Macht Flächen, Rille und Kanten in einem Gang. Daneben Platz zum Einlegen und für den Sauger.',
    fraesplatz:
      'Das Brett liegt fest in einer Ecke, bis Flächen, Rille und Kanten gefräst sind. Einmal wird es gewendet.',
    bank: 'Kanten brechen, Rille fräsen, feinschleifen. Der Sauger steht darunter.',
    wasser: 'Wässern und abtrocknen lassen, danach der letzte Schliff.',
    rauch: 'Räuchern mit Salmiakgeist, immer draußen und mit Abstand zum Ofen.',
    oel: 'Ölen in der staubfreien Garage, daneben trocknen die Bretter.',
    gravur: 'Laser für Logo und Namen, trocken und sauber.',
    ende: 'Prüfen, Pflegeset dazu, in den Karton.',
    trocken: 'Zwölf Böden, darauf liegen bis zu 24 Bretter einen Tag lang.',
  };
  // V50: … and what is left to do there where a routing place does the rest
  const TUN_P = {
    trommel: 'Glättet die gefrästen Flächen mit 120er und 150er Band. Braucht vorn und hinten je eineinhalb Meter.',
    bank: 'Rille und Kanten von Hand glätten, wässern, einmal fein schleifen. Der Sauger steht darunter.',
  };
  const DECKE = [
      [
        'Unter dem Dach',
        'Leimholz und lange Leisten liegen auf den Zangen, quer zum Gang. Dort ist es warm und trocken.',
      ],
      [
        'Über dem Gang',
        'Verlängerung und Druckluft hängen von oben, nichts liegt am Boden. So stolpert niemand mit einem Block im Arm.',
      ],
    ],
    LUFT = [
      [
        'Stromerzeuger',
        'Steht draußen an der Wand, das Kabel geht durch ein Rohr hinein. Nie drinnen laufen lassen: Abgas.',
        'aggregat',
      ],
      ['Ofen', 'Ein halber Meter Abstand zu Holz, Blech davor. Feuer aus, wenn geölt oder geschliffen wird.', 'ofen'],
      ['Absaugung', 'Kurzer Schlauch an Schleifer und Fräse. Der Sack kommt jeden Abend nach draußen.', ''],
      ['Feuerlöscher', 'Einer am Tor, einer in der Garage. Öllappen in den Blecheimer mit Deckel, vor die Tür.', ''],
    ];
  const orte = (W, st, F) => {
    const L = FWERKST.lageVon(W, st),
      O = [];
    for (const f of F) if (L[f.ort] && !O.includes(f.ort)) O.push(f.ort);
    return O;
  };
  function liste(W, st, F, moebel, ebene, licht = []) {
    if (ebene === 'weg') {
      const O = orte(W, st, F),
        T = O.includes('fraesplatz') ? Object.assign({}, TUN, TUN_P) : TUN;
      // (in the small one it stands in the yard, under the open sky)
      const hof = id => (id === 'fraesplatz' && FWERKST.finde(W.id || W).hof ? ' Er steht im Hof: Abends kommen die Fräsen in die Garage und eine Plane über den Tisch.' : ''); // prettier-ignore
      return O.map((id, i) => ({ nr: i + 1, ort: id, name: FHALLE.ORT[id].n, text: (T[id] || '') + hof(id) }));
    }
    if (ebene === 'lager') {
      const N = { 'regal-stahl': 'Regal', werkzeugwand: 'Werkzeugwand', 'regal-faecher': 'Fächerregal', besen: 'Besen', stehleiter: 'Leiter', wanduhr: 'Uhr', holzkiste: 'Holzkiste' }, // prettier-ignore
        M = moebel.filter(m => N[m.d]);
      return [
        ...M.map((m, i) => ({ nr: i + 1, ort: '', name: N[m.d], text: m.text + '.' })),
        ...(FWERKST.lageVon(W, st).trocken ? [{ nr: M.length + 1, ort: 'trocken', name: 'Trockenregal', text: TUN.trocken }] : []), // prettier-ignore
        ...DECKE.map(([name, text]) => ({ nr: '', ort: '', name, text })),
      ];
    }
    return [...LUFT.map(([name, text, ort], i) => ({ nr: i + 1, ort, name, text })), ...leuchten(W, st, F, licht)];
  }
  // V53: the lamps, and how bright they make the place that asks for most
  function leuchten(W, st, F, licht) {
    const n = licht.filter(q => q.art === 'leiste').length;
    if (!n) return [];
    const H = FLICHT.hell(W, FWERKST.lageVon(W, st), F, FWERKST.szenen, licht).sort((a, b) => b.soll - a.soll || a.lux - b.lux)[0]; // prettier-ignore
    const leiste = n === 1 ? 'eine LED-Leiste mit' : W.alt ? `${n} LED-Leisten zu je` : `eine LED-Leiste, zusammen ${n} zu je`,
      satz = `${W.alt ? 'In der Garage' : 'Über jedem Platz'} ${leiste} ${FLICHT.LEISTE.w} Watt${licht.some(q => q.art === 'aussen') ? ', dazu eine Lampe außen am Tor' : ''}.`; // prettier-ignore
    return [{ nr: '', ort: '', name: 'Leuchten', text: satz + (H ? ` ${ORTE[H.ort] || 'Dort'} sind es rund ${round(H.lux / 10) * 10} Lux, verlangt werden ${H.soll}.` : '') }]; // prettier-ignore
  }
  const ORTE = { bank: 'An der Schleifbank', oel: 'Am Ölplatz', kreis: 'An der Kreissäge', trommel: 'Am Trommelschleifer', fraesplatz: 'Am Fräsplatz', fraese: 'An der Fräse', gravur: 'Am Laser' }; // prettier-ignore
  function svg(W, st, Q, moebel, { ebene = 'weg', ort = '', licht = [] } = {}) {
    const L = FWERKST.lageVon(W, st),
      U = FWERKST.umriss(W),
      E = orte(W, st, Q.F),
      teile = E.map(id => {
        return { id, M: FWERKST.szenen(id, Q.F).flatMap(s => s.moebel.map(r => FWERKST.lege(r, L[id], L[id][2]).concat(r[4]))) }; // prettier-ignore
      }),
      alle = [...U, ...teile.flatMap(t => t.M)],
      x0 = min(...alle.map(r => r[0])) - 0.4,
      x1 = max(...alle.map(r => r[1])) + 0.4,
      y0 = min(...alle.map(r => r[2])) - 0.35,
      y1 = max(...alle.map(r => r[3])) + 0.35,
      S = 46,
      X = x => (x1 - x) * S,
      Y = y => (y - y0) * S,
      Z = [],
      rect = (r, k, rx = 0, a = '') => Z.push(`<rect class="${k}" x="${f1(X(r[1]))}" y="${f1(Y(r[2]))}" width="${f1((r[1] - r[0]) * S)}" height="${f1((r[3] - r[2]) * S)}"${rx ? ` rx="${rx}"` : ''}${a}/>`), // prettier-ignore
      text = (x, y, t, k, a = 'middle') => Z.push(`<text class="${k}" x="${f1(x)}" y="${f1(y)}" text-anchor="${a}">${t}</text>`); // prettier-ignore
    Z.push(`<rect class="fv-rasen" width="${f1((x1 - x0) * S)}" height="${f1((y1 - y0) * S)}"/>`);
    // floors, the slabs for the cart, walls
    const UNTER = FWERKST.unterstand(W);
    if (W.hof) rect(W.hof, 'wb-hof');
    if (UNTER) rect(UNTER, 'fv-boden');
    for (const b of W.bau) rect(FWERKST.lege([-b.o.w / 2, b.o.w / 2, -b.o.d / 2, b.o.d / 2], b.m, b.w), b.o.zu === 'dach' ? 'wb-dach' : 'fv-boden'); // prettier-ignore
    rect(FWERKST.lege([-2, 2, -2, 2], W.garage, W.garage[2]), 'wb-garage');
    for (const r of W.boden) rect(r, 'wb-platten');
    // places
    for (const t of teile) {
      const f = 'fv-f-' + (FARBE[t.id] || 'ende');
      Z.push(`<g class="wb-ort${ort === t.id ? ' an' : ''}" data-wbo="${t.id}" role="button" tabindex="0" aria-label="${FHALLE.ORT[t.id].n}">`); // prettier-ignore
      const h = [min(...t.M.map(r => r[0])), max(...t.M.map(r => r[1])), min(...t.M.map(r => r[2])), max(...t.M.map(r => r[3]))]; // prettier-ignore
      rect([h[0] - 0.06, h[1] + 0.06, h[2] - 0.06, h[3] + 0.06], 'fv-ort ' + f, 4);
      for (const m of t.M.slice().sort((a, b) => a[4] - b[4])) rect(m, `fv-ding ${f}${m[4] > 1.2 ? ' hoch' : ''}`, 2);
      Z.push('</g>');
      t.h = h;
    }
    for (const k of ['trocken'])
      if (L[k]) rect(FWERKST.lege([-0.6, 0.6, -0.3, 0.3], L[k], L[k][2]), 'fv-ding hoch fv-f-oel', 2);
    if (L.ofen) rect(FWERKST.lege([-0.35, 0.35, -0.35, 0.35], L.ofen, L.ofen[2]), 'wb-ofen', 3);
    // (V50: a machine of today that no board needs any more stands there all the same)
    for (const k of ['trommel', 'kreis'])
      if (L[k] && !E.includes(k)) {
        for (const m of FWERKST.szenen(k, [])[0].moebel) rect(FWERKST.lege(m, L[k], L[k][2]), 'fv-ding fv-f-saege', 2, ` data-steht="${k}"`); // prettier-ignore
        text(X(L[k][0]), Y(L[k][1]) + 3, k === 'kreis' ? 'Kreissäge' : 'Trommel', 'fv-klein');
      }
    for (const m of moebel) if (m.d !== 'holzofen') rect(m.r, 'wb-moebel' + (m.z > 0.5 ? ' haengt' : ''), 1);
    for (const r of FWERKST.waende(W)) rect(r, 'wb-wand');
    // the way of the wood
    if (ebene === 'weg') {
      for (const w of Q.wege) {
        Z.push(`<path class="fv-weg" d="M${w.P.map(p => f1(X(p[0])) + ' ' + f1(Y(p[1]))).join('L')}"/>`);
        // an arrow at its middle
        let l = 0;
        const G = w.P.map((p, i) => (i ? (l += hypot(p[0] - w.P[i - 1][0], p[1] - w.P[i - 1][1])) : 0));
        const i = G.findIndex(v => v >= l / 2);
        if (i > 0 && l > 1.4) {
          const a = w.P[i - 1],
            b = w.P[i],
            k = (l / 2 - G[i - 1]) / (G[i] - G[i - 1] || 1),
            x = X(a[0] + (b[0] - a[0]) * k),
            y = Y(a[1] + (b[1] - a[1]) * k);
          Z.push(`<path class="fv-pfeil" d="M-3.6-3.4L3.4 0L-3.6 3.4" transform="translate(${f1(x)} ${f1(y)}) rotate(${f1((atan2(Y(b[1]) - Y(a[1]), X(b[0]) - X(a[0])) * 180) / PI)})"/>`); // prettier-ignore
        }
      }
      teile.forEach((t, i) => nummer((t.h[0] + t.h[1]) / 2, (t.h[2] + t.h[3]) / 2, i + 1, t.id === ort));
    } else {
      const N = liste(W, st, Q.F, moebel, ebene);
      if (ebene === 'lager') {
        const M = moebel.filter(m => !/^holzofen$/.test(m.d));
        M.forEach((m, i) => nummer((m.r[0] + m.r[1]) / 2, (m.r[2] + m.r[3]) / 2, i + 1, false));
        if (L.trocken) nummer(L.trocken[0], L.trocken[1], M.length + 1, ort === 'trocken');
      } else {
        for (const q of licht) {
          const x = X(q.x),
            y = Y(q.y);
          Z.push(`<circle class="wb-schein" cx="${f1(x)}" cy="${f1(y)}" r="${q.art === 'leiste' ? 44 : 26}"/>`);
          if (q.art === 'leiste')
            Z.push(`<rect class="wb-leuchte" x="${f1(x - 28)}" y="${f1(y - 3)}" width="56" height="6" rx="2"${q.w ? ` transform="rotate(${q.w} ${f1(x)} ${f1(y)})"` : ''}/>`); // prettier-ignore
          else Z.push(`<circle class="wb-leuchte" cx="${f1(x)}" cy="${f1(y)}" r="4.5"/>`);
        }
        N.forEach((q, i) => q.ort && L[q.ort] && nummer(L[q.ort][0], L[q.ort][1], i + 1, false));
      }
    }
    function nummer(x, y, n, an) {
      Z.push(`<circle class="fv-nr${an ? ' an' : ''}" cx="${f1(X(x))}" cy="${f1(Y(y))}" r="9.5"/>`);
      text(X(x), Y(y) + 3.8, n, 'fv-nrt');
    }
    // names of the rooms, one measure
    for (const b of W.bau) {
      const r = FWERKST.lege([-b.o.w / 2, b.o.w / 2, -b.o.d / 2, b.o.d / 2], b.m, b.w);
      text((X(r[0]) + X(r[1])) / 2, Y(r[2]) - 5, `${b.name} ${(r[1] - r[0]).toLocaleString('de-DE')} × ${(r[3] - r[2]).toLocaleString('de-DE')} m`, 'fv-masst'); // prettier-ignore
    }
    if (UNTER) text((X(UNTER[0]) + X(UNTER[1])) / 2, Y(UNTER[2]) - 5, 'Unterstand 6,8 × 2,5 m', 'fv-masst');
    text(X(W.garage[0]), Y(W.garage[1] - 2) - 5, 'Garage 4 × 4 m', 'fv-masst');
    text(X(x1) + 7, Y(y1) - 7, '↓ zum Garten', 'fv-klein', 'start');
    return `<svg class="fv-plan" viewBox="0 0 ${f1((x1 - x0) * S)} ${f1((y1 - y0) * S)}" role="img" aria-label="Grundriss: ${W.name}">${Z.join('')}</svg>`; // prettier-ignore
  }
  return { svg, liste, orte, TUN, m: round };
})();
