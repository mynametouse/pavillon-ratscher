# garten-umbau2 (night of 15./16.12.2026): the bungalow's roof in the planned state – pictures before | after on the laptop's graphics
# tier „mittel“, at noon. Falko, 15.12.2026, asked how that roof shall look: „Dach sieht aus wie die Holzhütte“.
#   - the bungalow's roof wears the wooden hut's own roofing (green scallop shingles), its rows level; before: a plain light slab
#   - the rows of the hut's own roof lie level too (before: they ran up the slope)
#   - no new shader program, no mesh more
#   - pictures: the bungalow from two sides and from above, bungalow and hut together, the hut alone, from the ground – each before
#     (out/garten_umbau_dach/*_vorher.jpg, the model as built) and after (*_nachher.jpg). Once the model itself is built with the
#     shingles (garden/bungalow.js, the lead's part), before and after are the same picture and the test says so.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9087 --serve garten_umbau_dach
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('garten_umbau_dach')
ck = lib.Checks('garten_umbau_dach')

HELP = """window.UD = {
  // where a building of today stands (its turning point): [x east, y north]
  mitte(key) { const p = new THREE.Vector3(); BUILD[key].root.getWorldPosition(p); return [p.x, -p.z]; },
  // the wooden hut's roofing: the material of its roof
  schindel() { let m = null; BUILD.holzhaus.root.traverse(o => { if (o.isMesh && !Array.isArray(o.material) && o.material.name === 'shingle') m = o.material; }); return m; },
  mit(key, m) { let n = 0; BUILD[key].root.traverse(o => { if (o.isMesh && o.material === m) n++; }); return n; },
  // one frame, then the mean colour of the picture round a point of the garden (x east, y north, z up): [r, g, b, px, py]
  probe(x, y, z, r = 14) { GAME.shot(); const c = GAME.R.domElement, k = document.createElement('canvas'); k.width = c.width; k.height = c.height; const q = k.getContext('2d'); q.drawImage(c, 0, 0);
    const v = new THREE.Vector3(x, z, -y).project(GAME.cam), px = Math.round((v.x * 0.5 + 0.5) * c.width), py = Math.round((-v.y * 0.5 + 0.5) * c.height);
    const d = q.getImageData(px - r, py - r, 2 * r, 2 * r).data; let R = 0, G = 0, B = 0; for (let i = 0; i < d.length; i += 4) { R += d[i]; G += d[i + 1]; B += d[i + 2]; }
    const n = d.length / 4; return [Math.round(R / n), Math.round(G / n), Math.round(B / n), px, py]; },
  // what it costs to draw: the shader programs, and the meshes of the two buildings that are shown (one draw call each)
  kosten() { GAME.shot(); let n = 0; for (const k of ['bungalow', 'holzhaus']) BUILD[k].root.traverse(o => { if (o.isMesh && o.visible) n++; }); return { programme: GAME.R.info.programs.length, netze: n }; },
  // the rows of a roofing on a building: on every face that slopes and looks up, v counts metres up the slope (n faces, schlecht: not so)
  reihen(key, m) { let n = 0, schlecht = 0; const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), nn = new THREE.Vector3();
    BUILD[key].root.traverse(o => { if (!o.isMesh || o.material !== m) return; const g = o.geometry, pos = g.attributes.position, uv = g.attributes.uv, idx = g.index, cnt = idx ? idx.count : pos.count;
      for (let i = 0; i + 2 < cnt; i += 3) { const I = [0, 1, 2].map(j => idx ? idx.getX(i + j) : i + j); a.fromBufferAttribute(pos, I[0]); b.fromBufferAttribute(pos, I[1]); c.fromBufferAttribute(pos, I[2]);
        nn.crossVectors(b.clone().sub(a), c.clone().sub(a)); const ar = nn.length(); if (ar < 1e-6) continue; nn.divideScalar(ar); const h = Math.hypot(nn.x, nn.z); if (nn.y < 0.3 || h < 0.05) continue;
        const P = [a, b, c].map((p, j) => [p.y, uv.getY(I[j])]); if (Math.max(P[0][0], P[1][0], P[2][0]) - Math.min(P[0][0], P[1][0], P[2][0]) < 0.1) continue; n++;
        if ([[0, 1], [1, 2], [2, 0]].some(([i, j]) => Math.abs((P[i][1] - P[j][1]) * h - (P[i][0] - P[j][0])) > 0.03)) schlecht++; } });
    return { n, schlecht }; },
}"""

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='mittel')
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
        # noon
        E("CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 12 * 60; DN.update(true)")
        lib.settle_light(pg)
        E("GG.waehle(null)")
        steps(4)
        tier = J("GAME.perf().tier")
        bu = J("UD.mitte('bungalow')")
        hu = J("UD.mitte('holzhaus')")
        mi = [(bu[0] + hu[0]) / 2, (bu[1] + hu[1]) / 2]
        d = ((bu[0] - hu[0]) ** 2 + (bu[1] - hu[1]) ** 2) ** 0.5
        print('note tier', tier, 'bungalow', bu, 'holzhaus', hu, 'apart', round(d, 1), flush=True)
        # where the pictures look from: name, compass direction of the camera, height angle, distance, target
        SICHT = [
            ('a_bungalow_nordost', 40, 24, 13, bu + [1.5]),
            ('b_bungalow_nordwest', 320, 30, 13, bu + [1.5]),
            ('c_bungalow_oben', 300, 62, 15, bu + [2.0]),
            ('d_beide', 350, 55, max(28, d * 1.8), mi + [1.5]),
            ('e_holzhaus', 200, 30, 10, hu + [1.5]),
        ]

        def bilder(zusatz):
            for name, az, el, r, tgt in SICHT:
                E(f"GAME.orbit({az}, {el}, {r}, {json.dumps(tgt)})")
                steps(6)
                lib.shot(pg, OUT, name + zusatz)
            # from the ground: nine metres north-west of the bungalow, looking at it
            x, y = bu[0] - 6.5, bu[1] + 6.5
            E(f"GAME.view({x}, {y}, (KERN.ground ? KERN.ground({x}, {y}) : 0) + 1.65, 135, 4, 60)")
            steps(6)
            lib.shot(pg, OUT, 'f_zu_fuss' + zusatz)

        def oben():
            E(f"GAME.orbit(300, 62, 15, {json.dumps(bu + [2.0])})")
            steps(6)
            return J(f"UD.probe({bu[0]}, {bu[1]}, 3.1)")

        schon = J("GBUMBAU.fakten('bungalow').grund.dach") == ''
        # ---- before: the model as built
        E("GBUMBAU.standard(false)")
        steps(4)
        vor_n = J("UD.mit('bungalow', UD.schindel())")
        vor_hut = J("UD.reihen('holzhaus', UD.schindel())")
        bilder('_vorher')
        vor_farbe = oben()
        vor_k = J("UD.kosten()")
        # ---- after: the roof under the wooden hut's shingles
        E("GBUMBAU.standard(true)")
        steps(4)
        nach_n = J("UD.mit('bungalow', UD.schindel())")
        bilder('_nachher')
        nach_farbe = oben()
        nach_k = J("UD.kosten()")
        hut_n = J("UD.mit('holzhaus', UD.schindel())")
        nach_hut = J("UD.reihen('holzhaus', UD.schindel())")
        nach_bu = J("UD.reihen('bungalow', UD.schindel())")
        print('note roof colour from above before', vor_farbe, 'after', nach_farbe, 'cost before', vor_k, 'after', nach_k, 'built with shingles', schon, flush=True)
        # under a blue sky the green shingles read dark blue-green: clearly more green than red, and dark
        gruen = lambda c: c[1] > c[0] + 8 and (c[0] + c[1] + c[2]) / 3 < 130
        ck('on the graphics tier „mittel“', tier == 'mittel', str(tier))
        ck('after: the bungalow’s roof wears the wooden hut’s own roofing (the hut wears it too)', nach_n >= 1 and hut_n >= 1 and (schon or vor_n == 0), json.dumps([vor_n, nach_n, hut_n, schon]))
        ck('from above at noon the roof is dark green – clearly darker than the plain light slab it was (or the model is built with the shingles already)',
           gruen(nach_farbe) and (schon or (sum(vor_farbe[:3]) - sum(nach_farbe[:3])) / 3 > 25), json.dumps([vor_farbe, nach_farbe, schon]))
        ck('the shingles’ rows lie level on the bungalow and on the hut (the hut’s ran up the slope before, unless it is built with level rows)',
           nach_bu['n'] >= 8 and nach_bu['schlecht'] == 0 and nach_hut['n'] >= 2 and nach_hut['schlecht'] == 0, json.dumps([nach_bu, vor_hut, nach_hut]))
        ck('no new shader program and no mesh more', nach_k['programme'] == vor_k['programme'] and nach_k['netze'] == vor_k['netze'], json.dumps([vor_k, nach_k]))
    except Exception as ex:
        ck('the test ran to its end', False, repr(ex)[:300])
    ck.errors(errs, ignore=('Texture marked for update', 'Failed to load resource'))
sys.exit(ck.done())
