# garten-buendel-plan (Block 3b „Zeichenaufrufe bündeln“, 16.12.2026): the planned things in few draw calls – checks in the browser.
# Falko, 15.12.2026 (Dell Latitude 7290, onboard graphics): „Greifen und Abstecken hakt“, „Flüssiger und echter“. gbau/gb_buendel.js
# draws the planned things' meshes together, one mesh per material object (site space), and hides the furniture of a closed planned
# house while the camera is outside it farther than 20 m. Checked here, on the idea „wellness“ as viz3/test/aufrufe.py makes it:
#   - Vogelblick (74 m) and plan (92 m): the planned things' draw calls in the picture and in the sun's shadow pass with the batches and
#     without them (GBBUENDEL.schalte(false) – the code path of ?nobuendelplan), triangles, no new shader program, geometries in
#     memory, the time of the merge; the same picture (mean pixel difference, where it differs)
#   - a thing chosen by a click, hovered, dragged with the mouse (no merge while dragging, one after it), resized with a handle (none
#     while the handle is dragged), repainted (its batch takes the new material), deleted (its share of the batches gone) and back
#     with „Rückgängig“; picked by the ray as before, the batches never; a shed's door opens; winter recolours a pond's reeds
#   - the furniture of a closed house: hidden from 74 m, shown close by and when the house is chosen
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9081 --serve garten_buendel_plan:mittel
import sys, os, time, json, base64, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
TIER = sys.argv[2] if len(sys.argv) > 2 and sys.argv[2] in ('hoch', 'mittel', 'schnell') else 'mittel'
OUT = lib.out(os.path.join('garten_buendel_plan', TIER))
ck = lib.Checks('garten_buendel_plan')

HELP = r"""window.BP = {
  // whose draw call: 'plan' (a planned thing or its batch), 'innen' (furniture in a planned house), 'tuer' (a planned thing's door)
  klasse(o) { let top = o; for (let q = o; q; q = q.parent) { if (q.name && q.name.startsWith('gginnen')) return 'innen'; if (q.parent === GAME.scene) { top = q; break; } }
    if (top.name && top.name.startsWith('gbau:')) return 'plan';
    return o.userData && typeof o.userData.door === 'string' && o.userData.door.startsWith('gbau:') ? 'tuer' : 'rest'; },
  // one frame, counted: calls and triangles of the picture and of the shadow pass, by class; programs, geometries; the picture
  zaehle(bild) { const R = GAME.R, I = { M: [0, 0], S: [0, 0] }, K = { M: {}, S: {} }, rbd = R.renderBufferDirect;
    R.renderBufferDirect = function (camera, scene, geometry, material, object, group) {
      const n = geometry.index ? geometry.index.count : geometry.attributes.position ? geometry.attributes.position.count : 0, k = scene ? 'M' : 'S',
        tr = Math.round((group ? group.count : n) / 3) * (object.isInstancedMesh ? object.count : 1), c = BP.klasse(object);
      I[k][0]++; I[k][1] += tr; const e = K[k][c] || (K[k][c] = [0, 0]); e[0]++; e[1] += tr;
      return rbd.call(this, camera, scene, geometry, material, object, group); };
    try { R.shadowMap.needsUpdate = true; GAME.shot(); } finally { R.renderBufferDirect = rbd; }
    const img = bild ? document.querySelector('#stage canvas').toDataURL('image/jpeg', 0.92) : null;
    if (img) BP.bilder[bild] = img;
    const z = (k, c) => (K[k][c] || [0, 0]);
    return { img, calls: I.M[0], tris: I.M[1], shCalls: I.S[0], shTris: I.S[1], plan: z('M', 'plan'), planS: z('S', 'plan'), innen: z('M', 'innen')[0], tuer: z('M', 'tuer')[0], tuerT: z('M', 'tuer')[1],
      programs: R.info.programs.length, geometries: R.info.memory.geometries, B: Object.assign({}, GBBUENDEL.S) }; },
  bilder: {},
  // the mean difference (0…255, over r, g, b) of two pictures taken by zaehle, the share of pixels off by more than 40, their box
  async diff(a, b) { const load = s => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = BP.bilder[s]; });
    const A = await load(a), B = await load(b), w = A.width, h = A.height, c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(A, 0, 0); const da = g.getImageData(0, 0, w, h).data; g.drawImage(B, 0, 0); const db = g.getImageData(0, 0, w, h).data;
    let s = 0, big = 0, x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let i = 0, p = 0; i < da.length; i += 4, p++) { const d = Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2]); s += d;
      if (d > 120) { big++; const x = p % w, y = (p / w) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }
    return { mean: +(s / (w * h * 3)).toFixed(3), big: +(big / (w * h)).toFixed(5), box: x1 < 0 ? null : [x0, y0, x1, y1] }; },
  // a site point on the page (pixels)
  mitte() { const r = document.querySelector('#stage canvas').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width, r.height, r.left, r.top]; },
  pix(x, y, z) { const c = GAME.cam; c.updateMatrixWorld(); const v = new THREE.Vector3(x, z == null ? (KERN.ground(x, y) || 0) : z, -y).project(c), m = BP.mitte(); return [m[4] + (v.x + 1) / 2 * m[2], m[5] + (1 - v.y) / 2 * m[3]]; },
  aufBild(px, py) { const e = document.elementFromPoint(px, py); return !!e && e.tagName === 'CANVAS'; },
  it: id => { const q = GBAU.state.items.find(e => e.id === id); return q ? { id: q.id, typ: q.typ, x: q.x, y: q.y, az: q.az, w: GBAU.built(q).o.w, d: GBAU.built(q).o.d, farbe: GBAU.built(q).o.farbe } : null; },
  sel: () => (window.GG && GG.sel ? GG.sel.id : GBAU.ui.sel),
  // the vertices of all batches, and the vertices a thing draws itself now (its meshes that a batch does not stand in for)
  vert: () => GBBUENDEL.ROOT.children.reduce((s, m) => s + m.geometry.attributes.position.count, 0),
  eigen(id) { const L = GB3D.LIVE.get(id); if (!L) return null; let n = 0, v = 0, aus = 0;
    for (const c of L.group.children) if (c.isMesh && (c.userData.gbau === id || c.userData.echt)) { if (c.boundingSphere && c.boundingSphere.radius === -Infinity) aus++; else if (c.visible) { n++; v += c.geometry.attributes.position.count; } }
    return { n, v, aus, kinder: L.group.children.length, sichtbar: L.group.visible }; },
  // what a thing's meshes would add to the batches (visible, of gb_3d or its shade)
  anteil(id) { const L = GB3D.LIVE.get(id); let v = 0; for (const c of L.group.children) if (c.isMesh && c.visible && (c.userData.gbau === id || c.userData.echt)) v += c.geometry.attributes.position.count; return v; },
  // a ray straight down on a thing: what of the planned things it meets; and whether a ray through the scene ever meets a batch
  treffer(id) { const L = GB3D.LIVE.get(id), ray = new THREE.Raycaster(new THREE.Vector3(L.it.x, 12, -L.it.y), new THREE.Vector3(0, -1, 0));
    const h = ray.intersectObjects([L.group], true).map(q => q.object.userData.gbau), all = ray.intersectObject(GBBUENDEL.ROOT, true);
    return { gbau: h.filter(x => x === id).length, buendel: all.length, eimer: GBBUENDEL.ROOT.children.length }; },
  // the materials a thing's own meshes have now (uuid)
  mats: id => { const L = GB3D.LIVE.get(id); return L ? [...new Set(L.group.children.filter(c => c.isMesh && c.userData.gbau === id && c.visible).map(c => c.material.uuid))] : []; },
  imEimer: uuids => uuids.filter(u => GBBUENDEL.ROOT.children.some(b => b.material.uuid === u)).length,
  progs: () => GAME.R.info.programs.map(p => p.id),
}"""

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier=TIER)
    pg.emulate_media(reduced_motion='reduce')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def raf(n=2):
        for _ in range(n):
            E("new Promise(r => requestAnimationFrame(() => r()))")

    def ruhig(t=0.5):
        # the batches take a changed thing back after TAKT ms (a dragged one RUHE ms after its last move): wait, then a frame
        time.sleep(t)
        steps(2)
        E("GAME.shot()")

    def tuer_anzahl():
        # how many door groups the planned things have: their closed leaves are in the batches too (E5.1), so they count as well
        return J("(() => { let n = 0; for (const L of GB3D.LIVE.values()) n += (L.doors || []).length; return n; })()")

    def zaehle(name=None):
        r = J(f"BP.zaehle({json.dumps(name) if name else 'null'})")
        img = r.pop('img')
        if img and name:
            open(os.path.join(OUT, name + '.jpg'), 'wb').write(base64.b64decode(img.split(',')[1]))
        print('count', name or '-', json.dumps({k: r[k] for k in ('calls', 'tris', 'shCalls', 'shTris', 'plan', 'planS', 'innen', 'tuer', 'tuerT', 'programs', 'geometries')}),
              json.dumps({k: r['B'].get(k) for k in ('an', 'eimer', 'dinge', 'solo', 'teile', 'merges', 'ms', 'msMax', 'msBlick', 'msBlickMax')}), flush=True)
        return r

    def druck(sel):
        try:
            pg.click(sel, timeout=20000)
        except Exception as ex:
            print('note pressed through the DOM', sel, repr(ex)[:90], flush=True)
            E(f"document.querySelector({json.dumps(sel)}).click()")

    def zieh(p0, p1, n=8, messen=None):
        out = []
        pg.mouse.move(p0[0], p0[1])
        steps(2)
        pg.mouse.down()
        for k in range(1, n + 1):
            pg.mouse.move(p0[0] + (p1[0] - p0[0]) * k / n, p0[1] + (p1[1] - p0[1]) * k / n)
            steps(1)
            E("GAME.shot()")
            if messen:
                out.append(messen(k))
        pg.mouse.up()
        steps(3)
        return out

    try:
        lib.boot(pg, port, '?gg')
        E(HELP)
        E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-site'); localStorage.removeItem('pav-gg-schnell-v1')")
        E("KERN.scenario('gartenbau').run()")
        steps(10)
        time.sleep(1.0)
        for _ in range(20):
            steps(2)
            if E("!!(window.GG && GG.on)"):
                break
            time.sleep(0.5)
        E("(window.GG && GG.falt && GG.falt.alles && GG.falt.alles(true)), 0")
        st = J("({ an: GBBUENDEL.S.an, hook: typeof GAME.scene.onBeforeRender === 'function', tier: GAME.RENDER.tier })")
        ck('the batches are on (no ?nobuendelplan), hooked before every render', st['an'] and st['hook'] and st['tier'] == TIER, json.dumps(st))
        # Block 3b together (lead, 16.12.2026): while GBBUENDEL is off, render/schatten_wahl.js (buendel-schatten) draws the planned things'
        # parts in the sun's shadow pass as its own nets, which the count below does not see – this test measures the batches alone
        E("if (window.SCHATTENWAHL) SCHATTENWAHL.schalte(false); 0")

        # ------------------------------------------------ the idea „wellness“ (as viz3/test/aufrufe.py makes it)
        E("GAME.setPhase(0); GBAU.view('3d'); GAME.orbit(205, 40, 74, [2, -5, 1])")
        steps(10)
        th = J("GBIDEEN.THEMEN.filter(t => t.stuecke.every(e => typeof GBIDEEN.STUECK[e[0]] === 'function')).map(t => t.id)")
        idee = json.loads(E(f"GGIDEEN.neu({{ thema: '{th[0]}', seed: 11, dichte: 0.6 }}).then(i => JSON.stringify(i))"))
        m0 = J("GBBUENDEL.S")
        J("GGIDEEN.zeige(GGIDEEN.idee)")
        steps(12)
        time.sleep(0.8)
        steps(6)
        E("GBAU.ui.focus = null; GBAU.view('3d'); GAME.orbit(205, 40, 74, [2, -5, 1])")
        steps(10)
        time.sleep(0.5)
        steps(4)
        E("GAME.shot()")   # (the batches are made before a picture is drawn)
        m1 = J("GBBUENDEL.S")
        n_dinge = E("GB3D.LIVE.size")
        print('IDEE', th[0], len(idee['items']), 'Dinge', len(idee['pflanzen']), 'Pflanzen', json.dumps(m1), flush=True)
        ck(f'the idea „{th[0]}“ stands: {n_dinge} things, all in the batches, merged in {m1["msMax"]} ms (the longest merge; the idea\'s first: {m1["ms"]} ms)',
           th[0] == 'wellness' and n_dinge >= 20 and m1['dinge'] == n_dinge + tuer_anzahl() and m1['solo'] == 0 and m1['merges'] > m0['merges'] and m1['msMax'] < 400, json.dumps([m0, m1, tuer_anzahl()]))

        # ------------------------------------------------ Vogelblick 74 m and plan 92 m: with and without the batches
        res = {}
        for v, cmd in (('vogel74', "GBAU.view('3d'); GAME.orbit(205, 40, 74, [2, -5, 1])"), ('plan92', "GBAU.view('plan')")):
            E(cmd)
            steps(8)
            time.sleep(0.5)
            if v == 'plan92':
                E("GAME.P.th = 92; GAME.P.tx = 2; GAME.P.ty = -3")
            steps(10)
            zaehle()
            mit = zaehle(v + '_mit')
            E("GBBUENDEL.schalte(false)")
            steps(10)
            zaehle()
            ohne = zaehle(v + '_ohne')
            E("GBBUENDEL.schalte(true)")
            steps(10)
            zaehle()
            mit2 = zaehle(v + '_mit2')
            print('EIMER', v, json.dumps(J("GBBUENDEL.liste()")), flush=True)
            d = json.loads(E(f"BP.diff('{v}_mit2', '{v}_ohne').then(r => JSON.stringify(r))"))
            res[v] = {'mit': mit, 'ohne': ohne, 'mit2': mit2, 'diff': d}
            print('VIEW', v, json.dumps({'plan': [ohne['plan'], mit['plan']], 'planS': [ohne['planS'], mit['planS']], 'innen': [ohne['innen'], mit['innen']], 'calls': [ohne['calls'], mit['calls']],
                                       'shCalls': [ohne['shCalls'], mit['shCalls']], 'tris': [ohne['tris'], mit['tris']], 'programs': [mit['programs'], ohne['programs'], mit2['programs']],
                                       'geometries': [mit['geometries'], ohne['geometries'], mit2['geometries']], 'diff': d}), flush=True)
            ck(f'{v}: the planned things cost at most 60 draw calls in the picture (without the batches {ohne["plan"][0]} and {ohne["innen"]} for furniture, with them {mit["plan"][0]} and {mit["innen"]})',
               mit['plan'][0] + mit['innen'] <= 60 and mit['plan'][0] + mit['innen'] < 0.5 * (ohne['plan'][0] + ohne['innen']) and abs(mit2['plan'][0] - mit['plan'][0]) <= 2,
               json.dumps([ohne['plan'], mit['plan'], mit2['plan'], ohne['innen'], mit['innen']]))
            ck(f'{v}: the closed door leaves rest in the batches (E5.1) - at least 8 fewer door calls ({ohne["tuer"]} without, {mit["tuer"]} with)',
               ohne['tuer'] - mit['tuer'] >= 8 and mit['tuer'] < ohne['tuer'],
               json.dumps([ohne['tuer'], mit['tuer']]))
            ck(f'{v}: … in the shadow pass about halved ({ohne["planS"][0]} → {mit["planS"][0]}), the triangles of the planned things as before (furniture aside)',
               mit['planS'][0] <= 0.6 * ohne['planS'][0] and abs(mit['planS'][1] - ohne['planS'][1]) <= 0.02 * ohne['planS'][1] + 50 + ohne['tuerT'] and mit['plan'][1] <= ohne['plan'][1] + ohne['tuerT'] + 50,
               json.dumps([ohne['planS'], mit['planS'], ohne['plan'], mit['plan'], ohne['tuerT']]))
            ck(f'{v}: no new shader program (with, without, with again: {mit["programs"]}, {ohne["programs"]}, {mit2["programs"]})', mit['programs'] == ohne['programs'] == mit2['programs'],
               json.dumps([mit['programs'], ohne['programs'], mit2['programs']]))
            ck(f'{v}: the same picture: mean difference {d["mean"]} of 255, {d["big"] * 100:.3f} % of the pixels clearly off', d['mean'] < 0.6 and d['big'] < 0.002, json.dumps(d))
        g = [res['vogel74']['mit']['geometries'], res['vogel74']['ohne']['geometries']]
        ck(f'geometries in memory: with the batches {g[0]}, without {g[1]} (a new thing is merged before its first picture: its own geometry is never uploaded)', g[0] <= g[1], json.dumps(g))

        # ------------------------------------------------ „Vorher“: hidden things keep their places; shown again, back without a merge
        E("GBAU.view('3d'); GAME.orbit(205, 40, 74, [2, -5, 1])")
        steps(8)
        zaehle()
        rvor = zaehle('vogel74_vorher0')
        vh0 = J("GBBUENDEL.S")
        E("GB3D.sichtbar(false)")
        steps(2)
        rv = zaehle()
        vh1 = J("GBBUENDEL.S")
        E("GB3D.sichtbar(true)")
        steps(2)
        rn = zaehle('vogel74_nachher')
        vh2 = J("GBBUENDEL.S")
        d2 = json.loads(E("BP.diff('vogel74_nachher', 'vogel74_vorher0').then(r => JSON.stringify(r))"))
        print('VORHER', json.dumps({'plan': [rv['plan'], rn['plan']], 'S': [[v_['merges'], v_['zurueck'], v_['solo'], v_['dinge']] for v_ in (vh0, vh1, vh2)], 'diff': d2}), flush=True)
        ck(f'„Vorher“: nothing of the plan drawn (no empty batch either); „Nachher“: every thing back in its places without a merge, the same picture (mean difference {d2["mean"]})',
           rv['plan'][0] == 0 and rn['plan'] == rvor['plan'] and vh2['merges'] <= vh0['merges'] + tuer_anzahl() and vh2['zurueck'] > vh1['zurueck']
           and vh2['solo'] == 0 and d2['mean'] < 0.6, json.dumps([rv['plan'], rn['plan'], rvor['plan'], [vh0['merges'], vh1['merges'], vh2['merges']], [vh0['zurueck'], vh2['zurueck']], d2]))

        # ------------------------------------------------ the furniture of a closed house
        H = J("(() => { for (const [id, E] of GGINNEN.ALL) if (E.L.B.facts.geschlossen && !E.L.B.facts.glas) return id; return null; })()")
        if H is not None:
            E("GBAU.view('3d'); GAME.orbit(205, 40, 74, [2, -5, 1])")
            steps(8)
            f74 = J(f"GGINNEN.info({H})")
            it = J(f"BP.it({H})")
            E(f"GAME.orbit(205, 25, 9, [{it['x']}, {it['y']}, 1.5])")
            steps(8)
            fnah = J(f"GGINNEN.info({H})")
            E("GAME.orbit(205, 40, 74, [2, -5, 1])")
            steps(8)
            E(f"GG.waehle('bau', {H})")
            steps(8)
            fsel = J(f"GGINNEN.info({H})")
            E("GG.waehle(null)")
            steps(8)
            ck('the furniture of a closed house: hidden from 74 m (the furniture\'s calls gone), shown close by (9 m) and while the house is chosen',
               not f74['sichtbar'] and fnah['sichtbar'] and fsel['sichtbar'] and res['vogel74']['mit']['innen'] == 0 and res['plan92']['mit']['innen'] == 0 and (res['plan92']['ohne']['innen'] > 0 or TIER == 'schnell'),
               json.dumps([H, f74, fnah, fsel, [res[v_]['ohne']['innen'] for v_ in res]]))
        else:
            print('note no closed furnished house in the idea', flush=True)

        # ------------------------------------------------ hands on: a thing of the idea, close by
        A = J("(() => { const L = [...GB3D.LIVE.values()].filter(L => !L.own && L.B.facts.kind === 'haus' && !L.B.facts.glas && L.B.doors.length); return L.length ? L[0].it.id : null; })()")
        if A is None:
            A = E("GBAU.add('schuppen', -3, -14, { az: 90 })")
            steps(6)
            ruhig()
        a = J(f"BP.it({A})")
        E(f"GG.waehle(null); GBAU.view('3d'); GAME.orbit(118, 42, 22, [{a['x']}, {a['y']}, 1])")
        steps(8)
        E("GAME.shot()")
        ruhig()
        e0 = J(f"BP.eigen({A})")
        tr = J(f"BP.treffer({A})")
        ck('a thing in the batches: its own meshes are not drawn, the ray still meets them; a ray never meets a batch',
           e0['aus'] > 0 and e0['n'] == 0 and tr['gbau'] > 0 and tr['buendel'] == 0 and tr['eimer'] > 0, json.dumps([e0, tr]))
        # hover and click with the real mouse
        p = J(f"BP.pix({a['x']}, {a['y']}, 1.0)")
        if not E(f"BP.aufBild({p[0]}, {p[1]})"):
            print('note the thing is not on the free picture', p, flush=True)
        pg.mouse.move(p[0] - 40, p[1] - 30)
        steps(2)
        pg.mouse.move(p[0], p[1])
        steps(3)
        time.sleep(0.15)
        steps(2)
        hov = J("(window.GGGRIFF && GGGRIFF.S.hover) ? { art: GGGRIFF.S.hover.art, id: GGGRIFF.S.hover.id } : null")
        pg.mouse.click(p[0], p[1])
        steps(4)
        ck('chosen by a click as before (the ray meets the thing\'s own meshes)', J("BP.sel()") == A, json.dumps([hov, J("BP.sel()"), A]))
        # drag it with the mouse: no merge while it moves, one after it is put down
        ruhig(0.3)   # (what choosing it changed – the furniture shown – is settled before)
        mg0 = J("GBBUENDEL.S")
        q0 = J(f"BP.pix({a['x']}, {a['y']}, 1.0)")
        unterwegs = zieh(q0, [q0[0] + 60, q0[1] + 25], 8, messen=lambda k: J("[GBBUENDEL.S.merges, GBBUENDEL.S.solo]"))
        mg1 = J("GBBUENDEL.S")
        a2 = J(f"BP.it({A})")
        ruhig(0.6)
        mg2 = J("GBBUENDEL.S")
        e2 = J(f"BP.eigen({A})")
        print('ZIEHEN', json.dumps({'vor': [mg0['merges'], mg0['solo'], mg0['zurueck']], 'unterwegs': unterwegs, 'nach': [mg1['merges'], mg1['solo'], mg1['zurueck']],
                                    'ruhig': [mg2['merges'], mg2['solo'], mg2['zurueck'], mg2['ms'], mg2['msZurueck']], 'a': a, 'a2': a2}), flush=True)
        moved = math.hypot(a2['x'] - a['x'], a2['y'] - a['y']) > 0.3
        ck(f'dragged with the mouse: it moved, drawn on its own while dragged – no merge in any frame of the drag – and back in the batches after it was put down, into its old places without a merge ({mg2["msZurueck"]} ms)',
           moved and all(u[0] == unterwegs[0][0] and u[1] >= 1 for u in unterwegs[1:]) and unterwegs[0][0] - mg0['merges'] <= 1 and mg2['merges'] == mg1['merges'] and mg2['zurueck'] > mg0['zurueck']
           and mg2['solo'] <= tuer_anzahl() and e2['aus'] > 0 and e2['n'] == 0,
           json.dumps([unterwegs, mg0['merges'], mg1['merges'], mg2['merges'], e2]))
        # resize a raised bed with a handle (the mode builds it anew every 120 ms while the handle is dragged)
        E("GG.waehle(null)")
        CX, CY = a2['x'], a2['y'] - 7
        ra = E(f"GBAU.add('hochbeet', {CX}, {CY}, {{ az: 90, o: {{ w: 2, d: 1 }} }})")
        steps(6)
        E(f"GG.waehle('bau', {ra}); GAME.orbit(118, 42, 18, [{CX}, {CY}, 1])")
        steps(6)
        ruhig()
        r0 = J(f"BP.it({ra})")
        # the handle in the middle of the east side (the bed's own x axis runs east): among the handles drawn, the three farthest east,
        # the middle one of them
        hs = J("[...document.querySelectorAll('#ggmasse .gg-masse-g')].map(e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })")
        if len(hs) >= 3:
            ost = sorted(hs, key=lambda q: -q[0])[:3]
            h0 = sorted(ost, key=lambda q: q[1])[1]
        else:
            h0 = J(f"BP.pix({CX + 1}, {CY}, 0.06)")
        print('GRIFFE', len(hs), h0, json.dumps(J(f"BP.eigen({ra})")), flush=True)
        pg.mouse.move(h0[0] - 30, h0[1] - 30)
        steps(2)
        pg.mouse.move(h0[0], h0[1])
        steps(2)
        time.sleep(0.15)
        steps(2)
        mr0 = J("GBBUENDEL.S")
        griff = zieh(h0, [h0[0] + 70, h0[1] + 25], 8, messen=lambda k: (time.sleep(0.13), J("[GBBUENDEL.S.merges, GBBUENDEL.S.solo, GGMASSE.zieht]"))[1])
        r1 = J(f"BP.it({ra})")
        ruhig()
        mr2 = J("GBBUENDEL.S")
        e4 = J(f"BP.eigen({ra})")
        print('GRIFF', json.dumps({'vor': [mr0['merges'], mr0['solo']], 'unterwegs': griff, 'nach': [mr2['merges'], mr2['solo'], mr2['ms']], 'w': [r0['w'], r1['w']], 'von': J(f"GBBUENDEL.von({ra})"),
                                   'eigen': e4, 'zieht': J("[GGMASSE.zieht, !!GBAU.ui.drag, !!GGGRIFF.S.zug]")}), flush=True)
        ck(f'resized with a handle ({r0["w"]} → {r1["w"]} m): drawn on its own while the handle is dragged (no merge), back in the batches after it (one merge, {mr2["ms"]} ms)',
           r1['w'] > r0['w'] + 0.3 and any(g_[2] for g_ in griff) and all(g_[0] == mr0['merges'] for g_ in griff if g_[2]) and 1 <= mr2['merges'] - mr0['merges'] <= 2 and mr2['solo'] == 0
           and e4['n'] == 0 and e4['aus'] > 0, json.dumps([r0, r1, griff, mr0['merges'], mr2['merges'], e4]))
        # repaint the shed: its batch takes the new colour's material (the same object as its own meshes')
        E("GG.waehle(null)")
        steps(2)
        alt = a2['farbe']
        neu = 'blau' if alt != 'blau' else 'gruen'
        mats0 = J(f"BP.mats({A})")
        E(f"GBAU.setOpt({A}, 'farbe', '{neu}')")
        steps(4)
        ruhig()
        mats1 = J(f"BP.mats({A})")
        rp = J(f"({{ farbe: BP.it({A}).farbe, imEimer: BP.imEimer({json.dumps(mats1)}), eigen: BP.eigen({A}) }})")
        neue = [u for u in mats1 if u not in mats0]
        ck(f'repainted ({alt} → {neu}): new materials ({len(neue)}), every material of it drawn by a batch, nothing of it on its own',
           rp['farbe'] == neu and len(neue) > 0 and rp['imEimer'] == len(mats1) and rp['eigen']['n'] == 0, json.dumps([rp, len(mats0), len(mats1), len(neue)]))
        # delete it: its share of the batches gone; „Rückgängig“ brings it back
        ruhig(1.8)   # (garten-gestalt3: counted once the batches rest – a late part of the repaint was counted after „Rückgängig“ only)
        v0, anteil = E("BP.vert()"), E(f"BP.anteil({A})")
        E(f"GBAU.remove({A})")
        steps(4)
        ruhig()
        aus1 = J(f"GBBUENDEL.von({A})")
        ruhig(1.8)   # (the holes close once nothing has changed for 1,5 s)
        v1 = E("BP.vert()")
        weg = aus1
        E("GBAU.undo()")
        steps(4)
        ruhig(1.8)
        v2 = E("BP.vert()")
        e3 = J(f"BP.eigen({A})")
        ck(f'deleted: its {anteil} vertices left the batches ({v0} → {v1}); „Rückgängig“: back in them ({v2}), drawn by the batches',
           v0 - v1 >= anteil and weg == [] and v2 == v0 and e3 is not None and e3['aus'] > 0 and e3['n'] == 0, json.dumps([v0, v1, v2, anteil, weg, e3]))
        # the door leaves of a planned thing (E5.1): in the batches while closed, on their own while they open, back in when closed
        dk = J(f"GB3D.info({A}).doors")
        if dk:
            k0 = dk[0]
            E("GG.waehle(null)")   # the shed not chosen: its closed leaf may rest in the batches
            steps(2)
            ruhig(1.8)            # the merge settles
            a0 = J(f"(() => {{ let n = 0; DOORS['{k0}'].group.traverse(o => {{ if (o.isMesh && o.boundingSphere) n++; }}); return n; }})()")
            r0 = E(f"DOORS['{k0}'].group.rotation.y")
            E(f"GAME.setDoorNow('{k0}', 1)")
            steps(4)
            E("GAME.shot()")
            dr = J(f"({{ t: DOORS['{k0}'].t, rot: DOORS['{k0}'].group.rotation.y, aus: (() => {{ let n = 0; DOORS['{k0}'].group.traverse(o => {{ if (o.isMesh && o.boundingSphere) n++; }}); return n; }})() }})")
            E(f"GAME.setDoorNow('{k0}', 0)")
            ruhig(1.8)
            a1 = J(f"(() => {{ let n = 0; DOORS['{k0}'].group.traverse(o => {{ if (o.isMesh && o.boundingSphere) n++; }}); return n; }})()")
            ck('a door of the planned shed: closed leaf in the batches, opens (leaf on its own, rotates), closes back in',
               a0 > 0 and dr['t'] > 0.9 and abs(dr['rot'] - r0) > 0.5 and dr['aus'] == 0 and a1 > 0, json.dumps([a0, r0, dr, a1]))
        else:
            ck('a door of the planned shed', False, 'no door')
        # winter recolours the reeds of a planned pond: the batch draws the season's material object itself
        T = J("(() => { for (const L of GB3D.LIVE.values()) if (L.B.parts.some(p => p.m === 'w_halm')) return L.it.id; return null; })()")
        if T is None:
            T = E(f"GBAU.add('teich', {CX + 6}, {CY}, {{ az: 90 }})")
            steps(6)
            ruhig()
        HALM = f"(() => {{ const L = GB3D.LIVE.get({T}), m = GB3D.mat('w_halm', L.B.o), b = GBBUENDEL.ROOT.children.find(q => q.material === m); return {{ c: m.color.getHexString(), eimer: !!b, own: L.group.children.some(c => c.material === m && !(c.boundingSphere && c.boundingSphere.radius === -Infinity) && c.visible) }}; }})()"
        w0 = J(HALM)
        E("GGSONNE.jahreszeit('winter')")
        steps(10)
        ruhig()
        w1 = J(HALM)
        E("GGSONNE.jahreszeit('sommer')")
        steps(6)
        ck('winter recolours the reeds of a planned pond: the same material object, drawn by its batch', w0['eimer'] and w1['eimer'] and not w1['own'] and w0['c'] != w1['c'], json.dumps([T, w0, w1]))
        bl = J("GBBUENDEL.S")
        print('BLICK', json.dumps({k: bl.get(k) for k in ('checks', 'msBlick', 'msBlickMax', 'merges', 'msSumme', 'msMax', 'zurueck', 'raus')}), flush=True)
        ck(f'the look before every render (fingerprints of {bl["dinge"]} things, no merge): {bl["msBlick"]} ms, at most {bl["msBlickMax"]} ms in {bl["checks"]} renders',
           bl['msBlickMax'] < 8, json.dumps(bl))
        ck.errors(errs)
    except Exception as ex:
        import traceback
        traceback.print_exc()
        ck('the test ran through', False, repr(ex)[:300])
    ck.done()
