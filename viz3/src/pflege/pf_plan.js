// ===================== v25-pflege 2: who does what when (PFPLAN, pure: imports the devices only) =====================
// The devices of the draft as one team. The rules every one of them keeps (REGELN, docs/features/natur-pflege.md): the mower never at dusk or at night
// (hedgehogs) nor on Sundays, never in the rain or on wet grass; water early in the morning, one circle after the other so that the pump copes, the sprinkler
// once a week for long and the mower that day only in the afternoon; nothing that carries water in the frost; the hens' door goes with the sun, the
// greenhouse window with the warmth.
//   PFPLAN.jetzt(datum?, stunde?)   → { m, d, wt, h, hell, regen, temp, auf, unter, geraet: { <id of the thing>: E } }
//        datum: a Date (its UTC day) or { m: 1 … 12, d: 1 … 31 } or nothing: the game's day; stunde: 0 … 24 on the clock or nothing: the game's
//        E = { id, key, name, tut, an: works now, warum: „wartet, es regnet“, von, bis: its hours today (null: not today), naechst: „morgen ab 10 Uhr“,
//              offen: 0 … 1 for a window or a door }
//   PFPLAN.fuer(id, datum?, stunde?) → E or null        (what a device asks for itself; cheap, the answer is kept for a few minutes of the clock)
//   PFPLAN.woche(m, d?)             → [{ id, key, name, tut, tage: [[from, to] | null, … Monday first], satz }]
//   PFPLAN.team(L)                  → the things of a draft that are devices: [{ id, key, R: row of PFGERAET, o }]
//   PFPLAN.UHR, .KREIS              keys of what opens the water by the clock, and of what it is opened for
//   PFPLAN.quelle                   what the pure part cannot know: { geraete(), jetzt(), wetter(), wer() } – pflege/pf_spiel.js sets it, a test its own
import { PFGERAET } from './pf_geraete.js';
export const PFPLAN = (() => {
  const { sin, cos, acos, asin, PI, max, min, round, floor } = Math,
    R = PI / 180,
    BR = 50.5,
    LO = 10.77;
  // mon: months it works in; von, bis: hours of the clock; hell: hours it keeps away from sunrise and sunset; nass: not on wet ground; tMin: °C;
  // tage: 0 Monday … 6 Sunday; std: hours it takes
  const REGELN = {
    rasen: {
      mon: [4, 10],
      von: 10,
      bis: 15,
      hell: 2,
      regen: true,
      nass: true,
      tMin: 6,
      ohneSonntag: true,
      wort: 'mäht',
    },
    giessen: { mon: [4, 10], von: 5, bis: 9, std: 0.75, nass: true, tMin: 3, wasser: true, wort: 'gießt' },
    jaeten: { mon: [4, 10], von: 11, bis: 14, hell: 2, regen: true, nass: true, tMin: 6, tage: [1, 4], wort: 'hackt' },
    ernten: { mon: [6, 10], von: 9, bis: 11, hell: 1, regen: true, tMin: 6, tage: [2, 5], wort: 'erntet' },
    laub: {
      mon: [10, 11],
      von: 11,
      bis: 14,
      hell: 1,
      regen: true,
      nass: true,
      tMin: 0,
      tage: [1, 4],
      wort: 'räumt Laub',
    },
    lueften: { mon: [1, 12], immer: true, wort: 'lüftet' },
    tiere: { mon: [1, 12], immer: true, wort: 'offen' },
  };
  const WT = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'],
    WTK = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
  const quelle = {
    geraete: () => [],
    jetzt: () => ({ datum: { m: 7, d: 1 }, stunde: 12 }),
    wetter: () => ({}), // { regen: mm/h, nass: 0 … 1, temp: °C, hell: 0 … 1 of a clear noon }
    wer: () => 'wochenende', // VSNUTZ: how often one is there – the mower works while nobody is
  };

  // ---------------- the day: its number, its weekday, the sun by the clock of the place ----------------
  const JAHR = 2026;
  function tag(datum) {
    const q = datum || quelle.jetzt().datum,
      t =
        q instanceof Date
          ? Date.UTC(q.getUTCFullYear(), q.getUTCMonth(), q.getUTCDate())
          : Date.UTC(q.j || JAHR, (q.m || 1) - 1, q.d || 15),
      D = new Date(t),
      j = D.getUTCFullYear();
    const letzter = mon => {
      const e = new Date(Date.UTC(j, mon + 1, 0));
      return e.getTime() - e.getUTCDay() * 864e5;
    };
    return {
      m: D.getUTCMonth() + 1,
      d: D.getUTCDate(),
      wt: (D.getUTCDay() + 6) % 7,
      n: round((t - Date.UTC(j, 0, 1)) / 864e5) + 1,
      sommerzeit: t >= letzter(2) && t < letzter(9),
    };
  }
  // sunrise, sunset and the sun's height by the clock
  function sonne(T) {
    const dek = 23.45 * sin(((2 * PI) / 365) * (284 + T.n)) * R,
      b = (2 * PI * (T.n - 81)) / 364,
      mittag = 12 + (T.sommerzeit ? 1 : 0) + (15 - LO) / 15 - (9.87 * sin(2 * b) - 7.53 * cos(b) - 1.5 * sin(b)) / 60,
      w = acos(max(-1, min(1, (sin(-0.83 * R) - sin(BR * R) * sin(dek)) / (cos(BR * R) * cos(dek))))) / R / 15;
    return {
      auf: mittag - w,
      unter: mittag + w,
      hoehe: h => asin(sin(BR * R) * sin(dek) + cos(BR * R) * cos(dek) * cos((h - mittag) * 15 * R)) / R,
    };
  }

  // ---------------- the team and its week ----------------
  function zeile(it) {
    for (const [key, r] of Object.entries(PFGERAET))
      if ([].concat(r.typ).includes(it.typ) && (!r.wenn || r.wenn(it.o || {})))
        return { id: it.id, key, R: r, o: it.o || {}, it };
    return null;
  }
  const team = L => (L || []).map(zeile).filter(Boolean);
  // the days a device works on when its row does not say: the mower while nobody is there
  const RUHIG = {
    wochenende: [0, 1, 2, 3, 4],
    tag: [0, 1, 3, 4],
    sommer: [0, 1, 2, 3, 4, 5],
    jahr: [0, 1, 2, 3, 4, 5],
  };
  function regel(e) {
    const tut = e.R.tut[0];
    return Object.assign({ tut }, REGELN[tut] || REGELN.lueften, e.R.zeit || {});
  }
  // who opens the water, and what it opens it for
  const UHR = new Set(['giessuhr', 'ventilkasten']),
    KREIS = new Set(['tropfrohr', 'mikrosprueher', 'sprenger']);
  const cache = { key: '', L: null };
  // the week of a month: every device its days and hours
  function woche(m, d = 15) {
    const T = tag({ m, d }),
      S = sonne(T),
      L = team(quelle.geraete()),
      wer = quelle.wer(),
      key = [m, d, wer, L.map(e => e.id + e.key + JSON.stringify(e.o)).join()].join('|');
    if (cache.key === key) return cache.L.slice(); // (a list of one's own: a page may add to it)
    const nassTag = new Set(),
      kreise = L.some(e => KREIS.has(e.key));
    let hahn = REGELN.giessen.von; // the next circle opens when the one before it is done
    const out = L.map(e => {
      const r = regel(e),
        tage = new Array(7).fill(null),
        ruht = m < r.mon[0] || m > r.mon[1];
      const E = { id: e.id, key: e.key, name: e.R.name, tut: r.tut, tage, ruht, r, immer: !!r.immer };
      if (ruht || r.immer) return E;
      if (UHR.has(e.key) && kreise) return Object.assign(E, { oeffnet: true }); // (it opens for its circles: their hours, below)
      let von = r.von,
        bis = r.bis;
      if (r.tut === 'giessen') {
        const std = e.R.zeit && e.R.zeit.bis ? e.R.zeit.bis - e.R.zeit.von : r.std;
        von = hahn;
        bis = hahn = min(12, hahn + std);
      }
      if (r.hell) {
        von = max(von, S.auf + r.hell);
        bis = min(bis, S.unter - r.hell);
      }
      if (bis - von < 0.25) return E;
      // drip lines every day in high summer, every other day before and after it
      const D =
        r.tage ||
        (r.tut === 'giessen'
          ? m >= 6 && m <= 8
            ? [0, 1, 2, 3, 4, 5, 6]
            : [0, 2, 4, 6]
          : r.tut === 'rasen'
            ? RUHIG[wer] || RUHIG.jahr
            : [0, 1, 2, 3, 4, 5, 6]);
      for (const t of D) {
        if (r.ohneSonntag && t === 6) continue;
        tage[t] = [von, bis];
        if (e.key === 'sprenger' || r.rasenNass) nassTag.add(t);
      }
      return E;
    });
    // the sprinkler in the morning: that day the mower waits for the afternoon
    for (const E of out)
      if (E.tut === 'rasen')
        for (const t of nassTag)
          if (E.tage[t]) {
            const von = max(E.tage[t][0], 14),
              bis = min(17, S.unter - 2);
            E.tage[t] = bis - von >= 0.5 ? [von, bis] : null;
            E.nach = true;
          }
    const K = out.filter(E => !E.ruht && KREIS.has(E.key));
    for (const E of out)
      if (E.oeffnet)
        for (let t = 0; t < 7; t++) {
          const Z = K.map(q => q.tage[t]).filter(Boolean);
          if (Z.length) E.tage[t] = [min(...Z.map(z => z[0])), max(...Z.map(z => z[1]))];
        }
    for (const E of out) E.satz = satz(E);
    cache.key = key;
    cache.L = out;
    return out.slice();
  }
  const uhr = h => {
    const q = round(h * 4) / 4,
      s = floor(q),
      v = round((q - s) * 60);
    return v ? `${s}:${String(v).padStart(2, '0')} Uhr` : `${s} Uhr`;
  };
  function satz(E) {
    if (E.ruht) return E.r.wasser ? 'Leer und zu, bis der Frost vorbei ist.' : 'Winterpause.';
    if (E.immer)
      return E.tut === 'tiere'
        ? 'Geht mit der Sonne auf und zu.'
        : 'Geht auf, wenn es warm wird, und von selbst wieder zu.';
    const L = E.tage.map((t, i) => (t ? i : -1)).filter(i => i >= 0);
    if (!L.length) return 'In diesem Monat nicht.';
    const t = E.tage[L[0]],
      reihe = L.length > 2 && L[L.length - 1] - L[0] === L.length - 1,
      w =
        L.length === 7
          ? 'Jeden Tag'
          : reihe
            ? `${WTK[L[0]]} bis ${WTK[L[L.length - 1]]}`
            : L.map(i => WTK[i]).join(', ');
    return `${w}, ${uhr(t[0]).replace(' Uhr', '')} bis ${uhr(t[1])}${E.nach ? ', nach dem Sprenger erst ab 14 Uhr' : ''}.`;
  }

  // ---------------- this moment ----------------
  const KURZ = { key: '', R: null };
  function jetzt(datum, stunde) {
    const J = datum && stunde != null ? null : quelle.jetzt(),
      T = tag(datum || J.datum),
      h = stunde ?? J.stunde,
      W = quelle.wetter() || {},
      regen = W.regen || 0,
      nass = W.nass || 0,
      temp = W.temp ?? null;
    const w = woche(T.m, T.d),
      key =
        [T.n, T.m, floor(h * 30), regen > 0.05, nass > 0.35, temp === null ? '' : round(temp)].join() + '|' + cache.key;
    if (KURZ.key === key) return KURZ.R;
    const S = sonne(T),
      hoehe = S.hoehe(h),
      out = {
        m: T.m,
        d: T.d,
        wt: T.wt,
        h,
        hell: hoehe > -0.8,
        hoehe,
        regen,
        nass,
        temp,
        auf: S.auf,
        unter: S.unter,
        geraet: {},
      };
    for (const E of w) {
      const r = E.r,
        t = E.tage[T.wt],
        e = {
          id: E.id,
          key: E.key,
          name: E.name,
          tut: E.tut,
          an: false,
          warum: '',
          von: t ? t[0] : null,
          bis: t ? t[1] : null,
          naechst: '',
        };
      out.geraet[E.id] = e;
      if (E.immer) {
        if (E.tut === 'tiere') {
          e.von = S.auf + 0.25;
          e.bis = S.unter + 0.4;
          e.an = h >= e.von && h < e.bis;
          e.offen = e.an ? 1 : 0;
          e.warum = e.an ? 'offen, solange es hell ist' : 'zu, der Fuchs ist unterwegs';
        } else {
          // the air under glass: warmer than outside by what the sun brings
          const innen = (temp ?? 14) + 14 * max(0, sin(hoehe * R)) * (W.hell ?? (regen > 0.05 ? 0.25 : 0.8));
          e.offen = max(0, min(1, (innen - 18) / 8));
          e.an = e.offen > 0.02;
          e.warum = e.an ? 'offen, unter dem Glas ist es warm' : 'zu, es ist kühl genug';
        }
        continue;
      }
      if (E.ruht) {
        e.warum = r.wasser ? 'geleert, bis der Frost vorbei ist' : 'Winterpause';
        continue;
      }
      if (temp !== null && temp < r.tMin) {
        e.warum = r.wasser ? 'zu, es könnte frieren' : 'wartet, es ist zu kalt';
        continue;
      }
      if (E.tut === 'rasen' && (h < S.auf + r.hell || h > S.unter - r.hell))
        e.warum = 'schläft, jetzt sind die Igel unterwegs';
      else if (!t || h >= t[1]) e.warum = E.tut === 'rasen' ? 'lädt, für heute fertig' : 'für heute fertig';
      else if (h < t[0]) e.warum = `beginnt um ${uhr(t[0])}`;
      else if (r.regen && regen > 0.05) e.warum = 'wartet, es regnet';
      else if (r.nass && nass > 0.35)
        e.warum = E.tut === 'giessen' ? 'bleibt zu, der Boden ist feucht genug' : 'wartet, es ist noch nass';
      else {
        e.an = true;
        e.warum = r.wort;
      }
      if (!e.an)
        for (let i = h < (t ? t[0] : 0) ? 0 : 1; i < 8; i++) {
          const q = E.tage[(T.wt + i) % 7];
          if (!q) continue;
          e.naechst = `${i === 0 ? 'heute' : i === 1 ? 'morgen' : WT[(T.wt + i) % 7]} ab ${uhr(q[0])}`;
          break;
        }
    }
    KURZ.key = key;
    KURZ.R = out;
    return out;
  }
  const fuer = (id, datum, stunde) => jetzt(datum, stunde).geraet[id] || null;
  return { REGELN, WT, WTK, UHR, KREIS, quelle, tag, sonne, team, woche, jetzt, fuer, uhr };
})();
if (typeof window !== 'undefined') window.PFPLAN = PFPLAN;
