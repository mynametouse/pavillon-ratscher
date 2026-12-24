# garten-echt: planned things sit on the ground – checks in the browser, on the laptop's graphics tiers.
# Falko, 15.12.2026 (Dell Latitude 7290, onboard graphics: tier „mittel“ or „schnell“): „Sieht nicht echt genug aus“. On those tiers
# nothing seats a planned thing under a grey sky (no cast shadows; ambient occlusion coarse or off). gbau/gb_echt.js lays a soft shade
# on the ground under and round every planned thing that stands:
#   - a house, a raised bed, a bench, a hedge, a roof on posts have one; what lies as the ground itself (gravel, a pond) has none
#   - it darkens the lawn at the wall and leaves it alone three metres away; deeper under a grey sky than in sunshine
#   - no new shader program (the program of the figures' soft shadows), one draw call per thing, a few hundred triangles; never picked
#   - it moves, hides (Vorher | Nachher) and goes with its thing; nothing is left behind
#   - the garden of today has the same while the mode is on: one mesh for its buildings (not the pavilion) and trees, built once,
#     lighter under bare crowns, gone with „Beenden“
#   - the lawn seen from above is not one colour (garden/rasen_echt.js painted into the ground's overview): patches over open lawn,
#     darker under the crowns; worn by feet between the doors (garden/boden_echt.js)
#   - the Vogelblick's shadow box grows with the distance (GBECHT.kasten, game/game.js): its cost counted, no new shadow map while
#     turning round the target, a few while zooming
# The page is drawn as on a graphics card (the test browser has none – see garten_echt_blick.py): the tier's own shadow map.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9088 --serve garten_echt:mittel      (or :schnell)
import sys, os, time, json, base64
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
TIER = sys.argv[2] if len(sys.argv) > 2 and sys.argv[2] in ('hoch', 'mittel', 'schnell') else 'mittel'
OUT = lib.out(os.path.join('garten_echt', TIER))
ck = lib.Checks('garten_echt')

GPU = """(() => { const pat = P => { if (!P) return; const g = P.prototype.getParameter; P.prototype.getParameter = function (p) {
  return p === 37446 ? 'ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11 vs_5_0 ps_5_0, D3D11)' : g.call(this, p); }; };
  pat(window.WebGL2RenderingContext); pat(window.WebGLRenderingContext); })()"""

HELP = r"""window.EK = {
  // one frame, counted (as viz3/test/fotoref.py): draw calls and triangles of the picture and of the shadow pass, and the picture
  zaehle(bild) { const R = GAME.R, I = { M: [0, 0], S: [0, 0] }, rbd = R.renderBufferDirect;
    R.renderBufferDirect = function (camera, scene, geometry, material, object, group) {
      const n = geometry.index ? geometry.index.count : geometry.attributes.position ? geometry.attributes.position.count : 0, r = I[scene ? 'M' : 'S'];
      r[0]++; r[1] += Math.round((group ? group.count : n) / 3) * (object.isInstancedMesh ? object.count : 1);
      return rbd.call(this, camera, scene, geometry, material, object, group); };
    try { R.shadowMap.needsUpdate = true; GAME.shot(); } finally { R.renderBufferDirect = rbd; }
    const img = bild ? document.querySelector('#stage canvas').toDataURL('image/jpeg', 0.9) : null;
    return { img, calls: I.M[0], tris: I.M[1], shCalls: I.S[0], shTris: I.S[1], programs: R.info.programs.length, geometries: R.info.memory.geometries }; },
  // the mean brightness (0…255) of the picture round a site point on the ground, read right after a frame
  hell(x, y, z = 0.05, n = 5) { GAME.shot(); const R = GAME.R, gl = R.getContext(), c = R.domElement, v = new THREE.Vector3(x, z, -y).project(GAME.cam),
      px = Math.round((v.x * 0.5 + 0.5) * c.width), py = Math.round((v.y * 0.5 + 0.5) * c.height), w = 2 * n + 1, buf = new Uint8Array(w * w * 4);
    gl.readPixels(px - n, py - n, w, w, gl.RGBA, gl.UNSIGNED_BYTE, buf); let s = 0; for (let i = 0; i < buf.length; i += 4) s += 0.2126 * buf[i] + 0.7152 * buf[i + 1] + 0.0722 * buf[i + 2];
    return { l: +(s / (w * w)).toFixed(2), px, py, drin: v.z < 1 && px > n && py > n && px < c.width - n && py < c.height - n }; },
  // the shade of thing id: its mesh in the thing's group
  schatten(id) { const L = GB3D.LIVE.get(id); if (!L) return null; const c = L.group.children.filter(q => q.userData && q.userData.echt);
    if (!c.length) return { n: 0 }; const m = c[0], P = GAME.R.properties.get(m.material), w = new THREE.Vector3(); m.getWorldPosition(w);
    return { n: c.length, tris: m.geometry.index.count / 3, name: m.name, mat: m.material.name, prog: P && P.currentProgram ? P.currentProgram.id : null, cast: m.castShadow, order: m.renderOrder,
      durch: m.material.transparent && !m.material.depthWrite, x: +w.x.toFixed(3), z: +w.z.toFixed(3), sichtbar: m.visible && L.group.visible, kinder: L.group.children.length }; },
  progs: () => GAME.R.info.programs.filter(p => !p.pavAnkunft).map(p => p.id),
  // a ray straight down on the ground beside thing id: what the picking of the garden mode's hand would meet among the planned things
  treffer(id, dx, dy) { const L = GB3D.LIVE.get(id), ray = new THREE.Raycaster(new THREE.Vector3(L.it.x + dx, 8, -(L.it.y + dy)), new THREE.Vector3(0, -1, 0));
    return ray.intersectObjects([L.group], true).map(h => h.object.name || h.object.material.name || '?'); },
}"""

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier=TIER)
    pg.add_init_script(GPU)
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def bild(name):
        r = J("EK.zaehle(true)")
        open(os.path.join(OUT, name + '.jpg'), 'wb').write(base64.b64decode(r.pop('img').split(',')[1]))
        print('shot', name, json.dumps(r), flush=True)
        return r

    def wetter(w):
        E(f"WETTER.preset('{w}'); WETTER.snap(); DN.update(true)")
        lib.settle_light(pg, 12)
        steps(4)

    try:
        lib.garten(pg, port, '?gg&wetter=bedeckt')
        E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-site')")
        E(HELP)
        E("KERN.scenario('gartenbau').run()")
        E("window.GG && GG.falt && GG.falt.alles && GG.falt.alles(true)")   # (agent klar: every fold-out open)
        steps(10)
        time.sleep(1.0)
        E("GAME.setView3 && GAME.setView3(false)")
        E("CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 13 * 60; DN.update(true)")
        lib.settle_light(pg)
        st = J("({ tier: GAME.RENDER.tier, soft: GLINFO.soft, karte: GAME.scene.children.find(o => o.isDirectionalLight && o.castShadow).shadow.mapSize.x, ao: !!(GAME.RENDER.ao && GAME.RENDER.ao.enabled), an: GBECHT.S.an })")
        ck(f'tier „{TIER}“ as on a graphics card: its own shadow map, ambient occlusion only above „schnell“',
           st['tier'] == TIER and st['soft'] is False and st['karte'] == {'hoch': 4096, 'mittel': 2048, 'schnell': 1024}[TIER] and st['ao'] == (TIER != 'schnell') and st['an'], json.dumps(st))

        # ---- first without the shade: everything the things themselves need is compiled ----
        E("GBECHT.schalte(false)")
        ids = {}
        for typ, x, y, az in (('laube', -5.0, -22.0, 180), ('hochbeet', -8.0, -16.5, 90), ('gartenbank', -2.0, -17.0, 270), ('hecke', -5.0, -13.0, 90),
                              ('pergola', 1.5, -16.0, 90), ('kies', -8.0, -26.5, 0), ('teich', 2.0, -26.0, 0)):
            ids[typ] = E(f"GBAU.add('{typ}', {x}, {y}, {{ az: {az} }})")
        E("GG.waehle(null); GG.arm && GG.arm(null)")
        steps(10)
        time.sleep(1.2)
        steps(6)
        H = ids['laube']
        VIEWS = {'vogel': "GGANSICHT.geh('vogel', { sofort: true, ganz: true }); GAME.orbit(300, 30, 13, [-5, -21.6, 0.8])",
                 'steil': "GGANSICHT.geh('vogel', { sofort: true, ganz: true }); GAME.orbit(350, 62, 9, [-5, -19.6, 0.3])",
                 'fuss': "GGANSICHT.geh('fuss', { sofort: true, x: -9.2, y: -18.2 }); GAME.setView3 && GAME.setView3(false); GAME.view(-9.2, -18.2, KERN.ground(-9.2, -18.2) + 1.65, 132, -12, 60)",
                 'plan': "GGANSICHT.geh('plan', { sofort: true, ganz: true }); GAME.P.tx = -4; GAME.P.ty = -20; GAME.P.th = 26"}

        def schau(v):
            E(VIEWS[v])
            steps(8)
            time.sleep(0.4)
            if v == 'fuss': E(VIEWS[v].split('; ')[-1] + '; 0')
            steps(2)

        # every view once without the shade: what the things themselves need is compiled now
        for v in ('plan', 'fuss', 'vogel'):
            schau(v)
            E("GAME.shot()")
        p0 = J("EK.progs()"); L0 = lib.progs_liste(pg)
        no = {k: J(f"EK.schatten({v})") for k, v in ids.items()}
        HEUTE = "(() => { let n = 0, tris = 0; GAME.scene.traverse(o => { if (o.name === 'gbecht:heute') { n++; tris += o.geometry.index.count / 3; } }); return Object.assign({ n, netz: tris }, GBECHT.S.heute); })()"
        hh0 = J(HEUTE)
        ck('switched off, no planned thing has a shade and the garden of today has none', all(s and s['n'] == 0 for s in no.values()) and E("GBECHT.S.n") == 0 and hh0['n'] == 0 and hh0['tris'] == 0,
           json.dumps([{k: s and s['n'] for k, s in no.items()}, hh0]))
        # brightness of the lawn a step from the house's side wall and three metres from it (Vogelblick, grey sky)
        it = J(f"(() => {{ const it = GBAU.state.items.find(q => q.id === {H}); return [it.x, it.y, it.az]; }})()")
        nah = J(f"GB3D.toSite(GB3D.rotOf({{ x: {it[0]}, y: {it[1]}, az: {it[2]} }}), -1.5 - 0.5, -0.2)")
        fern = J(f"GB3D.toSite(GB3D.rotOf({{ x: {it[0]}, y: {it[1]}, az: {it[2]} }}), -1.5 - 3.4, -0.2)")

        # ---- each view without and with the shade, one frame after the other at the same camera ----
        ohne, mit, h0, h1 = {}, {}, None, None
        for v in ('plan', 'fuss', 'vogel', 'steil'):
            schau(v)
            E("GBECHT.schalte(false)")
            J("EK.zaehle(false)")   # (a frame to settle: levels of detail, the shadow map)
            ohne[v] = bild('a_' + v + '_ohne')
            if v == 'steil': h0 = [J(f"EK.hell({p[0]}, {p[1]})") for p in (nah, fern)]
            E("GBECHT.schalte(true)")
            mit[v] = bild('a_' + v + '_mit')
            if v == 'steil': h1 = [J(f"EK.hell({p[0]}, {p[1]})") for p in (nah, fern)]
        p1 = J("EK.progs()")
        sh = {k: J(f"EK.schatten({v})") for k, v in ids.items()}
        S = J("GBECHT.S")
        hh = J(HEUTE)
        print('SHADE', json.dumps(sh), json.dumps(S), json.dumps(hh), flush=True)
        ck('the garden of today: one mesh for its buildings (without the pavilion) and trees, built once, at most 16 000 triangles',
           hh['n'] == 1 and hh['netz'] == hh['tris'] and 500 < hh['tris'] <= 16000 and hh['bau'] >= 5 and hh['baum'] >= 10 and hh['laub'] > 0.9, json.dumps(hh))
        ck('a house, a raised bed, a bench, a hedge and a pergola have a shade on the ground – one mesh each; a gravel area and a pond (the ground itself) none',
           all(sh[k]['n'] == 1 for k in ('laube', 'hochbeet', 'gartenbank', 'hecke', 'pergola')) and sh['kies']['n'] == 0 and sh['teich']['n'] == 0 and S['n'] == 5, json.dumps({k: s['n'] for k, s in sh.items()}))
        neu = [p for p in p1 if p not in p0]
        progs = {s['prog'] for s in sh.values() if s['n']}
        ck('no new shader program: the shades draw with one program that was there before (the figures’ soft shadows)', not neu and len(progs) == 1 and None not in progs and progs <= set(p0), json.dumps([sorted(progs, key=str), neu, lib.progs_neu(L0, lib.progs_liste(pg)), len(p0), len(p1)]))
        ck('a shade casts no shadow, is see-through without writing depth and drawn before glass and wire', all(not s['cast'] and s['durch'] and s['order'] < 0 for s in sh.values() if s['n']), json.dumps({k: [s.get('cast'), s.get('durch'), s.get('order')] for k, s in sh.items()}))
        ck('at most 2 400 triangles a thing', all(s['tris'] <= 2400 for s in sh.values() if s['n']) and S['tris'] == sum(s['tris'] for s in sh.values() if s['n']), json.dumps({k: s.get('tris') for k, s in sh.items()}))
        # cost in the three views: the picture's draw calls and triangles with and without
        kost = {v: [mit[v]['calls'] - ohne[v]['calls'], mit[v]['tris'] - ohne[v]['tris']] for v in mit}
        print('COST', TIER, json.dumps({v: {'ohne': [ohne[v]['calls'], ohne[v]['tris']], 'mit': [mit[v]['calls'], mit[v]['tris']], 'schatten': [ohne[v]['shCalls'], mit[v]['shCalls']]} for v in mit}), flush=True)
        ck('cost: at most one draw call and its triangles per thing and one for the garden of today more in the picture (a shade is never in the shadow map: it casts none)',
           all(0 <= k[0] <= S['n'] + 1 and 0 <= k[1] <= S['tris'] + hh['tris'] for k in kost.values()), json.dumps(kost))
        r_nah, r_fern = h1[0]['l'] / max(1, h0[0]['l']), h1[1]['l'] / max(1, h0[1]['l'])
        ck('under a grey sky the lawn half a metre from the wall is clearly darker with the shade, three metres away it is as it was',
           h0[0]['drin'] and h0[1]['drin'] and r_nah < 0.9 and 0.97 < r_fern < 1.03, json.dumps([h0, h1, round(r_nah, 3), round(r_fern, 3)]))
        s_grau = S['s']

        # ---- never picked ----
        tr = J(f"EK.treffer({H}, 0, 0)")
        tb = J(f"(() => {{ const it = GBAU.state.items.find(q => q.id === {H}), p = GB3D.toSite(GB3D.rotOf(it), -1.5 - 0.75, 0); return EK.treffer({H}, p[0] - it.x, p[1] - it.y); }})()")
        ck('a ray on the house meets the house, a ray on the lawn beside it – where the shade lies – meets nothing (the shade is never picked)', len(tr) > 0 and 'gbecht:boden' not in tr and tb == [], json.dumps([tr[:3], tb]))

        # ---- it moves, hides and goes with its thing ----
        a = sh['laube']
        E(f"GB3D.move({H}, {it[0] + 2}, {it[1]}, {it[2]})")
        steps(1)
        bq = J(f"EK.schatten({H})")
        E(f"GB3D.move({H}, {it[0]}, {it[1]}, {it[2]})")
        steps(1)
        ck('dragged, the shade goes along with its thing', abs(bq['x'] - a['x'] - 2) < 1e-3 and abs(bq['z'] - a['z']) < 1e-3, json.dumps([a['x'], bq['x']]))
        E("GGANSICHT.vorher(true)")
        steps(2)
        v1 = J(f"EK.schatten({H})")
        E("GGANSICHT.vorher(false)")
        steps(2)
        v2 = J(f"EK.schatten({H})")
        ck('„Vorher“ hides it with the thing, „Nachher“ shows it again', not v1['sichtbar'] and v2['sichtbar'], json.dumps([v1['sichtbar'], v2['sichtbar']]))
        E("GAME.shot()")   # (the door leaves made anew by „Nachher“ are counted once they are drawn)
        g0 = E("GAME.R.info.memory.geometries")
        n0 = E("GBECHT.S.n")
        x = E("GBAU.add('wassertank', -9.0, -20.5, {})")
        E("GG.waehle(null)")
        steps(4)
        E("GAME.shot()")
        n1, t1 = E("GBECHT.S.n"), J(f"EK.schatten({x})")
        E(f"GBAU.remove({x})")
        steps(4)
        E("GAME.shot()")
        n2, g2 = E("GBECHT.S.n"), E("GAME.R.info.memory.geometries")
        ck('a thing set gets its shade, a thing taken away leaves none behind (meshes and geometries as before)', n1 == n0 + 1 and t1['n'] == 1 and n2 == n0 and g2 <= g0, json.dumps([n0, n1, n2, g0, g2]))
        # an option changed (the house built anew): still one shade
        E(f"GBAU.setOpt({H}, 'farbe', 'gruen')")
        steps(4)
        o1 = J(f"EK.schatten({H})")
        ck('a house built anew (another colour) has one shade again', o1['n'] == 1 and E("GBECHT.S.n") == n0, json.dumps([o1['n'], E("GBECHT.S.n")]))

        # ---- the garden of today follows the season and goes with the mode ----
        b0 = E("GBECHT.S.heute.builds")
        E("GBAU.add('insektenhotel', -9.5, -14.0, {})")
        steps(3)
        E("GAME.shot()")
        b1 = E("GBECHT.S.heute.builds")
        ck('a planned thing set: the garden of today’s shade is not built anew (the site is the same)', b1 == b0, json.dumps([b0, b1]))
        # a building of today taken away in the draft: its shade goes with it, and comes back with „Rückgängig“
        E("GBAU.bestand('holzhaus', { weg: true })")
        steps(4)
        E("GAME.shot()")
        w1 = J(HEUTE)
        E("GBAU.undo()")
        steps(4)
        E("GAME.shot()")
        w2 = J(HEUTE)
        ck('a building of today taken away in the draft loses its shade, „Rückgängig“ brings both back',
           w1['n'] == 1 and w1['bau'] == hh['bau'] - 1 and w1['tris'] < hh['tris'] and w2['bau'] == hh['bau'] and w2['tris'] == hh['tris'], json.dumps([hh['bau'], hh['tris'], w1, w2]))
        if E("!!(window.GGSONNE && GGSONNE.jahreszeit)"):
            E("GGSONNE.jahreszeit('winter')")
            steps(6)
            lib.settle_light(pg, 8)
            E("GAME.shot()")
            time.sleep(0.3)
            steps(2)
            E("GAME.shot()")
            wi = J(HEUTE)
            E("GGSONNE.jahreszeit('sommer')")
            steps(6)
            lib.settle_light(pg, 8)
            E("GAME.shot()")
            time.sleep(0.3)
            steps(2)
            E("GAME.shot()")
            so = J(HEUTE)
            ck('winter: the trees are bare – the shade under their crowns is built anew, lighter; summer brings it back', wi['laub'] < 0.3 and wi['builds'] > b1 and wi['n'] == 1 and so['laub'] > 0.9 and so['builds'] > wi['builds'], json.dumps([wi, so]))
        # ---- sunshine: lighter (the cast shadows do the work) – the sun's strength set by hand, a frame drawn, the shade's strength read ----
        st2 = J("""(() => { const sun = GAME.scene.children.find(o => o.isDirectionalLight && o.castShadow), i0 = sun.intensity, r = [];
          for (const i of [0.2, 3.4]) { sun.intensity = i; GAME.shot(); r.push(GBECHT.S.s); } sun.intensity = i0; GAME.shot(); return r; })()""")
        ck('the shade is deeper under a grey sky than in sunshine', st2[0] > 1.3 and 0.5 < st2[1] / st2[0] < 0.7, json.dumps([round(v, 3) for v in st2] + [round(s_grau, 3)]))
        # pictures in sunshine (the weather „klar“ – a cloud may still stand before the sun)
        wetter('klar')
        for v in ('vogel', 'fuss'):
            schau(v)
            E("GBECHT.schalte(false)")
            J("EK.zaehle(false)")
            bild('b_' + v + '_sonne_ohne')
            E("GBECHT.schalte(true)")
            bild('b_' + v + '_sonne_mit')
        print('note sun', E("GAME.scene.children.find(o => o.isDirectionalLight && o.castShadow).intensity"), E("GBECHT.S.s"), flush=True)
        # ---- the planner's trees and shrubs: a shade under their crowns, hidden with them ----
        PF = "(() => { let m = null; GAME.scene.traverse(o => { if (o.name === 'gbecht:pflanzen') m = o; }); return m ? { tris: m.geometry.index.count / 3, sichtbar: m.visible } : null; })()"
        pg.wait_for_function("window.GPLAN && GPLAN.ready", timeout=90000)
        ap = J("GPLAN.data.db.list.map(p => p.id).filter(i => i.startsWith('apfel') || i === 'hasel')")
        for k, pid in enumerate(ap[:2]):
            E(f"GPLAN.add('{pid}', {-9.0 + 3 * k}, -11.0)")
        steps(4)
        E("GAME.shot()")
        p1 = J(PF)
        E("GPLAN.setShow(false)")
        steps(2)
        E("GAME.shot(); GAME.shot()")
        p2 = J(PF)
        E("GPLAN.setShow(true)")
        steps(2)
        E("GAME.shot(); GAME.shot()")
        p3 = J(PF)
        ck('the planner’s trees and shrubs have a shade on the ground (one mesh); hidden with the plants, back with them',
           len(ap) >= 1 and p1 and p1['tris'] > 10 and p1['sichtbar'] and p2 and not p2['sichtbar'] and p3 and p3['sichtbar'] and E("GBECHT.S.pflanzen") == p1['tris'], json.dumps([ap[:2], p1, p2, p3]))

        # ---- the lawn seen from above: the ground's overview (240 × 240 m) read where it is painted ----
        RASEN = r"""(() => { let m = null; GAME.scene.traverse(o => { if (!m && o.isMesh && o.geometry && o.geometry.parameters && o.geometry.parameters.width === 240 && o.material && o.material.map && o.material.map.image && o.material.map.image.getContext) m = o; });
          if (!m) return null; const c = m.material.map.image, W = c.width, q = c.getContext('2d'), px = (x, y) => [Math.round((x + 120) / 240 * W), Math.round((120 - y) / 240 * W)];
          const mit = (x, y, r) => { const [cx, cy] = px(x, y), n = Math.max(1, Math.round(r / 240 * W)), d = q.getImageData(cx - n, cy - n, 2 * n + 1, 2 * n + 1).data; let R = 0, G = 0, B = 0, k = 0; for (let i = 0; i < d.length; i += 4) { R += d[i]; G += d[i + 1]; B += d[i + 2]; k++; } return [R / k, G / k, B / k]; };
          const L = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2], Y = c => (c[0] + c[1]) / 2 - c[2], S = c => (Math.max(...c) - Math.min(...c)) / Math.max(1, ...c);
          // open lawn east of the track (7 × 12 one-metre cells): its mean and the spread of its brightness
          const zellen = []; for (let i = 0; i < 7; i++) for (let j = 0; j < 12; j++) zellen.push(mit(5 + i, -26 + j, 0.4));
          const ref = [0, 1, 2].map(k => zellen.reduce((s, c) => s + c[k], 0) / zellen.length), lz = zellen.map(L), lm = lz.reduce((s, v) => s + v, 0) / lz.length;
          const streu = Math.sqrt(lz.reduce((s, v) => s + (v - lm) * (v - lm), 0) / lz.length);
          const inP = (x, y, P) => { let a = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const u = P[i], v = P[j]; if (u[1] > y !== v[1] > y && x < ((v[0] - u[0]) * (y - u[1])) / (v[1] - u[1]) + u[0]) a = !a; } return a; };
          const G = (window.SITE && SITE.garden) || [], T = ((window.SITE && SITE.trees) || []).filter(t => t[5] == null && t[2] >= 2.5 && inP(t[0], t[1], G));
          const baum = T.map(t => L(mit(t[0], t[1], 0.8)) - L(ref)), baumS = T.map(t => +(S(mit(t[0], t[1], 0.8)) - S(ref)).toFixed(3));
          const pfad = []; for (let y = -15; y <= -9; y += 1) pfad.push(mit(1.2 + (y + 8) / 8, y, 0.3));
          const pm = [0, 1, 2].map(k => pfad.reduce((s, c) => s + c[k], 0) / pfad.length), tuer = mit(-4.3, -36.0, 0.5);
          return { W, ref: ref.map(v => +v.toFixed(1)), streu: +streu.toFixed(2), baeume: T.length, baum: baum.map(v => +v.toFixed(1)), baumS,
            pfad: [+(L(pm) - L(ref)).toFixed(1), +(Y(pm) - Y(ref)).toFixed(1)], tuer: [+(L(tuer) - L(ref)).toFixed(1), +(Y(tuer) - Y(ref)).toFixed(1)] }; })()"""
        ra = J(RASEN)
        print('RASEN', json.dumps(ra), flush=True)
        ck('the lawn seen from above: patches over open lawn (it was one fill), darker and a fuller green under the crowns',
           ra and ra['streu'] > 3 and ra['baeume'] >= 3 and sum(ra['baum']) / len(ra['baum']) < -10 and max(ra['baum']) < -4 and sum(ra['baumS']) / len(ra['baumS']) > 0.02, json.dumps(ra))
        # (natur-boden, 23.12.2026: the trodden ways are no longer painted into the overview but stand in the map of the ground,
        # garden/boden_echt.js, which follows the doors – test/natur_boden.py looks at them closely)
        lib.until(pg, "!BODENECHT.jetzt().offen", 60)
        bo = J("""(() => { const W = (x, y, r) => { let m = 0; for (let i = -r; i <= r; i += 0.2) for (let j = -r; j <= r; j += 0.2) m = Math.max(m, (BODENECHT.an(x + i, y + j) || [0, 0])[1]); return +m.toFixed(2); };
          // (the way ends where it meets the workshop's open front, 12 m wide – not at the middle of that side: looked for all along the outline
          // of the big one of its buildings)
          const gross = GPLAN.site().buildings.filter(b => b.key === 'werkstatt').map(b => b.foot).sort((a, b) => Math.hypot(b[2][0] - b[0][0], b[2][1] - b[0][1]) - Math.hypot(a[2][0] - a[0][0], a[2][1] - a[0][1]))[0] || [];
          const F = gross.flatMap((p, i) => { const q = gross[(i + 1) % gross.length], n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1])); return Array.from({ length: n }, (_, k) => [p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n]); });
          return { gaenge: BODENECHT.jetzt().gaenge, werkstatt: F.length ? Math.max(...F.map(p => W(p[0], p[1], 1))) : null, wiese: W(9, -20, 0.4) }; })()""")
        print('BODEN', json.dumps(bo), flush=True)
        ck('… worn by feet between the doors and in front of the workshop’s', bo['gaenge'] >= 2 and bo['werkstatt'] > 0.3, json.dumps(bo))

        # ---- the Vogelblick's shadow box: as wide as the view, its cost; none anew while turning, a few while zooming ----
        SH = "GAME.scene.children.find(o => o.isDirectionalLight && o.castShadow)"
        E("GGANSICHT.geh('vogel', { sofort: true, ganz: true })")
        steps(6)
        kb = J(f"(() => {{ const s = {SH}; return [s.shadow.camera.right, GAME.P.r, GBECHT.kasten(GAME.P.r), GBECHT.kasten(9)]; }})()")
        mit = J("EK.zaehle(false)")
        # the same picture with the box of before (±16 m round the target), set by hand for one frame and put back
        alt = J(f"""(() => {{ const s = {SH}, c = s.shadow.camera, k = [c.left, c.right, c.top, c.bottom, c.far, s.shadow.normalBias, s.position.clone()], d = s.position.clone().sub(s.target.position).normalize();
          c.left = c.bottom = -16; c.right = c.top = 16; c.far = 140; c.updateProjectionMatrix(); s.shadow.normalBias = 0.025; s.position.copy(s.target.position).addScaledVector(d, 70); s.updateMatrixWorld();
          const r = EK.zaehle(false); [c.left, c.right, c.top, c.bottom, c.far, s.shadow.normalBias] = k.slice(0, 6); s.position.copy(k[6]); c.updateProjectionMatrix(); s.updateMatrixWorld(); return r; }})()""")
        print('KASTEN', TIER, json.dumps({'kasten': kb, 'mit': [mit['shCalls'], mit['shTris'], mit['calls'], mit['tris']], 'vorher': [alt['shCalls'], alt['shTris'], alt['calls'], alt['tris']]}), flush=True)
        ck('Vogelblick over the whole garden (68 m): the sun’s shadow box ±48 m (close by ±16 m as before)', kb[0] == 48 and kb[2] == 48 and kb[3] == 16, json.dumps(kb))
        ck('… its shadow map costs at most 2,5 times the triangles of the old box, the picture itself the same',
           mit['shTris'] <= 2.5 * max(1, alt['shTris']) and abs(mit['calls'] - alt['calls']) <= 2, json.dumps([mit['shCalls'], mit['shTris'], alt['shCalls'], alt['shTris']]))
        BOXK = f"(() => {{ const s = {SH}; return [s.shadow.camera.right, +s.target.position.x.toFixed(3), +s.target.position.z.toFixed(3)].join(','); }})()"   # (the box: its size and its middle – the sun itself moves on with the clock)
        def wechsel(cmds):
            n, last = 0, E(BOXK)
            for c in cmds:
                E(c + "; GAME.step(0.05); 0")
                k = E(BOXK)
                if k != last: n += 1
                last = k
            return n
        n_dreh = wechsel(["GAME.P.az += 30"] * 12)
        n_zoom = wechsel([f"GAME.P.r = {68 - 2 * (i + 1)}" for i in range(24)])
        print('KASTEN neu', TIER, json.dumps({'drehen': n_dreh, 'zoomen': n_zoom}), flush=True)
        ck('turning round the target leaves the box where it is (no new shadow map for it); zooming from 68 to 20 m moves it at most five times', n_dreh == 0 and 1 <= n_zoom <= 5, json.dumps([n_dreh, n_zoom]))

        ok, gl = lib.check_gl(pg)
        ck('at most 16 textures per shader program, none broken', ok, f"{gl['programs']} programs, max {gl['maxFrag']} fragment / {gl['maxVert']} vertex samplers")
        # ---- „Beenden“: nothing of the garden of today's shade is left ----
        E("GBAU.exit()")
        steps(4)
        aus = J(HEUTE)
        ck('„Beenden“: the garden of today’s shade is gone', aus['n'] == 0 and aus['tris'] == 0, json.dumps(aus))
    except Exception as ex:
        ck('the test ran to its end', False, repr(ex)[:300])
    ck.errors(errs, ignore=('Texture marked for update', 'Failed to load resource'))
sys.exit(ck.done())
