// ===================== entwurf 21: what is said about a garden, and where that lies (ENTORTE, pure) =====================
// The window „Vorschläge für dein Grundstück“ has the plan and beside it a sentence for everything in it. This ties the two together: from a sentence to its place, from a place to its
// sentence (30.12.2026: one read „Küchengarten“ on the right and had to look for it on the left).
//   ENTORTE.formen(D, i)     the outlines of entry i of D.text.warum: [{ P: [[x, y] …], loecher? } | { L: [[x, y] …], b } | { x, y, r }], none where it has no place (what to ask before one builds)
//   ENTORTE.bei(D, x, y)     what lies there: { t: its name, i: its entry (-1: nothing is said about it), F: its outlines, id: the same for the same thing } or null
//   ENTORTE.haeuser(L)       the buildings of today, one of several parts once: [{ id, name, foot: [outlines], m2, ort: where its name belongs }], the largest first
//   ENTORTE.id(D, i)         the thing entry i is about, as bei() calls it
//   ENTORTE.lage(bd, w, h)   how the plot lies best in a picture of w × h: degrees it is turned, to the left (0: north is up)
//   ENTORTE.hoehe(bd, w, h)  … and how high a picture of this width has to be for it, h at most (a phone: what is not needed belongs to the list below it)
import { GBFORM } from '../gbau/gb_form.js';
import { ENTWORTE } from './entwurf_worte.js';
export const ENTORTE = (() => {
  const { drin, inhalt, mitte } = GBFORM,
    T = ENTWORTE.T,
    rund = P => (P.some(p => !p[2]) ? GBFORM.kurve(P, true, 0.35) : P),
    HECKE = { wild: 'Wildhecke', beeren: 'Beerenhecke', schnitt: 'Schnitthecke', buchs: 'Niedrige Hecke', wolke: 'Wolkenhecke' }, // prettier-ignore
    // („Weg: Abendbank“ is made of two words)
    sag = n => (/^Weg: /.test(n) ? T('Weg: {name}', { name: T(n.slice(5)) }) : T(n)),
    bis = (L, x, y) => {
      let d = 1e9;
      for (let i = 1; i < L.length; i++) {
        const [a, b] = [L[i - 1], L[i]],
          [ux, uy] = [b[0] - a[0], b[1] - a[1]],
          t = Math.max(0, Math.min(1, ((x - a[0]) * ux + (y - a[1]) * uy) / (ux * ux + uy * uy || 1)));
        d = Math.min(d, Math.hypot(a[0] + t * ux - x, a[1] + t * uy - y));
      }
      return d;
    };
  // the outline of an area, as the plan draws it (entwurf_bild.js)
  function form(f) {
    if (f.ecke && f.ort) return { x: f.ort[0], y: f.ort[1], r: f.r + 0.35 };
    if (f.P) return { P: rund(f.P), ...(f.loecher && f.loecher.length ? { loecher: f.loecher.map(rund) } : null) };
    const L = f.dicht || f.linie;
    return L && L.length > 1 ? { L, b: f.b || 1 } : null;
  }
  const formenVon = F => F.map(form).filter(Boolean);
  const gehoert = (h, v) => !!v.haus && h.id.startsWith('haus-' + v.haus + '|');
  // what stands in a small garden to the centimetre (entwurf_vorn.js)
  const sachen = D => ((D.klein || {}).sachen || []).filter(q => q.P);
  function formen(D, i) {
    const v = ((D.text || {}).von || [])[i];
    if (!v) return [];
    // (a building of today that has moved for this garden)
    if (v.haus) return haeuser(D.L).filter(h => gehoert(h, v)).flatMap(h => h.foot.map(P => ({ P }))); // prettier-ignore
    if (v.zone) return formenVon(D.flaechen.filter(f => f.zone === v.zone && f.basis));
    if (v.name) return formenVon(D.flaechen.filter(f => f.name === v.name && !f.zone));
    if (v.wozu) return (D.baeume || []).filter(b => b.wozu === v.wozu).map(b => ({ x: b.x, y: b.y, r: b.r }));
    if (v.quer) return (D.hecken || []).filter(h => h.quer).map(h => ({ L: h.dicht || h.L, b: h.b }));
    if (v.ranken) return (D.ranken || []).map(q => ({ x: q.x, y: q.y, r: 0.8 }));
    if (v.sache)
      return sachen(D)
        .filter(q => q.name === v.sache)
        .map(q => ({ P: q.P }));
    if (v.bank) return (D.moebel || []).filter(m => m.was === 'abendbank').map(m => ({ x: m.x, y: m.y, r: 1.3 }));
    if (v.zaun) return (D.zaun || []).filter(L => L.length > 1).map(L => ({ L, b: 0.4 }));
    if (v.durch) return D.durch.filter(q => q.typ === v.durch && q.p).map(q => ({ x: q.p[0], y: q.p[1], r: Math.max(0.9, q.b / 2 + 0.3) })); // prettier-ignore
    return [];
  }
  function id(D, i) {
    const v = ((D.text || {}).von || [])[i] || {};
    if (v.haus) return (haeuser(D.L).find(h => gehoert(h, v)) || { id: '' }).id;
    return v.zone
      ? 'fl-z' + v.zone
      : v.name
        ? 'fl-' + v.name
        : v.wozu
          ? 'baum-' + v.wozu
          : v.sache
            ? 'sache-' + v.sache
            : v.quer
              ? 'hecke-quer'
              : 'w' + i;
  }
  const HAUS = new WeakMap();
  function haeuser(L) {
    if (HAUS.has(L)) return HAUS.get(L);
    const G = new Map();
    (L.site.buildings || []).forEach((b, i) => {
      const id = 'haus-' + (b.key ? b.key + '|' + (b.name || '') : i),
        q = G.get(id) || { id, name: b.name || 'Haus', foot: [] };
      q.foot.push(b.foot);
      G.set(id, q);
    });
    const A = [...G.values()].map(q => {
      const F = q.foot.map(P => ({ P, m2: inhalt(P), m: mitte(P) })).sort((a, b) => b.m2 - a.m2),
        m2 = F.reduce((s, f) => s + f.m2, 0),
        s = [0, 1].map(k => F.reduce((z, f) => z + f.m[k] * f.m2, 0) / (m2 || 1));
      // (in the middle of all its parts, unless that is beside them or at an edge; the largest part first)
      return { ...q, m2, foot: F.map(f => f.P), ort: F.some(f => GBFORM.abstand(f.P, s[0], s[1]) > 1) ? s : F[0].m }; // prettier-ignore
    });
    A.sort((a, b) => b.m2 - a.m2);
    HAUS.set(L, A);
    return A;
  }
  // from above: a house, a young tree, a hedge, the ground, a bed, a tree of today
  function bei(D, x, y) {
    const { L } = D,
      von = (D.text || {}).von || [],
      suche = f => von.findIndex(v => v && f(v)),
      H = haeuser(L).find(h => h.foot.some(P => drin(P, x, y)));
    if (H) return { t: T(H.name), i: suche(v => gehoert(H, v)), id: H.id, F: H.foot.map(P => ({ P })) };
    const b = (D.baeume || []).find(q => Math.hypot(q.x - x, q.y - y) < Math.min(1.2, q.r * 0.6));
    if (b) {
      const i = suche(v => v.wozu === b.wozu);
      return { t: T(b.name), i, id: 'baum-' + b.wozu, F: i < 0 ? [{ x: b.x, y: b.y, r: b.r }] : formen(D, i) };
    }
    const [u, v] = L.R.lok(x, y),
      k = L.R.zelle(u, v);
    if (k < 0 || !L.innen[k]) return null;
    const g = sachen(D).find(q => drin(q.P, x, y));
    if (g) return { t: T(g.name), i: suche(q => q.sache === g.name), id: 'sache-' + g.name, F: sachen(D).filter(q => q.name === g.name).map(q => ({ P: q.P })) }; // prettier-ignore
    const h = (D.hecken || []).find(q => bis(q.dicht || q.L, x, y) < q.b / 2 + 0.1);
    if (h) {
      const i = h.quer ? suche(q => q.quer) : -1;
      return { t: T(h.kissen ? 'Eibenkissen' : HECKE[h.art] || 'Hecke'), i, id: 'hecke-' + (h.quer ? 'quer' : D.hecken.indexOf(h)), F: i < 0 ? [{ L: h.dicht || h.L, b: h.b }] : formen(D, i) }; // prettier-ignore
    }
    const f = D.art && D.art[k] ? D.flaechen[D.art[k] - 1] : null;
    if (f) {
      const i = suche(q => (f.zone ? q.zone === f.zone : q.name === f.name)),
        z = f.zone && D.ausbau && D.ausbau.zonen[f.zone - 1];
      return { t: sag(f.basis && z ? z.name : f.name), i, id: 'fl-' + (f.basis ? 'z' + f.zone : f.zone ? f.nr : f.name), F: f.zone && !f.basis ? formenVon([f]) : i < 0 ? formenVon([f]) : formen(D, i) }; // prettier-ignore
    }
    const j = (D.beete || []).findIndex(q => q.P && q.name && drin(q.P, x, y));
    if (j >= 0) return { t: T(D.beete[j].name), i: -1, id: 'beet-' + j, F: [{ P: rund(D.beete[j].P) }] };
    const s = (L.site.trees || []).find(q => Math.hypot(q[0] - x, q[1] - y) < q[2]);
    return s ? { t: T('Baum von heute'), i: -1, id: 'alt-' + s[0] + s[1], F: [{ x: s[0], y: s[1], r: s[2] }] } : null;
  }
  // A long narrow plot in a broad window: upright it is as high as the window and a strip in it, lying on its side it is almost twice as large. North stays up unless turning makes the
  // garden a good deal larger; one that lies has north on its left, as on the cards of the library (entwurf_bild.js)
  const masse = (bd, g, rand) => {
    const [c, s] = [Math.cos((g * Math.PI) / 180), Math.sin((g * Math.PI) / 180)],
      K = GBFORM.kasten(bd.map(p => [p[0] * c - p[1] * s, p[0] * s + p[1] * c]));
    return [K[1] - K[0] + 2 * rand, K[3] - K[2] + 2 * rand];
  };
  function lage(bd, w, h, rand = 3) {
    const gross = g => (([a, b]) => Math.min(w / a, h / b))(masse(bd, g, rand));
    let eng = [1e9, 0];
    bd.forEach((p, i) => {
      const q = bd[(i + 1) % bd.length],
        g = (-Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI,
        [a, b] = masse(bd, g, rand);
      if (a * b < eng[0] - 0.5) eng = [a * b, g];
    });
    const n = g => ((((g + 180) % 360) + 360) % 360) - 180,
      // (of the four ways the narrowest box can lie: standing with north as far up as it goes, lying with north on the left)
      W = [0, 90, 180, 270].map(k => n(eng[1] + k)),
      steht = W.filter(g => Math.abs(g) <= 45.01).sort((a, b) => Math.abs(a) - Math.abs(b))[0] ?? 0,
      liegt = W.sort((a, b) => Math.abs(a - 90) - Math.abs(b - 90))[0],
      best = [steht, liegt].reduce((a, b) => (gross(b) > gross(a) * 1.02 ? b : a));
    return gross(best) > 1.15 * gross(0) ? Math.round(best * 10) / 10 : 0;
  }
  function hoehe(bd, w, h, rand = 3) {
    const [a, b] = masse(bd, lage(bd, w, h, rand), rand);
    return Math.min(h, (w / a) * b);
  }
  return { formen, bei, id, haeuser, lage, hoehe };
})();
