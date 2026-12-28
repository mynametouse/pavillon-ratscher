// ===================== bau3d: materials by name (BAUSTOFF) =====================
// The pictures are those of today's planner (the website's tex/, tree/, gbau/ …), read from `basis`; how large a picture is in metres stands in the table of the module that
// uses the name (its STOFFE), so a bag's uv in metres (bau_netz.js) fits. One material per name, made when it is first asked for.
//   const S = BAUSTOFF.neu({ THREE, basis: '../', nachher(material, name), feinheit: 4 (anisotropy) })
//   S.stoff(name) → material      S.bild(file, { farbe: true (sRGB), wiederholt: true }) → texture (one per file)
//   S.zeit({ tag: day of the year 1 … 366, nacht: 0 … 1 })      S.beiZeit(f)      what wears the season or the evening registers here, f({ tag, nacht })
//   S.fertig() → Promise: every picture asked for so far is there      S.weg()
// STOFFE (in bau_haus.js, bau_linie.js, bau_boden.js, bau_baum.js): name →
//   { tex: name in tex/ (col, nrm, orm), kachel: [width, height] of the picture in metres, dreh: radians, farbe: '#rrggbb', rau, metall, relief (1), ao (0.7), beide: both sides,
//     schatten: false (casts none), glanz: envMapIntensity, plus: { any property of MeshStandardMaterial }, mach(S, THREE, name) → a material of its own instead }
// A name with a colon (laub:apfel) falls back to the entry of its first half (laub), whose mach() sees the whole name.
export const BAUSTOFF = (() => {
  // the kind of file of each picture (viz3/manifests.json, tm.*.ext) – jpg where nothing stands
  const EXT = {
    char: 'www',
    larch: 'www',
    deck: 'jww',
    oak: 'www',
    clay: 'www',
    slate: 'www',
    concrete: 'jjw',
    gravel: 'jjj',
    lawn: 'jjj',
    forestfloor: 'jjj',
    flagstone: 'jjw', // prettier-ignore
    blacksteel: 'www',
    roofmetal: 'www',
    rooftiles: 'jjw',
    plaster_ext: 'wjw',
    bark: 'jjw',
    asphalt: 'wjw',
    pavers: 'wjw',
    paintwood: 'www',
    weatherwood: 'www', // prettier-ignore
    fibrecement: 'www',
    boxprofile: 'www',
    corrugated: 'wjw',
    barndoor: 'www',
    lawn2: 'jjw',
    needles: 'jjw',
    mossfloor: 'jjw',
    sprucebark: 'wjw',
    pinebark: 'wjw', // prettier-ignore
  };
  const datei = (n, i) => `tex/${n}_${['col', 'nrm', 'orm'][i]}.${(EXT[n] || 'jjj')[i] === 'w' ? 'webp' : 'jpg'}`;

  function neu({ THREE, basis = '../', nachher, feinheit = 4, aussen }, TAFELN = []) {
    const TAFEL = Object.assign({}, ...TAFELN),
      stoffe = new Map(),
      bilder = new Map(),
      offen = new Set(),
      horcher = [],
      jetzt = { tag: 172, nacht: 0 },
      LM = new THREE.LoadingManager(),
      TL = new THREE.TextureLoader(LM);
    function bild(file, o = {}) {
      const k = file + (o.farbe ? '|f' : '') + (o.wiederholt === false ? '|e' : '');
      let t = bilder.get(k);
      if (t) return t;
      let da;
      const p = new Promise(r => (da = r));
      offen.add(p);
      const aus = () => (offen.delete(p), da());
      const fertig = () => {
        for (const q of t.userData.kopien) q.needsUpdate = true;
        aus();
      };
      t = TL.load(basis + file, fertig, undefined, () => {
        console.warn('Bild fehlt: ' + file);
        aus();
      });
      t.userData.kopien = [];
      t.colorSpace = o.farbe ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      if (o.wiederholt !== false) t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = feinheit;
      bilder.set(k, t);
      return t;
    }
    // the same picture laid out in metres (a texture of its own that shares the image)
    function gelegt(file, o, kachel, dreh) {
      if (aussen && kachel) {
        const k = `${file}|${kachel}|${dreh || 0}`;
        if (!bilder.has(k)) bilder.set(k, aussen(file, o, kachel, dreh || 0));
        return bilder.get(k);
      }
      const t = bild(file, o);
      if (!kachel) return t;
      const k = `${file}|${kachel}|${dreh || 0}`;
      let q = bilder.get(k);
      if (!q) {
        q = t.clone();
        q.userData = {};
        if (!t.image) q.version = 0; // (not before the picture is there – fertig() above)
        t.userData.kopien.push(q);
        q.repeat.set(1 / kachel[0], 1 / kachel[1]);
        q.rotation = dreh || 0;
        bilder.set(k, q);
      }
      return q;
    }
    function mach(name) {
      const E = TAFEL[name] || TAFEL[name.split(':')[0]];
      if (!E) {
        console.warn('Stoff unbekannt: ' + name);
        return new THREE.MeshStandardMaterial({ color: 0xff00ff });
      }
      if (E.mach) return E.mach(S, THREE, name);
      const m = new THREE.MeshStandardMaterial({
        color: E.farbe || '#ffffff',
        roughness: E.rau ?? 1,
        metalness: E.metall ?? 0,
        envMapIntensity: E.glanz ?? 1,
        vertexColors: true,
        side: E.beide ? THREE.DoubleSide : THREE.FrontSide,
        ...(E.plus || {}),
      });
      if (E.tex) {
        m.map = gelegt(datei(E.tex, 0), { farbe: true }, E.kachel, E.dreh);
        m.normalMap = gelegt(datei(E.tex, 1), {}, E.kachel, E.dreh);
        m.normalScale.set(E.relief ?? 1, E.relief ?? 1);
        m.roughnessMap = m.aoMap = gelegt(datei(E.tex, 2), {}, E.kachel, E.dreh);
        m.aoMapIntensity = E.ao ?? 0.7;
      }
      return m;
    }
    const S = {
      jetzt,
      bild,
      gelegt,
      datei,
      eintrag: name => TAFEL[name] || TAFEL[name.split(':')[0]],
      stoff(name) {
        let m = stoffe.get(name);
        if (!m) {
          m = mach(name);
          m.name = name;
          if (nachher) m = nachher(m, name) || m;
          stoffe.set(name, m);
        }
        return m;
      },
      beiZeit(f) {
        horcher.push(f);
        f(jetzt);
      },
      zeit(z) {
        Object.assign(jetzt, z);
        for (const f of horcher) f(jetzt);
      },
      async fertig() {
        while (offen.size) await Promise.all([...offen]);
      },
      weg() {
        for (const m of stoffe.values()) m.dispose();
        for (const t of bilder.values()) t.dispose();
        stoffe.clear();
        bilder.clear();
        horcher.length = 0;
      },
    };
    return S;
  }
  return { neu, datei };
})();
