# the 3D garden of any property (viz3/planer/bauen3d.py, naht.py): each invented garden starts without an error, shows its own border, ground and things, and
# nothing of the other garden – neither in its store nor on the screen.
#   bash viz3/planer/bauen.sh viz3/dist/planer && python3 viz3/test/run.py --serve planer_3d        one garden only: planer_3d:hang
import sys, os, json, re, time, gzip
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
from planer_bild import bild as foto
port = sys.argv[1]
nur = sys.argv[2:] or ['eben', 'hang', 'l-form']
DIST = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'dist')
def wiegt(url):
    # what a file weighs on the way: GitHub's pages send text packed
    p = os.path.join(DIST, url.split(f':{port}/', 1)[-1].split('?')[0].split('#')[0])
    if not os.path.isfile(p): return 0
    return len(gzip.compress(open(p, 'rb').read(), 6)) if p.rsplit('.', 1)[-1] in ('js', 'json', 'html', 'css', 'svg') else os.path.getsize(p)
OUT = lib.out('planer_3d'); ck = lib.Checks('planer_3d'); errs = []; fehlt = []; menge = {}
with lib.browser() as b:
    for name in nur:
        ctx = b.new_context(viewport={'width': 1280, 'height': 631}); pg = ctx.new_page(); errs.clear(); fehlt.clear(); menge.clear()
        pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e))); pg.on('console', lambda m: errs.append('CONSOLE ' + m.text[:300]) if m.type == 'error' else None)
        pg.on('response', lambda r: fehlt.append(f'{r.status} {r.url}') if r.status >= 400 and 'favicon' not in r.url else None)
        def zaehle(r):
            try: menge[r.url] = r.sizes()['responseBodySize']
            except Exception: pass
        pg.on('requestfinished', zaehle)
        pg.goto(f'http://localhost:{port}/planer/leer.txt'); pg.evaluate("localStorage.setItem('pav-probe', 'Ratscher')"); fehlt.clear(); errs.clear()
        paket = json.loads(pg.request.get(f'http://localhost:{port}/planer/beispiele/{name}.json').text())
        t0 = time.time()
        pg.goto(f'http://localhost:{port}/planer/garten.html?beispiel={name}&gg', wait_until='load')
        pg.wait_for_function('window.PAV_LOADED', timeout=120000); dauer = time.time() - t0; bis = list(menge)
        pg.wait_for_function("document.body.dataset.gg === '1' && window.GBAU && GBAU.on", timeout=30000); pg.wait_for_timeout(1500)
        last = {u: wiegt(u) for u in bis}; mb = sum(last.values()) / 1e6
        print(name, 'loaded in', round(dauer, 1), 's,', round(mb, 1), 'MB in', len(bis), 'files, later', len(menge) - len(bis), 'more')
        ck(f'{name}: at most 25 MB until one stands in the garden', mb <= 25, f'{mb:.1f} MB: ' + ', '.join(f"{u.split('/', 3)[-1][:40]} {n / 1e6:.1f}" for u, n in sorted(last.items(), key=lambda q: -q[1])[:12]))
        ck(f'{name}: nothing is missing', not fehlt, json.dumps(fehlt[:6]))
        ck(f'{name}: the border of the packet is the border of the garden', pg.evaluate('JSON.stringify(SITE.garden)') == json.dumps(paket['grenze'], separators=(',', ':')) or pg.evaluate('JSON.stringify(SITE.garden)') == pg.evaluate('g => JSON.stringify(g)', paket['grenze']))
        foto(pg, OUT, name + '-plan')
        # today's ways, yards and terraces lie on the ground as what they are (grund/welt/belag.js), and from above the border is a line on it – not on foot, not in a picture one takes
        pg.wait_for_function("window.GRENZLINIE && GRENZLINIE.netz", timeout=20000)
        pg.evaluate("GBAU.view('3d')"); pg.wait_for_timeout(1200); foto(pg, OUT, name + '-3d'); linie = [pg.evaluate("GRENZLINIE.netz.visible")]
        linie.append(pg.evaluate("(() => { let da = false; const M = GRENZLINIE.netz, f = M.onBeforeRender; M.onBeforeRender = (...a) => { da = true; f(...a); }; GAME.shot(); M.onBeforeRender = f; return da; })()"))
        pg.evaluate("GAME.go('garten')"); pg.wait_for_timeout(1200); foto(pg, OUT, name + '-fuss'); linie.append(pg.evaluate("GRENZLINIE.netz.visible"))
        ck(f'{name}: the border is a line on the ground in the bird\'s-eye view only', linie == [True, False, False], str(linie))
        liegt = pg.evaluate("(() => { const { position: p, aBe: a } = BELAG.netz.geometry.attributes, L = []; for (let i = 0; i < p.count; i += 7) if (Math.floor(a.getZ(i)) !== 3) L.push(p.getY(i) - KERN.terrain(p.getX(i), -p.getZ(i))); return [BELAG.zahl.dinge, Math.min(...L), Math.max(...L)]; })()")
        ck(f'{name}: ways, yards and terraces lie on the ground (their kerbs reach into it)', liegt[0] > 0 and liegt[1] > 0 and liegt[2] < 0.08, str(liegt))
        # a lawn laid on them takes their place (grund/welt/belag_weg.js): no stone under it, the mask of the grass opened there, and with „Heute“ or taken back again all stones lie as before
        D = [d for d in paket['bestand'] if d['typ'] in ('flaeche', 'weg') and (d.get('umriss') or d.get('linie')) and d.get('art') not in ('beet', 'sand')]; d = next((q for q in D if q.get('umriss')), D[0])
        W = d.get('umriss') or d['linie'][len(d['linie']) // 2 - 1:][:2]; x, y = (round(sum(q[i] for q in W) / len(W), 2) for i in (0, 1))
        STEINE = f"(() => {{ const g = BELAG.netz.geometry, p = g.attributes.position, I = g.index; let n = 0; for (let i = 0; i < I.count; i += 3) {{ const m = f => (f(I.getX(i)) + f(I.getX(i + 1)) + f(I.getX(i + 2))) / 3; if (Math.abs(m(k => p.getX(k)) - {x}) < 0.9 && Math.abs(-m(k => p.getZ(k)) - {y}) < 0.9) n++; }} return [n, I.count / 3]; }})()"
        warte = lambda s: pg.wait_for_function(s, timeout=40000, polling=200); war = pg.evaluate(STEINE)
        pg.evaluate(f"GBAU.add('rasen-frei', {x}, {y}, {{ az: 0, o: {{ f: {{ p: [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], zu: true }} }} }})"); warte('BELAGWEG.S.m2 > 0'); weg = [pg.evaluate('BELAGWEG.S.m2'), pg.evaluate(STEINE)[0], pg.evaluate(f'BELAGWEG.drin({x}, {y})')]
        pg.evaluate('GB3D.sichtbar(false)'); warte('BELAGWEG.S.m2 === 0'); heute = pg.evaluate(STEINE); pg.evaluate('GB3D.sichtbar(true)'); warte('BELAGWEG.S.m2 > 0'); pg.evaluate('GBAU.undo()'); warte('BELAGWEG.S.m2 === 0')
        ck(f'{name}: a lawn laid on a way or a yard takes the place of its stones, and they come back', war[0] > 0 and 0.5 < weg[0] <= 4.1 and weg[1:] == [0, True] and heute == war and pg.evaluate(STEINE) == war, json.dumps([war, weg, heute, pg.evaluate('BELAGWEG.S')]))
        fuss = pg.evaluate("(P => ({ x: P.x, y: P.y, z: P.feet, soll: KERN.ground(P.x, P.y) }))(GAME.P)")
        ck(f'{name}: on foot one stands on the ground of the packet', abs(fuss['z'] - fuss['soll']) < 0.05, json.dumps(fuss))
        # what is written on the plan: this garden's own houses, nobody's name from elsewhere
        pg.evaluate("GBAU.view('plan')"); pg.wait_for_timeout(700); schild = pg.evaluate("[...document.querySelectorAll('#topsvg text')].map(e => e.textContent)"); pg.evaluate("GBAU.view('3d')")
        ck(f'{name}: the plan names the houses of this garden only', any(s in ('Haus', 'Schuppen', 'Garage') for s in schild) and not set(schild) & {'Hubert', 'Ronald', 'Pavillon', 'Platte'} and ('Garage' in schild) == ('garage' in json.dumps(paket['bestand'])), json.dumps(schild, ensure_ascii=False)[:300])
        # the houses: one group of its own for each, those round about together; nobody walks through a wall
        soll = sorted(d['id'] for d in paket['bestand'] if d['typ'] in ('haus', 'mauer'))
        ck(f'{name}: every house and every wall of the packet stands there', pg.evaluate("window.HAEUSER ? [...HAEUSER.dinge.keys()].sort() : []") == soll, json.dumps(soll))
        ck(f'{name}: the houses round about stand there', pg.evaluate("!!(window.HAEUSER && HAEUSER.umgebung && HAEUSER.umgebung.children.length)"))
        # fences and hedges: built along the lines of the packet. A fence stays one of the garden's list, so the plan, the ideas and the photo know it – and put right it is built again
        zaun = sorted(d['id'] for d in paket['bestand'] if d['typ'] == 'zaun'); hecke = [d['id'] for d in paket['bestand'] if d['typ'] == 'hecke']
        ck(f'{name}: every fence and every hedge stands there', pg.evaluate("window.LINIEN ? [...LINIEN.dinge.keys()].sort() : []") == sorted(zaun + hecke), json.dumps(sorted(zaun + hecke)))
        ck(f'{name}: the plan knows the fences', pg.evaluate("FENCES.map(f => f.id).sort()") == zaun)
        if zaun:
            q = pg.evaluate("""() => {
              const L = SITEPLAN.zaeune(), id = FENCES[0].id, setze = F => SITEPLAN.applySite({ ...SITEPLAN.siteState(), fences: F }),
                west = () => { const G = window.LINIEN && LINIEN.dinge.get(id); return G ? Math.min(...G.children.map(m => (m.geometry.computeBoundingBox(), m.geometry.boundingBox.min.x))) : null; },
                halt = () => GAME.COL.filter(c => c[6] === 'fence' && c[5] > c[4]).length;
              const r = [west(), halt()];
              setze(L.map((f, i) => (i ? f : { ...f, pts: f.pts.map(p => [p[0] + 2, p[1]]) }))); r.push(west(), halt());
              setze(L.slice(1)); r.push(west(), halt()); setze(L); r.push(west(), halt());
              setze([]); const nachbarn = halt(); setze(L); return r.map((v, i) => (i % 2 ? v - nachbarn : v)); // (what stops one at the neighbours' fences is not counted)
            }""")
            ck(f'{name}: a fence that is moved stands where it was put, one taken away is gone', q[0] is not None and q[1] > 0 and abs(q[2] - q[0] - 2) < 0.3 and q[3] == q[1] and q[4:6] == [None, 0] and abs(q[6] - q[0]) < 0.3 and q[7] == q[1], json.dumps(q))
        durch = pg.evaluate("""() => GRUNDSTUECK.bestand.filter(d => d.typ === 'haus').concat(GRUNDSTUECK.umgebung.haeuser.slice(0, 2).map((d, i) => ({ ...d, id: 'n' + i }))).map(d => {
          const F = d.grundriss, S = F.map((a, i) => [a, F[(i + 1) % F.length]]).sort((p, q) => Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]) - Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]))[0],
            m = [(S[0][0] + S[1][0]) / 2, (S[0][1] + S[1][1]) / 2], c = F.reduce((s, q) => [s[0] + q[0] / F.length, s[1] + q[1] / F.length], [0, 0]),
            l = Math.hypot(c[0] - m[0], c[1] - m[1]), n = [(c[0] - m[0]) / l, (c[1] - m[1]) / l], P = GAME.P;
          P.x = m[0] - n[0] * 1.2; P.y = m[1] - n[1] * 1.2; P.feet = KERN.ground(P.x, P.y); P.yaw = Math.atan2(n[0], n[1]) * 180 / Math.PI;
          GAME.sim(1, 0, 0, 3);
          return { id: d.id, tief: +((P.x - m[0]) * n[0] + (P.y - m[1]) * n[1]).toFixed(2) };
        })""")
        ck(f'{name}: nobody walks through a wall', all(q['tief'] < 0 for q in durch), json.dumps(durch))
        # the evening (grund/welt/abendlicht.js): light falls out of the lit windows and lies round the lamp at the front door, on nets that belong to their house; by day there is none
        licht = lambda h, soll: (pg.evaluate(f"CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + {h} * 60; DN.update(true); 0"), pg.wait_for_function(f'ABENDLICHT.k {soll}', timeout=40000), pg.evaluate(
            "(() => { const N = ABENDLICHT.netze, H = [...HAEUSER.dinge.values()]; return [N.filter(m => m.visible).length, N.some(m => H.includes(m.parent)), N.some(m => !H.includes(m.parent))]; })()"))[2]
        licht_t = [licht(13, '=== 0')[0], licht(23.5, '> 0.5'), licht(13, '=== 0')[0]]
        ck(f'{name}: at night light falls out of its house and out of the neighbours\', by day none', licht_t[0] == licht_t[2] == 0 and licht_t[1][0] > 1 and licht_t[1][1:] == [True, True], str(licht_t))
        # „Genießen“: into this garden (where exactly: planer_pruefer), with the sound on
        pg.locator('[data-bereich=geniessen]').first.dispatch_event('click'); pg.wait_for_timeout(2500)
        wo = pg.evaluate("[GAME.P.x, GAME.P.y, document.body.dataset.ggg || document.body.dataset.gggenuss || '']")
        drin = pg.evaluate("([x, y]) => GBLAGE.garten.reduce((d, p, i, g) => { const q = g[(i + 1) % g.length]; return p[1] > y !== q[1] > y && x < p[0] + ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]) ? !d : d; }, false)", wo[:2])
        ck(f'{name}: „Genießen“ begins in the garden', drin and wo[2], json.dumps(wo))
        foto(pg, OUT, name + '-genuss')
        if name == 'hang':
            m = pg.evaluate('perfTest()'); print(m); ck('the performance test measures this garden: its views, how long and how much was loaded', all(w in m for w in ('Vogelblick', 'Zu Fuß', 'Plan ', 'Geladen in', 'MB')) and 'Ratscher' not in m, m[:300])
        ck(f'{name}: the guard had nothing to stop', pg.evaluate('GP_WACHE.verstoesse.length') == 0, pg.evaluate('JSON.stringify(GP_WACHE.verstoesse)')[:300])
        lager = pg.evaluate("JSON.stringify(Object.entries(localStorage).filter(([k]) => !k.startsWith('gp-')))")
        ck(f'{name}: only the planner\'s own names in the store', lager == '[["pav-probe","Ratscher"]]', lager[:300])
        ck.errors(errs, ['404']); ctx.close()
ck.done()
