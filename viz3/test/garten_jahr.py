# garten-jahr: the seasons beyond the garden's own trees – checks in the browser, pictures of the whole picture per season.
# Falko, 15.12.2026: „Sieht nicht echt genug aus“. Since V21a the garden's trees follow the game's date; around them the picture
# broke: the village's trees (world/ratscher.js) wore June all year, lawn and meadow stayed summer green in January.
#   - the village's 3D crowns near the garden: all leaves in summer, colours in October (each tree at its own pace), bare in
#     winter (not drawn at all), the first green on the early looks in April
#   - its far cards: the built atlas in summer; in the other seasons pictures drawn for the day (gold, bare under a veil of twigs,
#     thin fresh green), the pines as they are; a world that dresses the cards' material itself keeps the built atlas
#   - what is shared (the kit's leaf materials and cards, the cards' material's colour and alpha test) stays as built
#   - no new shader program through the year; fewer draw calls in winter than in summer
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9086 --serve garten_jahr
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('garten_jahr')
ck = lib.Checks('garten_jahr')

# the views: [name, x, y, eye above the ground, yaw (0 north, 90 east), pitch, fov]
BLICKE = [
    ['garten', 3.6, 15.2, 1.7, -177, 2, 62],
    ['dach_n', 2.6, 2.0, 7.65, 0, -4, 62],
    ['dach_o', 2.6, 2.0, 7.65, 90, -4, 62],
    ['dach_s', 2.6, 2.0, 7.65, 180, -4, 62],
    ['dach_w', 2.6, 2.0, 7.65, 270, -4, 62],
]
LOOKS = ['oakA', 'ash', 'oakB', 'aspen']

HELP = """window.JA = {
  // the village's far cards by picture, and their material
  fern() { const R = RATSCHER, o = { netze: R.trees.length, karten: 0, art: {} };
    for (const im of R.trees) { const a = im.geometry.attributes.aKind; if (!a) continue; o.karten += a.count; for (let i = 0; i < a.count; i++) { const v = Math.round(a.getX(i)); o.art[v] = (o.art[v] || 0) + 1; } }
    return o; },
  mat() { const m = RATSCHER.trees[0] && RATSCHER.trees[0].material; return m ? { alphaTest: m.alphaTest, farbe: m.color.getHex(), bild: m.map && m.map.image ? [m.map.image.width, m.map.image.height] : null, einMaterial: RATSCHER.trees.every(q => q.material === m) } : null; },
  // what the kit shares: as LAUBJAHR reports it
  geteilt: () => Object.fromEntries(['oakA', 'ash', 'oakB', 'aspen'].map(k => [k, (LAUBJAHR.blatt(k) || {}).geteilt || null])),
  programme: () => GAME.R.info.programs.length,
  // shader programs that applying a day compiles (the far cards' pictures are drawn in it, at once); d null: the clock's day
  progTag(d) { const a = GAME.R.info.programs.length; LAUBJAHR.setze(d == null ? undefined : d); return GAME.R.info.programs.length - a; },
  // draw calls and triangles of one frame from where the camera stands
  kosten() { const I = GAME.R.info; GAME.shot(); I.autoReset = false; I.reset(); GAME.shot(); const o = { calls: I.render.calls, tris: I.render.triangles }; I.autoReset = true; return o; },
  // the mean colour (sRGB 0…255) of a part of the picture: shares of its width and height
  feld(x0, y0, x1, y1) { GAME.shot(); const c = document.querySelector('#stage canvas'), k = document.createElement('canvas'); k.width = k.height = 48; const q = k.getContext('2d', { willReadFrequently: true });
    q.drawImage(c, x0 * c.width, y0 * c.height, (x1 - x0) * c.width, (y1 - y0) * c.height, 0, 0, 48, 48); const p = q.getImageData(0, 0, 48, 48).data; let r = 0, g = 0, b = 0;
    for (let i = 0; i < p.length; i += 4) { r += p[i]; g += p[i + 1]; b += p[i + 2]; } const n = p.length / 4; return [Math.round(r / n), Math.round(g / n), Math.round(b / n)]; },
  datum: () => DN.dateStr(CLOCK.t, true),
  // the garden's things (garden/dinge_jahr.js): the reeds' state and colour, the potted plants' leaves on the roof terrace that are drawn
  dinge() { const D = DINGEJAHR.jetzt(); let auf = 0, alle = 0; const B = new THREE.Box3();
    GAME.scene.traverse(o => { if (!o.isMesh || o.isInstancedMesh) return; const m = [].concat(o.material)[0], nm = [o.name, m && m.name, m && m.map && m.map.name].join(' ');
      if (!/potted_plant/i.test(nm) || !/lea(f|ves)/i.test(nm)) return; B.setFromObject(o); if (B.min.y <= 5) return; alle++; let v = true; for (let p = o; p; p = p.parent) if (!p.visible) v = false; if (o.visible) auf++; });
    return { schilf: D.schilf, halm: GB3D.mat('w_halm', {}).color.getHexString(), kolben: GB3D.mat('w_kolben', {}).color.getHexString(), kuebel: D.kuebel, terrasse: [auf, alle], geranien: D.geranien }; },
  // the geraniums of the bungalow window boxes: their centre, so one can stand north of it and look back (null while none is planned in)
  bun() { const B = new THREE.Box3(); GAME.scene.traverse(o => { if (o.userData && o.userData.geranie === 'kasten') B.expandByObject(o); });
    if (B.isEmpty()) return null; const C = B.getCenter(new THREE.Vector3()); return { x: C.x, y: C.y }; },
  // the shader programs compiled since the last look: name, and where the key differs from the nearest program there was before
  bekannt: null,
  neu() { const P = GAME.R.info.programs, alt = JA.bekannt, out = []; JA.bekannt = new Map(P.map(p => [p.id, p]));
    if (!alt) return out;
    for (const p of P) { if (alt.has(p.id)) continue; const k = String(p.cacheKey).split(','); let best = null, bd = 1e9;
      for (const q of alt.values()) { if (q.name !== p.name) continue; const kq = String(q.cacheKey).split(','); let d = Math.abs(kq.length - k.length) * 3; for (let i = 0; i < Math.min(k.length, kq.length); i++) if (k[i] !== kq[i]) d++; if (d < bd) { bd = d; best = kq; } }
      const diff = []; if (best) for (let i = 0; i < Math.max(k.length, best.length) && diff.length < 14; i++) if (k[i] !== best[i]) diff.push([i, String(best[i]).slice(0, 60), String(k[i]).slice(0, 60)]);
      out.push({ id: p.id, name: p.name, felder: k.length, kopf: String(p.cacheKey).slice(0, 160), anders: bd, diff }); }
    return out; },
  // leaf-like meshes (a picture cut out by alpha) that are drawn now and have something standing within r of a place
  laubNah(x, y, r) { const out = [], M = new THREE.Matrix4();
    GAME.scene.traverse(o => { if (!o.isMesh || !o.material || !o.geometry) return; const m = [].concat(o.material)[0]; if (!m || !(m.alphaTest > 0) || !m.map) return;
      for (let p = o; p; p = p.parent) if (!p.visible) return; if (o.layers.mask !== 1) return;
      let n = 0; if (o.isInstancedMesh) { for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); M.premultiply(o.matrixWorld); const e = M.elements; if (Math.hypot(e[12] - x, -e[14] - y) < r && Math.abs(e[0]) + Math.abs(e[5]) > 1e-6) n++; } }
      else { const e = o.matrixWorld.elements; if (Math.hypot(e[12] - x, -e[14] - y) < r) n = 1; }
      if (!n) return; const dr = o.geometry.drawRange, ix = o.geometry.index, im = m.map.image;
      out.push({ name: o.name, eltern: [o.parent ? o.parent.name : '', o.parent && o.parent.parent ? o.parent.parent.name : ''], bild: String((im && im.src) || m.map.name || '').split('/').pop().slice(0, 40), n, alle: o.count || 1,
        zeichnet: Number.isFinite(dr.count) ? dr.count : -1, index: ix ? ix.count : 0, geo: o.geometry.name, inst: !!o.isInstancedMesh, tiefe: !!o.customDepthMaterial, farbe: m.color.getHex() }); });
    return out; },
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

    def blick(name):
        _, x, y, z, yaw, pitch, fov = [q for q in BLICKE if q[0] == name][0]
        E(f"GAME.view({x}, {y}, {z}, {yaw}, {pitch}, {fov})")
        steps(3)

    def bilder(zeit):
        for q in BLICKE:
            blick(q[0])
            lib.shot(pg, OUT, f'{zeit}_{q[0]}')
        E("GAME.orbit(215, 24, 85, [3, 4, 0])")
        steps(3)
        lib.shot(pg, OUT, f'{zeit}_vogel')

    def bunShot(name):
        p = J("JA.bun()")
        if not p:
            print('note bungalow', name, 'n = 0 (window boxes not planned) - no shot', flush=True)
            return
        E(f"GAME.view({p['x']}, {p['y'] + 5}, 1.6, 180, -3, 62)")
        steps(4)
        lib.shot(pg, OUT, f'bun_{name}')

    def zeit(k):
        E(f"GGSONNE.jahreszeit('{k}')")
        E("GGSONNE.tageszeit('mittag')")
        steps(8)
        lib.settle_light(pg)
        steps(4)
        print('note', k, E("JA.datum()"), 'programme', E("JA.programme()"), json.dumps(J("JA.neu()")), flush=True)
        print('note', k, 'garten', json.dumps(J("LAUBJAHR.jetzt().arten")), flush=True)

    voll = lambda q: q['sichtbar'] and q['anteil'] == 1 and len(q['karten']) > 0 and all(c[0] == c[1] and c[1] > 0 for c in q['karten']) and q['gezeichnet'] == q['netze'] > 0
    grau = lambda c: max(c) - min(c) < 0.02
    rg = lambda c: c[0] / max(1, c[1])

    try:
        E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-site')")
        E(HELP)
        E("KERN.scenario('gartenbau').run()")
        steps(10)
        time.sleep(1.0)
        steps(4)
        E("window.GG && GG.falt && GG.falt.alles && GG.falt.alles(true)")
        E("GAME.setView3(false, true)")
        E("JA.neu()")
        # ---- no new shader program: the first time each kind of day is applied – gold, the fall, bare, leafing out – and summer again
        blick('dach_n')
        E("GAME.shot()")
        PT = {d: E(f"JA.progTag({d})") for d in [283, 310, 15, 105]}
        PT[0] = E("JA.progTag(null)")
        E("GAME.shot()")
        GM = J("DORFJAHR.jetzt()")
        # (v25-blick: four days, four pictures – and once more when the picture of the bare twigs, loaded on the first winter's day, arrives on that day)
        ck('no new shader program when the village’s trees change with the day (10 October, 6 November, 15 January, 15 April, back to June): the far cards’ pictures are drawn with programs that exist',
           all(v == 0 for v in PT.values()) and GM['fern']['gemalt'] in (4, 5) and GM['fern']['gebaut'] and GM['doy'] == 152, json.dumps([PT, GM['fern']]))
        GM = GM['fern']['gemalt']
        # ---- the first of June: as built
        DJ = {'juni': J("JA.dinge()")}
        D0 = J("DORFJAHR.jetzt()")
        F0 = J("JA.fern()")
        M0 = J("JA.mat()")
        G0 = J("JA.geteilt()")
        P0 = E("JA.programme()")
        print('note juni', json.dumps(D0), json.dumps(F0), json.dumps(M0), P0, flush=True)
        N = D0['nah']
        ck('the village draws 3D crowns of its four broadleaf looks near the garden and cards beyond – all with one material',
           all(k in N and N[k]['baeume'] > 0 and N[k]['netze'] > 0 for k in LOOKS) and F0['karten'] > 1000 and M0 and M0['einMaterial'], json.dumps([{k: [N[k]['baeume'], N[k]['netze']] for k in N}, F0]))
        ck('on the first of June every look is in summer: all its leaf cards drawn, every crown mesh in the picture',
           D0['doy'] == 152 and all(N[k]['phase'] == 'sommer' and voll(N[k]) for k in LOOKS), json.dumps({k: [N[k]['phase'], N[k]['karten'], N[k]['gezeichnet'], N[k]['netze']] for k in N}))
        # (natur-baeume, 23.12.2026: asked is the colour that shows – the yellow picture as the leaf material shows it × the factor –, not the factor alone: the material
        # takes part of the yellow out of the picture itself, a smaller factor makes the same green; green over red was 3.3, now it is 2.5)
        GB = J("(() => { const L = LAUBJAHR.kit().aspen.leaf, B = LAUBJAHR.bildMittel(L.map, L.color); return [B.roh[0] * L.color.r, B.roh[1] * L.color.g, B.roh[2] * L.color.b]; })()")
        GZ = [GB[i] * N['aspen']['farbe'][i] for i in range(3)]
        ck('in summer the trees keep their colours as built (the aspens: tinted green, V21c); the far cards show the built atlas',
           all(grau(N[k]['farbe']) and N[k]['faktor'] == [1, 1, 1] for k in LOOKS if k != 'aspen') and N['aspen']['farbe'][1] > N['aspen']['farbe'][0] * 2 and GB[0] > GB[1] and GZ[1] > 1.4 * max(GZ[0], GZ[2])
           and D0['fern']['gebaut'] and not D0['fern']['eigen'], json.dumps([{k: N[k]['farbe'] for k in N}, GB, GZ, D0['fern']]))
        zeit('sommer')
        blick('dach_n')
        K_S = J("JA.kosten()")
        bilder('sommer')
        # ---- autumn
        zeit('herbst')
        DJ['herbst'] = J("JA.dinge()")
        H = J("DORFJAHR.jetzt()")
        HB = J("DORFJAHR.bild()")
        print('note herbst', json.dumps(H), json.dumps(HB), flush=True)
        NH = H['nah']
        ck('„Herbst“ (10 October): the leaves are on; lime and maple (the look oakA) are gold, birch and aspen have begun, the oaks and the ash are still green',
           H['doy'] == 283 and all(NH[k]['sichtbar'] and NH[k]['anteil'] > 0.9 for k in LOOKS) and NH['oakA']['gelb'] > 0.6 and 0.2 < NH['aspen']['gelb'] < NH['oakA']['gelb']
           and NH['oakB']['gelb'] < 0.15 and NH['ash']['gelb'] == 0, json.dumps({k: [NH[k]['phase'], NH[k]['anteil'], NH[k]['gelb']] for k in NH}))
        ck('… on the 3D crowns: the look oakA wears warm colours (red over green over blue), the oaks next to it not yet',
           NH['oakA']['farbe'][0] > NH['oakA']['farbe'][1] * 2 and NH['oakA']['farbe'][1] > NH['oakA']['farbe'][2] * 1.5
           and NH['oakB']['farbe'][0] / NH['oakB']['farbe'][1] < 0.6 * NH['oakA']['farbe'][0] / NH['oakA']['farbe'][1],
           json.dumps({k: NH[k]['farbe'] for k in NH}))
        ck('… on the far cards: pictures drawn for the day are shown instead of the built atlas (1920 x 384), the look oakA gold, the ash green',
           H['fern']['eigen'] and not H['fern']['gebaut'] and H['fern']['gemalt'] == GM + 1 and H['fern']['px'] == [1920, 384] and HB
           and HB['oakA']['farbe'][0] > HB['oakA']['farbe'][1] and HB['ash']['farbe'][1] > HB['ash']['farbe'][0], json.dumps([H['fern'], HB]))
        bilder('herbst')
        # ---- winter
        zeit('winter')
        bunShot('winter')
        DJ['winter'] = J("JA.dinge()")
        W = J("DORFJAHR.jetzt()")
        WB = J("DORFJAHR.bild()")
        print('note winter', json.dumps(W), json.dumps(WB), flush=True)
        NW = W['nah']
        ck('„Winter“ (15 January): every broadleaf look is bare – none of its leaf cards is drawn and none of its crown meshes is in the picture',
           W['doy'] == 15 and all(NW[k]['phase'] == 'kahl' and all(c[0] == 0 for c in NW[k]['karten']) and NW[k]['gezeichnet'] == 0 for k in LOOKS), json.dumps({k: [NW[k]['phase'], NW[k]['karten'], NW[k]['gezeichnet']] for k in NW}))
        dunkel = lambda c: c[1] <= c[0] + 6 and c[2] <= c[1] + 6 and max(c) < 160 and (max(c) - min(c)) < 0.5 * max(c)
        ck('… the far cards: bare pictures – far less of each broadleaf cell is covered than in October, what is left is the grey-brown of bark and twigs; the pine’s picture is as it was',
           W['fern']['eigen'] and W['fern']['gemalt'] == GM + 2 and all(WB[k]['deckung'] < 0.75 * HB[k]['deckung'] and dunkel(WB[k]['farbe']) for k in LOOKS)
           and abs(WB['pine']['deckung'] - HB['pine']['deckung']) < 0.01 and all(abs(WB['pine']['farbe'][i] - HB['pine']['farbe'][i]) <= 2 for i in range(3)), json.dumps([WB, HB]))
        blick('dach_n')
        K_W = J("JA.kosten()")
        # (natur-baeume, 23.12.2026: the garden’s own trees show their bare twigs now – fewer triangles still, no longer a tenth)
        ck('a frame in winter draws fewer triangles than the same view in summer (bare crowns are not drawn, the garden’s own show their twigs; the draw calls of the two days differ by more than the trees)',
           K_W['tris'] < 0.95 * K_S['tris'], json.dumps([K_S, K_W]))
        # another world dresses the cards' material itself (the border flashback's November): the built atlas is back for it
        E("(() => { const m = RATSCHER.trees[0].material; window.JA_AT = m.alphaTest; m.alphaTest = 0.58; })()")
        steps(3)
        X1 = J("DORFJAHR.jetzt().fern")
        E("(() => { const m = RATSCHER.trees[0].material; m.alphaTest = window.JA_AT; })()")
        steps(3)
        X2 = J("DORFJAHR.jetzt().fern")
        ck('a world that dresses the cards’ material itself keeps the built atlas; given back, the day’s pictures return without being drawn again',
           X1['fremd'] and X1['gebaut'] and not X1['eigen'] and X2['eigen'] and not X2['fremd'] and X2['gemalt'] == GM + 2 and all(J("JA.mat()")[q] == M0[q] for q in ['alphaTest', 'farbe', 'einMaterial']), json.dumps([X1, X2]))
        bilder('winter')
        # ---- spring
        zeit('fruehling')
        DJ['fruehling'] = J("JA.dinge()")
        Fr = J("DORFJAHR.jetzt()")
        FB = J("DORFJAHR.bild()")
        print('note fruehling', json.dumps(Fr), json.dumps(FB), flush=True)
        NF = Fr['nah']
        ck('„Frühling“ (15 April): birch, aspen, lime and maple leaf out – a share of their cards in a fresh green; the oaks and the ash are still bare',
           Fr['doy'] == 105 and all(NF[k]['phase'] == 'austrieb' and 0.2 < NF[k]['anteil'] < 0.6 and all(0 < c[0] < c[1] for c in NF[k]['karten']) and NF[k]['gezeichnet'] == NF[k]['netze'] for k in ['oakA', 'aspen'])
           and NF['oakA']['faktor'][1] > 1 and NF['oakA']['faktor'][2] < 0.9 and all(NF[k]['phase'] == 'kahl' and NF[k]['gezeichnet'] == 0 for k in ['ash', 'oakB']),
           json.dumps({k: [NF[k]['phase'], NF[k]['anteil'], NF[k]['karten'], NF[k]['faktor']] for k in NF}))
        ck('… the far cards: the early look greener and fuller than in winter, thinner than in October',
           Fr['fern']['eigen'] and Fr['fern']['gemalt'] == GM + 3 and WB['oakA']['deckung'] < FB['oakA']['deckung'] < HB['oakA']['deckung'] and FB['oakA']['farbe'][1] - FB['oakA']['farbe'][0] > WB['oakA']['farbe'][1] - WB['oakA']['farbe'][0] + 5, json.dumps(FB))
        bilder('fruehling')
        print('note fruehling laub am pavillon', json.dumps(J("JA.laubNah(8, 3, 14)")), flush=True)
        # ---- back to summer: as built
        zeit('sommer')
        bunShot('sommer')
        DJ['sommer'] = J("JA.dinge()")
        S = J("DORFJAHR.jetzt()")
        ck('„Sommer“ again: every look full and in its colours as on the first of June, the built atlas back on the cards',
           all(S['nah'][k]['phase'] == 'sommer' and voll(S['nah'][k]) and S['nah'][k]['farbe'] == N[k]['farbe'] for k in LOOKS) and S['fern']['gebaut'] and not S['fern']['eigen'],
           json.dumps([{k: S['nah'][k]['farbe'] for k in LOOKS}, S['fern']]))
        ck('what is shared stays as built through the year: the kit’s leaf materials, pictures and cards, the cards’ material (colour, alpha test), the kinds of the far cards',
           J("JA.geteilt()") == G0 and all(G0[k] and G0[k]['sichtbar'] and G0[k]['karten'] for k in LOOKS) and J("JA.mat()") == M0 and J("JA.fern()") == F0, json.dumps([G0, M0]))
        print('note dinge', json.dumps(DJ), flush=True)
        dj = DJ
        ck('the ponds’ reeds: green as built in June and on 21 June, turning on 10 October, pale straw on 15 January and on 15 April; the bulrushes’ heads paler in winter',
           dj['juni']['schilf'] == 0 and dj['juni']['halm'] == '93a35c' and dj['sommer']['halm'] == '93a35c' and dj['sommer']['kolben'] == '4a3324' and 0.4 < dj['herbst']['schilf'] < 0.7
           and dj['winter']['schilf'] == 1 and dj['winter']['halm'] == 'b3a283' and dj['fruehling']['halm'] == 'b3a283' and dj['winter']['kolben'] != '4a3324', json.dumps(dj))
        ck('the potted plants on the roof terrace: outside in June, inside on 10 October, 15 January and 15 April (their leaves not drawn), out again on 21 June',
           dj['juni']['terrasse'][1] >= 2 and dj['juni']['terrasse'][0] == dj['juni']['terrasse'][1] and dj['sommer']['terrasse'][0] == dj['sommer']['terrasse'][1]
           and all(dj[k]['terrasse'][0] == 0 and dj[k]['kuebel']['draussen'] is False for k in ['herbst', 'winter', 'fruehling']), json.dumps({k: [dj[k]['terrasse'], dj[k]['kuebel']] for k in dj}))
        # the geraniums of the bungalow window boxes: out in summer, hidden in winter (the boxes stay standing); skipped while none is planned in
        gn = {k: dj[k]['geranien'] for k in dj}
        if gn['juni']['n'] > 0:
            ck('the geraniums of the bungalow window boxes: out in summer (21 June), hidden in winter (15 January), in autumn and spring',
               gn['sommer']['draussen'] is True and gn['juni']['draussen'] is True and all(gn[k]['draussen'] is False for k in ['herbst', 'winter', 'fruehling']),
               json.dumps(gn))
        else:
            print('note geranien n = 0 - the bungalow window boxes are not planned in this scene; the geranien check is skipped', flush=True)
        # (other things of the world compile programs of their own as the days go – a figure's shadow, for one: listed above per season)
        print('note programme', P0, '->', E("JA.programme()"), flush=True)
        print('note kosten', json.dumps({'sommer': K_S, 'winter': K_W}), flush=True)
    except Exception as ex:
        ck('the test ran to its end', False, repr(ex)[:300])
    ck.errors(errs, ignore=('Texture marked for update', 'Failed to load resource'))
sys.exit(ck.done())
