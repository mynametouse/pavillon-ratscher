// ===================== planer: what is planned, as shapes for the garden's card (RISSPLAN, pure) =====================
// The card of a garden on the shelf („Meine Gärten“) is drawn by a small page that knows nothing of the library's things. So the 3D garden leaves word in the garden's own
// room (riss_merken.js): flat outlines and crowns in metres, numbers only. They travel with the packet (paket.entwurf.lager['riss-v1'], raum.js), ablage_riss.js draws them.
//   RISSPLAN.formen({ items, pflanzen }, { bau(it), pflanze(q) })   → [['beet', x, y, x, y, …] …, ['baum', x, y, d] …]     (the kinds: RISS.ARTEN)
//        bau: { foot: { hx, hy, ver }, facts } of a thing as GBAU.built gives it, or null      pflanze: { art: 'baum' | 'strauch' | 'staude', d } or null
//   RISSPLAN.text(formen)                                               → '{"v":1,"L":[…]}' as it is stored
//   RISSPLAN.ausPlan(lager)                                             → formen straight from the plan (gbau-v1, gplan-v1), for a garden nobody has opened in 3D here: a link has no
//                                                                         room for the drawing (teilen_schlank.js), but who gets it wants to see what was planned before he opens it
import { GBFORM } from '../../gbau/gb_form.js';
export const RISSPLAN = (() => {
  const VIEL = 14000, // letters: the browser's small store is shared by all gardens
    r1 = v => Math.round(v * 10) / 10 || 0;
  const FREI = {
      beet: 'beet',
      rasen: 'rasen',
      wiese: 'wiese',
      huegel: 'huegel',
      teich: 'wasser',
      weg: 'weg',
      platz: 'terrasse',
      hecke: 'hecke',
      zaun: 'zaun',
      mauer: 'mauer',
    },
    GERADE = [
      [/^(teich|wasserlauf|staustufe|quellstein|badezuber)/, 'wasser'],
      [/^(wiese|ufer-wild)/, 'wiese'],
      [/^rasen/, 'rasen'],
      [/^(gemuese|stauden|hochbeet|fruehbeet|ufer-(steingarten|kraeuter))/, 'beet'],
      [/^(kies|platten|holzsteg|trittsteine|mulchweg)/, 'weg'],
      [/hecke$/, 'hecke'],
    ];
  // points closer together than the picture can show, or on a straight line, say nothing
  function duenn(P) {
    const Q = [];
    P.forEach((p, i) => {
      const a = Q[Q.length - 1],
        b = P[(i + 1) % P.length];
      if (a && Math.hypot(p[0] - a[0], p[1] - a[1]) < 0.25) return;
      if (a && Math.abs((p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0])) < 0.04 * Math.hypot(b[0] - a[0], b[1] - a[1])) return; // prettier-ignore
      Q.push(p);
    });
    return Q.length > 2 ? Q : P;
  }
  function ding(it, bau) {
    const o = it.o || {};
    if (o.f) {
      const art = FREI[String(it.typ).replace(/-frei$/, '')] || (it.typ === 'boden-eben' ? 'rasen' : it.typ === 'boden-mulde' ? 'huegel' : it.typ === 'boden-stufen' && !o.fuer ? 'weg' : ''); // prettier-ignore
      return art && [art, duenn(GBFORM.welt(it, GBFORM.umriss(o.f, { q: 0.5 })))];
    }
    const B = bau(it);
    if (!B || !B.foot) return null;
    const { hx, hy, ver = 0 } = B.foot,
      F = B.facts || {},
      wie = GERADE.find(([re]) => re.test(it.typ)),
      art = wie ? wie[1] : F.linie ? 'zaun' : F.flaeche ? 'weg' : F.terrasse ? 'terrasse' : F.klein ? 'ding' : F.geschlossen ? 'haus' : 'laube'; // prettier-ignore
    return [art, GBFORM.welt(it, [[-hx, -hy], [hx, -hy], [hx, hy + ver], [-hx, hy + ver]])]; // prettier-ignore
  }
  function formen({ items = [], pflanzen = [] }, { bau, pflanze }) {
    const L = [];
    for (const it of items) {
      const q = ding(it, bau);
      if (q && q[1].length > 2) L.push([q[0], ...q[1].flatMap(p => [r1(p[0]), r1(p[1])])]);
    }
    const K = pflanzen.map(q => [q, pflanze(q)]).filter(([, a]) => a).map(([q, a]) => [a.art, r1(q.x), r1(q.y), r1(a.d)]); // prettier-ignore
    // (too much for a card: the smallest flowers are the first nobody would see)
    K.sort((a, b) => b[3] - a[3]);
    let n = JSON.stringify(L).length;
    const M = L.concat(K.filter(k => (n += JSON.stringify(k).length + 1) < VIEL));
    return M.filter(q => q.every((v, i) => (i ? Number.isFinite(v) : v)));
  }
  const text = L => JSON.stringify({ v: 1, L });

  // ---------------- straight from the plan ----------------
  // The small page does not know the library. A free shape is its own outline, a thing says how wide and deep it is, and its name tells the rest: a house, an open roof, a fence – or
  // something small. It may come from a stranger: only plain numbers, no shape larger than the garden mode itself would take (GBFORM.ok)
  const HAUS = /haus$|haus-|^laube|kubus|schuppen|sauna|orangerie|^anbau-(raum|wintergarten)|wagen$|jurte/,
    DACH = /^(pergola|sitzpavillon|anbau-|holzlager|werkschuppen)/,
    ZAUN = /(zaun|matte|draht|sichtschutz|tor|mauer)$/,
    BAUM = /apfel|birne|zwetsche|reneklode|mirabelle|kirsche|pfirsich|nektarine|aprikose|pflaume|quitte|mispel|speierling|maulbeere|elsbeere|nuss|kastanie|erle|linde|eiche|buche$|bergahorn|kugelahorn|esche|salweide|waldkiefer|laerche|birke|amber|eibe|magnolie|trompeten|stechpalme/; // prettier-ignore
  const mass = (v, sonst) => (Number.isFinite(v) && v > 0 && v < 80 ? v : sonst),
    ort = q => q && typeof q === 'object' && Math.abs(q.x) < 5000 && Math.abs(q.y) < 5000;
  function roh(it) {
    const w = mass(it.o.w, 1.2),
      d = mass(it.o.d, 0.8),
      haus = HAUS.test(it.typ);
    return {
      foot: { hx: w / 2, hy: d / 2 },
      facts: {
        linie: ZAUN.test(it.typ),
        terrasse: it.typ === 'holzdeck',
        geschlossen: haus,
        klein: !haus && !DACH.test(it.typ),
      },
    };
  }
  function ausPlan(lager) {
    const lies = n => {
      try {
        const L = JSON.parse(lager[n]).items;
        return Array.isArray(L) ? L.filter(ort).slice(0, 2000) : [];
      } catch (e) {
        return [];
      }
    };
    const items = lies('gbau-v1')
      .filter(it => typeof it.typ === 'string' && it.typ !== 'leitung')
      .map(it => {
        const { f, ...o } = it.o && typeof it.o === 'object' ? it.o : {},
          g = f && GBFORM.ok(f, f.zu ? 'flaeche' : 'linie');
        return { typ: it.typ, x: it.x, y: it.y, az: Number.isFinite(it.az) ? it.az : 0, o: g ? { f: g } : o };
      });
    return formen(
      { items, pflanzen: lies('gplan-v1') },
      { bau: roh, pflanze: q => (BAUM.test(q.id) ? { art: 'baum', d: 5 } : { art: 'staude', d: 1 }) }
    );
  }

  return { formen, text, ausPlan };
})();
