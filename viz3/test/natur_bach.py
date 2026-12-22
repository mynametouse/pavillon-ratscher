# natur-bach (22.12.2026; Falko: „Ich möchte auch am Bach entlang schön gestalten können, Steingarten, vielleicht und Dekomöglichkeiten,
# Kräutergarten, all das.“): the types of the bank at the brook where it really runs (?gg&lage=echt) – and, with the argument „zeichnung“, as the
# garden is drawn.
#   - wherever one of them is set near the brook, it springs to the bank: its middle at its distance from the water, its front towards it, on the
#     garden's side, clear of the piped crossings; dragging along keeps it there
#   - its stones, plants and walls stand on the bank as it is (their lowest points against the ground), nothing of it reaches over the water's middle
#   - two new shader programs, no more; what it costs to draw
# Pictures out/natur_bach/*.jpg: across, along and from near, from the meadow, the way Falko sees it.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9209 --serve natur_bach
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
ZEICHNUNG = 'zeichnung' in sys.argv[2:]
OUT = lib.out('natur_bach')
SUF = '_zeichnung' if ZEICHNUNG else ''
ck = lib.Checks('natur_bach' + SUF)
HELP = """window.NB = {
  // the eye at the distance a from the brook's middle (+ the garden's side) at t along it, h above the meadow, looking to (t + dt, a2) at the height z
  blick(t, a, h, dt, a2, z, fov) { const S = STREAM, p = S.wpt(t, S.cOff(t) + a), q = S.wpt(t + dt, S.cOff(t + dt) + a2), dx = q[0] - p[0], dy = q[1] - p[1];
    GAME.view(p[0], p[1], h, Math.atan2(dx, dy) * 180 / Math.PI, Math.atan2(z - h, Math.hypot(dx, dy)) * 180 / Math.PI, fov || 50); },
  // set near the brook at t, off its place by (dt, da) as a hand would
  setze(typ, t, o, da) { const S = STREAM, p = S.wpt(t, S.cOff(t) + (da == null ? 2.4 : da)); return GBAU.add(typ, p[0], p[1], { o: o || {} }); },
  lage(id) { const it = GBAU.state.items.find(q => q.id === id), S = STREAM, [t] = S.loc(it.x, it.y), a = S.across(it.x, it.y), T = GBKAT.typ(it.typ), o = GBKAT.opts(it.typ, it.o), f = (it.az - 90) * Math.PI / 180,
      v = [Math.sin(f), Math.cos(f)]; return { t: +t.toFixed(2), a: +a.toFixed(3), soll: +GBUFER.mitteVon(T, o).toFixed(3), vorn: +(-(v[0] * S.N[0] + v[1] * S.N[1])).toFixed(3), w: o.w, x: it.x, y: it.y, az: it.az }; },
  // per material: points, the lowest and highest above the ground under them, how many float (more than 3 cm over it with their part's lowest point)
  stand(id) { const L = GB3D.LIVE.get(id), S = STREAM, R = {};
    for (const e of L.own) { const p = e.g.attributes.position, F = e.fuss; let mitte = 1e9; const teile = new Map();
      for (let i = 0; i < p.count; i++) { const q = GB3D.toSite(L.r, e.base[i * 3], -e.base[i * 3 + 2]), z = p.getY(i) + L.gz, g = KERN.ground(q[0], q[1]);
        mitte = Math.min(mitte, S.across(q[0], q[1])); const k = F ? F[i * 2].toFixed(2) + ',' + F[i * 2 + 1].toFixed(2) : 'x', t = teile.get(k) || [1e9, -1e9]; t[0] = Math.min(t[0], z - g); t[1] = Math.max(t[1], z - g); teile.set(k, t); }
      R[e.m] = { punkte: p.count, teile: teile.size, schweben: [...teile.values()].filter(t => t[0] > 0.03).length, hoch: +Math.max(...[...teile.values()].map(t => t[1])).toFixed(2), mitte: +mitte.toFixed(2) }; }
    return R; },
  kosten() { const I = GAME.R.info; GAME.shot(); I.autoReset = false; I.reset(); const a = performance.now(); GAME.shot(); const o = { calls: I.render.calls, tris: I.render.triangles, progs: I.programs.length, ms: Math.round(performance.now() - a) }; I.autoReset = true; return o; },
};"""
with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='mittel'); lib.boot(pg, port, '?gg&bauphase=0' + ('' if ZEICHNUNG else '&lage=echt')); E = pg.evaluate
    J = lambda s: json.loads(E('JSON.stringify(' + s + ')') or 'null')
    def steps(n=5):
        for _ in range(n): E('GAME.step(0.05)')
    def bild(name, *q):
        E('NB.blick(' + ', '.join('undefined' if v is None else str(v) for v in q) + ')'); steps(4); time.sleep(0.4); steps(2); lib.shot(pg, OUT, name + SUF)
    def warte(ms=0.6): time.sleep(ms); steps(3)
    try:
        E("KERN.scenario('gartenbau').run(); 0"); steps(4); E(HELP + '; 0')
        E("CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 10.6 * 60; DN.update(true)"); lib.settle_light(pg)
        A = J('GBUFER.abschnitt()'); print('ABSCHNITT', json.dumps(A), flush=True)
        frei = max(A['frei'], key=lambda q: q[1] - q[0]); m = (frei[0] + frei[1]) / 2; weit = frei[1] - frei[0]
        t1, t2 = (m - 3.2, m + 3.2) if weit > 13 else (m - weit / 4, m + weit / 4)
        k0 = J('NB.kosten()'); bild('0_heute_quer', t1 + 1.2, -3.4, 1.5, 1.2, 1.4, -0.4, 55); bild('0_heute_laengs', t2 + 5.5, 3.4, 1.55, -6, 1.2, -0.5, 52)
        # ---------------- set by hand somewhere near: they spring to the bank ----------------
        L = []
        for typ, t, o, da in (('ufer-steingarten', t1, {}, 3.6), ('ufer-kraeuter', t2, {}, -0.4)):
            i = E(f"NB.setze('{typ}', {t}, {json.dumps(o)}, {da})"); L.append(i); warte(); q = J(f'NB.lage({i})')
            ck(f'{typ}: at the bank – its middle at its distance from the water, its front to it', bool(i) and abs(q['a'] - q['soll']) < 0.06 and q['vorn'] > 0.99, json.dumps(q))
            r = J(f'NB.stand({i})')
            ck(f'{typ}: its stones and plants stand on the bank as it is, none floats', all(v['schweben'] <= max(2, v['teile'] * 0.03) for v in r.values()), json.dumps(r))
            ck(f'{typ}: nothing of it over the middle of the water', all(v['mitte'] > 0.02 for v in r.values()), json.dumps({k: v['mitte'] for k, v in r.items()}))
        ck('the picture of the plants is painted', E('GBUFERMAT.S.fertig'), J('GBUFERMAT.S')); print('MALEN', E('GBUFERMAT.S.ms'), 'ms', flush=True)
        k1 = J('NB.kosten()'); print('KOSTEN', json.dumps({'vorher': k0, 'nachher': k1, 'dinge': [J(f"(q => ({{ tris: q.tris, meshes: q.meshes }}))(GB3D.info({i}))") for i in L]}), flush=True)
        bild('1_steingarten_quer', t1 + 1.1, -2.9, 1.35, -1.1, 1.3, -0.45, 50); bild('1_steingarten_nah', t1 + 0.9, 0.2, 0.15, -1.5, 1.5, -0.35, 52); bild('1_steingarten_wiese', t1 - 2.6, 4.6, 1.6, 2.6, 1.1, -0.5, 50)
        bild('2_kraeuter_quer', t2 - 1.0, -2.9, 1.35, 1.0, 1.5, -0.35, 50); bild('2_kraeuter_nah', t2 - 1.1, 0.1, 0.25, 1.5, 1.4, -0.2, 50); bild('2_kraeuter_wiese', t2 + 2.2, 4.7, 1.6, -2.2, 1.3, -0.4, 50)
        bild('3_beide_laengs', t2 + 5.2, 3.2, 1.55, -7, 1.3, -0.5, 52)
        # ---------------- the shady one with brook stones in its place ----------------
        E(f"GBAU.setOpt({L[0]}, 'licht', 'schatten'); GBAU.setOpt({L[0]}, 'stein', 'grau')"); warte(); bild('1_schatten_quer', t1 + 1.1, -2.6, 1.2, -1.1, 1.3, -0.45, 48)
        # ---------------- never into a crossing ----------------
        if len(A['frei']) > 1:
            c = A['frei'][0][1] + 0.3; E(f"GBAU.setOpt({L[0]}, 'x', STREAM.wpt({c}, STREAM.cOff({c}) + 2)[0]); 0"); q = J(f'NB.lage({L[0]})')
            ck('clear of the piped crossing', any(p[0] - 0.05 <= q['t'] - q['w'] / 2 and q['t'] + q['w'] / 2 <= p[1] + 0.05 for p in A['frei']), json.dumps([q, A['frei']]))
        W = J("GBAU.warnings.filter(w => /^ufer/.test(w.k)).map(w => [w.k, w.text])"); ck('the adviser: how it is built, the bed stays free', len(W) >= 2, json.dumps(W, ensure_ascii=False))
        ok, rep = lib.check_gl(pg, 16); ck('no shader with more than 16 textures, none broken', ok, json.dumps({k: rep[k] for k in ('programs', 'maxFrag', 'maxVert', 'bad', 'broken')}))
    except Exception as ex:
        import traceback; traceback.print_exc(); ck('ran through', False, repr(ex)[:300])
    ck.errors(errs)
    ck.done()
