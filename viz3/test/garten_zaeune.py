# garten-zaeune (V21e): six more fences and two gates in the garden mode – checks in the browser.
# Falko, 10.12.2026: „verschiedene Zäune“. Before: a pale fence and a screen of slats.
#   - the shelf „Hecken & Zäune“ has twelve cards, each with its picture from the model
#   - Maschendraht and Stabmatte are sheets of wire with the program of the garden's chain-link fence (no new shader program), they
#     cast no shadow of a sheet; Jägerzaun, Lattenzaun, Koppelzaun and Flechtzaun are built of their slats, boards, rails and rods
#   - a fence lies on the ground piece by piece, has its price in the total and a tip of the adviser
#   - a gate's leaves are doors: they open and close, the pales on the fair side of both leaves; removed with the gate
#   - a fence is staked out as a line, a gate is set at once
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9079 --serve garten_zaeune
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('garten_zaeune')
ck = lib.Checks('garten_zaeune')
NEU = ['maschendraht', 'stabmatte', 'jaegerzaun', 'lattenzaun', 'koppelzaun', 'weidenzaun', 'gartentor', 'einfahrtstor']

HELP = """window.ZA = {
  // a fence's meshes: per material the triangles, the height range above the ground under each vertex, shadow, render order
  teile(id) { const L = GB3D.LIVE.get(id); if (!L) return null; const o = {}; const ms = []; L.group.traverse(x => { if (x.isMesh) ms.push(x); });
    for (const e of L.own || []) { const me = ms.find(x => x.geometry === e.g), m = me && me.material, P = m && GAME.R.properties.get(m);
      o[e.m] = { tris: e.g.attributes.position.count / 3, name: m ? m.name : null, cast: !!(me && me.castShadow), ro: me ? me.renderOrder : null, alpha: !!(m && m.alphaMap), rep: m && m.alphaMap ? m.alphaMap.repeat.x : null,
        transparent: !!(m && m.transparent), dw: m ? m.depthWrite : null, prog: P && P.currentProgram ? P.currentProgram.id : null }; }
    return { teile: o, drape: !!L.B.foot.drape, top: L.B.facts.first, n: L.B.parts.length }; },
  tore(id) { return Object.keys(DOORS).filter(k => DOORS[k].gbau === id).map(k => { const D = DOORS[k]; const ms = []; D.group.traverse(x => { if (x.isMesh) ms.push(x); });
    // the pales: the mesh of wood – on which side of the leaf (its local z) does most of it lie
    let zs = 0, n = 0; if (ms[0]) { const p = ms[0].geometry.attributes.position; for (let i = 0; i < p.count; i++) { zs += p.getZ(i); n++; } }
    return { key: k, label: D.label, t: +D.t.toFixed(2), target: D.target, w: +D.w.toFixed(3), meshes: ms.length, zMittel: n ? +(zs / n).toFixed(4) : null, sign: D.sign, a: D.a.map(v => +v.toFixed(2)) }; }); },
  bach() { let b = null; GAME.scene.traverse(x => { const q = x.material; if (!b && q && !Array.isArray(q) && q.alphaMap && q.transparent && x.userData && !x.userData.gbau && q.depthWrite === false && q.side === THREE.DoubleSide) b = q; });
    const P = b && GAME.R.properties.get(b); return b ? { prog: P && P.currentProgram ? P.currentProgram.id : null } : null; },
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

    def raf(n=2):
        for _ in range(n):
            E("new Promise(r => requestAnimationFrame(() => r()))")

    try:
        E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-site')")
        E(HELP)
        E("KERN.scenario('gartenbau').run()")
        steps(10)
        time.sleep(1.0)
        E("CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 13 * 60; DN.update(true)")
        # ---- the shelf
        E("0")   # (wie garten_wasser) erst antwortet die Seite wieder: auf GitHub hielt der Start des Gartenmodus sie zweimal über die 30 s des Klicks
        # natur-ordnung (23.12.2026): hedges, fences and walls are three groups of the shelf „Wege“ (ways, beds, water, fences); a kind that can be drawn in a curve
        # and set in straight pieces is one card, the straight pieces a small button on it („gerade“)
        # (v26-menue: „Hecke“, „Zaun“, „Mauer“, „Tor“ are one card each; what they can be is in the strip that opens on the card)
        frei = J("GBKAT.TYPEN.filter(T => T.gruppe === 'Hecken und Zäune' && T.frei).flatMap(T => T.karten.map(k => k.name))")
        soll = J("GBKAT.TYPEN.filter(T => T.gruppe === 'Hecken und Zäune' && !T.frei).map(T => T.id)")
        eigen = J("GBKAT.TYPEN.filter(T => T.gruppe === 'Hecken und Zäune' && !T.frei && !GGFAM.alt({ art: 'bau', id: T.id })).map(T => T.name)")
        GR = 'Zaun, Hecke, Mauer'
        arten, da = [], {}
        for fam in ('Hecke', 'Zaun', 'Mauer', 'Tor'):
            lib.regal(pg, 'wege', timeout=120000); raf()
            lib.regal(pg, 'wege', GR, timeout=120000); raf()
            pg.click(f'#ggbib .gg-grid:not([hidden]) .gg-card:has(b:text-is("{fam}")) [data-arten]', timeout=120000); steps(2); raf()
            # (the browser fetches a picture when it comes into view and a frame is drawn: on GitHub that took longer than a second and a half)
            E("(L => L[L.length - 1].scrollIntoView())(document.querySelectorAll('#ggbib .gg-arten .gg-art'))")
            for _ in range(30):
                raf()
                time.sleep(0.5)
                if E("[...document.querySelectorAll('#ggbib .gg-arten .gg-art')].slice(-4).every(c => (c.querySelector('img') || {}).naturalWidth >= 200)"):
                    break
            K = J("[...document.querySelectorAll('#ggbib .gg-arten .gg-art')].map(c => [c.querySelector('b').textContent.replace(/\\u00ad/g, ''), !!c.querySelector('img'), (c.querySelector('img') || {}).naturalWidth || 0])")
            da[fam] = [len(K), all(c[2] >= 200 for c in K[-4:])]
            arten += K
        namen = [c[0] for c in arten]
        cards = J("[...document.querySelectorAll('#ggbib .gg-grid:not([hidden]) .gg-card')].map(c => [c.querySelector('b').textContent, c.querySelector('small').textContent])")
        ck('hedges, walls, fences and gates: every kind one draws and every one that is set as a piece is found on its card, with its picture; each card has its price; the straight fences of the first time are gone from here',
           len(soll) == 12 and len(frei) >= 20 and all(n in namen for n in frei) and all(n in namen for n in eigen) and len(set(namen)) == len(namen)
           and all(c[1] for c in arten) and all('€' in c[1] for c in cards) and all(v[1] for v in da.values()), json.dumps([da, eigen, [n for n in frei + eigen if n not in namen], cards], ensure_ascii=False)[:1500])
        E("document.querySelector('#ggbib .gg-card').scrollIntoView()")
        lib.page_shot(pg, OUT, 'a_regal')
        # ---- set one of each on the lawn
        E("GAME.orbit(250, 30, 9, [-9, 7, 0.3])")
        steps(10)
        E("GAME.shot()")
        p0 = set(J("GAME.R.info.programs.map(p => p.id)"))
        P = {'maschendraht': (-12, 11, {'w': 5}), 'stabmatte': (-6, 11, {'w': 5}), 'jaegerzaun': (-12, 8, {'w': 4}), 'lattenzaun': (-6.5, 8, {'w': 4}), 'koppelzaun': (-12, 5, {'w': 5}),
             'weidenzaun': (-6.5, 5, {'w': 4}), 'gartentor': (-12.5, 2, {}), 'einfahrtstor': (-8, 2, {})}
        ids = {t: E(f"GBAU.add('{t}', {x}, {y}, {json.dumps(o)})") for t, (x, y, o) in P.items()}
        steps(10)
        E("GG.waehle(null)")
        steps(6)
        E("GAME.shot()")
        T = {t: J(f"ZA.teile({i})") for t, i in ids.items()}
        ck('all eight stand in the garden, lying on the ground piece by piece, as high as set',
           all(T[t] and T[t]['drape'] and T[t]['n'] > 7 and abs(T[t]['top'] - J(f"GB3D.LIVE.get({ids[t]}).B.o.h")) < 1e-6 for t in NEU), json.dumps({t: [T[t]['n'], T[t]['top']] for t in NEU}))
        M, S = T['maschendraht']['teile'].get('maschen'), T['stabmatte']['teile'].get('stabmatte')
        bach = J("ZA.bach()")
        ck('Maschendraht and Stabmatte: a sheet with the picture of its wires (5 repeats a metre), see-through, no shadow of a sheet, drawn after the solid things',
           M and S and all(q['alpha'] and q['rep'] == 5 and q['transparent'] and q['dw'] is False and not q['cast'] and q['ro'] == 1 for q in (M, S)) and M['name'] == 'draht:maschen' and S['name'] == 'draht:stab',
           json.dumps([M, S]))
        p1 = J("GAME.R.info.programs.map(p => p.id)")
        neu = [p for p in p1 if p not in p0]
        alle = {q['prog'] for t in NEU for q in T[t]['teile'].values()}
        ck('no new shader program for the eight: the wire sheets draw with the program of the garden’s chain-link fence of today',
           not (alle & set(neu)) and None not in alle and M['prog'] == S['prog'] and (bach is None or bach['prog'] is None or bach['prog'] == M['prog']), json.dumps([sorted(alle), neu, bach]) +
           # what is different about it: the places of the two keys that are not the same (three: getProgramCacheKey)
           (E("((a, b) => { const k = i => { const p = GAME.R.info.programs.find(q => q.id === i); return p ? String(p.cacheKey).split(',') : [] }, x = k(a), y = k(b);"
              " return ' key ' + x.length + '/' + y.length + ': ' + x.map((v, i) => v === y[i] ? '' : i + ':' + String(v).slice(0, 80) + '|' + String(y[i]).slice(0, 80)).filter(Boolean).join(' ') })"
              f"({json.dumps(M['prog'])}, {json.dumps(bach and bach['prog'])})") if M and bach else ''))
        ck('built of their parts: the lattice of the Jägerzaun, the boards of the Lattenzaun, the rails of the Koppelzaun, the rods of the Flechtzaun (two browns) round hazel stakes',
           T['jaegerzaun']['teile']['moebel']['tris'] > 600 and T['lattenzaun']['teile']['fassV']['tris'] > 250 and T['koppelzaun']['teile']['moebel']['tris'] > 200
           and T['weidenzaun']['teile']['weide1']['tris'] > 1000 and T['weidenzaun']['teile']['weide2']['tris'] > 500 and T['weidenzaun']['teile']['stamm']['tris'] > 100,
           json.dumps({t: {k: v['tris'] for k, v in T[t]['teile'].items()} for t in ('jaegerzaun', 'lattenzaun', 'koppelzaun', 'weidenzaun')}))
        W = J("GBAU.warnings.filter(w => w.k === 'zaun').map(w => [w.id, w.lvl, w.text.slice(0, 40)])")
        summe = E("document.querySelector('#ggtop [data-knopf=kosten], #ggtop .gg-summe') ? (document.querySelector('#ggtop [data-knopf=kosten], #ggtop .gg-summe').textContent || '') : ''")
        kosten = J(f"[{', '.join(str(i) for i in ids.values())}].map(i => GBLISTE.summe(GB3D.LIVE.get(i).B).alles)")
        ck('each has a tip of the adviser and a price', sorted(w[0] for w in W) == sorted(ids.values()) and all(w[1] == 'tipp' for w in W) and all(k > 40 for k in kosten), json.dumps([W, kosten, summe]))
        lib.page_shot(pg, OUT, 'b_zaeune')
        for t, az, d in (('maschendraht', 250, 4.2), ('jaegerzaun', 250, 4.2), ('weidenzaun', 250, 4.2), ('koppelzaun', 250, 5)):
            x, y, _ = P[t]
            E(f"GAME.orbit({az}, 14, {d}, [{x}, {y}, 0.6])")
            steps(8)
            E("GAME.shot()")
            lib.page_shot(pg, OUT, 'c_' + t)
        # ---- the gates: leaves as doors
        G, D2 = J(f"ZA.tore({ids['gartentor']})"), J(f"ZA.tore({ids['einfahrtstor']})")
        ck('the garden gate has one leaf, the drive gate two – doors called „Tor“, closed, each a mesh of wood and one of iron',
           len(G) == 1 and len(D2) == 2 and all(d['label'] == 'Tor' and d['t'] == 0 and d['meshes'] == 2 for d in G + D2) and abs(G[0]['w'] - 0.976) < 1e-3, json.dumps([G, D2]))
        ck('the two leaves of the drive gate run towards each other, and the pales of both are on the same side of the gate (the fair one): on opposite sides of the leaves',
           D2[0]['a'][0] == -D2[1]['a'][0] and D2[0]['a'][1] == -D2[1]['a'][1] and D2[0]['zMittel'] * D2[1]['zMittel'] < 0, json.dumps(D2))
        E("Object.values(DOORS).filter(D => D.gbau != null).forEach(D => { D.target = 1; })")
        steps(50)
        G1 = J(f"ZA.tore({ids['gartentor']})") + J(f"ZA.tore({ids['einfahrtstor']})")
        E(f"GAME.orbit(250, 18, 6, [-10, 2, 0.6])")
        steps(8)
        E("GAME.shot()")
        lib.page_shot(pg, OUT, 'd_tore_offen')
        E("Object.values(DOORS).filter(D => D.gbau != null).forEach(D => { D.target = 0; })")
        steps(50)
        G2 = J(f"ZA.tore({ids['gartentor']})") + J(f"ZA.tore({ids['einfahrtstor']})")
        ck('the leaves open and close', all(d['t'] == 1 for d in G1) and all(d['t'] == 0 for d in G2), json.dumps([[d['t'] for d in G1], [d['t'] for d in G2]]))
        E(f"GBAU.remove({ids['einfahrtstor']})")
        steps(6)
        ck('removed with the gate: its leaves are gone, the garden gate’s stays', len(J(f"ZA.tore({ids['einfahrtstor']})")) == 0 and len(J(f"ZA.tore({ids['gartentor']})")) == 1, '')
        E("GG.undo && GG.undo()")
        steps(6)
        # ---- staking out: a fence is a line, a gate is set at once
        pa = J("['maschendraht', 'stabmatte', 'jaegerzaun', 'lattenzaun', 'koppelzaun', 'weidenzaun', 'zaun', 'hecke', 'gartentor', 'einfahrtstor'].map(id => GGGRIFF.pflockArt({ art: 'bau', id }))")
        ck('a fence is staked out as a line (a corner at every click), a gate is set at once', pa[:8] == ['linie'] * 8 and pa[8:] == [None, None], json.dumps(pa))
    except Exception as ex:
        ck('the test ran to its end', False, repr(ex)[:300])
        try:
            lib.page_shot(pg, OUT, 'x_fehler')
        except Exception:
            pass
    ck.errors(errs, ignore=('Texture marked for update', 'Failed to load resource'))
sys.exit(ck.done())
