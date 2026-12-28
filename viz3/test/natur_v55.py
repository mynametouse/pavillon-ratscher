# V55 (Falko, 28.12.2026, 9:18: „… neue Baumsorten … höherwertige Grafiken … die sollen auch im Privatgartenprojekt zur Verfügung stehen“): every planned tree and shrub as what it is
#   gestalt   eight kinds side by side: eight shapes, three varieties of one are one set; near, middle, far as the camera goes; nothing that costs a shader program more, few draw calls
#   jahr      a young tree is a whip and grows into its shape; in winter bare twigs, not only boughs, a yew stays green; an apple in May is all blossom, a lilac has its panicles
#   griff     planted with the mouse it stands there, is kept and there again after a reload; the preview in the hand has its shape; the bees find the blossom of what is planned
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9354 --serve natur_v55[:gestalt|jahr|griff]
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
ARG = [a for a in (sys.argv[2].split(',') if len(sys.argv) > 2 else []) if a] or ['gestalt', 'jahr', 'griff']
OUT = lib.out('natur_v55'); ck = lib.Checks('natur_v55')
ACHT = ['apfel-rebella', 'birne-williams', 'hasel', 'johannisbeere-rot', 'flieder', 'rhododendron', 'waldkiefer', 'himbeere-herbst']
with lib.browser() as b:
    errs = []; pg = lib.page(b, 1280, 631, errs, tier=os.environ.get('TIER', 'schnell')); E = pg.evaluate
    J = lambda js: json.loads(E('JSON.stringify(' + js + ')') or 'null')
    def steps(n=4, dt=0.05): E(f"(() => {{ for (let i = 0; i < {n}; i++) GAME.step({dt}); }})()")
    def bis(js, sek=90):
        for _ in range(int(sek / 0.15)):
            if J(js): return True
            pg.wait_for_timeout(150); steps(3)
        return False
    # plants straight into the drawing (the planner's own list stays empty): [id, x, y, years]
    def setze(L, monat=6):
        E("(() => { const L = %s.map(([id, x, y, age], i) => ({ p: GPLAN.data.db.byId.get(id), x, y, age, seed: 't' + i, vis: true, picked: false })); GP3D.neu = () => GP3D.sync(L, { month: %d }); GP3D.sync(L, { month: %d }); GPHOLZ.jetzt(); GP3D.sync(L, { month: %d }); })()" % (json.dumps(L), monat, monat, monat)); steps(6)
    Z = lambda: J('GPHOLZ.zustand()')
    lib.garten(pg, port, '?gg&lage=echt&modus=garten&bauphase=0'); ck('the garden stands', bis("!!(window.GG && GG.on && GPLAN.ready && window.GPHOLZ)", 150)); lib.settle_light(pg)

    if 'gestalt' in ARG:
        E("GGANSICHT.geh('fuss', { sofort: true, x: -8, y: -30 }); GAME.view(-8, -30, 1.6, 0, 0); 0"); steps(6)
        E("window.kosten = () => { const R = GAME.R; GAME.shot(); R.info.autoReset = false; R.info.reset(); GAME.shot(); const o = [R.info.render.calls, R.info.programs.filter(p => !p.pavAnkunft).length]; R.info.autoReset = true; return o; }; 0")
        vor = J('kosten()'); REIHE = [[i, -20 + 3.2 * k, -18, 15] for k, i in enumerate(ACHT)]
        setze(REIHE + [['apfel-topaz', -4, -12, 15], ['apfel-remo', 0, -12, 15]]); z = Z(); nach = J('kosten()')
        ck('eight kinds, eight shapes; three varieties of apple are one set', len(z['saetze']) == 8 and sum(q['n'] for q in z['saetze'].values()) == 10 and max(q['n'] for q in z['saetze'].values()) == 3 and z['warten'] == 0, json.dumps(z))
        ck('each has a height and a width of its own: as tall as the data say', J("""(() => { const R = {}; GP3D.group.updateMatrixWorld(true); let gut = true; for (const m of GP3D.group.children) if (/^Plan: .*Laub/.test(m.name) && m.visible) { m.geometry.computeBoundingBox(); const h = m.geometry.boundingBox.max.y;
          for (let i = 0; i < m.count; i++) { const s = Math.hypot(...m.instanceMatrix.array.slice(i * 16 + 4, i * 16 + 7)) * h; if (!(s > 0.8 && s < 14)) gut = false; } } return gut; })()"""))
        ck('no shader program more, and few draw calls', nach[1] <= vor[1] and nach[0] - vor[0] <= 40, json.dumps([vor, nach]))
        lib.shot(pg, OUT, 'acht')
        nah = [sum(q['stufen'][k] for q in z['saetze'].values()) for k in range(3)]
        E("GAME.view(-8, -95, 6, 0, -3); 0"); steps(12); w = Z(); fern = [sum(q['stufen'][k] for q in w['saetze'].values()) for k in range(3)]
        ck('near by they are whole, further off lighter, and all of them stay', nah[0] >= 5 and sum(nah) == 10 and fern[0] == 0 and sum(fern) == 10, json.dumps([nah, fern]))

    if 'jahr' in ARG:
        E("GGANSICHT.geh('fuss', { sofort: true, x: -8, y: -26 }); GAME.view(-8, -26, 1.6, 0, 4); 0"); steps(4)
        setze([['apfel-rebella', -11, -16, 0], ['apfel-rebella', -6, -16, 15]]); z = Z()
        ck('the young apple tree is a whip, the grown one has its crown', sorted(k.split('|')[0] for k in z['saetze']) == ['apfel', 'jung'], json.dumps(z['saetze']))
        lib.shot(pg, OUT, 'jung')
        setze([['apfel-rebella', -12, -16, 15], ['rotbuche', -5, -14, 15], ['eibe', 0, -16, 15]], 1); bis("GP3D.group.children.some(m => / reisig /.test(m.name) && m.visible)", 30); z = Z()
        kahl = {k.split('|')[0]: q['kahl'] for k, q in z['saetze'].items()}
        ck('in January the apple and the beech are bare twigs, the yew is green', kahl == {'apfel': 1, 'dom': 1, 'eibe': 0} and J("GP3D.group.children.filter(m => / reisig /.test(m.name) && m.visible).length") == 2, json.dumps(z['saetze'])); lib.shot(pg, OUT, 'januar')
        setze([['apfel-rebella', -12, -16, 15], ['flieder', -7, -17, 15], ['birne-williams', -1, -15, 15]], 5); bis("GP3D.group.children.some(m => / bluete /.test(m.name) && m.visible)", 30); z = Z()
        voll = {k.split('|')[0]: q['bluete'] for k, q in z['saetze'].items()}
        ck('in May the apple tree is all blossom, the pear is over it, the lilac has its panicles', voll == {'apfel': 1, 'flieder': 0, 'birne': 0} and J("GP3D.stats.dots") >= 60, json.dumps([z['saetze'], J('GP3D.stats')])); lib.shot(pg, OUT, 'mai')
        # what blooms is to be seen: every bunch of the lilac hangs outside its leaves, none lies on the ground
        r = J("""(() => { const m = GP3D.group.children.find(q => q.name === 'gplan: Blüten'), A = m.instanceMatrix.array, L = []; for (let i = 0; i < m.count; i++) if (Math.hypot(A[i * 16 + 12] + 7, A[i * 16 + 14] - 17) < 3) L.push(A[i * 16 + 13] - KERN.ground(-7, -17)); return [L.length, Math.min(...L), Math.max(...L)]; })()""")
        ck('its panicles hang in the crown, none on the ground', r[0] >= 40 and r[1] > 0.6 and r[2] < 4.6, json.dumps(r))

    if 'griff' in ARG:
        E("localStorage.removeItem('pav-gplan-v1'); 0"); lib.garten(pg, port, '?gg&lage=echt&modus=garten&bauphase=0'); bis("!!(window.GG && GG.on && GPLAN.ready)", 150); E("GGANSICHT.geh('vogel', { sofort: true, ganz: true }); 0"); steps(10)
        for i, (x, y) in {'zierkirsche': (-12, -20), 'johannisbeere-rot': (-8, -20), 'apfel-topaz': (-4, -20)}.items(): E(f"GPLAN.add('{i}', {x}, {y}); 0")
        da = bis("GPHOLZ.zustand().warten === 0 && Object.keys(GPHOLZ.zustand().saetze).length >= 2", 30); z = Z()
        ck('planted: they stand there a moment later, by themselves', da and sum(q['n'] for q in z['saetze'].values()) == 3, json.dumps(z)); steps(4)
        ck('the preview in the hand has the shape of its kind', J("(() => { const a = GP3D.gestalt(GPLAN.data.db.byId.get('flieder'), 4), b = GP3D.gestalt(GPLAN.data.db.byId.get('hasel'), 4); return !!a.K && !!b.K && a.K !== b.K && GP3D.gestalt(GPLAN.data.db.byId.get('thymian'), 0.2) === null; })()"))
        ck('the bees can ask for the blossom of what is planned', J("!!(window.GP3D && GP3D.group && GP3D.group.visible)"))
        vor = J("GPLAN.state.items.map(i => i.p || i.id)"); lib.garten(pg, port, '?gg&lage=echt&modus=garten&bauphase=0'); bis("!!(window.GG && GG.on && GPLAN.ready) && GPHOLZ.zustand().warten === 0 && Object.keys(GPHOLZ.zustand().saetze).length >= 2", 150); z = Z()
        ck('after a reload all of them are there again', J("GPLAN.state.items.map(i => i.p || i.id)") == vor and sum(q['n'] for q in z['saetze'].values()) == 3, json.dumps([vor, z]))
        E("localStorage.removeItem('pav-gplan-v1'); 0")
    ck.errors(errs)
ck.done()
