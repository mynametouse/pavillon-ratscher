# the doors of the house in step 3 (viz3/src/grund/karte/tueren.js, tueren_rein.js) with a real mouse, real keys and a finger, on an invented house on a slope with a corner, a party wall,
# a garage and a shed (…/planer/probe/karte_tueren.html, viz3/planer/probe/karte_tueren.js); and the way into the garden: what was set in the panel is there in 3D.
#   bash viz3/planer/bauen.sh viz3/dist/planer && bash tools/browser_lock.sh python3 viz3/test/run.py --serve planer_karte_tueren[:hand|finger|garten]       (garten needs the website's files)
import sys, os, json, math, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib, planer_karte_muster as M
port = sys.argv[1]; nur = lib.parts(['hand', 'finger', 'garten'])
OUT = lib.out('planer_karte_tueren'); ck = lib.Checks('planer_karte_tueren'); errs = []; fehlt = []
RUHE = "new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 60))))"
nah = lambda a, b, e=.03: abs(a - b) <= e

class Seite:
    def __init__(self, b, finger=False):
        self.ctx = b.new_context(viewport={'width': 1280, 'height': 631}, has_touch=finger); self.pg = pg = self.ctx.new_page()
        pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e))); pg.on('console', lambda m: errs.append('CONSOLE ' + m.text) if m.type == 'error' else None)
        pg.on('response', lambda r: fehlt.append(f'{r.status} {r.url}') if r.status >= 400 and 'favicon' not in r.url else None)
    def oeffne(self, q=''):
        self.pg.goto(f'http://localhost:{port}/planer/probe/karte_tueren.html{q}', wait_until='load'); self.pg.wait_for_function("window.PROBE_FERTIG && PROBE.funde.zustand().tueren.zeichen.length > 1", timeout=30000); self.ruhe()
    def ruhe(self): self.pg.evaluate(RUHE)
    def bild(self, name): self.pg.screenshot(path=os.path.join(OUT, name + '.png'))
    def auf(self, x, y): return self.pg.evaluate("([x, y]) => { const r = PROBE.karte.el.getBoundingClientRect(), p = PROBE.funde.zustand().auf(x, y); return [p[0] + r.left, p[1] + r.top]; }", [x, y])
    # the signs: { id, art, nr, x, y on the wall, px: its middle on the page }
    def zeichen(self): return self.pg.evaluate("(() => { const r = PROBE.karte.el.getBoundingClientRect(); return PROBE.funde.zustand().tueren.zeichen.map(q => ({ ...q, px: [q.px[0] + r.left, q.px[1] + r.top] })); })()")
    def z(self, art, id='haus'): return next((q for q in self.zeichen() if q['art'] == art and q['id'] == id), None)
    def ding(self, id): return self.pg.evaluate("i => PROBE.funde.zustand().dinge.find(d => d.id === i)", id)
    def tueren(self, id='haus'): return self.ding(id).get('tueren')
    def wahl(self): return self.pg.evaluate("PROBE.funde.zustand().tueren.wahl")
    # … as the 3D house has them now: [kind, x, y on the wall]
    def gebaut(self, id='haus'): return self.pg.evaluate("i => PROBE.gebaut(PROBE.funde.paket(), i).map(t => [t.art, ...(t.an || [t.x, t.y])])", id)
    def klick(self, x, y): p = self.auf(x, y); self.pg.mouse.move(*p); self.pg.mouse.click(*p); self.ruhe()
    def drauf(self, q): self.pg.mouse.move(*q['px']); self.pg.mouse.click(*q['px']); self.ruhe()
    def zieh(self, a, z, los=True):  # a: a sign or a place in metres
        p, q = a['px'] if isinstance(a, dict) else self.auf(*a), self.auf(*z); self.pg.mouse.move(*p); self.pg.mouse.down()
        for i in range(1, 9): self.pg.mouse.move(p[0] + (q[0] - p[0]) * i / 8, p[1] + (q[1] - p[1]) * i / 8)
        if los: self.pg.mouse.up()
        self.ruhe()
    def taste(self, k): self.pg.keyboard.press(k); self.ruhe()
    def frage(self): e = self.pg.locator('.gp-tw'); return e.inner_text().replace('\n\n', '\n').split('\n') if e.count() else None
    def tafel(self):
        # (one question at a time stands in the panel: this one may be behind another)
        e, n = self.pg.locator('.gp-tuer'), self.pg.locator('[data-tu=frage]')
        for _ in range(3):
            if e.count() or not n.count(): break
            n.click()
        return e.inner_text() if e.count() else ''
    passt = lambda self: self.pg.evaluate("(() => { const e = document.querySelector('.gp-fu'), d = document.documentElement; return e.scrollWidth <= e.clientWidth && d.scrollWidth <= innerWidth && e.scrollHeight <= e.clientHeight + 1; })()")

with lib.browser() as b:
    if 'hand' in nur:
        s = Seite(b); s.oeffne(); eng = []
        Z = s.zeichen(); wie3d = lambda id='haus': all(any(nah(q['x'], x) and nah(q['y'], y) for _, x, y in s.gebaut(id)) for q in s.zeichen() if q['id'] == id)
        ck('the house has its two doors on the photo, both guessed: in from the street, out into the garden', [(q['art'], q['nr']) for q in Z] == [('haustuer', -1), ('terrasse', -1)] and s.z('haustuer')['y'] == 13 and s.z('terrasse')['y'] == 2, json.dumps(Z)); s.bild('1_geschaetzt')
        ck('… just where the 3D house has them, on a slope too, where its steps run along the wall', wie3d() and len(s.gebaut()) == 2, json.dumps(s.gebaut()))
        ck('the panel asks where one goes into the garden', 'Wo gehst du in den Garten?' in s.tafel() and 'Zieh die Terrassentür' in s.tafel(), s.tafel()); eng.append(s.passt())
        ck('nothing is written that nobody has said', s.tueren() is None and not s.pg.evaluate("PROBE.funde.paket().bestand.some(d => d.tueren)"))

        # ---- pulled along the wall and round the corner ----
        t = s.z('terrasse'); s.pg.mouse.move(*t['px']); s.ruhe(); s.bild('2_schwebt'); ck('over a sign the pointer becomes a hand', s.pg.evaluate("PROBE.karte.el.style.cursor") == 'grab')
        s.zieh(t, (2.8, 4.2), los=False); m = s.z('terrasse'); ck('pulled round the corner it goes along with the hand, on the wall', nah(m['x'], 2) and nah(m['y'], 4.2, .1) and m['nr'] >= 0, json.dumps(m)); s.bild('3_gezogen'); s.pg.mouse.up(); s.ruhe()
        T = s.tueren(); ck('let go: the packet knows that door and no other', len(T) == 1 and T[0]['art'] == 'terrasse' and nah(T[0]['x'], 2) and nah(T[0]['y'], 4.2, .1) and set(T[0]) == {'x', 'y', 'art'}, json.dumps(T))
        ck('… the 3D house builds it there, and still guesses the front door', wie3d() and sorted(k for k, *_ in s.gebaut()) == ['terrasse', 'tuer'] and s.z('haustuer')['nr'] == -1, json.dumps(s.gebaut())); ck('… and the panel asks no more', s.tafel() == '')
        s.taste('Control+z'); ck('Strg+Z: guessed again, asked again', s.tueren() is None and s.z('terrasse')['nr'] == -1 and s.tafel() != ''); s.taste('Control+y'); ck('Strg+Y: set again', s.tueren() == T and s.z('terrasse')['nr'] == 0)
        s.zieh(s.z('terrasse'), (-4, 0), los=False); w = s.z('terrasse')['y']; s.taste('Escape'); s.pg.mouse.up(); s.ruhe(); ck('Esc in the middle of a drag: as it was', nah(w, 2) and s.tueren() == T and nah(s.z('terrasse')['x'], 2) and nah(s.z('terrasse')['y'], 4.2, .1), json.dumps([w, s.tueren()]))
        s.zieh(s.z('terrasse'), (-9.5, 7)); q = s.z('terrasse'); ck('a wall a neighbour stands against takes none', q['x'] > -7.9 and wie3d(), json.dumps(q)); s.taste('Control+z')
        s.zieh(s.z('terrasse'), (-.5, 14)); q = s.z('terrasse'); h = s.z('haustuer'); ck('onto the front door: it stops beside it, none is lost', nah(q['y'], 13) and h and 1.1 < abs(q['x'] - h['x']) < 3 and wie3d(), json.dumps([q, h])); s.bild('4_nebeneinander'); s.taste('Control+z')

        # ---- the small choice ----
        q = s.z('haustuer'); s.drauf(q); F = s.frage(); ck('a click on a guess: which door it is, that it is guessed, yes or away', F == ['Haustür', 'geschätzt', 'Terrassentür', 'Haustür', 'Weitere Tür', 'Stimmt', 'Entfernen'], json.dumps(F, ensure_ascii=False)); s.bild('5_auswahl'); eng.append(s.passt())
        s.taste('Enter'); h = s.z('haustuer'); ck('Enter: right – it is set, where it stood', h['nr'] >= 0 and nah(h['x'], q['x'], .011) and s.frage() is None and len(s.tueren()) == 2, json.dumps(s.tueren()))
        s.drauf(h); F = s.frage(); ck('a click on one that is set: no more „Stimmt“', F and 'Stimmt' not in F and 'geschätzt' not in F and 'Entfernen' in F, json.dumps(F, ensure_ascii=False)); s.drauf(h); ck('a second click on it closes the choice', s.frage() is None)
        s.drauf(h); s.taste('Delete'); ck('Entf: this house has no such door, and none is guessed for it', s.z('haustuer') is None and [t['art'] for t in s.tueren() if t.get('weg')] == ['haustuer'] and [k for k, *_ in s.gebaut()] == ['terrasse'], json.dumps(s.tueren()))
        s.klick(4.5, 6); F = s.frage(); ck('a click on a wall asks which door is there', F == ['Welche Tür ist hier?', 'Terrassentür', 'Haustür', 'Weitere Tür'], json.dumps(F, ensure_ascii=False)); s.bild('6_wand')
        s.pg.click('[data-tuer=haustuer]'); s.ruhe(); h = s.z('haustuer'); ck('… the front door is there', h and h['nr'] >= 0 and nah(h['x'], 4.5, .1) and nah(h['y'], 6) and not any(t.get('weg') for t in s.tueren()) and wie3d(), json.dumps(s.tueren()))
        s.klick(7, 10); s.pg.click('[data-tuer=neben]'); s.ruhe(); n = s.z('neben'); ck('one more door in the east', n and nah(n['x'], 7) and len(s.tueren()) == 3 and wie3d(), json.dumps(s.tueren()))
        s.drauf(n); s.pg.click('[data-tuer=terrasse]'); s.ruhe(); ck('… it turns out to be a second way into the garden', [t['art'] for t in s.tueren()].count('terrasse') == 2 and s.z('neben') is None and wie3d(), json.dumps(s.tueren()))
        n = s.zeichen(); s.klick(6.4, 13); s.pg.click('[data-tuer=haustuer]'); s.ruhe(); ck('a house has one front door: the new one takes its place', [t['art'] for t in s.tueren()].count('haustuer') == 1 and nah(s.z('haustuer')['y'], 13), json.dumps(s.tueren())); s.taste('Control+z')
        s.klick(-8, 9); ck('the party wall is not asked about: the house is chosen', s.frage() is None and s.pg.evaluate("PROBE.funde.zustand().wahl") == 'haus'); T1 = s.pg.inner_text('.gp-fu-karte'); ck('… its card says how doors are moved, and nothing else has slipped in', 'Türen ziehst du im Bild an ihre Stelle.' in T1 and 'false' not in T1 and 'undefined' not in T1, T1); eng.append(s.passt()); s.bild('7_haus')
        s.taste('Escape'); s.klick(-1, 1.9); d = s.ding(s.pg.evaluate("PROBE.funde.zustand().wahl") or ''); ck('a rose at the wall is meant first', s.frage() is None and d and d['typ'] == 'strauch', json.dumps(d)); s.taste('Escape')
        # the map goes on under it
        s.klick(-6.5, 2); a = s.pg.locator('.gp-tw').bounding_box(); p = s.auf(-15, -10); s.pg.mouse.move(*p); s.pg.mouse.down(); s.pg.mouse.move(p[0] + 90, p[1] - 40, steps=4); s.pg.mouse.up(); s.ruhe(); c = s.pg.locator('.gp-tw').bounding_box()
        ck('the map dragged: the choice goes along with its place', c and nah(c['x'] - a['x'], 90, 3) and nah(c['y'] - a['y'], -40, 3), json.dumps([a, c])); s.pg.mouse.move(*p); s.pg.mouse.wheel(0, -240); s.pg.wait_for_timeout(400); c = s.pg.locator('.gp-tw').bounding_box(); r = s.pg.evaluate("(() => { const r = PROBE.karte.el.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; })()")
        ck('… and stays on the map, however near one looks', c and c['x'] >= r[0] and c['y'] >= r[1] and c['x'] + c['width'] <= r[2] and c['y'] + c['height'] <= r[3], json.dumps([c, r])); s.taste('Escape'); ck('Esc closes it', s.frage() is None and s.wahl() is None)

        # ---- on into the packet, and taken up again ----
        s.oeffne(); s.zieh(s.z('terrasse'), (2.8, 4.2)); T = s.tueren(); s.pg.click('[data-tu=weiter]'); s.ruhe(); P = s.pg.evaluate("(() => { const r = PROBE.lies(PROBE.fertig); return { f: r.fehler, h: r.hinweise, t: PROBE.fertig.bestand.filter(d => d.tueren).map(d => [d.id, d.tueren]) }; })()")
        ck('„Weiter“ hands the door over, in a packet that is in order', not P['f'] and not P['h'] and P['t'] == [['haus', T]], json.dumps(P, ensure_ascii=False))
        s.pg.evaluate("PROBE.noch(PROBE.fertig)"); s.pg.wait_for_function("PROBE.funde.zustand().tueren.zeichen.length > 1", timeout=10000); s.ruhe(); ck('taken up again: it is there, set', s.z('terrasse')['nr'] == 0 and s.tueren() == T and s.tafel() == '')

        # ---- what small buildings have ----
        s.oeffne(); ck('the doors of shed and garage are not shown until they are chosen', {q['id'] for q in s.zeichen()} == {'haus'}); s.klick(8, -16.5); q = s.z('neben', 'huette'); ck('the shed chosen: its door, guessed', q and q['nr'] == -1 and wie3d('huette'), json.dumps(s.zeichen())); eng.append(s.passt())
        s.zieh(q, (5.2, -16.5)); q = s.z('neben', 'huette'); ck('pulled to its west wall', nah(q['x'], 6) and nah(q['y'], -16.5, .1) and wie3d('huette') and s.pg.evaluate("PROBE.funde.zustand().wahl") == 'huette', json.dumps(q)); s.bild('8_schuppen')
        s.zieh((8, -16.5), (3, -13), los=False); m = s.z('neben', 'huette'); s.pg.mouse.up(); s.ruhe(); q = s.z('neben', 'huette'); ck('the shed moved: its door goes along, in the middle of the drag already', nah(m['x'], 1, .1) and nah(m['y'], -13, .1) and m['x'] == q['x'] and m['y'] == q['y'] and wie3d('huette'), json.dumps([m, q]))
        s.taste('Escape'); s.klick(11, 12); q = s.z('tor', 'garage'); ck('the garage chosen: its gate towards the street', q and nah(q['y'], 16), json.dumps(s.zeichen())); s.drauf(q); F = s.frage(); ck('… a click: yes or away, but no other kind', F == ['Tor', 'geschätzt', 'Stimmt', 'Entfernen'], json.dumps(F, ensure_ascii=False)); s.taste('Escape')
        s.zieh(q, (11, 8)); ck('its gate pulled to the other end', s.tueren('garage') and s.tueren('garage')[0]['art'] == 'tor' and nah(s.tueren('garage')[0]['y'], 9) and wie3d('garage'), json.dumps(s.tueren('garage'))); s.taste('Escape')
        s.pg.click('[data-wz=baum]'); n = len(s.pg.evaluate("PROBE.funde.zustand().dinge")); q = s.z('terrasse'); s.drauf(q); ck('with a tool in the hand a click on a sign is one for the tool', s.frage() is None and len(s.pg.evaluate("PROBE.funde.zustand().dinge")) == n + 1); s.taste('Escape'); s.taste('Escape')
        ck('the panel fits the window all the while', all(eng), json.dumps(eng)); ck('nothing of the other garden touched', s.pg.evaluate('GP_WACHE.verstoesse.length') == 0); s.ctx.close()

    if 'finger' in nur:
        s = Seite(b, True); s.oeffne('?hang=0'); c = s.ctx.new_cdp_session(s.pg); punkt = lambda p: [{'x': p[0], 'y': p[1]}]
        def tipp(p): c.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': punkt(p)}); c.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); s.ruhe()
        q = s.z('terrasse')['px']; tipp([q[0] - 13, q[1] + 14]); F = s.frage(); ck('a finger beside the sign means the sign', F and F[0] == 'Terrassentür', json.dumps(F, ensure_ascii=False))
        B = s.pg.locator('.gp-tw button').evaluate_all("L => L.map(e => { const r = e.getBoundingClientRect(); return [r.width, r.height]; })"); ck('its buttons are large enough for one', all(w >= 44 and h >= 32 for w, h in B), json.dumps(B))
        s.pg.locator('.gp-tw [data-tu=ja]').tap(); s.ruhe(); ck('„Stimmt“ tapped', s.tueren() and s.tueren()[0]['art'] == 'terrasse')
        p, z = s.z('terrasse')['px'], s.auf(2.6, 4); c.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': punkt(p)})
        for i in range(1, 9): c.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': punkt([p[k] + (z[k] - p[k]) * i / 8 for k in (0, 1)])})
        s.ruhe(); s.bild('9_finger'); c.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); s.ruhe(); T = s.tueren(); ck('pulled with the finger, round the corner; the map stays where it is', len(T) == 1 and nah(T[0]['x'], 2) and nah(T[0]['y'], 4, .15) and nah(s.auf(2.6, 4)[0], z[0], 1), json.dumps(T))
        tipp(s.auf(-6.5, 2)); F = s.frage(); ck('a tap on a wall asks which door is there', F and F[0] == 'Welche Tür ist hier?', json.dumps(F, ensure_ascii=False)); s.pg.locator('[data-tuer=neben]').tap(); s.ruhe(); ck('… and sets it', [t['art'] for t in s.tueren()] == ['terrasse', 'neben'], json.dumps(s.tueren())); s.ctx.close()

    if 'garten' in nur:
        # the real page: a property of the made-up village, a house with a corner on it, the door pulled to another wall, and on into 3D
        M.HAUS[:] = [(50.9836, 11.0276, [(6, 5), (17, 5), (17, 10), (13, 10), (13, 15), (6, 15)])]; ctx = b.new_context(viewport={'width': 1280, 'height': 631}, bypass_csp=True, color_scheme='dark'); M.route(ctx); pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)[:300]))
        pg.goto(f'http://localhost:{port}/planer/neu.html#ort=50.9836,11.0276,18.8'); pg.wait_for_function('window.PLANER && PLANER.karte.fertig() && !PLANER.sammler.laedt()', timeout=20000); pg.mouse.click(820, 330); pg.wait_for_function('PLANER.grenze.stand().zu', timeout=10000)
        pg.get_by_role('button', name='Das ist mein Grundstück').click(); pg.wait_for_function("PLANER.S.schritt === 3 && PLANER.teil && PLANER.teil.funde && !PLANER.teil.funde.zustand().sucht && PLANER.teil.funde.zustand().tueren.zeichen.some(q => q.art === 'terrasse')", timeout=30000); pg.wait_for_timeout(600)
        LIES = """(() => { const z = PLANER.teil.funde.zustand(), r = PLANER.karte.el.getBoundingClientRect(), t = z.tueren.zeichen.find(q => q.art === 'terrasse'), d = z.dinge.find(d => d.id === t.id), P = d.grundriss, seite = p => [p[0] + r.left, p[1] + r.top];
          const W = P.map((a, i) => { const b = P[(i + 1) % P.length], u = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...u); return { m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], l, ab: Math.abs((t.x - a[0]) * u[1] - (t.y - a[1]) * u[0]) / l }; }).filter(w => w.l > 4 && w.ab > 1);
          return { id: t.id, tuer: z.tueren.zeichen.find(q => q.art === 'haustuer'), nr: t.nr, x: t.x, y: t.y, px: seite(t.px), tueren: d.tueren || null, ziel: W.map(w => ({ ...w, px: seite(z.auf(...w.m)) })) }; })()"""
        if pg.locator('.gp-tuer').count() == 0: pg.click('[data-tu=frage]')
        t = pg.evaluate(LIES); ck('on the real map the house has its doors, too, and the panel asks', t['nr'] == -1 and pg.locator('.gp-tuer').is_visible() and len(t['ziel']) >= 1, json.dumps(t)); pg.screenshot(path=os.path.join(OUT, '10_echt_dunkel.png'))
        k = pg.evaluate("(() => { const e = document.querySelector('.gp-tuer'), l = c => { const m = c.match(/[\\d.]+/g).map(Number); return (m[0] * 3 + m[1] * 6 + m[2]) / 10; }, s = getComputedStyle(e); return [l(s.color), l(s.backgroundColor)]; })()"); ck('in the dark its words are light on dark', k[0] - k[1] > 100, k)
        z = t['ziel'][0]; p, q = t['px'], z['px']; pg.mouse.move(*p); pg.mouse.down(); [pg.mouse.move(p[0] + (q[0] - p[0]) * i / 10, p[1] + (q[1] - p[1]) * i / 10) for i in range(1, 11)]; pg.mouse.up(); pg.wait_for_timeout(300)
        n = pg.evaluate(LIES); T = n['tueren']; ck('pulled to another wall of the house', n['nr'] == 0 and T and len(T) == 1 and math.hypot(T[0]['x'] - z['m'][0], T[0]['y'] - z['m'][1]) < 1.2, json.dumps([T, z])); pg.mouse.click(*n['px']); pg.wait_for_timeout(200); ck('the choice stands on the map', pg.locator('.gp-tw').is_visible()); pg.screenshot(path=os.path.join(OUT, '11_echt_auswahl.png')); pg.keyboard.press('Escape')
        pg.get_by_role('button', name='In 3D öffnen').click(); pg.wait_for_url('**/garten.html?g=*', timeout=30000); pg.goto(pg.url + '&gg&novoegel'); pg.wait_for_function("window.PAV_LOADED && document.body.dataset.gg === '1' && window.HAEUSER && window.GG && GG.on", timeout=60000); pg.wait_for_timeout(900)
        # the front door nobody has touched: it goes along as a guess, so that it stands where the photo had it, whatever roof the house gets
        r = pg.evaluate("i => ({ p: GRUNDSTUECK.bestand.find(d => d.id === i).tueren, d: HAEUSER.dinge.get(i).userData.tueren.map(t => [t.art, ...(t.an || [t.x, t.y])]), erste: HAEUSER.mitTueren().bestand.find(d => d.id === i).tueren[0].art })", t['id'])
        ck('in the 3D garden the French window is in that wall, and gardens are planned from it', [t for t in r['p'] if not t.get('geschaetzt')] == T and any(a == 'terrasse' and nah(x, T[0]['x']) and nah(y, T[0]['y']) for a, x, y in r['d']) and sum(a == 'terrasse' for a, *_ in r['d']) == 1 and r['erste'] == 'terrasse', json.dumps(r)); ck('… and the front door where the photo showed it, still as a guess', [t['art'] for t in r['p'] if t.get('geschaetzt')] == ['haustuer'] and [d for d in r['d'] if d[0] == 'tuer' and nah(d[1], n['tuer']['x']) and nah(d[2], n['tuer']['y'])], json.dumps([r, n['tuer']])); pg.screenshot(path=os.path.join(OUT, '12_garten.png')); ck('nothing of the other garden touched', pg.evaluate('GP_WACHE.verstoesse.length') == 0); ctx.close()

    ck('nothing is missing', not fehlt, json.dumps(fehlt[:6]))
    ck.errors(errs); ck.done()
