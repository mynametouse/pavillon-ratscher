// ===================== entwurf 11: a design as the things of the 3D garden (ENTDINGE, pure) =====================
// The design says where; the garden planner has had the things for a long time: free areas, ways, hedges (gbau/gb_flaeche.js, gb_weg.js, gb_linie.js), huts, loose things, plants, corners.
//   ENTDINGE.idee(D, q)   → { name, text, items: [{ typ, x, y, az, o, st }], pflanzen: [{ id, x, y, st }], eben: [{ P }], ecken: [{ id, x, y, az, g }] }, as gbau/gb_ideen.js makes an idea
//     q: { kat(typ) → the catalogue's entry or null, szene(id, { x, y, az, g }) → { items, pflanzen } } so that nothing is set that the page does not know
import { GBFORM } from '../gbau/gb_form.js';
export const ENTDINGE = (() => {
  const r2 = v => Math.round(v * 100) / 100,
    PFLANZUNG = { stauden: 'stauden', graeser: 'graeser', praerie: 'praerie', rosen: 'rosen', lavendel: 'kraeuter', bauern: 'bauern', falter: 'falter', schatten: 'schatten', wild: 'waldboden' }, // prettier-ignore
    BELAG = { platten: 'platten', kies: 'kies', splitt: 'splitt', holz: 'holz', mulch: 'splitt' };
  function idee(D, q = {}) {
    const items = [],
      pflanzen = [],
      eben = [],
      ecken = [],
      da = t => !q.kat || !!q.kat(t),
      eckig = D.form === 'gerade' || D.form === 'achse' || D.form === 'diagonal',
      lege = (typ, P, o, st, zu = true, b) => {
        if (!P || P.length < (zu ? 3 : 2) || !da(typ)) return null;
        const t = GBFORM.legen(P, { zu, b, az: 90 });
        if (!t) return null;
        const it = { typ, x: t.x, y: t.y, az: t.az, o: { ...o, ...t.o }, st };
        items.push(it);
        return it;
      },
      stelle = (typ, x, y, az, o, st) => da(typ) && items.push({ typ, x: r2(x), y: r2(y), az: Math.round(az) % 360, o, st }),
      moebel = (d, x, y, az, w, dd, st, h = 0.9) => items.push({ typ: 'ding', x: r2(x), y: r2(y), az: Math.round(az) % 360, o: { w, d: dd, h, moebel: [{ d, x: 0, y: 0, az: 90 }] }, st }); // prettier-ignore
    for (const f of D.flaechen) {
      if (f.bestand || !f.P) continue;
      const st = 'ent-' + f.id.replace(/\W/g, '-');
      if (f.ecke) {
        ecken.push({ id: f.ecke, x: f.ort[0], y: f.ort[1], az: f.az || 0, g: f.g || 0, r: f.r });
        continue;
      }
      if (f.art === 'rasen') lege('rasen-frei', f.P, { gras: D.W.natur || f.frei ? 'kraeuter' : 'kurz', rand: eckig ? 'stahl' : 'weich' }, st);
      else if (f.art === 'wiese' || f.art === 'obst' || f.art === 'hain') lege('wiese-frei', f.P, { wiese: f.art === 'obst' ? 'margerite' : f.art === 'hain' ? 'hoch' : 'bunt' }, st); // prettier-ignore
      else if (f.art === 'terrasse' || f.art === 'platz' || f.art === 'hof' || f.art === 'stell') {
        lege('platz-frei', f.P, { belag: BELAG[f.belag] || 'splitt', rand: eckig ? 'stahl' : 'weich' }, st);
        eben.push({ P: f.P.map(p => [p[0], p[1]]), st });
      } else if (f.art === 'spiel') lege('rasen-frei', f.P, { gras: 'kurz', rand: 'holz' }, st);
      else if (f.art === 'kueche') {
        lege('platz-frei', f.P, { belag: 'splitt', rand: 'holz' }, st);
        eben.push({ P: f.P.map(p => [p[0], p[1]]), st });
      } else if (f.art === 'wasser') lege('teich-frei', f.P, { ufer: eckig ? 'kies' : 'natur' }, st);
      else if (f.art === 'beet') lege('beet-frei', f.P, { pflanzung: 'rosen', rand: 'weich' }, st);
    }
    for (const f of D.flaechen.filter(x => x.art === 'weg')) if (f.linie && f.m2 > 0.4) lege('weg-frei', f.linie, { belag: f.belag === 'gras' ? 'gras' : { platten: 'platten', kies: 'kies', splitt: 'splitt', mulch: 'mulch' }[f.belag] || 'kies', rand: eckig ? 'stahl' : 'weich' }, 'ent-weg', false, f.b); // prettier-ignore
    for (const b of D.beete || []) lege('beet-frei', b.P, { pflanzung: PFLANZUNG[b.pflanzung] || 'stauden', rand: 'weich' }, b.art === 'gehoelz' ? 'ent-gehoelz' : 'ent-beet'); // prettier-ignore
    // beds of the kitchen garden in a frame of planks: knee-high ones, or at the height of a table where somebody wants it easy
    for (const r of D.beetreihen || []) {
      const m = GBFORM.mitte(r.P);
      stelle('hochbeet', m[0], m[1], D.L.typ.az + (r.d > r.w ? 0 : 90), { w: r2(Math.min(4, Math.max(r.w, r.d))), d: r2(Math.min(1.4, Math.min(r.w, r.d))), h: D.W.hochbeet ? 0.75 : 0.4 }, 'ent-kueche'); // prettier-ignore
    }
    for (const h of D.hecken || []) {
      if (h.art === 'beeren') {
        // a row of berries instead of a hedge
        const B = ['johannisbeere-rot', 'himbeere-herbst', 'stachelbeere', 'aronia', 'johannisbeere-schwarz', 'jostabeere'];
        let s = 0.8,
          n = 0;
        const L = h.dicht || h.L;
        for (let i = 1; i < L.length; i++) {
          const a = L[i - 1],
            b = L[i],
            l = Math.hypot(b[0] - a[0], b[1] - a[1]);
          while (s < l) {
            pflanzen.push({ id: B[n % B.length], x: r2(a[0] + ((b[0] - a[0]) * s) / l), y: r2(a[1] + ((b[1] - a[1]) * s) / l), st: 'ent-hecke' }); // prettier-ignore
            n++;
            s += 1.5;
          }
          s -= l;
        }
      } else lege('hecke-frei', h.L, { hecke: h.art, h: h.h }, 'ent-hecke', false, h.b);
    }
    // a dog wants a fence all round: just inside the border, open where the gate is
    if (D.W.hund) for (const Z of D.zaun || []) lege('zaun-frei', Z.map(p => [p[0], p[1], 1]), { h: 1.2 }, 'ent-zaun', false);
    for (const b of D.baeume || []) pflanzen.push({ id: b.id, x: b.x, y: b.y, st: 'ent-' + b.wozu });
    for (const s of D.straeucher || []) pflanzen.push({ id: s.id, x: s.x, y: s.y, st: 'ent-strauch' });
    const HAUS = { geraeteschuppen: 'schuppen', gartenlaube: 'laube', saunahaus: 'sauna', gewaechshaus: 'gewaechshaus', 'gartenhaus-pult': 'pulthaus' }; // prettier-ignore
    for (const b of D.bauten || []) {
      if (b.typ === 'kompost') stelle('kompost', b.x, b.y, b.az, { w: 1, d: 0.9 }, 'ent-hof');
      else stelle(HAUS[b.typ] || b.typ, b.x, b.y, b.az, { w: r2(b.w), d: r2(b.d) }, 'ent-bau');
    }
    // furniture: only what one cannot do without – the corners bring the rest
    const M = D.moebel || [],
      eins = w => M.find(m => m.was === w);
    const tisch = eins('tisch');
    if (tisch) moebel('gartengarnitur', tisch.x, tisch.y, tisch.az, 1.8, 0.8, 'ent-terrasse');
    for (const m of M.filter(x => x.was === 'liege').slice(0, 2)) moebel('sonnenliege', m.x, m.y, m.az + 90, 1.9, 0.7, 'ent-terrasse', 0.8);
    const bank = eins('bank'),
      rund = eins('tischrund');
    if (bank) moebel('sz-gartenbank', bank.x, bank.y, bank.az, 1.6, 0.6, 'ent-ziel');
    if (rund) moebel('tisch-rund', rund.x, rund.y, 0, 0.8, 0.8, 'ent-ziel', 0.75);
    const glut = eins('feuerschale');
    if (glut) moebel('feuerschale', glut.x, glut.y, 0, 0.8, 0.8, 'ent-ziel', 0.5);
    const feuer = eins('feuerstelle');
    if (feuer) stelle('feuerstelle', feuer.x, feuer.y, 0, { w: 2.6, d: 2.6 }, 'ent-feuer');
    const sand = eins('sandkasten'),
      schaukel = eins('schaukel');
    if (sand) stelle('sandkasten', sand.x, sand.y, sand.az, { w: Math.max(1.4, r2(sand.w)), d: Math.max(1.4, r2(sand.d)) }, 'ent-spiel'); // prettier-ignore
    if (schaukel) stelle('schaukel', schaukel.x, schaukel.y, schaukel.az, { w: 2.4, d: 1.8 }, 'ent-spiel');
    if (q.szene)
      for (const e of ecken) {
        const S = q.szene(e.id, e);
        if (!S) continue;
        for (const it of S.items || []) items.push({ ...it, st: 'ent-ecke-' + e.id });
        for (const p of S.pflanzen || []) pflanzen.push({ ...p, st: 'ent-ecke-' + e.id });
      }
    const t = D.text || {};
    return { name: t.name || D.K.name, text: t.idee || D.K.idee, items, pflanzen, eben, ecken };
  }
  return { idee };
})();
