# the ground of a property is shaped (viz3/src/grund/formen): a level area, a hollow and a mound change the ground itself, everything on it goes along, a step back brings
# the land back, each draft has its own.
#   bash viz3/planer/bauen.sh viz3/dist/planer && python3 viz3/test/run.py --serve planer_formen        one garden only: planer_formen:hang
import sys, os, json, time, re, traceback
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
from playwright.sync_api import Page
port = sys.argv[1]
nur = sys.argv[2:] or ['hang', 'plan', 'l-form']
OUT = lib.out('planer_formen'); ck = lib.Checks('planer_formen'); errs = []
j = lambda v: json.dumps(v, ensure_ascii=False)
# the log cannot be fetched from everywhere: what stopped the test, and on GitHub which steps took longer than three seconds, stand in a note on the run
lang = []; steal = lambda: [int(v) for v in open('/proc/stat').readline().split()[1:9]]; st0 = steal()
def uhr(name):
    alt = getattr(Page, name)
    def neu(self, *a, **k):
        t = time.time()
        try: return alt(self, *a, **k)
        finally:
            d = time.time() - t; z = [f.lineno for f in traceback.extract_stack() if f.filename == os.path.abspath(__file__) and f.name != 'neu']
            if d > 3: lang.append(f'{z[-1] if z else 0} {name} {d:.0f}')
    setattr(Page, name, neu)
def notiz():
    d = [b - a for a, b in zip(st0, steal())]; m = [l.split(':')[1].strip() for l in open('/proc/cpuinfo') if l.startswith('model name')]
    text = f"{len(m)} x {m[0] if m else '?'}, taken by others {round(100 * d[7] / max(1, sum(d)))} %, idle {round(100 * d[3] / max(1, sum(d)))} %; line, step, seconds: " + ', '.join(lang); print('note', text, flush=True)
    if os.environ.get('GITHUB_ACTIONS'):
        with open(f'/proc/{os.getppid()}/fd/1', 'w') as f: f.write('::notice title=planer_formen::' + text[:3500] + '\n')
def stopp(art, e, tb): print('FAIL stopped:', ' '.join(str(e).split())[:200] or art.__name__, flush=True); notiz(); sys.__excepthook__(art, e, tb)
sys.excepthook = stopp
for n in ('evaluate', 'screenshot', 'reload', 'goto', 'wait_for_function', 'dispatch_event'): uhr(n)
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
def auf(b, name):
    ctx = b.new_context(viewport={'width': 1280, 'height': 631}); pg = ctx.new_page(); errs.clear(); pg.set_default_timeout(150000)
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e))); pg.on('console', lambda m: errs.append('CONSOLE ' + m.text[:300]) if m.type == 'error' else None)
    t0 = time.time(); pg.goto(f'http://localhost:{port}/planer/garten.html?beispiel={name}&gg', wait_until='load')
    pg.wait_for_function('window.PAV_LOADED', timeout=120000)
    pg.wait_for_function("document.body.dataset.gg === '1' && window.GBAU && GBAU.on", timeout=30000); pg.evaluate(HILFE)
    print(name, 'loaded in', round(time.time() - t0, 1), 's'); return ctx, pg
def bild(pg, name, x, y):
    pg.evaluate(f"(() => {{ GBAU.select(null); GBAU.view('3d'); GG.ansicht('vogel', {{ x: {x}, y: {y}, sofort: true }}); }})()"); pg.wait_for_timeout(1500)
    lang.append(name + ' ' + str(pg.evaluate("new Promise(r => { const t = performance.now(); let n = 0; const f = () => ++n > 4 ? r(Math.round((performance.now() - t) / 4)) : requestAnimationFrame(f); requestAnimationFrame(f); })")) + ' ms a frame')
    lib.page_shot(pg, OUT, name, timeout=150000)  # (GitHub sometimes holds a picture back: no reason to stop)
with lib.browser() as b:
    if 'hang' in nur:
        ctx, pg = auf(b, 'hang')
        vor = pg.evaluate("({ z: [PF.z(5, -10.5), PF.z(5, -7.3), PF.z(5, -13.7), PF.z(5, 0)], baum: PF.baum(1), netz: PF.netz(), haus: PF.z(2, 14) })")
        # a bench first, then the ground under it is made level
        bank = pg.evaluate("GBAU.add('gartenbank', 5, -13, { az: 0, o: {} })"); b0 = pg.evaluate(f'[PF.ding({bank}), PF.z(5, -13)]')
        t = time.time(); eben = pg.evaluate(f"GBAU.add('boden-eben', 5, -10.5, {{ az: 0, o: {{ f: {RECHT(12, 7)} }} }})"); ms = round((time.time() - t) * 1000)
        jetzt = pg.evaluate("({ z: [PF.z(5, -10.5), PF.z(5, -7.3), PF.z(5, -13.7), PF.z(5, 0)], baum: PF.baum(1), netz: PF.netz(), haus: PF.z(2, 14) })")
        ck('the slope is level now, 12 × 7 m of it', max(jetzt['z'][:3]) - min(jetzt['z'][:3]) < 0.01 and max(vor['z'][:3]) - min(vor['z'][:3]) > 0.8, j([vor['z'], jetzt['z']]))
        ck('beside it nothing changed', jetzt['z'][3] == vor['z'][3] and jetzt['haus'] == vor['haus'])
        ck('the drawn ground has a finer piece in its place', len(vor['netz']) == 2 and len(jetzt['netz']) == 3 and jetzt['netz'][0][2] < vor['netz'][0][2], j([vor['netz'], jetzt['netz']]))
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
        ck('„Vorher“ shows the land as it is', v == [0, vor['baum'][2], 2] and pg.evaluate('PF.hub(5, -13.7)') > 0.1, j(v))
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
        ctx, pg = auf(b, 'hang'); pg.evaluate("GG.ansicht('plan')"); pg.wait_for_timeout(1200)
        PLAN = "(() => { const g = document.querySelector('.gp-hoehen'), t = g ? [...g.querySelectorAll('text')].map(q => q.textContent) : []; return { linien: g ? g.querySelectorAll('path').length : 0, t, d: g ? g.innerHTML.length : 0, buch: [...document.querySelectorAll('.gp-schnittlinie text')].map(q => q.textContent) }; })()"
        p0 = pg.evaluate(PLAN)
        ck('the plan of a slope shows contour lines with their heights', p0['linien'] >= 2 and len(p0['t']) >= 3 and all(re.fullmatch(r'-?[0-9.]+(,[0-9]+)?', t) for t in p0['t']) and p0['buch'] == [], j(p0))
        pg.evaluate("FORMENPLAN.zeige(false)"); ohne = pg.evaluate(PLAN); pg.evaluate("FORMENPLAN.zeige(true)")
        ck('they can be switched off and on', ohne['linien'] == 0 and pg.evaluate(PLAN)['linien'] == p0['linien'], j(ohne))
        fl = pg.evaluate(f"GBAU.add('boden-eben', 5, -13, {{ az: 90, o: {{ f: {RECHT(12, 7)}, rand: 'mauer-unten', stufe: 'oben' }} }})"); pg.evaluate(f'GBAU.select({fl})'); pg.wait_for_timeout(600)
        innen = pg.evaluate("FORMENPLAN.linien().flatMap(l => l.P).filter(([x, y]) => Math.abs(x - 5) < 5 && Math.abs(y + 13) < 2.6).length"); p1 = pg.evaluate(PLAN)
        ck('on the level area there is no line any more, the others bend round it', innen == 0 and p1['d'] != p0['d'] and p1['buch'] == ['A', 'B'], j([innen, p1]))
        E = pg.evaluate("""(() => { const s = document.querySelector('#ggeig .gp-erd'), P = document.querySelector('#ggeig'), r = s && s.getBoundingClientRect(); if (!s) return null;
          return { text: s.innerText, bild: [...s.querySelectorAll('svg.gp-schnitt path')].map(p => p.getAttribute('class')), links: [...s.querySelectorAll('a')].map(a => [a.href, a.target, a.rel]), oben: r.top, breit: P.scrollWidth - P.clientWidth, laut: s.scrollWidth - s.clientWidth }; })()""")
        ck('its properties show the cut through the slope, what is dug and filled, how high the wall gets', E and set(E['bild']) >= {'erde', 'auf', 'vor', 'nach'} and re.search(r'm³', E['text']) and re.search(r'Mauer.*m hoch', E['text']) and E['oben'] < 631 and E['breit'] <= 0 and E['laut'] <= 0, j(E))
        ck('a wall over 1 m: a hint with its source', E and any('bauministerkonferenz.de' in l[0] and l[1] == '_blank' and 'noopener' in l[2] for l in E['links']), j(E and E['links']))
        lib.page_shot(pg, OUT, 'plan')
        mu = pg.evaluate(f"GBAU.add('boden-mulde', -3, -18, {{ az: 0, o: {{ f: {RECHT(5, 3)}, h: 0.4 }} }})"); pg.evaluate(f'GBAU.select({mu})'); pg.wait_for_timeout(500); w = pg.evaluate("document.querySelector('#ggeig .gp-erd')?.innerText || ''")
        ck('a hollow says how much water it holds and what roof that is', re.search(r'Liter', w) and re.search(r'm² Dach', w), w)
        kosten = pg.evaluate("(document.querySelector('#ggeig')?.innerText.match(/([\\d.]+) € gekauft/) || [0, '0'])[1]"); ck('soil that is carted away costs something', int(kosten.replace('.', '')) > 50, kosten)
        pg.evaluate("GBAU.select(null); GBAU.clear()"); pg.wait_for_timeout(300); ck('all gone: the lines of the land again', pg.evaluate(PLAN)['d'] == p0['d'])
        # a hut on the slope: one click makes its place level, it goes along with the hut and back
        hu = pg.evaluate("GBAU.add('laube', 7, -15, { az: 180, o: {} })"); pg.evaluate(f'GBAU.select({hu})'); pg.wait_for_timeout(500)
        ST = f"(() => {{ const p = GBAU.state.items.find(q => q.typ === 'boden-eben'), h = GBAU.state.items.find(q => q.id === {hu}), F = GB3D.LIVE.get({hu}).B.foot; return {{ knopf: document.querySelector('#ggeig [data-platz]') ? document.querySelector('#ggeig .gp-platz').innerText : '', platz: p ? [p.x, p.y, p.az] : null, fall: +(KERN.ground(h.x + 1, h.y + 1) - KERN.ground(h.x - 1, h.y - 1)).toFixed(3), steht: +(GB3D.LIVE.get({hu}).group.position.y - KERN.ground(h.x, h.y)).toFixed(3), sel: GBAU.ui.sel }}; }})()"
        s0 = pg.evaluate(ST); ck('a hut on a slope says how much the ground falls there', re.search(r'fällt hier um \d+ cm', s0['knopf']) and s0['platz'] is None and abs(s0['fall']) > 0.12, j(s0))
        pg.dispatch_event('#ggeig [data-platz]', 'click'); pg.wait_for_timeout(700); s1 = pg.evaluate(ST)
        ck('one click: its place is level, it stands on it and stays chosen', s1['fall'] == 0 and s1['platz'] == [7, -15, 180] and abs(s1['steht']) < 0.01 and s1['sel'] == hu and s1['knopf'] == '', j(s1))
        pg.evaluate(f"GBAU.setze({hu}, {{ x: 9, y: -14 }})"); s2 = pg.evaluate(ST); ck('moved, its place goes along', s2['fall'] == 0 and s2['platz'] == [9, -14, 180] and pg.evaluate("Math.abs(KERN.ground(5.6, -15) - FORMEN.grund(5.6, -15)) < 0.01"), j(s2))
        pg.evaluate("GBAU.undo()"); s3 = pg.evaluate(ST); ck('a step back brings both back', s3['fall'] == 0 and s3['platz'] == [7, -15, 180], j(s3))
        tz = pg.evaluate("(() => { const t = GBAU.add('teich-frei', -9, -17, { az: 180, o: {} }), p = FORMENPLAN.platz(t); if (!p) return null; FORMENPLAN.eben(t); const H = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => FORMEN.hoehe(-9 + a * 1.9, -17 + b * 1.6)); return [p.fall, Math.max(...H) - Math.min(...H)]; })()"); ck('a pond on the slope gets a level rim', tz and tz[0] > 0.3 and tz[1] < 0.005, j(tz)); bild(pg, 'teich', -9, -17)
        te = pg.evaluate(f"GBAU.add('boden-eben', -5, -14, {{ az: 90, o: {{ f: {RECHT(5, 4)}, rand: 'mauer', belag: 'platten' }} }})"); B = pg.evaluate(f"(() => {{ const L = GB3D.LIVE.get({te}); return [L.B.facts.name, L.tris, L.B.facts.terrasse, KERN.ground(-5, -14) - KERN.ground(-4, -13)]; }})()")
        ck('a terrace in the slope is one thing: paved, walled, level', B[0].startswith('Terrasse') and B[1] > 4000 and B[2] and B[3] == 0, j(B)); bild(pg, 'terrasse', -5, -14)
        pg.evaluate("GG.ansicht('vogel')"); pg.wait_for_timeout(900); ck('no lines from the bird\'s eye', pg.evaluate(PLAN)['linien'] == 0)
        karte = pg.evaluate("['boden-eben', 'boden-eben-mauer', 'boden-mulde-eben'].map(i => GBBILD.url('bau', i).slice(0, 18)).concat(GBBILD.url('bau', 'sauna'))")
        ck('the cards have their drawings, the others their pictures', all(k == 'data:image/svg+xml' for k in karte[:3]) and karte[3].endswith('bau-sauna.jpg'), j(karte))
        ck('the guard had nothing to stop', pg.evaluate('GP_WACHE.verstoesse.length') == 0); ck.errors(errs, ['404']); ctx.close()
    if 'l-form' in nur:
        ctx, pg = auf(b, 'l-form')
        mess = "({ zaun: PF.linie('zaun1', 7, 1.2, 1.1), hecke: PF.linie('hecke1', -5, -13.9, 1.1), strauch: PF.strauch(0), hub: [PF.hub(7, 1.2), PF.hub(-5, -13.9), PF.hub(-15.6, 2.4)] })"
        vor = pg.evaluate(mess); t = time.time()
        for x, y, w, d in ((7, 1.2, 6, 4), (-5, -13.9, 6, 4), (-15.6, 2.4, 4, 4)): pg.evaluate(f"GBAU.add('boden-eben', {x}, {y}, {{ az: 0, o: {{ f: {RECHT(w, d)}, stufe: 'oben', h: 0.4 }} }})")
        ms = round((time.time() - t) / 3 * 1000); jetzt = pg.evaluate(mess); bild(pg, 'l-form', 3, 0)
        for i, (k, was) in enumerate((('zaun', 'the fence'), ('hecke', 'the hedge'), ('strauch', 'the lilac'))):
            d = [round(b_ - a, 3) if a is not None else None for a, b_ in zip(vor[k], jetzt[k])]; h = jetzt['hub'][i]
            ck(f'{was} goes up with the ground, and what one bumps into', h > 0.3 and all(q is not None and abs(q - h) < 0.12 for q in d), j([h, d, vor[k], jetzt[k]]))
        ck('… at once', ms < 1500, f'{ms} ms each')
        for _ in range(3): pg.evaluate('GBAU.undo()')
        z = pg.evaluate(mess); ck('three steps back everything stands as before', z == vor, j([z, vor]))
        ck('the guard had nothing to stop', pg.evaluate('GP_WACHE.verstoesse.length') == 0); ck.errors(errs, ['404']); ctx.close()
notiz(); ck.done()
