// ===================== natur-budget 3: the materials and the door furniture of better buildings (GBB3D) =====================
// Called by gbau/gb_3d.js: GBB3D.mat(key, o, F, MC) gives the materials that depend on what was bought – the cladding by its wood (rough spruce: the photo
// of weathered boards, planed larch: that of larch with its knots, burnt: the charred one, each in the colour chosen), plain tiles, sanded felt, a green
// roof (small pictures painted here once), shutters in a colour that suits the walls, copper – or null: then the material is the usual one. All of them
// are the garden's own kinds (a photo of boards, a plain material with a picture): no new shader program. GBB3D.tuer(leaf, d, h, o, mat) puts strap hinges, a ring handle and glazing bars
// on a door leaf – they turn with it.
import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ANISO, dimIndoor, pbrMat, plain, TEXMAN } from '../core/assets.js';
import { MAT } from '../core/mats.js';
import { boardMat } from '../garden/site_base.js';
import { GBBDAT } from './gb_budget_daten.js';
export const GBB3D = (() => {
  // the shutters' colour by the walls': what one sees on old houses
  const LADEN = {
    natur: 0x4a6650,
    honig: 0x3f5f47,
    grau: 0x49687a,
    schwarz: 0xb98a52,
    rot: 0x2f4c3a,
    ocker: 0x6b3a2a,
    gruen: 0xe9e4d4,
    blau: 0xf0ece0,
    weiss: 0x4d6f5e,
  };
  // ---------------------------------------------------------------- boards ----------------------------------------------------------------
  // a photo's mean colour (linear) and roughness: divided out, so that the boards get the chosen colour on average; quer: its boards lie along x
  const PHOTO = {
    paintwood: { m: [0.457, 0.381, 0.339], r: 0.52 },
    weatherwood: { m: [0.064, 0.061, 0.053], r: 0.84 },
    larch: { m: [0.321, 0.186, 0.087], r: 0.6, quer: true },
    char: { m: [0.012, 0.011, 0.01], r: 0.8 },
  };
  function brettMat(hex, stehend, foto, q) {
    const A = PHOTO[foto];
    if (!TEXMAN[foto]) return boardMat(hex, 0.14, stehend, { wear: q.wear, rough: q.rauh });
    const c = new THREE.Color(hex);
    c.setRGB(c.r / A.m[0], c.g / A.m[1], c.b / A.m[2]);
    const m = pbrMat(foto, {
      color: c,
      rot: stehend === !!A.quer ? Math.PI / 2 : 0,
      nrm: foto === 'weatherwood' ? 1.25 : 0.9,
      rough: q.rauh / A.r,
      env: 0.7,
      fallback: hex,
      tile: q.eng && TEXMAN[foto].tile ? TEXMAN[foto].tile.map(v => v * q.eng) : undefined, // narrower boards than in the photo
    });
    m.name = 'boards';
    return m;
  }
  // ---------------------------------------------------------------- pictures painted once ----------------------------------------------------------------
  // always the same: its own numbers. N: pixels a side, repeating
  function bild(name, N, male) {
    const c = document.createElement('canvas');
    c.width = c.height = N;
    const q = c.getContext('2d');
    let seed = 4801 + name.length * 977;
    const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296,
      ton = (h, f = 1, a = 1) =>
        `rgba(${Math.min(255, Math.round(((h >> 16) & 255) * f))},${Math.min(255, Math.round(((h >> 8) & 255) * f))},${Math.min(255, Math.round((h & 255) * f))},${a})`,
      punkt = (x, y, r) => {
        // drawn again across the edges, so that the picture repeats without a seam
        for (const dx of x < r ? [0, N] : x > N - r ? [0, -N] : [0])
          for (const dy of y < r ? [0, N] : y > N - r ? [0, -N] : [0]) {
            q.beginPath();
            q.arc(x + dx, y + dy, r, 0, 6.2832);
            q.fill();
          }
      };
    male(q, N, rnd, ton, punkt);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = ANISO;
    t.name = 'budget ' + name;
    return t;
  }
  const MALE = {
    // sixteen plain tiles (gb_budget_fein.js biber), the tail at the bottom of each: reds of one kiln, grooves of the fingers down the clay, the
    // darker head that lies under the next row, on some a little lichen
    biber(q, N, rnd, ton) {
      const Z = N / 4,
        ROT = [0x9e4c32, 0x94442d, 0xa85838, 0x86402e, 0xa15236, 0x8e4833, 0xad6142, 0x7e3b2a];
      for (let i = 0; i < 16; i++) {
        const x = (i % 4) * Z,
          y = N - (Math.floor(i / 4) + 1) * Z,
          h = ROT[Math.floor(rnd() * ROT.length)],
          f = 0.92 + rnd() * 0.18;
        q.save();
        q.beginPath();
        q.rect(x, y, Z, Z);
        q.clip();
        const g = q.createLinearGradient(0, y, 0, y + Z);
        g.addColorStop(0, ton(h, f * 0.5));
        g.addColorStop(0.3, ton(h, f * 0.86));
        g.addColorStop(0.7, ton(h, f));
        g.addColorStop(1, ton(h, f * 0.9));
        q.fillStyle = g;
        q.fillRect(x, y, Z, Z);
        // grooves the fingers left: a few, soft, none quite straight
        for (let k = 0; k < 5; k++) {
          const a = x + ((k + 0.5 + (rnd() - 0.5) * 0.6) * Z) / 5,
            neigt = (rnd() - 0.5) * 0.05;
          for (let v = 0; v < 8; v++) {
            q.fillStyle = ton(0x3a1a10, 1, 0.05 + rnd() * 0.05);
            q.fillRect(a + neigt * v * (Z / 8), y + (v * Z) / 8, Z * 0.035, Z / 8);
          }
        }
        // cloudy: the fire reached some places more than others
        for (let k = 0; k < 14; k++) {
          q.fillStyle = rnd() < 0.5 ? ton(0x4a2216, 1, 0.07) : ton(0xd98a5e, 1, 0.07);
          q.beginPath();
          q.arc(x + rnd() * Z, y + rnd() * Z, Z * (0.08 + rnd() * 0.16), 0, 6.2832);
          q.fill();
        }
        for (let k = 0; k < 260; k++) {
          q.fillStyle = rnd() < 0.6 ? ton(0x4a2216, 1, 0.08 + rnd() * 0.16) : ton(0xe9b18e, 1, 0.06 + rnd() * 0.14);
          q.fillRect(x + rnd() * Z, y + rnd() * Z, 1 + rnd() * 2, 1 + rnd() * 2.4);
        }
        if (rnd() < 0.45)
          for (let k = 0; k < 2 + rnd() * 3; k++) {
            // a patch of lichen: many small spots, thick in the middle
            const cx = x + rnd() * Z,
              cy = y + Z * (0.45 + 0.55 * rnd()),
              r = Z * (0.03 + rnd() * 0.06),
              h = rnd() < 0.7 ? 0xa2a487 : 0x5f6b45;
            for (let m = 0; m < 26; m++) {
              const w = rnd() * 6.2832,
                l = r * rnd();
              q.fillStyle = ton(h, 0.85 + rnd() * 0.3, 0.3 + rnd() * 0.3);
              q.beginPath();
              q.arc(cx + Math.cos(w) * l, cy + Math.sin(w) * l, 0.8 + rnd() * 1.7, 0, 6.2832);
              q.fill();
            }
          }
        q.restore();
      }
    },
    // one lane of sanded felt, 1 × 1 m: grains, paler where the sun and the rain worked, the line of tar at its lower edge with drips, nails with a
    // breath of rust below them
    pappe(q, N, rnd, ton, punkt) {
      q.fillStyle = ton(0x434547);
      q.fillRect(0, 0, N, N);
      for (let i = 0; i < 26; i++) {
        q.fillStyle = rnd() < 0.5 ? ton(0x2b2c2e, 1, 0.1) : ton(0x7d7f7c, 1, 0.08);
        punkt(rnd() * N, rnd() * N, N * (0.05 + rnd() * 0.12));
      }
      for (let i = 0; i < 12000; i++) {
        q.fillStyle = ton(rnd() < 0.5 ? 0x1f2022 : 0x8a8c8a, 0.8 + rnd() * 0.5, 0.35 + rnd() * 0.4);
        q.fillRect(rnd() * N, rnd() * N, 1 + rnd() * 1.2, 1 + rnd() * 1.2);
      }
      for (let i = 0; i < 40; i++) {
        const x = rnd() * N;
        q.fillStyle = ton(rnd() < 0.6 ? 0x2a2b2d : 0x8b8d88, 1, 0.05 + rnd() * 0.07);
        q.fillRect(x, 0, 2 + rnd() * 9, N);
      }
      q.fillStyle = ton(0x17171a);
      q.fillRect(0, N * 0.972, N, N * 0.03);
      for (let i = 0; i < 70; i++) punkt(rnd() * N, N * (0.965 + rnd() * 0.02), N * (0.004 + rnd() * 0.012));
      for (let i = 0; i < 12; i++) {
        const x = ((i + 0.5) * N) / 12 + (rnd() - 0.5) * 6,
          y = N * (0.945 - rnd() * 0.008);
        q.fillStyle = ton(0x7a4a2c, 1, 0.3);
        q.fillRect(x - 1.5, y, 3, N * 0.03);
        q.fillStyle = ton(0xa9abab);
        punkt(x, y, N * 0.0062);
      }
    },
    // sixteen tabs of shingles, the lower edge at the bottom: slate chips in the green of the wooden house, worn paler towards the edge, the head dark
    // with the shade of the next row
    schindel(q, N, rnd, ton) {
      const Z = N / 4,
        T = [0x5d6e61, 0x54655a, 0x66776a, 0x4c5b52, 0x5a6a62, 0x6c7b6c, 0x505f57, 0x61705f];
      for (let i = 0; i < 16; i++) {
        const x = (i % 4) * Z,
          y = N - (Math.floor(i / 4) + 1) * Z,
          h = T[Math.floor(rnd() * T.length)],
          f = 0.92 + rnd() * 0.16;
        q.save();
        q.beginPath();
        q.rect(x, y, Z, Z);
        q.clip();
        const g = q.createLinearGradient(0, y, 0, y + Z);
        g.addColorStop(0, ton(h, f * 0.45));
        g.addColorStop(0.16, ton(h, f * 0.9));
        g.addColorStop(0.8, ton(h, f));
        g.addColorStop(1, ton(h, f * 1.1));
        q.fillStyle = g;
        q.fillRect(x, y, Z, Z);
        for (let k = 0; k < 900; k++) {
          q.fillStyle = rnd() < 0.5 ? ton(0x232b27, 1, 0.16 + rnd() * 0.3) : ton(0xc3ccc0, 1, 0.1 + rnd() * 0.24);
          q.fillRect(x + rnd() * Z, y + rnd() * Z, 1 + rnd() * 1.3, 1 + rnd() * 1.3);
        }
        if (rnd() < 0.3)
          for (let k = 0; k < 22; k++) {
            q.fillStyle = ton(0x59683a, 0.9 + rnd() * 0.3, 0.35);
            q.beginPath();
            q.arc(x + rnd() * Z, y + Z * (0.02 + 0.16 * rnd() * rnd()), 1 + rnd() * 2, 0, 6.2832);
            q.fill();
          }
        q.restore();
      }
    },
    // stonecrop, 1 × 1 m: cushions of leaves like grains of rice that grow into one another, greens and the red of dry summers, some in flower
    sedum(q, N, rnd, ton) {
      q.fillStyle = ton(0x55602f);
      q.fillRect(0, 0, N, N);
      const G = [0x6f8c3c, 0x85a048, 0x5c7a35, 0x9caf55, 0x74883f, 0x66803a, 0x7f9a44, 0x8c5a40, 0x9a6a4a],
        korn = (x, y, b, h) => {
          // (across the edges, so that the picture repeats without a seam)
          const X = ((x % N) + N) % N,
            Y = ((y % N) + N) % N;
          q.fillRect(X, Y, b, h);
        };
      for (let i = 0; i < 5200; i++) {
        q.fillStyle = ton(0x3a4220, 0.8 + rnd() * 0.5, 0.6);
        korn(rnd() * N, rnd() * N, 2 + rnd() * 3, 2 + rnd() * 3);
      }
      for (let i = 0; i < 430; i++) {
        // (three numbers a cushion, mixed: pairs of one after the other lie on lines)
        const x = ((rnd() + i * 0.618) % 1) * N,
          y = ((rnd() + i * 0.7549) % 1) * N,
          r = N * (0.014 + rnd() * rnd() * 0.05),
          h = G[Math.floor(rnd() * G.length)],
          flach = 0.7 + rnd() * 0.5,
          blueht = rnd() < 0.14 ? (rnd() < 0.7 ? 0xe2cf52 : 0xe9e2d2) : 0,
          n = 30 + Math.round((r / N) * 1500);
        for (let k = 0; k < n; k++) {
          const w = rnd() * 6.2832,
            l = r * Math.pow(rnd(), 0.6),
            hell = 0.62 + (k / n) * 0.5 + rnd() * 0.3; // what comes last lies on top and in the light
          q.fillStyle = ton(blueht && k > n * 0.72 ? blueht : h, hell);
          if (rnd() < 0.5) korn(x + Math.cos(w) * l * flach, y + Math.sin(w) * l, 1.6 + rnd() * 1.6, 2.6 + rnd() * 1.8);
          else korn(x + Math.cos(w) * l * flach, y + Math.sin(w) * l, 2.6 + rnd() * 1.8, 1.6 + rnd() * 1.6);
        }
      }
    },
  };
  const gemalt = (MC, name, N, r) => {
    const k = 'budget:' + name;
    if (!MC[k]) {
      MC[k] = plain({ color: 0xffffff, map: bild(name, N, MALE[name]), roughness: r });
      MC[k].name = 'dach ' + name;
    }
    return MC[k];
  };
  function mat(key, o, F, MC) {
    if ((key === 'fassV' || key === 'fassH') && o && o.wand !== 'glas' && GBBDAT.hat(o)) {
      const k = key + ':' + F.id + ':' + (o.qHolz || 'douglasie');
      if (!MC[k]) {
        const q = GBBDAT.brett(F, o.qHolz);
        MC[k] = brettMat(q.hex, key === 'fassV', GBBDAT.foto(o), q);
      }
      return MC[k];
    }
    // inside, as long as nothing lines the walls: the backs of the boards and the roof's underside – rough spruce, or planed Douglas fir and larch
    if (key === 'schal' && o && !o.qDaemm && o.wand !== 'glas' && o.form !== 'giebel' && GBBDAT.hat(o)) {
      const roh = o.qHolz === 'fichte',
        k = 'schal:' + (roh ? 'roh' : 'hobel');
      if (!MC[k])
        MC[k] = dimIndoor(
          roh
            ? brettMat(0xb0946a, true, 'weatherwood', { wear: 0.2, rauh: 0.96, eng: 0.5 })
            : brettMat(0xc99e68, true, 'larch', { wear: 0.05, rauh: 0.82 }),
          0.62,
          0.5
        );
      return MC[k];
    }
    // an open building's frame of larch: the beams' photo in the wood's own red
    if (key === 'holz' && o && o.qGeruest)
      return (
        MC['holz:laerche'] ||
        (MC['holz:laerche'] = pbrMat('larch', { color: 0xe2bd9c, nrm: 0.5, rough: 0.9, env: 0.6, fallback: 0xb98a5e }))
      );
    if (key === 'dach_ziegel' && o && o.qDeck === 'biber') return gemalt(MC, 'biber', 512, 0.88);
    if (key === 'dach_schindel' && o && o.form !== 'giebel' && GBBDAT.hat(o)) return gemalt(MC, 'schindel', 512, 0.95);
    if (key === 'dach_well' && o && o.form !== 'giebel' && GBBDAT.hat(o))
      return (
        MC.wellblech ||
        (MC.wellblech = plain({ color: 0xa9b0b2, metalness: 0.55, roughness: 0.46, side: THREE.DoubleSide }))
      );
    if ((key === 'dach_pappe' || key === 'dach_gruen') && o && o.form !== 'giebel' && GBBDAT.hat(o))
      return key === 'dach_pappe' ? gemalt(MC, 'pappe', 512, 0.94) : gemalt(MC, 'sedum', 512, 1);
    // corner boards, casings, barge boards of the simplest house: rough boards as they came, not painted white
    if (key === 'trim' && o && o.qHolz === 'fichte' && o.wand !== 'glas') {
      const dunkel = F.id === 'schwarz',
        k = 'trim:roh' + (dunkel ? ':d' : '');
      // (unpainted walls: a plain colour – its aged twin, gb_3d.js alt, takes a colour of its own, not one over a photo)
      if (GBBDAT.ROH.has(F.id)) return MC[k + ':n'] || (MC[k + ':n'] = plain({ color: 0x957c59, roughness: 0.95 }));
      return MC[k] || (MC[k] = brettMat(dunkel ? 0x4a4038 : 0xa48a66, true, 'weatherwood', { wear: 0.2, rauh: 0.95 }));
    }
    if (key === 'laden') {
      const k = 'laden:' + F.id;
      // painted boards with their grain; on a burnt house bare larch
      return (
        MC[k] ||
        (MC[k] = brettMat(LADEN[F.id] ?? 0x4a6650, true, F.id === 'schwarz' ? 'larch' : 'paintwood', {
          wear: 0.05,
          rauh: 0.7,
        }))
      );
    }
    if (key === 'kupfer')
      return (
        MC.kupfer || (MC.kupfer = plain({ color: 0xb87048, metalness: 0.78, roughness: 0.37, side: THREE.DoubleSide }))
      );
    return null;
  }
  // the grain of a small board along it, in metres (three gives every side 0 … 1), out of the middle of one board of the photo
  function maserung(g, lx, ly) {
    const p = g.attributes.position,
      uv = g.attributes.uv,
      k = 0.05 + 0.3 * (Math.round((lx + ly) * 100) % 5);
    for (let i = 0; i < p.count; i++)
      if (lx >= ly) uv.setXY(i, k + p.getY(i) + ly / 2 + p.getZ(i), p.getX(i) + 0.7);
      else uv.setXY(i, k + p.getX(i) + lx / 2 + p.getZ(i), p.getY(i) + 0.7);
  }
  // a leaf's frame (core/geo.js): x from the hinge to the latch, y up, z across; its outer face looks to −z when d.sign > 0
  function tuer(leaf, d, h, o, mat) {
    const aus = d.sign > 0 ? -1 : 1,
      w = d.w,
      eisen = [],
      holz = [],
      box = (L, x0, x1, y0, y1, z0, z1, rot) => {
        const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0);
        maserung(g, x1 - x0, y1 - y0);
        if (rot) g.rotateZ(rot);
        g.translate((x0 + x1) / 2, (y0 + y1) / 2, ((z0 + z1) / 2) * aus);
        L.push(g);
      };
    // a door of boards on two ledges with a brace that carries the leaf's weight down to its lower hinge, in the colour of the frames; at eye
    // level a small pane set on its corner
    if (!d.glass) {
      // upright boards whatever the walls have; the lines core/geo.js draws between them are thinner than a pixel from afar (they flicker) and
      // the boards' picture has its own
      for (const c of [...leaf.children])
        if (c.material === MAT.black) {
          leaf.remove(c);
          c.geometry.dispose();
        }
      if (leaf.children[0]) leaf.children[0].material = mat('fassV');
      const x0 = 0.05,
        x1 = w - 0.05,
        yu = 0.26,
        yo = h - 0.26;
      for (const y of [yu, yo]) box(holz, x0, x1, y - 0.05, y + 0.05, 0.03, 0.05);
      const dx = x1 - x0 - 0.06,
        dy = yo - yu - 0.1,
        g = new THREE.BoxGeometry(Math.hypot(dx, dy) - 0.02, 0.085, 0.018);
      maserung(g, Math.hypot(dx, dy), 0.085);
      g.rotateZ(Math.atan2(dy, dx));
      g.translate(w / 2, (yu + yo) / 2, 0.039 * aus);
      holz.push(g);
      // inside the same boards, two ledges and a wooden bolt in its guides that slides into the frame
      const drin = (L, a0, a1, b0, b1, t0, t1) => box(L, a0, a1, b0, b1, -t1, -t0);
      for (const y of [yu, yo]) drin(holz, x0 + 0.02, x1 - 0.02, y - 0.055, y + 0.055, 0.03, 0.052);
      if (w > 0.45) {
        const yr = Math.min(1.42, h - 0.45);
        drin(holz, w - 0.34, w - 0.015, yr - 0.02, yr + 0.02, 0.034, 0.056);
        for (const x of [w - 0.29, w - 0.11]) drin(eisen, x - 0.012, x + 0.012, yr - 0.036, yr + 0.036, 0.03, 0.062);
        drin(holz, w - 0.215, w - 0.185, yr - 0.014, yr + 0.014, 0.056, 0.085);
      }
      if (w > 0.6)
        for (const [q, t, L] of [
          [0.15, 0.022, holz],
          [0.105, 0.026, eisen],
        ]) {
          const r = new THREE.BoxGeometry(q, q, t);
          r.rotateZ(Math.PI / 4);
          r.translate(w / 2 - 0.13, 1.6, 0.041 * aus);
          L.push(r);
        }
    }
    if (o.qEisen === 'schmied') {
      const l = d.glass ? 0.075 : Math.min(0.62, w * 0.68),
        s = d.glass ? 0.036 : 0.051;
      for (const y of d.glass ? [0.2, h * 0.5, h - 0.2] : [0.26, h - 0.26]) {
        // a strap that narrows towards its tip, with a leaf at the end and three nails
        box(eisen, -0.012, l * 0.5, y - 0.024, y + 0.024, s, s + 0.006);
        if (!d.glass) {
          box(eisen, l * 0.5, l - 0.03, y - 0.017, y + 0.017, s, s + 0.006);
          box(eisen, l - 0.055, l - 0.005, y - 0.025, y + 0.025, s, s + 0.006, Math.PI / 4);
          for (const x of [0.05, l * 0.4, l * 0.75])
            box(eisen, x - 0.007, x + 0.007, y - 0.007, y + 0.007, s, s + 0.013);
        }
        box(eisen, -0.024, 0.004, y - 0.034, y + 0.034, s - 0.004, s + 0.016);
      }
      // lock plate and ring
      const x = w - 0.09;
      box(eisen, x - 0.03, x + 0.03, 0.94, 1.18, s, s + 0.005);
      const ring = new THREE.TorusGeometry(0.036, 0.006, 6, 14);
      ring.translate(x, 1.07, (s + 0.022) * aus);
      eisen.push(ring.toNonIndexed());
    }
    if (o.qSprossen && d.glass) {
      const fw = 0.08,
        n = Math.max(2, Math.round((h - 0.2) / 0.45)),
        y0 = 0.12,
        y1 = h - fw;
      // one bar through the whole pane: two thin ones with a gap between them showed a row of dots
      for (let i = 1; i < n; i++) {
        const y = y0 + ((y1 - y0) * i) / n;
        box(holz, fw, w - fw, y - 0.012, y + 0.012, -0.019, 0.019);
      }
      if (w > 0.6) box(holz, w / 2 - 0.012, w / 2 + 0.012, y0, y1, -0.0185, 0.0185);
    }
    for (const [L, m] of [
      [eisen, MAT.blacksteel],
      [holz, mat('trim')],
    ]) {
      if (!L.length) continue;
      const g = BufferGeometryUtils.mergeGeometries(
        L.map(q => (q.index ? q.toNonIndexed() : q)),
        false
      );
      for (const q of L) q.dispose();
      if (!g) continue;
      const me = new THREE.Mesh(g, m);
      me.castShadow = false;
      me.receiveShadow = true;
      me.userData.door = leaf.userData.door; // (a click on them is a click on the door)
      leaf.add(me);
    }
    return leaf;
  }
  return { mat, tuer, LADEN };
})();
