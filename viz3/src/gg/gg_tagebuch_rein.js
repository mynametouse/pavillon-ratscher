// ===================== natur-tagebuch: what stands in the building diary – entries, days, rows of photos, sums, what a photo file says – pure (GGTBREIN) =====================
// Falko, 23.12.2026 (clicked): „Bautagebuch – Echte Fotos am selben Standpunkt neben dem Modell, nur in deinem Browser“. Everything here needs no
// browser: the shape of an entry and its check on reading, dates in words, the photos of one standpoint through the months, hours and costs per
// building beside what the plan estimates, two diaries joined, and the little that is read from a photo's own data: when it was taken and with
// what angle of view. NOT where: the block with the place (GPS) is never opened, and the picture kept is drawn anew without any such data.
//   entry       { id, tag: 'JJJJ-MM-TT', zeit: 'HH:MM' | '', titel, text, wetter, grad, stunden, kosten, bau, fotos: [photo], angelegt, geaendert,
//                 weg?: when it was thrown away (kept for 30 days) }
//   photo       { id, w, h, b35: focal length as with 35 mm film | null, sp: id of its standpoint | null, kam: its own camera | null, paare?: the spots it was found by }
//   standpoint  { id, name, kam, tiefe?, angelegt, geaendert }       cameras in the coordinates of the garden's drawing (core/gartenrahmen.js), so that they
//                                                             keep their place whichever way the garden is shown
//   building    { art: 'bau' | 'umbau' | 'bestand' | 'frei', id, typ, name, x, y, entw }   (art 'frei': a name of one's own)
export const GGTBREIN = (() => {
  const MONATE = [
    'Januar',
    'Februar',
    'März',
    'April',
    'Mai',
    'Juni',
    'Juli',
    'August',
    'September',
    'Oktober',
    'November',
    'Dezember',
  ];
  const TAGE = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
  const WETTER = {
    sonne: 'sonnig',
    heiter: 'heiter',
    bedeckt: 'bedeckt',
    regen: 'Regen',
    gewitter: 'Gewitter',
    wind: 'windig',
    nebel: 'Nebel',
    schnee: 'Schnee',
  };
  const MAXFOTOS = 8;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const zahl = v => (typeof v === 'number' && Number.isFinite(v) ? v : null);
  const text = (v, n) =>
    typeof v === 'string'
      ? v
          .replace(/\r\n?/g, '\n')
          .replace(/[^\P{Cc}\n\t]/gu, '')
          .slice(0, n)
      : '';
  const kennung = v => (typeof v === 'string' && /^[a-z][a-z0-9-]{3,40}$/.test(v) ? v : '');
  let lfd = 0;
  const neueId = (p, t = Date.now(), r = Math.random()) =>
    p +
    t.toString(36) +
    (lfd++ % 1296).toString(36).padStart(2, '0') +
    Math.floor(r * 1679616)
      .toString(36)
      .padStart(4, '0');

  // ---------------- days ----------------
  const okTag = s => {
    const m = typeof s === 'string' && /^(\d{4})-(\d\d)-(\d\d)$/.exec(s);
    if (!m) return false;
    const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    return +m[1] >= 1950 && +m[1] <= 2150 && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
  };
  const okZeit = s => typeof s === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
  const teile = s => s.split('-').map(Number);
  const zwei = n => String(n).padStart(2, '0');
  // the day of a moment where one is (not in Greenwich)
  const tagVon = (d = new Date()) => d.getFullYear() + '-' + zwei(d.getMonth() + 1) + '-' + zwei(d.getDate());
  const zeitVon = (d = new Date()) => zwei(d.getHours()) + ':' + zwei(d.getMinutes());
  const monat = tag => MONATE[teile(tag)[1] - 1];
  const datum = tag => {
    const [y, m, d] = teile(tag);
    return `${d}. ${MONATE[m - 1]} ${y}`;
  };
  const wochentag = tag => {
    const [y, m, d] = teile(tag);
    return TAGE[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  };
  const lang = tag => wochentag(tag) + ', ' + datum(tag);
  const kurz = tag => {
    const [, m, d] = teile(tag);
    return `${d}. ${MONATE[m - 1].length > 4 ? MONATE[m - 1].slice(0, 3) + '.' : MONATE[m - 1]}`;
  };
  const tageZwischen = (a, b) => {
    const t = s => Date.UTC(teile(s)[0], teile(s)[1] - 1, teile(s)[2]) / 864e5;
    return Math.round(t(b) - t(a));
  };

  // ---------------- entries, checked on reading ----------------
  const kamOk = k =>
    !!k &&
    typeof k === 'object' &&
    ['x', 'y', 'z', 'yaw', 'pitch', 'fov'].every(q => zahl(k[q]) !== null) &&
    Math.abs(k.x) < 4000 &&
    Math.abs(k.y) < 4000 &&
    Math.abs(k.z) < 900 &&
    k.fov >= 5 &&
    k.fov <= 130 &&
    Math.abs(k.pitch) <= 90;
  const r4 = v => Math.round(v * 1e4) / 1e4 || 0;
  const kamera = k =>
    kamOk(k)
      ? {
          x: r4(k.x),
          y: r4(k.y),
          z: r4(k.z),
          yaw: r4(((k.yaw % 360) + 360) % 360),
          pitch: r4(k.pitch),
          roll: r4(clamp(zahl(k.roll) || 0, -45, 45)),
          fov: r4(k.fov),
        }
      : null;
  function foto(f) {
    if (!f || typeof f !== 'object' || !kennung(f.id)) return null;
    const w = Math.round(zahl(f.w) || 0),
      h = Math.round(zahl(f.h) || 0);
    if (w < 8 || h < 8 || w > 20000 || h > 20000) return null;
    const b = zahl(f.b35),
      // the spots by which its camera was found (photo ↔ model), to go on from there another time
      P = (Array.isArray(f.paare) ? f.paare : [])
        .filter(
          q =>
            q &&
            zahl(q.u) !== null &&
            zahl(q.v) !== null &&
            Array.isArray(q.p) &&
            q.p.length === 3 &&
            q.p.every(z => zahl(z) !== null)
        )
        .slice(0, 12)
        .map(q => ({ u: r4(clamp(q.u, 0, 1)), v: r4(clamp(q.v, 0, 1)), p: q.p.map(r4) }));
    return {
      id: f.id,
      w,
      h,
      b35: b && b > 5 && b < 1500 ? b : null,
      sp: kennung(f.sp) || null,
      kam: kamera(f.kam),
      zeit: okZeit(f.zeit) ? f.zeit : '',
      ...(P.length ? { paare: P } : {}),
    };
  }
  const ARTEN = ['bau', 'umbau', 'bestand', 'frei'];
  function bau(b) {
    if (!b || typeof b !== 'object' || !ARTEN.includes(b.art)) return null;
    const name = text(b.name, 80).trim();
    if (!name) return null;
    const o = { art: b.art, name };
    if (b.art !== 'frei') {
      if (typeof b.id === 'number' || typeof b.id === 'string')
        o.id = typeof b.id === 'string' ? b.id.slice(0, 60) : b.id;
      if (typeof b.typ === 'string') o.typ = b.typ.slice(0, 60);
      if (zahl(b.x) !== null && zahl(b.y) !== null) {
        o.x = r4(b.x);
        o.y = r4(b.y);
      }
      if (typeof b.entw === 'string') o.entw = b.entw.slice(0, 2);
    }
    return o;
  }
  // an entry as it is kept – or null when there is nothing in it one could keep
  function eintrag(e) {
    if (!e || typeof e !== 'object' || !kennung(e.id) || !okTag(e.tag)) return null;
    const jetzt = Date.now(),
      std = zahl(e.stunden),
      eur = zahl(e.kosten),
      grad = zahl(e.grad),
      fotos = (Array.isArray(e.fotos) ? e.fotos : []).map(foto).filter(Boolean).slice(0, MAXFOTOS),
      o = {
        id: e.id,
        tag: e.tag,
        zeit: okZeit(e.zeit) ? e.zeit : '',
        titel: text(e.titel, 90).trim(),
        text: text(e.text, 6000).replace(/\s+$/, ''),
        wetter: WETTER[e.wetter] ? e.wetter : '',
        grad: grad !== null && grad >= -40 && grad <= 50 ? Math.round(grad) : null,
        stunden: std !== null && std > 0 ? Math.round(clamp(std, 0, 2000) * 100) / 100 : 0,
        kosten: eur !== null && eur !== 0 ? Math.round(clamp(eur, -1e6, 1e6) * 100) / 100 : 0,
        bau: bau(e.bau),
        fotos,
        angelegt: zahl(e.angelegt) || jetzt,
        geaendert: zahl(e.geaendert) || jetzt,
      };
    if (zahl(e.weg)) o.weg = e.weg;
    return o;
  }
  function standpunkt(s) {
    if (!s || typeof s !== 'object' || !kennung(s.id)) return null;
    const kam = kamera(s.kam);
    if (!kam) return null;
    const o = {
      id: s.id,
      name: text(s.name, 60).trim() || 'Standpunkt',
      kam,
      angelegt: zahl(s.angelegt) || Date.now(),
      geaendert: zahl(s.geaendert) || Date.now(),
    };
    // how far away what one looks at is (metres): one photo is laid over the other for that distance
    if (zahl(s.tiefe) !== null && s.tiefe > 0.5 && s.tiefe < 300) o.tiefe = r4(s.tiefe);
    if (zahl(s.weg)) o.weg = s.weg;
    return o;
  }
  const vorne = (a, b) =>
    a.tag < b.tag ? -1 : a.tag > b.tag ? 1 : (a.zeit || '99').localeCompare(b.zeit || '99') || a.angelegt - b.angelegt;
  // the diary in the order of the days, without what was thrown away
  const ordne = L => L.filter(e => e && !e.weg).sort(vorne);

  // ---------------- one standpoint through the time ----------------
  // every photo taken from there, the oldest first: [{ e, f, i }]
  function reihe(L, sp) {
    const R = [];
    if (!sp) return R;
    for (const e of ordne(L)) e.fotos.forEach((f, i) => f.sp === sp && R.push({ e, f, i }));
    return R;
  }
  // … and what to write under them: „Mai · Juli · Oktober“; with the day when a month comes twice, with the year when there is more than one
  function reihenWorte(R) {
    const tage = R.map(r => (typeof r === 'string' ? r : r.e.tag)),
      jahre = new Set(tage.map(t => t.slice(0, 4))),
      je = {};
    for (const t of new Set(tage)) je[t.slice(0, 7)] = (je[t.slice(0, 7)] || 0) + 1;
    return tage.map(t => {
      const m = je[t.slice(0, 7)] > 1 ? kurz(t) : monat(t);
      return jahre.size > 1 ? m + ' ' + t.slice(0, 4) : m;
    });
  }
  // the standpoints with their photos, the one used last first
  function reihen(L, S) {
    return S.filter(s => !s.weg)
      .map(s => ({ s, R: reihe(L, s.id) }))
      .sort((a, b) => {
        const t = q => (q.R.length ? q.R[q.R.length - 1].e.tag : '');
        return t(a) < t(b) ? 1 : t(a) > t(b) ? -1 : 0;
      });
  }
  // the time-lapse: how long each photo stands and fades; at t seconds: { a, b, k } – from picture a to b, k = 0 … 1 (n: the plan at the end)
  function film(n, t, o = {}) {
    const steh = o.steh || 1.7,
      blende = o.blende || 1.1,
      ende = o.ende || 3.2;
    if (n < 1) return { a: 0, b: 0, k: 0, ganz: 0 };
    const eins = steh + blende,
      ganz = (n - 1) * eins + ende;
    t = clamp(t, 0, ganz);
    const i = Math.min(n - 1, Math.floor(t / eins)),
      r = t - i * eins;
    if (i >= n - 1 || r <= steh) return { a: i, b: i, k: 0, ganz };
    const k = clamp((r - steh) / blende, 0, 1);
    return { a: i, b: i + 1, k: k * k * (3 - 2 * k), ganz };
  }

  // ---------------- hours and costs per building beside the plan ----------------
  // plan: what the draft holds now [{ art, id, typ, name, x, y, entw, std, alles, eigen }] (gg/gg_projekte.js daten()). An entry's building is
  // found by its number and kind, else by kind and place (a draft copied or loaded gives new numbers), else it stands with its name alone.
  function finde(b, plan) {
    if (!b || b.art === 'frei') return null;
    const L = (plan || []).filter(p => p.art === b.art);
    if (b.art !== 'bau') return L.find(p => p.id === b.id) || null;
    const nah = p => (zahl(b.x) === null || zahl(p.x) === null ? 0 : Math.hypot(p.x - b.x, p.y - b.y)),
      G = L.filter(p => p.typ === b.typ);
    return (
      G.find(p => p.id === b.id && (p.entw || '') === (b.entw || '') && nah(p) < 12) ||
      G.filter(p => nah(p) < 2.5).sort((p, q) => nah(p) - nah(q))[0] ||
      null
    );
  }
  const schluessel = (b, plan) => {
    if (!b) return '';
    const p = finde(b, plan);
    return p ? p.art + ':' + p.id : b.art + ':' + (b.typ || '') + ':' + b.name.toLowerCase();
  };
  function summen(L, plan) {
    const M = new Map(),
      ges = { n: 0, stunden: 0, kosten: 0, fotos: 0, tage: 0 },
      tage = new Set();
    for (const e of ordne(L)) {
      const k = schluessel(e.bau, plan);
      let S = M.get(k);
      if (!S)
        M.set(
          k,
          (S = {
            key: k,
            name: e.bau ? e.bau.name : 'Garten allgemein',
            bau: e.bau,
            plan: finde(e.bau, plan),
            n: 0,
            stunden: 0,
            kosten: 0,
            von: e.tag,
            bis: e.tag,
          })
        );
      if (S.plan) S.name = S.plan.name;
      S.n++;
      S.stunden += e.stunden;
      S.kosten += e.kosten;
      S.bis = e.tag;
      ges.n++;
      ges.stunden += e.stunden;
      ges.kosten += e.kosten;
      ges.fotos += e.fotos.length;
      tage.add(e.tag);
    }
    ges.tage = tage.size;
    const r2 = v => Math.round(v * 100) / 100,
      je = [...M.values()].map(S => ({ ...S, stunden: r2(S.stunden), kosten: r2(S.kosten) }));
    // with a plan first, then the other buildings, the garden in general last
    je.sort(
      (a, b) =>
        (a.key ? 0 : 1) - (b.key ? 0 : 1) ||
        (a.plan ? 0 : 1) - (b.plan ? 0 : 1) ||
        b.stunden - a.stunden ||
        (a.name < b.name ? -1 : 1)
    );
    return { je, ges: { ...ges, stunden: r2(ges.stunden), kosten: r2(ges.kosten) } };
  }

  // month by month, without a gap from the first to the last one that has hours: [{ m: '2026-05', stunden, n }]
  function monate(L) {
    const M = new Map();
    for (const e of ordne(L)) {
      if (!(e.stunden > 0)) continue;
      const k = e.tag.slice(0, 7),
        q = M.get(k) || { stunden: 0, n: 0 };
      q.stunden += e.stunden;
      q.n++;
      M.set(k, q);
    }
    const K = [...M.keys()],
      out = [];
    if (!K.length) return out;
    let [j, m] = K[0].split('-').map(Number);
    for (;;) {
      const k = `${String(j).padStart(4, '0')}-${zwei(m)}`,
        q = M.get(k) || { stunden: 0, n: 0 };
      out.push({ m: k, stunden: Math.round(q.stunden * 100) / 100, n: q.n });
      if (k >= K[K.length - 1] || out.length > 1200) return out;
      if (++m > 12) {
        m = 1;
        j++;
      }
    }
  }

  // ---------------- numbers as one writes them ----------------
  const punkte = v => String(v).replace(/\B(?=(\d{3})+$)/g, '.');
  const de = (v, n = 2) => {
    const [g, k] = Math.abs(v).toFixed(n).split('.'),
      b = k ? k.replace(/0+$/, '') : '';
    return (v < 0 ? '−' : '') + punkte(g) + (b ? ',' + b : '');
  };
  const eur = v => {
    const c = Math.round(Math.abs(v) * 100) % 100;
    return (
      (v < 0 ? '−' : '') + punkte(Math.floor(Math.round(Math.abs(v) * 100) / 100)) + (c ? ',' + zwei(c) : '') + ' €'
    );
  };
  const std = v => de(v, 2) + (v === 1 ? ' Stunde' : ' Stunden');
  // „1.240,50“, „84 €“, „12.5“ → a number, null when it is none
  function lies(s) {
    if (typeof s === 'number') return Number.isFinite(s) ? s : null;
    let t = String(s ?? '')
      .replace(/[\s€]/g, '')
      .replace(/^[−–]/, '-');
    if (!t) return null;
    if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
    else if (/^-?\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
    return /^-?\d+(\.\d+)?$|^-?\.\d+$/.test(t) ? +t : null;
  }
  // hours: „6,5“, „2:30“, „2 h 30“, „90 min“
  function liesStunden(s) {
    const t = String(s ?? '')
      .trim()
      .toLowerCase();
    let m = /^(\d{1,4})\s*(?::|h|std\.?)\s*(\d{1,2})(?:\s*min\.?)?$/.exec(t);
    if (m && +m[2] < 60) return Math.round((+m[1] + +m[2] / 60) * 100) / 100;
    m = /^(\d{1,4})\s*(?:min\.?|minuten)$/.exec(t);
    if (m) return Math.round((+m[1] / 60) * 100) / 100;
    const v = lies(t.replace(/\s*(?:h|std\.?|stunden?)$/, ''));
    return v !== null && v >= 0 ? v : null;
  }

  // ---------------- what a photo file says about itself ----------------
  // the sizes a picture is kept in: at most max px on its long side, never larger than it is
  const mass = (w, h, max) => {
    const k = Math.min(1, max / Math.max(w, h));
    return { w: Math.max(1, Math.round(w * k)), h: Math.max(1, Math.round(h * k)) };
  };
  const wort = (B, i, n) => String.fromCharCode(...B.subarray(i, i + n));
  // what kind of file it is by its first bytes: 'jpeg' | 'png' | 'webp' | 'heic' | ''
  function art(B) {
    if (B.length < 12) return '';
    if (B[0] === 0xff && B[1] === 0xd8) return 'jpeg';
    if (B[0] === 0x89 && wort(B, 1, 3) === 'PNG') return 'png';
    if (wort(B, 0, 4) === 'RIFF' && wort(B, 8, 4) === 'WEBP') return 'webp';
    if (wort(B, 4, 4) === 'ftyp' && /^(hei[cfxms]|hev[cxms]|mif1|msf1)/.test(wort(B, 8, 4))) return 'heic';
    return '';
  }
  // the block of notes a camera writes: from the TIFF header on. Only these notes are read: when it was taken, the focal length as with 35 mm
  // film, the picture's own size. The pointer to the place (0x8825) is not even looked at.
  function tiff(B, o) {
    const D = new DataView(B.buffer, B.byteOffset, B.byteLength);
    if (o + 8 > B.length) return null;
    const le = B[o] === 0x49 && B[o + 1] === 0x49;
    if (!le && !(B[o] === 0x4d && B[o + 1] === 0x4d)) return null;
    const u16 = i => (o + i + 2 <= B.length ? D.getUint16(o + i, le) : 0),
      u32 = i => (o + i + 4 <= B.length ? D.getUint32(o + i, le) : 0);
    if (u16(2) !== 42) return null;
    const R = {};
    const blatt = (i, soll) => {
      const n = u16(i),
        G = {};
      if (!n || n > 500) return G;
      for (let q = 0; q < n; q++) {
        const e = i + 2 + q * 12,
          tag = u16(e);
        if (!soll.includes(tag)) continue;
        const typ = u16(e + 2),
          anz = u32(e + 4);
        if (typ === 3) G[tag] = u16(e + 8);
        else if (typ === 4) G[tag] = u32(e + 8);
        else if (typ === 2 && anz >= 10 && anz <= 40) {
          const w = u32(e + 8);
          if (o + w + anz <= B.length) G[tag] = wort(B, o + w, anz).replace(/\0.*$/, '');
        }
      }
      return G;
    };
    const A = blatt(u32(4), [0x0132, 0x8769]),
      E = A[0x8769] ? blatt(A[0x8769], [0x9003, 0x9004, 0xa405, 0xa002, 0xa003]) : {};
    for (const [t, von] of [
      [E[0x9003], 'aufnahme'],
      [E[0x9004], 'aufnahme'],
      [A[0x0132], 'datei'],
    ]) {
      const m = /^(\d{4})[:-](\d\d)[:-](\d\d)[ T](\d\d):(\d\d)/.exec(t || '');
      if (m && okTag(`${m[1]}-${m[2]}-${m[3]}`) && okZeit(`${m[4]}:${m[5]}`)) {
        R.tag = `${m[1]}-${m[2]}-${m[3]}`;
        R.zeit = `${m[4]}:${m[5]}`;
        R.von = von;
        break;
      }
    }
    if (E[0xa405] > 5 && E[0xa405] < 1500) R.b35 = E[0xa405];
    if (E[0xa002] && E[0xa003]) R.mass = [E[0xa002], E[0xa003]];
    return R;
  }
  // a file's beginning (some hundred kB) → { art, tag?, zeit?, von?, b35?, mass? }; never throws
  function bilddaten(B) {
    const R = { art: art(B) };
    try {
      if (R.art === 'jpeg') {
        let i = 2;
        while (i + 4 <= B.length && B[i] === 0xff) {
          const k = B[i + 1],
            n = (B[i + 2] << 8) | B[i + 3];
          if (k === 0xda || k === 0xd9 || n < 2) break;
          if (k === 0xe1 && wort(B, i + 4, 4) === 'Exif') {
            Object.assign(R, tiff(B, i + 10) || {});
            break;
          }
          i += 2 + n;
        }
      } else if (R.art === 'png') {
        let i = 8;
        const D = new DataView(B.buffer, B.byteOffset, B.byteLength);
        while (i + 12 <= B.length) {
          const n = D.getUint32(i),
            k = wort(B, i + 4, 4);
          if (k === 'eXIf') {
            Object.assign(R, tiff(B, i + 8) || {});
            break;
          }
          if (k === 'IEND' || n > 1e9) break;
          i += 12 + n;
        }
      } else if (R.art === 'webp') {
        let i = 12;
        const D = new DataView(B.buffer, B.byteOffset, B.byteLength);
        while (i + 8 <= B.length) {
          const k = wort(B, i, 4),
            n = D.getUint32(i + 4, true);
          if (k === 'EXIF') {
            const a = wort(B, i + 8, 4) === 'Exif' ? 6 : 0;
            Object.assign(R, tiff(B, i + 8 + a) || {});
            break;
          }
          i += 8 + n + (n & 1);
        }
      }
    } catch (e) {}
    return R;
  }

  // ---------------- two diaries become one ----------------
  // N into A (both { eintraege, standpunkte }): the same entry – the one changed last; nothing that is there is lost.
  // → { eintraege, standpunkte, neu, erneuert, gleich } (the lists: only what has to be written)
  function vereine(A, N) {
    const R = { eintraege: [], standpunkte: [], neu: 0, erneuert: 0, gleich: 0 };
    const da = new Map(A.eintraege.map(e => [e.id, e])),
      dort = new Map(A.standpunkte.map(s => [s.id, s]));
    for (const e of N.eintraege) {
      const v = da.get(e.id);
      if (!v) R.neu++;
      // thrown away here, still in the file: it comes back
      else if (v.weg && !e.weg) R.neu++;
      else if (e.geaendert > v.geaendert) R.erneuert++;
      else {
        R.gleich++;
        continue;
      }
      R.eintraege.push(e);
    }
    for (const s of N.standpunkte) {
      const v = dort.get(s.id);
      if (!v || v.weg || s.geaendert > v.geaendert) R.standpunkte.push(s);
    }
    return R;
  }
  // the whole diary as plain text – readable without anything else
  function alsText(L, plan) {
    const Z = ['Bautagebuch', ''];
    for (const e of ordne(L)) {
      Z.push(lang(e.tag) + (e.zeit ? ', ' + e.zeit + ' Uhr' : ''));
      if (e.titel) Z.push(e.titel);
      const f = [
        e.bau ? e.bau.name : '',
        e.wetter || e.grad !== null
          ? [WETTER[e.wetter] || '', e.grad !== null ? e.grad + ' °C' : ''].filter(Boolean).join(', ')
          : '',
        e.stunden ? std(e.stunden) : '',
        e.kosten ? eur(e.kosten) : '',
        e.fotos.length ? e.fotos.length + (e.fotos.length === 1 ? ' Foto' : ' Fotos') : '',
      ].filter(Boolean);
      if (f.length) Z.push(f.join(' · '));
      if (e.text) Z.push('', e.text);
      Z.push('', '');
    }
    const S = summen(L, plan);
    if (S.ges.n) {
      Z.push('Zusammen', '');
      for (const q of S.je)
        Z.push(
          `${q.name}: ${std(q.stunden)}, ${eur(q.kosten)}` +
            (q.plan
              ? ` (geschätzt: etwa ${std(q.plan.std)}, ${q.plan.alles > q.plan.eigen ? eur(q.plan.eigen) + ' bis ' : ''}${eur(q.plan.alles)})`
              : '')
        );
      Z.push(`Alles: ${std(S.ges.stunden)}, ${eur(S.ges.kosten)}`);
    }
    return Z.join('\n') + '\n';
  }
  return {
    MONATE,
    WETTER,
    MAXFOTOS,
    neueId,
    okTag,
    okZeit,
    tagVon,
    zeitVon,
    monat,
    datum,
    wochentag,
    lang,
    kurz,
    tageZwischen,
    kamera,
    foto,
    bau,
    eintrag,
    standpunkt,
    ordne,
    reihe,
    reihen,
    reihenWorte,
    film,
    finde,
    schluessel,
    summen,
    monate,
    de,
    eur,
    std,
    lies,
    liesStunden,
    mass,
    art,
    bilddaten,
    vereine,
    alsText,
  };
})();
if (typeof window !== 'undefined') window.GGTBREIN = GGTBREIN;
