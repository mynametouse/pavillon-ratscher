// ===================== bau3d: the materials of walls, windows and doors (WANDSTOFF) =====================
// A wall's colour stands at its corners as it shall look in white light; the pictures of the website are divided by their mean here, so that only their pattern is left.
//   putz, holz, klinker, schiefer, blech, stein   surfaces      lack      painted wood, metal, plastic (no picture)
//   glas     a pane that mirrors the sky, opaque; partly a grey of its own, for seen from above it mirrors the ground and would be a black hole
//   zimmer   the room behind the panes of a detailed house      scheibe   the pane in front of it: only what it mirrors
//   In glas and zimmer a colour below zero ([-1, -0.8, -0.5]) is a light of that colour, on in the evening (S.zeit({ nacht })) – so lit and dark windows are one mesh.
// klinker has no picture on the website: bricks 24 × 7.1 cm with joints of 1.2 cm, reckoned when the first brick house comes (2 × 2 m, some thirty milliseconds).
export const WANDSTOFF = (() => {
  // mean of a picture (linear): only pattern and grain are to come from it
  const MITTEL = {
    plaster_ext: [0.41, 0.367, 0.349],
    paintwood: [0.462, 0.385, 0.341],
    weatherwood: [0.064, 0.061, 0.053],
    slate: [0.075, 0.078, 0.078],
    boxprofile: [0.145, 0.02, 0.009],
    corrugated: [0.193, 0.189, 0.181],
    flagstone: [0.277, 0.209, 0.135],
    concrete: [0.201, 0.17, 0.116],
  };
  // o.kraft: how strongly the picture's light and dark shows (1: as photographed, 0: a plain colour)     o.grau: only its brightness counts (a red sheet painted in another colour)
  // o.plus: further properties of the material
  const bild = (tex, kachel, o = {}) => ({
    tex,
    kachel,
    mach(S, THREE) {
      const m = new THREE.MeshStandardMaterial({
          vertexColors: true,
          roughness: o.rau ?? 1,
          metalness: o.metall ?? 0,
          ...(o.plus || {}),
        }),
        M = MITTEL[tex],
        k = (o.kraft ?? 1).toFixed(3);
      m.map = S.gelegt(S.datei(tex, 0), { farbe: true }, kachel, o.dreh);
      m.normalMap = S.gelegt(S.datei(tex, 1), {}, kachel, o.dreh);
      m.normalScale.set(o.relief ?? 1, o.relief ?? 1);
      m.roughnessMap = m.aoMap = S.gelegt(S.datei(tex, 2), {}, kachel, o.dreh);
      m.aoMapIntensity = o.ao ?? 0.6;
      const q = o.grau
        ? `vec3( dot( q, vec3( 0.3333 ) ) / ${((M[0] + M[1] + M[2]) / 3).toFixed(4)} )`
        : `q / vec3( ${M.map(v => v.toFixed(4)).join(', ')} )`;
      m.onBeforeCompile = sh => {
        sh.fragmentShader = sh.fragmentShader.replace(
          '#include <map_fragment>',
          `#ifdef USE_MAP
            { vec3 q = texture2D( map, vMapUv ).rgb; diffuseColor.rgb *= max( mix( vec3( 1.0 ), ${q}, ${k} ), 0.0 ); }
          #endif`
        );
      };
      m.customProgramCacheKey = () => 'wand' + tex + k;
      return m;
    },
  });
  // a colour below zero at the corners: a light of that colour behind it in the evening. farbe: the corners' colour is that of the surface too
  function glueht(S, m, k, farbe) {
    const u = { value: 0 };
    m.onBeforeCompile = sh => {
      sh.uniforms.uAbend = u;
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uAbend;')
        .replace(
          '#include <color_fragment>',
          farbe
            ? 'diffuseColor.rgb *= vColor.r < 0.0 ? vec3( dot( vColor.rgb, vec3( -0.4, -0.4, -0.2 ) ) ) : vColor.rgb;' // (by day a lit room is as grey as the others)
            : ''
        )
        .replace(
          '#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>\n if ( vColor.r < 0.0 ) totalEmissiveRadiance -= vColor.rgb * uAbend;'
        );
    };
    m.customProgramCacheKey = () => 'abend' + !!farbe;
    m.userData.abend = u;
    if (S.beiZeit) S.beiZeit(z => (u.value = k * Math.max(0, ((z.nacht || 0) - 0.15) / 0.85)));
    return m;
  }

  // ---------------- bricks ----------------
  function ziegelbild(n = 512, m = 2) {
    const col = new Uint8Array(n * n * 4),
      nrm = new Uint8Array(n * n * 4),
      H = new Float32Array(n * n),
      B = 0.25, // a brick and a joint
      C = m / 24, // a course
      Z = new Float32Array(4096), // chance, read again and again
      srgb = new Uint8Array(1025),
      mittel = [0, 0, 0];
    let s = 20261227;
    for (let i = 0; i < 4096; i++) Z[i] = (s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296;
    for (let i = 0; i <= 1024; i++)
      srgb[i] = 255 * (i < 4 ? (i / 1024) * 12.92 : 1.055 * (i / 1024) ** (1 / 2.4) - 0.055);
    for (let y = 0; y < n; y++) {
      const v = ((y + 0.5) / n) * m,
        r = Math.floor(v / C),
        dv = Math.min(v - r * C, (r + 1) * C - v);
      for (let x = 0; x < n; x++) {
        const u = ((x + 0.5) / n) * m + (r % 2 ? B / 2 : 0),
          q = Math.floor(u / B) % (m / B),
          e = u - Math.floor(u / B) * B,
          k = y * n + x,
          fein = Z[(x * 7 + y * 613 + ((x * y) >> 3)) & 4095] - 0.5,
          d = Math.min(e, B - e, dv) + fein * 0.0016,
          stein = Math.max(0, Math.min(1, (d - 0.0045) / 0.004)),
          a = Z[(q * 97 + r * 389) & 4095],
          b = Z[(q * 211 + r * 53 + 1000) & 4095],
          // around 1: each brick has its own shade, some are burnt darker; the joint is light and grey
          hell = 0.8 + a * 0.4 - (b > 0.88 ? 0.28 : 0) + fein * 0.2,
          J = 1.4 + fein * 0.35;
        for (let i = 0; i < 3; i++) {
          const f = [0.92, 1.7, 2][i] * J * (1 - stein) + hell * (1 + (b - 0.5) * [0.08, -0.12, -0.16][i]) * stein,
            L = Math.min(1024, Math.round(f * 420));
          mittel[i] += L;
          col[k * 4 + i] = srgb[L];
        }
        col[k * 4 + 3] = 255;
        H[k] = stein + fein * 0.2 * stein + a * 0.12;
      }
    }
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const k = y * n + x,
          dx = (H[y * n + ((x + 1) % n)] - H[y * n + ((x + n - 1) % n)]) * 0.8,
          dy = (H[((y + 1) % n) * n + x] - H[((y + n - 1) % n) * n + x]) * 0.8,
          l = 127.5 / Math.sqrt(dx * dx + dy * dy + 1);
        nrm[k * 4] = 127.5 - dx * l;
        nrm[k * 4 + 1] = 127.5 - dy * l;
        nrm[k * 4 + 2] = 127.5 + l;
        nrm[k * 4 + 3] = 255;
      }
    return { n, m, col, nrm, mittel: mittel.map(v => v / 1024 / (n * n)) };
  }
  function klinker(S, THREE) {
    const Q = ziegelbild(),
      T = (d, farbe) => {
        const t = new THREE.DataTexture(d, Q.n, Q.n, THREE.RGBAFormat);
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(1 / Q.m, 1 / Q.m);
        t.magFilter = THREE.LinearFilter;
        t.minFilter = THREE.LinearMipmapLinearFilter;
        t.generateMipmaps = true;
        t.anisotropy = 8;
        if (farbe) t.colorSpace = THREE.SRGBColorSpace;
        t.needsUpdate = true;
        return t;
      },
      M = new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.88,
        map: T(Q.col, true),
        normalMap: T(Q.nrm),
      });
    M.color.setRGB(1 / Q.mittel[0], 1 / Q.mittel[1], 1 / Q.mittel[2]);
    return M;
  }

  // (pushed back by its own slope: a side seen edge-on, thinner than a pixel, must not show through the wall in front of it)
  const HINTEN = { polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 1 };
  // Beams, frames and panes lie one on the other a finger before the wall. The big program looks from 0.1 m to 12 km: at 200 m one step of its depth is 2.4 cm, and they would
  // flicker. So each lies some steps nearer – steps only: near by they are nothing, and a share of the slope would let what is seen edge-on shine through a wall.
  const VORN = n => ({ polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -n });
  const STOFFE = {
    putz: bild('plaster_ext', [2, 2], { relief: 0.7, kraft: 0.45 }),
    holz: bild('weatherwood', [1.5, 1.5], { grau: true, kraft: 0.8, plus: VORN(2) }),
    schiefer: bild('slate', [2.3, 2.3], { relief: 1.2 }),
    blech: bild('boxprofile', [2, 2], { grau: true, rau: 0.75 }),
    stein: bild('flagstone', [1.5, 1.5], { relief: 1.4, kraft: 0.8 }),
    klinker: { mach: klinker },
    lack: { rau: 0.5, plus: VORN(4) },
    // a pane as one opaque surface: dark, mirrors the sky (about 16 % straight on)
    glas: {
      schatten: false,
      mach: (S, THREE) =>
        glueht(S, new THREE.MeshStandardMaterial({ vertexColors: true, color: new THREE.Color(0.18, 0.205, 0.23), roughness: 0.06, metalness: 0.55, envMapIntensity: 1.1, ...VORN(8) }), 0.9), // prettier-ignore
    },
    // (it casts a shadow: no sunbeam comes in at one window and out at the other)
    zimmer: {
      mach: (S, THREE) => glueht(S, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, envMapIntensity: 0.35, ...HINTEN }), 3.8, true), // prettier-ignore
    },
    scheibe: {
      schatten: false,
      zuletzt: 1,
      mach: (S, THREE) =>
        new THREE.MeshStandardMaterial({
          color: new THREE.Color(0.15, 0.17, 0.19),
          metalness: 1,
          roughness: 0.03,
          transparent: true,
          opacity: 0.12,
          blending: THREE.CustomBlending,
          blendSrc: THREE.OneFactor,
          blendDst: THREE.OneMinusSrcAlphaFactor,
          depthWrite: false,
        }),
    },
  };
  return { STOFFE, MITTEL, ziegelbild };
})();
