# garten-realismus (V21b): the garden pond in the garden mode – checks in the browser.
# Falko, 10.12.2026: „noch nicht echt genug“ – Boden und Wasser. Before: a flat turquoise disc with twenty-sided grey balls round it.
#   - the water is still and dark with the sky in it: drawn with the brook's program (no new one), a material of its own, opaque
#   - its three discs lie flat at one height (no rim of one in the other), their picture runs through in metres
#   - a band of pebbles round the water, rounded field stones of three greys on the water line – smooth, each its own shape
#   - on falling ground the whole pond lies level (water, bank, stones, reeds), the dam below
#   - the hot tub's water is the same still water
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9077 --serve garten_teich
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('garten_teich')
ck = lib.Checks('garten_teich')

HELP = """window.TE = {
  // the pond's meshes by material key: vertices, height range, the material
  teile(id) { const L = GB3D.LIVE.get(id), o = {}; if (!L) return null; const ms = []; L.group.traverse(x => { if (x.isMesh) ms.push(x); });
    L.own.forEach(e => { const p = e.g.attributes.position; let lo = 1e9, hi = -1e9; for (let i = 0; i < p.count; i++) { lo = Math.min(lo, p.getY(i)); hi = Math.max(hi, p.getY(i)); }
      const me = ms.find(x => x.geometry === e.g), m = me && me.material;
      o[e.m] = { tris: p.count / 3, lo: +lo.toFixed(3), hi: +hi.toFixed(3), cast: !!(me && me.castShadow), name: m ? m.name : null }; });
    return o; },
  wasser(id) { const L = GB3D.LIVE.get(id), e = L.own.find(e => e.m === 'w_wasser'); let me = null; L.group.traverse(x => { if (x.isMesh && x.geometry === e.g) me = x; });
    const m = me.material, uv = e.g.attributes.uv, p = e.g.attributes.position; let u0 = 1e9, u1 = -1e9, x0 = 1e9, x1 = -1e9, bad = 0;
    for (let i = 0; i < uv.count; i++) { u0 = Math.min(u0, uv.getX(i)); u1 = Math.max(u1, uv.getX(i)); x0 = Math.min(x0, p.getX(i)); x1 = Math.max(x1, p.getX(i)); if (Math.abs(uv.getX(i) - p.getX(i) / 1.2) > 1e-4 || Math.abs(uv.getY(i) + p.getZ(i) / 1.2) > 1e-4) bad++; }
    let bach = null; GAME.scene.traverse(x => { const q = x.material; if (!bach && q && q !== m && !Array.isArray(q) && q.normalMap && typeof q.customProgramCacheKey === 'function' && q.customProgramCacheKey() === 'brook') bach = q; });
    const pr = q => { const P = GAME.R.properties.get(q); return P && P.currentProgram ? P.currentProgram.id : null; };
    return { name: m.name, farbe: [m.color.r, m.color.g, m.color.b].map(v => +v.toFixed(3)), transparent: m.transparent, opacity: m.opacity, depthWrite: m.depthWrite, rauh: m.roughness, normal: !!m.normalMap, skala: m.normalScale.x,
      key: typeof m.customProgramCacheKey === 'function' ? m.customProgramCacheKey() : '', bach: !!bach, eigen: !!bach && m !== bach && bach.opacity < 1, prog: pr(m), progBach: bach ? pr(bach) : null,
      uvBreite: +(u1 - u0).toFixed(3), breite: +(x1 - x0).toFixed(3), uvFalsch: bad }; },
  // field stones: are the normals of a triangle different (smooth) – the share of smooth triangles of a stone mesh
  glatt(id, key) { const L = GB3D.LIVE.get(id), e = L.own.find(e => e.m === key); if (!e) return null; const n = e.g.attributes.normal; let s = 0, t = 0;
    for (let i = 0; i + 2 < n.count; i += 3) { t++; if (Math.abs(n.getX(i) - n.getX(i + 1)) + Math.abs(n.getY(i) - n.getY(i + 1)) + Math.abs(n.getZ(i) - n.getZ(i + 2)) > 1e-3) s++; }
    return +(s / t).toFixed(2); },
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
        # ---- a pond on the lawn
        tp = E("GBAU.add('teich', -10, 6, {})")
        E("GG.waehle(null)")
        E("GAME.orbit(250, 25, 7, [-10, 6, 0.4])")
        steps(10)
        E("GAME.shot()")
        T = J(f"TE.teile({tp})")
        W = J(f"TE.wasser({tp})")
        ck('the pond is built: water, a band of pebbles, the dam, field stones of three greys, reeds and bulrushes, water lilies',
           all(k in T for k in ('w_wasser', 'w_ufer', 'w_damm', 'w_stein1', 'w_stein2', 'w_stein3', 'w_halm', 'w_kolben', 'w_blatt')) and 2500 < sum(v['tris'] for v in T.values()) < 9000, json.dumps(T))
        ck('the water lies flat at one height – three rimless discs –, the band of pebbles flat a hand lower',
           T['w_wasser']['lo'] == T['w_wasser']['hi'] and T['w_ufer']['lo'] == T['w_ufer']['hi'] and 0.01 < T['w_wasser']['lo'] - T['w_ufer']['lo'] < 0.04 and T['w_damm']['hi'] < T['w_ufer']['lo'],
           json.dumps([T['w_wasser'], T['w_ufer'], T['w_damm']]))
        ck('the water is still and dark: its own material, a dark green, opaque (the discs overlap), smooth, with faint ripples',
           W['name'] == 'teichwasser' and max(W['farbe']) < 0.06 and W['farbe'][1] > W['farbe'][0] and W['opacity'] == 1 and W['rauh'] < 0.15 and W['normal'] and 0.05 < W['skala'] < 0.25, json.dumps(W))
        ck('it is drawn with the brook’s program – no new one – and is not the brook’s material',
           W['bach'] and W['eigen'] and W['key'] == 'brook' and W['transparent'] and W['depthWrite'] is False and W['prog'] is not None and W['prog'] == W['progBach'], json.dumps(W))
        ck('the water’s picture runs through the three discs in metres (1.2 m a repeat)', W['uvFalsch'] == 0 and abs(W['uvBreite'] - W['breite'] / 1.2) < 1e-3 and W['breite'] > 3, json.dumps(W))
        gl = [J(f"TE.glatt({tp}, 'w_stein{i}')") for i in (1, 2, 3)]
        ck('the field stones are rounded: most triangles of the stones are smooth, not faceted (only the fist-sized pebbles among them are plain)', all(g is not None and g > 0.5 for g in gl), json.dumps(gl))
        ck('water and pebbles cast no shadow (they are the ground), the stones do', not T['w_wasser']['cast'] and not T['w_ufer']['cast'] and T['w_stein1']['cast'], json.dumps({k: v['cast'] for k, v in T.items()}))
        L = J(f"GB3D.LIVE.get({tp}).B.list.map(r => [r.bez, r.m2, r.einheit])")
        n_st = J(f"GB3D.LIVE.get({tp}).B.parts.filter(p => p.t === 'ball' && p.knorrig != null).length")
        ck('the list counts the field stones as they lie and has the pebbles of the band', any(r[0].startswith('Feldsteine') and r[1] == n_st and r[2] == 'Stück' for r in L) and any(r[0].startswith('Kies 16/32') and 1.5 < r[1] < 3.5 for r in L) and n_st >= 20, json.dumps(L))
        lib.page_shot(pg, OUT, 'a_teich_wiese')
        E("GAME.orbit(300, 14, 3.4, [-10, 6, 0.3])")
        steps(8)
        E("GAME.shot()")
        lib.page_shot(pg, OUT, 'b_teich_nah')
        # ---- the hot tub's water: the same still water, clear
        zb = E("GBAU.add('badezuber', -5, 7, {})")
        E("GG.waehle(null)")
        E("GAME.orbit(240, 28, 4.5, [-5, 7, 0.8])")
        steps(8)
        E("GAME.shot()")
        Z = J(f"""(() => {{ const L = GB3D.LIVE.get({zb}); let m = null; L.group.traverse(x => {{ if (x.isMesh && x.material && x.material.name === 'wasser') m = x.material; }});
          const P = m && GAME.R.properties.get(m); return m ? {{ farbe: [m.color.r, m.color.g, m.color.b].map(v => +v.toFixed(3)), opacity: m.opacity, key: typeof m.customProgramCacheKey === 'function' ? m.customProgramCacheKey() : '', normal: !!m.normalMap, prog: P && P.currentProgram ? P.currentProgram.id : null }} : null; }})()""")
        ck('the hot tub’s water is still dark water too (before: a turquoise disc) – the brook’s program again',
           Z is not None and max(Z['farbe']) < 0.07 and Z['opacity'] == 1 and Z['key'] == 'brook' and Z['normal'] and Z['prog'] == W['prog'], json.dumps(Z))
        lib.page_shot(pg, OUT, 'd_badezuber')
        # ---- on falling ground: all of the pond level, the dam below
        th = E("GBAU.add('teich', 4, 26, {})")
        E("GG.waehle(null)")
        steps(8)
        H = J(f"TE.teile({th})")
        rel = E(f"GB3D.info({th}).relief")
        ck('on falling ground (more than a metre under the pond) the water is level, and the bank, the stones and the reeds lie level with it – on the dam, not down the slope',
           rel > 1 and H['w_wasser']['lo'] == H['w_wasser']['hi'] and H['w_ufer']['lo'] == H['w_ufer']['hi'] and all(H[k]['lo'] > H['w_ufer']['lo'] - 0.08 for k in ('w_stein1', 'w_stein2', 'w_stein3', 'w_halm', 'w_kolben', 'w_blatt'))
           and H['w_stein1']['hi'] - H['w_stein1']['lo'] < 0.35 and H['w_damm']['lo'] < H['w_wasser']['lo'] - 1, json.dumps([rel, H]))
        E("GAME.orbit(250, 22, 8, [4, 26, 0.6])")
        steps(8)
        E("GAME.shot()")
        lib.page_shot(pg, OUT, 'c_teich_hang')
    except Exception as ex:
        ck('the test ran to its end', False, repr(ex)[:300])
        try:
            lib.page_shot(pg, OUT, 'x_fehler')
        except Exception:
            pass
    ck.errors(errs, ignore=('Texture marked for update', 'Failed to load resource'))
sys.exit(ck.done())
