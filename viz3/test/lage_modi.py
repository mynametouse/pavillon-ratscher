# lage (22.12.2026): every mode and longer path once with the garden at its real place (?lage=echt, for everybody the usual state on the site): does a
# mode start and end without a page error, is no number NaN, does nothing stand in the brook or in a house, can every place of the garden be reached
# on foot from the gate, do car and tractor get out of the garden and back, does the mower mow, do people and animals keep clear of houses and
# water. Sections (optional second argument, comma-separated): orte, gang, nacht, auto, maehen, leben, garten, oben, zukunft, werkstatt, zombie,
# grenzland; „alt“ among them loads the garden as it was drawn (to see what was like that before).
#   bash tools/browser_lock.sh python3 viz3/test/lage_modi.py 9131 orte,gang,nacht,auto,maehen
# Pictures in out/lage_modi/.
import sys, os, json, time, traceback
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
ALLE = ['orte', 'gang', 'nacht', 'auto', 'maehen', 'leben', 'garten', 'oben', 'zukunft', 'werkstatt', 'zombie', 'grenzland']
ARG = sys.argv[2].split(',') if len(sys.argv) > 2 else []
ALT = 'alt' in ARG
WAS = [a for a in ARG if a in ALLE] or ALLE
OUT = lib.out('lage_modi')
ck = lib.Checks('lage_modi')
T0 = time.time()

HELP = r"""
window.__M = (() => {
  const R = v => +(+v).toFixed(2), F = (x, y, z = 0) => GAME.floorAt(x, y, z + 0.3);
  const haeuser = () => Object.keys(BUILD).filter(k => k !== 'garage' || window.PHASE > 0 /* the one at the south end, from phase 1 */).map(k => ({ k, r: GEOH.bldRects(BUILD[k]) })).filter(b => b.r.length);
  const ecken = r => GEOH.rectCorners(r), inR = (r, x, y, pad = 0) => GEOH.inRect(r, x, y, pad);
  const haus = (x, y, pad = 0) => { const b = haeuser().find(b => b.r.some(r => inR(r, x, y, pad))); return b ? b.k : null; };
  const wasser = (x, y) => { const [t] = STREAM.loc(x, y); return !!STREAM.inWater(x, y) && !(STREAM.quer && STREAM.quer(t)) && !STREAM.onBridge(x, y); };
  const graben = (x, y) => { const [t, o] = STREAM.loc(x, y); return t > STREAM.tLim[0] && t < STREAM.TE && Math.abs(o - STREAM.cOff(t)) < STREAM.WB + 0.15 && !(STREAM.quer && STREAM.quer(t)) && !STREAM.onBridge(x, y); };
  // everything in the scene without a number: matrices, bounding spheres (a picture is drawn before)
  const nan = () => { const o = []; GAME.scene.traverse(m => { if (o.length > 9) return; const e = m.matrixWorld.elements; for (let i = 0; i < 16; i++) if (!Number.isFinite(e[i])) { o.push((m.name || m.type) + ' Matrix'); return; } const g = m.geometry; if (g && g.boundingSphere && Number.isNaN(g.boundingSphere.radius)) o.push((m.name || m.type) + ' Kugel'); }); const P = GAME.P; if (![P.x, P.y, P.feet, P.yaw].every(Number.isFinite)) o.push('P'); for (const v of (window.VEH ? VEH.state() : [])) if (![v.x, v.y, v.z, v.psi].every(Number.isFinite)) o.push('VEH ' + v.id); return o; };
  // the way on foot: a grid of 0.3 m, the walker's own test of what is in the way (a body of 0.27 m), flooded from the gate
  const GR = 0.3, H = 46, N = Math.round(2 * H / GR) + 1; let FL = null;
  // put there, one small step of the walker's own physics (standing still it looks for no walls): does he get as far as on open ground?
  const frei = (x, y, z) => { const P = GAME.P; P.mode = 'walk'; P.x = x; P.y = y; P.feet = z; P.vz = 0; P.air = false; P.stance = 'stand'; P.yaw = 0; GAME.sim(1, 0, 0, 0.025); return Math.abs(P.x - x) < 0.02 && P.y - y > 0.01 && P.y - y < 0.12; };
  function flut() {
    const S = GAME.P, k0 = { x: S.x, y: S.y, f: S.feet }, von = new Int32Array(N * N).fill(-1), z = new Float32Array(N * N), q = [], g = __M.tor.garten;
    const id = (x, y) => Math.round((y + H) / GR) * N + Math.round((x + H) / GR), xy = i => [(i % N) * GR - H, Math.floor(i / N) * GR - H];
    const s = id(g[0], g[1]); von[s] = s; z[s] = F(g[0], g[1], 0); q.push(s);
    for (let h = 0; h < q.length; h++) { const i = q[h], [x, y] = xy(i); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a * GR, Y = y + b * GR; if (Math.abs(X) > H - 1 || Math.abs(Y) > H - 1) continue; const j = id(X, Y); if (von[j] >= 0) continue; const f = F(X, Y, z[i]); if (Math.abs(f - z[i]) > 0.42 || !frei(X, Y, f)) continue; von[j] = i; z[j] = f; q.push(j); } }
    FL = { von, z, id, xy, s, n: q.length }; Object.assign(S, { x: k0.x, y: k0.y, feet: k0.f }); return q.length;
  }
  function weg(x, y) { if (!FL) flut(); let b = -1, bd = 1.3; for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const j = FL.id(x + dx * GR, y + dy * GR); if (j < 0 || j >= N * N || FL.von[j] < 0) continue; const p = FL.xy(j), d = Math.hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; b = j; } } if (b < 0) return null; const W = []; for (let j = b; j !== FL.s; j = FL.von[j]) W.push(FL.xy(j)); W.push(FL.xy(FL.s)); return W.reverse(); }
  // walk that way with the walker's own steps: → [arrived, metres, seconds, where he stuck]
  function lauf(W, sek = 60) { const P = GAME.P; let i = 0, t = 0, m = 0, still = 0, lx = P.x, ly = P.y; const e = W[W.length - 1]; while (t < sek) { while (i < W.length - 1 && Math.hypot(W[i][0] - P.x, W[i][1] - P.y) < 0.55) i++; if (i >= W.length - 1 && Math.hypot(e[0] - P.x, e[1] - P.y) < 0.6) return { da: true, m: R(m), t: R(t) }; P.yaw = Math.atan2(W[i][0] - P.x, W[i][1] - P.y) * 180 / Math.PI; GAME.step(0.05, 1); t += 0.05; const d = Math.hypot(P.x - lx, P.y - ly); m += d; still = d < 0.01 ? still + 1 : 0; lx = P.x; ly = P.y; if (still > 40) break; } return { da: false, m: R(m), t: R(t), bei: [R(P.x), R(P.y)], zu: W[i].map(R), haus: haus(P.x, P.y, 0.4) }; }
  const T = STREAM.loc(...(STREAM.bridgeGardenEnd || [0, 0])), bt = T[0];
  const tor = { t: bt, garten: STREAM.wpt(bt, STREAM.cOff(bt) + STREAM.WT + 1.4), mitte: STREAM.wpt(bt, STREAM.cOff(bt)), weg: STREAM.pathPt(bt) };
  return { R, haeuser, haus, ecken, inR, wasser, graben, nan, flut, weg, lauf, tor, F, boden: () => { const P = GAME.P; return R(P.feet - F(P.x, P.y, P.feet)); } };
})(); 0
"""

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1200, 720, errs, tier='schnell')
    # a visitor who drove before 22.12.2026: his browser holds the car at its home of then
    pg.add_init_script("try { if (!localStorage.getItem('pav-veh-v1')) localStorage.setItem('pav-veh-v1', JSON.stringify({ lights: 'auto', car: [8.6, 33.4, 2.04] })); } catch (e) {}")
    lib.boot(pg, port, '?gg&bauphase=0' + ('' if ALT else '&lage=echt'))
    E = pg.evaluate
    J = lambda s: json.loads(E('JSON.stringify(' + s + ')') or 'null')
    steps = lambda secs, dt=0.05: E(f'for (let i = 0; i < {max(1, round(secs / dt))}; i++) GAME.step({dt})')
    shot = lambda n: lib.shot(pg, OUT, n + ('_alt' if ALT else ''))
    zeit = lambda m: (E(f'CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + {m}; DN.update(true)'), lib.settle_light(pg))
    E(HELP)
    E("document.querySelectorAll('#toast').forEach(e => e.style.visibility = 'hidden'); 0")
    ck("the garden lies where it is asked to", E('LAGE.an') != ALT and E('window.PHASE') == 0, json.dumps([E('LAGE.an'), E('LAGE.normal'), E('window.PHASE')]))

    def teil(name, f):
        """one section: its own errors, its own NaN, the time it took; a failure in it does not end the others"""
        n0, t = len(errs), time.time()
        print(f'--- {name}', flush=True)
        try: f()
        except Exception as ex: traceback.print_exc(); ck(f'{name}: ran through', False, repr(ex)[:300])
        try: nan = J('__M.nan()')
        except Exception as ex: nan = [repr(ex)[:200]]
        neu = [e for e in errs[n0:] if '404' not in e and 'marked for update' not in e]
        ck(f'{name}: no page error, no NaN', not nan and not [e for e in neu if e.startswith('PAGEERR') or 'NaN' in e], json.dumps([nan, [e[:260] for e in neu[:4]]]))
        print(f'    {name}: {time.time() - t:.0f} s (at {time.time() - T0:.0f} s)', flush=True)

    c = J("(() => { const s = VEH.by.car.st, t = STREAM.loc(s.x, s.y); return { p: [s.x, s.y, s.psi].map(__M.R), t: __M.R(t[0] - STREAM.TB), o: __M.R(t[1]), schief: __M.R(((s.psi - Math.atan2(STREAM.U[0], STREAM.U[1])) * 180) / Math.PI) }; })()")
    ck('the car left at its old home stands ' + ('where it was left' if ALT else 'by the gate at the edge of the field, along the track, not across it'),
       c['p'] == [8.6, 33.4, 2.04] if ALT else c['o'] < -1.9 and abs(c['t']) < 6 and abs(c['schief']) < 6, json.dumps(c))

    def orte():
        zeit(13 * 60)
        # what stands where: houses, today's things, trees against the water; things and trees against houses
        r = J("""(() => { const o = { hausImBach: [], dingImBach: [], dingImHaus: [], baumImBach: [], baumImHaus: [] };
          for (const { k, r } of __M.haeuser()) for (const q of r) for (const p of [q.c, ...__M.ecken(q)]) if (__M.graben(p[0], p[1])) { o.hausImBach.push(k); break; }
          for (const h of HEUTE.values()) { const r = h.r0; if (!r) continue; const E = [r.c, ...__M.ecken(r)]; if (E.some(p => __M.graben(p[0], p[1]))) o.dingImBach.push(h.key); const w = __M.haus(r.c[0], r.c[1], -0.15); if (w) o.dingImHaus.push(h.key + ' in ' + w); }
          const T = (window.SITE.trees || []).map(GBLAGE.baum); T.forEach((t, i) => { if (!t || !(t[2] > 0)) return; if (__M.graben(t[0], t[1])) o.baumImBach.push(i); const w = __M.haus(t[0], t[1], 0); if (w) o.baumImHaus.push(i + ' in ' + w); }); return o; })()""")
        ck('no house, no thing of today and no tree stands in the brook', not r['hausImBach'] and not r['dingImBach'] and not r['baumImBach'], json.dumps(r))
        ck('no tree stands in a house', not r['baumImHaus'], json.dumps(r['baumImHaus'])); print('     things under a roof:', r['dingImHaus'], 'of', E('HEUTE.size'), flush=True)
        S = J("Object.entries(KERN.spots()).filter(([k, s]) => s.mode === 'walk' && s.pos).map(([k, s]) => [k, s.pos[0], s.pos[1], !!s.pav])")
        near = [s for s in S if abs(s[1]) < 60 and abs(s[2]) < 60 and not s[3]]; fern = [s[0] for s in S if s not in near and not s[3]]
        print('     near:', [s[0] for s in near], '· far:', fern, flush=True); bad = []
        for k, *_ in near:
            E(f"GAME.setPhase(0); GAME.go({json.dumps(k)})"); a = J("[GAME.P.x, GAME.P.y]"); E("GAME.step(0.1, 0.4); GAME.step(0.1, -0.4)")
            q = J("({ p: [GAME.P.x, GAME.P.y].map(__M.R), yaw: __M.R(GAME.P.yaw), ort: KERN.place(GAME.P.x, GAME.P.y, GAME.P.feet), haus: __M.haus(GAME.P.x, GAME.P.y), wasser: __M.wasser(GAME.P.x, GAME.P.y), boden: __M.boden() })")
            weit = ((a[0] - q['p'][0]) ** 2 + (a[1] - q['p'][1]) ** 2) ** 0.5; print('    ', k, json.dumps(q, ensure_ascii=False), flush=True)
            if weit > 0.35 or q['wasser'] or abs(q['boden']) > 0.3: bad.append([k, round(weit, 2), q])
            shot('ort_' + k)
        ck('at every place near the garden one stands free, on the ground, not in the water', not bad, json.dumps(bad, ensure_ascii=False))

    def gang():
        zeit(13 * 60)
        E("GAME.go('garten')"); n = E("__M.flut()"); print('     the garden on foot from the gate:', n, 'squares of 0.3 m', J("__M.tor"), flush=True)
        Z = J("Object.entries(KERN.spots()).filter(([k, s]) => s.mode === 'walk' && s.pos && !s.pav && Math.abs(s.pos[0]) < 44 && Math.abs(s.pos[1]) < 44).map(([k, s]) => [k, s.pos[0], s.pos[1]])")
        bad = []
        for k, x, y in Z:
            W = J(f"(() => {{ const W = __M.weg({x}, {y}); return W ? W.length : 0; }})()")
            if not W: bad.append([k, 'no way']); print('    ', k, 'no way', flush=True); continue
            E("Object.assign(GAME.P, { mode: 'walk', x: __M.tor.garten[0], y: __M.tor.garten[1], feet: __M.F(__M.tor.garten[0], __M.tor.garten[1]) }); GAME.step(0.05)")
            r = J(f"__M.lauf(__M.weg({x}, {y}), 70)"); print('    ', k, json.dumps(r), flush=True)
            if not r['da']: bad.append([k, r])
        ck('from the gate to every place on foot', not bad, json.dumps(bad))
        # out of the gate, along the track to the second crossing and back in
        r = J("""(() => { const T = __M.tor, P = GAME.P; Object.assign(P, { x: T.garten[0], y: T.garten[1], feet: __M.F(T.garten[0], T.garten[1]) }); const W = [T.garten, T.mitte, T.weg]; for (let t = T.t + 3; t < T.t + 24; t += 3) W.push(STREAM.pathPt(t)); const a = __M.lauf(W, 60), b = __M.lauf(W.slice().reverse(), 60); return [a, b]; })()""")
        ck('out of the gate, along the track and back', r[0]['da'] and r[1]['da'], json.dumps(r)); shot('gang_tor')

    def nacht():
        zeit(22 * 60 + 30)
        for k in ('garten', 'eingang', 'bungalow', 'werkstatt'):
            E(f"GAME.setPhase(0); GAME.go('{k}')"); steps(0.4); shot('nacht_' + k)
        E("GAME.orbit(LAGE.az(205), 38, 60, [...LAGE.nach(2, -3), 1])"); steps(0.3); shot('nacht_vogel')
        q = J("({ nacht: DN.state.sunEl, an: DN.active })"); ck('it is night', q['an'] and q['nacht'] < -5, json.dumps(q)); zeit(13 * 60)

    def auto():
        # (the tractor is built when it is needed: vehicles/tractor.js ensureTractor)
        zeit(13 * 60); E("window.ensureTractor && (ensureTractor(), 0); window.VKSTROM && (VKSTROM.off = true); VEH.reset()"); steps(0.3)
        s = J("VEH.state()"); h = J("VEH.state().map(v => [v.id, __M.haus(v.x, v.y, 0.8), __M.graben(v.x, v.y), Math.hypot(v.x - __M.tor.weg[0], v.y - __M.tor.weg[1])])"); print('     at home', json.dumps(s), json.dumps(h), flush=True)
        ck('at home neither car nor tractor stands in the brook or in a house', not any(q[1] or q[2] for q in h), json.dumps(h))
        # in the bridge's own measures (metres along the brook, across it from the deck's middle, the garden positive), the rear axle's way as in
        # v16d:bridge: from the lawn over the deck, swinging out onto the field's edge, 20 m along the track; back in straight from the
        # field (the turn from the track into the 3 m gate is tighter than either can steer). The own
        # car stands beside the gate at home (as ever): out of the way for the tractor
        # (altlasten, 23.12.2026: the caravan under its carport reaches with a corner over the gate's middle line. The way out began inside that corner – the
        # tractor came free by luck, and not at all when a bicycle leaned at the post, garden/details_haus2.js; it stands at the other post now. The way runs
        # beside the caravan, over the free three metres of lawn, and neither of the two may touch anything)
        HIN = [[1.9, 12.5], [1.8, 9.5], [0.9, 6], [0, 3], [0, -2], [0, -4.6], [1.5, -6.8], [5, -7.6], [10, -6.8], [15, -6.1], [22, -6.06]]
        HER = [[0, -13], [0, -8], [0, -3], [0, 1.2], [0.5, 5], [1.7, 9], [1.9, 12.5]]
        E("""window.__fahr = (id, R, v) => { const c = STREAM.BR.c, U = STREAM.U, N = STREAM.N, W = R.map(([a, b]) => [c[0] + U[0] * a + N[0] * b, c[1] + U[1] * a + N[1] * b]), sp = VEH.by[id].spec, psi = Math.atan2(W[1][0] - W[0][0], W[1][1] - W[0][1]);
          VEH.place(id, W[0][0] + Math.sin(psi) * sp.b, W[0][1] + Math.cos(psi) * sp.b, psi); for (let i = 0; i < 10; i++) GAME.step(0.05);
          const f = VEH.follow(W, v, { look: 2.5 }), e = W[W.length - 1], hit = []; let t = 0, m = 0, z = 9; while (t < 60 && !f.done) { GAME.step(0.05); t += 0.05; const s = VEH.cur.st, B = { c: [s.x + Math.sin(s.psi) * sp.box.cy, s.y + Math.cos(s.psi) * sp.box.cy], ax: VEH.rgt(s.psi), ay: VEH.fwd(s.psi), ex: sp.box.hw, ey: sp.box.hl }; m = Math.max(m, f.stuck); z = Math.min(z, s.z); const H = VEH.boxHits(B, s.z + 0.25, s.z + 2.4, VEH.by[id]); if (H.length && hit.length < 3) hit.push([s.x, s.y].map(__M.R).concat(JSON.stringify(H[0]).slice(0, 160))); }
          VEH.auto = null; const s = VEH.cur.st; s.u = s.v = 0; return { da: f.done, t: __M.R(t), rest: __M.R(Math.hypot(s.x - e[0], s.y - e[1])), klemmt: __M.R(m), tief: __M.R(z), hit, p: [s.x, s.y, s.psi * 180 / Math.PI].map(__M.R) }; }; 0""")
        for v in ('car', 'tractor'):
            if v == 'tractor': E("(() => { const p = STREAM.pathPt(STREAM.TB - 22); VEH.place('car', p[0], p[1], Math.atan2(STREAM.U[0], STREAM.U[1])); })()")
            E(f"VEH.enter('{v}')"); steps(0.3); r = {'raus': J(f"__fahr('{v}', {json.dumps(HIN)}, 2.0)")}; steps(0.4); shot(f'auto_{v}_draussen')
            r['rein'] = J(f"__fahr('{v}', {json.dumps(HER)}, 1.8)"); steps(0.4); shot(f'auto_{v}_drinnen')
            E("VEH.exit()"); steps(0.4); x = J("({ p: [GAME.P.x, GAME.P.y].map(__M.R), haus: __M.haus(GAME.P.x, GAME.P.y), wasser: __M.wasser(GAME.P.x, GAME.P.y), boden: __M.boden(), sitzt: !!VEH.cur })")
            streift = [q['hit'] for q in r.values() if q['hit']]
            ck(f'{v}: out of the garden through the gate and back in, no wheel in the brook, nothing hit; one gets out onto free ground', all(q['da'] and q['tief'] > -0.2 for q in r.values()) and not streift and not x['haus'] and not x['wasser'] and abs(x['boden']) < 0.2 and not x['sitzt'], json.dumps([r, x]))
        E("VEH.reset()"); steps(0.2)
        # what is kept is the drawing's (as before 22.12.2026): the car at home beside the gate, left in the garden, far away – there and back
        q = J("(() => { const o = {}, w = (n, x, y, p) => { const a = VEH.orts(ORT.merke, x, y, p), b = VEH.orts(ORT.lies, a[0], a[1], a[2]); o[n] = [a.map(__M.R), __M.R(Math.hypot(b[0] - x, b[1] - y)), +Math.abs(b[2] - p).toFixed(4)]; }; const h = VEH.by.car.spec.home(); w('daheim', ...h); const g = LAGE.nach(-2, 6); w('garten', g[0], g[1], 1); w('dorf', 230, -110, 2); const a = VEH.orts(ORT.lies, 8.6, 33.4, 2.04), t = STREAM.loc(a[0], a[1]); o.altesZuhause = [a.map(__M.R), t.map(__M.R), __M.R(((a[2] - Math.atan2(STREAM.U[0], STREAM.U[1])) * 180) / Math.PI)]; return o; })()"); print('     kept', json.dumps(q), flush=True)
        ck('where a vehicle was left comes back; the old home of the car is beside the gate at the edge of the field, along the track', all(v[1] < 0.02 and v[2] < 0.001 for k, v in q.items() if k != 'altesZuhause') and (ALT or (q['altesZuhause'][1][1] < -1.6 and abs(q['altesZuhause'][2]) < 6)), json.dumps(q))

    def maehen():
        zeit(13 * 60); E("GAME.setPhase(0); CAM3.want = false; PLAY.seated() && PLAY.stand(true); GARAGE.GAR.alt.leaves.forEach(L => GPLAY.slide(L, 1, true))"); steps(1.5)
        E("GPLAY.M.fuel = 0.5; GPLAY.mowerHome(0)"); steps(0.1)
        r = J("""(() => { const M = GPLAY.M, P = GAME.P, R = __M.R, akt = id => PLAY.acts().find(a => a.id === id), lab = id => { const a = akt(id); try { return a ? a.label() : 'kein Griff'; } catch (e) { return 'ERR ' + e.message; } }, tu = (id, s) => { const a = akt(id); if (!a || !lab(id)) return 'geht nicht: ' + id; PLAY.run(a); for (let t = 0; t < s; t += 0.05) GAME.step(0.05); return lab(id); };
          const o = { heim: ORT.pav(M.x, M.y).map(R) }, p = akt('garage:maeher').pos(), a = LAGE.az(180) * Math.PI / 180, x = p[0] + Math.sin(a) * 0.4, y = p[1] + Math.cos(a) * 0.4; GAME.view(x, y, 1.62 + GAME.floorAt(x, y, 0.5), Math.atan2(p[0] - x, p[1] - y) * 180 / Math.PI, -12); GAME.step(0.1); o.griff = lab('garage:maeher'); tu('garage:maeher', 0.2); o.mode = M.mode;
          for (let i = 0; i < 90; i++) GAME.step(0.05, 1); o.raus = ORT.pav(M.x, M.y).map(R); tu('garage:motor', 1); if (!M.run) tu('garage:motor', 1); o.motor = M.run; P.yaw = LAGE.az(262); for (let i = 0; i < 40; i++) GAME.step(0.05); /* west, off the stepping stones */ const A = GRASS.cutArea(CLOCK.t), q = [M.x, M.y]; for (let i = 0; i < 120; i++) GAME.step(0.05, 1);
          o.m2 = R(GRASS.cutArea(CLOCK.t) - A); o.weit = R(Math.hypot(M.x - q[0], M.y - q[1])); let n = 0, all = 0; for (let k = 0.25; k < 0.8; k += 0.25) { const c = GRASS.cutCount(q[0] + (M.x - q[0]) * k, q[1] + (M.y - q[1]) * k, 0.2); n += c.n; all += c.all; } o.kurz = [n, all]; o.graben = __M.graben(M.x, M.y); return o; })()""")
        E("CAM3.want = true; GAME.P.pitch = -16"); steps(1.0); shot('maehen'); E("CAM3.want = false; PLAY.secondary()"); steps(0.3)
        ck('the mower: taken in the garage, pushed out, started, the lawn is short where it went', r['griff'] == 'Rasenmäher nehmen' and r['mode'] == 'push' and r['motor'] and r['raus'][1] > 5 and r['m2'] > 0.5 and r['kurz'][1] > 0 and r['kurz'][0] >= 0.8 * r['kurz'][1] and not r['graben'], json.dumps(r, ensure_ascii=False))

    def leben():
        # neighbours, goats, the dog and the wild animals over a day: where are they, in a house, in the water, do they move at all
        E("GAME.setPhase(0); GAME.go('garten'); window.__L = {}; window.__sieh = () => { const o = (n, x, y, m) => { const q = __L[n] || (__L[n] = { n: 0, haus: {}, wasser: 0, weg: 0, x, y, nan: 0, wo: [] }); q.n++; if (!Number.isFinite(x + y)) { q.nan++; return; } q.weg += Math.hypot(x - q.x, y - q.y); q.x = x; q.y = y; const h = __M.haus(x, y, -0.25); if (h) { q.haus[h] = (q.haus[h] || 0) + 1; if (q.wo.length < 3) q.wo.push([h, __M.R(x), __M.R(y), m || '']); } if (__M.wasser(x, y)) { q.wasser++; if (q.wo.length < 6) q.wo.push(['wasser', __M.R(x), __M.R(y), m || '']); } }; o('hubert', NPC.NPCS.hubert.x, NPC.NPCS.hubert.y, LIFE.cur('hubert')); o('ronald', NPC.NPCS.ronald.x, NPC.NPCS.ronald.y, LIFE.cur('ronald')); NPC.GOATS.forEach((g, i) => o('ziege' + i, g.x, g.y)); if (window.HUND && HUND.on) o('hund', HUND.x, HUND.y, HUND.mode); if (window.TIERE) for (const a of TIERE.list()) if (Math.hypot(a.x, a.y) < 60) o('tier ' + a.art, a.x, a.y, a.mode); }; 0")
        if E("!!(window.HUND && HUND.set)"): E("HUND.set(true)")
        for h in (7, 9, 11, 13.5, 16, 18.5, 21):
            E(f"CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + {h} * 60; DN.update(true)")
            E("for (let i = 0; i < 260; i++) { GAME.step(0.1); if (i % 5 === 0) __sieh(); }")
            print('    ', h, 'Uhr', json.dumps(J("({ h: [LIFE.cur('hubert'), __M.R(NPC.NPCS.hubert.x), __M.R(NPC.NPCS.hubert.y)], r: [LIFE.cur('ronald'), __M.R(NPC.NPCS.ronald.x), __M.R(NPC.NPCS.ronald.y)] })"), ensure_ascii=False), flush=True)
        L = J("__L")
        for k, v in L.items(): print('    ', k, json.dumps(v, ensure_ascii=False)[:300], flush=True)
        ck('nobody without a place', not [k for k, v in L.items() if v['nan']], '')
        ck('neighbours and goats do not stand in the water', not [k for k, v in L.items() if v['wasser'] and not k.startswith('tier')], json.dumps({k: v['wo'] for k, v in L.items() if v['wasser']}))
        ck('neighbours, goats and animals do not stand in the walls of the garden’s houses', not [k for k, v in L.items() if v['haus']], json.dumps({k: [v['haus'], v['wo']] for k, v in L.items() if v['haus']}))
        ck('neighbours move', L['hubert']['weg'] > 5 and L['ronald']['weg'] > 5, json.dumps([L['hubert']['weg'], L['ronald']['weg']]))
        zeit(13 * 60)
        for n, sp in (('hubert', 'hubert'), ('ronald', 'ziegen')):
            E(f"GAME.go('{sp}')"); steps(0.5); shot('leben_' + n)

    def garten():
        E("MODUS.start('garten')"); steps(0.6); time.sleep(0.5); steps(0.6)
        ck('„Garten planen“ is on, today’s garage stands', E("GBAU.on") and E("window.PHASE") == 0 and E("MODUS.running ? MODUS.running() : 'garten'") == 'garten', '')
        E("GBAU.view('3d'); GAME.orbit(LAGE.az(205), 40, 66, [...LAGE.nach(2, -5), 1])"); steps(0.5); shot('garten_heute')
        # (a free form – a curved path, a bed – has its middle beside itself where it bends: its outline is looked at in viz3/test/unit/natur_ideen.test.mjs)
        W = "(() => { const o = { n: GBAU.state.items.length, drin: [], bach: [], haus: [] }; for (const it of GBAU.state.items) { if (!Number.isFinite(it.x + it.y + (it.az || 0))) o.drin.push([it.typ, 'NaN']); if (__M.graben(it.x, it.y)) o.bach.push(it.typ); const h = !(it.o && it.o.f) && __M.haus(it.x, it.y, -0.2); if (h) o.haus.push(it.typ + ' in ' + h); const p = STREAM.GARTEN; let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > it.y) !== (p[j][1] > it.y) && it.x < (p[j][0] - p[i][0]) * (it.y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; if (!c) o.drin.push([it.typ, __M.R(it.x), __M.R(it.y)]); } return o; })()"
        for name, o in (('stil_bauerngarten', "{ gestalt: 'bauerngarten', seed: 3, bestand: true }"), ('idee_natur', "{ thema: 'natur', seed: 13, dichte: 0.6 }")):
            idee = E(f"GGIDEEN.neu({o}).then(i => {{ window.__i = i; return !!i; }})"); steps(0.3)
            E("GGIDEEN.zeige(window.__i)"); steps(1.0); time.sleep(0.6); steps(0.6); r = J(W)
            ck(f'{name}: laid inside the garden, nothing in the brook, nothing in a house', idee and r['n'] > 5 and not r['drin'] and not r['bach'] and not r['haus'], json.dumps(r, ensure_ascii=False))
            E("GBAU.view('3d'); GAME.orbit(LAGE.az(205), 42, 62, [...LAGE.nach(2, -5), 1])"); steps(0.8); time.sleep(0.4); steps(0.4); shot('garten_' + name + '_vogel')
            E("GBAU.view('plan')"); steps(0.8); time.sleep(0.4); steps(0.3); lib.page_shot(pg, OUT, 'garten_' + name + '_plan')
        E("MODUS.start('welt')"); steps(0.5); ck('back in the open world', not E("GBAU.on"), '')

    def oben():
        E("MODUS.start('strategie')"); steps(1.5, 0.25); time.sleep(0.6); steps(1.0, 0.25)
        ck('„Ratscher von oben“ is on', E("STRAT.on"), '')
        P = J("(() => { const o = {}; for (const k of ['werkstatt', 'holzlager', 'garage', 'garten', 'bungalow', 'wohnwagen', 'atelier', 'bauplatz', 'obstgarten', 'hubert', 'ronald']) { try { const p = STRAT.place.pos(k); o[k] = p ? [__M.R(p[0]), __M.R(p[1]), ...ORT.pav(p[0], p[1]).map(__M.R), __M.haus(p[0], p[1], -0.4), __M.graben(p[0], p[1])] : null; } catch (e) { o[k] = String(e); } } return o; })()")
        for k, v in P.items(): print('    ', k, v, flush=True)
        ck('its places by the garden are there, none in the brook', all(isinstance(v, list) and not v[5] for v in P.values()), json.dumps(P))
        E("GAME.P.tx = LAGE.nach(2, -5)[0]; GAME.P.ty = LAGE.nach(2, -5)[1]; GAME.P.th = 95; 0"); steps(1.0, 0.25); shot('oben_garten')
        E("GAME.P.th = 48; 0"); steps(2.5, 0.25); E("window.STHUD && STHUD.draw && STHUD.draw()"); shot('oben_nah'); lib.page_shot(pg, OUT, 'oben_seite')
        E("MODUS.start('welt')"); steps(0.5); ck('back in the open world', not E("STRAT.on"), '')

    def zukunft():
        E("MODUS.start('zukunft')"); steps(1.5); time.sleep(0.8); steps(1.0)
        ck('„Zukünfte erproben“ is on', E("ZUKUNFT.S.on"), ''); shot('zukunft_start')
        T = J("[...document.querySelectorAll('#zk [data-topic]')].map(b => b.dataset.topic)"); print('     topics', T, flush=True)
        for t in T: E(f"ZUKUNFT.setTopic({json.dumps(t)})"); steps(0.6); shot('zukunft_' + t)
        E("GAME.orbit(LAGE.az(205), 40, 74, [...LAGE.nach(2, -5), 1])"); steps(0.5); shot('zukunft_garten')
        E("MODUS.start('welt')"); steps(0.5); ck('back in the open world', not E("ZUKUNFT.S.on"), '')

    def werkstatt():
        E("MODUS.start('werkstatt')"); steps(1.0)
        q = J("({ p: [GAME.P.x, GAME.P.y].map(__M.R), ort: KERN.place(GAME.P.x, GAME.P.y, GAME.P.feet), haus: __M.haus(GAME.P.x, GAME.P.y), boden: __M.boden(), acts: PLAY.acts().filter(a => a.id.startsWith('werk:')).map(a => { try { const p = typeof a.pos === 'function' ? a.pos() : a.pos; return [a.id, p ? __M.haus(p[0], p[1], 1.2) : null, p ? __M.R(Math.hypot(p[0] - GAME.P.x, p[1] - GAME.P.y)) : null]; } catch (e) { return [a.id, 'ERR ' + e.message, null]; } }) })"); print('    ', json.dumps(q, ensure_ascii=False)[:900], flush=True)
        ck('the workshop: one stands at it, its machines answer where they stand', len(q['acts']) > 3 and all(a[1] and not str(a[1]).startswith('ERR') for a in q['acts'] if a[2] is not None), json.dumps(q, ensure_ascii=False)[:600]); shot('werkstatt')
        E("GAME.P.yaw += 35"); steps(0.3); shot('werkstatt_2'); E("MODUS.start('welt')"); steps(0.3)

    def zombie():
        E("MODUS.start('zombie')"); steps(1.0); time.sleep(0.6); steps(0.6)
        r = J("({ on: ZSTATE.on, p: [GAME.P.x, GAME.P.y].map(__M.R), haus: __M.haus(GAME.P.x, GAME.P.y), wasser: __M.wasser(GAME.P.x, GAME.P.y), w: Object.fromEntries(Object.entries(ZWAFFE.things).map(([k, t]) => [k, t.pos ? [__M.R(t.pos[0]), __M.R(t.pos[1]), __M.haus(t.pos[0], t.pos[1], -0.1), __M.graben(t.pos[0], t.pos[1])] : t.st || null])) })"); print('    ', json.dumps(r, ensure_ascii=False)[:1200], flush=True)
        ck('Zombie-Nacht is on, one stands free', r['on'] and not r['haus'] and not r['wasser'], json.dumps(r, ensure_ascii=False)[:500])
        ck('no weapon lies in the brook', not [k for k, v in r['w'].items() if isinstance(v, list) and v[3]], ''); shot('zombie_start')
        for i in range(3): E("GAME.P.yaw += 90"); steps(0.2); shot(f'zombie_blick{i + 1}')
        E("CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + ZOMBIE.times().siren - 0.3; DN.update(true)"); lib.settle_light(pg); steps(4.0); E("CLOCK.focus('test')")
        t = time.time()
        while time.time() - t < 35:
            steps(1.0)
            if E("ZSTATE.ents.filter(e => e.F).length") >= 2: break
            time.sleep(0.5)
        z = J("ZSTATE.ents.map(e => [e.key, __M.R(e.x), __M.R(e.y), e.st, !!e.F, Math.abs(e.x) < 60 && Math.abs(e.y) < 60 ? __M.haus(e.x, e.y, -0.2) : null, Math.abs(e.x) < 60 && Math.abs(e.y) < 60 && __M.wasser(e.x, e.y)])"); print('    ', json.dumps(z, ensure_ascii=False)[:900], flush=True)
        ck('at the siren the night begins', E("ZSTATE.phase") == 'nacht', E("ZSTATE.phase")); shot('zombie_nacht')
        if z: ck(f'none of the {len(z)} zombies stands in a wall', not [e for e in z if e[5]], json.dumps(z)[:400])
        else: print('note no zombie came in 35 s: where they walk was not looked at', flush=True)
        E("MODUS.start('welt')"); steps(0.6); ck('back in the open world', not E("ZSTATE.on"), ''); zeit(13 * 60)

    def grenzland():
        E("MODUS.start('grenzland')")
        for _ in range(6): steps(0.3); time.sleep(0.3)
        E("(() => { GLMISSION.stop(); const d = GLMISSION.debug; if (d) for (const id of Object.keys(d.info().st)) GLSTATE.m[id] = { st: 'erledigt', i: 0, n: 0 }; GLSTATE.cur = ''; GLSTATE.kap1 = true; GLHUD.fade(false); if (window.GLRADIO && GLRADIO.off) GLRADIO.off(); CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 17 * 60 + 20; GAME.go('garten'); GLSTATE.save(true); })()"); steps(1.0)
        r = J("({ on: GLSTATE.on, p: [GAME.P.x, GAME.P.y].map(__M.R), moped: GLAUTO.moped ? [GLAUTO.moped.st.x, GLAUTO.moped.st.y, GLAUTO.moped.st.psi * 180 / Math.PI].map(__M.R) : null, orte: Object.entries(GLDATA.ORTE).filter(([k, o]) => o.pos && Math.abs(o.pos[0]) < 60 && Math.abs(o.pos[1]) < 60).map(([k, o]) => [k, ...o.pos.slice(0, 2).map(__M.R), __M.haus(o.pos[0], o.pos[1], 0), __M.graben(o.pos[0], o.pos[1])]) })"); print('    ', json.dumps(r, ensure_ascii=False), flush=True)
        ck('Grenzland is on; its places in the garden are not in a house and not in the brook', r['on'] and not [o for o in r['orte'] if o[3] or o[4]], json.dumps(r, ensure_ascii=False))
        m = J("GLAUTO.moped ? [__M.haus(GLAUTO.moped.st.x, GLAUTO.moped.st.y, 0.35), __M.graben(GLAUTO.moped.st.x, GLAUTO.moped.st.y)] : null"); ck('the moped stands free', m and not m[0] and not m[1], json.dumps(m)); shot('grenzland_garten')
        if r['moped']: E(f"GAME.view({r['moped'][0]} - 3.4, {r['moped'][1]} - 2.6, GAME.floorAt({r['moped'][0]} - 3.4, {r['moped'][1]} - 2.6, 0.5) + 1.7, 52, -10, 60)"); steps(0.1); shot('grenzland_moped')
        E("MODUS.start('welt')"); steps(0.6); ck('back in the open world', not E("GLSTATE.on"), '')

    for n in WAS: teil(n, globals()[n])
    pg.close(); ck.errors(errs); ck.done()
