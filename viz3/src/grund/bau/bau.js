// ===================== bau3d: what stands on a property and around it, in three dimensions (BAU) =====================
//   const S = BAU.stoffe({ THREE, basis: '../' })                       the materials (bau_stoff.js); S.zeit({ tag, nacht }): season and evening
//   const B = BAU.baue(paket, { THREE, S, hoehe, fein, teil })
//     hoehe(x, y)   height of the ground (m above the origin); without: GRUND.hoehe(paket)
//     fein          true: what stands on the property in full, the surroundings simply; false: everything simply
//     teil          'bestand' | 'umgebung' – only this half; without: both
//   → { gruppe, dinge: Map(id → Object3D), zahlen: { … }, neu(id, ding | null): one thing again after a change, weg() }
// The property stands in three's axes as everywhere in the planner: x east, y up, z south – a point (x, y, z) of the packet is (x, z, −y).
// The shapes come from pure makers (bags of triangles, bau_netz.js): BAUHAUS, BAULINIE, BAUBODEN; plants from the models of today's planner: BAUBAUM.
import { GRUND } from '../grund_schema.js';
import { BAUNETZ } from './bau_netz.js';
import { BAUSTOFF } from './bau_stoff.js';
import { BAUHAUS } from './bau_haus.js';
import { BAULINIE } from './bau_linie.js';
import { BAUBODEN } from './bau_boden.js';
import { BAUBAUM } from './bau_baum.js';
export const BAU = (() => {
  const LINIEN = ['hecke', 'zaun', 'mauer'],
    BODEN = ['weg', 'wasser', 'flaeche'],
    PFLANZEN = ['baum', 'strauch'];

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

  // the bag of one thing (null: a plant)
  function netz(d, H) {
    if (d.typ === 'haus') return BAUHAUS.netz(d, H);
    if (LINIEN.includes(d.typ)) return BAULINIE.netz(d, H);
    if (BODEN.includes(d.typ)) return BAUBODEN.netz(d, H);
    return null;
  }

  const stoffe = o => BAUSTOFF.neu(o, [BAUHAUS.STOFFE, BAULINIE.STOFFE, BAUBODEN.STOFFE, BAUBAUM.STOFFE]);

  function baue(paket, o) {
    const { THREE } = o,
      S = o.S || (o.stoff ? { stoff: o.stoff, eintrag: () => null, beiZeit() {} } : stoffe(o)),
      hoehe = o.hoehe || GRUND.hoehe(paket),
      fein = o.fein !== false,
      gruppe = new THREE.Group(),
      dinge = new Map(),
      H = { hoehe, land: (paket.ort && paket.ort.bundesland) || '', paket, fein },
      baeume = BAUBAUM.neu({ THREE, S, hoehe, paket });
    gruppe.name = 'bau';
    function ein(d) {
      const N = netz(d, H),
        G = N ? gruppeAus(THREE, S, N, d.id) : baeume.einzeln(d, { fein });
      if (!G) return null;
      G.userData.id = d.id;
      G.userData.typ = d.typ;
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
        h = { ...H, fein: false, fern: true };
      for (const [k, typ] of [
        ['flaechen', 'flaeche'],
        ['wasser', 'wasser'],
        ['wege', 'weg'],
        ['haeuser', 'haus'],
        ['linien', null],
      ])
        // prettier-ignore
        for (const d of U[k] || []) {
          const M = netz(typ ? { ...d, typ } : d, h);
          if (M) N.dazu(M);
        }
      const G = gruppeAus(THREE, S, N, 'umgebung');
      const B = baeume.viele(U.baeume || []);
      if (B) G.add(B);
      gruppe.add(G);
    }
    return {
      gruppe,
      dinge,
      S,
      neu(id, d) {
        raus(id);
        return d ? ein(d) : null;
      },
      weg() {
        leer(gruppe);
        gruppe.removeFromParent();
        baeume.weg();
        dinge.clear();
        if (!o.S && !o.stoff) S.weg();
      },
    };
  }
  return { baue, stoffe, netz, geometrie, gruppeAus, PFLANZEN };
})();
