# echt-bauen „spiel“ in the app: sound, talk, the topping-out, the end of the day and the games of skill (gg/gg_schau_ton.js, gg_schau_leben.js,
# connected by gg_schau_spiel.js) while the real stage (gg/gg_schau.js) builds the winter garden at the bungalow (?szenario=wintergarten, `?gg=1`).
# Nothing at the start; the building's plan, middle and ridge are found; somebody talks, the bubble stands over the head; the sounds follow
# the movements (what was played – there is no sound card here); when the roof's frame stands the wreath is drawn up to the ridge, no new
# shader program; the speech goes on by a tap; at the end one card in the stage's own; a game of skill by the keys; closed: nothing runs, the
# wreath is gone, badges and switches are kept (pav-leben-v1). Pictures in out/garten_leben/.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9166 --serve garten_leben
import sys, os, json, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('garten_leben')
ck = lib.Checks('garten_leben')

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1366, 768, errs, tier='mittel')
    lib.garten(pg, port, '?gg=1')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def lauf(sek, dt=0.1):
        """the world goes on for so many seconds, without drawing each picture"""
        E(f"(() => {{ for (let k = 0; k < {int(sek / dt)}; k++) KERN.update({dt}); }})()")
        E("GAME.step(0.02)")

    def warte(js, sek=300):
        """until js holds – the frame loop stands still in tests (lib.boot: FREEZE), so KERN.until would never be asked again and never run out:
        the world is driven from here, by the clock on the wall at most 5 minutes; then the test fails instead of hanging"""
        t0 = time.time()
        while time.time() - t0 < min(sek, 300):
            E("(() => { for (let k = 0; k < 3; k++) KERN.update(0.05); })()")
            if E(f"!!({js})"):
                return True
            time.sleep(0.25)
        raise TimeoutError(f'nach {min(sek, 300)} s nicht: {js}')

    def page_shot(name):
        E("new Promise(r => requestAnimationFrame(() => r()))")
        lib.page_shot(pg, OUT, name)

    ST = 'GGLEBEN.stand()'
    TAKTE = "KERN.ticks().filter(t => /gg_schau_(ton|leben)/.test(t)).length"
    try:
        E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-leben-v1')")
        E("if (!DN.active) GAME.setMode('auto'); CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 15 * 60; CLOCK.setRate && CLOCK.setRate('stop'); DN.update(true)")
        lib.settle_light(pg)
        ck('nothing at the start: no box in the page, nothing runs', E(f"!document.getElementById('ggleben') && {TAKTE} === 0"))
        E("void KERN.scenario('wintergarten').run()")
        warte("GGSCHAU.an")
        warte("GGSCHAU.B.LEUTE.every(q => q.fig && q.fig.da())")
        E("GAME.step(0.05)")
        q = J("(b => b && { typ: b.typ, name: b.name, n: b.plan ? b.plan.schritte.length : 0, first: b.first, mitte: b.mitte })(GGSPIEL.bau())")
        ck('the building shown is known: plan, name, middle, the end of its ridge above it',
           q and q['n'] >= 20 and 'intergarten' in q['name'] and q['first'] and 1.8 < q['first'][2] - q['mitte'][2] < 4.5, json.dumps(q, ensure_ascii=False))
        lauf(2.4)
        s = J(f"({{ s: {ST}, blase: [...document.querySelectorAll('.gle-blase:not([hidden])')].map(e => e.textContent), ton: GGTON.S.gespielt.map(x => x.art) }})")
        ck('somebody begins to talk, one bubble', s['s']['an'] and len(s['blase']) == 1 and s['s']['nr'] == 1, json.dumps(s, ensure_ascii=False)[:400])
        # over the head of who speaks
        d = J("(() => { const st = GGLEBEN.stand().sagt; if (!st) return null; GGLEBEN.takt(0.3); const e = document.querySelector('.gle-blase:not([hidden])'), r = e.getBoundingClientRect(), k = GGSCHAU.B.kopf(st.w, [0, 0, 0]), v = GAME.cam.position.clone().set(k[0], k[2], -k[1]).project(GAME.cam), c = document.querySelector('#stage canvas').getBoundingClientRect(); return { x: r.left + r.width / 2, links: r.left - c.left, unten: r.bottom, hx: c.left + (v.x * 0.5 + 0.5) * c.width, hy: c.top + (0.5 - v.y * 0.5) * c.height, fern: e.classList.contains('fern') }; })()")
        ck('the bubble stands over that head (or at the edge, when its owner is out of the picture)', d and (d['fern'] or ((abs(d['x'] - d['hx']) < 170 or (d['links'] < 16 and d['hx'] < d['x'])) and -10 < d['hy'] - d['unten'] < 90)), json.dumps(d))  # (a long sentence of somebody at the left edge: the bubble stays in the picture)
        page_shot('a_spruch')
        # from far away (the Vogelblick stands 70 m off) teeth and lashes are left out, never a piece of anybody's clothes (the product film, 1.1.2027: Ronald stood there without trousers)
        f = J("""(() => { const alt = GAME.cam.position.clone(), L = []; GAME.cam.position.set(alt.x + 90, alt.y + 40, alt.z); KERN.update(0.02);
          GGSCHAU.B.LEUTE.forEach(q => q.fig.g.traverse(o => { if (o.isSkinnedMesh && o.layers.mask !== 1) L.push([q.fig.name, o.material.name, +((o.boundingSphere.radius / 1.6) * o.matrixWorld.getMaxScaleOnAxis()).toFixed(3)]); }));
          GAME.cam.position.copy(alt); KERN.update(0.02); return L; })()""")
        ck('far away teeth and lashes are left out, never a piece of clothing', f and all(q[2] < 0.13 for q in f), json.dumps(f))
        # the sounds of the work: the first step with each movement is played until it is heard
        t = J("""(L => L.map(([griff, toene]) => {
          const i = GGSCHAU.B.W.schritte.findIndex(s => (s.griffe || []).some(q => q.art === griff));
          if (i < 0) return [griff, 0, 'kein Schritt', 0];
          GGSCHAU.B.zu(i); GGSCHAU.B.spiel(true); GGTON.S.gespielt.length = 0;
          let k = 0, da = null;
          for (; k < 600 && !da && GGSCHAU.B.i === i; k++) { KERN.update(0.05); da = GGTON.S.gespielt.map(x => x.art).find(a => toene.includes(a)) || null; }
          return [griff, i + 1, da, +(k * 0.05).toFixed(1)];
        }))([['graben', ['spaten']], ['haemmern', ['schlag', 'nagel']], ['giessen', ['beton', 'wasser']], ['stampfen', ['stampfer']], ['schrauben', ['schrauber']], ['saegen', ['saege']], ['legen', ['holz', 'platte', 'stein', 'glas']]])""")
        ck('the work is heard: spade, hammer, concrete, tamper, drill, saw, parts laid down', len(t) == 7 and all(q[2] for q in t), json.dumps(t, ensure_ascii=False))
        # ---- the roof's frame stands ----
        i = E("GGSCHAU.B.W.schritte.findIndex((s, i, L) => i > 0 && GGLREIN.istStuhl(L[i - 1].phase, L[i - 1].titel) && !GGLREIN.istStuhl(s.phase, s.titel))")
        E(f"GGSCHAU.B.zu({i} - 1); GGSCHAU.B.spiel(true); GGSCHAU.B.springe()")
        lauf(1.0)
        E("GAME.step(0.05)")
        p0 = E("GAME.R.info.programs.length")
        E(f"(() => {{ for (let k = 0; k < 900 && GGSCHAU.B.i < {i}; k++) KERN.update(0.05); }})()")
        lauf(4.4)
        r = J(f"({{ s: {ST}, k: !!GAME.scene.getObjectByName('gg-richtkranz'), first: GGSPIEL.bau().first }})")
        ck('when the roof’s frame stands: the topping-out, the wreath at the ridge', i > 0 and r['k'] and r['s']['feier'] and abs(r['s']['kranz'][1] - r['first'][2]) < 0.2, json.dumps(r))
        E("GGSCHAU.B.springe(); GAME.step(0.05); GAME.step(0.05)")
        p1 = E("GAME.R.info.programs.length")
        ck('no new shader program for it', p1 == p0, f'{p0} -> {p1}')
        lauf(5)
        page_shot('b_richtfest')
        v = J("({ da: !!document.querySelector('.gle-spruch'), t: (document.querySelector('.gle-spruch p') || {}).innerText || '' })")
        ck('the speech, two lines at a time', v['da'] and v['t'].count('\n') == 1, json.dumps(v, ensure_ascii=False))
        E("document.querySelector('.gle-spruch').click()")
        lauf(1.6)
        ck('a tap ends the speech: to your health', E("!document.querySelector('.gle-spruch') && document.querySelectorAll('.gle-blase:not([hidden])').length >= 2"))
        lauf(9)
        ck('then the work goes on, the wreath stays', E("!GGLEBEN.feiert() && !!GAME.scene.getObjectByName('gg-richtkranz')"))
        # ---- a game of skill with the key ----
        E("window.__e = null; window.__p = GGLEBEN.probe('messen', { an: GGSPIEL.bau().mitte, mass: 312.4 }); __p.start().fertig(e => (__e = e))")
        E("(() => { for (let k = 0; k < 2000 && !__e; k++) { KERN.update(1 / 60); if (Math.abs(__p.stand().cm - 312.4) < 0.15) __p.taste(true); } })()")
        g = J("({ e: __e, el: !!document.querySelector('.gle-probe') })")
        ck('„Genau anzeichnen“: on the millimetre', g['e'] and g['e']['perfekt'] and g['el'], json.dumps(g))
        page_shot('c_probe')
        # ---- the end of the day ----
        E("GGSCHAU.B.zu(GGSCHAU.B.N - 1); GGSCHAU.B.spiel(true)")
        E("(() => { for (let k = 0; k < 900 && !GGSCHAU.B.fertig; k++) KERN.update(0.05); })()")
        E("GGSCHAU.B.springe()")
        lauf(4)
        k = J("({ karte: document.querySelectorAll('.gle-karte').length, drin: !!document.querySelector('#ggschau .gle-karte'), t: (document.querySelector('.gle-karte') || {}).innerText || '', kopf: (document.querySelector('#ggschau h3') || {}).textContent })")
        ck('after the last step: one card with what was done, in the stage’s own', k['karte'] == 1 and k['drin'] and k['kopf'] == 'Feierabend!' and 'Holz verbaut' in k['t'] and 'zu viert' in k['t'], json.dumps(k, ensure_ascii=False)[:500])
        page_shot('d_feierabend')
        E("document.querySelector('.gle-karte [data-gle=\"probe\"]').click()")
        ck('„Geschicklichkeit“ off: no game any more', E("GGLEBEN.probe('messen') === null"))
        # ---- closed ----
        E("GGSCHAU.ende()")
        lauf(1.5)
        z = J(f"({{ takte: {TAKTE}, kranz: !!GAME.scene.getObjectByName('gg-richtkranz'), blasen: document.querySelectorAll('.gle-blase:not([hidden])').length, karte: document.querySelectorAll('.gle-karte').length, laut: GGTON.laeuft().length, v: JSON.parse(localStorage.getItem('pav-leben-v1') || 'null') }})")
        ck('closed: nothing runs, the wreath, the bubbles and the card are gone; what was said and the switch are kept',
           z['takte'] == 0 and not z['kranz'] and z['blasen'] == 0 and z['karte'] == 0 and z['laut'] == 0 and z['v'] and z['v']['an']['probe'] is False and len(z['v']['alt']) > 0, json.dumps(z)[:400])
        okgl, gl = lib.check_gl(pg, 16)
        ck('no broken shader', okgl, json.dumps(gl)[:300])
    except Exception as ex:
        ck('the test ran through', False, repr(ex)[:600])
        try:
            page_shot('fehler')
        except Exception:
            pass
    ck.errors(errs)
ck.done()
