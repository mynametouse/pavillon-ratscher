# garten-realismus (V21a): the garden's trees and hedge bushes wear the season – checks in the browser.
# Falko, 10.12.2026: Pflanzen und Bäume sind „noch nicht echt genug“. Before: the hedge bushes with the tree kit's aspen twig were golden
# yellow all year and the old apple trees stood nearly bare – autumn on the first of June.
#   - on the first of June every kind is green and full; the kinds with the yellow twig wear its green twin
#   - each old apple tree has a crown of leaves, standing where the tree stands, and it goes with the tree (felled, put right)
#   - the garden mode's „Jahreszeit“ sets the leaves: autumn colours, bare in winter (no leaves, no leaf shadows), leafing out in spring
#   - leafing out and the fall draw a share of the leaf cards
#   - (V21c) the village's aspens beyond the garden are green in June: 3D crowns tinted, far cards with another broadleaf picture
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9076 --serve garten_laub
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('garten_laub')
ck = lib.Checks('garten_laub')

HELP = """window.LB = {
  alle() { const J = LAUBJAHR.jetzt(); return { doy: J.doy, kronen: J.kronen, arten: J.arten, blatt: Object.fromEntries(Object.keys(J.arten).map(k => [k, LAUBJAHR.blatt(k)])) }; },
  // the old apple trees: where the tree stands (the site's list), its model's instance (the model's middle, beside the trunk) and its
  // crown's instance [x, y, size, height of the foot]
  aepfel() { const L = [], M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3();
    for (const [idx, R] of BAUMREG) { const st = R.inst.find(e => /^island_tree_02$/.test(((Array.isArray(e[0].material) ? e[0].material[0] : e[0].material) || {}).name || '')), kr = R.inst.find(e => e[0].name === 'apple crowns');
      if (!st) continue; st[0].updateMatrixWorld(true); st[0].getMatrixAt(st[1], M); M.premultiply(st[0].matrixWorld); M.decompose(P, Q, S); const a = [Math.round(P.x * 100) / 100, Math.round(-P.z * 100) / 100, Math.round(S.y * 100) / 100];
      let b = null; if (kr) { kr[0].getMatrixAt(kr[1], M); M.decompose(P, Q, S); b = [Math.round(P.x * 100) / 100, Math.round(-P.z * 100) / 100, Math.round(S.y * 1000) / 1000, Math.round(P.y * 100) / 100]; }
      const B = GBBEST.baum(idx); L.push({ idx, ort: B ? [Math.round(B.x * 100) / 100, Math.round(B.y * 100) / 100] : null, weg: !!(B && B.weg), stamm: a, krone: b }); }
    return L; },
  linde() { const P = window.VPROPS; if (!P || !P.lindeLeaf) return null;
    const c = P.lindeLeaf.color, ms = (P.lindeMeshes || []).slice(1);
    return { farbe: [c.r, c.g, c.b], kahl: ms.length > 0 && ms.every(m => m.layers.mask !== 1), meshes: ms.length }; },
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

    gruener = lambda c: bool(c) and c[1] > c[0] * 1.15 and c[1] > c[2] * 1.3
    gelber = lambda c: bool(c) and c[0] > c[1] * 1.05 and c[0] > c[2] * 2
    # (natur-baeume, 23.12.2026: birch, cherry, willow, hawthorn and dog rose are kinds of their own now)
    ARTEN = ['oakA', 'oakB', 'ash', 'aspen', 'apple', 'alder', 'birke', 'kirsche', 'weide', 'bushA', 'bushB', 'bushC', 'bushD']
    HIER = []  # the kinds that stand in the garden (set after the first look)

    try:
        E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-site')")
        E(HELP)
        E("KERN.scenario('gartenbau').run()")
        steps(10)
        time.sleep(1.0)
        steps(4)
        raf()
        # ---- the first of June: green and full
        A = J("LB.alle()")
        HIER[:] = [k for k in ARTEN if A['blatt'][k]['baeume'] > 0]
        voll = lambda B: B['baeume'] > 0 and len(B['karten']) > 0 and all(q[0] == q[1] and q[1] > 0 for q in B['karten'])
        ck('on the first of June every kind of the garden’s trees and bushes is in summer: all its leaf cards drawn',
           A['doy'] == 152 and all(k in A['arten'] and A['arten'][k]['phase'] == 'sommer' and A['arten'][k]['sichtbar'] and A['arten'][k]['anteil'] == 1 for k in ARTEN)
           and all(voll(A['blatt'][k]) for k in HIER), json.dumps([A['arten'], {k: [A['blatt'][k]['baeume'], A['blatt'][k]['karten']] for k in ARTEN}]))
        gelbe = [k for k in ARTEN if A['blatt'][k]['gelb']]
        # (natur-baeume: the hedge has green pictures of its own – only the aspen, the village's tree, still wears the yellow twig)
        ck('the kind that wears the tree kit’s yellow aspen twig (the aspen) is tinted green in June: the picture is yellow, what shows is green; the hedge’s pictures are green themselves',
           gelbe == ['aspen'] and all(gruener(A['blatt'][k]['bild']) for k in ['bushA', 'bushB', 'bushC', 'bushD']) and all(A['arten'][k]['gruen'] and gelber(A['blatt'][k]['bild']) and gruener(A['blatt'][k]['wirkt']) for k in gelbe),
           json.dumps({k: [A['blatt'][k]['bild'], A['blatt'][k]['wirkt'], A['blatt'][k]['faktor']] for k in gelbe}))
        ck('the other kinds keep their own colours in summer', all(not A['arten'][k]['gruen'] and A['blatt'][k]['faktor'] == [1, 1, 1] for k in ARTEN if k not in gelbe),
           json.dumps({k: A['blatt'][k]['faktor'] for k in ARTEN}))
        G0 = {k: A['blatt'][k]['geteilt'] for k in ARTEN}
        heil = lambda X: all(X['blatt'][k]['geteilt'] == G0[k] and G0[k]['sichtbar'] and G0[k]['karten'] for k in ARTEN)
        ck('what a kind shares with the rest of the game (its leaf material, its picture, its leaf cards – the planner’s plants, the village’s trees draw with them) is as built', heil(A), json.dumps(G0))
        # ---- V21c: the village's aspens (world/ratscher.js) – a quarter of its broadleaf trees wore the yellow twig in June
        D = J("LAUBJAHR.dorf()")
        V = J("""(() => { const R = RATSCHER, a = LAUBJAHR.dorf().art; let fern = 0, alle = 0, nah = [], andere = [];
          for (const im of R.trees) { const k = im.geometry.attributes.aKind; if (!k) continue; for (let i = 0; i < k.count; i++) { alle++; if (Math.round(k.getX(i)) === a) fern++; } }
          const seen = new Set();
          for (const im of R.mid) { const c = im.instanceColor; if (!c || seen.has(c) || !im.material.map) continue; const bark = !im.customDepthMaterial && !im.material.alphaTest; if (bark) continue; seen.add(c);
            let r = 0, g = 0, b = 0; for (let i = 0; i < c.count; i++) { r += c.getX(i); g += c.getY(i); b += c.getZ(i); }
            (/aspen_color/i.test(im.material.map.image.src || '') ? nah : andere).push([+(r / c.count).toFixed(2), +(g / c.count).toFixed(2), +(b / c.count).toFixed(2)]); }
          // natur-baeume: the yellow picture as the leaf material shows it under the kind's tint
          const E = LAUBJAHR.kit().aspen.leaf, B = LAUBJAHR.bildMittel(E.map, E.color), bild = [B.roh[0] * E.color.r, B.roh[1] * E.color.g, B.roh[2] * E.color.b];
          return { fern, alle, nah, bild, andere: andere.slice(0, 4) }; })()""")
        ck('the village’s far aspens are drawn with the pictures of its other broadleaf trees (a card is bark and leaves in one – no tint): none wears the yellow picture',
           D['fern'] > 100 and V['fern'] == 0 and V['alle'] > D['fern'] and D['art'] not in D['ersatz'] and len(D['ersatz']) >= 2, json.dumps([D, V['fern'], V['alle']]))
        # (natur-baeume, 23.12.2026: asked is the colour that shows – picture × factor –, not the factor alone. The leaf material takes part of the yellow out
        # of the picture itself, so that a smaller factor makes the same green: green over red was 3.3, now it is 2.5)
        wirkt = [[V['bild'][i] * c[i] for i in range(3)] for c in V['nah']]
        ck('the village’s 3D aspens are tinted to summer green on their leaves – yellow the picture, green what shows –, its other trees keep their colours',
           (D['nah'] == 0 or (len(V['nah']) > 0 and V['bild'][0] > V['bild'][1] and all(c[1] > c[0] * 2 for c in V['nah']) and all(w[1] > 1.4 * w[0] and w[1] > 1.4 * w[2] for w in wirkt))) and all(abs(c[0] - c[1]) < 0.02 and abs(c[1] - c[2]) < 0.02 for c in V['andere']), json.dumps([D['nah'], V['nah'], V['bild'], wirkt[:2], V['andere']]))
        # ---- the Dorflinde (world/village_props.js): wears the season like the village's trees - its own leaf material
        Lind = J("LB.linde()")
        ck('the Dorflinde in June is green and full - its own leaf material tinted to summer, its crown drawn',
           Lind is not None and Lind['meshes'] >= 3 and Lind['kahl'] is False and Lind['farbe'][1] > Lind['farbe'][0] * 1.15 and Lind['farbe'][1] > Lind['farbe'][2] * 1.3, json.dumps(Lind))
        # ---- the old apple trees: a crown of leaves over the model's boughs
        Ap = J("LB.aepfel()")
        # (natur-baeume: the crown grows on the model's own boughs – it is as large as the model stands, not a kit tree scaled down)
        ck('every old apple tree has a crown of leaves where its trunk stands, as large as the model stands',
           len(Ap) >= 4 and A['kronen'] == len(Ap) and all(t['krone'] and t['ort'] and abs(t['krone'][0] - t['ort'][0]) < 0.05 and abs(t['krone'][1] - t['ort'][1]) < 0.05 and 0.5 < t['krone'][2] < 2.6 and abs(t['krone'][3]) < 0.6 for t in Ap),
           json.dumps(Ap))
        t0 = Ap[0]
        E("GG.waehle(null)")
        E(f"GAME.orbit(250, 12, 9, [{t0['ort'][0]}, {t0['ort'][1]}, 2.6])")
        steps(8)
        E("GAME.shot()")
        lib.page_shot(pg, OUT, 'a_apfelbaum_juni')
        # felled in the draft the crown goes with the tree; standing again it is back
        E(f"GBAU.baum({t0['idx']}, true)")
        steps(4)
        f1 = [t for t in J("LB.aepfel()") if t['idx'] == t0['idx']][0]
        E(f"GBAU.baum({t0['idx']}, false)")
        steps(4)
        f2 = [t for t in J("LB.aepfel()") if t['idx'] == t0['idx']][0]
        ck('felled in the draft, the apple tree’s crown is gone with it; standing again, the crown is back', f1['weg'] and f1['krone'][2] == 0 and f1['stamm'][2] == 0 and f2 == t0, json.dumps([f1, f2]))
        # put right by 1.5 m east and 0.8 m south the crown stands over the trunk again
        E(f"GBBEST.grund(new Map([[{t0['idx']}, [1.5, -0.8]]]))")
        steps(4)
        g1 = [t for t in J("LB.aepfel()") if t['idx'] == t0['idx']][0]
        E("GBBEST.grund(new Map())")
        steps(4)
        g2 = [t for t in J("LB.aepfel()") if t['idx'] == t0['idx']][0]
        ck('a tree put right takes its crown along: both 1.5 m east and 0.8 m south; taken back, both stand as built',
           abs(g1['ort'][0] - t0['ort'][0] - 1.5) < 0.02 and abs(g1['ort'][1] - t0['ort'][1] + 0.8) < 0.02 and abs(g1['stamm'][0] - t0['stamm'][0] - 1.5) < 0.02 and abs(g1['stamm'][1] - t0['stamm'][1] + 0.8) < 0.02
           and abs(g1['krone'][0] - g1['ort'][0]) < 0.05 and abs(g1['krone'][1] - g1['ort'][1]) < 0.05 and g2 == t0,
           json.dumps([t0, g1, g2]))
        # ---- the garden mode's „Jahreszeit“ sets the leaves
        E("GGSONNE.jahreszeit('winter')")
        steps(8)
        lib.until(pg, "LAUBJAHR.blatt('oakA').reisig", 30)  # (the picture of the bare twig is loaded when winter first asks for it)
        steps(4)
        W = J("LB.alle()")
        # (natur-baeume, 23.12.2026: a bare crown shows bare twigs on a share of its cards – before it was a few thick limbs; no leaf, no shadow of leaves)
        ck('„Winter“ (15 January): every kind is bare – its cards show bare twigs instead of leaves and throw no shadow, the apple model’s own leaves are hidden',
           W['doy'] == 15 and all(W['arten'][k]['phase'] == 'kahl' and not W['arten'][k]['sichtbar'] and W['blatt'][k]['reisig'] and not W['blatt'][k]['schatten'] and all(0 < q[0] < 0.75 * q[1] for q in W['blatt'][k]['karten']) for k in ARTEN)
           and any(k.startswith('apple:') for k in W['arten']) and all(W['blatt'][k]['modell']['sichtbar'] is False for k in W['arten'] if k.startswith('apple:')), json.dumps(W['arten']))
        ck('… and what is shared stays as built: the planner’s plants and the village’s trees keep their leaves', heil(W), json.dumps({k: W['blatt'][k]['geteilt'] for k in ARTEN}))
        LindW = J("LB.linde()")
        ck('the Dorflinde in January is bare - its crown is not drawn (the trunk stands as built)', LindW is not None and LindW['kahl'] is True, json.dumps(LindW))
        E("GAME.shot()")
        lib.page_shot(pg, OUT, 'b_apfelbaum_winter')
        E("GGSONNE.jahreszeit('herbst')")
        steps(8)
        H = J("LB.alle()")
        ck('„Herbst“ (10 October): the leaves are back; the hedge bushes and the apple trees have begun to turn, the oaks are still green, the ash and the alder stay green',
           H['doy'] == 283 and all(voll(H['blatt'][k]) for k in HIER) and H['arten']['bushB']['gelb'] > 0.2 and H['arten']['apple']['gelb'] > 0.1 and H['arten']['oakB']['gelb'] == 0
           and H['arten']['ash']['gelb'] == 0 and H['arten']['alder']['gelb'] == 0 and H['blatt']['apple']['faktor'][0] > 1.1 and H['blatt']['apple']['faktor'][2] < 0.95,
           json.dumps([H['arten'], H['blatt']['apple']]))
        LindH = J("LB.linde()")
        ck('the Dorflinde in October has begun to turn - its own leaf material is redder than in June, its crown still drawn',
           LindH is not None and Lind is not None and LindH['kahl'] is False and LindH['farbe'][0] > Lind['farbe'][0] * 1.1 and LindH['farbe'][2] < Lind['farbe'][2], json.dumps([Lind, LindH]))
        E("GGSONNE.jahreszeit('fruehling')")
        steps(8)
        F = J("LB.alle()")
        ck('„Frühling“ (15 April): the hedge bushes and the alder leaf out – a share of their leaf cards is drawn, in a fresher green; the oaks and the ash are still bare',
           F['doy'] == 105 and F['arten']['bushA']['phase'] == 'austrieb' and 0.15 < F['arten']['bushA']['anteil'] < 0.8 and all(0 < q[0] < q[1] for q in F['blatt']['bushA']['karten'])
           and F['blatt']['bushA']['faktor'][2] < 0.9 and F['blatt']['bushA']['faktor'][1] > 1 and F['arten']['alder']['sichtbar'] and not F['arten']['oakB']['sichtbar'] and not F['arten']['ash']['sichtbar'],
           json.dumps([F['arten'], F['blatt']['bushA']]))
        E("GGSONNE.jahreszeit('sommer')")
        steps(8)
        S = J("LB.alle()")
        ck('„Sommer“ (21 June): green and full again, as on the first of June', S['doy'] == 172 and S['arten'] == A['arten'] and all(S['blatt'][k]['faktor'] == A['blatt'][k]['faktor'] and S['blatt'][k]['karten'] == A['blatt'][k]['karten'] for k in ARTEN) and heil(S), json.dumps(S['arten']))
        # ---- late October: gold; the yellow twig is its own autumn; the fall draws fewer cards
        E("LAUBJAHR.setze(301)")
        steps(4)
        O = J("LB.alle()")
        ck('28 October: the oaks are gold (their green picture, tinted), the hedge bush shows the kit’s yellow twig as it is, and its leaves have begun to fall',
           O['arten']['oakA']['gelb'] > 0.6 and O['blatt']['oakA']['faktor'][0] > 1.5 and O['blatt']['oakA']['faktor'][2] < 0.7
           and not O['arten']['bushB']['gruen'] and gelber(O['blatt']['bushB']['wirkt']) and O['arten']['bushB']['anteil'] < 1 and all(0 < q[0] < q[1] for q in O['blatt']['bushB']['karten']),
           json.dumps([O['arten'], O['blatt']['oakA'], O['blatt']['bushB']]))
        E(f"GAME.orbit(250, 12, 9, [{t0['ort'][0]}, {t0['ort'][1]}, 2.6])")
        steps(8)
        E("GAME.shot()")
        lib.page_shot(pg, OUT, 'c_apfelbaum_oktober')
        E("LAUBJAHR.setze()")
        steps(4)
        ck('back at the clock’s day: summer', J("LAUBJAHR.jetzt().arten") == A['arten'], '')
    except Exception as ex:
        ck('the test ran to its end', False, repr(ex)[:300])
        try:
            lib.page_shot(pg, OUT, 'x_fehler')
        except Exception:
            pass
    ck.errors(errs, ignore=('Texture marked for update', 'Failed to load resource'))
sys.exit(ck.done())
