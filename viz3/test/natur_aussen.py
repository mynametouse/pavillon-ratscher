# natur-aussen (Falko, 22.12.2026: „mehr Interieur, Exterieur, Gartengestaltungsmöglichkeiten aller Couleur … möglichst sehr realistisch“, „wirklich
# schöne kleine Details“): the things for outside of gg/gg_dinge_licht.js, _feuer.js, _sitz.js … set on the lawn of the garden as a visitor sets them,
# each a thing of its own ('ding'): it loads, throws a shadow, has its soft shade on the ground, keeps its triangles; lamps that come on at dusk do,
# torches are lit with E, a fire is laid and lit and lights its surroundings, one sits down. And the pictures to look at – by day and in the evening,
# from near and as a corner of the garden: out/natur_aussen/*.jpg.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9212 --serve natur_aussen
#   … --serve natur_aussen:schwedenfeuer,steinbank      only these things (their pictures)
#   … --serve natur_aussen:neu=licht+feuer              only the things of these kinds
import sys, os, time, json, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
ARG = sys.argv[2] if len(sys.argv) > 2 else ''
OUT = lib.out('natur_aussen')
ck = lib.Checks('natur_aussen')
W, H = 960, 640

HELF = """window.NA = {
  dinge: () => GGDINGE.liste.filter(d => d.neu),
  // a thing alone in the garden, as gg/gg_einrichten.js sets it; its front looks to the compass direction `front`
  setz(d, x, y, front) { const m = GBINNEN.ding(d).mass, r1 = v => Math.round(v * 10) / 10;
    return GBAU.add('ding', r1(x), r1(y), { az: (((Math.round(front) + 90) % 360) + 360) % 360, o: { w: r1(Math.max(0.3, m[0] + 0.2)), d: r1(Math.max(0.3, m[2] + 0.2)), h: r1(Math.max(0.2, m[1])), moebel: [{ d, x: 0, y: 0, az: 90 }] } }); },
  zu: (x, y, tx, ty) => (Math.atan2(tx - x, ty - y) * 180) / Math.PI,
  // the freest spot of the lawn: far from buildings, trees, paths, the brook and the boundary
  frei() { const S = GPLAN.site(), R = GPLAN.RULES, b = S.boundary; let best = null;
    const P = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const p of b) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    for (let x = x0; x <= x1; x += 0.5) for (let y = y0; y <= y1; y += 0.5) { if (!R.inPoly([x, y], b)) continue;
      let d = 1e9; for (let i = 0; i < b.length; i++) { const p = b[i], q = b[(i + 1) % b.length], L = P(p, q) || 1, t = Math.max(0, Math.min(1, ((x - p[0]) * (q[0] - p[0]) + (y - p[1]) * (q[1] - p[1])) / (L * L))); d = Math.min(d, Math.hypot(x - p[0] - t * (q[0] - p[0]), y - p[1] - t * (q[1] - p[1])) - 0.5); }
      for (const h of S.buildings) for (let i = 0; i < h.foot.length; i++) { const p = h.foot[i], q = h.foot[(i + 1) % h.foot.length], L = P(p, q) || 1, t = Math.max(0, Math.min(1, ((x - p[0]) * (q[0] - p[0]) + (y - p[1]) * (q[1] - p[1])) / (L * L))); d = Math.min(d, Math.hypot(x - p[0] - t * (q[0] - p[0]), y - p[1] - t * (q[1] - p[1]))); if (R.inPoly([x, y], h.foot)) d = -1; }
      for (const t of S.trees) d = Math.min(d, P([x, y], [t.x ?? t[0], t.y ?? t[1]]) - 0.6);
      if (S.brook) d = Math.min(d, S.brook(x, y) - 1.5);
      if (!best || d > best[2]) best = [x, y, +d.toFixed(2)]; }
    return best; },
  // a look at (x, y, z) from the compass direction `von`, `el` degrees above, r metres away
  blick(x, y, z, von, el, r, fov) { const a = (von * Math.PI) / 180, e = (el * Math.PI) / 180, X = x + Math.sin(a) * Math.cos(e) * r, Y = y + Math.cos(a) * Math.cos(e) * r, Z = z + Math.sin(e) * r;
    window.FOVX = fov; GAME.view(X, Y, Math.max(Z, (KERN.ground(X, Y) || 0) + 0.12), (von + 180) % 360, (-Math.atan2(Z - z, Math.hypot(X - x, Y - y)) * 180) / Math.PI, fov); DIRTY.shadow = true; DIRTY.frame = true; },
  zeit(h) { CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + h * 60; DN.update(true); },
  progs: () => (GAME.R.info.programs || []).length,
  sig: mt => [mt.type, !!mt.map, !!mt.normalMap, !!mt.roughnessMap, !!mt.metalnessMap, !!mt.aoMap, !!mt.emissiveMap, !!mt.alphaMap, !!mt.transparent, mt.alphaTest > 0, !!mt.vertexColors, mt.side, JSON.stringify(mt.userData.svDim || null), JSON.stringify(mt.userData.grime || null), !!mt.userData.svPatched, !!mt.flatShading].join('|'),
  arten(ohne) { const s = {}; GAME.scene.traverse(o => { if (!o.isMesh) return; let g = o; while (g && !(g.name && g.name.startsWith('gginnen:'))) g = g.parent; if (!!g === !!ohne) return; for (const m of [].concat(o.material)) if (m) s[NA.sig(m)] = (m.name || m.type) + (m.transparent ? ' transp' : '') + (m.side === 2 ? ' double' : ''); }); return s; },
}; 0"""


def main():
    with lib.browser() as b:
        errs = []
        pg = lib.page(b, W, H, errs, tier=os.environ.get('TIER', 'mittel'))
        lib.boot(pg, port, '?gg&lage=echt')
        E = pg.evaluate
        J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

        def steps(n=4, dt=0.05):
            for _ in range(n):
                E(f"GAME.step({dt})")

        def warte(cond, s=60):
            t0 = time.time()
            while time.time() - t0 < s:
                steps(2)
                if E(f"!!({cond})"):
                    return True
                time.sleep(0.3)
            return False

        try:
            E("localStorage.removeItem('pav-gbau-v1')")
            E("KERN.scenario('gartenbau').run()")
            steps(10)
            time.sleep(1.0)
            E(HELF)
            E("NA.zeit(15.3); CLOCK.setRate && CLOCK.setRate('stop')")
            lib.settle_light(pg)
            E("for (const it of GBAU.state.items.slice()) GBAU.remove(it.id); GAME.setView3 && GAME.setView3(false)")
            steps(4)
            alle = J("NA.dinge().map(d => ({ id: d.id, name: d.name, kat: d.kat, mass: d.mass, klein: !!d.klein, daemmer: !!d.daemmer, wand: !!d.wand, nutzen: (d.nutzen || []).map(n => n.art) }))")
            if ARG.startswith('neu='):
                k = ARG[4:].split('+')
                nur = [d for d in alle if d['kat'] in k]
            elif ARG:
                nur = [d for d in alle if d['id'] in ARG.split(',')]
            else:
                nur = alle
            C = J("NA.frei()")
            print('the freest spot', C, '· things', len(alle), '· pictures of', len(nur), flush=True)
            X, Y = C[0], C[1]
            GZ = E(f"KERN.ground({X}, {Y}) || 0")
            vorher = J("NA.arten(true)")
            p0 = E("NA.progs()")

            # ---- every thing alone: it loads, is as big as it says, throws a shadow, sits on the ground; a picture from near ----
            schlecht, tris, neu_art = [], {}, {}
            for d in nur:
                iid = E(f"NA.setz('{d['id']}', {X}, {Y}, 200)")
                ok = warte(f"(() => {{ const i = GGINNEN.info({iid}); return i && i.n === 1 && i.da === 1; }})()", 40)
                r = J(f"""(() => {{ const L = GB3D.LIVE.get({iid}), t = GGINNEN.dinge({iid})[0], i = GGINNEN.info({iid}); let sch = 0; if (t && t.g) t.g.traverse(m => {{ if (m.isMesh && m.castShadow) sch++; }});
                    return {{ da: i ? i.da : 0, tris: i && i.tris, meshes: i && i.meshes, sch, echt: L.group.children.filter(c => c.userData && c.userData.echt).length, name: L.B.facts.name }}; }})()""")
                tris[d['id']] = r['tris']
                gross = max(d['mass']) >= 0.3
                if not ok or r['name'] != d['name'] or (gross and not r['sch']) or (d['mass'][1] > 0.12 and gross and not r['echt']):
                    schlecht.append([d['id'], ok, r])
                neu = J("NA.arten(false)")
                neu_art.update({k: v + ' (' + d['id'] + ')' for k, v in neu.items() if k not in vorher and k not in neu_art})
                m = d['mass']
                rad = math.hypot(m[0], m[1], m[2]) / 2
                E(f"NA.blick({X}, {Y}, {GZ} + {m[1] * 0.48}, {200 + 32}, {14 if m[1] > 0.5 else 26}, {rad / math.sin(math.radians(17)) * 0.98 + 0.05}, 34)")
                lib.shot(pg, OUT, 't_' + d['id'])
                E(f"GBAU.remove({iid})")
                steps(2)
            ck('every thing stands on the lawn: loaded, called by its name, with its shadow and its soft shade on the ground', not schlecht, json.dumps(schlecht)[:900])
            print('TRIS', json.dumps(tris), 'sum', sum(v or 0 for v in tris.values()), flush=True)
            print('NEWMAT', len(neu_art), json.dumps(neu_art)[:1500], flush=True)
            if nur is not alle:
                return

            # ---- a corner of the garden as somebody would make it: chairs round a fire, a string of lights behind, lanterns, a lounger aside ----
            ecke = [
                ('feuerkorb', 0, 0, 200), ('lehnsessel', -1.55, -1.0, None), ('lehnsessel', -0.35, -1.9, None), ('sitzkloetze', 1.5, -1.0, None), ('stammbank', 0.5, 1.75, None),
                ('lichterkette-pfosten', -0.2, 2.9, 180), ('laterne-haken', -2.4, 0.6, 180), ('laternen-gruppe', -1.0, -2.75, 200), ('fackeln', 3.0, 1.2, 180), ('leuchtkugeln', -3.1, -1.6, 200),
                ('schwedenfeuer', 3.1, -1.4, 200), ('wegleuchten', 0.4, -3.7, 180),
            ]
            ids = {}
            for i, (d, dx, dy, fr) in enumerate(ecke):
                f = fr if fr is not None else E(f"NA.zu({X + dx}, {Y + dy}, {X}, {Y})")
                ids[d + ('' if d not in ids else str(i))] = E(f"NA.setz('{d}', {X + dx}, {Y + dy}, {f})")
            warte("GBAU.state.items.every(it => { const i = GGINNEN.info(it.id); return i && i.da === i.n; })", 60)
            steps(6)
            for n, (von, el, r, z, fov) in {'a': (205, 9, 8.5, 0.9, 50), 'b': (250, 5, 6.0, 0.8, 52), 'c': (160, 24, 12.0, 0.5, 42)}.items():
                E(f"NA.blick({X}, {Y}, {GZ} + {z}, {von}, {el}, {r}, {fov})")
                steps(1)
                E(f"NA.blick({X}, {Y}, {GZ} + {z}, {von}, {el}, {r}, {fov})")
                lib.shot(pg, OUT, 'e_tag_' + n)
            ri = J("({ calls: GAME.R.info.render.calls, tris: GAME.R.info.render.triangles })")
            print('CORNER by day', json.dumps(ri), 'programs', p0, '→', E('NA.progs()'), flush=True)

            # ---- dusk: what is solar comes on by itself, what burns waits for a hand ----
            E(f"GAME.P.mode = 'walk'; GAME.P.x = {X - 0.3}; GAME.P.y = {Y - 2.9}")
            E("NA.zeit(21.95)")
            lib.settle_light(pg)
            E(f"GBAU.view('walk'); GAME.P.x = {X - 0.3}; GAME.P.y = {Y - 2.9}; GAME.P.feet = {GZ}; GAME.P.yaw = 5; GAME.P.pitch = -8")
            steps(20)
            la = J("GBAU.state.items.map(it => ({ d: it.o.moebel[0].d, an: (GGNUTZEN.lampen(it.id)[0] || {}).an }))")
            an = {q['d']: q.get('an') for q in la}
            sol = [d['id'] for d in alle if d['daemmer'] and d['id'] in an]
            ck('at dusk the solar lamps come on by themselves, torches and candles wait for a hand',
               sol and all(an[k] for k in sol) and an.get('fackeln') is False and an.get('laternen-gruppe') is False, json.dumps(an))
            # the torches with E
            f = ids['fackeln']
            E(f"(() => {{ const P = GAME.P; P.x = {X + 3.0}; P.y = {Y + 1.2 - 0.75}; P.feet = {GZ}; P.yaw = 0; P.body = 0; P.pitch = -5; }})()")
            steps(8)
            lbl = E("PLAY.best ? PLAY.best.label() : null")
            pg.keyboard.press('e')
            steps(8)
            ck('E lights the torches', bool(lbl) and 'Fackeln' in str(lbl) and E(f"(GGNUTZEN.lampen({f})[0] || {{}}).an === true"), f"label {lbl}")
            E(f"for (const it of GBAU.state.items) for (const l of GGNUTZEN.lampen(it.id)) GGNUTZEN.schalte(l.key, true)")
            # the fire: lay wood, light it
            fk = [k for k in J("[...GGFEUER.Q.keys()]")]
            for k in fk:
                E(f"GGFEUER.einlegen('{k}'); GGFEUER.anzuenden('{k}')")
            steps(30)
            fe = J(f"""(() => {{ const t = GGINNEN.dinge({ids['feuerkorb']})[0]; let fl = 0, lo = 0; t.g.traverse(m => {{ if (m.userData.flamme && m.visible) {{ fl++; if (m.userData.schein === 'lohe') lo++; }} }});
                return {{ n: GGFEUER.Q.size, brennt: [...GGFEUER.Q.values()].filter(q => q.brennt).length, fl, lo, an: GGSCHEIN.S.an, t: GGSCHEIN.U.uT.value }}; }})()""")
            ck('the fires burn: flames and their shine are drawn and move', fe['brennt'] == fe['n'] >= 2 and fe['lo'] >= 1 and fe['fl'] >= 2 and fe['t'] > 0, json.dumps(fe))
            E(f"GAME.P.x = {X - 0.2}; GAME.P.y = {Y - 1.1}; GAME.P.feet = {GZ}")
            steps(10)
            li = J("({ cur: GARTEN.cur(), i: +GARTEN.light.intensity.toFixed(2), d: +GARTEN.light.distance.toFixed(1), p: [GARTEN.light.position.x, -GARTEN.light.position.z] })")
            ck('the garden\'s one light goes to the fire one stands at', bool(li['cur']) and li['i'] > 0.5 and math.hypot(li['p'][0] - X, li['p'][1] - Y) < 0.8, json.dumps(li))
            for n, (von, el, r, z, fov) in {'a': (205, 9, 8.5, 0.9, 50), 'b': (250, 5, 6.0, 0.8, 52), 'c': (160, 24, 12.0, 0.5, 42), 'd': (190, 6, 3.4, 0.7, 50)}.items():
                E(f"NA.blick({X}, {Y}, {GZ} + {z}, {von}, {el}, {r}, {fov})")
                lib.shot(pg, OUT, 'e_abend_' + n)
            print('CORNER in the evening', json.dumps(J("({ calls: GAME.R.info.render.calls, tris: GAME.R.info.render.triangles, programs: NA.progs() })")), flush=True)
            E("NA.zeit(23)")
            lib.settle_light(pg)
            steps(4)
            E(f"NA.blick({X}, {Y}, {GZ} + 0.9, 205, 9, 8.5, 50)")
            lib.shot(pg, OUT, 'e_nacht_a')
            ok, rep = lib.check_gl(pg)
            ck('every shader program within 16 textures, none broken', ok, json.dumps({k: rep[k] for k in ('programs', 'maxFrag', 'bad', 'broken')})[:300])

            # ---- one sits down in the armchair ----
            E("NA.zeit(17)")
            lib.settle_light(pg)
            s = ids['lehnsessel']
            pl = J(f"(() => {{ const L = GB3D.LIVE.get({s}), n = GBINNEN.nutzenR(L.B.innen.raum, L.B.innen.liste)[0], p = GB3D.toSite(L.r, n.x, n.y); return {{ x: p[0], y: p[1], eye: n.eye, yaw: (n.yaw + L.it.az - 90 + 720) % 360 }}; }})()")
            a = math.radians(pl['yaw'])
            E(f"(() => {{ const P = GAME.P; GBAU.view('walk'); P.x = {pl['x'] + math.sin(a) * 0.8}; P.y = {pl['y'] + math.cos(a) * 0.8}; P.feet = {GZ}; P.yaw = {(pl['yaw'] + 180) % 360}; P.body = P.yaw; P.pitch = -20; }})()")
            steps(8)
            lbl = E("PLAY.best ? PLAY.best.label() : null")
            pg.keyboard.press('e')
            steps(12)
            se = J("PLAY.seat ? { kind: PLAY.seat.kind, eye: +PLAY.seat.eye.toFixed(2) } : null")
            ck('E sits down in the armchair', bool(lbl) and 'Hinsetzen' in str(lbl) and bool(se) and se['kind'] == 'sit', f"label {lbl} seat {json.dumps(se)}")
            lib.shot(pg, OUT, 'e_sitzt')

            # ---- the evening from near: every thing that shines or burns, lit ----
            E("if (PLAY.seat && PLAY.stand) PLAY.stand(); for (const it of GBAU.state.items.slice()) GBAU.remove(it.id); NA.zeit(21.95)")
            lib.settle_light(pg)
            for d in alle:
                if not ({'licht', 'feuer'} & set(d['nutzen'])):
                    continue
                iid = E(f"NA.setz('{d['id']}', {X}, {Y}, 200)")
                warte(f"(() => {{ const i = GGINNEN.info({iid}); return i && i.da === 1; }})()", 40)
                m = d['mass']
                E(f"GBAU.view('walk'); GAME.P.x = {X}; GAME.P.y = {Y - m[2] / 2 - 1.6}; GAME.P.feet = {GZ}")
                steps(9)
                E(f"for (const l of GGNUTZEN.lampen({iid})) GGNUTZEN.schalte(l.key, true); for (const [k, q] of GGFEUER.Q) if (q.id === {iid}) {{ GGFEUER.einlegen(k); GGFEUER.anzuenden(k); }}")
                steps(12)
                rad = math.hypot(m[0], m[1], m[2]) / 2
                E(f"NA.blick({X}, {Y}, {GZ} + {m[1] * 0.48}, {200 + 32}, {14 if m[1] > 0.5 else 26}, {rad / math.sin(math.radians(17)) * 1.15 + 0.2}, 34)")
                lib.shot(pg, OUT, 'l_' + d['id'])
                E(f"GBAU.remove({iid})")
                steps(3)
            ck('nothing burns on when all is taken away', E("(GAME.step(0.4), GAME.step(0.4), GGSCHEIN.S.an)") == 0, E("GGSCHEIN.S.an"))
        except Exception as ex:
            import traceback
            traceback.print_exc()
            ck('the test ran to its end', False, repr(ex)[:300])
            try:
                lib.shot(pg, OUT, 'x_fehler')
            except Exception:
                pass
        ck.errors(errs, ignore=('Texture marked for update', 'Failed to load resource'))


main()
sys.exit(ck.done())
