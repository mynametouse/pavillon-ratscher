# natur-bach (22.12.2026; Falko: „Ich möchte auch am Bach entlang schön gestalten können, Steingarten, vielleicht und Dekomöglichkeiten,
# Kräutergarten, all das.“): the types of the bank at the brook where it really runs (?gg&lage=echt) – with the argument „zeichnung“ as the
# garden is drawn, with „bilder“ the cards of the library (400 × 300, taken at the brook: only there these things are what they are).
#   - wherever one of them is set near the brook, it springs to the bank: its middle at its distance from the water, its front towards it, clear of
#     the piped crossings and of today's steps; set again it stays
#   - its stones, plants and walls stand on the bank as it is (their lowest points against the ground), what stands keeps out of the water's middle
#   - two new shader programs, no more; what it costs to draw
# Pictures out/natur_bach/*.jpg, seen with the eyes of the walker: across, along, from near, from the meadow.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9209 --serve natur_bach[:zeichnung | :bilder[,ufer-deck,…]]
import sys, os, time, json, base64
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
ARG = [a for q in sys.argv[2:] for a in q.split(',') if a]
ZEICHNUNG, BILDER = 'zeichnung' in ARG, 'bilder' in ARG
NUR = [a for a in ARG if a.startswith('ufer-')]
OUT = lib.out('natur_bach')
SUF = '_zeichnung' if ZEICHNUNG else ''
ck = lib.Checks('natur_bach' + SUF + ('_bilder' if BILDER else ''))
HELP = """window.NB = {
  // the eye at the distance a from the brook's middle (+ the garden's side) at t along it, h above the meadow, looking to (t + dt, a2) at the height z
  blick(t, a, h, dt, a2, z, fov) { const S = STREAM, p = S.wpt(t, S.cOff(t) + a), q = S.wpt(t + dt, S.cOff(t + dt) + a2), dx = q[0] - p[0], dy = q[1] - p[1];
    GAME.view(p[0], p[1], h, Math.atan2(dx, dy) * 180 / Math.PI, Math.atan2(z - h, Math.hypot(dx, dy)) * 180 / Math.PI, fov || 50); },
  // set near the brook at t, off its place by da as a hand would
  setze(typ, t, o, da) { const S = STREAM, p = S.wpt(t, S.cOff(t) + (da == null ? 2.4 : da)); return GBAU.add(typ, p[0], p[1], { o: o || {} }); },
  // where it stands: t and the distance a from the brook's middle, both square to the brook as it runs there; how squarely its front looks to the water
  lage(id) { const it = GBAU.state.items.find(q => q.id === id), S = STREAM, T = GBKAT.typ(it.typ), o = GBKAT.opts(it.typ, it.o), r = GBUFER.ort(T, o, it.x, it.y), v = GBUFER.lauf(r.t), c = S.wpt(r.t, S.cOff(r.t)),
      dx = it.x - c[0], dy = it.y - c[1], f = (it.az - 90) * Math.PI / 180, n = [-v[1], v[0]], sg = n[0] * S.N[0] + n[1] * S.N[1] > 0 ? 1 : -1;
    return { t: +r.t.toFixed(2), a: +((dx * n[0] + dy * n[1]) * sg).toFixed(3), soll: +GBUFER.mitteVon(T, o).toFixed(3), laengs: +(dx * v[0] + dy * v[1]).toFixed(3), vorn: +(-(Math.sin(f) * n[0] + Math.cos(f) * n[1]) * sg).toFixed(3),
      weiter: +Math.hypot(r.x - it.x, r.y - it.y).toFixed(3), h: T.ufer.quer === 'laengs' ? o.d / 2 : o.w / 2 }; },
  // per material: points, the lowest and highest above the ground under them, how many feet float (more than 8 cm over the ground with their lowest
  // point: sprigs sit on their cushion)
  stand(id) { const L = GB3D.LIVE.get(id), S = STREAM, R = {};
    for (const e of L.own) { const p = e.g.attributes.position, F = e.fuss; let mitte = 1e9; const teile = new Map();
      for (let i = 0; i < p.count; i++) { const q = GB3D.toSite(L.r, e.base[i * 3], -e.base[i * 3 + 2]), z = p.getY(i) + L.gz, g = KERN.ground(q[0], q[1]);
        mitte = Math.min(mitte, S.across(q[0], q[1])); const k = F ? F[i * 2].toFixed(2) + ',' + F[i * 2 + 1].toFixed(2) : 'x', t = teile.get(k) || [1e9, -1e9]; t[0] = Math.min(t[0], z - g); t[1] = Math.max(t[1], z - g); teile.set(k, t); }
      R[e.m] = { punkte: p.count, teile: teile.size, schweben: [...teile.values()].filter(t => t[0] > 0.08).length, hoch: +Math.max(...[...teile.values()].map(t => t[1])).toFixed(2), mitte: +mitte.toFixed(2) }; }
    return R; },
  kosten() { const I = GAME.R.info; GAME.shot(); I.autoReset = false; I.reset(); const a = performance.now(); GAME.shot(); const o = { calls: I.render.calls, tris: I.render.triangles, progs: I.programs.length, ms: Math.round(performance.now() - a) }; I.autoReset = true; return o; },
  ruhig() { GAME.setView3 && GAME.setView3(false); window.GGZONEN && GGZONEN.schalte(false); window.GG && GG.waehle && GG.waehle(null); GBAU.select && GBAU.select(0); },
  // a card: the canvas in 4 : 3 round its middle, 400 × 300
  karte() { GAME.shot(); const c = document.querySelector('#stage canvas'), h = c.height, w = Math.min(c.width, h * 4 / 3), k = document.createElement('canvas'); k.width = 400; k.height = 300; const q = k.getContext('2d'); q.imageSmoothingQuality = 'high';
    q.drawImage(c, (c.width - w) / 2, 0, w, h, 0, 0, 400, 300); let g = 0.86, u; do { u = k.toDataURL('image/jpeg', g); g -= 0.05; } while (u.length * 0.75 > 29500 && g > 0.4); return u; },
};"""
with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='hoch' if BILDER else 'mittel'); lib.boot(pg, port, '?gg&bauphase=0' + ('' if ZEICHNUNG else '&lage=echt')); E = pg.evaluate
    J = lambda s: json.loads(E('JSON.stringify(' + s + ')') or 'null')
    def steps(n=5):
        for _ in range(n): E('GAME.step(0.05)')
    def blick(*q):
        E('NB.ruhig(); NB.blick(' + ', '.join('undefined' if v is None else str(v) for v in q) + ')'); steps(4); time.sleep(0.4); steps(2)
    def bild(name, *q): blick(*q); lib.shot(pg, OUT, name + SUF)
    def warte(s=0.6): time.sleep(s); steps(3)
    try:
        E("KERN.scenario('gartenbau').run(); 0"); steps(4); E(HELP + '; 0')
        E("CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 10.6 * 60; DN.update(true)"); lib.settle_light(pg)
        A = J('GBUFER.abschnitt()'); print('ABSCHNITT', json.dumps(A), flush=True)
        F = sorted([q for q in A['frei'] if q[1] - q[0] > 4.4], key=lambda q: q[0]); t1, t2 = (F[0][0] + F[0][1]) / 2, (F[-1][0] + F[-1][1]) / 2
        TYP = J("GBKAT.TYPEN.filter(T => T.ufer).map(T => ({ id: T.id, w: T.def.w, d: T.def.d, quer: T.ufer.quer || '', karte: T.ufer.karte || null }))")
        if BILDER:
            for T in [q for q in TYP if not NUR or q['id'] in NUR]:
                i = E(f"NB.setze('{T['id']}', {t2}, {{}}, 1.6)"); warte(); q = J(f'NB.lage({i})'); w = T['w']
                # (the eye over the water, low; a bridge along the brook) – T.ufer.karte: another view [dt, a, h, dt2, a2, z, fov]
                k = T['karte'] or ([-3.0, 0.9, 0.75, 3.0, 0.2, -0.25, 48] if T['quer'] else [-0.35 * w - 0.9, -1.35, 0.72, 0.42 * w + 0.85, 1.35, -0.28, 40 + min(16, w * 3)])
                blick(q['t'] + k[0], *k[1:]); d = E('NB.karte()'); open(os.path.join(OUT, 'bau-' + T['id'] + '.jpg'), 'wb').write(base64.b64decode(d.split(',')[1])); print('karte', T['id'], len(d), json.dumps(q), flush=True)
                lib.shot(pg, OUT, 'gross-' + T['id']); E(f'GBAU.remove({i})'); warte(0.2)
            ck('a card for every type', all(os.path.getsize(os.path.join(OUT, 'bau-' + T['id'] + '.jpg')) > 6000 for T in TYP if not NUR or T['id'] in NUR), str(len(TYP)))
        else:
            E('NB.ruhig()'); k0 = J('NB.kosten()'); bild('0_heute_quer', t1 + 1.6, -1.5, 0.95, -1.6, 1.5, -0.4, 55); bild('0_heute_laengs', t2 - 5.5, 3.6, 1.55, 6, 0.8, -0.6, 52)
            # ---------------- every type set by hand somewhere near: it springs to the bank ----------------
            for n, T in enumerate(TYP):
                i = E(f"NB.setze('{T['id']}', {t1 if n % 2 else t2}, {{}}, {3.6 if n % 3 else -0.4})"); warte(); q = J(f'NB.lage({i})')
                ck(f"{T['id']}: at its place at the brook, its front to the water, and it stays there", bool(i) and abs(q['a'] - q['soll']) < 0.06 and abs(q['laengs']) < 0.06 and q['vorn'] > 0.99 and q['weiter'] < 0.02, json.dumps(q))
                ck(f"{T['id']}: clear of the crossings and of today's steps", any(p[0] - 0.05 <= q['t'] - q['h'] and q['t'] + q['h'] <= p[1] + 0.05 for p in A['frei']), json.dumps([q['t'], q['h']]))
                r = J(f'NB.stand({i})')
                ck(f"{T['id']}: its stones and plants stand on the bank as it is", all(v['schweben'] <= max(3, v['teile'] * 0.04) for m, v in r.items() if m in ('u_stein', 'u_gruen')), json.dumps(r))
                if not T['quer']: ck(f"{T['id']}: no stone over the middle of the water", all(v['mitte'] > 0.02 for m, v in r.items() if m == 'u_stein'), json.dumps({m: v['mitte'] for m, v in r.items()}))
                inf = J(f"(q => ({{ tris: q.tris, meshes: q.meshes }}))(GB3D.info({i}))"); print('DING', T['id'], json.dumps(inf), flush=True)
                ck(f"{T['id']}: not too dear to draw", inf['tris'] < 34000 and inf['meshes'] <= 9, json.dumps(inf)); E(f'GBAU.remove({i})'); warte(0.1)
            ck('the picture of the plants is painted', E('GBUFERMAT.S.fertig'), J('GBUFERMAT.S'))
            i1 = E(f"NB.setze('ufer-steingarten', {t1}, {{}}, 2)"); warte(); i2 = E(f"NB.setze('ufer-kraeuter', {t2}, {{}}, 2)"); warte(); E('NB.ruhig()'); q1, q2 = J(f'NB.lage({i1})')['t'], J(f'NB.lage({i2})')['t']
            k1 = J('NB.kosten()'); print('KOSTEN', json.dumps({'vorher': k0, 'nachher': k1}), flush=True); ck('two new shader programs, no more', k1['progs'] - k0['progs'] <= 3, json.dumps([k0['progs'], k1['progs']]))
            bild('1_steingarten_quer', q1 + 1.7, -1.5, 0.9, -1.9, 1.5, -0.45, 56); bild('1_steingarten_nah', q1 + 1.2, 0.55, -0.1, -1.4, 1.6, -0.4, 50); bild('1_steingarten_wiese', q1 - 2.4, 4.6, 1.6, 2.4, 1.0, -0.5, 50)
            bild('2_kraeuter_quer', q2 - 1.7, -1.5, 0.9, 1.9, 1.5, -0.3, 56); bild('2_kraeuter_nah', q2 - 1.2, 0.3, 0.1, 1.3, 1.4, -0.25, 50); bild('2_kraeuter_wiese', q2 + 2.2, 4.7, 1.6, -2.2, 1.3, -0.4, 50)
            E(f"GBAU.setOpt({i1}, 'licht', 'schatten'); GBAU.setOpt({i1}, 'stein', 'grau')"); warte(); bild('1_schatten_quer', q1 + 1.7, -1.4, 0.8, -1.9, 1.5, -0.45, 52)
            W = J("GBAU.warnings.filter(w => /^ufer/.test(w.k)).map(w => [w.k, w.text])"); ck('the adviser: how it is built, the bed stays free', len(W) >= 2, json.dumps(W, ensure_ascii=False))
            ok, rep = lib.check_gl(pg, 16); ck('no shader with more than 16 textures, none broken', ok, json.dumps({k: rep[k] for k in ('programs', 'maxFrag', 'maxVert', 'bad', 'broken')}))
    except Exception as ex:
        import traceback; traceback.print_exc(); ck('ran through', False, repr(ex)[:300])
    ck.errors(errs)
    ck.done()
