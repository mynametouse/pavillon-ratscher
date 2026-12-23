# feat/garten-innen, the use matrix (gg/gg_nutzen.js, gg/gg_feuer.js): every type → every use, with E where the action button offers it.
# The sauna: wood in, light it – glow, light, smoke from the flue, the heat rises – then the Aufguss (steam, moisture up); the fire
# place: wood, fire with flames and sparks, sitting round it; the tub: its stove, getting in; the swing: the view sways; the shower:
# water runs and stops; raised bed, cold frame (lids off), glass house (vent), the tank's tap; outside the mode too. Pictures in
# out/garten_innen_nutzen/.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9079 --serve garten_innen_nutzen
import sys, os, time, json, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('garten_innen_nutzen')
ck = lib.Checks('garten_innen_nutzen')

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='mittel')
    lib.garten(pg, port, '?gg')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def warte(cond, s=90):
        t0 = time.time()
        while time.time() - t0 < s:
            steps(2)
            if E(f"!!({cond})"):
                return True
            time.sleep(0.4)
        return False

    E("""window.GI = {
      L: id => GB3D.LIVE.get(id),
      acts: id => KERN.acts().filter(a => a.id && a.id.startsWith('gginnen:' + id + ':')).map(a => { let l = null; try { l = a.label(); } catch (e) {} return { id: a.id, l }; }),
      // the walker before the action whose label starts with p, looking at it: a use inside a closed building from inside (towards the
      // room's middle, on its floor), any other from outside (away from the building's middle)
      // the walker in the room's middle (a closed building's uses inside are offered only from inside) or 4 m before it
      rein(id) { const L = GB3D.LIVE.get(id), R = L.B.innen && L.B.innen.raum, P = GAME.P;
        if (R && R.tuer) { const q = GB3D.toSite(L.r, 0, 0); P.x = q[0]; P.y = q[1]; P.feet = L.gz + R.zf; return true; } return false; },
      raus(id) { const L = GB3D.LIVE.get(id), P = GAME.P; P.x = L.it.x; P.y = L.it.y + 4; P.feet = KERN.ground(P.x, P.y); },
      such(id, p) { return KERN.acts().find(q => q.id && q.id.startsWith('gginnen:' + id + ':') && ((() => { try { return (q.label() || '').startsWith(p); } catch (e) { return false; } })())); },
      // every use offered, from inside and from outside
      alle(id) { const s = new Set(), sam = () => { for (const a of GI.acts(id)) if (a.l) s.add(a.l); };
        if (GI.rein(id)) sam(); GI.raus(id); sam(); return [...s]; },
      vor(id, p) { let a = GI.such(id, p); if (!a && GI.rein(id)) a = GI.such(id, p); if (!a) { GI.raus(id); a = GI.such(id, p); }
        if (!a) return null; const ps = a.pos(), L = GB3D.LIVE.get(id), P = GAME.P, c = [L.it.x, L.it.y], r = L.r, R = L.B.innen && L.B.innen.raum;
        const lx = (ps[0] - r.cx) * r.c + (ps[1] - r.cy) * r.s, ly = -(ps[0] - r.cx) * r.s + (ps[1] - r.cy) * r.c;
        if (R && R.tuer && Math.abs(lx) <= R.hw + 0.05 && Math.abs(ly) <= R.hd + 0.05) {
          const h = Math.hypot(lx, ly), k = h < 0.3 ? 0 : Math.min(0.6, h) / h, cl = (v, m) => Math.max(-m, Math.min(m, v));
          let qx = lx - lx * k, qy = ly - ly * k; if (h < 0.3) qy = ly + 0.6;
          qx = cl(qx, R.hw - 0.25); qy = cl(qy, R.hd - 0.25); const q = GB3D.toSite(r, qx, qy);
          P.x = q[0]; P.y = q[1]; P.feet = L.gz + R.zf;
        } else {
          let dx = ps[0] - c[0], dy = ps[1] - c[1]; const h = Math.hypot(dx, dy) || 1; dx /= h; dy /= h;
          P.x = ps[0] + dx * 0.7; P.y = ps[1] + dy * 0.7; if (h < 0.3) { P.x = ps[0]; P.y = ps[1] + 0.8; }
          P.feet = KERN.ground(P.x, P.y);
        }
        P.yaw = Math.atan2(ps[0] - P.x, ps[1] - P.y) * 180 / Math.PI; P.body = P.yaw; P.pitch = -15; P.vz = 0; return a.id; },
      // a planned thing on the first of the places that is free: on the plot, not over a building of today (the workshop, the log yard …),
      // a path, a tree or another planned thing
      platz(typ, cands) { for (const [x, y] of cands) { const id = GBAU.add(typ, x, y, { az: 270 }); GBAU.recheck();
          const bad = GBAU.warnings.filter(w => w.lvl === 'warn' && ((w.id === id && /^(ueber-|weg$|baum-in|pflanze-in|grenze-aussen)/.test(w.k)) || w.k === 'ueber-' + id));
          if (!bad.length) return [id, x, y]; GBAU.remove(id); }
        return [GBAU.add(typ, cands[0][0], cands[0][1], { az: 270 }), cands[0][0], cands[0][1], 'besetzt']; },
      run(id, p) { const a = KERN.acts().find(q => q.id && q.id.startsWith('gginnen:' + id + ':') && ((() => { try { return (q.label() || '').startsWith(p); } catch (e) { return false; } })())); if (!a) return false; PLAY.run(a); return true; },
      best: () => (PLAY.best ? PLAY.best.label() : null),
    }""")
    BYSCRIPT = []

    def benutze(i, p, name):
        """E on the action whose label starts with p (the walker put before it); if another action is nearer, its own run (counted)"""
        a = E(f"GI.vor({i}, {json.dumps(p)})")
        if not a:
            return None
        steps(3)
        l = E("GI.best()")
        if l and l.startswith(p):
            pg.keyboard.press('e')
        else:
            BYSCRIPT.append(f'{name}: {p} (best: {l})')
            E(f"GI.run({i}, {json.dumps(p)})")
        steps(3)
        return l or p

    try:
        E("localStorage.removeItem('pav-gbau-v1')")
        E("if (!DN.active) GAME.setMode('auto'); CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 16 * 60; CLOCK.setRate && CLOCK.setRate('stop'); DN.update(true)")
        lib.settle_light(pg)
        E("KERN.scenario('gartenbau').run()")
        steps(10)
        time.sleep(1.0)
        ids = {}
        wo = {}
        # on the open lawn north of the workshop and its log yard (x −2.7…−0.3 up to y −27.75): the west strip (the fire 5 m off the
        # boundary's bushes), the middle, the east side
        for typ, cands in [('sauna', [(8, -29), (11.5, -29)]),
                           ('feuerstelle', [(-5, -26), (-5, -29.5), (3.5, -26.5)]),
                           ('badezuber', [(-6.5, -21), (-6.5, -23.5), (2.5, -26.5)]),
                           ('schaukel', [(-6.5, -16.5), (-6.5, -18), (3, -26)]),
                           ('dusche', [(-3.5, -14.5), (-2.5, -18), (1.5, -26.5)]),
                           ('hochbeet', [(12, -33.5), (12, -24), (3, -27)]),
                           ('fruehbeet', [(12, -26), (3.5, -27), (12, -36)]),
                           ('wassertank', [(-2, -25.5), (4, -27.5), (12.5, -31)]),
                           ('gewaechshaus', [(12, -21), (3, -25), (-3, -20)])]:
            r = J(f"GI.platz('{typ}', {json.dumps(cands)})")
            ids[typ] = r[0]
            wo[typ] = r[1:]
        print('places', json.dumps(wo), flush=True)
        E("GG.waehle(null)")
        steps(4)
        E("GBAU.view('walk')")
        # every building near the walker loads its things and registers its uses
        for typ, i in ids.items():
            E(f"(() => {{ const L = GB3D.LIVE.get({i}), P = GAME.P; P.x = L.it.x; P.y = L.it.y + 4; P.feet = KERN.ground(P.x, P.y); }})()")
            warte(f"GGINNEN.ALL.has({i}) && GI.acts({i}).length > 0", 30)
        M = {typ: J(f"GI.alle({i})") for typ, i in ids.items()}
        print('uses', json.dumps(M, ensure_ascii=False), flush=True)
        ck('every type offers its uses', all(M[t] for t in ids) and any(l.startswith('Holz einlegen') for l in M['sauna']) and any(l.startswith('Aufguss') for l in M['sauna'])
           and any(l.startswith('Holz einlegen') for l in M['feuerstelle']) and 'Ans Feuer setzen' in M['feuerstelle'] and 'Ins Fass steigen' in M['badezuber']
           and 'Schaukeln' in M['schaukel'] and 'Duschen' in M['dusche'] and 'Hochbeet gießen' in M['hochbeet'] and 'Fenster öffnen' in M['fruehbeet']
           and 'Gießkanne füllen' in M['wassertank'] and 'Lüften' in M['gewaechshaus'], json.dumps(M, ensure_ascii=False))
        # ---- the sauna: wood, fire, heat, the Aufguss
        s = ids['sauna']
        warte(f"(() => {{ const x = GGINNEN.info({s}); return x && x.da === x.n; }})()", 60)
        g0 = J(f"(() => {{ const L = GI.L({s}), m = GB3D.mat('glut', L.B.o); return L.group.children.filter(c => c.material === m).map(c => c.visible); }})()")
        l1 = benutze(s, 'Holz einlegen', 'sauna')
        l2 = benutze(s, 'Feuer anzünden', 'sauna')
        steps(10)
        fk = J(f"[...GGFEUER.Q.values()].filter(q => q.id === {s}).map(q => q.key)")
        z1 = J(f"GGFEUER.zustand({json.dumps(fk[0]) if fk else 'null'})")
        g1 = J(f"(() => {{ const L = GI.L({s}), m = GB3D.mat('glut', L.B.o); return L.group.children.filter(c => c.material === m).map(c => c.visible); }})()")
        E(f"(() => {{ const L = GI.L({s}), R = L.B.innen.raum, p = GB3D.toSite(L.r, 0, R.hd - 0.4), P = GAME.P; P.x = p[0]; P.y = p[1]; P.feet = L.gz + R.zf; P.yaw = (L.it.az + 90) % 360; P.pitch = -12; }})()")
        steps(6)
        lib.shot(pg, OUT, 'a1_sauna_ofen_brennt')
        lf = J("{ cur: GARTEN.cur(), inten: +GARTEN.light.intensity.toFixed(2) }")
        E("GAME.step(25)")
        z2 = J(f"GGFEUER.zustand({json.dumps(fk[0]) if fk else 'null'})")
        puffs = E("(() => { let n = 0; GAME.scene.traverse(o => { if (o.name === 'gginnen-puff' && o.parent) n++; }); return n; })()")
        ck('the sauna stove: E lays wood, E lights it – the glow shows (dark while cold), its light flickers, smoke rises from the flue, the heat climbs',
           l1 and l2 and z1 and z1['brennt'] and g0 and not any(g0) and all(g1) and (lf['cur'] or '').startswith('gginnen-feuer') and z2['t'] > 70 and puffs > 0,
           json.dumps({'l': [l1, l2], 'z': [z1, z2], 'glow': [g0, g1], 'light': lf, 'puffs': puffs}, ensure_ascii=False))
        a1 = benutze(s, 'Aufguss', 'sauna')
        steps(6)
        z3 = J(f"GGFEUER.zustand({json.dumps(fk[0]) if fk else 'null'})")
        st = E("(() => { let n = 0; GAME.scene.traverse(o => { if (o.name === 'gginnen-puff' && o.parent) n++; }); return n; })()")
        lib.shot(pg, OUT, 'a2_aufguss')
        E("GAME.step(40)")
        z4 = J(f"GGFEUER.zustand({json.dumps(fk[0]) if fk else 'null'})")
        ck('the Aufguss: steam over the stones, the moisture jumps and falls again; the label shows °C and %',
           a1 and '°C' in a1 and z3['rh'] > z2['rh'] + 5 and st > puffs and z4['rh'] < z3['rh'] and E("GGFEUER.S.aufguss") >= 1, json.dumps([a1, z2, z3, z4, st]))
        # ---- the fire place
        f = ids['feuerstelle']
        benutze(f, 'Holz einlegen', 'feuerstelle')
        benutze(f, 'Feuer anzünden', 'feuerstelle')
        steps(6)
        # (natur-aussen, 23.12.2026: the fire's tongues, glow and sparks are points of one field – gg/gg_dinge_schein.js –, no meshes of the building)
        fl = J(f"[...GGSCHEIN.WELT].filter(([k]) => k.startsWith('feuer:{f}:')).reduce((n, [, L]) => n + L.length, 0)")
        sl = benutze(f, 'Ans Feuer setzen', 'feuerstelle')
        steps(12)
        se = J("PLAY.seat ? { kind: PLAY.seat.kind, yaw: PLAY.seat.yaw } : null")
        lib.shot(pg, OUT, 'b1_am_feuer')
        ck('the fire place: wood, fire – flames and sparks; E on a stump sits one down looking into the fire', fl >= 10 and sl == 'Ans Feuer setzen' and se and se['kind'] == 'sit', json.dumps([fl, sl, se]))
        E("GAME.step(0.3, 1)")
        steps(6)
        # ---- the tub
        t = ids['badezuber']
        benutze(t, 'Holz einlegen', 'badezuber')
        benutze(t, 'Feuer anzünden', 'badezuber')
        bl = benutze(t, 'Ins Fass steigen', 'badezuber')
        steps(12)
        sb = J("PLAY.seat ? { kind: PLAY.seat.kind, eye: PLAY.seat.eye, leave: PLAY.seat.leaveLabel } : null")
        tb = J(f"(() => {{ const L = GI.L({t}); return {{ gz: L.gz, h: L.B.o.h }}; }})()")
        lib.shot(pg, OUT, 'c1_im_zuber')
        ck('the tub: its stove burns, E gets one in – the eyes just over the rim', bl == 'Ins Fass steigen' and sb and sb['leave'] == 'Aussteigen' and abs(sb['eye'] - (tb['gz'] + tb['h'] + 0.22)) < 0.05, json.dumps([bl, sb, tb]))
        E("GAME.step(0.3, 1)")
        steps(6)
        # ---- the swing: the view sways
        w = ids['schaukel']
        sw = benutze(w, 'Schaukeln', 'schaukel')
        E("GAME.step(1.2)")
        c1 = J("[GAME.P.cam ? GAME.P.cam.x : GAME.P.x, GAME.P.cam ? GAME.P.cam.y : GAME.P.y, GAME.P.cam ? GAME.P.cam.z : 0]")
        lib.shot(pg, OUT, 'd1_schaukel_a')
        cams = []
        for k in range(6):
            E("GAME.step(0.35)")
            cams.append(J("GAME.P.cam ? [GAME.P.cam.x, GAME.P.cam.y, GAME.P.cam.z] : null"))
        lib.shot(pg, OUT, 'd2_schaukel_b')
        ok = all(cams) and max(math.hypot(c[0] - cams[0][0], c[1] - cams[0][1]) for c in cams) > 0.15 and max(c[2] for c in cams) - min(c[2] for c in cams) > 0.02
        ck('the swing: E sits one on it, the view sways back and forth', sw == 'Schaukeln' and E("!!PLAY.seat") and ok, json.dumps([sw, c1, cams]))
        E("GAME.step(0.3, 1)")
        steps(6)
        # ---- the shower
        d = ids['dusche']
        dl = benutze(d, 'Duschen', 'dusche')
        steps(4)
        wa = E(f"!!GI.L({d}).group.children.find(c => c.name === 'gginnen-wasser')")
        lib.shot(pg, OUT, 'e1_dusche')
        dl2 = benutze(d, 'Wasser aus', 'dusche')
        steps(4)
        wb = E(f"!!GI.L({d}).group.children.find(c => c.name === 'gginnen-wasser')")
        ck('the shower: E lets the water run from the rose, E stops it', dl == 'Duschen' and wa and dl2 == 'Wasser aus' and not wb, json.dumps([dl, wa, dl2, wb]))
        # ---- beds, cold frame, glass house, the tank's tap
        # (natur-ernte: what is ripe in a bed comes first on E – but not through the lids of a closed cold frame: first they come off, then one harvests)
        fb = ids['fruehbeet']
        GLAS = f"(() => {{ const L = GI.L({fb}), m = GB3D.mat('glas', L.B.o); return L.group.children.filter(c => c.material === m).map(c => c.visible); }})()"
        g0 = J(GLAS)
        ff = benutze(fb, 'Fenster öffnen', 'fruehbeet')
        steps(3)
        g1 = J(GLAS)
        lib.shot(pg, OUT, 'f1_fruehbeet_offen')
        E(f"GI.vor({fb}, 'Schließen')")
        steps(3)
        e1 = E("GI.best()")
        ne = E("(() => { let n = 0; if (window.GGERNTE) for (let k = 0; k < 60; k++) { const o = GGERNTE.orte(true).find(q => q.st.reif); if (!o || !GGERNTE.ernte(o.key, true)) break; n++; } return n; })()")
        steps(6)
        # (a bed without its lettuce is built anew: its uses are registered again a moment later, the lids stay off)
        for typ in ('gewaechshaus', 'wassertank', 'hochbeet', 'fruehbeet'):
            E(f"GI.raus({ids[typ]})")
            warte(f"GGINNEN.ALL.has({ids[typ]}) && GI.acts({ids[typ]}).length > 0", 30)
        steps(16)
        g2 = J(GLAS)
        print('E at the open cold frame', e1, 'harvested', ne, flush=True)
        ck('the cold frame: closed, E takes its lids off (no harvest through the glass); open, what is ripe in it comes first; harvested, they are still off',
           ff == 'Fenster öffnen' and g0 and all(g0) and g1 and not any(g1) and g2 and not any(g2) and bool(e1) and (ne == 0 or not e1.startswith('Fenster')), json.dumps([ff, g0, g1, e1, ne, g2], ensure_ascii=False))
        r = []
        for typ, p in [('hochbeet', 'Hochbeet gießen'), ('wassertank', 'Gießkanne füllen'), ('gewaechshaus', 'Beete gießen'), ('gewaechshaus', 'Lüften')]:
            r.append(benutze(ids[typ], p, typ))
        ck('raised bed, the tank\'s tap, the glass house (water, vent): E does it once what was ripe lies in the basket; the cold frame can be closed again',
           all(r) and any(a['l'] == 'Schließen' for a in J(f"GI.acts({fb})")), json.dumps(r, ensure_ascii=False))
        # ---- outside the mode
        E("GBAU.exit()")
        steps(6)
        so = benutze(w, 'Schaukeln', 'schaukel draußen')
        steps(10)
        ck('after „Beenden“ the swing is used just the same', so == 'Schaukeln' and E("!!PLAY.seat") and not E("GBAU.on"), so)
        E("GAME.step(0.3, 1)")
        okgl, gl = lib.check_gl(pg, 16)
        ck('no broken shader, 16 textures per shader kept', okgl, json.dumps(gl)[:300])
        if BYSCRIPT:
            print('used by script (another action was nearer)', BYSCRIPT, flush=True)
        ck('E reached nearly every use itself', len(BYSCRIPT) <= 4, json.dumps(BYSCRIPT, ensure_ascii=False))
        print('COST', json.dumps({'feuer': J("GGFEUER.S"), 'nutzen': J("GGNUTZEN.S")}), flush=True)
    except Exception as e:
        import traceback
        traceback.print_exc()
        ck('test ran through', False, str(e)[:300])
    ck.errors(errs)
ck.done()
