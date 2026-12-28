"""Whole gardens for any plot (docs/features/entwurf.md, docs/planer/entwuerfe.md): the design engine of viz3/src/entwurf/, its window, and what puts both into the shelf
„Gärten“ (viz3/src/grund/entwurf_ein.js on the page, viz3/src/grund/entwuerfe/entw_motor.js there and in the worker that draws gardens beside the page)."""
_M = 'raster schnitt worte lage form plan konzept pflanzung guete fragen ecken . bild dinge fenster'.split()
_P = ['gbau/gb_form.js'] + ['entwurf/entwurf.js' if m == '.' else f'entwurf/entwurf_{m}.js' for m in _M]
DAZU = {_P[i]: _P[i - 1] for i in range(1, len(_P))}
DAZU['grund/entwuerfe/entw_motor.js'] = 'gg/gg_ideen.js'
DAZU['grund/entwurf_ein.js'] = 'grund/entwuerfe/entw_motor.js'
TEXT = {
    # a form reaches 80 m from its middle: on a big plot the first look at it must not be taken from the middle of the plot (a thing 90 m away was not laid at all)
    'gbau/gb_form.js': [
        ("    const az = o.az ?? 90,\n      roh = eigen({ x: 0, y: 0, az }, L),\n      f0 = ",
         "    const az = o.az ?? 90,\n      an = { x: 0, y: 0, az };\n    let roh = eigen(an, L);\n"
         "    if (roh.some(q => Math.abs(q[0]) > 80 || Math.abs(q[1]) > 80)) {\n"
         "      const K = kasten(L);\n      Object.assign(an, { x: (K[0] + K[1]) / 2, y: (K[2] + K[3]) / 2 });\n      roh = eigen(an, L);\n    }\n"
         "    const f0 = "),
        ("      m = welt({ x: 0, y: 0, az }, [[(K0[0] + K0[1]) / 2, (K0[2] + K0[3]) / 2]])[0],\n",
         "      m = welt(an, [[(K0[0] + K0[1]) / 2, (K0[2] + K0[3]) / 2]])[0],\n"),
    ],
    'gbau/gb_ideen.js': [
        ("    bau,\n    zufall,\n", "    bau,\n    summe, // (what a thing costs)\n    zufall,\n"),
    ],
    # the gardens are drawn beside the page. Each comes when it is ready; what a click waits for goes first, the pictures of the ready-made ones come after them
    'lazy/entwurf.js': [
        ("import '../gbau/gb_innen.js';\n", "import '../gbau/gb_innen.js';\nimport { ENTWMOTOR } from '../grund/entwuerfe/entw_motor.js';\n"),
        ("export async function mach(o, sende) {\n",
         "let gefragt = 0; // (a newer question ends the one before)\n"
         "async function vorschlaege(o, sende) {\n"
         "  const { klima, boden, ...q } = o.vorschlaege;\n"
         "  gefragt = o.nr;\n"
         "  globalThis.GRUNDSTUECK = { ort: site.ort, klima, boden };\n"
         "  LAUF.set(o.nr, 1.5);\n"
         "  try {\n"
         "    const alle = await ENTWMOTOR.lauf(site, { ...q, db }, z => {\n"
         "      // (all are drawn: the pictures of the ready-made ones come before what these cost)\n"
         "      if (z.reihe) LAUF.set(o.nr, 1.1);\n"
         "      sende({ nr: o.nr, mehr: true, ...z });\n"
         "    }, async () => {\n"
         "      await schau();\n"
         "      while (Math.max(...LAUF.values()) > LAUF.get(o.nr)) await luft(15);\n"
         "      return gefragt === o.nr;\n"
         "    });\n"
         "    return alle ? { nr: o.nr, ende: true } : { nr: o.nr, weg: true };\n"
         "  } finally {\n"
         "    LAUF.delete(o.nr);\n"
         "  }\n"
         "}\n"
         "export async function mach(o, sende) {\n"),
        ("  if (o.preise) return preise(o, sende);\n", "  if (o.preise) return preise(o, sende);\n  if (o.vorschlaege) return vorschlaege(o, sende);\n"),
    ],
    'gbau/gb_entwurf.js': [
        ("  GBIDEEN.neben = zeichne;\n",
         "  // the design engine's gardens for the plot q (grund/entwurf_ein.js): je({ karten, rest, reihe? }) as they come → true: all of them, false: a newer question came,\n"
         "  // null: no worker, the page draws them itself\n"
         "  async function vorschlaege(q, was, je) {\n"
         "    while (bereit(q)) {\n"
         "      const w = W,\n"
         "        m = await new Promise(r => frag({ vorschlaege: was }, m => (m.mehr ? je(m) : r(m))));\n"
         "      bald();\n"
         "      if (!m.fehler) return !m.weg;\n"
         "      if (W === w) break; // (a mistake in the drawing itself; one that was silent is replaced, and the new one is asked for all of them again)\n"
         "    }\n"
         "    return null;\n"
         "  }\n"
         "  GBIDEEN.neben = zeichne;\n"),
        ("    preise,\n    get stand() {", "    preise,\n    vorschlaege,\n    get stand() {"),
    ],
    # … and are the first cards of the shelf
    'gg/gg_ideen.js': [
        ("    } else if (window.GGFERTIG && !window.GGFERTIG.vor()) {\n",
         "    } else if (window.ENTEIN && !window.ENTEIN.vor()) {\n    } else if (window.GGFERTIG && !window.GGFERTIG.vor()) {\n"),
        ("    const out = window.GGFERTIG ? window.GGFERTIG.karten() : []; // natur-ideen\n",
         "    const out = [...(window.ENTEIN ? window.ENTEIN.karten() : []), ...(window.GGFERTIG ? window.GGFERTIG.karten() : [])];\n"),
        ("      (window.GGFERTIG ? window.GGFERTIG.kopf() : '') +", "      (window.ENTEIN ? window.ENTEIN.kopf() : '') +\n      (window.GGFERTIG ? window.GGFERTIG.kopf() : '') +"),
        ("    if (window.GGFERTIG && window.GGFERTIG.klick(t)) return;\n",
         "    if (window.ENTEIN && window.ENTEIN.klick(t)) return;\n    if (window.GGFERTIG && window.GGFERTIG.klick(t)) return;\n"),
    ],
}
