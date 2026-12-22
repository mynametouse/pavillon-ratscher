// ===================== echt-bauen baukasten 4: how a free building is put up, step by step (GBFREIWERK, pure) =====================
// The WERKPLAN of the contract (docs/plans/auftraege/echt-bauen.md) for a building nobody planned in advance: the order follows from what
// carries what (gb_frei.js kontakte) – footings, posts, beams, braces, joists, boards, railing –, every piece is set when what it lies on
// stands. Pieces that belong together (the posts, one layer of beams) are one step. Holes, pegs, string and props are pieces for a time.
// The numbers in the texts are this very building's; what it carries was worked out roughly (gb_frei_statik.js), not by an engineer.
import { GBFREI as F } from './gb_frei.js';
export const GBFREIWERK = (() => {
  const { ARTEN, de } = F,
    r3 = v => Math.round(v * 1000) / 1000 + 0;
  const cm = v => de(v * 100, 0) + ' cm',
    m = v => de(v) + ' m',
    qt = q => `${de(q[0], 1)} × ${de(q[1], 1)} cm`;
  // the box round some parts: [x0, x1, y0, y1, z0, z1]
  function kiste(parts) {
    const k = [9e9, -9e9, 9e9, -9e9, 9e9, -9e9],
      auf = (x, y, z, r = 0) =>
        [x, y, z].forEach((v, i) => {
          k[2 * i] = Math.min(k[2 * i], v - r);
          k[2 * i + 1] = Math.max(k[2 * i + 1], v + r);
        });
    for (const p of parts) {
      if (p.t === 'box') {
        auf(p.a[0], p.a[2], p.a[4]);
        auf(p.a[1], p.a[3], p.a[5]);
      } else if (p.t === 'prism') {
        for (const [b, z] of p.poly) for (const v of [p.a0, p.a1]) p.ax === 'x' ? auf(v, b, z) : auf(b, v, z);
      } else if (p.t === 'stab') {
        auf(...p.von, Math.min(...p.q) / 2);
        auf(...p.bis, Math.min(...p.q) / 2);
      } else if (p.t === 'pipe') {
        const l = p.len / 2,
          h = p.ax === 'x' ? [l, p.r, p.r] : p.ax === 'y' ? [p.r, l, p.r] : [p.r, p.r, l];
        auf(p.c[0] - h[0], p.c[1] - h[1], p.c[2] - h[2]);
        auf(p.c[0] + h[0], p.c[1] + h[1], p.c[2] + h[2]);
      } else if (p.t === 'ball') auf(...p.c, p.r * Math.min(1, p.sz || 1));
    }
    return k;
  }
  // what a piece weighs, from its volume
  const DICHTE = {
    beton: 2400,
    platte: 2600,
    kies: 1800,
    erde: 1700,
    stahl: 4400,
    stab: 900,
    glas: 2500,
    dach_pappe: 600,
    dach_blech: 700,
    dach_glas: 190,
    wasser: 1000,
  };
  function kgVon(parts) {
    let s = 0;
    for (const p of parts) {
      let v = 0;
      if (p.t === 'box') v = (p.a[1] - p.a[0]) * (p.a[3] - p.a[2]) * (p.a[5] - p.a[4]);
      else if (p.t === 'prism')
        v =
          Math.abs(
            p.poly.reduce((a, q, i) => {
              const r = p.poly[(i + 1) % p.poly.length];
              return a + q[0] * r[1] - r[0] * q[1];
            }, 0) / 2
          ) *
          (p.a1 - p.a0);
      else if (p.t === 'stab')
        v = p.q[0] * p.q[1] * Math.hypot(...p.von.map((e, i) => e - p.bis[i])) * (p.rund ? 0.785 : 1);
      else if (p.t === 'pipe') v = Math.PI * p.r * p.r * p.len;
      else if (p.t === 'ball') v = 4.2 * p.r ** 3 * (p.s ? p.s[0] * p.s[1] : 1) * (p.sz || 1);
      s += v * (DICHTE[p.m] || 500);
    }
    return s;
  }
  const LAGER = {
    beton: 'schuett',
    kies: 'schuett',
    erde: 'schuett',
    wasser: 'schuett',
    platte: 'stein',
    stahl: 'klein',
    stab: 'klein',
    glas: 'glas',
  };
  // ---------------------------------------------------------------- the pieces ----------------------------------------------------------------
  // a part of the building as the pieces one carries: a deck board by board, a railing post, rails, bars …
  function stuecke(p, P) {
    const out = [],
      A = ARTEN[p.k],
      gib = (id, name, parts, lager, mass) => {
        if (parts.length)
          out.push({
            id: `t${p.i}${id}`,
            name,
            p: parts,
            m: parts[0].m,
            mass: mass ? mass.map(v => Math.round(v * 10) / 10) : null,
            kg: Math.max(0.1, Math.round(kgVon(parts) * 10) / 10),
            lager: lager || LAGER[parts[0].m] || 'holz',
            von: p.i,
          });
      },
      g = n => P.filter(e => e.was === n),
      rest = P.filter(e => !e.was),
      L = F.v.len(F.v.sub(p.b, p.a)),
      lcm = L * 100;
    switch (p.k) {
      case 'fundament':
        gib('', p.v === 'platte' ? 'Gehwegplatte' : 'Fundament', rest, p.v === 'platte' ? 'stein' : 'schuett');
        gib('-fuss', 'Stützenfuß', g('fuss'), 'klein');
        break;
      case 'dielen':
        g('brett').forEach((e, i) => gib('-brett-' + (i + 1), 'Diele', [e], 'bretter', [14, p.q[1], lcm]));
        break;
      case 'dach':
        g('sparren').forEach((e, i) => gib('-sparren-' + (i + 1), 'Sparren', [e], 'holz', [6, p.q[1], lcm]));
        gib('-schalung', 'Dachschalung', g('schalung'), 'bretter');
        gib(
          '-deckung',
          p.v === 'steg' ? 'Stegplatten' : p.v === 'blech' ? 'Dachblech' : 'Dachpappe',
          g('deckung'),
          'platten'
        );
        break;
      case 'gelaender': {
        g('pfosten').forEach((e, i) => gib('-pfosten-' + (i + 1), 'Geländerpfosten', [e], 'holz', [8, 8, p.q[1]]));
        g('riegel').forEach((e, i) =>
          gib(
            '-riegel-' + (i + 1),
            p.v === 'seile' ? 'Geländerseil' : 'Riegel',
            [e],
            p.v === 'seile' ? 'klein' : 'holz',
            [4, 6, lcm]
          )
        );
        const S = g('stab');
        for (let i = 0; i < S.length; i += 6) gib('-staebe-' + (i / 6 + 1), 'Geländerstäbe', S.slice(i, i + 6), 'holz');
        gib('-handlauf', 'Handlauf', g('handlauf'), 'holz', [12, 4, lcm]);
        break;
      }
      case 'treppe':
        g('wange').forEach((e, i) => gib('-wange-' + (i + 1), 'Treppenwange', [e], 'holz', [5, 24, lcm + 15]));
        g('stufe').forEach((e, i) => gib('-stufe-' + (i + 1), 'Trittstufe', [e], 'bretter', [29, 4.5, p.q[0] - 10]));
        break;
      case 'haengesteg': {
        for (const s of ['1', '2']) gib('-tragseil-' + s, 'Tragseil', g('tragseil' + s), 'klein');
        const S = g('brett');
        for (let i = 0; i < S.length; i += 3)
          gib('-bretter-' + (i / 3 + 1), 'Stegbretter', S.slice(i, i + 3), 'bretter', [14, 4, p.q[0]]);
        for (const s of ['1', '2']) {
          gib('-handseil-' + s, 'Handseil', g('handseil' + s), 'klein');
          gib('-haenger-' + s, 'Hängeseile', g('haenger' + s), 'klein');
        }
        break;
      }
      default:
        gib(
          '',
          p.k === 'leiter' ? 'Leiter' : A.name,
          P,
          { brett: 'bretter', platte: 'platten', glas: 'glas', stein: 'stein', seil: 'klein', leiter: 'holz' }[p.k],
          A.form === 'stab' ? [p.q[0], p.q[1], lcm] : p.k === 'platte' || p.k === 'glas' ? [p.q[0], p.q[1], lcm] : null
        );
    }
    return out;
  }
  // ---------------------------------------------------------------- the order ----------------------------------------------------------------
  const RANG = [
    'fundament',
    'stein',
    'pfosten',
    'balken',
    'rund',
    'strebe',
    'brett',
    'platte',
    'dielen',
    'dach',
    'glas',
    'seil',
    'gelaender',
    'treppe',
    'leiter',
    'haengesteg',
    'erde',
    'wasser',
  ];
  // groups of parts in the order they can be set: every part when all that carries it stands
  function reihenfolge(L, K) {
    const by = new Map(L.map(p => [p.i, p])),
      steht = new Set(),
      out = [],
      offen = new Set(L.map(p => p.i));
    // what a part waits for: what lies under it (a brace, a rope: whatever holds its ends)
    const haengt = new Set(
        L.filter(p => {
          const Q = K.an.get(p.i).map(e => by.get(F.andere(e, p.i)));
          return (
            ARTEN[p.k].form !== 'seil' && !K.boden.has(p.i) && Q.length && Q.every(q => ARTEN[q.k].form === 'seil')
          );
        }).map(p => p.i)
      ),
      traeger = p => {
        const A = ARTEN[p.k];
        return K.an
          .get(p.i)
          .filter(e => {
            const n = F.weg(e, p.i),
              q = by.get(F.andere(e, p.i));
            if (haengt.has(p.i)) return true;
            // (a brace waits for the timbers it joins, not for a railing it happens to touch)
            if (p.k === 'strebe') return RANG.indexOf(q.k) < RANG.indexOf('strebe') || (q.k === 'strebe' && q.i < p.i);
            if (A.form === 'seil') return (q.k !== p.k || q.i < p.i) && !haengt.has(q.i);
            if (q.k === 'strebe' || ARTEN[q.k].form === 'seil') return false;
            return n[2] < -0.5;
          })
          .map(e => F.andere(e, p.i));
      };
    const T = new Map(L.map(p => [p.i, [...new Set(traeger(p))]]));
    // hung at the side of posts, with nothing below: it waits for what it is screwed to
    for (const p of L)
      if (!T.get(p.i).length && !K.boden.has(p.i))
        T.set(
          p.i,
          K.an
            .get(p.i)
            .map(e => F.andere(e, p.i))
            .filter(j => {
              const q = by.get(j);
              return (
                RANG.indexOf(q.k) < RANG.indexOf(p.k) ||
                // (posts, and legs that lean: the tie between them waits for both)
                (F.istStab(q) && q.k !== 'strebe' && !F.liegt(q) && !F.steht(p) && (F.steht(q) || F.liegt(p)))
              );
            })
        );
    const zug = p => {
      const c = F.kaesten(p)[0].c,
        u = F.rahmen(p).u,
        r = Math.round((((Math.atan2(u[1], u[0]) * 180) / Math.PI + 360) % 180) / 15) % 12;
      return p.k + '|' + (F.steht(p) ? 's' : Math.round(c[2] * 20) + '|' + r);
    };
    // storey by storey: the lower deck is laid (and railed) before the timbers above it, one stands on it to set them
    const D = L.filter(p => F.istFlaeche(p) && ARTEN[p.k].geh && F.liegt(p) && p.q[0] > 50).map(p => p.b[2]),
      stock = p => {
        const z = p.k === 'leiter' || p.k === 'treppe' ? p.b[2] : Math.min(p.a[2], p.b[2]);
        return new Set(D.filter(d => d < z - 0.08).map(d => Math.round(d * 5))).size;
      };
    while (offen.size) {
      let bereit = [...offen].filter(i => T.get(i).every(j => steht.has(j)));
      let gestuetzt = false;
      if (!bereit.length) {
        // they lean on one another: the lowest that touches something goes first, held until the others stand
        const N = [...offen].filter(i => K.boden.has(i) || K.an.get(i).some(e => steht.has(F.andere(e, i))));
        bereit = (N.length ? N : [...offen]).sort(
          (a, b) => F.kaesten(by.get(a))[0].c[2] - F.kaesten(by.get(b))[0].c[2]
        );
        bereit = bereit.filter(i => zug(by.get(i)) === zug(by.get(bereit[0])));
        gestuetzt = true;
      }
      const P = bereit.map(i => by.get(i)),
        // kind by kind, from below up; things to walk on and hold on to only when all beams and braces are in
        wert = p => stock(p) * 1e4 + RANG.indexOf(p.k) * 100 + F.kaesten(p)[0].c[2];
      P.sort((a, b) => wert(a) - wert(b));
      const z = zug(P[0]),
        G = P.filter(p => stock(p) === stock(P[0]) && (ARTEN[p.k].form === 'stab' ? zug(p) === z : p.k === P[0].k));
      for (const p of G) {
        steht.add(p.i);
        offen.delete(p.i);
      }
      out.push({ G, gestuetzt });
    }
    return out;
  }
  // how long a drawn piece is
  const laenge = p =>
    p.t === 'box'
      ? Math.max(p.a[1] - p.a[0], p.a[3] - p.a[2], p.a[5] - p.a[4])
      : p.t === 'stab'
        ? Math.hypot(...p.von.map((e, i) => e - p.bis[i]))
        : p.t === 'pipe'
          ? p.len
          : p.t === 'prism'
            ? Math.max(p.a1 - p.a0, ...p.poly.flatMap(a => p.poly.map(b => Math.hypot(a[0] - b[0], a[1] - b[1]))))
            : p.t === 'ball'
              ? 2 * p.r
              : 0;
  // what else there is to look for, when a kind of step comes a second and a third time
  const NOCH = {
    balken: {
      achten: [
        'Leicht krumme Balken kommen mit dem Bauch nach oben: Unter Last werden sie gerade.',
        'Beide Diagonalen sind gleich lang: Dann steht alles im rechten Winkel.',
        'An jedem Auflager liegt das Holz satt auf, kein Papier passt dazwischen.',
        'Die Wasserwaage liegt in der Mitte und an beiden Enden gleich.',
        'Alle Köpfe der Schrauben sitzen bündig, keiner steht vor.',
      ],
      fehler: [
        'Zu wenig Auflage geben. Unter jedem Ende liegen mindestens 5 cm Holz auf.',
        'Die Schrauben zu nah ans Ende setzen. Unter 8 cm Abstand reißt das Holz auf.',
        'Den Balken allein heben. Zu zweit liegt er ruhig, und niemand klemmt sich die Finger.',
        'Weiches Holz unterlegen, das sich zusammendrückt. Zum Ausgleichen taugt nur Hartholz oder Stahl.',
        'Alles lose auflegen und später schrauben. Jeder Balken wird fest, bevor der nächste kommt.',
      ],
    },
    streben: {
      achten: [
        'Beide Schnitte liegen voll an, man sieht kein Licht dazwischen.',
        'Das Lot am Pfosten stimmt noch, nachdem die Schrauben fest sind.',
        'Die Strebe klingt beim Klopfen satt: Dann sitzt sie fest.',
        'Gegenüberliegende Streben sind gleich lang und gleich steil.',
      ],
      fehler: [
        'Zu kurz schneiden und die Lücke füllen. Eine Strebe trägt nur, wenn Holz auf Holz sitzt.',
        'Nur eine Schraube je Ende nehmen. Dann dreht sich die Strebe, statt zu halten.',
        'Die Strebe festschrauben und danach den Pfosten ausrichten. Umgekehrt ist es richtig.',
        'Die Hilfslatten schon vorher wegnehmen. Sie bleiben, bis die letzte Schraube fest ist.',
      ],
    },
    stein: {
      achten: [
        'Jeder Stein liegt auf zweien und deckt die Fuge darunter.',
        'Die Schnur zeigt an, dass die Lage waagerecht liegt.',
        'Kein Stein wackelt, wenn man auf ihn drückt.',
      ],
      fehler: [
        'Fuge auf Fuge setzen. Dann trennt sich die Mauer an dieser Stelle.',
        'Kleine Steine nach oben sparen. Die schwersten gehören nach unten, die breiten an den Rand.',
        'Hohlräume lassen. Splitt dazwischen hält die Lage ruhig.',
      ],
    },
    belag: {
      achten: [
        'Die Fugen laufen über die ganze Länge gleich breit.',
        'Die Enden bilden eine gerade Linie, eine Schnur zeigt es.',
      ],
      fehler: [
        'Ohne Vorbohren am Ende schrauben. Dort reißt das Brett zuerst.',
        'Den letzten Streifen zu schmal werden lassen. Lieber die Fugen etwas weiter machen.',
      ],
    },
    gelaenderpfosten: {
      achten: [
        'Eine Schnur vom ersten zum letzten Pfosten berührt alle.',
        'Am Pfosten rütteln: Nur er bewegt sich, nicht das Brett darunter.',
      ],
      fehler: [
        'Nur in die Dielen schrauben. Der Pfosten gehört an den Balken darunter.',
        'Den Eckpfosten sparen. Gerade dort lehnt man sich an.',
      ],
    },
    gelaender: {
      achten: [
        'Ein Ball von 11 cm passt nirgends hindurch.',
        'Der Handlauf ist überall glatt, kein Splitter steht vor.',
      ],
      fehler: [
        'Die Stäbe waagerecht setzen. Kinder steigen daran hoch wie auf einer Leiter.',
        'Schrauben von innen vorstehen lassen. Daran reißt man sich die Jacke auf.',
      ],
    },
    leiter: {
      achten: ['Oben stehen die Holme einen Meter über: Daran hält man sich beim Umsteigen fest.'],
      fehler: ['Die Leiter nur anlehnen. Oben gehört sie angeschraubt, unten darf sie nicht rutschen.'],
    },
    alle: {
      achten: [
        'Das Maß stimmt mit dem Plan überein, noch einmal nachgemessen.',
        'Von der anderen Seite gesehen sieht es genauso aus.',
      ],
      fehler: [
        'Zu schnell werden, weil es schon einmal geklappt hat. Jede Stelle wird neu gemessen.',
        'Den Abfall liegen lassen. Über Reste stolpert man mit vollen Händen.',
      ],
    },
  };
  // ---------------------------------------------------------------- the plan ----------------------------------------------------------------
  function plan(B) {
    const L = B.frei.teile,
      K = B.frei.kontakte;
    if (!L.length) return null;
    const by = new Map(L.map(p => [p.i, p])),
      T = [],
      TB = new Map(),
      von = new Map(); // part id → its pieces
    const nimm = e => {
      T.push(e);
      TB.set(e.id, e);
      return e.id;
    };
    for (const p of L) {
      const S = stuecke(
        p,
        B.parts.filter(e => e.f === p.i)
      );
      von.set(p.i, S);
      for (const s of S) nimm(s);
    }
    const hilf = (id, name, lager, p, kg = 2) =>
      nimm({ id, name, p: p.map(e => Object.assign({ ph: 0 }, e)), m: p[0].m, mass: null, kg, lager, hilf: true });
    const box = (mm, x0, x1, y0, y1, z0, z1, gr) => ({
      t: 'box',
      m: mm,
      a: [x0, x1, y0, y1, z0, z1].map(r3),
      g: gr || null,
    });
    // ---- moves, as in the plan of the winter garden (gb_wg_plan.js) ----
    let G = [],
      zeit = 0;
    const H = F.huelle(L),
      cx = (H[0] + H[1]) / 2,
      cy = (H[2] + H[3]) / 2;
    const nn = q => {
      const x = q[0] - cx,
        y = q[1] - cy,
        l = Math.hypot(x, y);
      return l < 0.15 ? [0, 1] : [r3(x / l), r3(y / l)];
    };
    const g = (wer, art, an, x = {}) =>
      G.push(Object.assign({ wer: wer % 4, art, an: an.map(r3), n: nn(an), teil: null, mit: null, dauer: 5, zeit }, x));
    const dann = () => zeit++;
    const mitte = id => {
      const k = kiste(TB.get(id).p);
      return [0, 1, 2].map(i => r3((k[2 * i] + k[2 * i + 1]) / 2));
    };
    // (as the laws of all plans count it, gbau/gb_werk.js: heavier than 25 kg or longer than 3 m – two carry it)
    const schwer = id => {
      const t = TB.get(id);
      return t.kg > 25 || t.p.some(p => laenge(p) > 2.99);
    };
    // one brings a piece (heavy or long: two) and sets it; the first of a row in full, the following quickly
    const bring = (id, wer, kurz) => {
      const an = mitte(id),
        x = Object.assign({ teil: id }, schwer(id) ? { mit: (wer + 1) % 4 } : {});
      if (!kurz) {
        g(wer, 'holen', an, Object.assign({ dauer: 3 }, x));
        dann();
        g(wer, 'tragen', an, Object.assign({ dauer: 4 }, x));
        dann();
      }
      g(wer, 'setzen', an, Object.assign({ dauer: kurz ? 2 : 3 }, kurz ? { schnell: true } : {}, x));
      dann();
    };
    const reihe = (ids, wer = 0, voll = 1) => ids.forEach((id, i) => bring(id, wer + (i % 2) * 2, i >= voll));
    const S = [];
    // ---- every piece a step sets goes through somebody's hands: what its own grips leave out follows quickly, as many at once as there
    // are hands, heavy and long pieces by two ----
    const griffFuer = (id, t) =>
      /^loch/.test(id)
        ? ['graben', 5]
        : /^haufen/.test(id)
          ? ['schaufeln', 5]
          : /^pflock/.test(id)
            ? ['haemmern', 3]
            : /^schnur/.test(id)
              ? ['legen', 3]
              : t.lager === 'schuett'
                ? [t.m === 'erde' ? 'schaufeln' : 'giessen', 5]
                : t.lager === 'bretter'
                  ? ['legen', 2]
                  : ['setzen', 3];
    function handAnlegen(s) {
      const da = new Set(s.griffe.filter(e => e.teil).map(e => e.teil)),
        rest = s.setzt.filter(id => !da.has(id));
      if (!rest.length) return;
      const n = Math.min(4, Math.max(rest.length > 10 ? 4 : 2, s.leute)),
        z0 = Math.max(-1, ...s.griffe.filter(e => e.teil).map(e => e.zeit)) + 1,
        neu = [];
      let z = z0,
        frei = [0, 1, 2, 3].slice(0, n);
      for (const id of rest) {
        const [art, dauer] = griffFuer(id, TB.get(id)),
          zwei = (art === 'setzen' || art === 'legen') && schwer(id);
        if (frei.length < (zwei ? 2 : 1)) {
          z++;
          frei = [0, 1, 2, 3].slice(0, n);
        }
        const an = mitte(id);
        neu.push({
          wer: frei.shift(),
          art,
          an,
          n: nn(an),
          teil: id,
          mit: zwei ? frei.shift() : null,
          dauer,
          zeit: z,
          schnell: true,
        });
      }
      // (what the step does with everything in place comes after it)
      for (const e of s.griffe) if (e.zeit >= z0) e.zeit += z - z0 + 1;
      s.griffe.push(...neu);
      s.griffe.sort((a, b) => a.zeit - b.zeit);
      s.leute = Math.max(s.leute, n);
    }
    // ---- a step that comes again says where it is this time, and what else to look for ----
    const gesagt = new Set();
    function eigeneWorte(s) {
      const art = s.id.replace(/-\d+$/, ''),
        P = [...new Set(s.setzt.map(id => TB.get(id).von))].map(i => by.get(i)).filter(Boolean),
        p = P[0],
        u = p ? F.rahmen(p).u : null,
        z = p ? Math.min(...P.map(q => F.aabb(F.kaesten(q)[0])[4])) : 0,
        weg =
          !p || F.steht(p) ? '' : Math.abs(u[0]) > Math.abs(u[1]) ? 'von links nach rechts' : 'von hinten nach vorn',
        wo = z > 0.3 ? `in ${m(Math.round(z * 10) / 10)} Höhe` : '',
        neu = (k, W) => W.find(t => t && !gesagt.has(k + '|' + t));
      const orte = [
        weg,
        wo,
        weg && wo ? `${weg}, ${wo}` : '',
        'zweiter Teil',
        'dritter Teil',
        'vierter Teil',
        'fünfter Teil',
      ].filter(Boolean);
      s.titel = neu('titel', [s.titel, ...orte.map(o => `${s.titel}, ${o}`)]) || `${s.titel}, Schritt ${s.nr}`;
      s.was =
        neu('was', [s.was, ...orte.map(o => `${o[0].toUpperCase() + o.slice(1)}: ${s.was}`)]) ||
        `${s.was} (Schritt ${s.nr})`;
      for (const k of ['achten', 'fehler'])
        s[k] = neu(k, [s[k], ...((NOCH[art] && NOCH[art][k]) || []), ...NOCH.alle[k]]) || `${s[k]} (Schritt ${s.nr})`;
      for (const k of ['titel', 'was', 'achten', 'fehler']) gesagt.add(k + '|' + s[k]);
    }
    const schritt = (id, phase, titel, x, fn) => {
      G = [];
      zeit = 0;
      if (fn) fn();
      const s = Object.assign(
        {
          id,
          nr: S.length + 1,
          phase,
          titel,
          was: '',
          achten: '',
          fehler: '',
          sicher: '',
          werkzeug: [],
          material: [],
          leute: 2,
          minuten: 30,
          warten: 0,
          setzt: [],
          nimmt: [],
        },
        x,
        { griffe: G }
      );
      handAnlegen(s);
      eigeneWorte(s);
      S.push(s);
      return s;
    };
    // where a part is screwed to what stands (the points a screwdriver goes to)
    const schrauben = p =>
      K.an
        .get(p.i)
        .filter(e => F.istStab(by.get(F.andere(e, p.i))) || F.istFlaeche(by.get(F.andere(e, p.i))))
        .map(e => e.c);
    const alleTeile = P => P.flatMap(p => von.get(p.i).map(s => s.id));
    // equal timbers in one line: „4 Pfosten 12 × 12 zu 2,04 m“
    const zaehle = P => {
      const M = new Map();
      for (const p of P) {
        const k = `${ARTEN[p.k].name}|${qt(p.q)}|${de(F.v.len(F.v.sub(p.b, p.a)))}`;
        M.set(k, (M.get(k) || 0) + 1);
      }
      return [...M].map(([k, n]) => {
        const [a, q, l] = k.split('|');
        return `${n > 1 ? n + ' × ' : ''}${a} ${q}, ${l} m`;
      });
    };
    // ---------------------------------------------------------------- before the work ----------------------------------------------------------------
    const stab = L.filter(p => F.istStab(p)),
      fund = L.filter(p => p.k === 'fundament'),
      punkt = fund.filter(p => p.v !== 'platte'),
      hoch = Math.max(0.1, H[5]),
      deck = L.filter(p => ARTEN[p.k].geh && F.istFlaeche(p) && F.liegt(p)),
      zDeck = deck.length ? Math.max(...deck.map(p => F.kaesten(p)[0].c[2])) : 0,
      w = H[1] - H[0],
      d = H[3] - H[2],
      name = B.facts.name;
    const v = Math.min(H[3] + 1.6, H[3] + 1.6); // the trestles stand before the front
    schritt(
      'klaeren',
      'Vorbereiten',
      'Platz ansehen, Plan prüfen',
      {
        was: `Den Platz abgehen: ${de(w, 1)} × ${m(Math.round(d * 10) / 10)}, ${m(Math.round(hoch * 10) / 10)} hoch. Die Balken sind überschlägig gerechnet, das ersetzt keinen Statiker.${zDeck > 1 ? ' Über einem Meter Höhe geht es um Stürze: Lasst jemanden vom Fach auf den Plan schauen.' : ''} Im Außenbereich vor dem Bauen beim Bauamt fragen.`,
        achten: 'Der Boden ist gewachsen und trocken, keine Leitung und keine dicke Wurzel liegt im Weg.',
        fehler: 'Einfach anfangen. Ein Fundament an der falschen Stelle gräbt niemand gern noch einmal.',
        werkzeug: ['Maßband', 'Plan'],
        material: ['Bleistift'],
        leute: 2,
        minuten: 45,
      },
      () => {
        g(0, 'messen', [H[0], H[3], 0.1], { mit: 1, dauer: 6 });
        g(2, 'schauen', [cx, cy, 1.2], { dauer: 6 });
      }
    );
    if (stab.length > 1) {
      const lfm = stab.reduce((s, p) => s + F.v.len(F.v.sub(p.b, p.a)), 0),
        Z = zaehle(stab.slice().sort((a, b) => b.q[0] * b.q[1] - a.q[0] * a.q[1]));
      for (const [i, x] of [-0.85, 0.85].entries())
        hilf('bock-' + (i + 1), 'Bock', 'klein', [
          box('holz', cx + x - 0.05, cx + x + 0.05, v - 0.42, v + 0.42, 0.7, 0.78, 'y'),
          ...[-0.34, 0.34].flatMap(dy =>
            [-0.14, 0.14].map(dx =>
              box('holz', cx + x + dx - 0.025, cx + x + dx + 0.025, v + dy - 0.025, v + dy + 0.025, 0, 0.7, 'z')
            )
          ),
        ]);
      hilf(
        'werkholz',
        'Balken auf den Böcken',
        'holz',
        [box('holz', cx - 1.2, cx + 1.2, v - 0.05, v + 0.05, 0.78, 0.9, 'x')],
        12
      );
      schritt(
        'zuschnitt',
        'Vorbereiten',
        'Holz aussuchen und zuschneiden',
        {
          was: `Zusammen rund ${de(lfm, 0)} m Balken: ${Z.slice(0, 5).join('; ')}${Z.length > 5 ? ' und Kleineres' : ''}. Für alles, was trägt, nur trockenes, sortiertes Holz nehmen: unter 20 % Feuchte, gerade, ohne große Äste.`,
          achten: 'Gleiche Teile nebeneinanderlegen: Die Enden schließen bündig ab.',
          fehler: 'Frisches Holz direkt von der Säge verbauen. Es schwindet, und jede Verbindung wird locker.',
          sicher: 'Schutzbrille und Handschuhe, das Holz liegt fest auf zwei Böcken.',
          werkzeug: ['Handsäge oder Akku-Kreissäge', 'Winkel', 'Maßband', 'zwei Böcke'],
          material: Z.slice(0, 8),
          leute: 2,
          minuten: 30 + stab.length * 8,
          setzt: ['bock-1', 'bock-2', 'werkholz'],
        },
        () => {
          bring('werkholz', 0);
          g(0, 'messen', [cx + 0.2, v, 0.92], { dauer: 4 });
          dann();
          g(0, 'saegen', [cx + 0.95, v, 0.88], { dauer: 7 });
          g(1, 'halten', [cx - 0.9, v, 0.9], { dauer: 7 });
        }
      );
    }
    // ---------------------------------------------------------------- footings ----------------------------------------------------------------
    const hinweg = stab.length > 1 ? ['werkholz'] : []; // what goes with the next step
    if (fund.length) {
      const P = [];
      fund.forEach((p, i) =>
        P.push(
          hilf(
            'pflock-' + (i + 1),
            'Pflock',
            'klein',
            [box('holz', p.a[0] - 0.02, p.a[0] + 0.02, p.a[1] - 0.02, p.a[1] + 0.02, 0, 0.3, 'z')],
            0.3
          )
        )
      );
      const X = fund.map(p => p.a[0]),
        Y = fund.map(p => p.a[1]),
        x0 = Math.min(...X),
        x1 = Math.max(...X),
        y0 = Math.min(...Y),
        y1 = Math.max(...Y),
        faden = (id, a) => P.push(hilf(id, 'Schnur', 'klein', [box('bl_gelb', ...a, 0.24, 0.247)], 0.1));
      if (x1 - x0 > 0.3)
        for (const [i, y] of (y1 - y0 > 0.3 ? [y0, y1] : [y0]).entries())
          faden('schnur-x' + (i + 1), [x0, x1, y - 0.0035, y + 0.0035]);
      if (y1 - y0 > 0.3)
        for (const [i, x] of (x1 - x0 > 0.3 ? [x0, x1] : [x0]).entries())
          faden('schnur-y' + (i + 1), [x - 0.0035, x + 0.0035, y0, y1]);
      const diag = Math.hypot(x1 - x0, y1 - y0);
      schritt(
        'abstecken',
        'Fundament',
        fund.length > 1 ? `${fund.length} Fundamente abstecken` : 'Das Fundament abstecken',
        {
          was: `An jede Stelle einen Pflock schlagen${fund.length > 1 ? `, außen ${de(x1 - x0)} × ${m(y1 - y0)} von Mitte zu Mitte,` : ''} und mit Schnur verbinden.`,
          achten:
            x1 - x0 > 0.3 && y1 - y0 > 0.3
              ? `Beide Diagonalen messen ${m(diag)}: Dann ist es rechtwinklig.`
              : 'Die Pflöcke stehen in einer Flucht.',
          fehler: 'Nur die Seiten messen. Ein schiefes Viereck hat auch gleich lange Seiten.',
          werkzeug: ['Hammer', 'Maßband'],
          material: [`${fund.length} Pflöcke`, `${de(Math.ceil(2 * (x1 - x0 + y1 - y0)) + 2, 0)} m Schnur`],
          minuten: 20 + 5 * fund.length,
          setzt: P,
          nimmt: hinweg.splice(0),
        },
        () => {
          fund
            .slice(0, 4)
            .forEach((p, i) =>
              g(i % 2, 'haemmern', [p.a[0], p.a[1], 0.3], { teil: P[i], dauer: 3, zeit: Math.floor(i / 2) })
            );
          zeit = 2;
          g(0, 'messen', [x1, y1, 0.25], { mit: 1, dauer: 6 });
        }
      );
      hinweg.push(...P);
    }
    if (punkt.length) {
      const LO = punkt.map((p, i) =>
          hilf(
            'loch-' + (i + 1),
            'Loch',
            'schuett',
            [
              box(
                'sack',
                p.a[0] - p.q[0] / 200 - 0.02,
                p.a[0] + p.q[0] / 200 + 0.02,
                p.a[1] - p.q[1] / 200 - 0.02,
                p.a[1] + p.q[1] / 200 + 0.02,
                0.012,
                0.018
              ),
            ],
            0.2
          )
        ),
        vol = punkt.reduce((s, p) => s + F.volumen(p), 0),
        tief = Math.max(...punkt.map(p => -p.a[2])),
        E = [];
      E.push(
        hilf(
          'haufen',
          'Aushub',
          'schuett',
          [{ t: 'ball', m: 'erde', c: [H[0] - 1.1, cy, 0.02], r: 0.6, sz: 0.5, det: 2 }],
          0.2
        )
      );
      const f0 = punkt[0];
      schritt(
        'graben',
        'Fundament',
        punkt.length > 1 ? `${punkt.length} Löcher graben` : 'Das Loch graben',
        {
          was: `${punkt.length > 1 ? 'Jedes Loch' : 'Das Loch'} ${de(f0.q[0], 0)} × ${de(f0.q[1], 0)} cm breit und ${cm(tief)} tief, bis in den gewachsenen Boden. Zusammen ${de(vol, 1)} m³ Erde, etwa ${Math.max(1, Math.round((vol * 1.25) / 0.07))} Schubkarren.`,
          achten: 'Unten so breit wie oben, die Sohle fest und ohne lose Erde.',
          fehler: 'Zu flach graben. Der Frost hebt im Winter jedes Fundament, das nicht 80 cm tief reicht.',
          sicher: 'Offene Löcher abdecken, wenn ihr geht.',
          werkzeug: ['Spaten', 'Handbagger oder Erdbohrer', 'Schubkarre'],
          leute: Math.min(4, 1 + punkt.length),
          minuten: 50 * punkt.length,
          setzt: [...LO, ...E],
          nimmt: hinweg.splice(0),
        },
        () => {
          punkt.slice(0, 2).forEach((p, i) => g(i, 'graben', [p.a[0], p.a[1], 0], { teil: LO[i], dauer: 7 }));
          if (punkt.length > 1) g(3, 'schaufeln', [H[0] - 1.0, cy, 0.2], { dauer: 7 });
          dann();
          if (punkt.length > 2) g(0, 'graben', [punkt[2].a[0], punkt[2].a[1], 0], { teil: LO[2], dauer: 5 });
        }
      );
      const z1 = punkt.map(p => p.b[2]),
        gleich = Math.max(...z1) - Math.min(...z1) < 0.012;
      schritt(
        'beton',
        'Fundament',
        'Beton mischen und einfüllen',
        {
          was: `10 cm Schotter in jedes Loch, dann rund ${de(vol, 1)} m³ Beton: ein Teil Zement, vier Teile Kies, nur so viel Wasser, dass er erdfeucht bleibt. Oben glatt abziehen und ${punkt.some(p => von.get(p.i).length > 1) ? 'die Stützenfüße in den weichen Beton setzen' : 'eben abreiben'}.`,
          achten: gleich
            ? 'Alle Oberkanten liegen auf einer Höhe: mit einer langen Latte und der Wasserwaage von Fuß zu Fuß prüfen.'
            : 'Jeder Fuß hat seine eigene Höhe: jede einzeln vom gleichen Punkt aus messen.',
          fehler: 'Nach einem Tag weiterbauen. Der Beton braucht zwei Tage, bis er Last verträgt.',
          sicher: 'Frischer Beton ätzt: Handschuhe und Brille, Spritzer sofort abwaschen.',
          werkzeug: ['Mischkübel', 'Schaufel', 'Eimer', 'Latte', 'Kelle', 'Wasserwaage'],
          material: [
            `${Math.ceil((vol * 320) / 25)} Sack Zement`,
            `${de(vol * 1.85, 1)} t Kies 0–16`,
            ...(punkt.some(p => von.get(p.i).length > 1) ? [`${punkt.length} Stützenfüße`] : []),
          ],
          leute: Math.max(2, Math.min(4, punkt.length)),
          minuten: 45 * punkt.length,
          warten: 48,
          setzt: alleTeile(punkt),
          nimmt: [...LO, ...E],
        },
        () => {
          g(3, 'mischen', [H[1] + 1.1, cy, 0.3], { dauer: 7 });
          g(0, 'giessen', [f0.a[0], f0.a[1], 0.1], { teil: von.get(f0.i)[0].id, dauer: 7 });
          dann();
          const p1 = punkt[punkt.length - 1];
          g(1, 'abziehen', [p1.a[0], p1.a[1], p1.b[2]], { teil: von.get(p1.i)[0].id, dauer: 5 });
          g(2, 'wasserwaage', [f0.a[0], f0.a[1], f0.b[2]], { dauer: 5 });
        }
      );
    }
    const flach = fund.filter(p => p.v === 'platte');
    if (flach.length)
      schritt(
        'platten',
        'Fundament',
        'Gehwegplatten ins Kiesbett',
        {
          was: `${flach.length} Platten auf je 10 cm verdichteten Kies legen, alle auf eine Höhe. Das reicht für leichte Dinge; der Frost kann sie im Winter um Millimeter heben.`,
          achten: 'Nichts kippelt, wenn man sich auf eine Ecke stellt.',
          fehler: 'Die Platten auf den Rasen legen. Nach einem Jahr stehen sie schief.',
          werkzeug: ['Schaufel', 'Handstampfer', 'Gummihammer', 'Wasserwaage'],
          material: [`${flach.length} Gehwegplatten`, `${de(flach.length * 0.03, 2)} m³ Kies`],
          minuten: 20 * flach.length,
          setzt: alleTeile(flach),
          nimmt: hinweg.splice(0),
        },
        () => {
          g(1, 'stampfen', [flach[0].a[0], flach[0].a[1], 0], { dauer: 4 });
          dann();
          reihe(alleTeile(flach).slice(0, 6));
          g(0, 'klopfen', [flach[0].a[0], flach[0].a[1], flach[0].b[2]], { dauer: 4 });
        }
      );
    // ---------------------------------------------------------------- what stands on them ----------------------------------------------------------------
    const stuetzen = []; // props standing now
    let nStuetze = 0;
    const gibt = new Set(L.map(p => p.k)),
      zaehler = new Map(),
      sid = k => {
        const n = (zaehler.get(k) || 0) + 1;
        zaehler.set(k, n);
        return n > 1 ? `${k}-${n}` : k;
      };
    const R = reihenfolge(
      L.filter(p => p.k !== 'fundament'),
      // (the footings stand already)
      {
        an: new Map(
          [...K.an].map(([i, A]) => [i, A.filter(e => by.get(e.p).k !== 'fundament' && by.get(e.q).k !== 'fundament')])
        ),
        boden: new Map([
          ...K.boden,
          ...K.K.flatMap(e =>
            [
              [e.p, e.q],
              [e.q, e.p],
            ]
              .filter(([, f]) => by.get(f).k === 'fundament')
              .map(([i]) => [i, { u: 0, z: 0, x: 0 }])
          ),
        ]),
      }
    );
    // the last group that braces: after it the props go
    let letzte = -1;
    R.forEach((r, i) => {
      if (r.G.some(p => p.k === 'strebe' || (p.k === 'platte' && !F.liegt(p)))) letzte = i;
    });
    if (letzte < 0)
      R.forEach((r, i) => {
        if (r.G.some(p => F.istStab(p) && !F.steht(p) && p.k !== 'brett')) letzte = i;
      });
    const weg = i => {
      const N = hinweg.splice(0);
      if (i >= letzte) N.push(...stuetzen.splice(0));
      return N;
    };
    const kontaktZahl = P => P.reduce((s, p) => s + K.an.get(p.i).length, 0);
    R.forEach(({ G: P, gestuetzt }, nr) => {
      const p = P[0],
        A = ARTEN[p.k],
        ids = alleTeile(P),
        n = P.length,
        z = F.kaesten(p)[0].c[2],
        hoechste = Math.max(...P.flatMap(q => F.kaesten(q).map(k => F.aabb(k)[5]))),
        leute = Math.max(ids.some(schwer) ? 2 : 1, gestuetzt ? 2 : 1),
        leiter = hoechste > 2.1 ? ['Leiter oder Bock'] : [],
        hoehe =
          hoechste > 2.1
            ? 'Die Leiter steht fest, einer hält sie. Niemand steht unter dem, was gerade gehoben wird.'
            : '';
      const ecke = schrauben(p),
        c0 = ecke[0] || F.kaesten(p)[0].c;
      if (F.istStab(p) && F.steht(p)) {
        // ---- posts: up, plumb, propped both ways ----
        const neu = [];
        for (const q of P) {
          const u = q.a[2] < q.b[2] ? q.a : q.b,
            l = Math.abs(q.b[2] - q.a[2]);
          if (l < 0.7) continue;
          for (const [ax, s] of [
            ['x', q.a[0] < cx ? -1 : 1],
            ['y', q.a[1] < cy ? -1 : 1],
          ]) {
            const o = Math.min(1, l * 0.55),
              zo = u[2] + l * 0.6,
              i = ax === 'x' ? 0 : 1,
              h = q.q[i] / 200,
              b0 = u[i] + s * h,
              b1 = u[i] + s * (h + o),
              quer = u[1 - i] + (ax === 'x' ? 0.03 : -0.03),
              zb = Math.max(0, u[2] - 0.06);
            neu.push(
              hilf(
                'stuetze-' + ++nStuetze,
                'Stütze',
                'holz',
                [
                  {
                    t: 'prism',
                    m: 'holz',
                    ax: ax === 'x' ? 'y' : 'x',
                    a0: r3(quer - 0.02),
                    a1: r3(quer + 0.02),
                    poly: [
                      [b0, zo],
                      [b0, zo + 0.08],
                      [b1 + s * 0.05, zb + 0.02],
                      [b1, zb],
                    ].map(e => e.map(r3)),
                  },
                  box(
                    'holz',
                    ...(ax === 'x'
                      ? [Math.min(b1, b1 + s * 0.05), Math.max(b1, b1 + s * 0.05), quer - 0.05, quer - 0.01]
                      : [quer - 0.05, quer - 0.01, Math.min(b1, b1 + s * 0.05), Math.max(b1, b1 + s * 0.05)]),
                    zb,
                    zb + 0.3,
                    'z'
                  ),
                ],
                3
              )
            );
          }
        }
        const auf = K.an.get(p.i).some(e => F.weg(e, p.i)[2] < -0.5 && by.get(F.andere(e, p.i)).k !== 'fundament');
        const s = schritt(
          sid('pfosten'),
          'Tragwerk',
          n > 1 ? `${n} ${A.viele} aufstellen` : `${A.name} aufstellen`,
          {
            was: `${n > 1 ? 'Jeden' : 'Den'} ${A.name === 'Pfosten' ? 'Pfosten' : 'Stamm'} (${F.quer(p)}, ${m(F.v.len(F.v.sub(p.b, p.a)))}${n > 1 && P.some(q => Math.abs(F.v.len(F.v.sub(q.b, q.a)) - F.v.len(F.v.sub(p.b, p.a))) > 0.02) ? ' und andere Längen' : ''}) ${auf ? 'auf seinen Platz' : 'in seinen Stützenfuß'} stellen, ins Lot bringen${neu.length ? ' und mit zwei schrägen Latten festhalten, in beide Richtungen' : ''}.`,
            achten:
              'Die Wasserwaage an zwei Seiten anlegen, die um eine Ecke liegen: Beide Blasen stehen in der Mitte.',
            fehler: 'Die Stützen sparen. Ein einzelner Pfosten fällt beim ersten Stoß um.',
            sicher: 'Einer hält, bis beide Latten fest sind.',
            werkzeug: ['Akkuschrauber', 'Wasserwaage', 'Hammer'],
            material: [
              ...zaehle(P),
              ...(neu.length ? [`${neu.length} Latten mit Pflöcken`] : []),
              `${n * 4} Schlüsselschrauben für die Füße`,
            ],
            leute: 2,
            minuten: 15 + 12 * n,
            setzt: [...ids, ...neu],
            nimmt: hinweg.splice(0),
          },
          () => {
            const u = p.a[2] < p.b[2] ? p.a : p.b;
            bring(ids[0], 0);
            g(0, 'halten', [u[0], u[1], 1.3], { teil: ids[0], dauer: 6 });
            g(1, 'wasserwaage', [u[0], u[1], 1.1], { teil: ids[0], dauer: 4 });
            dann();
            if (neu.length) g(1, 'schrauben', [mitte(neu[0])[0], mitte(neu[0])[1], 0.9], { teil: neu[0], dauer: 4 });
            g(0, 'schrauben', [u[0], u[1], u[2] + 0.05], { teil: ids[0], dauer: 4 });
            dann();
            ids.slice(1).forEach((id, i) => bring(id, i % 2, true));
          }
        );
        void s;
        stuetzen.push(...neu);
        return;
      }
      if (F.istStab(p) && p.k !== 'strebe' && p.k !== 'brett') {
        // ---- lying timber: beams, joists ----
        const unter = K.an
            .get(p.i)
            .filter(e => F.weg(e, p.i)[2] < -0.5)
            .map(e => by.get(F.andere(e, p.i)))
            .filter(q => q.k !== 'strebe'),
          aufF = unter.some(q => q.k === 'fundament' || q.k === 'stein'),
          aufP = unter.some(q => F.istStab(q) && !F.liegt(q)),
          seite = !unter.length,
          schraeg = !F.liegt(p),
          neig = Math.round((Math.asin(Math.min(1, Math.abs(F.rahmen(p).u[2]))) * 180) / Math.PI),
          wo = seite
            ? 'seitlich an die Pfosten'
            : aufP
              ? 'auf die Pfosten'
              : aufF
                ? 'auf die Fundamente'
                : 'quer auf die Balken',
          abst = (() => {
            // the gaps between equal parallel timbers
            const u = F.rahmen(p).v,
              o = P.map(q => F.v.dot(F.kaesten(q)[0].c, u)).sort((a, b) => a - b),
              G1 = o.slice(1).map((x, i) => x - o[i]);
            return n > 2 ? Math.max(...G1) : 0;
          })();
        schritt(
          sid('balken'),
          'Tragwerk',
          schraeg
            ? `${n > 1 ? n + ' ' + A.viele : A.name} schräg aufstellen`
            : `${n > 1 ? n + ' ' + A.viele : A.name} ${wo} ${seite ? 'schrauben' : 'legen'}`,
          {
            was: schraeg
              ? `${zaehle(P).join('; ')}: unten ${aufF ? 'in den Stützenfuß' : 'auf ihr Auflager'} stellen, mit ${neig}° anlehnen und mit Latten festhalten, bis das Gegenstück steht. Dann verschrauben.`
              : `${zaehle(P).join('; ')}: hochkant ${wo} ${seite ? 'halten, ausrichten und mit je zwei Schlossschrauben durchbolzen' : 'legen, ausrichten und an jeder Auflage festschrauben'}.${abst ? ` Von Mitte zu Mitte höchstens ${cm(abst)}.` : ''}`,
            achten: schraeg
              ? 'Von der Seite gesehen stehen alle gleich schräg.'
              : n > 1
                ? 'Eine gerade Latte quer darüber berührt alle: Dann wird der Belag eben.'
                : 'Die Wasserwaage liegt in der Mitte und an beiden Enden gleich.',
            fehler: schraeg
              ? 'Loslassen, bevor etwas sie hält. Ein schräges Holz fällt sofort um.'
              : p.q[1] > p.q[0] * 1.3
                ? `Flach legen. Hochkant trägt dasselbe Holz ${de(p.q[1] / p.q[0], 1)}-mal so viel.`
                : 'Zu wenig Auflage geben. Unter jedem Ende liegen mindestens 5 cm Holz auf.',
            sicher: hoehe,
            werkzeug: [
              'Akkuschrauber',
              'Wasserwaage',
              ...(seite ? ['Bohrer 12 mm', 'Ringschlüssel'] : ['Winkel']),
              ...leiter,
            ],
            material: [
              ...zaehle(P),
              seite
                ? `${kontaktZahl(P) * 2} Schlossschrauben M12`
                : `${kontaktZahl(P) * 2} Holzbauschrauben 8 × ${p.q[1] > 15 ? 240 : 160}`,
            ],
            leute,
            minuten: 10 + 12 * n,
            setzt: ids,
            nimmt: weg(nr),
          },
          () => {
            reihe(ids);
            g(1, 'wasserwaage', F.v.add(F.kaesten(p)[0].c, [0, 0, p.q[1] / 200]), { teil: ids[0], dauer: 4 });
            dann();
            ecke
              .slice(0, 4)
              .forEach((c, i) => g(i % 2, 'schrauben', c, { teil: ids[0], dauer: 4, zeit: zeit + Math.floor(i / 2) }));
          }
        );
        return;
      }
      if (p.k === 'strebe') {
        const wink = Math.round((Math.asin(Math.min(1, Math.abs(F.rahmen(p).u[2]))) * 180) / Math.PI);
        schritt(
          sid('streben'),
          'Tragwerk',
          n > 1 ? `${n} Streben einpassen` : 'Die Strebe einpassen',
          {
            was: `Jede Strebe anhalten, die Schnitte am Holz anzeichnen und mit ${wink}° zuschneiden. Unten am ${gibt.has('pfosten') ? 'Pfosten' : 'Holz'}, oben am Balken mit je zwei Schrauben festziehen. Erst jetzt wird der Bau steif.`,
            achten: 'Mit der Hand am Pfosten rütteln: Nichts wackelt mehr, wenn beide Streben sitzen.',
            fehler: 'Streben nur in eine Richtung setzen. Der Bau steht dann in der anderen wie auf Rollen.',
            sicher: hoehe,
            werkzeug: ['Akkuschrauber', 'Säge', 'Schmiege', 'Wasserwaage', ...leiter],
            material: [...zaehle(P), `${n * 4} Holzbauschrauben 8 × 160`],
            leute: 2,
            minuten: 10 + 15 * n,
            setzt: ids,
            nimmt: weg(nr),
          },
          () => {
            reihe(ids);
            g(1, 'halten', F.kaesten(p)[0].c, { teil: ids[0], dauer: 5 });
            g(0, 'schrauben', p.a, { teil: ids[0], dauer: 4 });
            dann();
            g(0, 'schrauben', p.b, { teil: ids[0], dauer: 4 });
          }
        );
        return;
      }
      if (p.k === 'dielen' || (p.k === 'brett' && F.liegt(p)) || (p.k === 'platte' && F.liegt(p))) {
        const flaeche = P.reduce((s, q) => s + (q.q[0] / 100) * F.v.len(F.v.sub(q.b, q.a)), 0),
          platte = p.k === 'platte',
          haengend = K.an.get(p.i).every(e => ARTEN[by.get(F.andere(e, p.i)).k].form === 'seil'),
          u = F.rahmen(p).u,
          stelle = i => mitte(ids[Math.min(i, ids.length - 1)]);
        schritt(
          sid('belag'),
          'Belag',
          platte
            ? `${n > 1 ? n + ' Platten' : 'Die Platte'} auflegen`
            : ids.length > 1
              ? `${ids.length} ${p.k === 'dielen' ? 'Dielen' : 'Bretter'} verlegen`
              : haengend
                ? 'Das Brett einhängen'
                : 'Das Brett auflegen',
          {
            was: haengend
              ? `Das Brett ${F.quer(p)} an beiden Enden durchbohren, die Taue durchfädeln und darunter mit einem Achtknoten sichern.`
              : platte
                ? `${de(flaeche, 1)} m² Platten bündig auf die Balken legen, alle 15 cm schrauben.`
                : `${de(flaeche, 1)} m² Belag, ${de(p.q[1], 1)} cm stark: Brett für Brett quer zu den Balken, dazwischen 6 mm Fuge. Ein Nagel als Abstandhalter macht alle Fugen gleich. Zwei Schrauben je Balken, vorgebohrt.`,
            achten: haengend
              ? 'Es hängt waagerecht, beide Seile ziehen gleich.'
              : platte
                ? 'An den Stößen liegen beide Platten auf Holz.'
                : 'Nach fünf Brettern die Flucht prüfen und kleine Fehler auf die nächsten Fugen verteilen.',
            fehler: haengend
              ? 'Einen einfachen Knoten machen. Er rutscht durch, wenn es ruckt.'
              : platte
                ? 'Die Kanten roh lassen. Dort zieht das Wasser zuerst ein.'
                : 'Ohne Fuge verlegen. Bei Regen quillt das Holz und drückt die Bretter hoch.',
            sicher:
              z > 1
                ? 'Erst eine Reihe von der Leiter aus legen, dann darauf knien. Am Rand noch nicht aufstehen: Es fehlt das Geländer.'
                : '',
            werkzeug: ['Akkuschrauber', 'Bohrer 4 mm', 'Säge', ...(platte ? [] : ['Schnur']), ...leiter],
            material: [
              platte ? `${de(flaeche, 1)} m² Platten` : `${ids.length} ${p.k === 'dielen' ? 'Dielen' : 'Bretter'}`,
              `${Math.round(flaeche * 28)} Edelstahlschrauben`,
            ],
            leute: Math.max(leute, 2),
            minuten: Math.round(20 + flaeche * 22),
            setzt: ids,
            nimmt: weg(nr),
          },
          () => {
            bring(ids[0], 0);
            g(0, 'schrauben', F.v.add(stelle(0), F.v.mul(u, 0.35)), { teil: ids[0], dauer: 4 });
            g(1, 'messen', stelle(0), { dauer: 4 });
            dann();
            // (the other boards follow one after the other: handAnlegen)
            dann();
            g(1, 'schrauben', stelle(ids.length - 1), { dauer: 4 });
          }
        );
        return;
      }
      if (p.k === 'dach') {
        const sp = ids.filter(i => /sparren/.test(i)),
          rest = ids.filter(i => !/sparren/.test(i)),
          neig = Math.round((Math.asin(Math.min(1, Math.abs(F.rahmen(p).u[2]))) * 180) / Math.PI),
          flaeche = P.reduce((s, q) => s + (q.q[0] / 100) * F.v.len(F.v.sub(q.b, q.a)), 0);
        schritt(
          sid('sparren'),
          'Dach',
          `${sp.length} Sparren auflegen`,
          {
            was: `Sparren 6 × ${de(p.q[1], 0)} cm vom niedrigen auf den hohen Balken legen, Neigung ${neig}°. An jeder Auflage eine kleine Kerve ausschneiden und mit Sparrennagel oder langer Schraube halten.`,
            achten: 'Eine Schnur vom ersten zum letzten Sparren berührt alle dazwischen.',
            fehler: 'Nur nageln. Der Wind hebt ein offenes Dach von unten an, Schrauben halten es fest.',
            sicher: hoehe,
            werkzeug: ['Akkuschrauber', 'Säge', 'Schmiege', ...leiter],
            material: [`${sp.length} Sparren`, `${sp.length * 2} Sparrenschrauben 8 × 240`],
            leute: 2,
            minuten: 20 + 12 * sp.length,
            setzt: sp,
            nimmt: weg(nr),
          },
          () => {
            reihe(sp);
            g(0, 'schrauben', c0, { teil: sp[0], dauer: 4 });
          }
        );
        schritt(
          sid('deckung'),
          'Dach',
          'Dach schließen',
          {
            was: `${de(flaeche, 1)} m² Dach: ${p.v === 'steg' ? 'Stegplatten in Gefällerichtung auf die Sparren legen, die Seite mit UV-Schutz nach oben, und mit Profilen klemmen' : `Bretter von unten nach oben dicht an dicht aufschrauben, darüber ${p.v === 'blech' ? 'das Blech' : 'die Dachpappe in Bahnen, jede 10 cm über die untere'}`}.`,
            achten: 'Ein Eimer Wasser läuft ohne Pfütze zur Traufe.',
            fehler: 'Oben anfangen. Dann läuft der Regen unter jede Bahn.',
            sicher: 'Nicht auf ungesicherte Bretter treten, die Leiter anbinden.',
            werkzeug: ['Akkuschrauber', 'Säge', 'Messer', ...leiter],
            material: [`${de(flaeche, 1)} m² ${p.v === 'steg' ? 'Stegplatten' : 'Rauspund und Deckung'}`],
            leute: 3,
            minuten: Math.round(30 + flaeche * 25),
            setzt: rest,
          },
          () => {
            rest.forEach((id, i) => bring(id, i, i > 0));
            g(0, 'schrauben', mitte(rest[0]), { teil: rest[0], dauer: 5 });
          }
        );
        return;
      }
      if (p.k === 'gelaender') {
        const lg = P.reduce((s, q) => s + F.v.len(F.v.sub(q.b, q.a)), 0),
          pf = ids.filter(i => /pfosten/.test(i)),
          rest = ids.filter(i => !/pfosten/.test(i));
        schritt(
          sid('gelaenderpfosten'),
          'Geländer',
          `${pf.length} Geländerpfosten setzen`,
          {
            was: `Die Pfosten 8 × 8 cm außen an den Randbalken schrauben, höchstens 1,25 m auseinander, je zwei Schlossschrauben. Zusammen ${m(Math.round(lg * 10) / 10)} Geländer.`,
            achten: 'Mit dem ganzen Gewicht dagegenlehnen: Oben gibt der Pfosten kaum nach.',
            fehler: 'Nur von oben in den Belag schrauben. Das hält einem Menschen, der sich anlehnt, nicht stand.',
            sicher:
              z > 1.2
                ? 'Bis das Geländer steht, bleibt der Rand gesperrt: eine Schnur in einem Meter Abstand spannen.'
                : '',
            werkzeug: ['Akkuschrauber', 'Bohrer 12 mm', 'Ringschlüssel', 'Wasserwaage'],
            material: [`${pf.length} Pfosten 8 × 8 cm`, `${pf.length * 2} Schlossschrauben M12`],
            minuten: 10 + 12 * pf.length,
            setzt: pf,
            nimmt: weg(nr),
          },
          () => {
            reihe(pf);
            g(1, 'wasserwaage', F.v.add(p.a, [0, 0, 0.6]), { teil: pf[0], dauer: 4 });
            dann();
            g(0, 'schrauben', p.a, { teil: pf[0], dauer: 4 });
          }
        );
        schritt(
          sid('gelaender'),
          'Geländer',
          'Geländer füllen, Handlauf auflegen',
          {
            was: `${p.v === 'seile' ? 'Die Seile durch die Pfosten ziehen und spannen, höchstens 12 cm auseinander' : p.v === 'bretter' ? 'Die Bretter innen anschrauben' : 'Oben und unten einen Riegel, dazwischen senkrechte Stäbe, höchstens 12 cm auseinander'}, dann den Handlauf ${de(p.q[1], 0)} cm hoch auflegen und die Kanten runden.`,
            achten: 'Eine Faust passt zwischen die Stäbe, ein Kinderkopf nicht.',
            fehler: 'Waagerechte Bretter wie eine Leiter anordnen. Kinder klettern daran hoch.',
            werkzeug: ['Akkuschrauber', 'Säge', 'Schleifpapier'],
            material: [`${rest.length} Teile für Riegel, Füllung und Handlauf`],
            minuten: Math.round(20 + lg * 25),
            setzt: rest,
          },
          () => {
            reihe(rest.slice(0, 8));
            g(0, 'schrauben', F.v.add(p.b, [0, 0, p.q[1] / 100 - 0.06]), { teil: rest[rest.length - 1], dauer: 4 });
          }
        );
        return;
      }
      if (p.k === 'treppe') {
        const M = F.treppenMass(p),
          wa = ids.filter(i => /wange/.test(i)),
          st = ids.filter(i => /stufe/.test(i));
        schritt(
          sid('treppe'),
          'Zugang',
          n > 1 ? `${n} Treppen anbauen` : 'Die Treppe anbauen',
          {
            was: `Zwei Wangen aus Bohlen 5 × 24 cm an die Kante schrauben, unten auf einen flachen Stein oder verdichteten Kies stellen. ${M.n > 1 ? `Dazwischen ${M.n - 1} Stufen, jede ${de(M.st * 100, 1)} cm höher als die vorige, ${de(M.au * 100, 0)} cm tief.` : ''}`,
            achten: 'Alle Stufen sind gleich hoch, auch die erste und die letzte: Über eine andere stolpert jeder.',
            fehler: 'Die Wangen in die Erde graben. Dort faulen sie zuerst.',
            werkzeug: ['Akkuschrauber', 'Wasserwaage', 'Säge', 'Winkel'],
            material: [
              '2 Bohlen 5 × 24 cm je Treppe',
              `${st.length} Trittstufen`,
              `${st.length * 4 + 8 * n} Schrauben 6 × 120`,
            ],
            minuten: 90 * n,
            setzt: ids,
            nimmt: weg(nr),
          },
          () => {
            reihe(wa.slice(0, 2));
            g(0, 'schrauben', F.v.add(p.b, [0, 0, -0.12]), { teil: wa[0], dauer: 4 });
            dann();
            st.slice(0, 7).forEach((id, i) => bring(id, i % 2, true));
            if (st.length) g(1, 'schrauben', mitte(st[0]), { teil: st[0], dauer: 4 });
          }
        );
        return;
      }
      if (p.k === 'leiter') {
        schritt(
          sid('leiter'),
          'Zugang',
          'Leiter zusammenbauen und anlehnen',
          {
            was: `Die Sprossen am Boden in die beiden Holme einlassen, alle 28 cm. Dann aufrichten und oben an der Kante anschrauben. Die Holme stehen 90 cm über: Daran hält man sich beim Übersteigen.`,
            achten: 'Sie steht im Winkel von 65 bis 75°. Der Fuß ist etwa ein Viertel der Höhe von der Kante entfernt.',
            fehler: 'Sie nur anlehnen. Beim Heruntersteigen rutscht sie weg.',
            sicher: 'Einer hält den Fuß, bis oben beide Schrauben sitzen.',
            werkzeug: ['Akkuschrauber', 'Bohrer 35 mm', 'Hammer'],
            material: [
              '2 Holme',
              `${Math.round(F.v.len(F.v.sub(p.b, p.a)) / 0.28)} Sprossen aus Hartholz`,
              '4 Schrauben 8 × 160',
            ],
            minuten: 90,
            setzt: ids,
            nimmt: weg(nr),
          },
          () => {
            bring(ids[0], 0);
            g(1, 'halten', F.v.add(p.a, [0, 0, 1]), { teil: ids[0], dauer: 5 });
            g(0, 'schrauben', p.b, { teil: ids[0], dauer: 5 });
          }
        );
        return;
      }
      if (p.k === 'seil') {
        schritt(
          sid('seile'),
          'Seile',
          n > 1 ? `${n} Seile spannen` : 'Das Seil spannen',
          {
            was: `${p.v === 'tau' ? 'Tau' : 'Stahlseil'} ${F.quer(p)} mit Kauschen und je drei Klemmen an Augenschrauben hängen${p.s ? `, ${cm(p.s)} durchhängen lassen` : ', mit dem Spannschloss stramm ziehen'}.`,
            achten: p.s
              ? 'Der tiefste Punkt liegt in der Mitte.'
              : 'Das Seil klingt beim Anzupfen, statt zu schlabbern.',
            fehler: 'Die Klemmen falsch herum setzen. Der Bügel gehört auf das kurze, nicht tragende Ende.',
            sicher: 'Handschuhe: Einzelne Drähte stechen.',
            werkzeug: ['Ringschlüssel', 'Bohrer 12 mm', 'Seilschere'],
            material: [
              `${n} × ${p.v === 'tau' ? 'Tau' : 'Stahlseil'} ${F.quer(p)}`,
              `${2 * n} Kauschen`,
              `${6 * n} Seilklemmen`,
              `${n} Spannschlösser`,
            ],
            leute: 2,
            minuten: 20 * n,
            setzt: ids,
            nimmt: weg(nr),
          },
          () => {
            reihe(ids);
            g(0, 'schrauben', p.a, { teil: ids[0], dauer: 4 });
            dann();
            g(1, 'schrauben', p.b, { teil: ids[0], dauer: 4 });
          }
        );
        return;
      }
      if (p.k === 'haengesteg') {
        const nimmt = weg(nr),
          tr = ids.filter(i => /tragseil/.test(i)),
          br = ids.filter(i => /bretter/.test(i)),
          rest = ids.filter(i => /handseil|haenger/.test(i)),
          l = F.v.len(F.v.sub(p.b, p.a)),
          mi = F.seilPunkt(p, 0.5);
        schritt(
          sid('tragseile'),
          'Hängesteg',
          'Tragseile spannen',
          {
            was: `Zwei Stahlseile ${de(p.q[1] * 10, 0)} mm von Pfosten zu Pfosten ziehen, ${m(l)} weit. In der Mitte ${cm(p.s)} durchhängen lassen: Je straffer, desto stärker ziehen sie an den Pfosten.`,
            achten: 'Beide hängen genau gleich tief. Eine Latte quer darüber liegt waagerecht.',
            fehler: 'Stramm ziehen, damit der Steg gerade wird. Dann zieht er mit Tonnen an den Podesten.',
            sicher: 'Nie unter einem gespannten Seil stehen, Handschuhe tragen.',
            werkzeug: ['Ringschlüssel', 'Bohrer 16 mm', 'Seilzug', 'Wasserwaage'],
            material: ['2 Stahlseile mit Kauschen und Klemmen', '4 Augenschrauben M16'],
            leute: 3,
            minuten: 90,
            setzt: tr,
            nimmt,
          },
          () => {
            reihe(tr);
            g(0, 'schrauben', p.a, { teil: tr[0], dauer: 5 });
            g(1, 'schrauben', p.b, { teil: tr[0], dauer: 5 });
          }
        );
        schritt(
          sid('stegbretter'),
          'Hängesteg',
          'Bretter auf die Seile klemmen',
          {
            was: `Von beiden Enden zur Mitte Brett für Brett auflegen, 14 cm breit, mit Bügeln an beiden Tragseilen festklemmen. Fuge 1 cm.`,
            achten: 'Kein Brett rutscht, wenn man es mit dem Fuß schiebt.',
            fehler: 'In der Mitte anfangen. Die Seile hängen dann schief, und die Bretter wandern.',
            sicher: 'Nur eine Person auf dem Steg, bis die Handseile hängen.',
            werkzeug: ['Akkuschrauber', 'Bohrer 8 mm'],
            material: [
              `${Math.max(4, Math.round(l / 0.155))} Bretter 14 × 4 cm`,
              `${Math.max(4, Math.round(l / 0.155)) * 2} Seilbügel`,
            ],
            leute: 2,
            minuten: Math.round(30 + l * 25),
            setzt: br,
          },
          () => {
            bring(br[0], 0);
            br.slice(1, 9).forEach((id, i) => bring(id, i % 2, true));
            g(0, 'schrauben', mi, { teil: br[Math.floor(br.length / 2)], dauer: 4 });
          }
        );
        schritt(
          sid('handseile'),
          'Hängesteg',
          'Handseile und Hängeseile',
          {
            was: 'Einen Meter über den Brettern auf beiden Seiten ein Tau spannen und alle 80 cm mit einem dünnen Seil an das Tragseil binden.',
            achten: 'Die Hände finden überall Halt, auch in der Mitte.',
            fehler: 'Die Hängeseile weglassen. Zwischen Handseil und Steg fällt sonst ein Kind hindurch.',
            sicher: `Ein Schild anbringen: höchstens ${Math.max(2, Math.round(l / 2))} Personen zugleich.`,
            werkzeug: ['Messer', 'Ringschlüssel'],
            material: ['2 Taue 22 mm', 'dünnes Seil', 'Schild'],
            leute: 2,
            minuten: 60,
            setzt: rest,
          },
          () => {
            reihe(rest);
            g(1, 'schrauben', F.v.add(p.a, [0, 0, 1]), { teil: rest[0], dauer: 4 });
          }
        );
        return;
      }
      // ---- stones, glass, standing sheets, single boards, earth, water ----
      const T1 = {
        stein: {
          phase: 'Steine',
          titel: n > 1 ? `${n} Steine setzen` : 'Den Stein setzen',
          was: `${n > 1 ? 'Jeden Stein' : 'Den Stein'} (bis ${Math.round(Math.max(...P.map(F.kg)))} kg) in ein Bett aus verdichtetem Kies legen, satt und ohne Kippeln.`,
          achten: 'Sich daraufstellen und das Gewicht verlagern: Er rührt sich nicht.',
          fehler: 'Allein heben. Schwere Steine werden gerollt, gekantet oder zu zweit getragen.',
          sicher: 'Handschuhe und feste Schuhe, Finger nie unter den Stein.',
          werkzeug: ['Schaufel', 'Handstampfer', 'Brechstange', 'Wasserwaage'],
          material: ['Kies 0–32'],
          minuten: 20 * n,
          art: 'klopfen',
        },
        glas: {
          phase: 'Glas',
          titel: n > 1 ? `${n} Scheiben einsetzen` : 'Die Scheibe einsetzen',
          was: `${p.v === 'vsg' ? 'Verbundsicherheitsglas' : 'Die Scheibe'} auf weiche Auflagen legen, ringsum 5 mm Luft lassen, mit Leisten klemmen, nie schrauben.`,
          achten: 'Das Glas berührt nirgends Holz oder Metall.',
          fehler: 'Die Leisten fest anziehen. Glas verträgt Druck auf der Kante nicht.',
          sicher: 'Schnittfeste Handschuhe, Brille, zu zweit tragen.',
          werkzeug: ['Akkuschrauber', 'Saugheber', 'Wasserwaage'],
          material: ['Glasleisten', 'Verglasungsband', 'Klötze'],
          minuten: 25 * n,
          art: 'halten',
        },
        platte: {
          phase: 'Tragwerk',
          titel: n > 1 ? `${n} Platten anschrauben` : 'Die Platte anschrauben',
          was: 'Aufrecht an Pfosten und Balken halten und ringsum alle 15 cm schrauben: Sie steift den Bau aus wie viele kleine Streben.',
          achten: 'Vor dem Schrauben die Diagonalen vergleichen, danach lässt sich nichts mehr richten.',
          fehler: 'Nur an den Ecken schrauben. Dann arbeitet die Platte nicht mit.',
          sicher: hoehe,
          werkzeug: ['Akkuschrauber', 'Maßband'],
          material: [...P.map(q => 'Platte ' + F.mass(q)).slice(0, 4), `${40 * n} Schrauben 5 × 60`],
          minuten: 25 * n,
          art: 'schrauben',
        },
        brett: {
          phase: 'Belag',
          titel: n > 1 ? `${n} Bretter anschrauben` : 'Das Brett anschrauben',
          was: `${zaehle(P).slice(0, 4).join('; ')}: anhalten, ausrichten und an jedem Holz mit zwei Schrauben befestigen.`,
          achten: 'Vorgebohrte Bretter reißen am Ende nicht auf.',
          fehler: 'Zu nah am Ende schrauben. Mindestens 5 cm Abstand halten.',
          sicher: hoehe,
          werkzeug: ['Akkuschrauber', 'Bohrer 4 mm', 'Wasserwaage'],
          material: [...zaehle(P).slice(0, 4), `${n * 4} Schrauben 5 × 80`],
          minuten: 8 * n + 10,
          art: 'schrauben',
        },
        erde: {
          phase: 'Gelände',
          titel: 'Erde aufschütten',
          was: `${de(
            P.reduce((s, q) => s + F.volumen(q), 0),
            1
          )} m³ Erde in Lagen von 20 cm schütten und jede feststampfen, etwa ${Math.max(1, Math.round((P.reduce((s, q) => s + F.volumen(q), 0) * 1.2) / 0.07))} Schubkarren.`,
          achten: p.v === 'kasten' ? 'Die Einfassung beult nicht aus.' : 'Die Böschung ist nicht steiler als 45°.',
          fehler: 'Alles auf einmal schütten. Lockere Erde sackt nach dem ersten Regen zusammen.',
          sicher: '',
          werkzeug: ['Schaufel', 'Schubkarre', 'Handstampfer'],
          material: ['Erde, oben Mutterboden'],
          minuten: 60 * n,
          art: 'stampfen',
        },
        wasser: {
          phase: 'Wasser',
          titel: 'Wasser einlassen',
          was: `Das Becken mit Vlies und Teichfolie auslegen, die Falten glattziehen, dann ${Math.round(P.reduce((s, q) => s + F.volumen(q), 0) * 1000)} l Wasser einlassen.`,
          achten: 'Der Rand liegt überall gleich hoch: Wasser zeigt jeden Fehler.',
          fehler: 'Die Folie erst nach dem Füllen zuschneiden wollen und zu knapp messen.',
          sicher: 'Auch flaches Wasser ist für kleine Kinder gefährlich: abdecken oder einzäunen.',
          werkzeug: ['Eimer', 'Schere'],
          material: ['Teichvlies', 'Teichfolie'],
          minuten: 60 * n,
          art: 'giessen',
        },
      }[p.k];
      if (!T1) return;
      const { art, ...X } = T1;
      const { phase, titel, ...Y } = X;
      schritt(
        sid(p.k),
        phase,
        titel,
        Object.assign(Y, {
          leute: Math.max(leute, ['glas', 'platte', 'erde'].includes(p.k) ? 2 : 1),
          setzt: ids,
          nimmt: weg(nr),
        }),
        () => {
          if (p.k !== 'erde' && p.k !== 'wasser') reihe(ids.slice(0, 8));
          const c = F.kaesten(p)[0].c;
          g(1, art, art === 'schrauben' ? c0 : [c[0], c[1], F.aabb(F.kaesten(p)[0])[5]], { teil: ids[0], dauer: 5 });
        }
      );
    });
    // ---------------------------------------------------------------- the end ----------------------------------------------------------------
    const rest = [...hinweg.splice(0), ...stuetzen.splice(0), ...T.filter(t => /^bock-/.test(t.id)).map(t => t.id)],
      P1 = B.pruefung ? B.pruefung() : null,
      voll = P1 ? Math.max(0, ...L.filter(p => P1.teile.get(p.i)).map(p => P1.teile.get(p.i).last)) : 0;
    schritt(
      'pruefen',
      'Fertig machen',
      'Prüfen und freigeben',
      {
        was: `An jedem Pfosten rütteln, alle Schrauben nachziehen, scharfe Kanten brechen. Dann belasten: erst einer, dann zwei, dann alle.${zDeck > 1 ? ' Kinder kommen erst hinauf, wenn das Geländer einem Erwachsenen standhält.' : ''} Alles Holz außen ölen, die Schnittflächen dreimal.`,
        achten: `Nichts knarrt, nichts gibt nach.${voll > 0.05 ? ` Das am stärksten belastete Teil ist überschlägig zu ${Math.min(100, Math.round(voll * 100))} % ausgelastet.` : ''}`,
        fehler: 'Im nächsten Frühjahr nicht mehr hinschauen. Holz arbeitet, Schrauben lockern sich.',
        sicher: 'Überschlägig gerechnet, ersetzt keinen Statiker.',
        werkzeug: ['Akkuschrauber', 'Ringschlüssel', 'Schleifpapier', 'Pinsel'],
        material: ['Holzöl', 'Kaffee und Kuchen'],
        leute: 4,
        minuten: 60,
        nimmt: rest,
      },
      () => {
        for (const [i, q] of [
          [H[0], H[3]],
          [H[1], H[3]],
          [H[0], H[2]],
          [H[1], H[2]],
        ].entries())
          g(i, i < 2 ? 'schauen' : 'schrauben', [q[0], q[1], 1.1], { dauer: 6 });
      }
    );
    // who carries with whom: a step in which somebody carries together needs two
    for (const s of S) if (s.griffe.some(e => e.mit != null) || s.setzt.some(schwer)) s.leute = Math.max(2, s.leute);
    return {
      v: 1,
      typ: B.typ,
      name,
      annahmen: [
        { text: 'Tragfähigkeit überschlägig gerechnet, ersetzt keinen Statiker', art: 'angenommen' },
        { text: 'Boden gewachsen, trägt 150 kN/m²; Frosttiefe 80 cm', art: 'angenommen' },
        {
          text: `Nutzlast ${de(B.o.nutz === 4 ? 4 : 2, 0)} kN/m², Schnee 0,97 kN/m² (Zone 2), Wind Zone 1`,
          art: 'angenommen',
        },
        { text: 'Nadelholz C24, trocken und sortiert', art: 'angenommen' },
        { text: 'Arbeitszeiten für geübte Laien', art: 'angenommen' },
      ],
      teile: T,
      schritte: S,
    };
  }
  F.EXT.werk = plan;
  return { plan, kiste, reihenfolge, stuecke, kgVon };
})();
if (typeof window !== 'undefined') window.GBFREIWERK = GBFREIWERK;
