# the ground of a property is shaped (viz3/src/grund/formen): a level area, a hollow and a mound change the ground itself, everything on it goes along, a step back brings
# the land back, each draft has its own.
#   bash viz3/planer/bauen.sh viz3/dist/planer && python3 viz3/test/run.py --serve planer_formen        one garden only: planer_formen:hang
import sys, os, json, time, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
nur = lib.parts(['hang', 'plan', 'stufen', 'l-form', 'regal'])
OUT = lib.out('planer_formen'); ck = lib.Checks('planer_formen'); errs = []
j = lambda v: json.dumps(v, ensure_ascii=False)
# what stopped the test stands in the note on the run, too: its log cannot be fetched from everywhere
def stopp(art, e, tb): print('FAIL stopped:', ' '.join(str(e).split())[:200] or art.__name__, flush=True); sys.__excepthook__(art, e, tb)
sys.excepthook = stopp
RECHT = lambda b, t: f"{{ p: [[{-b / 2}, {-t / 2}, 1], [{b / 2}, {-t / 2}, 1], [{b / 2}, {t / 2}, 1], [{-b / 2}, {t / 2}, 1]], zu: true }}"
# what every place asks for: the ground now, how much it was raised, how high a tree's first piece stands over its own ground
HILFE = """window.PF = {
  z: (x, y) => +KERN.ground(x, y).toFixed(3), hub: (x, y) => +(KERN.ground(x, y) - FORMEN.grund(x, y)).toFixed(3),
  baum(i) { const R = BAUMREG.get(i), [im, k] = R.inst[0], m = im.instanceMatrix.array, c = GAME.COL[R.col]; return [m[k * 16 + 12], -m[k * 16 + 14], m[k * 16 + 13], c[4]].map(v => +v.toFixed(3)); },
  // the lowest corner of a fence or a hedge near a place, and the lowest of what one bumps into there
  linie(id, x, y, r) { let u = 1e9; LINIEN.dinge.get(id).traverse(o => { if (!o.isMesh) return; o.updateWorldMatrix(true, false); const p = o.geometry.attributes.position, m = o.matrixWorld.elements;
    for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), c = p.getZ(i), X = m[0] * a + m[4] * b + m[8] * c + m[12], Y = -(m[2] * a + m[6] * b + m[10] * c + m[14]);
      if (Math.hypot(X - x, Y - y) < r) u = Math.min(u, m[1] * a + m[5] * b + m[9] * c + m[13]); } });
    const c = GAME.COL.filter(c => /fence|hecke|mauer/.test(c[6]) && c[9] && c[5] > c[4] && Math.hypot(c[9].cx - x, c[9].cy - y) < 1.6).map(c => c[4]); return [+u.toFixed(3), c.length ? +Math.min(...c).toFixed(3) : null]; },
  strauch(i) { const s = STRAUCHREG[i], [im, k] = s.inst[0], m = im.instanceMatrix.array; return [+m[k * 16 + 13].toFixed(3), +GAME.COL[s.col][4].toFixed(3)]; },
  ding(id) { const L = GB3D.LIVE.get(id); return L ? +L.group.position.y.toFixed(3) : null; },
  netz() { const f = []; let S = HAEUSER.dinge.values().next().value; while (S.parent) S = S.parent; S.traverse(o => o.isMesh && /^gelaende/.test(o.name) && f.push([o.name, o.visible, o.geometry.index.count / 3])); return f; },
}"""
# (birds ask for a new picture all the time: without a graphics card, in the browser GitHub has, they pile up, and a picture or a reload waited a minute behind them)
def auf(b, name):
    ctx = b.new_context(viewport={'width': 1280, 'height': 631}); pg = ctx.new_page(); errs.clear(); pg.set_default_timeout(120000)
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e))); pg.on('console', lambda m: errs.append('CONSOLE ' + m.text[:300]) if m.type == 'error' else None)
    t0 = time.time(); pg.goto(f'http://localhost:{port}/planer/garten.html?beispiel={name}&gg&novoegel', wait_until='load')
    pg.wait_for_function('window.PAV_LOADED', timeout=120000)
    pg.wait_for_function("document.body.dataset.gg === '1' && window.GBAU && GBAU.on", timeout=30000); pg.evaluate(HILFE)
    print(name, 'loaded in', round(time.time() - t0, 1), 's'); return ctx, pg
# waits until something is there – the check after it says whether it is right
def da(pg, was):
    try: pg.wait_for_function(was, timeout=60000)
    except Exception: print('note not there after a minute:', was[:140], flush=True)
def bild(pg, name, x, y):
    pg.evaluate(f"(() => {{ GBAU.select(null); GBAU.view('3d'); GG.ansicht('vogel', {{ x: {x}, y: {y}, sofort: true }}); }})()"); pg.wait_for_timeout(1500)
    lib.page_shot(pg, OUT, name)  # (GitHub sometimes holds a picture back: no reason to stop)
with lib.browser() as b:
    if 'hang' in nur:
        ctx, pg = auf(b, 'hang')
        vor = pg.evaluate("({ z: [PF.z(5, -10.5), PF.z(5, -7.3), PF.z(5, -13.7), PF.z(5, 0)], baum: PF.baum(1), netz: PF.netz(), haus: PF.z(2, 14) })")
        # a bench first, then the ground under it is made level
        bank = pg.evaluate("GBAU.add('gartenbank', 5, -13, { az: 0, o: {} })"); b0 = pg.evaluate(f'[PF.ding({bank}), PF.z(5, -13)]')
        eben, ms = pg.evaluate(f"(t => [GBAU.add('boden-eben', 5, -10.5, {{ az: 0, o: {{ f: {RECHT(12, 7)} }} }}), Math.round(performance.now() - t)])(performance.now())")
        jetzt = pg.evaluate("({ z: [PF.z(5, -10.5), PF.z(5, -7.3), PF.z(5, -13.7), PF.z(5, 0)], baum: PF.baum(1), netz: PF.netz(), haus: PF.z(2, 14) })")
        ck('the slope is level now, 12 × 7 m of it', max(jetzt['z'][:3]) - min(jetzt['z'][:3]) < 0.01 and max(vor['z'][:3]) - min(vor['z'][:3]) > 0.8, j([vor['z'], jetzt['z']]))
        ck('beside it nothing changed', jetzt['z'][3] == vor['z'][3] and jetzt['haus'] == vor['haus'])
        ck('the drawn ground has a finer piece in its place', len(vor['netz']) >= 1 and len(jetzt['netz']) == len(vor['netz']) + 1 and jetzt['netz'][-1][0] == 'gelaende-form' and jetzt['netz'][0][2] < vor['netz'][0][2], j([vor['netz'], jetzt['netz']]))
        ck('it is there at once', ms < 1200, f'{ms} ms')
        hub = pg.evaluate('PF.hub(7.5, -13)'); d = [round(jetzt['baum'][i] - vor['baum'][i], 3) for i in range(4)]
        ck('the tree on it went along, and what one bumps into', hub > 0.1 and d[:2] == [0, 0] and abs(d[2] - hub) < 0.01 and abs(d[3] - hub) < 0.01, j([hub, d]))
        b1 = pg.evaluate(f'[PF.ding({bank}), PF.z(5, -13)]')
        ck('the bench planned there stands on the new ground', abs(b0[0] - b0[1]) < 0.01 and abs(b1[0] - b1[1]) < 0.01 and b1[0] - b0[0] > 0.1, j([b0, b1]))
        erd = pg.evaluate(f"GBAU.state.items.find(q => q.id === {eben}).o.erd")
        ck('it says how much earth that is: as much taken away as put on', 15 < erd['ab'] < 60 and abs(erd['ab'] - erd['auf']) < 0.03 * erd['ab'], j({k: v for k, v in erd.items() if k != 'mauer'}))
        bild(pg, 'hang-eben', 5, -10.5)
        fuss = pg.evaluate("(P => { GAME.go('garten'); P.x = 5; P.y = -18; P.feet = KERN.ground(5, -18); P.yaw = 0; GAME.sim(1, 0, 0, 6); return [P.y, P.feet, KERN.ground(P.x, P.y)]; })(GAME.P)")
        ck('one walks up the bank onto it', fuss[0] > -15 and abs(fuss[1] - fuss[2]) < 0.05 and abs(fuss[1] - jetzt['z'][0]) < 0.05, j(fuss)); pg.evaluate("GBAU.view('3d')")
        # „Vorher“ and back
        pg.evaluate("GB3D.sichtbar(false)"); v = pg.evaluate("[PF.hub(5, -13.7), PF.baum(1)[2], PF.netz().filter(q => q[1]).length]"); pg.evaluate("GB3D.sichtbar(true)")
        ck('„Vorher“ shows the land as it is', v == [0, vor['baum'][2], len(vor['netz'])] and pg.evaluate('PF.hub(5, -13.7)') > 0.1, j(v))
        # a step back and forth
        pg.evaluate('GBAU.undo()'); z = pg.evaluate("[PF.hub(5, -13.7), PF.baum(1)[2]]"); bz = pg.evaluate(f'[PF.ding({bank}), PF.z(5, -13)]')
        ck('a step back: the slope, the tree and the bench as they were', z == [0, vor['baum'][2]] and bz == b0, j([z, bz]))
        pg.evaluate('GBAU.redo()'); ck('… and forth', pg.evaluate('PF.z(5, -13.7)') == jetzt['z'][2])
        # each draft its own ground
        pg.evaluate("GBAU.draft('B')"); zb = pg.evaluate("[PF.hub(5, -13.7), GBAU.state.items.length]")
        pg.evaluate("GBAU.add('huegel-frei', -5, -16, { az: 0, o: { h: 0.8 } })"); hb = pg.evaluate("[PF.hub(-5, -16), PF.hub(5, -13.7)]")
        pg.evaluate("GBAU.draft('A')"); za = pg.evaluate("[PF.hub(-5, -16), PF.hub(5, -13.7)]")
        ck('each draft has its own ground', zb == [0, 0] and hb[0] > 0.6 and hb[1] == 0 and za[0] == 0 and za[1] > 0.1, j([zb, hb, za]))
        # a mound is ground: what is set on it stands on it; a hollow is dug, and says what water it holds
        pg.evaluate("GBAU.draft('B')"); auf_ = pg.evaluate("GBAU.add('gartenbank', -5, -16, { az: 0, o: {} })"); q = pg.evaluate(f"[PF.ding({auf_}), PF.z(-5, -16)]")
        ck('a bench on the mound stands on it', abs(q[0] - q[1]) < 0.01 and hb[0] > 0.6, j(q))
        m = pg.evaluate(f"GBAU.add('boden-mulde', 3, -18, {{ az: 0, o: {{ f: {RECHT(5, 3)}, h: 0.4 }} }})"); e = pg.evaluate(f"[PF.hub(3, -18), GBAU.state.items.find(q => q.id === {m}).o.erd.wasser]")
        ck('a hollow is dug and holds water', e[0] < -0.2 and e[1] > 0.5, j(e)); bild(pg, 'hang-mulde', 0, -17)
        # moved, everything follows; the old place is the land again
        pg.evaluate(f"GBAU.setze({m}, {{ x: 10 }})"); ck('moved: the old place is the land again', pg.evaluate("[PF.hub(3, -18), PF.hub(10, -18) < -0.2]") == [0, True], j(pg.evaluate("[PF.hub(3, -18), PF.hub(10, -18)]")))
        # retaining walls: four kinds, as high as the step, and nobody walks through one
        pg.evaluate("GBAU.draft('C')"); W = pg.evaluate(f'''() => ['trocken', 'beton', 'gabionen', 'palisaden'].map((mauer, i) => {{
          const id = GBAU.add('boden-eben', [-3, 10.5, -2, 9][i], [-7.5, -5.5, -17, -17.5][i], {{ az: 0, o: {{ f: {RECHT(6, 4)}, rand: i % 2 ? 'mauer' : 'mauer-unten', mauer }} }}),
            it = GBAU.state.items.find(q => q.id === id), M = it.o.erd.mauer; return [mauer, M.map(m => m.seite).sort().join('+'), Math.max(...M.map(m => m.hoch)), GB3D.LIVE.get(id).tris]; }})'''); print(W)
        ck('four kinds of retaining wall, as high as the step', all(0.3 < w[2] < 1.4 and w[3] > 300 for w in W) and [w[1] for w in W] == ['tal', 'berg+tal'] * 2, j(W)); bild(pg, 'hang-mauern', 2, -12)
        halt = pg.evaluate("(P => { GAME.go('garten'); P.x = -3; P.y = -14; P.feet = KERN.ground(-3, -14); P.yaw = 0; GAME.sim(1, 0, 0, 9); return P.y; })(GAME.P)"); pg.evaluate("GBAU.view('3d')")
        ck('nobody walks through the wall', -11.4 < halt < -10.9, str(halt))  # az 0: the 6 m run north-south, so the edge is at -10.5 and the wall's face at -10.9
        # loaded again it is all there
        pg.evaluate("GBAU.draft('A')"); pg.wait_for_timeout(800); pg.reload(wait_until='load'); pg.wait_for_function('window.PAV_LOADED', timeout=120000)
        pg.wait_for_function("document.body.dataset.gg === '1' && window.GBAU && GBAU.on", timeout=30000); pg.evaluate(HILFE); w = pg.evaluate("[PF.z(5, -13.7), PF.baum(1)[2]]")
        ck('loaded again the ground is shaped, the tree stands on it', w == [jetzt['z'][2], jetzt['baum'][2]], j([w, jetzt['z'][2], jetzt['baum'][2]]))
        ck('the guard had nothing to stop', pg.evaluate('GP_WACHE.verstoesse.length') == 0); ck.errors(errs, ['404']); ctx.close()
    if 'plan' in nur:
        ctx, pg = auf(b, 'hang'); pg.evaluate("GG.ansicht('plan')"); da(pg, "document.querySelector('.gp-hoehen path')"); pg.evaluate("PF.linien = () => JSON.stringify(FORMENPLAN.linien().map(l => [l.z, l.P.length])); PF.vorher = PF.linien()")
        PLAN = "(() => { const g = document.querySelector('.gp-hoehen'), t = g ? [...g.querySelectorAll('text')].map(q => q.textContent) : []; return { linien: g ? g.querySelectorAll('path').length : 0, t, d: g ? g.innerHTML.length : 0, buch: [...document.querySelectorAll('.gp-schnittlinie text')].map(q => q.textContent) }; })()"
        p0 = pg.evaluate(PLAN)
        ck('the plan of a slope shows contour lines with their heights', p0['linien'] >= 2 and len(p0['t']) >= 3 and all(re.fullmatch(r'-?[0-9.]+(,[0-9]+)?', t) for t in p0['t']) and p0['buch'] == [], j(p0))
        pg.evaluate("FORMENPLAN.zeige(false)"); ohne = pg.evaluate(PLAN); pg.evaluate("FORMENPLAN.zeige(true)")
        ck('they can be switched off and on', ohne['linien'] == 0 and pg.evaluate(PLAN)['linien'] == p0['linien'], j(ohne))
        fl = pg.evaluate(f"GBAU.add('boden-eben', 5, -13, {{ az: 90, o: {{ f: {RECHT(12, 7)}, rand: 'mauer-unten', stufe: 'oben' }} }})"); pg.evaluate(f'GBAU.select({fl})'); da(pg, "document.querySelector('#ggeig .gp-erd svg.gp-schnitt') && document.querySelector('.gp-schnittlinie text')")
        innen = pg.evaluate("FORMENPLAN.linien().flatMap(l => l.P).filter(([x, y]) => Math.abs(x - 5) < 5 && Math.abs(y + 13) < 2.6).length"); p1 = pg.evaluate(PLAN)
        ck('on the level area there is no line any more, the others bend round it', innen == 0 and p1['d'] != p0['d'] and p1['buch'] == ['A', 'B'], j([innen, p1]))
        E = pg.evaluate("""(() => { const s = document.querySelector('#ggeig .gp-erd'), P = document.querySelector('#ggeig'), r = s && s.getBoundingClientRect(); if (!s) return null;
          return { text: s.innerText, bild: [...s.querySelectorAll('svg.gp-schnitt path')].map(p => p.getAttribute('class')), links: [...s.querySelectorAll('a')].map(a => [a.href, a.target, a.rel]), oben: r.top, breit: P.scrollWidth - P.clientWidth, laut: s.scrollWidth - s.clientWidth }; })()""")
        ck('its properties show the cut through the slope, what is dug and filled, how high the wall gets', E and set(E['bild']) >= {'erde', 'auf', 'vor', 'nach'} and re.search(r'm³', E['text']) and re.search(r'Mauer.*m hoch', E['text']) and E['oben'] < 631 and E['breit'] <= 0 and E['laut'] <= 0, j(E))
        ck('a wall over 1 m: a hint with its source', E and any('bauministerkonferenz.de' in l[0] and l[1] == '_blank' and 'noopener' in l[2] for l in E['links']), j(E and E['links']))
        lib.page_shot(pg, OUT, 'plan')
        mu = pg.evaluate(f"GBAU.add('boden-mulde', -3, -18, {{ az: 0, o: {{ f: {RECHT(5, 3)}, h: 0.4 }} }})"); pg.evaluate(f'GBAU.select({mu})'); da(pg, "/Liter/.test((document.querySelector('#ggeig .gp-erd') || {}).innerText)"); w = pg.evaluate("document.querySelector('#ggeig .gp-erd')?.innerText || ''")
        ck('a hollow says how much water it holds and what roof that is', re.search(r'Liter', w) and re.search(r'm² Dach', w), w)
        kosten = pg.evaluate("(document.querySelector('#ggeig')?.innerText.match(/([\\d.]+) € gekauft/) || [0, '0'])[1]"); ck('soil that is carted away costs something', int(kosten.replace('.', '')) > 50, kosten)
        pg.evaluate("GBAU.select(null); GBAU.clear()"); da(pg, "PF.linien() === PF.vorher"); ck('all gone: the lines of the land again', pg.evaluate("PF.linien() === PF.vorher && PF.vorher.length > 20") and pg.evaluate(PLAN)['linien'] > 0)
        # a hut on the slope: one click makes its place level, it goes along with the hut and back
        hu = pg.evaluate("GBAU.add('laube', 7, -15, { az: 180, o: {} })"); pg.evaluate(f'GBAU.select({hu})'); da(pg, "document.querySelector('#ggeig [data-platz]')")
        ST = f"(() => {{ const p = GBAU.state.items.find(q => q.typ === 'boden-eben'), h = GBAU.state.items.find(q => q.id === {hu}), F = GB3D.LIVE.get({hu}).B.foot; return {{ knopf: document.querySelector('#ggeig [data-platz]') ? document.querySelector('#ggeig .gp-platz').innerText : '', platz: p ? [p.x, p.y, p.az] : null, fall: +(KERN.ground(h.x + 1, h.y + 1) - KERN.ground(h.x - 1, h.y - 1)).toFixed(3), steht: +(GB3D.LIVE.get({hu}).group.position.y - KERN.ground(h.x, h.y)).toFixed(3), sel: GBAU.ui.sel }}; }})()"
        try: pg.wait_for_function("document.querySelector('#ggeig [data-platz]')", timeout=30000) # (a slow computer is still drawing the hut)
        except Exception: pass
        s0 = pg.evaluate(ST); ck('a hut on a slope says how much the ground falls there', re.search(r'fällt hier um \d+ cm', s0['knopf']) and s0['platz'] is None and abs(s0['fall']) > 0.12, j(s0))
        pg.dispatch_event('#ggeig [data-platz]', 'click'); da(pg, "!document.querySelector('#ggeig [data-platz]')"); s1 = pg.evaluate(ST)
        ck('one click: its place is level, it stands on it and stays chosen', s1['fall'] == 0 and s1['platz'] == [7, -15, 180] and abs(s1['steht']) < 0.01 and s1['sel'] == hu and s1['knopf'] == '', j(s1))
        pg.evaluate(f"GBAU.setze({hu}, {{ x: 9, y: -14 }})"); s2 = pg.evaluate(ST); ck('moved, its place goes along', s2['fall'] == 0 and s2['platz'] == [9, -14, 180] and pg.evaluate("Math.abs(KERN.ground(5.6, -15) - FORMEN.grund(5.6, -15)) < 0.01"), j(s2))
        pg.evaluate("GBAU.undo()"); s3 = pg.evaluate(ST); ck('a step back brings both back', s3['fall'] == 0 and s3['platz'] == [7, -15, 180], j(s3))
        tz = pg.evaluate("(() => { const t = GBAU.add('teich-frei', -9, -17, { az: 180, o: {} }), p = FORMENPLAN.platz(t); if (!p) return null; FORMENPLAN.eben(t); const H = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => FORMEN.hoehe(-9 + a * 1.9, -17 + b * 1.6)); return [p.fall, Math.max(...H) - Math.min(...H)]; })()"); ck('a pond on the slope gets a level rim', tz and tz[0] > 0.3 and tz[1] < 0.005, j(tz)); bild(pg, 'teich', -9, -17)
        te = pg.evaluate(f"GBAU.add('boden-eben', -5, -14, {{ az: 90, o: {{ f: {RECHT(5, 4)}, rand: 'mauer', belag: 'platten' }} }})"); B = pg.evaluate(f"(() => {{ const L = GB3D.LIVE.get({te}); return [L.B.facts.name, L.tris, L.B.facts.terrasse, KERN.ground(-5, -14) - KERN.ground(-4, -13)]; }})()")
        ck('a terrace in the slope is one thing: paved, walled, level', B[0].startswith('Terrasse') and B[1] > 4000 and B[2] and B[3] == 0, j(B)); bild(pg, 'terrasse', -5, -14)
        # (28.12.2026: the plan looks through a camera – on the slope the outlines lay up to 65 cm beside the things, and the pointer took what lay beside it)
        pg.evaluate("GG.ansicht('plan')"); da(pg, "document.body.dataset.ggv === 'plan' && GAME.P.mode === 'top' && !GGANSICHT.fliegt && document.querySelector('.gp-hoehen path')")
        bk = pg.evaluate("(() => { const i = GBAU.add('gartenbank', -14, -22, { az: 180, o: {} }); GBAU.select(null); Object.assign(GAME.P, { tx: -12, ty: -18, th: 26 }); return i; })()"); pg.wait_for_timeout(900)
        L = pg.evaluate("""([...N]) => { const r = document.querySelector('#stage canvas').getBoundingClientRect();
          SITEPLAN.ground({ clientX: r.left, clientY: r.top }); // (asking puts the camera where the plan was set to: a slow computer has drawn no picture since)
          return N.map(id => { const l = GB3D.LIVE.get(id), it = GBAU.state.items.find(q => q.id === id), v = l.group.getWorldPosition(new THREE.Vector3()), hoch = v.y, p = SITEPLAN.pr(it.x, it.y); v.project(GAME.cam);
            const g = SITEPLAN.ground({ clientX: r.left + p[0], clientY: r.top + p[1] });
            return { hoch: +hoch.toFixed(2), bild: +Math.hypot(((v.x + 1) / 2) * r.width - p[0], ((1 - v.y) / 2) * r.height - p[1]).toFixed(2), zeiger: +Math.hypot(g[0] - it.x, g[1] - it.y).toFixed(3), ort: [r.left + p[0], r.top + p[1]] }; }); }""", [hu, bk])
        ck('in the plan outline and pointer meet the thing, however high it stands', max(abs(l['hoch']) for l in L) > 0.5 and all(l['bild'] < 1.5 and l['zeiger'] < 0.03 for l in L), j(L))
        pg.mouse.move(L[1]['ort'][0] - 3, L[1]['ort'][1]); pg.mouse.move(*L[1]['ort']); da(pg, "document.querySelector('#topsvg .gb-f.ueber')")
        U = pg.evaluate("({ id: GBAU.ui.ueber, n: document.querySelectorAll('#topsvg .gb-f.ueber').length, namen: [...document.querySelectorAll('#topsvg .gb-lb')].map(t => t.textContent), linien: document.querySelectorAll('#topsvg .gb-f').length, dinge: GBAU.state.items.length })")
        ck('what the pointer rests on shows its outline and its name, shaped ground stays quiet', U['id'] == bk and U['n'] == 1 and any('bank' in n.lower() for n in U['namen']) and U['linien'] < U['dinge'], j(U)); lib.page_shot(pg, OUT, 'plan-zeiger')
        # (… and uphill the ground slipped from under the pointer that dragged it: the camera kept its height above the level of 0, not above the slope)
        BO = "([x, y]) => SITEPLAN.ground({ clientX: x, clientY: y })"; ab = lambda p, q: round(((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2) ** .5, 3); pg.evaluate("GBAU.select(null); Object.assign(GAME.P, { tx: 0, ty: 6, th: 24 })"); pg.wait_for_timeout(600)
        a, e = [560, 480], [800, 270]; g0 = pg.evaluate(BO, a); pg.mouse.move(*a); pg.mouse.down()
        for i in range(1, 7): pg.mouse.move(a[0] + 40 * i, a[1] - 35 * i)
        pg.wait_for_timeout(400); g1 = pg.evaluate(BO, e); pg.mouse.up(); pg.wait_for_timeout(200); g1b = pg.evaluate(BO, e); pg.mouse.wheel(0, -350); pg.wait_for_timeout(600); g2 = pg.evaluate(BO, e); th = pg.evaluate('GAME.P.th')
        ck('uphill, too, the ground stays under the pointer that drags the plan, and under the wheel', ab(g0, g1) < 0.25 and ab(g1b, g2) < 0.25 and th < 20 and abs(pg.evaluate('KERN.ground(0, 6)')) > 1, j([g0, g1, g2, th, pg.evaluate('KERN.ground(0, 6)')]))
        pg.evaluate("GG.ansicht('vogel')"); da(pg, "!document.querySelector('.gp-hoehen path')"); ck('no lines from the bird\'s eye', pg.evaluate(PLAN)['linien'] == 0)
        karte = pg.evaluate("['boden-eben', 'boden-eben-mauer', 'boden-mulde-eben'].map(i => GBBILD.url('bau', i).slice(0, 18)).concat(GBBILD.url('bau', 'sauna'))")
        ck('the cards have their drawings, the others their pictures', all(k == 'data:image/svg+xml' for k in karte[:3]) and karte[3].endswith('bau-sauna.jpg'), j(karte))
        ck('the guard had nothing to stop', pg.evaluate('GP_WACHE.verstoesse.length') == 0); ck.errors(errs, ['404']); ctx.close()
    if 'stufen' in nur:
        # a way of one's own up the slope: the adviser's button puts steps into it, one walks up them; a terrace with a wall has a railing where it is deep, and none where a hedge stands
        ctx, pg = auf(b, 'hang'); WEG = "[[-7, 0], [-2, 0.6], [3, -0.5], [7, 0]]"
        SEL = lambda i, was: (pg.evaluate(f'GBAU.select({i})'), da(pg, f"document.querySelector('#ggeig {was}')"))
        TEXT = lambda: re.sub(r'\s', ' ', pg.evaluate("(document.querySelector('#ggeig .gp-erd') || {}).innerText || ''"))
        zahl = lambda muster, s: (lambda m: float(m.group(1).replace(',', '.')) if m else 0)(re.search(muster, s))
        w = pg.evaluate(f"GBAU.add('weg-frei', 5, -13, {{ az: 0, o: {{ belag: 'kies', f: {{ p: {WEG}, b: 1.2 }} }} }})"); QUER = "[-19, -16, -13, -10, -7].map(y => +KERN.ground(5, y).toFixed(3))"
        vor = pg.evaluate(QUER); SEL(w, '[data-platz=stufen]'); n = pg.evaluate(f"(s => s && s.n)(FORMENPLAN.steil({w}))"); s0 = pg.evaluate("document.querySelector('#ggeig .gp-platz').innerText")
        ck('a way up the slope says that it needs steps, and how many', n and n >= 3 and str(n) in s0, j([n, s0])); pg.dispatch_event('#ggeig [data-platz=stufen]', 'click'); da(pg, "document.querySelector('#ggeig .gp-schnitt .stufe')")
        s = pg.evaluate("(it => [it.id, it.typ, it.o.fuer && it.o.fuer.id])(GBAU.state.items.at(-1))"); e = TEXT(); dr = pg.evaluate("document.querySelectorAll('#ggeig .gp-schnitt .stufe').length")
        ck('one click: they lie in the way, the cut through the slope shows each of them', s[1:] == ['boden-stufen', w] and dr == n, j([s, dr, e[:200]])); bild(pg, 'stufen', 5, -13)
        # up on foot, in steps of a tenth of a second: never more than one step at once, and at the top the height of the slope
        G = pg.evaluate("""(() => { const it = GBAU.state.items.find(q => q.typ === 'boden-stufen'), P = GAME.P, L = GBFORM.welt(it, GBFORM.kurve(it.o.f.p, false, 0.2)), H = []; GAME.go('garten'); Object.assign(P, { x: L[0][0], y: L[0][1], feet: KERN.ground(...L[0]) });
          for (const [x, y] of L) { for (let k = 0; k < 40 && Math.hypot(x - P.x, y - P.y) > 0.12; k++) { P.yaw = (Math.atan2(x - P.x, y - P.y) * 180) / Math.PI; GAME.sim(1, 0, 0, 0.05); } H.push(P.feet); }
          return { rest: +Math.hypot(L.at(-1)[0] - P.x, L.at(-1)[1] - P.y).toFixed(2), sprung: +Math.max(...H.slice(1).map((h, i) => Math.abs(h - H[i]))).toFixed(3), hub: +(H.at(-1) - H[0]).toFixed(2), soll: +(KERN.ground(...L.at(-1)) - KERN.ground(...L[0])).toFixed(2) }; })()""")
        ck('one walks up them, one step after the other', G['rest'] < 0.3 and G['sprung'] < 0.2 and abs(abs(G['hub']) - abs(G['soll'])) < 0.05 and abs(G['soll']) > 0.8, j(G)); pg.evaluate("GBAU.view('3d')")
        pg.evaluate('GBAU.undo()'); z = pg.evaluate(QUER); ck('a step back: the slope as it was', z == vor and not pg.evaluate("GBAU.state.items.some(q => q.typ === 'boden-stufen')"), j([vor, z])); pg.evaluate('GBAU.clear()')
        # the terrace: a wall that high has a railing, both are said with a source; a hedge at the edge takes its place, gone it comes back
        te = pg.evaluate(f"GBAU.add('boden-eben', 4, -14, {{ az: 90, o: {{ f: {RECHT(9, 6)}, rand: 'mauer', mauer: 'trocken', stufe: 'oben', belag: 'platten' }} }})"); SEL(te, '.gp-erd'); LANG = r'Geländer (\d+(?:,\d+)?) m lang'; e = TEXT(); g0 = zahl(LANG, e)
        hoch = zahl(r'bis (\d+,\d+) m hoch', e); ck('a terrace with a wall over a metre has a railing', hoch > 1 and g0 > 3 and '95 cm hoch' in e, j([hoch, g0, e[-160:]]))
        M = pg.evaluate("(z => GAME.WALK.filter(w => w[4] > -40).map(w => +(w[4] - z).toFixed(2)))(KERN.ground(4, -14))"); ck('one can stand on the wall: what carries one lies at its top', len(M) > 5 and all(abs(m) < 0.12 for m in M), j(M))
        he = pg.evaluate("GBAU.add('hecke', 4, -16.5, { az: 90, o: { w: 9, h: 1.4 } })"); SEL(te, '.gp-erd')
        # (the terrace is built anew in the frame after its neighbour has moved: the panel says so then, and on a slow machine a frame takes its time)
        LANGE = lambda vergleich: (da(pg, "(m => m && +m[1].replace(',', '.') " + vergleich + ")(/Geländer (\\d+(?:,\\d+)?) m lang/.exec(((document.querySelector('#ggeig .gp-erd') || {}).innerText || '').replace(/\\s/g, ' ')))"), zahl(LANG, TEXT()))[1]
        g1 = LANGE(f'< {g0 - 4}'); pg.evaluate(f"GBAU.setze({he}, {{ x: 4, y: -4 }})"); SEL(te, '.gp-erd'); g2 = LANGE(f'> {g1 + 1}')
        ck('where a hedge stands at its edge there is none, and it comes back when the hedge goes', g1 < g0 - 4 and abs(g2 - g0) < 0.2, j([g0, g1, g2]))
        pg.evaluate(f"GBAU.setOpt({te}, 'gel', 'aus')"); SEL(te, '.gp-erd a'); e = TEXT(); L = pg.evaluate("[...document.querySelectorAll('#ggeig .gp-erd a')].map(a => a.href)")
        ck('without one it is said that the law asks for it, with the source', 'Geländer' in e and len(L) >= 1, j([e[-300:], L]))
        ck('the guard had nothing to stop', pg.evaluate('GP_WACHE.verstoesse.length') == 0); ck.errors(errs, ['404']); ctx.close()
    if 'l-form' in nur:
        ctx, pg = auf(b, 'l-form')
        mess = "({ zaun: PF.linie('zaun1', 7, 1.2, 1.1), hecke: PF.linie('hecke1', -5, -13.9, 1.1), strauch: PF.strauch(0), hub: [PF.hub(7, 1.2), PF.hub(-5, -13.9), PF.hub(-15.6, 2.4)] })"
        vor = pg.evaluate(mess); LAGEN = ((7, 1.2, 6, 4), (-5, -13.9, 6, 4), (-15.6, 2.4, 4, 4))
        ms = round(sum(pg.evaluate(f"(t => (GBAU.add('boden-eben', {x}, {y}, {{ az: 0, o: {{ f: {RECHT(w, d)}, stufe: 'oben', h: 0.4 }} }}), performance.now() - t))(performance.now())") for x, y, w, d in LAGEN) / 3); jetzt = pg.evaluate(mess); bild(pg, 'l-form', 3, 0)
        for i, (k, was) in enumerate((('zaun', 'the fence'), ('hecke', 'the hedge'), ('strauch', 'the lilac'))):
            d = [round(b_ - a, 3) if a is not None else None for a, b_ in zip(vor[k], jetzt[k])]; h = jetzt['hub'][i]
            ck(f'{was} goes up with the ground, and what one bumps into', h > 0.3 and all(q is not None and abs(q - h) < 0.12 for q in d), j([h, d, vor[k], jetzt[k]]))
        ck('… at once', ms < 1500, f'{ms} ms each')
        for _ in range(3): pg.evaluate('GBAU.undo()')
        z = pg.evaluate(mess); ck('three steps back everything stands as before', z == vor, j([z, vor]))
        ck('the guard had nothing to stop', pg.evaluate('GP_WACHE.verstoesse.length') == 0); ck.errors(errs, ['404']); ctx.close()
    if 'regal' in nur:
        # whatever there is to set: first the thing and then the ground under it, or the other way round – it stands the same way. (The page stands still meanwhile: nothing is drawn.)
        ctx, pg = auf(b, 'hang'); r = pg.evaluate("""async () => { window.FREEZE = true; await GPLAN.loadData();
          const takt = () => { for (let i = 0; i < 3; i++) GAME.step(0.05); }, erde = () => { GBAU.add('boden-eben', 5, -10.5, { az: 0, o: { f: FLAECHE } }); takt(); }, aus = [], pfl = [];
          // how low its lowest corner lies over the ground and how high it goes, within three metres of where it was set
          const mass = G => { let u = 1e9, o = -1e9; G.updateWorldMatrix(true, true); G.traverse(q => { const p = q.isMesh && q.visible && q.geometry.attributes.position; if (!p || !p.count) return; const s = Math.max(1, Math.floor(p.count / 150)), A = q.isInstancedMesh ? q.instanceMatrix.array : null;
            for (let i = 0; i < (A ? q.count : 1); i++) { const m = A ? A.subarray(i * 16, i * 16 + 16) : q.matrixWorld.elements;
              for (let k = 0; k < p.count; k += s) { const a = p.getX(k), b = p.getY(k), c = p.getZ(k), X = m[0] * a + m[4] * b + m[8] * c + m[12], Y = m[1] * a + m[5] * b + m[9] * c + m[13], Z = m[2] * a + m[6] * b + m[10] * c + m[14];
                if (Math.hypot(X - 5, -Z + 13) < 3) { u = Math.min(u, Y - KERN.ground(X, -Z)); o = Math.max(o, Y); } } } }); return [u, o]; };
          const gleich = (A, B) => A.every((v, i) => Math.abs(v - B[i]) < 0.011), rund = L => L.map(v => +v.toFixed(2));
          const T = GBKAT.TYPEN.filter(t => !t.ufer || GBUFER.da()).map(t => t.id).filter(t => !/^(boden-|huegel|teich|bach|pool|schwimm)/.test(t)); // (what takes hold of a bank is only offered where there is one)
          for (const t of T) { let i = GBAU.add(t, 5, -13, { az: 90, o: {} }); takt(); erde(); const A = mass(GB3D.LIVE.get(i).group); GBAU.undo(); GBAU.undo(); takt();
            erde(); i = GBAU.add(t, 5, -13, { az: 90, o: {} }); takt(); const B = mass(GB3D.LIVE.get(i).group); GBAU.undo(); GBAU.undo(); takt(); if (!gleich(A, B)) aus.push([t, rund(A), rund(B)]); }
          const L = GPLAN.data.db.list.map(p => p.id).filter((_, i) => i % 13 === 0), leer = GPLAN.plannedGet(), G = GPLAN.G3;
          for (const id of L) { GPLAN.add(id, 5, -13); takt(); erde(); const A = mass(G.group); GBAU.clear(); GPLAN.plannedSet(leer); takt(); erde(); GPLAN.add(id, 5, -13); takt(); const B = mass(G.group); GBAU.clear(); GPLAN.plannedSet(leer); takt(); if (!gleich(A, B)) pfl.push([id, rund(A), rund(B)]); }
          // the shade at the foot of what stands there today
          const streu = () => { let m = null; GAME.scene.traverse(q => q.name === 'gbecht:heute' && (m = q)); const p = m.geometry.attributes.position, H = []; for (let k = 0; k < p.count; k++) if (Math.hypot(p.getX(k) - 5, -p.getZ(k) + 13) < 3.5) H.push(p.getY(k) - KERN.ground(p.getX(k), -p.getZ(k))); return [H.length, +Math.min(...H).toFixed(2), +Math.max(...H).toFixed(2)]; };
          const s0 = streu(); erde(); await new Promise(r => setTimeout(r, 400)); const s1 = streu(); return { n: [T.length, L.length], aus, pfl, streu: [s0, s1] }; }""".replace('FLAECHE', RECHT(12, 7)))
        ck(f"all {r['n'][0]} things of the shelf stand the same, set before the ground is shaped or after", r['n'][0] > 150 and not r['aus'], j(r['aus'][:6]))
        ck(f"… and the plants of the plan ({r['n'][1]} of them)", r['n'][1] > 12 and not r['pfl'], j(r['pfl'][:6]))
        ck('… and the shade under the tree that stands there', r['streu'][0][0] > 5 and r['streu'][1][0] > 5 and r['streu'][1][1] > -0.05 and r['streu'][1][2] < 0.35, j(r['streu']))
        # pebbles, twigs and clover within a few steps of the eye (only with a graphics card): worked out before the ground was shaped, they are not left hanging in the air
        r = pg.evaluate("""async () => { GBAU.clear(); GAME.setQuality('mittel'); const L = [], takte = async n => { for (let i = 0; i < n; i++) { GAME.step(0.05); if (i % 10 === 9) await new Promise(r => setTimeout(r, 0)); } };
          const geh = async () => { GAME.go('garten'); Object.assign(GAME.P, { x: 5, y: -13, feet: KERN.ground(5, -13), yaw: 0 }); await takte(120); const g = NAH.mesh.geometry, A = g.attributes.nA, H = [];
            for (let i = 0; i < g.instanceCount; i++) if (Math.hypot(A.getX(i) - 5, -A.getZ(i) + 13) < 2.5) H.push(A.getY(i) - KERN.ground(A.getX(i), -A.getZ(i))); L.push([H.length, +Math.min(...H).toFixed(2), +Math.max(...H).toFixed(2)]); };
          await geh(); GBAU.view('3d'); await takte(5); GBAU.add('boden-eben', 5, -10.5, { az: 0, o: { f: FLAECHE } }); await takte(5); await geh(); return L; }""".replace('FLAECHE', RECHT(12, 7)))
        ck('… and the pebbles and twigs near the eye', all(n > 50 and -0.05 < u and o < 0.1 for n, u, o in r), j(r)); ck.errors(errs, ['404']); ctx.close()
ck.done()
