# V53 (Falko, 27.12.2026, 9:35: „Auch Licht bzw. leuchten im dunkeln und beim bauen am abend wir bisher nicht relevant genutzt“): the workshop and every building site after dark.
#   halle  the switch „Abend“ in the area „Werkstatt“: every place under its lamp (fert/fert_licht.js), the clear sheets of the roof glow, from above without beams the lamps shine and are not in
#          the way; the drawing and the power page say so; the lamps are hung in the stage with stove and power; day again when the area is closed
#   fuss   one's own hall at night, on foot: one switch for all its lamps, as with a motion sensor
#   bau    whatever is built after dark: two floodlights beside it (gg/gg_schau_licht.js), on free ground, gone by day and at the end; in the garden's own films too
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9331 --serve natur_werklicht[:halle|fuss|bau]
import sys, os, json, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
ARG = [a for a in (sys.argv[2].split(',') if len(sys.argv) > 2 else []) if a] or ['halle', 'fuss', 'bau']
OUT = lib.out('natur_werklicht')
ck = lib.Checks('natur_werklicht')

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 631, errs, tier=os.environ.get('TIER', 'schnell')); lib.garten(pg, port, '?gg&lage=echt&modus=garten'); E = pg.evaluate
    J = lambda js: json.loads(E('JSON.stringify(' + js + ')') or 'null')
    def steps(n=4, dt=0.05): E(f"(() => {{ for (let i = 0; i < {n}; i++) GAME.step({dt}); }})()")
    def warte(sek=0.3, n=3): pg.wait_for_timeout(int(sek * 1000)); steps(n)
    def klick(s): pg.locator(s).first.click(timeout=20000, force=True); steps(3)
    def bis(js, sek=60, n=3):
        for _ in range(int(sek / 0.15)):
            if J(js): return True
            pg.wait_for_timeout(150); steps(n)
        return False
    def seite(name): E("GAME.shot(); 0"); pg.screenshot(path=os.path.join(OUT, name), timeout=120000)
    def zeig(id, st): E(f"GGWB.zeige('{id}', '{st}'); 0"); bis(f"GGWB.S.id === '{id}' && GGWB.S.st === '{st}' && !!GGWB.S.E && !GGWB.S.baut", 120)
    LEISTEN = "[...GB3D.LIVE.values()].filter(e => /ledleiste/.test(JSON.stringify(e.it.o || {})))"
    # how many of the lamps shine: GGDINGE says so on the thing itself
    AN = f"{LEISTEN}.filter(e => {{ const g = e.group.getObjectByName('ding:ledleiste'); return !!g && g.userData.an === true; }}).length"
    PLATTEN = "[...GB3D.LIVE.values()].filter(e => e.it.typ === 'werkschuppen').flatMap(e => e.group.children.filter(m => m.userData.lichtplatte)).map(m => +(m.material.emissiveIntensity * (m.material.emissive.r > 0 ? 1 : 0)).toFixed(2))"
    UHR = "[CLOCK.t, ABEND.nacht]"
    steps(6)
    E("CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 11 * 60; DN.update(true); ABEND.sofort(); 0"); steps(4)

    if 'halle' in ARG:
        E("GGWB.oeffne(); 0"); steps(3); zeig('lang', 'schnell'); warte(0.6, 30); t0 = J(UHR)
        r = J(f"({{ soll: GGWB.S.E.licht.length, da: {LEISTEN}.length, an: {AN}, platten: {PLATTEN}, nacht: ABEND.nacht }})")
        ck('nine lamps hang in the long hall and its garage, one outside; by day none of them burns', r['soll'] == 10 and r['da'] == 9 and r['an'] == 0 and max(r['platten']) == 0 and not r['nacht'], json.dumps(r))
        r = J(f"{LEISTEN}.map(e => {{ const u = e.group.getObjectByName('ding:ledleiste').userData, s = u.seil; return s ? +(s.geometry.computeBoundingBox(), s.geometry.boundingBox.max.y - 0.16).toFixed(2) : -1; }})")
        ck('each hangs by its wires from what is over it: rafters, boards, the roof of the garage', len(r) == 9 and all(0.02 < h < 1.6 for h in r), json.dumps(r))
        klick('#ggwb [data-wbk="einrichten"]'); bis("!GGWB.S.baut"); klick('#ggwbs [data-wba="abend"]'); warte(0.8, 40)
        r = J(f"({{ uhr: {UHR}, an: {AN}, platten: {PLATTEN}, felder: GGABEND.S.felder, knopf: document.querySelector('#ggwbs [data-wba=\"abend\"]').getAttribute('aria-pressed') }})")
        ck('„Abend“: the same day after dark, all of them burn, the clear sheets of the roof glow', r['uhr'][1] and r['uhr'][0] // 1440 == t0[0] // 1440 and r['an'] == 9 and min(r['platten']) > 0.3 and r['felder'] >= 4 and r['knopf'] == 'true', json.dumps(r))
        r = J(f"{LEISTEN}.map(e => {{ let n = 0, da = 0; e.group.traverse(o => {{ if (o.isMesh) {{ n++; if (o.visible && o.layers.mask) da++; }} }}); return [n, da]; }})")
        E("GGSLICHT.abend(false); 0"); warte(0.4, 14); a = E("document.querySelector('#ggwbs [data-wba=\"abend\"]').getAttribute('aria-pressed')"); E("GGSLICHT.abend(true); 0"); warte(0.8, 40); ck('whoever sets the clock, the switch shows it', a == 'false' and E("document.querySelector('#ggwbs [data-wba=\"abend\"]').getAttribute('aria-pressed')") == 'true', a)
        ck('from above without beams they shine, but they are not in the way', len(r) == 9 and all(q[0] > 1 and q[1] == 0 for q in r), json.dumps(r)); seite('von-oben.jpg')
        klick('#ggwbs [data-wba="balken"]'); warte(0.4, 12); r = J(f"{LEISTEN}.map(e => {{ let da = 0; e.group.traverse(o => {{ if (o.isMesh && o.visible && o.layers.mask) da++; }}); return da; }})")
        ck('with the beams they are there again', all(q >= 2 for q in r), json.dumps(r)); klick('#ggwbs [data-wba="balken"]')
        klick('#ggwb [data-wba="zeichnung"]'); klick('#ggwb [data-wbe="strom"]'); r = J("({ n: document.querySelectorAll('#ggwb .wb-leuchte').length, t: [...document.querySelectorAll('#ggwb .wb-liste li')].map(e => e.innerText).find(t => /^Leuchten/.test(t)) || '' , p: document.querySelector('#ggwb').getBoundingClientRect().right, l: document.querySelector('#ggwbs > div').getBoundingClientRect().left })")
        ck('the drawing shows them and says how bright it gets', r['n'] == 10 and 'Lux, verlangt werden' in r['t'], json.dumps(r, ensure_ascii=False)); ck('the bar with the views stands beside the wide drawing', r['l'] >= r['p'] - 1, json.dumps(r, ensure_ascii=False))
        klick('#ggwb [data-wbk="kaufen"]'); klick('#ggwb [data-wbf="strom"]'); r = E("document.querySelector('#ggwb').innerText"); ck('the power page reckons with them', 'Dazu das Licht: 10 Leuchten mit zusammen 336 Watt' in r)
        # ---- they come in the stage with stove and power ----
        klick('#ggwb [data-wbf="strom"]'); klick('#ggwb [data-wbf="bauen"]'); klick('#ggwb [data-wbs="4"]'); bis("!GGWB.S.baut && GGWB.S.etappe === 4"); warte(0.3, 10); vor = J(f"{LEISTEN}.length"); klick('#ggwb [data-wbs="5"]'); bis("!GGWB.S.baut && GGWB.S.etappe === 5"); warte(0.6, 30)
        r = J(f"({{ n: {LEISTEN}.length, an: {AN} }})"); ck('when the hall stands there is no lamp yet, after „Ofen, Strom, Licht“ all of them burn', vor == 0 and r['n'] == 9 and r['an'] == 9, json.dumps([vor, r]))
        klick('#ggwb [data-wba="baufilm"]'); bis("!!(GGSCHAU.an && GGSCHAU.B)", 90); warte(0.4, 10)
        r = J("({ s: GGSCHAU.B.W.schritte.map(s => [s.titel, s.setzt.length]), licht: GGSLICHT.S.da })"); ck('in its film they are hung one after the other, by the light of the floodlights', r['s'][-1][0] == 'Leuchten einhängen' and r['s'][-1][1] == 10 and r['licht'], json.dumps(r, ensure_ascii=False))
        E("GGSCHAU.B.zu(GGSCHAU.B.N - 1); GGSCHAU.B.tf = GGSCHAU.B.D.dauer * 0.8; 0"); steps(10); seite('leuchten-haengen.jpg')
        E("GGSCHAU.ende(); 0"); bis("!GGWB.S.film", 30); klick('#ggwb [data-wba="zu"]'); warte(0.4, 10); r = J(UHR)
        ck('closed, it is the time it was before', not r[1] and abs(r[0] - t0[0]) < 30, json.dumps([t0, r]))

    if 'fuss' in ARG:
        # ---- one's own hall at night: nobody there, dark; who comes to the gate has light to the far end, and it goes out again behind him ----
        E("GGWB.oeffne(); 0"); steps(3); zeig('lang', 'schnell'); warte(0.4, 20); klick('#ggwb [data-wba="nimm"]'); warte(0.3, 10); klick('#ggwb [data-wba="zu"]'); warte(0.3, 10); E("GGSLICHT.abend(true); 0"); warte(0.8, 20); leer = J(AN)
        E("GG.ansicht('fuss'); 0"); steps(6)
        def hin(x, y, n): E(f"(q => Object.assign(GAME.P, {{ x: q[0], y: q[1], yaw: LAGE.az(180), pitch: 0 }}))(LAGE.nach({x}, {y})); 0"); steps(n); return J(AN)
        r = [J("GAME.P.mode"), leer, hin(-5, -12, 470), hin(-5, -28.5, 20), hin(-5, -12, 40), hin(-5, -12, 450)]
        ck('one’s own hall at night: dark, all nine on when one comes to the gate, still on when one goes, dark again after twenty seconds', r == ['walk', 0, 0, 9, 9, 0], json.dumps(r))
        t = E("document.body.innerText"); ck('nobody speaks of lamps in a pavilion that does not stand', 'Im Pavillon gehen die Lampen an' not in t)

    if 'bau' in ARG:
        # ---- the hall is built in the evening ----
        # (V54: „fuss“ leaves the night behind – run in one go this part began in the dark)
        E("GGSLICHT.abend(false); CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 11 * 60; DN.update(true); ABEND.sofort(); 0"); steps(6)
        E("GGWB.oeffne(); 0"); steps(3); zeig('giebel', 'heute'); klick('#ggwb [data-wbk="kaufen"]')
        if not J("!!document.querySelector('#ggwb [data-wbs]')"): klick('#ggwb [data-wbf="bauen"]')
        klick('#ggwb [data-wbs="4"]'); bis("!GGWB.S.baut && GGWB.S.etappe === 4"); klick('#ggwb [data-wba="baufilm"]'); bis("!!(GGSCHAU.an && GGSCHAU.B)", 90); warte(0.3, 6)
        STAHL = "(() => { const L = []; GGSCHAU.B && GGSCHAU.B.G.traverse(o => { if (o.name === 'ding:baustrahler') { const p = o.getWorldPosition(new o.position.constructor()); L.push([p.x, -p.z, o.userData.an === true]); } }); return L; })()"
        r = J(f"[{STAHL}, GGSLICHT.S.orte.length, ABEND.nacht]"); ck('by day no floodlight stands about, but their places are kept free', r[0] == [] and r[1] == 2 and not r[2], json.dumps(r))
        klick('#ggschau [data-s="abend"]'); warte(0.8, 30); r = J(f"({{ s: {STAHL}, knopf: document.querySelector('#ggschau [data-s=\"abend\"]').getAttribute('aria-pressed'), nacht: ABEND.nacht, felder: GGABEND.S.felder }})")
        ck('„Abend“ in the film: two of them burn beside the site', len(r['s']) == 2 and all(q[2] for q in r['s']) and r['knopf'] == 'true' and r['nacht'] and r['felder'] >= 2, json.dumps(r))
        w = J("(() => { const W = GGWB.S.E.W; return GGWB.W.umriss ? 1 : 1; })()"); q = J("GGSLICHT.S.orte.map(o => GGSCHAU.B.vonOrt(o[0], o[1])).map(o => { const B = GGSCHAU.B.P.bauH; return Math.hypot(Math.max(B[0] - o[0], 0, o[0] - B[1]), Math.max(B[2] - o[1], 0, o[1] - B[3])); })")
        ck('they stand one to five metres off it', all(0.8 < d < 5 for d in q), json.dumps(q)); E("GGSCHAU.B.zu(8); 0"); steps(20); seite('halle-am-abend.jpg')
        klick('#ggschau [data-s="abend"]'); warte(0.8, 12); r = J(f"[{STAHL}, ABEND.nacht]"); ck('by day again they are gone', r[0] == [] and not r[1], json.dumps(r))
        E("GGSCHAU.ende(); 0"); bis("!GGWB.S.film", 30); klick('#ggwb [data-wba="zu"]'); warte(0.4, 10)
        # ---- something of the garden's own ----
        t0 = J(UHR); a = E("(p => GBAU.add('laube', p[0], p[1], { az: LAGE.az(180) }))(LAGE.nach(-4, -14))"); steps(12); warte(0.5, 6); E(f"GGSCHAU.starte({a}); 0"); steps(6)
        klick('#ggschau [data-s="abend"]'); warte(0.8, 30); r = J(f"({{ s: {STAHL}, nacht: ABEND.nacht }})"); ck('an arbour in the garden is built by floodlight too', len(r['s']) == 2 and r['nacht'], json.dumps(r)); seite('laube-am-abend.jpg')
        E("GGSCHAU.ende(); 0"); warte(0.4, 10); r = J(UHR); ck('at the end it is the time it was before', not r[1] and abs(r[0] - t0[0]) < 30, json.dumps([t0, r])); ck('… and no lamp of the site is left', J("GGSLICHT.S.orte.length === 0 && !GGSLICHT.S.da"))
    ck.errors(errs)
ck.done()
