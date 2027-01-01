# echt-bauen umbau: windows, doors and passages in the walls of the buildings of today – checks with a real mouse.
# Falko, 22.12.2026: „Umbauten in jeglicher Form“ at his real buildings; the first rule: without a change everything is as it was.
#   - the walls are data; the properties have „Fenster und Türen“ with a small plan of them, north up
#   - a tap on a wall offers what fits there (what does not is grey and says why), a click sets a window: the wall is built anew,
#     outside and inside, with frame, studs and header; dragged, wider, a higher sill – each one step of „Rückgängig“
#   - the wash house's door moved: shut it stops the walker, open he walks in; where it hung the wall is closed
#   - „Vorher | Nachher“, another draft, painting, moving the building, taking it away and back
#   - taken back, the model is mesh for mesh the one it was; no new shader program; saved and there again after a reload
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9190 --serve garten_huelle          (parts: garten_huelle:wasch · :bung · :schau)
#   bung: the bungalow – a window, one closed, the roof's edge cut back, a room at the back gable and its passage, how it is made to read
#   schau: „Zuschauen“ – the opening made step by step at the building itself (gg/gg_huelle_schau.js); afterwards the model as the draft has it
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
TEILE = (sys.argv[2] if len(sys.argv) > 2 else 'wasch').split(',')
OUT = lib.out('garten_huelle')
ck = lib.Checks('garten_huelle')

HELP = """window.HU = {
  // every mesh of a building: what it wears, its geometry (object, vertices drawn), shown or not – the same text means the same model
  bild(key) { const L = []; BUILD[key].root.traverse(o => { if (o.isMesh) L.push([].concat(o.material).map(m => m.uuid).join('+') + ':' + o.geometry.uuid + ':' + (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) + ':' + o.visible); }); return L.join('|'); },
  tueren(key) { return BUILD[key].doors.map(d => { const D = DOORS[d.key]; return d.key + ':' + D.hx.toFixed(4) + ':' + D.hy.toFixed(4) + ':' + D.theta.toFixed(4) + ':' + (D.can ? 'zu' : 'an') + ':' + D.group.visible; }).join('|'); },
  col(key) { const own = new Set(BUILD[key].rots.map(r => r.o)); return COLL().filter(e => own.has(e[9]) && e[4] > -50).map(e => e.slice(0, 7).join(',')).join('|'); },
  // … and without the names of its geometries: the same shape, built anew
  form(key) { const L = []; BUILD[key].root.traverse(o => { if (o.isMesh) L.push([].concat(o.material).map(m => m.uuid).join('+') + ':' + (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) + ':' + o.visible + ':' + (o.layers.mask === 1 << 29 ? 1 : o.layers.mask)); }); return L.sort().join('|') + '#' + HU.tueren(key) + '#' + HU.col(key); },
  alles(key) { return HU.bild(key) + '#' + HU.tueren(key) + '#' + HU.col(key); },
  sek() { return document.querySelector('#ggeig section[data-teil="huelle"]'); },
  svg() { const s = HU.sek(); return s ? s.querySelector('svg.gg-hu-plan') : null; },
  // the page point of a wall's hit line at the share t of it (0 … 1), or of an opening's middle
  wand(id, t) { const s = HU.svg(); s.scrollIntoView({ block: 'center' }); const l = s.querySelector('[data-hu-w="' + id + '"] line'), r = s.getBoundingClientRect(), k = r.width / 288, q = a => +l.getAttribute(a); return [r.left + (q('x1') + (q('x2') - q('x1')) * t) * k, r.top + (q('y1') + (q('y2') - q('y1')) * t) * k]; },
  oeff(id) { const s = HU.svg(); s.scrollIntoView({ block: 'center' }); const l = s.querySelector('[data-hu-i="' + id + '"] line'), r = s.getBoundingClientRect(), k = r.width / 288, q = a => +l.getAttribute(a); return [r.left + (q('x1') + q('x2')) / 2 * k, r.top + (q('y1') + q('y2')) / 2 * k]; },
  knoepfe() { const s = HU.sek(); return s ? [...s.querySelectorAll('button')].map(b => JSON.stringify(Object.assign({}, b.dataset)) + (b.disabled ? ':zu' : '') + (b.getAttribute('aria-pressed') === 'true' ? ':an' : '') + '|' + (b.title || '')) : null; },
  text() { const s = HU.sek(); return s ? s.textContent : null; },
  // a point of a building's own frame in the garden, and back
  punkt(key, x, y) { const b = SITE.bld[key], a = b.az * Math.PI / 180; return [b.c[0] + x * Math.sin(a) - y * Math.cos(a), b.c[1] + x * Math.cos(a) + y * Math.sin(a)]; },
  lokal(key, x, y) { const b = SITE.bld[key], a = b.az * Math.PI / 180, dx = x - b.c[0], dy = y - b.c[1]; return [dx * Math.sin(a) + dy * Math.cos(a), -dx * Math.cos(a) + dy * Math.sin(a)]; },
  stell(key, x, y, ux, uy) { const p = HU.punkt(key, x, y), q = HU.punkt(key, x + ux, y + uy), P = GAME.P; P.x = p[0]; P.y = p[1]; P.feet = (KERN.ground(p[0], p[1]) || 0) + 0.12; P.vz = 0; P.yaw = ((Math.atan2(q[0] - p[0], q[1] - p[1]) * 180 / Math.PI) % 360 + 360) % 360; P.body = P.yaw; P.pitch = -4; GAME.setView3 && GAME.setView3(false); },
  wo(key) { const q = HU.lokal(key, GAME.P.x, GAME.P.y); return q.map(v => +v.toFixed(2)); },
  schritte: () => GBAU.ui.undo.length,
}; window.COLL = () => GAME.COL;"""

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='mittel')
    lib.garten(pg, port, '?gg')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def raf(n=2):
        for _ in range(n):
            E("new Promise(r => requestAnimationFrame(() => r()))")

    def sicht(v):
        E(f"GGANSICHT.geh('{v}', {{ sofort: true, ganz: true }})")
        steps(8)
        k = 0
        while k < 120 and E("!!(window.GGANSICHT && GGANSICHT.fliegt)"):
            E("GAME.step(0.05)")
            k += 1
        raf(2)

    def druck(sel):
        # a real click; where the page's compositor is held back (GitHub's machines) the button is pressed through the DOM
        try:
            pg.click(sel, timeout=15000)
        except Exception as e:
            print('note pressed through the DOM', sel, repr(e)[:90], flush=True)
            E(f"document.querySelector({json.dumps(sel)}).click()")
        steps(4)
        raf(2)

    def tipp(p, pruefe, sel):
        pg.mouse.click(p[0], p[1])
        steps(2)
        raf(2)
        if not E(pruefe):
            print('note tapped through the DOM', sel, flush=True)
            E(f"""(() => {{ const el = HU.sek().querySelector({json.dumps(sel)}); el.dispatchEvent(new MouseEvent('click', {{ bubbles: true, clientX: {p[0]}, clientY: {p[1]} }})); }})()""")
            steps(2)
            raf(2)

    def zieh(p0, p1, n=6):
        pg.mouse.move(p0[0], p0[1])
        pg.mouse.down()
        for k in range(1, n + 1):
            pg.mouse.move(p0[0] + (p1[0] - p0[0]) * k / n, p0[1] + (p1[1] - p0[1]) * k / n, steps=2)
        pg.mouse.up()
        steps(3)
        raf(2)

    def waehle(key):
        E(f"GG.waehle('bestand', '{key}'); GG.falt.setze('eig:huelle', true); GG.neu()")
        steps(3)
        raf(2)

    def ruhig(key, sec=40):
        # the shape of a building at rest: what loads late, nets that are made anew and the levels of detail come over the next pictures – two shapes are
        # compared once each has stayed the same for three seconds
        t0 = seit = time.time()
        alt = None
        while time.time() - t0 < sec:
            steps(3)
            f = J(f"HU.form('{key}')")
            if f != alt:
                alt, seit = f, time.time()
            elif time.time() - seit > 3:
                break
            time.sleep(0.2)
        return alt

    def anders(a, b):
        # what differs between two shapes: by part (meshes, doors, colliders), at most six of each side
        L = []
        for p, q in zip(a.split('#'), b.split('#')):
            A, B = p.split('|'), q.split('|')
            L.append([[x for x in A if x not in B][:6], [x for x in B if x not in A][:6]])
        return L

    def geh(key, x0, y0, ux, uy, n=40):
        # the walker set down, then forward
        E(f"HU.stell('{key}', {x0}, {y0}, {ux}, {uy})")
        for _ in range(n):
            E("GAME.step(0.05, 1)")
        return J(f"HU.wo('{key}')")

    def bild(name, key, von, nach, fov=52):
        # a picture from a point of the building's frame to another (heights over the ground)
        E(f"""(() => {{ const p = HU.punkt('{key}', {von[0]}, {von[1]}), q = HU.punkt('{key}', {nach[0]}, {nach[1]}), dx = q[0] - p[0], dy = q[1] - p[1];
          GAME.setView3 && GAME.setView3(false); GAME.view(p[0], p[1], {von[2]}, (Math.atan2(dx, dy) * 180 / Math.PI + 360) % 360, Math.atan2({nach[2]} - {von[2]}, Math.hypot(dx, dy)) * 180 / Math.PI, {fov}); }})()""")
        lib.shot(pg, OUT, name)

    oe = lambda: J("(GBAU.state.best || {}).oeff || null")
    try:
        E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-site')")
        E(HELP)
        E("KERN.scenario('gartenbau').run()")
        steps(10)
        time.sleep(1.0)
        steps(4)
        raf()
        if 'wasch' in TEILE:
            k = 'washhouse'
            sicht('vogel')
            waehle(k)
            E("GAME.shot()")
            vor = J(f"HU.alles('{k}')")
            prog0 = lib.progs_liste(pg)
            t0 = E("HU.text()")
            ck('the wash house has „Fenster und Türen“ with a small plan of its four walls, north up',
               bool(t0) and '1 Tür · 1 Fenster' in t0 and J("[...HU.svg().querySelectorAll('.gg-oe-txt')].map(t => t.textContent).sort()") == ['N', 'O', 'S', 'W'], json.dumps(t0, ensure_ascii=False)[:300])
            lib.page_shot(pg, OUT, 'a_plan')
            p = J("HU.wand('S', 0.75)")
            tipp(p, "!!GGHUELLE.zustand.neu", '[data-hu-w="S"]')
            K = J("HU.knoepfe()")
            ck('a tap on the south wall offers windows; the doors are grey and say why (the basin inside, the barrel outside)',
               E("(GGHUELLE.zustand.neu || {}).w") == 'S' and any('"huNeu":"fenster","b":"0.6"' in x and ':zu' not in x for x in K) and all(':zu' in x and 'steht dort' in x for x in K if '"huNeu":"tuer"' in x), json.dumps(K, ensure_ascii=False)[:900])
            druck('#ggeig [data-hu-br="1.2"]')
            druck('#ggeig [data-hu-neu="fenster"][data-b="0.6"]')
            c = oe()
            S = J(f"HUELLE.stand('{k}')")
            ck('a click sets the window: written into the draft, the wall built anew at once', bool(c) and c[k]['zu'] == [] and len(c[k]['neu']) == 1 and c[k]['neu'][0]['b'] == 0.6 and S['netze'] >= 4 and E("HU.schritte()") == 1, json.dumps([c, S]))
            lib.page_shot(pg, OUT, 'b_fenster_seite')
            i1 = c[k]['neu'][0]['id']
            druck('#ggeig [data-hu-s="0.95"]')
            ck('a lower sill', abs(oe()[k]['neu'][0]['s'] - 1.06) < 0.002, json.dumps(oe()))
            druck('#ggtop [data-gg="undo"]')
            ck('„Rückgängig“ takes the last step back', abs(oe()[k]['neu'][0]['s'] - 1.31) < 0.002, json.dumps(oe()))
            druck('#ggtop [data-gg="redo"]')
            # the north window dragged along its wall
            a0 = J("HU.oeff('N0')")
            a1 = J("HU.wand('N', 0.3)")
            zieh(a0, a1)
            c = oe()[k]
            ck('today’s window dragged along the north wall: its opening closed there, the same window set anew', c['zu'] == ['N0'] and any(e.get('von') == 'N0' and e['w'] == 'N' and e['a'] < -0.2 for e in c['neu']), json.dumps(c))
            nach = J(f"HU.alles('{k}')")
            E("GGANSICHT.vorher(true)")
            steps(3)
            ck('„Vorher“: the wash house of today, mesh for mesh', J(f"HU.alles('{k}')") == vor)
            E("GGANSICHT.vorher(false)")
            steps(3)
            ck('„Nachher“: the draft’s again', J(f"HUELLE.stand('{k}').netze") >= 4 and J(f"HU.alles('{k}')") != vor)
            # painted: the new boards too
            f0 = J(f"GBUMBAU.fakten('{k}').fassade")
            E(f"GBAU.bestand('umbau', {{ {k}: {{ farbe: 'rot' }} }})")
            steps(3)
            n = J(f"(() => {{ let alt = 0, neu = 0; const m = GB3D.mat('fassV', {{ farbe: 'rot' }}); BUILD.{k}.root.traverse(o => {{ if (o.isMesh && o.material === m) o.userData.hueNeu ? neu++ : alt++; }}); return {{ alt, neu }}; }})()")
            ck('painted red, the new boards are red too, upright as they stand; the façade’s area follows the openings', n['alt'] >= 1 and n['neu'] >= 1 and 10 < f0 < 23, json.dumps([n, f0]))
            E("GAME.shot()")
            lib.page_shot(pg, OUT, 'c_rot')
            E("GBAU.bestand('umbau', null)")
            steps(3)
            # the building moved, taken away and back
            E(f"GBAU.bestand('{k}', {{ dx: -3, dy: 1, da: 20 }})")
            steps(3)
            w = J(f"HUELLE.waende('{k}').map(q => q.a.map(v => +v.toFixed(2)))")
            E(f"GBAU.bestand('{k}', {{ dx: 0, dy: 0, da: 0, weg: true }})")
            steps(3)
            ck('taken away: nothing of the new hull is left standing', E(f"HUELLE.stand('{k}').netze") == 0 and E(f"BUILD.{k}.root.visible") is False)
            E(f"GBAU.bestand('{k}', null)")
            steps(3)
            ck('back again, with the draft’s openings', J(f"HU.alles('{k}')").split('#')[1:] == nach.split('#')[1:] and E(f"HUELLE.stand('{k}').netze") >= 4, json.dumps(w))
            # the door moved: walking
            r = J(f"GGHUELLE.aendere('{k}', 'W0', {{ a: -0.55 }})")
            steps(3)
            key = f'huelle:{k}:{r}'
            e = next(q for q in oe()[k]['neu'] if q['id'] == r)
            E("GG.waehle(null)")
            sicht('fuss')
            zu = geh(k, -2.2, e['a'], 1, 0)
            E(f"DOORS['{key}'].target = 1")
            steps(40)
            auf = geh(k, -2.2, e['a'] + 0.02, 1, 0)
            alt = geh(k, -2.2, 0.2, 1, 0)
            ck('the door moved: shut it stops the walker, open he walks in; where it hung there is the wall', zu[0] < -0.95 and auf[0] > -0.6 and alt[0] < -0.95, json.dumps([e, zu, auf, alt]))
            bild('d_tuer_versetzt', k, (-4.0, -1.6, 1.7), (0, -0.2, 1.1))
            bild('e_fenster_sued', k, (-2.4, -4.0, 1.8), (0, 0, 1.1))
            bild('f_innen', k, (-0.55, 0.85, 1.6), (0.6, -1.2, 1.25), 75)
            sicht('fuss')
            neu = lib.progs_neu(prog0, lib.progs_liste(pg))
            ck('no new shader program', not neu, json.dumps([len(prog0), neu]))
            # another draft, and back
            E("GBAU.draft('B')")
            steps(3)
            ck('another draft shows the wash house of today', J(f"HU.alles('{k}')") == vor)
            E("GBAU.draft('A')")
            steps(3)
            sicht('vogel')
            waehle(k)
            liste = E("GBAU.listText ? GBAU.listText() : ''")
            kost = J("(document.querySelector('#ggtop [data-gg=\"kosten\"]') || {}).textContent || ''")
            ck('the change stands in the material list and in the sum', (not liste or 'Öffnungen im Bestand – Waschhaus' in liste) and not kost.replace('\u00a0', ' ').strip().startswith('0 €'), json.dumps([liste[-900:], kost], ensure_ascii=False))
            druck('#ggeig [data-hu-alles]')
            ck('„Alles wie heute“: nothing in the draft, the model is what it was', oe() is None and J(f"HU.alles('{k}')") == vor)
        if 'bung' in TEILE:
            k = 'bungalow'
            sicht('vogel')
            waehle(k)
            E("GAME.shot()")
            vor = J(f"HU.alles('{k}')")
            i1 = J(f"GGHUELLE.dazu('{k}', 'W', 'fenster', 1.8, 0.6)")
            steps(3)
            S = J(f"HUELLE.stand('{k}')")
            ck('a window in the west wall of the bungalow: the wall built anew', isinstance(i1, int) and S['netze'] >= 4, json.dumps(S))
            E(f"GGHUELLE.waehle({i1})")
            steps(3)
            raf(2)
            t = J("HU.text()")
            ck('the properties say how it is made: the steps to read, and to watch', all(w in t for w in ('So wird es gemacht', 'Zuschauen', 'Das Dach abstützen', 'Jetzt erst außen aufschneiden')), json.dumps(t, ensure_ascii=False)[-700:])
            lib.page_shot(pg, OUT, 'g_bungalow_eigenschaften')
            sicht('fuss')
            bild('h_fenster_west', k, (0.6, 7.2, 1.9), (0.9, 2.5, 1.25))
            ck('one closed, the roof’s edge cut back', E(f"GGHUELLE.schliesse('{k}', 'S1') && GGHUELLE.ueberstand('{k}', 'W', 0.05)") and oe()[k]['dach'] == {'W': 0.05}, json.dumps(oe()))
            steps(3)
            bild('i_ueberstand', k, (4.6, 6.4, 2.2), (0.6, 2.5, 1.9))
            sicht('vogel')
            # a room at the back gable: the door of today leads into it, and can become an open passage
            p = J("(() => { const W = GBHUELLE.waende('bungalow').find(q => q.id === 'S'); return [0, 1].map(i => (W.a[i] + W.b[i]) / 2 + W.n[i] * 1.3); })()")
            rid = E(f"GBAU.add('anbau-raum', {p[0]}, {p[1]}, {{}})")
            steps(8)
            D = J(f"(d => d && ({{ w: d.W.id, jetzt: d.jetzt, frei: d.frei, k: d.k }}))(GGHUELLE.durch({rid}))")
            ck('a room at the back gable: the door of today is its passage', bool(D) and D['w'] == 'S' and D['jetzt'] == 'tuer' and not D['frei'], json.dumps(D))
            if D and not D['frei']:
                E(f"GGHUELLE.durchgang({rid}, 'offen')")
                steps(4)
                n = [q for q in oe()[k]['neu'] if q['art'] == 'durch']
                ck('… and opened for good', len(n) == 1 and n[0].get('von') == 'S0' and J(f"GGHUELLE.durch({rid}).jetzt") == 'offen', json.dumps(oe()))
            E("GBAU.draft('B')")
            steps(4)
            ck('another draft shows the bungalow of today', J(f"HU.alles('{k}')") == vor)
        if 'schau' in TEILE:
            k = 'bungalow'
            sicht('vogel')
            waehle(k)
            i1 = J(f"GGHUELLE.dazu('{k}', 'W', 'fenster', 1.8, 0.6)")
            steps(3)
            E(f"GGHUELLE.waehle({i1})")
            steps(3)
            raf(2)
            nach = ruhig(k)
            n0 = E("GAME.R.info.memory.geometries")
            druck('#ggeig [data-hu-schau]')
            z = J("({ an: GGSCHAU.an, N: GGSCHAU.B ? GGSCHAU.B.N : 0, name: GGSCHAU.S.name || '' })")
            ck('„Zuschauen“: the opening’s building plan runs at the bungalow', z['an'] and z['N'] == 14 and 'Fenster' in z['name'], json.dumps(z, ensure_ascii=False))
            lib.until(pg, "GGSCHAU.B.LEUTE.every(q => q.fig && q.fig.da())", 90)

            def film(i, name, sek=5.0):
                # step i from its beginning, sek seconds of film in small steps
                E(f"GGSCHAU.B.zu({i}); GGSCHAU.B.spiel(true); GGSCHAU.B.springe()")
                E(f"(() => {{ for (let q = 0; q < {int(sek / 0.08)} && GGSCHAU.B.i === {i}; q++) GGSCHAU.B.takt(0.08); GGSCHAU.B.springe(); }})()")
                steps(1)
                lib.shot(pg, OUT, name)
                return J("({ i: GGSCHAU.B.i, wege: GGSCHAU.B.D ? GGSCHAU.B.D.geister : -1, leute: GGSCHAU.B.LEUTE.filter(q => q.fig && q.fig.g.visible).length, kam: ['r', 'az', 'el'].map(v => +GAME.P[v].toFixed(1)) })")

            F = [film(i, f's{i + 1:02d}_{n}', t) for i, n, t in ((0, 'klaeren', 3), (1, 'anzeichnen', 6), (3, 'stuetzen', 8), (4, 'innen', 7), (6, 'sturz', 9), (8, 'aufschneiden', 6), (10, 'fenster', 7), (13, 'fertig', 5))]
            ck('every step shows its people', all(f['leute'] >= 2 for f in F), json.dumps(F))
            print('note ways not found', [f['wege'] for f in F], flush=True)
            lib.page_shot(pg, OUT, 's_seite')
            E("GGSCHAU.ende()")
            steps(5)
            raf(2)
            dann = ruhig(k)
            ck('afterwards the model has the window as the draft has it', not E("GGSCHAU.an") and dann == nach, json.dumps(anders(nach, dann))[:900])
            n1 = E("GAME.R.info.memory.geometries")
            # (people, their tools and what one sees inside stay on the graphics chip: what a second show leaves behind is counted)
            E(f"GGSCHAU.starte(GGHUSCHAU.id('{k}', 'n{i1}'), {{ schritt: 6 }})")
            steps(12)
            raf()
            E("GGSCHAU.ende()")
            steps(4)
            raf()
            n2 = E("GAME.R.info.memory.geometries")
            ck('a second show gives its geometries back', n2 <= n1 + 25, f'{n0} -> {n1} -> {n2}')
            # a door closed, from the button to the end
            E(f"GGHUELLE.schliesse('{k}', 'S0'); GGHUELLE.waehle('S0')")
            steps(3)
            raf(2)
            nach = J(f"HU.form('{k}')")
            druck('#ggeig [data-hu-schau]')
            lib.until(pg, "GGSCHAU.B && GGSCHAU.B.LEUTE.every(q => q.fig && q.fig.da())", 60)
            F = [film(i, f't{i + 1:02d}_{n}', t) for i, n, t in ((2, 'ausbauen', 6), (4, 'schalung', 8))]
            ck('a door closed: watched too', all(f['leute'] >= 2 for f in F), json.dumps(F))
            E("GBAU.undoStep ? GBAU.undoStep() : document.querySelector('#ggtop [data-gg=\"undo\"]').click()")
            steps(5)
            ck('the change taken back while it plays: the show is over', not E("GGSCHAU.an"))
            E("if (GGSCHAU.an) GGSCHAU.ende(); GBAU.draft('B')")
            steps(4)
            ck('another draft: the bungalow of today, nothing left out', E(f"(() => {{ let n = 0; BUILD['{k}'].root.traverse(o => {{ if (o.isMesh && !o.layers.mask) n++; }}); return n; }})()") == 0 and J(f"HUELLE.stand('{k}')")['netze'] == 0)
        ck.errors(errs)
    except Exception as e:
        import traceback
        traceback.print_exc()
        ck('ran to the end', False, repr(e)[:200])
        ck.errors(errs)
ck.done()
