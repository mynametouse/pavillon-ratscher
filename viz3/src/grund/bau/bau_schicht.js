// ===================== bau3d: from bags of triangles to three (BAUSCHICHT) =====================
// BAUSCHICHT.neu({ haus, linie, boden, baum }) → a builder with these makers (bau.js: all of them, bau_fest.js: houses and lines):
//   const S = BAU.stoffe({ THREE, basis: '../', nachher(material, name) })      the materials (bau_stoff.js); S.zeit({ tag, nacht }): season and evening
//   const B = BAU.baue(paket, { THREE, S, hoehe, fein, teil, nur, bett, oeffnungen })
//     hoehe(x, y)   height of the ground (m above the origin); without: GRUND.hoehe(paket)        vorher(x, y)   … before anybody dug: a wall keeps its crown
//     fein          true: what stands on the property in full, the surroundings simply; false: everything simply
//     teil          'bestand' | 'umgebung': only this half      nur: ['haus', 'mauer', …]: only these kinds
//     bett          false: somebody else draws the ground, without a bed for the brook – the water lies on top
//     oeffnungen    [[x, y, width] …]: places a fence, a hedge, a wall leaves open besides those where a way crosses it (the gate the visitor comes in by)
//     wege          [{ linie, breite, weiter }]: ways of the draft, which open the lines of the property as well (grund/welt/durchgang.js); neu(id, thing) asks again
//     beete         [outline …]: beds of the draft, for the open leaf of a gate
//     linien        Map(id → thing): hedges, fences, walls of the property as they stand now, if that is not what the packet says: which of them gets the gate (bau_linie_tor.js)
//   → { gruppe, dinge: Map(id → Object3D), umgebung: Object3D | null, neu(id, thing | null): one thing again after a change, stuecke(line thing) → [line …], tore(line thing) → [gate …], weg() }
//   userData of a thing: { id, typ, … }; of a house also { fuss: the height its own heights count from, tueren: [{ x, y, z, az: heading outwards, breite, art }], geschaetzt }
//   … and lichter: where light falls out in the evening (bau_haus.js); the surroundings have the lichter of all their houses
// The property stands in three's axes as everywhere in the planner: x east, y up, z south – a point (x, y, z) of the packet is (x, z, −y).
import { GRUND } from '../grund_schema.js';
import { BAULOOK } from './bau_look.js';
import { BAUNETZ } from './bau_netz.js';
import { BAUSTOFF } from './bau_stoff.js';
export const BAUSCHICHT = (() => {
  // which maker is for which kind
  const FACH = { haus: 'haus', hecke: 'linie', zaun: 'linie', mauer: 'linie', weg: 'boden', wasser: 'boden', flaeche: 'boden', baum: 'baum', strauch: 'baum' }; // prettier-ignore

  // ---------------- from a bag to three ----------------
  function geometrie(THREE, t) {
    const n = t.pos.length / 3,
      pos = new Float32Array(n * 3),
      nor = new Float32Array(n * 3);
    for (let i = 0; i < n * 3; i += 3) {
      pos[i] = t.pos[i];
      pos[i + 1] = t.pos[i + 2];
      pos[i + 2] = -t.pos[i + 1];
      nor[i] = t.nor[i];
      nor[i + 1] = t.nor[i + 2];
      nor[i + 2] = -t.nor[i + 1];
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(t.uv), 2));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(t.col), 3));
    for (const k in t.mehr || {})
      g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(t.mehr[k].w), t.mehr[k].n));
    g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(t.idx) : new Uint16Array(t.idx), 1));
    return g;
  }
  function gruppeAus(THREE, S, N, name) {
    const G = new THREE.Group();
    G.name = name;
    for (const [s, t] of N.teile) {
      if (!t.idx.length) continue;
      const m = new THREE.Mesh(geometrie(THREE, t), S.stoff(s)),
        E = S.eintrag(s) || {};
      m.name = `${name}/${s}`;
      m.castShadow = E.schatten !== false;
      m.receiveShadow = true;
      if (E.zuletzt) m.renderOrder = E.zuletzt;
      m.matrixAutoUpdate = false;
      G.add(m);
    }
    return G;
  }
  const leer = G =>
    G.traverse(o => {
      if (o.isMesh && !o.userData.geteilt) o.geometry.dispose();
    });

  function neu(MACHER) {
    const stoffe = o => BAUSTOFF.neu(o, Object.values(MACHER).map(m => m.STOFFE || {})); // prettier-ignore
    // the bag of one thing (null: a plant, or nobody makes it)
    const netz = (d, H) => {
      const m = MACHER[FACH[d.typ]];
      return m && m.netz ? m.netz(d, H) : null;
    };
    function baue(paket0, o) {
      const { THREE } = o,
        paket = MACHER.boden ? MACHER.boden.ganz(paket0) : paket0,
        S = o.S || (o.stoff ? { stoff: o.stoff, eintrag: () => null, beiZeit() {} } : stoffe(o)),
        hoehe = o.hoehe || GRUND.hoehe(paket),
        fein = o.fein !== false,
        will = typ => !o.nur || o.nur.includes(typ),
        gruppe = new THREE.Group(),
        dinge = new Map(),
        H = {
          hoehe,
          vorher: o.vorher,
          land: BAULOOK.land(paket.ort),
          paket,
          fein,
          bett: o.bett,
          oeffnungen: o.oeffnungen,
          wege: o.wege,
          linien: o.linien,
          beete: o.beete,
        },
        baeume = MACHER.baum && (will('baum') || will('strauch')) ? MACHER.baum.neu({ THREE, S, hoehe, paket }) : null;
      let umgebung = null;
      gruppe.name = 'bau';
      function ein(d) {
        if (!will(d.typ)) return null;
        const N = netz(d, H),
          G = N ? gruppeAus(THREE, S, N, d.id) : baeume && FACH[d.typ] === 'baum' ? baeume.einzeln(d, { fein }) : null;
        if (!G) return null;
        Object.assign(G.userData, { id: d.id, typ: d.typ }, N && N.daten);
        gruppe.add(G);
        dinge.set(d.id, G);
        return G;
      }
      function raus(id) {
        const G = dinge.get(id);
        if (!G) return;
        gruppe.remove(G);
        leer(G);
        dinge.delete(id);
      }
      if (o.teil !== 'umgebung') for (const d of paket.bestand || []) ein(d);
      if (o.teil !== 'bestand' && paket.umgebung) {
        const U = paket.umgebung,
          N = BAUNETZ.neu(),
          lichter = [],
          tueren = [],
          h = { ...H, fein: false, fern: true };
        for (const [k, typ] of [
          ['flaechen', 'flaeche'],
          ['wasser', 'wasser'],
          ['wege', 'weg'],
          ['haeuser', 'haus'],
          ['linien', null],
        ])
          // prettier-ignore
          for (const d0 of U[k] || []) {
          const d = typ ? { ...d0, typ } : d0,
            M = will(d.typ) ? netz(d, h) : null;
          if (M) N.dazu(M);
          if (M && M.daten && M.daten.lichter) lichter.push(...M.daten.lichter);
          if (M && M.daten && M.daten.tueren) tueren.push(...M.daten.tueren);
        }
        umgebung = gruppeAus(THREE, S, N, 'umgebung');
        umgebung.userData.lichter = lichter;
        umgebung.userData.tueren = tueren;
        const B = baeume && will('baum') && baeume.viele(U.baeume || []);
        if (B) umgebung.add(B);
        gruppe.add(umgebung);
      }
      return {
        gruppe,
        dinge,
        umgebung,
        S,
        // the pieces of a hedge, a fence, a wall that stand (ways and gates leave it open): for those who stop a walker at it
        stuecke: d => MACHER.linie.stuecke(d, H),
        tore: d => MACHER.linie.tore(d, H),
        neu(id, d) {
          raus(id);
          return d ? ein(d) : null;
        },
        weg() {
          leer(gruppe);
          gruppe.removeFromParent();
          if (baeume) baeume.weg();
          dinge.clear();
          if (!o.S && !o.stoff) S.weg();
        },
      };
    }
    return { baue, stoffe, netz, geometrie, gruppeAus };
  }
  return { neu, geometrie, gruppeAus };
})();
