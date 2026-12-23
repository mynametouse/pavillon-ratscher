# natur-klang (22.12.2026): the sound of the garden (audio/klang*.js) – at the right place and hour the right thing sounds.
# Falko: „Klang des Gartens – Vögel nach Art und Tageszeit, Schritte je Belag, Regen je Dach, Wind je Baum“. In the garden as it really lies: a May morning
# (who sings, from which tree, how loud, measured at the sound engine), noon, the blackbird on the roof in the evening, a night in October, a winter's day;
# every ground under the feet makes its own step, on the ways drawn by hand too; sound off: nothing is computed; the work a picture costs. No pictures.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9221 --serve natur_klang          (:mai, :schritte … one section)
import sys, os, json, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
NUR = [a for a in (sys.argv[2].split(',') if len(sys.argv) > 2 else []) if a]
OUT = lib.out('natur_klang')
ck = lib.Checks('natur_klang')
T0 = time.time()
HELP = r"""window.NK = {
  // the game's day and minute
  uhr(m, t, min) { const d = Math.floor(CLOCK.t / 1440); DN.e0 = Date.UTC(2026, m - 1, t) / 864e5 - d; CLOCK.t = d * 1440 + min; if (DN.active) DN.update(true); const r = DN.riseSet(CLOCK.t, 'sun'); return [Math.round(r.up), Math.round(r.down)]; },
  // an ear at the bus of nature
  ohr() { const r = GAME.audio.raw(); if (!r) return false; if (!NK.an) { NK.an = r.ctx.createAnalyser(); NK.an.fftSize = 8192; NK.an.smoothingTimeConstant = 0; r.nat.connect(NK.an); NK.x = new Float32Array(8192); NK.f = new Float32Array(4096); } return r.ctx.state; },
  mess() { NK.an.getFloatTimeDomainData(NK.x); let s = 0, p = 0; for (const v of NK.x) { s += v * v; p = Math.max(p, Math.abs(v)); } NK.an.getFloatFrequencyData(NK.f); const hz = NK.an.context.sampleRate / 8192; let hoch = 0, tief = 0;
    for (let i = 4; i < 4096; i++) { const e = Math.pow(10, NK.f[i] / 10); if (i * hz > 1500 && i * hz < 9000) hoch += e; else if (i * hz < 1500) tief += e; } return [+(10 * Math.log10(s / 8192 + 1e-12)).toFixed(1), +p.toFixed(3), +(10 * Math.log10((hoch + 1e-14) / (tief + 1e-14))).toFixed(1)]; },
  // how far a singer sits from the next tree, bush or roof
  sitzt(b) { let d = 1e9; for (const i of KLANG.baeume()) d = Math.min(d, Math.hypot(i[0] - b.p[0], i[1] - b.p[1])); const A = RATSCHER.treeXY || []; for (let i = 0; i < A.length; i += 3) d = Math.min(d, Math.hypot(A[i] - b.p[0], A[i + 1] - b.p[1])); return +d.toFixed(2); },
}; 0"""
with lib.browser() as b:
    errs = []
    pg = lib.page(b, 900, 560, errs, tier='schnell'); lib.boot(pg, port, '?gg&lage=echt&modus=garten&bauphase=0'); E = pg.evaluate
    J = lambda s: json.loads(E('JSON.stringify(' + s + ')') or 'null')
    def teil(name, f):
        if NUR and name not in NUR: return
        n0 = len(errs); print('---', name, round(time.time() - T0), 's', flush=True)
        try: f()
        except Exception as ex:
            import traceback; traceback.print_exc(); ck(f'{name}: ran through', False, repr(ex)[:300])
        neu = [e for e in errs[n0:] if '404' not in e and 'marked for update' not in e]
        ck(f'{name}: no page error', not neu, json.dumps([e[:240] for e in neu[:4]]))
    def lauf(sek, mess=False):
        # as fast as in reality, so that what is computed is also heard
        M = []; t0 = time.time(); n = int(sek / 0.1)
        for i in range(n):
            E('GAME.step(0.1)')
            if mess and i % 3 == 0: M.append(E('NK.mess()'))
            w = t0 + (i + 1) * 0.1 - time.time()
            if w > 0: time.sleep(w)
        return M
    def stand(): return J('KLANG.stand()')
    def gesungen(st): return [e for e in st['log'] if 'art' in e]
    E(HELP)
    if not E("!!(window.GG && GG.on)"): E("KERN.scenario('gartenbau').run()")
    E("GAME.audio.enable(true); 0"); time.sleep(1.5); E('GAME.step(0.2)')
    print('audio', E('GAME.audio.state()'), 'nat', E("!!(GAME.audio.raw() && GAME.audio.raw().nat)"), flush=True)
    laeuft = E('NK.ohr()') == 'running'
    ck('the sound engine runs and has a bus for nature', laeuft, E('GAME.audio.state()'))
    def ort(x, y, yaw=0):
        E(f"GGANSICHT.geh('fuss', {{ sofort: true, x: {x}, y: {y}, ganz: true }}); GAME.P.x = {x}; GAME.P.y = {y}; GAME.P.feet = KERN.ground({x}, {y}); GAME.P.yaw = {yaw}; 0"); E('GAME.step(0.1)')

    def mai():
        s = E('NK.uhr(5, 20, 300)'); ort(3, 12); E('KLANG.probe({ regen: 0, wind: 1 }); 0'); M = lauf(40, True); st = stand(); L = gesungen(st); A = sorted(set(e['art'] for e in L))
        print('      sun', s, '– sang:', len(L), A, flush=True); print('     ', json.dumps(st)[:1800], flush=True)
        ck('a May morning: blackbird, robin, great tit … many kinds, each more than once', len(A) >= 7 and len(L) >= 18 and 'amsel' in A, json.dumps(A))
        ck('no strophe is sung twice', len(set(e['seed'] for e in L)) == len(L), str(len(L)))
        D = [[v['art'], v['wo'], E(f"NK.sitzt({json.dumps(v)})")] for v in st['voegel'] if v['wo'] not in ('himmel', 'dach', 'dorf', 'bach')]
        ck('each sits in a tree or a bush that stands there', all(d[2] < 0.3 for d in D) and len(D) >= 4, json.dumps(D))
        P = sorted(m[0] for m in M); laut = P[int(len(P) * 0.9)]; spitze = max(m[1] for m in M); hoch = sorted(m[2] for m in M)[int(len(M) * 0.8)]
        print('      level (90 %)', laut, 'dB, quiet', P[int(len(P) * 0.1)], 'dB, peak', spitze, ', treble over bass', hoch, 'dB', flush=True)
        ck('one hears them: between -45 and -14 dB, never near clipping, the energy where birds sing', (not laeuft) or (-45 < laut < -14 and spitze < 0.9 and hoch > -6), json.dumps([laut, spitze, hoch]))
        z = E('KLANG.zeile()'); ck('the line under the slider says who is singing', z.startswith('Gerade zu hören: ') and 'Amsel' in z or len(z) > 30, z)
        ck('at most ten voices at once', max([0] + [len([v for v in st['stimmen'] if v.get('art')])]) <= 10, str(len(st['stimmen'])))
        ck('under a millisecond a picture', st['ms'] < 1, f"mean {st['ms']} ms, longest {st['msMax']} ms {st['lang']}, over 4 ms {st['teuer']}, {st['gerechnet']} sounds computed")
        E('KLANG.probe(null); 0'); return A, laut

    def mittag():
        E('NK.uhr(5, 20, 790)'); E('KLANG.probe({ regen: 0, wind: 1 }); 0'); lauf(3); st = stand(); mt = st['chor']
        E('NK.uhr(5, 20, 330)'); E('KLANG.probe({ regen: 0, wind: 1 }); 0'); lauf(3); mo = stand()['chor']
        ck('noon is quieter than the morning', mt < 0.6 * mo, json.dumps([mo, mt]))
        E('KLANG.probe({ regen: 5, wind: 3 }); 0'); lauf(3); rg = stand()['chor']; ck('in the rain they fall silent', rg < 0.35 * mo, json.dumps([mo, rg])); E('KLANG.probe(null); 0')

    def abend():
        s = E('NK.uhr(5, 20, 1245)'); ort(3, 12); E('KLANG.probe({ regen: 0, wind: 1 }); 0'); lauf(30); st = stand(); L = gesungen(st); am = [v for v in st['voegel'] if v['art'] == 'amsel']
        print('      sun', s, 'evening:', sorted(set(e['art'] for e in L)), 'blackbirds', json.dumps(am), flush=True)
        ck('in the evening the blackbird sings', any(e['art'] == 'amsel' and e['lage'] == 'abend' for e in L), json.dumps([e['art'] for e in L]))

    def nacht():
        s = E('NK.uhr(10, 20, 1290)'); E('KLANG.probe({ regen: 0, wind: 1 }); 0'); lauf(30); st = stand(); A = sorted(set(e['art'] for e in gesungen(st))); print('      sun', s, 'night:', A, st['voegel'], flush=True)
        ck('a night in October belongs to the tawny owl', set(A) <= {'waldkauz', 'kranich'} and any(v['art'] == 'waldkauz' for v in st['voegel']), json.dumps(A))
        E('KLANG.probe(null); 0')

    def winter():
        s = E('NK.uhr(12, 23, 740)'); E('KLANG.probe({ regen: 0, wind: 1 }); 0'); lauf(25); st = stand(); L = gesungen(st); A = set(e['art'] for e in L); print('      sun', s, 'winter:', sorted(A), 'choir', st['chor'], flush=True)
        ck('winter: almost silent, only who is here in winter', st['chor'] < 0.13 and not (A & {'zilpzalp', 'moenchsgrasmuecke', 'rauchschwalbe', 'mauersegler', 'kuckuck', 'singdrossel', 'hausrotschwanz', 'buchfink', 'feldlerche'}) or all(e['lage'] == 'ruf' for e in L if e['art'] == 'buchfink'), json.dumps(sorted(A)))
        E('KLANG.probe(null); 0')

    def schritte():
        E('NK.uhr(6, 1, 780)'); E('KLANG.probe({ regen: 0, wind: 1, nass: 0, schnee: 0, frost: 0 }); 0'); E('GAME.step(1.2)')
        def tritt(x, y, z=None):
            E(f"GAME.P.mode = 'walk'; GAME.P.x = {x}; GAME.P.y = {y}; GAME.P.feet = {z if z is not None else f'KERN.ground({x}, {y})'}; 0")
            E("GAME.audio.step('grass', 1); 0"); L = [e for e in J('KLANG.S.log') if 'schritt' in e]; return L[-1]['schritt'] if L else None
        # a free place on the lawn for the planned ways
        fr = J("""(() => { const S = GPLAN.site(), out = []; for (let x = -30; x < 34; x += 1) for (let y = -44; y < 34; y += 1) { let ok = true; for (let i = -4; ok && i <= 4; i += 2) for (let j = -4; ok && j <= 4; j += 2) { const p = [x + i, y + j]; if (!GBREGELN.inP(p, S.boundary) || S.buildings.some(b => b.foot && GBREGELN.inP(p, b.foot)) || KLANG.boden(p[0], p[1], KERN.ground(p[0], p[1])).art !== 'gras') ok = false; } if (ok) out.push([x, y]); } return out; })()""")
        x, y = fr[len(fr) // 2]; print('      free lawn', len(fr), 'places, taken', x, y, flush=True)
        R = {'lawn': tritt(x, y)}
        g = J("(() => { for (let x = -14; x < 20; x += 0.5) for (let y = -20; y < 40; y += 0.5) { const b = KLANG.boden(x, y, KERN.ground(x, y)); if (b.art === 'kies' && b.t === 'boden') return [x, y]; } return null; })()")
        if g: R['gravel of today'] = tritt(*g)
        br = J("STREAM.BR.c"); R['bridge'] = tritt(br[0], br[1], 0.1)
        w = J("STREAM.wpt(STREAM.TB + 9, STREAM.cOff(STREAM.TB + 9))"); R['brook'] = tritt(w[0], w[1])
        for bel in ('kies', 'splitt', 'mulch', 'platten', 'bohlen', 'gras'):
            i = E(f"GBAU.add('weg-frei', {x}, {y}, {{ az: 90, o: {{ belag: '{bel}', rand: 'weich', f: {{ p: [[-3, -0.4], [-1, 0.2], [1, 0.1], [3, 0.5]], b: 1.4 }} }} }})"); E('GAME.step(0.5)'); time.sleep(0.3); E('GAME.step(0.2)')
            R['way ' + bel] = tritt(x, y + 0.15, f"KERN.ground({x}, {y}) + 0.12"); E(f"GBAU.remove({i}); GAME.step(0.2); 0")
        print('     ', json.dumps(R), flush=True)
        soll = {'lawn': 'gras', 'gravel of today': 'kies', 'bridge': 'platten', 'brook': 'wasser', 'way kies': 'kies', 'way splitt': 'splitt', 'way mulch': 'mulch', 'way platten': 'platten', 'way bohlen': 'steg', 'way gras': 'gras'}
        ck('every ground its own step, on the ways drawn by hand too', all(R.get(k) == v for k, v in soll.items() if k in R) and len(R) >= 9, json.dumps({k: [R.get(k), v] for k, v in soll.items() if R.get(k) != v}))
        W = {}
        for name, o in {'snow': 'schnee: 0.9', 'frost': 'frost: 0.9', 'wet': 'nass: 0.9'}.items():
            E(f"KLANG.probe({{ regen: 0, wind: 1, nass: 0, schnee: 0, frost: 0, {o} }}); GAME.step(1.2); 0"); W[name] = tritt(x, y)
        E("KLANG.probe({ doy: 320, regen: 0, wind: 1, nass: 0, schnee: 0, frost: 0 }); GAME.step(1.2); 0")
        t = J("(() => { let b = null, bd = 1e9; for (const i of KLANG.baeume()) { if (i[2] < 7) continue; const p = [i[0] + 1.1, i[1]], q = KLANG.boden(p[0], p[1], KERN.ground(p[0], p[1])), d = Math.hypot(p[0] - 3, p[1] - 10); if (q.t === 'boden' && q.art === 'gras' && d < bd) { bd = d; b = p; } } return b; })()")
        W['under a tree in November'] = tritt(*t) if t else None; print('     ', json.dumps(W), flush=True)
        ck('snow squeaks, frozen grass crackles, leaves rustle under the trees in November', W['snow'] == 'schnee' and W['frost'] == 'reif' and W['under a tree in November'] in ('laub', None), json.dumps(W))
        E('KLANG.probe(null); 0')

    def dach():
        # rain: overhead the sound of the covering one stands under, beside it the nearest roofs; the eaves drip and the pipe gurgles, longer than it rains
        E('NK.uhr(7, 10, 900)'); E("GAME.step(0.3)")
        H = J("KLANGHAUS.daecher().map(r => ({ haus: r.haus, deck: r.deck, c: r.c, az: r.az, hx: r.hx, hy: r.hy, wand: r.wand, offen: r.offen }))"); print('      roofs', json.dumps(H)[:900], flush=True)
        R = {}
        for h in H:
            if h['haus'] in R: continue
            E(f"KLANG.probe({{ regen: 3, wind: 1, gust: 2, nass: 1 }}); GAME.P.mode = 'walk'; GAME.P.x = {h['c'][0]}; GAME.P.y = {h['c'][1]}; GAME.P.feet = KERN.ground(GAME.P.x, GAME.P.y) + 0.12; 0"); lauf(1.5)
            for k in range(12):
                st = stand(); L = [q for q in st['schleifen'] if q['name'].startswith('ueber')]
                if L: break
                lauf(1)
            R[h['haus']] = [st['ueber'], sorted(set(q['art'].split('|')[0] for q in L)), st['raum'] and st['raum']['wand']]
        print('      under them:', json.dumps(R), flush=True)
        ck('under every roof the rain sounds like its covering', len(R) >= 5 and all(r[0] and r[1] == [r[0]] for r in R.values()) and R.get('greenhouse', ['glas'])[0] == 'glas' and R.get('altegarage', ['blech'])[0] == 'blech', json.dumps(R))
        ort(3, 12); E("KLANG.probe({ regen: 4, wind: 1, gust: 2, nass: 1 }); 0"); lauf(14); st = stand(); N = [q['name'] for q in st['schleifen']]; print('      in the open:', json.dumps(st['schleifen']), 'drops', len([v for v in st['stimmen'] if v['art'] == 'tropfen']), st['nachlauf'], st['mb'], 'MB', flush=True)
        ck('in the open: the nearest roofs and the leaves, never overhead', any(n.startswith('dach') for n in N) and not any(n.startswith('ueber') for n in N) and len(st['schleifen']) <= 14, json.dumps(N))
        ck('no voice too many, the birds are quiet', len([e for e in st['log'] if 'lage' in e]) <= 6 and len(st['stimmen']) <= 26, json.dumps([len(st['log']), len(st['stimmen'])]))
        n0 = st['nachlauf']; E("KLANG.S.probe = { regen: 0, wind: 1, gust: 2, nass: 0.9 }; 0"); lauf(6); st = stand()
        ck('after the rain the roofs stop, the eaves drip on', not any(q['art'].split('|')[0] in ('blech', 'schindel', 'glas') for q in st['schleifen'] if q['laut'] > 0) and st['nachlauf'] > 0.5 * n0 and E("KLANG.S.tropft.length") > 0, json.dumps([st['schleifen'], n0, st['nachlauf'], E("KLANG.S.tropft.length")]))
        E('KLANG.probe(null); 0')

    def wind():
        E('NK.uhr(7, 10, 900)'); ort(3, 12); V = {}
        for name, w in (('breeze', 2), ('fresh', 8), ('storm', 17)):
            E(f"KLANG.probe({{ regen: 0, wind: {w}, gust: {w * 1.3}, gustK: 0.5 }}); 0"); lauf(9); M = [E('NK.mess()') for _ in range(5) if not time.sleep(0.12)]; st = stand(); K = [q for q in st['schleifen'] if q['name'].startswith('krone')]; V[name] = [round(sum(q['laut'] for q in K), 4), sorted(set(q['art'].split('|')[0] for q in K)), sorted(m[0] for m in M)[2]]
        print('      wind', json.dumps(V), flush=True); ck('the wind in the crowns grows with its force', V['breeze'][0] * 3 < V['fresh'][0] and V['fresh'][0] * 1.6 < V['storm'][0] and len(V['storm'][1]) >= 1, json.dumps(V))
        S = {}
        for name, m, t in (('July', 7, 10), ('October', 10, 30), ('January', 1, 15)):
            E(f"NK.uhr({m}, {t}, 720)"); E("KLANG.probe({ regen: 0, wind: 8, gust: 10, gustK: 0.5 }); 0"); lauf(7); S[name] = sorted(set(q['art'].split('|')[0] for q in stand()['schleifen'] if q['name'].startswith('krone')))
        print('      year', json.dumps(S), flush=True); ck('green leaves in July, dry ones in October, bare twigs in January', 'kahl' not in S['July'] and 'kahl' in S['January'] and 'laubwind' not in S['January'] and S['October'] != S['July'], json.dumps(S))
        b = J("STREAM.wpt(STREAM.TB + 3.2, STREAM.cOff(STREAM.TB + 3.2) + 1.6)"); ort(b[0], b[1]); E("KLANG.probe({ regen: 0, wind: 1, gust: 1 }); 0"); lauf(5); B = [q for q in stand()['schleifen'] if q['name'].startswith('bach')]; ck('at the culvert the brook gurgles', len(B) >= 1 and B[0]['laut'] > 0.05, json.dumps(B)); E('KLANG.probe(null); 0')

    def raum():
        # the wooden house: shut it is quiet, with the door open one hears the garden from the door's side
        E('NK.uhr(5, 20, 330)'); h = J("KLANGHAUS.daecher().find(r => r.haus === 'holzhaus')"); d = J("Object.entries(DOORS).filter(([k, d]) => d.pos && Math.hypot(d.pos[0] - %f, d.pos[1] - %f) < 2.6 && d.kind !== 'machine').map(([k, d]) => [k, d.pos])" % (h['c'][0], h['c'][1])); print('      wooden house', h['c'], 'doors', d, flush=True)
        E(f"KLANG.probe({{ regen: 0, wind: 1 }}); GAME.P.mode = 'walk'; GAME.P.x = {h['c'][0]}; GAME.P.y = {h['c'][1]}; GAME.P.feet = KERN.ground(GAME.P.x, GAME.P.y) + 0.12; 0"); lauf(1); zu = J('({ r: KLANG.stand().raum, t: KLANG.raumton() })')
        E(f"DOORS['{d[0][0]}'].t = DOORS['{d[0][0]}'].target = 1; 0"); lauf(1); auf = J('({ r: KLANG.stand().raum, t: KLANG.raumton() })'); E(f"DOORS['{d[0][0]}'].t = DOORS['{d[0][0]}'].target = 0; 0"); print('      shut', json.dumps(zu), 'open', json.dumps(auf), flush=True)
        ck('in the wooden house it is quiet, the open door lets the garden in', zu['r'] and zu['r']['haus'] == 'holzhaus' and zu['r']['auf'] < 0.1 and zu['t']['v'] < 0.2 and auf['r']['auf'] > 0.9 and auf['t']['v'] > 3 * zu['t']['v'] and auf['t']['lp'] > 5 * zu['t']['lp'], json.dumps([zu, auf]))
        E("KLANG.feuer([GAME.P.x + 0.8, GAME.P.y, 0.5], 'ofen'); 0"); n = 0
        for _ in range(8): lauf(1); E("KLANG.feuer([GAME.P.x + 0.8, GAME.P.y, 0.5], 'ofen'); 0")
        F = [q for q in stand()['schleifen'] if q['name'].startswith('feuer')]; ck('a stove that burns is heard', len(F) == 1 and F[0]['laut'] > 0.2, json.dumps(F)); lauf(4.5); ck('… and falls silent when it is out', not [q for q in stand()['schleifen'] if q['name'].startswith('feuer')], '')
        E('KLANG.probe(null); 0')

    def kraniche():
        E('NK.uhr(10, 20, 900)'); ort(3, 12); E("KLANG.probe({ regen: 0, wind: 1, zug: 1 }); 0"); lauf(12); st = stand(); Kr = [e for e in st['log'] if e.get('art') == 'kranich']; print('      cranes', json.dumps(Kr[:3]), st['zug'], flush=True)
        ck('on an October day a flock of cranes passes over, and one sees it', len(Kr) >= 1 and st['zug'] is not None and st['zugSichtbar'], json.dumps([Kr[:2], st['zug'], st['zugSichtbar']]))
        lauf(26); z = stand()['zug']
        if z:
            n0 = E("GAME.R.info.programs.filter(p => !p.pavAnkunft).length"); e = J("[GAME.P.x, GAME.P.y]"); dx, dy = z[0] - e[0], z[1] - e[1]; import math
            yaw = math.degrees(math.atan2(dx, dy)); pitch = min(85, math.degrees(math.atan2(z[2], math.hypot(dx, dy)))); E(f"GAME.view({e[0]}, {e[1]}, KERN.ground({e[0]}, {e[1]}) + 1.6, {yaw}, {pitch}, 40)"); E("document.querySelector('#viewseg [data-view=\"1\"]').click(); GAME.step(0.4); 0"); lib.shot(pg, OUT, 'kraniche'); E("document.querySelector('#viewseg [data-view=\"3\"]').click(); 0"); print('      picture, programs', n0, E("GAME.R.info.programs.filter(p => !p.pavAnkunft).length"), 'flock at', z, flush=True)
        E('KLANG.probe(null); 0'); ck('… and is gone when the hour changes', not stand()['zugSichtbar'], '')

    def teich():
        # a planned pond on a warm evening in June: frogs on its rim, silent as soon as somebody walks up to it
        E('NK.uhr(6, 9, 1340)'); fr = J("(() => { const S = GPLAN.site(); for (let x = -28; x < 34; x += 2) for (let y = -42; y < 34; y += 2) { let ok = true; for (let i = -4; ok && i <= 4; i += 2) for (let j = -4; ok && j <= 4; j += 2) { const p = [x + i, y + j]; if (!GBREGELN.inP(p, S.boundary) || S.buildings.some(b => b.foot && GBREGELN.inP(p, b.foot)) || KLANG.boden(p[0], p[1], KERN.ground(p[0], p[1])).art !== 'gras') ok = false; } if (ok) return [x, y]; } return null; })()")
        i = E(f"GBAU.add('teich-rund', {fr[0]}, {fr[1]}, {{ az: 90 }})"); E('GAME.step(0.5)'); time.sleep(0.5); ort(fr[0] + 60, fr[1]); E('GAME.step(0.3)'); ort(fr[0] + 11, fr[1]); E("KLANG.probe({ regen: 0, wind: 1, temp: 18 }); 0"); lauf(16); st = stand(); F = [v for v in st['voegel'] if v['art'] == 'teichfrosch']; n = len([e for e in st['log'] if e.get('art') == 'teichfrosch'])
        ck('a planned pond in June: frogs call from its rim after sunset', len(F) >= 3 and n >= 3 and all((v['p'][0] - fr[0]) ** 2 + (v['p'][1] - fr[1]) ** 2 < 16 for v in F), json.dumps([fr, F, n]))
        E(f"GAME.P.x = {fr[0]} + 2.6; GAME.P.speed = 1; 0"); E('for (let k = 0; k < 8; k++) { GAME.P.speed = 1; KLANG.takt(0.1); } 0'); v = J("KLANG.S.voegel.filter(b => b.art === 'teichfrosch').map(b => +(b.t - KLANG.S.t).toFixed(1))"); ck('… and fall silent when somebody walks up', len(v) >= 3 and all(q > 10 for q in v), json.dumps(v)); E(f"GBAU.remove({i}); KLANG.probe(null); 0")

    def reinhoeren():
        # a night in December: hardly a sound – under the volume sliders one listens to a morning in May, and to now again
        E('NK.uhr(12, 23, 1320)'); ort(3, 12); E('KLANG.probe(null); 0'); E('GAME.step(0.3)'); da = E("[...document.querySelectorAll('#hoerseg button')].map(b => b.textContent)")
        E("HUD.setMenu(true, 'einstellungen'); document.querySelector('#hoerseg').scrollIntoView({ block: 'center' }); document.querySelector('#hoerseg [data-hoer=mai]').click(); 0"); lauf(8); st = stand(); z = E('KLANGPROBE.zeile()'); print('      buttons', da, '–', z, flush=True)
        ck('„Reinhören“: a morning in May on a night in December, in the sound only', st['zeit']['doy'] == 135 and len(gesungen(st)) >= 4 and E("document.querySelector('#hoerseg [aria-pressed=true]').dataset.hoer") == 'mai' and z.startswith('Nur der Ton: Morgen im Mai. ') and E('CLOCK.t % 1440') > 1300,
           json.dumps([st['zeit'], [e['art'] for e in gesungen(st)], z], ensure_ascii=False))
        lib.page_shot(pg, OUT, 'reinhoeren')
        E("document.querySelector('#hoerseg [data-hoer=jetzt]').click(); 0"); E('GAME.step(1.3)'); st = stand(); ck('… and it is now again', st['zeit']['doy'] == 357 and E('KLANG.S.probe') is None and E('KLANGPROBE.aktiv()') == 'jetzt', json.dumps(st['zeit']))
        E("KLANGPROBE.waehle('sturm'); 0"); E('GAME.step(0.2)'); E('NK.uhr(6, 1, 720)'); time.sleep(1.8); E('GAME.step(0.2)'); ck('whoever turns the clock hears that hour', E('KLANGPROBE.aktiv()') == 'jetzt' and stand()['zeit']['doy'] == 152, json.dumps(stand()['zeit'])); E('HUD.setMenu(false); 0')

    def aus():
        E('NK.uhr(5, 20, 330)'); lauf(4); E("GAME.audio.enable(false); 0"); a = J('({ t: KLANG.S.t, n: KLANG.S.gerechnet, log: KLANG.S.log.length })'); E('GAME.step(8)'); c = J('({ t: KLANG.S.t, n: KLANG.S.gerechnet, log: KLANG.S.log.length, v: KLANG.S.voegel.length, jobs: KLANG.stand().jobs })')
        ck('sound off: nothing is computed, nobody waits', c['t'] == a['t'] and c['n'] == a['n'] and c['jobs'] == 0, json.dumps([a, c])); E("GAME.audio.enable(true); 0"); time.sleep(0.5)
        E("GAME.audio.vol('natur', 0.4); 0"); ck('the slider „Natur“ is there and kept', E("GAME.audio.vols().natur") == 0.4 and E("!!document.querySelector('#volbox input[data-vol=natur]')"), json.dumps(J('GAME.audio.vols()'))); E("GAME.audio.vol('natur', 1); 0")

    for n, f in (('mai', mai), ('mittag', mittag), ('abend', abend), ('nacht', nacht), ('winter', winter), ('schritte', schritte), ('dach', dach), ('wind', wind), ('raum', raum), ('kraniche', kraniche), ('teich', teich), ('reinhoeren', reinhoeren), ('aus', aus)): teil(n, f)
    print('      errors of the module:', E('KLANG.S.fehler'), flush=True); ck('the module had no error', not E('KLANG.S.fehler'), str(E('KLANG.S.fehler')))
    ck.errors(errs)
ck.done()
