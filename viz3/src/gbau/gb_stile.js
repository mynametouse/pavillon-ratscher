// ===================== feat/garten-stile: named styles of a planned building instead of nine rows of switches (GBSTILE, pure) =====================
// Falko chose „alle Vorschläge“ (3.12.2026): „Stile statt neun Reihen Schalter (Lärche natur, Schwedenrot, Schwarz geflämmt …; ‚Mehr
// einstellen‘ öffnet den Rest). Varianten: sechs Fassungen des gewählten Baus als Bilder.“ – inspiration with one click, real combinations
// a carpenter would build. A style is a set of the catalogue's own options (gbau/gb_katalog.js: colour, cladding, roofing, roof form only
// where the style needs it, the kind of door and windows); it never brings a value GBKAT does not have for the type.
//   fuer(typ)        the styles offered for a type (only where the style's core options are free; none twice with the same result)
//   anwenden(it, s)  the options to set for item it ({ typ, o }) – one GBAU.setze, one undo step; values as GBKAT.opts keeps them
//   erkenne(it)      the style the item matches now, or null („eigener Stil“)
// Rules a carpenter keeps: the roofing fits the pitch (DECKUNG min/max – a green roof only up to 15°, shingles from 15°, tiles from 22°),
// glass houses keep their glass roof and walls (a style only paints the frame), a double door stays double (only glass or boards change).
import { GBKAT } from './gb_katalog.js';

export const GBSTILE = (() => {
  // the kind of door: boards or glass; a double door stays a double door
  const TUER = {
    brett: { einfach: 'einfach', glas: 'einfach', doppel: 'doppel', doppelglas: 'doppel' },
    glas: { einfach: 'glas', glas: 'glas', doppel: 'doppelglas', doppelglas: 'doppelglas' },
  };
  // the kind of windows: large glass (a band or down to the floor) or small (none, one, two)
  const FENSTER = {
    gross: { keine: 'band', eins: 'band', zwei: 'band', band: 'band', tief: 'tief' },
    klein: { keine: 'keine', eins: 'eins', zwei: 'zwei', band: 'eins', tief: 'eins' },
  };
  // the roof's colour for the small house on a chip (the materials of gbau/gb_3d.js: green scallop shingles, black felt, grey metal …)
  const DECK_HEX = {
    schindel: 0x56704b,
    pappe: 0x26231f,
    blech: 0x5d6064,
    well: 0x9a9c9e,
    ziegel: 0x9a4b3a,
    gruen: 0x6f7d46,
    glas: 0xcfe0e6,
  };
  // deck: roofings in order of preference – the first that fits the roof's pitch; dach: a roof form replaced by another
  // kern: options that make the style – it is offered only where the type has them free; glas: offered for glass houses (frame colour)
  const STILE = [
    {
      id: 'laerche',
      name: 'Lärche natur',
      text: 'Unbehandelte Lärche, senkrecht verschalt; ein Gründach, wo die Neigung es trägt, sonst grüne Schindeln.',
      farbe: 'natur',
      wand: 'deckel',
      deck: ['gruen', 'schindel', 'blech'],
      kern: ['farbe'],
      glas: true,
    },
    {
      id: 'schwedenrot',
      name: 'Schwedenrot',
      text: 'Falunrot mit weißen Kanten, senkrechte Bretter, schwarze Dachpappe, Brettertür – wie in Schweden.',
      farbe: 'rot',
      wand: 'deckel',
      deck: ['pappe'],
      tuer: 'brett',
      kern: ['farbe'],
    },
    {
      id: 'geflammt',
      name: 'Schwarz geflämmt',
      text: 'Geflämmte, schwarze Bretter waagerecht, Stehfalzblech, Glastür – modern und lange haltbar.',
      farbe: 'schwarz',
      wand: 'stulp',
      deck: ['blech', 'pappe'],
      tuer: 'glas',
      kern: ['farbe'],
      glas: true,
    },
    {
      id: 'skandi',
      name: 'Weiß skandinavisch',
      text: 'Weiß gestrichen, waagerecht verschalt, schwarzes Dach, Glastür – hell und klar.',
      farbe: 'weiss',
      wand: 'stulp',
      deck: ['pappe'],
      tuer: 'glas',
      kern: ['farbe'],
      glas: true,
    },
    {
      id: 'modern',
      name: 'Grau modern',
      text: 'Pult- oder Flachdach statt Sattel, graue Schalung senkrecht, viel Glas: Glastür und Fensterband.',
      farbe: 'grau',
      wand: 'deckel',
      dach: { sattel: 'pult' },
      deck: ['blech', 'gruen', 'pappe'],
      tuer: 'glas',
      fenster: 'gross',
      kern: ['farbe'],
      glas: true,
    },
    {
      id: 'schiefer',
      name: 'Schiefer und Holz',
      text: 'Wie im Thüringer Wald: ein schiefergraues Dach über warm lasiertem Holz, Brettertür.',
      farbe: 'honig',
      wand: 'stulp',
      deck: ['blech'],
      tuer: 'brett',
      kern: ['farbe', 'deck'],
    },
    {
      id: 'bauerngarten',
      name: 'Bauerngarten',
      text: 'Tannengrün mit weißen Kanten, waagerechte Bretter, grüne Schindeln, Brettertür – zwischen Beeten und Obst.',
      farbe: 'gruen',
      wand: 'stulp',
      deck: ['schindel', 'pappe'],
      tuer: 'brett',
      kern: ['farbe'],
      glas: true,
    },
    {
      id: 'waldhuette',
      name: 'Waldhütte',
      text: 'Blockbohlen, silbergrau verwittert, Dachpappe, Brettertür und kleine Fenster – wie eine Hütte am Waldrand.',
      farbe: 'grau',
      wand: 'block',
      deck: ['pappe'],
      tuer: 'brett',
      fenster: 'klein',
      kern: ['farbe', 'wand'],
    },
    {
      id: 'landhaus',
      name: 'Landhaus ocker',
      text: 'Ocker mit weißen Kanten, waagerechte Bretter, rote Ziegel ab 22° Neigung (sonst Dachpappe), Glastür.',
      farbe: 'ocker',
      wand: 'stulp',
      deck: ['ziegel', 'pappe'],
      tuer: 'glas',
      kern: ['farbe'],
    },
  ];
  const BY = new Map(STILE.map(s => [s.id, s]));
  const stilOf = s => (typeof s === 'string' ? BY.get(s) || null : s && BY.get(s.id) === s ? s : null);
  const fixed = T => new Set(T.fest || []);
  const styled = T => !!T && (T.kind === 'haus' || T.kind === 'offen');
  // does a roofing fit a roof form and pitch (the adviser warns otherwise)
  function passt(deck, dach, neig) {
    const dk = GBKAT.DECKUNG.find(e => e.id === deck);
    if (!dk || dach === 'pergola') return false;
    const n = dach === 'flach' ? 2 : neig;
    return n >= dk.min && n <= dk.max;
  }
  // the options a style sets on an item, kept as the catalogue keeps them (keys only where the type lets the style change something)
  function anwenden(it, s) {
    const S = stilOf(s),
      T = it && GBKAT.typ(it.typ);
    if (!S || !styled(T)) return {};
    const fest = fixed(T),
      o = it.o || {},
      cur = GBKAT.opts(it.typ, o),
      frei = k => !fest.has(k),
      v = {};
    if (frei('farbe')) v.farbe = S.farbe;
    // glass houses keep glass walls and roof: the style paints only the frame
    if (cur.wand !== 'glas') {
      if (S.wand && frei('wand')) v.wand = S.wand;
      let dach = cur.dach,
        neig = cur.neig;
      if (S.dach && S.dach[cur.dach] && frei('dach') && (T.kind === 'haus' || T.id === 'sitzpavillon')) {
        dach = v.dach = S.dach[cur.dach];
        // another roof: its usual pitch, as the catalogue gives it
        neig = v.neig = GBKAT.opts(it.typ, Object.assign({}, o, { dach, neig: undefined })).neig;
      }
      if (S.deck && frei('deck') && dach !== 'pergola') {
        const d = S.deck.find(id => passt(id, dach, neig));
        if (d) v.deck = d;
      }
      if (S.tuer && frei('tuer') && TUER[S.tuer][cur.tuer]) v.tuer = TUER[S.tuer][cur.tuer];
      if (S.fenster && frei('fenster') && FENSTER[S.fenster][cur.fenster]) v.fenster = FENSTER[S.fenster][cur.fenster];
    }
    // as the catalogue keeps them (a double door on a narrow front becomes a single one, a porch keeps a mono-pitch roof gentle …)
    const full = GBKAT.opts(it.typ, Object.assign({}, o, v)),
      r = {};
    for (const k of Object.keys(v)) r[k] = full[k];
    return r;
  }
  // a style is offered where its core options are free; none that would give the same as one before it (checked on the type's defaults)
  const FUER = new Map();
  function fuer(typ) {
    if (FUER.has(typ)) return FUER.get(typ);
    const T = GBKAT.typ(typ),
      L = [];
    if (styled(T)) {
      const fest = fixed(T),
        glas = GBKAT.opts(typ, {}).wand === 'glas',
        seen = new Set();
      for (const S of STILE) {
        if (S.kern.some(k => fest.has(k)) || (glas && !S.glas)) continue;
        const k = JSON.stringify(anwenden({ typ, o: {} }, S));
        if (k === '{}' || seen.has(k)) continue;
        seen.add(k);
        L.push(S);
      }
    }
    FUER.set(typ, L);
    return L;
  }
  // the style the item has now: every option the style would set is set so already
  function erkenne(it) {
    const T = it && GBKAT.typ(it.typ);
    if (!T) return null;
    const cur = GBKAT.opts(it.typ, it.o || {});
    for (const S of fuer(it.typ)) {
      const v = anwenden(it, S),
        ks = Object.keys(v);
      if (ks.length && ks.every(k => v[k] === cur[k])) return S;
    }
    return null;
  }
  // nothing changed from the catalogue's own look (size and place aside)
  const LOOK = ['farbe', 'wand', 'deck', 'dach', 'neig', 'first', 'tuer', 'tuerpos', 'fenster', 'veranda'];
  function katalog(it) {
    const T = it && GBKAT.typ(it.typ);
    if (!T) return false;
    const cur = GBKAT.opts(it.typ, it.o || {});
    return LOOK.every(k => cur[k] === T.def[k]);
  }
  // what a chip shows: wall, trim, roof colour and roof form the item would have in that style (null: as it is now)
  function muster(it, s) {
    const T = it && GBKAT.typ(it.typ);
    if (!T) return null;
    const o = Object.assign({}, it.o || {}, s ? anwenden(it, s) : {}),
      f = GBKAT.opts(it.typ, o),
      F = GBKAT.FARBEN.find(e => e.id === f.farbe) || GBKAT.FARBEN[0];
    return {
      wand: F.hex,
      trim: F.trim,
      dach: f.dach,
      deck: DECK_HEX[f.deck] ?? DECK_HEX.pappe,
      glas: f.wand === 'glas',
      offen: T.kind === 'offen',
    };
  }
  const hex = n => '#' + (n >>> 0).toString(16).padStart(6, '0');
  // a small house in the style's colours (inline SVG for a chip; the roof follows the roof form)
  function bild(m, w = 26, h = 20) {
    if (!m) return '';
    const roof =
      m.dach === 'sattel'
        ? '<path d="M1.5 9.5 13 2l11.5 7.5z"/>'
        : m.dach === 'pult'
          ? '<path d="M2.5 9.5 23.5 4.5v5z"/>'
          : m.dach === 'pergola'
            ? '<path d="M2 8h22v1.6H2zM5 6.4h2v1.6H5zM12 6.4h2v1.6h-2zM19 6.4h2v1.6h-2z"/>'
            : '<path d="M3 7.5h20v2H3z"/>';
    const body = m.offen
      ? `<path d="M5 9.5h2v9.5H5zM19 9.5h2v9.5h-2z" fill="${hex(m.wand)}"/>`
      : m.glas
        ? `<rect x="5" y="9.5" width="16" height="9.5" fill="#cfe3ea" stroke="${hex(m.wand)}" stroke-width="1.6"/><path d="M13 9.5v9.5" stroke="${hex(m.wand)}" stroke-width="1.2"/>`
        : `<rect x="5" y="9.5" width="16" height="9.5" fill="${hex(m.wand)}" stroke="${hex(m.trim)}" stroke-width="1.1"/><rect x="11" y="12.5" width="4" height="6.5" fill="${hex(m.trim)}" opacity=".85"/>`;
    return `<svg class="gg-stile-sw" width="${w}" height="${h}" viewBox="0 0 26 20" aria-hidden="true"><g fill="${hex(m.deck)}">${roof}</g>${body}</svg>`;
  }
  // ---------------- age: neu – vergraut – bemoost (Falko's proposal 5: „Alter einstellbar“) ----------------
  // The option o.alter of houses and open buildings (gbau/gb_katalog.js keeps it); GB3D.mat gives an aged thing a twin of each material
  // with the colour from alterFarbe – the same shader, made once per material and age (gbau/gb_3d.js, alt).
  const ALTER = [
    { id: 'neu', name: 'neu', text: 'Wie frisch gebaut.' },
    {
      id: 'grau',
      name: 'vergraut',
      text: 'Nach ein paar Jahren in Sonne und Regen: rohes Holz silbergrau, Farbe verblasst.',
    },
    {
      id: 'moos',
      name: 'bemoost',
      text: 'Lange feucht und im Schatten: das Holz dunkler, Moos auf dem Dach und am Fuß der Wände.',
    },
  ];
  // what ages: the boards outside, their trim, the frame's timber; the roofings (a green roof and glass stay as they are)
  const DACHE = new Set(['dach_schindel', 'dach_pappe', 'dach_blech', 'dach_well', 'dach_ziegel']),
    METALL = new Set(['dach_blech', 'dach_well']),
    // untreated or glazed wood turns silver; a paint only fades
    ROH = new Set(['natur', 'honig', 'grau']);
  const lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const mal = (a, f) => [a[0] * f[0], a[1] * f[1], a[2] * f[2]];
  // the aged colour of one material: c its colour (linear RGB, as three keeps it), key its key in GB3D, o the thing's options (farbe,
  // alter), textured: the colour multiplies a picture (boards, tiles …). V20p: untreated boards outside become the photo of weathered
  // boards (gbau/gb_3d.js alt) – their colour here is the mean of weathered larch (silver grey with a little brown; damp and darker when
  // bemoost); paint fades and turns chalky, when bemoost dull and darker; felt pales, shingles and tiles lose some colour. The moss itself
  // is drawn by the shader (core/assets.js grime), in patches – not a green tint. Metal roofs stay as they are.
  // → [r, g, b] or null (this material does not age)
  function alterFarbe(c, key, o, textured) {
    const a = o && o.alter;
    if ((a !== 'grau' && a !== 'moos') || !Array.isArray(c)) return null;
    const moos = a === 'moos',
      grey = (t, f) => mal(mix(c, [lum(c), lum(c), lum(c)], t), f);
    if (key === 'fassV' || key === 'fassH') {
      if (ROH.has(o.farbe)) return moos ? [0.165, 0.162, 0.128] : [0.272, 0.256, 0.222];
      return moos ? grey(0.32, [0.82, 0.84, 0.78]) : grey(0.3, [1.07, 1.07, 1.07]);
    }
    // the trim of untreated wood is untreated too: it weathers like the boards (a little lighter: planed, narrower)
    if (key === 'trim' && ROH.has(o.farbe)) return moos ? [0.182, 0.178, 0.142] : [0.3, 0.285, 0.25];
    if (key === 'trim') return moos ? grey(0.35, [0.8, 0.82, 0.76]) : grey(0.3, [1.04, 1.04, 1.03]);
    if (key === 'holz') return moos ? grey(0.7, [0.72, 0.74, 0.7]) : grey(0.75, [0.96, 1, 1.07]);
    if (DACHE.has(key)) {
      if (METALL.has(key)) return null;
      if (key === 'dach_pappe') return grey(0.6, moos ? [1.25, 1.27, 1.22] : [1.55, 1.55, 1.55]);
      if (key === 'dach_ziegel') return grey(moos ? 0.25 : 0.2, moos ? [0.86, 0.87, 0.84] : [0.94, 0.94, 0.94]);
      return grey(0.3, moos ? [0.9, 0.92, 0.88] : [1.06, 1.06, 1.06]);
    }
    return null;
  }
  // „Varianten“: n versions of a planned thing for pictures – other styles in its own size first, then the catalogue's other sizes
  // (klein / mittel / groß …) each in another style; none as the thing is now, none twice. → [{ id, stil, gr, name, vals }], vals for
  // one GBAU.setze (one undo step).
  function varianten(it, n = 6) {
    const T = it && GBKAT.typ(it.typ);
    if (!T || !styled(T)) return [];
    const o = it.o || {},
      cur = GBKAT.opts(it.typ, o),
      jetzt = erkenne(it),
      L = fuer(it.typ).filter(S => S !== jetzt),
      gr = (T.gr || []).filter(g => Math.abs(g[1] - cur.w) > 0.05 || Math.abs(g[2] - cur.d) > 0.05),
      out = [],
      seen = new Set([JSON.stringify(cur)]);
    const add = (S, g) => {
      if (out.length >= n) return;
      const v = Object.assign({}, S ? anwenden(it, S) : {});
      if (g) {
        v.w = g[1];
        v.d = g[2];
        if (g[3]) v.h = g[3];
      }
      const full = GBKAT.opts(it.typ, Object.assign({}, o, v)),
        k = JSON.stringify(full);
      if (!Object.keys(v).length || seen.has(k)) return;
      seen.add(k);
      for (const q of Object.keys(v)) v[q] = full[q];
      out.push({
        id: (S ? S.id : 'so') + (g ? '@' + g[0] : ''),
        stil: S ? S.id : null,
        gr: g ? g[0] : null,
        name: (S ? S.name : 'dieser Stil') + (g ? ' · ' + g[0] : ''),
        vals: v,
      });
    };
    const nGr = Math.min(gr.length, 2),
      nSt = Math.max(0, n - nGr);
    L.slice(0, nSt).forEach(S => add(S, null));
    gr.slice(0, nGr).forEach((g, i) => add(L[nSt + i] || L[i] || null, g));
    // fewer than n (few styles or sizes): more pairs of style and size
    for (let i = 0; out.length < n && i < (L.length + 1) * Math.max(1, gr.length); i++)
      add(L[i % Math.max(1, L.length)] || null, gr.length ? gr[i % gr.length] : null);
    return out;
  }
  return {
    STILE,
    TUER,
    FENSTER,
    DECK_HEX,
    fuer,
    anwenden,
    erkenne,
    katalog,
    muster,
    bild,
    passt,
    varianten,
    ALTER,
    alterFarbe,
    stil: id => BY.get(id) || null,
  };
})();
if (typeof window !== 'undefined') window.GBSTILE = GBSTILE;
