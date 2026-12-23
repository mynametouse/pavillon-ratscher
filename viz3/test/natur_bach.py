# natur-bach (22.12.2026; Falko: „Ich möchte auch am Bach entlang schön gestalten können, Steingarten, vielleicht und Dekomöglichkeiten,
# Kräutergarten, all das.“): the types of the bank at the brook where it really runs (?gg&lage=echt) – with the argument „zeichnung“ as the
# garden is drawn, with „bilder“ the cards of the library (400 × 300, taken at the brook: only there these things are what they are).
#   - wherever one of them is set near the brook, it springs to the bank: its middle at its distance from the water, its front towards it, clear of
#     the piped crossings and of today's steps; set again it stays
#   - its stones, plants and walls stand on the bank as it is (their lowest points against the ground), what stands keeps out of the water's middle
#   - two new shader programs and the picture of the lights, no more; what it costs to draw
#   - „abend“: from dusk on the candles burn (halo, pool of light, their trail on the water: gg/gg_bachlicht.js), by day nothing of it is drawn; one sits
#     down on the bench; one walks over the bridge and the stepping stones; the wheel turns
# Pictures out/natur_bach/*.jpg, seen with the eyes of the walker: across, along, from near, from the meadow, by day and by night.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9209 --serve natur_bach[:zeichnung | :abend | :bilder[,ufer-bank,…]]
import sys, os, time, json, base64
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
ARG = [a for q in sys.argv[2:] for a in q.split(',') if a]
ZEICHNUNG, BILDER, ABEND = 'zeichnung' in ARG, 'bilder' in ARG, 'abend' in ARG
NUR = [a for a in ARG if a.startswith('ufer-')]
OUT = lib.out('natur_bach')
SUF = '_zeichnung' if ZEICHNUNG else ''
ck = lib.Checks('natur_bach' + SUF + ('_bilder' if BILDER else '_abend' if ABEND else ''))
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
        mitte = Math.min(mitte, S.across(q[0], q[1])); if (F && F[i * 2] > 5e5) continue; /* (on the water) */ const k = F ? F[i * 2].toFixed(2) + ',' + F[i * 2 + 1].toFixed(2) : 'x', t = teile.get(k) || [1e9, -1e9]; t[0] = Math.min(t[0], z - g); t[1] = Math.max(t[1], z - g); teile.set(k, t); }
      R[e.m] = { punkte: p.count, teile: teile.size, schweben: [...teile.values()].filter(t => t[0] > 0.08).length, hoch: +Math.max(...[...teile.values()].map(t => t[1])).toFixed(2), mitte: +mitte.toFixed(2) }; }
    return R; },
  kosten() { const I = GAME.R.info; GAME.shot(); I.autoReset = false; I.reset(); const a = performance.now(); GAME.shot(); const o = { calls: I.render.calls, tris: I.render.triangles, progs: I.programs.filter(p => !p.pavAnkunft).length, ms: Math.round(performance.now() - a) }; I.autoReset = true; return o; },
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
    # (the walker stands on the ground: his eye is 1.62 m above it, whatever h says – with an eighth number the eye really goes down to h)
    def blick(*q):
        E('NB.ruhig(); NB.blick(' + ', '.join('undefined' if v is None else str(v) for v in q[:7]) + ')'); steps(4); time.sleep(0.4); steps(2)
        if len(q) > 7 and q[7]: E(f'GAME.P.feet = {q[2]} - 1.62')
    def bild(name, *q): blick(*q); lib.shot(pg, OUT, name + SUF)
    def warte(s=0.6): time.sleep(s); steps(14)   # (0.7 s of the game: the long grass waits until a thing lies still)
    def uhr(h):
        E(f"CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + {h} * 60; DN.update(true)"); lib.settle_light(pg)
    # the views of a type: T.ufer.karte [dt, a, h, dt2, a2, z, fov], else over the water, low
    def blick_auf(T, t, name):
        w, k = T['w'], T['karte']
        k = k or ([-3.0, 0.9, 0.75, 3.0, 0.2, -0.25, 48] if T['quer'] else [-0.35 * w - 0.9, -1.35, 0.72, 0.42 * w + 0.85, 1.35, -0.28, 40 + min(16, w * 3)])
        bild(name, t + k[0], *k[1:])
    try:
        E("KERN.scenario('gartenbau').run(); 0"); steps(4); E(HELP + '; 0')
        E("CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 10.6 * 60; DN.update(true)"); lib.settle_light(pg)
        A = J('GBUFER.abschnitt()'); print('ABSCHNITT', json.dumps(A), flush=True)
        F = sorted([q for q in A['frei'] if q[1] - q[0] > 4.4], key=lambda q: q[0]); t1, t2 = (F[0][0] + F[0][1]) / 2, (F[-1][0] + F[-1][1]) / 2
        TYP = J("GBKAT.TYPEN.filter(T => T.ufer).map(T => ({ id: T.id, w: T.def.w, d: T.def.d, quer: T.ufer.quer || '', karte: T.ufer.karte || null }))")
        if BILDER:
            for _ in range(24): E('GAME.step(0.3)')   # the brook's own edge first: it is on every card
            for T in [q for q in TYP if (not NUR or q['id'] in NUR) and q['id'] != 'ufer-lichter']:
                # (bench and stump under the old trees, the rest in the sun)
                i = E(f"NB.setze('{T['id']}', {t1 if T['id'] in ('ufer-bank', 'ufer-wurzel') else t2}, {{}}, 1.6)"); warte(); q = J(f'NB.lage({i})')
                blick_auf(T, q['t'], 'gross-' + T['id']); d = E('NB.karte()'); open(os.path.join(OUT, 'bau-' + T['id'] + '.jpg'), 'wb').write(base64.b64decode(d.split(',')[1])); print('karte', T['id'], len(d), json.dumps(q), flush=True)
                E(f'GBAU.remove({i})'); warte(0.2)
            for V in [q for q in J("GGBACH.gruppen().map(V => ({ id: V.id, breit: V.ufer.breit }))") if not NUR and q['id'] != 'bach-abend']:
                ids = J(f"GBAU.addGroup('{V['id']}', ...STREAM.wpt({t2}, STREAM.cOff({t2}) + 3))"); warte(); steps(6); m = sum(J(f'NB.lage({i})')['t'] for i in ids) / len(ids)
                bild('gross-' + V['id'], m - 4.3, -1.45, 1.0, 4.6, 1.15, -0.3, 54); d = E('NB.karte()'); open(os.path.join(OUT, 'vorlage-' + V['id'] + '.jpg'), 'wb').write(base64.b64decode(d.split(',')[1])); print('karte', V['id'], len(d), flush=True)
                for i in ids: E(f'GBAU.remove({i})')
                warte(0.2)
            # what is made for the evening has its picture taken in the evening: the lights along the brook, the evening corner
            uhr(22.2); E(HELP + '; 0')
            for vid in ('ufer-lichter', 'bach-abend'):
                if NUR and vid not in NUR: continue
                if vid == 'ufer-lichter': ids, name, w = [E(f"NB.setze('{vid}', {t2}, {{}}, 1.6)")], 'bau-', (-4.4, 0.25, 0.7, 4.5, 0.05, -0.42, 46)
                else: ids, name, w = J(f"GBAU.addGroup('{vid}', ...STREAM.wpt({t2}, STREAM.cOff({t2}) + 3))"), 'vorlage-', (-4.6, -1.35, 0.9, 5.0, 1.45, -0.3, 54)
                warte(); steps(16); m = sum(J(f'NB.lage({i})')['t'] for i in ids) / len(ids)
                bild('gross-' + vid, m + w[0], *w[1:]); d = E('NB.karte()'); open(os.path.join(OUT, name + vid + '.jpg'), 'wb').write(base64.b64decode(d.split(',')[1])); print('karte', vid, len(d), flush=True)
                for i in ids: E(f'GBAU.remove({i})')
                warte(0.2)
            ck('a card for every type', all(os.path.getsize(os.path.join(OUT, 'bau-' + T['id'] + '.jpg')) > 6000 for T in TYP if not NUR or T['id'] in NUR), str(len(TYP)))
        elif ABEND:
            ID = {T['id']: T for T in TYP}
            def setz(id, t, o=None): i = E(f"NB.setze('{id}', {t}, {json.dumps(o or {})}, 2)"); warte(); return i
            # ---------------- by day: nothing of the lights is drawn ----------------
            ib = setz('ufer-bank', t2); q = J(f'NB.lage({ib})'); il = setz('ufer-lichter', t1); ql = J(f'NB.lage({il})'); steps(12)
            r = J('({ n: GGBACHLICHT.S.lampen, an: GGBACHLICHT.S.an, da: GAME.scene.getObjectByName("ufer:schein").visible })'); ck('by day the candles are there and nothing of their light is drawn', r['n'] >= 8 and r['an'] < 0.05 and not r['da'], json.dumps(r))
            # ---------------- a seat at the water ----------------
            E(f"(() => {{ const L = GB3D.LIVE.get({ib}), n = L.B.extra.ufer.sitze[0], p = GB3D.toSite(L.r, n.x, n.y + 0.55), P = GAME.P; GAME.setView3 && GAME.setView3(false); P.mode = 'walk'; P.x = p[0]; P.y = p[1]; P.feet = KERN.ground(p[0], p[1]); P.yaw = P.body = 0; P.pitch = 0; }})()"); steps(10)
            a = J("KERN.acts().filter(a => /^ufer:sitz/.test(a.id)).map(a => [a.id, typeof a.label === 'function' ? a.label() : a.label])"); ck('the bench and the seat stone offer a seat', len([q0 for q0 in a if q0[1] and q0[1].startswith('Hinsetzen')]) == 3, json.dumps(a, ensure_ascii=False))
            E("KERN.acts().find(a => /^ufer:sitz/.test(a.id)).run()"); steps(20); sz = J('({ da: !!PLAY.seat, x: GAME.P.x, y: GAME.P.y, yaw: GAME.P.yaw, zonen: !!(window.GGZONEN && GGZONEN.zustand().sichtbar) })'); ck('one sits down, the look goes to the water, the colours of the plan are gone', sz['da'] and not sz['zonen'], json.dumps(sz)); lib.shot(pg, OUT, '5_auf_der_bank'); E("PLAY.stand ? PLAY.stand() : PLAY.leave && PLAY.leave()"); steps(4)
            # ---------------- over the bridge and the stones ----------------
            for id, t in (('ufer-bruecke', t2), ('ufer-tritte', t2)):
                E(f'GBAU.remove({ib})'); ib = setz(id, t); r = J(f"(() => {{ const L = GB3D.LIVE.get({ib}), out = []; let f = KERN.ground(...GB3D.toSite(L.r, 0, -L.B.foot.hy - 0.6)); for (let y = -L.B.foot.hy - 0.6; y <= L.B.foot.hy + 0.6; y += 0.06) {{ const p = GB3D.toSite(L.r, 0.03, y); f = GAME.floorAt(p[0], p[1], f); out.push(+f.toFixed(3)); }} return out; }})()")
                ck(id + ': one walks over it, dry' if id == 'ufer-bruecke' else id + ': one walks from stone to stone', min(r) > (-0.2 if id == 'ufer-bruecke' else -0.9) and max(abs(r[k + 1] - r[k]) for k in range(len(r) - 1)) < 0.42, json.dumps(r[::3]))
            # ---------------- the evening ----------------
            E(f'GBAU.remove({ib}); GBAU.remove({il})'); warte(0.2)
            for name, h in (('daemmerung', 21.5), ('nacht', 22.6)):
                uhr(h); E(HELP + '; 0')
                il = setz('ufer-lichter', t2); steps(14); ql = J(f'NB.lage({il})'); r = J('({ n: GGBACHLICHT.S.lampen, an: GGBACHLICHT.S.an, da: GAME.scene.getObjectByName("ufer:schein").visible, quads: GGBACHLICHT.S.quads, kaefer: GGBACHLICHT.S.kaefer, tag: Math.round(GBKARTEN.doy()) })')
                if name == 'nacht': ck('by night they burn', r['an'] > 0.9 and r['da'], json.dumps(r)); ck('glow-worms in their weeks, else none', (r['kaefer'] > 0) == (160 < r['tag'] < 214), json.dumps(r))
                bild('6_lichter_' + name, ql['t'] - 3.1, 1.35, 0.95, 2.6, -0.45, -0.5, 52); bild('6_lichter_nah_' + name, ql['t'] - 1.5, 1.7, 0.5, 1.4, -0.35, -0.55, 50); bild('6_lichter_laengs_' + name, ql['t'] - 4.6, 0.25, 0.7, 4.6, 0.0, -0.5, 46); E(f'GBAU.remove({il})'); warte(0.2)
                for id in ('ufer-bank', 'ufer-bruecke', 'ufer-tritte', 'ufer-stufe', 'ufer-rad', 'ufer-traenke'):
                    if id not in ID or (name == 'daemmerung' and id != 'ufer-bank'): continue
                    i = setz(id, t2); steps(12); blick_auf(ID[id], J(f'NB.lage({i})')['t'], '7_' + id[5:] + '_' + name); E(f'GBAU.remove({i})'); warte(0.2)
            k1 = J('NB.kosten()'); print('KOSTEN nachts', json.dumps(k1), flush=True); bild('9_nur_bach_nacht', t2 - 5.2, 2.6, 1.3, 5.6, 0.5, -0.45, 55); bild('9_nur_bach_ufer_nacht', t2 - 3.4, 0.2, 0.55, 5, 0.1, -0.5, 52)
            # ---------------- a whole corner with one click: from the far bank, along the brook, from the meadow, at night and in the evening sun ----------------
            for name, h in (('nacht', 22.6), ('abendsonne', 19.9)):
                uhr(h)
                for v in ('bach-abend', 'bach-kinder'):
                    n0 = E('GBAU.state.items.length'); ids = J(f"GBAU.addGroup('{v}', ...STREAM.wpt({t2}, STREAM.cOff({t2}) + 3))"); warte(); steps(20); T0 = [J(f'NB.lage({i})') for i in ids]
                    if name == 'nacht': ck(v + ': one click sets the whole corner at the bank, side by side', len(ids) == len(J(f"GBKAT.vorlage('{v}').items")) and all(abs(q['a'] - q['soll']) < 0.06 and q['weiter'] < 0.02 for q in T0) and all(T0[k + 1]['t'] - T0[k]['t'] > 1 for k in range(len(T0) - 1)), json.dumps(T0))
                    m = sum(q['t'] for q in T0) / len(T0); bild('8_' + v[5:] + '_ufer_' + name, m - 4.6, -1.35, 0.9, 5.2, 1.0, -0.3, 56); bild('8_' + v[5:] + '_laengs_' + name, m - 5.4, 0.75, 0.95, 6.5, 0.3, -0.5, 54)
                    for i in ids: E(f'GBAU.remove({i})')
                    warte(0.2)
        else:
            # ---------------- the brook's own edge along the garden ----------------
            # (v26-fluss: the stretches are built one after the other, each part by part, a few ms a picture – looked at once no new one has come for a while)
            n0, still = -1, 0
            for _ in range(400):
                E('GAME.step(0.3)'); n1 = J('GGBACHRAND.S.stuecke'); still = still + 1 if n1 == n0 else 0; n0 = n1
                if n1 >= 2 and still >= 24: break
            r = J('GGBACHRAND.S'); print('RAND', json.dumps(r), flush=True); ck('the edge of the brook is there: a few stretches, not too dear', r['stuecke'] >= 2 and 12000 < r['tris'] < 70000, json.dumps(r))
            E('GGBACHRAND.schalte(false)'); steps(3); kk = J('NB.kosten()'); E('GGBACHRAND.schalte(true)')
            for _ in range(24): E('GAME.step(0.3)')
            E('NB.ruhig()'); k0 = J('NB.kosten()'); print('KOSTEN Rand', json.dumps({'ohne': kk, 'mit': k0}), flush=True); bild('0_heute_quer', t1 + 1.6, -1.5, 0.95, -1.6, 1.5, -0.4, 55); bild('0_heute_laengs', t2 - 5.5, 3.6, 1.55, 6, 0.8, -0.6, 52)
            # ---------------- every type set by hand somewhere near: it springs to the bank ----------------
            for n, T in enumerate(TYP):
                i = E(f"NB.setze('{T['id']}', {t1 if n % 2 else t2}, {{}}, {3.6 if n % 3 else -0.4})"); warte(); q = J(f'NB.lage({i})')
                ck(f"{T['id']}: at its place at the brook, its front to the water, and it stays there", bool(i) and abs(q['a'] - q['soll']) < 0.06 and abs(q['laengs']) < 0.06 and q['vorn'] > 0.99 and q['weiter'] < 0.02, json.dumps(q))
                ck(f"{T['id']}: clear of the crossings and of today's steps", any(p[0] - 0.05 <= q['t'] - q['h'] and q['t'] + q['h'] <= p[1] + 0.05 for p in A['frei']), json.dumps([q['t'], q['h']]))
                r = J(f'NB.stand({i})')
                ck(f"{T['id']}: its stones and plants stand on the bank as it is", all(v['schweben'] <= max(3, v['teile'] * 0.04) for m, v in r.items() if m in ('u_stein', 'u_gruen')), json.dumps(r))
                if not T['quer']: ck(f"{T['id']}: no stone over the middle of the water", all(v['mitte'] > 0.02 for m, v in r.items() if m == 'u_stein'), json.dumps({m: v['mitte'] for m, v in r.items()}))
                inf = J(f"(q => ({{ tris: q.tris, meshes: q.meshes }}))(GB3D.info({i}))"); print('DING', T['id'], json.dumps(inf), flush=True)
                ck(f"{T['id']}: not too dear to draw", inf['tris'] < 34000 and inf['meshes'] <= 9, json.dumps(inf))
                if not ZEICHNUNG or T['quer']: blick_auf(T, q['t'], '3_' + T['id'][5:]); bild('4_' + T['id'][5:] + '_wiese', q['t'] - 1.9, 4.4, 1.62, 1.9, 0.6, -0.5, 52)
                E(f'GBAU.remove({i})'); warte(0.1)
            ck('the picture of the plants is painted', E('GBUFERMAT.S.fertig'), J('GBUFERMAT.S'))
            i1 = E(f"NB.setze('ufer-steingarten', {t1}, {{}}, 2)"); warte(); i2 = E(f"NB.setze('ufer-kraeuter', {t2}, {{}}, 2)"); warte(); E('NB.ruhig()'); q1, q2 = J(f'NB.lage({i1})')['t'], J(f'NB.lage({i2})')['t']
            k1 = J('NB.kosten()'); print('KOSTEN', json.dumps({'vorher': k0, 'nachher': k1}), flush=True); ck('two new shader programs and the lights, no more', k1['progs'] - k0['progs'] <= 4, json.dumps([k0['progs'], k1['progs']]))
            bild('1_steingarten_quer', q1 + 1.7, -1.5, 0.9, -1.9, 1.5, -0.45, 56); bild('1_steingarten_nah', q1 + 1.2, 0.55, -0.1, -1.4, 1.6, -0.4, 50); bild('1_steingarten_wiese', q1 - 2.4, 4.6, 1.6, 2.4, 1.0, -0.5, 50)
            bild('2_kraeuter_quer', q2 - 1.7, -1.5, 0.9, 1.9, 1.5, -0.3, 56); bild('2_kraeuter_nah', q2 - 1.2, 0.3, 0.1, 1.3, 1.4, -0.25, 50); bild('2_kraeuter_wiese', q2 + 2.2, 4.7, 1.6, -2.2, 1.3, -0.4, 50)
            E(f"GBAU.setOpt({i1}, 'licht', 'schatten'); GBAU.setOpt({i1}, 'stein', 'grau')"); warte(); bild('1_schatten_quer', q1 + 1.7, -1.4, 0.8, -1.9, 1.5, -0.45, 52)
            W = J("GBAU.warnings.filter(w => /^ufer/.test(w.k)).map(w => [w.k, w.text])"); ck('the adviser: how it is built, the bed stays free', len(W) >= 2, json.dumps(W, ensure_ascii=False))
            ok, rep = lib.check_gl(pg, 16); ck('no shader with more than 16 textures, none broken', ok, json.dumps({k: rep[k] for k in ('programs', 'maxFrag', 'maxVert', 'bad', 'broken')}))
    except Exception as ex:
        import traceback; traceback.print_exc(); ck('ran through', False, repr(ex)[:300])
    ck.errors(errs)
    ck.done()
