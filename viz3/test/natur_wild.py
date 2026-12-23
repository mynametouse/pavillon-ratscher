# natur-stauden (23.12.2026): the wild plants of the lawn and the meadow. The coordinator: „Graue, flache Geisterpflanzen … warme, grüne Farben“, „Nichts Wildes, wo etwas
# steht oder liegt“, „Wird etwas gesetzt, muss der Bewuchs im selben Bild weg sein“. Counted, not guessed: the vertex shader itself says where a flower stands
# (tiere/insekten_wiese.js runs it into a buffer) – none may stand on a slab, a deck, a bed, under a table or before a door; a table set down clears its
# place in the next picture, and gives it back when it goes. Pictures: out/natur_wild/ (the places „auge“ found, 23.12.2026). The garden of today.
#   python3 viz3/test/run.py --serve natur_wild          (:heute, :sofort, :wiese … one section)
import sys, os, json, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
NUR = [a for a in (sys.argv[2].split(',') if len(sys.argv) > 2 else []) if a]
OUT = lib.out('natur_wild')
ck = lib.Checks('natur_wild')
T0 = time.time()
HELP = r"""window.NW = {
  W(k, x, y) { const b = BUILD[k].descs[0].b, a = b.az * Math.PI / 180, c = Math.sin(a), s = Math.cos(a); return [b.c[0] + x * c - y * s, b.c[1] + x * s + y * c]; },
  blick(k, e, t, fov) { const p = NW.W(k, e[0], e[1]), q = NW.W(k, t[0], t[1]), dx = q[0] - p[0], dy = q[1] - p[1]; GAME.view(p[0], p[1], e[2], Math.atan2(dx, dy) * 180 / Math.PI, Math.atan2(t[2] - e[2], Math.hypot(dx, dy)) * 180 / Math.PI, fov || 60); GAME.step(0.05); return p; },
  // how the levels lie over the walk surfaces near the ground and before the doors of today
  heute() { const O = { flaechen: 0, frei: 0, tueren: 0, kurz: 0, schuld: [] }, S = BWKARTE.SITE, inS = (x, y) => x > S.x0 + 1 && x < S.x1 - 1 && y > S.y0 + 1 && y < S.y1 - 1;
    for (const b of GAME.WALK || []) { const hx = (b[1] - b[0]) / 2, hy = (b[3] - b[2]) / 2; if (Math.min(hx, hy) < 0.2 || hx * hy > 120) continue; if (!(b[6] == null || b[6] <= PHASE) || !(b[7] == null || PHASE < b[7]) || b[10] != null) continue;
      const r = b[9], lx = (b[0] + b[1]) / 2, ly = (b[2] + b[3]) / 2, x = r ? r.cx + lx * r.c - ly * r.s : lx, y = r ? r.cy + lx * r.s + ly * r.c : ly, z = b[4] - KERN.ground(x, y); if (!inS(x, y) || z > 0.9 || z < -0.35) continue;
      O.flaechen++; if (BWKARTE.codeAt(x, y) === 0) O.frei++; else O.schuld.push([+x.toFixed(1), +y.toFixed(1), +z.toFixed(2), b[5]]); }
    for (const [k, d] of Object.entries(DOORS)) { if (!Number.isFinite(d.hx) || !(d.w > 0) || d.kind === 'flap' || d.kind === 'machine' || !(d.ph == null || d.ph <= PHASE)) continue; const c = Math.cos(d.theta), s = Math.sin(d.theta), x = d.hx + c * d.w / 2, y = d.hy + s * d.w / 2;
      if (!inS(x, y) || d.z - KERN.ground(x, y) > 1.05 || d.w > 6) continue; O.tueren++; const v = [-0.55, 0.55].map(q => BWKARTE.dingAt(x - s * q, y + c * q)); if (v.every(q => q >= 2)) O.kurz++; else O.schuld.push([k, v]); }
    return O; },
}; 0"""
with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='mittel'); lib.boot(pg, port, '?gg&lage=echt&modus=garten&bauphase=0'); E = pg.evaluate
    J = lambda s: json.loads(E('JSON.stringify(' + s + ')') or 'null')
    def steps(n=5):
        for _ in range(n): E('GAME.step(0.05)')
    def ruhe(): steps(3); lib.settle_light(pg)
    def bild(name, v): E(v + '; 0'); steps(8); E(v + '; 0'); lib.shot(pg, OUT, name); print('shot', name, round(time.time() - T0), 's', flush=True)
    def fuss(x, y, yaw, pitch, fov=60, h=1.6): return f"GAME.view({x}, {y}, KERN.ground({x}, {y}) + {h}, {yaw}, {pitch}, {fov})"
    def teil(name, f):
        if NUR and name not in NUR: return
        n = len(errs); print('---', name, round(time.time() - T0), 's', flush=True); f(); e = [x for x in errs[n:] if '404' not in x]; ck(f'{name}: no page error', not e, json.dumps(e[:3])[:400])
    E(HELP)
    if not E("!!(window.GG && GG.on)"): E("KERN.scenario('gartenbau').run()")
    E("CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 14.5 * 60; DN.update(true); GAME.setView3 && GAME.setView3(false); document.querySelectorAll('#toast').forEach(e => e.style.visibility = 'hidden'); 0")
    steps(20); lib.until(pg, "BWKARTE.site.px && BWBLUME.arten", 90); ruhe()
    print(J("({ tier: GAME.RENDER.tier, karte: BWKARTE.state(), blatt: BWBLUME.atlasPx, doy: BEWUCHS.state().doy })"), round(time.time() - T0), 's', flush=True)

    def heute():
        h = J("NW.heute()"); print('     ', json.dumps({k: h[k] for k in h if k != 'schuld'}), json.dumps(h['schuld'][:12]), flush=True)
        ck('today: nothing grows on the slabs, decks and steps near the ground', h['flaechen'] >= 6 and h['frei'] >= 0.97 * h['flaechen'], json.dumps(h)[:500])
        ck('today: half a metre before and behind every door the lawn is short', h['tueren'] >= 4 and h['kurz'] >= 0.95 * h['tueren'], json.dumps(h)[:500])
        s = J("BWKARTE.state().dinge"); ck('the layer of the things takes no more than a frame', 20 < s['formen'] and s['ms'] < 60, json.dumps(s))
        for n, k, e, t, f in (('tuer_platte', 'bungalow', [5.0, 0.95, 1.5], [2.7, 0.35, 0.95], 60), ('bungalow_vorn', 'bungalow', [6.4, 4.4, 1.65], [2.2, 0.4, 1.6], 60), ('holzhaus', 'holzhaus', [6.2, 3.6, 1.65], [1.2, 0.2, 0.7], 62), ('waschhaus', 'washhouse', [-4.6, 1.6, 1.65], [-1.0, 0, 0.6], 56)):
            v = f"NW.blick('{k}', {json.dumps(e)}, {json.dumps(t)}, {f})"; E(v + '; 0'); steps(8); E(v + '; 0'); lib.shot(pg, OUT, 'heute_' + n); print('shot', n, round(time.time() - T0), 's', flush=True)

    # a free place of the lawn for a table
    PL = """(() => { const S = GPLAN.site(), T = (window.SITE.trees || []).map(GBLAGE.baum).filter(Boolean), inP = GBREGELN.inP; let best = null;
      for (let x = -28; x < 32; x += 1) for (let y = -42; y < 32; y += 1) { let ok = true; for (let i = -4; ok && i <= 4; i += 2) for (let j = -4; ok && j <= 4; j += 2) { const p = [x + i, y + j]; if (!inP(p, S.boundary) || BWKARTE.dingAt(...p) || (BWKARTE.codeAt(...p) & 31) !== 18) ok = false; }
        if (!ok) continue; const t = Math.min(99, ...T.map(q => Math.hypot(q.x - x, q.y - y))); if (!best || t > best[2]) best = [x, y, t]; } return best; })()"""

    def sofort():
        x, y, _ = J(PL); print('      place', x, y, flush=True)
        n0 = J("BWKARTE.state().dinge"); 
        i = E(f"GBAU.add('hochbeet', {x}, {y}, {{ az: 90 }})"); E('GAME.step(0.016)'); a = J(f"[BWKARTE.dingAt({x}, {y}), BWKARTE.codeAt({x}, {y})]")
        ck('set down: its place is clear in the next picture', a[0] == 3 and a[1] == 0, json.dumps(a))
        E(f"GBAU.setze({i}, {{ x: {x + 3}, y: {y} }})"); E('GAME.step(0.016)'); c = J(f"[BWKARTE.dingAt({x}, {y}), BWKARTE.codeAt({x}, {y}) & 31, BWKARTE.dingAt({x + 3}, {y})]")
        ck('moved: the new place clear, the old one lawn again at once', c[0] == 0 and c[1] == 18 and c[2] == 3, json.dumps(c))
        E(f"GBAU.remove({i})"); E('GAME.step(0.016)'); d = J(f"[BWKARTE.dingAt({x + 3}, {y}), BWKARTE.codeAt({x + 3}, {y}) & 31]")
        ck('taken away: lawn again', d == [0, 18], json.dumps(d)); print('     ', json.dumps(n0), json.dumps(J("BWKARTE.state().dinge")), flush=True)
        # a whole corner, looked at in the very first picture that shows it
        q = J("""(() => { const id = 'grillabend', U = GGSZENEN.umfeld(), L = GBSZENEN.baue(id, { g: 1, k: 0 }), O = GBSZENEN.plaetze(id, U, 3, L)[0]; if (!O) return null; GG.arm('szene', id); Object.assign(GGSZENEN.S, { id, g: 1, k: 0, dreh: null }); GGSZENEN.lege(O.x, O.y);
          const n = GGSZENEN.setze(), Z = GGSZENEN.S.letzte; return n ? { x: Z.x, y: Z.y, az: Z.az, n } : { n: 0 }; })()""")
        print('      corner', json.dumps(q), flush=True)
        if q and q['n']:
            v = fuss(q['x'] + 1.6, q['y'] - 3.4, -25, -20); E(v + '; 0'); E('GAME.step(0.016)'); E(v + '; 0'); lib.shot(pg, OUT, 'ecke_erstes_bild')
            r = J("(() => { let n = 0, z = 0; for (const L of GB3D.LIVE.values()) { if (!L.group.visible || !L.B.foot || !L.B.foot.bare) continue; n++; if (BWKARTE.dingAt(L.it.x, L.it.y) >= 2) z++; } return [n, z]; })()"); ck('a corner of many things: whatever stands there has its place clear in the first picture', r[0] >= 3 and r[1] >= 0.9 * r[0], json.dumps(r))
            bild('ecke_nah', v)
        E("for (const it of GBAU.state.items.slice()) GBAU.remove(it.id); GPLAN.plannedClear && GPLAN.plannedClear(); 0"); steps(3)

    def wiese():
        x, y, _ = J(PL)
        for name, v in (('rasen_steh', fuss(x, y, 20, -18)), ('rasen_knie', fuss(x, y, 140, -14, 55, 0.8)), ('rasen_weit', fuss(x - 3, y - 3, 60, -6)), ('garten_nord', fuss(x, y, 330, -8)), ('garten_west', fuss(x, y, 270, -8))): bild(name, v)
        # a meadow of the maps: the hay meadow beside the garden
        w = J("(() => { for (let r = 30; r < 220; r += 6) for (let a = 0; a < 360; a += 10) { const x = Math.cos(a / 57.3) * r, y = Math.sin(a / 57.3) * r; if ([0, 4, -4].every(i => [0, 4, -4].every(j => (BWKARTE.codeAt(x + i, y + j) & 31) === 4))) return [x, y]; } return null; })()")
        if w: E(fuss(w[0], w[1], 40, -14) + '; 0'); steps(30); ruhe(); bild('wiese_steh', fuss(w[0], w[1], 40, -14)); bild('wiese_knie', fuss(w[0], w[1], 160, -6, 55, 0.75))
        s = J("BWBLUME.stats()"); ck('the fine sheet is on: wild flowers at 256 px', s['atlasPx'] and s['atlasPx'][0] in (2048, 1024) and s['atlasPx'][1] * 2 == s['atlasPx'][0] * 3, json.dumps(s['atlasPx']))

    try:
        teil('heute', heute); teil('sofort', sofort); teil('wiese', wiese)
    except Exception as ex:
        import traceback; traceback.print_exc(); ck('ran through', False, repr(ex)[:400])
    ck.errors([e for e in errs if '404' not in e]); ck.done()
