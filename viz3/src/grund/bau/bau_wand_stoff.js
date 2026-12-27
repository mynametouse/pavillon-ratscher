// ===================== bau3d: the materials of walls, windows and doors (WANDSTOFF) =====================
// A wall's colour stands at its corners as it shall look in white light; the pictures of the website are divided by their mean here, so that only their pattern is left.
//   putz, holz, klinker, schiefer, blech, stein   surfaces      lack      painted wood, metal, plastic (no picture)
//   glas     a pane that mirrors the sky, opaque      zimmer   the room behind the panes of a detailed house      scheibe   the pane in front of it: only what it mirrors
//   In glas and zimmer a colour below zero ([-1, -0.8, -0.5]) is a light of that colour, on in the evening (S.zeit({ nacht })) – so lit and dark windows are one mesh.
// klinker has no picture on the website: bricks 24 × 7.1 cm with joints of 1.2 cm, reckoned when the first brick house comes (2 × 2 m, a tenth of a second).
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
  const bild = (tex, kachel, o = {}) => ({
    tex,
    kachel,
    mach(S, THREE) {
      const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: o.rau ?? 1, metalness: o.metall ?? 0 }),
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
  function klinker(S, THREE) {
    const n = 1024,
      m = 2, // metres a picture
      col = new Uint8Array(n * n * 4),
      nrm = new Uint8Array(n * n * 4),
      H = new Float32Array(n * n),
      B = 0.25,
      C = m / 24,
      f = 0.006,
      h2 = (a, b) => {
        const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
        return s - Math.floor(s);
      };
    // value noise on a grid that repeats
    const rausch = (x, y, g) => {
      const u = x / g,
        v = y / g,
        i = Math.floor(u),
        j = Math.floor(v),
        p = n / g,
        a = u - i,
        b = v - j,
        q = (k, l) => h2(((k % p) + p) % p, ((l % p) + p) % p),
        s = a * a * (3 - 2 * a),
        t = b * b * (3 - 2 * b);
      return (q(i, j) * (1 - s) + q(i + 1, j) * s) * (1 - t) + (q(i, j + 1) * (1 - s) + q(i + 1, j + 1) * s) * t;
    };
    for (let y = 0; y < n; y++) {
      const v = (y / n) * m,
        r = Math.floor(v / C),
        dv = Math.min(v - r * C, (r + 1) * C - v);
      for (let x = 0; x < n; x++) {
        const u = (x / n) * m + (r % 2 ? B / 2 : 0),
          s = Math.floor(u / B),
          du = Math.min(u - s * B, (s + 1) * B - u),
          k = y * n + x,
          w = (rausch(x, y, 8) - 0.5) * 0.004,
          d = Math.min(du, dv) + w,
          stein = Math.max(0, Math.min(1, (d - f) / 0.0035)),
          a = h2((s % 8) + 3, r + 11),
          b = h2((s % 8) + 41, r + 5),
          fein = rausch(x, y, 4) - 0.5,
          grob = rausch(x, y, 32) - 0.5;
        // around 1: the brick's own shade, burnt ones darker; the joint light and grey
        const hell = 0.78 + a * 0.44 - (b > 0.88 ? 0.28 : 0) + fein * 0.22 + grob * 0.16,
          S3 = [hell * (1 + (b - 0.5) * 0.08), hell * (1 - (b - 0.5) * 0.12), hell * (1 - (b - 0.5) * 0.16)],
          J = 1.45 + fein * 0.3 + grob * 0.2,
          F3 = [J * 0.92, J * 1.75, J * 2.1];
        for (let i = 0; i < 3; i++) {
          const L = (F3[i] * (1 - stein) + S3[i] * stein) * 0.42;
          col[k * 4 + i] = Math.max(
            0,
            Math.min(255, 255 * (L <= 0.0031308 ? L * 12.92 : 1.055 * Math.min(1, L) ** (1 / 2.4) - 0.055))
          );
        }
        col[k * 4 + 3] = 255;
        H[k] = stein * 1.0 + fein * 0.18 * stein + a * 0.12;
      }
    }
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const k = y * n + x,
          dx = H[y * n + ((x + 1) % n)] - H[y * n + ((x + n - 1) % n)],
          dy = H[((y + 1) % n) * n + x] - H[((y + n - 1) % n) * n + x],
          l = 1 / Math.hypot(dx * 0.9, dy * 0.9, 1);
        nrm[k * 4] = 127.5 - dx * 0.9 * l * 127.5;
        nrm[k * 4 + 1] = 127.5 - dy * 0.9 * l * 127.5;
        nrm[k * 4 + 2] = 127.5 + l * 127.5;
        nrm[k * 4 + 3] = 255;
      }
    const T = (d, farbe) => {
      const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(1 / m, 1 / m);
      t.magFilter = THREE.LinearFilter;
      t.minFilter = THREE.LinearMipmapLinearFilter;
      t.generateMipmaps = true;
      t.anisotropy = 8;
      if (farbe) t.colorSpace = THREE.SRGBColorSpace;
      t.needsUpdate = true;
      return t;
    };
    const M = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.88,
      map: T(col, true),
      normalMap: T(nrm),
    });
    M.color.setRGB(1 / 0.42, 1 / 0.42, 1 / 0.42);
    M.normalScale.set(0.8, 0.8);
    return M;
  }

  // (pushed back by its own slope: a side seen edge-on, thinner than a pixel, must not show through the wall in front of it)
  const HINTEN = { polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 1 };
  const STOFFE = {
    putz: bild('plaster_ext', [2, 2], { relief: 0.7, kraft: 0.45 }),
    holz: bild('weatherwood', [1.5, 1.5], { grau: true, kraft: 0.8 }),
    schiefer: bild('slate', [2.3, 2.3], { relief: 1.2 }),
    blech: bild('boxprofile', [2, 2], { grau: true, rau: 0.75 }),
    stein: bild('flagstone', [1.5, 1.5], { relief: 1.4, kraft: 0.8 }),
    klinker: { mach: klinker },
    lack: { rau: 0.5 },
    // a pane as one opaque surface: dark, mirrors the sky (about 16 % straight on)
    glas: {
      schatten: false,
      mach: (S, THREE) =>
        glueht(S, new THREE.MeshStandardMaterial({ vertexColors: true, color: new THREE.Color(0.13, 0.15, 0.17), roughness: 0.06, metalness: 1, envMapIntensity: 1.1 }), 0.9), // prettier-ignore
    },
    zimmer: {
      schatten: false,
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
  return { STOFFE, MITTEL };
})();
