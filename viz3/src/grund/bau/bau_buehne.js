// ===================== bau3d: a stage to look at a property (BUEHNE) =====================
// Light, sky and tone mapping of today's planner (garden/env.js, render/modes.js: the same sky photos, image lights and sun by the time of day), and a camera that goes round a
// point. For the probe page and for anything small that has to show a property without the big program. It draws only when something has changed (S.neu()).
//   const S = BUEHNE.neu({ THREE, RGBELoader, wo: element, basis: '../', schatten: 2048 })
//     S.scene, S.kamera, S.R     S.licht('tag' | 'abendsonne' | 'daemmerung' | 'nacht') → Promise     S.blick({ az, el, weit, ziel: [x, y, z] }) – as a bird: az where it stands
//     S.schau(m): half the width of the shadow's box around the target     S.neu(schatten): draw again     S.male(): draw at once     S.beiLicht(f): f({ name, nacht })
export const BUEHNE = (() => {
  const D = Math.PI / 180;
  // (render/modes.js MODES; hdri/ and sky/ from viz3/manifests.json: where the sun stands in the pictures)
  const LICHT = {
    tag: { az: 228, el: 46, sonne: 3.6, farbe: 0xfff4e2, hemi: 0.18, umwelt: 1, belichtung: 1.22, dunst: [0.633, 0.68, 0.826], bild: 'day', u: 0.6001, nacht: 0 }, // prettier-ignore
    abendsonne: { az: 246, el: 11, sonne: 3.8, farbe: 0xffc98e, hemi: 0.16, umwelt: 0.85, belichtung: 1.3, dunst: [0.934, 0.763, 0.661], bild: 'gold', u: 0.6069, nacht: 0.25 }, // prettier-ignore
    daemmerung: { az: 262, el: 1.5, sonne: 0.8, farbe: 0xff9658, hemi: 0.08, umwelt: 0.75, belichtung: 1.5, dunst: [0.557, 0.357, 0.424], bild: 'dusk', u: 0.604, nacht: 1 }, // prettier-ignore
    nacht: { az: 200, el: 38, sonne: 0.16, farbe: 0x9fb4ff, hemi: 0.05, umwelt: 0.07, belichtung: 1.5, dunst: [0.02, 0.025, 0.045], bild: 'dusk', u: 0.604, nacht: 1, himmel: 0.05 }, // prettier-ignore
  };
  // the finish of today's picture after tone mapping – more colour, a little more contrast (render/render.js gradePass with render/stimmung_rein.js on a clear day). In three's own
  // last lines instead of a pass of its own; at dusk and at night (exposed longer: LICHT.belichtung) hardly any of it, or the dark would turn black
  const SCHLIFF = `
#if defined( TONE_MAPPING )
  { float k = clamp( ( 1.5 - toneMappingExposure ) * 3.6, 0.0, 1.0 ); // schliff
    vec3 x = ( 1.0 + 0.03 * k ) * gl_FragColor.rgb;
    gl_FragColor.rgb = clamp( ( mix( vec3( dot( x, vec3( 0.2126, 0.7152, 0.0722 ) ) ), x, 1.0 + 0.19 * k ) - 0.5 ) * ( 1.06 + 0.07 * k ) + 0.5, 0.0, 1.0 ); }
#endif`;
  function neu({ THREE, RGBELoader, wo, basis = '../', schatten = 2048, antialias = true }) {
    if (!THREE.ShaderChunk.colorspace_fragment.includes('schliff')) THREE.ShaderChunk.colorspace_fragment += SCHLIFF;
    const R = new THREE.WebGLRenderer({ antialias, powerPreference: 'high-performance' }),
      scene = new THREE.Scene(),
      kamera = new THREE.PerspectiveCamera(42, 1, 0.3, 6000),
      sonne = new THREE.DirectionalLight(0xffffff, 3),
      hemi = new THREE.HemisphereLight(0xcfe0f2, 0x7c786a, 0.2),
      pmrem = new THREE.PMREMGenerator(R),
      umwelt = {},
      horcher = [];
    R.shadowMap.enabled = true;
    R.shadowMap.type = THREE.PCFSoftShadowMap;
    R.shadowMap.autoUpdate = false;
    R.toneMapping = THREE.AgXToneMapping;
    R.info.autoReset = false;
    R.domElement.style.cssText = 'display:block;width:100%;height:100%;touch-action:none;cursor:grab';
    wo.appendChild(R.domElement);
    sonne.castShadow = true;
    sonne.shadow.mapSize.set(schatten, schatten);
    sonne.shadow.bias = -0.0004;
    sonne.shadow.radius = 2.5;
    scene.add(sonne, sonne.target, hemi);
    scene.fog = new THREE.FogExp2(0xdfe4e6, 0.0011);
    // the sky photo (upper 0.56 of the round picture, per channel log2-encoded)
    const himmelU = {
      tSky: { value: null },
      off: { value: 0 },
      gain: { value: 1 },
      boden: { value: new THREE.Color() },
    };
    const himmel = new THREE.Mesh(
      new THREE.SphereGeometry(4000, 48, 24),
      new THREE.ShaderMaterial({
        uniforms: himmelU,
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `uniform sampler2D tSky; uniform float off, gain; uniform vec3 boden; varying vec3 vP;
        void main(){ vec3 d = normalize(vP); float u = fract(atan(d.z, d.x) * 0.15915494 + 0.5 - off), th = acos(clamp(d.y, -1.0, 1.0));
          float v = 1.0 - min(th / (3.14159265 * 0.56), 1.0); vec3 c = exp2(-5.0 + texture2D(tSky, vec2(u, clamp(v, 0.003, 0.997))).rgb * 8.0);
          c = mix(c, boden, smoothstep(0.05, -0.02, d.y)); gl_FragColor = vec4(c * gain, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
      })
    );
    himmel.renderOrder = -10;
    himmel.frustumCulled = false;
    himmel.onBeforeRender = (r, s, c) => himmel.matrixWorld.copyPosition(c.matrixWorld);
    scene.add(himmel);
    const richtung = new THREE.Vector3(0, 1, 0),
      ziel = new THREE.Vector3(),
      B = { az: 200, el: 24, weit: 42, ziel: [0, 0, 1.5] };
    let kasten = 34,
      dran = 0,
      name = '';

    function sonneHin() {
      const L = LICHT[name] || LICHT.tag;
      richtung.set(
        Math.sin(L.az * D) * Math.cos(L.el * D),
        Math.sin(L.el * D),
        -Math.cos(L.az * D) * Math.cos(L.el * D)
      );
      const c = sonne.shadow.camera,
        weit = 60 + kasten * 2.2;
      sonne.target.position.set(S.mitte[0], S.mitte[2], -S.mitte[1]);
      sonne.position.copy(sonne.target.position).addScaledVector(richtung, weit);
      c.left = c.bottom = -kasten;
      c.right = c.top = kasten;
      c.near = 1;
      c.far = weit * 2 + 40;
      c.updateProjectionMatrix();
      sonne.shadow.normalBias = 0.0016 * kasten;
      sonne.target.updateMatrixWorld();
      R.shadowMap.needsUpdate = true;
    }
    async function bildlicht(bild) {
      if (umwelt[bild]) return umwelt[bild];
      const j = await (await fetch(`${basis}hdri/${bild}_1k.hdr.json`)).json(),
        roh = atob(j.b64.slice(j.b64.indexOf(',') + 1)),
        u8 = new Uint8Array(roh.length);
      for (let i = 0; i < roh.length; i++) u8[i] = roh.charCodeAt(i);
      const img = new RGBELoader().setDataType(THREE.FloatType).parse(u8.buffer),
        d = img.data;
      // the sun itself shines through the light that casts shadows
      for (let i = 0; i < d.length; i += 4) {
        const l = Math.max(d[i], d[i + 1], d[i + 2]);
        if (l > 6) for (let k = 0; k < 3; k++) d[i + k] *= 6 / l;
      }
      const t = new THREE.DataTexture(d, img.width, img.height, THREE.RGBAFormat, THREE.FloatType);
      t.colorSpace = THREE.LinearSRGBColorSpace;
      t.flipY = true;
      t.mapping = THREE.EquirectangularReflectionMapping;
      t.needsUpdate = true;
      const rt = pmrem.fromEquirectangular(t);
      t.dispose();
      const h = await new THREE.TextureLoader().loadAsync(`${basis}sky/${bild}_hq.jpg`);
      h.colorSpace = THREE.NoColorSpace;
      h.generateMipmaps = false;
      h.minFilter = THREE.LinearFilter;
      h.wrapS = THREE.RepeatWrapping;
      return (umwelt[bild] = { licht: rt.texture, himmel: h });
    }
    const S = {
      R,
      scene,
      kamera,
      sonne,
      mitte: [0, 0, 0],
      LICHT,
      async licht(n) {
        const L = LICHT[n] || LICHT.tag,
          u = await bildlicht(L.bild);
        name = n;
        const phi = Math.atan2(-Math.cos(L.az * D), Math.sin(L.az * D));
        scene.environment = u.licht;
        scene.environmentRotation.set(0, -(phi - 2 * Math.PI * (L.u - 0.5)), 0);
        scene.environmentIntensity = L.umwelt;
        himmelU.tSky.value = u.himmel;
        himmelU.off.value = phi / (2 * Math.PI) + 0.5 - L.u;
        himmelU.gain.value = L.himmel ?? 1;
        himmelU.boden.value.setRGB(...L.dunst).multiplyScalar(0.9 / (L.himmel ?? 1) > 1.5 ? 1 : 0.9);
        scene.fog.color.setRGB(...L.dunst).multiplyScalar(0.9);
        sonne.color.set(L.farbe);
        sonne.intensity = L.sonne;
        hemi.intensity = L.hemi;
        R.toneMappingExposure = L.belichtung;
        sonneHin();
        for (const f of horcher) f({ name, nacht: L.nacht });
        S.neu(true);
      },
      beiLicht(f) {
        horcher.push(f);
      },
      schau(m, mitte) {
        kasten = m;
        if (mitte) S.mitte = mitte;
        sonneHin();
        S.neu(true);
      },
      blick(b) {
        Object.assign(B, b);
        const [x, y, z] = B.ziel,
          c = Math.cos(B.el * D) * B.weit;
        ziel.set(x, z, -y);
        kamera.position.set(x + Math.sin(B.az * D) * c, z + Math.sin(B.el * D) * B.weit, -(y + Math.cos(B.az * D) * c));
        kamera.lookAt(ziel);
        S.neu();
        return B;
      },
      groesse(b = wo.clientWidth, h = wo.clientHeight, dichte = Math.min(devicePixelRatio || 1, 1.5)) {
        R.setPixelRatio(dichte);
        R.setSize(b, h, false);
        kamera.aspect = b / h;
        kamera.updateProjectionMatrix();
        S.neu();
      },
      male() {
        dran = 0;
        R.info.reset();
        R.render(scene, kamera);
      },
      neu(schatten) {
        if (schatten) R.shadowMap.needsUpdate = true;
        if (!dran && !S.still) dran = requestAnimationFrame(S.male);
      },
      still: false,
    };
    return S;
  }
  return { neu, LICHT };
})();
