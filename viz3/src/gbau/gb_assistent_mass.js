// ===================== echt-bauen assistent: „Stimmen diese Maße?“ (GBASSIMASS, pure) =====================
// The model knows the houses from maps and photos. Before somebody saws the first beam, a few measures have to be taken at the real wall:
// the height under the verge, the roof's pitch, how far it juts out, where the door is, how high its threshold lies, whether the ground
// falls. Each is one sentence, one sketch, one field. What is measured holds from then on for everything built
// on to this wall: the wall's grid (gbau/gb_passung_rein.js) is bent to it, the buildings fit themselves anew, and it is said what changed.
//   GBASSIMASS.lade(v) / .stand / .setze(wall, { k: metres | null })   what was measured (kept by gg/gg_assistent_mass.js)
//   GBASSIMASS.wand(id, W, ruhe, tri)      the wall W as measured, for gbau/gb_passung.js | null (nothing measured there)
//   GBASSIMASS.modell(W, s, w)             what the model says at this wall under a building w wide with its middle at s
//   GBASSIMASS.liste(B, W, id, s)          the measures that decide this building: [{ id, titel, wie, felder: [{ k, name, einheit, modell, wert }], … }]
//   GBASSIMASS.lies(text, feld)            „2,93 m“ „293“ → metres | null · .stimmt(feld, v): { ok, text } whether it can be
//   GBASSIMASS.geaendert(vor, nach, name)  what changed, in one or two sentences · .urteil(id, …): what a measure means that bends nothing
//   GBASSIMASS.skizze(id, W) · .zettel(L)  the sketch of a measure (SVG) · the sheet to take along (a page to print)
import { GBPASSREIN as PR } from './gb_passung_rein.js';
export const GBASSIMASS = (() => {
  const { MASS } = PR;
  const KEYS = ['uk', 'neig', 'vor', 'tl', 'tb', 'th', 'platte', 'gel'];
  // what can be at all, in metres (neig, gel: metres per metre)
  const GRENZE = {
    uk: [1.5, 7],
    neig: [0.05, 1.7],
    vor: [0, 2.5],
    tl: [0, 20],
    tb: [0.5, 3],
    th: [1.5, 3],
    platte: [0, 0.8],
    gel: [-0.5, 0.5],
  };
  const de = (v, n = 1) => (+v).toFixed(n).replace('.', ','),
    kurz = v => String(Math.round(v * 10) / 10).replace('.', ','),
    m = v => de(v, 2) + ' m';
  // ---------------------------------------------------------------- what was measured ----------------------------------------------------------------
  let ST = { v: 1, w: {} };
  const zahl = (k, v) =>
    Number.isFinite(v) && v >= GRENZE[k][0] && v <= GRENZE[k][1] ? Math.round(v * 1e4) / 1e4 : null;
  function lade(v) {
    ST = { v: 1, w: {} };
    if (!v || v.v !== 1 || typeof v !== 'object') return ST;
    for (const [id, M] of Object.entries(v.w || {})) {
      if (!/^[a-z0-9]{2,20}:\d{1,2}$/.test(id) || !M || typeof M !== 'object') continue;
      const q = {};
      for (const k of KEYS) if (zahl(k, M[k]) !== null) q[k] = zahl(k, M[k]);
      if (Object.keys(q).length) ST.w[id] = q;
    }
    return ST;
  }
  function setze(id, M) {
    const q = Object.assign({}, ST.w[id]);
    for (const k of Object.keys(M)) {
      if (!KEYS.includes(k)) continue;
      const v = M[k] === null ? null : zahl(k, M[k]);
      if (v === null) delete q[k];
      else q[k] = v;
    }
    if (Object.keys(q).length) ST.w[id] = q;
    else delete ST.w[id];
    return q;
  }
  // ---------------------------------------------------------------- the wall, as it is ----------------------------------------------------------------
  const lang = W => Math.hypot(W.b[0] - W.a[0], W.b[1] - W.a[1]);
  // what the model says under a building w wide, its middle at s along the wall
  function modell(W, s, w) {
    const R = W.R;
    if (!R) return null;
    const f = PR.first(R),
      s0 = Math.max(0, s - w / 2),
      s1 = Math.min(R.L, s + w / 2),
      u = PR.unten(R, s0, s1, MASS.NAH, 1.2),
      t = (W.oeff || [])
        .filter(q => q.tuer)
        .sort((a, b) => Math.abs((a.a + a.b) / 2 - s) - Math.abs((b.a + b.b) / 2 - s))[0];
    return {
      art: f ? 'giebel' : PR.artOf(R, s, w),
      uk: f ? f.z : u < MASS.LEER ? u : 0,
      neig: f ? f.tan : 0,
      vor: PR.ausladung(R, s0, s1),
      // (the door as one sees it standing before the wall: from the house's left corner)
      tuer: t || null,
      tl: t ? R.L - t.b : 0,
      tb: t ? t.b - t.a : 0,
      th: t ? t.h : 0,
      platte: t ? t.s : 0,
      gel: 0,
      L: R.L,
    };
  }
  // the triangles of the house bent to what was measured: everything higher than a man's chest moves with the roof
  const biege = (T, W, f, dz, dt, k) => {
    const L = lang(W),
      e = [(W.b[0] - W.a[0]) / L, (W.b[1] - W.a[1]) / L],
      out = new Float32Array(T.length);
    for (let i = 0; i < T.length; i += 3) {
      const x = T[i] - W.a[0],
        y = T[i + 1] - W.a[1],
        s = x * e[0] + y * e[1],
        t = x * W.n[0] + y * W.n[1],
        t2 = t > MASS.NAH ? MASS.NAH + (t - MASS.NAH) * k : t;
      out[i] = W.a[0] + e[0] * s + W.n[0] * t2;
      out[i + 1] = W.a[1] + e[1] * s + W.n[1] * t2;
      out[i + 2] = T[i + 2] > MASS.ZMIN ? T[i + 2] + dz + (f ? dt * Math.abs(s - f.s) : 0) : T[i + 2];
    }
    return out;
  };
  // the wall W (as gbau/gb_passung.js hands it out) with the grid and the openings of what was measured; ruhe: the wall where the house
  // first stands, tri: its triangles there. The bent grid is kept until another measure comes.
  const FERTIG = new WeakMap();
  function wand(id, W, ruhe, tri) {
    const M = ST.w[id];
    if (!M) return null;
    const alt = PR.mitGitter(Object.assign({}, W), ruhe, tri),
      k = JSON.stringify(M),
      // (the house was measured anew since – gb_passung.js neu: bent anew too)
      frisch = !ruhe.gitter,
      form = ['uk', 'neig', 'vor'].some(q => M[q] !== undefined);
    let F = FERTIG.get(ruhe);
    if (!F || F.k !== k || frisch) FERTIG.set(ruhe, (F = { k, ruhe: { a: ruhe.a, b: ruhe.b, n: ruhe.n } }));
    const q = Object.assign({}, W, { gemessen: true });
    if (M.tl !== undefined || M.tb !== undefined || M.th !== undefined || M.platte !== undefined) {
      const L = lang(W),
        t = (W.oeff || []).find(e => e.tuer);
      if (t) {
        const b = M.tb !== undefined ? M.tb : t.b - t.a,
          l = M.tl !== undefined ? M.tl : L - t.b - (b - (t.b - t.a)) / 2,
          neu = Object.assign({}, t, { a: L - l - b, b: L - l });
        if (M.th !== undefined) neu.h = M.th;
        if (M.platte !== undefined) neu.s = M.platte;
        q.oeff = W.oeff.map(e => (e === t ? neu : e)).sort((x, y) => x.a - y.a);
      }
    }
    if (!form) {
      Object.defineProperty(q, 'R', { get: () => alt.R, enumerable: false });
      return q;
    }
    return PR.mitGitter(q, F.ruhe, () => {
      const R = alt.R;
      if (!R) return null;
      const f = PR.first(R),
        mo = modell(alt, f ? f.s : R.L / 2, R.L),
        dz = M.uk !== undefined && mo.uk ? M.uk - mo.uk : 0,
        dt = M.neig !== undefined && f ? f.tan - M.neig : 0,
        k2 = M.vor !== undefined && mo.vor > MASS.NAH + 0.05 ? Math.max(0, M.vor - MASS.NAH) / (mo.vor - MASS.NAH) : 1;
      return biege(tri(), ruhe, f, dz, dt, k2);
    });
  }
  // ---------------------------------------------------------------- which measures decide it ----------------------------------------------------------------
  // it: the planned thing, B: its construction, W: its wall (as the model has it, unbent), id: the wall's id, s: its middle along the wall
  function liste(B, W, id, s) {
    const a = B.facts.anbau,
      G = ST.w[id] || {},
      F = (k, name, einheit, mo) => ({ k, name, einheit, modell: mo, wert: G[k] === undefined ? null : G[k] }),
      out = [];
    if (a && a.an && W && W.R) {
      const w = B.o.w,
        M = modell(W, s, w),
        giebel = M.art === 'giebel',
        boden = B.typ !== 'anbau-vordach';
      if (M.uk)
        out.push({
          id: giebel ? 'uk-giebel' : 'uk-traufe',
          titel: giebel ? 'Höhe unter dem First' : 'Höhe unter dem Dachrand',
          wichtig: true,
          wie: giebel
            ? 'Vom Boden senkrecht bis zur Unterkante des Dachbretts messen, genau unter dem First.'
            : 'Vom Boden senkrecht bis zum tiefsten Punkt am Dachrand messen, die Rinne zählt mit.',
          felder: [F('uk', 'Höhe', 'cm', M.uk)],
        });
      if (giebel && M.neig)
        out.push({
          id: 'neig',
          titel: 'Dachneigung',
          wichtig: true,
          wie: 'Wasserwaage am First waagerecht anhalten. Nach genau 1 m senkrecht hinunter bis zum Dachbrett messen.',
          felder: [F('neig', 'Gefälle auf 1 m', 'cm', M.neig)],
        });
      if (M.vor > 0.05)
        out.push({
          id: 'vor',
          titel: 'Dachüberstand',
          wichtig: true,
          wie: 'Eine Schnur mit Gewicht von der Dachkante hängen lassen. Von der Wand waagerecht bis zur Schnur messen.',
          felder: [F('vor', 'Überstand', 'cm', M.vor)],
        });
      if (M.tuer && M.tuer.b > s - w / 2 - 0.6 && M.tuer.a < s + w / 2 + 0.6)
        out.push({
          id: 'tuer',
          titel: 'Lage der Tür',
          wichtig: true,
          wie: 'Mit dem Gesicht zum Haus: A von der linken Hausecke bis zur Türöffnung, B ihre Breite, C vom Boden bis zu ihrer Oberkante.',
          felder: [F('tl', 'A Abstand', 'cm', M.tl), F('tb', 'B Breite', 'cm', M.tb), F('th', 'C Höhe', 'cm', M.th)],
        });
      if (M.tuer && boden)
        out.push({
          id: 'platte',
          titel: 'Höhe der Türschwelle',
          wie: 'Ein gerades Brett waagerecht auf die Schwelle legen und nach außen halten. Vom Boden bis zur Unterkante messen.',
          felder: [F('platte', 'Schwelle', 'cm', M.platte)],
        });
      out.push({
        id: 'gel',
        titel: 'Gefälle vor dem Haus',
        wie: 'Ein Brett von 2 m an der Wand auf den Boden legen und waagerecht ausrichten. Am äußeren Ende bis zum Boden messen.',
        felder: [Object.assign(F('gel', 'Luft am Ende', 'cm', 0), { je: 2 })],
      });
    }
    for (const q of out) q.fertig = q.felder.every(f => f.wert !== null);
    return out;
  }
  // „2,93 m“, „293“, „293 cm“, „2.93“ → metres; a bare number below ten with a comma is metres for what is measured in centimetres and
  // cannot be that small (je: the measure is taken over so many metres)
  function lies(text, f) {
    const t = String(text || '')
        .trim()
        .toLowerCase()
        .replace(/\s+/g, ' '),
      q = t.match(/^(-?\d+(?:[.,]\d+)?)\s*(m|cm|mm)?$/);
    if (!q) return null;
    const v = parseFloat(q[1].replace(',', '.'));
    if (!Number.isFinite(v)) return null;
    let w = q[2] === 'm' ? v : q[2] === 'mm' ? v / 1000 : v / 100;
    // a height of „2,93“ is meant in metres
    if (!q[2] && v < 10 && ['uk', 'th', 'tb', 'tl'].includes(f.k) && (/[.,]/.test(q[1]) || f.k === 'uk')) w = v;
    if (!q[2] && f.k === 'vor' && v < 3 && /[.,]/.test(q[1])) w = v;
    return Math.round((w / (f.je || 1)) * 1e4) / 1e4;
  }
  const zeig = (v, f) => (v === null || v === undefined ? '' : kurz(v * (f.je || 1) * 100));
  // whether a value can be; a large difference from the model is said, not refused
  function stimmt(f, v) {
    const g = GRENZE[f.k];
    if (v === null || !g) return { ok: false, text: 'Bitte eine Zahl eintragen, zum Beispiel 293.' };
    if (v < g[0] || v > g[1])
      return {
        ok: false,
        text: `${zeig(v, f)} ${f.einheit} kann nicht stimmen. Erwartet werden ${zeig(g[0], f)} bis ${zeig(g[1], f)} ${f.einheit}.`,
      };
    const d = f.modell ? v - f.modell : 0;
    if (f.modell && f.k !== 'gel' && Math.abs(d) > Math.max(0.25, f.modell * 0.2))
      return {
        ok: true,
        text: `Das sind ${kurz(Math.abs(d) * 100)} cm ${d < 0 ? 'weniger' : 'mehr'} als im Modell. Bitte noch einmal nachmessen.`,
      };
    return { ok: true, text: '' };
  }
  // ---------------------------------------------------------------- what it changes ----------------------------------------------------------------
  // the facts of a building one compares
  const kern = B => {
    const a = B.facts.anbau || {};
    return {
      form: a.form || '',
      w: B.o.w,
      d: B.o.d,
      licht: a.licht || 0,
      mitte: a.mitte || 0,
      fuge: a.fuge || 0,
      first: B.facts.first,
    };
  };
  const FORM = {
    giebel: 'mit seinem Satteldach unter den Giebel',
    pult: 'direkt unter den Dachrand',
    auf: 'auf den Dachrand',
  };
  function geaendert(v, n, name) {
    if (!n) return `„${name}“ findet an dieser Wand keinen Platz mehr.`;
    const S = [];
    if (v.form !== n.form) {
      if (n.form === 'frei')
        S.push(
          `Damit passt er nicht mehr ${FORM[v.form] || 'an die Wand'}. „${name}“ steht jetzt frei davor, ${m(n.fuge)} vor der Wand.`
        );
      else S.push(`Damit passt „${name}“ ${FORM[n.form] || 'an die Wand'}.`);
    }
    const dw = n.w - v.w,
      dd = n.d - v.d;
    if (Math.abs(dw) > 0.04)
      S.push(
        `„${name}“ wird ${kurz(Math.abs(dw) * 100)} cm ${dw < 0 ? 'schmaler' : 'breiter'}: ${kurz(n.w)} statt ${kurz(v.w)} m.`
      );
    if (Math.abs(dd) > 0.04) S.push(`Die Tiefe wird ${kurz(n.d)} statt ${kurz(v.d)} m.`);
    const h0 = v.mitte || v.licht,
      h1 = n.mitte || n.licht,
      dh = h1 - h0;
    if (v.form === n.form && Math.abs(dh) > 0.009)
      S.push(
        `${S.length ? 'Das Dach' : `Das Dach von „${name}“`} rückt ${kurz(Math.abs(dh) * 100)} cm ${dh < 0 ? 'tiefer' : 'höher'}, ${n.mitte ? 'in der Mitte' : 'vorn'} bleiben ${m(h1)} zum Stehen.`
      );
    if (v.form === 'frei' && n.form === 'frei' && Math.abs(n.fuge - v.fuge) > 0.01)
      S.push(`Der Abstand zur Wand beträgt jetzt ${m(n.fuge)}.`);
    return S.length ? S.slice(0, 2).join(' ') : `„${name}“ passt unverändert.`;
  }
  // what a measure means that bends nothing in the model
  function urteil(id, v, B) {
    if (id === 'platte') {
      const d = v - 0.12;
      return Math.abs(d) < 0.03
        ? 'Boden und Türschwelle liegen auf einer Höhe, wie geplant.'
        : d > 0
          ? `Die Schwelle liegt ${kurz(d * 100)} cm über dem geplanten Boden: eine kleine Stufe, oder den Boden mit mehr Splitt anheben.`
          : `Die Schwelle liegt ${kurz(-d * 100)} cm unter dem geplanten Boden: weniger Splitt einbauen, sonst läuft Wasser zur Tür.`;
    }
    if (id === 'gel') {
      const d = v * B.o.d;
      return Math.abs(d) < 0.04
        ? 'Eben genug: Die Fundamente werden alle gleich hoch.'
        : d > 0
          ? `Vorn liegt der Boden ${kurz(d * 100)} cm tiefer. ${d > 0.25 ? 'Vor die Tür gehört eine Stufe, und die' : 'Die'} vorderen Fundamente schauen so weit heraus.`
          : `Vorn liegt der Boden ${kurz(-d * 100)} cm höher. Dort zuerst abgraben, sonst läuft Regen zum Haus.`;
    }
    return '';
  }
  // ---------------------------------------------------------------- how a measure is taken: the sketches ----------------------------------------------------------------
  // the house light, the measure in the page's own accent, the number or the letter beside it
  const pfeil = (x0, y0, x1, y1, t, tx = 0, ty = 0) => {
    const l = Math.hypot(x1 - x0, y1 - y0),
      ux = (x1 - x0) / l,
      uy = (y1 - y0) / l,
      sp = (x, y, s) =>
        `M${(x + s * ux * 7 - uy * 3.6).toFixed(1)} ${(y + s * uy * 7 + ux * 3.6).toFixed(1)}L${x} ${y}L${(x + s * ux * 7 + uy * 3.6).toFixed(1)} ${(y + s * uy * 7 - ux * 3.6).toFixed(1)}`,
      mx = (x0 + x1) / 2 + tx,
      my = (y0 + y1) / 2 + ty,
      b = 7 + String(t).length * 5.6;
    return (
      `<path class="m" d="M${x0} ${y0}L${x1} ${y1}${sp(x0, y0, 1)}${sp(x1, y1, -1)}"/>` +
      (t
        ? `<rect class="mt" x="${mx - b / 2}" y="${my - 8.5}" width="${b}" height="17" rx="8.5"/><text class="mz" x="${mx}" y="${my + 3.8}">${t}</text>`
        : '')
    );
  };
  const H = {
    boden: '<path class="b" d="M4 146H236"/><path class="b2" d="M4 146h232v10H4z"/>',
    giebel:
      '<path class="w" d="M44 146V88L120 50l76 38v58z"/><path class="d" d="M26 92 120 44l94 48v8L120 52 26 100z"/><path class="t" d="M104 146V94h32v52z"/>',
    // from the side: the wall, the roof running out over it
    seite: '<path class="w" d="M16 146V40h64v106z"/><path class="d" d="M10 26 150 62l-2 9L10 35z"/>',
  };
  const TEXT = (x, y, t, a = 'start') => `<text class="k" x="${x}" y="${y}" text-anchor="${a}">${t}</text>`,
    HIN = (x0, y0, x1, y1) =>
      `<path class="h" d="M${x0} ${y0}L${x1} ${y1}"/><circle class="hp" cx="${x1}" cy="${y1}" r="1.8"/>`;
  const BILD = {
    'uk-giebel': W =>
      H.boden +
      H.giebel +
      HIN(176, 34, 140, 57) +
      TEXT(180, 31, 'Dachbrett') +
      TEXT(180, 41, 'am First') +
      pfeil(120, 146, 120, 53, W[0] || '?', 40, 12),
    'uk-traufe': W =>
      H.boden +
      H.seite +
      '<path class="r" d="M146 62a7 7 0 0 0 14 2z"/>' +
      HIN(186, 44, 158, 63) +
      TEXT(234, 41, 'tiefster Punkt', 'end') +
      pfeil(153, 146, 153, 73, W[0] || '?', 24, 4),
    neig: W =>
      H.boden +
      '<path class="w" d="M28 146V96L104 44l118 60v42z"/><path class="d" d="M10 104 104 38l126 64v9L104 47 10 113z"/>' +
      '<path class="z" d="M104 40h86v9h-86z"/><circle class="zb" cx="147" cy="44.500" r="3"/>' +
      TEXT(147, 33, '1 m, waagerecht', 'middle') +
      pfeil(190, 50, 190, 88, W[0] || '?', 24, -2),
    vor: W =>
      H.boden +
      H.seite +
      '<path class="s" d="M149 68v66"/><path class="g" d="M145 134h8l-4 8z"/>' +
      TEXT(158, 128, 'Schnur') +
      TEXT(158, 138, 'mit Gewicht') +
      pfeil(80, 104, 149, 104, W[0] || '?', 0, -14),
    tuer: W =>
      '<path class="b" d="M4 146H236"/><path class="b2" d="M4 146h232v10H4z"/><path class="w" d="M20 146V50h196v96z"/><path class="d" d="M10 38h216v12H10z"/><path class="t" d="M118 146V72h36v74z"/><circle class="tk" cx="125" cy="112" r="2"/>' +
      pfeil(20, 104, 118, 104, W[0] || 'A', 0, 0) +
      pfeil(118, 62, 154, 62, W[1] || 'B', 32, 0) +
      pfeil(172, 146, 172, 72, W[2] || 'C', 0, 0) +
      '<path class="s" d="M154 72h22"/>' +
      TEXT(20, 34, 'linke Hausecke'),
    platte: W =>
      '<path class="b" d="M62 146H236"/><path class="b2" d="M62 146h174v10H62z"/><path class="w" d="M4 156V116h58v40z"/><path class="w" d="M4 116V24h20v92z"/><path class="t" d="M24 116V30h9v86z"/>' +
      '<path class="z" d="M36 108h150v8H36z"/><circle class="zb" cx="111" cy="112" r="2.600"/>' +
      TEXT(111, 101, 'Brett, waagerecht', 'middle') +
      TEXT(8, 140, 'Schwelle') +
      pfeil(164, 146, 164, 117, W[0] || '?', 28, 0),
    gel: W =>
      '<path class="w" d="M4 128V24h38v104z"/><path class="b" d="M4 128h40L236 152"/><path class="b2" d="M4 128h40L236 152v8H4z"/>' +
      '<path class="z" d="M42 120h172v8H42z"/><circle class="zb" cx="128" cy="124" r="2.600"/>' +
      TEXT(128, 113, 'Brett 2 m, waagerecht', 'middle') +
      pfeil(208, 149, 208, 129, '', 0, 0) +
      `<rect class="mt" x="186" y="82" width="${(7 + String(W[0] || '?').length * 5.6).toFixed(1)}" height="17" rx="8.500"/><text class="mz" x="${(186 + (7 + String(W[0] || '?').length * 5.6) / 2).toFixed(1)}" y="94.300">${W[0] || '?'}</text>` +
      '<path class="h" d="M200 99 207 134"/>',
  };
  const skizze = (id, W = []) =>
    BILD[id]
      ? `<svg class="gg-assi-sk" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 160" role="img" aria-label="Skizze: so wird gemessen">${BILD[id](W.map(v => (v ? String(v).replace(/[<>&"]/g, '') : '')))}</svg>`
      : '';
  // the colours of the sketches, for the page and for the sheet (the panel's stylesheet has the same with the page's own tokens)
  const FARBEN =
    '.gg-assi-sk .w{fill:#ecebe4;stroke:#55534a;stroke-width:1.3}.gg-assi-sk .d{fill:#a39c8d;stroke:#55534a;stroke-width:1.1}.gg-assi-sk .t{fill:#d9c3a5;stroke:#55534a;stroke-width:1.1}.gg-assi-sk .tk{fill:#55534a}.gg-assi-sk .r{fill:#8b9599;stroke:#55534a;stroke-width:1}.gg-assi-sk .gl{fill:#d5e6ea;stroke:#55534a;stroke-width:1}.gg-assi-sk .b{fill:none;stroke:#55534a;stroke-width:1.5}.gg-assi-sk .b2{fill:#d8dcca}.gg-assi-sk .z{fill:#e9c46a;stroke:#55534a;stroke-width:1}.gg-assi-sk .zb{fill:#fff;stroke:#55534a;stroke-width:.9}.gg-assi-sk .s{fill:none;stroke:#55534a;stroke-width:1;stroke-dasharray:3 2.5}.gg-assi-sk .g{fill:#55534a}.gg-assi-sk .h{fill:none;stroke:#77746a;stroke-width:.9}.gg-assi-sk .hp{fill:#77746a}.gg-assi-sk .m{fill:none;stroke:#b3541e;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}.gg-assi-sk .mt{fill:#b3541e}.gg-assi-sk .mz{fill:#fff;font:600 10.5px system-ui,sans-serif;text-anchor:middle}.gg-assi-sk .k{fill:#55534a;font:500 9.5px system-ui,sans-serif}';
  // ---------------------------------------------------------------- the sheet to take along ----------------------------------------------------------------
  // L: [{ ort: 'Bungalow, Südgiebel', fuer: ['Wintergarten'], masse: the open ones of liste() }] → a page to print (A4)
  function zettel(L, o = {}) {
    const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]),
      n = L.reduce((s, q) => s + q.masse.length, 0);
    let h = `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Messzettel</title><style>@page{size:A4;margin:14mm}*{box-sizing:border-box}body{margin:0 auto;max-width:182mm;padding:6mm 0;font:11pt/1.4 "IBM Plex Sans",system-ui,"Segoe UI",sans-serif;color:#1d1d1a}h1{font-size:22pt;line-height:1.1;margin:0 0 2mm}h2{font-size:13pt;margin:7mm 0 2mm;padding-top:3mm;border-top:1.5pt solid #1d1d1a}p{margin:0 0 2mm}.mass{display:grid;grid-template-columns:66mm 1fr;gap:6mm;align-items:center;padding:3mm 0;border-bottom:.5pt solid #bbb;break-inside:avoid}.mass svg{width:66mm;height:44mm;border:.5pt solid #ccc;border-radius:2mm}.mass h3{font-size:12.5pt;margin:0 0 1mm}.feld{display:flex;align-items:baseline;gap:2mm;margin-top:2.5mm;font-weight:600}.feld i{flex:none;width:32mm;height:8mm;border-bottom:1.2pt solid #1d1d1a}.feld small{font-weight:400;color:#555}.kopf{break-after:avoid}.fuss{margin-top:6mm;font-size:9.5pt;color:#555}button{margin:0 0 5mm;padding:2.5mm 5mm;font:inherit;border:1px solid #1d1d1a;border-radius:2mm;background:#1d1d1a;color:#fff;cursor:pointer}button.zu{display:none;margin-right:3mm;background:#fff;color:#1d1d1a}@media screen and (max-width:700px){body{max-width:none;padding:18px 16px 32px;font-size:15px}h1{font-size:25px}h2{font-size:18px}.mass{grid-template-columns:1fr;gap:10px}.mass svg{width:100%;max-width:280px;height:auto;aspect-ratio:3/2}.mass h3{font-size:16px}button,button.zu{display:inline-block;min-height:48px;padding:0 16px;border-radius:12px}}@media print{button,button.zu{display:none}body{padding:0}}${FARBEN}</style></head><body><button class="zu" onclick="close()">Zurück</button><button onclick="print()">Drucken oder als PDF sichern</button>`;
    h += `<h1>Messzettel</h1><p>${n === 1 ? 'Ein Maß fehlt' : n + ' Maße fehlen'} noch. Mitnehmen: Maßband 5 m, Wasserwaage, Schnur mit Gewicht, ein gerades Brett, Bleistift. Zu zweit geht es leichter.${o.datum ? ' Stand ' + esc(o.datum) + '.' : ''}</p>`;
    for (const q of L) {
      h += `<h2 class="kopf">${esc(q.ort)}${q.fuer.length ? ` <small style="font-weight:400">für ${esc(q.fuer.join(', '))}</small>` : ''}</h2>`;
      for (const M of q.masse)
        h +=
          `<div class="mass">${skizze(M.id)}<div><h3>${esc(M.titel)}</h3><p>${esc(M.wie)}</p>` +
          M.felder
            .map(
              f =>
                `<div class="feld">${esc(f.name)} <i></i> ${esc(f.einheit)}${f.modell ? ` <small>im Plan: ${esc(zeig(f.modell, f))}</small>` : ''}</div>`
            )
            .join('') +
          '</div></div>';
    }
    return (
      h +
      '<p class="fuss">Zu Hause eintragen: das geplante Ding anklicken, dann „Maße prüfen“. Der Bau passt sich an. Vor dem Sägen misst man immer ein zweites Mal.</p></body></html>'
    );
  }
  return {
    lade,
    setze,
    get stand() {
      return ST;
    },
    modell,
    wand,
    liste,
    lies,
    zeig,
    stimmt,
    kern,
    geaendert,
    urteil,
    skizze,
    zettel,
    FARBEN,
  };
})();
if (typeof window !== 'undefined') window.GBASSIMASS = GBASSIMASS;
