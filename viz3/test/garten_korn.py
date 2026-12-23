# garten-realismus (V21d): gravel, mulch, soil and sand have grain – checks in the browser.
# Falko, 10.12.2026: „noch nicht echt genug“ – Boden, Material. Before: plain colours (a gravel seat read as a painted board).
#   - the surfaces of a gravel area, a seat, a fire place, a perennial bed (bark mulch), a vegetable bed (soil) and a sandpit carry a
#     small picture drawn in the browser, half a metre a repeat, in the colour the surface had
#   - no new shader program (a plain material with a picture: the shingle roofs' program)
#   - the fire place's ring is of rounded field stones
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9078 --serve garten_korn
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('garten_korn')
ck = lib.Checks('garten_korn')

HELP = """window.KO = {
  // the materials of a thing by key: name, has a picture (its size, repeat, mean colour 0…255), the colour, its program
  teile(id) { const L = GB3D.LIVE.get(id), o = {}; if (!L) return null; const ms = []; L.group.traverse(x => { if (x.isMesh) ms.push(x); });
    const by = new Map(); L.B.parts.forEach(p => by.set(p.m, (by.get(p.m) || 0) + 1));
    for (const me of ms) { const m = me.material; if (!m || !m.name || !/^korn:/.test(m.name)) continue; const t = m.map, im = t && t.image; let mean = null;
      if (im) { const q = im.getContext('2d').getImageData(0, 0, im.width, im.height).data; let r = 0, g = 0, b = 0, lo = 255, hi = 0; for (let i = 0; i < q.length; i += 4) { r += q[i]; g += q[i + 1]; b += q[i + 2]; const l = (q[i] + q[i + 1] + q[i + 2]) / 3; lo = Math.min(lo, l); hi = Math.max(hi, l); }
        const n = q.length / 4; mean = [Math.round(r / n), Math.round(g / n), Math.round(b / n), Math.round(lo), Math.round(hi)]; }
      const P = GAME.R.properties.get(m), uv = me.geometry.attributes.uv, p = me.geometry.attributes.position; let u0 = 1e9, u1 = -1e9, x0 = 1e9, x1 = -1e9;
      for (let i = 0; i < uv.count; i++) { u0 = Math.min(u0, uv.getX(i)); u1 = Math.max(u1, uv.getX(i)); x0 = Math.min(x0, p.getX(i)); x1 = Math.max(x1, p.getX(i)); }
      o[m.name] = { bild: im ? [im.width, im.height] : null, rep: t ? [t.repeat.x, t.repeat.y] : null, mean, farbe: m.color.getHex(), prog: P && P.currentProgram ? P.currentProgram.id : null, uv: +(u1 - u0).toFixed(2), breite: +(x1 - x0).toFixed(2), cast: me.castShadow }; }
    return o; },
  glatt(id, key) { const L = GB3D.LIVE.get(id), e = (L.own || []).find(e => e.m === key); let g = e ? e.g : null; const M = GB3D.mat(key, {}); if (!g) L.group.traverse(x => { if (x.isMesh && x.material === M) g = x.geometry; });
    if (!g) return null; const n = g.attributes.normal; let s = 0, t = 0; for (let i = 0; i + 2 < n.count; i += 3) { t++; if (Math.abs(n.getX(i) - n.getX(i + 1)) + Math.abs(n.getY(i) - n.getY(i + 1)) + Math.abs(n.getZ(i) - n.getZ(i + 2)) > 1e-3) s++; } return +(s / t).toFixed(2); },
}"""

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='schnell')
    lib.garten(pg, port, '?gg')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    try:
        E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-site')")
        E(HELP)
        E("KERN.scenario('gartenbau').run()")
        steps(10)
        time.sleep(1.0)
        E("CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 13 * 60; DN.update(true)")
        E("GAME.orbit(250, 30, 9, [-9, 7, 0.3])")
        steps(10)
        E("GAME.shot()")
        KEYS = "GAME.R.info.programs.map(p => p.id)"
        p0 = set(J(KEYS))
        ids = {}
        for typ, x, y in (('feuerstelle', -12, 9), ('sitzplatz', -8, 10), ('kies', -5, 6.5), ('stauden', -12, 5), ('gemuese', -8, 4.5), ('sandkasten', -4, 10)):
            ids[typ] = E(f"GBAU.add('{typ}', {x}, {y}, {{}})")
        steps(10)
        E("GG.waehle(null)")
        steps(6)
        E("GAME.shot()")
        T = {k: J(f"KO.teile({v})") for k, v in ids.items()}
        alle = {k + '/' + n: m for k, t in T.items() for n, m in t.items()}
        ck('gravel (fire place, seat, gravel area), bark mulch (perennial bed), soil (vegetable bed) and sand (sandpit) carry a picture',
           all(any(n == want for n in T[typ]) for typ, want in (('feuerstelle', 'korn:kies'), ('sitzplatz', 'korn:kies'), ('kies', 'korn:kies'), ('stauden', 'korn:mulch'), ('gemuese', 'korn:erde'), ('sandkasten', 'korn:sand')))
           and all(m['bild'] == [256, 256] and m['rep'] == [2, 2] and m['farbe'] == 0xffffff for m in alle.values()), json.dumps({k: [m['bild'], m['rep']] for k, m in alle.items()}))
        # the pictures: a grain (light and dark parts), in the colour the plain surface had (its mean within a fifth)
        SOLL = {'korn:kies': None, 'korn:mulch': (0x4f, 0x3a, 0x2a), 'korn:erde': (0x5a, 0x48, 0x38), 'korn:sand': (0xd9, 0xc7, 0x9a)}
        nah = lambda m, c: all(abs(m[i] - c[i]) <= max(14, c[i] * 0.22) for i in range(3))
        ck('each picture has grain – light and dark parts – and keeps the surface’s colour: brown mulch, dark soil, light sand, grey gravel',
           all(m['mean'] and m['mean'][4] - m['mean'][3] > (18 if 'sand' in k else 45) for k, m in alle.items())
           and all(nah(m['mean'], SOLL[k.split('/')[1]]) for k, m in alle.items() if SOLL[k.split('/')[1]])
           and all(abs(m['mean'][0] - m['mean'][2]) < 40 and 95 < m['mean'][0] < 210 for k, m in alle.items() if k.endswith('korn:kies')), json.dumps({k: m['mean'] for k, m in alle.items()}))
        p1 = J(KEYS)
        neu = [p for p in p1 if p not in p0]
        progs = {m['prog'] for m in alle.values()}
        ck('no new shader program for the pictures: all of them draw with one program that was there before', len(progs) == 1 and None not in progs and not (progs & set(neu)), json.dumps([sorted(progs), neu]))
        F = T['feuerstelle']['korn:kies']
        ck('the fire place’s round bed of gravel: its picture runs in metres (as wide as the bed)', abs(F['uv'] - F['breite']) < 0.02 and F['breite'] > 2, json.dumps(F))
        g = J(f"KO.glatt({ids['feuerstelle']}, 'ofenstein')")
        n_ring = J(f"GB3D.LIVE.get({ids['feuerstelle']}).B.parts.filter(p => p.m === 'ofenstein' && p.knorrig != null).length")
        ck('the fire ring: thirteen rounded field stones, smooth', n_ring == 13 and g is not None and g > 0.9, json.dumps([n_ring, g]))
        lib.page_shot(pg, OUT, 'a_flaechen')
        E("GAME.orbit(250, 24, 4.5, [-12, 9, 0.3])")
        steps(8)
        E("GAME.shot()")
        lib.page_shot(pg, OUT, 'b_feuerstelle')
        E("GAME.orbit(200, 28, 6, [-10, 4.8, 0.3])")
        steps(8)
        E("GAME.shot()")
        lib.page_shot(pg, OUT, 'c_beete')
    except Exception as ex:
        ck('the test ran to its end', False, repr(ex)[:300])
        try:
            lib.page_shot(pg, OUT, 'x_fehler')
        except Exception:
            pass
    ck.errors(errs, ignore=('Texture marked for update', 'Failed to load resource'))
sys.exit(ck.done())
